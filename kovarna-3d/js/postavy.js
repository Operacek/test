'use strict';
/**
 * Hrdinové ve hře: propojuje modul Hrdina (hrdinove.js, vyrábí ho modely/do-hry.ps1) s hráčem, družinou, ukládáním a nabídkou vzhledu.
 * Než se načtou, nebo kdyby se načíst nepodařilo, kreslí hra původní postavy z living.js.
 */
const LOOK0 = { sex: 'm', head: 0, tone: 2, hair: 0, hairC: '#3b281d', beardC: '#3b281d', irisC: '#5f7f96', beard: 1, sval: .2, vaha: 0, stihlost: 0, vyska: 0, weapon: 'mec', cape: false };
/** Zbraně podle povolání, první je výchozí. */
const ARMS_OF = [['mec', 'kladivo'], ['velky', 'dlouhy', 'luk'], ['hul']];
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
  /** Zbraň hráče: co si vybral, pokud to jeho povolání umí. */
  weapon(cls, want) { const l = ARMS_OF[cls] || ARMS_OF[0]; return l.includes(want) ? want : l[0]; },
  put(h, x, y, z, yaw) { this.list.push({ h, x, y, z, yaw }); },
  /** Hráč. Vrací false, dokud hrdinové nejsou načtení. */
  player(dt, at, face) {
    if (!this.isReady) return false; const p = Game.player, w = Game.world, v = Hero.v, h = this.me, wp = this.weapon(v.class, Hero.look?.weapon); if (h.S.weapon !== wp) h.S.weapon = wp; const s = Math.hypot(p.vx, p.vz), sea = w.p.sea, deep = p.y < sea - 1.05, high = p.y - w.height(p.x, p.z), isOver = !p.ground && w.height(p.x, p.z) < sea - 1.6 && p.y > sea - .3 && p.vy < -4.5;
    const fight = Hero.mobs.some(m => !m.dead && m.act >= 2 && Math.hypot(m.x - p.x, m.z - p.z) < 14) || !!v.target && Hero.mobs.some(m => m.id === v.target && !m.dead && Math.hypot(m.x - p.x, m.z - p.z) < 18);
    this.airT = p.ground || deep ? 0 : (this.airT || 0) + dt; h.play({ v: s, act: v.down ? 9 : v.act, time: v.time, big: v.act === 6, air: this.airT > .07, vy: p.vy, swim: deep, dive: isOver, fight: fight && !p.ride, down: v.down > 0, yaw: face }, dt); this.put(h, at[0], at[1], at[2], face + Math.PI); return true;
  },
  /** Společníci z družiny mají stejné postavy, každý svůj vzhled. */
  ally(i, a, dt) {
    if (!this.isReady) return false; this.allies ||= []; const LOOKS = [{ sex: 'z', head: 0, tone: 4, hair: 0, hairC: '#17130f', irisC: '#5b3a22' }, { sex: 'm', head: 1, tone: 1, hair: 1, hairC: '#a04a22', beardC: '#a04a22', beard: 2, sval: .5 }]; const h = this.allies[i] ||= this.create(LOOKS[i % 2]); h.S.weapon = this.weapon(a.class); const o = h.was || a, v = dt > 0 ? Math.min(9, Math.hypot(a.x - o.x, a.z - o.z) / dt) : 0; h.v = lerp(h.v || 0, v, Math.min(1, dt * 8)); h.was = { x: a.x, z: a.z }; h.play({ v: h.v, act: a.down ? 9 : a.act, time: a.time, big: false, air: false, vy: 0, fight: a.act >= 3, down: a.down > 0, yaw: a.yaw }, dt); this.put(h, a.x, a.y, a.z, a.yaw + Math.PI); return true;
  },
  // ---------- vykreslení, volá ho Gfx.render ----------
  begin(eye) { for (const q of this.list) { const c = Math.cos(q.yaw), s = Math.sin(q.yaw); q.m = new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, q.x - eye[0], q.y - eye[1], q.z - eye[2], 1]); q.h.ready(q.m); } },
  shadow(SM) { for (const q of this.list) if (Math.hypot(q.m[12], q.m[14]) < 60) q.h.shadowPass(SM, q.m); },
  scene(VP, fov) { if (!this.list.length) return; const { gl } = Gfx, env = { uShadow: 5 }; for (const k in Gfx.shared) env[k.replace('[0]', '')] = Gfx.shared[k]; gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, Gfx.shadowTex); for (const q of this.list) q.h.scenePass(VP, q.m, env, 2 * Math.tan(fov / 2) / Gfx.h); },
  glow(VP, right, up) { if (!this.list.length) return; const { gl } = Gfx; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); for (const q of this.list) q.h.glowPass(VP, q.m, right, up, 1); gl.depthMask(true); gl.disable(gl.BLEND); this.list = []; },
  // ---------- nabídka vzhledu ----------
  set(k, v) { const look = Hero.look = { ...LOOK0, ...Hero.look, [k]: v }; if (k === 'sex') Object.assign(look, { hair: 0, sval: v === 'z' ? 0 : .2 }); this.me?.dress(look); },
  /** Kamera před postavou, když je otevřený vzhled. Myší nebo šipkami se otáčí. */
  view() { const p = Game.player, a = Hero.face + Math.PI + (this.turn ?? .35), d = this.close ? .95 : 3.1, y = this.close ? 1.62 * (this.me?.tall || 1.8) / 1.8 : 1.02, x = Math.sin(a), z = Math.cos(a), side = this.close ? .22 : .75; const eye = [p.x + x * d - z * side, p.y + y + .04, p.z + z * d + x * side]; eye[1] = Math.max(eye[1], Game.world.height(eye[0], eye[2]) + .3); const t = [p.x - z * side, p.y + y, p.z + x * side], dx = t[0] - eye[0], dy = t[1] - eye[1], dz = t[2] - eye[2]; return { eye, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; },
};
Pages.vzhled = () => {
  const l = { ...LOOK0, ...Hero.look }, H = Hrdina, btn = (k, v, n, on) => `<button class="${on ? 'on' : ''}" data-a="look:${k}:${v}">${n}</button>`, row = (n, k, list) => `<h5>${n}</h5><div class="row">${list.map((q, i) => btn(k, i, q, l[k] === i)).join('')}</div>`, cols = (n, k, list) => `<h5>${n}</h5><div class="row tint">${list.map(([q, c], i) => `<button class="sw ${(k === 'tone' ? l.tone === i : l[k] === c) ? 'on' : ''}" style="background:${c}" title="${q}" aria-label="${q}" data-a="look:${k}:${k === 'tone' ? i : c.slice(1)}"></button>`).join('')}${k === 'tone' ? '' : `<input type="color" value="${l[k]}" data-look="${k}" title="Vlastní barva">`}</div>`, slide = (n, k, a, b) => `<div class="line"><span>${n}</span><input type="range" min="${a}" max="${b}" step=".05" value="${l[k]}" data-look="${k}"></div>`, arms = ARMS_OF[Hero.v.class] || ARMS_OF[0];
  return ['dock look', `${`<header><h2>Vzhled hrdiny</h2><button data-a="close">Hotovo</button></header>`}<div class="scroll">${Postavy.isReady ? '' : `<p class="q">${Postavy.failed ? 'Postavu se nepodařilo načíst.' : 'Postava se ještě načítá.'}</p>`}<div class="row">${btn('sex', 'm', 'Muž', l.sex === 'm')}${btn('sex', 'z', 'Žena', l.sex === 'z')}<button data-a="lookzoom">${Postavy.close ? 'Celá postava' : 'Obličej'}</button></div>${row('Hlava', 'head', H.HEADS)}${cols('Pleť', 'tone', H.SKINS)}${row('Účes', 'hair', H.STYLES[l.sex])}${cols('Barva vlasů', 'hairC', H.HAIRC)}${l.sex === 'm' ? row('Vousy', 'beard', ['Oholený', 'Strniště', 'Plnovous']) + (l.beard ? cols('Barva vousů', 'beardC', H.HAIRC) : '') : ''}${cols('Oči', 'irisC', H.IRISC)}<h5>Postava</h5>${slide('Svaly', 'sval', -1, 1)}${slide('Váha', 'vaha', -1, 1)}${slide('Štíhlost', 'stihlost', 0, 1)}${slide('Výška', 'vyska', -1, 1)}${slide2()}<h5>Zbraň</h5><div class="row">${arms.map(k => btn('weapon', k, H.ZBRANE[k].name, Postavy.weapon(Hero.v.class, l.weapon) === k)).join('')}</div></div>`];
};
const slide2 = () => `<div class="line"><span>Otočení</span><input type="range" min="-3.1" max="3.1" step=".05" value="${Postavy.turn ?? .35}" data-look="turn"></div>`;
Object.assign(Clicks, { look: (k, v) => { Postavy.set(k, ['head', 'tone', 'hair', 'beard'].includes(k) ? +v : ['hairC', 'beardC', 'irisC'].includes(k) ? '#' + v : v); }, lookzoom: () => { Postavy.close = !Postavy.close; }, vzhled: () => { UI.page = null; UI.open('vzhled'); } });
addEventListener('input', e => { const k = e.target.dataset?.look; if (!k) return; const v = e.target.type === 'color' ? e.target.value : +e.target.value; if (k === 'turn') Postavy.turn = v; else Postavy.set(k, v); });
