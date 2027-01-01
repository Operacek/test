'use strict';
/** Zvuk, ukládání a start hry. */

// ---------- Zvuk ----------
const Sound = {
  start() {
    if (this.ctx) return this.ctx.resume();
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    const c = this.ctx, wet = c.createConvolver(), n = c.sampleRate * 2.4, tail = c.createBuffer(2, n, c.sampleRate);
    for (const ch of [0, 1]) { const d = tail.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
    wet.buffer = tail;
    this.fx = c.createGain(); this.music = c.createGain(); this.space = c.createGain(); this.space.gain.value = .35;
    this.fx.connect(c.destination); this.fx.connect(this.space); this.music.connect(this.space); this.music.connect(c.destination); this.space.connect(wet); wet.connect(c.destination);
    const nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noiseBuffer = nb;
    this.volume();
    setInterval(() => this.compose(), 2600);
  },
  volume() { if (!this.ctx) return; this.fx.gain.value = Settings.sound * .5; this.music.gain.value = Settings.music * .28; },
  tone(type, from, to, time, gain = .2, delay = 0, out = this.fx) { const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + time); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + Math.min(.02, time * .2)); g.gain.exponentialRampToValueAtTime(.0008, t + time); o.connect(g); g.connect(out); o.start(t); o.stop(t + time + .05); },
  hiss(freq, time, gain = .2, q = 1) { const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuffer; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0008, t + time); s.connect(f); f.connect(g); g.connect(this.fx); s.start(t, Math.random() * .5); s.stop(t + time); },
  play(name) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = performance.now();
    if (this.lastAt?.[name] > now - 45) return;
    (this.lastAt ||= {})[name] = now;
    const s = { step: () => this.hiss(rnd(240, 380), .06, .07), land: () => { this.hiss(170, .14, .24); this.tone('sine', 110, 50, .12, .16); }, hover: () => this.tone('sine', 1150, 1050, .03, .022), jump: () => this.tone('sine', 220, 420, .12, .12), laser: () => { this.tone('sawtooth', 900, 180, .13, .09); this.tone('sine', 1500, 300, .1, .08); }, hit: () => this.hiss(1400, .09, .25), die: () => { this.hiss(500, .3, .3); this.tone('triangle', 300, 70, .3, .18); }, hurt: () => { this.tone('square', 170, 70, .2, .14); this.hiss(300, .2, .3); }, place: () => { this.tone('triangle', 190, 90, .14, .28); this.hiss(900, .07, .2); }, craft: () => { this.tone('sine', 660, 660, .1, .1); this.tone('sine', 990, 990, .14, .1, .07); }, click: () => this.tone('sine', 700, 520, .05, .08), open: () => this.tone('sine', 380, 560, .1, .08), scan: () => [660, 880, 1320].forEach((f, i) => this.tone('sine', f, f, .22, .1, i * .08)), tech: () => [392, 494, 587, 784].forEach((f, i) => this.tone('triangle', f, f, .5, .14, i * .1)), quest: () => [523, 659, 784].forEach((f, i) => this.tone('sine', f, f, .45, .13, i * .11)), boss: () => { this.tone('sawtooth', 90, 38, 1.4, .25); this.hiss(120, 1.2, .5); }, spit: () => this.hiss(700, .14, .2, 3), launch: () => { this.hiss(180, 3, .9, .6); this.tone('sawtooth', 50, 130, 3, .2); } }[name];
    s?.();
  },
  /** Bručení vrtáku. */
  hum(on) { if (!this.ctx) return; if (!this.drill) { const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 92; o2.type = 'square'; o2.frequency.value = 139; g.gain.value = 0; const f = c.createBiquadFilter(); f.frequency.value = 900; o.connect(f); o2.connect(f); f.connect(g); g.connect(this.fx); o.start(); o2.start(); this.drill = g; } const v = on ? .07 : 0; if (this.humAt !== v) { this.humAt = v; this.drill.gain.setTargetAtTime(v, this.ctx.currentTime, .04); } },
  /** Pomalá hudba, každá planeta má svou stupnici. */
  compose() {
    if (this.ctx.state !== 'running' || !Settings.music || document.hidden) return;
    const [root, scale] = { vesna: [196, [0, 2, 4, 7, 9]], selen: [147, [0, 2, 3, 7, 10]], kryos: [175, [0, 2, 5, 7, 11]], pyra: [131, [0, 1, 5, 7, 8]], thalassa: [165, [0, 3, 5, 7, 10]], void: [123, [0, 1, 4, 6, 8]] }[Game.world?.key || 'vesna'], note = (n, o = 1) => root * o * 2 ** (scale[n % 5] / 12);
    this.step = (this.step || 0) + 1;
    if (this.step % 3 === 0) for (const n of [0, 2, 3]) this.tone('sine', note(n + this.step % 2, .5), note(n + this.step % 2, .5), 7.5, .16, 0, this.music);
    for (let i = 0; i < 3; i++) if (chance(.62)) { const f = note(Math.floor(rnd(0, 5)), pick([1, 2, 2])); this.tone('triangle', f, f, 2.4, .11, i * .65 + rnd(0, .1), this.music); }
  },
};

// ---------- Ukládání ----------
/** Hra se ukládá do IndexedDB prohlížeče. Terén se zabalí, takže i šest planet zabere jen pár set kB. */
const Save = {
  SLOT: new URLSearchParams(location.search).get('svet') || 'hlavni', wait: 0,
  db() { return this.open ||= new Promise((ok, no) => { const r = indexedDB.open('kovarna-hvezd', 1); r.onupgradeneeded = () => r.result.createObjectStore('hry'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); },
  async run(mode, action) { const db = await this.db(); return new Promise((ok, no) => { const t = db.transaction('hry', mode), r = action(t.objectStore('hry')); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); }); },
  zip: async bytes => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()),
  unzip: async bytes => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),

  packPlayer(p) { const o = {}; for (const k of ['x', 'y', 'hp', 'air', 'tool', 'inv', 'gear', 'hot', 'walked', 'planet', 'credit']) if (p[k] !== undefined) o[k] = p[k]; return o; },
  packWorld(w) {
    const n = W * H, data = new Uint8Array(n * 4); data.set(w.den, 0); data.set(w.mat, n); data.set(w.liq, n * 2); data.set(w.seen, n * 3);
    return { data, rest: JSON.stringify({ surf: [...w.surf], start: w.start, gate: w.gate, gateOpen: w.gateOpen, flora: w.flora.map(f => [f.k, +f.x.toFixed(2), +f.y.toFixed(2), +f.s.toFixed(2), f.f]), things: w.things, nodes: w.nodes, builds: [...w.builds.values()].map(b => { const { links, net, power, trouble, isBusy, ...q } = b; return q; }), nextId: w.nextId, mobs: w.mobs.filter(m => CREATURES[m.k].boss), noise: w.noise }) };
  },
  async unpackWorld(key, seed, saved) {
    const w = new World(key, seed), n = W * H, data = await this.unzip(saved.data), r = JSON.parse(saved.rest);
    w.den.set(data.subarray(0, n)); w.mat.set(data.subarray(n, n * 2)); w.liq.set(data.subarray(n * 2, n * 3)); w.seen.set(data.subarray(n * 3)); w.surf.set(r.surf);
    Object.assign(w, { start: r.start, gate: r.gate, gateOpen: r.gateOpen, flora: r.flora.map(([k, x, y, s, f]) => ({ k, x, y, s, f })), things: r.things, nextId: r.nextId, mobs: r.mobs, noise: r.noise || 0 });
    for (const b of r.builds) if (MACHINES[b.k]) { for (const q of ['recipe', 'now']) if (b[q] && !RECIPE[b[q]]) delete b[q]; this.restoreBuild(w, b); } // zrušené postupy se zapomenou
    if (r.nodes) w.nodes = r.nodes.filter(q => ART['n_' + q.ore] && GRADES[q.rich]);
    else { // starší uložení ložiska neznalo: vzniknou teď a dosavadní vrty dostanou svoje
      for (const b of w.builds.values()) if (b.k === 'm_drill') w.nodes.push({ ore: (b.ore || 'ore_fe').replace('ore_', ''), x: wrap(b.x + 1.5), y: b.y + 3, rich: 2 });
      w.placeNodes(randomOf(seed * 13 + 5));
    }
    if (w.planet.liquid) for (let i = 0; i < n; i++) if (w.liq[i]) w.wake(i); // voda z dřívějších uložení se sama ustálí
    return w;
  },
  restoreBuild(w, b) { const m = MACHINES[b.k]; w.builds.set(b.id, b); for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) w.grid[w.i(b.x + i, b.y + j)] = b.id; w.netDirty = true; },

  soon() { if (this.wait <= 0) this.wait = .5; },
  step() { if (this.wait > 0 && (this.wait -= 1 / 60) <= 0) this.now(); },
  async now() {
    if (!Game.isHost || !Game.isRunning || this.isBusy) return false;
    this.isBusy = true;
    try {
      const packs = Object.entries(Game.worlds).map(([key, w]) => [key, w.seed, this.packWorld(w)]);
      const head = JSON.stringify({ v: 1, seed: Game.seed, time: Game.time, made: Game.made, built: Game.built, visited: Game.visited, catalog: Game.catalog, logs: Game.logs, quest: Game.quest, won: Game.won, research: { techs: Research.techs, current: Research.current, points: Research.points, free: Research.free }, player: this.packPlayer(Game.player), guests: Net.guests, at: Date.now() });
      const worlds = {};
      for (const [key, seed, pack] of packs) worlds[key] = { seed, data: await this.zip(pack.data), rest: pack.rest };
      await this.run('readwrite', s => s.put({ head, worlds }, this.SLOT));
      const e = $('saved'); e.classList.remove('show'); void e.offsetWidth; e.classList.add('show');
      return true;
    } catch (error) { console.warn('Uložení selhalo', error); return false; } finally { this.isBusy = false; }
  },
  async peek() { try { const s = await this.run('readonly', q => q.get(this.SLOT)); return s ? JSON.parse(s.head) : null; } catch { return null; } },
  async load(say) {
    const s = await this.run('readonly', q => q.get(this.SLOT)), h = JSON.parse(s.head);
    Game.worlds = {};
    for (const key in s.worlds) { say(PLANETS[key].name); Game.worlds[key] = await this.unpackWorld(key, s.worlds[key].seed, s.worlds[key]); }
    for (const k of ['seed', 'time', 'made', 'built', 'visited', 'catalog', 'logs', 'quest', 'won']) Game[k] = h[k];
    Object.assign(Research, h.research);
    Net.guests = h.guests || {};
    Game.player = Object.assign(newPlayer(), h.player);
  },
};

// ---------- Start ----------
const Main = {
  say(text) { $('step').textContent = text; },
  async boot() {
    try {
      Settings.load();
      await Gfx.init($('c'), t => this.say(t));
      this.saved = await Save.peek();
      this.say('Tvaruju krajinu');
      Game.seed = 4242; // krajina za úvodní nabídkou
      const w = new World('vesna', 4242);
      for (const step of w.generate()) await new Promise(r => setTimeout(r, 0));
      Game.world = w; Game.player = newPlayer(); Game.time = 90;
      cam.x = cam.ux = 60; cam.y = w.floorAt(60, 40) - 5;
      Gfx.setWorld(w);
      this.title();
      $('load').hidden = true;
      requestAnimationFrame(t => Game.frame(t));
      Game.isReady = true;
      this.resume();
    } catch (error) { console.error(error); this.say('Hru se nepodařilo spustit: ' + error.message); }
  },
  /** Nová verze stránky se načte i uprostřed hraní. Hra se před tím uloží a potom se sama vrátí tam, kde byla. */
  resume() {
    const hot = window.claude?.hot;
    hot?.snapshot?.(() => { const isOn = Game.isRunning && Game.isHost; if (isOn) Save.now(); return { isOn, x: Game.player.x, y: Game.player.y, planet: Game.world.key }; });
    hot?.ready?.(async was => {
      if (!was?.isOn || !this.saved || Game.isRunning) return;
      await this.clicks.continue();
      if (Game.isRunning && was.planet === Game.world.key && Number.isFinite(was.x + was.y) && !Game.world.solid(Math.floor(was.x), Math.floor(was.y - 1.5))) { Object.assign(Game.player, { x: was.x, y: was.y }); cam.x = cam.ux = was.x; cam.y = was.y - 3; }
      UI.message('Hra se právě aktualizovala, pokračuješ tam, kde jsi byl.', 'good');
    });
  },
  /** Ovladač grafiky spadl a obnovil se. Hra se uloží a sama už nic nezkouší, ať pád nevyvolá znovu. */
  async graphicsLost() {
    const isSaved = await Save.now();
    $('load').hidden = false; $('load').innerHTML = `<h1>Grafika se restartovala</h1><p>${isSaved ? 'Hra je uložená. ' : ''}Zavři ostatní náročné programy a pokračuj.</p><button data-a="reload">Spustit znovu</button>`;
  },
  title() {
    const s = this.saved;
    $('title').innerHTML = `<h1>Kovárna hvězd</h1><p>Ztroskotal jsi na okraji soustavy, které dohořelo slunce. Šest světů má všechno, co je potřeba k zažehnutí nového. Chybí jen továrna. A ty.</p>
      ${s ? `<button class="main" data-a="continue"><b>Pokračovat</b><small>${PLANETS[s.player.planet || 'vesna'].name}, ${Math.round(s.time / 60)} minut, výzkumů ${Object.keys(s.research.techs).length}</small></button>` : ''}
      <button class="${s ? '' : 'main'}" data-a="fresh"><b>${this.isSure ? 'Opravdu smazat rozehranou hru?' : 'Nová výprava'}</b></button><button data-a="together"><b>Hrát spolu</b></button><button data-a="options"><b>Nastavení</b></button>`;
    $('title').hidden = false;
  },
  async begin(action) {
    Sound.start();
    $('title').hidden = true; $('load').hidden = false;
    await new Promise(r => setTimeout(r, 30));
    try { await action(); } catch (error) { console.error(error); this.say('Nepovedlo se: ' + error.message); return; }
    $('load').hidden = true; $('hud').hidden = false;
    Game.isRunning = true;
  },
  clicks: {
    reload: () => location.reload(),
    continue: () => Main.begin(async () => { await Save.load(t => Main.say(t)); const { x, y, planet = 'vesna' } = Game.player; Game.enter(planet); Object.assign(Game.player, { x, y }); cam.x = cam.ux = x; cam.y = y - 3; }),
    fresh: () => { if (Main.saved && !Main.isSure) { Main.isSure = true; return Main.title(); } Main.begin(async () => { Object.assign(Game, { seed: Math.floor(Math.random() * 1e9), time: 60, worlds: {}, player: newPlayer(), made: {}, built: {}, visited: {}, catalog: {}, logs: [], quest: 0, won: 0 }); Object.assign(Research, { techs: {}, current: null, points: {}, free: 0 }); await Game.loadWorld('vesna', t => Main.say(t)); Game.enter('vesna'); Game.player.x = 1; Game.player.y = Game.world.floorAt(1, 60) - .3; cam.x = cam.ux = 1; cam.y = Game.player.y - 3; UI.message('Přistání se úplně nepovedlo. Loď je v kusech, ale obytný modul drží.', 'bad'); Save.soon(); }); },
    together: () => { $('title').hidden = true; UI.open('net'); NetUI.watch(); }, options: () => { $('title').hidden = true; UI.sub.menu = 'picture'; UI.open('menu'); },
  },
  async quit() { if (Net.isClient) return Net.leave(); Net.send({ t: 'bye' }); await Save.now(); location.reload(); },
};

// ---------- Klávesy a myš ----------
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Escape') e.target.blur(); if (e.target.id === 'chat' && e.key === 'Enter') { Net.chat(e.target.value); NetUI.closeChat(); } return; }
  if (!Game.isRunning) { if (e.code === 'Escape' && UI.page) UI.close(); return; }
  const move = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyS: 'down', ArrowDown: 'down', Space: 'jump', KeyW: 'jump', ArrowUp: 'jump' }[e.code];
  if (move) { Game.keys[move] = true; e.preventDefault(); return; }
  if ((e.code === 'NumpadAdd' || e.code === 'NumpadSubtract') && !UI.page) return Game.zoomBy(e.code === 'NumpadAdd' ? .92 : 1.09);
  if (e.repeat || e.ctrlKey || e.metaKey) return;
  const page = { KeyE: 'bag', KeyC: 'craft', KeyP: 'power', KeyB: 'build', KeyT: 'research', KeyM: 'map', KeyK: 'archive', KeyN: 'stars', Tab: 'quick' }[e.code];
  if (page) { e.preventDefault(); return UI.page ? page === UI.page || page === 'quick' ? UI.close() : undefined : UI.open(page); } // mezi okny se přechází jen myší
  if (e.code === 'Escape') { if (UI.page) UI.close(); else if (Game.build || Game.held !== null) Game.build = Game.held = null; else UI.open('menu'); }
  else if (e.code === 'KeyR' && Game.build) Game.build.d = (Game.build.d + 1) % 4;
  else if (e.code === 'KeyF') { if (!UI.page) Game.interact(); }
  else if (e.code === 'KeyH') Game.useItem('medkit');
  else if (e.code === 'Enter' && Net.isOn) { e.preventDefault(); NetUI.openChat(); }
  else if (/^(Digit|Numpad)\d$/.test(e.code)) {
    const n = +e.code.at(-1);
    if (UI.page) { const key = UI.tipKey || (INSPECTED.includes(UI.page) && UI.now) || '', k = key.startsWith('r:') ? outOf(RECIPE[key.slice(2)]) : key; if ((n >= 5 || !n) && (MACHINES[k] || ITEMS[k]?.use)) UI.toBar(k, (n || 10) - 5); return; }
    if (n && n < 5) Game.pickSlot(n - 1); else Game.useSlot((n || 10) - 5);
  }
});
addEventListener('keyup', e => { const move = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyS: 'down', ArrowDown: 'down', Space: 'jump', KeyW: 'jump', ArrowUp: 'jump' }[e.code]; if (move) Game.keys[move] = false; });
addEventListener('blur', () => { Game.keys = {}; Game.mouse.l = Game.mouse.r = false; });
addEventListener('mousemove', e => { Game.mouse.x = e.clientX; Game.mouse.y = e.clientY; });
addEventListener('mousedown', e => { if (e.target.id !== 'c' || !Game.isRunning) return; Sound.start(); if (UI.page && UI.page !== 'quick') { if (e.button === 0) UI.close(); return; } if (e.button === 0) { Game.mouse.l = true; if (Game.player.tool !== 3) Game.click(); else if (!Game.build) { const [x, y] = Game.aimAt(); if (Factory.at(Game.world, x, y)) Game.click(); } } if (e.button === 2) Game.mouse.r = true; });
addEventListener('mouseup', e => { if (e.button === 0) Game.mouse.l = false; if (e.button === 2) Game.mouse.r = false; });
addEventListener('contextmenu', e => e.preventDefault());
let wheelAt = 0;
addEventListener('wheel', e => {
  if (UI.page === 'map') { Maps.view.z = clamp(Maps.view.z * (e.deltaY < 0 ? 1.2 : .84), 1.3, 14); return Maps.full(); }
  if ((UI.page && (UI.page !== 'quick' || e.target.closest?.('#win'))) || !Game.isRunning) return;
  e.preventDefault();
  const delta = e.deltaY || e.deltaX, isBar = !!e.target.closest?.('#hot'); // se Shiftem hlásí prohlížeč vodorovný posun
  if (!delta) return;
  if (!isBar && (e.shiftKey || Settings.wheel)) return Game.zoomBy(delta < 0 ? .92 : 1.09);
  if (e.timeStamp - wheelAt < 70) return; // touchpad posílá desítky událostí za sebou
  wheelAt = e.timeStamp;
  Game.scrollSlot(delta > 0 ? 1 : -1);
}, { passive: false });
addEventListener('resize', () => Settings.apply());
document.addEventListener('visibilitychange', () => { if (document.hidden) Save.now(); });
addEventListener('pagehide', () => { Save.now(); });
