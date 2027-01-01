// Animované pohyby: stoj, boj a šipka. Každý pohyb je řada klíčových postojů, kosti se dopočítají tak,
// aby chodidla držela na zemi a ruce na zbrani. Míry platí pro postavu vysokou 1,8 m, +x je její levá strana, +z dopředu.
const Pohyby = (() => {
  const { add, sub, dot, cross, len, norm } = v3, sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const euler = (y, x, z = 0) => Q.mul(Q.axis(0, 1, 0, y), Q.mul(Q.axis(1, 0, 0, x), Q.axis(0, 0, 1, z)));
  const basis = (a, b) => { const x = norm(a), y = norm(add(b, x, -dot(b, x))), z = cross(x, y); return [x, y, z]; };
  /** Natočení, které převede dvojici směrů a, b na dvojici c, d. */
  const turn2 = (a, b, c, d) => { const A = basis(a, b), B = basis(c, d), m = (r, k) => B[0][r] * A[0][k] + B[1][r] * A[1][k] + B[2][r] * A[2][k], t = m(0, 0) + m(1, 1) + m(2, 2); let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m(2, 1) - m(1, 2)) / s, (m(0, 2) - m(2, 0)) / s, (m(1, 0) - m(0, 1)) / s, s / 4]; } else if (m(0, 0) > m(1, 1) && m(0, 0) > m(2, 2)) { const s = Math.sqrt(1 + m(0, 0) - m(1, 1) - m(2, 2)) * 2; q = [s / 4, (m(0, 1) + m(1, 0)) / s, (m(0, 2) + m(2, 0)) / s, (m(2, 1) - m(1, 2)) / s]; } else if (m(1, 1) > m(2, 2)) { const s = Math.sqrt(1 + m(1, 1) - m(0, 0) - m(2, 2)) * 2; q = [(m(0, 1) + m(1, 0)) / s, s / 4, (m(1, 2) + m(2, 1)) / s, (m(0, 2) - m(2, 0)) / s]; } else { const s = Math.sqrt(1 + m(2, 2) - m(0, 0) - m(1, 1)) * 2; q = [(m(0, 2) + m(2, 0)) / s, (m(1, 2) + m(2, 1)) / s, s / 4, (m(1, 0) - m(0, 1)) / s]; } return Q.norm(q); };

  // ---------- kanály postoje a jejich výchozí hodnoty
  const ZERO = { root: [0, 0, 0], rr: [0, 0], pel: [0, -.02, 0], pr: [0, 0, 0], ch: [0, 0, 0], hd: [0, .03], lf: [.1, .04, .2, 0, 0], rf: [-.1, -.02, -.2, 0, 0], g: [-.27, .86, .05], d: [.12, -.1, 1], l: [.27, .86, .05], ld: [-.12, -.1, 1], lw: [0], cr: [.3], cl: [.3] }, CH = Object.keys(ZERO);
  /** Připraví křivky: klíč přebírá, co neříká, z předchozího. Sklony jsou omezené, aby pohyb nepřestřeloval. */
  const clip = (keys, more = {}) => { let last = ZERO; const K = keys.map(([t, o]) => { const s = { ...last, ...o }; last = s; return [t, s]; }), n = K.length, T = K.map(k => k[0]), C = {}; for (const c of CH) { const m = ZERO[c].length, v = K.map(k => c === 'd' || c === 'ld' ? norm(k[1][c]) : ZERO[c].map((z, i) => k[1][c][i] ?? z)), s = v.map((_, i) => Array.from({ length: m }, (_, j) => { const wrap = more.loop && (i === 0 || i === n - 1), a = wrap ? (v[n - 1][j] - v[n - 2][j]) / (T[n - 1] - T[n - 2]) : i ? (v[i][j] - v[i - 1][j]) / (T[i] - T[i - 1]) : 0, b = wrap ? (v[1][j] - v[0][j]) / (T[1] - T[0]) : i < n - 1 ? (v[i + 1][j] - v[i][j]) / (T[i + 1] - T[i]) : 0; return a * b <= 0 ? 0 : 2 * a * b / (a + b); })); C[c] = { v, s }; } return { T, C, end: T[n - 1], ...more }; };
  const at = (c, t) => { const { T, C } = c, n = T.length; t = c.loop ? (t % c.end + c.end) % c.end : Math.max(0, Math.min(c.end, t)); let i = 0; while (i < n - 2 && t >= T[i + 1]) i++; const h = T[i + 1] - T[i], u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, b = u3 - 2 * u2 + u, e = -2 * u3 + 3 * u2, f = u3 - u2, o = {}; for (const k of CH) { const { v, s } = C[k]; o[k] = v[i].map((_, j) => a * v[i][j] + b * h * s[i][j] + e * v[i + 1][j] + f * h * s[i + 1][j]); } o.d = norm(o.d); o.ld = norm(o.ld); return o; };

  // ---------- z postoje kosti
  const SD = [['Left', 1], ['Right', -1]];
  /** Otáčí směr o kolem osy a ke směru w, nejvýš o max. Slabě určený cíl ho táhne málo. */
  const follow = (o, w, a, k, max) => { o = norm(add(o, a, -dot(o, a))); const s = Math.min(1, len(w) * 2.2); if (s < .01) return o; w = norm(w); const an = Math.atan2(dot(cross(o, w), a), dot(o, w)); return Q.rot(Q.axis(...a, Math.max(-max, Math.min(max, an * k * s))), o); };
  const limb = (S, W, l1, l2, pole) => { const to = sub(W, S), D = Math.max(.02, Math.min(len(to), (l1 + l2) * .9985)), u = norm(to), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), pp = norm(add(pole, u, -dot(pole, u))); return { E: add(add(S, u, x), pp, y), W: add(S, u, D), pp }; };
  /** Trup, hlava a nohy jako zaoblené válce pro hlídání průniků. */
  const solid = p => { const k = p.tall / 1.8, q = n => p.Q[p.at[n]], h = p.at.Head, c = p.at.Spine2, pt = (b, x, y, z) => add(p.Q[b], Q.rot(p.G[b], [x * k, y * k, z * k])), w = p.torso || .135; return [[pt(h, 0, .05, .03), pt(h, 0, .13, .03), .098 * k], [q('Neck'), pt(h, 0, .02, 0), .062 * k], [pt(c, -.07, .0, 0), pt(c, .07, .0, 0), w], [q('Hips'), q('Spine1'), w * .95], [q('LeftUpLeg'), q('LeftLeg'), .088 * k], [q('RightUpLeg'), q('RightLeg'), .088 * k], [q('LeftLeg'), q('LeftFoot'), .062 * k], [q('RightLeg'), q('RightFoot'), .062 * k]]; };
  /** U záznamů pohybu odtlačí ruce, které by zajely do těla. */
  const guard = (p, mem = {}, dt = 0) => { const B = solid(p); for (const S of ['Left', 'Right']) { const h = p.Q[p.at[S + 'Hand']], m = p.point(p.at[S + 'Hand'], p.hands[S === 'Left' ? 0 : 1].grip); let o = [0, 0, 0]; for (let n = 0; n < 3; n++) for (const [a, b, r] of B) { const c = add(m, o), e = sub(b, a), s = Math.max(0, Math.min(1, dot(sub(c, a), e) / Math.max(1e-9, dot(e, e)))), v = sub(c, add(a, e, s)), d = len(v), pen = r + .035 - d; if (pen > 0 && d > 1e-4) o = add(o, norm(v), pen); } const key = 'zaznam' + S, w = 1 - Math.exp(-dt * 9); o = mem[key] = mem[key] ? v3.mix(mem[key], o, w) : o; if (len(o) > .0005) p.reach(S, add(h, o)); } p.place(); };
  const apply = (p, s, opt = {}) => {
    const k = p.tall / 1.8, A = p.at, J = p.J, G = p.G = [], P = p.Q = [], n = p.names.length, jl = (a, b) => len(sub(J[A[a]], J[A[b]])), fit = v => [v[0] * k, v[1] * k, v[2] * k];
    const qp = euler(...s.pr), qc = euler(...s.ch), qh = euler(s.hd[0], s.hd[1], 0), put = (b, q) => { const i = A[b], u = p.up[i]; G[i] = q; if (u >= 0) P[i] = add(P[u], Q.rot(G[u], sub(J[i], J[u]))); };
    // chodidla: stojí na bříšku, pata se zvedá kolem něj
    const foot = SD.map(([S, sd]) => { const f = s[S === 'Left' ? 'lf' : 'rf'], a = J[A[S + 'Foot']], yaw = Q.axis(0, 1, 0, f[2]), vb = sub(J[A[S + 'ToeBase']], a), base = [f[0] * k, a[1] + f[3] * k, f[1] * k + a[2]], gf = Q.mul(yaw, Q.axis(1, 0, 0, f[4])), ank = f[4] > 0 ? sub(add(base, Q.rot(yaw, vb)), Q.rot(gf, vb)) : base, toe = Q.mul(yaw, Q.axis(1, 0, 0, f[4] * sm(.01, .07, f[3]))); return { S, sd, yaw: f[2], gf, ank, toe }; });
    const hip = add(J[0], fit(s.pel)); for (const f of foot) { const u = add(hip, Q.rot(qp, sub(J[A[f.S + 'UpLeg']], J[0]))), m = (jl(f.S + 'UpLeg', f.S + 'Leg') + jl(f.S + 'Leg', f.S + 'Foot')) * .997, hz = Math.hypot(u[0] - f.ank[0], u[2] - f.ank[2]), top = f.ank[1] + Math.sqrt(Math.max(0, m * m - hz * hz)); if (u[1] > top && !opt.air) hip[1] -= u[1] - top; }
    P[0] = hip; G[0] = qp; put('Spine', Q.slerp(qp, qc, .28)); put('Spine1', Q.slerp(qp, qc, .62)); put('Spine2', qc); put('Neck', Q.slerp(qc, qh, .45)); put('Head', qh);
    for (const f of foot) { put(f.S + 'UpLeg', qp); const a = A[f.S + 'UpLeg'], b = A[f.S + 'Leg'], c = A[f.S + 'Foot'], L = limb(P[a], f.ank, jl(f.S + 'UpLeg', f.S + 'Leg'), jl(f.S + 'Leg', f.S + 'Foot'), Q.rot(Q.axis(0, 1, 0, f.yaw * .75 + s.pr[0] * .25), [f.sd * .06, .12, 1])), back = [0, 0, -1], r1 = sub(J[b], J[a]), r2 = sub(J[c], J[b]), h0 = norm(cross(r1, back)), t1 = sub(L.E, P[a]), t2 = sub(L.W, L.E), h1 = norm(cross(t1, [-L.pp[0], -L.pp[1], -L.pp[2]])); G[a] = turn2(r1, h0, t1, h1); P[b] = L.E; G[b] = turn2(r2, h0, t2, h1); P[c] = L.W; G[c] = f.gf; put(f.S + 'ToeBase', f.toe); }
    // ---------- paže: loket leží tam, kde ho má člověk přirozeně, a předloktí i zápěstí drží skutečný rozsah
    const bodyCaps = solid(p);
    const arm = (S, sd, grip, axis) => {
      const h = p.hands[sd > 0 ? 0 : 1], ia = A[S + 'Arm'], ie = A[S + 'ForeArm'], ih = A[S + 'Hand']; put(S + 'Shoulder', qc); put(S + 'Arm', qc); const dir = Q.rot(Q.inv(qc), norm(sub(grip, P[ia]))), raise = Math.max(0, Math.min(.5, (dir[1] + .25) * .42)), fwd = Math.max(-.16, Math.min(.3, dir[2] * .16 + Math.max(0, -dir[0] * sd) * .2));
      const qs = Q.mul(qc, Q.mul(Q.axis(0, 0, 1, sd * (raise - .1)), Q.axis(0, 1, 0, -sd * fwd))); put(S + 'Shoulder', qs); put(S + 'Arm', qs); const l1 = jl(S + 'Arm', S + 'ForeArm'), l2 = jl(S + 'ForeArm', S + 'Hand'), r1 = sub(J[ie], J[ia]), r2 = sub(J[ih], J[ie]), R1 = Q.rot(qs, r1), flex0 = (v => norm(add(v, r1, -dot(v, r1) / dot(r1, r1))))([0, .25, 1]), h0 = norm(cross(r1, flex0)), F1 = Q.rot(qs, flex0);
      // Loket se může otáčet kolem spojnice ramene a zápěstí. Zkouší polohy a bere tu s nejmenším napětím v kloubech.
      const M = opt.mem ? opt.mem[S] ||= {} : {}, TB = bodyCaps.slice(1, 4), angle = (u, v, a) => { u = norm(add(u, a, -dot(u, a))); v = norm(add(v, a, -dot(v, a))); return Math.atan2(dot(cross(u, v), a), dot(u, v)); };
      const pose = (W, pole) => { const L = limb(P[ia], W, l1, l2, pole), t1 = norm(sub(L.E, P[ia])), f = norm(sub(L.W, L.E)), flex = [-L.pp[0], -L.pp[1], -L.pp[2]], tau = angle(Q.rot(Q.from(R1, t1), F1), flex, t1); let beta = 0, phi = .25 * sd, res = 0; if (axis) { const s = dot(axis, f), side = add(axis, f, -s), sl = len(side); beta = Math.max(-.34, Math.min(.85, s)); phi = sl > .02 ? angle(flex, side, f) : 0; const a = Math.abs(phi); if (a > 1.35) phi = Math.sign(phi) * 1.35 * (Math.PI - a) / (Math.PI - 1.35); phi *= sm(.08, .5, sl); } const fx = norm(add(flex, f, -dot(flex, f))), th = Q.rot(Q.axis(...f, phi), fx), ax = norm(add([f[0] * beta, f[1] * beta, f[2] * beta], th, Math.sqrt(1 - beta * beta))); if (axis) res = Math.acos(Math.max(-1, Math.min(1, dot(ax, axis)))); return { L, f, flex, tau, phi, t1, ax, res }; };
      const hard = (v, lim) => { const x = Math.max(0, Math.abs(v) - lim); return x * x * 14; }, cost = r => { let c = r.tau * r.tau * .55 + hard(r.tau, 1.1) + (axis ? r.phi * r.phi * .3 + r.res * r.res * 1.3 + hard(r.res, .6) : 0); const E = r.L.E; for (const [a, b2, rr] of TB) { const e = sub(b2, a), s = Math.max(0, Math.min(1, dot(sub(E, a), e) / Math.max(1e-9, dot(e, e)))), pen = rr + .045 - len(sub(E, add(a, e, s))); if (pen > 0) c += pen * pen * 900; } const up = (E[1] - (P[ia][1] + r.L.W[1]) * .5) / k + .1; if (up > 0) c += up * up * 46; return c; };
      const handOf = r => { const q0 = turn2(h.a, h.f, r.ax, norm(add(r.f, r.ax, -dot(r.f, r.ax)))); return r.res > .01 ? Q.norm(Q.mul(Q.slerp([0, 0, 0, 1], Q.from(r.ax, axis), Math.min(1, .7 / r.res)), q0)) : q0; };
      let pole = M.pole ? Q.rot(qc, M.pole) : null, r = null, q = M.q ? Q.mul(qc, M.q) : null; const old = pole; if (!q) { const f0 = norm(sub(grip, P[ia])), ax = axis || Q.rot(Q.from(R1, f0), F1); q = turn2(h.a, h.f, ax, norm(add(add(f0, [.01, .02, .03]), ax, -dot(f0, ax)))); }
      for (let i = 0; i < 4; i++) {
        const W = sub(grip, Q.rot(q, sub(h.grip, J[ih]))), D = norm(sub(W, P[ia])), start = pole || Q.rot(qc, [sd * .3, -.6, -.7]), full = !old && i < 2, lim = old && opt.dt ? 20 * opt.dt : .7, span = full ? Math.PI : i ? Math.min(.22, lim * .3) : Math.min(.7, lim), N = full ? 24 : 7; let best = 1e9, bd = 0, step = span / N; const test = d => { const po = Q.rot(Q.axis(...D, d), start), c = cost(pose(W, po)) + (old ? angle(old, po, D) ** 2 * .9 : 0); return c; };
        for (let j = -N; j <= N; j++) { const c = test(j * step); if (c < best) { best = c; bd = j * step; } } for (let j = 0; j < 4; j++) { step *= .5; for (const d of [bd - step, bd + step]) { const c = test(d); if (c < best) { best = c; bd = d; } } }
        pole = Q.rot(Q.axis(...D, bd), start); r = pose(W, pole); pole = r.L.pp; q = handOf(r);
      }
      if (M.q && opt.dt) { const o = Q.mul(qc, M.q), an = 2 * Math.acos(Math.min(1, Math.abs(o[0] * q[0] + o[1] * q[1] + o[2] * q[2] + o[3] * q[3]))), lim = 30 * opt.dt; if (an > lim) q = Q.slerp(o, q, lim / an); }
      const L = limb(P[ia], sub(grip, Q.rot(q, sub(h.grip, J[ih]))), l1, l2, pole), t1 = sub(L.E, P[ia]); M.pole = Q.rot(Q.inv(qc), pole); M.q = Q.mul(Q.inv(qc), q);
      const t2 = sub(L.W, L.E), h1 = norm(cross(t1, [-L.pp[0], -L.pp[1], -L.pp[2]])); G[ia] = turn2(r1, h0, t1, h1); P[ie] = L.E; const gf = turn2(r2, h0, t2, h1); G[ie] = gf; P[ih] = L.W; G[ih] = q;
    };
    // ---------- zbraň nesmí projít trupem, hlavou ani nohama: podle hloubky průniku se odkloní a posune i s rukou
    const caps = opt.len ? bodyCaps : null, clear = (g, d, [lo, hi], key) => { const g0 = g, d0 = d; for (let n = 0; n < 7; n++) { let worst = 0, push = null, at = 0; for (const [a, b, r] of caps) for (let i = 0; i <= 14; i++) { const t = (lo + (hi - lo) * i / 14) * 1, c = add(g, d, t), e = sub(b, a), s = Math.max(0, Math.min(1, dot(sub(c, a), e) / Math.max(1e-9, dot(e, e)))), v = sub(c, add(a, e, s)), m = len(v), pen = r + .04 * k - m; if (pen > worst && m > 1e-5) { worst = pen; push = norm(v); at = t; } } if (!push) break; const lever = Math.abs(at); if (lever > .22) d = norm(add(d, push, worst * .85 / at)); g = add(g, push, worst * (lever > .22 ? .35 : .9)); } let dg = sub(g, g0), dd = sub(d, d0); if (opt.mem) { const o = opt.mem[key], w = o && opt.dt ? 1 - Math.exp(-opt.dt * 26) : 1; if (o) { dg = v3.mix(o[0], dg, w); dd = v3.mix(o[1], dd, w); } opt.mem[key] = [dg, dd]; } return [add(g0, dg), norm(add(d0, dd))]; };
    let gr = fit(s.g), dr = s.d; if (caps && opt.right !== false) [gr, dr] = clear(gr, dr, opt.len, 'cr'); arm('Right', -1, gr, opt.right === false ? null : dr);
    const lw = opt.two ? Math.max(0, Math.min(1, s.lw[0])) : 0; let gl = opt.guard ? add((put('LeftShoulder', qc), put('LeftArm', qc), P[A.LeftArm]), Q.rot(qc, fit([-.05, -.25, .31]))) : fit(s.l), dl = opt.left ? s.ld : null; const g = p.gripOf('Right');
    if (opt.left && caps && opt.both) [gl, dl] = clear(gl, dl, opt.len, 'cl');
    if (caps && lw < 1 && !opt.bow) for (let n = 0; n < 2; n++) { const t = Math.max(opt.len[0], Math.min(opt.len[1], dot(sub(gl, g.at), g.y))), v = sub(gl, add(g.at, g.y, t)), m = len(v), R = .15 * k; if (m < R) gl = add(gl, m > .01 ? norm(v) : [0, 1, 0], R - m); }
    if (lw > .001) { gl = v3.mix(gl, add(g.at, g.y, -opt.two), lw); dl = dl || lw > .5 ? norm(v3.mix(dl || g.y, g.y, lw)) : null; } arm('Left', 1, gl, dl);
    p.fingers([opt.guard ? .78 : s.cl[0] + (1 - s.cl[0]) * lw, s.cr[0]]); p.place(); const R = euler(s.rr[0], s.rr[1]), pv = J[0], rt = fit(s.root); for (let i = 0; i < n; i++) { P[i] = add(add(pv, rt), Q.rot(R, sub(P[i], pv))); G[i] = Q.norm(Q.mul(R, G[i])); } return p;
  };

  // ---------- postoje
  /** Neutrální stoj: chodidla na šířku boků, ramena dole, ruce volně podél stehen. hw = vzdálenost dlaně od středu těla. */
  const stand = (w, sex, t, hw = .24) => {
    const b = Math.sin(t * 1.45), sway = Math.sin(t * .42), slow = Math.sin(t * .23 + 1), z = sex === 'z', up = b * .0025, s = { ...ZERO, pel: [-.012 - sway * .006, -.008, .002 + slow * .003], pr: [.02, .0, z ? -.035 : -.014], ch: [slow * .015, -.008 - b * .006, z ? .022 : .008], hd: [slow * .08, .02 + b * .004], lf: [z ? .078 : .094, .025, .14, 0, 0], rf: [z ? -.07 : -.09, -.012, -.12, 0, 0], g: [-hw, .8 + up, .045], l: [hw + .004, .8 + up, .05], cr: [.3], cl: [.32] };
    if (w === 'mec') { s.g = [-hw - .045, .85 + up, .1]; s.d = [-.18, -.3, .93]; s.cr = [1]; }
    if (w === 'velky' || w === 'kladivo') { s.g = [-.245, 1.17 + up, .24]; s.d = [-.02, .74, -.67]; s.cr = [1]; s.ch = [.03, -.015 - b * .006, .008]; }
    if (w === 'dlouhy') { s.g = [-hw - .05, .86 + up, .12]; s.d = [-.2, -.34, .92]; s.cr = [1]; }
    if (w === 'hul') { s.g = [-.37, 1.02, .2]; s.d = [0, 1, .01]; s.cr = [1]; }
    if (w === 'luk') { s.l = [hw + .06, .85 + up, .14]; s.ld = [.06, .3, .95]; s.cl = [1]; }
    return s;
  };
  const G0 = { pel: [0, -.09, 0], pr: [-.25, .05, 0], ch: [-.32, .08, 0], hd: [0, .04], lf: [.12, .19, .12, 0, 0], rf: [-.14, -.2, -.6, 0, 0], cr: [1], cl: [.6] }, C = {};

  // meč: velký šikmý sek přes tělo, sek zpět zdola vzhůru a dosek shora s krokem.
  // Čepel jde vždy za rameno a zpět jedním obloukem, levá ruka vyvažuje u levého boku.
  const LB = [.34, 1.0, .04];
  C.mec = clip([
    [0, { ...G0, g: [-.3, 1.12, .34], d: [.02, .76, .65], l: [.32, 1.02, .16] }],
    [.26, { pel: [-.02, -.09, -.05], pr: [-.45, .0, 0], ch: [-.75, -.05, -.03], g: [-.38, 1.5, .1], d: [-.14, .86, -.48], l: [.28, 1.12, .34] }],
    [.42, { pel: [-.03, -.1, -.07], pr: [-.55, -.02, 0], ch: [-.92, -.07, -.04], g: [-.36, 1.62, -.02], d: [-.06, .3, -.95], l: [.24, 1.16, .44] }],
    [.54, { pel: [0, -.12, .06], pr: [-.15, .1, 0], ch: [-.3, .1, 0], g: [-.22, 1.62, .4], d: [-.12, .9, .42], l: [.34, 1.06, .2], rf: [-.14, .1, -.3, .1, .2] }],
    [.61, { pel: [.01, -.15, .14], pr: [.1, .14, 0], ch: [.14, .17, .02], g: [-.02, 1.34, .68], d: [.14, .34, .93], l: LB, rf: [-.12, .38, -.1, 0, 0] }],
    [.68, { pel: [.02, -.18, .17], pr: [.24, .15, 0], ch: [.42, .22, .04], g: [.14, 1.02, .66], d: [.5, -.34, .8], l: [.38, .98, -.04] }],
    [.8, { pel: [.02, -.18, .17], pr: [.3, .13, 0], ch: [.6, .2, .04], g: [.26, .88, .48], d: [.84, -.5, .2], lf: [.14, .16, .3, 0, .3] }],
    [1.02, { pel: [.02, -.16, .15], ch: [.68, .16, .03], g: [.28, .92, .42], d: [.88, -.44, .02] }],
    [1.16, { pr: [.12, .1, 0], ch: [.26, .1, 0], g: [.12, 1.06, .64], d: [.68, -.1, .72], l: [.38, 1.0, -.06] }],
    [1.24, { pel: [0, -.12, .16], ch: [-.12, .04, 0], g: [-.14, 1.28, .68], d: [-.1, .36, .93] }],
    [1.33, { pel: [-.01, -.1, .15], pr: [-.16, .04, 0], ch: [-.46, -.02, -.02], g: [-.38, 1.46, .44], d: [-.66, .72, .22], l: [.3, 1.08, .24] }],
    [1.5, { pr: [-.34, .0, 0], ch: [-.7, -.08, -.02], g: [-.38, 1.62, .1], d: [-.2, .72, -.66], l: [.24, 1.16, .46], lf: [.13, .2, .2, 0, .15] }],
    [1.72, { pel: [0, -.07, .14], pr: [-.16, -.04, 0], ch: [-.34, -.16, 0], hd: [0, 0], g: [-.24, 1.84, .1], d: [.0, .28, -.96], l: [.24, 1.26, .52], lf: [.13, .4, .1, .12, .1] }],
    [1.86, { pel: [0, -.15, .34], pr: [-.04, .1, 0], ch: [-.06, .1, 0], g: [-.16, 1.7, .62], d: [.0, .8, .6], l: [.34, 1.06, .44], lf: [.12, .74, .1, .03, -.1], rf: [-.14, .3, -.45, 0, .3] }],
    [1.94, { pel: [0, -.25, .42], pr: [0, .18, 0], ch: [.08, .3, 0], hd: [0, .1], g: [-.08, 1.24, .98], d: [.02, .08, 1], l: [.38, .98, .3], lf: [.12, .8, .1, 0, 0] }],
    [2.03, { pel: [0, -.31, .42], ch: [.14, .4, 0], g: [-.03, .88, .92], d: [.06, -.52, .85], l: [.4, .94, .24] }],
    [2.3, { pel: [0, -.3, .42], g: [-.03, .9, .92], d: [.06, -.48, .87] }],
    [2.75, { pel: [0, -.12, .14], pr: [-.2, .06, 0], ch: [-.25, .09, 0], hd: [0, .04], g: [-.28, 1.08, .54], d: [0, .5, .86], l: [.32, 1.04, .3], lf: [.13, .42, .15, .06, 0], rf: [-.15, .0, -.55, .0, .1] }],
    [3.1, { ...G0, g: [-.3, 1.12, .34], d: [.02, .76, .65], l: [.32, 1.02, .16] }], [3.6, {}]], { loop: true });
  // dlouhý meč: stejná řada úderů jako s krátkým, ale obě ruce na jílci a delší oblouky před tělem
  C.dlouhy = clip([
    [0, { ...G0, lw: [1], g: [-.13, 1.08, .42], d: [.02, .78, .62] }],
    [.32, { pel: [-.02, -.09, -.05], pr: [-.4, .02, 0], ch: [-.62, -.05, -.02], g: [-.2, 1.46, .32], d: [-.12, .82, -.55] }],
    [.46, { pel: [0, -.12, .08], pr: [-.1, .1, 0], ch: [-.16, .1, 0], g: [-.1, 1.46, .6], d: [-.06, .78, .62], rf: [-.14, .1, -.3, .1, .2] }],
    [.54, { pel: [.01, -.16, .16], pr: [.12, .15, 0], ch: [.18, .2, 0], g: [.02, 1.14, .66], d: [.18, .02, .98], rf: [-.12, .4, -.1, 0, 0] }],
    [.66, { pel: [.02, -.18, .18], pr: [.22, .15, 0], ch: [.34, .22, .02], g: [.12, .9, .6], d: [.5, -.38, .78], lf: [.14, .16, .3, 0, .3] }],
    [.92, { ch: [.4, .18, .02], g: [.16, .94, .56], d: [.72, -.3, .62] }],
    [1.1, { ch: [.18, .12, 0], pr: [.1, .1, 0], g: [.06, 1.02, .62], d: [.42, .02, .9] }],
    [1.2, { pel: [0, -.13, .2], ch: [-.16, .03, 0], g: [-.1, 1.26, .62], d: [-.24, .44, .86] }],
    [1.34, { pel: [-.01, -.1, .18], ch: [-.4, -.06, -.02], pr: [-.18, .02, 0], g: [-.24, 1.5, .4], d: [-.46, .86, .1] }],
    [1.62, { pel: [0, -.09, .14], ch: [-.12, -.12, 0], pr: [-.05, -.03, 0], g: [-.06, 1.72, .24], d: [-.03, .62, -.78], lf: [.13, .36, .2, .1, .1] }],
    [1.78, { pel: [0, -.16, .34], ch: [0, .12, 0], g: [-.03, 1.6, .7], d: [0, .68, .73], lf: [.13, .74, .1, .04, -.1], rf: [-.14, .3, -.4, 0, .3] }],
    [1.87, { pel: [0, -.25, .42], ch: [.03, .28, 0], pr: [0, .17, 0], g: [-.02, 1.14, .98], d: [0, .02, 1], lf: [.13, .8, .1, 0, 0] }],
    [1.97, { pel: [0, -.29, .42], ch: [.04, .36, 0], g: [0, .86, .96], d: [.02, -.34, .94] }], [2.22, { g: [0, .88, .95], d: [.02, -.28, .96] }],
    [2.64, { pel: [0, -.12, .14], pr: [-.2, .06, 0], ch: [-.25, .09, 0], g: [-.1, 1.06, .56], d: [0, .6, .8], lf: [.13, .42, .15, .07, 0], rf: [-.15, .0, -.55, 0, .1] }],
    [3.0, { ...G0, g: [-.13, 1.08, .42], d: [.02, .78, .62] }], [3.4, {}]], { loop: true });

  // obouruční meč: široký vodorovný oblouk z boků, zvednutí nad rameno a těžký sek shora
  const V0 = { ...G0, lw: [1], lf: [.17, .22, .2, 0, 0], rf: [-.19, -.22, -.7, 0, 0], g: [-.16, 1.1, .42], d: [-.1, .9, .42] };
  C.velky = clip([
    [0, V0], [.55, { pel: [-.05, -.16, -.04], pr: [-.55, .06, 0], ch: [-.85, .05, -.03], hd: [-.08, .04], g: [-.36, 1.16, .3], d: [-.74, .5, -.44] }],
    [.8, { pel: [-.02, -.17, .04], pr: [-.2, .1, 0], ch: [-.45, .11, 0], g: [-.3, 1.08, .52], d: [-.9, .08, .42] }],
    [.92, { pel: [.03, -.17, .09], pr: [.12, .12, 0], ch: [.0, .13, 0], hd: [0, .04], g: [-.06, 1.06, .6], d: [-.16, .0, .99], rf: [-.2, -.06, -.4, .03, .35] }],
    [1.02, { pel: [.05, -.16, .1], pr: [.3, .1, 0], ch: [.28, .12, .02], g: [.14, 1.08, .55], d: [.74, .04, .67], rf: [-.18, .06, -.1, 0, .4] }],
    [1.2, { pel: [.05, -.14, .1], pr: [.42, .06, 0], ch: [.62, .07, .02], g: [.24, 1.16, .5], d: [.94, .22, .26] }],
    [1.55, { pel: [0, -.08, .08], pr: [.12, -.01, 0], ch: [.16, -.08, 0], g: [.06, 1.54, .42], d: [.3, .95, -.1], rf: [-.17, .2, -.1, .08, .2] }],
    [1.88, { pel: [0, -.07, .12], pr: [0, -.05, 0], ch: [0, -.16, 0], hd: [0, 0], g: [-.04, 1.72, .28], d: [-.02, .6, -.8], rf: [-.16, .44, -.1, .1, 0] }],
    [2.08, { pel: [0, -.15, .3], pr: [0, .1, 0], ch: [0, .1, 0], g: [-.03, 1.6, .68], d: [0, .72, .69], rf: [-.16, .66, -.05, 0, 0], lf: [.17, .22, .3, 0, .3] }],
    [2.17, { pel: [0, -.28, .36], pr: [0, .22, 0], ch: [0, .34, 0], hd: [0, .12], g: [-.02, 1.08, .94], d: [0, .0, 1] }],
    [2.25, { pel: [0, -.36, .34], pr: [0, .27, 0], ch: [0, .46, 0], g: [-.02, .7, .94], d: [0, -.42, .9] }], [2.62, { pel: [0, -.35, .34], g: [-.02, .71, .93] }],
    [3.1, { pel: [0, -.17, .14], pr: [-.15, .1, 0], ch: [-.2, .14, 0], hd: [0, .04], g: [-.1, .98, .58], d: [-.05, .6, .8], rf: [-.18, .2, -.4, .07, 0], lf: [.17, .22, .2, 0, .05] }],
    [3.6, V0], [4.0, {}]], { loop: true });

  // kladivo: nápřah vedle pravého ramene dozadu, oblouk nad hlavou a úder do země, potom široký švih zprava doleva
  const K0 = { ...G0, lw: [1], lf: [.18, .22, .2, 0, 0], rf: [-.19, -.2, -.7, 0, 0], g: [-.2, 1.14, .4], d: [-.22, .94, .1] };
  C.kladivo = clip([
    [0, K0], [.4, { pel: [-.04, -.13, -.05], pr: [-.45, .03, 0], ch: [-.72, .0, -.03], g: [-.34, 1.28, .24], d: [-.3, .74, -.6] }],
    [.68, { pel: [-.03, -.1, -.03], pr: [-.4, .0, 0], ch: [-.62, -.08, -.03], g: [-.34, 1.52, .2], d: [-.12, .36, -.92] }],
    [.92, { pel: [0, -.06, .07], pr: [-.08, -.05, 0], ch: [-.1, -.18, 0], hd: [0, .0], g: [-.12, 1.9, .24], d: [-.02, .5, -.86], rf: [-.17, .14, -.3, .1, .1] }],
    [1.08, { pel: [0, -.13, .2], pr: [0, .08, 0], ch: [0, .08, 0], hd: [0, .06], g: [-.05, 1.72, .62], d: [0, .92, .38], rf: [-.17, .44, -.1, .02, 0] }],
    [1.16, { pel: [0, -.25, .28], pr: [0, .22, 0], ch: [0, .32, 0], hd: [0, .12], g: [-.03, 1.14, .92], d: [0, .12, .99], rf: [-.17, .46, -.1, 0, 0], lf: [.18, .22, .3, 0, .25] }],
    [1.23, { pel: [0, -.38, .28], pr: [0, .34, 0], ch: [0, .58, 0], hd: [0, .2], g: [-.02, .46, .86], d: [0, -.54, .84] }], [1.6, { pel: [0, -.37, .28], g: [-.02, .48, .86] }],
    [1.95, { pel: [-.02, -.2, .2], pr: [-.15, .14, 0], ch: [-.25, .2, 0], hd: [0, .06], g: [-.16, .94, .62], d: [-.3, .62, .72] }],
    [2.3, { pel: [-.05, -.16, .12], pr: [-.5, .06, 0], ch: [-.85, .04, -.04], hd: [-.06, .04], g: [-.4, 1.16, .26], d: [-.68, .42, -.6] }],
    [2.5, { pel: [-.02, -.17, .18], pr: [-.15, .1, 0], ch: [-.4, .1, -.01], g: [-.32, 1.1, .54], d: [-.94, .08, .34] }],
    [2.6, { pel: [.02, -.17, .22], pr: [.12, .12, 0], ch: [.0, .13, 0], hd: [0, .04], g: [-.08, 1.08, .74], d: [-.22, .02, .97] }],
    [2.69, { pel: [.04, -.16, .22], pr: [.3, .1, 0], ch: [.34, .12, .02], g: [.14, 1.12, .66], d: [.7, .06, .71] }],
    [2.85, { pel: [.05, -.14, .2], pr: [.4, .07, 0], ch: [.6, .07, .03], g: [.24, 1.2, .5], d: [.93, .3, .2] }],
    [3.2, { pel: [.02, -.11, .12], pr: [.12, .05, 0], ch: [.2, .04, 0], g: [.04, 1.28, .5], d: [.35, .93, .12], rf: [-.18, .16, -.4, .07, 0] }], [3.65, K0], [4.05, {}]], { loop: true });
  // kouzelnická hůl: pravá drží hůl vedle těla, levá nabírá a vrhá kouzlo; na závěr obě ruce a úder do země
  const S0 = { ...G0, pr: [-.18, .02, 0], ch: [-.22, .03, 0], g: [-.38, 1.1, .3], d: [.0, .99, .12], l: [.24, 1.12, .42], ld: [-.1, .7, .7], cl: [.2], lw: [0] };
  C.hul = clip([
    [0, S0], [.4, { pel: [-.02, -.1, -.05], pr: [-.34, 0, 0], ch: [-.5, -.04, -.01], g: [-.42, 1.22, .22], d: [-.04, .96, -.26], l: [.1, 1.14, .36], cl: [.55] }],
    [.58, { pel: [0, -.13, .1], pr: [.04, .09, 0], ch: [.12, .12, 0], g: [-.38, 1.2, .5], d: [.05, .86, .5], l: [.2, 1.2, .68], cl: [0], lf: [.13, .4, .1, 0, 0] }],
    [.66, { pel: [0, -.15, .14], ch: [.2, .14, 0], g: [-.37, 1.18, .54], d: [.06, .8, .6], l: [.2, 1.22, .78] }], [.95, { ch: [.16, .11, 0], l: [.2, 1.2, .74], g: [-.37, 1.18, .52], d: [.05, .84, .54] }],
    [1.3, { pel: [.01, -.11, .06], pr: [-.25, .03, 0], ch: [-.4, .0, 0], g: [-.43, 1.24, .28], d: [-.06, .98, -.18], l: [.08, 1.1, .38], cl: [.6] }],
    [1.48, { pel: [0, -.15, .16], pr: [.06, .1, 0], ch: [.18, .14, 0], g: [-.38, 1.2, .54], d: [.06, .8, .6], l: [.2, 1.22, .78], cl: [0] }], [1.78, { ch: [.14, .1, 0], g: [-.38, 1.18, .52], d: [.05, .86, .5], l: [.18, 1.28, .72] }],
    [2.3, { pel: [0, -.05, .06], pr: [0, -.02, 0], ch: [0, -.1, 0], hd: [0, -.14], lw: [1], g: [-.1, 1.5, .46], d: [0, 1, .04], cl: [1], lf: [.13, .22, .15, 0, 0] }],
    [2.82, { pel: [0, -.03, .08], ch: [0, -.13, 0], hd: [0, -.2], g: [-.08, 1.58, .46], lf: [.13, .22, .15, 0, .1], rf: [-.15, -.1, -.4, 0, .25] }],
    [2.98, { pel: [0, -.2, .06], pr: [0, .12, 0], ch: [0, .18, 0], hd: [0, .08], g: [-.08, .98, .58], d: [0, 1, .0], lf: [.13, .24, .15, 0, 0] }], [3.35, { pel: [0, -.19, .06] }],
    [3.9, S0], [4.25, {}]], { loop: true, two: .3, ev: [[.64, 'orb'], [1.46, 'orb'], [2.98, 'wave']], glow: [[.25, .66], [1.1, 1.5], [2.1, 3.0]] });

  // luk: bokem k cíli, šíp z toulce, nasadit, natáhnout ke koutku úst, vypustit; pravá ruka je celou dobu uvolněná
  const B0 = { pel: [0, -.04, 0], pr: [-.8, .01, 0], ch: [-.8, .01, 0], hd: [-.1, .02], lf: [.06, .2, .1, 0, 0], rf: [-.06, -.2, -1.2, 0, 0], l: [.24, .98, .42], ld: [-.2, .9, .4], g: [-.22, .86, .1], d: [.1, .2, 1], cl: [1], cr: [.3] };
  C.luk = clip([
    [0, B0], [.28, { g: [-.44, 1.4, .1] }], [.5, { ch: [-.8, -.04, 0], g: [-.25, 1.68, -.06], cr: [.45] }], [.62, { g: [-.24, 1.66, -.07], cr: [.8] }],
    [.82, { g: [-.36, 1.72, .16], l: [.2, 1.14, .5] }], [1.12, { ch: [-.82, .01, 0], g: [-.04, 1.3, .44], l: [.12, 1.28, .58], ld: [-.05, 1, .05] }], [1.3, { g: [-.03, 1.36, .46], l: [.1, 1.36, .62] }],
    [1.9, { pel: [0, -.05, -.01], ch: [-1.12, -.01, 0], hd: [-.04, .0], g: [-.07, 1.52, .13], l: [.05, 1.5, .78], ld: [0, 1, 0], cr: [.72] }], [2.35, { g: [-.07, 1.525, .12] }],
    [2.4, { g: [-.1, 1.525, .06], cr: [.15], l: [.055, 1.5, .8] }], [2.65, { g: [-.17, 1.5, .0], cr: [.2], l: [.06, 1.48, .79] }], [3.1, { ...B0, g: [-.3, 1.05, .16] }], [3.35, B0], [3.6, {}]], { loop: true, take: .56, nock: 1.22, shoot: 2.36 });

  // šipka: ruce jdou obloukem zepředu nad hlavu a zůstanou natažené u uší až do vody
  const fly = { lw: [0], cr: [0], cl: [0] }, UP = z => ({ g: [-.05, 2.3, z], l: [.05, 2.3, z] });
  C.sipka = clip([
    [0, { pel: [0, -.01, 0], lf: [.08, .1, .05, 0, 0], rf: [-.08, .1, -.05, 0, 0], g: [-.25, .82, .06], l: [.25, .82, .06], ...fly }],
    [.5, { pel: [0, -.03, .01], ch: [0, -.02, 0], g: [-.2, 1.34, .78], l: [.2, 1.34, .78] }],
    [.95, { pel: [0, -.27, -.04], pr: [0, .42, 0], ch: [0, .56, 0], hd: [0, .15], g: [-.28, .84, -.02], l: [.28, .84, -.02], lf: [.08, .1, .05, 0, .08], rf: [-.08, .1, -.05, 0, .08] }],
    [1.1, { root: [0, 0, .04], rr: [0, .14], pel: [0, -.14, .02], pr: [0, .22, 0], ch: [0, .28, 0], hd: [0, .0], g: [-.2, 1.3, .95], l: [.2, 1.3, .95], lf: [.08, .06, .05, .0, .4], rf: [-.08, .06, -.05, .0, .4] }],
    [1.24, { root: [0, .08, .24], rr: [0, .5], pel: [0, -.02, 0], pr: [0, .06, 0], ch: [0, .06, 0], hd: [0, .04], g: [-.1, 2.1, .62], l: [.1, 2.1, .62], lf: [.08, .0, .05, .0, .8], rf: [-.08, .0, -.05, .0, .8] }],
    [1.45, { root: [0, .42, .82], rr: [0, 1.1], pel: [0, 0, 0], pr: [0, .05, 0], ch: [0, .16, 0], hd: [0, .14], ...UP(.24), lf: [.06, -.06, 0, .03, 1.1], rf: [-.06, -.06, 0, .03, 1.1] }],
    [1.7, { root: [0, .34, 1.44], rr: [0, 1.8], ch: [0, .14, 0], hd: [0, .12], ...UP(.16), lf: [.055, -.05, 0, .02, 1.25], rf: [-.055, -.05, 0, .02, 1.25] }],
    [1.94, { root: [0, -.32, 1.98], rr: [0, 2.35], pr: [0, 0, 0], ch: [0, .05, 0], hd: [0, .05], ...UP(.06), lf: [.05, -.04, 0, .01, 1.35], rf: [-.05, -.04, 0, .01, 1.35] }],
    [2.18, { root: [0, -1.5, 2.5], rr: [0, 2.45], ch: [0, .02, 0], hd: [0, .02], ...UP(.03) }], [2.55, { root: [0, -2.35, 3.3], rr: [0, 1.95], ch: [0, -.08, 0], ...UP(.0) }], [3.2, { root: [0, -2.3, 4.5], rr: [0, 1.45], ch: [0, -.04, 0], ...UP(.03) }], [3.9, { root: [0, -2.15, 5.5] }]], { air: true, splash: [2.12, 2.36] });
  // pád na záda, když hrdina padne
  C.smrt = clip([[0, { lf: [.1, .04, .2, 0, 0], rf: [-.1, -.02, -.2, 0, 0] }], [.3, { pel: [0, -.3, -.04], pr: [0, .25, .05], ch: [0, .4, .08], hd: [.1, .5], g: [-.3, .9, .3], l: [.3, .9, .3], rf: [-.14, -.16, -.3, 0, .6] }], [.62, { root: [0, -.5, -.25], rr: [0, -.75], pel: [0, -.1, 0], pr: [0, .1, 0], ch: [0, .15, 0], hd: [.1, .3], g: [-.5, 1.2, .3], l: [.52, 1.15, .28], lf: [.15, .25, .3, .25, 0], rf: [-.16, .1, -.3, .1, 0] }], [.95, { root: [0, -.84, -.35], rr: [0, -1.52], pel: [0, 0, 0], pr: [0, 0, 0], ch: [0, .02, 0], hd: [.35, -.02], g: [-.62, 1.08, -.1], l: [.66, 1.22, -.1], lf: [.17, .1, .4, .06, .3], rf: [-.2, .16, -.5, .3, .2] }], [1.1, { root: [0, -.83, -.35] }]], { air: true });
  // hůlka: krátké švihy zápěstím, levá ruka nabírá kouzlo; třetí kouzlo jde oběma rukama shora
  const H0 = { ...G0, g: [-.27, 1.14, .42], d: [.06, .72, .69], l: [.28, 1.08, .34], ld: [-.1, .7, .7], cl: [.15], lw: [0] };
  C.hulka = clip([
    [0, H0], [.26, { pel: [-.02, -.1, -.04], pr: [-.4, 0, 0], ch: [-.62, -.05, -.02], g: [-.40, 1.46, .14], d: [-.16, .78, -.60], l: [.22, 1.16, .46], cl: [.45] }], [.42, { pel: [0, -.14, .1], pr: [.05, .1, 0], ch: [.16, .12, 0], g: [-.14, 1.32, .72], d: [.04, .12, .99], l: [.34, 1.04, .12], cl: [.1], lf: [.13, .36, .1, 0, 0] }], [.72, { g: [-.13, 1.30, .70], d: [.05, .16, .98] }],
    [.98, { pel: [.01, -.12, .06], pr: [.2, .05, 0], ch: [.42, .02, 0], g: [.12, 1.36, .44], d: [.62, .66, .42], l: [.36, 1.1, .2] }], [1.14, { pel: [0, -.14, .1], pr: [-.1, .08, 0], ch: [-.24, .1, 0], g: [-.38, 1.28, .62], d: [-.42, .16, .89] }], [1.46, { g: [-.40, 1.26, .58], d: [-.5, .2, .84] }],
    [1.92, { pel: [0, -.05, .02], pr: [0, -.02, 0], ch: [0, -.14, 0], hd: [0, -.14], g: [-.16, 1.86, .22], d: [.05, .98, .05], l: [.16, 1.84, .24], cl: [.4] }], [2.14, { pel: [0, -.2, .16], pr: [0, .13, 0], ch: [0, .2, 0], hd: [0, .06], g: [-.09, 1.28, .76], d: [.03, .1, .99], l: [.12, 1.26, .74], cl: [0], lf: [.13, .44, .1, 0, 0] }], [2.5, { pel: [0, -.18, .15] }], [2.95, H0], [3.3, {}]], { loop: true, ev: [[.42, 'orb'], [1.14, 'orb'], [2.14, 'orb']], glow: [[.1, .42], [.8, 1.14], [1.6, 2.14]] });
  // kniha: leží otevřená na levé dlani, pravá ruka kouzlí nad stránkami
  const N0 = { ...G0, pr: [-.06, .02, 0], ch: [-.08, .05, 0], hd: [.12, .2], g: [-.22, 1.17, .40], d: [.1, .5, .8], l: [.13, 1.07, .40], ld: [.97, .05, .22], cl: [.12], cr: [.12], lw: [0] };
  C.kniha = clip([
    [0, N0], [.28, { ch: [-.2, .06, 0], g: [.02, 1.30, .36], cr: [.35] }], [.46, { pel: [0, -.13, .08], pr: [.1, .08, 0], ch: [.2, .1, 0], hd: [0, .03], g: [-.20, 1.34, .74], cr: [0], lf: [.13, .34, .1, 0, 0] }], [.76, { g: [-.22, 1.32, .70] }],
    [1.02, { pr: [-.2, .02, 0], ch: [-.4, -.04, 0], hd: [.1, .1], g: [-.38, 1.62, .24], cr: [.4] }], [1.2, { pel: [0, -.14, .1], pr: [.06, .1, 0], ch: [.14, .14, 0], hd: [0, .04], g: [-.10, 1.30, .76], cr: [0] }], [1.52, { g: [-.12, 1.28, .72] }],
    [2.0, { pel: [0, -.05, 0], pr: [0, -.02, 0], ch: [0, -.1, 0], hd: [0, -.1], l: [.15, 1.34, .44], g: [-.16, 1.74, .32], cr: [.3] }], [2.24, { pel: [0, -.18, .1], pr: [0, .1, 0], ch: [.06, .15, 0], hd: [0, .08], l: [.16, 1.12, .44], g: [-.14, 1.24, .74], cr: [0] }], [2.6, {}], [3.05, N0], [3.4, {}]], { loop: true, ev: [[.46, 'orb'], [1.2, 'orb'], [2.24, 'orb']], glow: [[.1, .46], [.8, 1.2], [1.65, 2.24]] });
  // kuše: pažba u ramene, výstřel trhne zpátky, pak se zbraň skloní a levá ruka natáhne tětivu a přiloží šipku
  const X0 = { pel: [0, -.07, 0], pr: [-.42, .03, 0], ch: [-.48, .04, 0], hd: [-.05, .1], lf: [.1, .24, .1, 0, 0], rf: [-.12, -.2, -.9, 0, 0], g: [-.115, 1.395, .30], d: [.0, .95, .30], l: [-.045, 1.40, .62], ld: [-.95, .2, .15], cr: [.85], cl: [.55], lw: [0] };
  C.kuse = clip([
    [0, X0], [.10, {}], [.17, { pel: [0, -.07, -.03], ch: [-.52, -.02, 0], g: [-.12, 1.425, .235], l: [-.05, 1.455, .555] }], [.34, { pel: [0, -.07, 0], ch: [-.48, .04, 0], g: [-.115, 1.395, .29], l: [-.045, 1.40, .61] }],
    [.62, { ch: [-.3, .12, 0], hd: [0, .26], g: [-.16, 1.13, .34], d: [0, .97, .2], l: [-.05, 1.16, .60] }], [.74, { l: [-.05, 1.25, .54], cl: [.9] }], [.96, { l: [-.11, 1.25, .36] }], [1.06, { l: [.02, 1.12, .34], cl: [.5] }], [1.22, { l: [-.08, 1.26, .44] }], [1.36, { l: [-.05, 1.18, .60] }], [1.7, X0], [2.1, {}]], { loop: true, shoot: .12, nabito: .96, sipka: 1.22 });
  return { ZERO, apply, at, clip, C, stand, euler, turn2, solid, guard };
})();
