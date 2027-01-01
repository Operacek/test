'use strict';
/**
 * Společná hra. Hostitel počítá světy, továrny i tvory. Host počítá jen svou postavu a všechno ostatní
 * posílá jako akce (Game.act). Planetu si host vytvoří sám ze semínka, takže se přenáší jen rozdíl.
 */
const PROTOCOL = 3, MOB_KINDS = Object.keys(CREATURES), COLORS = ['#ffb070', '#7fd8ff', '#9df0a0', '#ffa0c8', '#c8b0ff', '#ffe07a', '#7ff0e0', '#ff8a7a'];
const r2 = v => Math.round(v * 100) / 100;
/** Texty od jiných hráčů se můžou dostat do stránky, proto v nich nezůstane nic, z čeho jde složit značka. */
function scrub(v, depth = 0) {
  if (typeof v === 'string') return v.replace(/[<>&"'`]/g, '');
  if (v === null || typeof v !== 'object') return v;
  if (depth > 12) return null;
  if (Array.isArray(v)) return v.map(q => scrub(q, depth + 1));
  const o = {};
  for (const k of Object.keys(v)) if (!['__proto__', 'constructor', 'prototype'].includes(k)) o[k.replace(/[<>&"'`]/g, '')] = scrub(v[k], depth + 1);
  return o;
}
const cleanBag = bag => Object.fromEntries(Object.entries(bag || {}).filter(([k, n]) => Object.hasOwn(ITEMS, k) && n > 0).map(([k, n]) => [k, Math.min(1e7, Math.floor(n))]));
const toText = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)); return btoa(s); };
const toBytes = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));

const Net = {
  players: new Map(), guests: {}, link: null, role: null, name: '', code: '', touched: new Map(),
  get isOn() { return !!this.role; }, get isClient() { return this.role === 'client'; },

  // ---------- Spojení ----------
  codeLength: () => (window.claude?.use ? 6 : 8),
  makeLink(code, isHost) { return new URLSearchParams(location.search).has('okna') ? new LocalLink(code, isHost) : window.claude?.use ? new RoomLink(code, isHost) : new RtcLink(code, isHost); },
  async host(isPublic, code = Array.from({ length: this.codeLength() }, () => pick([...'abcdefghjkmnpqrstuvwxyz23456789'])).join('')) {
    const link = this.makeLink(code, true);
    this.listen(link);
    await link.open();
    Object.assign(this, { link, code, role: 'host', name: NetUI.name(), isPublic });
    this.awake(); NetUI.announce();
  },
  async join(code) {
    const link = this.makeLink(code, false);
    this.link = link; this.code = code; this.name = NetUI.name();
    this.listen(link);
    const ready = new Promise((ok, no) => { this.entered = ok; this.refused = no; });
    ready.catch(() => { });
    const timer = setTimeout(() => this.refused(new Error('nohost')), 45000);
    try { await link.open(); await ready; } finally { clearTimeout(timer); }
    this.awake();
  },
  listen(link) {
    link.onJoin = id => { if (!link.isHost) link.send(id, { t: 'hello', v: PROTOCOL, name: NetUI.name(), key: this.key() }); };
    link.onLeave = id => { const p = this.players.get(id); this.players.delete(id); if (!link.isHost || !p?.isIn) return; this.guests[p.key] = Save.packPlayer(p); Game.tell(`${p.name} odchází.`); this.sendList(); };
    link.onEnd = () => { if (this.refused && !this.isClient) return this.refused(new Error('lost')); this.over('lost'); };
    link.onMessage = (from, raw) => { try { const m = scrub(raw), h = link.isHost ? FromGuest : FromHost; if (!m || !Object.hasOwn(h, m.t)) return; const p = this.players.get(from); if (link.isHost && m.t !== 'hello' && !p?.isIn) return; h[m.t](m, link.isHost ? p : from, from); } catch (error) { console.warn('Zpráva', raw?.t, error); } };
    link.onState = (from, s) => { try { if (link.isHost) this.readGuest(this.players.get(from), s); else if (this.isClient) this.readState(scrub(s)); } catch (error) { console.warn('Stav', error); } };
  },
  key() { let k = null; try { k = localStorage.getItem('kovarna-hrac'); if (!k) localStorage.setItem('kovarna-hrac', k = 'h' + crypto.getRandomValues(new Uint32Array(3)).join('')); } catch { } return k || 'h' + Math.random().toString(36).slice(2); },
  over(reason) { if (this.isOver) return; this.isOver = true; try { sessionStorage.setItem('kovarna-zprava', reason); } catch { } this.link?.close(); location.reload(); },
  leave() { this.isOver = true; this.link?.close(); setTimeout(() => location.reload(), 150); },

  /** @param to id příjemce, jinak všichni */
  send(m, to = null) { if (this.link && this.role === 'host') this.link.send(to, m); },
  toPlayer(p, m) { if (p.isRemote) this.link.send(p.id, m); },
  toWorld(key, m) { for (const p of this.players.values()) if (p.isIn && p.planet === key) this.link.send(p.id, m); },
  act(name, args) { this.link.send(null, { t: 'act', n: name, a: args }); },
  hurt(p, d) { if (this.role !== 'host' || (p.hurtFrom || 0) > Game.time) return; p.hurtFrom = Game.time + .7; this.toPlayer(p, { t: 'hurt', d }); },
  touch(w, b) { if (this.role === 'host') { if (!this.touched.has(w.key)) this.touched.set(w.key, new Set()); this.touched.get(w.key).add(b.id); } },
  touchBag(p) { if (p.isRemote) p.isBagNew = true; },
  chat(text) { text = text.trim().slice(0, 160); if (!text || !this.isOn) return; const m = { t: 'chat', s: encodeURIComponent(text) }; if (this.isClient) this.link.send(null, m); else { this.line(this.name, text); this.send({ ...m, n: this.name }); } },
  line(name, s) { let text = ''; try { text = decodeURIComponent(s); } catch { } if (text) UI.message(`${name}: ${text.slice(0, 160)}`, 'chat'); },
  sendList() { this.send({ t: 'list', l: [['host', this.name, COLORS[0]], ...[...this.players.values()].filter(p => p.isIn).map(p => [p.id, p.name, p.color])] }); NetUI.announce(); UI.dirty = true; },
  addPlayer(id, name, color) { const p = Object.assign(newPlayer(), { id, name, color, isRemote: true, isIn: true, x: 0, y: -50 }); this.players.set(id, p); return p; },

  // ---------- Planeta pro hosta ----------
  /** Zabalí rozdíl proti čerstvě vytvořené planetě. */
  async pack(w) {
    const base = new World(w.key, w.seed), n = W * H, data = new Uint8Array(n * 4);
    for (const _ of base.generate());
    for (let i = 0; i < n; i++) { data[i] = w.den[i] ^ base.den[i]; data[n + i] = w.mat[i] ^ base.mat[i]; data[n * 2 + i] = w.liq[i] ^ base.liq[i]; data[n * 3 + i] = w.seen[i]; }
    const { rest } = Save.packWorld(w);
    return { key: w.key, seed: w.seed, d: toText(await Save.zip(data)), r: toText(await Save.zip(new TextEncoder().encode(rest))) };
  },
  async unpack({ key, seed, d, r }) {
    const base = new World(key, seed), n = W * H;
    for (const _ of base.generate()) await new Promise(q => setTimeout(q, 0));
    const data = await Save.unzip(toBytes(d)), rest = JSON.stringify(scrub(JSON.parse(new TextDecoder().decode(await Save.unzip(toBytes(r))))));
    for (let i = 0; i < n; i++) { data[i] ^= base.den[i]; data[n + i] = (data[n + i] ^ base.mat[i]) % TERRAIN.length; data[n * 2 + i] ^= base.liq[i]; }
    const w = await Save.unpackWorld(key, seed, { data: await Save.zip(data), rest });
    w.mobs = [];
    return w;
  },
  async sendWorld(p, key) {
    const w = await Game.loadWorld(key);
    w.isShared = true;
    this.flush(w);
    const packing = this.pack(w); // zachytí se hned, změny po téhle chvíli dorazí zvlášť
    p.planet = key;
    p.isWaiting = true;
    this.link.send(p.id, { t: 'soon' });
    this.link.send(p.id, { t: 'world', ...await packing });
    p.isWaiting = false;
  },
  async sendAway(p, to) { this.toPlayer(p, { t: 'fly', to }); Game.visited[to] = 1; await this.sendWorld(p, to); },
  /** Počká na příjezd planety. Rychlé spojení ji může doručit dřív, než se začne čekat. */
  travel(key) { return Game.world.key === key ? Promise.resolve() : new Promise(ok => { this.arrived = ok; }); },

  // ---------- Pravidelná výměna ----------
  step() {
    if (!this.isOn || Game.tick % this.link.every) return;
    if (this.isClient) { const p = Game.player; this.link.state([r2(p.x), r2(p.y), r2(p.vx), r2(p.vy), r2(p.aim), (p.dir > 0 ? 1 : 0) | (p.ground ? 2 : 0) | (p.isJet ? 4 : 0) | (p.dead > 0 ? 8 : 0) | (p.beam ? 16 : 0), p.tool, Math.ceil(p.hp), Math.ceil(p.air), p.beam ? r2(p.beam[0]) : 0, p.beam ? r2(p.beam[1]) : 0]); if (performance.now() - (this.heard || performance.now()) > 15000) this.over('lost'); return; }
    if (!this.players.size) return;
    const worlds = new Set([...this.players.values()].filter(p => p.isIn).map(p => p.planet));
    for (const key of worlds) { const w = Game.worlds[key]; if (w) { this.flush(w); this.sendBuilds(w); this.sendShots(w); } }
    this.link.state({ t: r2(Game.time), p: [[Game.world.key, 'host', ...this.pose(Game.player)], ...[...this.players.values()].filter(p => p.isIn).map(p => [p.planet, p.id, ...this.pose(p)])], m: [...worlds].flatMap(key => (Game.worlds[key]?.mobs || []).slice(0, this.link.maxMobs).map(m => [key, m.id, MOB_KINDS.indexOf(m.k), r2(m.x), r2(m.y), r2(m.vx), r2(m.vy), Math.ceil(m.hp), m.dir, r2(m.a), m.angry ? 1 : 0])) });
    for (const p of this.players.values()) { if (p.isBagNew) { p.isBagNew = false; this.link.send(p.id, { t: 'bag', inv: p.inv, gear: p.gear, q: p.queue || [], c: p.credit || {} }); } if (performance.now() - p.heard > 25000) this.link.drop(p.id); }
    if (Game.tick % 60 < this.link.every) this.sendShared();
  },
  pose: p => [r2(p.x), r2(p.y), r2(p.vx), r2(p.vy), r2(p.aim), (p.dir > 0 ? 1 : 0) | (p.ground ? 2 : 0) | (p.isJet ? 4 : 0) | (p.dead > 0 ? 8 : 0) | (p.beam ? 16 : 0), p.tool, p.gear.drill, p.gear.gun, p.beam ? r2(p.beam[0]) : 0, p.beam ? r2(p.beam[1]) : 0],
  readPose(p, [x, y, vx, vy, aim, flags, tool]) { if (![x, y, vx, vy, aim].every(Number.isFinite)) return; p.to = { x: wrap(x), y: clamp(y, -60, H), vx, vy }; if (p.y < -40) { p.x = p.to.x; p.y = p.to.y; } Object.assign(p, { aim, dir: flags & 1 ? 1 : -1, ground: flags & 2 ? [0, -1] : null, isJet: !!(flags & 4), dead: flags & 8 ? 1 : 0, tool: clamp(tool | 0, 1, 4), mx: wrap(x + (flags & 1 ? 5 : -5)) }); },
  readGuest(p, s) { if (!p?.isIn || !Array.isArray(s)) return; p.heard = performance.now(); if (p.isWaiting) return; this.readPose(p, s); p.hp = clamp(+s[7] || 0, 0, 100); p.air = +s[8] || 0; p.beam = s[5] & 16 ? [+s[9], +s[10]] : null; },

  /** Změněná pole terénu. */
  flush(w) {
    if (!w.changes.length) return;
    const list = [...new Set(w.changes.splice(0))], limit = this.link.maxTiles;
    if (list.length > limit) w.changes = list.splice(limit);
    list.sort((a, b) => a - b);
    let last = 0;
    this.toWorld(w.key, { t: 'cells', w: w.key, l: list.flatMap(i => { const q = [i - last, w.den[i], w.mat[i], w.liq[i]]; last = i; return q; }) });
  },
  slim(b) { const { links, net, trouble, isBusy, pushIn, turn, ...q } = b; q.level = r2(b.level || 0); if (b.items) q.items = b.items.map(i => [i.k, r2(i.p)]); if (q.t) q.t = r2(q.t); if (q.burn) q.burn = r2(q.burn); return q; },
  /** Stavby, které se změnily, a po částech dokola i ty v okolí hostů. */
  sendBuilds(w) {
    const ids = this.touched.get(w.key) || new Set(), near = [...w.builds.values()].filter(b => [...this.players.values()].some(p => p.planet === w.key && gap(p.x, p.y, b.x, b.y) < 48)), n = this.link.maxMobs > 40 ? 26 : 5;
    this.touched.delete(w.key);
    for (let i = 0; i < Math.min(n, near.length); i++) ids.add(near[(this.turn = (this.turn || 0) + 1) % near.length].id);
    const list = [...ids].map(id => w.builds.get(id)).filter(Boolean);
    for (let i = 0; i < list.length; i += 12) this.toWorld(w.key, { t: 'builds', w: w.key, l: list.slice(i, i + 12).map(b => this.slim(b)) });
  },
  sendShots(w) { const list = w.shots.filter(s => !s.isSent); for (const s of list) s.isSent = 1; if (!list.length) return; for (const p of this.players.values()) if (p.isIn && p.planet === w.key) { const mine = list.filter(s => s.by !== p); if (mine.length) this.link.send(p.id, { t: 'shots', l: mine.map(s => [r2(s.x), r2(s.y), r2(s.vx), r2(s.vy), s.g || 0, s.own, s.dmg, r2(s.life), s.c, s.ghost ? 1 : 0]) }); } },
  sendShared() { const all = { techs: Research.techs, current: Research.current, points: Research.points, free: Research.free, catalog: Game.catalog, logs: Game.logs, built: Game.built, visited: Game.visited, made: Game.made }, last = this.lastShared ||= {}, out = {}; for (const k in all) { const s = JSON.stringify(all[k]); if (last[k] !== s && (k !== 'made' || Game.tick % 300 < 60)) { last[k] = s; out[k] = all[k]; } } if (Object.keys(out).length) this.send({ t: 'shared', o: out }); },

  // ---------- Svět u hosta ----------
  readState(s) {
    this.heard = performance.now();
    if (!Array.isArray(s.p)) return;
    if (Math.abs(Game.time - s.t) > .5) Game.time = s.t;
    for (const [key, id, ...pose] of s.p) { const p = this.players.get(id); if (!p) continue; p.planet = key; this.readPose(p, pose); p.gear.drill = clamp(pose[7] | 0, 1, 3); p.gear.gun = clamp(pose[8] | 0, 1, 2); p.beam = pose[5] & 16 ? [pose[9], pose[10]] : null; }
    const w = Game.world, seen = new Set();
    for (const [key, id, kind, x, y, vx, vy, hp, dir, a, angry] of s.m) {
      if (key !== w.key || !MOB_KINDS[kind]) continue;
      seen.add(id);
      let m = w.mobs.find(q => q.id === id);
      if (!m) { m = Life.spawn(w, MOB_KINDS[kind], x, y); m.id = id; }
      if (hp < m.hp) m.fl = .12;
      Object.assign(m, { hp, dir, a, angry, vx, vy, to: { x, y, vx, vy } });
    }
    for (const m of w.mobs) if (!seen.has(m.id) && m.hp > 0) { if (m.hp < m.max * .5) Parts.burst(m.x, m.y, 20, [.6, 1, .7], 7); m.hp = 0; }
    w.mobs = w.mobs.filter(m => m.hp > 0);
  },
  glide(e, dt) { if (!e.to) return; e.to.x += e.to.vx * dt; e.to.y += e.to.vy * dt; const d = dx(e.x, e.to.x), k = Math.abs(d) > 7 || Math.abs(e.to.y - e.y) > 7 ? 1 : Math.min(1, dt * 13); e.x = wrap(e.x + d * k); e.y = lerp(e.y, e.to.y, k); e.vx = e.to.vx; e.vy = e.to.vy; },
  stepMirror(dt) {
    const w = Game.world;
    for (const m of w.mobs) { this.glide(m, dt); m.ph += dt; m.t += dt; m.fl -= dt; if (m.tail) { let [lx, ly] = [m.x, m.y]; for (const s of m.tail) { const a = dx(lx, s[0]), b = s[1] - ly, l = Math.hypot(a, b) || .01; if (l > .85) { s[0] = lx + a / l * .85; s[1] = ly + b / l * .85; } [lx, ly] = s; } } }
    Factory.stepBelts(w, dt);
    w.flow.length = 0; w.isFlowing.fill(0);
  },
  stepPlayers(dt) { for (const p of this.players.values()) { this.glide(p, dt); p.ph += p.vx * dt * 1.35 * p.dir; p.walk = lerp(p.walk, p.ground ? Math.min(1, Math.abs(p.vx) / 6) : 0, dt * 10); } },

  /** Schovanou kartu prohlížeč uspí, hostitele proto budí časovač v jiném vlákně. */
  awake() {
    if (this.worker) return;
    try { this.worker = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'], { type: 'text/javascript' }))); } catch { return; }
    let last = performance.now(), rest = 0;
    this.worker.onmessage = () => { const now = performance.now(), dt = Math.min(.5, (now - last) / 1000); last = now; if (!document.hidden || !Game.isRunning || Game.isFlying) { rest = 0; return; } rest += dt; try { while (rest >= 1 / 60) { rest -= 1 / 60; Game.step(1 / 60); } Save.step(); } catch (error) { rest = 0; console.warn(error); } };
  },
};

// ---------- Zprávy od hostů ----------
const FromGuest = {
  async hello({ v, name, key }, _, from) {
    const no = why => { Net.link.send(from, { t: 'no', why }); setTimeout(() => Net.link.drop(from), 1200); };
    if (Net.players.has(from)) return;
    if (v !== PROTOCOL) return no('version');
    if (typeof key !== 'string' || !/^h\w{4,60}$/.test(key) || Net.banned?.has(key)) return no('kicked');
    if (Net.players.size + 1 >= Net.link.maxPlayers) return no('full');
    while ([...Net.players.values()].some(p => p.key === key)) key += 'b';
    const p = Net.addPlayer(from, String(name || '').trim().slice(0, 18) || 'Hráč', COLORS.find(c => c !== COLORS[0] && ![...Net.players.values()].some(q => q.color === c)) || COLORS[1]), old = Net.guests[key];
    p.key = key; p.heard = performance.now() + 60000;
    if (old) Object.assign(p, structuredClone(old), { inv: cleanBag(old.inv) });
    const home = old && Game.worlds[old.planet] ? old.planet : Game.world.key;
    if (!old || home !== old.planet) { const h = [...Game.worlds[home].builds.values()].find(b => b.k === 'm_hab'); p.x = h ? h.x + 2.5 : 0; p.y = h ? h.y + 2.9 : Game.worlds[home].floorAt(0, 40); }
    Net.link.send(from, { t: 'hi', me: Save.packPlayer(p), quest: Game.quest, time: Game.time, won: Game.won, seed: Game.seed, color: p.color });
    Net.lastShared = {};
    await Net.sendWorld(p, home);
    Net.sendList(); Net.sendShared();
    Game.tell(`${p.name} se připojuje.`, 'good');
  },
  act({ n, a }, p) { if (!Object.hasOwn(Actions, n) || !a || typeof a !== 'object') return; const w = Game.worlds[p.planet]; if (w && !(p.dead > 0)) Actions[n](p, w, a); },
  chat({ s }, p) { if (performance.now() - (p.saidAt || 0) < 400) return; p.saidAt = performance.now(); Net.line(p.name, String(s).slice(0, 1500)); Net.send({ t: 'chat', s: String(s).slice(0, 1500), n: p.name }); },
};
// ---------- Zprávy od hostitele ----------
const FromHost = {
  no({ why }) { Net.refused?.(new Error(String(why))); },
  hi(m) { Net.role = 'client'; Game.isHost = false; Game.seed = m.seed; Game.time = m.time; Game.quest = m.quest; Game.won = m.won; Game.worlds = {}; Net.color = m.color; Game.player = Object.assign(newPlayer(), m.me, { inv: cleanBag(m.me.inv) }); Net.heard = performance.now() + 60000; },
  soon() { Net.early = []; },
  async world(m) {
    const early = Net.early;
    const w = await Net.unpack(m);
    Game.worlds = { [m.key]: w };
    const isFirst = !!Net.entered, { x, y } = Game.player;
    Game.enter(m.key, !isFirst);
    if (isFirst) { Object.assign(Game.player, { x, y }); cam.x = cam.ux = x; cam.y = y - 3; }
    Net.early = null;
    for (const q of early || []) FromHost[q.t](q);
    Net.heard = performance.now();
    Net.entered?.(); Net.entered = Net.refused = null;
    Net.arrived?.(); Net.arrived = null;
  },
  cells(m) { if (Net.early) return Net.early.push(m); const w = Game.world; if (m.w !== w.key) return; let i = 0; const { l } = m; for (let q = 0; q + 3 < l.length; q += 4) { i += l[q]; if (!(i >= 0 && i < W * H)) return; w.den[i] = l[q + 1]; w.mat[i] = l[q + 2] % TERRAIN.length; w.liq[i] = l[q + 3]; w.touch(i); } },
  builds(m) {
    if (Net.early) return Net.early.push(m);
    const w = Game.world;
    if (m.w !== w.key) return;
    for (const q of m.l) {
      if (!Object.hasOwn(MACHINES, q.k)) continue;
      if (q.items) q.items = q.items.filter(([k]) => Object.hasOwn(ITEMS, k)).map(([k, p]) => ({ k, p }));
      for (const s of ['in', 'out']) if (q[s]) q[s] = cleanBag(q[s]);
      const b = w.builds.get(q.id);
      if (b) { for (const k of ['recipe', 'now', 'only', 'to']) if (!(k in q)) delete b[k]; if (b.k === 'm_pole' !== (q.k === 'm_pole')) continue; Object.assign(b, q); } else { Save.restoreBuild(w, q); w.flora = w.flora.filter(f => !(Math.abs(dx(f.x, q.x + 1)) < 2.5 && Math.abs(f.y - q.y - 2) < 3)); }
      if (w.netDirty) Factory.connect(w);
    }
    if (UI.page === 'machine') UI.dirty = true;
  },
  gone(m) { if (Net.early) return Net.early.push(m); const w = Game.world, b = m.w === w.key && w.builds.get(m.id); if (b) { Factory.remove(w, b); Factory.connect(w); } },
  cut(m) { if (Net.early) return Net.early.push(m); if (m.w === Game.world.key) Game.world.flora = Game.world.flora.filter(f => Math.abs(f.x - m.x) > .02 || Math.abs(f.y - m.y) > .02); },
  thing(m) { if (Net.early) return Net.early.push(m); if (m.w === Game.world.key && Game.world.things[m.i]) Game.world.things[m.i].done = 1; },
  shots({ l }) { if (Net.early) return; for (const [x, y, vx, vy, g, own, dmg, life, c, ghost] of l) if ([x, y, vx, vy].every(Number.isFinite) && Array.isArray(c)) Game.world.shots.push({ x, y, vx, vy, g, own: own === 'm' ? 'm' : 'p', dmg, life: Math.min(life, 6), c: c.map(Number), ghost }); },
  bag({ inv, gear, q, c }) { const p = Game.player, old = p.inv; p.inv = cleanBag(inv); for (const k in p.inv) if (p.inv[k] > (old[k] || 0)) UI.pickup(k, p.inv[k] - (old[k] || 0)); for (const k in p.gear) if (gear[k] > p.gear[k]) UI.message(`Nová výstroj: ${ITEMS[k + gear[k]].name}`, 'good'); Object.assign(p.gear, gear); p.queue = q.filter(id => RECIPE[id]); p.credit = c; UI.dirty = true; },
  shared({ o }) { for (const k in o) if (['techs', 'current', 'points', 'free'].includes(k)) Research[k] = o[k]; else if (['catalog', 'built', 'visited', 'made'].includes(k)) Game[k] = o[k]; else if (k === 'logs') Game.logs = o[k].filter(i => LOGS[i]); UI.dirty = true; },
  list({ l }) { const me = Net.link.me?.() ?? Net.link.id, ids = new Set(l.map(q => q[0])); for (const id of [...Net.players.keys()]) if (!ids.has(id)) Net.players.delete(id); for (const [id, name, color] of l) if (id !== me && !Net.players.has(id)) Net.addPlayer(id, String(name).slice(0, 18), /^#[0-9a-f]{6}$/i.test(color) ? color : '#ffffff'); UI.dirty = true; },
  say({ s, k }) { UI.message(String(s).slice(0, 240), ['good', 'bad'].includes(k) ? k : ''); }, chat({ s, n }) { Net.line(String(n).slice(0, 18), s); }, log({ n }) { if (LOGS[n]) UI.log(LOGS[n]); },
  hurt({ d }) { Player.hurt(Game.player, +d || 0, 'zvířeti'); }, heal({ n }) { Game.player.hp = Math.min(100, Game.player.hp + (+n || 0)); }, stim() { Game.player.stim = 60; },
  fly({ to }) { if (PLANETS[to]) Game.fly(to); }, won() { Game.won = 1; UI.win(); }, bye() { Net.over('bye'); }, kick() { Net.over('kicked'); },
};

// ---------- Okno společné hry ----------
const NetUI = {
  problem: '', isBusy: false,
  WHY: {
    signin: 'Tahle stránka spojí jen přihlášené lidi, kterým ji její majitel sdílí jménem. Přes veřejný odkaz to nejde. Pusťte si hru všichni z balíčku, tam stačí kód.', nohost: 'Server s tímhle kódem neběží. Zkontroluj kód a jestli má hostitel hru otevřenou.', timeout: 'Spojení se nepovedlo navázat. Některá z vašich sítí ho možná blokuje.', signal: 'Nejde se dostat na internet. Zkus to za chvíli znovu.', nortc: 'Tenhle prohlížeč neumí přímé spojení. Zkus Chrome, Edge nebo Firefox.', version: 'Hostitel má jinou verzi hry.', full: 'Server je plný.', kicked: 'Hostitel tě odpojil.', bye: 'Hostitel hru ukončil. Tvoje postava zůstala uložená u něj.', lost: 'Spojení s hostitelem se ztratilo.',
    other: 'Tenhle kód patří k jinému druhu hry: kódy z claude.ai mají 6 znaků, kódy z balíčku 8. Musíte mít všichni stejnou.',
  },
  why(e) { return this.WHY[e?.message] || (e?.code === 'not_permitted' ? this.WHY.signin : this.WHY.timeout); },
  name() { let n = ''; try { n = localStorage.getItem('kovarna-jmeno') || ''; } catch { } return scrub(n).trim().slice(0, 18) || 'Mistr'; },
  html() {
    const bad = this.problem ? `<p class="warn">${esc(this.problem)}</p>` : '', claude = !!window.claude?.use;
    if (Net.isOn) return `${bad}<div class="line"><span>Kód: <b class="code">${esc(Net.code.toUpperCase())}</b></span><button data-a="copy">Kopírovat</button></div>${claude && !Net.isClient ? '<p class="note">Připojí se jen přihlášení lidé, kterým jsi stránku sdílel jménem. Pro ostatní hrajte všichni z balíčku.</p>' : ''}<h5>Hráči</h5>${[[null, Net.name, 'ty'], ...[...Net.players.values()].map(p => [p.id, p.name, p.id === 'host' ? 'hostitel' : PLANETS[p.planet]?.name || ''])].map(([id, n, t]) => `<div class="line"><span><b>${esc(n)}</b> <small>${t}</small></span>${id && !Net.isClient ? `<button data-a="kick:${esc(id)}">Odpojit</button>` : ''}</div>`).join('')}<p class="q">Enter otevře chat. Výzkum máte společný, batoh má každý svůj.</p><div class="row"><button data-a="close">Zpět do hry</button></div>`;
    return `${bad}<label class="line"><span>Tvoje jméno</span><input id="nick" type="text" maxlength="18" value="${esc(this.name())}"></label>
      <h5>Založit server</h5>${Game.isRunning ? `<p class="q">Otevřeš tuhle hru ostatním. Porty ani veřejnou IP adresu nepotřebuješ.</p><button data-a="hostgame" ${this.isBusy ? 'disabled' : ''}>${this.isBusy ? 'Otevírám' : 'Otevřít hru ostatním'}</button>` : '<p class="q">Nejdřív spusť svou hru, pak ji tady otevřeš z pauzy (Esc).</p>'}
      ${Game.isRunning ? '' : `<h5>Připojit se</h5><div class="line"><input id="code" type="text" maxlength="12" placeholder="Kód serveru" autocomplete="off" aria-label="Kód serveru"><button class="main" data-a="joingame">Připojit</button></div>${claude ? `<div id="servers">${this.servers()}</div>` : ''}`}`;
  },
  servers() { if (this.lobby === null) return `<p class="q">${this.WHY.signin}</p>`; const l = (this.lobby?.peers() || []).map(p => scrub(p.presence.srv)).filter(s => s && /^[a-z0-9]{4,12}$/.test(s.c)); return l.map(s => `<div class="line"><span><b>${esc(String(s.n).slice(0, 18))}</b> <small>${+s.p || 1} hráčů</small></span><button data-a="joingame:${s.c}">Připojit</button></div>`).join('') || '<p class="q">Na téhle stránce teď nikdo hru otevřenou nemá.</p>'; },
  async watch() { if (!window.claude?.use) return; this.lobby = await RoomLink.room(); if (this.lobby && !this.isWatching) { this.isWatching = true; this.lobby.onPeers(() => { if ($('servers')) $('servers').innerHTML = this.servers(); }, () => { }); } if ($('servers')) $('servers').innerHTML = this.servers(); },
  async announce() { if (!(Net.link instanceof RoomLink) || Net.isClient) return; (await RoomLink.room())?.presence({ srv: { c: Net.code, n: Net.name, p: Net.players.size + 1 } }).catch(() => { }); },
  keepName() { const v = $('nick')?.value; if (v !== undefined) try { localStorage.setItem('kovarna-jmeno', v.trim().slice(0, 18)); } catch { } },
  openChat() { UI.isTyping = true; Game.keys = {}; $('chat').hidden = false; $('chat').value = ''; $('chat').focus(); }, closeChat() { UI.isTyping = false; $('chat').hidden = true; $('chat').blur(); },
  clicks: {
    async hostgame() { NetUI.keepName(); if (NetUI.isBusy) return; NetUI.isBusy = true; NetUI.problem = ''; try { await Net.host(true); } catch (error) { console.warn(error); NetUI.problem = NetUI.why(error); Net.link = null; } NetUI.isBusy = false; if (UI.page === 'net') UI.render(); },
    joingame(value) {
      NetUI.keepName();
      const code = String(value || $('code')?.value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if (code.length < 4) { NetUI.problem = 'Napiš kód od hostitele.'; return; }
      if (code.length !== Net.codeLength()) { NetUI.problem = NetUI.WHY.other; return; }
      NetUI.problem = ''; UI.page = null; $('win').hidden = true;
      Main.begin(async () => { Main.say('Připojuju se k hostiteli'); try { await Net.join(code); } catch (error) { Net.over(Object.hasOwn(NetUI.WHY, error.message) ? error.message : error.code === 'not_permitted' ? 'signin' : 'timeout'); await new Promise(() => { }); } });
    },
    async copy() { try { await navigator.clipboard.writeText(Net.code.toUpperCase()); UI.message('Kód zkopírován', 'good'); } catch { UI.message('Kód opiš ručně'); } },
    kick(id) { const p = Net.players.get(id); if (!p) return; (Net.banned ||= new Set()).add(p.key); Net.toPlayer(p, { t: 'kick' }); setTimeout(() => Net.link.drop(id), 300); },
  },
  notice() { let r = null; try { r = sessionStorage.getItem('kovarna-zprava'); sessionStorage.removeItem('kovarna-zprava'); } catch { } if (r && this.WHY[r]) { this.problem = this.WHY[r]; $('title').hidden = true; UI.open('net'); this.watch(); } },
};
