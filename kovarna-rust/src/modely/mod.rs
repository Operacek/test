//! Modelárna: tvary se popisují vzdáleností od povrchu, hladce se spojují a převádějí na síť.
//! Každý díl má vlastní jemnost, barvu a materiál. Špína, odřené hrany a stíny ve spárách se dopočítají.
pub mod hrdina;
use std::sync::atomic::{AtomicUsize, Ordering};

pub type V = [f64; 3];
pub fn add(a: V, b: V) -> V { [a[0] + b[0], a[1] + b[1], a[2] + b[2]] }
pub fn sub(a: V, b: V) -> V { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
pub fn mul(a: V, k: f64) -> V { [a[0] * k, a[1] * k, a[2] * k] }
pub fn dot(a: V, b: V) -> f64 { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
pub fn len(a: V) -> f64 { dot(a, a).sqrt() }
pub fn norm(a: V) -> V { let l = len(a).max(1e-12); mul(a, 1.0 / l) }
pub fn cross(a: V, b: V) -> V { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
pub fn lerp(a: f64, b: f64, t: f64) -> f64 { a + (b - a) * t }
pub fn mix(a: V, b: V, t: f64) -> V { [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)] }
pub fn ramp(a: f64, b: f64, v: f64) -> f64 { let t = ((v - a) / (b - a)).clamp(0.0, 1.0); t * t * (3.0 - 2.0 * t) }

// ---------- Tvary ----------
pub fn ball(p: V, c: V, r: f64) -> f64 { len(sub(p, c)) - r }
pub fn egg(p: V, c: V, r: V) -> f64 {
    let q = sub(p, c);
    let a = len([q[0] / r[0], q[1] / r[1], q[2] / r[2]]);
    let b = len([q[0] / (r[0] * r[0]), q[1] / (r[1] * r[1]), q[2] / (r[2] * r[2])]);
    if b < 1e-9 { -r[0].min(r[1]).min(r[2]) } else { a * (a - 1.0) / b }
}
/// Kužel se zaoblenými konci.
pub fn limb(p: V, a: V, b: V, ra: f64, rb: f64) -> f64 {
    let (q, d) = (sub(p, a), sub(b, a));
    let h = (dot(q, d) / dot(d, d)).clamp(0.0, 1.0);
    len(sub(q, mul(d, h))) - lerp(ra, rb, h)
}
/// Lomená čára s proměnnou tloušťkou.
pub fn path(p: V, l: &[(V, f64)], k: f64) -> f64 { l.windows(2).fold(1e9, |d, w| join(d, limb(p, w[0].0, w[1].0, w[0].1, w[1].1), k)) }
pub fn block(p: V, c: V, half: V, r: f64) -> f64 {
    let q = sub(p, c);
    let d = [q[0].abs() - half[0] + r, q[1].abs() - half[1] + r, q[2].abs() - half[2] + r];
    len([d[0].max(0.0), d[1].max(0.0), d[2].max(0.0)]) + d[0].max(d[1]).max(d[2]).min(0.0) - r
}
pub fn ring(p: V, c: V, axis: V, big: f64, small: f64) -> f64 { let q = sub(p, c); let h = dot(q, axis); let r = len(sub(q, mul(axis, h))) - big; r.hypot(h) - small }
/// Hladké sjednocení, průnik a odečtení.
pub fn join(a: f64, b: f64, k: f64) -> f64 { if k <= 0.0 { return a.min(b); } let h = (k - (a - b).abs()).max(0.0) / k; a.min(b) - h * h * h * k / 6.0 }
pub fn meet(a: f64, b: f64, k: f64) -> f64 { -join(-a, -b, k) }
pub fn cut(a: f64, b: f64, k: f64) -> f64 { meet(a, -b, k) }
pub fn plane(p: V, c: V, n: V) -> f64 { dot(sub(p, c), norm(n)) }
/// Lem podél místa, kde se povrch `s` potkává s řezem `c`.
pub fn hem(s: f64, c: f64, r: f64) -> f64 { s.hypot(c) - r }
pub fn flip(p: V) -> V { [p[0].abs(), p[1], p[2]] }
/// Souřadnice v natočené soustavě: počátek, osa y, osa z.
#[derive(Clone, Copy)]
pub struct Frame { pub o: V, pub x: V, pub y: V, pub z: V }
impl Frame {
    pub fn new(o: V, y: V, z: V) -> Self { let y = norm(y); let x = norm(cross(y, z)); Frame { o, x, y, z: cross(x, y) } }
    pub fn local(&self, p: V) -> V { let q = sub(p, self.o); [dot(q, self.x), dot(q, self.y), dot(q, self.z)] }
}

// ---------- Šum ----------
pub fn hash(x: i64, y: i64, z: i64) -> f64 {
    let mut h = (x.wrapping_mul(374_761_393) ^ y.wrapping_mul(668_265_263) ^ z.wrapping_mul(1_274_126_177)) as u64;
    h = (h ^ (h >> 13)).wrapping_mul(0x9E37_79B9_7F4A_7C15);
    ((h ^ (h >> 31)) & 0xff_ffff) as f64 / f64::from(0xff_ffff)
}
/// Hodnota −1 až 1.
pub fn noise(p: V) -> f64 {
    let i = p.map(f64::floor);
    let f = [p[0] - i[0], p[1] - i[1], p[2] - i[2]].map(|t| t * t * t * (t * (t * 6.0 - 15.0) + 10.0));
    let n = |a: i64, b: i64, c: i64| hash(i[0] as i64 + a, i[1] as i64 + b, i[2] as i64 + c);
    let y = |c| lerp(lerp(n(0, 0, c), n(1, 0, c), f[0]), lerp(n(0, 1, c), n(1, 1, c), f[0]), f[1]);
    lerp(y(0), y(1), f[2]) * 2.0 - 1.0
}
pub fn rough(p: V, n: u32) -> f64 { let (mut s, mut a, mut q) = (0.0, 0.5, p); for _ in 0..n { s += noise(q) * a; a *= 0.5; q = add(mul(q, 2.03), [3.1, 1.7, 5.3]); } s }
/// Hřebínky z jedné souřadnice, 0 až 1.
pub fn ridge(t: f64) -> f64 { 1.0 - ((t - t.floor()) * 2.0 - 1.0).abs() }

// ---------- Materiál ----------
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Stuff { Skin, Eye, Hair, Steel, Gold, Leather, Cloth, Chain, Fur, Gem }
#[derive(Clone, Copy)]
pub struct Paint { pub color: V, pub rough: f64, pub metal: f64 }
pub fn rgb(h: u32) -> V { [16, 8, 0].map(|s| (f64::from(h >> s & 255) / 255.0).powf(2.2)) }
pub type Shape = Box<dyn Fn(V) -> f64 + Sync + Send>;
pub type Color = Box<dyn Fn(V, V) -> Paint + Sync + Send>;
/// Díl modelu. `cell` je velikost pole sítě v metrech.
pub struct Part { pub name: &'static str, pub stuff: Stuff, pub low: V, pub high: V, pub cell: f64, pub shape: Shape, pub paint: Color }
impl Part {
    fn far(&self, p: V) -> f64 { let d = [0, 1, 2].map(|i| (self.low[i] - p[i]).max(p[i] - self.high[i]).max(0.0)); let o = len(d); if o > 0.03 { o } else { (self.shape)(p) } }
}

#[derive(Default, Clone)]
pub struct Mesh { pub at: Vec<[f32; 3]>, pub normal: Vec<[f32; 3]>, pub color: Vec<[u8; 3]>, pub extra: Vec<[u8; 4]>, pub index: Vec<u32> }

fn slope(f: &dyn Fn(V) -> f64, p: V, e: f64) -> V {
    let k = [[1.0, -1.0, -1.0], [-1.0, -1.0, 1.0], [-1.0, 1.0, -1.0], [1.0, 1.0, 1.0]];
    norm(k.iter().fold([0.0; 3], |s, d| add(s, mul(*d, f(add(p, mul(*d, e)))))))
}
/// Rozdělí práci mezi jádra procesoru, dvě nechá volná.
fn spread<T: Send, F: Fn(usize) -> T + Sync>(n: usize, f: F) -> Vec<T> {
    let (next, cores) = (AtomicUsize::new(0), std::thread::available_parallelism().map_or(4, |c| c.get().saturating_sub(2).max(1)));
    let mut all: Vec<(usize, T)> = std::thread::scope(|s| {
        let w: Vec<_> = (0..cores).map(|_| s.spawn(|| { let mut l = vec![]; loop { let i = next.fetch_add(1, Ordering::Relaxed); if i >= n { return l; } l.push((i, f(i))); } })).collect();
        w.into_iter().flat_map(|h| h.join().unwrap()).collect()
    });
    all.sort_by_key(|a| a.0);
    all.into_iter().map(|a| a.1).collect()
}
/// Převede tvar na síť: jeden vrchol v každém poli, kterým prochází povrch, posunutý přesně na něj.
fn skin(part: &Part) -> (Vec<V>, Vec<u32>) {
    const B: usize = 12;
    let (h, f) = (part.cell, &part.shape);
    let n = [0, 1, 2].map(|i| ((part.high[i] - part.low[i]) / h).ceil() as usize + 3);
    let nb = n.map(|v| v.div_ceil(B));
    let at = |i: usize, j: usize, k: usize| [part.low[0] + (i as f64 - 1.0) * h, part.low[1] + (j as f64 - 1.0) * h, part.low[2] + (k as f64 - 1.0) * h];
    let blocks = spread(nb[0] * nb[1] * nb[2], |q| {
        let b = [q % nb[0], q / nb[0] % nb[1], q / nb[0] / nb[1]];
        let c = at(b[0] * B + B / 2, b[1] * B + B / 2, b[2] * B + B / 2);
        if f(c).abs() > h * B as f64 * 1.9 { return None; }
        let s = B + 1;
        let mut v = vec![0f32; s * s * s];
        for z in 0..s { for y in 0..s { for x in 0..s { v[(z * s + y) * s + x] = f(at(b[0] * B + x, b[1] * B + y, b[2] * B + z)) as f32; } } }
        Some(v)
    });
    let mut id = std::collections::HashMap::<[u32; 3], u32>::new();
    let (mut verts, mut index): (Vec<V>, Vec<u32>) = (vec![], vec![]);
    let value = |i: usize, j: usize, k: usize| -> Option<f32> { let b = (k / B * nb[1] + j / B) * nb[0] + i / B; blocks.get(b)?.as_ref().map(|v| v[((k % B) * (B + 1) + j % B) * (B + 1) + i % B]) };
    for (q, v) in blocks.iter().enumerate() {
        let Some(v) = v else { continue };
        let b = [q % nb[0], q / nb[0] % nb[1], q / nb[0] / nb[1]];
        let s = B + 1;
        for z in 0..B { for y in 0..B { for x in 0..B {
            let c = |a: usize| v[((z + (a >> 2)) * s + y + (a >> 1 & 1)) * s + x + (a & 1)];
            let mask = (0..8).fold(0u8, |m, a| m | u8::from(c(a) < 0.0) << a);
            if mask == 0 || mask == 255 { continue; }
            let (mut sum, mut count) = ([0.0; 3], 0.0);
            for (a, e) in [(0, 1), (2, 3), (4, 5), (6, 7), (0, 2), (1, 3), (4, 6), (5, 7), (0, 4), (1, 5), (2, 6), (3, 7)] {
                let (u, w) = (f64::from(c(a)), f64::from(c(e)));
                if (u < 0.0) == (w < 0.0) { continue; }
                let g = |n: usize| [(n & 1) as f64, (n >> 1 & 1) as f64, (n >> 2) as f64];
                sum = add(sum, mix(g(a), g(e), u / (u - w)));
                count += 1.0;
            }
            let cell = [b[0] * B + x, b[1] * B + y, b[2] * B + z];
            id.insert(cell.map(|v| v as u32), verts.len() as u32);
            verts.push(add(at(cell[0], cell[1], cell[2]), mul(sum, h / count)));
        } } }
    }
    let mut keys: Vec<_> = id.keys().copied().collect();
    keys.sort_unstable();
    for k in keys {
        let [i, j, l] = k.map(|v| v as usize);
        if i == 0 || j == 0 || l == 0 { continue; }
        let Some(a) = value(i, j, l) else { continue };
        for axis in 0..3 {
            let e = [[1, 0, 0], [0, 1, 0], [0, 0, 1]][axis];
            let Some(b) = value(i + e[0], j + e[1], l + e[2]) else { continue };
            if (a < 0.0) == (b < 0.0) { continue; }
            let (u, w): ([u32; 3], [u32; 3]) = ([[0, 1, 0], [0, 0, 1], [1, 0, 0]][axis], [[0, 0, 1], [1, 0, 0], [0, 1, 0]][axis]);
            let g = |x: u32, y: u32| id.get(&[k[0] - u[0] * x - w[0] * y, k[1] - u[1] * x - w[1] * y, k[2] - u[2] * x - w[2] * y]).copied();
            let (Some(q0), Some(q1), Some(q2), Some(q3)) = (g(0, 0), g(1, 0), g(1, 1), g(0, 1)) else { continue };
            let q = if a < 0.0 { [q0, q1, q2, q3] } else { [q0, q3, q2, q1] };
            let d = |a: u32, b: u32| len(sub(verts[a as usize], verts[b as usize]));
            if d(q[0], q[2]) < d(q[1], q[3]) { index.extend([q[0], q[1], q[2], q[0], q[2], q[3]]); } else { index.extend([q[1], q[2], q[3], q[1], q[3], q[0]]); }
        }
    }
    let moved = spread(verts.len().div_ceil(2000), |c| {
        verts[c * 2000..((c + 1) * 2000).min(verts.len())].iter().map(|&p| { let mut q = p; for _ in 0..3 { let d = f(q); q = sub(q, mul(slope(f, q, h * 0.4), d.clamp(-h * 0.5, h * 0.5))); } if len(sub(q, p)) < h { q } else { p } }).collect::<Vec<_>>()
    }).concat();
    (moved, index)
}
/// Postaví celý model i s barvami, zastíněním a opotřebením.
pub fn build(parts: &[Part]) -> Mesh {
    let mut m = Mesh::default();
    let all = |p: V| parts.iter().fold(1e9f64, |d, q| d.min(q.far(p)));
    let dirs: Vec<V> = (0..14).map(|i| { let y = 1.0 - (f64::from(i) + 0.5) / 7.0; let (r, a) = ((1.0 - y * y).sqrt(), f64::from(i) * 2.399_963); [r * a.cos(), y, r * a.sin()] }).collect();
    for part in parts {
        let (verts, index) = skin(part);
        let first = m.at.len() as u32;
        let f = &part.shape;
        let done = spread(verts.len().div_ceil(500), |c| {
            verts[c * 500..((c + 1) * 500).min(verts.len())].iter().map(|&p| {
                let n = slope(f, p, part.cell * 0.3);
                let paint = (part.paint)(p, n);
                let (mut hit, mut sum) = (0.0, 0.0);
                for d in &dirs { let w = dot(*d, n); if w < 0.12 { continue; } for s in [0.008, 0.025, 0.07] { let q = add(p, add(mul(n, 0.002), mul(*d, s))); hit += (1.0 - (all(q) / (s * 0.8)).clamp(0.0, 1.0)) * w; sum += w; } }
                let shade = (1.0 - hit / f64::max(sum, 0.1) * 1.15).clamp(0.08, 1.0);
                let e = 0.005;
                let bend = ([[e, 0.0, 0.0], [-e, 0.0, 0.0], [0.0, e, 0.0], [0.0, -e, 0.0], [0.0, 0.0, e], [0.0, 0.0, -e]].iter().map(|d| f(add(p, *d))).sum::<f64>() / 6.0 / e).clamp(-1.0, 1.0);
                (n, paint, shade, bend)
            }).collect::<Vec<_>>()
        }).concat();
        for (p, (n, q, shade, bend)) in verts.iter().zip(done) {
            let worn = ramp(0.16, 0.42, bend + rough(mul(*p, 60.0), 2) * 0.16);
            let dirt = ramp(0.75, 0.3, shade + rough(mul(*p, 35.0), 2) * 0.2);
            let (mut c, mut r) = (q.color, q.rough);
            match part.stuff {
                Stuff::Steel | Stuff::Gold => { c = mix(c, mul(c, 1.45), worn); c = mix(c, [0.035, 0.028, 0.022], dirt * 0.62); r = (r - worn * 0.14 + dirt * 0.3).clamp(0.12, 0.95); }
                Stuff::Leather => { c = mix(c, mul(add(c, [0.05, 0.035, 0.02]), 1.35), worn * 0.7); c = mix(c, mul(c, 0.35), dirt * 0.6); }
                Stuff::Cloth | Stuff::Fur => { c = mix(c, mul(c, 1.35), worn * 0.4); c = mix(c, mul(c, 0.45), dirt * 0.5); }
                _ => {}
            }
            m.at.push(p.map(|v| v as f32));
            m.normal.push(n.map(|v| v as f32));
            m.color.push(c.map(|v| (v.clamp(0.0, 1.0).powf(1.0 / 2.2) * 255.0) as u8));
            m.extra.push([(shade * 255.0) as u8, (r.clamp(0.0, 1.0) * 255.0) as u8, (q.metal * 255.0) as u8, part.stuff as u8]);
        }
        m.index.extend(index.iter().map(|i| i + first));
        println!("{:<14} {:>7} vrcholů {:>7} trojúhelníků", part.name, verts.len(), index.len() / 3);
    }
    m
}
/// Uloží model pro prohlížeč: počty, polohy, směry, barvy, vlastnosti a trojúhelníky.
pub fn save(m: &Mesh, file: &str) -> std::io::Result<()> {
    let mut b = vec![];
    b.extend((m.at.len() as u32).to_le_bytes());
    b.extend((m.index.len() as u32).to_le_bytes());
    for p in &m.at { for v in p { b.extend(v.to_le_bytes()); } }
    for n in &m.normal { b.extend(n.map(|v| (v * 127.0) as i8 as u8)); b.push(0); }
    for c in &m.color { b.extend(c); b.push(255); }
    for e in &m.extra { b.extend(e); }
    for i in &m.index { b.extend(i.to_le_bytes()); }
    std::fs::write(file, b)
}
