'use strict';
/** Svět: výška terénu kdekoli na planetě, výkopy, rostliny a skály. Vše se dopočítává ze semínka, ukládají se jen změny. */
const WORLDS = {
  vesna: {
    name: 'Vesna', kind: 'Živý svět', g: 1, sea: 0, hill: 1, peak: 1, mesa: 34, day: 1200,
    sky: ['#3d719c', '#cbd5d2'], fog: .00034, sun: [3.5, 3.0, 2.3], water: '#1f5f6a',
    grass: ['#3c5630', '#6f7a46'], soil: '#6a5240', rock: ['#7c726a', '#a09488'], sand: '#cdb48c', snow: '#eef2f6', leaf: ['#4d7a34', '#7f8f38', '#a8622e'], trunk: '#6a5242',
    flora: [['shroom', .22, .8, 2.2], ['tree', .34, .8, 1.9], ['palm', .14, .8, 1.5], ['bush', .8, .6, 1.3], ['rock', .5, .5, 2.4]],
    ores: [['ore_cu', 1], ['ore_fe', 1], ['coal', 1], ['ore_sn', .6], ['quartz', .35]],
  },
};
const ORE_LOOK = { ore_cu: '#ff8a4a', ore_sn: '#dfeaf2', ore_fe: '#b8735a', coal: '#22242c', quartz: '#f2f6ff', ore_ti: '#b79af0', sulfur: '#ffd83a', ore_li: '#ffd9b0', ore_w: '#7fb0a0', ore_pt: '#eafff0', exo: '#b45cff' };
const STATION_CELL = 2600, CELL = 32, GEN = 2;
const STATION_NAMES = ['Ozvěna', 'Křižovatka', 'Jantar', 'Severka', 'Mlýn', 'Kotva', 'Hvozd', 'Lucerna', 'Brod', 'Pramen', 'Skála', 'Majáček', 'Oáza', 'Hnízdo', 'Zvonice', 'Přístav'], STATION_TINTS = ['#e58a6a', '#6fb8c8', '#e0b04a', '#9a86d0', '#7fb87a', '#d87a9a', '#c8ccd8'];

/** Kameny a krystaly, které se drtí jako skála. */
const STONES = { rock: 'rubble', spire: 'rubble', gem: 'quartz' };
/** Na osobním ostrově žádná osada není. */
const NOWHERE = { id: 'nic', x: 1e7, y: 0, z: 1e7, dome: [1e7, 1e7], yaw: 0, kind: 0, name: '', isHome: true };

class World {
  constructor(key, seed) {
    const p = WORLDS[key], c = h => linear(h);
    Object.assign(this, { key, seed, p, a: new Noise(seed), b: new Noise(seed + 77), edits: new Map(), editCells: new Set(), gone: new Map(), stations: new Map(), cells: new Map(), dirty: [], tiles: new Map(), dugIn: new Set() });
    this.look = { grass: p.grass.map(c), soil: c(p.soil), rock: p.rock.map(c), sand: c(p.sand), snow: c(p.snow), leaf: p.leaf.map(c), trunk: c(p.trunk) };
  }

  // ---------- Výška ----------
  /** Krajina se střídá zhruba po kilometru: pláně, kopce, jezera, stolové hory a občas horský hřeben. */
  raw(x, z) {
    if (this.p.raw) return this.p.raw(this, x, z);
    const { a, b, p } = this, c = a.fbm(x / 2300 + .37, z / 2300 + .11, 3) * 1.5, wx = x + a.at(x / 260, z / 260 + 9) * 60, wz = z + a.at(x / 260 + 5, z / 260) * 60, r1 = a.at(x / 1050 + 50, z / 1050), r2 = b.at(x / 1250 + 20, z / 1250 + 70);
    const m = smooth(.2, .52, r2) * smooth(-.4, .1, c), hills = .3 + .9 * smooth(-.05, .45, r1);
    let h = 16 + c * 36 + a.fbm(wx / 330, wz / 330, 4) * 34 * p.hill * hills - smooth(.3, .7, -r2) * 24;
    if (m > 0) h += Math.pow(b.ridge(wx / 900, wz / 900, 5), 1.8) * 400 * m * p.peak;
    if (p.mesa) { const k = smooth(.12, .4, -r1), q = b.at(x / 400 + 3, z / 400); if (k > 0) h += k * (smooth(.1, .2, q) * p.mesa * (1 + .35 * b.at(x / 90, z / 90)) + smooth(.38, .45, q) * p.mesa * .7); }
    return h + a.fbm(x / 34, z / 34, 2) * 2;
  }
  /** Stanice: v každém čtverci 1,8 km jedna, první stojí u místa přistání. */
  stationIn(cx, cz) {
    const k = cx + ',' + cz; let s = this.stations.get(k);
    if (!s) { const h = hashOf(cx, cz, this.seed), x = cx || cz ? cx * STATION_CELL + (h % 900) - 450 : 46, z = cx || cz ? cz * STATION_CELL + ((h >>> 11) % 900) - 450 : 30; s = { id: k, x, z, y: Math.max(this.p.sea + 7, this.raw(x, z)), seed: h, isHome: !cx && !cz, kind: cx || cz ? (h >>> 5) % 3 : 0, yaw: cx || cz ? (h >>> 7) % 628 / 100 : 0, name: cx || cz ? STATION_NAMES[(h >>> 3) % STATION_NAMES.length] + ' ' + (1 + (h >>> 15) % 89) : 'Přistaviště', tint: linear(cx || cz ? STATION_TINTS[(h >>> 9) % STATION_TINTS.length] : '#ece6dc') }; s.dome = [s.x - 3 * Math.cos(s.yaw) - 3 * Math.sin(s.yaw), s.z + 3 * Math.sin(s.yaw) - 3 * Math.cos(s.yaw)]; this.stations.set(k, s); }
    return s;
  }
  stationNear(x, z) { if (this.p.isLone) return NOWHERE; return this.stationIn(Math.round(x / STATION_CELL), Math.round(z / STATION_CELL)); }
  base(x, z) { const s = this.stationNear(x, z), d = Math.hypot(x - s.x, z - s.z); return d < 30 ? s.y : d < 110 ? lerp(s.y, this.raw(x, z), smooth(30, 110, d)) : this.raw(x, z); }
  key2(x, z) { return (x + 2e6) * 4e6 + z + 2e6; }
  edit(x, z) {
    if (!this.editCells.size || !this.editCells.has(this.key2(Math.floor(x / 32), Math.floor(z / 32)))) return 0;
    const X = Math.floor(x), Z = Math.floor(z), u = x - X, v = z - Z, e = this.edits, q = (i, j) => e.get(this.key2(X + i, Z + j)) || 0;
    return lerp(lerp(q(0, 0), q(1, 0), u), lerp(q(0, 1), q(1, 1), u), v);
  }
  height(x, z) { return this.base(x, z) + this.edit(x, z); }
  normal(x, z, e = .6) { return V.norm([this.height(x - e, z) - this.height(x + e, z), 2 * e, this.height(x, z - e) - this.height(x, z + e)]); }

  /** Povrch v bodě: [r, g, b, kolik roste trávy, podíl trávy, hlíny, skály, písku]. Zbytek do jedné je sníh. */
  ground(x, z, h, ny) {
    const L = this.look, t = clamp(this.a.at(x / 130, z / 130) * .6 + .5 + this.b.at(x / 17, z / 17) * .22, 0, 1), sea = this.p.sea, w = [1, 0, 0, 0]; let c = mix3(L.grass[0], L.grass[1], t), g = 1;
    const over = (k, i, col) => { c = mix3(c, col, k); g *= 1 - k; for (let q = 0; q < 4; q++) w[q] *= 1 - k; if (i >= 0) w[i] += k; };
    over(smooth(.25, .6, this.b.at(x / 310 + 8, z / 310)) * .8, 1, L.soil);
    over(1 - smooth(1.2, 3.6, h - sea + this.a.at(x / 20, z / 20)), 3, L.sand);
    over(smooth(170, 220, h + this.a.at(x / 60, z / 60) * 30), -1, L.snow);
    over(1 - smooth(.66, .83, ny + this.a.at(x / 9, z / 9) * .05), 2, mix3(L.rock[0], L.rock[1], clamp(.5 + this.b.at(x / 40, h / 14) * .8, 0, 1)));
    return [c[0], c[1], c[2], g, ...w];
  }

  // ---------- Rostliny a skály ----------
  /** Všechno, co roste ve čtverci 32 m. Pořadí je stálé, takže stačí pamatovat si čísla vytěžených. */
  cell(cx, cz) {
    const k = cx + ',' + cz; let c = this.cells.get(k);
    if (c) { c.used = ++World.clock; return c; }
    c = { k, cx, cz, list: this.grow(cx, cz, k), used: ++World.clock };
    this.cells.set(k, c);
    if (this.cells.size > 1400) { const old = [...this.cells.values()].sort((a, b) => a.used - b.used).slice(0, 400); for (const q of old) this.cells.delete(q.k); }
    return c;
  }
  /** Rostliny a kameny čtverce ze semínka. */
  grow(cx, cz, k) {
    const r = randomOf(hashOf(cx, cz, this.seed + 5)), list = [], p = this.p, x0 = cx * CELL, z0 = cz * CELL, s = this.stationNear(x0 + 16, z0 + 16), lush = smooth(-.35, .45, this.b.at(x0 / 260, z0 / 260));
    const put = (model, s0, s1, more) => {
      const x = x0 + r() * CELL, z = z0 + r() * CELL, q = r(), yaw = r() * TAU, size = s0 + (s1 - s0) * q * q, y = this.base(x, z);
      if (y < p.sea + 1.2 || Math.hypot(x - s.x, z - s.z) < 36 || (p.isIsland && Math.hypot(x, z) < 15)) return;
      const ny = this.normal(x, z, 1.5)[1]; if (ny < (more.slope || .8)) return;
      list.push({ i: list.length, cell: k, model, x, y, z, yaw, s: size, h: size * (.85 + r() * .3), seed: r(), ...more });
    };
    for (const [model, rate, a, b] of p.flora) { const n = rate * (STONES[model] ? 1 : .25 + lush * 1.5), c2 = Math.floor(n + r()); for (let i = 0; i < c2; i++) { const isRock = !!STONES[model]; put(model, a, b, { tint: isRock ? mix3(this.look.rock[0], this.look.rock[1], r()) : this.look.leaf[Math.floor(r() * this.look.leaf.length)], item: STONES[model] || 'biomass', slope: isRock ? .6 : .82 }); } }
    if (p.ores.length && r() < .30) { const all = p.ores.reduce((q, o) => q + o[1], 0); let v = r() * all; const ore = p.ores.find(o => (v -= o[1]) <= 0) || p.ores[0]; for (let i = 0; i < 1 + Math.floor(r() * 2); i++) put('ore', .8, 1.7, { tint: linear(ORE_LOOK[ore[0]]), item: ore[0], slope: .55, glow: .12 }); }
    return list;
  }
  /** Odstín kusu. Listí stromů má vlastní barvu z fotky, planeta ji jen posune. */
  tintOf(o) { if (o.look) return o.look; if (!['tree', 'fir', 'bush', 'herb', 'rock'].includes(o.model)) return o.tint; const top = Math.max(...o.tint) || 1, k = this.key === 'vesna' || this.p.isLone ? .3 : o.model === 'rock' ? .6 : .8; return o.look = mix3(W, o.tint.map(v => v / top * 1.15), k); }
  isGone(o) { if (this.p.covers?.(o.x, o.z, .6 * o.s) || (this.p.isIsland && !Home.data.set.trees)) return true; return this.gone.has(o.cell + ':' + o.i); }
  /** Věci v okolí bodu. */
  *near(x, z, r) { for (let j = Math.floor((z - r) / CELL); j <= (z + r) / CELL; j++) for (let i = Math.floor((x - r) / CELL); i <= (x + r) / CELL; i++) for (const o of this.cell(i, j).list) if (!this.isGone(o) && Math.hypot(o.x - x, o.z - z) < r + o.s * 2) yield o; }
}
World.clock = 0;