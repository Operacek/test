//! Hlavní postava: hrdina v ryté zbroji s kožešinou, vlněným pláštěm a mečem na zádech. Výška 1,86 m, hledí k +z.
use super::*;

const SHOULDER: V = [0.188, 1.478, -0.012];
const ELBOW: V = [0.372, 1.245, -0.03];
const WRIST: V = [0.505, 1.025, 0.045];
const HIP: V = [0.092, 0.955, 0.0];
const KNEE: V = [0.118, 0.515, 0.018];
const ANKLE: V = [0.135, 0.095, -0.022];
const EYE: V = [0.0322, 1.7325, 0.0665];

// ---------- Tělo ----------
fn torso(p: V) -> f64 {
    let q = flip(p);
    let mut d = egg(p, [0.0, 1.335, -0.008], [0.168, 0.205, 0.118]);
    d = join(d, egg(q, [0.072, 1.395, 0.062], [0.082, 0.062, 0.052]), 0.05);
    d = join(d, egg(q, [0.1, 1.33, -0.07], [0.085, 0.14, 0.055]), 0.06);
    d = join(d, egg(p, [0.0, 1.13, 0.004], [0.137, 0.17, 0.095]), 0.1);
    d = join(d, egg(p, [0.0, 0.975, -0.004], [0.158, 0.115, 0.112]), 0.08);
    join(d, limb(q, [0.05, 1.53, -0.03], [0.17, 1.492, -0.018], 0.046, 0.05), 0.05)
}
fn arm(q: V) -> f64 {
    let mut d = egg(q, [0.205, 1.468, -0.012], [0.07, 0.075, 0.07]);
    d = join(d, limb(q, SHOULDER, ELBOW, 0.056, 0.043), 0.04);
    d = join(d, egg(q, [0.283, 1.365, 0.008], [0.05, 0.072, 0.043]), 0.03);
    d = join(d, limb(q, ELBOW, WRIST, 0.045, 0.029), 0.025);
    join(d, egg(q, [0.412, 1.185, -0.012], [0.046, 0.072, 0.044]), 0.03)
}
fn leg(q: V) -> f64 {
    let mut d = limb(q, HIP, KNEE, 0.094, 0.058);
    d = join(d, egg(q, [0.115, 0.78, 0.03], [0.072, 0.15, 0.062]), 0.05);
    d = join(d, limb(q, KNEE, ANKLE, 0.055, 0.037), 0.03);
    join(d, egg(q, [0.128, 0.37, -0.03], [0.053, 0.11, 0.055]), 0.04)
}
fn neck(p: V) -> f64 {
    let d = limb(p, [0.0, 1.655, -0.022], [0.0, 1.5, -0.022], 0.055, 0.064);
    join(d, limb(flip(p), [0.056, 1.675, -0.012], [0.014, 1.5, 0.038], 0.014, 0.013), 0.025)
}
/// Obličej a hlava. Oči jsou ve výšce 1,733 m.
fn face(p: V) -> f64 {
    let q = flip(p);
    let mut d = egg(p, [0.0, 1.765, -0.012], [0.0755, 0.096, 0.097]);
    d = join(d, egg(p, [0.0, 1.705, 0.03], [0.058, 0.082, 0.06]), 0.035);
    d = join(d, limb(q, [0.054, 1.69, -0.004], [0.026, 1.632, 0.055], 0.016, 0.015), 0.022); // čelist
    d = join(d, egg(p, [0.0, 1.63, 0.07], [0.023, 0.016, 0.018]), 0.022); // brada
    d = join(d, egg(q, [0.0445, 1.708, 0.053], [0.02, 0.012, 0.021]), 0.02); // lícní kost
    d = join(d, limb(q, [0.006, 1.7485, 0.0815], [0.046, 1.7525, 0.063], 0.0095, 0.007), 0.016); // nadočnicový oblouk
    d = cut(d, egg(q, [0.0325, 1.731, 0.092], [0.0195, 0.0125, 0.019]), 0.014); // důlek
    d = cut(d, egg(q, [0.041, 1.672, 0.072], [0.012, 0.02, 0.006]), 0.026); // propadlá tvář
    d = join(d, limb(p, [0.0, 1.742, 0.0815], [0.0, 1.7, 0.1045], 0.0062, 0.0086), 0.014); // nos
    d = join(d, egg(p, [0.0, 1.6945, 0.1045], [0.0105, 0.0092, 0.0112]), 0.007);
    d = join(d, egg(q, [0.0112, 1.69, 0.0935], [0.0068, 0.0068, 0.0092]), 0.006);
    d = cut(d, egg(q, [0.0058, 1.6838, 0.0985], [0.0032, 0.0036, 0.0058]), 0.003);
    d = join(d, egg(p, [0.0, 1.664, 0.0705], [0.033, 0.019, 0.018]), 0.02); // ústa vystupují
    let curve = q[0] * q[0] * 6.0;
    let m = [p[0], p[1] + curve * 0.35, p[2] + curve * 1.6];
    d = join(d, egg(m, [0.0, 1.6693, 0.0862], [0.0265, 0.0038, 0.0056]), 0.006);
    d = join(d, egg(m, [0.0, 1.6607, 0.0852], [0.0215, 0.0047, 0.0062]), 0.006);
    d = cut(d, egg(m, [0.0, 1.6653, 0.0945], [0.028, 0.0009, 0.0085]), 0.0022);
    d = cut(d, egg(p, [0.0, 1.6795, 0.0995], [0.0032, 0.0075, 0.0045]), 0.005);
    // víčka obepínají oko, štěrbina je mandlová
    let lid = ball(q, EYE, 0.0147);
    let (ex, ey) = ((q[0] - EYE[0]) / 0.0142, (q[1] - EYE[1] + 0.0006 + (q[0] - EYE[0]) * 0.06) / 0.0049);
    let slit = (ex * ex + ey * ey).sqrt() - 1.0;
    d = join(d, cut(lid, (slit * 0.0049).max(0.07 - q[2]), 0.0012), 0.0055);
    d = cut(d, (slit * 0.0049).max(0.0725 - q[2]), 0.001);
    // uši
    let e = Frame::new([0.0755, 1.722, -0.008], [0.12, 1.0, -0.14], [0.45, 0.0, 0.9]).local(q);
    let mut ear = egg(e, [0.0, 0.0, 0.0], [0.0075, 0.031, 0.0185]);
    ear = cut(ear, egg(e, [0.007, 0.003, 0.002], [0.0065, 0.02, 0.0105]), 0.004);
    ear = join(ear, egg(e, [0.002, -0.001, 0.0125], [0.004, 0.006, 0.0042]), 0.004);
    d = join(d, ear, 0.006);
    join(d, neck(p), 0.03) + rough(mul(p, 420.0), 2) * 0.00012
}
fn hand_frame() -> Frame { Frame::new(WRIST, sub(WRIST, ELBOW), [-0.75, -0.35, 0.55]) }
fn hand(q: V) -> f64 {
    let p = hand_frame().local(q);
    let mut d = block(p, [0.0, 0.046, 0.0], [0.039, 0.046, 0.0155], 0.014);
    d = join(d, egg(p, [0.026, 0.03, 0.008], [0.02, 0.032, 0.016]), 0.014);
    for (i, l) in [0.92, 1.05, 1.0, 0.82].into_iter().enumerate() {
        let (x, c) = (0.0285 - i as f64 * 0.019, 0.35 + i as f64 * 0.07);
        let a = [x, 0.088, 0.0];
        let b = add(a, mul([x * 0.12, 1.0, c * 0.5], 0.036 * l));
        let g = add(b, mul([0.0, 0.86, c + 0.25], 0.024 * l));
        let t = add(g, mul([0.0, 0.66, c + 0.5], 0.018 * l));
        d = join(d, path(p, &[(a, 0.0108), (b, 0.0102), (g, 0.0094), (t, 0.008)], 0.003), 0.006);
        d = join(d, ball(p, b, 0.0112), 0.003);
    }
    let thumb = path(p, &[([0.034, 0.02, 0.006], 0.014), ([0.056, 0.05, 0.016], 0.0122), ([0.063, 0.077, 0.026], 0.0105), ([0.06, 0.097, 0.036], 0.0085)], 0.004);
    join(d, thumb, 0.012)
}
fn foot(q: V) -> f64 {
    let mut d = limb(q, [0.136, 0.075, -0.03], [0.158, 0.046, 0.11], 0.047, 0.036);
    d = join(d, egg(q, [0.135, 0.05, -0.048], [0.042, 0.048, 0.045]), 0.03);
    d = join(d, egg(q, [0.163, 0.038, 0.15], [0.043, 0.032, 0.05]), 0.03);
    meet(d, 0.004 - q[1], 0.004)
}

// ---------- Zbroj ----------
/// Rytina: spirálové úponky, hodnota 0 až 1.
fn filigree(u: f64, v: f64) -> f64 {
    let (a, b) = (u * 62.0, v * 62.0);
    let w = (a + (b * 1.7).sin() * 0.55).sin() * (b - (a * 1.3).sin() * 0.6).cos();
    ramp(0.5, 0.16, (w * 2.6).sin().abs())
}
fn cuirass(p: V) -> f64 {
    let d = join(torso(p) - 0.026, egg(p, [0.0, 1.35, 0.075], [0.125, 0.16, 0.085]), 0.06);
    d - 0.007 * ramp(0.03, 0.0, p[0].abs()) * ramp(0.0, 0.1, p[2]) * ramp(1.12, 1.2, p[1])
}
/// Obrys kyrysu: výstřih, průramky a pas do špičky.
fn cuirass_edge(p: V) -> f64 {
    let q = flip(p);
    let top = p[1] - 1.505 + ramp(0.09, 0.0, q[0]) * if p[2] > 0.0 { 0.062 } else { 0.02 };
    let low = 1.135 - ramp(0.13, 0.0, q[0]) * 0.055 - p[1];
    let hole = 0.098 - len([q[0] - 0.232, (p[1] - 1.445) * 0.8, 0.0]);
    top.max(low).max(hole)
}
/// Dvojitá rytá linka podél okraje.
fn lines(c: f64) -> f64 { ramp(0.0022, 0.0007, (c + 0.015).abs()).max(ramp(0.0017, 0.0005, (c + 0.0205).abs())) }
/// Stopy po kladivu a promáčkliny.
fn dents(p: V) -> f64 { rough(mul(p, 34.0), 3) * 0.0011 - ramp(0.45, 0.75, noise(mul(p, 21.0))) * 0.0013 }
fn cuirass_art(p: V) -> f64 { lines(cuirass_edge(p)) }
/// Jeden plát náramenice: část skořepiny elipsoidu a její okraj.
fn lame(q: V, n: usize) -> (f64, f64) {
    let i = n as f64;
    let p = Frame::new([0.212 + i * 0.033, 1.512 - i * 0.036, -0.012], [0.62 + i * 0.1, 0.78 - i * 0.12, 0.0], [0.0, 0.0, 1.0]).local(q);
    (egg(p, [0.0, -0.055, 0.0], [0.108 - i * 0.006, 0.112, 0.122 - i * 0.007]), 0.004 + i * 0.002 - p[1] - p[2] * p[2] * 1.6)
}
fn lame_art(q: V, n: usize) -> f64 { lines(lame(q, n).1) }
/// Šosy: tři pláty na každé straně. Vrací povrch a okraje plátů.
fn tassets(q: V) -> (f64, [(f64, f64); 3]) {
    let s = join(torso(q), leg(q), 0.06) - 0.05 - ramp(1.0, 0.76, q[1]) * 0.016;
    let a = q[0].atan2(q[2] + 0.02);
    (s, [(0.62, 0.36, 0.765), (1.42, 0.4, 0.79), (2.2, 0.36, 0.835)].map(|(m, w, low): (f64, f64, f64)| { let u = (a - m) / w; (((u.abs() - 1.0) * 0.075).max(low + u * u * 0.055 - q[1]).max(q[1] - 1.022), u) }))
}
fn bracer(q: V) -> (V, f64) {
    let p = Frame::new(ELBOW, sub(WRIST, ELBOW), [-0.5, 0.1, 0.85]).local(q);
    (p, arm(q) - 0.0125 - ramp(0.07, 0.02, p[1]) * 0.006 - ramp(0.19, 0.25, p[1]) * 0.006)
}
fn greave(q: V) -> (f64, f64) { (leg(q) - 0.0145 - ramp(0.2, 0.11, q[1]) * 0.008, q[0] - 0.122) }
fn knee(q: V) -> (V, f64) { let k = Frame::new([0.118, 0.518, 0.045], [0.0, 1.0, 0.05], [0.0, 0.0, 1.0]).local(q); (k, egg(k, [0.0, 0.0, 0.0], [0.061, 0.063, 0.05])) }
/// Plášť: list látky se záhyby, které dolů houstnou.
fn cloak_line(x: f64, y: f64) -> f64 {
    let t = ((1.5 - y) / 1.3).clamp(0.0, 1.0);
    -0.125 - 0.055 * t - 0.16 * t * t - 0.05 * ramp(0.12, 0.36, t) * ramp(0.95, 0.5, t) + (x * 24.0 + (y * 3.0).sin() * 0.6).sin() * (0.006 + 0.03 * t) + (x * 51.0 + 1.3 + y * 2.2).sin() * 0.011 * t + x * x * lerp(1.15, 0.5, t)
}
fn cloak_width(y: f64) -> f64 { lerp(0.185, 0.335, ((1.5 - y) / 1.3).clamp(0.0, 1.0).powf(0.8)) }

// ---------- Barvy ----------
const STEEL: u32 = 0x7f8389;
const DARK: u32 = 0x4b5058;
const GOLD: u32 = 0x94703a;
const RED: u32 = 0x4e1618;
const BROWN: u32 = 0x4a2f1f;
const BLUE: u32 = 0x1f2c38;
fn plain(c: u32, rough_: f64, metal: f64) -> Color {
    let c = rgb(c);
    Box::new(move |p, _| Paint { color: mul(c, 1.0 + rough(mul(p, 22.0), 3) * 0.3), rough: (rough_ + rough(mul(p, 48.0), 2) * 0.12).clamp(0.05, 1.0), metal })
}
/// Ocel s černěnou rytinou.
fn etched(art: impl Fn(V) -> f64 + Sync + Send + 'static) -> Color {
    Box::new(move |p, _| { let g = art(p); Paint { color: mix(mul(rgb(STEEL), 0.93 + rough(mul(p, 19.0), 3) * 0.3), rgb(0x2a2622), g * 0.75), rough: 0.4 + rough(mul(p, 30.0), 4) * 0.36 + g * 0.27, metal: 1.0 } })
}
fn part(name: &'static str, stuff: Stuff, low: V, high: V, cell: f64, shape: impl Fn(V) -> f64 + Sync + Send + 'static, paint: Color) -> Part { Part { name, stuff, low, high, cell, shape: Box::new(shape), paint } }
/// Totéž vlevo i vpravo.
fn pair(name: &'static str, stuff: Stuff, low: V, high: V, cell: f64, shape: impl Fn(V) -> f64 + Sync + Send + 'static, paint: Color) -> Part { part(name, stuff, [-high[0], low[1], low[2]], high, cell, move |p| shape(flip(p)), paint) }

pub fn parts() -> Vec<Part> { let mut l = clothes(); l.extend(armor()); l.extend(limbs()); l.extend(sword()); l }

/// Vysochaná hlava. Nahradil ji sken s opravdovými vlasy, viz modely/hlava.js.
#[allow(dead_code)]
fn head() -> Vec<Part> {
    let flow = |p: V| p[0].atan2(p[1] - 1.69);
    let strands = move |p: V, a: f64| { let w = noise(mul(p, 26.0)) * 0.55 + noise(mul(p, 75.0)) * 0.16; ridge(a * 4.6 + w) * 0.0062 + ridge(a * 13.0 + w * 2.2) * 0.0032 + ridge(a * 21.0 + w * 3.4) * 0.0016 };
    vec![
        part("hlava", Stuff::Skin, [-0.095, 1.5, -0.12], [0.095, 1.875, 0.125], 0.0021, face, Box::new(|p, n| {
            let q = flip(p);
            let mut c = mul(rgb(0xa9785a), 1.0 + rough(mul(p, 55.0), 3) * 0.16);
            let red = ramp(0.03, 0.0, len(sub(q, [0.045, 1.702, 0.062]))) * 0.2 + ramp(0.018, 0.0, len(sub(p, [0.0, 1.694, 0.105]))) * 0.55 + ramp(0.02, 0.004, len(sub(q, [0.083, 1.722, -0.012]))) * 0.35;
            c = mix(c, rgb(0x9c5441), red);
            let lip = ramp(0.0075, 0.003, (p[1] - 1.665 + q[0] * q[0] * 2.0).abs()) * ramp(0.0245, 0.018, q[0]) * ramp(0.07, 0.082, p[2]);
            c = mix(c, rgb(0x9a4f43), lip * 0.85);
            c = mix(c, rgb(0x7d4a3c), ramp(0.021, 0.012, len(sub(q, add(EYE, [0.0, -0.001, 0.008])))) * 0.5);
            let stub = ramp(1.685, 1.665, p[1] - (q[0] - 0.02).max(0.0) * 0.5) * ramp(1.56, 1.6, p[1]) * ramp(-0.01, 0.03, p[2]) * (1.0 - lip);
            c = mix(c, rgb(0x5b4638), stub * 0.5);
            let scar = (p[0] - 0.047 - (p[1] - 1.71) * 0.16).abs();
            c = mix(c, rgb(0xc99a83), ramp(0.0022, 0.0006, scar) * ramp(1.682, 1.688, p[1]) * ramp(1.722, 1.716, p[1]) * ramp(0.0, 0.2, n[2]) * 0.7);
            Paint { color: c, rough: 0.46 + rough(mul(p, 70.0), 2) * 0.1 - lip * 0.12, metal: 0.0 }
        })),
        pair("oči", Stuff::Eye, [0.017, 1.717, 0.05], [0.048, 1.748, 0.082], 0.0011, |q| join(ball(q, EYE, 0.0131), ball(q, add(EYE, [-0.0006, 0.0, 0.0062]), 0.0078), 0.002), Box::new(|p, _| {
            let q = flip(p);
            let r = (q[0] - EYE[0] + 0.0008).hypot(q[1] - EYE[1] - 0.0002);
            let a = (q[1] - EYE[1]).atan2(q[0] - EYE[0]);
            let iris = mix(rgb(0x4f6a66), rgb(0x1c3138), (ramp(0.0025, 0.0062, r) + (a * 23.0).sin() * 0.18).clamp(0.0, 1.0));
            let white = mix(rgb(0xb9aea4), rgb(0x946a5e), ramp(0.008, 0.013, r) * 0.6);
            let c = mix(iris, white, ramp(0.0058, 0.0064, r));
            Paint { color: mix([0.004; 3], c, ramp(0.0021, 0.0026, r)), rough: 0.06, metal: 0.0 }
        })),
        pair("obočí", Stuff::Hair, [0.006, 1.738, 0.05], [0.06, 1.77, 0.105], 0.0013, |q| {
            let a = (q[0] - 0.013) / 0.04;
            let y = q[1] - 1.7515 - 0.0065 * (a * 2.4).sin().max(-0.3);
            let edge = (y.abs() - 0.0029 * (1.0 - a * 0.6)).max(-a * 0.04).max((a - 1.0) * 0.04);
            meet(face(q) - 0.0013 - ridge((q[0] + y * 1.8) * 240.0) * 0.0007, edge, 0.0012)
        }, plain(0x3b281b, 0.7, 0.0)),
        part("vlasy", Stuff::Hair, [-0.125, 1.5, -0.19], [0.125, 1.92, 0.125], 0.0019, move |p| {
            let q = flip(p);
            let mut d = egg(p, [0.0, 1.782, -0.02], [0.088, 0.099, 0.107]);
            d = join(d, egg(p, [0.0, 1.678, -0.066], [0.072, 0.105, 0.046]), 0.05);
            d = join(d, egg(p, [0.0, 1.842, 0.03], [0.056, 0.035, 0.062]), 0.03);
            let front = plane(p, [0.0, 1.806 - q[0] * 0.25, 0.073 - q[0] * 0.3], [0.0, -0.72, 0.69]);
            let side = if q[1] < 1.745 { q[2] - 0.022 } else { -1.0 };
            let ear = 0.027 - len([(q[2] + 0.006) * 1.1, (q[1] - 1.72) * 0.78, 0.0]);
            d = meet(d, front, 0.012);
            d = meet(d, side, 0.008);
            d = meet(d, ear, 0.008);
            d - strands(p, flow(p)) * ramp(-0.004, 0.02, 0.006 - front) + 0.004
        }, Box::new(move |p, _| { let t = ridge(flow(p) * 13.0 + noise(mul(p, 26.0)) * 1.2); Paint { color: mix(rgb(0x1c120c), rgb(0x5a3c26), (t * 0.75 + rough(mul(p, 90.0), 2) * 0.3).clamp(0.0, 1.0)), rough: 0.5, metal: 0.0 } })),
        part("prameny", Stuff::Hair, [-0.14, 1.5, -0.22], [0.14, 1.93, 0.13], 0.0019, |p| {
            let mut d = 1e9;
            for i in 0..64 {
                let a = (f64::from(i) * 2.399).sin() * 1.15;
                let r = hash(i64::from(i), 3, 7);
                let (s, c) = a.sin_cos();
                let z = 0.062 - a.abs() * 0.045 - r * 0.05;
                let l = [([s * 0.07, 1.765 + c * 0.088, z], 0.004), ([s * 0.097, 1.772 + c * 0.108 + r * 0.008, z - 0.05], 0.0074), ([s * (0.1 + r * 0.01), 1.752 + c * 0.078 - r * 0.012, -0.088 - c.abs() * 0.022 - r * 0.008], 0.0072), ([s * (0.085 + r * 0.02), 1.635 + c * 0.03 - r * 0.045, -0.098 - r * 0.012], 0.0014)];
                d = f64::min(d, path(p, &l, 0.006));
            }
            d - ridge(p[0].atan2(p[1] - 1.69) * 19.0 + noise(mul(p, 40.0)) * 1.2) * 0.0013 * ramp(1.74, 1.79, p[1])
        }, Box::new(|p, _| Paint { color: mix(rgb(0x20140d), rgb(0x684629), (0.45 + rough(mul(p, 60.0), 2)).clamp(0.0, 1.0)), rough: 0.48, metal: 0.0 })),
        part("vousy", Stuff::Hair, [-0.085, 1.575, -0.02], [0.085, 1.715, 0.115], 0.0017, |p| {
            let q = flip(p);
            let line = q[1] - (1.661 + (q[0] - 0.03).max(0.0) * 0.92);
            let mouth = 0.0098 - len([q[0] * 0.36, p[1] - 1.6655, 0.0]);
            let stache = ((p[1] - 1.6772 + q[0] * q[0] * 7.5).abs() - 0.0052 + q[0] * 0.05).max(q[0] - 0.036).max(0.07 - p[2]);
            let area = line.max(mouth).max(-0.008 - p[2]).max(1.6 - p[1] - p[2] * 0.25).min(stache);
            let w = noise(mul(p, 40.0)) * 0.8;
            let round = p[0].atan2(p[2] + 0.02); let comb = ridge(round * 17.0 + w * 1.3 + p[1] * 14.0) * 0.0021 + ridge(round * 36.0 + w * 2.4 - p[1] * 22.0) * 0.0011; let soft = ramp(0.0, 0.016, -area);
            meet(face(p) - 0.0008 - (0.0036 + ramp(1.66, 1.615, p[1]) * 0.009 + comb) * soft, area, 0.004)
        }, Box::new(|p, _| Paint { color: mix(rgb(0x21150e), rgb(0x66432a), (ridge(p[0].atan2(p[2] + 0.02) * 36.0 + noise(mul(p, 40.0)) * 1.9 - p[1] * 22.0) * 0.7 + rough(mul(p, 140.0), 2) * 0.35).clamp(0.0, 1.0)), rough: 0.55, metal: 0.0 })),
    ]
}

fn clothes() -> Vec<Part> {
    vec![
        part("košile", Stuff::Cloth, [-0.46, 1.0, -0.17], [0.46, 1.56, 0.16], 0.0048, |p| {
            let q = flip(p);
            let along = dot(sub(q, SHOULDER), norm(sub(ELBOW, SHOULDER)));
            let folds = (ridge(along * 15.0 + noise(mul(q, 9.0)) * 0.9) * 0.007 + ridge(along * 33.0 + noise(mul(q, 14.0))) * 0.0025) * ramp(0.04, 0.1, along);
            meet(join(torso(p), arm(q), 0.05) - 0.012 - folds, (q[0] - 0.43).max(p[1] - 1.525 + (0.1 - q[0]).max(0.0) * 0.55), 0.01).min(meet(neck(p) - 0.0125 - ridge(p[1] * 42.0) * 0.0016, (p[1] - 1.578 + p[2] * 0.22).max(1.47 - p[1]), 0.006))
        }, plain(BLUE, 0.88, 0.0)),
        part("kroužky", Stuff::Chain, [-0.27, 0.76, -0.18], [0.27, 1.2, 0.18], 0.0045, |p| {
            let a = p[0].atan2(p[2]);
            let loose = ramp(1.0, 0.8, p[1]);
            let d = join(torso(p), leg(flip(p)), 0.08) - 0.015 - ramp(1.19, 1.13, p[1]) * 0.012 - loose * 0.018 - (a * 9.0).sin() * 0.006 * loose;
            meet(d, (0.825 + (a * 14.0).sin().abs() * 0.018 - p[1]).max(p[1] - 1.17), 0.003)
        }, plain(0x7c8086, 0.42, 1.0)),
        part("kalhoty", Stuff::Leather, [-0.22, 0.36, -0.14], [0.22, 1.02, 0.14], 0.0052, |p| {
            let q = flip(p);
            let d = join(leg(q), egg(p, [0.0, 0.97, -0.004], [0.158, 0.1, 0.112]), 0.04) - 0.007;
            d - ridge(p[1] * 17.0 + noise(mul(q, 11.0)) * 1.1) * 0.005 * (ramp(0.68, 0.58, p[1]) + ramp(0.84, 0.94, p[1]))
        }, plain(0x33271f, 0.72, 0.0)),
        part("kožešina", Stuff::Fur, [-0.235, 1.43, -0.2], [0.235, 1.63, 0.1], 0.0031, |p| {
            let d = path(flip(p), &[([0.0, 1.535, -0.118], 0.045), ([0.085, 1.54, -0.1], 0.046), ([0.15, 1.535, -0.035], 0.04), ([0.125, 1.5, 0.045], 0.026)], 0.03);
            let (a, w) = (p[0].atan2(p[2] + 0.02), noise(mul(p, 24.0)) * 0.9);
            d - ridge(a * 9.0 + w + p[1] * 9.0) * 0.005 - ridge(a * 31.0 + w * 2.5 + p[1] * 26.0) * 0.006 - ridge(a * 88.0 + w * 4.0 + p[1] * 60.0) * 0.0026
        }, Box::new(|p, _| { let (a, w) = (p[0].atan2(p[2] + 0.02), noise(mul(p, 24.0)) * 0.9); let s = ridge(a * 31.0 + w * 2.5 + p[1] * 26.0); Paint { color: mix(rgb(0x2b211a), rgb(0x8f7a62), (s * 0.8 + noise(mul(p, 12.0)) * 0.2).clamp(0.0, 1.0)), rough: 0.92, metal: 0.0 } })),
        part("plášť", Stuff::Cloth, [-0.42, 0.13, -0.5], [0.42, 1.53, 0.06], 0.0056, |p| {
            let (x, y, e) = (p[0], p[1], 0.004);
            let z = cloak_line(x, y);
            let g = [(cloak_line(x + e, y) - z) / e, (cloak_line(x, y + e) - z) / e];
            let d = (p[2] - z).abs() / (1.0 + g[0] * g[0] + g[1] * g[1]).sqrt() - 0.0062;
            let low = 0.2 + (x * 24.0).sin() * 0.012 + noise([x * 30.0, 0.0, 0.0]) * 0.012 - y;
            meet(d, (x.abs() - cloak_width(y) - (y * 9.0).sin() * 0.006).max(low).max(y - 1.515), 0.003)
        }, Box::new(|p, _| {
            let (x, y) = (p[0], p[1]);
            let edge = (cloak_width(y) - x.abs()).min(y - 0.215);
            let band = ramp(0.03, 0.027, edge) * ramp(0.012, 0.015, edge) * ramp(0.3, 0.5, ((y * 130.0).sin() * (x * 130.0).sin()).abs());
            let c = mix(mul(rgb(RED), 1.0 + rough(mul(p, 18.0), 3) * 0.35), rgb(0x3a2a20), ramp(0.5, 0.2, y) * 0.55);
            Paint { color: mix(c, rgb(0xb58c42), band * 0.85), rough: 0.9, metal: 0.0 }
        })),
        part("suknice", Stuff::Cloth, [-0.1, 0.5, 0.08], [0.1, 1.04, 0.26], 0.0034, |p| {
            let t = ((1.03 - p[1]) / 0.5).clamp(0.0, 1.0);
            let z = 0.145 + 0.028 * t + (p[0] * 62.0 + 0.5).sin() * 0.009 * t + (p[1] * 11.0).sin() * 0.003 - p[0] * p[0] * 1.6;
            meet(((p[2] - z).abs() - 0.0052) * 0.8, (p[0].abs() - 0.066 - t * 0.016).max(0.545 + p[0].abs() * 0.45 - p[1]).max(p[1] - 1.03), 0.002)
        }, Box::new(|p, _| {
            let t = ((1.03 - p[1]) / 0.5).clamp(0.0, 1.0);
            let edge = (0.066 + t * 0.016 - p[0].abs()).min(p[1] - 0.545 - p[0].abs() * 0.45);
            let (x, y) = (p[0].abs(), p[1] - 0.78);
            let mark = ramp(0.0016, 0.0, ((x + y * y * 2.4) - 0.026 * (1.0 - (y / 0.085).abs()).max(0.0)).abs() - 0.0022) * ramp(0.088, 0.084, y.abs());
            let gold = (ramp(0.016, 0.014, edge) * ramp(0.005, 0.007, edge) + mark).min(1.0);
            Paint { color: mix(mul(rgb(RED), 1.0 + rough(mul(p, 22.0), 3) * 0.3), rgb(0xbf9446), gold * 0.9), rough: 0.88, metal: 0.0 }
        })),
        part("opasek", Stuff::Leather, [-0.21, 1.0, -0.17], [0.21, 1.1, 0.19], 0.0032, |p| {
            let s = torso(p) - 0.041;
            let y = p[1] - 1.05;
            meet(s, y.abs() - 0.0265, 0.005).max(-(s + 0.011)) - ramp(0.0016, 0.0004, (y.abs() - 0.02).abs()) * 0.0009
        }, plain(BROWN, 0.6, 0.0)),
        part("brašny", Stuff::Leather, [-0.25, 0.88, -0.13], [-0.13, 1.03, 0.07], 0.0028, |p| {
            let mut d: f64 = 1e9;
            for (c, z) in [([-0.205, 0.965, 0.015], [-0.9, 0.0, 0.5]), ([-0.198, 0.965, -0.075], [-0.85, 0.0, -0.55])] {
                let q = Frame::new(c, [0.0, 1.0, 0.0], z).local(p);
                let bag = join(block(q, [0.0, -0.005, 0.0], [0.034, 0.04, 0.019], 0.012), block(q, [0.0, 0.018, 0.004], [0.0365, 0.024, 0.021], 0.012), 0.002);
                d = d.min(bag).min(block(q, [0.0, -0.012, 0.022], [0.006, 0.02, 0.005], 0.002));
            }
            d - rough(mul(p, 60.0), 2) * 0.0012
        }, plain(0x5b3a24, 0.62, 0.0)),
        part("řemen", Stuff::Leather, [-0.26, 1.02, -0.22], [0.26, 1.56, 0.22], 0.0036, |p| {
            let s = cuirass(p);
            let t = plane(p, [0.0, 1.31, 0.0], [0.62, -0.78, 0.0]);
            meet(s - 0.0062, t.abs() - 0.0185, 0.004).max(-(s - 0.0005)) + ramp(0.0016, 0.0005, (t.abs() - 0.0145).abs()) * 0.0008
        }, plain(BROWN, 0.58, 0.0)),
    ]
}

fn armor() -> Vec<Part> {
    let mut l = vec![
        part("kyrys", Stuff::Steel, [-0.24, 1.03, -0.19], [0.24, 1.54, 0.2], 0.0026, |p| {
            let (s, c) = (cuirass(p), cuirass_edge(p));
            let band = ramp(0.0035, 0.001, (c + 0.032).abs()) * 0.0016;
            let crease = ramp(0.004, 0.0, (p[1] - 1.285 + p[0].abs() * 0.28).abs()) * 0.0022 * ramp(0.02, 0.05, p[2]);
            meet(s + dents(p) + cuirass_art(p) * 0.0013 + band + crease, c, 0.003).max(-(s + 0.007))
        }, etched(cuirass_art)),
        part("lem kyrysu", Stuff::Gold, [-0.25, 1.03, -0.2], [0.25, 1.55, 0.21], 0.0027, |p| hem(cuirass(p) - 0.001, cuirass_edge(p) + 0.002, 0.0058 + ridge((p[0].atan2(p[2]) + p[1] * 3.0) * 22.0) * 0.0011), plain(GOLD, 0.27, 1.0)),
        part("lem límce", Stuff::Gold, [-0.09, 1.53, -0.12], [0.09, 1.62, 0.1], 0.0021, |p| hem(neck(p) - 0.0135, p[1] - 1.577 + p[2] * 0.22, 0.0042), plain(GOLD, 0.3, 1.0)),
        part("znak", Stuff::Gold, [-0.075, 1.3, 0.1], [0.075, 1.46, 0.2], 0.0019, |p| {
            let s = cuirass(p);
            let (x, y) = (p[0].abs(), p[1] - 1.385);
            let flame = ((x + y * y * if y > 0.0 { 3.5 } else { 2.1 }) - 0.021 * (1.0 - (y / 0.062).abs()).max(0.0) - 0.004).max(y.abs() - 0.062);
            let wing = (len([(x - 0.036) * 0.75, y - 0.02 - x * 0.35, 0.0]) - 0.012 - ridge(x * 190.0) * 0.002).max(0.012 - x);
            meet(s - 0.0062, flame.min(wing), 0.003).max(-(s + 0.002))
        }, plain(0xa07a3e, 0.24, 1.0)),
        part("kámen", Stuff::Gem, [-0.016, 1.36, 0.13], [0.016, 1.41, 0.21], 0.0013, |p| egg([p[0], p[1], cuirass(p)], [0.0, 1.385, 0.0055], [0.0098, 0.0145, 0.0072]), Box::new(|p, _| Paint { color: mix(rgb(0xff7a1e), rgb(0xffd27a), ramp(1.39, 1.375, p[1])), rough: 0.08, metal: 0.0 })),
        pair("spony", Stuff::Gold, [0.085, 1.455, 0.02], [0.17, 1.54, 0.12], 0.0018, |q| {
            let p = Frame::new([0.118, 1.497, 0.074], [0.0, 1.0, -0.2], [0.35, 0.15, 1.0]).local(q);
            let (a, r) = (p[0].atan2(p[1]), p[0].hypot(p[1]));
            let disc = (r - 0.0225 - (a * 8.0).cos() * 0.0012).max(p[2].abs() - 0.0045);
            disc.min(ring(p, [0.0; 3], [0.0, 0.0, 1.0], 0.0195, 0.0035)).min(egg(p, [0.0, 0.0, 0.004], [0.0085, 0.0085, 0.006])) - ridge(a * 2.546) * 0.0008
        }, plain(0x9c763c, 0.25, 1.0)),
        part("přezka", Stuff::Gold, [-0.06, 0.995, 0.1], [0.06, 1.105, 0.2], 0.0019, |p| {
            let s = torso(p) - 0.046;
            let (x, y) = (p[0], p[1] - 1.05);
            let square = (x.abs() - 0.034).max(y.abs() - 0.034);
            let star = (x.abs() + y.abs() - 0.0215).max((x.abs() - 0.0155).max(y.abs() - 0.0155));
            meet(s - 0.0055 - ridge(x.atan2(y) * 2.546) * 0.001, square.max(-(square + 0.0095)).min(star), 0.003).max(-(s + 0.004))
        }, plain(0x9c763c, 0.26, 1.0)),
        pair("šosy", Stuff::Steel, [0.02, 0.72, -0.15], [0.27, 1.05, 0.19], 0.0029, |q| {
            let (s, l) = tassets(q);
            let a = q[0].atan2(q[2] + 0.02);
            l.iter().fold(1e9f64, |d, &(edge, u)| { let g = filigree(a * 0.26, q[1] * 1.7) * ramp(0.01, 0.02, -edge); d.min(meet(s + g * 0.0012 - ramp(0.1, 0.0, u.abs()) * 0.003, edge, 0.003).max(-(s + 0.006))) })
        }, etched(|p| { let q = flip(p); let (_, l) = tassets(q); let e = l.iter().fold(1e9f64, |d, v| d.min(v.0)); filigree(q[0].atan2(q[2] + 0.02) * 0.26, q[1] * 1.7) * ramp(0.01, 0.02, -e) })),
        pair("lem šosů", Stuff::Gold, [0.02, 0.72, -0.16], [0.28, 1.05, 0.2], 0.0027, |q| { let (s, l) = tassets(q); l.iter().fold(1e9f64, |d, v| d.min(hem(s, v.0, 0.0044))) }, plain(GOLD, 0.28, 1.0)),
    ];
    for n in 0..3 {
        l.push(part(["plát 1", "plát 2", "plát 3"][n], Stuff::Steel, [-0.43, 1.27, -0.16], [0.43, 1.67, 0.15], 0.0027, move |p| {
            let q = flip(p);
            let (s, c) = lame(q, n);
            let s = s - if p[0] > 0.0 { 0.009 } else { 0.0 }; // vlevo mohutnější
            meet(s + dents(p) - ridge(q[2] * 21.0 + 0.5) * 0.0022 * ramp(0.07, 0.03, -c) + lame_art(q, n) * 0.0012, c, 0.0025).max(-(s + 0.0075))
        }, etched(move |p| lame_art(flip(p), n))));
        l.push(part(["lem 1", "lem 2", "lem 3"][n], Stuff::Gold, [-0.44, 1.26, -0.165], [0.44, 1.68, 0.155], 0.0027, move |p| { let (s, c) = lame(flip(p), n); hem(s - if p[0] > 0.0 { 0.009 } else { 0.0 }, c + 0.001, 0.0048) }, plain(GOLD, 0.27, 1.0)));
    }
    l
}

fn limbs() -> Vec<Part> {
    vec![
        pair("rukavice", Stuff::Leather, [0.42, 0.79, -0.04], [0.66, 1.12, 0.2], 0.0025, |q| {
            let d = join(hand(q), limb(q, mix(ELBOW, WRIST, 0.72), WRIST, 0.038, 0.032), 0.012);
            d - 0.0015 - ridge(hand_frame().local(q)[1] * 62.0 + noise(mul(q, 30.0)) * 0.6) * 0.0011
        }, plain(0x3b281b, 0.62, 0.0)),
        pair("náloketník", Stuff::Steel, [0.3, 1.02, -0.12], [0.55, 1.33, 0.12], 0.0031, |q| {
            let (p, s) = bracer(q);
            let flute = ramp(0.006, 0.0, (p[0].abs() - 0.011).abs()) * 0.0018 * ramp(0.03, 0.0, -p[2]);
            let v = meet(s + flute + filigree(p[0] * 2.4, p[1] * 2.2) * 0.001, (0.045 - p[1]).max(p[1] - 0.236), 0.003).max(-(s + 0.0055));
            let cop = egg(p, [0.0, 0.0, -0.012], [0.054, 0.058, 0.056]);
            v.min(cop.max(-(cop + 0.006)).max(p[2] - 0.008) - ramp(0.006, 0.0, p[1].abs()) * 0.004).min(egg(p, [0.05, 0.0, 0.0], [0.008, 0.045, 0.04]))
        }, etched(|p| { let (q, _) = bracer(flip(p)); filigree(q[0] * 2.4, q[1] * 2.2) * ramp(0.05, 0.065, q[1]) })),
        pair("lem rukou", Stuff::Gold, [0.33, 0.99, -0.12], [0.56, 1.24, 0.12], 0.0024, |q| { let (p, s) = bracer(q); hem(s, p[1] - 0.046, 0.0045).min(hem(s, p[1] - 0.235, 0.005)).min(hem(s, (p[1] - 0.14).abs() - 0.008, 0.0022)) }, plain(GOLD, 0.28, 1.0)),
        pair("holeň", Stuff::Steel, [0.05, 0.1, -0.11], [0.2, 0.62, 0.12], 0.0034, |q| {
            let (s, x) = greave(q);
            let edge = (0.125 + x.abs() * 0.15 - q[1]).max(q[1] - 0.44 - x.abs() * 0.35);
            let rib = ramp(0.012, 0.0, x.abs()) * ramp(0.0, 0.05, q[2]) * 0.006;
            let v = meet(s - rib + filigree(x * 2.4, q[1] * 1.8) * ramp(0.01, 0.022, -edge) * ramp(0.014, 0.024, x.abs()) * 0.0012, edge, 0.003).max(-(s + 0.0058));
            let (k, cop) = knee(q);
            let (low, up) = (egg(k, [0.0, -0.045, -0.003], [0.056, 0.035, 0.044]), egg(k, [0.0, 0.047, -0.008], [0.06, 0.036, 0.046]));
            let cap = cop - ramp(0.007, 0.0, k[0].abs()) * 0.004;
            v.min(cap.max(-(cop + 0.0065)).max(-k[2] - 0.022)).min(egg(k, [0.06, 0.0, -0.02], [0.0085, 0.04, 0.043])).min(low.max(-(low + 0.006)).max(-k[2] - 0.02)).min(up.max(-(up + 0.006)).max(-k[2] - 0.018))
        }, etched(|p| { let q = flip(p); let (_, x) = greave(q); filigree(x * 2.4, q[1] * 1.8) * ramp(0.014, 0.024, x.abs()) * ramp(0.44, 0.42, q[1]) * ramp(0.135, 0.15, q[1]) })),
        pair("lem nohou", Stuff::Gold, [0.04, 0.1, -0.12], [0.21, 0.6, 0.13], 0.0026, |q| { let (s, x) = greave(q); let (k, cop) = knee(q); hem(s, 0.126 + x.abs() * 0.15 - q[1], 0.005).min(hem(s, q[1] - 0.439 - x.abs() * 0.35, 0.0045)).min(hem(cop - 0.001, -k[2] - 0.0205, 0.0045)) }, plain(GOLD, 0.28, 1.0)),
        pair("boty", Stuff::Leather, [0.07, 0.0, -0.11], [0.225, 0.34, 0.215], 0.0036, |q| {
            let d = join(foot(q), limb(q, [0.13, 0.3, -0.028], ANKLE, 0.052, 0.042), 0.03) - 0.004;
            let c = ridge(q[1] * 26.0 + q[2] * 9.0 + noise(mul(q, 20.0))) * 0.004 * ramp(0.05, 0.09, q[1]) * ramp(0.2, 0.13, q[1]);
            (d - c).min((foot([q[0], 0.03, q[2]]) - 0.007).max(q[1] - 0.019).max(-q[1]))
        }, plain(0x3d291b, 0.64, 0.0)),
        pair("pláty bot", Stuff::Steel, [0.08, 0.03, -0.02], [0.225, 0.16, 0.22], 0.003, |q| {
            let s = foot(q) - 0.0105;
            (0..5).fold(1e9f64, |d, i| { let a = 0.022 + f64::from(i) * 0.036; let t = q[2] + (q[1] - 0.05) * 0.55; d.min(meet(s - (0.045 - (t - a)).max(0.0) * 0.055, (a - t).max(t - a - 0.045), 0.002).max(-(s + 0.004)).max(0.03 - q[1])) })
        }, Box::new(|p, _| Paint { color: mul(rgb(DARK), 1.5 + rough(mul(p, 24.0), 3) * 0.4), rough: 0.4 + rough(mul(p, 40.0), 2) * 0.2, metal: 1.0 })),
    ]
}

fn sword() -> Vec<Part> {
    let blade = Frame::new([0.06, 1.3, -0.215], [0.55, 0.83, 0.03], [0.0, 0.0, 1.0]);
    vec![
        part("čepel", Stuff::Steel, [-0.56, 0.42, -0.29], [0.28, 1.72, -0.13], 0.0036, move |p| {
            let q = blade.local(p);
            let edge = q[0].abs() - (0.031 - ramp(0.1, -0.9, q[1]) * 0.006) + (-0.86 - q[1]).max(0.0) * 0.45;
            let thick = 0.0052 - q[0].abs() * 0.13 - ramp(0.009, 0.005, q[0].abs()) * 0.0019 * ramp(-0.6, -0.5, q[1]);
            edge.max((q[2].abs() - thick) * 0.95).max(-0.93 - q[1]).max(q[1] - 0.17)
        }, Box::new(move |p, _| { let q = blade.local(p); let rune = ramp(0.006, 0.004, q[0].abs()) * ramp(0.2, 0.6, (q[1] * 150.0).sin() * (q[1] * 61.0).sin().signum()) * ramp(-0.45, -0.4, q[1]); Paint { color: mix(rgb(0xb4bac2), rgb(0xe8b25a), rune * 0.8), rough: 0.17 + rough([q[0] * 20.0, q[1] * 300.0, 0.0], 2) * 0.1, metal: 1.0 } })),
        part("jílec", Stuff::Gold, [-0.02, 1.35, -0.28], [0.42, 1.78, -0.14], 0.0026, move |p| {
            let q = blade.local(p);
            let guard = path([q[0].abs(), q[1], q[2]], &[([0.0, 0.185, 0.0], 0.0145), ([0.05, 0.182, 0.0], 0.011), ([0.088, 0.165, 0.0], 0.0095), ([0.108, 0.14, 0.0], 0.007)], 0.01);
            guard.min(egg(q, [0.0, 0.185, 0.0], [0.024, 0.026, 0.0165])).min(ball(q, [0.0, 0.375, 0.0], 0.0215) - ridge(q[0].atan2(q[2]) * 1.273) * 0.002)
        }, plain(0xc79a42, 0.27, 1.0)),
        part("rukojeť", Stuff::Leather, [0.1, 1.42, -0.26], [0.34, 1.68, -0.16], 0.0024, move |p| { let q = blade.local(p); (q[0].hypot(q[2]) - 0.0125 - ridge(q[1] * 62.0 + q[0].atan2(q[2]) / std::f64::consts::TAU) * 0.0021).max(0.2 - q[1]).max(q[1] - 0.358) }, plain(0x2c1a12, 0.6, 0.0)),
    ]
}
