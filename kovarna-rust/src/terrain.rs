//! Tvar krajiny, povrchy a síť čtverců terénu. Všechno se dopočítá ze semínka.
use crate::flora::Plant;
use crate::noise::{hash_of, lerp, smooth, Noise};
use crate::voxel::Tile;
use std::collections::HashMap;

/// Čtverec terénu má 32 × 32 polí, každý vrchol nese 14 čísel.
pub const FACE: usize = 32;
pub const STRIDE: usize = 14;
const STATION_CELL: f64 = 2600.0;
pub type Color = [f64; 3];

/// Vlastnosti planety nebo osobního ostrova.
#[derive(Clone, Debug)]
pub struct Planet {
    /// Poloměr osobního ostrova, nula znamená celou planetu.
    pub island: f64,
    pub sea: f64,
    pub hill: f64,
    pub peak: f64,
    pub mesa: f64,
    pub grass: [Color; 2],
    pub soil: Color,
    pub rock: [Color; 2],
    pub sand: Color,
    pub snow: Color,
    /// Rudy planety: barva a jak jsou časté.
    pub ores: Vec<(Color, f64)>,
    pub plants: Vec<Plant>,
    /// Barvy listí.
    pub leaf: Vec<Color>,
}

pub struct World {
    pub planet: Planet,
    pub(crate) seed: i32,
    pub(crate) a: Noise,
    pub(crate) b: Noise,
    /// Rozkopané čtverce 16 × 16 m.
    pub(crate) tiles: HashMap<(i32, i32), Tile>,
}

pub(crate) fn mix(a: Color, b: Color, t: f64) -> Color { [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)] }

impl World {
    pub fn new(seed: u32, planet: Planet) -> Self {
        World { planet, seed: seed as i32, a: Noise::new(seed), b: Noise::new(seed.wrapping_add(77)), tiles: HashMap::new() }
    }

    /// Krajina bez zarovnaných ploch: pláně, kopce, jezera, stolové hory a občas horský hřeben.
    pub fn raw(&self, x: f64, z: f64) -> f64 {
        if self.planet.island > 0.0 { return self.island(x, z); }
        if self.planet.island < 0.0 { return self.dungeon(x, z); }
        let (a, b, p) = (&self.a, &self.b, &self.planet);
        let c = a.fbm(x / 2300.0 + 0.37, z / 2300.0 + 0.11, 3) * 1.5;
        let wx = x + a.at(x / 260.0, z / 260.0 + 9.0) * 60.0;
        let wz = z + a.at(x / 260.0 + 5.0, z / 260.0) * 60.0;
        let r1 = a.at(x / 1050.0 + 50.0, z / 1050.0);
        let r2 = b.at(x / 1250.0 + 20.0, z / 1250.0 + 70.0);
        let m = smooth(0.2, 0.52, r2) * smooth(-0.4, 0.1, c);
        let hills = 0.3 + 0.9 * smooth(-0.05, 0.45, r1);
        let mut h = 16.0 + c * 36.0 + a.fbm(wx / 330.0, wz / 330.0, 4) * 34.0 * p.hill * hills - smooth(0.3, 0.7, -r2) * 24.0;
        if m > 0.0 { h += b.ridge(wx / 900.0, wz / 900.0, 5).powf(1.8) * 400.0 * m * p.peak; }
        if p.mesa > 0.0 {
            let k = smooth(0.12, 0.4, -r1);
            if k > 0.0 {
                let q = b.at(x / 400.0 + 3.0, z / 400.0);
                h += k * (smooth(0.1, 0.2, q) * p.mesa * (1.0 + 0.35 * b.at(x / 90.0, z / 90.0)) + smooth(0.38, 0.45, q) * p.mesa * 0.7);
            }
        }
        h + a.fbm(x / 34.0, z / 34.0, 2) * 2.0
    }

    /// Dungeon: řada kruhových síní spojených chodbou, okolo skála. Počet síní je záporný `island`.
    fn dungeon(&self, x: f64, z: f64) -> f64 {
        use crate::rpg::{ROOM_SIZE, ROOM_STEP};
        let last = -self.planet.island - 1.0;
        let room = (-z / ROOM_STEP).round().clamp(0.0, last);
        let hall = if z < 0.0 && z > -last * ROOM_STEP { x.abs() - 4.5 } else { 99.0 };
        let d = (x.hypot(z + room * ROOM_STEP) - ROOM_SIZE).min(hall) + self.a.at(x / 7.0, z / 7.0) * 1.6;
        8.0 + smooth(0.0, 4.0, d) * (17.0 + self.a.fbm(x / 15.0, z / 15.0, 3) * 12.0)
    }

    fn island(&self, x: f64, z: f64) -> f64 {
        let (r, size, a) = (x.hypot(z), self.planet.island, z.atan2(x));
        let edge = size + self.a.at(a.cos() * 2.2 + 7.0, a.sin() * 2.2) * 5.0;
        let h = 7.7 + self.a.fbm(x / 26.0, z / 26.0, 2) * (0.25 + 2.2 * smooth(size * 0.6, size * 0.95, r));
        lerp(h, 1.6 + self.a.at(x / 12.0, z / 12.0) * 0.4, smooth(edge - 9.0, edge - 1.0, r)) - smooth(edge, edge + 16.0, r) * 24.0
    }

    /// Nejbližší obchodní osada: x, z, výška plošiny.
    pub fn station(&self, x: f64, z: f64) -> [f64; 3] {
        let (cx, cz) = ((x / STATION_CELL + 0.5).floor(), (z / STATION_CELL + 0.5).floor());
        let (sx, sz) = if cx == 0.0 && cz == 0.0 { (46.0, 30.0) } else {
            let h = hash_of(cx as i32, cz as i32, self.seed);
            (cx * STATION_CELL + f64::from(h % 900) - 450.0, cz * STATION_CELL + f64::from((h >> 11) % 900) - 450.0)
        };
        [sx, sz, self.raw(sx, sz).max(self.planet.sea + 7.0)]
    }

    /// Výška země. `near` je osada, které se může zarovnaná plocha týkat.
    fn height_by(&self, x: f64, z: f64, near: Option<[f64; 3]>) -> f64 {
        let Some([sx, sz, sy]) = near else { return self.raw(x, z) };
        let d = (x - sx).hypot(z - sz);
        if d < 30.0 { sy } else if d < 110.0 { lerp(sy, self.raw(x, z), smooth(30.0, 110.0, d)) } else { self.raw(x, z) }
    }

    pub fn height(&self, x: f64, z: f64) -> f64 {
        let near = if self.planet.island != 0.0 { None } else { Some(self.station(x, z)) };
        self.height_by(x, z, near)
    }

    /// Povrch: barva, kolik roste trávy, podíl trávy, hlíny, skály a písku. Zbytek do jedné je sníh.
    pub fn ground(&self, x: f64, z: f64, h: f64, ny: f64) -> [f64; 8] {
        let (a, b, p) = (&self.a, &self.b, &self.planet);
        let t = (a.at(x / 130.0, z / 130.0) * 0.6 + 0.5 + b.at(x / 17.0, z / 17.0) * 0.22).clamp(0.0, 1.0);
        let (mut c, mut g, mut w) = (mix(p.grass[0], p.grass[1], t), 1.0, [1.0, 0.0, 0.0, 0.0]);
        let mut over = |k: f64, layer: Option<usize>, color: Color| {
            c = mix(c, color, k);
            g *= 1.0 - k;
            for q in w.iter_mut() { *q *= 1.0 - k; }
            if let Some(i) = layer { w[i] += k; }
        };
        over(smooth(0.25, 0.6, b.at(x / 310.0 + 8.0, z / 310.0)) * 0.8, Some(1), p.soil);
        over(1.0 - smooth(1.2, 3.6, h - p.sea + a.at(x / 20.0, z / 20.0)), Some(3), p.sand);
        over(smooth(170.0, 220.0, h + a.at(x / 60.0, z / 60.0) * 30.0), None, p.snow);
        let rock = mix(p.rock[0], p.rock[1], (0.5 + b.at(x / 40.0, h / 14.0) * 0.8).clamp(0.0, 1.0));
        over(1.0 - smooth(0.66, 0.83, ny + a.at(x / 9.0, z / 9.0) * 0.05), Some(2), rock);
        [c[0], c[1], c[2], g, w[0], w[1], w[2], w[3]]
    }

    /// Síť čtverce se stranou `size` i s lemem, který zakryje spáry. Vrací nejnižší a nejvyšší bod.
    pub fn chunk(&self, x0: f64, z0: f64, size: f64, out: &mut Vec<f32>) -> [f32; 2] {
        const N: usize = FACE + 3;
        const W: usize = FACE + 1;
        let step = size / FACE as f64;
        let mut h = [0f32; N * N];
        let (mut lo, mut hi) = (f32::MAX, f32::MIN);
        // osada se hledá jednou na její čtverec, ne pro každý bod
        let mut known: Option<((f64, f64), [f64; 3])> = None;
        for j in 0..N {
            for i in 0..N {
                let (x, z) = (x0 + (i as f64 - 1.0) * step, z0 + (j as f64 - 1.0) * step);
                let near = if self.planet.island != 0.0 { None } else {
                    let key = ((x / STATION_CELL + 0.5).floor(), (z / STATION_CELL + 0.5).floor());
                    if known.map_or(true, |k| k.0 != key) { known = Some((key, self.station(x, z))); }
                    known.map(|k| k.1)
                };
                let v = self.height_by(x, z, near) as f32;
                h[j * N + i] = v;
                lo = lo.min(v);
                hi = hi.max(v);
            }
        }
        out.clear();
        for j in 0..W {
            for i in 0..W {
                let k = (j + 1) * N + i + 1;
                let at = |q: usize| f64::from(h[q]);
                let n = [at(k - 1) - at(k + 1), 2.0 * step, at(k - N) - at(k + N)];
                let l = (n[0] * n[0] + n[1] * n[1] + n[2] * n[2]).sqrt();
                let c = self.ground(x0 + i as f64 * step, z0 + j as f64 * step, at(k), n[1] / l);
                out.extend_from_slice(&[(i as f64 * step) as f32, h[k], (j as f64 * step) as f32]);
                out.extend(n.iter().map(|v| (v / l) as f32));
                out.extend_from_slice(&[c[0] as f32, c[1] as f32, c[2] as f32, 1.0]);
                out.extend(c[4..].iter().map(|v| *v as f32));
            }
        }
        for i in 0..W {
            for e in [i, FACE * W + i, i * W, i * W + FACE] {
                let from = e * STRIDE;
                let at = out.len();
                out.extend_from_within(from..from + STRIDE);
                out[at + 1] = (f64::from(out[at + 1]) - (size * 0.06 + 1.0)) as f32;
            }
        }
        [lo, hi]
    }
}

#[cfg(test)]
pub(crate) mod tests {
    use super::*;
    pub fn planet(island: f64) -> Planet { Planet { island, sea: 0.0, hill: 1.0, peak: 1.0, mesa: 34.0, grass: [[0.1, 0.2, 0.05]; 2], soil: [0.2; 3], rock: [[0.3; 3]; 2], sand: [0.5; 3], snow: [0.9; 3], ores: vec![([0.9, 0.4, 0.2], 1.0), ([0.1; 3], 0.5)], plants: vec![], leaf: vec![] } }

    #[test]
    fn same_seed_same_world() { let (a, b) = (World::new(7, planet(0.0)), World::new(7, planet(0.0))); for i in 0..500 { let x = f64::from(i) * 91.7 - 20000.0; assert_eq!(a.height(x, -x * 0.7), b.height(x, -x * 0.7)); } }
    #[test]
    fn station_is_flat() { let w = World::new(99, planet(0.0)); let [x, z, y] = w.station(0.0, 0.0); for i in 0..40 { let a = f64::from(i); assert_eq!(w.height(x + a.cos() * 29.0, z + a.sin() * 29.0), y); } }
    #[test]
    fn island_ends_in_sea() { let w = World::new(5, planet(34.0)); assert!(w.height(0.0, 0.0) > 6.0); for i in 0..40 { let a = f64::from(i); assert!(w.height(a.cos() * 52.0, a.sin() * 52.0) < 0.0); } }
    #[test]
    fn neighbour_chunks_meet() { let w = World::new(3, planet(0.0)); let (mut a, mut b) = (Vec::new(), Vec::new()); w.chunk(64.0, -32.0, 32.0, &mut a); w.chunk(96.0, -32.0, 32.0, &mut b); for j in 0..=FACE { assert_eq!(a[(j * 33 + 32) * STRIDE + 1], b[j * 33 * STRIDE + 1]); } assert_eq!(a.len(), (33 * 33 + 33 * 4) * STRIDE); }
    #[test]
    fn layers_sum_to_one_at_most() { let w = World::new(11, planet(0.0)); for i in 0..2000 { let x = f64::from(i) * 13.3; let g = w.ground(x, x * 0.3, w.height(x, x * 0.3), 0.9); let s: f64 = g[4..].iter().sum(); assert!((-1e-9..=1.0 + 1e-9).contains(&s)); } }
}