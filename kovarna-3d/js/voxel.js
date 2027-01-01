'use strict';
/**
 * Volné kopání. Nedotčená krajina je výšková mapa. Kde hráč kope, tam čtverec 16 × 16 m přejde na objem:
 * mřížku po metru s hodnotou „kolik je tu hmoty“ (kladná = pevno). Díky tomu jdou tunely i převisy.
 * Síť se staví dělením krychlí na čtyřstěny, na okraji přesně navazuje na výškovou mapu.
 */
const TILE = 16, PAD = TILE + 3, TETS = [[1, 2, 4], [1, 4, 2], [2, 1, 4], [2, 4, 1], [4, 1, 2], [4, 2, 1]].map(([a, b]) => [0, a, a | b, 7]);
Object.assign(World.prototype, {
  tile(x, z) { return this.tiles.size ? this.tiles.get(this.key2(Math.floor(x / TILE), Math.floor(z / TILE))) : undefined; },
  /** Je poblíž bodu rozkopaná zem? */
  isDug(x, z, r = 1.5) { if (!this.tiles.size) return false; for (const a of [-r, r]) for (const b of [-r, r]) if (this.tile(x + a, z + b)) return true; return false; },
  openTile(tx, tz) {
    const k = this.key2(tx, tz); let t = this.tiles.get(k);
    if (t) return t;
    t = { tx, tz, h: new Float32Array(PAD * PAD), blocks: new Map(), lo: 1e9, hi: -1e9 };
    for (let j = 0; j < PAD; j++) for (let i = 0; i < PAD; i++) { const h = t.h[j * PAD + i] = this.height(tx * TILE + i - 1, tz * TILE + j - 1); t.lo = Math.min(t.lo, h); t.hi = Math.max(t.hi, h); }
    this.tiles.set(k, t);
    for (let y = Math.floor((t.lo - 1) / TILE); y <= Math.floor((t.hi + 1) / TILE); y++) this.block(t, y);
    for (let s = 32; s <= 2048; s *= 2) this.dugIn.add(Math.floor(tx * TILE / s) * s + ',' + Math.floor(tz * TILE / s) * s + ',' + s);
    return t;
  },
  block(t, y) { let b = t.blocks.get(y); if (!b) { b = { y, d: null, isDirty: true }; t.blocks.set(y, b); } return b; },
  /** Hodnota v uzlu mřížky. */
  node(x, y, z) { const t = this.tiles.get(this.key2(Math.floor(x / TILE), Math.floor(z / TILE))); if (!t) return this.height(x, z) - y; const i = x - t.tx * TILE, k = z - t.tz * TILE, by = Math.floor(y / TILE), b = t.blocks.get(by), v = b?.d ? b.d[((y - by * TILE) * TILE + k) * TILE + i] : NaN; return v === v ? v : t.h[(k + 1) * PAD + i + 1] - y; },
  /** Hustota v libovolném bodě, kladná uvnitř země. */
  den(x, y, z) {
    if (!this.isDug(x, z, 1)) return this.height(x, z) - y;
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = x - X, v = y - Y, w = z - Z, n = (a, b, c) => this.node(X + a, Y + b, Z + c);
    return lerp(lerp(lerp(n(0, 0, 0), n(1, 0, 0), u), lerp(n(0, 1, 0), n(1, 1, 0), u), v), lerp(lerp(n(0, 0, 1), n(1, 0, 1), u), lerp(n(0, 1, 1), n(1, 1, 1), u), v), w);
  },
  grad(x, y, z, e = .35) { return [this.den(x + e, y, z) - this.den(x - e, y, z), this.den(x, y + e, z) - this.den(x, y - e, z), this.den(x, y, z + e) - this.den(x, y, z - e)].map(q => q / (2 * e)); },
  /** Podlaha pod bodem, i v jeskyni. */
  floor(x, y, z) { if (!this.isDug(x, z, 1)) return this.height(x, z); let q = y + .4; if (this.den(x, q, z) > 0) { for (let i = 0; i < 12 && this.den(x, q, z) > 0; i++) q += .25; return q; } for (let i = 0; i < 400; i++) { q -= .25; if (this.den(x, q, z) > 0) { let a = q, b = q + .25; for (let k = 0; k < 6; k++) { const m = (a + b) / 2; if (this.den(x, m, z) > 0) a = m; else b = m; } return b; } } return q; },

  /** Vykousne (sign 1) nebo přidá (sign −1) kouli hmoty. @returns {n: změněných polí, mid} */
  carve(c, r, sign) {
    const R = r + 1.5, x0 = Math.floor(c[0] - R), x1 = Math.ceil(c[0] + R), y0 = Math.floor(c[1] - R), y1 = Math.ceil(c[1] + R), z0 = Math.floor(c[2] - R), z1 = Math.ceil(c[2] + R), got = {}; let n = 0;
    for (let tz = Math.floor((z0 - 1) / TILE); tz <= Math.floor((z1 + 1) / TILE); tz++) for (let tx = Math.floor((x0 - 1) / TILE); tx <= Math.floor((x1 + 1) / TILE); tx++) this.openTile(tx, tz);
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const t = this.tiles.get(this.key2(Math.floor(x / TILE), Math.floor(z / TILE))), i = x - t.tx * TILE, k = z - t.tz * TILE, h = t.h[(k + 1) * PAD + i + 1];
      for (let y = y0; y <= y1; y++) {
        const d = r - Math.hypot(x - c[0], y - c[1], z - c[2]); if (d < -1.5) continue;
        const by = Math.floor(y / TILE), b = this.block(t, by), q = ((y - by * TILE) * TILE + k) * TILE + i, old = b.d && b.d[q] === b.d[q] ? b.d[q] : h - y, v = sign > 0 ? Math.min(old, -d) : Math.max(old, d);
        if (v === old) continue;
        if (!b.d) b.d = new Float32Array(TILE ** 3).fill(NaN);
        b.d[q] = v;
        if (sign > 0 ? old > 0 && v <= 0 : old <= 0 && v > 0) { n++; if (sign > 0) { const m = this.matter(x, y, z, h - y); got[m] = (got[m] || 0) + 1; } }
      }
    }
    this.markDug(c, r);
    return { n, got };
  },
  /** Označí bloky, kterým se po výkopu musí přestavět síť. */
  markDug(c, r) {
    const R = r + 1.5, x0 = Math.floor(c[0] - R), x1 = Math.ceil(c[0] + R), y0 = Math.floor(c[1] - R), y1 = Math.ceil(c[1] + R), z0 = Math.floor(c[2] - R), z1 = Math.ceil(c[2] + R);
    for (let tz = Math.floor((z0 - 1) / TILE); tz <= Math.floor((z1 + 1) / TILE); tz++) for (let tx = Math.floor((x0 - 1) / TILE); tx <= Math.floor((x1 + 1) / TILE); tx++) this.openTile(tx, tz);
    for (const t of new Set([[x0, z0], [x1, z0], [x0, z1], [x1, z1]].flatMap(([x, z]) => [-2, 2].flatMap(a => [-2, 2].map(b => this.tile(x + a, z + b)))))) if (t) for (let y = Math.floor((y0 - 2) / TILE); y <= Math.floor((y1 + 2) / TILE); y++) this.block(t, y).isDirty = true;
    const mid = this.tile(c[0], c[2]); if (mid) for (const b of mid.blocks.values()) if (b.y * TILE < c[1] && b.y * TILE > c[1] - 48) b.isDirty = true; // světlo shora se změnilo i hlouběji
    this.isTouched = true; this.dirty.push([c[0], c[2], R + 1]); this.turn = (this.turn || 0) + 1;
  },
  /** Vzdálenost k zemi ve směru pohledu, nebo −1. */
  ray(e, d, far) { for (let t = .4; t < far; t += .3) { const x = e[0] + d[0] * t, y = e[1] + d[1] * t, z = e[2] + d[2] * t; if (this.den(x, y, z) > 0) return t; } return -1; },
  /** Vytlačí postavu ze země. @returns směr podlahy nebo null */
  push(p) { return collide3(this, p); },
  /** Z čeho je zem v hloubce `deep` pod původním povrchem. */
  matter(x, y, z, deep) {
    if (deep < 2.6 + this.a.at(x / 9, z / 9) * 1.2) return 'soil';
    if (deep > 3.5 && this.p.ores.length) { const v = this.a.at(x / 11 + 31, z / 11 + y / 23) * .62 + this.b.at(y / 8, (x + z) / 15) * .58 + this.a.at(y / 9 + 7, (z - x) / 13) * .35; if (v > .5) { const o = this.p.ores, all = o.reduce((s, q) => s + q[1], 0); let q = clamp(this.b.at(x / 75, z / 75 + y / 30) * .75 + .5, 0, .999) * all; return (o.find(e => (q -= e[1]) < 0) || o[0])[0]; } }
    return 'rock';
  },
  /** Kolik oblohy je z místa vidět: 1 venku, 0 v tunelu. */
  sky(x, y, z) { if (!this.isDug(x, z, 4)) return y < this.height(x, z) - 1 ? 0 : 1; let s = 0; for (const [a, b] of [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]]) { let open = 1; for (let q = y + .3, h = Math.max(this.height(x + a, z + b) + 1, y + 1); q < h && q < y + 40; q += .9) if (this.den(x + a, q, z + b) > 0) { open = 0; break; } s += open; } return s / 5; },

  /** Síť jednoho bloku: pole po 14 číslech (poloha, směr, barva, světlo, podíl materiálů). */
  meshOf(t, by) {
    const N = PAD, L = new Float32Array(N * N * N), x0 = t.tx * TILE - 1, y0 = by * TILE - 1, z0 = t.tz * TILE - 1, at = (i, j, k) => (j * N + k) * N + i, own = t.blocks.get(by)?.d, near = {}; let plus = false, minus = false;
    const ext = (x, y, z) => { const a = Math.floor(x / TILE), b = Math.floor(y / TILE), c = Math.floor(z / TILE), q = (a - t.tx + 1) * 9 + (b - by + 1) * 3 + c - t.tz + 1; if (!(q in near)) near[q] = this.tiles.get(this.key2(a, c))?.blocks.get(b)?.d || null; const d = near[q]; return d ? d[((y - b * TILE) * TILE + z - c * TILE) * TILE + x - a * TILE] : NaN; };
    for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) { const h = t.h[k * N + i]; for (let j = 0; j < N; j++) { const inn = i > 0 && i <= TILE && j > 0 && j <= TILE && k > 0 && k <= TILE, v = inn ? own ? own[((j - 1) * TILE + k - 1) * TILE + i - 1] : NaN : ext(x0 + i, y0 + j, z0 + k), w = v === v ? v : h - y0 - j; L[at(i, j, k)] = w; if (w > 0) plus = true; else minus = true; } }
    if (!plus || !minus) return null;
    const top = new Float32Array(N * N); for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) { const x = x0 + i, z = z0 + k; let y = Math.ceil(t.h[k * N + i]) + 1; const mine = i > 0 && i <= TILE && k > 0 && k <= TILE ? t : this.tiles.get(this.key2(Math.floor(x / TILE), Math.floor(z / TILE))); if (mine) for (let n = 0; n < 90 && this.node(x, y, z) <= 0; n++) y--; else y--; top[k * N + i] = y; }
    const out = [], G = (i, j, k) => [L[at(Math.min(i + 1, N - 1), j, k)] - L[at(Math.max(i - 1, 0), j, k)], L[at(i, Math.min(j + 1, N - 1), k)] - L[at(i, Math.max(j - 1, 0), k)], L[at(i, j, Math.min(k + 1, N - 1))] - L[at(i, j, Math.max(k - 1, 0))]], cache = new Map();
    const cut = (a, b) => { // bod na hraně mezi uzly a, b
      const id = a < b ? a * 7000 + b : b * 7000 + a; let q = cache.get(id); if (q) return q;
      const P = e => [e % N, Math.floor(e / (N * N)), Math.floor(e / N) % N], p = P(a), r = P(b), va = L[a], vb = L[b], f = va / (va - vb), g = G(...p), h = G(...r), pos = [0, 1, 2].map(i => lerp(p[i], r[i], f)), raw = [0, 1, 2].map(i => -lerp(g[i], h[i], f)), n = Math.hypot(...raw) > 1e-4 ? V.norm(raw) : [0, 1, 0]; // přesně mezi dvěma výkopy směr chybí
      const x = x0 + pos[0], y = y0 + pos[1], z = z0 + pos[2], I = clamp(Math.floor(pos[0]), 0, N - 2), K = clamp(Math.floor(pos[2]), 0, N - 2), u = pos[0] - I, w = pos[2] - K, base = lerp(lerp(t.h[K * N + I], t.h[K * N + I + 1], u), lerp(t.h[(K + 1) * N + I], t.h[(K + 1) * N + I + 1], u), w), deep = base - y;
      let sky = 0, all = 0; for (let m = -2; m <= 2; m++) for (let l = -2; l <= 2; l++) { const a2 = Math.round(pos[0]) + l, b2 = Math.round(pos[2]) + m; if (a2 < 0 || b2 < 0 || a2 >= N || b2 >= N) continue; all++; if (top[b2 * N + a2] <= y + 1.3) sky++; } sky /= all || 1;
      let c, mix = [0, 1, 0, 0]; if (Math.abs(deep) < .3) { c = this.ground(x, z, base, n[1]); mix = c.slice(4); } else if (deep < 0) c = mix3(this.look.soil, this.look.rock[0], .25); else { const m = this.matter(Math.round(x), Math.round(y), Math.round(z), deep); if (m !== 'soil') mix = [0, 0, 1, 0]; c = m === 'soil' ? this.look.soil : m === 'rock' ? mix3(this.look.rock[0], this.look.rock[1], clamp(.45 + this.b.at(x / 6, y / 3 + z / 9) * .6, 0, 1)) : mix3(linear(ORE_LOOK[m]), this.look.rock[0], .12); }
      const isDry = deep > .25 && base > this.p.sea + .3; q = [pos[0] - 1, pos[1] - 1, pos[2] - 1, n[0] * (isDry ? 2 : 1), n[1] * (isDry ? 2 : 1), n[2] * (isDry ? 2 : 1), c[0], c[1], c[2], sky, ...mix]; cache.set(id, q); return q;
    };
    let face = [0, 1, 0]; const spot = e => [e % N, Math.floor(e / (N * N)), Math.floor(e / N) % N], tri = (a, b, c) => { const A = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], B = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = V.cross(A, B), s = V.dot(n, face); if (s >= 0) out.push(...a, ...b, ...c); else out.push(...a, ...c, ...b); };
    const E = []; for (let q = 0; q < 8; q++) E.push((q >> 1 & 1) * N * N + (q >> 2 & 1) * N + (q & 1));
    for (let j = 1; j <= TILE; j++) for (let k = 1; k <= TILE; k++) for (let i = 1; i <= TILE; i++) {
      const o = at(i, j, k); let mask = 0; for (let q = 0; q < 8; q++) if (L[o + E[q]] > 0) mask |= 1 << q; if (!mask || mask === 255) continue;
      for (const T of TETS) { const v = T.map(q => o + E[q]), inn = v.filter(q => L[q] > 0), ext2 = v.filter(q => L[q] <= 0); if (!inn.length || !ext2.length) continue; const mid = l => l.map(spot).reduce((q, e) => q.map((v2, z) => v2 + e[z] / l.length), [0, 0, 0]), A = mid(inn), B = mid(ext2); face = [B[0] - A[0], B[1] - A[1], B[2] - A[2]]; /* od hmoty ven */ if (inn.length === 1) tri(...ext2.map(q => cut(inn[0], q))); else if (ext2.length === 1) tri(...inn.map(q => cut(q, ext2[0]))); else { const [a, b] = inn, [c, e] = ext2, p = cut(a, c), q = cut(a, e), r = cut(b, e), s = cut(b, c); tri(p, q, r); tri(p, r, s); } }
    }
    return out.length ? new Float32Array(out) : null;
  },
  /** Uložení: z každého bloku jen změněné hodnoty, zaokrouhlené na 1/64 m. */
  packDug() { const l = []; for (const t of this.tiles.values()) for (const b of t.blocks.values()) if (b.d) { const a = new Int16Array(TILE ** 3); for (let i = 0; i < a.length; i++) a[i] = b.d[i] === b.d[i] ? Math.round(clamp(b.d[i], -500, 500) * 64) : -32768; l.push([t.tx, t.tz, b.y, a]); } return l; },
  unpackDug(l) { for (const [tx, tz] of l) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (!i && !j) this.openTile(tx, tz); for (const [tx, tz, y, a] of l) { const b = this.block(this.openTile(tx, tz), y); b.d = new Float32Array(TILE ** 3); for (let i = 0; i < a.length; i++) b.d[i] = a[i] === -32768 ? NaN : a[i] / 64; } },
});

/** Pohyb v rozkopané zemi: postava jsou tři koule, které terén vytlačí ven. @returns směr podlahy nebo null */
function collide3(w, p) {
  let floor = null;
  for (let turn = 0; turn < 3; turn++) { let free = true; for (const y of [.42, .98, 1.5]) { const d = w.den(p.x, p.y + y, p.z); if (d < -3) continue; const g = w.grad(p.x, p.y + y, p.z), l = Math.hypot(...g) || 1, deep = d / Math.max(l, .35) + .42; if (deep <= 0) continue; const n = g.map(q => -q / l), push = Math.min(deep, .45); p.x += n[0] * push; p.y += n[1] * push; p.z += n[2] * push; const v = p.vx * n[0] + p.vy * n[1] + p.vz * n[2]; if (v < 0) { p.vx -= v * n[0]; p.vy -= v * n[1]; p.vz -= v * n[2]; } if (n[1] > .55 && (!floor || n[1] > floor[1])) floor = n; if (deep > .004) free = false; } if (free) break; }
  return floor;
}