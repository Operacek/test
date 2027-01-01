//! Zkouška jádra ve Windows: rychlost a několik výšek pro porovnání s webem.
use kovarna::terrain::{Planet, World};
use std::time::Instant;

fn main() {
    let planet = Planet { island: 0.0, sea: 0.0, hill: 1.0, peak: 1.0, mesa: 34.0, grass: [[0.07, 0.14, 0.03], [0.21, 0.27, 0.06]], soil: [0.2, 0.1, 0.05], rock: [[0.2, 0.17, 0.14], [0.35, 0.3, 0.25]], sand: [0.6, 0.45, 0.26], snow: [0.85, 0.88, 0.92], ores: vec![([0.9, 0.4, 0.2], 1.0)], plants: vec![], leaf: vec![] };
    let mut world = World::new(4242, planet);
    for (x, z) in [(0.0, 0.0), (512.5, -777.25), (-3100.0, 2200.0), (18000.0, -9000.0)] { println!("vyska {x} {z} {:.9}", world.height(x, z)); }
    let (mut mesh, start) = (Vec::new(), Instant::now());
    for i in 0..400 { world.chunk(f64::from(i % 20) * 32.0, f64::from(i / 20) * 32.0, 32.0, &mut mesh); }
    println!("ctverec {:.3} ms", start.elapsed().as_secs_f64() * 1000.0 / 400.0);
    let top = world.height(200.0, 200.0);
    let start = Instant::now();
    for i in 0..60 { world.carve([200.0 + f64::from(i) * 0.5, top - f64::from(i) * 0.4, 200.0], 2.2, true); }
    println!("vykop {:.3} ms", start.elapsed().as_secs_f64() * 1000.0 / 60.0);
}