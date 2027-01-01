'use strict';
/**
 * Hrdinové ve hře: propojuje modul Hrdina (hrdinove.js, vyrábí ho modely/do-hry.ps1) s hráčem, družinou, ukládáním a nabídkou vzhledu.
 * Než se načtou, nebo kdyby se načíst nepodařilo, kreslí hra původní postavy z living.js.
 */
const LOOK0 = { sex: 'm', head: 0, tone: 2, hair: 0, hairC: '#3b281d', beardC: '#3b281d', irisC: '#5f7f96', beard: 1, sval: .2, vaha: 0, stihlost: 0, vyska: 0, weapon: 'mec', cape: false };
const Postavy = {
  list: [], isReady: false,
  /** Načte data a textury na pozadí, hra mezitím běží dál. */
  async load() {
    if (this.wait || typeof Hrdina === 'undefined' || typeof HRDINOVE_DATA === 'undefined') return this.wait; return this.wait = (async () => {
      try {
        const { gl } = Gfx; Hrdina.init(gl, GLSL); this.tex = {}; for (const n of ['m2', 'm3', 'z0', 'z3', 'nm', 'nz', 'cm', 'cz']) { const i = new Image(); i.src = `art/hrdinove/${n}.jpg`; await i.decode(); gl.activeTexture(gl.TEXTURE10); this.tex[n] = Hrdina.texture(i); }
        this.mesh = new Hrdina.Sit(HRDINOVE_DATA); this.me = this.create(Hero.look || LOOK0); this.isReady = true;
      } catch (e) { console.error(e); this.failed = e.message; }
    })();
  },
  create(look) { const h = Hrdina.create({ gl: Gfx.gl, data: HRDINOVE_DATA, mesh: this.mesh, tex: this.tex }); h.dress({ ...LOOK0, ...look }); return h; },
  /** Zbraň hráče: co si vybral, pokud to jeho zaměření umí. */
  weapon(spec, want) { const l = Hrdina.ZAMERENI[spec].zbrane; return l.includes(want) ? want : l[0]; },
  put(h, x, y, z, yaw) { this.list.push({ h, x, y, z, yaw }); },
  /** Hráč. Vrací false, dokud hrdinové nejsou načtení. */
  player(dt, at, face) {
    if (!this.isReady) return false; const p = Game.player, w = Game.world, v = Hero.v, h = this.me, sp = Hero.spec.k, wp = Ladeni.zbran() || this.weapon(sp, Hero.look?.weapon), ma = Podoba.zbrane(); if (h.S.weapon !== wp) h.S.weapon = wp; h.S.bezZbrane = !ma.zbran; h.S.bezStitu = !ma.stit; h.S.kusy = Podoba.ted(); const s = Math.hypot(p.vx, p.vz), sea = w.p.sea, deep = p.y < sea - 1.05, high = p.y - w.height(p.x, p.z), isOver = !p.ground && w.height(p.x, p.z) < sea - 1.6 && p.y > sea - .3 && p.vy < -4.5;
    const fight = Hero.mobs.some(m => !m.dead && m.act >= 2 && Math.hypot(m.x - p.x, m.z - p.z) < 14) || !!v.target && Hero.mobs.some(m => m.id === v.target && !m.dead && Math.hypot(m.x - p.x, m.z - p.z) < 18);
    const turn = a => Math.atan2(Math.sin(a), Math.cos(a)), t = Math.max(dt, .001), wasAir = this.airT || 0; this.airT = p.ground || deep ? 0 : wasAir + dt;
    // natočení, náklon do zatáčky a podle zrychlení, síla dopadu
    const old = this.show ?? face; this.show = old + turn(face - old) * Math.min(1, dt * 20); const rate = turn(this.show - old) / t, ahead = -Math.sin(this.show) * p.vx - Math.cos(this.show) * p.vz, push = (ahead - (this.ahead ?? ahead)) / t; this.ahead = ahead; const q = 1 - Math.exp(-dt * 9); this.lean = [lerp(this.lean?.[0] || 0, clamp(push * .005, -.13, .11) + clamp((ahead - 4) * .017, 0, .12), q), lerp(this.lean?.[1] || 0, clamp(rate * s * .006, -.2, .2), q)];
    this.fall = p.ground ? this.fall || 0 : Math.min(0, p.vy); if (p.ground && wasAir > .12) { this.landT = 0; this.landK = clamp(-this.fall / 10, .25, 1); } if (p.ground) this.fall = 0; this.landT = (this.landT ?? 9) + dt; const land = this.landT < .34 ? this.landK * Math.sin(Math.PI * Math.sqrt(this.landT / .34)) : 0;
    // víření a drtivý skok patří k dovednostem s okruhem
    const mv = Hero.move, x = mv ? Math.min(1, mv.t / .5) : 1, ez = x * x * (3 - 2 * x), spin = mv && v.class === 1 && mv.n === 2 && !Hero.spec.far ? ez * Math.PI * 2 : 0, hop = mv && v.class === 0 && mv.n === 3 && mv.t < .32 ? Math.sin(mv.t / .32 * Math.PI) * .75 : 0;
    Hero.freeze = Math.max(0, (Hero.freeze || 0) - dt); const slow = Hero.freeze > 0 ? .12 : 1, roll = p.push?.all && !p.ride ? { t: clamp(1 - p.push.t / p.push.all, 0, 1), back: p.push.isBack } : null;
    h.play({ v: p.ride ? 0 : s, side: s > .5 ? turn(Math.atan2(-p.vx, -p.vz) - this.show) : 0, act: v.down ? 9 : v.act, time: v.time, pace: Hero.pace(), big: v.act === 6, air: !p.ride && this.airT > .07, vy: p.vy, swim: deep, dive: isOver, fight: (fight || this.boj && (NA_POSTAVU.includes(UI.page) || this.vzdy)) && !p.ride, down: v.down > 0, yaw: this.show, dodge: roll, lean: p.ride ? [0, 0] : this.lean, land, guard: v.guard > 0, bash: mv && v.class === 0 && mv.n === 0 && mv.t < .42 ? mv.t / .42 : 0 }, dt * slow); this.put(h, at[0], at[1] + hop, at[2], this.show + Math.PI + spin); return true;
  },
  /** Společníci z družiny mají stejné postavy, každý svůj vzhled. */
  ally(i, a, dt) {
    if (!this.isReady) return false; this.allies ||= []; const LOOKS = [{ sex: 'z', head: 0, tone: 4, hair: 0, hairC: '#17130f', irisC: '#5b3a22' }, { sex: 'm', head: 1, tone: 1, hair: 1, hairC: '#a04a22', beardC: '#a04a22', beard: 2, sval: .5 }]; const h = this.allies[i] ||= this.create(LOOKS[i % 2]); const sp = ['paladin', 'valecnik', 'druid'][a.class]; if (h.sp !== sp) { h.sp = sp; const n = clamp(Math.floor((Hero.v.level - 1) / 5) + i, 0, 19); h.S.kusy = Object.fromEntries(KUSY.map(([k]) => [k, setId(sp, n)])); } h.S.weapon = this.weapon(sp); const o = h.was || a, v = dt > 0 ? Math.min(9, Math.hypot(a.x - o.x, a.z - o.z) / dt) : 0; h.v = lerp(h.v || 0, v, Math.min(1, dt * 8)); h.was = { x: a.x, z: a.z }; h.play({ v: h.v, act: a.down ? 9 : a.act, time: a.time, pace: .75, lean: [clamp((h.v - 4) * .02, 0, .1), 0], big: false, air: false, vy: 0, fight: a.act >= 3, down: a.down > 0, yaw: a.yaw }, dt); this.put(h, a.x, a.y, a.z, a.yaw + Math.PI); return true;
  },
  // ---------- vykreslení, volá ho Gfx.render ----------
  begin(eye) { for (const q of this.list) { const c = Math.cos(q.yaw), s = Math.sin(q.yaw); q.m = new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, q.x - eye[0], q.y - eye[1], q.z - eye[2], 1]); q.h.ready(q.m); } },
  shadow(SM) { for (const q of this.list) if (Math.hypot(q.m[12], q.m[14]) < 60) q.h.shadowPass(SM, q.m); },
  scene(VP, fov) { if (!this.list.length) return; const { gl } = Gfx, env = { uShadow: 5 }; for (const k in Gfx.shared) env[k.replace('[0]', '')] = Gfx.shared[k]; gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, Gfx.shadowTex); for (const q of this.list) q.h.scenePass(VP, q.m, env, 2 * Math.tan(fov / 2) / Gfx.h); },
  glow(VP, right, up) { if (!this.list.length) return; const { gl } = Gfx; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); for (const q of this.list) q.h.glowPass(VP, q.m, right, up, 1); gl.depthMask(true); gl.disable(gl.BLEND); this.list = []; },
  // ---------- nabídka vzhledu ----------
  set(k, v) { const look = Hero.look = { ...LOOK0, ...Hero.look, [k]: v }; if (k === 'sex') Object.assign(look, { hair: 0, sval: v === 'z' ? 0 : .2 }); this.me?.dress(look); },
  /** Kamera před postavou, když je otevřený vzhled. Myší nebo šipkami se otáčí. */
  view() { const p = Game.player, a = Hero.face + Math.PI + (this.turn ?? .35), d = this.close ? .95 : 3.1, y = this.close ? 1.62 * (this.me?.tall || 1.8) / 1.8 : 1.02, x = Math.sin(a), z = Math.cos(a), side = (this.close ? -.24 : -.80) * clamp(1.5 * innerHeight / innerWidth, .8, 1.25); const eye = [p.x + x * d - z * side, p.y + y + .04, p.z + z * d + x * side]; eye[1] = Math.max(eye[1], Game.world.height(eye[0], eye[2]) + .3); const t = [p.x - z * side, p.y + y, p.z + x * side], dx = t[0] - eye[0], dy = t[1] - eye[1], dz = t[2] - eye[2]; return { eye, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; },
};
Pages.vzhled = () => {
  const l = { ...LOOK0, ...Hero.look }, H = Hrdina, btn = (k, v, n, on) => `<button class="${on ? 'on' : ''}" data-a="look:${k}:${v}">${n}</button>`, row = (n, k, list) => `<h5>${n}</h5><div class="row">${list.map((q, i) => btn(k, i, q, l[k] === i)).join('')}</div>`, cols = (n, k, list) => `<h5>${n}</h5><div class="row tint">${list.map(([q, c], i) => `<button class="sw ${(k === 'tone' ? l.tone === i : l[k] === c) ? 'on' : ''}" style="background:${c}" title="${q}" aria-label="${q}" data-a="look:${k}:${k === 'tone' ? i : c.slice(1)}"></button>`).join('')}${k === 'tone' ? '' : `<input type="color" value="${l[k]}" data-look="${k}" title="Vlastní barva">`}</div>`, slide = (n, k, a, b) => `<div class="line"><span>${n}</span><input type="range" min="${a}" max="${b}" step=".05" value="${l[k]}" data-look="${k}"></div>`, sp = Hero.spec, arms = H.ZAMERENI[sp.k].zbrane, yes = k => l[k] !== false;
  return ['dock look', `${`<header><h2>${sp.name}</h2><button data-a="close">Hotovo</button></header>`}<div class="scroll"><h5>Zbraň</h5><div class="row">${arms.map(k => btn('weapon', k, H.ZBRANE[k].name, Postavy.weapon(sp.k, l.weapon) === k)).join('')}</div><h5>${sp.zbroj}</h5><div class="row">${btn('zbroj', yes('zbroj') ? 'ne' : 'ano', yes('zbroj') ? 'Svléknout' : 'Obléct', false)}${yes('zbroj') ? btn('helma', yes('helma') ? 'ne' : 'ano', yes('helma') ? 'Sundat pokrývku hlavy' : 'Nasadit pokrývku hlavy', false) : ''}<button class="${Postavy.boj ? 'on' : ''}" data-a="bojpostoj">Bojový postoj</button><button data-a="debug">Zkušební režim (F2)</button></div>${Postavy.isReady ? '' : `<p class="q">${Postavy.failed ? 'Postavu se nepodařilo načíst.' : 'Postava se ještě načítá.'}</p>`}<div class="row">${btn('sex', 'm', 'Muž', l.sex === 'm')}${btn('sex', 'z', 'Žena', l.sex === 'z')}<button data-a="lookzoom">${Postavy.close ? 'Celá postava' : 'Obličej'}</button></div>${row('Hlava', 'head', H.HEADS)}${cols('Pleť', 'tone', H.SKINS)}${row('Účes', 'hair', H.STYLES[l.sex])}${cols('Barva vlasů', 'hairC', H.HAIRC)}${l.sex === 'm' ? row('Vousy', 'beard', ['Oholený', 'Strniště', 'Plnovous']) + (l.beard ? cols('Barva vousů', 'beardC', H.HAIRC) : '') : ''}${cols('Oči', 'irisC', H.IRISC)}<h5>Postava</h5>${slide('Svaly', 'sval', -1, 1)}${slide('Váha', 'vaha', -1, 1)}${slide('Štíhlost', 'stihlost', 0, 1)}${slide('Výška', 'vyska', -1, 1)}${slide2()}</div>`];
};
const slide2 = () => `<div class="line"><span>Otočení</span><input type="range" min="-3.1" max="3.1" step=".05" value="${Postavy.turn ?? .35}" data-look="turn"></div>`;
Object.assign(Clicks, { look: (k, v) => { Postavy.set(k, ['head', 'tone', 'hair', 'beard'].includes(k) ? +v : ['hairC', 'beardC', 'irisC'].includes(k) ? '#' + v : ['zbroj', 'helma'].includes(k) ? v === 'ano' : v); }, bojpostoj: () => { Postavy.boj = !Postavy.boj; }, lookzoom: () => { Postavy.close = !Postavy.close; }, vzhled: () => { UI.page = null; UI.open('vzhled'); } });
addEventListener('input', e => { const k = e.target.dataset?.look; if (!k) return; const v = e.target.type === 'color' ? e.target.value : +e.target.value; if (k === 'turn') Postavy.turn = v; else Postavy.set(k, v); });
