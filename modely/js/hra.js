// Postava ve hře. Tenhle kus se při sestavení vloží do stejného uzávěru jako části z app.js (viz do-hry.ps1),
// takže vidí stejné proměnné: S vzhled, p kostra, Pohyby, leap(), sample(), gear(), phys a další.
// Úseky úderů: [začátek, konec] v kombinaci dané zbraně a jak dlouho má úder ve hře trvat.
const SEG = { mec: [[[.16, 1.04], .74], [[.98, 1.5], .6], [[1.5, 2.34], .78]], dlouhy: [[[.12, .96], .76], [[.92, 1.5], .62], [[1.34, 2.26], .8]], velky: [[[.3, 1.3], .9], [[1.45, 2.62], .95]], kladivo: [[[.35, 1.55], .95], [[2.0, 2.95], .9]], luk: [[[.75, 2.66], .95]], hul: [[[.15, .95], .74], [[1.05, 1.78], .74], [[1.9, 3.35], 1.0]] };
const act = { on: false, t: 0, seg: 0, was: 0, at: 9 }; let key = '', keyT = 0, moving = 0, ph = 0, inHand = false, yawWas = null, turnV = 0;
const keepPose = () => ({ G: p.G.map(q => q), h: [...p.Q[0]] });
const LEGS = /Hips|UpLeg|Leg|Foot|ToeBase/;
/** Spočítá postoj a zbraně podle toho, co se ve hře děje. st: { v, act, time, air, vy, swim, dive, fight, down, yaw } */
function play(st, dt) {
  clock += dt; const w = ZBRANE[S.weapon], clip = w.clip, C = clip ? Pohyby.C[clip] : null, segs = SEG[clip] || [[[0, .75], .75]];
  const swing = st.act >= 4 && st.act <= 6; if (swing && (act.was !== st.act || st.time < act.at - .03)) { act.seg = st.act === 6 && segs.length > 2 && st.big ? 2 : act.on || act.idle < 1.6 ? (act.seg + 1) % segs.length : 0; act.on = true; act.t = 0; act.idle = 0; eff.trail = []; eff.fired = false; eff.cast = 0; } act.was = swing ? st.act : 0; act.at = st.time; act.idle = (act.idle ?? 9) + dt;
  const [[a, b], dur] = segs[act.seg % segs.length]; if (act.on) { act.t += dt; if (act.t >= dur) act.on = false; }
  const now = st.down ? 'smrt' : st.swim ? 'plave' : st.dive ? 'sipka' : st.air ? st.v > 2.6 ? 'let' : 'skok' : st.v > 2.7 ? 'beh' : st.v > .45 ? 'chuze' : 'stoj';
  if (now !== key) { if (key && p.G) { snap = keepPose(); fade = 0; } keyT = 0; key = now; mem = null; } keyT += dt; const ready = (st.fight || act.on) && !['smrt', 'plave', 'sipka'].includes(now); moving += ((now === 'beh' || now === 'chuze' || st.air ? 1 : 0) - moving) * Math.min(1, dt * 10);
  // nohy a celé tělo podle pohybu
  const empty = { ...armOpt(ZBRANE.nic, null, true), air: false, mem: (memL ||= {}), dt };
  if (now === 'smrt') Pohyby.apply(p, Pohyby.at(Pohyby.C.smrt, Math.min(1.1, keyT)), { ...empty, air: true });
  else if (now === 'sipka') { const s = Pohyby.at(Pohyby.C.sipka, Math.max(1.45, Math.min(2.1, 1.75 - st.vy * .035))); s.root = [0, 0, 0]; Pohyby.apply(p, s, { ...empty, air: true }); }
  else if (now === 'plave') { const s = Pohyby.at(Pohyby.C.sipka, 3.2), k = clock * (st.v > .5 ? 9 : 4), r = Math.sin(clock * (st.v > .5 ? 3.2 : 1.6)); s.root = [0, -.35, 0]; s.rr = [0, st.v > .5 ? 1.35 : .35]; s.lf = [.08, Math.sin(k) * .16, 0, .04, .9]; s.rf = [-.08, -Math.sin(k) * .16, 0, .04, .9]; const o = st.v > .5 ? .5 + .5 * r : .2, y = 2.2 - o * .9; s.g = [-.1 - o * .42, y, .25 + o * .1]; s.l = [.1 + o * .42, y, .25 + o * .1]; s.hd = [0, st.v > .5 ? -.55 : 0]; Pohyby.apply(p, s, { ...empty, air: true }); }
  else if (now === 'stoj') Pohyby.apply(p, Pohyby.stand(inHand || w.carry ? S.weapon : 'nic', S.sex, clock, p.handX), { ...armOpt(w, null, true), air: false, mem: (memL ||= {}), dt });
  else {
    let s; if (now === 'let') { leap(0); run.air = Math.max(.25, Math.min(.72, .5 - st.vy * .035)); s = leap(0); run.air = -1; run.wait = 9; s.lift = null; } else if (now === 'skok') { s = sample('skok', .78); s.lift = null; } else { const c = p.clips[now], n = c.speed * p.leg; ph += dt * Math.max(.7, Math.min(1.75, st.v / n)); s = sample(now, ph); }
    const hold = w.mesh && inHand && !ready && (S.weapon === 'mec' || w.carry), axisOf = () => { const g = p.gripOf('Right'), f = v3.norm(v3.sub(p.Q[p.at.RightHand], p.Q[p.at.RightForeArm])); return v3.norm(v3.add(v3.add([0, 0, 0], g.y, .85), f, .35)); };
    p.solve(s, [0, 0], hold ? q => { let ax = axisOf(); if (w.carry) ax = v3.norm(v3.add(ax, [0, 1, 0], 2.4)); q.hold('Right', ax); } : null); Pohyby.guard(p, memL ||= {}, dt); p.fingers([.3, hold ? 1 : .3]); p.place();
  }
  // horní polovina těla: střeh nebo úder, nohy přitom běží dál
  let t = 0, end = 1, A = null; if (ready && C) {
    A = C; end = C.end; t = act.on ? a + (b - a) * Math.min(1, act.t / dur) : S.weapon === 'luk' ? 0 : .001; const base = keepPose(), s = Pohyby.at(C, t); if (!act.on) { const q = Math.sin(clock * 1.9) * .006; s.g = [s.g[0], s.g[1] + q, s.g[2]]; } if (st.act === 7) { s.pel = [0, -.16, 0]; s.ch = [s.ch[0] * .5, .2, 0]; } Pohyby.apply(p, s, { ...armOpt(w, C, false), air: false, mem: (memU ||= {}), dt });
    if (moving > .01) { const m = ease(moving); p.names.forEach((n, i) => { if (LEGS.test(n)) p.G[i] = Q.slerp(p.G[i], base.G[i], m); }); p.Q[0] = v3.mix(p.Q[0], base.h, m); p.place(); }
  } else memU = null;
  if (st.act === 8 && st.time < .35 && !st.down) { const k = Math.sin(st.time / .35 * Math.PI) * .16, i = ['Spine1', 'Spine2', 'Neck', 'Head'].map(n => p.at[n]), r = Q.axis(1, 0, 0, -k); p.names.forEach((n, j) => { if (!LEGS.test(n) && n !== 'Spine') p.G[j] = Q.mul(r, p.G[j]); }); p.place(); }
  if (fade < 1 && snap) { fade = Math.min(1, fade + dt / .2); const e = ease(fade); p.G = p.G.map((q, i) => Q.slerp(snap.G[i], q, e)); p.Q[0] = v3.mix(snap.h, p.Q[0], e); p.place(); }
  const hands = ready || now === 'stoj' && (w.carry || keyT < .1 && inHand); inHand = ready || w.carry && now !== 'smrt' && now !== 'plave' && now !== 'sipka';
  gear({ w, A: A || (w.bow ? Pohyby.C.luk : null), t, end, fightNow: !!A, idle: false, inHand, dt, clip, show: now !== 'plave' }); fight.t = t; effects(dt); eff.orbs = []; eff.wave = null;
  // vlasy, mrkání a pohled
  if (yawWas !== null && dt > 0) { const d2 = Math.atan2(Math.sin(st.yaw - yawWas), Math.cos(st.yaw - yawWas)) / dt; turnV += (Math.max(-6, Math.min(6, d2)) - turnV) * Math.min(1, dt * 8); } yawWas = st.yaw; const wind = [-turnV * 1.6 + Math.sin(clock * 1.3) * .5, st.air ? -st.vy * .8 : 0, -st.v * 1.3 + Math.sin(clock * .9) * .4]; APP.off = phys ? phys.step(p, Math.min(.05, dt || .016), wind) : null; if (S.cape) cape.step(p, Math.min(.05, dt || .016), wind);
  tBlink -= dt; if (tBlink < 0) { blink += dt / .07; if (blink >= 2) { blink = 0; tBlink = 1.8 + Math.random() * 3.5; } } tLook -= dt; if (tLook < 0) { tLook = .8 + Math.random() * 2.4; look = [(Math.random() - .5) * .2, (Math.random() - .5) * .08]; }
}
let memL = null, memU = null, things = [], hq = new Float32Array(8), uBl = 0, uSeg = 30;
/** Připraví buňky pro tenhle snímek: kosti, vlasy a seznam zbraní. */
function ready(model) {
  for (let b = 0; b < p.names.length; b++) dq(b, boneData, b * 8); p.twists().forEach(([q, b], i) => dq(b, boneData, (p.names.length + i) * 8, q)); dq(p.at.Head, hq, 0); const bl = blink > 1 ? 2 - blink : blink; uBl = (S.sex === 'm' ? .05 : .11) + .89 * Math.min(1, bl); uSeg = phys ? 1 / phys.step1 : 30;
  things = []; for (const [k, m] of APP.list) if (k === 'luk') { const { o, tip } = Zbrane.bow(APP.pull), nock = eff.nock || [0, 0, tip[0][2]]; for (const q of tip) Zbrane.tube(o, q, nock, .0011); things.push([o, M4.mul(model, m)]); } else things.push([items[k], M4.mul(model, m)]); if (eff.arrow) { const a = eff.arrow, y = v3.norm(a.v), z = v3.cross(a.x, y); things.push([items.sip, M4.mul(model, M4.frame(v3.add(a.at, y, -.3), a.x, y, z))]); } if (S.cape && cape.x) things.push([cape.mesh(), model]);
  gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, offTex); { const o = APP.off || zero, n = phys && APP.off ? phys.n : 1, m = phys && APP.off ? phys.m : 12; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, m, n, 0, gl.RGBA, gl.FLOAT, o.subarray(0, m * n * 4)); }
}
const each = f => { for (const [it, m] of things) { let v, n; if (Array.isArray(it)) { n = dynamic(it); v = dyn.v; } else { v = it.v; n = it.n; } f(m); gl.bindVertexArray(v); gl.drawArrays(gl.TRIANGLES, 0, n); } };
/** Vrhne stín do stínové mapy hry. */
function shadowPass(SL, model) { const P = K.P; K.use(P.dBody, { uM: SL, uModel: model, uB: boneData, uBlink: uBl }); gl.bindVertexArray(body.v); gl.drawElements(gl.TRIANGLES, sit.tri.length, gl.UNSIGNED_INT, 0); each(m => K.use(P.dItem, { uM: SL, uW: m })); K.use(P.dHair, { uM: SL, uModel: model, uH: hq, uOff: 13 }); gl.bindVertexArray(hair.v); gl.drawElements(gl.LINES, hair.n, gl.UNSIGNED_INT, 0); gl.bindVertexArray(null); }
/** Nakreslí postavu. env = světlo a textury hry, VP kamera, model poloha vůči kameře. */
function scenePass(VP, model, env, px) {
  const P = K.P, sk = tex[S.sex === 'm' ? S.tone > 5 ? 'm3' : 'm2' : S.tone > 5 ? 'z3' : 'z0'], h0 = p.J[p.at.Head], top = at(model, p.point(p.at.Head, v3.add(h0, [0, .09, .01]))), ey = p.eyes, face = [0, (ey[0][1] + ey[1][1]) / 2 - .035, ey[0][2] + .02, 0], base = { ...env, uM: VP, uModel: model, uEye: [0, 0, 0], uClay: 0, uBlink: uBl };
  [sk, tex['n' + S.sex], tex['c' + S.sex]].forEach((q, i) => { gl.activeTexture(gl.TEXTURE10 + i); gl.bindTexture(gl.TEXTURE_2D, q); });
  K.use(P.body, { ...base, uB: boneData, uKuze: 10, uN: 11, uG: 12, uSkin: lin(SKINS[S.tone][1]).map((v, i) => v * (S.tone < 2 ? [.56, .5, .47][i] : .56)), uDark: S.tone > 5 ? 1 : 0, uTint: HAIR_UNDER(), uMus: S.sex === 'm' ? 1 + Math.max(0, S.sval) * 1.5 + Math.min(0, S.sval) * .6 : 1 + S.sval * .5, uBrd: lin(S.beardC), uCloth: S.cloth, uK: body.k, uBody: [body.R.hip, body.R.leg, body.R.arm, body.R.chest], uSex: S.sex === 'z' ? 1 : 0, uUnder: lin(S.hairC), uFace: face, uSweat: 0, uEyeP: [Math.abs(ey[0][0]), ey[0][1], ey[0][2], body.eyeR], uCheek: p.cheek }); gl.bindVertexArray(body.v); gl.drawElements(gl.TRIANGLES, sit.tri.length, gl.UNSIGNED_INT, 0);
  gl.bindVertexArray(ball.v); for (const q of ey) { K.use(P.eye, { ...base, uH: hq, uC: q, uR: body.eyeR, uLook: [look[0] + (q[0] > 0 ? 1 : -1) * p.gaze[0], look[1] + p.gaze[1]], uIris: lin(S.irisC).map(v => v * .42) }); gl.drawElements(gl.TRIANGLES, ball.n, gl.UNSIGNED_SHORT, 0); }
  each(m => K.use(P.item, { ...base, uW: m, uGlow: APP.glow || 0 })); K.use(P.hair, { ...base, uH: hq, uOff: 13, uSeg, uPx: px, uHair: lin(S.hairC), uBeard: lin(S.beardC), uTop: top, uThin: 1 }); gl.bindVertexArray(hair.v); gl.drawElements(gl.TRIANGLES, hair.n, gl.UNSIGNED_INT, 0); K.use(P.hair, { uHair: [.008, .006, .005], uBeard: [.008, .006, .005], uThin: 0 }); gl.bindVertexArray(lash.v); gl.drawElements(gl.TRIANGLES, lash.n, gl.UNSIGNED_INT, 0); gl.bindVertexArray(null);
}
/** Stopa zbraně a záře hole, přičítá se k hotové scéně. */
function glowPass(VP, model, right, up, power) {
  const P = K.P, T = eff.trail, o = []; if (T.length > 1) for (let i = 1; i < T.length; i++) { const q = j => { const f = (j / T.length) ** 2 * .22 * power, l = f * Math.min(1, v3.len(v3.sub(T[i][0], T[i - 1][0])) * 14), c2 = ZBRANE[S.weapon].magic ? [.3, .75, 1] : [.9, .86, .78]; return [[...at(model, T[j][0]), ...c2, l], [...at(model, T[j][1]), ...c2, 0]]; }, [a1, b1] = q(i - 1), [a2, b2] = q(i); o.push(...a1, ...b1, ...a2, ...a2, ...b1, ...b2); }
  if (o.length) { gl.bindBuffer(gl.ARRAY_BUFFER, dyn.tb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(o), gl.DYNAMIC_DRAW); K.use(P.trail, { uM: VP }); gl.bindVertexArray(dyn.tv); gl.drawArrays(gl.TRIANGLES, 0, o.length / 7); } if (APP.glow > .02 && fight.frame) { K.use(P.orb, { uM: VP, uC: at(model, at(fight.frame, [0, .71, 0])), uX: right, uY: up, uR: .1 + APP.glow * .22, uCol: [.25, .7, 1, .35 + APP.glow], uRing: 0 }); gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.bindVertexArray(null);
}
/** Nový vzhled. Přepočítá jen to, co se změnilo. */
function dress(o) { const was = JSON.stringify([S.sex, S.head, S.hair, S.beard, S.sval, S.vaha, S.stihlost, S.vyska]), sliders = ['sval', 'vaha', 'stihlost', 'vyska'], only = Object.keys(o).every(k => sliders.includes(k) || o[k] === S[k]) && hairGeo; Object.assign(S, o); if (S.sex === 'z') S.beard = 0; S.hair = Math.min(S.hair, Vlasy.STYLES[S.sex].length - 1); if (!ZBRANE[S.weapon]) S.weapon = 'mec'; if (!hairGeo || JSON.stringify([S.sex, S.head, S.hair, S.beard, S.sval, S.vaha, S.stihlost, S.vyska]) !== was) { shape(!only); snap = null; fade = 1; mem = memL = memU = null; } }
