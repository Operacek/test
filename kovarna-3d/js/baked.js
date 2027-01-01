'use strict';
/**
 * Skutečné modely z Poly Haven (CC0). Data vyrábí tools/pack-models.js.
 * Barva vrcholu u nich nese souřadnice textury a číslo vrstvy, materiál je 15.
 */
const Baked = {
  images: [],
  read: (T, s) => new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer),
  mesh(k) { const b = BAKED[k], p = this.read(Int16Array, b.p), n = this.read(Int8Array, b.n), t = this.read(Int16Array, b.u), l = this.read(Uint8Array, b.l), i = this.read(b.big ? Uint32Array : Uint16Array, b.i), v = new Float32Array(l.length * 14); for (let q = 0; q < l.length; q++) v.set([p[q * 3] / 32767 * b.half, p[q * 3 + 1] / 32767 * b.half, p[q * 3 + 2] / 32767 * b.half, n[q * 3] / 127, n[q * 3 + 1] / 127, n[q * 3 + 2] / 127, t[q * 2] / 8191, t[q * 2 + 1] / 8191, l[q], 31, 0, 0, 0, 0], q * 14); return { v, i }; },
  /** Barva textury v bodě, pro obrázky v nabídkách. */
  color(u, v, l) { const d = this.images[l]; if (!d) return [.4, .4, .4]; const x = Math.floor((u - Math.floor(u)) * 63.9), y = Math.floor((v - Math.floor(v)) * 63.9), o = (y * 64 + x) * 4; return [0, 1, 2].map(k => (d[o + k] / 255) ** 2.2); },
  keep(l, img) { const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = 64; g.drawImage(img, 0, 0, 64, 64); this.images[l] = g.getImageData(0, 0, 64, 64).data; },
};
Object.assign(PIECES, {
  lantern: { cat: 'light', name: 'Dřevěná lucerna', cost: { biomass: 8, glass: 1 }, free: 1, light: [.45, 9, 3.2, 2.1, 1] }, armchair: { cat: 'room', name: 'Křeslo', cost: { biomass: 14, in_fe: 1 }, free: 1 }, cabinet: { cat: 'room', name: 'Malovaná komoda', cost: { biomass: 18 }, free: 1 }, picnic: { cat: 'out', name: 'Piknikový stůl', cost: { biomass: 26 }, free: 1 },
  cat: { cat: 'fun', name: 'Betonová kočka', text: 'Tváří se, že ostrov patří jí.', cost: { rubble: 30 }, free: 1 }, shark: { cat: 'fun', name: 'Bronzový žralok', cost: { in_bz: 18 }, free: 1 }, whale: { cat: 'fun', name: 'Bronzová velryba', cost: { in_bz: 22 }, free: 1 },
});
PIECES.fire.light[0] = .6; PIECES.screen.light[0] = .5; PIECES.screen.name = 'Stará televize'; PIECES.plant.cost = { clay: 4, biomass: 6 };
for (const k in BAKED) { PIECES[k].box = one(...BAKED[k].box); MODELS['b_' + k] = () => Baked.mesh(k); }
/** Model doplněný o díl skládaný z těles. */
const withPart = (k, part) => () => { const m = Baked.mesh(k), f = part(), at = m.v.length / 14; return { v: [...m.v, ...f.v], i: [...m.i, ...f.i.map(q => q + at)] }; };
MODELS.b_fire = withPart('fire', () => new Mesh(83, 0).add('ball', { s: [.2, .3, .2], p: [0, .42, 0], c: '#ffa040', em: 3 }));
MODELS.b_plant = withPart('plant', () => { const m = new Mesh(84); for (let i = 0; i < 4; i++) m.leaves([-.3 + i * .2, .52, 0], [.13, .2, .13], 30, .08); for (let i = 0; i < 7; i++) m.add('ball', { seg: 7, ring: 5, s: [.035, .035, .035], p: [-.36 + i * .12, .66 + (i % 2) * .05, (i % 3 - 1) * .07], c: ['#e0705c', '#ffd24a', '#c87ad8'][i % 3] }); return leafy(m, '#5a8f3a'); });
PIECES.tree.name = 'Rostlina v květináči'; PIECES.crate.name = 'Dřevěná bedna';