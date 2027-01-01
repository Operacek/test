'use strict';
/** Průzkumník, tvorové, střely a částice. Pohyb se řídí hladkým polem terénu, ne kostkami. */

const Parts = {
  list: [],
  add(x, y, vx, vy, c, size = .15, life = .6, g = 12, kind = 0) { if (this.list.length < 500) this.list.push({ x, y, vx, vy, c, size, life, max: life, g, kind }); },
  burst(x, y, n, c, speed = 5, size = .15, life = .6, g = 12) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(.2, 1) * speed; this.add(x, y, Math.cos(a) * v, Math.sin(a) * v, c, size * rnd(.6, 1.3), life * rnd(.6, 1.2), g); } },
  smoke(x, y, c = [.5, .5, .55]) { this.add(x, y, rnd(-.4, .4), rnd(-2, -1), c, rnd(.5, .9), rnd(1.4, 2.4), -.6, 3); },
  step(dt) { for (const p of this.list) { p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; } this.list = this.list.filter(p => p.life > 0); },
  draw() { for (const p of this.list) { const k = p.life / p.max; if (p.kind === 3) Gfx.fx(p.x, p.y, p.size * (2 - k), p.size * (2 - k), p.c, .32 * k, 3, p.size, 1); else Gfx.fx(p.x, p.y, p.size * 1.6, p.size * 1.6, p.c, k * 1.4); } },
};

/** Posune těleso z kruhů {x, y, r} ven z terénu. @returns směr podlahy, nebo null ve vzduchu */
function collide(world, body, circles) {
  let floor = null;
  for (let turn = 0; turn < 3; turn++) {
    let isFree = true;
    for (const [ox, oy, r] of circles) {
      const x = body.x + ox, y = body.y + oy;
      for (let q = 0; q < 8; q++) {
        const a = q / 8 * TAU, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r, d = world.field(px, py);
        if (d <= .5) continue;
        const [nx, ny] = world.normal(px, py), push = Math.min(.3, (d - .5) * 1.5 + .008);
        body.x += nx * push; body.y += ny * push;
        const v = body.vx * nx + body.vy * ny;
        if (v < 0) { body.vx -= v * nx; body.vy -= v * ny; }
        if (ny < -.5 && (!floor || ny < floor[1])) floor = [nx, ny];
        isFree = false;
      }
    }
    if (isFree) break;
  }
  return floor;
}

const BODY = [[0, -.5, .5], [0, -1.5, .5], [0, -2.5, .48]]; // chodidla jsou v y
const SUIT_AIR = [0, 70, 220, 320, 600], JET = [0, 1.1, 2.2, 6], DRILLS = [0, { r: 1.25, power: 620 }, { r: 1.6, power: 1150 }, { r: 2.1, power: 2300 }];

const newPlayer = () => ({ x: 0, y: 90, vx: 0, vy: 0, dir: 1, hp: 100, air: 70, jet: 1, tool: 1, inv: { medkit: 2 }, gear: { drill: 1, gun: 1, jet: 1, suit: 1 }, hot: ['m_furnace', 'm_belt', 'm_pole', 'm_drill', 'm_chest', 'medkit'], walked: 0, ph: 0, walk: 0, aim: 0, mx: 0, my: 0, safe: 0, stim: 0, dead: 0 });

const Player = {
  /** Krok vlastní postavy podle stisknutých kláves. */
  step(p, world, dt, keys) {
    if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) this.revive(p, world); return; }
    const isStanding = !!p.ground, x0 = p.x, y0 = p.y;
    const { g } = world.planet, mid = p.y - 1.5, wet = world.isLiquid(p.x, mid), boost = p.stim > 0 ? 1.35 : 1;
    p.stim = Math.max(0, p.stim - dt); p.safe = Math.max(0, p.safe - dt);
    const want = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), speed = (wet ? 5 : 8.4) * boost;
    p.vx = approach(p.vx, want * speed, (p.ground ? 60 : 26) * dt);
    if (keys.jump && !p.jumped && (p.ground || wet)) { p.vy = -11.5 * Math.sqrt(Math.max(.55, g)); p.ground = null; Sound.play('jump'); }
    p.jumped = keys.jump;
    // trysky: palivo se na zemi rychle doplní
    p.isJet = keys.jump && !p.ground && p.jet > 0 && p.vy > -10.5;
    if (p.isJet) {
      p.vy = Math.max(p.vy - 46 * dt * Math.max(.75, g), -10.5);
      p.jet = Math.max(0, p.jet - dt / JET[p.gear.jet]);
      if (chance(.7)) Parts.add(p.x - p.dir * .55, p.y - 1.2, rnd(-1, 1) - p.vx * .1, rnd(6, 10), [1, .6, .25], .2, .3, 0);
    } else if (p.ground) p.jet = Math.min(1, p.jet + dt * 1.6); else p.jet = Math.min(1, p.jet + dt * .12);
    p.vy += (wet ? 9 : 27) * g * dt;
    if (wet) { p.vy *= .96; if (keys.jump) p.vy -= 30 * dt; if (keys.down) p.vy += 20 * dt; }
    p.vy = clamp(p.vy, -26, wet ? 5 : 30);
    const fall = p.vy, wasUp = !p.ground, n = Math.ceil(Math.max(Math.abs(p.vx), Math.abs(p.vy)) * dt / .22) || 1;
    let floor = null;
    for (let i = 0; i < n; i++) { p.x += p.vx * dt / n; p.y += p.vy * dt / n; floor = collide(world, p, BODY) || floor; }
    if (!floor && p.vy >= 0 && !wasUp && world.field(p.x, p.y + .35) > .5) { p.y += .12; floor = collide(world, p, BODY) || [0, -1]; } // drží se svahu dolů
    // Boty drží: kdo stojí a nic nedělá, zůstane přesně na místě. Po zastavení dojede jen kousek. Ze srázu se pořád sjede.
    if (floor && !want && !keys.jump && floor[1] < -.55) {
      if (isStanding && Math.abs(p.slide ?? 9) < .6) { p.x = x0; p.y = y0; p.vx = p.vy = 0; p.slide = 0; }
      else { p.slide = (p.slide ?? p.vx) * .55; p.vx = p.slide; p.vy = Math.max(0, p.vy); }
    } else p.slide = want || !floor ? p.vx : 9;
    p.ground = floor;
    if (floor && wasUp && fall > 21) this.hurt(p, (fall - 20) * 6, 'pádu');
    p.x = wrap(p.x);
    if (p.y > H - 5) { p.y = 40; p.vy = 0; }
    if (floor && wasUp && fall > 7) { Sound.play('land'); for (let i = 0; i < 8; i++) Parts.add(p.x + rnd(-.5, .5), p.y - .1, rnd(-3, 3), rnd(-2, -.4), [.75, .66, .55], rnd(.12, .25), .5, 3, 3); }
    const stride = Math.floor(p.ph / Math.PI);
    p.walked += Math.abs(p.vx) * dt * .5;
    p.ph += p.vx * dt * 1.35 * p.dir;
    p.walk = lerp(p.walk, p.ground ? Math.min(1, Math.abs(p.vx) / 6) : 0, dt * 10);
    if (p.ground && p.walk > .5 && Math.floor(p.ph / Math.PI) !== stride) Sound.play('step');
    if (p.hp < 30) Gfx.hurt = Math.max(Gfx.hurt, .3 + Math.sin(Game.time * 6) * .15); // málo zdraví: okraj obrazu tepe
    p.dir = dx(p.x, p.mx) >= 0 ? 1 : -1;
    p.aim = Math.atan2(-(p.my - (p.y - 1.9)), Math.abs(dx(p.x, p.mx)));
    this.survive(p, world, dt, wet);
    world.reveal(p.x, p.y - 1.5, 17);
  },

  survive(p, world, dt, wet) {
    const { planet } = world, home = [...world.builds.values()].some(b => b.k === 'm_hab' && (b.level > .1 || b.isFree) && gap(...Factory.center(b), p.x, p.y - 1.5) < 6), head = world.isLiquid(p.x, p.y - 2.6), max = SUIT_AIR[p.gear.suit];
    p.isHome = home;
    if (home) { p.air = Math.min(max, p.air + dt * 60); p.hp = Math.min(100, p.hp + dt * 9); }
    else if (!planet.air || head) {
      p.air -= dt;
      if (p.air < 12 && p.inv.oxygen) { put(p.inv, 'oxygen', -1); p.air = Math.min(max, p.air + 60); }
      if (p.air <= 0) { p.air = 0; this.hurt(p, 9 * dt, 'nedostatku kyslíku', true); }
    } else p.air = Math.min(max, p.air + dt * 25);
    if (p.gear.suit < planet.need && !home) this.hurt(p, 3.2 * dt, planet.hazard === 'žár' ? 'žáru' : planet.hazard === 'mráz' ? 'mrazu' : planet.hazard === 'tlak' ? 'tlaku' : 'záření', true);
    if (wet && planet.liquid.type === 'lava') this.hurt(p, 60 * dt, 'lávě', true);
    if (!p.hurtAt || Game.time - p.hurtAt > 7) p.hp = Math.min(100, p.hp + dt * 2.2);
  },

  hurt(p, damage, why, isSlow) {
    if (p.dead > 0 || p.isRemote || Game.isGod) return;
    if (!isSlow) { if (p.safe > 0) return; p.safe = .7; damage *= 1 - (p.gear.suit - 1) * .14; Sound.play('hurt'); Gfx.hurt = 1; cam.shake = .5; }
    else Gfx.hurt = Math.max(Gfx.hurt, .35);
    if (!isSlow) UI.pop(p.x, p.y - 3, '−' + Math.round(damage), '#ff8a75');
    p.hp -= damage; p.hurtAt = Game.time;
    if (p.hp > 0) return;
    p.hp = 0; p.dead = 4; p.why = why;
    Parts.burst(p.x, p.y - 1.5, 40, [1, .7, .4], 9);
    Game.tell(`Podlehl jsi ${why}. Batoh ti zůstal.`, 'bad');
  },
  revive(p, world) {
    const homes = [...world.builds.values()].filter(b => b.k === 'm_hab').sort((a, b) => gap(a.x, a.y, p.x, p.y) - gap(b.x, b.y, p.x, p.y)), h = homes[0];
    p.x = h ? h.x + 2.5 : 0; p.y = h ? h.y + 2.9 : world.floorAt(0, 40) - .2;
    Object.assign(p, { vx: 0, vy: 0, hp: 100, air: SUIT_AIR[p.gear.suit], jet: 1, dead: 0, safe: 3 });
  },

  hand(p) { const a = p.aim * p.dir; return [p.x + p.dir * .15 + Math.cos(p.aim) * p.dir * 1.15, p.y - 1.85 - Math.sin(p.aim) * 1.15, a]; },

  draw(p, name) {
    if (p.dead > 0) return;
    if (p.safe > 0 && p.safe < 2.9 && Math.floor(p.safe * 14) % 2) return;
    const to = Gfx.front, f = p.dir, S = .98, sw = Math.sin(p.ph), up = p.ground ? 0 : .5, tilt = clamp(p.vx * .018, -.2, .2) + (p.isJet ? f * .12 : 0), bob = Math.abs(Math.cos(p.ph)) * .07 * p.walk;
    const base = [p.x, p.y - .02], hipY = base[1] - 1.12 + bob, part = (key, x, y, r) => Gfx.sprite(key, x, y, { f, r, s: S, to });
    const leg = side => { // stehno a holeň se ohýbají v koleni
      const a = p.ground ? sw * side * .75 * p.walk : (side > 0 ? .45 : -.25) + p.vy * .012, knee = p.ground ? Math.max(0, -Math.cos(p.ph) * side) * .95 * p.walk : .7 * up + .2, hx = p.x + side * .02 * f, kx = hx + Math.sin(a) * .42 * f, ky = hipY + Math.cos(a) * .42;
      part('pl_leg', (hx + kx) / 2, (hipY + ky) / 2, a * f);
      const b = a - knee, ex = kx + Math.sin(b) * .36 * f, ey = ky + Math.cos(b) * .36;
      part('pl_foot', (kx + ex) / 2 + .04 * f, (ky + ey) / 2 + .1, b * f);
    };
    const shoulder = [p.x + tilt * .4, base[1] - 1.98 + bob], arm = (a, bend) => {
      const ex = shoulder[0] + Math.cos(a) * .42 * f, ey = shoulder[1] - Math.sin(a) * .42, b = a + bend, hx = ex + Math.cos(b) * .42 * f, hy = ey - Math.sin(b) * .42;
      part('pl_arm', (shoulder[0] + ex) / 2, (shoulder[1] + ey) / 2, (a + Math.PI / 2) * f); part('pl_hand', (ex + hx) / 2, (ey + hy) / 2, (b + Math.PI / 2) * f);
      return [hx, hy, b];
    };
    leg(-1);
    arm(-1.5 + sw * .5 * p.walk, .35);
    leg(1);
    part('pl_body', p.x, base[1] - 1.62 + bob, -tilt);
    part('pl_head', p.x + tilt * .9 + .02 * f, base[1] - 2.62 + bob, clamp(p.aim * .35, -.35, .35) * f);
    const [hx, hy, a] = arm(p.aim - .25, .3), tool = p.tool === 1 ? 'h_drill' + p.gear.drill : p.tool === 2 ? 'h_gun' + p.gear.gun : p.tool === 3 ? 'h_scan' : null;
    if (tool) Gfx.sprite(tool, hx + Math.cos(p.aim) * .28 * f, hy - Math.sin(p.aim) * .28 - .05, { f, r: p.aim * f, s: .95, to });
    if (p.isJet) Gfx.fx(p.x - f * .5, p.y - .95, .35, .8, [1, .55, .2], 1.6);
    if (p.beam && p.tool === 1) { const [x, y] = this.hand(p), c = [[1, .75, .3], [.4, .9, 1], [.85, .5, 1]][p.gear.drill - 1]; Gfx.beam(x, y, p.beam[0], p.beam[1], .28, c, 1.2 + Math.sin(Game.time * 50) * .3); Gfx.fx(p.beam[0], p.beam[1], 1.1, 1.1, c, 1.2); Gfx.light(p.beam[0], p.beam[1], c, 1.2); }
    if (name) UI.label(name, p.x, p.y - 3.6, p.color);
  },
};

// ---------- Tvorové ----------
const Life = {
  spawn(world, k, x, y, more = {}) { const c = CREATURES[k], m = { id: world.nextId++, k, x: wrap(x), y, vx: 0, vy: 0, hp: c.hp, max: c.hp, t: rnd(0, 3), dir: 1, ph: rnd(0, 6), fl: 0, a: 0, ...more }; if (c.ai === 'worm') m.tail = Array.from({ length: 7 }, (_, i) => [x, y + i]); world.mobs.push(m); return m; },
  target(world, m) { let best = null, d = 1e9; for (const p of Game.playersOn(world)) { if (p.dead > 0) continue; const g = gap(m.x, m.y, p.x, p.y - 1.5); if (g < d) { d = g; best = p; } } return [best, d]; },

  step(world, dt) {
    const players = Game.playersOn(world);
    if (!players.length) { world.mobs = world.mobs.filter(m => CREATURES[m.k].boss); return; }
    for (const m of world.mobs) { const c = CREATURES[m.k]; m.fl -= dt; m.t += dt; m.ph += dt; const [p, d] = this.target(world, m); this.ai[c.ai](world, m, c, dt, p, d); m.x = wrap(m.x); this.touch(world, m, c, p, d, dt); if (d > 95 && !c.boss) m.gone = 1; }
    world.mobs = world.mobs.filter(m => !m.gone && m.hp > 0);
    world.noise = Math.max(0, world.noise - dt * .55);
    if ((world.herdIn = (world.herdIn ?? 1) - dt) <= 0) { // klidná zvířata: kolem každého hráče jich žije pár, nikdy ne dav
      world.herdIn = 9;
      const calm = world.planet.life.filter(k => !CREATURES[k].dmg || CREATURES[k].shy);
      for (const p of players) if (calm.length && world.mobs.filter(m => calm.includes(m.k) && gap(m.x, m.y, p.x, p.y) < 90).length < 7) { const k = pick(calm), m = this.near(world, k, p); if (m && CREATURES[k].ai === 'graze') for (let i = Math.floor(rnd(0, 3)); i > 0; i--) this.spawn(world, k, m.x + rnd(-3, 3), m.y - 1); }
    }
    if ((world.spawnIn -= dt) > 0) return;
    const p = pick(players), dark = 1 - daylight(world.planet, Game.time), loud = world.noise / 100, foes = world.mobs.filter(m => CREATURES[m.k].dmg).length, isDeep = p.y > world.surf[Math.floor(p.x)] + 14;
    world.spawnIn = lerp(24, 7, loud);
    if (foes > 9 || world.mobs.length > 26) return;
    const angry = world.planet.life.filter(k => CREATURES[k].dmg && !CREATURES[k].shy);
    const limit = Math.round(1 + loud * 7 + dark * 1.5 + (isDeep ? 2 : 0));
    const k = foes < limit && chance(.35 + loud * .5 + (isDeep ? .3 : 0)) && Game.time > 240 ? pick(angry) : null;
    if (k) this.near(world, k, p);
  },
  /** Najde místo za okrajem obrazovky. */
  near(world, k, p) {
    const c = CREATURES[k];
    for (let q = 0; q < 30; q++) {
      const x = p.x + (chance(.5) ? 1 : -1) * rnd(cam.hw + 4, cam.hw + 22), y = p.y + rnd(-18, 18);
      if (y < 6 || y > H - 12) continue;
      if (c.ai === 'worm') { if (world.solid(Math.floor(x), Math.floor(y))) return this.spawn(world, k, x, y); continue; }
      if (world.solid(Math.floor(x), Math.floor(y))) continue;
      if (c.ai === 'fly' || c.ai === 'drift') return this.spawn(world, k, x, y);
      const f = world.floorAt(x, y);
      if (f - y < 25 && !world.liq[world.i(Math.floor(x), f - 1)]) return this.spawn(world, k, x, f - c.r);
    }
    return null;
  },

  /** Náraz do hráče a do strojů, na které tvor útočí. */
  touch(world, m, c, p, d, dt) {
    if (!c.dmg || m.calm) return;
    if (p && d < c.r + .75) { Player.hurt(p, c.dmg, c.name === 'Vrtavec' ? 'vrtavci' : 'zvířeti'); if (p.isRemote) Net.hurt(p, c.dmg); }
    if (c.ai !== 'crawl' && c.ai !== 'worm') return;
    const b = Factory.at(world, m.x, m.y);
    if (!b || b.k === 'm_hab') return;
    b.hp = (b.hp ?? 100) - dt * c.dmg * 1.2;
    if (chance(dt * 8)) Parts.burst(m.x, m.y, 3, [1, .7, .3], 4);
    if (b.hp > 0) return;
    Game.tell(`${c.name} zničil: ${MACHINES[b.k].name}`, 'bad');
    Factory.remove(world, b);
    Parts.burst(...Factory.center(b), 30, [1, .6, .3], 8, .3);
  },

  hit(world, m, damage, from) {
    m.hp -= damage; m.fl = .14; UI.pop(m.x, m.y - CREATURES[m.k].r, String(Math.round(damage))); m.angry = 1; m.calm = 0;
    Parts.burst(m.x, m.y, 6, [1, .9, .6], 5);
    Sound.play('hit');
    if (m.hp > 0) return;
    const c = CREATURES[m.k];
    Parts.burst(m.x, m.y, c.boss ? 90 : 24, c.glow || [.6, 1, .7], c.boss ? 14 : 7, .24, 1);
    for (const k in c.drop) Game.give(from, k, c.drop[k]);
    Sound.play(c.boss ? 'boss' : 'die');
    if (c.boss) { Game.tell('Strážce se zastavil. Brána Stavitelů je volná.', 'good'); world.gateOpen = 1; cam.shake = 2; }
  },

  ai: {
    walk(world, m, c, dt, want) { // chůze po hladkém povrchu
      if (m.turn > 0) { m.turn -= dt; want = m.turnTo * Math.abs(want); } // obchází překážku, přes kterou to nejde
      const G = 26 * world.planet.g, { r } = c, dir = Math.sign(want), body = [[0, 0, r]], stood = m.floor;
      const isWall = dir && world.field(m.x + dir * (r + .25), m.y) > .5, climbs = c.ai === 'crawl' && isWall && (!stood || stood[1] > -.8);
      if (climbs) { m.vx = dir * 2; m.vy = -Math.max(4, Math.abs(want)); } // leze po stěně
      else if (stood) { m.run = approach(m.run || 0, want, 20 * dt); m.vx = -stood[1] * m.run; m.vy = stood[0] * m.run + 1.2; } // jde podél svahu, ne proti němu
      else { m.vx = approach(m.vx, want, 24 * dt); m.vy = Math.min(m.vy + G * dt, 20); m.run = m.vx; }
      m.x += m.vx * dt; m.y += m.vy * dt;
      let floor = collide(world, m, body);
      if (m.leap && m.vy < 0) floor = null; else m.leap = 0; // při odrazu se země nedrží
      if (!floor && stood && !climbs && world.field(m.x, m.y + r + .4) > .5) { m.y += .15; floor = collide(world, m, body) || stood; } // drží se svahu i dolů
      if (dir) m.dir = dir;
      m.stepT = (m.stepT || 0) + dt; // postup se měří za delší chvíli, drobné poskakování pod schodem se nepočítá
      if (!dir || m.dirWas !== dir) { m.dirWas = dir; m.stepT = m.stuck = 0; m.fromX = m.x; m.fromY = m.y; }
      else if (m.stepT > .3) { m.stuck = Math.abs(dx(m.fromX, m.x)) + (climbs ? Math.abs(m.y - m.fromY) : 0) < Math.abs(want) * .09 ? (m.stuck || 0) + m.stepT : 0; m.stepT = 0; m.fromX = m.x; m.fromY = m.y; }
      if (m.stuck > .1 && floor && !climbs) {
        const x = m.x + dir * (r + .6), isOpen = (px, py) => world.field(px, py) < .45;
        let h = .5;
        while (h < 5 && !(isOpen(x, m.y - h) && isOpen(x, m.y - h - r))) h += .5;
        if (h < 5 && isOpen(m.x, m.y - h - r) && (m.tries || 0) < 3) { m.vy = -Math.sqrt(2 * G * (h + .8)); m.vx = want; floor = null; m.leap = 1; m.stuck = 0; m.tries = (m.tries || 0) + 1; m.triedAt = m.x; } // skočí právě tak vysoko, jak je potřeba
        else if (c.ai !== 'crawl') { m.turn = rnd(1.5, 3); m.turnTo = -dir; m.stuck = m.tries = 0; if (m.go) m.go = -dir; }
      }
      if (m.stuck > 1.5) { m.turn = rnd(1.5, 3); m.turnTo = -dir; m.stuck = m.tries = 0; }
      if (m.tries && Math.abs(dx(m.triedAt, m.x)) > 2.5) m.tries = 0;
      m.floor = floor;
      m.a = lerp(m.a, climbs ? -dir * 1.35 : floor ? Math.atan2(floor[0], -floor[1]) : 0, Math.min(1, dt * 9));
    },
    graze(world, m, c, dt, p, d) {
      if (m.t > (m.wait || 3)) { m.t = 0; m.wait = rnd(2, 6); m.go = pick([-1, 0, 0, 1]); const mate = world.mobs.find(q => q !== m && q.k === m.k && gap(q.x, q.y, m.x, m.y) < 30); if (mate && Math.abs(dx(m.x, mate.x)) > 6) m.go = Math.sign(dx(m.x, mate.x)); } // drží se stáda
      if (p?.beam && gap(p.beam[0], p.beam[1], m.x, m.y) < 5) { m.go = -Math.sign(dx(m.x, p.beam[0])) || 1; m.t = 0; m.wait = 2; } // před vrtákem uteče
      this.walk(world, m, c, dt, m.angry && p && d < 14 ? -Math.sign(dx(m.x, p.x)) * c.speed * 2 : (m.go || 0) * c.speed);
    },
    crawl(world, m, c, dt, p, d) {
      let goal = p && d < 26 ? p.x : null;
      if (goal === null || d > 9) { const b = m.prey && world.builds.get(m.prey); if (!b) { const list = [...world.builds.values()].filter(q => q.k !== 'm_hab' && q.k !== 'm_belt' && gap(q.x, q.y, m.x, m.y) < 60); m.prey = list.length ? pick(list).id : 0; } else if (goal === null) goal = Factory.center(b)[0]; }
      const isAt = Factory.at(world, m.x, m.y) && d > 4;
      this.walk(world, m, c, dt, goal === null ? (m.go ||= pick([-1, 1])) * 2 : isAt ? 0 : Math.sign(dx(m.x, goal)) * c.speed);
      if (m.floor && p && d < 6 && m.t > 1.8 && !isAt) { m.t = 0; m.floor = null; m.leap = 1; m.vy = -9; m.vx = Math.sign(dx(m.x, p.x)) * 10; }
    },
    fly(world, m, c, dt, p, d) {
      const isMad = m.angry && p, tx = isMad ? p.x : m.x + Math.cos(m.ph * .35 + m.id) * 12, ty = isMad ? p.y - 2 + Math.sin(m.ph * 3) * 3 : Math.min(p ? p.y - 11 : m.y, world.floorAt(m.x, 20) - 8) + Math.sin(m.ph) * 2;
      m.vx = lerp(m.vx, clamp(dx(m.x, tx), -1, 1) * c.speed, dt * 1.6); m.vy = lerp(m.vy, clamp((ty - m.y) * .5, -1, 1) * c.speed * .8, dt * 2);
      m.x += m.vx * dt; m.y += m.vy * dt; collide(world, m, [[0, 0, c.r]]); m.dir = Math.sign(m.vx) || 1; m.a = clamp(m.vy * .05, -.5, .5);
    },
    drift(world, m, c, dt, p, d) {
      const k = p && d < 22 ? 1 : 0, a = k ? Math.atan2(p.y - 1.5 - m.y, dx(m.x, p.x)) : m.id + m.ph * .2, push = Math.max(0, Math.sin(m.ph * 2.4)) * (k ? 9 : 3);
      m.vx += Math.cos(a) * push * dt; m.vy += Math.sin(a) * push * dt; m.vx *= 1 - dt * 1.1; m.vy *= 1 - dt * 1.1;
      m.x += m.vx * dt; m.y += m.vy * dt; collide(world, m, [[0, 0, c.r]]); m.a = clamp(m.vx * .08, -.5, .5);
    },
    spit(world, m, c, dt, p, d) {
      m.vy = Math.min(m.vy + 20 * dt, 12); m.y += m.vy * dt; collide(world, m, [[0, .4, .5]]);
      if (!p || d > 18) return;
      m.dir = Math.sign(dx(m.x, p.x)) || 1;
      if (m.t > 2.6 && world.ray(m.x, m.y - .5, p.x, p.y - 1.5)) { m.t = 0; const w = dx(m.x, p.x), T = clamp(d / 13, .4, 1.6); world.shots.push({ x: m.x, y: m.y - .5, vx: w / T, vy: (p.y - 1.5 - m.y) / T - 7 * T, g: 14, own: 'm', dmg: c.dmg, r: .3, life: 4, c: [.7, 1, .3] }); Sound.play('spit'); }
    },
    worm(world, m, c, dt, p, d) {
      const isIn = world.solid(Math.floor(m.x), Math.floor(m.y)), a = Math.atan2(m.vy, m.vx || .01);
      if (isIn && p) { const w = Math.atan2(p.y - 1.5 - m.y, dx(m.x, p.x)), turn = Math.atan2(Math.sin(w - a), Math.cos(w - a)), n = a + clamp(turn, -2 * dt, 2 * dt); m.vx = Math.cos(n) * c.speed; m.vy = Math.sin(n) * c.speed; if (chance(.25)) Parts.add(m.x, m.y, rnd(-3, 3), rnd(-4, 0), [.5, .35, .25], .2, .5); } else m.vy += 18 * world.planet.g * dt;
      m.x += m.vx * dt; m.y = Math.min(H - 8, m.y + m.vy * dt);
      let [lx, ly] = [m.x, m.y];
      for (const s of m.tail) { const w = dx(lx, s[0]), v = s[1] - ly, l = Math.hypot(w, v) || .01; if (l > .85) { s[0] = lx + w / l * .85; s[1] = ly + v / l * .85; } [lx, ly] = s; }
    },
    guard(world, m, c, dt, p, d) {
      const [gx, gy] = world.gate;
      if (!m.angry) { m.vx = m.vy = 0; m.y = gy + Math.sin(m.ph) * .4; if (p && d < 13) { m.angry = 1; Game.tell('Strážce se probudil.', 'bad'); Sound.play('boss'); } return; }
      if (!p || d > 60) { m.angry = 0; m.hp = m.max; m.x = gx; m.y = gy; return; }
      const rage = m.hp < m.max * .5, a = m.ph * (rage ? 1.3 : .8), tx = p.x + Math.cos(a) * 9, ty = p.y - 5 + Math.sin(a * 1.7) * 4;
      m.vx = lerp(m.vx, clamp(dx(m.x, tx) * 1.4, -c.speed, c.speed), dt * 2.4); m.vy = lerp(m.vy, clamp((ty - m.y) * 1.4, -c.speed, c.speed), dt * 2.4);
      m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.t < (rage ? 1.1 : 1.9)) return;
      m.t = 0; m.round = (m.round || 0) + 1;
      const n = m.round % 4 === 0 ? 14 : rage ? 5 : 3, to = Math.atan2(p.y - 1.5 - m.y, dx(m.x, p.x));
      for (let i = 0; i < n; i++) { const b = n > 9 ? i / n * TAU : to + (i - (n - 1) / 2) * .2; world.shots.push({ x: m.x, y: m.y, vx: Math.cos(b) * 13, vy: Math.sin(b) * 13, g: 0, own: 'm', dmg: 12, r: .35, life: 4, c: [1, .3, .45], ghost: 1 }); }
      Sound.play('laser');
    },
  },

  // ---------- Střely ----------
  stepShots(world, dt) {
    for (const s of world.shots) {
      const n = Math.ceil(Math.hypot(s.vx, s.vy) * dt / .4) || 1;
      s.life -= dt; s.vy += s.g * dt;
      for (let i = 0; i < n && s.life > 0; i++) {
        s.x = wrap(s.x + s.vx * dt / n); s.y += s.vy * dt / n;
        if (world.solid(Math.floor(s.x), Math.floor(s.y)) && !(s.ghost && s.life > 2.5)) { s.life = 0; Parts.burst(s.x, s.y, 5, s.c, 4); break; }
        if (s.own === 'm') { for (const p of Game.playersOn(world)) if (!(p.dead > 0) && gap(p.x, p.y - 1.5, s.x, s.y) < 1) { s.life = 0; if (!p.isRemote) Player.hurt(p, s.dmg, 'střele'); break; } continue; }
        for (const m of world.mobs) { if (m.hp <= 0 || s.hit?.includes(m.id) || gap(m.x, m.y, s.x, s.y) > CREATURES[m.k].r + .3) continue; if (Game.isHost) this.hit(world, m, s.dmg, s.by); (s.hit ||= []).push(m.id); if (!s.pierce) { s.life = 0; break; } }
      }
    }
    world.shots = world.shots.filter(s => s.life > 0);
  },
  turret(world, b, dt) {
    if (b.level < .5) return;
    const [x, y] = [b.x + 1, b.y + .35];
    let best = null, d = 16;
    for (const m of world.mobs) { const c = CREATURES[m.k]; if (!c.dmg || (c.shy && !m.angry)) continue; const g = gap(x, y, m.x, m.y); if (g < d && world.ray(x, y, m.x, m.y)) { d = g; best = m; } }
    if (!best) return;
    b.aim = Math.atan2(best.y - y, dx(x, best.x));
    if ((b.t += dt) < .45) return;
    b.t = 0;
    world.shots.push({ x: x + Math.cos(b.aim), y: y + Math.sin(b.aim), vx: Math.cos(b.aim) * 34, vy: Math.sin(b.aim) * 34, g: 0, own: 'p', dmg: 9, life: 1, c: [1, .5, .3] });
  },

  draw(world) {
    const night = 1 - daylight(world.planet, Game.time), t = Game.time; // svatojánské mušky u rostlin
    if (night > .35 && world.planet.air) for (const f of world.flora) { if (Math.abs(dx(cam.x, f.x)) > cam.hw + 3 || Math.abs(f.y - cam.y) > cam.hh + 6 || Math.floor(f.x * 7) % 3) continue; for (let i = 0; i < 2; i++) { const a = t * (.5 + i * .17) + f.x * 3 + i * 2, x = f.x + Math.sin(a) * 2.2, y = f.y - 2 - Math.sin(a * 1.7) * 1.3, k = Math.max(0, Math.sin(t * 2 + f.x * 5 + i * 3)) * night; if (k > .05) Gfx.fx(x, y, .22, .22, [.8, 1, .35], k * 1.6); } }
    for (const m of world.mobs) {
      const c = CREATURES[m.k], col = m.fl > 0 ? [2.4, 2, 1.8] : c.tint || WHITE, size = c.ai === 'graze' ? m.id % 4 === 0 ? .58 : .85 + m.id % 5 * .07 : 1, o = { f: m.dir, r: -m.a, c: col, s: size }; // každé čtvrté je mládě
      if (c.glow) Gfx.light(m.x, m.y, c.glow);
      if (m.k === 'crawler') { for (let i = 0; i < 4; i++) Gfx.sprite('c_leg', m.x - .55 + i * .34, m.y + .42, { f: m.dir, r: Math.sin(m.x * 5 + i * 1.8) * .5, c: col }); Gfx.sprite(c.sprite, m.x, m.y + .1, o); }
      else if (m.k === 'flyer') { const w = Math.sin(m.ph * 16) * .9; Gfx.sprite('c_wing', m.x - .15 * m.dir, m.y - .35, { ...o, r: w * m.dir, a: .8 }); Gfx.sprite(c.sprite, m.x, m.y, o); Gfx.sprite('c_wing', m.x - .1 * m.dir, m.y - .3, { ...o, r: -w * .8 * m.dir, a: .85 }); }
      else if (m.k === 'jelly') Gfx.sprite(c.sprite, m.x, m.y + .2, { ...o, f: 1, sy: 1 + Math.sin(m.ph * 2.4) * .1, sx: 1 - Math.sin(m.ph * 2.4) * .1 });
      else if (m.k === 'worm') { for (let i = m.tail.length - 1; i >= 0; i--) Gfx.sprite('c_worm', m.tail[i][0], m.tail[i][1], { s: 1 - i * .07, r: i * .3, c: col }); const a = Math.atan2(-m.vy, m.vx); Gfx.sprite(c.sprite, m.x, m.y, { r: a, c: col }); }
      else if (m.k === 'guard') { Gfx.sprite('c_ring', m.x, m.y, { r: m.ph * .6, c: col }); Gfx.sprite(c.sprite, m.x, m.y, { r: Math.sin(m.ph * .8) * .3, c: col }); }
      else if (m.k === 'spitter') Gfx.sprite(c.sprite, m.x, m.y - .3, { ...o, r: 0, sway: .1 });
      else Gfx.sprite(c.sprite, m.x, m.y + c.r * (1 - size) + Math.abs(Math.sin(m.ph * 6)) * -.05 * Math.min(1, Math.abs(m.vx)), o);
      if (m.hp < m.max && !c.boss) UI.bar(m.x, m.y - c.r - .6, m.hp / m.max);
    }
    for (const s of world.shots) { Gfx.fx(s.x, s.y, .55, .55, s.c, 2); Gfx.light(s.x, s.y, s.c, .9); if (s.own === 'p') Gfx.beam(s.x - s.vx * .025, s.y - s.vy * .025, s.x, s.y, .16, s.c, 1.6); }
  },
};
