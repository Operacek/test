'use strict';
/**
 * Stav hry, akce hráče a hlavní smyčka. Každá změna světa jde přes Game.act(): hostitel ji provede,
 * host ji pošle hostiteli. Hra pro jednoho je hostitel bez hostů.
 */
const Game = {
  worlds: {}, world: null, player: null, time: 0, seed: 1, made: {}, built: {}, visited: {}, catalog: {}, logs: [], quest: 0, won: 0,
  isRunning: false, isHost: true, isGod: false, tick: 0, build: null, held: null, keys: {}, mouse: { x: 0, y: 0, l: false, r: false },

  // ---------- Pomocné ----------
  playersOn(world) { const list = [...Net.players.values()].filter(p => p.planet === world.key && p.isIn); if (this.player && this.world === world && this.isRunning) list.push(this.player); return list; },
  tell(text, kind = '') { UI.message(text, kind); if (this.isHost) Net.send({ t: 'say', s: text, k: kind }); },
  count(k, n = 1) { if (this.isHost) this.made[k] = (this.made[k] || 0) + n; },
  give(p, k, n = 1) { if (!p) return; put(p.inv, k, n); this.count(k, n); if (p === this.player) UI.pickup(k, n); else Net.touchBag(p); },
  canCraft(r) { return !LOCKED_RECIPES[Object.keys(r.out)[0]] || !!Research.techs[LOCKED_RECIPES[Object.keys(r.out)[0]]]; },
  hasMachine(k) { return START_MACHINES.includes(k) || TECHS.some(t => Research.techs[t.key] && t.machines.includes(k)); },
  canFly(key) { return key === 'vesna' || TECHS.some(t => Research.techs[t.key] && t.planets.includes(key)); },
  fuelTo(key) { return Math.max(PLANETS[key].fuel, PLANETS[this.world.key].fuel) || 3; },

  /** Naplánuje ruční výrobu i s chybějícími díly. @returns {steps, missing} */
  plan(inv, r, n = 1) {
    const bag = { ...inv }, steps = [], missing = {};
    const make = (recipe, depth) => {
      for (const k in recipe.in) {
        while ((bag[k] || 0) < recipe.in[k]) {
          const sub = RECIPES.find(q => q.hand && q.out[k] && this.canCraft(q));
          if (!sub || depth > 5 || !make(sub, depth + 1)) { missing[k] = recipe.in[k] - (bag[k] || 0); return false; }
        }
        bag[k] -= recipe.in[k];
      }
      for (const k in recipe.out) bag[k] = (bag[k] || 0) + recipe.out[k];
      steps.push(recipe.id);
      return true;
    };
    for (let i = 0; i < n; i++) if (!make(r, 0)) return i ? { steps, missing: {} } : { steps: null, missing };
    return { steps, missing };
  },

  // ---------- Akce ----------
  act(name, args = {}) {
    if (this.isHost) return Actions[name](this.player, this.world, args);
    if (name === 'dig') this.world.dig(args.x, args.y, args.r, args.p, args.l); // vlastní kopání je vidět hned
    if (name === 'shoot') Actions.shoot(this.player, this.world, args);
    Net.act(name, args);
    return null;
  },

  // ---------- Planety ----------
  async loadWorld(key, onStep) {
    if (!this.worlds[key]) {
      const w = new World(key, (this.seed * 31 + Object.keys(PLANETS).indexOf(key) * 1009) >>> 0);
      for (const step of w.generate()) { onStep?.(step); await new Promise(r => setTimeout(r, 0)); }
      this.worlds[key] = w;
      const x = key === 'vesna' ? -13 : -9, hab = Factory.place(w, 'm_hab', x, w.floorAt(x + 2, w.start - 12) - 3);
      hab.isFree = 1;
      if (key !== 'vesna') Factory.place(w, 'm_pad', 2, w.floorAt(5, w.start - 12) - 2).hasRocket = 1;
      Life.spawn(w, 'guard', w.gate[0], w.gate[1]);
    }
    return this.worlds[key];
  },
  enter(key, isFresh) {
    const w = this.world = this.worlds[key], p = this.player;
    this.visited[key] = 1;
    if (isFresh) { const pad = [...w.builds.values()].find(b => b.k === 'm_pad'); p.x = pad ? pad.x + 8 : 0; p.y = w.floorAt(p.x, w.start - 14) - .3; p.vx = p.vy = 0; }
    p.planet = key; p.air = SUIT_AIR[p.gear.suit];
    cam.x = cam.ux = p.x; cam.y = p.y - 3;
    Gfx.setWorld(w);
    UI.newMap();
    this.build = null;
  },
  async fly(key) {
    if (this.isFlying) return;
    this.isFlying = true;
    UI.close();
    Sound.play('launch');
    await UI.flight(this.world.key, key, async say => { if (this.isHost) { await this.loadWorld(key, say); this.enter(key, true); } else await Net.travel(key); });
    this.isFlying = false;
    this.acc = 0;
    UI.message(`${PLANETS[key].name}. ${PLANETS[key].text}`, 'good');
    if (this.player.gear.suit < PLANETS[key].need) UI.message(`Pozor, ${PLANETS[key].hazard}: na tenhle svět potřebuješ skafandr ${['', 'I', 'II', 'III', 'IV'][PLANETS[key].need]}. V modulu jsi v bezpečí.`, 'bad');
    if (this.isHost) Save.soon();
  },
  win(world, b) { b.in = {}; if (this.won) return; this.won = 1; Net.send({ t: 'won' }); UI.win(); Save.soon(); },

  // ---------- Vstup ----------
  aimAt() { const p = this.player, { x, y } = this.mouse; p.mx = cam.x + (x / innerWidth * 2 - 1) * cam.hw; p.my = cam.y + (y / innerHeight * 2 - 1) * cam.hh; return [p.mx, p.my]; },

  useTool(dt) {
    const p = this.player, w = this.world, [mx, my] = this.aimAt();
    p.beam = null;
    this.cool = Math.max(0, (this.cool || 0) - dt);
    if (p.dead > 0) return;
    if (this.build) return this.placing();
    if (this.held !== null) { if (this.mouse.r) this.held = null; else if (this.mouse.l) { this.mouse.l = false; this.useItem(p.hot[this.held]); } return; }
    if (!this.mouse.l) { this.scanT = 0; Sound.hum(0); if (this.mouse.r) this.removing(dt); else this.breakT = 0; return; }
    if (p.tool === 1) {
      const [hx, hy] = Player.hand(p), reach = 9, d = Math.min(reach, gap(hx, hy, mx, my)), a = Math.atan2(my - hy, dx(hx, mx)), { r, power } = DRILLS[p.gear.drill];
      let t = 0;
      while (t < d && w.field(hx + Math.cos(a) * t, hy + Math.sin(a) * t) < .5) t += .25;
      const x = hx + Math.cos(a) * t, y = hy + Math.sin(a) * t;
      p.beam = [x, y];
      Sound.hum(1);
      this.digT = (this.digT || 0) + dt;
      if (this.digT < .05) return;
      const plant = w.flora.find(f => Math.abs(dx(f.x, x)) < .9 * f.s + .3 && y < f.y + .3 && y > f.y - ART[f.k][5] * 1.6 * f.s);
      if (plant && t >= d - .4) this.act('cut', { x: plant.x, y: plant.y, dt: this.digT });
      const res = this.act('dig', { x, y, r: r, p: power * this.digT * (p.stim > 0 ? 1.5 : 1), l: p.gear.drill });
      if (res?.hit || (!this.isHost && w.solid(Math.floor(x), Math.floor(y)))) { Parts.burst(x, y, 2, [1, .75, .4], 5, .1, .4); if (w.planet.life.includes('worm')) w.noise = Math.min(100, w.noise + .02); }
      if (res?.isHard && !this.hardAt) { this.hardAt = 2; UI.message(res.hard, 'bad'); }
      this.digT = 0;
    } else if (p.tool === 2) {
      Sound.hum(0);
      if (this.cool) return;
      const [hx, hy] = Player.hand(p), a = Math.atan2(my - hy, dx(hx, mx)), isIon = p.gear.gun > 1;
      this.cool = isIon ? .26 : .22;
      this.act('shoot', { x: hx, y: hy, a });
      p.vx -= Math.cos(a) * 1.2; cam.shake = Math.max(cam.shake, .12);
      Sound.play('laser');
    } else if (p.tool === 3) this.scanning(dt, mx, my);
    else if (p.tool === 4 && !this.cool && gap(p.x, p.y - 1.5, mx, my) < 9) { this.cool = .12; this.act('fill', { x: mx, y: my }); }
  },

  /** Co je pod kurzorem k prozkoumání: tvor, rostlina nebo památka. */
  subject(mx, my) {
    const w = this.world, m = w.mobs.find(q => gap(q.x, q.y, mx, my) < CREATURES[q.k].r + .8);
    if (m) return [m.k, CREATURES[m.k].name, CREATURES[m.k].text];
    const near = (list, name) => { const f = list.find(q => { const s = q.s || 1, a = ART[q.k]; return Math.abs(dx(q.x, mx)) < a[4] * s * .8 && my < q.y + .3 && my > q.y - a[5] * 2 * s; }); return f ? [f.k, ...(SCENERY[f.k] || [f.k, ''])] : null; };
    return near(w.things) || near(w.flora);
  },
  scanning(dt, mx, my) {
    const p = this.player, what = gap(p.x, p.y - 1.5, mx, my) < 18 ? this.subject(mx, my) : null, [hx, hy] = Player.hand(p);
    Gfx.beam(hx, hy, mx, my, .5, what && !this.catalog[what[0]] ? [.3, 1, .85] : [.5, .5, .6], .5);
    if (!what || this.catalog[what[0]]) { this.scanT = 0; UI.scan(what ? `${what[1]}: už v katalogu` : '', 0); return; }
    this.scanT = (this.scanT || 0) + dt;
    UI.scan(what[1], this.scanT / 1.3);
    if (this.scanT < 1.3) return;
    this.scanT = 0;
    this.act('scan', { k: what[0] });
  },

  /** Kam přijde rozestavěný stroj. */
  spot() {
    const { w, h } = MACHINES[this.build.k], [mx, my] = this.aimAt();
    if (this.build.k === 'm_drill') { // vrt sám přiskočí na nejbližší ložisko
      let best = null, d = 5;
      for (const n of this.world.nodes) { const g = gap(n.x, n.y - 1.5, mx, my); if (g < d) { d = g; best = n; } }
      if (best) return [Math.floor(best.x) - 1, best.y - 3];
    }
    return [Math.floor(mx - w / 2 + .5), Math.floor(my - h / 2 + .5)];
  },
  placing() {
    const b = this.build, [x, y] = this.spot(), key = x + ',' + y;
    if (this.mouse.r) { this.build = null; this.mouse.r = false; return; }
    if (!this.mouse.l) { b.last = null; return; }
    if (b.last === key) return;
    if (b.k === 'm_belt' && b.last) { // tažením se dopravník sám otáčí po směru
      const [lx, ly] = b.last.split(',').map(Number), sx = Math.sign(dx(lx, x)), sy = Math.sign(y - ly), d = Math.abs(dx(lx, x)) >= Math.abs(y - ly) ? (sx > 0 ? 0 : 2) : sy > 0 ? 1 : 3;
      let cx = lx, cy = ly;
      b.d = d;
      this.act('turn', { x: cx, y: cy, d });
      for (let q = 0; q < 40 && (cx !== x || cy !== y); q++) { if (d % 2 ? cy !== y : cx !== x) { cx += DIR[d][0]; cy += DIR[d][1]; } else break; if (!this.act('place', { k: b.k, x: cx, y: cy, d })) { /* obsazené pole trasu nepřeruší */ } }
      b.last = cx + ',' + cy;
      return;
    }
    if (b.last && b.k !== 'm_belt' && b.k !== 'm_lamp') return;
    b.last = key;
    this.act('place', { k: b.k, x, y, d: b.d });
  },
  removing(dt) {
    const b = Factory.at(this.world, this.player.mx, this.player.my);
    if (!b || gap(...Factory.center(b), this.player.x, this.player.y) > 16) { this.breakT = 0; return; }
    if (this.breakId !== b.id) { this.breakId = b.id; this.breakT = 0; }
    this.breakT = (this.breakT || 0) + dt;
    UI.scan('Rozebírám: ' + MACHINES[b.k].name, this.breakT / .45);
    if (this.breakT > .45) { this.breakT = 0; this.act('remove', { id: b.id }); }
  },
  click() { // klik na stroj nebo nález otevře okno
    if (this.build || this.player.dead > 0) return false;
    const [mx, my] = this.aimAt(), b = Factory.at(this.world, mx, my);
    if (b && b.k !== 'm_belt' && gap(...Factory.center(b), this.player.x, this.player.y - 1.5) < 14) { this.mouse.l = false; if (b.k === 'm_pad') UI.open('stars'); else UI.open('machine', b.id); return true; }
    return this.interact(mx, my);
  },
  interact(mx = this.player.x, my = this.player.y - 1.5) {
    const p = this.player, t = this.world.things.find(q => !q.done && (q.log || q.loot || (q.gate && this.world.gateOpen)) && Math.abs(dx(q.x, mx)) < 2 && Math.abs(q.y - 1 - my) < 3 && gap(q.x, q.y - 1, p.x, p.y - 1.5) < 6);
    if (!t) return false;
    this.mouse.l = false;
    this.act('open', { i: this.world.things.indexOf(t) });
    return true;
  },
  useSlot(i) {
    const k = this.player.hot[i];
    if (!k) return UI.open('build');
    if (MACHINES[k]) this.setBuild(k); else { this.pickSlot(i + 4); this.useItem(k); }
  },
  /** Vybrané políčko lišty: 0 až 3 nástroje, 4 až 9 stroje a zásoby. */
  get slotNow() { const { hot, tool } = this.player; if (this.build) { const i = hot.indexOf(this.build.k); return i < 0 ? -1 : i + 4; } return this.held !== null ? this.held + 4 : tool - 1; },
  canPick(i) { const k = this.player.hot[i - 4]; return i < 4 || (!!k && (MACHINES[k] ? this.hasMachine(k) : this.player.inv[k] > 0)); },
  pickSlot(i) { const k = this.player.hot[i - 4]; this.build = this.held = null; if (i < 4) this.player.tool = i + 1; else if (MACHINES[k]) this.setBuild(k); else this.held = i - 4; },
  /** Kolečko: další použitelné políčko, prázdná a zamčená se přeskočí. */
  scrollSlot(step) { let i = Math.max(0, this.slotNow); for (let q = 0; q < 10; q++) { i = (i + step + 10) % 10; if (this.canPick(i)) return this.pickSlot(i); } },
  zoomBy(k) { this.zoom = clamp((this.zoom || 15) * k, 10, 27); },
  /** Použije zásobu a vždycky řekne, co se stalo. */
  useItem(k) {
    const p = this.player, it = ITEMS[k];
    if (p.dead > 0) return;
    if (!(p.inv[k] > 0)) return UI.message(`${it.name}: nemáš ani jednu. Vyrobíš ji v batohu (E).`, 'bad');
    if (it.use === 'heal' && p.hp >= 100) return UI.message('Máš plné zdraví, lékárničku si nech na horší časy.');
    if (it.use === 'stim' && p.stim > 5) return UI.message('Stimulant ještě působí.');
    this.act('use', { k });
    UI.message(it.use === 'heal' ? 'Lékárnička použita.' : 'Stimulant působí minutu: rychlejší pohyb i vrtání.', 'good');
  },
  setBuild(k) { if (!this.hasMachine(k)) return UI.message('Tenhle stroj musíš nejdřív vyzkoumat.', 'bad'); this.held = null; this.build = { k, d: this.build?.d || 0 }; if (UI.page) UI.close(); },

  // ---------- Smyčka ----------
  step(dt) {
    const w = this.world, p = this.player;
    this.time += dt; this.tick++;
    this.hardAt = Math.max(0, (this.hardAt || 0) - dt);
    this.aimAt();
    Player.step(p, w, dt, UI.isPaused || UI.isTyping ? {} : this.keys);
    if (!UI.isOpen || UI.page === 'quick') this.useTool(dt); else { p.beam = null; Sound.hum(0); }
    if (this.isHost) this.stepWorlds(dt); else Net.stepMirror(dt);
    Life.stepShots(w, dt);
    Parts.step(dt);
    Net.stepPlayers(dt);
    Net.step(dt);
    if (this.tick % 30 === 0) this.checkQuest();
    if (this.isHost && this.tick % 1500 === 0) Save.soon();
  },
  stepWorlds(dt) {
    for (const key in this.worlds) {
      const w = this.worlds[key], isActive = this.playersOn(w).length > 0;
      if (isActive) {
        Factory.step(w, dt, this.time);
        Life.step(w, dt);
        for (const b of w.builds.values()) if (b.k === 'm_turret') Life.turret(w, b, dt);
        if (this.tick % (w.planet.liquid?.type === 'lava' ? 4 : 2) === 0) w.stepLiquid();
      } else if (this.tick % 15 === 0) Factory.step(w, .25, this.time); // továrny na ostatních planetách běží dál
    }
    for (const p of [this.player, ...Net.players.values()]) this.stepQueue(p, dt);
  },
  stepQueue(p, dt) {
    const job = p.queue?.[0];
    if (!job) return;
    const r = RECIPE[job];
    if (!p.started) { if (!Object.keys(r.in).every(k => (p.inv[k] || 0) >= r.in[k])) { p.queue.length = 0; return; } for (const k in r.in) put(p.inv, k, -r.in[k]); p.started = 1; p.craftT = 0; }
    p.craftT += dt;
    if (p.craftT < r.time * .6) return;
    p.started = 0;
    p.queue.shift();
    for (const k in r.out) {
      const gear = /^(drill|gun|jet|suit)(\d)$/.exec(k);
      if (gear) { p.gear[gear[1]] = Math.max(p.gear[gear[1]], +gear[2]); this.count(k); if (p === this.player) UI.message(`Nová výstroj: ${ITEMS[k].name}`, 'good'); } else this.give(p, k, r.out[k]);
    }
    if (p === this.player) { UI.dirty = true; Sound.play('craft'); }
    Net.touchBag(p);
  },
  checkQuest() {
    const s = { inv: this.player.inv, made: this.made, built: this.built, techs: Research.techs, catalog: this.catalog, visited: this.visited, won: this.won, walked: this.player.walked };
    let q = QUESTS[this.quest];
    while (q) { const [a, b] = q.done(s); this.progress = [a, b]; if (a < b) break; this.quest++; UI.questDone(q); if (this.isHost) Research.free += 1; q = QUESTS[this.quest]; }
  },

  frame(now) {
    requestAnimationFrame(t => this.frame(t));
    if (!this.world || !Pacer.tick(now, UI.page && UI.page !== 'quick' ? 30 : Settings.cap)) return; // pod otevřeným oknem stačí klidnější rytmus
    const dt = Pacer.dt, isPaused = UI.isPaused && !Net.isOn;
    try {
      if (this.isRunning && !isPaused && !this.isFlying) {
        this.acc = Math.min(.12, (this.acc || 0) + dt);
        while (this.acc >= 1 / 60) { this.acc -= 1 / 60; Smooth.mark(); this.step(1 / 60); }
      } else if (!this.isRunning) this.time += dt * .4;
      if (Gfx.isFree()) Smooth.draw((this.acc || 0) * 60, () => this.draw(dt));
      Save.step();
      this.watch(dt);
    } catch (error) { this.errors = (this.errors || 0) + 1; if (this.errors < 6) console.error(error.stack || error); }
  },
  /** Když grafika dlouho nestíhá, ubere se rozlišení. */
  watch(dt) {
    this.fps = lerp(this.fps || 60, 1 / dt, .05);
    if (!Settings.auto || document.hidden || UI.page || !document.hasFocus()) return;
    this.slow = this.fps < Math.min(60, Settings.cap || 60) * .78 ? (this.slow || 0) + dt : Math.max(0, (this.slow || 0) - dt);
    if (this.slow > 2.5 && Gfx.quality > .55) { this.slow = 0; Gfx.quality = Math.max(.55, Gfx.quality - .12); }
  },

  draw(dt) {
    const w = this.world, p = this.player;
    Gfx.scale = Settings.scale;
    Gfx.resize();
    if (this.isRunning) {
      const tx = p.x + dx(p.x, p.mx) * .10, ty = p.y - 2.4 + (p.my - p.y) * .08, k = 1 - Math.pow(.0008, dt), mx = dx(cam.x, tx) * k;
      cam.ux += mx; cam.x = wrap(cam.x + mx); cam.y = lerp(cam.y, ty, k);
      cam.zoom = lerp(cam.zoom, this.zoom || 15, 1 - Math.pow(.001, dt));
    } else { cam.x = wrap(cam.x + dt * .8); cam.ux += dt * .8; cam.y = lerp(cam.y, w.floorAt(cam.x, 40) - 5, dt * .5); }
    cam.y = clamp(cam.y, 6, H - cam.hh * .8);
    const sx = (Math.random() - .5) * cam.shake * .5 * Settings.shake, sy = (Math.random() - .5) * cam.shake * .5 * Settings.shake;
    cam.shake *= Math.pow(.01, dt); Gfx.hurt *= Math.pow(.05, dt); Gfx.flash *= Math.pow(.02, dt);
    cam.x += sx; cam.y += sy;
    UI.beginOverlay();
    Scene.draw(w);
    if (this.isRunning) {
      const dark = 1 - Gfx.brightness(p.x, p.y - 1.5) * .6;
      Gfx.light(p.x + p.dir * .6, p.y - 2.2, [1, .93, .8], .75 + .45 * clamp(dark, 0, 1));
      for (const q of Net.players.values()) if (q.planet === w.key && q.isIn) { Player.draw(q, q.name); if (!(q.dead > 0)) Gfx.light(q.x, q.y - 2, [1, .93, .8], .9); }
      Player.draw(p, Net.players.size ? Net.name : '');
    }
    Parts.draw();
    if (this.build && !UI.isOpen) Scene.ghost(w, this.build, ...this.spot());
    if (this.isRunning) { UI.drawPops(dt); const goal = !UI.page && !this.isFlying && QUESTS[this.quest]?.aim?.(w, p); if (goal) UI.pointer(...goal); }
    Gfx.render(this.time, this.isRunning && w.isLiquid(p.x, p.y - 2.5));
    cam.x -= sx; cam.y -= sy;
    if (this.isRunning) UI.frame(dt);
  },
};

/** Názvy a popisy rostlin a památek pro katalog. */
const SCENERY = {
  f_fern: ['Spirálová kapradina', 'Kmen se otáčí za sluncem. Ve větru šustí jako papír.'], f_cap: ['Lucernovka', 'Houba, která v noci svítí. Mechovci pod ní spí.'], f_bush: ['Korálek', 'Plody chutnají po ničem, ale vypadají skvěle.'],
  f_boulder: ['Bludný kámen', 'Dopadl sem dřív než ty.'], f_crystal: ['Křemenný trs', 'Roste milimetr za sto let.'], f_spire: ['Čedičová věž', 'V prasklinách pořád proudí magma.'], f_ember: ['Žhavá trubice', 'Filtruje popel a hoří zevnitř.'],
  f_ice: ['Ledokvět', 'Otevírá se, když je pod minus osmdesát.'], f_kelp: ['Stužkovec', 'Dorůstá až ke hladině.'], f_anem: ['Sasanka lampová', 'Láká kořist teplým světlem.'], f_shard: ['Plovoucí střep', 'Drží se nad zemí silou, kterou neznáme.'],
  r_pillar: ['Sloup Stavitelů', 'Vápenec, bronz a obvod, který pořád dostává proud.'], r_term: ['Terminál', 'Uchovává zápisy lidí, kteří tu byli před tebou.'], r_pod: ['Zásobník', 'Zamčený osm tisíc let. Zámek je jednoduchý.'], r_gate: ['Brána', 'Prstenec bez dveří. Uvnitř je vzduch o něco chladnější.'], r_wreck: ['Tvoje loď', 'Už nepoletí. Ale obytný modul funguje.'],
};

const Actions = {
  dig(p, w, { x, y, r, p: power, l }) {
    if (gap(p.x, p.y - 1.5, x, y) > 13) return null;
    l = Math.min(l, p.gear.drill);
    const res = w.dig(x, y, Math.min(r, DRILLS[l].r), Math.min(power, 600), l);
    for (const k in res.got) Game.give(p, k, res.got[k]);
    if (res.hit) for (const f of w.flora.filter(q => Math.abs(dx(q.x, x)) < r + 1.5 && Math.abs(q.y - y) < r + 2 && !w.solid(Math.floor(q.x), Math.floor(q.y + .4)))) Actions.cut(p, w, { x: f.x, y: f.y, dt: 9 }); // rostlina bez země spadne
    if (res.isHard) { const t = TERRAIN[w.mat[w.i(Math.floor(x), Math.floor(y))]]; res.hard = t.hard > 3 ? `${t.name}: tohle neprovrtáš.` : `${t.name}: potřebuješ vrták ${['', 'I', 'II', 'III'][t.hard]}.`; }
    return res;
  },
  cut(p, w, { x, y, dt }) {
    const f = w.flora.find(q => Math.abs(q.x - x) < .01 && Math.abs(q.y - y) < .01);
    const tall = f ? ART[f.k][5] * 2 * f.s : 0; // výška v polích
    if (!f || (f.hp = (f.hp ?? Math.max(.4, tall / 8)) - (dt > 5 ? 9 : Math.min(dt, .1) * 3)) > 0) return;
    w.flora.splice(w.flora.indexOf(f), 1);
    Net.send({ t: 'cut', w: w.key, x: f.x, y: f.y });
    const [item] = HARVEST[f.k] || ['biomass'];
    Game.give(p, item, harvestOf(f));
    for (let h = .8; h < tall; h += 1.2) Parts.burst(f.x, f.y - h, 5, [.5, 1, .7], 4); // třísky po celé výšce
  },
  fill(p, w, { x, y }) {
    if (!(p.inv.rubble > 0)) return p === Game.player && UI.message('Nemáš kamení na zasypání.', 'bad');
    if (gap(p.x, p.y - 1.5, x, y) < 1.9 || gap(p.x, p.y - .6, x, y) < 1.6) return;
    const n = w.fill(x, y, 1.1);
    if (n) put(p.inv, 'rubble', -Math.min(p.inv.rubble, Math.ceil(n / 2)));
    Net.touchBag(p);
  },
  place(p, w, { k, x, y, d }) {
    const m = MACHINES[k];
    if (!m || !Game.hasMachine(k) || gap(p.x, p.y, x + m.w / 2, y + m.h / 2) > 26) return null;
    const old = Factory.at(w, x, y);
    if (k === 'm_belt' && old?.k === 'm_belt') { old.d = d; Net.touch(w, old); return old; }
    if (!Factory.canPlace(w, k, x, y)) { if (p === Game.player && k !== 'm_belt') UI.message(k === 'm_drill' && !w.nodeUnder(x, y) ? 'Vrt patří na rudné ložisko. Najdeš ho na povrchu i v jeskyních, na mapě má barevnou značku.' : 'Tady už něco stojí.', 'bad'); return null; }
    const credit = p.credit ||= {}, isPaid = credit[k] > 0, lack = isPaid ? null : Object.keys(m.cost).find(c => (p.inv[c] || 0) < m.cost[c]);
    if (lack) { if (p === Game.player && !Actions.saidLack) { UI.message(`Chybí: ${ITEMS[lack].name} (${p.inv[lack] || 0} z ${m.cost[lack]})`, 'bad'); Actions.saidLack = 1; setTimeout(() => { Actions.saidLack = 0; }, 1500); } return null; }
    if (isPaid) credit[k]--; else { for (const c in m.cost) put(p.inv, c, -m.cost[c]); if (m.gives) credit[k] = m.gives - 1; } // z jednoho železa jsou dva dopravníky
    const b = Factory.place(w, k, x, y, d);
    if (k === 'm_pad') b.hasRocket = 1;
    Game.built[k] = (Game.built[k] || 0) + 1;
    Sound.play('place');
    Parts.burst(x + m.w / 2, y + m.h, 6, [.7, .7, .7], 3);
    Net.touch(w, b); Net.touchBag(p);
    return b;
  },
  turn(p, w, { x, y, d }) { const b = Factory.at(w, x, y); if (b?.k === 'm_belt') { b.d = d; Net.touch(w, b); } },
  remove(p, w, { id }) {
    const b = w.builds.get(id);
    if (!b) return;
    if (b.isFree || (b.k === 'm_pad' && w.key !== 'vesna')) return p === Game.player && UI.message('Tohle ti tu zůstane, bez toho by ses neobešel.', 'bad');
    const back = Factory.remove(w, b);
    for (const k in back) { put(p.inv, k, back[k]); if (p === Game.player) UI.pickup(k, back[k]); }
    Sound.play('place');
    Net.send({ t: 'gone', w: w.key, id }); Net.touchBag(p);
  },
  insert(p, w, { id, k, n }) {
    const b = w.builds.get(id);
    if (!b?.in) return;
    let moved = 0;
    while (moved < n && p.inv[k] > 0 && Factory.accepts(w, b, k)) { put(p.inv, k, -1); put(b.in, k); moved++; }
    if (!moved && p === Game.player) UI.message('Tohle sem nepatří, nebo je plno.', 'bad');
    Net.touch(w, b); Net.touchBag(p); UI.dirty = true;
  },
  take(p, w, { id, k, from }) {
    const b = w.builds.get(id), bag = b?.[from === 'in' ? 'in' : 'out'];
    if (!bag) return;
    for (const q of k ? [k] : Object.keys(bag)) if (bag[q]) { put(p.inv, q, bag[q]); if (p === Game.player) UI.pickup(q, bag[q]); delete bag[q]; }
    Net.touch(w, b); Net.touchBag(p); UI.dirty = true;
  },
  config(p, w, { id, recipe, only, to }) {
    const b = w.builds.get(id);
    if (!b) return;
    if (recipe !== undefined && (recipe === null || (RECIPE[recipe]?.m === b.k && Game.canCraft(RECIPE[recipe])))) { for (const k in b.in) if (!MACHINES[b.k].fuel || !FUELS[k]) { put(p.inv, k, b.in[k]); delete b.in[k]; } b.recipe = recipe; }
    if (only !== undefined) b.only = ITEMS[only] ? only : null;
    if (to !== undefined && (to === null || PLANETS[to])) b.to = to;
    Net.touch(w, b); Net.touchBag(p); UI.dirty = true;
  },
  craft(p, w, { id, n }) {
    const r = RECIPE[id];
    if (!r?.hand || !Game.canCraft(r)) return;
    const queue = p.queue ||= [], { steps, missing } = Game.plan(p.inv, r, clamp(n | 0, 1, 50));
    if (!steps) { const k = Object.keys(missing)[0]; if (p === Game.player) UI.message(`Chybí: ${ITEMS[k].name}`, 'bad'); return; }
    if (queue.length + steps.length < 400) queue.push(...steps);
    UI.dirty = true;
  },
  cancel(p) { if (p.started) { const r = RECIPE[p.queue[0]]; for (const k in r.in) put(p.inv, k, r.in[k]); } p.queue = []; p.started = 0; UI.dirty = true; Net.touchBag(p); },
  research(p, w, { k }) { if (TECH[k] && Research.isOpen(TECH[k])) { Research.current = k; UI.dirty = true; } },
  free() { while (Research.spendFree()); UI.dirty = true; },
  scan(p, w, { k }) { if (Game.catalog[k] || !(CREATURES[k] || SCENERY[k])) return; Game.catalog[k] = 1; Research.free += 3; Game.tell(`Nový objev: ${(CREATURES[k] || { name: SCENERY[k]?.[0] }).name}. Máš 3 body volného výzkumu.`, 'good'); Sound.play('scan'); },
  shoot(p, w, { x, y, a }) { const isIon = p.gear.gun > 1, v = isIon ? 52 : 40; w.shots.push({ x: x + Math.cos(a) * .6, y: y + Math.sin(a) * .6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0, own: 'p', by: p, dmg: isIon ? 34 : 12, pierce: isIon, life: .9, c: isIon ? [.4, .95, 1] : [1, .5, .35] }); },
  use(p, w, { k }) {
    if (!(p.inv[k] > 0)) return p === Game.player && UI.message(`${ITEMS[k].name}: žádná zásoba.`, 'bad');
    const { use } = ITEMS[k];
    if (use === 'heal') { if (p.hp >= 100) return; p.hp = Math.min(100, p.hp + 60); if (p.isRemote) Net.toPlayer(p, { t: 'heal', n: 60 }); } else if (use === 'stim') { p.stim = 60; if (p.isRemote) Net.toPlayer(p, { t: 'stim' }); } else return;
    put(p.inv, k, -1);
    Sound.play('craft'); Net.touchBag(p); UI.dirty = true;
  },
  open(p, w, { i }) {
    const t = w.things[i];
    if (!t || t.done) return;
    t.done = 1;
    Net.send({ t: 'thing', w: w.key, i });
    if (t.log) { const n = Game.logs.length; if (n < LOGS.length) { Game.logs.push(n); if (p === Game.player) UI.log(LOGS[n]); else Net.toPlayer(p, { t: 'log', n }); } Research.free += 4; Game.tell('Terminál předal 4 body volného výzkumu.', 'good'); }
    else {
      const rank = Object.keys(PLANETS).indexOf(w.key), table = [['in_bz', 8], ['in_fe', 12], ['wire', 16], ['glass', 6], ['medkit', 1], ['resin', 6], ['oxygen', 3], ['ge_fe', 4]], fine = [['chip1', 4], ['motor', 3], ['pl_st', 8], ['lens', 2], ['fuel', 3], ['stim', 2], ['coil', 3]], best = [['chip2', 3], ['pl_ti', 6], ['emitter', 1], ['cell', 2], ['plastic', 6], ['in_w', 5]];
      for (let n = 0; n < 2 + t.loot; n++) { const [k, c] = pick(rank > 2 && chance(.5) ? best : rank || t.loot > 1 ? fine : table); Game.give(p, k, Math.ceil(c * rnd(.6, 1.2))); }
      if (t.loot > 1 || t.gate) Game.give(p, chance(.5) ? 'relic' : 'datacore', 1);
    }
    Sound.play('open');
    Net.touchBag(p); UI.dirty = true;
  },
  /** Relikvie a datová jádra se promění v poznání. */
  study(p, w, { k }) { if (!(p.inv[k] > 0) || !['relic', 'datacore'].includes(k)) return; put(p.inv, k, -1); Research.free += k === 'relic' ? 10 : 6; Game.tell(`${ITEMS[k].name} prozkoumána. Máš ${Research.free} bodů volného výzkumu.`, 'good'); Net.touchBag(p); UI.dirty = true; },
  launch(p, w, { to }) {
    if (!PLANETS[to] || to === w.key || !Game.canFly(to)) return;
    const pad = [...w.builds.values()].find(b => b.k === 'm_pad'), need = Game.fuelTo.call({ world: w }, to);
    if (!pad) return;
    if ((p.inv.fuel || 0) < need) return p === Game.player && UI.message(`Na cestu potřebuješ ${need} kapslí paliva, máš ${p.inv.fuel || 0}.`, 'bad');
    put(p.inv, 'fuel', -need);
    if (p === Game.player) Game.fly(to); else { Net.touchBag(p); Net.sendAway(p, to); }
  },
};

/** Co se kreslí ve světě. */
const Scene = {
  draw(w) {
    const t = Game.time;
    for (const f of w.flora) {
      const isNear = Math.abs(dx(cam.x, f.x)) < cam.hw + 5 && Math.abs(f.y - cam.y) < cam.hh + 9;
      if (!isNear) continue;
      Gfx.sprite(f.k, f.x, f.y - ART[f.k][5] * f.s, { s: f.s, f: f.f, sway: { f_fern: .5, f_kelp: .7, f_bush: .12, f_anem: .2, f_cap: .05 }[f.k] || 0 });
      const c = { f_cap: [.7, .42, .2], f_crystal: [.35, .33, .55], f_ember: [.9, .4, .1], f_spire: [.6, .2, .05], f_ice: [.2, .6, .65], f_anem: [.6, .4, .25], f_shard: [.5, .2, .9] }[f.k];
      if (c) Gfx.light(f.x, f.y - ART[f.k][5] * f.s * 1.3, c, f.s);
    }
    for (const h of w.things) { Gfx.sprite(h.k, h.x, h.y - ART[h.k][5] + .12, { c: h.done && h.k !== 'r_wreck' ? [.6, .6, .62] : WHITE, em: h.done ? .1 : 1 }); if (!h.done && h.k !== 'r_pillar') Gfx.light(h.x, h.y - 1.5, h.gate ? [.7, 1.4, 1.3] : [.3, .7, .65]); }
    for (const n of w.nodes) {
      if (Math.abs(dx(cam.x, n.x)) > cam.hw + 4 || Math.abs(n.y - cam.y) > cam.hh + 4) continue;
      const c = rgb(NODE_COLOR[n.ore]), beat = .75 + Math.sin(t * 1.6 + n.x) * .2;
      Gfx.sprite('n_' + n.ore, n.x, n.y - .72, { s: [0, .86, .97, 1.1][n.rich], em: beat });
      Gfx.light(n.x, n.y - 1.5, c, .28 * n.rich * beat);
      if (chance(.012 * n.rich)) Parts.add(n.x + rnd(-1.5, 1.5), n.y - rnd(.4, 1.2), rnd(-.2, .2), rnd(-1.2, -.5), c, .09, 1.6, -.2);
      if (Game.isRunning && !Factory.at(w, n.x, n.y - 1) && gap(n.x, n.y, Game.player.x, Game.player.y) < 13) UI.label(`${GRADES[n.rich][0]} ložisko: ${nameOf(nodeItem(n.ore)).toLowerCase()}, ${Factory.rate(n)} za minutu`, n.x, n.y - 2.6, NODE_COLOR[n.ore]);
    }
    this.wires(w, t);
    for (const b of w.builds.values()) if (Math.abs(dx(cam.x, b.x)) < cam.hw + 9 && Math.abs(b.y - cam.y) < cam.hh + 8) this.machine(w, b, t);
    Life.draw(w);
  },
  wires(w, t) {
    for (const b of w.builds.values()) {
      if (b.k !== 'm_pole' || !b.links) continue;
      for (const id of b.links) {
        const q = w.builds.get(id);
        if (!q || q.id > b.id) continue;
        const ax = b.x + .5, ay = b.y + .35, d = dx(ax, q.x + .5), by = q.y + .35, n = 8, sag = Math.abs(d) * .09 + .15;
        let px = ax, py = ay;
        for (let i = 1; i <= n; i++) { const k = i / n, x = ax + d * k, y = lerp(ay, by, k) + Math.sin(k * Math.PI) * (sag + Math.sin(t * 1.3 + ax) * .04); const l = Math.hypot(x - px, y - py) / 2; Gfx.fx((x + px) / 2, (y + py) / 2, l * 1.35, .1, [.06, .06, .09], 1, 1, Math.atan2(-(y - py), x - px), 1); px = x; py = y; }
      }
    }
  },
  machine(w, b, t) {
    const m = MACHINES[b.k], cx = b.x + m.w / 2, cy = b.y + m.h / 2, isOn = m.use ? b.level > .05 : b.isOn, busy = isOn && (b.now || b.k === 'm_drill' || m.gen || b.active), c = b.hp < 100 ? [1, .55 + b.hp / 220, .5 + b.hp / 200] : WHITE, em = isOn || !(m.use || m.gen || m.fuel) ? 1 : .12, spin = busy ? t * 3 * (b.level || 1) : 0;
    if (b.k === 'm_belt') return this.belt(b, t);
    if (b.k === 'm_drill') { const dip = busy ? Math.abs(Math.sin(t * 2.4 + b.id)) * .45 : 0; Gfx.sprite('p_bit', cx, cy + 1.05 + dip, { sx: busy ? .92 + Math.sin(t * 30) * .08 : 1 }); if (busy && chance(.08)) Parts.burst(cx, b.y + 3.1, 3, [.8, .6, .4], 4, .12, .5); }
    Gfx.sprite(b.k, cx, cy, { em, c });
    switch (b.k) {
      case 'm_crusher': Gfx.sprite('p_gear', cx - .48, cy + .42, { r: spin, s: .8 }); Gfx.sprite('p_gear', cx + .55, cy + .42, { r: -spin * 1.2, s: .68 }); break;
      case 'm_assembler': Gfx.sprite('p_arm', cx - .4 + Math.sin(spin * .9) * .45, cy - .72, {}); Gfx.sprite('p_arm', cx + .5 + Math.cos(spin * .7) * .35, cy - .72, { f: -1 }); if (busy && chance(.06)) Parts.burst(cx + rnd(-.6, .6), cy - .1, 4, [1, .85, .4], 4, .08, .35); break;
      case 'm_gas': Gfx.sprite('p_fan', cx, cy + .2, { r: spin * 4 }); break;
      case 'm_turret': Gfx.sprite('p_turret', cx, cy - .35, { r: -(b.aim > Math.PI / 2 || b.aim < -Math.PI / 2 ? b.aim + Math.PI : b.aim || 0), f: b.aim > Math.PI / 2 || b.aim < -Math.PI / 2 ? -1 : 1, em }); break;
      case 'm_radar': Gfx.sprite('p_dish', cx, cy - 1.7, { sx: isOn ? Math.cos(t * 1.4) : .8 }); break;
      case 'm_pad': if (b.hasRocket && !Game.isFlying) Gfx.sprite('rocket', cx, cy - 4.4, {}); break;
      case 'm_lab': if (b.active) Gfx.fx(cx, cy, 1, 1, [.4, .8, 1], .5 + Math.sin(t * 5) * .2); break;
      case 'm_fusion': if (isOn) Gfx.fx(cx, cy - .1, 2.4, 2.4, [.8, .4, 1], .8 + Math.sin(t * 7) * .15); break;
      case 'm_forge': if (b.t > 0) { Gfx.fx(cx, cy - .35, 2.5 + b.t * .3, 2.5 + b.t * .3, [1, .75, .5], b.t * .3); Gfx.light(cx, cy, [3, 2, 2.6], b.t * .3); } break;
      case 'm_green': if (isOn) for (let i = 0; i < 3; i++) Gfx.icon('biomass', cx - .6 + i * .6, cy + .1, .34); break;
      default:
    }
    const lit = m.light && (isOn || b.isFree) ? m.light : (b.k === 'm_furnace' || b.k === 'm_steam' || b.k === 'm_blast') && isOn ? [1.3, .55, .15] : null;
    if (lit) Gfx.light(cx, cy, lit, b.k === 'm_furnace' ? .85 + Math.sin(t * 9 + b.id) * .12 : 1);
    if (isOn && busy !== false && ['m_furnace', 'm_steam', 'm_blast', 'm_gas'].includes(b.k) && chance(.05)) Parts.smoke(b.k === 'm_steam' ? b.x + .7 : b.k === 'm_gas' ? b.x + .55 : cx, b.y - .2, w.planet.air ? [.45, .45, .5] : [.3, .3, .35]);
    if (b.k === 'm_chest') { const k = Object.keys(b.in).sort((p, q) => b.in[q] - b.in[p])[0]; if (k) Gfx.icon(k, cx, cy + .35, .42); }
    if (b.k === 'm_sorter' && b.only) Gfx.icon(b.only, cx, cy, .3);
    if (b.recipe && b.k !== 'm_furnace') Gfx.icon(Object.keys(RECIPE[b.recipe].out)[0], cx, b.y - .1, .36);
    if (b.fired && t > b.fired && t < b.fired + 1.2) { const k = t - b.fired; Gfx.beam(cx, b.k === 'm_cata' ? cy - k * 40 : cy - (1.2 - k) * 40, cx, b.k === 'm_cata' ? cy - k * 40 - 5 : cy - (1.2 - k) * 40 - 5, .4, [.4, .8, 1], 2); }
    if (this.checkAt !== Math.floor(t * 2)) b.trouble = Factory.trouble(w, b);
    if (b.trouble) UI.warn(cx, b.y - .55, b.trouble.startsWith('Vyber') ? '?' : /proud|vedení/.test(b.trouble) ? '⚡' : '!');
  },
  belt(b, t) {
    const x = b.x + .5, y = b.y + .5, [ax, ay] = DIR[b.d], r = [0, -Math.PI / 2, 0, Math.PI / 2][b.d], move = (t * BELT_SPEED) % 1;
    Gfx.sprite('m_belt', x, y, { r, f: b.d === 2 ? -1 : 1 });
    const off = b.d % 2 ? [b.d === 1 ? .12 : -.12, 0] : [0, -.12]; // pás je na horní hraně
    for (let i = 0; i < 2; i++) { const p = (move + i * .5) % 1 - .5; Gfx.fx(x + ax * p + off[0], y + ay * p + off[1], .1, .05, [1, .62, .35], .5, 0, 0); }
    for (const item of b.items) Gfx.icon(item.k, x + ax * (item.p - .5) + off[0] * 2.4, y + ay * (item.p - .5) + (b.d % 2 ? 0 : -.36), .3);
  },
  ghost(w, build, x, y) {
    const m = MACHINES[build.k], isOk = Factory.canPlace(w, build.k, x, y) || (build.k === 'm_belt' && Factory.at(w, x, y)?.k === 'm_belt'), c = isOk ? [.7, 1.25, 1] : [1.6, .45, .4], cx = x + m.w / 2, cy = y + m.h / 2;
    if (build.k === 'm_belt') Gfx.sprite('m_belt', cx, cy, { r: [0, -Math.PI / 2, 0, Math.PI / 2][build.d], f: build.d === 2 ? -1 : 1, a: .75, c, to: Gfx.over }); else Gfx.sprite(build.k, cx, cy, { a: .7, c, to: Gfx.over });
    if (m.use || m.gen || m.store || build.k === 'm_pole') for (const b of w.builds.values()) if (b.k === 'm_pole' && gap(b.x, b.y, x, y) < 30) UI.area(b.x + .5, b.y + 1.5, POLE_AREA);
    if (build.k === 'm_pole') UI.area(cx, cy, POLE_AREA, isOk);
    if (build.k === 'm_drill') { const n = w.nodeUnder(x, y); UI.label(n ? `${GRADES[n.rich][0]} ložisko: ${Factory.rate(n)} za minutu` : 'Vrt patří na ložisko', cx, y - .8, n ? NODE_COLOR[n.ore] : '#ff9a88'); if (!n) for (const q of w.nodes) if (gap(q.x, q.y, cx, cy) < 45) UI.box(q.x - 2, q.y - 3, 4, 3); }
    if (build.k === 'm_belt') UI.arrow(cx, cy, build.d);
    if (m.use || m.gen || m.store) { // rovnou řekne, jestli tu stroj bude mít proud
      const net = Factory.netAt(w, build.k, x, y), spare = net ? net.supply - net.demand : 0;
      UI.label(!net ? 'Mimo dosah sloupu vedení (7 polí)' : m.use ? spare >= m.use ? `Bere ${kw(m.use)}, síť má v záloze ${kw(spare)}` : `Bere ${kw(m.use)}, síť má v záloze jen ${kw(Math.max(0, spare))}` : m.gen ? `Přidá do sítě ${m.solar ? 'až ' : ''}${kw(m.gen)}` : 'V dosahu sítě', cx, y + m.h + 1, !net || (m.use && spare < m.use) ? '#ffc27a' : '#9fe0b4');
    }
  },
};

/** Pravidelný rytmus snímků podle obrazovky. */
const Pacer = {
  refresh: 1000 / 60, gaps: [], raw: 0, last: 0, dt: 1 / 60, slower: 0, drawn: 0, late: 0, retryAt: 0,
  tick(now, cap) {
    const d = now - this.raw;
    this.raw = now;
    if (d > 2 && d < 100) this.gaps.push(d);
    if (this.gaps.length >= 60) { const short = this.gaps.sort((a, b) => a - b)[15] * 1.6, usual = this.gaps.filter(g => g < short); this.refresh = clamp(usual.reduce((s, g) => s + g, 0) / usual.length, 1000 / 360, 1000 / 24); this.gaps.length = 0; }
    const want = cap ? Math.max(1, Math.floor(1000 / this.refresh / cap + .2)) : 1, every = want + this.slower, since = now - this.last;
    if (since < (every - .5) * this.refresh) return false;
    this.last = now;
    this.drawn++;
    if (since > (every + .5) * this.refresh) this.late++;
    if (this.drawn >= 90) { if (this.late > 6 && 1000 / this.refresh / (every + 1) >= 48) { this.slower++; this.retryAt = now + 60000; } else if (this.slower && this.late < 2 && now > this.retryAt) { this.slower--; this.retryAt = now + 60000; } this.drawn = this.late = 0; }
    const whole = Math.max(1, Math.round(since / this.refresh)) * this.refresh;
    this.dt = Math.min(.1, (Math.abs(since - whole) < this.refresh * .25 ? whole : since) / 1000);
    return true;
  },
};
/** Mezi dvěma kroky hry dopočítá přesnou polohu, takže je pohyb hladký na každém monitoru. */
const Smooth = {
  each(action) { const w = Game.world; if (Game.player) action(Game.player); for (const p of Net.players.values()) action(p); for (const list of [w.mobs, w.shots, Parts.list]) for (const e of list) action(e); },
  mark() { this.each(e => { e.x0 = e.x; e.y0 = e.y; }); },
  draw(k, action) {
    this.each(e => { if (e.x0 === undefined) return; const d = dx(e.x0, e.x), v = e.y - e.y0; if (Math.abs(d) > 4 || Math.abs(v) > 4) return; e.x1 = e.x; e.y1 = e.y; e.is = 1; e.x = e.x0 + d * k; e.y = e.y0 + v * k; });
    try { action(); } finally { this.each(e => { if (e.is) { e.is = 0; e.x = e.x1; e.y = e.y1; } }); }
  },
};
