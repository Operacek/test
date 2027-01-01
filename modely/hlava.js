// Připraví hlavu ze skenu: usadí ji na tělo a nechá narůst vlasy, vousy, obočí a kožešinu vlas po vlasu.
// Spouští se přes kovarna-3d/tools/page.ps1 -Root modely -Page prohlizec.html. Výsledek je hlava.bin.
// Sken: Infinite, 3D Head Scan by Lee Perry-Smith, CC BY 3.0, www.ir-ltd.net
const b = await (await fetch('/predlohy/hlava/LeePerrySmith.glb')).arrayBuffer(), jl = new DataView(b).getUint32(12, true), g = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, jl))), p0 = g.meshes[0].primitives[0];
const rd = (i, T, k) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], o = 28 + jl + (v.byteOffset || 0) + (a.byteOffset || 0); return new T(b.slice(o, o + a.count * k * T.BYTES_PER_ELEMENT)); };
const P = rd(p0.attributes.POSITION, Float32Array, 3), N = rd(p0.attributes.NORMAL, Float32Array, 3), U = rd(p0.attributes.TEXCOORD_0, Float32Array, 2), I0 = rd(p0.indices, g.accessors[p0.indices].componentType === 5125 ? Uint32Array : Uint16Array, 1);
// ---------- usazení na tělo: temeno 1,842 m, hlava vysoká 23,5 cm
const K = .0503, n = P.length / 3;
for (let i = 0; i < n; i++) { P[i * 3] *= K; P[i * 3 + 1] = 1.842 - (3.972 - P[i * 3 + 1]) * K; P[i * 3 + 2] = P[i * 3 + 2] * K - .015; U[i * 2 + 1] = 1 - U[i * 2 + 1]; }
const I = [];
for (let t = 0; t < I0.length; t += 3) { const q = [I0[t], I0[t + 1], I0[t + 2]]; if (q.every(i => P[i * 3 + 1] > 1.53 && (P[i * 3 + 1] > 1.6 || Math.hypot(P[i * 3], (P[i * 3 + 2] + .03) * .85) < .068))) I.push(...q); }

let seed = 11;
const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }, norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, add = (a, c, k = 1) => [a[0] + c[0] * k, a[1] + c[1] * k, a[2] + c[2] * k], dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2], lerp = (a, c, t) => a + (c - a) * t, clamp = v => Math.max(0, Math.min(1, v)), sm = (a, c, v) => { const t = clamp((v - a) / (c - a)); return t * t * (3 - 2 * t); };
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const vn = q => { const i = q.map(Math.floor), f = q.map((v, k) => { const t = v - i[k]; return t * t * (3 - 2 * t); }); let s = 0; for (let a = 0; a < 8; a++) s += hash(i[0] + (a & 1), i[1] + (a >> 1 & 1), i[2] + (a >> 2)) * (a & 1 ? f[0] : 1 - f[0]) * (a & 2 ? f[1] : 1 - f[1]) * (a & 4 ? f[2] : 1 - f[2]); return s * 2 - 1; };
/** Mřížka vrcholů, aby se dal rychle najít nejbližší povrch. */
const grid = (P, N, cell) => {
  const m = new Map(), key = (x, y, z) => x * 73856093 ^ y * 19349663 ^ z * 83492791, c = v => Math.floor(v / cell);
  for (let i = 0; i < P.length / 3; i++) { const k = key(c(P[i * 3]), c(P[i * 3 + 1]), c(P[i * 3 + 2])); if (!m.has(k)) m.set(k, []); m.get(k).push(i); }
  return q => {
    let s = 1e9, at = -1;
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const i of m.get(key(c(q[0]) + x, c(q[1]) + y, c(q[2]) + z)) || []) { const d = (P[i * 3] - q[0]) ** 2 + (P[i * 3 + 1] - q[1]) ** 2 + (P[i * 3 + 2] - q[2]) ** 2; if (d < s) { s = d; at = i; } }
    if (at < 0) return null;
    const nn = [N[at * 3], N[at * 3 + 1], N[at * 3 + 2]];
    return { n: nn, h: dot(add(q, [P[at * 3], P[at * 3 + 1], P[at * 3 + 2]], -1), nn) };
  };
};
const near = grid(P, N, .013);
/** Náhodné body na povrchu, hustota podle masky. */
const scatter = (P, N, I, count, mask) => {
  const T = []; let sum = 0;
  for (let t = 0; t < I.length; t += 3) {
    const [a, c, d] = [0, 1, 2].map(k => [P[I[t + k] * 3], P[I[t + k] * 3 + 1], P[I[t + k] * 3 + 2]]), m = [0, 1, 2].map(k => (a[k] + c[k] + d[k]) / 3);
    if (mask(m) <= 0) continue;
    const u = add(c, a, -1), v = add(d, a, -1); sum += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); T.push([sum, t]);
  }
  const out = [];
  for (let i = 0; i < count && T.length; i++) {
    const r = rnd() * sum; let lo = 0, hi = T.length - 1; while (lo < hi) { const q = lo + hi >> 1; if (T[q][0] < r) lo = q + 1; else hi = q; }
    const t = T[lo][1]; let x = rnd(), y = rnd(); if (x + y > 1) { x = 1 - x; y = 1 - y; }
    const at = k => [0, 1, 2].map(j => k[I[t] * 3 + j] * (1 - x - y) + k[I[t + 1] * 3 + j] * x + k[I[t + 2] * 3 + j] * y), q = at(P);
    if (rnd() < mask(q)) out.push([q, norm(at(N))]);
  }
  return out;
};

const V = [], J = []; // vrchol vlasu: poloha 3, směr 3, strana, průběh, odstín, šířka
const strand = (pts, width, hue) => {
  const f = V.length / 10, l = pts.length;
  for (let i = 0; i < l; i++) {
    const d = norm(add(pts[Math.min(l - 1, i + 1)], pts[Math.max(0, i - 1)], -1)), t = i / (l - 1);
    for (const s of [-1, 1]) V.push(...pts[i], ...d, s, t, hue, width * (1 - t ** 2.2 * .9));
    if (i) { const q = f + i * 2; J.push(q - 2, q - 1, q, q, q - 1, q + 1); }
  }
};
/** Nechá vlas růst po povrchu: směr česání, zvednutí od kůže, prohnutí. */
const grow = ([root, n0], len, steps, comb, lift, layer) => {
  const pts = [add(root, n0, -.0008)]; let q = root, d = n0;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, nn = near(q)?.n || d, c = comb(q, t), flat = add(c, nn, -dot(c, nn)), want = norm(add(norm(flat), nn, lift * (1 - t) ** 1.4 - .12 * t));
    d = norm(add(d.map(v => v * .35), want)); q = add(q, d, len / steps);
    const h = near(q), keep = layer * Math.min(1, t * 2.5); if (h && h.h < keep) q = add(q, h.n, keep - h.h);
    pts.push(q);
  }
  return pts;
};
/** Prameny: vlasy se přiklánějí ke společnému vůdčímu vlasu. */
const clumps = new Map();
const clumped = (root, size, tight, make) => {
  const k = size + ':' + root[0].map(v => Math.round(v / size)).join();
  const a = make(root); if (!clumps.has(k)) clumps.set(k, a);
  const c = clumps.get(k), off = add(root[0], c[0], -1);
  return a.map((q, i) => { const w = tight * (i / (a.length - 1)) ** 1.3, e = c[Math.min(i, c.length - 1)]; return [0, 1, 2].map(j => lerp(q[j], e[j] + off[j] * (1 - w), w)); });
};

// ---------- vlasy: dozadu sčesané, na bocích krátké
const LINE = [[-.2, 1.64], [-.085, 1.642], [-.062, 1.662], [-.04, 1.7], [-.03, 1.735], [-.012, 1.744], [.004, 1.722], [.02, 1.762], [.045, 1.79], [.07, 1.806], [.2, 1.812]];
const edge = z => { for (let i = 1; i < LINE.length; i++) if (z < LINE[i][0]) return lerp(LINE[i - 1][1], LINE[i][1], (z - LINE[i - 1][0]) / (LINE[i][0] - LINE[i - 1][0])); return 1.81; };
const scalp = q => Math.abs(q[0]) > .077 && q[1] < 1.752 && q[2] > -.034 && q[2] < .012 ? 0 : sm(-.001, .007, q[1] - edge(q[2]) + vn(q.map(v => v * 260)) * .0035);
for (const r of scatter(P, N, I, 27000, scalp)) {
  const q0 = r[0], t = sm(1.765, 1.805, q0[1]), front = sm(.02, .07, q0[2]), side = Math.sign(q0[0]) || 1, len = lerp(.019, .082, t) * (.8 + rnd() * .35) * (1 - .25 * sm(-.05, -.1, q0[2]));
  const comb = (x, k) => [x[0] * 3.2 + vn(x.map(v => v * 45)) * .28 + side * .04, t > .4 ? .1 * front * (1 - k) - sm(0, -.09, x[2]) * 1.1 : -.85 - sm(-.05, -.09, x[2]) * 1.2, -1];
  const line = clumped(r, t > .5 ? .0125 : .008, .62, q => grow(q, len, t > .3 ? 11 : 6, comb, t > .3 ? .3 + front * .34 : .22, .002 + t * (.0035 + hash(...q[0].map(v => v * 900)) * .009))); if (line.every(q => q[1] < 1.872)) strand(line, .00017, rnd());
}
// ---------- vousy: kratší na lících, delší na bradě
const beard = q => {
  if (q[2] < .002 || q[1] > 1.715 || q[1] < 1.592 || (Math.abs(q[0]) > .069 && q[1] > 1.668)) return 0;
  const x = Math.abs(q[0]), line = 1.6555 + Math.max(0, x - .03) * .95 + Math.max(0, .03 - q[2]) * .25, jaw = sm(.002, -.006, q[1] - line + vn(q.map(v => v * 190)) * .005) * sm(1.592, 1.612, q[1]) * sm(.002, .016, q[2] + (q[1] - 1.66) * .3);
  const lips = Math.hypot(q[0] / .029, (q[1] - 1.6575) / .0098) < 1 && q[2] > .05, mu = x < .034 && q[1] > 1.6655 - x * .32 && q[1] < 1.6805 - x * .3 && q[2] > .06 ? sm(0, .003, 1.6805 - x * .3 - q[1]) : 0;
  return lips && !mu ? 0 : Math.max(jaw, mu);
};
for (const r of scatter(P, N, I, 15000, beard)) {
  const [x, y, z] = r[0], chin = sm(1.655, 1.625, y) * sm(.03, .07, z), mu = y > 1.663 && z > .06, len = (mu ? .0115 : lerp(.007, .021, chin)) * (.7 + rnd() * .5);
  strand(clumped(r, .006, .5, q => grow(q, len, 5, () => mu ? [Math.sign(x) * (.55 + Math.abs(x) * 20), -.8, .1] : [x * 2.5 + vn(q[0].map(v => v * 120)) * .5, -1, .25 * chin], mu ? .3 : .5, .0012)), .00013, rnd() * .9 + .1);
}
// ---------- obočí
const brow = q => { const x = (Math.abs(q[0]) - .0115) / .0375; if (x < 0 || x > 1 || q[2] < .035) return 0; const c = 1.7485 + .0072 * Math.sin(Math.min(1, x * 1.15) * 2.2) - .0035 * x, w = .0042 * (1 - x * .62); return sm(w, w * .4, Math.abs(q[1] - c)) * (.35 + .65 * sm(0, .2, x)); };
for (const r of scatter(P, N, I, 1900, brow)) strand(grow(r, .0068 + rnd() * .003, 4, q => [Math.sign(q[0]), .55 - (Math.abs(q[0]) - .012) * 24, 0], .32, .0006), .0001, rnd() * .5);
// ---------- kožešina na ramenou roste z vymodelovaného límce
{
  const m = await (await fetch('/model.bin')).arrayBuffer(), h = new DataView(m), nv = h.getUint32(0, true), ni = h.getUint32(4, true), A = new Float32Array(m, 8, nv * 3), B = new Int8Array(m, 8 + nv * 12, nv * 4), E = new Uint8Array(m, 8 + nv * 20, nv * 4), F = new Uint32Array(m.slice(8 + nv * 24, 8 + nv * 24 + ni * 4)), FI = [], FN = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) FN[i * 3 + k] = B[i * 4 + k] / 127;
  for (let t = 0; t < ni; t += 3) if (E[F[t] * 4 + 3] === 8) FI.push(F[t], F[t + 1], F[t + 2]);
  for (const r of scatter(A, FN, FI, 26000, () => 1)) {
    const len = .02 + rnd() * .02, k = vn(r[0].map(v => v * 40)), pts = [r[0]]; let q = r[0], d = norm(add(r[1], [k * .5 + r[0][0] * 1.5, -.35, -.1]));
    for (let i = 1; i <= 5; i++) { d = norm(add(d, [vn(r[0].map(v => v * 70 + 9)) * .1, -.22, 0])); q = add(q, d, len / 5); pts.push(q); }
    strand(pts, .00022, 2 + rnd());
  }
}

// ---------- oči: střed najde podle víčka, řasy rostou z okraje štěrbiny
const EYES = [-1, 1].map(s => { let z = -1; for (const i of I) if (Math.hypot(P[i * 3] - s * .0318, P[i * 3 + 1] - 1.7262) < .004) z = Math.max(z, P[i * 3 + 2]); return [s * .0318, 1.7272, z - .0146]; }); await say('oči ' + EYES.map(e => e.map(v => v.toFixed(4)).join()).join(' | '));
for (const e of EYES) for (const up of [1, -1]) for (let i = 0; i < (up > 0 ? 150 : 70); i++) { const x = (rnd() * 2 - 1) * .96, s = Math.sign(e[0]), y = (up > 0 ? .0038 : -.0042) * Math.sqrt(1 - x * x) + s * x * .0011, root = [e[0] + x * .0148, e[1] + y, e[2] + Math.sqrt(Math.max(0, .0151 ** 2 - (x * .0125) ** 2)) + .0006], l = (up > 0 ? .0072 : .0038) * (.7 + rnd() * .5), pts = [root]; for (let k = 1; k <= 4; k++) { const t = k / 4; pts.push([root[0] + x * l * .55 * t, root[1] + up * l * (.15 * t + .55 * t * t), root[2] + l * (.85 * t - .25 * t * t)]); } strand(pts, .00008, 0); }

// ---------- uložení: hlava (poloha, směr, souřadnice textury) a vlasy
const ids = new Map(), HP = [], HN = [], HU = [], HI = I.map(i => { if (!ids.has(i)) { ids.set(i, ids.size); HP.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); HN.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); HU.push(U[i * 2], U[i * 2 + 1]); } return ids.get(i); });
const nh = HP.length / 3, ns = V.length / 10, out = new ArrayBuffer(16 + 24 + nh * 32 + HI.length * 4 + ns * 20 + J.length * 4), d = new DataView(out); let at = 16;
[nh, HI.length, ns, J.length].forEach((v, i) => d.setUint32(i * 4, v, true));
for (const [l, k] of [[HP, 3], [HN, 3], [HU, 2]]) { new Float32Array(out, at, nh * k).set(l); at += nh * k * 4; }
new Uint32Array(out, at, HI.length).set(HI); at += HI.length * 4;
for (let i = 0; i < ns; i++) { const o = i * 10; for (let k = 0; k < 3; k++) { d.setFloat32(at + k * 4, V[o + k], true); d.setInt8(at + 12 + k, Math.round(V[o + 3 + k] * 127)); } d.setInt8(at + 15, V[o + 6] * 127); d.setUint8(at + 16, Math.round(V[o + 7] * 255)); d.setUint8(at + 17, Math.round(V[o + 8] / 3 * 255)); d.setUint8(at + 18, Math.round(Math.max(0, V[o + 9]) / .0003 * 255)); at += 20; }
new Uint32Array(out, at, J.length).set(J); at += J.length * 4; EYES.flat().forEach((v, i) => d.setFloat32(at + i * 4, v, true));
await save('hlava.bin', new Blob([out]));
await say(`hlava ${HI.length / 3} trojúhelníků, vlasy ${J.length / 3} trojúhelníků`);
