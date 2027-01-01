// Postava ve hře. Tenhle kus se při sestavení vloží do stejného uzávěru jako části z app.js (viz do-hry.ps1),
// takže vidí stejné proměnné: S vzhled, p kostra, Pohyby, leap(), sample(), gear(), phys a další.
// Úseky úderů v kombinaci dané zbraně: [začátek, konec, okamžik zásahu]. Jak dlouho úder trvá, určuje hra (st.pace).
const SEG = { mec: [[.16, 1.2, .64], [1.06, 1.62, 1.28], [1.5, 2.72, 1.94]], dlouhy: [[.12, 1.12, .54], [1.04, 1.6, 1.22], [1.4, 2.6, 1.87]], velky: [[.3, 1.5, .96], [1.5, 3.0, 2.17]], kladivo: [[.35, 1.95, 1.16], [1.95, 3.15, 2.61]], luk: [[.75, 2.66, 2.37]], hul: [[.15, .95, .64], [1.05, 1.78, 1.46], [1.9, 3.35, 2.98]], hulka: [[.1, .9, .42], [.82, 1.62, 1.14], [1.6, 2.9, 2.14]], kniha: [[.08, .96, .46], [.84, 1.7, 1.2], [1.65, 3.0, 2.24]], kuse: [[.06, 1.75, .125]] };
/** Čas v záznamu úderu: nápřah se zrychluje až do zásahu, potom pohyb dojíždí. hit = v jaké části úderu přijde zásah. */
const whip = ([a, b, h], x, hit) => x < hit ? a + (h - a) * (x / hit) ** 1.5 : h + (b - h) * (1 - (1 - (x - hit) / (1 - hit)) ** 1.15);
const act = { on: false, t: 0, seg: 0, was: 0, at: 9, dur: .7 }; let key = '', keyT = 0, moving = 0, ph = 0, inHand = false, yawWas = null, turnV = 0, upWas = '', cut = null, cutT = 1, cutL = .1, cutAll = false, lastSide = 0, rollY = 0;
const keepPose = () => ({ G: p.G.map(q => q), h: [...p.Q[0]] });
const LEGS = /Hips|UpLeg|Leg|Foot|ToeBase/;
// Úskok: kotoul po směru pohybu a odskok vzad, při kterém hrdina nespustí oči z nepřítele. Čas 0 až 1 je celý úskok.
const ROLL = Pohyby.clip([
  [0, { rr: [0, .12], pel: [0, -.14, .04], pr: [0, .22, 0], ch: [0, .3, 0], hd: [0, .1], lf: [.1, .24, .05, 0, .1], rf: [-.1, -.3, -.1, .02, .5], g: [-.28, .95, .42], d: [-.3, .2, -.9], l: [.28, .95, .42], ld: [.2, .9, -.3], cr: [1], cl: [.5] }],
  [.16, { rr: [0, .75], pel: [0, -.12, .05], pr: [0, .3, 0], ch: [0, .5, 0], hd: [0, .35], lf: [.1, -.05, 0, .05, .7], rf: [-.1, -.4, 0, .12, .9], g: [-.26, 1.2, .72], l: [.24, 1.24, .74] }],
  [.34, { rr: [0, 2.15], pel: [0, -.36, 0], pr: [0, .4, 0], ch: [0, .95, 0], hd: [0, .75], lf: [.1, .12, 0, .16, .5], rf: [-.1, .0, 0, .14, .6], g: [-.3, .86, .44], l: [.24, .8, .5] }],
  [.58, { rr: [0, 4.35], pel: [0, -.42, 0], pr: [0, .4, 0], ch: [0, .95, 0], hd: [0, .7], lf: [.1, .2, 0, .14, .2], rf: [-.1, .12, 0, .12, .3], g: [-.3, .74, .42], l: [.24, .7, .46] }],
  [.76, { rr: [0, 5.72], pel: [0, -.42, .02], pr: [0, .4, 0], ch: [0, .7, 0], hd: [0, .2], lf: [.11, .3, .05, .02, 0], rf: [-.1, -.02, -.05, .06, .4], g: [-.34, .86, .4], l: [.3, .9, .46] }],
  [1, { rr: [0, 6.283], pel: [0, -.12, .06], pr: [-.1, .16, 0], ch: [-.1, .2, 0], hd: [0, 0], lf: [.1, .36, .05, 0, 0], rf: [-.1, -.34, -.1, .04, .5], g: [-.3, 1.0, .36], l: [.3, 1.02, .34] }]], { air: true });
const BACK = Pohyby.clip([
  [0, { pel: [0, -.16, -.03], pr: [-.12, .2, 0], ch: [-.12, .24, 0], hd: [0, 0], lf: [.11, .2, .1, 0, 0], rf: [-.11, -.14, -.2, 0, .2], g: [-.32, .98, .4], d: [-.3, .6, .6], l: [.32, 1.0, .4], ld: [0, 1, .2], cr: [1], cl: [.5] }],
  [.16, { root: [0, .05, 0], pel: [0, -.03, -.07], pr: [-.15, -.14, 0], ch: [-.18, -.1, 0], lf: [.11, .42, .1, .0, .45], rf: [-.11, .2, -.1, .0, .5], g: [-.44, 1.16, .5], l: [.46, 1.2, .48] }],
  [.42, { root: [0, .42, 0], pel: [0, -.06, -.02], pr: [-.18, .12, 0], ch: [-.2, .26, 0], lf: [.13, .34, .1, .3, .25], rf: [-.13, .04, -.1, .24, .4], g: [-.52, 1.2, .32], l: [.54, 1.24, .34] }],
  [.66, { root: [0, .07, 0], pel: [0, -.14, .0], pr: [-.25, .16, 0], ch: [-.25, .24, 0], lf: [.13, .34, .15, .06, -.1], rf: [-.14, -.36, -.4, .02, .35], g: [-.44, 1.06, .4], l: [.46, 1.1, .42] }],
  [.84, { root: [0, 0, 0], pel: [0, -.29, -.04], pr: [-.3, .3, 0], ch: [-.3, .4, 0], lf: [.14, .36, .2, 0, 0], rf: [-.16, -.42, -.6, 0, .2], g: [-.38, .86, .42], l: [.38, .8, .44] }],
  [1, { pel: [0, -.13, 0], pr: [-.25, .08, 0], ch: [-.3, .12, 0], lf: [.12, .22, .12, 0, 0], rf: [-.14, -.24, -.6, 0, 0], g: [-.3, 1.05, .38], l: [.32, 1.04, .3] }]], { air: true });
/** Nejnižší místo těla: při kotoulu se podle něj postava přisadí k zemi, ať je zrovna na zádech, nebo na nohou. */
const SOFT = { Head: .11, Neck: .08, Spine2: .13, Spine1: .13, Hips: .13, LeftLeg: .06, RightLeg: .06, LeftArm: .07, RightArm: .07, LeftForeArm: .05, RightForeArm: .05, LeftHand: .04, RightHand: .04 };
const lowest = () => { let m = 9; for (const n in SOFT) m = Math.min(m, p.Q[p.at[n]][1] - SOFT[n]); for (const n of ['LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase']) m = Math.min(m, p.Q[p.at[n]][1] - p.J[p.at[n]][1]); return m; };
const raise = y => { for (const q of p.Q) q[1] += y; };
/** Nakloní celé tělo kolem země: dopředu podle zrychlení, do strany podle zatáčky. Chodidla zůstanou, kde byla. */
const tilt = (a, r) => { if (Math.abs(a) + Math.abs(r) < .004) return; const feet = ['LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase'].map(n => p.at[n]), y = () => Math.min(...feet.map(i => p.Q[i][1] - p.J[i][1])), y0 = y(), q = Q.mul(Q.axis(1, 0, 0, a), Q.axis(0, 0, 1, -r)); p.G = p.G.map(g => Q.mul(q, g)); p.Q[0] = Q.rot(q, p.Q[0]); p.place(); raise(y0 - y()); };
const upper = (q, skip = /Spine$/) => { p.names.forEach((n, i) => { if (!LEGS.test(n) && !skip.test(n)) p.G[i] = Q.mul(q, p.G[i]); }); p.place(); };
/** Běh s delším krokem: výkyv stehen, holení a paží se zvětší m-krát. Výška těla se pro každé m spočítá jednou. */
const SWING = [['LeftUpLeg', 1], ['LeftLeg', 1], ['LeftFoot', .6], ['RightUpLeg', 1], ['RightLeg', 1], ['RightFoot', .6], ['LeftArm', 1.2], ['LeftForeArm', 1.1], ['RightArm', 1.2], ['RightForeArm', 1.1]];
const widen = (s, m) => { const K = d.keys, X = Q.rot(s.G[K.indexOf('Hips')], [1, 0, 0]); for (const [n, w] of SWING) { const k = K.indexOf(n), g = s.G[k], a = 2 * Math.atan2(g[0] * X[0] + g[1] * X[1] + g[2] * X[2], g[3]), b = Math.atan2(Math.sin(a), Math.cos(a)); s.G[k] = Q.norm(Q.mul(Q.axis(...X, b * (m - 1) * w), g)); } return s; };
function stride(t, m) {
  m = Math.round(m * 20) / 20; const c = p.clips.beh, k = 'beh' + m; const top = p.ground[k] ??= (() => { let y = -9; for (let f = 0; f < c.n - 1; f++) { const s = widen(p.sample('beh', f / 30), m); s.lift = null; p.solve(s, [0, 0]); y = Math.max(y, -p.low); } return y; })();
  const s = widen(p.sample('beh', t), m); s.lift = top; return s;
}
/** Zbraň podle toho, co má hrdina opravdu nasazené. S.bezZbrane a S.bezStitu nastavuje hra, pohyby úderů zůstávají stejné. */
const bezeho = new Map(), vRuce = () => { const b = ZBRANE[S.weapon], z = !!S.bezZbrane, s = !!S.bezStitu && !!b.stit; if (!z && !s) return b; const k = S.weapon + z + s; if (!bezeho.has(k)) bezeho.set(k, z ? { name: b.name, clip: b.clip, stit: s ? undefined : b.stit } : { ...b, stit: undefined }); return bezeho.get(k); };
/**
 * Spočítá postoj a zbraně podle toho, co se ve hře děje.
 * st: v rychlost, side úhel pohybu proti pohledu, act, time, pace délka úderu, air, vy, swim, dive, fight, down, yaw,
 *     dodge null nebo { t: 0 až 1, back }, lean [dopředu, do strany], land síla dopadu 0 až 1
 */
function play(st, dt) {
  clock += dt; const w = vRuce(), clip = w.clip, C = clip ? Pohyby.C[clip] : null, segs = SEG[clip] || [[0, .75, .3]], hit = w.bow ? .55 : w.kuse ? .08 : .34, lehka = w.clip === 'mec' && !w.stit || w.clip === 'hulka' || w.carry, postoj = w.carry ? 'hul' : w.clip === 'hulka' ? 'mec' : w.kuse || w.kniha || !clip ? 'nic' : clip;
  const swing = st.act >= 4 && st.act <= 6 && !st.dodge, snapCut = (len, all = false) => { if (p.G) { cut = keepPose(); cutAll = all || cutAll && cutT < 1; cutL = cutAll ? Math.max(len, .16) : len; cutT = 0; } };
  if (swing && (act.was !== st.act || st.time < act.at - .03)) { act.seg = st.act === 6 && segs.length > 2 && st.big ? 2 : act.on || act.idle < 1.2 ? (act.seg + 1) % segs.length : 0; act.on = true; act.t = 0; act.idle = 0; act.dur = Math.max(.42, (st.pace || .7) * 1.06); eff.trail = []; eff.fired = false; eff.cast = 0; snapCut(.09); } act.was = swing ? st.act : 0; act.at = st.time; act.idle = (act.idle ?? 9) + dt;
  const seg = segs[act.seg % segs.length]; if (act.on) { act.t += dt; if (act.t >= act.dur || st.dodge) { act.on = false; snapCut(.2); } }
  const now = st.jizda ? 'jizda' : st.down ? 'smrt' : st.dodge ? 'uskok' : st.swim ? 'plave' : st.dive ? 'sipka' : st.air ? st.v > 2.6 ? 'let' : 'skok' : st.v > 2.7 ? 'beh' : st.v > .45 ? 'chuze' : 'stoj';
  if (now !== key) { if (key && p.G) { snap = keepPose(); fade = 0; } keyT = 0; key = now; mem = null; } keyT += dt;
  const ready = (st.fight || act.on) && !['smrt', 'plave', 'sipka', 'uskok', 'jizda'].includes(now), isLoose = now === 'beh' && !act.on && act.idle > .75 && lehka, guard = ready && !isLoose; moving += ((now === 'beh' || now === 'chuze' || st.air ? 1 : 0) - moving) * Math.min(1, dt * 14);
  // v boji se dá běžet do stran a couvat: trup míří na nepřítele, nohy jdou po směru pohybu
  let side = act.on && (now === 'beh' || now === 'chuze' || now === 'let') ? st.side || 0 : 0; const isBack = Math.abs(side) > (lastSide ? 1.75 : 2.0); if (isBack) side -= Math.sign(side) * Math.PI; if (isBack !== !!lastSide) snapCut(.16, true); lastSide = isBack ? 1 : 0; // přechod do couvání: nohy se přetočí plynule
  // nohy a celé tělo podle pohybu
  const empty = { ...armOpt(ZBRANE.nic, null, true), air: false, mem: (memL ||= {}), dt }, dip = st.land || 0;
  if (now === 'smrt') Pohyby.apply(p, Pohyby.at(Pohyby.C.smrt, Math.min(1.1, keyT)), { ...empty, air: true });
  else if (now === 'jizda') { const c = st.jizda, f = c.faze ?? 1; let s; if (f < 1) { const id = [S.sex, p.tall, c.typ, c.sedlo[1].toFixed(2), c.stuj].join(); if (nastupId !== id) { nastupId = id; nastupC = Jizda.nastup(p, c); } s = Pohyby.at(nastupC, f); } else s = Jizda.sed(p, c); Pohyby.apply(p, s, { guard: false, two: 0, left: f > .9, both: false, bow: false, right: f > .9 ? undefined : false, len: null, air: true, mem: (memL ||= {}), dt }); APP.postroj = Jizda.vystroj(p, c); }
  else if (now === 'uskok') { const u = st.dodge.t, held = w.mesh && inHand; Pohyby.apply(p, Pohyby.at(st.dodge.back ? BACK : ROLL, u), { guard: false, two: 0, left: held && !!w.bow, both: false, bow: !!w.bow, right: held && !w.bow ? undefined : false, len: null, air: true, mem: (memL ||= {}), dt }); const y = lowest(); if (!st.dodge.back) { rollY = keyT <= dt ? -y : rollY + (-y - rollY) * (1 - Math.exp(-dt * 17)); raise(rollY + .1 * Math.sin(Math.PI * Math.min(1, u / .3))); } else if (y < 0) raise(-y); }
  else if (now === 'sipka') { const s = Pohyby.at(Pohyby.C.sipka, Math.max(1.45, Math.min(2.1, 1.75 - st.vy * .035))); s.root = [0, 0, 0]; Pohyby.apply(p, s, { ...empty, air: true }); }
  else if (now === 'plave') { const s = Pohyby.at(Pohyby.C.sipka, 3.2), k = clock * (st.v > .5 ? 11 : 4), r = Math.sin(clock * (st.v > .5 ? 4.4 : 1.6)); s.root = [0, -.35, 0]; s.rr = [0, st.v > .5 ? 1.35 : .35]; s.lf = [.08, Math.sin(k) * .16, 0, .04, .9]; s.rf = [-.08, -Math.sin(k) * .16, 0, .04, .9]; const o = st.v > .5 ? .5 + .5 * r : .2, y = 2.2 - o * .9; s.g = [-.1 - o * .42, y, .25 + o * .1]; s.l = [.1 + o * .42, y, .25 + o * .1]; s.hd = [0, st.v > .5 ? -.55 : 0]; Pohyby.apply(p, s, { ...empty, air: true }); }
  else if (now === 'stoj') { const s = Pohyby.stand(inHand || w.carry ? postoj : 'nic', S.sex, clock, p.handX); if (dip > .01) { s.pel = [s.pel[0], s.pel[1] - .24 * dip, s.pel[2] - .05 * dip]; s.pr = [s.pr[0], s.pr[1] + .25 * dip, s.pr[2]]; s.ch = [s.ch[0], s.ch[1] + .32 * dip, s.ch[2]]; } Pohyby.apply(p, s, { ...armOpt(w, null, true), air: false, mem: (memL ||= {}), dt }); }
  else {
    let s; if (now === 'let') { leap(0); run.air = Math.max(.2, Math.min(.78, .5 - st.vy * .05)); s = leap(0); run.air = -1; run.wait = 9; s.lift = null; } else if (now === 'skok') { s = sample('skok', .78); s.lift = null; } else {
      const c = p.clips[now], n = c.speed * p.leg, m = now === 'beh' ? Math.max(1, Math.min(1.35, 1 + (st.v - 4.5) * .07)) : 1, rate = Math.max(.7, Math.min(now === 'beh' ? 1.9 : 1.75, st.v / n / m)); ph += dt * rate * (isBack ? -1 : 1); s = now === 'beh' ? stride(ph, m) : sample(now, ph); }
    const hold = w.mesh && inHand && !guard && lehka, axisOf = () => { const g = p.gripOf('Right'), f = v3.norm(v3.sub(p.Q[p.at.RightHand], p.Q[p.at.RightForeArm])); return v3.norm(v3.add(v3.add([0, 0, 0], g.y, .85), f, .35)); };
    p.solve(s, [0, 0], hold ? q => { let ax = axisOf(); if (w.carry) ax = v3.norm(v3.add(ax, [0, 1, 0], 2.4)); q.hold('Right', ax); } : null); Pohyby.guard(p, memL ||= {}, dt); p.fingers([.3, hold ? 1 : .3]); p.place();
  }
  // horní polovina těla: střeh nebo úder, nohy přitom běží dál
  const upNow = guard ? 'boj' : 'volne'; if (upNow !== upWas) { if (upWas && cutT >= 1) snapCut(.16); upWas = upNow; }
  let t = 0, end = 1, A = null; if (guard && C) {
    A = C; end = C.end; t = act.on ? whip(seg, Math.min(1, act.t / act.dur), hit) : w.bow ? 0 : .001; const base = keepPose(), s = Pohyby.at(C, t); if (!act.on) { const q = Math.sin(clock * 1.9) * .006; s.g = [s.g[0], s.g[1] + q, s.g[2]]; } if (w.stit) { const o = act.on ? Math.sin(Math.PI * Math.min(1, act.t / act.dur)) : 0, b = st.bash ? Math.sin(Math.PI * st.bash) : 0, k = blok = blok + ((st.act === 7 || st.guard ? 1 : 0) - blok) * Math.min(1, dt * 14), m = (a, b2, q) => a.map((v, i) => v + (b2[i] - v) * q); s.l = m(m(m([.25, 1.10, .36], [.34, 1.04, .20], o), [.07, 1.25, .46], k), [.02, 1.28, .70], b); s.lw = [0]; s.cl = [1]; if (b) { s.ch = [s.ch[0] - .5 * b, s.ch[1] + .12 * b, 0]; s.pel = [s.pel[0], s.pel[1] - .06 * b, s.pel[2] + .12 * b]; } } if (st.act === 7) { s.pel = [0, -.16, 0]; s.ch = [s.ch[0] * .5, .2, 0]; } if (dip > .01) { s.pel = [s.pel[0], s.pel[1] - .18 * dip, s.pel[2]]; s.ch = [s.ch[0], s.ch[1] + .2 * dip, s.ch[2]]; }
    Pohyby.apply(p, s, { ...armOpt(w, C, false), air: false, mem: (memU ||= {}), dt });
    if (moving > .01) {
      const m = ease(Math.min(1, moving)), turn = k => Q.axis(0, 1, 0, side * k), qL = turn(1), qH = turn(.45); p.names.forEach((n, i) => { if (LEGS.test(n)) p.G[i] = Q.slerp(p.G[i], side ? Q.mul(n === 'Hips' ? qH : qL, base.G[i]) : base.G[i], m); }); p.Q[0] = v3.mix(p.Q[0], base.h, m); p.place();
      // trup se v běhu houpe s krokem, aby střeh nevypadal ztuhle
      const w1 = ph * 30 / (p.clips.beh.n - 1) * Math.PI * 2, k = m * (act.on ? .35 : 1); if (now === 'beh') upper(Q.mul(Q.axis(0, 1, 0, Math.sin(w1) * .13 * k), Q.axis(1, 0, 0, (.07 + Math.sin(w1 * 2) * .035) * k)));
    }
  } else memU = null;
  if (st.act === 8 && st.time < .35 && !st.down) upper(Q.axis(1, 0, 0, -Math.sin(st.time / .35 * Math.PI) * .16));
  if (!['smrt', 'uskok', 'plave', 'sipka', 'jizda'].includes(now)) { const [a, r] = st.lean || [0, 0]; tilt(a + (now === 'beh' ? dip * .12 : 0), r); if (now === 'beh' && Math.abs(r) > .01) { upper(Q.axis(0, 1, 0, r * .6)); } }
  if (cutT < 1 && cut) { cutT = Math.min(1, cutT + dt / cutL); const e = ease(cutT), all = cutAll || moving < .3; p.G = p.G.map((q, i) => all || !LEGS.test(p.names[i]) ? Q.slerp(cut.G[i], q, e) : q); if (all) p.Q[0] = v3.mix(cut.h, p.Q[0], e); p.place(); }
  if (fade < 1 && snap) { fade = Math.min(1, fade + dt / (now === 'uskok' ? .1 : .15)); const e = ease(fade); p.G = p.G.map((q, i) => Q.slerp(snap.G[i], q, e)); p.Q[0] = v3.mix(snap.h, p.Q[0], e); p.place(); if (!st.air && now !== 'plave' && now !== 'sipka' && now !== 'jizda') { const y = lowest(); if (y < -.003) raise(-y); } }
  if (now !== 'jizda') APP.postroj = null; p.prekazky = st.jizda?.telo || null; const hadIt = inHand; inHand = ready || w.carry && now !== 'smrt' && now !== 'jizda' && now !== 'plave' && now !== 'sipka' || now === 'uskok' && hadIt;
  (S.weapon.includes('_') ? vystroj : gear)({ w: now === 'jizda' ? naSedlo(w) : w, A: A || (w.bow ? Pohyby.C.luk : null), t, end, fightNow: !!A, idle: now === 'uskok' && inHand, inHand, dt, clip, show: now !== 'plave' }); fight.t = t; effects(dt); eff.orbs = []; eff.wave = null;
  // vlasy, mrkání a pohled
  if (yawWas !== null && dt > 0) { const d2 = Math.atan2(Math.sin(st.yaw - yawWas), Math.cos(st.yaw - yawWas)) / dt; turnV += (Math.max(-6, Math.min(6, d2)) - turnV) * Math.min(1, dt * 8); } yawWas = st.yaw; const wind = [-turnV * 1.6 + Math.sin(clock * 1.3) * .5, st.air ? -st.vy * .8 : 0, -st.v * 1.3 + Math.sin(clock * .9) * .4]; APP.off = phys ? phys.step(p, Math.min(.05, dt || .016), wind) : null; if (S.cape) cape.step(p, Math.min(.05, dt || .016), wind); satnik(dt, wind);
  tBlink -= dt; if (tBlink < 0) { blink += dt / .07; if (blink >= 2) { blink = 0; tBlink = 1.8 + Math.random() * 3.5; } } tLook -= dt; if (tLook < 0) { tLook = .8 + Math.random() * 2.4; look = [(Math.random() - .5) * .2, (Math.random() - .5) * .08]; }
}
let nastupC = null, nastupId = '';
/** V sedle se dlouhé zbraně nosí na zádech. */
const naZada = new Map(), naSedlo = w => !w.mesh || w.slot && w.slot !== 'bokL' ? w : (naZada.has(w) || naZada.set(w, { ...w, slot: w.carry ? 'zada' : 'sedlo' }), naZada.get(w));
let memL = null, memU = null, things = [], hq = new Float32Array(8), uBl = 0, uSeg = 30, blok = 0, kusy = [], odev = null, zakryto = '', listek = 1, otevreno = 0, cekaList = 2;
/** Obleče kusy zbroje (S.kusy), jakmile jsou načtené, a po každé změně těla je znovu přizpůsobí. */
function satnik(dt, wind) { odev ||= new Vybava.Satnik(); if (odev.nastav(S.kusy, S.sex, body.raw0[S.sex].P, body.raw, body.raw0[S.sex].tall, p.tall, body.zmena)) skryj(); S.set = S.kusy?.hrud ? 1 : 0; odev.step(p, dt, wind); }
/** Kůže pod zbrojí se nekreslí, jinak by při pohybu prosvítala. */
function skryj() { const Z = odev.zakryto; zakryto = odev.sady.size ? 'ano' : ''; let t = sit.tri; if (Z) { const z = i => Z[i >> 3] >> (i & 7) & 1, o = []; for (let i = 0; i < t.length; i += 3) if (!(z(sit.pos[t[i]]) && z(sit.pos[t[i + 1]]) && z(sit.pos[t[i + 2]]))) o.push(t[i], t[i + 1], t[i + 2]); t = Uint32Array.from(o); } gl.bindVertexArray(body.v); body.idx ||= gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, body.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, t, gl.DYNAMIC_DRAW); gl.bindVertexArray(null); body.cnt = t.length; }
const zadniSlot = (y, z) => { const b = p.at.Spine2, q = p.G[b], r = v => Q.rot(q, v), T = p.tall; return M4.frame(p.point(b, [0, y * T, backAt(y * T) - z - (S.set ? .05 : 0)]), r([-1, 0, 0]), r([0, 1, 0]), r([0, 0, -1])); };
/** Kuše na zádech leží naplocho, šikmo přes záda a lučištěm dolů. */
const zadniKuse = () => { const b = p.at.Spine2, q = p.G[b], r = v => Q.rot(q, v), T = p.tall, z = v3.norm([.5, -.86, 0]), y = [0, 0, -1]; return M4.frame(p.point(b, [-.02 * T, .70 * T, backAt(.68 * T) - .06 - (S.set ? .05 : 0)]), r(v3.cross(y, z)), r(y), r(z)); };
/** Zbraně z Blenderu: kde právě jsou a jak jsou napnuté nebo otevřené. */
function vystroj(o) {
  const { w, A, t, fightNow, inHand, dt, show } = o, G2 = Q.rot, chest = p.G[p.at.Spine2]; kusy = []; const put = (jm, m, e) => { const a = Vybava.chci(jm); if (a) kusy.push({ a, m, ...e }); };
  if (w.kuse) {
    APP.list = []; APP.pull = 0; let frame = null; if (show && inHand) { const R = p.gripOf('Right'), L2 = p.gripOf('Left').at; let z = fightNow ? v3.norm(v3.sub(v3.add(L2, R.y, -.055), R.at)) : R.z; if (fightNow && t > .6 && t < 1.3) z = v3.norm([0, .05, 1]); kuseZ = kuseZ && dt ? v3.norm(v3.mix(kuseZ, z, 1 - Math.exp(-dt * 22))) : z; z = kuseZ; const y = v3.norm(v3.add([0, 1, 0], z, -z[1])), x = v3.cross(y, z); frame = M4.frame(R.at, x, y, z); } else kuseZ = null;
    const nab = !fightNow || t < A.shoot || t > A.nabito, m = frame || zadniKuse(), cock = nab ? 1 : Math.max(0, Math.min(1, (t - .74) / .22)); if (show) { put(w.mesh, m, { bend: .6 * cock, osa: 1, tet: cock }); if (fightNow && (t < A.shoot || t > A.sipka)) { const y = [m[8], m[9], m[10]], x = [m[0], m[1], m[2]]; put('sipka', M4.frame(at(m, [0, .0915, .045]), x, y, v3.cross(x, y))); eff.fired = false; } else if (fightNow && t >= A.shoot && t < .5 && !eff.fired) { eff.fired = true; eff.arrow = { at: at(m, [0, .0915, .38]), v: [m[8] * 34, m[9] * 34, m[10] * 34], x: [m[0], m[1], m[2]], t: 0, jm: 'sipka' }; } }
    fight = { frame: null, on: fightNow, w, clip: o.clip, t, A }; return;
  }
  gear(o); for (const [k, m] of APP.list) { const jm = k === 'luk' ? w.vyb : k; put(jm, m, k === 'luk' ? { bend: APP.pull * .35, osa: 0, tet: 1 } : null); } APP.list = [];
  if (w.stit && show) {
    if (inHand) { const E = p.Q[p.at.LeftForeArm], H = p.Q[p.at.LeftHand], z = v3.norm(G2(chest, [.50 - .42 * blok, .02, .86])), y = v3.norm(v3.add(G2(chest, [0, 1, 0]), z, -v3.dot(G2(chest, [0, 1, 0]), z))), x = v3.cross(y, z); put(w.stit, M4.frame(v3.add(v3.mix(E, H, .72), z, .062 + (S.set ? .035 : 0)), x, y, z)); } else put(w.stit, zadniSlot(.70, .03));
  }
  if (w.kniha && show) {
    otevreno += ((fightNow ? 1 : 0) - otevreno) * Math.min(1, (dt || 0) * (fightNow ? 9 : 14)); const a = .09 + (1 - otevreno) * 1.45; cekaList -= dt || 0; if (act.on && act.t < .05 && listek >= 1 || cekaList < 0 && listek >= 1) { listek = 0; cekaList = 3 + Math.random() * 3; } listek = Math.min(1, listek + (dt || 0) * (act.on ? 3.4 : 1.5)); const u = listek * listek * (3 - 2 * listek), hin = [a + .012 * Math.sin(clock * 2.1), a + .012 * Math.sin(clock * 1.7 + 1), a + .06 + (Math.PI - 2 * a - .12) * u];
    if (inHand) { const g = p.gripOf('Left'), yw = Math.atan2(G2(chest, [0, 0, 1])[0], G2(chest, [0, 0, 1])[2]), q = Q.axis(0, 1, 0, yw * .6), z = G2(q, v3.norm([0, .84, -.54])), y = G2(q, v3.norm([0, .54, .84])), x = v3.cross(y, z), m = M4.frame(v3.add(v3.add(g.at, z, .030 + .004 * Math.sin(clock * 2)), y, .03), x, y, z); put(w.kniha, m, { hin }); fight = { ...fight, frame: fightNow ? m : null, on: fightNow, w, t, A }; } else { const b = p.at.Hips, q = p.G[b], r = v => G2(q, v), T = p.tall; put(w.kniha, M4.frame(p.point(b, [p.hipX + .05 + (S.set ? .06 : 0), .50 * T, .01 * T]), r([0, 0, 1]), r([0, 1, 0]), r([-1, 0, 0])), { hin: [1.54, 1.54, 1.56] }); }
  } else otevreno = 0;
}
let kuseZ = null;
/** Připraví buňky pro tenhle snímek: kosti, vlasy a seznam zbraní. */
function ready(model) {
  const mv = m => M4.mul(model, m), teti = []; kusy = S.weapon.includes('_') ? kusy : []; for (const q of kusy) { q.m0 = q.m; q.m = mv(q.m); if (!q.tet) continue; const o = [], B = q.bend || 0; if (q.osa) { const d = .081, z = .287 - B * d, n = q.tet > .02 ? [0, .083, .030 + (1 - q.tet) * .24] : [0, .075, z]; for (const s of [-1, 1]) Zbrane.tube(o, [s * (.345 - B * .3 * d), .072, z], n, .0016); } else { const d = .428, y = .714 - B * .35 * d, z = -.089 - B * d, n = eff.nock || [0, 0, z]; for (const s of [-1, 1]) Zbrane.tube(o, [0, s * y, z], n, .0012); } teti.push([o, q.m]); }
  for (let b = 0; b < p.names.length; b++) dq(b, boneData, b * 8); p.twists().forEach(([q, b], i) => dq(b, boneData, (p.names.length + i) * 8, q)); dq(p.at.Head, hq, 0); const bl = blink > 1 ? 2 - blink : blink; uBl = (S.sex === 'm' ? .05 : .11) + .89 * Math.min(1, bl); uSeg = phys ? 1 / phys.step1 : 30;
  things = []; for (const [k, m] of APP.list) if (k === 'luk') { const { o, tip } = Zbrane.bow(APP.pull), nock = eff.nock || [0, 0, tip[0][2]]; for (const q of tip) Zbrane.tube(o, q, nock, .0011); things.push([o, M4.mul(model, m)]); } else things.push([items[k], M4.mul(model, m)]); things.push(...teti); if (eff.arrow) { const a = eff.arrow, y = v3.norm(a.v), z = v3.cross(a.x, y), m = M4.mul(model, M4.frame(v3.add(a.at, y, -.3), a.x, y, z)), q = S.weapon.includes('_') && Vybava.chci(a.jm || 'sip'); if (q) kusy.push({ a: q, m }); else things.push([items.sip, m]); } if (S.cape && cape.x) things.push([cape.mesh(), model]); if (APP.postroj?.length) things.push([APP.postroj, model]);
  gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, offTex); { const o = APP.off || zero, n = phys && APP.off ? phys.n : 1, m = phys && APP.off ? phys.m : 12; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, m, n, 0, gl.RGBA, gl.FLOAT, o.subarray(0, m * n * 4)); }
}
const each = f => { for (const [it, m] of things) { let v, n; if (Array.isArray(it)) { n = dynamic(it); v = dyn.v; } else { v = it.v; n = it.n; } f(m); gl.bindVertexArray(v); gl.drawArrays(gl.TRIANGLES, 0, n); } };
/** Vrhne stín do stínové mapy hry. */
function shadowPass(SL, model) { const P = K.P; K.use(P.dBody, { uM: SL, uModel: model, uB: boneData, uBlink: uBl }); gl.bindVertexArray(body.v); gl.drawElements(gl.TRIANGLES, body.cnt || sit.tri.length, gl.UNSIGNED_INT, 0); each(m => K.use(P.dItem, { uM: SL, uW: m })); for (const q of kusy) Vybava.kresliZbran(P.dZbran, q, { uM: SL }); if (zakryto) odev.kresli(P.dOdev, { uM: SL, uModel: model, uB: boneData }); K.use(P.dHair, { uM: SL, uModel: model, uH: hq, uOff: 13 }); gl.bindVertexArray(hair.v); gl.drawElements(gl.LINES, hair.n, gl.UNSIGNED_INT, 0); gl.bindVertexArray(null); }
/** Nakreslí postavu. env = světlo a textury hry, VP kamera, model poloha vůči kameře. */
function scenePass(VP, model, env, px) {
  const P = K.P, sk = tex[S.sex === 'm' ? S.tone > 5 ? 'm3' : 'm2' : S.tone > 5 ? 'z3' : 'z0'], h0 = p.J[p.at.Head], top = at(model, p.point(p.at.Head, v3.add(h0, [0, .09, .01]))), ey = p.eyes, face = [0, (ey[0][1] + ey[1][1]) / 2 - .035, ey[0][2] + .02, 0], base = { ...env, uM: VP, uModel: model, uEye: [0, 0, 0], uClay: 0, uBlink: uBl };
  [sk, tex['n' + S.sex], tex['c' + S.sex]].forEach((q, i) => { gl.activeTexture(gl.TEXTURE10 + i); gl.bindTexture(gl.TEXTURE_2D, q); });
  K.use(P.body, { ...base, uB: boneData, uKuze: 10, uN: 11, uG: 12, uSkin: lin(SKINS[S.tone][1]).map((v, i) => v * (S.tone < 2 ? [.56, .5, .47][i] : .56)), uDark: S.tone > 5 ? 1 : 0, uTint: HAIR_UNDER(), uMus: S.sex === 'm' ? 1 + Math.max(0, S.sval) * 1.5 + Math.min(0, S.sval) * .6 : 1 + S.sval * .5, uBrd: lin(S.beardC), uCloth: S.cloth, uK: body.k, uBody: [body.R.hip, body.R.leg, body.R.arm, body.R.chest], uSex: S.sex === 'z' ? 1 : 0, uUnder: lin(S.hairC), uFace: face, uSweat: 0, uEyeP: [Math.abs(ey[0][0]), ey[0][1], ey[0][2], body.eyeR], uCheek: p.cheek }); gl.bindVertexArray(body.v); gl.drawElements(gl.TRIANGLES, body.cnt || sit.tri.length, gl.UNSIGNED_INT, 0);
  gl.bindVertexArray(ball.v); for (const q of ey) { K.use(P.eye, { ...base, uH: hq, uC: q, uR: body.eyeR, uLook: [look[0] + (q[0] > 0 ? 1 : -1) * p.gaze[0], look[1] + p.gaze[1]], uIris: lin(S.irisC).map(v => v * .42) }); gl.drawElements(gl.TRIANGLES, ball.n, gl.UNSIGNED_SHORT, 0); }
  each(m => K.use(P.item, { ...base, uW: m, uGlow: APP.glow || 0 })); for (const q of kusy) Vybava.kresliZbran(P.zbran, q, { ...base, uGlow: APP.glow || 0 }); if (zakryto) odev.kresli(P.odev, { ...base, uB: boneData, uGlow: .15 }); K.use(P.hair, { ...base, uHide: zakryto && !odev.vlasy ? [ey[0][1] + .034, ey[0][2] - .035, 1] : [0, 0, 0], uH: hq, uOff: 13, uSeg, uPx: px, uHair: lin(S.hairC), uBeard: lin(S.beardC), uTop: top, uThin: 1 }); gl.bindVertexArray(hair.v); gl.drawElements(gl.TRIANGLES, hair.n, gl.UNSIGNED_INT, 0); K.use(P.hair, { uHide: [0, 0, 0], uHair: [.008, .006, .005], uBeard: [.008, .006, .005], uThin: 0 }); gl.bindVertexArray(lash.v); gl.drawElements(gl.TRIANGLES, lash.n, gl.UNSIGNED_INT, 0); gl.bindVertexArray(null);
}
const barva = () => ZAMERENI[S.weapon.split('_')[0]]?.barva || [.3, .75, 1];
/** Stopa zbraně a záře hole, přičítá se k hotové scéně. */
function glowPass(VP, model, right, up, power) {
  const P = K.P, T = eff.trail, o = []; if (T.length > 1) for (let i = 1; i < T.length; i++) { const q = j => { const f = (j / T.length) ** 2 * .22 * power, l = f * Math.min(1, v3.len(v3.sub(T[i][0], T[i - 1][0])) * 14), c2 = ZBRANE[S.weapon].magic ? barva() : [.9, .86, .78]; return [[...at(model, T[j][0]), ...c2, l], [...at(model, T[j][1]), ...c2, 0]]; }, [a1, b1] = q(i - 1), [a2, b2] = q(i); o.push(...a1, ...b1, ...a2, ...a2, ...b1, ...b2); }
  if (o.length) { gl.bindBuffer(gl.ARRAY_BUFFER, dyn.tb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(o), gl.DYNAMIC_DRAW); K.use(P.trail, { uM: VP }); gl.bindVertexArray(dyn.tv); gl.drawArrays(gl.TRIANGLES, 0, o.length / 7); } if (APP.glow > .02 && fight.frame) { K.use(P.orb, { uM: VP, uC: at(model, at(fight.frame, [0, fight.w.svit ?? .71, 0])), uX: right, uY: up, uR: .1 + APP.glow * .22, uCol: [...barva(), .35 + APP.glow], uRing: 0 }); gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.bindVertexArray(null);
}
/** Nový vzhled. Přepočítá jen to, co se změnilo. */
function dress(o) { const was = JSON.stringify([S.sex, S.head, S.hair, S.beard, S.sval, S.vaha, S.stihlost, S.vyska]), sliders = ['sval', 'vaha', 'stihlost', 'vyska'], only = Object.keys(o).every(k => sliders.includes(k) || o[k] === S[k]) && hairGeo; Object.assign(S, o); if (S.sex === 'z') S.beard = 0; S.hair = Math.min(S.hair, Vlasy.STYLES[S.sex].length - 1); if (!ZBRANE[S.weapon]) S.weapon = 'mec'; if (!hairGeo || JSON.stringify([S.sex, S.head, S.hair, S.beard, S.sval, S.vaha, S.stihlost, S.vyska]) !== was) { shape(!only); snap = null; fade = 1; mem = memL = memU = null; } }
