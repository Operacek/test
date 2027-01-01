//! Co roste a leží na povrchu. Pořadí věcí ve čtverci je stálé, takže stačí pamatovat si čísla vytěžených.
use crate::noise::{hash_of, smooth, Random};
use crate::terrain::{mix, Color, World};
use std::f64::consts::TAU;

/// Strana čtverce s rostlinami v metrech.
pub const CELL: f64 = 32.0;

/// Druh rostliny nebo kamene na planetě.
#[derive(Clone, Debug)]
pub struct Plant { pub rate: f64, pub small: f64, pub large: f64, pub is_rock: bool }

/// Jeden kus ve světě.
#[derive(Clone, Debug)]
pub struct Thing {
    /// Číslo druhu v `Planet::plants`. Ruda má číslo za posledním druhem.
    pub kind: usize,
    /// Která ruda, jinak nula.
    pub ore: usize,
    pub at: [f64; 3],
    pub yaw: f64,
    pub size: f64,
    pub tall: f64,
    pub seed: f64,
    pub tint: Color,
}

impl World {
    /// Jak je plocha vodorovná: 1 rovina, 0 svislá stěna.
    fn flatness(&self, x: f64, z: f64, e: f64) -> f64 {
        let n = [self.height(x - e, z) - self.height(x + e, z), 2.0 * e, self.height(x, z - e) - self.height(x, z + e)];
        n[1] / n[0].hypot(n[1]).hypot(n[2])
    }

    /// Všechno, co roste ve čtverci 32 m.
    pub fn cell(&self, cx: i32, cz: i32) -> Vec<Thing> {
        let p = &self.planet;
        let mut r = Random::new(hash_of(cx, cz, self.seed.wrapping_add(5)));
        let (x0, z0) = (f64::from(cx) * CELL, f64::from(cz) * CELL);
        let near = if p.island != 0.0 { [1e7, 1e7, 0.0] } else { self.station(x0 + 16.0, z0 + 16.0) };
        let lush = smooth(-0.35, 0.45, self.b.at(x0 / 260.0, z0 / 260.0));
        let mut list = Vec::new();
        let mut put = |r: &mut Random, kind: usize, ore: usize, small: f64, large: f64, tint: Color, slope: f64| {
            let (x, z) = (x0 + r.next() * CELL, z0 + r.next() * CELL);
            let (q, yaw) = (r.next(), r.next() * TAU);
            let (size, y) = (small + (large - small) * q * q, self.height(x, z));
            if y < p.sea + 1.2 || (x - near[0]).hypot(z - near[1]) < 36.0 || (p.island > 0.0 && x.hypot(z) < 15.0) { return; }
            if self.flatness(x, z, 1.5) < slope { return; }
            let tall = size * (0.85 + r.next() * 0.3);
            list.push(Thing { kind, ore, at: [x, y, z], yaw, size, tall, seed: r.next(), tint });
        };
        for (kind, plant) in p.plants.iter().enumerate() {
            let n = plant.rate * if plant.is_rock { 1.0 } else { 0.25 + lush * 1.5 };
            let count = (n + r.next()).floor() as usize;
            for _ in 0..count {
                let tint = if plant.is_rock { mix(p.rock[0], p.rock[1], r.next()) } else { p.leaf[(r.next() * p.leaf.len() as f64) as usize] };
                put(&mut r, kind, 0, plant.small, plant.large, tint, if plant.is_rock { 0.6 } else { 0.82 });
            }
        }
        if !p.ores.is_empty() && r.next() < 0.30 {
            let mut v = r.next() * p.ores.iter().fold(0.0, |s, o| s + o.1);
            let ore = p.ores.iter().position(|o| { v -= o.1; v <= 0.0 }).unwrap_or(0);
            let mut i = 0.0;
            while i < 1.0 + (r.next() * 2.0).floor() {
                put(&mut r, p.plants.len(), ore, 0.8, 1.7, p.ores[ore].0, 0.55);
                i += 1.0;
            }
        }
        list
    }
}