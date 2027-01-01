'use strict';
/** Zvířata: pasou se ve stádech, před hráčem utečou, ptáci krouží. Kolem hráče jich žije pár, ne dav. */
const FAUNA = {
  c_grazer: { rig: 'sheep', name: 'Ovce', text: 'Spásá trávu a nikam nespěchá.', size: [.9, 1.1], herd: [2, 5], walk: 1.3, run: 6.5, tints: ['#ffffff'], tall: 1 },
  c_tall: { rig: 'deer', name: 'Jelen', text: 'Parohy shazuje na jaře a na podzim troubí.', size: [.9, 1.1], herd: [1, 3], walk: 1.6, run: 6, tints: ['#ffffff'], tall: 2.5 },
  c_hop: { rig: 'roe', name: 'Srnka', text: 'Zvědavá. Když stojíš klidně, přijde se podívat.', size: [.9, 1.1], herd: [3, 6], walk: 2, run: 8.5, tints: ['#ffffff'], tall: 1.2 },
  c_bird: { rig: 'crow', name: 'Havran', text: 'Pamatuje si každého, kdo po něm hodil kámen.', size: [1.3, 1.8], herd: [4, 7], isBird: true, tints: ['#ffffff'], tall: .4 },
};
const Life = {
  list: [], wait: 0,
  step(w, p, dt) {
    if (w.p.isLone) { this.list.length = 0; return; } // na osobním ostrově zvířata nežijí
    if ((this.wait -= dt) <= 0) { this.wait = 2.5; this.list = this.list.filter(m => m.w === w && Math.hypot(m.x - p.x, m.z - p.z) < 260); if (new Set(this.list.map(m => m.group)).size < 5 && this.list.length < 12) this.spawn(w, p); }
    for (const m of this.list) this.move(w, m, p, dt);
  },
  spawn(w, p) {
    const have = k => this.list.filter(m => m.k === k).length, here = w.p.life, k = (here ? here.map(q => q[0]) : Object.keys(FAUNA)).sort((a, b) => have(a) - have(b) + Math.random() - .5)[0], f = FAUNA[k];
    for (let q = 0; q < 14; q++) { const a = rnd(0, TAU), d = rnd(55, 130), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, y = w.height(x, z), s = w.stationNear(x, z); if (!f.isBird && (y < w.p.sea + 1.5 || w.normal(x, z)[1] < .85 || Math.hypot(x - s.x, z - s.z) < 25)) continue; const group = Math.random(), tint = linear(here ? here.find(q => q[0] === k)[2] : pick(f.tints)), n = Math.round(rnd(...f.herd)); for (let i = 0; i < n; i++) { const mx = x + rnd(-7, 7), mz = z + rnd(-7, 7); this.list.push({ w, k, group, tint, x: mx, z: mz, y: w.height(mx, mz) + (f.isBird ? rnd(28, 46) : 0), s: rnd(...f.size) * (!f.isBird && i && i % 3 === 0 ? .55 : 1), yaw: rnd(0, TAU), to: rnd(0, TAU), ph: rnd(0, 6), v: 0, t: rnd(0, 4), cx: x, cz: z }); } return; }
  },
  move(w, m, p, dt) {
    const f = FAUNA[m.k], dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz); m.t -= dt;
    if (f.isBird) { m.ph += dt * (5 + Math.sin(m.cx + this.clock * .7) * 4); const a = Math.atan2(m.z - m.cz, m.x - m.cx) + .5, r = 30; m.cx += dt * 1.2; const tx = m.cx + Math.cos(a) * r, tz = m.cz + Math.sin(a) * r, yaw = Math.atan2(-(tx - m.x), -(tz - m.z)); m.yaw += Math.atan2(Math.sin(yaw - m.yaw), Math.cos(yaw - m.yaw)) * dt * 1.2; m.x -= Math.sin(m.yaw) * 8.5 * dt; m.z -= Math.cos(m.yaw) * 8.5 * dt; m.y = lerp(m.y, w.height(m.x, m.z) + 34 + Math.sin(m.ph * .1) * 5, dt * .5); return; }
    const isNear = d < (m.k === 'c_hop' ? 5 : 9), isBusy = Game.beam && Math.hypot(m.x - Game.beam[0], m.z - Game.beam[2]) < 12, loud = Math.hypot(p.vx, p.vz) > 6;
    if ((isNear && loud) || isBusy) { m.scare = 3; m.to = Math.atan2(-dx, -dz); }
    m.scare = Math.max(0, (m.scare || 0) - dt);
    if (!m.scare && m.t <= 0) { m.t = rnd(2, 7); m.go = chance(.55); const mate = this.list.find(q => q !== m && q.group === m.group); m.to = mate && Math.hypot(mate.x - m.x, mate.z - m.z) > 11 ? Math.atan2(-(mate.x - m.x), -(mate.z - m.z)) : m.k === 'c_hop' && d < 30 && d > 6 && !loud ? Math.atan2(dx, dz) : rnd(0, TAU); }
    const want = m.scare ? f.run : m.go ? f.walk : 0; m.v = approach(m.v, want, dt * (m.scare ? 14 : 3)); m.yaw += clamp(Math.atan2(Math.sin(m.to - m.yaw), Math.cos(m.to - m.yaw)), -1, 1) * dt * (m.scare ? 6 : 2.2);
    const nx = m.x - Math.sin(m.yaw) * m.v * dt, nz = m.z - Math.cos(m.yaw) * m.v * dt, ground = (x, z) => w.floor(x, m.y + .7, z), y = ground(nx, nz), here = ground(m.x, m.z), rise = y - here, step = m.v * dt, isPit = w.isDug(nx, nz, 1) && ground(m.x - Math.sin(m.yaw) * 1.4, m.z - Math.cos(m.yaw) * 1.4) < here - 1.3, s = w.stationNear(nx, nz);
    if (step > 0 && (y < w.p.sea + .6 || Math.abs(rise) > step * 1.5 || Math.hypot(nx - s.x, nz - s.z) < 15 || (isPit && !(m.y > here + .3)))) { m.to = m.yaw + Math.PI * (.6 + Math.random() * .8); m.t = 1.5; m.go = true; m.v *= .5; } else { m.x = nx; m.z = nz; }
    for (const q of this.list) if (q !== m && !FAUNA[q.k].isBird) { const a = m.x - q.x, b = m.z - q.z, g = Math.hypot(a, b), r = (m.s + q.s) * .8; if (g < r && g > .01) { m.x += a / g * (r - g) * .3; m.z += b / g * (r - g) * .3; } }
    m.ph += m.v * dt * (m.k === 'c_hop' ? 2.6 : 3.1) / m.s; m.hop = 0; const g = ground(m.x, m.z); if (m.y > g + .35) { m.fall = (m.fall || 0) + 15.5 * w.p.g * dt; m.y = Math.max(g, m.y - m.fall * dt); } else { m.fall = 0; m.y = lerp(m.y, g, Math.min(1, dt * 14)); } // bez země pod nohama spadne
    const n = w.isDug(m.x, m.z, 1) ? [0, 1, 0] : w.normal(m.x, m.z, .9); m.pitch = lerp(m.pitch || 0, clamp(n[0] * Math.sin(m.yaw) + n[2] * Math.cos(m.yaw), -.5, .5), dt * 6);
  },
  get clock() { return Game.time; },
  draw() { for (const m of this.list) { const f = FAUNA[m.k], g = f.isBird ? 'walk' : m.v > 3 ? 'run' : m.v > .25 ? 'walk' : m.t > 2.5 ? 'eat' : 'idle', t = f.isBird ? Game.time * 1.6 + m.ph : m.v > 3 ? m.ph * .12 : m.v > .25 ? m.ph * .3 : Game.time + m.ph; Gfx.live['l_' + f.rig].add(m.x, m.y, m.z, m.s, m.yaw, m.pitch || 0, 0, m.s, m.soft ||= mix3(W, m.tint, .6), Living.frame(f.rig, g, t)); } },
  /** Zvíře v zaměřovači. */
  aim(eye, d, far) { let best = null, top = far; for (const m of this.list) { const h = FAUNA[m.k].tall * m.s, t = Mining.ball(eye, d, [m.x, m.y + h * .5, m.z], [m.s * .95 + .15, h * .6 + .15, m.s * .95 + .15]); if (t >= 0 && t < top) { top = t; best = { m, d: t }; } } return best; },
};
/** Skener: podržením F se objev zapíše do katalogu a dostaneš odměnu. */
const Scanner = {
  subject(eye, d) { const a = Life.aim(eye, d, 90), t = Game.aimed, s = Game.world.stationNear(eye[0], eye[2]); const own = a && Game.world.p.life?.find(q => q[0] === a.m.k); if (own) return [a.m.k + ':' + Game.world.key, own[1], own[3], 160]; if (a) return [a.m.k, FAUNA[a.m.k].name, FAUNA[a.m.k].text, 80]; if (t?.kind === 'thing') { const o = t.o; return o.model === 'ore' ? [o.item, nameOf(o.item), ITEMS[o.item].text, 50] : [o.model, NAMES[o.model], '', 30]; } const q = [s.x - eye[0], s.y + 4 - eye[1], s.z - eye[2]], l = Math.hypot(...q); return l < 120 && V.dot(q, d) / l > .97 ? ['st:' + s.id, 'Stanice ' + s.name, 'Místo odpočinku průzkumníků.', 120] : null; },
  step(eye, d, dt, isOn) { const s = isOn ? this.subject(eye, d) : null; if (!s) { this.t = 0; UI.show('scan', 'hidden', !isOn); if (isOn) UI.show('scan', 'html', '<span>Zamiř na zvíře, rostlinu, rudu nebo stanici</span>'); return; } const known = Game.catalog[s[0]]; this.t = known ? 0 : (this.t || 0) + dt; UI.show('scan', 'hidden', false); UI.show('scan', 'html', known ? `<b>${s[1]}</b><span>už máš v katalogu</span>` : `<b>${s[1]}</b><div class="bar"><i style="width:${Math.min(100, this.t / 1.2 * 100).toFixed(0)}%"></i></div>`); if (this.t > 1.2) { this.t = 0; Game.catalog[s[0]] = [s[1], s[2]]; const pay = Math.round(s[3] * (1 + up('scan') * .25)); Game.earn(pay); Home.data.dust++; Sound.play('quest'); UI.message(`Nový objev: ${s[1]}. Odměna ${pay} zlata.${s[2] ? ' ' + s[2] : ''}`, 'good'); } },
};