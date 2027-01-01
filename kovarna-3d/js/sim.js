'use strict';
/** Pravidla hry: pohyb průzkumníka, vrtání, batoh. Nic tu nesahá na obrazovku. */
const put = (bag, k, n = 1) => { bag[k] = (bag[k] || 0) + n; if (bag[k] <= 0) delete bag[k]; };
const newPlayer = () => ({ x: 0, y: 60, z: 0, vx: 0, vy: 0, vz: 0, yaw: -2.1, pitch: .05, hp: 100, jet: 1, ground: false, inv: {}, credits: 500, walked: 0, ph: 0, tool: 1 });
const EYE = 1.72;

/** Pevné stavby. Kupole má skutečný obrys: na střeše se stojí, ze strmé části se sklouzne, bokem se neprojde. */
const Solid = {
  DOME: [[0, 7.1], [1.2, 7], [3.4, 6.3], [5.1, 4.9], [6, 3], [6.2, .5], [6.2, 0]],
  top(r) { const q = this.DOME; for (let i = 1; i < q.length; i++) if (r <= q[i][0]) { const [a, b] = [q[i - 1], q[i]]; return lerp(a[1], b[1], (r - a[0]) / (b[0] - a[0] || 1)); } return 0; },
  wide(y) { const q = this.DOME; for (let i = 1; i < q.length; i++) if (y >= q[i][1]) { const [a, b] = [q[i - 1], q[i]]; return lerp(a[0], b[0], (a[1] - y) / (a[1] - b[1] || 1)); } return 6.2; },
  /** Sloupy a bedny na plošině: x, z, poloměr, výška */
  PARTS: [[7, 3.5, 1.75, 3.35], [3.5, 7, 1.75, 3.35], [-9, 5, 1.25, 2], [-7.6, 6.4, 1, 1.6], [-9.2, 6.9, .9, 1.4], ...Array.from({ length: 6 }, (_, i) => [Math.cos(i / 6 * TAU + .5) * 12, Math.sin(i / 6 * TAU + .5) * 12, .2, 2.6])],
  EXTRA: [[], [[7.5, -6.5, 1.9, 15]], [[6.5, -6, 3.4, 4.2], [-6.5, -9.3, 1.3, 3]]],
  /** Válec: shora podlaha, z boku stěna. @returns výška podlahy */
  post(p, x, z, r, y0, y1, pad = .36) { const a = p.x - x, b = p.z - z, d = Math.hypot(a, b); if (d > r + pad) return -1e9; if (p.y >= y1 - .5) return d < r + .15 ? y1 : -1e9; if (p.y + 1.7 < y0) return -1e9; const k = (r + pad) / (d || .01); p.x = x + (d ? a : .01) * k; p.z = z + b * k; const q = (p.vx * a + p.vz * b) / (d * d || 1); if (q < 0) { p.vx -= q * a; p.vz -= q * b; } return -1e9; },
  /** Vytlačí postavu ze všeho pevného. @returns výška podlahy stavby pod ní */
  resolve(w, p, st, sd) {
    let deck = -1e9;
    for (const o of w.near(p.x, p.z, 3.5)) { if (!SOLID[o.model]) continue; const y = o.y + w.edit(o.x, o.z), isStone = STONES[o.model] || o.model === 'ore'; deck = Math.max(deck, this.post(p, o.x, o.z, SOLID[o.model] * o.s * (isStone ? .95 : 1), y, y + (isStone ? (o.model === 'spire' ? 4 : .95) * o.h : TALL[o.model] * o.h * (o.model === 'shroom' ? .98 : .9)), .3)); }
    if (sd < 17 && p.y > st.y - 2) {
      if (sd < 13 && p.y > st.y - .8) deck = Math.max(deck, st.y + .6);
      const c = Math.cos(st.yaw), s = Math.sin(st.yaw), y = st.y + .6; for (const [x, z, r, h] of [...this.PARTS, ...this.EXTRA[st.kind]]) deck = Math.max(deck, this.post(p, st.x + c * x + s * z, st.z - s * x + c * z, r, y, y + h, .3));
      const a = p.x - st.dome[0], b = p.z - st.dome[1], d = Math.hypot(a, b) || .01; if (d < 6.55) { const roof = y + this.top(Math.min(d, 6.2)); if (d < 6.2 && p.y >= roof - .9) { deck = Math.max(deck, roof); if (d > 3.9 && p.y < roof + .1) { p.vx += a / d * .45; p.vz += b / d * .45; } } else if (p.y < roof) { const r = this.wide(clamp(p.y - y, 0, 7)) + .36; if (d < r) { p.x = st.dome[0] + a / d * r; p.z = st.dome[1] + b / d * r; const q = (p.vx * a + p.vz * b) / d; if (q < 0) { p.vx -= q * a / d; p.vz -= q * b / d; } } } }
    }
    for (const q of Wreck.near(w, p)) if (Math.abs(q.x - p.x) < 6 && Math.abs(q.z - p.z) < 6) deck = Math.max(deck, this.post(p, q.x, q.z, 1.9, q.y, q.y + 2, .3));
    return w.p.isIsland ? Math.max(deck, Home.collide(p)) : w.p.isTown ? Math.max(deck, Town.collide(p)) : deck;
  },
};

const Player = {
  /** S kamerou za zády běží hrdina rovnou, Shift je sprint. Na ostrově pohledem z očí zůstává klidná chůze. @param k {f, b, l, r, jump, run, down} */
  step(p, w, dt, k) {
    const wet = p.y + .9 < w.p.sea && w.height(p.x, p.z) < w.p.sea + .3, isCave = w.isDug(p.x, p.z, 1.6), f = (k.f ? 1 : 0) - (k.b ? 1 : 0), s = (k.r ? 1 : 0) - (k.l ? 1 : 0), l = Math.hypot(f, s) || 1, isHero = Hero.isOn && Hero.cam > .7, M = Mounty.sedi, speed = (wet ? isHero ? 4.2 : 3.5 : M ? 1 : Beh.rychlost(p, k, dt, isHero, f, s)) * (1 + up('legs') * .04 + Skill.get('go')) * (p.ride && !wet && !isCave ? 2 + up('hover') * .45 : 1), sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
    const wx = (-sy * f + cy * s) / l * speed, wz = (-cy * f - sy * s) / l * speed, grip = p.ground ? f || s ? isHero ? 40 : 36 : 30 : wet ? isHero ? 18 : 12 : isHero ? 24 : 15;
    if (M) Mounty.krok(p, w, dt, k); else { p.vx = approach(p.vx, wx, grip * dt); p.vz = approach(p.vz, wz, grip * dt); }
    if (!M && k.jump && !p.held && p.ground) { p.vy = 6.4 * Math.sqrt(w.p.g); p.ground = false; Sound.play('jump'); Game.made.jump = (Game.made.jump || 0) + 1; }
    // trysky jednou chytí a hoří, dokud hráč drží mezerník a má palivo. Tah se k rychlosti stoupání blíží plynule.
    if (M || !k.jump || p.ground || p.jet <= 0) p.isJet = false; else if (!p.held && !(isHero && p.vy > 3.4) || p.vy < 3.4) p.isJet = true;
    p.held = k.jump; p.thrust = approach(p.thrust || 0, p.isJet ? 1 : 0, dt * 7);
    if (p.isJet) { p.vy += (15.5 * w.p.g + clamp((7.5 - p.vy) * 4, -12, 20)) * p.thrust * dt; p.jet = Math.max(0, p.jet - dt / (2.6 * [1, 1, 1.5, 2.5][gear('jet')] * (1 + up('jet') * .2 + Skins.perk('jet') / 100))); Game.made.jet = (Game.made.jet || 0) + dt; }
    if (!Mounty.leti) p.vy -= (wet ? 3 : 15.5 * w.p.g) * dt; if (wet && !Mounty.leti) { p.vy *= 1 - 2.2 * dt; if (k.jump) p.vy += 14 * dt; if (k.down) p.vy -= 12 * dt; }
    p.vy = Math.max(p.vy, -42);
    const x0 = p.x, z0 = p.z, h0 = w.height(x0, z0); if (!isCave) { p.x += p.vx * dt; p.z += p.vz * dt; }
    let h = w.height(p.x, p.z); const run = Math.hypot(p.x - x0, p.z - z0);
    if (!isCave && p.y < h + .05 && run > 0 && h - Math.max(h0, p.y) > run * 1.5 + .02) { const n = w.normal(p.x, p.z), q = Math.hypot(n[0], n[2]) || 1, into = (p.vx * n[0] + p.vz * n[2]) / q; if (into < 0) { p.vx -= into * n[0] / q; p.vz -= into * n[2] / q; } p.x = x0 + p.vx * dt; p.z = z0 + p.vz * dt; h = w.height(p.x, p.z); if (h - p.y > .6) { p.x = x0; p.z = z0; h = h0; } } // strmá stěna nepustí, ale dá se podél ní klouzat
    const yWas = p.y, st = w.stationNear(p.x, p.z), sd = Math.hypot(p.x - st.x, p.z - st.z);
    const deck = Solid.resolve(w, p, st, sd); h = Math.max(w.height(p.x, p.z), deck);
    if (!isCave) p.y += p.vy * dt;
    const was = p.ground, fall = p.vy; p.ground = false;
    if (isCave) { // v rozkopané zemi se postava odtlačuje od stěn, podlahy i stropu
      const n = Math.ceil(Math.hypot(p.vx, p.vy, p.vz) * dt / .2) || 1, at = [p.x, p.y, p.z], isStill = was && !f && !s && !k.jump && Math.hypot(p.vx, p.vz) < .05; let floor = null;
      for (let i = 0; i < n; i++) { p.x += p.vx * dt / n; p.y += p.vy * dt / n; p.z += p.vz * dt / n; floor = w.push(p) || floor; }
      if (!floor && was && p.vy <= 0 && !p.isJet && !wet) { const y = p.y; p.y -= .3; floor = w.push(p); if (!floor) p.y = y; }
      if (floor) { p.ground = true; if (p.vy < 0) p.vy = 0; if (isStill) [p.x, p.y, p.z] = at; if (!was && fall < -22) this.hurt(p, (-fall - 21) * 5); if (!was && fall < -4) Sound.play('land'); p.jet = Math.min(1, p.jet + dt * .9); } else p.jet = Math.min(1, p.jet + dt * .05);
      if (p.y < deck && Math.max(yWas, p.y) > deck - 1.1) { p.y = deck; p.ground = true; if (p.vy < 0) p.vy = 0; }
    } else if (p.y <= h || (was && p.vy <= 0 && p.y - h < .45 && !wet)) { p.y = h; p.ground = true; if (p.vy < 0) p.vy = 0; if (!was && fall < Mounty.padMez()) this.hurt(p, (-fall - 21) * 5); if (!was && fall < -4) Sound.play('land'); }
    if (isCave) { /* vyřešeno výš */ } else if (p.ground) { const n = w.normal(p.x, p.z); if (n[1] < .62 && deck < p.y - .1) { p.vx += n[0] * 26 * dt; p.vz += n[2] * 26 * dt; } p.jet = Math.min(1, p.jet + dt * .9); } else p.jet = Math.min(1, p.jet + dt * .05);
    const v = Math.hypot(p.vx, p.vz), step = Math.floor(p.ph / Math.PI); p.walked += v * dt; if (p.ground) { p.ph += v * dt * 1.9; if (Math.floor(p.ph / Math.PI) !== step && !M) Sound.play('step'); }
    p.bob = lerp(p.bob || 0, p.ground ? Math.min(1, v / 6) : 0, dt * 8);
    const danger = w.p.lava && p.y < w.p.sea + .15 ? 40 : w.p.need > gear('suit') && Veci.dech < Game.time ? 5 : 0; if (danger) { p.hp -= danger * dt; if (p.hp <= 0 || Game.time - (p.warned ?? -9) > 7) { p.warned = Game.time; Gfx.hurt = 1; Sound.play('hurt'); if (p.hp <= 0) this.hurt(p, 0); if (danger < 9) UI.message(`Tady ti nestačí skafandr. Potřebuješ ${ITEMS['suit' + w.p.need].name.toLowerCase()}.`, 'bad'); } }
    if (!danger && (!p.hurtAt || Game.time - p.hurtAt > 6)) p.hp = Math.min(100, p.hp + dt * 4);
  },
  hurt(p, n) { if (Game.world.p.isTown) return; p.hp -= n * (1 - up('suit') * .1); p.hurtAt = Game.time; Gfx.hurt = 1; Sound.play('hurt'); if (p.hp <= 0 && !(Hero.isOn && isFight(Game.world))) { const w = Game.world, s = w.p.isLone ? { x: -9, z: 6, y: w.height(0, 6) } : w.stationNear(p.x, p.z); Object.assign(p, { hp: 100, x: s.x + 9, z: s.z, y: s.y + 1, vx: 0, vy: 0, vz: 0 }); UI.message(w.p.isLone ? 'Ztratil jsi vědomí. Probudil ses uprostřed ostrova.' : 'Ztratil jsi vědomí. Probudil ses u nejbližší stanice.', 'bad'); } },
  eye: p => [p.x, p.y + EYE + (Mounty.sedi ? 0 : Math.abs(Math.sin(p.ph)) * .055 * (p.bob || 0)), p.z],
  dir: p => { const c = Math.cos(p.pitch); return [-Math.sin(p.yaw) * c, Math.sin(p.pitch), -Math.cos(p.yaw) * c]; },
};
/** Překážky: poloměr kmene a výška v násobku velikosti. */
const SOLID = { spire: .75, gem: .7, tree: .42, shroom: .42, palm: .32, rock: .85, ore: .85 }, TALL = { spire: 2.6, gem: .8, tree: 7, shroom: 7, palm: 7.6, rock: 1, ore: 1.1, bush: 1 };
const NAMES = { spire: 'Skalní jehla', gem: 'Krystal', tree: 'Mechový strom', shroom: 'Lucernovka', palm: 'Spirálová palma', bush: 'Korálkový keř', rock: 'Kámen', ore: 'Rudná žíla' };
/** Kolik kusů dá jedna věc. Roste s výškou, vzácné rudy dávají míň. */
const yieldOf = o => Math.max(1, Math.round((o.model === 'ore' ? o.s * 14 * (rarity(o.item)?.[2] || 1) : TALL[o.model] * o.h * ({ rock: 5, bush: 3, spire: 5, gem: 9 }[o.model] || 1.7)) * bonus())), bonus = () => 1 + Skill.get('mine') + up('luck') * .1 + Skins.perk('tool') / 100;

const Mining = {
  get REACH() { return 22 + up('reach') * 3; },
  /** Zásah elipsoidu: střed c, poloosy r. @returns vzdálenost, 0 zevnitř, −1 mimo */
  ball(eye, d, c, r) { const o = [0, 1, 2].map(i => (eye[i] - c[i]) / r[i]), v = [0, 1, 2].map(i => d[i] / r[i]), a = V.dot(v, v), b = V.dot(o, v), e = V.dot(o, o) - 1; if (e < 0) return 0; const q = b * b - a * e; return q < 0 || b > 0 ? -1 : (-b - Math.sqrt(q)) / a; },
  /** Kam paprsek zasáhne věc. Kámen a ruda jsou elipsoid, takže jdou trefit i shora a zblízka. */
  touch(w, o, eye, d) {
    const y0 = o.y + w.edit(o.x, o.z) - .06 * o.s;
    if (o.model === 'ore' || o.model === 'rock') return this.ball(eye, d, [o.x, y0 + .4 * o.h, o.z], [1.15 * o.s, 1.05 * o.h, 1.12 * o.s]);
    if (o.model === 'spire') return this.ball(eye, d, [o.x, y0 + 2 * o.h, o.z], [.85 * o.s, 2.3 * o.h, .85 * o.s]); if (o.model === 'gem') return this.ball(eye, d, [o.x, y0 + .6 * o.h, o.z], [.85 * o.s, .95 * o.h, .85 * o.s]);
    if (o.model === 'bush') return this.ball(eye, d, [o.x, y0 + .5 * o.h, o.z], [.95 * o.s, .8 * o.h, .95 * o.s]);
    const tall = TALL[o.model] * o.h, crown = o.model === 'tree' ? 1.9 : 2.4, hits = [this.ball(eye, d, [o.x, y0 + tall * .83, o.z], [crown * o.s, tall * .17, crown * o.s])];
    const a = d[0] * d[0] + d[2] * d[2], x = eye[0] - o.x, z = eye[2] - o.z, b = x * d[0] + z * d[2], r = .55 * o.s, q = b * b - a * (x * x + z * z - r * r), t = q > 0 && a > 1e-6 ? (-b - Math.sqrt(q)) / a : -1, y = eye[1] + d[1] * t; hits.push(t > 0 && y > y0 - .3 && y < y0 + tall ? t : -1);
    return hits.filter(v => v >= 0).sort((m, n) => m - n)[0] ?? -1;
  },
  /** Co je před očima: {kind, d, p, o} */
  aim(w, eye, d, far = this.REACH) {
    let best = null, top = far; const close = [...w.near(eye[0] + d[0] * 9, eye[2] + d[2] * 9, 20)];
    for (const o of close) { const t = this.touch(w, o, eye, d); if (t >= 0 && t < top) { top = t; best = { kind: 'thing', o, d: t }; } }
    const wall = w.p.isIsland ? Home.ray(eye, d, top) : null; if (wall) { top = wall.d; best = { kind: 'piece', d: top }; } // stavbou paprsek neprojde
    const t = w.ray(eye, d, top); if (t >= 0) best = { kind: 'ground', d: t, p: [0, 1, 2].map(i => eye[i] + d[i] * t) };
    if (best?.kind === 'ground') { const [x, , z] = best.p, o = close.filter(q => q.model === 'ore').map(q => [Math.hypot(q.x - x, q.z - z) - q.s * 1.7, q]).sort((a, b) => a[0] - b[0])[0]; if (o && o[0] < 0 && Math.abs(o[1].y - best.p[1]) < 2.5) best = { kind: 'thing', o: o[1], d: best.d }; } // u rudy se nekope zem, vrták si vezme rudu
    if (best) { best.p = [0, 1, 2].map(i => eye[i] + d[i] * best.d); best.dir = d; }
    return best;
  },
  canDig(w, c, r) { if (!w.p.isIsland && !this.anywhere) return false; if (w.p.isIsland && c[1] + r > BASE - 3.2 && [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => Home.covers(c[0] + a, c[2] + b))) { if (!this.saidHome) { this.saidHome = 1; setTimeout(() => { this.saidHome = 0; }, 6000); UI.message('Přímo pod stavbou držíš základy. Kopat jde vedle, nebo aspoň tři metry pod ní.', 'bad'); } return false; } const s = w.stationNear(c[0], c[2]), ok = Math.hypot(c[0] - s.x, c[2] - s.z) > 16 + r; if (!ok && !this.said) { this.said = 1; UI.message('Půda těsně u stanice je chráněná, kousek dál můžeš kopat kamkoli.', 'bad'); } return ok; },
  /** Přidá zeminu z batohu. */
  fill(w, p, hit, dt) {
    if (!hit || hit.kind !== 'ground') return false;
    this.t = (this.t || 0) + dt; if (this.t < .2) return true; this.t = 0;
    const r = brushOf(p), c = [0, 1, 2].map(i => hit.p[i] - hit.dir[i] * r * .25), k = ['rubble', 'clay', 'sand'].find(q => p.inv[q] > 0); if (!this.canDig(w, c, r) || Math.hypot(c[0] - p.x, c[1] - p.y - .9, c[2] - p.z) < r + 1.1) return false;
    if (!k) { if (!this.poor) { this.poor = 1; setTimeout(() => { this.poor = 0; }, 4000); UI.message('Na přidávání zeminy potřebuješ kamení, jíl nebo písek.', 'bad'); } return false; }
    const { n } = w.carve(c, r, -1); Game.made.fill = (Game.made.fill || 0) + n; if (n) put(p.inv, k, -Math.min(p.inv[k], Math.ceil(n / 5))); return true;
  },
  /** Tvrdé rudy chtějí lepší vrták. */
  canCut(k) { const n = HARD[k] || 1; if (gear('drill') >= n) return true; if (!this.saidHard) { this.saidHard = 1; setTimeout(() => { this.saidHard = 0; }, 5000); UI.message(`${nameOf(k)} je moc tvrdá. Vyrob v dílně ${ITEMS['drill' + n].name.toLowerCase()}.`, 'bad'); } return false; },
  /** Vrtání paprskem. @returns jestli se něco děje */
  drill(w, p, hit, dt) {
    if (!hit) return false; if (hit.kind === 'piece') return true;
    if (hit.kind === 'thing') {
      const o = hit.o; if (!this.canCut(o.item)) return false; o.hp = (o.hp ?? (o.model === 'ore' ? 1.5 : .5) * o.s + .25) - dt * .9 * (1 + Skins.perk('beam') / 100); o.shake = 1;
      if (o.hp <= 0) { w.gone.set(o.cell + ':' + o.i, Game.time); Game.give(o.item, yieldOf(o)); if (o.item === 'biomass' && chance(.25)) Game.give('spore', 1); Parts.burst([o.x, o.y + Math.min(3, TALL[o.model] * o.h * .5), o.z], 30, o.tint, 5); Sound.play('break'); Game.made.cut = (Game.made.cut || 0) + 1; }
      return true;
    }
    this.t = (this.t || 0) + dt; const r = brushOf(p); if (this.t < (.26 - up('beam') * .03) / (1 + Skins.perk('beam') / 100) + clamp((w.height(hit.p[0], hit.p[2]) - hit.p[1]) * .002, 0, .14)) return true; this.t = 0;
    const c = [0, 1, 2].map(i => hit.p[i] - hit.dir[i] * r * .42); if (!this.canDig(w, c, r)) return true;
    const deep = w.height(c[0], c[2]) - c[1], { n, got } = w.carve(c, r, 1);
    if (Math.abs(hit.dir[1]) < .45 && hit.d < 5 && r < 1.9) { const low = w.carve([c[0], p.y + 1.06, c[2]], 1.12, 1); for (const m in low.got) got[m] = (got[m] || 0) + low.got[m]; } // tunel před sebou je hned na výšku postavy
    for (const m in got) { const k = m === 'soil' ? pick(['clay', 'sand']) : m === 'rock' ? 'rubble' : m, q = got[m] * (ITEMS[m] ? .8 : .22) * bonus(), full = Math.floor(q) + (chance(q % 1) ? 1 : 0); if (full && gear('drill') >= (HARD[k] || 1)) Game.give(k, full); }
    if (n) { Parts.burst(hit.p, 5, deep < 2.5 ? w.look.soil : w.look.rock[0], 3); Game.made.dug = (Game.made.dug || 0) + n; }
    for (const o of w.near(c[0], c[2], r + 1)) if (Math.hypot(o.x - c[0], o.z - c[2]) < r + .3 && w.den(o.x, o.y - .5, o.z) <= 0) { w.gone.set(o.cell + ':' + o.i, Game.time); Game.give(o.item, yieldOf(o)); } // co ztratí půdu pod kořeny, spadne
    return true;
  },
};

const Parts = {
  list: [],
  burst(p, n, c, v) { for (let i = 0; i < n && this.list.length < 500; i++) this.list.push({ p: [p[0], p[1], p[2]], v: [rnd(-v, v), rnd(0, v * 1.3), rnd(-v, v)], c, t: 0, l: rnd(.4, .9), s: rnd(.05, .14), g: 9 }); },
  add(p, v, c, s, l, g = 0) { if (this.list.length < 500) this.list.push({ p, v, c, t: 0, l, s, g }); },
  step(dt) { for (const q of this.list) { q.t += dt; q.v[1] -= q.g * dt; for (let i = 0; i < 3; i++) q.p[i] += q.v[i] * dt; } this.list = this.list.filter(q => q.t < q.l); },
  draw() { for (const q of this.list) Gfx.spark(q.p, q.s * 1.8, q.c, (1 - q.t / q.l) * 1.6); },
};