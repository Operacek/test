//! Volné kopání. Nedotčená krajina je výšková mapa. Kde hráč kope, přejde čtverec 16 × 16 m na objem:
//! mřížku po metru s hodnotou „kolik je tu hmoty“ (kladná = pevno). Síť se staví dělením krychlí
//! na čtyřstěny a na okraji přesně navazuje na výškovou mapu.
use crate::noise::lerp;
use crate::terrain::{mix, Color, World, STRIDE};
use std::collections::BTreeMap;

pub const TILE: usize = 16;
const SIDE: i32 = TILE as i32;
/// Mřížka čtverce i s okrajem od sousedů.
const PAD: usize = TILE + 3;
pub const CUBE: usize = TILE * TILE * TILE;
const TETS: [[usize; 4]; 6] = [[0, 1, 3, 7], [0, 1, 5, 7], [0, 2, 3, 7], [0, 2, 6, 7], [0, 4, 5, 7], [0, 4, 6, 7]];

/// Rozkopaný čtverec: původní výšky a bloky, kterých se dotkl vrták. Nedotčené pole má hodnotu NaN.
pub struct Tile { h: Vec<f32>, pub low: f32, pub high: f32, blocks: BTreeMap<i32, Vec<f32>> }

/// Z čeho je zem.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Matter { Soil, Rock, Ore(usize) }

/// Výsledek jednoho kousnutí vrtáku.
#[derive(Default, Debug)]
pub struct Bite { pub changed: u32, pub soil: u32, pub rock: u32, pub ores: Vec<u32> }

/// Postava, kterou terén vytlačuje ven.
#[derive(Clone, Copy, Debug)]
pub struct Body { pub at: [f64; 3], pub speed: [f64; 3] }

fn split(v: i32) -> (i32, usize) { (v.div_euclid(SIDE), v.rem_euclid(SIDE) as usize) }
fn slot(x: usize, y: usize, z: usize) -> usize { (y * TILE + z) * TILE + x }
fn unit(v: [f64; 3]) -> [f64; 3] { let l = (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]).sqrt(); if l > 0.0 { v.map(|q| q / l) } else { v } }

impl World {
    /// Je poblíž bodu rozkopaná zem?
    pub fn is_dug(&self, x: f64, z: f64, r: f64) -> bool {
        if self.tiles.is_empty() { return false; }
        let side = SIDE as f64;
        [-r, r].iter().any(|a| [-r, r].iter().any(|b| self.tiles.contains_key(&(((x + a) / side).floor() as i32, ((z + b) / side).floor() as i32))))
    }

    pub fn open_tile(&mut self, tx: i32, tz: i32) -> &mut Tile {
        if !self.tiles.contains_key(&(tx, tz)) {
            let (mut h, mut low, mut high) = (Vec::with_capacity(PAD * PAD), f32::MAX, f32::MIN);
            for j in 0..PAD as i32 { for i in 0..PAD as i32 {
                let v = self.height(f64::from(tx * SIDE + i - 1), f64::from(tz * SIDE + j - 1)) as f32;
                low = low.min(v);
                high = high.max(v);
                h.push(v);
            } }
            self.tiles.insert((tx, tz), Tile { h, low, high, blocks: BTreeMap::new() });
        }
        self.tiles.get_mut(&(tx, tz)).expect("čtverec právě vznikl")
    }

    /// Hodnoty bloku, které se dají přepsat při načtení hry.
    pub fn block_mut(&mut self, tx: i32, tz: i32, y: i32) -> &mut Vec<f32> { self.open_tile(tx, tz).blocks.entry(y).or_insert_with(|| vec![f32::NAN; CUBE]) }
    pub fn block(&self, tx: i32, tz: i32, y: i32) -> Option<&Vec<f32>> { self.tiles.get(&(tx, tz))?.blocks.get(&y) }

    /// Hodnota v uzlu mřížky.
    pub fn node(&self, x: i32, y: i32, z: i32) -> f64 {
        let ((tx, i), (tz, k), (by, j)) = (split(x), split(z), split(y));
        let Some(t) = self.tiles.get(&(tx, tz)) else { return self.height(f64::from(x), f64::from(z)) - f64::from(y) };
        match t.blocks.get(&by).map(|d| d[slot(i, j, k)]) {
            Some(v) if !v.is_nan() => f64::from(v),
            _ => f64::from(t.h[(k + 1) * PAD + i + 1]) - f64::from(y),
        }
    }

    /// Hustota v libovolném bodě, kladná uvnitř země.
    pub fn density(&self, p: [f64; 3]) -> f64 {
        if !self.is_dug(p[0], p[2], 1.0) { return self.height(p[0], p[2]) - p[1]; }
        let f = p.map(f64::floor);
        let (u, v, w) = (p[0] - f[0], p[1] - f[1], p[2] - f[2]);
        let (x, y, z) = (f[0] as i32, f[1] as i32, f[2] as i32);
        let n = |a: i32, b: i32, c: i32| self.node(x + a, y + b, z + c);
        let side = |c: i32| lerp(lerp(n(0, 0, c), n(1, 0, c), u), lerp(n(0, 1, c), n(1, 1, c), u), v);
        lerp(side(0), side(1), w)
    }

    /// Kterým směrem hmoty přibývá.
    pub fn gradient(&self, p: [f64; 3]) -> [f64; 3] {
        const E: f64 = 0.35;
        std::array::from_fn(|i| {
            let (mut a, mut b) = (p, p);
            a[i] += E;
            b[i] -= E;
            (self.density(a) - self.density(b)) / (2.0 * E)
        })
    }

    /// Podlaha pod bodem, i v jeskyni.
    pub fn floor(&self, x: f64, y: f64, z: f64) -> f64 {
        if !self.is_dug(x, z, 1.0) { return self.height(x, z); }
        let inside = |q: f64| self.density([x, q, z]) > 0.0;
        let mut q = y + 0.4;
        if inside(q) {
            for _ in 0..12 { if !inside(q) { break; } q += 0.25; }
            return q;
        }
        for _ in 0..400 {
            q -= 0.25;
            if inside(q) {
                let (mut a, mut b) = (q, q + 0.25);
                for _ in 0..6 { let m = (a + b) / 2.0; if inside(m) { a = m; } else { b = m; } }
                return b;
            }
        }
        q
    }

    /// Kolik oblohy je z místa vidět: 1 venku, 0 v tunelu.
    pub fn sky(&self, x: f64, y: f64, z: f64) -> f64 {
        if !self.is_dug(x, z, 4.0) { return if y < self.height(x, z) - 1.0 { 0.0 } else { 1.0 }; }
        let open = [(0.0, 0.0), (2.5, 0.0), (-2.5, 0.0), (0.0, 2.5), (0.0, -2.5)].iter().filter(|(a, b)| {
            let (top, mut q) = ((self.height(x + a, z + b) + 1.0).max(y + 1.0), y + 0.3);
            while q < top && q < y + 40.0 { if self.density([x + a, q, z + b]) > 0.0 { return false; } q += 0.9; }
            true
        }).count();
        open as f64 / 5.0
    }

    /// Kde paprsek narazí na zem. Vrací vzdálenost, nebo nic.
    pub fn ray(&self, eye: [f64; 3], dir: [f64; 3], far: f64) -> Option<f64> {
        let mut t = 0.4;
        while t < far {
            let p: [f64; 3] = std::array::from_fn(|i| eye[i] + dir[i] * t);
            if self.density(p) > 0.0 { return Some(t); }
            t += 0.3;
        }
        None
    }

    /// Z čeho je zem v hloubce `deep` pod původním povrchem.
    pub fn matter(&self, x: f64, y: f64, z: f64, deep: f64) -> Matter {
        let (a, b, ores) = (&self.a, &self.b, &self.planet.ores);
        if deep < 2.6 + a.at(x / 9.0, z / 9.0) * 1.2 { return Matter::Soil; }
        if deep > 3.5 && !ores.is_empty() {
            let v = a.at(x / 11.0 + 31.0, z / 11.0 + y / 23.0) * 0.62 + b.at(y / 8.0, (x + z) / 15.0) * 0.58 + a.at(y / 9.0 + 7.0, (z - x) / 13.0) * 0.35;
            if v > 0.5 {
                let mut q = (b.at(x / 75.0, z / 75.0 + y / 30.0) * 0.75 + 0.5).clamp(0.0, 0.999) * ores.iter().fold(0.0, |s, o| s + o.1);
                return Matter::Ore(ores.iter().position(|o| { q -= o.1; q < 0.0 }).unwrap_or(0));
            }
        }
        Matter::Rock
    }

    /// Vykousne nebo přidá kouli hmoty.
    pub fn carve(&mut self, c: [f64; 3], r: f64, dig: bool) -> Bite {
        let reach = r + 1.5;
        let lo = c.map(|v| (v - reach).floor() as i32);
        let hi = c.map(|v| (v + reach).ceil() as i32);
        let mut bite = Bite { ores: vec![0; self.planet.ores.len()], ..Bite::default() };
        for tz in split(lo[2] - 1).0..=split(hi[2] + 1).0 { for tx in split(lo[0] - 1).0..=split(hi[0] + 1).0 { self.open_tile(tx, tz); } }
        for z in lo[2]..=hi[2] { for x in lo[0]..=hi[0] {
            let ((tx, i), (tz, k)) = (split(x), split(z));
            let base = f64::from(self.tiles[&(tx, tz)].h[(k + 1) * PAD + i + 1]);
            for y in lo[1]..=hi[1] {
                let (fx, fy, fz) = (f64::from(x), f64::from(y), f64::from(z));
                let d = r - (fx - c[0]).hypot(fy - c[1]).hypot(fz - c[2]);
                if d < -1.5 { continue; }
                let old = self.node(x, y, z);
                let v = if dig { old.min(-d) } else { old.max(d) };
                if v == old { continue; }
                let (by, j) = split(y);
                self.block_mut(tx, tz, by)[slot(i, j, k)] = v as f32;
                if dig && old > 0.0 && v <= 0.0 {
                    bite.changed += 1;
                    match self.matter(fx, fy, fz, base - fy) { Matter::Soil => bite.soil += 1, Matter::Rock => bite.rock += 1, Matter::Ore(o) => bite.ores[o] += 1 }
                } else if !dig && old <= 0.0 && v > 0.0 { bite.changed += 1; }
            }
        } }
        bite
    }

    /// Vytlačí postavu ze země. Postava jsou tři koule nad sebou. Vrací, jestli stojí na podlaze.
    pub fn push_out(&self, body: &mut Body) -> bool {
        const R: f64 = 0.42;
        let mut floor = false;
        for _ in 0..3 {
            let mut free = true;
            for up in [0.42, 0.98, 1.5] {
                let p = [body.at[0], body.at[1] + up, body.at[2]];
                let d = self.density(p);
                if d < -3.0 { continue; }
                let g = self.gradient(p);
                let l = match g[0].hypot(g[1]).hypot(g[2]) { l if l > 0.0 => l, _ => 1.0 };
                let deep = d / l.max(0.35) + R;
                if deep <= 0.0 { continue; }
                let n = g.map(|q| -q / l);
                let push = deep.min(0.45);
                for i in 0..3 { body.at[i] += n[i] * push; }
                let v = body.speed[0] * n[0] + body.speed[1] * n[1] + body.speed[2] * n[2];
                if v < 0.0 { for i in 0..3 { body.speed[i] -= v * n[i]; } }
                floor |= n[1] > 0.55;
                if deep > 0.004 { free = false; }
            }
            if free { break; }
        }
        floor
    }

    /// Síť jednoho bloku: poloha, směr, barva, světlo a podíl materiálů. Prázdná, když blokem nevede povrch.
    pub fn block_mesh(&self, tx: i32, tz: i32, by: i32, out: &mut Vec<f32>) {
        const N: usize = PAD;
        out.clear();
        let Some(t) = self.tiles.get(&(tx, tz)) else { return };
        let (x0, y0, z0) = (tx * SIDE - 1, by * SIDE - 1, tz * SIDE - 1);
        let at = |i: usize, j: usize, k: usize| (j * N + k) * N + i;
        // sousední bloky se vyhledají jednou
        let near: Vec<Option<&Vec<f32>>> = (0..27).map(|q| self.block(tx + q / 9 - 1, tz + q % 3 - 1, by + q / 3 % 3 - 1)).collect();
        let part = |q: usize| match q { 0 => (0, TILE - 1), q if q <= TILE => (1, q - 1), q => (2, q - TILE - 1) };
        let mut grid = vec![0f32; N * N * N];
        let (mut plus, mut minus) = (false, false);
        for k in 0..N { for i in 0..N {
            let h = f64::from(t.h[k * N + i]);
            let ((a, li), (c, lk)) = (part(i), part(k));
            for j in 0..N {
                let (b, lj) = part(j);
                let w = match near[a * 9 + b * 3 + c].map(|d| d[slot(li, lj, lk)]) { Some(v) if !v.is_nan() => v, _ => (h - f64::from(y0) - j as f64) as f32 };
                grid[at(i, j, k)] = w;
                if w > 0.0 { plus = true; } else { minus = true; }
            }
        } }
        if !plus || !minus { return; }
        // nejvyšší pevné pole ve sloupci rozhoduje o světle
        let mut top = vec![0i32; N * N];
        for k in 0..N { for i in 0..N {
            let (x, z) = (x0 + i as i32, z0 + k as i32);
            let mut y = f64::from(t.h[k * N + i]).ceil() as i32 + 1;
            if self.tiles.contains_key(&(split(x).0, split(z).0)) { for _ in 0..90 { if self.node(x, y, z) > 0.0 { break; } y -= 1; } } else { y -= 1; }
            top[k * N + i] = y;
        } }
        let g = |q: usize| f64::from(grid[q]);
        let pos = |e: usize| [e % N, e / (N * N), e / N % N];
        let slope = |[i, j, k]: [usize; 3]| {
            let m = N - 1;
            [g(at((i + 1).min(m), j, k)) - g(at(i.saturating_sub(1), j, k)), g(at(i, (j + 1).min(m), k)) - g(at(i, j.saturating_sub(1), k)), g(at(i, j, (k + 1).min(m))) - g(at(i, j, k.saturating_sub(1)))]
        };
        let corner: [usize; 8] = std::array::from_fn(|q| (q >> 1 & 1) * N * N + (q >> 2 & 1) * N + (q & 1));
        let p = &self.planet;
        // bod na hraně mřížky se počítá jednou a sdílí ho všechny plošky kolem
        let mut points: Vec<[f32; STRIDE]> = Vec::new();
        let mut known = vec![u32::MAX; N * N * N * 8];
        let mut cut = |a: usize, b: usize, points: &mut Vec<[f32; STRIDE]>| -> usize {
            let (low, high) = (a.min(b), a.max(b));
            let way = corner.iter().position(|c| *c == high - low).unwrap_or(0);
            let key = low * 8 + way;
            if known[key] != u32::MAX { return known[key] as usize; }
            let (pa, pb, va, vb) = (pos(a), pos(b), g(a), g(b));
            let f = va / (va - vb);
            let (ga, gb) = (slope(pa), slope(pb));
            let q: [f64; 3] = std::array::from_fn(|i| lerp(pa[i] as f64, pb[i] as f64, f));
            let raw: [f64; 3] = std::array::from_fn(|i| -lerp(ga[i], gb[i], f));
            let n = if raw[0].hypot(raw[1]).hypot(raw[2]) > 1e-4 { unit(raw) } else { [0.0, 1.0, 0.0] };
            let (x, y, z) = (f64::from(x0) + q[0], f64::from(y0) + q[1], f64::from(z0) + q[2]);
            let (i, k) = ((q[0].floor() as usize).min(N - 2), (q[2].floor() as usize).min(N - 2));
            let (u, w) = (q[0] - i as f64, q[2] - k as f64);
            let h = |i: usize, k: usize| f64::from(t.h[k * N + i]);
            let base = lerp(lerp(h(i, k), h(i + 1, k), u), lerp(h(i, k + 1), h(i + 1, k + 1), u), w);
            let deep = base - y;
            let (mut open, mut all) = (0.0, 0.0);
            let round = |v: f64| (v + 0.5).floor() as i32;
            for m in -2..=2 { for l in -2..=2 {
                let (i, k) = (round(q[0]) + l, round(q[2]) + m);
                if i < 0 || k < 0 || i >= N as i32 || k >= N as i32 { continue; }
                all += 1.0;
                if f64::from(top[k as usize * N + i as usize]) <= y + 1.3 { open += 1.0; }
            } }
            let (color, parts): (Color, [f64; 4]) = if deep.abs() < 0.3 {
                let c = self.ground(x, z, base, n[1]);
                ([c[0], c[1], c[2]], [c[4], c[5], c[6], c[7]])
            } else if deep < 0.0 { (mix(p.soil, p.rock[0], 0.25), [0.0, 1.0, 0.0, 0.0]) } else {
                match self.matter(f64::from(round(x)), f64::from(round(y)), f64::from(round(z)), deep) {
                    Matter::Soil => (p.soil, [0.0, 1.0, 0.0, 0.0]),
                    Matter::Rock => (mix(p.rock[0], p.rock[1], (0.45 + self.b.at(x / 6.0, y / 3.0 + z / 9.0) * 0.6).clamp(0.0, 1.0)), [0.0, 0.0, 1.0, 0.0]),
                    Matter::Ore(o) => (mix(p.ores[o].0, p.rock[0], 0.12), [0.0, 0.0, 1.0, 0.0]),
                }
            };
            // dvojnásobně dlouhý směr znamená suchou jeskyni, kam nezasahuje mořská hladina
            let s = if deep > 0.25 && base > p.sea + 0.3 { 2.0 } else { 1.0 };
            points.push([q[0] - 1.0, q[1] - 1.0, q[2] - 1.0, n[0] * s, n[1] * s, n[2] * s, color[0], color[1], color[2], open / all, parts[0], parts[1], parts[2], parts[3]].map(|v| v as f32));
            known[key] = points.len() as u32 - 1;
            points.len() - 1
        };
        for j in 1..=TILE { for k in 1..=TILE { for i in 1..=TILE {
            let o = at(i, j, k);
            let solid = corner.iter().filter(|c| grid[o + **c] > 0.0).count();
            if solid == 0 || solid == 8 { continue; }
            for tet in TETS {
                let v = tet.map(|q| o + corner[q]);
                let (inn, ext): (Vec<usize>, Vec<usize>) = v.iter().partition(|q| grid[**q] > 0.0);
                if inn.is_empty() || ext.is_empty() { continue; }
                let middle = |l: &[usize]| l.iter().fold([0.0; 3], |s, e| { let p = pos(*e); std::array::from_fn(|i| s[i] + p[i] as f64 / l.len() as f64) });
                let (a, b) = (middle(&inn), middle(&ext));
                let face = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; // od hmoty ven
                let mut tri = |p: [usize; 3], points: &[[f32; STRIDE]]| {
                    let q = p.map(|i| &points[i]);
                    let d = |a: usize, i: usize| f64::from(q[a][i]) - f64::from(q[0][i]);
                    let n = [d(1, 1) * d(2, 2) - d(1, 2) * d(2, 1), d(1, 2) * d(2, 0) - d(1, 0) * d(2, 2), d(1, 0) * d(2, 1) - d(1, 1) * d(2, 0)];
                    let same = n[0] * face[0] + n[1] * face[1] + n[2] * face[2] >= 0.0;
                    for i in if same { [0, 1, 2] } else { [0, 2, 1] } { out.extend_from_slice(q[i]); }
                };
                match (inn.as_slice(), ext.as_slice()) {
                    ([a], [b, c, d]) => { let p = [cut(*a, *b, &mut points), cut(*a, *c, &mut points), cut(*a, *d, &mut points)]; tri(p, &points); }
                    ([a, b, c], [d]) => { let p = [cut(*a, *d, &mut points), cut(*b, *d, &mut points), cut(*c, *d, &mut points)]; tri(p, &points); }
                    ([a, b], [c, d]) => {
                        let p = [cut(*a, *c, &mut points), cut(*a, *d, &mut points), cut(*b, *d, &mut points), cut(*b, *c, &mut points)];
                        tri([p[0], p[1], p[2]], &points);
                        tri([p[0], p[2], p[3]], &points);
                    }
                    _ => {}
                }
            }
        } } }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::terrain::tests::planet;

    fn dug() -> (World, f64) {
        let mut w = World::new(21, planet(0.0));
        let top = w.height(300.0, 300.0);
        for i in 0..40 { w.carve([300.0 + f64::from(i) * 0.3, top - f64::from(i) * 0.9, 300.0], 1.8, true); }
        (w, top)
    }
    #[test]
    fn digging_makes_a_shaft() { let (w, top) = dug(); assert!(w.density([300.0, top - 1.0, 300.0]) < 0.0); assert!(w.floor(305.0, top - 15.0, 300.0) < top - 15.0); assert!(w.sky(311.0, top - 33.0, 300.0) < 0.3); assert!(w.sky(300.0, top + 2.0, 300.0) > 0.9); }
    #[test]
    fn filling_restores_ground() { let (mut w, top) = dug(); let b = w.carve([300.0, top - 2.0, 300.0], 2.0, false); assert!(b.changed > 5); assert!(w.density([300.0, top - 2.0, 300.0]) > 0.0); }
    #[test]
    fn body_is_pushed_out() { let (w, top) = dug(); let mut b = Body { at: [300.0, top - 1.0, 301.4], speed: [0.0, 0.0, 3.0] }; for _ in 0..5 { w.push_out(&mut b); } assert!(w.density([b.at[0], b.at[1] + 0.98, b.at[2]]) < 0.0); assert!(b.speed[2] < 1.0); }
    /// Každá vnitřní hrana sítě musí mít protějšek v opačném směru, jinak je ve stěně díra.
    #[test]
    fn mesh_has_no_holes() {
        let (w, _) = dug();
        let (mut mesh, mut count) = (Vec::new(), 0);
        for (tx, tz) in w.tiles.keys() { for by in -5..20 {
            w.block_mesh(*tx, *tz, by, &mut mesh);
            let mut edges: std::collections::HashMap<([i32; 3], [i32; 3]), i32> = Default::default();
            for tri in mesh.chunks(STRIDE * 3) {
                let p: Vec<[f32; 3]> = tri.chunks(STRIDE).map(|v| [v[0], v[1], v[2]]).collect();
                let k: Vec<[i32; 3]> = p.iter().map(|v| v.map(|q| (q * 2048.0).round() as i32)).collect();
                if k[0] == k[1] || k[1] == k[2] || k[0] == k[2] { continue; }
                count += 1;
                let rim = |v: &[f32; 3]| v.iter().any(|q| *q < 0.001 || *q > 15.999);
                for i in 0..3 { let j = (i + 1) % 3; if rim(&p[i]) && rim(&p[j]) { continue; } if k[i] < k[j] { *edges.entry((k[i], k[j])).or_default() += 1 } else { *edges.entry((k[j], k[i])).or_default() -= 1 } }
            }
            assert!(edges.values().all(|v| *v == 0));
        } }
        assert!(count > 1000);
    }
}