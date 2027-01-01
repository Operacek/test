'use strict';
/** Matematika a šum. Bez závislosti na prohlížeči, půjde převést jedna ku jedné. */
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, approach = (v, to, d) => v < to ? Math.min(to, v + d) : Math.max(to, v - d);
const hashOf = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) >>> 0; };
const randomOf = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], chance = p => Math.random() < p;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), linear = h => rgb(h).map(v => v ** 2.2), mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const V = { dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
const M4 = {
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  perspective(fov, aspect, near, far) { const f = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = f / aspect; o[5] = f; o[10] = (far + near) / (near - far); o[11] = -1; o[14] = 2 * far * near / (near - far); return o; },
  ortho(r, n, f) { const o = new Float32Array(16); o[0] = 1 / r; o[5] = 1 / r; o[10] = -2 / (f - n); o[14] = -(f + n) / (f - n); o[15] = 1; return o; },
  /** Pohled z bodu `eye` ve směru `d`. */
  look(eye, d, up = [0, 1, 0]) { const z = V.norm([-d[0], -d[1], -d[2]]), x = V.norm(V.cross(up, z)), y = V.cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, eye), -V.dot(y, eye), -V.dot(z, eye), 1]); },
};
/** Gradientní šum ve dvou rozměrech, výsledek zhruba −1 až 1. */
class Noise {
  constructor(seed) {
    const r = randomOf(seed), p = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    this.p = new Uint8Array(512); for (let i = 0; i < 512; i++) this.p[i] = p[i & 255];
    this.gx = new Float32Array(256); this.gy = new Float32Array(256);
    for (let i = 0; i < 256; i++) { this.gx[i] = Math.cos(i / 256 * TAU); this.gy[i] = Math.sin(i / 256 * TAU); }
  }
  at(x, y) {
    const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, { p, gx, gy } = this, a = p[X & 255], b = p[X + 1 & 255], y0 = Y & 255, y1 = Y + 1 & 255;
    const A = p[a + y0], B = p[b + y0], C = p[a + y1], D = p[b + y1], s = u * u * u * (u * (u * 6 - 15) + 10), t = v * v * v * (v * (v * 6 - 15) + 10);
    const n0 = gx[A] * u + gy[A] * v, n1 = gx[B] * (u - 1) + gy[B] * v, n2 = gx[C] * u + gy[C] * (v - 1), n3 = gx[D] * (u - 1) + gy[D] * (v - 1), q = n0 + (n1 - n0) * s;
    return (q + (n2 + (n3 - n2) * s - q) * t) * 1.5;
  }
  fbm(x, y, n) { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += this.at(x, y) * a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return s; }
  ridge(x, y, n) { let s = 0, a = .5, w = 1; for (let i = 0; i < n; i++) { let r = 1 - Math.abs(this.at(x, y)); r *= r; s += r * a * w; w = clamp(r * 1.6, 0, 1); a *= .5; x = x * 2.07 + 31.3; y = y * 2.07 + 11.9; } return s; }
}