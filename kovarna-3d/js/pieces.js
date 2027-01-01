'use strict';
/**
 * Obsah ostrova: stavební díly, povrchy a vylepšení. Nový díl = řádek v PIECES a model b_<klíč> v MODELS.
 * cat oddíl, cost cena, box kvádry pro nárazy, edge stojí na hraně pole, free stojí kdekoli, ramp šikmina,
 * makes co vyrábí za minutu, light [výška, dosah, r, g, b], cap o kolik zvětší sklad.
 */
const CATS = { house: 'Dům', work: 'Stroje', light: 'Světla', room: 'Nábytek', out: 'Zahrada', fun: 'Ozdoby' };
const one = (x, y, z) => [[0, y, 0, x, y, z]]; // jeden kvádr stojící na zemi, půlrozměry
for (const [k, c] of Object.entries({ floor: 'house', wall: 'house', window: 'house', door: 'house', stairs: 'house', pillar: 'house', furnace: 'work', workshop: 'work', lamp: 'light', plant: 'out', bench: 'out' })) PIECES[k].cat = c;
PIECES.lamp.light = [1.75, 13, 3.4, 2.5, 1.5];
Object.assign(PIECES, {
  glass: { cat: 'house', name: 'Skleněná stěna', cost: { sand: 14 }, edge: 1, box: [[0, 1.5, 0, 2, 1.5, .08]] },
  low: { cat: 'house', name: 'Nízká zídka', cost: { rubble: 4 }, edge: 1, box: [[0, .5, 0, 2, .5, .15]] },
  rail: { cat: 'house', name: 'Zábradlí', cost: { rubble: 2, in_fe: 1 }, edge: 1, box: [[0, .5, 0, 2, .5, .05]] },
  roof: { cat: 'house', name: 'Šikmá střecha', cost: { clay: 8, biomass: 4 }, ramp: 1, box: [] },
  arch: { cat: 'house', name: 'Oblouk', cost: { rubble: 10 }, edge: 1, box: [[-1.7, 1.5, 0, .3, 1.5, .2], [1.7, 1.5, 0, .3, 1.5, .2], [0, 2.8, 0, 1.4, .2, .2]] },
  fence: { cat: 'out', name: 'Plot', cost: { biomass: 5 }, edge: 1, box: [[0, .55, 0, 2, .55, .06]] },
  chest: { cat: 'work', name: 'Skladová truhla', text: 'Každá zvětší sklad ostrova o 250 kusů od všeho.', cost: { rubble: 10, biomass: 12 }, free: 1, cap: 250, box: one(.7, .5, .5) },
  garden: { cat: 'work', name: 'Záhon', text: 'Vypěstuje 6 kusů biomasy za minutu.', cost: { clay: 10, biomass: 10 }, free: 1, makes: { biomass: 6 }, box: one(1, .2, 1) },
  sifter: { cat: 'work', name: 'Prosévačka', text: 'Za minutu proseje 5 písku a 4 jílu.', cost: { rubble: 20, in_cu: 4 }, free: 1, makes: { sand: 5, clay: 4 }, box: one(.7, .8, .7) },
  quarry: { cat: 'work', name: 'Lámač kamene', text: 'Nadrtí 10 kusů kamení za minutu.', cost: { rubble: 15, in_fe: 8 }, free: 1, makes: { rubble: 10 }, box: one(.9, .7, .7) },
  well: { cat: 'work', name: 'Studna', text: 'Naplní 3 kapsle vody za minutu.', cost: { rubble: 25, in_bz: 3 }, free: 1, makes: { water: 3 }, box: one(.8, .5, .8) },
  sporer: { cat: 'work', name: 'Výtrusnice', text: 'Dá 2 výtrusné plody za minutu.', cost: { biomass: 30, glass: 4 }, free: 1, makes: { spore: 2 }, box: one(.5, .8, .5) },
  torch: { cat: 'light', name: 'Pochodeň', cost: { biomass: 3, coal: 1 }, free: 1, light: [1.5, 8, 3, 1.5, .5], box: one(.08, .7, .08) },
  fire: { cat: 'light', name: 'Ohniště', cost: { rubble: 6, biomass: 8 }, free: 1, light: [.5, 11, 4, 1.7, .5], box: one(.6, .2, .6) },
  spot: { cat: 'light', name: 'Modrý svítilník', cost: { quartz: 2, in_cu: 1 }, free: 1, light: [.9, 9, .6, 1.7, 3.2], box: one(.15, .45, .15) },
  rose: { cat: 'light', name: 'Růžový svítilník', cost: { quartz: 2, in_sn: 1 }, free: 1, light: [.9, 9, 3.1, .9, 2.1], box: one(.15, .45, .15) },
  post: { cat: 'light', name: 'Pouliční lampa', cost: { in_fe: 4, quartz: 2 }, free: 1, light: [3.5, 19, 4.6, 3.5, 2.2], box: one(.15, 1.8, .15) },
  table: { cat: 'room', name: 'Stůl', cost: { biomass: 10 }, free: 1, box: one(.9, .4, .5) },
  chair: { cat: 'room', name: 'Židle', cost: { biomass: 5 }, free: 1, box: one(.25, .25, .25) },
  bed: { cat: 'room', name: 'Postel', cost: { biomass: 20 }, free: 1, box: one(.6, .3, 1.05) },
  shelf: { cat: 'room', name: 'Knihovna', cost: { biomass: 16 }, free: 1, box: one(.8, 1, .2) },
  sofa: { cat: 'room', name: 'Pohovka', cost: { biomass: 18, in_fe: 2 }, free: 1, box: one(1, .3, .45) },
  rug: { cat: 'room', name: 'Koberec', cost: { biomass: 8 }, free: 1, box: one(1.4, .015, 1) },
  screen: { cat: 'room', name: 'Obrazovka', cost: { glass: 3, in_cu: 4 }, free: 1, light: [1.2, 5, .6, 1.5, 1.7], box: one(.8, .7, .12) },
  barrel: { cat: 'room', name: 'Sud', cost: { biomass: 6, in_fe: 1 }, free: 1, box: one(.35, .5, .35) },
  crate: { cat: 'room', name: 'Bedna', cost: { biomass: 6 }, free: 1, box: one(.45, .45, .45) },
  clock: { cat: 'room', name: 'Stojací hodiny', cost: { biomass: 10, in_bz: 3 }, free: 1, box: one(.3, 1.1, .25) },
  tub: { cat: 'room', name: 'Vířivka', cost: { clay: 20, in_fe: 4 }, free: 1, box: one(1.1, .4, 1.1) },
  tree: { cat: 'out', name: 'Strom v květináči', cost: { clay: 6, biomass: 15 }, free: 1, box: one(.4, .4, .4) },
  hedge: { cat: 'out', name: 'Živý plot', cost: { biomass: 12 }, free: 1, box: one(1, .5, .3) },
  pond: { cat: 'out', name: 'Jezírko', cost: { rubble: 14, water: 4 }, free: 1, box: one(1.4, .08, 1.4) },
  fountain: { cat: 'out', name: 'Fontána', cost: { rubble: 30, in_bz: 4 }, free: 1, box: one(1.2, .45, 1.2) },
  swing: { cat: 'out', name: 'Slunečník', cost: { biomass: 10, in_fe: 2 }, free: 1, box: one(.08, 1.2, .08) },
  flag: { cat: 'fun', name: 'Vlajka', cost: { biomass: 6, in_fe: 1 }, free: 1, box: one(.08, 1.8, .08) },
  statue: { cat: 'fun', name: 'Socha Mechovce', cost: { rubble: 40 }, free: 1, box: one(.6, 1, .9) },
  globe: { cat: 'fun', name: 'Glóbus Vesny', cost: { glass: 4, in_bz: 4 }, free: 1, box: one(.45, .7, .45) },
  crystal: { cat: 'fun', name: 'Krystal', cost: { quartz: 12 }, free: 1, light: [.7, 7, 1.4, 1, 3], box: one(.5, .6, .5) },
  scope: { cat: 'fun', name: 'Dalekohled', cost: { glass: 4, in_bz: 6 }, free: 1, box: one(.35, .8, .35) },
  duck: { cat: 'fun', name: 'Obří kachna', cost: { in_bz: 10, clay: 20 }, free: 1, box: one(.7, .7, .9) },
  gnome: { cat: 'fun', name: 'Trpaslík', text: 'Hlídá. Nikdo neví co.', cost: { clay: 8 }, free: 1, box: one(.2, .4, .2) },
  cup: { cat: 'fun', name: 'Zlatý pohár', text: 'Odměna za 100 splněných cílů.', cost: { in_bz: 15 }, need: 100, free: 1, box: one(.3, .55, .3) },
  rocket: { cat: 'fun', name: 'Model rakety', text: 'Odměna za 300 splněných cílů.', cost: { in_fe: 30, glass: 8 }, need: 300, free: 1, box: one(.6, 1.7, .6) },
});

/** Povrchy dílů. m materiál grafiky, t odstín, price [kredity, prach] */
const FINISHES = [
  { k: 'plain', name: 'Původní', m: 0, t: [1, 1, 1], price: null }, { k: 'plank', name: 'Prkna', m: 12, t: [.42, .27, .15], price: [300, 2] }, { k: 'stone', name: 'Kámen', m: 7, t: [.4, .38, .36], price: [300, 2] }, { k: 'log', name: 'Kůra', m: 6, t: [.34, .24, .16], price: [500, 3] },
  { k: 'steel', name: 'Ocel', m: 9, t: [.8, .85, .92], price: [900, 5] }, { k: 'white', name: 'Bílý lak', m: 13, t: [.9, .9, .88], price: [900, 5] }, { k: 'red', name: 'Červený lak', m: 13, t: [.62, .05, .04], price: [1200, 6] }, { k: 'blue', name: 'Modrý lak', m: 13, t: [.05, .16, .5], price: [1200, 6] },
  { k: 'green', name: 'Lahvově zelený lak', m: 13, t: [.03, .2, .09], price: [1200, 6] }, { k: 'black', name: 'Obsidián', m: 13, t: [.018, .018, .03], price: [2500, 12] }, { k: 'moss', name: 'Mech', m: 10, t: [.16, .28, .06], price: [2500, 12] }, { k: 'gold', name: 'Zlato', m: 14, t: [1, .62, .18], price: [12000, 40] },
];

const steps = (first, k, n) => Array.from({ length: n }, (_, i) => Math.round(first * k ** i / 50) * 50), dusts = (first, n) => Array.from({ length: n }, (_, i) => Math.round(first * 1.9 ** i));
Object.assign(UPGRADES.drill, { price: steps(800, 2.5, 5), dust: dusts(6, 5) }); Object.assign(UPGRADES.shop, { price: steps(600, 2.6, 5), dust: dusts(5, 5) });
for (const [k, name, text, a, b] of [
  ['reach', 'Delší dosah vrtáku', 'Každý stupeň přidá 3 metry dosahu.', 500, 4], ['luck', 'Citlivější vrták', 'Každý stupeň dá o desetinu víc z těžby.', 900, 6], ['jet', 'Větší nádrž trysek', 'Každý stupeň prodlouží let o pětinu.', 600, 4], ['legs', 'Rychlejší nohy', 'Každý stupeň zrychlí chůzi i běh o 4 %.', 500, 4], ['suit', 'Pevnější skafandr', 'Každý stupeň ubere desetinu ze zranění.', 500, 4],
  ['lamp', 'Silnější svítilna', 'Pod zemí a v noci uvidíš dál.', 400, 3], ['scan', 'Lepší skener', 'Za každý objev dostaneš o čtvrtinu víc.', 500, 4], ['grow', 'Hnojivo a mazivo', 'Záhony, studny a prosévačky vyrábí o čtvrtinu víc.', 700, 5], ['hover', 'Vznášedlo', 'Klávesa V ho přivolá. Každý stupeň zrychlí jízdu po planetě.', 2500, 16], ['trade', 'Obchodní známosti', 'Na tržišti zaplatíš menší poplatek.', 1000, 7],
]) UPGRADES[k] = { name, text, price: steps(a, 2.5, 5), dust: dusts(b, 5) };
/** Stupeň vylepšení. */
const up = k => Home.data.up[k] || 0;

// ---------- Modely ----------
const WOOD = '#b88a5c', DARK = '#39435a', HULL = '#dcd5ca', HOT = '#ff9a3c';
const build = (seed, mat, list) => () => { const m = new Mesh(seed, mat); for (const [kind, p, s, c, o] of list) m.add(kind, { p, s, c, t: o?.t ?? (c === HULL || c === WOOD ? 1 : 0), ...o }); return m; };
const legs = (x, z, h, c = DARK) => [[-x, -z], [x, -z], [-x, z], [x, z]].map(([a, b]) => ['box', [a, h, b], [.035, h, .035], c, { mat: 9 }]);
/** Dá listí pevnou barvu, aby na odstínu dílu nezáviselo. */
const leafy = (m, color) => { const c = linear(color); for (let i = 0; i < m.v.length; i += 14) if (Math.floor(m.v[i + 9] / 2) === 11) { m.v[i + 6] *= c[0]; m.v[i + 7] *= c[1]; m.v[i + 8] *= c[2]; m.v[i + 9] = 22; } return m; };
Object.assign(MODELS, {
  b_glass: build(70, 8, [['box', [0, 1.5, 0], [1.94, 1.42, .03], '#a8dce4', { mat: 13, metal: .3 }], ...[-1.95, 0, 1.95].map(x => ['box', [x, 1.5, 0], [.05, 1.5, .08], DARK, { mat: 9 }]), ['box', [0, .06, 0], [2, .06, .1], DARK, { mat: 9 }], ['box', [0, 2.94, 0], [2, .06, .1], DARK, { mat: 9 }]]),
  b_low: build(71, 8, [['box', [0, .45, 0], [2, .45, .13], HULL, { round: .2 }], ['box', [0, .95, 0], [2.01, .06, .19], DARK, { round: .3 }]]),
  b_rail: build(72, 9, [...[-1.95, -1, 0, 1, 1.95].map(x => ['tube', [x, .5, 0], [.03, .5, .03], DARK]), ['box', [0, 1, 0], [2, .035, .05], WOOD, { mat: 12 }], ['box', [0, .5, 0], [2, .015, .015], DARK]]),
  b_roof: () => { const m = new Mesh(73, 8); m.add('box', { s: [2.05, .09, 2.62], p: [0, 1.55, 0], r: [.69, 0, 0], c: '#a85a3e', t: 1, round: .2 }); for (let i = 0; i < 9; i++) m.add('box', { s: [2.06, .05, .17], p: [0, .28 + i * .36, 1.72 - i * .43], r: [.5, 0, 0], c: '#b8654a', t: 1, round: .4 }); m.add('box', { s: [2, .1, .08], p: [0, .06, 1.95], c: DARK, mat: 9 }); return m; },
  b_arch: () => { const m = new Mesh(74, 8); for (const s of [-1, 1]) m.add('box', { s: [.28, 1.15, .18], p: [s * 1.7, 1.15, 0], c: HULL, t: 1, round: .2 }); for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * Math.PI; m.add('box', { s: [.3, .26, .19], p: [Math.cos(a) * 1.62, 2.1 + Math.sin(a) * .78, 0], r: [0, 0, a - Math.PI / 2], c: HULL, t: 1, round: .2 }); } return m; },
  b_fence: build(75, 12, [...[-1.9, -.95, 0, .95, 1.9].map(x => ['box', [x, .55, 0], [.06, .58, .06], WOOD]), ['box', [0, .8, 0], [2, .06, .03], WOOD], ['box', [0, .4, 0], [2, .06, .03], WOOD]]),
  b_chest: build(76, 12, [['box', [0, .36, 0], [.68, .36, .46], WOOD, { round: .12 }], ['box', [0, .84, 0], [.7, .13, .48], WOOD, { round: .5 }], ...[-.5, .5].map(x => ['box', [x, .5, 0], [.05, .49, .5], DARK, { mat: 9 }]), ['box', [0, .68, .48], [.09, .11, .04], HOT, { mat: 9 }]]),
  b_garden: () => { const m = new Mesh(77, 12); for (const [x, z, a, b] of [[0, 1, 1, .05], [0, -1, 1, .05], [1, 0, .05, 1], [-1, 0, .05, 1]]) m.add('box', { s: [a, .2, b], p: [x, .2, z], c: WOOD, t: 1 }); m.add('box', { s: [.95, .15, .95], p: [0, .16, 0], c: '#4a3626', mat: 7 }); for (let i = 0; i < 9; i++) m.leaves([(i % 3 - 1) * .6, .55, (Math.floor(i / 3) - 1) * .6], [.22, .26, .22], 26, .1); return leafy(m, '#6a9a3a'); },
  b_sifter: build(78, 9, [...legs(.5, .5, .5), ['box', [0, 1.05, 0], [.65, .1, .65], HULL], ['tube', [0, 1.35, 0], [.5, .25, .5], HOT, { top: 1.3 }], ['box', [0, .3, .2], [.4, .25, .3], '#c8a878', { mat: 7 }], ['ball', [.6, 1.3, .6], [.07, .07, .07], '#9fffb0', { em: 2 }]]),
  b_quarry: build(79, 9, [['box', [0, .45, 0], [.85, .45, .62], HULL, { round: .15 }], ['tube', [-.35, 1, 0], [.34, .5, .34], DARK, { r: [Math.PI / 2, 0, 0] }], ['tube', [.35, 1, 0], [.34, .5, .34], DARK, { r: [Math.PI / 2, 0, 0] }], ['box', [0, 1.45, 0], [.6, .12, .55], HOT], ['rock', [1, .2, .35], [.25, .2, .25], '#9a8c80', { mat: 7, flat: 1 }], ['ball', [-.7, 1, .5], [.07, .07, .07], '#9fffb0', { em: 2 }]]),
  b_well: build(80, 7, [['lathe', [0, 0, 0], [1, 1, 1], '#a89a8c', { t: 1, seg: 18, prof: [[.82, 0], [.82, .85], [.62, .85], [.62, .3]] }], ['lathe', [0, 0, 0], [1, 1, 1], '#2a7a9a', { mat: 13, prof: [[.62, .6], [.001, .6]] }], ...[-.72, .72].map(x => ['box', [x, 1.3, 0], [.05, .75, .05], WOOD, { mat: 12 }]), ['box', [0, 2.15, .3], [1, .04, .4], '#a85a3e', { mat: 12, r: [.6, 0, 0] }], ['box', [0, 2.15, -.3], [1, .04, .4], '#a85a3e', { mat: 12, r: [-.6, 0, 0] }], ['tube', [0, 1.75, 0], [.07, .7, .07], WOOD, { mat: 12, r: [0, 0, Math.PI / 2] }]]),
  b_sporer: () => { const m = new Mesh(81, 9); m.add('tube', { s: [.5, .12, .5], p: [0, .12, 0], c: HULL, t: 1 }); m.add('ball', { s: [.46, .62, .46], p: [0, .85, 0], c: '#b8ecd8', mat: 13, metal: .3 }); for (let i = 0; i < 5; i++) m.add('ball', { s: [.13, .15, .13], p: [Math.cos(i * 1.3) * .5, .5 + i * .16, Math.sin(i * 1.3) * .5], c: '#e0705c', mat: 10 }); m.add('tube', { s: [.3, .07, .3], p: [0, 1.5, 0], c: HOT }); return m; },
  b_torch: build(82, 12, [['tube', [0, .65, 0], [.05, .65, .05], WOOD], ['tube', [0, 1.3, 0], [.09, .1, .09], DARK, { mat: 9 }], ['ball', [0, 1.52, 0], [.1, .2, .1], '#ffb050', { em: 3 }]]),
  b_fire: () => { const m = new Mesh(83, 7); for (let i = 0; i < 9; i++) m.add('rock', { s: [.17, .14, .17], p: [Math.cos(i * .7) * .55, .09, Math.sin(i * .7) * .55], c: '#8a8078', flat: 1, warp: lumpy(90 + i, .3) }); for (let i = 0; i < 4; i++) m.add('tube', { s: [.06, .42, .06], p: [Math.cos(i * 1.57) * .14, .25, Math.sin(i * 1.57) * .14], r: [Math.sin(i * 1.57) * .8, 0, -Math.cos(i * 1.57) * .8], c: '#6a4a34', mat: 6 }); m.add('ball', { s: [.2, .36, .2], p: [0, .45, 0], c: '#ffa040', em: 3 }); return m; },
  ...Object.fromEntries([['spot', '#7ad0ff'], ['rose', '#ff9ad0']].map(([k, c], i) => ['b_' + k, build(84 + i, 9, [['tube', [0, .05, 0], [.18, .05, .18], DARK, { t: 1 }], ['tube', [0, .45, 0], [.035, .4, .035], DARK], ['ball', [0, .95, 0], [.15, .15, .15], c, { em: 2.6 }]])])),
  b_post: build(86, 9, [['tube', [0, 1.75, 0], [.07, 1.75, .07], DARK, { t: 1 }], ['tube', [0, .15, 0], [.16, .15, .16], DARK, { t: 1 }], ['box', [.22, 3.5, 0], [.3, .04, .05], DARK, { t: 1 }], ['box', [.4, 3.42, 0], [.2, .05, .12], '#ffe6b0', { em: 2.6 }]]),
  b_table: build(87, 12, [['box', [0, .76, 0], [.9, .04, .5], WOOD], ...legs(.8, .4, .36)]), b_chair: build(88, 12, [['box', [0, .46, 0], [.24, .03, .24], WOOD], ['box', [0, .82, -.22], [.22, .22, .025], WOOD], ...legs(.2, .2, .22)]),
  b_bed: build(89, 12, [['box', [0, .2, 0], [.62, .14, 1.05], WOOD], ['box', [0, .42, .05], [.57, .13, .95], '#e8e4dc', { mat: 10, round: .6 }], ['box', [0, .48, .38], [.6, .1, .62], '#7a8fb8', { mat: 10, round: .6, t: 1 }], ['box', [0, .58, -.72], [.36, .08, .2], '#f4f0e8', { mat: 10, round: .9 }], ['box', [0, .6, -1.05], [.64, .45, .05], WOOD]]),
  b_shelf: () => { const m = new Mesh(90, 12); for (const x of [-.78, .78]) m.add('box', { s: [.03, 1, .18], p: [x, 1, 0], c: WOOD, t: 1 }); for (let j = 0; j < 5; j++) { m.add('box', { s: [.78, .025, .18], p: [0, .04 + j * .48, 0], c: WOOD, t: 1 }); if (j < 4) for (let i = 0; i < 11; i++) { const h = .13 + m.r() * .06; if (m.r() < .85) m.add('box', { s: [.045, h, .12], p: [-.66 + i * .13, .07 + j * .48 + h, 0], c: ['#a84a3a', '#3a6a8a', '#c8a04a', '#4a7a4a', '#6a4a7a'][Math.floor(m.r() * 5)], mat: 13 }); } } return m; },
  b_sofa: build(91, 10, [['box', [0, .3, .03], [.98, .16, .42], '#8a5a4a', { t: 1, round: .6 }], ['box', [0, .68, -.35], [.98, .32, .13], '#8a5a4a', { t: 1, round: .6 }], ...[-.95, .95].map(x => ['box', [x, .44, 0], [.11, .26, .45], '#8a5a4a', { t: 1, round: .6 }]), ...legs(.85, .35, .07)]), b_rug: build(92, 10, [['box', [0, .012, 0], [1.4, .012, 1], '#9a4a42', { t: 1 }], ['box', [0, .016, 0], [1.15, .012, .75], '#d8b88a'], ['box', [0, .02, 0], [.9, .012, .5], '#9a4a42', { t: 1 }]]),
  b_screen: build(93, 9, [['box', [0, .9, 0], [.8, .48, .05], DARK, { t: 1 }], ['box', [0, .9, .05], [.74, .42, .01], '#7fe6e0', { em: .8 }], ['box', [0, .2, 0], [.05, .22, .05], DARK], ['box', [0, .03, 0], [.35, .03, .18], DARK]]),
  b_barrel: build(94, 12, [['lathe', [0, 0, 0], [1, 1, 1], WOOD, { seg: 16, prof: [[.001, 0], [.28, 0], [.36, .5], [.28, 1], [.001, 1]] }], ...[.2, .8].map(y => ['tube', [0, y, 0], [.345, .03, .345], DARK, { mat: 9 }])]), b_crate: build(95, 12, [['box', [0, .45, 0], [.43, .43, .43], WOOD, { round: .05 }], ...[[-.42, .42], [.42, .42], [-.42, -.42], [.42, -.42]].map(([x, z]) => ['box', [x, .45, z], [.045, .46, .045], '#8a6238'])]),
  b_clock: build(96, 12, [['box', [0, 1, 0], [.26, 1, .2], WOOD, { round: .15 }], ['box', [0, 2.1, 0], [.32, .12, .25], WOOD, { round: .5 }], ['tube', [0, 1.72, .2], [.18, .02, .18], '#f4ead0', { mat: 13, r: [Math.PI / 2, 0, 0] }], ['box', [0, 1.77, .23], [.01, .07, .005], '#14121a', { mat: 0 }], ['box', [.04, 1.72, .23], [.05, .01, .005], '#14121a', { mat: 0 }], ['ball', [0, .95, .18], [.09, .09, .03], '#ffc24a', { mat: 14 }]]),
  b_tub: build(97, 13, [['lathe', [0, 0, 0], [1, 1, 1], HULL, { seg: 24, prof: [[1.05, 0], [1.12, .7], [1, .78], [.92, .7], [.88, .3]] }], ['lathe', [0, 0, 0], [1, 1, 1], '#3aa8c8', { seg: 24, prof: [[.92, .6], [.001, .62]] }]]),
  b_tree: () => { const m = new Mesh(98, 8); m.add('tube', { s: [.34, .35, .34], top: 1.2, p: [0, .35, 0], c: '#a8603e', t: 1 }); m.limb([0, .6, 0], [.05, 1.7, 0], .06, .035, '#8a7460'); m.leaves([.05, 2.1, 0], [.65, .7, .65], 190, .15); return leafy(m, '#4f8a36'); },
  b_hedge: () => { const m = new Mesh(99, 11); for (let i = 0; i < 4; i++) m.leaves([-.72 + i * .48, .5, 0], [.38, .52, .34], 110, .1); return leafy(m, '#417a34'); },
  b_pond: () => { const m = new Mesh(100, 7); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; m.add('rock', { s: [.24, .14, .2], p: [Math.cos(a) * 1.3, .07, Math.sin(a) * 1.3], c: '#9a9088', t: 1, flat: 1, warp: lumpy(110 + i, .3) }); } m.add('lathe', { seg: 24, prof: [[1.25, .07], [.001, .08]], c: '#256a80', mat: 13 }); for (let i = 0; i < 5; i++) m.add('tube', { s: [.16, .01, .16], p: [Math.cos(i * 2) * .7, .1, Math.sin(i * 2) * .6], c: '#4a8a3a', mat: 11 }); return m; },
  b_fountain: build(101, 8, [['lathe', [0, 0, 0], [1, 1, 1], HULL, { seg: 24, prof: [[1.15, 0], [1.2, .5], [1.05, .5], [1, .15]] }], ['lathe', [0, 0, 0], [1, 1, 1], '#3a9ab8', { mat: 13, seg: 24, prof: [[1.05, .4], [.001, .42]] }], ['tube', [0, .75, 0], [.14, .6, .14], HULL], ['lathe', [0, 0, 0], [1, 1, 1], HULL, { seg: 18, prof: [[.1, 1.25], [.5, 1.45], [.45, 1.5], [.001, 1.42]] }]]),
  b_swing: build(102, 12, [['tube', [0, 1.25, 0], [.04, 1.25, .04], WOOD], ['lathe', [0, 0, 0], [1, 1, 1], '#d8694a', { mat: 10, t: 1, seg: 8, prof: [[1.5, 2.1], [.8, 2.4], [.001, 2.6]] }], ['tube', [0, .06, 0], [.3, .06, .3], DARK, { mat: 8 }]]),
  b_flag: () => { const m = new Mesh(103, 9); m.add('tube', { s: [.035, 1.8, .035], p: [0, 1.8, 0], c: '#c8c8cc' }); const f = m.v.length / 14; for (let i = 0; i <= 8; i++) for (const y of [2.6, 3.5]) m.vert([.04 + i * .17, y, Math.sin(i * .9) * .05], [0, 0, 1], { c: linear(i % 4 < 2 ? '#e0603a' : '#f0e0c0'), t: 1, mat: 10, sway: i * .22 }); for (let i = 0; i < 8; i++) { const q = f + i * 2; m.i.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } return m; },
  b_statue: () => { const m = MODELS.c_grazer(); for (let i = 0; i < m.v.length; i += 14) { m.v[i] *= .9; m.v[i + 1] = m.v[i + 1] * .9 + .5; m.v[i + 2] *= .9; m.v[i + 6] = m.v[i + 7] = .55; m.v[i + 8] = .52; m.v[i + 9] = 1 + 14; m.v[i + 12] = 0; } return m.add('box', { s: [.6, .25, 1.05], p: [0, .25, 0], c: HULL, t: 1, mat: 7, round: .1 }); },
  b_globe: build(104, 9, [['tube', [0, .1, 0], [.26, .1, .26], WOOD, { mat: 12 }], ['tube', [0, .35, 0], [.04, .2, .04], DARK], ['ball', [0, .95, 0], [.4, .4, .4], '#3a7a8a', { mat: 13, seg: 20, ring: 12 }], ['rock', [0, .95, 0], [.395, .4, .395], '#6a9a4a', { mat: 11, warp: lumpy(3, .1) }], ['tube', [0, .95, 0], [.46, .012, .46], '#ffc24a', { mat: 14, r: [.4, 0, 0] }]]),
  b_crystal: () => { const m = new Mesh(105, 13); for (let i = 0; i < 7; i++) { const a = i * 2.4, h = .35 + (i % 3) * .2; m.add('lathe', { seg: 6, flat: 1, prof: [[.001, 0], [.12, .02], [.13, h], [.001, h + .22]], p: [Math.cos(a) * .22 * (i > 0), 0, Math.sin(a) * .22 * (i > 0)], r: [Math.sin(a) * .3, 0, -Math.cos(a) * .3], s: [1.2, 1.2, 1.2], c: '#a890ff', em: .09, t: 1, mat: 13 }); } return m; },
  b_scope: build(106, 9, [...[0, 2.1, 4.2].map(a => ['box', [Math.cos(a) * .22, .5, Math.sin(a) * .22], [.025, .55, .025], WOOD, { mat: 12, r: [-Math.sin(a) * .4, 0, Math.cos(a) * .4] }]), ['tube', [0, 1.25, 0], [.1, .55, .1], '#d8a04a', { mat: 14, r: [1.05, 0, 0], top: .75 }]]),
  b_duck: build(107, 13, [['ball', [0, .55, .1], [.62, .5, .8], '#ffcc2e', { seg: 20, ring: 12, t: 1 }], ['ball', [0, 1.25, -.4], [.38, .38, .38], '#ffcc2e', { seg: 18, ring: 12, t: 1 }], ['box', [0, 1.17, -.82], [.2, .05, .16], '#ff8a1e', { round: .9 }], ...[-1, 1].map(s => ['ball', [s * .2, 1.36, -.7], [.06, .07, .05], '#14121a']), ...[-1, 1].map(s => ['ball', [s * .55, .65, .15], [.14, .26, .42], '#f0b81e', { t: 1 }]), ['ball', [0, .85, .85], [.16, .2, .16], '#ffcc2e', { t: 1 }]]),
  b_gnome: build(108, 13, [['tube', [0, .22, 0], [.17, .2, .15], '#3a6aa8', { t: 1, top: .8 }], ['ball', [0, .5, 0], [.13, .13, .13], '#e8b89a'], ['lathe', [0, 0, 0], [1, 1, 1], '#c83a2e', { prof: [[.15, .56], [.1, .75], [.001, 1]] }], ['ball', [0, .42, .1], [.1, .14, .05], '#f4f0e8', { mat: 10 }], ['ball', [0, .5, .14], [.035, .035, .035], '#d88a7a']]),
  b_cup: build(109, 14, [['box', [0, .1, 0], [.22, .1, .22], '#2a2a32', { mat: 13 }], ['lathe', [0, 0, 0], [1, 1, 1], '#ffffff', { t: 0, c: [1, .62, .18], seg: 20, prof: [[.14, .2], [.05, .28], [.05, .5], [.22, .7], [.27, 1.1], [.22, 1.08], [.001, .75]] }], ...[-1, 1].map(s => ['tube', [s * .3, .9, 0], [.02, .13, .02], [1, .62, .18]])]),
  b_rocket: build(110, 13, [['lathe', [0, 0, 0], [1, 1, 1], '#f0ece4', { t: 1, seg: 18, prof: [[.3, .5], [.42, 1.2], [.38, 2.2], [.2, 2.95], [.001, 3.3]] }], ...[0, 2.1, 4.2].map(a => ['box', [Math.cos(a) * .42, .5, Math.sin(a) * .42], [.2, .45, .04], '#d8502e', { r: [0, -a, 0], round: .3 }]), ['ball', [0, 1.9, .36], [.13, .13, .05], '#7fd8f0'], ['tube', [0, .4, 0], [.24, .14, .24], DARK, { mat: 9, top: .7 }]]),
});