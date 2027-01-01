// Zkušební zbraně: každá je samostatný model se středem v dlani, osa y míří od malíčku k palci, ostří leží v ose z.
// Bod má 11 čísel: poloha, směr, barva, drsnost (nad 1 svítí) a kov.
const Zbrane = (() => {
  const STEEL = [[.56, .57, .58], .3, 1], DARK = [[.13, .125, .12], .48, 1], BRASS = [[.62, .44, .2], .36, 1], LEATHER = [[.085, .045, .025], .68, 0], WOOD = [[.16, .085, .042], .55, 0], GLOW = [[.25, .75, 1], 2, 0], FEATHER = [[.7, .66, .58], .8, 0], STRING = [[.6, .55, .45], .7, 0];
  /** Plášť mezi obrysy. hard = ostré hrany, jinak hladké. */
  const loft = (out, rings, [col, rough, metal], hard) => {
    const n = rings[0].length, quad = (a, b, c, d, na, nb, nc, nd) => { for (const [p, q] of [[a, na], [b, nb], [c, nc], [a, na], [c, nc], [d, nd]]) out.push(...p, ...q, ...col, rough, metal); };
    const face = (a, b, c, d) => { const u = v3.sub(c, a), w = v3.sub(d, b), k = v3.cross(u, w); return v3.norm(k); };
    const F = []; for (let r = 0; r < rings.length - 1; r++) { F[r] = []; for (let i = 0; i < n; i++) F[r][i] = face(rings[r][i], rings[r + 1][i], rings[r + 1][(i + 1) % n], rings[r][(i + 1) % n]); }
    const soft = (r, i) => { let s = [0, 0, 0]; for (const q of [r - 1, r]) for (const k of [i - 1, i]) if (F[q]) s = v3.add(s, F[q][(k + n) % n]); return v3.norm(s); };
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, f = F[r][i]; hard ? quad(rings[r][i], rings[r + 1][i], rings[r + 1][j], rings[r][j], f, f, f, f) : quad(rings[r][i], rings[r + 1][i], rings[r + 1][j], rings[r][j], soft(r, i), soft(r + 1, i), soft(r + 1, j), soft(r, j)); }
  };
  const oval = (y, a, b, n = 20, x = 0, z = 0) => Array.from({ length: n }, (_, i) => { const t = -i / n * 6.28319; return [x + Math.cos(t) * a, y, z + Math.sin(t) * b]; });
  const turned = (o, prof, m, n = 20, flat = 1) => loft(o, prof.map(([y, r]) => oval(y, r * flat, r, n)), m);
  const box = (o, c, s, m, bev = .15) => { const sq = (y, k) => [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([x, z]) => [c[0] + x * s[0] * k, y, c[2] + z * s[2] * k]), y0 = c[1] - s[1], y1 = c[1] + s[1], h = Math.min(...s) * bev, k = 1 - h / Math.max(s[0], s[2]); loft(o, [sq(y0, .001), sq(y0, k), sq(y0 + h, 1), sq(y1 - h, 1), sq(y1, k), sq(y1, .001)], m, true); };
  const grip = (o, y0, y1, r) => { const p = [], n = Math.round((y1 - y0) / .0045); for (let i = 0; i <= n; i++) p.push([y0 + (y1 - y0) * i / n, r * (1 + .06 * Math.sin(i * 1.9)) * (1 - .12 * Math.abs(i / n - .5))]); turned(o, p, LEATHER, 16, .78); };
  /** Čepel se žlábkem: šestiboký průřez, špička se zužuje. */
  const blade = (o, y0, len, w, th) => { const ring = (y, k, t) => [[th * t, y, -w * .3 * k], [th * .55 * t, y, 0], [th * t, y, w * .3 * k], [0, y, w * k], [-th * t, y, w * .3 * k], [-th * .55 * t, y, 0], [-th * t, y, -w * .3 * k], [0, y, -w * k]].reverse(); const R = []; for (let i = 0; i <= 14; i++) { const t = i / 14, tip = Math.min(1, (1 - t) / .14); R.push(ring(y0 + len * t, (1 - .28 * t) * tip ** .6 + .004, Math.min(1, tip + .05) * (1 - .35 * t))); } loft(o, R, STEEL, true); };
  const sword = (len, w, g0, g1, guard) => { const o = []; blade(o, g1 + .012, len, w, .0042); grip(o, g0, g1, .0165); box(o, [0, g1 + .006, 0], [.011, .009, guard], DARK, .5); for (const s of [-1, 1]) turned(o, [[0, .001], [.004, .012], [.011, .015], [.018, .012], [.022, .001]].map(([y, r]) => [y + g1 - .005, r]), BRASS, 12), o.splice(0, 0); turned(o, [[g0 - .042, .001], [g0 - .04, .014], [g0 - .028, .023], [g0 - .013, .02], [g0, .012]], BRASS, 18, .7); return o; };
  const make = {
    mec: () => sword(.76, .026, -.055, .062, .088), dlouhy: () => sword(.93, .025, -.2, .062, .115), velky: () => sword(1.2, .038, -.31, .07, .15),
    kladivo: () => { const o = []; turned(o, [[-.43, .001], [-.428, .018], [-.4, .021], [-.39, .016], [.5, .0165], [.72, .018]], WOOD, 16, .82); grip(o, -.37, .1, .0185); box(o, [0, .66, 0], [.05, .062, .085], DARK, .18); for (const s of [-1, 1]) { box(o, [0, .66, s * .104], [.06, .074, .022], STEEL, .3); box(o, [0, .66, s * .082], [.053, .066, .006], BRASS, .4); } turned(o, [[.72, .03], [.735, .026], [.8, .004], [.803, .001]], DARK, 4); return o; },
    hul: () => { const o = [], p = []; for (let i = 0; i <= 40; i++) { const t = i / 40; p.push([-.95 + t * 1.55, .0135 + .003 * t + .0012 * Math.sin(t * 31) + (i === 0 ? -.012 : 0)]); } turned(o, p, WOOD, 14); grip(o, -.09, .09, .0175); turned(o, [[-.965, .001], [-.96, .012], [-.9, .0165], [-.895, .012]], BRASS, 14); turned(o, [[.56, .018], [.575, .026], [.6, .024], [.62, .016]], BRASS, 18); for (let k = 0; k < 3; k++) { const a = k * 2.0944, R = []; for (let i = 0; i <= 10; i++) { const t = i / 10, r = .014 + Math.sin(t * 2.75) * .052; R.push(oval(.6 + t * .2, .0062 * (1.1 - t * .8), .0062 * (1.1 - t * .8), 8, Math.cos(a) * r, Math.sin(a) * r)); } loft(o, R, BRASS); } turned(o, [[.635, .001], [.66, .018], [.7, .026], [.745, .016], [.785, .001]], GLOW, 6); return o; },
    sip: () => { const o = []; turned(o, [[0, .0042], [.8, .0042]], WOOD, 8); turned(o, [[.795, .006], [.805, .0105], [.85, .001]], STEEL, 4); for (let k = 0; k < 3; k++) { const a = k * 2.0944, c = Math.cos(a), s = Math.sin(a), f = (y, r, e) => [[c * .003 - s * e, y, s * .003 + c * e], [c * r - s * e, y, s * r + c * e], [c * r + s * e, y, s * r - c * e], [c * .003 + s * e, y, s * .003 - c * e]]; loft(o, [f(.03, .018, .0007), f(.045, .024, .0007), f(.16, .007, .0007)], FEATHER, true); } return o; },
  };
  make.toulec = () => { const o = []; turned(o, [[-.34, .001], [-.338, .034], [-.3, .04], [.16, .05], [.175, .054], [.19, .05], [.18, .04], [-.1, .03]], LEATHER, 22, .8); turned(o, [[.13, .0515], [.15, .053], [.17, .0515]], BRASS, 22, .8); return o; };
  /** Luk ohnutý podle natažení tětivy (v metrech). Vrací i konce ramen. */
  const bow = pull => { const o = [], L = .66, bend = .17 + pull * .2, tip = []; for (const s of [-1, 1]) { const R = []; for (let i = 0; i <= 18; i++) { const t = i / 18, a = t * t * (bend * 2.2), y = s * (.06 + L * Math.sin(Math.min(1.4, t * (1.3 - bend * .5))) * .98), z = .012 - a * .34 * (1 + t * .3) + (t > .88 ? (t - .88) * .28 : 0), ring = oval(0, .0125 * (1 - t * .55), .0095 * (1 - t * .5), 10).map(q => [q[0], y, z + q[2]]); R.push(s > 0 ? ring : ring.reverse()); if (i === 18) tip.push([0, y, z]); } loft(o, R, WOOD); } grip(o, -.062, .062, .0165); return { o, tip }; };
  const tube = (o, a, b, r) => { const d = v3.norm(v3.sub(b, a)), x = v3.norm(v3.cross(d, Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), y = v3.cross(d, x), ring = p => Array.from({ length: 6 }, (_, i) => { const t = i / 6 * 6.28319; return [0, 1, 2].map(k => p[k] + (x[k] * Math.cos(t) + y[k] * Math.sin(t)) * r); }); loft(o, [ring(a), ring(b)], STRING); };
  return { make, bow, tube };
})();
// two = vzdálenost druhé ruky pod první, wrist = jak moc zbraň pokračuje za předloktím, slot = kde zbraň visí, když se nebojuje
const ZBRANE = {
  nic: { name: 'Beze zbraně', clips: ['box1', 'box3'] },
  mec: { name: 'Meč', clip: 'mec', mesh: 'mec', lo: -.1, tip: .82, wrist: .75, slot: 'bokL' },
  dlouhy: { name: 'Dlouhý meč', clip: 'dlouhy', mesh: 'dlouhy', lo: -.24, tip: 1, two: .15, wrist: .7, slot: 'zada' },
  velky: { name: 'Obouruční meč', clip: 'velky', mesh: 'velky', lo: -.35, tip: 1.27, two: .24, wrist: .6, slot: 'zada' },
  kladivo: { name: 'Kladivo', clip: 'kladivo', mesh: 'kladivo', lo: -.43, tip: .72, two: .3, wrist: .6, slot: 'zada' },
  luk: { name: 'Luk', clip: 'luk', bow: true, slot: 'zadaLuk' },
  hul: { name: 'Kouzelnická hůl', clip: 'hul', mesh: 'hul', lo: -.95, tip: .71, wrist: .45, magic: true, carry: true },
};
// Místa na těle, kam se připne zbroj nebo zbraň: kost a místo na ní v podílech výšky postavy
const MISTA = { prilba: ['Head', 0, .965, .012, 'Přilba'], hrud: ['Spine2', 0, .765, .07, 'Hrudní plát'], zada: ['Spine2', 0, .77, -.085, 'Záda, plášť'], ramenoL: ['LeftArm', .105, .815, -.01, 'Levé rameno'], ramenoP: ['RightArm', -.105, .815, -.01, 'Pravé rameno'], pas: ['Hips', 0, .585, .07, 'Opasek'], bokL: ['Hips', .095, .54, .0, 'Levý bok'], bokP: ['Hips', -.095, .54, .0, 'Pravý bok'] };
