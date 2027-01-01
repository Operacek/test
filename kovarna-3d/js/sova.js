'use strict';
/**
 * Pohyby létající sovy: mávání s ohnutými letkami, plachtění, střemhlavý let, brzdění, přistání, chůze a stoj se složenými křídly.
 * Každé křídlo má tři kosti ruky a šest vějířových kostí, které drží letky. Peří se proto skládá a rozevírá jako u ptáka.
 */
const Sova = (() => {
  const { Q, v3, Kostra } = Zvirata, TAU2 = Math.PI * 2, { sin, cos, min, max, abs, hypot, atan2 } = Math, mix = (a, b, t) => a + (b - a) * t, cl = (v, a = 0, b = 1) => max(a, min(b, v)), sm = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, X = a => Q.axis(1, 0, 0, a), Y = a => Q.axis(0, 1, 0, a), Z = a => Q.axis(0, 0, 1, a), mul = (...q) => q.reduce((a, b) => Q.mul(a, b)), fr = x => x - Math.floor(x);
  const rot = ([y, z], a) => [y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)], uh = ([y, z]) => atan2(z, -y);
  /** Složené křídlo: úhly směrů v rovině křídla (osa x ven, z dopředu) pro paži, předloktí, ruku a šest vějířových kostí. */
  const SLOZ = [atan2(-.80, -.12), atan2(1, .46), atan2(-.96, -.06)], SLOZP = [-1.28, -1.28, -1.32, -1.40, -1.50, -1.55];
  /** Přitažené křídlo ve střemhlavém letu a při švihu nahoru: ruka míří dozadu, letky leží rovnoběžně a tvoří souvislou plochu. */
  const PRIT = [-.92, .62, -1.16], PRITP = [-1.60, -1.60, -1.58, -1.54, -1.47, -1.36];
  class Letecka {
    constructor(m) {
      this.k = new Kostra(m); this.m = m; this.t = Math.random() * 20; this.L = 0; this.w = 1; this.ph = 0; this.kr = 0; this.mavS = 0; this.hl = [0, 0, 0]; this.hlc = [0, 0, 0]; this.cas = 1; this.ot = 0; this.zat = 1; this.ocS = 0; this.st2 = Array.from({ length: 3 }, () => [0, 0, 0, 0]); this.brz = 0; this.strm = 0; const J = m.J, a = m.at;
      this.KR = ['l', 'r'].map(s => { const sg = s === 'l' ? 1 : -1, r = ['rameno_', 'loket_', 'zapesti_'].map(n => a[n + s]), v = [0, 1, 2, 3, 4, 5].map(n => a['vej' + n + '_' + s]), u = (p, q) => atan2(q[2] - p[2], (q[0] - p[0]) * sg); return { sg, r, v, k: [u(J[r[0]], J[r[1]]), u(J[r[1]], J[r[2]]), u(J[r[2]], [m.h.konec[0] * sg, 0, m.h.konec[2]])], p: m.h.smery.map(d => atan2(d[2], d[0])) }; });
      this.NO = ['l', 'r'].map(s => { const i = ['stehno_', 'berec_', 'behak_', 'prsty_', 'palec_'].map(n => a[n + s]), Jj = i.map(q => J[q]), v = n => [Jj[n + 1][1] - Jj[n][1], Jj[n + 1][2] - Jj[n][2]]; return { sg: s === 'l' ? 1 : -1, i, J: Jj, l: [v(0), v(1), v(2)] }; }); this.step({}, 0);
    }
    /**
     * st: v rychlost, let ve vzduchu, sklon (nahoru kladný) a naklon těla, toc otáčení, mach 0 až 1 jak moc mává, zaber 0 až 1 silné máchnutí,
     *     strmhlav 0 až 1 složená křídla, brzda 0 až 1, zatez přetížení (1 = klid), prikrc 0 až 1 přikrčení při nasedání
     */
    step(st, dt) {
      const { k } = this, a = this.m.at, v = st.v || 0, e = r => dt ? 1 - Math.exp(-dt * r) : 1; this.t += dt; const t = this.t; this.v = v; this.L = mix(this.L, st.let ? 1 : 0, e(st.let ? 9 : 7)); const L = this.L, zem = 1 - L; this.ot = mix(this.ot, st.toc || 0, e(5)); this.brz = mix(this.brz, st.brzda || 0, e(5)); this.strm = mix(this.strm, st.strmhlav || 0, e(6)); this.zat = mix(this.zat, st.zatez ?? 1, e(6)); this.mavS = mix(this.mavS, max(st.mach || 0, st.zaber || 0), e(10)); const M = this.mavS, B = this.brz, D = this.strm * (1 - .8 * M);
      // ---------- mávání: dolů rychle a s plným křídlem, nahoru s pokrčeným
      this.ph = fr(this.ph + dt * (mix(1.25, 1.75, M) + B * .5)); const ph = this.ph, c = p => cos(TAU2 * fr(ph - p)), s = p => sin(TAU2 * fr(ph - p)), A = L * M, nahoru = max(0, -s(0)), up = sm(.1, .9, nahoru); const sl = 1 - L, sd = L * cl(D * .96 + A * up * .46 + B * .10 + sin(t * .7) * .01), rv = 1 - sm(0, .8, L);
      const pl = .5 * sin(t * 1.1) * .02 * L + (this.zat - 1) * .10, d1 = L * (.10 + .10 * B - D * .20) + A * (.08 + .64 * c(0)) + pl, d2 = L * (.05 + .05 * B) + A * .34 * c(.10) + pl * .6, d3 = L * (.16 + .10 * B + D * .10) + A * .46 * c(.20) + pl * 1.8, tw = A * s(.02) * .34 - L * (D * .05) + B * .18, lag = A * s(.06);
      // ---------- tělo
      const kl = st.naklon || 0, sk = st.sklon || 0, jde = sm(.15, .9, v) * zem; this.kr = fr(this.kr + dt * max(.9, v / 1.5) * (jde > 0 ? 1 : 0)); const kr = this.kr, pr = st.prikrc || 0, dech = sin(t * 1.5), kol = jde * sin(TAU2 * kr) * .09, stoj = zem * (.44 - .16 * jde);
      k.nula(); k.O ||= {}; const p = mix(stoj + pr * .05, sk + B * .55 + A * .03 * c(.3), L), vys = -A * .17 * c(.03) * 1 + L * .02 * sin(t * 1.1); k.root = [0, mix(-this.m.h.zem - .05 - .16 * pr + dech * .006 + jde * .030 * cos(TAU2 * 2 * kr), vys, L), 0]; k.set('telo', mul(Z(kl * L), X(-p), Z(kol)));
      // ---------- hlava: drží rovinu, na zemi se trhaně rozhlíží
      this.cas -= dt; if (this.cas < 0) { this.cas = .7 + Math.random() * 2.6; const r = Math.random; this.hlc = zem > .5 ? [(r() - .5) * 1.9, (r() - .5) * .35, (r() - .5) * .5 * (r() < .5 ? 1 : 0)] : [(r() - .5) * .25, 0, 0]; } for (let i = 0; i < 3; i++) this.hl[i] = mix(this.hl[i], this.hlc[i], e(11)); const h = this.hl, zpet = L * .06 - D * .10, yw = h[0] + cl(-this.ot * -.18, -.35, .35) * L; const rov = .62 * p - L * sk * .35 - zpet; this.mrk = (this.mrk ?? 2) - dt; if (this.mrk < 0) this.mrk = 2 + Math.random() * 4; const mr = this.mrk < .22 ? sin(Math.PI * this.mrk / .22) : 0; for (const s of ['l', 'r']) k.set('vicko_' + s, X(-.10 + mr * 1.25 + L * .06)); k.set('krk', mul(X(rov * .5), Y(yw * .35), Z(-kl * L * .30 - kol * .5))); k.set('hlava', mul(X(rov * .5 - h[1]), Y(yw * .65), Z(-kl * L * .30 - kol * .5 + h[2])));
      // ---------- ocas a stuhy
      const roz = L * (.10 + B * .55 + abs(kl) * .12 - D * .38) - zem * .40; this.ocS = mix(this.ocS, roz, e(6)); k.set('ocas', mul(X(L * (-B * .55 - .05 + (sk > 0 ? -sk * .12 : 0) + A * .09 * s(.2)) + zem * (-.10 + .10 * p)), Y(-this.ot * .05 * L), Z(-kl * .35 * L))); k.set('ocas_l', Y(-this.ocS)); k.set('ocas_r', Y(this.ocS));
      for (let n = 0; n < 3; n++) { const o = this.st2[n], c0 = -p * (n ? .10 : .25) * L - zem * (n ? .02 : .12) + sin(t * 2.3 - n * 1.1) * mix(.03, .10, L) + A * .10 * s(.25 + n * .12), c1 = cl(this.ot * .16, -.4, .4) * L + sin(t * 1.7 - n * .9) * .06, hh = min(dt, .033); for (const [i, q] of [[0, c0], [1, c1]]) { o[i + 2] += ((q - o[i]) * 50 - o[i + 2] * 8) * hh; o[i] += o[i + 2] * hh; } for (const [x, sg] of [['l', 1], ['r', -1]]) k.set(`stuha${n + 1}_${x}`, mul(X(o[0]), Y(o[1] + sg * zem * (n ? -.02 : .03)))); }
      // ---------- křídla
      for (const K of this.KR) {
        const { sg, r, v: F } = K, out = zem * .13; k.O[r[0]] = [sg * out, zem * .06, zem * .05]; const rl = -rv * 1.22, G = (d, tx, ya) => mul(Y(sg * rv * .30), Z(sg * (d + rl)), X(tx), Y(-sg * ya)), G0 = mul(Z(kl * L), X(-p), Z(kol)); const ks = [0, 1, 2].map(n => G([d1, d1 + d2, d1 + d2 + d3 * (1 - rv)][n], tw * .5, (SLOZ[n] - K.k[n]) * sl + (PRIT[n] - K.k[n]) * sd)); ks.forEach((g, n) => { const q = Q.mul(G0, g); k.G[r[n]] = q; k.R[r[n]] = n ? Q.mul(Q.inv(k.G[r[n - 1]]), q) : g; });
        const df = [d1, d1 + d2 * .5, d1 + d2, d1 + d2 + d3 * .5, d1 + d2 + d3 - lag * .10 + (this.zat - 1) * .08, d1 + d2 + d3 - lag * .20 + (this.zat - 1) * .14], rod = [0, 0, 1, 1, 2, 2], tws = [.3, .7, 1, 1, .8, .5]; for (let n = 0; n < 6; n++) { const ya = (SLOZP[n] - K.p[n]) * sl + (PRITP[n] - K.p[n]) * sd + B * .06 * L * (n - 2) * .3, g = Q.mul(G0, G(df[n] * (1 - rv) + (d1 * rv), tw * tws[n] + .02 * n * rv, ya)); k.R[F[n]] = Q.mul(Q.inv(k.G[r[rod[n]]]), g); }
      }
      k.place();
      // ---------- nohy
      for (const N of this.NO) {
        const { sg, i, J, l } = N, u = fr(kr + (sg > 0 ? 0 : .5)), na = u < .58; let dz = 0, hh = 0, pk = 0; const A2 = min(.26, v * .24) * jde, Z0 = this.m.h.zem; if (na) { dz = A2 * (1 - 2 * u / .58); pk = .55 * sm(.68, 1, u / .58); } else { const q = (u - .58) / .42; dz = A2 * (-1 + 2 * q); hh = sin(Math.PI * q) * .11; pk = mix(.55, -.25, sm(0, .8, q)) * (1 - sm(.85, 1, q)); } hh *= jde; pk *= jde;
        const nat = B * L, cw = [J[3][0], J[3][1] - Z0 + hh, J[3][2] + dz + .10], let0 = k.bod(0, [J[3][0] * mix(.72, 1.05, nat), mix(1.235, .72, nat), mix(-.60, .46, nat)]), T = v3.mix(cw, let0, L), G0 = k.G[0], c0 = v3.add(J[0], Q.rot(Q.inv(G0), v3.sub(T, k.bod(0, J[0])))), al = atan2(c0[0] - J[3][0], J[0][1] - J[3][1]), R = Q.mul(G0, Z(al)), ty = (c0[1] - J[0][1]) / cos(al), tz = c0[2] - J[0][2]; const poz = f => { const b = [-f * .70, f * .95, -f * .95], r = [0, 1, 2].map(n => rot(l[n], b[n])); return [b, [r[0][0] + r[1][0] + r[2][0], r[0][1] + r[1][1] + r[2][1]]]; }, DD = hypot(ty, tz); let lo = -.55, hi = 1.45; for (let n = 0; n < 16; n++) { const q = (lo + hi) / 2; if (hypot(...poz(q)[1]) > DD) lo = q; else hi = q; } const [b, sv] = poz((lo + hi) / 2), th = -(uh([ty, tz]) - uh(sv)); b.forEach((x, n) => k.svet(i[n], Q.mul(R, X(x + th)))); k.place(i[0]); const po = mix(pk, mix(1.75, -.75, nat) - p, L); k.svet(i[3], X(po)); k.svet(i[4], X(mix(-pk * .3, mix(-.95, .75, nat) - p, L))); k.place(i[3]);
      }
      k.uloz(); this.M = M; this.p = p; return this;
    }
    get sedlo() { return this.k.matice(0); }
    jezdec(o = {}) {
      const { h } = this.m, S = h.sedlo, L = this.L, M = this.M * L, r = L * sm(8, 24, this.v) * (1 - this.brz), c = cos(TAU2 * (this.ph - .1)), p = this.p, m = h.madlo, T = [.490, S[1] - .585, .60];
      return { typ: 'sova', sedlo: S, tren: [T, [-T[0], T[1], T[2]]], ruce: [-.085, S[1] + .22 - r * .05, S[2] + .34 + r * .10], rych: r, hop: M * .035 * (c * .5 + .5), kyv: p * .72 * (1 - L) + L * cl(p * .45, -.25, .40) + M * .05 * c - this.brz * .1, hopR: 0, stoj: .02, bok: cl(o.naklonJ ?? 0, -.3, .3), toc: cl(-this.ot * .2, -.5, .5), hlava: o.hlava || 0, hlavaX: L * cl(-p * .3, -.3, .3), predklon: [.06, .66], ven: .30, stuj: [.88, .46], faze: o.faze ?? 1, udidlo: [1, -1].map(s => [m[0] * s, m[1], m[2]]), zaves: [.19, S[1] - .05, .50], venku: .17, kuze: o.kuze, telo: [[[0, 1.54, -.40], [0, 1.60, .44], .47, .49], [[0, 1.60, .44], [0, 1.70, .86], .49, .43], [[0, S[1] - .10, .28], [0, S[1] - .10, .58], .16, .12]] };
    }
  }
  return { Letecka };
})();
