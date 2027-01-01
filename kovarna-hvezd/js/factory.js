'use strict';
/**
 * Továrny. Stroj je obyčejný objekt {id, k, x, y, d, …} v `world.builds`; x, y je levý horní roh.
 * Směry dopravníku: 0 doprava, 1 dolů, 2 doleva, 3 nahoru.
 */
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const POLE_AREA = 7, POLE_REACH = 14, BELT_SPEED = 3.2, SPACING = .26, STORE = 2000;
const countOf = bag => { let n = 0; for (const k in bag) n += bag[k]; return n; };
const put = (bag, k, n = 1) => { bag[k] = (bag[k] || 0) + n; if (bag[k] <= 0) delete bag[k]; };

const Factory = {
  // ---------- Stavba ----------
  canPlace(world, k, x, y) {
    const { w, h } = MACHINES[k];
    if (y < 3 || y + h > H - 8 || (k === 'm_drill' && !world.nodeUnder(x, y))) return false;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = world.i(x + i, y + j); if (world.grid[n] || world.mat[n] === TID.wall && world.den[n] >= SOLID) return false; }
    return true;
  },
  place(world, k, x, y, d = 0, id = world.nextId++) {
    const { w, h } = MACHINES[k], b = { id, k, x: wrap(x), y, d };
    if (k !== 'm_belt' && k !== 'm_sorter') world.level(x, y, w, h); else for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) world.set(x + i, y + j, 0);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) world.grid[world.i(x + i, y + j)] = id;
    if (k === 'm_belt') b.items = []; else Object.assign(b, { in: {}, out: {}, t: 0 });
    if (k === 'm_battery') b.charge = 0;
    world.flora = world.flora.filter(f => { const a = dx(x, f.x); return !(a > -1 && a < w + 1 && f.y > y - 1 && f.y < y + h + 2); });
    world.builds.set(id, b);
    world.netDirty = true;
    return b;
  },
  /** Zboří stroj. @returns všechno, co se z něj vrátí */
  remove(world, b) {
    const { w, h, cost, gives = 1 } = MACHINES[b.k], back = {};
    for (const k in cost) put(back, k, gives > 1 ? (chance(1 / gives) ? cost[k] : 0) : cost[k]);
    for (const bag of [b.in, b.out]) for (const k in bag || {}) put(back, k, bag[k]);
    for (const item of b.items || []) put(back, item.k);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) world.grid[world.i(b.x + i, b.y + j)] = 0;
    world.builds.delete(b.id);
    world.netDirty = true;
    for (const k in back) if (!back[k]) delete back[k];
    return back;
  },
  at(world, x, y) { return y < 0 || y >= H ? null : world.builds.get(world.grid[world.i(Math.floor(x), Math.floor(y))]) || null; },
  center(b) { const m = MACHINES[b.k]; return [b.x + m.w / 2, b.y + m.h / 2]; },

  // ---------- Co stroj přijme ----------
  recipesOf(k, planet) { return RECIPES.filter(r => r.m === k && (!r.planet || r.planet === planet) && Game.canCraft(r)); },
  /** Pec, drtič a pračka si postup vyberou samy podle surovin, ostatní mají zvolený. */
  isAuto: k => k === 'm_furnace' || k === 'm_crusher' || k === 'm_washer' || k === 'm_green' || k === 'm_blast',
  accepts(world, b, k) {
    const m = MACHINES[b.k], many = (b.in && b.in[k]) || 0;
    if (b.k === 'm_belt') return false;
    if (b.k === 'm_chest') return countOf(b.in) < STORE;
    if (m.fuel && FUELS[k] && many < 20) return true;
    if (m.burns) return !!m.burns[k] && many < 20;
    if (b.k === 'm_lab') return k.startsWith('sci') && many < 20;
    if (b.k === 'm_cata') return countOf(b.in) < 60;
    if (b.k === 'm_forge') return k === 'starcore' && many < 1;
    if (this.isAuto(b.k)) return (!b.recipe || !!RECIPE[b.recipe]?.in[k]) && many < 24 && RECIPES.some(r => r.m === b.k && r.in[k]);
    const r = RECIPE[b.recipe];
    return !!r && !!r.in[k] && many < Math.max(12, r.in[k] * 3);
  },
  choose(b) {
    if (b.recipe) { const r = RECIPE[b.recipe]; return this.has(b, r) ? r : null; }
    if (!this.isAuto(b.k)) return null;
    let best = null;
    for (const r of RECIPES) if (r.m === b.k && this.has(b, r) && (!best || Object.keys(r.in).length > Object.keys(best.in).length)) best = r;
    return best;
  },
  has: (b, r) => Object.keys(r.in).every(k => (b.in[k] || 0) >= r.in[k]),

  // ---------- Elektrická síť ----------
  connect(world) {
    world.netDirty = false;
    const poles = [...world.builds.values()].filter(b => b.k === 'm_pole'), nets = [], top = b => [b.x + .5, b.y + .4];
    for (const p of poles) { p.net = -1; p.links = []; }
    poles.forEach((p, i) => { for (let j = 0; j < i; j++) { const [ax, ay] = top(p), [bx, by] = top(poles[j]); if (gap(ax, ay, bx, by) <= POLE_REACH) { p.links.push(poles[j].id); poles[j].links.push(p.id); } } });
    for (const p of poles) {
      if (p.net >= 0) continue;
      const stack = [p], id = nets.length;
      nets.push({ poles: [], builds: new Set(), supply: 0, demand: 0, share: 0, stored: 0 });
      while (stack.length) { const q = stack.pop(); if (q.net >= 0) continue; q.net = id; nets[id].poles.push(q); for (const l of q.links) stack.push(world.builds.get(l)); }
    }
    for (const b of world.builds.values()) {
      const m = MACHINES[b.k];
      b.power = -1;
      if (!m.use && !m.gen && !m.store) continue;
      for (const p of poles) { const px = p.x + .5, py = p.y + 1.5, ex = Math.max(0, Math.abs(dx(px, b.x + m.w / 2)) - m.w / 2), ey = Math.max(0, Math.abs(b.y + m.h / 2 - py) - m.h / 2); if (Math.max(ex, ey) <= POLE_AREA) { b.power = p.net; nets[p.net].builds.add(b); break; } }
    }
    world.nets = nets;
  },
  stepPower(world, dt, time) {
    if (world.netDirty || !world.nets) this.connect(world);
    const sun = daylight(world.planet, time) * world.planet.sun;
    for (const net of world.nets) {
      let supply = 0, demand = 0;
      const stores = [];
      for (const b of net.builds) {
        const m = MACHINES[b.k];
        if (m.store) stores.push(b);
        else if (m.gen) supply += this.generate(b, m, dt, sun);
        else if (m.use) { b.isBusy = this.wantsPower(b); demand += b.isBusy ? m.use : m.use * .05; }
      }
      let used = Math.min(supply, demand), spare = supply - demand;
      for (const s of stores) { // přebytek nabíjí, nedostatek vybíjí
        if (spare > 0) { const add = Math.min(spare, 200, (MACHINES.m_battery.store - s.charge) / dt); s.charge += add * dt; spare -= add; }
        else if (spare < 0) { const give = Math.min(-spare, 200, s.charge / dt); s.charge -= give * dt; spare += give; used += give; }
      }
      Object.assign(net, { supply, demand, share: demand > 0 ? Math.min(1, used / demand) : 1, stored: stores.reduce((n, s) => n + s.charge, 0) });
    }
  },
  generate(b, m, dt, sun) {
    if (m.solar) { b.isOn = sun > .05; return m.gen * sun; }
    const fuels = m.burns || FUELS;
    if (!(b.burn > 0)) { b.burn = 0; const k = Object.keys(b.in).find(q => fuels[q]); if (k) { put(b.in, k, -1); b.burn = b.burnMax = fuels[k]; } }
    b.isOn = b.burn > 0;
    if (!b.isOn) return 0;
    b.burn -= dt;
    return m.gen;
  },
  wantsPower(b) {
    if (b.k === 'm_drill') return countOf(b.out) < 12;
    if (b.k === 'm_lab') return !!b.active;
    if (['m_lamp', 'm_turret', 'm_radar', 'm_hab', 'm_receiver', 'm_forge'].includes(b.k)) return true;
    if (b.k === 'm_cata') return countOf(b.in) > 0 && !!b.to;
    if (b.k === 'm_pump') return countOf(b.out) < 12;
    return !!b.now || !!this.choose(b);
  },
  /** Síť, do které by stroj na tomhle místě patřil. */
  netAt(world, k, x, y) { const m = MACHINES[k]; for (const p of world.builds.values()) if (p.k === 'm_pole' && p.net >= 0 && Math.max(Math.abs(dx(p.x + .5, x + m.w / 2)) - m.w / 2, Math.abs(y + m.h / 2 - p.y - 1.5) - m.h / 2) <= POLE_AREA) return world.nets?.[p.net] || null; return null; },
  /** 0 = bez proudu, 1 = plný výkon */
  power(world, b) { const net = world.nets && world.nets[b.power]; return net ? net.share : 0; },

  // ---------- Krok ----------
  step(world, dt, time) {
    this.stepPower(world, dt, time);
    for (const b of world.builds.values()) if (b.k !== 'm_belt') this.work(world, b, dt);
    this.stepBelts(world, dt);
  },

  work(world, b, dt) {
    const m = MACHINES[b.k], power = m.use ? this.power(world, b) : 1;
    b.level = power;
    switch (b.k) {
      case 'm_drill': this.mine(world, b, dt * power); break;
      case 'm_lab': b.active = Game.isHost && Research.work(b, dt * power); break;
      case 'm_pump': this.pump(world, b, dt * power); break;
      case 'm_radar': if ((b.t += dt * power) > 3) { b.t = 0; b.r = Math.min(150, (b.r || 20) + 5); world.reveal(b.x + 1, b.y, b.r); } break;
      case 'm_cata': this.launch(world, b, dt * power); break;
      case 'm_forge': if (b.in.starcore && power > .98) { if ((b.t += dt) > 12) Game.win(world, b); } else b.t = 0; break;
      case 'm_furnace': case 'm_blast': case 'm_crusher': case 'm_washer': case 'm_centri': case 'm_assembler': case 'm_chem': case 'm_green': this.craft(world, b, m, dt * power, dt); break;
      default:
    }
    if (b.k === 'm_sorter') return this.sort(world, b);
    const bag = b.k === 'm_chest' ? b.in : b.out;
    b.pushIn = (b.pushIn || 0) - dt;
    if (b.pushIn <= 0 && bag && countOf(bag)) { b.pushIn = .22; this.push(world, b, m, bag); }
  },

  craft(world, b, m, dt, real) {
    if (m.fuel) { // pec hoří jen při práci
      if (!(b.burn > 0) && (b.now || this.choose(b))) { const k = Object.keys(FUELS).find(q => b.in[q]); if (k) { put(b.in, k, -1); b.burn = b.burnMax = FUELS[k]; } }
      b.isOn = b.burn > 0;
      if (!b.isOn) return;
      if (b.now) b.burn -= real;
    }
    if (!b.now) {
      if (countOf(b.out) > 14) return;
      const r = this.choose(b);
      if (!r || (r.planet && r.planet !== world.key)) return;
      for (const k in r.in) put(b.in, k, -r.in[k]);
      b.now = r.id; b.t = 0;
    }
    b.t += dt;
    const r = RECIPE[b.now];
    if (b.t < r.time) return;
    for (const k in r.out) { put(b.out, k, r.out[k]); Game.count(k, r.out[k]); }
    b.now = null; b.t = 0;
    world.noise = Math.min(100, world.noise + .12);
  },

  /** Vrt sedí na ložisku, které nikdy nedojde. Rychlost určuje vydatnost, proud a výzkum. */
  rate: node => Math.round(GRADES[node.rich][1] * (rarity(nodeItem(node.ore))?.[2] || 1) * (Research.techs.bore ? 2 : 1)),
  mine(world, b, dt) {
    const node = world.nodeUnder(b.x, b.y);
    b.node = node ? 1 : 0;
    if (!node || countOf(b.out) >= 12) return;
    b.ore = nodeItem(node.ore);
    b.t += dt;
    const time = 60 / this.rate(node);
    if (b.t < time) return;
    b.t = Math.min(time, b.t - time);
    put(b.out, b.ore);
    Game.count(b.ore);
    world.noise = Math.min(100, world.noise + .25);
  },  pump(world, b, dt) {
    let wet = 0;
    for (let y = b.y; y < b.y + 4; y++) for (let x = b.x - 1; x < b.x + 3; x++) if (world.liq[world.i(x, y)] > 80) wet++;
    b.isDry = wet < 2 || world.planet.liquid?.type === 'lava';
    if (b.isDry || countOf(b.out) >= 12 || (b.t += dt) < 1.5) return;
    b.t = 0;
    put(b.out, world.planet.liquid.type);
    Game.count(world.planet.liquid.type);
  },
  launch(world, b, dt) {
    if (!b.to || !countOf(b.in)) { b.t = 0; return; }
    if ((b.t += dt) < 8) return;
    const there = Game.worlds[b.to], goal = there && [...there.builds.values()].filter(q => q.k === 'm_receiver').sort((p, q) => countOf(p.out) - countOf(q.out))[0];
    if (!goal || countOf(goal.out) > 200) { b.isBlocked = true; return; }
    b.isBlocked = false;
    b.t = 0;
    let left = 30;
    for (const k of Object.keys(b.in)) { const n = Math.min(left, b.in[k]); put(b.in, k, -n); put(goal.out, k, n); left -= n; }
    b.fired = Game.time; goal.fired = Game.time + 2;
  },

  // ---------- Předávání věcí ----------
  /** Pole těsně kolem stroje: [x, y, směr ven]. */
  * rim(b, m) { for (let i = 0; i < m.w; i++) { yield [b.x + i, b.y + m.h, 1]; yield [b.x + i, b.y - 1, 3]; } for (let j = 0; j < m.h; j++) { yield [b.x + m.w, b.y + j, 0]; yield [b.x - 1, b.y + j, 2]; } },
  push(world, b, m, bag) {
    const rim = [...this.rim(b, m)], from = b.turn = ((b.turn || 0) + 1) % rim.length;
    for (let q = 0; q < rim.length; q++) {
      const [x, y, side] = rim[(from + q) % rim.length], belt = this.at(world, x, y);
      if (!belt || belt.k !== 'm_belt' || belt.d === (side + 2) % 4) continue; // dopravník mířící do stroje je vstup
      const k = Object.keys(bag).find(key => !(b.k === 'm_chest' && b.only && key !== b.only));
      if (k && this.toBelt(belt, k, side)) { put(bag, k, -1); return; }
    }
  },
  /** Položí věc na dopravník. @param side směr, kterým přichází */
  toBelt(belt, k, side) {
    const start = side === belt.d ? 0 : side === (belt.d + 2) % 4 ? .5 : .35;
    if (belt.items.some(q => Math.abs(q.p - start) < SPACING)) return false;
    belt.items.push({ k, p: start });
    belt.items.sort((a, c) => c.p - a.p);
    return true;
  },
  sort(world, b) { // třídič drží jednu věc a hned ji předá
    const k = Object.keys(b.in)[0];
    if (!k) return;
    const isMatch = b.only ? k === b.only : true, sides = isMatch ? [b.from ?? 0] : [((b.from ?? 0) + 1) % 4, ((b.from ?? 0) + 3) % 4];
    if (chance(.5)) sides.reverse();
    for (const side of sides) { const next = this.at(world, b.x + DIR[side][0], b.y + DIR[side][1]); if (next && this.hand(world, next, k, side)) { put(b.in, k, -1); return; } }
  },
  hand(world, next, k, side) {
    if (next.k === 'm_belt') return next.d !== (side + 2) % 4 && this.toBelt(next, k, side);
    if (next.k === 'm_sorter') { if (countOf(next.in)) return false; next.from = side; put(next.in, k); return true; }
    if (!this.accepts(world, next, k)) return false;
    put(next.in, k);
    return true;
  },
  stepBelts(world, dt) {
    const move = BELT_SPEED * dt;
    for (const b of world.builds.values()) {
      if (b.k !== 'm_belt' || !b.items.length) continue;
      let limit = 1.001;
      for (let i = 0; i < b.items.length; i++) {
        const item = b.items[i];
        item.p = Math.min(item.p + move, limit);
        if (i === 0 && item.p >= 1) {
          item.p = 1;
          const next = this.at(world, b.x + DIR[b.d][0], b.y + DIR[b.d][1]);
          if (next && this.hand(world, next, item.k, b.d)) { b.items.shift(); i--; continue; }
        }
        limit = item.p - SPACING;
      }
    }
  },

  /** Co stroji chybí. Zobrazuje se v jeho okně i jako značka nad ním. */
  trouble(world, b) {
    const m = MACHINES[b.k];
    if (b.isFree) return '';
    if (m.use && b.power < 0) return 'Není připojený ke sloupu vedení';
    if (m.use && this.power(world, b) < .05) return 'Síť nemá proud';
    if (m.gen && b.power < 0) return 'Není připojený ke sloupu vedení';
    if (m.fuel && !b.isOn && !Object.keys(FUELS).some(k => b.in[k]) && (m.gen || this.choose(b))) return 'Došlo palivo';
    if (m.burns && !b.isOn && !Object.keys(b.in).length) return 'Došlo palivo';
    if (b.k === 'm_drill' && !world.nodeUnder(b.x, b.y)) return 'Nestojí na ložisku';
    if (b.k === 'm_pump' && b.isDry) return 'Není v kapalině';
    if (['m_assembler', 'm_chem', 'm_centri'].includes(b.k) && !b.recipe) return 'Vyber, co má vyrábět';
    if (b.k === 'm_cata' && !b.to) return 'Vyber cílovou planetu';
    if (b.k === 'm_cata' && b.isBlocked) return 'V cíli není volný přijímač';
    if (b.k === 'm_lab' && !Research.current) return 'Vyber výzkum (klávesa T)';
    if (m.use && this.power(world, b) < .6) return 'Málo proudu, běží pomalu';
    return '';
  },
};

/** Výzkum je společný pro všechny světy i hráče. */
const Research = {
  techs: {}, current: null, points: {}, free: 0,
  isOpen(t) { return !this.techs[t.key] && t.req.every(k => this.techs[k]); },
  total: t => Object.values(t.cost).reduce((a, b) => a + b, 0),
  done(t) { return countOf(this.points[t.key] || {}); },
  /** Laboratoř spotřebuje jeden vzorek za čtyři vteřiny. */
  work(b, dt) {
    const t = TECH[this.current];
    if (!t) return false;
    const got = this.points[t.key] ||= {}, need = Object.keys(t.cost).find(k => (got[k] || 0) < t.cost[k] && b.in[k]);
    if (!need) return false;
    if ((b.t += dt) < 4) return true;
    b.t = 0;
    put(b.in, need, -1);
    put(got, need);
    if (this.done(t) >= this.total(t)) this.finish(t);
    return true;
  },
  /** Volný výzkum z objevů a datových jader doplní libovolný vzorek. */
  spendFree() {
    const t = TECH[this.current];
    if (!t || this.free < 1) return false;
    const got = this.points[t.key] ||= {}, need = Object.keys(t.cost).find(k => (got[k] || 0) < t.cost[k]);
    if (!need) return false;
    this.free--;
    put(got, need);
    if (this.done(t) >= this.total(t)) this.finish(t);
    return true;
  },
  finish(t) {
    this.techs[t.key] = 1;
    if (this.current === t.key) this.current = null;
    Game.tell(`Vyzkoumáno: ${t.name}. ${t.text}`, 'good');
    Sound.play('tech');
  },
};
