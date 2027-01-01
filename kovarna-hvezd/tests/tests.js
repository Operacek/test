// Testy běží uvnitř hry (tools/test.ps1). Každý vrátí true, nebo popis chyby.
const until = async (f, ms = 25000) => { const t = performance.now(); while (performance.now() - t < ms) { if (f()) return true; await slp(40); } return false; };
const errors = [], keep = console.error; console.error = (...a) => { errors.push(a.map(String).join(' ').slice(0, 300)); keep(...a); };
if (!await until(() => Game.isReady)) { await say('CHYBA hra nenaběhla: ' + document.getElementById('step').textContent); return; }
const ONLY = window.ONLY;
const start = async (key = 'vesna') => { Object.assign(Game, { seed: 77, time: 100, worlds: {}, player: newPlayer(), made: {}, built: {}, visited: {}, catalog: {}, logs: [], quest: 0, won: 0, isHost: true, isRunning: false, build: null }); Object.assign(Research, { techs: {}, current: null, points: {}, free: 0 }); await Game.loadWorld('vesna'); if (key !== 'vesna') await Game.loadWorld(key); Game.enter(key, true); return Game.world; };
const rich = p => { for (const k in ITEMS) p.inv[k] = 500; };
const learn = () => { for (const t of TECHS) Research.techs[t.key] = 1; };
const run = (w, secs) => { for (let i = 0; i < secs * 30; i++) { Factory.step(w, 1 / 30, Game.time); Game.time += 1 / 30; } };
/** Vodorovná plocha pro stavbu, výsledkem je její levý horní roh. */
const yard = (w, x = 60, y = 90) => { for (let j = -22; j < 6; j++) for (let i = -4; i < 50; i++) w.set(x + i, y + j, j < 0 ? 0 : 255, TID.rock); Object.assign(Game.player, { x: x + 20, y: y - .3 }); return [x, y]; };
const put_ = (k, x, y, d = 0) => { Game.player.x = x; Game.player.y = y; return Actions.place(Game.player, Game.world, { k, x, y, d }); };

const TESTS = {
  'každá věc jde vyrobit a každý obrázek existuje': () => {
    const bad = [];
    for (const k in ITEMS) if (ICON_AT[k] === undefined) bad.push('ikona ' + k);
    for (const k in MACHINES) { if (ICON_AT[k] === undefined || !ART[k]) bad.push('stroj ' + k); for (const c in MACHINES[k].cost) if (!ITEMS[c]) bad.push(k + ' chce ' + c); }
    for (const r of RECIPES) for (const k of [...Object.keys(r.in), ...Object.keys(r.out)]) if (!ITEMS[k]) bad.push(r.id + ': ' + k);
    for (const p of Object.values(PLANETS)) { for (const f of p.flora) if (!ART[f] || !SCENERY[f]) bad.push(f); for (const m of p.life) if (!CREATURES[m]) bad.push(m); if (!ART['w_' + p.key]) bad.push('planeta ' + p.key); }
    return bad.length ? bad.join(', ') : true;
  },
  'každá surovina má využití a žádný recept nevytváří kov z ničeho': () => {
    const used = new Set([...RECIPES.flatMap(r => Object.keys(r.in)), ...Object.values(MACHINES).flatMap(m => Object.keys(m.cost)), ...TECHS.flatMap(t => Object.keys(t.cost)), ...Object.keys(FUELS), 'fuel', 'starcore']), out = [];
    for (const k in ITEMS) if (!used.has(k) && !['gear', 'find'].includes(ITEMS[k].group)) out.push('k ničemu: ' + k);
    for (const r of RECIPES) for (const k of Object.keys(r.out)) { const m = /^(?:in|cr|pu|pl|ge)_(cu|sn|fe|ti|w|pt|li)$/.exec(k); if (m && !Object.keys(r.in).some(q => q.endsWith('_' + m[1]))) out.push(r.id + ' bez kovu'); }
    if (new Set(RECIPES.map(r => r.id)).size !== RECIPES.length) out.push('dva postupy se stejným označením');
    return out.join(', ') || true;
  },
  'vyšší strom dá víc a vzácná surovina se těží pomaleji': async () => {
    const w = await start(), p = Game.player, get = (k, s) => { w.flora = [{ k, x: 5, y: 90, s, f: 1 }]; p.inv = {}; Actions.cut(p, w, { x: 5, y: 90, dt: 9 }); return Object.values(p.inv)[0]; }, rate = ore => Factory.rate({ ore, rich: 2 }), out = [];
    for (const k of ['f_fern', 'f_cap', 'f_kelp']) if (!(get(k, .7) < get(k, 1) && get(k, 1) < get(k, 1.6) && get(k, 2) >= get(k, 1) * 1.9)) out.push(k + ': ' + [.7, 1, 1.6, 2].map(s => get(k, s)));
    if (!(rate('cu') > rate('quartz') && rate('quartz') > rate('ti') && rate('ti') > rate('w') && rate('w') > rate('exo'))) out.push('rychlost vrtů'); for (const f in ART) if (f.startsWith('f_') && !HARVEST[f]) out.push(f); return out.join(', ') || true;
  },
  'postup hrou nemá slepou uličku': () => { // jen to, co je v dané chvíli dostupné: planety, stroje, výzkum
    const have = new Set(['rubble', 'biomass', 'spore', 'datacore', 'relic', 'guardcore', 'clay', 'sand']), techs = new Set(), worlds = new Set(['vesna']), drill = { n: 1 }, steps = [];
    const machine = k => (START_MACHINES.includes(k) || TECHS.some(t => techs.has(t.key) && t.machines.includes(k))) && Object.keys(MACHINES[k].cost).every(c => have.has(c));
    const craft = r => { const l = LOCKED_RECIPES[Object.keys(r.out)[0]]; return (!l || techs.has(l)) && (r.hand || machine(r.m)) && (!r.planet || worlds.has(r.planet)) && Object.keys(r.in).every(k => have.has(k)); };
    for (let grew = true; grew;) {
      grew = false;
      const learn_ = k => { if (!have.has(k)) { have.add(k); grew = true; const m = /^drill(\d)/.exec(k); if (m) drill.n = Math.max(drill.n, +m[1]); } };
      for (const w of worlds) { for (const [k] of PLANETS[w].ores) { const t = TERRAIN[TID[k]]; if (t.hard <= drill.n) learn_(t.item); } const l = PLANETS[w].liquid?.type; if (l && l !== 'lava' && machine('m_pump')) learn_(l); }
      for (const r of RECIPES) if (craft(r)) Object.keys(r.out).forEach(learn_);
      if (machine('m_lab')) for (const t of TECHS) if (!techs.has(t.key) && t.req.every(k => techs.has(k)) && Object.keys(t.cost).every(k => have.has(k))) { techs.add(t.key); steps.push(t.key); grew = true; }
      if (machine('m_pad') && have.has('fuel')) for (const t of TECHS) if (techs.has(t.key)) for (const p of t.planets) { const need = PLANETS[p].need; if (!worlds.has(p) && (need <= 1 || have.has('suit' + need))) { worlds.add(p); steps.push('→' + p); grew = true; } }
    }
    const missing = [...TECHS.filter(t => !techs.has(t.key)).map(t => t.key), ...Object.keys(ITEMS).filter(k => !have.has(k) && !['drill1', 'gun1'].includes(k)), ...Object.keys(PLANETS).filter(k => !worlds.has(k)), ...Object.keys(MACHINES).filter(k => !machine(k))];
    return missing.length ? 'nedosažitelné: ' + missing.join(', ') + ' | ' + steps.join(' ') : true;
  },
  'planeta vzniká stejně a je dokola uzavřená': () => {
    const bad = [];
    for (const key in PLANETS) {
      const a = new World(key, 5), b = new World(key, 5); for (const _ of a.generate()); for (const _ of b.generate());
      if (!a.den.every((v, i) => v === b.den[i]) || !a.mat.every((v, i) => v === b.mat[i]) || !a.liq.every((v, i) => v === b.liq[i]) || JSON.stringify(a.flora) !== JSON.stringify(b.flora) || JSON.stringify(a.things) !== JSON.stringify(b.things)) bad.push(key + ' se liší');
      if (Math.abs(a.surf[0] - a.surf[W - 1]) > 4) bad.push(key + ' má šev');
      const ores = a.planet.ores.filter(([k]) => a.mat.reduce((n, m, i) => n + (m === TID[k] && a.den[i] >= SOLID), 0) < 250).map(q => q[0]); if (ores.length) bad.push(key + ' málo: ' + ores);
      if (a.solid(0, a.start - 3) || !a.solid(0, a.start + 1)) bad.push(key + ' špatné přistání');
      if (!a.things.some(t => t.gate) || a.things.filter(t => t.log).length < 3) bad.push(key + ' bez památek');
    }
    return bad.length ? bad.join(', ') : true;
  },
  'ložiska jsou na všech planetách, dostupná a nejdou podkopat': () => Object.keys(PLANETS).flatMap(k => {
    const w = new World(k, 21), out = []; for (const _ of w.generate());
    for (const [ore] of PLANETS[k].ores) { const n = w.nodes.filter(q => q.ore === ore); if (n.length < 2) out.push(`${k}/${ore}: jen ${n.length}`); }
    for (const n of w.nodes) if (!Factory.canPlace(w, 'm_drill', Math.floor(n.x) - 1, n.y - 3) || w.isLiquid(n.x, n.y - 1)) out.push(`${k}: ${n.ore} zablokované`);
    if (k === 'vesna') for (const ore of ['cu', 'sn', 'fe', 'coal', 'rubble', 'clay']) if (!w.nodes.some(q => q.ore === ore && Math.abs(dx(0, q.x)) < 180 && q.y < 150)) out.push('u startu chybí ' + ore);
    const n = w.nodes[0]; for (let i = 0; i < 30; i++) w.dig(n.x, n.y + 1, 2, 600, 3); if (!w.solid(Math.floor(n.x), n.y)) out.push(k + ': podkopané'); return out;
  }).join(', ') || true,
  'na Vesně je u startu dost rudy na začátek': async () => { const w = await start(), near = {}; for (let y = 90; y < 165; y++) for (let x = -70; x < 70; x++) { const i = w.i(x, y), t = TERRAIN[w.mat[i]]; if (w.den[i] >= SOLID && t?.isOre) near[t.item] = (near[t.item] || 0) + 1; } return ['ore_cu', 'ore_sn', 'ore_fe', 'coal'].every(k => near[k] > 60) || JSON.stringify(near); },
  'postava stojí, skáče, leze do svahu a nepropadne': async () => {
    const w = await start(), p = Game.player; p.mx = 5; p.my = 90;
    for (let i = 0; i < 60; i++) Player.step(p, w, 1 / 60, {});
    const y = p.y; if (!p.ground) return 'nestojí';
    for (let i = 0; i < 25; i++) Player.step(p, w, 1 / 60, { jump: true }); if (p.y > y - 1.5) return 'neskočí';
    for (let i = 0; i < 120; i++) Player.step(p, w, 1 / 60, {});
    let stuck = 0, x = p.x; for (let i = 0; i < 60 * 25; i++) { Player.step(p, w, 1 / 60, { right: true, jump: i % 90 > 60 }); if (w.field(p.x, p.y - 1.5) > .7) stuck++; }
    return (!stuck && Math.abs(dx(x, p.x)) > 60) || `uvízla ${stuck}, ušla ${dx(x, p.x).toFixed(0)}`;
  },
  'postava na svahu neklouže a ze srázu sjede': async () => {
    const w = await start(), p = Game.player, bad_ = [];
    for (const slope of [0, .1, .3, .5, .7, 3]) {
      for (let i = -14; i < 15; i++) for (let j = -40; j < 44; j++) w.set(300 + i, 90 + j, clamp((j - slope * i + .5) * 255, 0, 255), TID.soil);
      Object.assign(p, { x: 300, y: 87, vx: 0, vy: 0, mx: 305, my: 88, ground: null }); for (let i = 0; i < 50; i++) Player.step(p, w, 1 / 60, {});
      const x = p.x; for (let i = 0; i < 120; i++) Player.step(p, w, 1 / 60, {}); const d = Math.abs(dx(x, p.x)); if (slope < 1 ? d > .02 : d < .5) bad_.push(`${slope}: ${d.toFixed(2)}`);
      if (slope < 1) { for (let i = 0; i < 40; i++) Player.step(p, w, 1 / 60, { left: true }); const y = p.x; for (let i = 0; i < 60; i++) Player.step(p, w, 1 / 60, {}); if (Math.abs(dx(y, p.x)) > 1) bad_.push(`${slope}: dojezd ${dx(y, p.x).toFixed(2)}`); if (Math.abs(dx(x, y)) < 2.5) bad_.push(`${slope}: nejde`); }
    }
    return bad_.length ? bad_.join(', ') : true;
  },
  'tvorové vyjdou kopec, přelezou schod a neuvíznou': async () => {
    const w = await start(), out = []; Object.assign(Game.player, { x: 340, y: 60 }); w.mobs = [];
    const go = (k, shape, secs, name) => {
      for (let i = -30; i < 45; i++) for (let j = -45; j < 45; j++) w.set(300 + i, 110 + j, clamp((j - shape(i) + .5) * 255, 0, 255), TID.soil);
      const c = CREATURES[k], m = Life.spawn(w, k, 292, 110 + shape(-8) - c.r - .5), want = c.speed; let deep = 0;
      for (let i = 0; i < 60 * secs; i++) { Life.ai.walk(w, m, c, 1 / 60, want); if (w.field(m.x, m.y) > .6) deep++; if (dx(300, m.x) > 22) break; }
      const d = dx(292, m.x); if (d < 28) out.push(`${k} ${name}: jen ${d.toFixed(1)}`); if (deep > 3) out.push(`${k} ${name}: v zemi`); w.mobs = [];
    };
    for (const k of Object.keys(CREATURES).filter(q => ['graze', 'crawl'].includes(CREATURES[q].ai))) {
      for (const s of [.3, .6, 1, 1.4]) { go(k, i => -clamp(i, 0, 20) * s, 60, 'kopec ' + s); go(k, i => clamp(i, 0, 20) * s, 60, 'z kopce ' + s); }
      for (const h of [1, 2, 3]) go(k, i => i > 4 ? -h : 0, 60, 'schod ' + h);
      go(k, i => Math.sin(i * .7) * 1.6, 60, 'hrboly');
    }
    const wall = Life.spawn(w, 'grazer', 292, 108); for (let i = -30; i < 45; i++) for (let j = -45; j < 45; j++) w.set(300 + i, 110 + j, j > 0 || i > 3 ? 255 : 0, TID.soil); let far = 0; for (let i = 0; i < 60 * 25; i++) { Life.ai.walk(w, wall, CREATURES.grazer, 1 / 60, CREATURES.grazer.speed); far = Math.max(far, 300 + 3 - wall.x); } if (far < 8) out.push('od vysoké stěny se neotočí');
    return out.join(', ') || true;
  },
  'u otevřeného batohu se dá chodit, okna se klávesami nepřepínají': async () => {
    const w = await start(), p = Game.player, out = [], key = (code, t = 'keydown') => document.body.dispatchEvent(new KeyboardEvent(t, { code, bubbles: true, cancelable: true })); Game.isRunning = true; p.inv.rubble = 5;
    for (const [open, page] of [['Tab', 'quick'], ['KeyE', 'bag']]) { key(open); if (UI.page !== page) out.push(open + ' neotevře'); const x = p.x; key('KeyD'); for (let i = 0; i < 40; i++) Player.step(p, w, 1 / 60, UI.isPaused || UI.isTyping ? {} : Game.keys); key('KeyD', 'keyup'); if (Math.abs(dx(x, p.x)) < 2) out.push(page + ' nejde chodit'); key('KeyT'); if (UI.page !== page) out.push('přepnulo na ' + UI.page); key(open); if (UI.page) out.push(open + ' nezavře'); }
    Game.isRunning = false; Game.keys = {}; return out.join(', ') || true;
  },
  'zvířat je kolem hráče pár, ne dav': async () => {
    const w = await start(), p = Game.player; Game.isRunning = true; Game.isGod = true; Game.time = 100; w.mobs = []; let most = 0; for (let i = 0; i < 60 * 90; i++) { Life.step(w, 1 / 60); most = Math.max(most, w.mobs.length); } const calm = w.mobs.filter(m => !CREATURES[m.k].dmg || CREATURES[m.k].shy).length; Game.isRunning = false; Game.isGod = false;
    return (calm >= 3 && calm <= 10 && most < 22) || `${calm}, nejvíc ${most}`;
  },
  'lišta: slot 0, kolečko i zásoby reagují': async () => {
    const w = await start(), p = Game.player; Game.isRunning = true; const key = code => document.body.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })), wheel = (deltaY, more = {}) => { const e = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true, ...more }); Object.defineProperty(e, 'timeStamp', { value: wheel.t = (wheel.t || 1e6) + 200 }); $('c').dispatchEvent(e); }, out = [];
    p.hp = 30; key('Digit0'); if (p.hp !== 90 || p.inv.medkit !== 1 || Game.slotNow !== 9) out.push('nula: ' + [p.hp, p.inv.medkit, Game.slotNow]);
    p.hp = 100; key('Digit0'); if (p.inv.medkit !== 1 || !$('log').textContent.includes('plné zdraví')) out.push('nula mlčí');
    const seen = [], z = Game.zoom; for (let i = 0; i < 10; i++) { wheel(100); seen.push(Game.slotNow); } if (new Set(seen).size < 9 || seen[0] !== 0) out.push('kolečko: ' + seen); wheel(-100); if (Game.zoom !== z) out.push('kolečko přibližuje');
    wheel(100, { shiftKey: true }); if (Game.zoom === z) out.push('Shift nepřibližuje'); Game.pickSlot(0); UI.open('bag'); UI.tip('medkit'); key('Digit6'); UI.close(); if (p.hot[1] !== 'medkit') out.push('přiřazení: ' + p.hot);
    Game.isRunning = false; Game.build = Game.held = null; return out.join(', ') || true;
  },
  'voda se ustálí do roviny, nezmizí a přepadne přes hranu': async () => {
    const w = await start(), sum = () => w.liq.reduce((a, b) => a + b, 0); w.liq.fill(0); w.flow = []; w.isFlowing.fill(0);
    for (let j = -20; j < 14; j++) for (let i = -20; i < 40; i++) w.set(300 + i, 140 + j, (j > 6 || i < -14 || i > 34 || (i === 8 && j > 0)) ? 255 : 0, TID.rock);
    for (let j = -12; j < -4; j++) for (let i = -9; i < 2; i++) { const k = w.i(300 + i, 140 + j); w.liq[k] = 255; w.wake(k); }
    const before = sum(); let turns = 0; while (w.flow.length && turns++ < 1500) w.stepLiquid();
    const top = x => { for (let y = 115; y < 150; y++) if (w.liq[w.i(x, y)]) return y + 1 - w.liq[w.i(x, y)] / 255; return 0; }, L = [-13, -5, 0, 6].map(i => top(300 + i)), R_ = [10, 20, 30].map(i => top(300 + i)), flat = q => Math.max(...q) - Math.min(...q) < .05;
    return (turns < 1500 && flat(L) && flat(R_) && sum() > before * .97 && sum() <= before) || JSON.stringify([turns, L, R_, sum() / before]);
  },
  'nová planeta má vodu v klidu a přistání na suchu': () => Object.keys(PLANETS).filter(k => PLANETS[k].liquid).flatMap(k => {
    const w = new World(k, 9); for (const _ of w.generate()); const before = w.liq.slice(); let n = 0; for (let i = 0; i < W * H; i++) if (w.liq[i]) { n++; w.wake(i); }
    for (let i = 0; i < 40; i++) w.stepLiquid(); const moved = before.reduce((s, v, i) => s + (Math.abs(v - w.liq[i]) > 40), 0), out = [];
    if (moved > n * .02) out.push(`${k}: pohnulo se ${moved} z ${n}`); if (w.isLiquid(0, w.start - 1)) out.push(k + ': přistání pod vodou'); if (n < 300) out.push(`${k}: málo vody ${n}`); return out;
  }).join(', ') || true,
  'vrt, dopravník, pec a sklad pracují samy': async () => {
    const w = await start(), [x, y] = yard(w); rich(Game.player);
    const node = w.addNode('cu', x + 1, y, 3);
    put_('m_drill', x, y - 3); put_('m_steam', x + 6, y - 9); put_('m_pole', x + 4, y - 7); const steam = [...w.builds.values()].find(b => b.k === 'm_steam'); steam.in.coal = 20;
    for (let i = 3; i < 9; i++) put_('m_belt', x + i, y - 1, 0);
    const f = put_('m_furnace', x + 9, y - 2); f.in.coal = 20;
    for (let i = 11; i < 15; i++) put_('m_belt', x + i, y - 1, 0);
    const c = put_('m_chest', x + 15, y - 2);
    run(w, 90);
    if (!w.nodes.includes(node) || Factory.canPlace(w, 'm_drill', x + 30, y - 3)) return 'vrt jde postavit i mimo ložisko';
    return c.in.in_cu > 8 || `ve skladu ${JSON.stringify(c.in)}, pec ${JSON.stringify([f.in, f.out, f.now])}, potíže ${[...w.builds.values()].map(b => b.k + ':' + Factory.trouble(w, b)).filter(s => !s.endsWith(':')).join('; ')}`;
  },
  'z jedné rudy jsou postupně jeden, dva a tři ingoty': async () => {
    const w = await start(), [x, y] = yard(w); rich(Game.player); learn();
    const c = put_('m_crusher', x, y - 3), l = put_('m_washer', x + 4, y - 3), s = put_('m_fusion', x + 9, y - 4); put_('m_pole', x + 8, y - 3); s.in.plasma = 5;
    c.in.ore_cu = 4; run(w, 20); const crushed = c.out.cr_cu; l.in.cr_cu = crushed; l.in.water = 10; run(w, 25);
    return (crushed === 8 && l.out.pu_cu === 12) || JSON.stringify([crushed, l.out]);
  },
  'síť dělí proud a akumulátor ho vrací': async () => {
    const w = await start(), [x, y] = yard(w); rich(Game.player); learn();
    const g = put_('m_steam', x, y - 2), b = put_('m_battery', x + 5, y - 2), r = put_('m_radar', x + 8, y - 3); put_('m_pole', x + 4, y - 3); g.in.coal = 2; run(w, 30);
    const charged = b.charge; run(w, 40); const still = r.level;
    return (charged > 500 && still > .9 && b.charge < charged) || JSON.stringify([charged, still, b.charge]);
  },
  'třídič pustí zvolené rovně a zbytek do strany': async () => {
    const w = await start(), [x, y] = yard(w); rich(Game.player); learn();
    for (let i = 0; i < 4; i++) put_('m_belt', x + i, y - 6, 0); const s = put_('m_sorter', x + 4, y - 6); s.only = 'coal'; put_('m_belt', x + 5, y - 6, 0); const a = put_('m_chest', x + 6, y - 7); put_('m_belt', x + 4, y - 5, 1); put_('m_belt', x + 4, y - 4, 1); const b = put_('m_chest', x + 4, y - 3);
    const first = Factory.at(w, x, y - 6); for (let i = 0; i < 12; i++) { Factory.toBelt(first, i % 2 ? 'coal' : 'rubble', 0); run(w, .6); } run(w, 6);
    return (a.in.coal === 6 && !a.in.rubble && b.in.rubble === 6) || JSON.stringify([a.in, b.in]);
  },
  'laboratoř dokončí výzkum a odemkne stroj': async () => {
    const w = await start(), [x, y] = yard(w); rich(Game.player);
    const l = put_('m_lab', x, y - 3), g = put_('m_steam', x + 6, y - 2); put_('m_pole', x + 4, y - 3); g.in.coal = 10; Actions.research(Game.player, w, { k: 'crush' }); Actions.insert(Game.player, w, { id: l.id, k: 'sci1', n: 10 }); run(w, 40);
    return (Game.hasMachine('m_crusher') && !Game.hasMachine('m_blast')) || JSON.stringify([Research.points, l.in, l.level]);
  },
  'ruční výroba si dopočítá díly': async () => {
    const w = await start(), p = Game.player; p.inv = { in_cu: 40, in_fe: 40, in_bz: 10, in_sn: 9, biomass: 30 };
    Actions.craft(p, w, { id: 'sci2', n: 2 }); for (let i = 0; i < 60 * 90; i++) Game.stepQueue(p, 1 / 60);
    return (p.inv.sci2 === 2 && Object.values(p.inv).every(n => n > 0)) || JSON.stringify(p.inv);
  },
  'montážní linka, chemie a vysoká pec vyrábějí': async () => {
    const w = await start(), [x, y] = yard(w); rich(Game.player); learn();
    const f = put_('m_fusion', x + 14, y - 4); f.in.plasma = 9; put_('m_pole', x + 7, y - 3); const a = put_('m_assembler', x, y - 3), c = put_('m_chem', x + 3, y - 4), b = put_('m_blast', x + 9, y - 4);
    Actions.config(Game.player, w, { id: a.id, recipe: 'motor' }); Actions.config(Game.player, w, { id: c.id, recipe: 'resin' }); for (const [m, k] of [[a, 'ge_fe'], [a, 'wire'], [a, 'pl_fe'], [c, 'biomass'], [b, 'in_fe'], [b, 'coal']]) Actions.insert(Game.player, w, { id: m.id, k, n: 12 }); run(w, 25);
    return (a.out.motor > 1 && c.out.resin > 5 && b.out.in_st > 3) || JSON.stringify([a.out, c.out, b.out]);
  },
  'let na jinou planetu, katapult doručí náklad': async () => {
    const w = await start(), [x, y] = yard(w), p = Game.player; rich(p); learn();
    const f = put_('m_fusion', x + 14, y - 4); f.in.plasma = 9; put_('m_pole', x + 7, y - 3); const c = put_('m_cata', x + 2, y - 4); put_('m_pad', x + 24, y - 2);
    p.inv.fuel = 5; Actions.launch(p, w, { to: 'selen' }); if (!await until(() => Game.world.key === 'selen' && !Game.isFlying)) return 'nedoletěl';
    if (p.inv.fuel !== 2) return 'palivo ' + p.inv.fuel;
    const s = Game.world, [sx, sy] = yard(s, 200, 80), r = put_('m_receiver', sx, sy - 2); Actions.config(p, w, { id: c.id, to: 'selen' }); c.in.in_fe = 25; run(w, 12);
    return (r.out.in_fe === 25 && !p.ground === !p.ground) || JSON.stringify([c.in, r.out, c.isBlocked, c.level]);
  },
  'bez vzduchu dochází kyslík a v modulu se vrací': async () => {
    const w = await start('selen'), p = Game.player; p.x = 200; p.y = w.floorAt(200, 30); p.mx = 201; p.my = 80; const a = p.air; for (let i = 0; i < 600; i++) Player.step(p, w, 1 / 60, {}); const b = p.air, h = [...w.builds.values()].find(q => q.k === 'm_hab'); p.x = h.x + 2.5; p.y = h.y + 2.9; for (let i = 0; i < 120; i++) Player.step(p, w, 1 / 60, {});
    return (a - b > 9 && p.air >= 69) || [a, b, p.air].join();
  },
  'tvorové žijí, zbraň je porazí a věž střílí': async () => {
    const w = await start(), [x, y] = yard(w), p = Game.player; rich(p); learn(); Game.isRunning = true; Game.isGod = true;
    const f = put_('m_fusion', x + 14, y - 4); f.in.plasma = 9; put_('m_pole', x + 7, y - 3); put_('m_turret', x + 3, y - 2); p.x = x + 20; p.y = y - .3;
    const m = Life.spawn(w, 'crawler', x + 10, y - 1), kinds = Object.keys(CREATURES).filter(k => k !== 'guard').map(k => Life.spawn(w, k, x + 34, y - 6));
    for (let i = 0; i < 60 * 12; i++) { Factory.step(w, 1 / 60, 0); Life.step(w, 1 / 60); for (const b of w.builds.values()) if (b.k === 'm_turret') Life.turret(w, b, 1 / 60); Life.stepShots(w, 1 / 60); }
    const ok = m.hp <= 0, bad = w.mobs.find(q => !Number.isFinite(q.x + q.y)), t = Life.spawn(w, 'grazer', p.x + 5, p.y - 1), before = p.inv.biomass; for (let i = 0; i < 90; i++) { if (i % 10 === 0) Actions.shoot(p, w, { x: p.x + .5, y: t.y, a: 0 }); t.x = p.x + 5; Life.stepShots(w, 1 / 60); }
    Game.isRunning = false; Game.isGod = false;
    return (ok && !bad && t.hp <= 0 && p.inv.biomass > before) || JSON.stringify([ok, !!bad, t.hp, p.inv.biomass - before]);
  },
  'strážce jde porazit a vydá jádro': async () => { const w = await start(), p = Game.player, g = w.mobs.find(m => m.k === 'guard'); if (!g) return 'chybí'; Game.isRunning = true; Game.isGod = true; p.x = w.gate[0] - 8; p.y = w.gate[1] + 9; for (let i = 0; i < 600; i++) { Life.step(w, 1 / 60); Life.stepShots(w, 1 / 60); } const mad = g.angry; while (g.hp > 0) Life.hit(w, g, 50, p); Game.isRunning = false; Game.isGod = false; return (mad && p.inv.guardcore === 1 && w.gateOpen === 1) || JSON.stringify([mad, p.inv]); },
  'rozebrání vrátí materiál': async () => { const w = await start(), [x, y] = yard(w), p = Game.player; p.inv = { ge_bz: 3, pl_fe: 4, wire: 2 }; w.addNode('cu', x + 1, y, 1); const b = put_('m_drill', x, y - 3); b.out.ore_cu = 3; Actions.remove(p, w, { id: b.id }); return JSON.stringify(p.inv) === JSON.stringify({ ge_bz: 3, pl_fe: 4, wire: 2, ore_cu: 3 }) || JSON.stringify(p.inv); },
  'uložení a načtení vrátí celou hru': async () => {
    const w = await start(), [x, y] = yard(w), p = Game.player; rich(p); learn(); await Game.loadWorld('pyra'); put_('m_chest', x, y - 2).in.coal = 77; put_('m_belt', x + 4, y - 1, 2).items.push({ k: 'coal', p: .5 }); p.inv = { in_ti: 5 }; p.gear.drill = 2; Game.quest = 4; Game.isRunning = true; const den = w.den.slice(); if (!await Save.now()) return 'neuloženo';
    Game.isRunning = false; Game.worlds = {}; Research.techs = {}; await Save.load(() => { }); const v = Game.worlds.vesna, c = [...v.builds.values()].find(b => b.k === 'm_chest'), size = JSON.parse((await Save.run('readonly', q => q.get(Save.SLOT))).worlds.vesna.rest).builds.length;
    return (den.every((d, i) => d === v.den[i]) && c.in.coal === 77 && Factory.at(v, x, y - 1) === c && Game.player.inv.in_ti === 5 && Game.player.gear.drill === 2 && Game.quest === 4 && Research.techs.forge && !!Game.worlds.pyra && size > 2) || 'liší se';
  },
  'po aktualizaci stránky se hra sama vrátí do hraní': async () => {
    const w = await start(), p = Game.player; p.inv = { in_ti: 7 }; Game.isRunning = true; await Save.now(); let snap, back; window.claude = { hot: { snapshot: f => { snap = f; }, ready: f => { back = f; } } }; Main.resume(); p.x = 9; p.y = w.floorAt(9, 60) - .3; const was = JSON.parse(JSON.stringify(snap())); await until(() => !Save.isBusy); const at = [p.x, p.y];
    Game.isRunning = false; Game.player = newPlayer(); Main.saved = await Save.peek(); await back(was); const ok = Game.isRunning && Game.player.inv.in_ti === 7 && Math.abs(Game.player.x - at[0]) < 1; Game.isRunning = false; delete window.claude; $('hud').hidden = true; return ok || JSON.stringify([was, Game.player.x, Game.player.inv]);
  },
  'kovárna zažehne hvězdu': async () => {
    const w = await start(), [x, y] = yard(w), p = Game.player; rich(p); learn();
    const f = put_('m_fusion', x + 14, y - 4); f.in.plasma = 9; put_('m_pole', x + 11, y - 3); const k = put_('m_forge', x, y - 7); Actions.insert(p, w, { id: k.id, k: 'starcore', n: 1 }); run(w, 16); const won = Game.won; await slp(1900); UI.close(); return won === 1 || JSON.stringify([k.level, k.in, Factory.trouble(w, k)]);
  },
  'všechna okna se otevřou a hra se vykreslí bez chyby': async () => {
    const w = await start(), [x, y] = yard(w), p = Game.player; rich(p); learn(); let i = 0; for (const k in MACHINES) if (k !== 'm_forge' && k !== 'm_drill') { const m = MACHINES[k]; put_(k, x + (i % 9) * 5, y - 4 - Math.floor(i / 9) * 6 + 4 - m.h); i++; } Game.catalog = { grazer: 1, f_fern: 1 }; Game.logs = [0, 1]; for (const k in CREATURES) Life.spawn(w, k, x + rnd(0, 30), y - 5);
    Game.isRunning = true; run(w, 3); for (const page of [...TABS.map(t => t[0]), 'quick', 'net', 'win']) { UI.open(page); UI.frame(.4); for (const b of [...document.querySelectorAll('.rail button')].map(q => q.dataset.a.slice(4))) { Clicks.sub(b); UI.render(); if (/undefined|NaN|\[object/.test($('body').innerHTML)) throw new Error(page + '/' + b + ': ' + $('body').innerHTML.match(/.{40}(undefined|NaN|\[object).{40}/)?.[0]); } UI.close(); } for (const b of w.builds.values()) if (b.k !== 'm_belt') { UI.open('machine', b.id); UI.close(); } for (const k of [...Object.keys(ITEMS), ...Object.keys(MACHINES), ...RECIPES.map(r => 'r:' + r.id), ...TECHS.map(t => 't:' + t.key)]) { const h = Detail.html(k); if (/undefined|NaN|\[object/.test(h)) throw new Error(k + ': ' + h.match(/.{40}(undefined|NaN|\[object).{40}/)?.[0]); if (!k.startsWith('t:')) UI.tipHtml(k); }
    Game.build = { k: 'm_drill', d: 0 }; cam.x = x + 20; cam.y = y - 8; for (let q = 0; q < 5; q++) Game.draw(.016); Game.build = null; const e = Gfx.gl.getError(); Game.isRunning = false; return !e || 'GL ' + e;
  },
  'cizí zprávy nic nerozbijí': () => { const c = scrub(JSON.parse('{"a":"<img onerror=1>","__proto__":{"z":1},"b":["\\"&"]}')), b = cleanBag({ coal: 5, nic: 3, constructor: 1, in_fe: -2 }); return (!/[<>&]/.test(c.a + c.b[0]) && c.z === undefined && JSON.stringify(b) === '{"coal":5}') || JSON.stringify([c, b]); },
};
let bad = 0, n = 0;
const names = Object.keys(TESTS).filter((_, i) => (ONLY === undefined || i % 2 === ONLY) && (!window.JEN || Object.keys(TESTS)[i].includes(JEN)));
for (const name of names) { let r; try { r = await TESTS[name](); } catch (e) { r = String(e.stack).slice(0, 400); } n++; if (r !== true) bad++; await say(`${r === true ? 'OK   ' : 'CHYBA'} ${name}${r === true ? '' : ': ' + r}`); }
if (errors.length) { bad++; await say('CHYBA v konzoli: ' + errors.slice(0, 4).join(' | ')); }
await say(bad ? `SELHALO ${bad} z ${n}` : `VŠECH ${n} PROŠLO`);
