'use strict';
/**
 * Osobní ostrov: malý svět jen pro jednoho hráče. Staví se na něm z dílů, kupují se naleziště rud,
 * rozšíření a vylepšení. Naleziště a dílna pracují, i když je hráč jinde.
 * Platí se zlato, nebo hvězdným prachem. Prach se zatím jen získává hrou, platby nejsou zapojené.
 */
const ISLAND = { sizes: [34, 46, 60, 78, 100], slots: [2, 3, 5, 7, 10], price: [0, 1500, 5000, 15000, 40000], dust: [0, 10, 25, 60, 120] };
const UPGRADES = {
  beam: { name: 'Silnější paprsek', text: 'Základní paprsek kope jednu šířku. Vyšší úrovně kopou rychleji a kolečkem jim nastavíš velikost.', price: [1200, 5000, 16000], dust: [8, 22, 55] },
  drill: { name: 'Rychlejší vrty', text: 'Každý stupeň zrychlí všechna naleziště o čtvrtinu.', price: [800, 3000, 9000], dust: [6, 18, 45] },
  store: { name: 'Větší sklad', text: 'Kolik kusů od každé suroviny se vejde do skladu ostrova.', price: [400, 1500, 6000], dust: [3, 10, 30] },
  shop: { name: 'Rychlejší dílna', text: 'Každý stupeň zrychlí tavení a výrobu o třetinu.', price: [600, 2500, 8000], dust: [5, 15, 40] },
};
/** Poloměr kopání podle úrovně: nejmenší a největší. Základní je právě tak široký, aby se tunelem dalo projít. */
const BEAM = [[1.1, 1.1], [.8, 1.7], [.8, 2.5], [.8, 3.6]], brushOf = p => clamp(p.brush || 1.1, ...BEAM[3]);
const STORE = [500, 1500, 5000, 20000], GRID = 4, FLOOR = 3.3, BASE = 8;
/** Stavební díly. box: [střed x, y, z, půlšířky x, y, z] v metrech, než se díl otočí. */
const PIECES = {
  floor: { name: 'Podlaha', cost: { rubble: 6 }, box: [[0, -.15, 0, 2, .15, 2]] },
  wall: { name: 'Stěna', cost: { rubble: 8 }, edge: 1, box: [[0, 1.5, 0, 2, 1.5, .15]] },
  window: { name: 'Stěna s oknem', cost: { rubble: 5, sand: 6 }, edge: 1, box: [[0, 1.5, 0, 2, 1.5, .15]] },
  door: { name: 'Stěna s průchodem', cost: { rubble: 6 }, edge: 1, box: [[-1.4, 1.5, 0, .6, 1.5, .15], [1.4, 1.5, 0, .6, 1.5, .15], [0, 2.8, 0, .8, .2, .15]] },
  stairs: { name: 'Schody', cost: { rubble: 9 }, ramp: 1, box: [] },
  pillar: { name: 'Sloup', cost: { rubble: 4 }, box: [[0, 1.5, 0, .25, 1.5, .25]] },
  lamp: { name: 'Lampa', cost: { quartz: 1, rubble: 2 }, free: 1, box: [[0, .9, 0, .15, .9, .15]] },
  plant: { name: 'Truhlík', cost: { clay: 4, biomass: 6 }, free: 1, box: [[0, .35, 0, .8, .35, .4]] },
  bench: { name: 'Lavice', cost: { biomass: 8 }, free: 1, box: [[0, .25, 0, .9, .25, .3]] },
  furnace: { name: 'Tavicí pec', cost: { rubble: 40, clay: 15 }, free: 1, box: [[0, 1, 0, .9, 1, .9]], text: 'Odemkne tavení rud na ingoty.' },
  mine: { name: 'Naleziště', cost: {}, free: 1, box: [] },
  workshop: { name: 'Dílna', cost: { rubble: 30, in_fe: 10, in_cu: 6 }, free: 1, box: [[0, .6, 0, 1.3, .6, .7]], text: 'Odemkne výrobu dílů a elektroniky.' },
};
Object.assign(WORLDS, { home: { ...WORLDS.vesna, name: 'Můj ostrov', kind: 'Osobní svět', isIsland: true, isLone: true, raw: (w, x, z) => Home.raw(w, x, z), covers: (x, z, pad) => Home.covers(x, z, pad), mesa: 0, ores: [], flora: [['tree', .12, .7, 1.2], ['palm', .1, .7, 1.1], ['bush', .35, .6, 1], ['rock', .06, .4, .8]] } });

const Home = {
  data: null,
  fresh: () => ({ level: 0, up: { beam: 0, drill: 0, store: 0, shop: 0 }, builds: [], mines: [], store: {}, jobs: [], dust: 0, acc: {}, fins: { plain: 1 }, fin: 'plain', skins: {}, wear: {}, course: {}, set: { name: '', sky: 'auto', grass: true, trees: true }, market: null, vaky: [], mount: null, sady: {} }),
  /** Doplní do staršího uložení, co přibylo. */
  load(s) { const d = this.data = Object.assign(this.fresh(), s); for (const m of d.mines) if (m.x === undefined) { [m.x, m.z] = this.slotAt(m.slot); delete m.slot; } this.gridOf = null; },
  /** Mřížka 8 m: které díly jsou kde, a kolik jich od každého druhu stojí. */
  index() { const B = this.data.builds; if (this.gridOf === B && this.gridN === B.length) return this.grid; this.gridOf = B; this.gridN = B.length; this.grid = new Map(); this.tally = {}; for (const b of B) { this.tally[b.k] = (this.tally[b.k] || 0) + 1; for (let j = Math.floor((b.z - 4) / 8); j <= (b.z + 4) / 8; j++) for (let i = Math.floor((b.x - 4) / 8); i <= (b.x + 4) / 8; i++) { const k = (i + 512) * 1024 + j; if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(b); } } return this.grid; },
  around(x, z) { return this.index().get((Math.floor(x / 8) + 512) * 1024 + Math.floor(z / 8)) || []; },
  get count() { this.index(); return this.tally; },
  get radius() { return ISLAND.sizes[this.data.level]; }, get cap() { return Math.round((STORE[up('store')] + 250 * (this.count.chest || 0)) * (1 + Skill.get('build'))); },
  get isHere() { return Game.world.p.isIsland; },
  raw(w, x, z) { const r = Math.hypot(x, z), R = this.radius, a = Math.atan2(z, x), edge = R + w.a.at(Math.cos(a) * 2.2 + 7, Math.sin(a) * 2.2) * 5, h = 7.7 + w.a.fbm(x / 26, z / 26, 2) * (.25 + 2.2 * smooth(R * .6, R * .95, r)); return lerp(h, 1.6 + w.a.at(x / 12, z / 12) * .4, smooth(edge - 9, edge - 1, r)) - smooth(edge, edge + 16, r) * 24; },
  slotAt(i) { const a = i * 2.399 + .7, r = this.radius * (.48 + (i % 3) * .13); return [Math.cos(a) * r, Math.sin(a) * r]; },
  put(k, n = 1) { const s = this.data.store, v = Math.min(this.cap, (s[k] || 0) + n), got = v - (s[k] || 0); if (v > 0) s[k] = v; else delete s[k]; return got; },
  has(bag, n = 1) { const p = Game.player.inv, s = this.data.store; return Object.entries(bag).every(([k, c]) => (p[k] || 0) + (s[k] || 0) >= c * n); },
  take(bag, n = 1) { for (const [k, c] of Object.entries(bag)) { let left = c * n; const a = Math.min(left, this.data.store[k] || 0); if (a) this.put(k, -a); left -= a; if (left) put(Game.player.inv, k, -left); } },
  /** Má hráč dost? Když ne, řekne mu, kolik chybí. */
  afford(price, dust, how) { const p = Game.player, lack = how === 'dust' ? dust - this.data.dust : price - p.credits; if (lack > 0) UI.message(how === 'dust' ? `Chybí ti ${lack} hvězdného prachu.` : `Chybí ti ${money(Math.ceil(lack))} zlata.`, 'bad'); return lack <= 0; },
  /** Zaplatí zlato nebo prachem. */
  pay(price, dust, how) { if (!this.afford(price, dust, how)) return false; if (how === 'dust') this.data.dust -= dust; else Game.player.credits -= price; Sound.play('quest'); return true; },
  expand(how) { const d = this.data, n = d.level + 1; if (n >= ISLAND.sizes.length || !this.pay(ISLAND.price[n], ISLAND.dust[n], how)) return; d.level = n; const w = Game.worlds.home; w.cells.clear(); w.tiles.clear(); w.dugIn.clear(); w.turn = (w.turn || 0) + 1; if (this.isHere) { Gfx.clearWorld(); Gfx.ready(w, Player.eye(Game.player)); } UI.message(`Ostrov se rozrostl na průměr ${this.radius * 2} metrů.`, 'good'); Save.now(); },
  /** Vylepšení se vyrábí z materiálu v dílně. */
  upgrade(k) { const u = UPGRADES[k], n = up(k), c = u.cost[n]; if (!c) return; if (!this.hasPiece('workshop')) return UI.message('Vylepšení se vyrábí v dílně. Postav ji na ostrově.', 'bad'); if (!this.has(c)) return UI.message('Na tohle vylepšení ti chybí materiál.', 'bad'); this.take(c); this.raise(k); },
  raise(k) { const n = this.data.up[k] = up(k) + 1; Game.made.crafted = (Game.made.crafted || 0) + 3; Sound.play('quest'); UI.message(`${UPGRADES[k].name}: stupeň ${n}.`, 'good'); },  minePrice: k => { const r = ITEMS[k].rare ?? 0; return [[300, 2], [500, 3], [1200, 7], [3000, 15], [8000, 35], [20000, 80]][r]; },
  rate(m) { return [12, 24, 48][m.level] * (rarity(m.k)?.[2] || 1) * (1 + up('drill') * .25); },
  /** Koupě naleziště: hráč dostane průhledný náhled a sám ukáže, kam ho chce. Platí se až při postavení. */
  buyMine(k, how) { const d = this.data, [a, b] = this.minePrice(k); if (d.mines.length >= ISLAND.slots[d.level]) return UI.message('Na ostrově už není místo. Nejdřív ho rozšiř.', 'bad'); if (!this.afford(a, b, how)) return; Game.plan = { k: 'mine', ore: k, how, r: 0 }; if (UI.page) UI.close(); UI.message('Ukaž, kam naleziště postavit, a klikni.'); },
  moveMine(i) { const m = this.data.mines[i]; if (!m) return; Game.plan = { k: 'mine', ore: m.k, move: m, r: 0 }; if (UI.page) UI.close(); },
  placeMine(s) {
    const d = this.data, q = Game.plan, why = this.canPlace(s); if (why) return UI.message(why + '.', 'bad');
    if (q.move) { this.regrow(q.move); Object.assign(q.move, { x: s.x, z: s.z }); } else { const [a, b] = this.minePrice(q.ore); if (d.mines.length >= ISLAND.slots[d.level] || !this.pay(a, b, q.how)) return; d.mines.push({ k: q.ore, level: 0, x: s.x, z: s.z, t: 0 }); UI.message(`Nové naleziště: ${nameOf(q.ore).toLowerCase()}. Těží samo do skladu ostrova.`, 'good'); }
    this.regrow(s); Game.plan = null; Sound.play('land'); Parts.burst([s.x, s.y + .5, s.z], 24, linear(ORE_LOOK[q.ore] || '#b09a88'), 4);
  },  raiseMine(i) { const m = this.data.mines[i], c = m && MINE_UPS[m.level]; if (!c) return; if (!this.has(c)) return UI.message('Na vylepšení naleziště ti chybí materiál.', 'bad'); this.take(c); m.level++; Sound.play('quest'); },

  // ---------- Čas ----------
  step(dt) {
    const d = this.data; for (const m of d.mines) { m.t += dt * this.rate(m) / 60; if (m.t >= 1) { const n = Math.floor(m.t); m.t -= n; const got = this.put(m.k, n); m.isFull = !got; if (got) Game.made[m.k] = (Game.made[m.k] || 0) + got; } }
    for (const k in this.count) if (PIECES[k].makes) for (const [q, n] of Object.entries(PIECES[k].makes)) { const a = d.acc[q] = (d.acc[q] || 0) + dt * n / 60 * this.count[k] * (1 + up('grow') * .25); if (a >= 1) { d.acc[q] = a % 1; const got = this.put(q, Math.floor(a)); if (got) Game.made[q] = (Game.made[q] || 0) + got; } }
    const j = d.jobs[0]; if (j) { const r = RECIPE[j.id]; if (!j.isOn) { if (!this.has(r.in)) { d.jobs.shift(); UI.message(`Dílna nemá suroviny na: ${nameOf(Object.keys(r.out)[0]).toLowerCase()}.`, 'bad'); return; } this.take(r.in); j.isOn = 1; j.t = 0; } j.t += dt * (1 + up('shop') / 3 + Skill.get('craft')); if (j.t >= r.time) { for (const k in r.out) { if (!Veci.prijmi(k, r.out[k])) this.put(k, r.out[k]); Game.made[k] = (Game.made[k] || 0) + r.out[k]; if (GEAR.includes(k)) { UI.message(`Nová výstroj: ${nameOf(k)}. Už ji máš na sobě.`, 'good'); Sound.play('quest'); } } Game.made.crafted = (Game.made.crafted || 0) + 1; j.isOn = 0; if (--j.n <= 0) d.jobs.shift(); } }
  },
  hasPiece(k) { return !!this.count[k]; },
  recipes(k) { return RECIPES.filter(r => (k === 'furnace' ? r.m === 'm_furnace' || r.m === 'm_blast' : (r.m === 'm_assembler' || r.m === 'm_chem') && (!LOCKED_RECIPES[Object.keys(r.out)[0]] || GEAR.includes(Object.keys(r.out)[0]))) && !Object.keys(r.in).some(q => /^(cr_|pu_)/.test(q))); },
  job(id, n) { const r = RECIPE[id]; if (!this.has(r.in)) return UI.message('Na tohle nemáš suroviny v batohu ani ve skladu.', 'bad'); if (this.data.jobs.length > 11) return; this.data.jobs.push({ id, n, t: 0 }); },

  // ---------- Stavba ----------
  /** Kam díl přijde: střed pole, hrana pole, nebo volné místo na podlaze. */
  spot(k, rot, eye, d) {
    const P = PIECES[k]; let hit = null; for (let t = 1; t < 11 && !hit; t += .15) { const q = [0, 1, 2].map(i => eye[i] + d[i] * t); if (q[1] < Game.world.height(q[0], q[2]) || this.at(q)) hit = [0, 1, 2].map(i => eye[i] + d[i] * (t - .15)); } const q = hit || [0, 1, 2].map(i => eye[i] + d[i] * 6);
    const L = Math.max(0, Math.round((q[1] - BASE - (P.edge || k === 'pillar' ? .8 : 0)) / FLOOR)), y = BASE + L * FLOOR, X = Math.round(q[0] / GRID), Z = Math.round(q[2] / GRID);
    if (P.edge) { const u = q[0] / GRID - X, v = q[2] / GRID - Z, isX = Math.abs(u) > Math.abs(v); return { k, x: (X + (isX ? Math.sign(u) * .5 : 0)) * GRID, y, z: (Z + (isX ? 0 : Math.sign(v) * .5)) * GRID, r: (isX ? 1 : 0) + (rot & 2) }; }
    if (P.free) { const x = Math.round(q[0] * 2) / 2, z = Math.round(q[2] * 2) / 2, onFloor = this.data.builds.some(b => b.k === 'floor' && Math.abs(b.x - x) < 2.1 && Math.abs(b.z - z) < 2.1 && Math.abs(b.y - q[1]) < 1.2), ground = Game.world.height(x, z); return { k, x, y: onFloor ? this.data.builds.filter(b => b.k === 'floor' && Math.abs(b.x - x) < 2.1 && Math.abs(b.z - z) < 2.1).map(b => b.y).sort((a, b) => Math.abs(a - q[1]) - Math.abs(b - q[1]))[0] : ground, z, r: rot }; }
    if (k === 'pillar') return { k, x: (Math.round(q[0] / GRID - .5) + .5) * GRID, y, z: (Math.round(q[2] / GRID - .5) + .5) * GRID, r: 0 };
    return { k, x: X * GRID, y, z: Z * GRID, r: rot };
  },
  canPlace(s) {
    if (s.k === 'mine') { if (Math.hypot(s.x, s.z) > this.radius - 8) return 'Moc blízko u vody'; if (this.data.mines.some(m => m !== Game.plan?.move && Math.hypot(m.x - s.x, m.z - s.z) < 4)) return 'Moc blízko jiného naleziště'; if (this.data.builds.some(b => b.y < BASE + 3 && Math.abs(b.x - s.x) < 6 && Math.abs(b.z - s.z) < 6 && this.space(b).some(q => Math.hypot(Math.max(q[0] - s.x, 0, s.x - q[3]), Math.max(q[2] - s.z, 0, s.z - q[5])) < 1.8))) return 'Tady stojí stavba'; return Game.world.isDug(s.x, s.z, 1.5) ? 'Tady je výkop' : ''; }
    if (PIECES[s.k].need > Goals.done) return `Nejdřív splň ${PIECES[s.k].need} cílů`; if (Math.hypot(s.x, s.z) > this.radius - 3 || s.y > BASE + FLOOR * 8) return 'Mimo ostrov'; const P = PIECES[s.k]; if (this.data.builds.some(b => b.k !== 'floor' === (s.k !== 'floor') && Math.hypot(b.x - s.x, b.z - s.z) < .6 && Math.abs(b.y - s.y) < 1 && !!PIECES[b.k].free === !!P.free) || this.clash(s)) return 'Tady už něco stojí'; if (this.data.mines.some(m => s.y < BASE + 3 && Math.hypot(m.x - s.x, m.z - s.z) < (P.free ? 2.6 : 3.7))) return 'Tady je naleziště'; return this.has(P.cost) ? '' : 'Chybí materiál'; },
  /** Prostor, který díl zabírá. Schody berou celé pole na výšku patra. */
  space(b) { return PIECES[b.k].ramp ? [[b.x - 2, b.y, b.z - 2, b.x + 2, b.y + FLOOR, b.z + 2]] : [...this.boxes(b)]; },
  /** Překrýval by se volně stojící díl nebo schody s něčím? Podlaha a rohy stěn se dotýkat smějí. */
  clash(s) { const own = this.space(s), isBig = k => PIECES[k].free || PIECES[k].ramp; return this.data.builds.some(b => b.k !== 'floor' && s.k !== 'floor' && (isBig(b.k) || isBig(s.k)) && Math.abs(b.x - s.x) < 5 && Math.abs(b.z - s.z) < 5 && this.space(b).some(q => own.some(o => [0, 1, 2].every(i => Math.min(q[i + 3], o[i + 3]) - Math.max(q[i], o[i]) > .17)))); },
  /** Stojí tu těsně nad zemí stavba nebo naleziště? Tam nic neroste. */
  covers(x, z, pad = 0) {
    const d = this.data; for (const b of this.around(x, z)) { if (b.y > BASE + 1.5 || Math.abs(b.x - x) > 4 || Math.abs(b.z - z) > 4) continue; for (const q of this.space(b)) if (x > q[0] - pad && x < q[3] + pad && z > q[2] - pad && z < q[5] + pad) return true; }
    return d.mines.some(m => Math.hypot(m.x - x, m.z - z) < 1.5 + pad);
  },
  /** Po změně stavby se přepočítá, kde smí růst tráva a keře. */
  regrow(at) { const w = Game.worlds.home; this.gridOf = null; w.turn = (w.turn || 0) + 1; if (at) for (let j = Math.floor((at.z - 4) / 6); j <= (at.z + 4) / 6; j++) for (let i = Math.floor((at.x - 4) / 6); i <= (at.x + 4) / 6; i++) Gfx.tufts?.delete(i * 65536 + j); else Gfx.tufts?.clear(); Gfx.grassAt = Gfx.floraAt = null; },
  /** Kde paprsek narazí do stavby: {b, d} nebo null. */
  ray(eye, d, far) {
    let best = null, top = far; const slab = q => { let a = 0, b = top; for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) { if (eye[i] < q[i] || eye[i] > q[i + 3]) return null; continue; } let n = (q[i] - eye[i]) / d[i], f = (q[i + 3] - eye[i]) / d[i]; if (n > f) [n, f] = [f, n]; a = Math.max(a, n); b = Math.min(b, f); } return a <= b ? [a, b] : null; };
    const mx = eye[0] + d[0] * far / 2, mz = eye[2] + d[2] * far / 2; for (const b of this.data.builds) if (Math.abs(b.x - mx) < far / 2 + 4 && Math.abs(b.z - mz) < far / 2 + 4) for (const q of this.space(b)) { const s = slab(q); if (!s) continue; if (!PIECES[b.k].ramp) { if (s[0] < top) { top = s[0]; best = b; } continue; } for (let t = s[0]; t <= s[1]; t += .08) { const y = this.ramp(b, eye[0] + d[0] * t, eye[2] + d[2] * t), h = eye[1] + d[1] * t; if (y !== null && h < y + .05 && h > y - .45) { if (t < top) { top = t; best = b; } break; } } }
    return best && { b: best, d: top };
  },
  /** Světla na ostrově: lampy a oheň v pecích. */
  lights() { const l = []; for (const b of this.data.builds) if (PIECES[b.k].light) { const q = PIECES[b.k].light; l.push([b.x, b.y + q[0], b.z, ...q.slice(1)]); } else if (b.k === 'furnace') { const a = b.r * Math.PI / 2, k = this.data.jobs.length ? 1 + Math.sin(Game.time * 13) * .15 : .35; l.push([b.x + Math.sin(a) * 1.15, b.y + .6, b.z + Math.cos(a) * 1.15, 6, 2.6 * k, 1.1 * k, .35 * k]); } for (const m of this.data.mines) l.push([m.x, Game.world.height(m.x, m.z) + 3.15, m.z, 5, .5, 1.3, .7]); return l; },
  build(s) { if (s.k === 'mine') return this.placeMine(s); const why = this.canPlace(s), d = this.data; if (why) return UI.message(why + '.', 'bad'); this.take(PIECES[s.k].cost); if (d.fin !== 'plain') s.f = d.fin; d.builds.push(s); this.regrow(s); this.note(s, 1); Sound.play('land'); Parts.burst([s.x, s.y + .3, s.z], 10, [.8, .75, .65], 2.5); },
  remove(b) { const d = this.data, i = d.builds.indexOf(b); if (i < 0) return; d.builds.splice(i, 1); this.regrow(b); this.note(b, -1); for (const [k, n] of Object.entries(PIECES[b.k].cost)) put(Game.player.inv, k, n); Sound.play('break'); },
  /** Počítadla pro cíle. Rozebraný díl se zase odečte. */
  note(b, n) { const m = Game.made; for (const k of ['placed', 'b_' + b.k, ...(b.f ? ['f_' + b.f] : [])]) m[k] = Math.max(0, (m[k] || 0) + n); },
  /** Přebarví díl zvoleným povrchem. */
  paint(b) { const f = this.data.fin, was = b.f || 'plain'; if (f === was) return; this.note(b, -1); if (f === 'plain') delete b.f; else b.f = f; this.note(b, 1); Sound.play('click'); },
  buyFinish(k, how) { const d = this.data, f = FINISHES.find(q => q.k === k); if (!d.fins[k]) { if (!this.pay(...f.price, how)) return; d.fins[k] = 1; UI.message(`Nový povrch: ${f.name.toLowerCase()}.`, 'good'); } d.fin = k; },  /** Kvádry dílu ve světě: [x0, y0, z0, x1, y1, z1] */
  *boxes(b) { for (const [x, y, z, a, h, c] of PIECES[b.k].box) { const q = b.r & 1, s = b.r & 2 ? -1 : 1, px = (q ? z : x) * s, pz = (q ? -x : z) * s, hx = q ? c : a, hz = q ? a : c; yield [b.x + px - hx, b.y + y - h, b.z + pz - hz, b.x + px + hx, b.y + y + h, b.z + pz + hz]; } },
  /** Výška schodů v bodě, nebo null. Stoupají ve směru otočení. */
  ramp(b, x, z) { const u = x - b.x, v = z - b.z; if (Math.abs(u) > 2 || Math.abs(v) > 2) return null; const t = [-v, -u, v, u][b.r & 3]; return b.y + (t + 2) / 4 * FLOOR; },
  at(q) { for (const b of this.around(q[0], q[2])) { if (Math.abs(b.x - q[0]) > 4 || Math.abs(b.z - q[2]) > 4) continue; for (const e of this.boxes(b)) if (q[0] > e[0] - .05 && q[0] < e[3] + .05 && q[1] > e[1] - .05 && q[1] < e[4] + .05 && q[2] > e[2] - .05 && q[2] < e[5] + .05) return b; if (PIECES[b.k].ramp) { const y = this.ramp(b, q[0], q[2]); if (y !== null && Math.abs(q[1] - y) < .25) return b; } } return null; },
  aim(eye, d) { const h = this.ray(eye, d, 9), far = h ? h.d : 9; for (const m of this.data.mines) { const t = Mining.ball(eye, d, [m.x, Game.world.height(m.x, m.z) + 1.4, m.z], [1.5, 1.9, 1.5]); if (t >= 0 && t < far) return { mine: m }; } if (!h) return null; const g = Game.world.ray(eye, d, h.d); return g < 0 ? h.b : null; },
  /** Srážky postavy se stavbou. @returns výška podlahy */
  collide(p) {
    let deck = -1e9; const R = .32, T = 1.78;
    for (const b of this.around(p.x, p.z)) {
      if (Math.abs(b.x - p.x) > 4 || Math.abs(b.z - p.z) > 4) continue;
      if (PIECES[b.k].ramp) { const y = this.ramp(b, p.x, p.z); if (y === null) continue; if (p.y > y - .8) { if (p.y < y + 2) deck = Math.max(deck, y); continue; }
        const under = y - .42, over = p.y + T - under; if (over <= 0) continue; // zespodu: hlava narazí, tělo se odsune tam, kde je pod schody výš
        if (p.vy > 0 && over < .5) { p.y = under - T; p.vy = 0; } else { const v = [[0, -1], [-1, 0], [0, 1], [1, 0]][b.r & 3], k = Math.min(over / (FLOOR / GRID), .35); p.x += v[0] * k; p.z += v[1] * k; const q = p.vx * v[0] + p.vz * v[1]; if (q < 0) { p.vx -= q * v[0]; p.vz -= q * v[1]; } } continue; }
      for (const [x0, y0, z0, x1, y1, z1] of this.boxes(b)) {
        if (p.x < x0 - R || p.x > x1 + R || p.z < z0 - R || p.z > z1 + R || p.y > y1 + .6 || p.y + T < y0) continue;
        if (p.y >= y1 - .55) { if (p.x > x0 - .15 && p.x < x1 + .15 && p.z > z0 - .15 && p.z < z1 + .15) deck = Math.max(deck, y1); continue; }
        if (p.y + T - y0 < .6 && p.vy > 0) { p.y = y0 - T; p.vy = 0; continue; }
        const out = [[p.x - x0 + R, 'x', -1], [x1 + R - p.x, 'x', 1], [p.z - z0 + R, 'z', -1], [z1 + R - p.z, 'z', 1]].sort((a, c) => a[0] - c[0])[0]; p[out[1]] += out[0] * out[2]; const v = 'v' + out[1]; if (p[v] * out[2] < 0) p[v] = 0;
      }
    }
    for (const m of this.data.mines) deck = Math.max(deck, Solid.post(p, m.x, m.z, 1.7, 0, Game.world.height(m.x, m.z) + 2.2, .3));
    const r = Math.hypot(p.x, p.z), max = this.radius + 20; if (r > max) { p.x *= max / r; p.z *= max / r; if (!this.saidEdge) { this.saidEdge = 1; setTimeout(() => { this.saidEdge = 0; }, 8000); UI.message('Dál tvůj svět nesahá. Rozšíření koupíš ve správě ostrova (O).'); } }
    return deck;
  },
  draw() {
    const live = Gfx.live, w = Game.world; for (const b of this.data.builds) { const f = b.f ? FINISH[b.f] : null; live['b_' + b.k].add(b.x, b.y, b.z, 1, b.r * Math.PI / 2, 0, 0, 1, f ? f.t : W, f ? f.m : 0); if ((b.k === 'fire' || b.k === 'torch') && chance(.25)) Parts.add([b.x + rnd(-.1, .1), b.y + PIECES[b.k].light[0], b.z + rnd(-.1, .1)], [rnd(-.2, .2), rnd(.8, 1.6), rnd(-.2, .2)], [1, .5, .15], .07, .7); if (b.k === 'fountain' && chance(.5)) Parts.add([b.x, b.y + 1.5, b.z], [rnd(-1, 1), rnd(2, 3), rnd(-1, 1)], [.5, .8, 1], .05, .8, 7); }
    for (const m of this.data.mines) { if (m === Game.plan?.move) continue; const { x, z } = m, y = w.height(x, z); live.b_mine.add(x, y, z, 1, x * .7 + z, 0, .1, 1, linear(ORE_LOOK[m.k] || '#b09a88')); if (!m.isFull) { const t = Game.time * 2 % 1; Gfx.spark([x, y + .5 + t * 1.5, z], .16, linear(ORE_LOOK[m.k] || '#b09a88'), 1 - t); } }
    const g = Game.ghost; if (g) { const bad = this.canPlace(g); live['b_' + g.k].add(g.x, g.y, g.z, 1.004, g.r * Math.PI / 2, 0, .45, 1.004, bad ? [1.6, .25, .2] : [.35, 1.5, .7]); }
  },

  // ---------- Přenos ----------
  /** Kurz na planetu se platí jednou, potom tam létáš zdarma. */
  course(k) { const c = WORLDS[k].course, d = this.data; if (!c || d.course[k]) return true; if (!this.has(c)) { UI.message('Na kurz ti chybí palivo nebo díly. Vyrobíš je v dílně, nebo koupíš ve městě.', 'bad'); return false; } this.take(c); d.course[k] = 1; UI.message(`Kurz na planetu ${WORLDS[k].name} je zapsaný.`, 'good'); return true; },
  async travel(to = this.isHere ? Game.planet || 'vesna' : 'home') {
    const from = Game.world.key; if (this.isBusy || !Game.isRunning || to === from) return; const range = WORLDS[to].range; if (range && Hero.isOn && !Ladeni.volno && Hero.v.level < range[0] - 3) return UI.message(`Na to potřebuješ úroveň ${range[0] - 3}.`, 'bad'); const p = Game.player; if (p.hurtAt && Game.time - p.hurtAt < 4) return UI.message('Těsně po zranění se přenést nejde.', 'bad');
    this.isBusy = true; Game.spots[from] = [p.x, p.y, p.z, p.yaw]; Game.ghost = Game.plan = Game.piece = null; Sound.play('warp'); $('warp').className = 'on'; await new Promise(r => setTimeout(r, 450));
    const w = Game.world = Game.worlds[to] ||= new World(to, WORLDS[to].seed ? WORLDS[to].seed : to === 'town' ? TOWN_SEED : Game.worlds.vesna.seed + 5 + 100 * Math.max(0, PLANET_KEYS.indexOf(to))); Gfx.clearWorld(); Life.list = []; const s = to === 'town' ? Town.ARRIVE : (to === 'home' && this.data.set.spawn) || (to === 'home' ? Game.spots[to] : null) || (w.p.isLone ? [0, w.height(0, 6) + .2, 6, 0] : [20, w.height(20, 14) + .2, 14, -2.1]); if (!w.p.isLone) Game.planet = to; Mounty.pryc(true); Object.assign(p, { x: s[0], y: Math.max(s[1], w.isDug(s[0], s[2]) ? s[1] : w.height(s[0], s[2])), z: s[2], yaw: s[3], vx: 0, vy: 0, vz: 0 }); Game.old = null; p.sky = 1; p.push = null; Hero.enter(w);
    await Gfx.ready(w, Player.eye(p)); $('warp').className = ''; this.isBusy = false; UI.message(({ home: 'Tohle je tvůj ostrov. B staví, O otevře správu, H tě přenese jinam.', town: 'Vítej v Obchodním městě. Přijdeš-li k někomu blíž, promluvíš si s ním klávesou E.', })[to] || `Planeta ${w.p.name}. ${w.p.text || ''}`, 'good'); if (to !== 'vesna' && !w.p.isDungeon) Game.made[to] = 1; Weather.now = 0; Game.made.trip = (Game.made.trip || 0) + 1; Save.now();
  },
};