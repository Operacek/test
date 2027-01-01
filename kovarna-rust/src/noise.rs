//! Matematika a šum. Musí dávat stejná čísla jako webová verze, jinak by se hráčům změnil svět.
use std::f64::consts::TAU;

pub fn lerp(a: f64, b: f64, t: f64) -> f64 { a + (b - a) * t }

/// Plynulý přechod 0–1 mezi `a` a `b`.
pub fn smooth(a: f64, b: f64, v: f64) -> f64 {
    let t = ((v - a) / (b - a)).clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}

/// Náhodné číslo ze souřadnic, vždy stejné.
pub fn hash_of(x: i32, y: i32, s: i32) -> u32 {
    let mut h = x.wrapping_mul(374_761_393) ^ y.wrapping_mul(668_265_263) ^ s.wrapping_mul(1_274_126_177);
    h = (h ^ ((h as u32) >> 13) as i32).wrapping_mul(1_274_126_177);
    (h ^ ((h as u32) >> 16) as i32) as u32
}

/// Generátor náhodných čísel 0–1 ze semínka.
pub struct Random(u32);
impl Random {
    pub fn new(seed: u32) -> Self { Random(seed) }
    pub fn next(&mut self) -> f64 {
        self.0 = self.0.wrapping_add(0x6D2B_79F5);
        let a = self.0;
        let mut t = (a ^ (a >> 15)).wrapping_mul(1 | a);
        t = t.wrapping_add((t ^ (t >> 7)).wrapping_mul(61 | t)) ^ t;
        f64::from(t ^ (t >> 14)) / 4_294_967_296.0
    }
}

/// Gradientní šum ve dvou rozměrech, zhruba −1 až 1.
pub struct Noise { p: [u8; 512], gx: [f32; 256], gy: [f32; 256] }
impl Noise {
    pub fn new(seed: u32) -> Self {
        let mut r = Random::new(seed);
        let mut q: Vec<u8> = (0..=255).collect();
        for i in (1..256).rev() {
            let j = (r.next() * (i as f64 + 1.0)).floor() as usize;
            q.swap(i, j);
        }
        let (mut p, mut gx, mut gy) = ([0u8; 512], [0f32; 256], [0f32; 256]);
        for (i, v) in p.iter_mut().enumerate() { *v = q[i & 255]; }
        for i in 0..256 {
            let a = i as f64 / 256.0 * TAU;
            gx[i] = a.cos() as f32;
            gy[i] = a.sin() as f32;
        }
        Noise { p, gx, gy }
    }

    pub fn at(&self, x: f64, y: f64) -> f64 {
        let (fx, fy) = (x.floor(), y.floor());
        let (u, v) = (x - fx, y - fy);
        let (ix, iy) = (fx as i64, fy as i64);
        let wrap = |n: i64| (n & 255) as usize;
        let (a, b) = (self.p[wrap(ix)] as usize, self.p[wrap(ix + 1)] as usize);
        let (y0, y1) = (wrap(iy), wrap(iy + 1));
        let dot = |i: u8, dx: f64, dy: f64| f64::from(self.gx[i as usize]) * dx + f64::from(self.gy[i as usize]) * dy;
        let fade = |t: f64| t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
        let (s, t) = (fade(u), fade(v));
        let n0 = dot(self.p[a + y0], u, v);
        let n1 = dot(self.p[b + y0], u - 1.0, v);
        let n2 = dot(self.p[a + y1], u, v - 1.0);
        let n3 = dot(self.p[b + y1], u - 1.0, v - 1.0);
        let q = n0 + (n1 - n0) * s;
        (q + (n2 + (n3 - n2) * s - q) * t) * 1.5
    }

    /// Součet několika vrstev šumu.
    pub fn fbm(&self, mut x: f64, mut y: f64, layers: u32) -> f64 {
        let (mut sum, mut a) = (0.0, 0.5);
        for _ in 0..layers {
            sum += self.at(x, y) * a;
            a *= 0.5;
            x = x * 2.03 + 17.1;
            y = y * 2.03 + 9.7;
        }
        sum
    }

    /// Ostré hřebeny hor.
    pub fn ridge(&self, mut x: f64, mut y: f64, layers: u32) -> f64 {
        let (mut sum, mut a, mut w) = (0.0, 0.5, 1.0);
        for _ in 0..layers {
            let mut r = 1.0 - self.at(x, y).abs();
            r *= r;
            sum += r * a * w;
            w = (r * 1.6).clamp(0.0, 1.0);
            a *= 0.5;
            x = x * 2.07 + 31.3;
            y = y * 2.07 + 11.9;
        }
        sum
    }
}