'use strict';
/**
 * Pohyby koně: krok, klus, cval a trysk plynule přecházejí podle rychlosti. Každá noha má svou dráhu kopyta a klouby se
 * k ní dopočítají, takže kopyta po zemi nekloužou. Navíc skok, vzepětí, otáčení na místě a živý stoj.
 */
const Kun = (() => {
  const { Q, v3, Kostra } = Zvirata, TAU2 = Math.PI * 2, { sin, cos, min, max, abs, hypot, atan2, sqrt } = Math, mix = (a, b, t) => a + (b - a) * t, cl = (v, a = 0, b = 1) => max(a, min(b, v)), sm = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, X = a => Q.axis(1, 0, 0, a), Y = a => Q.axis(0, 1, 0, a), Z = a => Q.axis(0, 0, 1, a), mul = (...q) => q.reduce((a, b) => Q.mul(a, b)), fr = x => x - Math.floor(x);
  // f: kdy dopadne levá zadní, levá přední, pravá zadní, pravá přední; d: jaký díl kroku stojí na zemi; s: délka kroku při rychlosti v
  const CHODY = [
    { v: 1.5, f: [0, .25, .5, .75], d: .63, s: 1.62, h: .075, b2: .016, b1: 0, p: .008, ro: .022, krk: .05, kyv: .050 },
    { v: 3.6, f: [0, .5, .5, 0], d: .43, s: 2.55, h: .15, b2: .040, b1: 0, p: .010, ro: .012, krk: 0, kyv: .010 },
    { v: 7.2, f: [0, .34, .28, .62], d: .36, s: 3.75, h: .20, b2: 0, b1: .060, p: .085, ro: .010, krk: .12, kyv: .075 },
    { v: 13.5, f: [0, .47, .12, .62], d: .245, s: 5.7, h: .25, b2: 0, b1: .068, p: .070, ro: .008, krk: .34, kyv: .085 },
  ], KL = ['d', 's', 'h', 'b2', 'b1', 'p', 'ro', 'krk', 'kyv'];
  const rot = ([y, z], a) => [y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)], uh = ([y, z]) => atan2(z, -y);
  /** Dva články od bodu k cíli v rovině nohy. vpred = kloub uprostřed míří dopředu. */
  const dva = (c, l1, l2, vpred) => { const d = cl(hypot(c[0], c[1]), abs(l1 - l2) + .004, (l1 + l2) * .9993), u = uh(c), k = Math.acos(cl((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * (vpred ? 1 : -1), a = u + k, K = [-cos(a) * l1, sin(a) * l1]; return [a, uh([-cos(u) * d - K[0], sin(u) * d - K[1]])]; };
  class Jezdecky {
    constructor(m) { this.k = new Kostra(m); this.m = m; this.t = Math.random() * 20; this.ph = 0; this.ch = { ...CHODY[0], f: [...CHODY[0].f] }; this.v = 0; this.air = 0; this.ot = 0; this.nk = [0, 0]; this.us = [0, 0, 0, 0]; this.oc = Array.from({ length: 6 }, () => [0, 0, 0, 0]); this.mrk = 2; this.zine = new Zvirata.Zine(this.k, k => { const b = (n, p) => k.bod(this.b[n], p), t = []; for (const s of [1, -1]) t.push([b('stehno_' + (s > 0 ? 'l' : 'r'), [.15 * s, 1.22, -.66]), b('stehno_' + (s > 0 ? 'l' : 'r'), [.16 * s, .98, -.60]), .215, .19, 12], [b('berec_' + (s > 0 ? 'l' : 'r'), [.165 * s, .95, -.58]), b('berec_' + (s > 0 ? 'l' : 'r'), [.15 * s, .62, -.77]), .15, .075, 4]); t.push([b('panev', [0, 1.30, -.60]), b('panev', [0, 1.24, -.70]), .255, .225, 12], [b('krk1', [0, 1.52, .42]), b('krk1', [0, 1.66, .62]), .165, .125, 9], [b('krk2', [0, 1.72, .70]), b('krk2', [0, 1.86, .88]), .112, .090, 9], [b('krk1', [0, 1.36, .58]), b('krk2', [0, 1.52, .80]), .178, .128, 9], [b('krk2', [0, 1.52, .80]), b('hlava', [0, 1.76, .98]), .128, .100, 9], [b('hrud', [0, 1.20, .30]), b('hrud', [0, 1.25, .60]), .285, .20, 9], [b('hlava', [0, 1.90, 1.06]), b('hlava', [0, 1.70, 1.22]), .092, .082, 2], [b('hrbet', [0, 1.20, -.45]), b('hrbet', [0, 1.20, .25]), .29, .30, 8]); return t; }); this.b = m.at; this.N = ['zl', 'pl', 'zr', 'pr'].map(n => { const s = n[1], z = n[0] === 'z', j = z ? ['stehno_', 'berec_', 'hlezno_', 'zspenka_', 'zkopyto_'] : ['lopatka_', 'rameno_', 'predni_', 'zapesti_', 'spenka_', 'kopyto_'], i = j.map(q => this.k.i(q + s)), J = i.map(q => m.J[q]), v = (a, b) => [J[b][1] - J[a][1], J[b][2] - J[a][2]], sg = s === 'l' ? 1 : -1; return { z, s, sg, i, J, l: J.slice(1).map((_, a) => v(a, a + 1)), len: J.slice(1).map((_, a) => hypot(...v(a, a + 1))), spicka: [-.083, z ? .098 : .108], rod: this.k.i(z ? 'panev' : 'hrud'), dop: 0 }; }); this.step({ v: 0 }, 0); }
    /**
     * st: v rychlost vpřed, toc rychlost otáčení, air ve vzduchu, vy, sklon a naklon terénu, zem(x, z) výška země pod místem proti středu koně,
     *     vzepeti 0 až 1, brzda 0 až 1, hlava [do strany, nahoru]
     */
    step(st, dt) {
      const { k, ch } = this, v = max(0, st.v || 0), q = 1 - Math.exp(-dt * 7); this.t += dt; const t = this.t; this.v = v; this.air += ((st.air ? 1 : 0) - this.air) * (1 - Math.exp(-dt * (st.air ? 11 : 16))); this.ot += ((st.toc || 0) - this.ot) * (1 - Math.exp(-dt * 6)); const na_miste = v < .25 && abs(this.ot) > .35, vv = na_miste ? .9 : v;
      let i = 0; while (i < 2 && vv > CHODY[i + 1].v) i++; const [A, B] = [CHODY[i], CHODY[i + 1]], w = sm(A.v * 1.12, B.v * .92, vv); for (const n of KL) ch[n] = mix(ch[n], mix(A[n], B[n], w), dt ? q : 1); for (let n = 0; n < 4; n++) { let d = fr(mix(A.f[n], A.f[n] + (fr(B.f[n] - A.f[n] + .5) - .5), w) - ch.f[n] + .5) - .5; ch.f[n] = fr(ch.f[n] + d * (dt ? q : 1)); }
      const jde = sm(.12, .8, vv), vr = mix(A.v, B.v, w), s = ch.s * cl(sqrt(vv / vr), .55, 1.25), fq = vv / s; this.ph = fr(this.ph + dt * fq * (1 - this.air * .85)); const ph = this.ph, dy = Math.sin(t * 1.25), rear = st.vzepeti || 0, e = sm(0, 1, rear), air = this.air, zv = (1 - air) * (1 - e);
      // ---------- trup
      this.rear = e; const C1 = cos(TAU2 * (ph - .94)), C2 = cos(TAU2 * (ph - .16)), dva2 = -cos(TAU2 * 2 * (ph - ch.f[1] - ch.d * .5)), rych = sm(6, 14, v), klid = 1 - jde, sk = (st.sklon || 0), brz = st.brzda || 0; let y = (ch.b2 * dva2 + ch.b1 * C1) * jde * zv - .012 * jde - .030 * rych - .02 * brz, p = (ch.p * C2 * zv + brz * .07) * jde + sk + air * cl((st.vy || 0) * .035, -.26, .24) + e * .86, kl = ch.ro * sin(TAU2 * (ph - ch.f[0])) * jde + (st.naklon || 0) + cl(-this.ot * v * .010, -.16, .16);
      if (klid > 0) { const vaha = sin(t * .31) * .5 + sin(t * .17 + 2) * .5; kl += vaha * .010 * klid; y -= .004 * (1 + dy) * klid; }
      k.nula(); const stred = mix(.52, -.10, e); k.root = [0, y - sin(p) * stred - e * .16, (1 - cos(p)) * stred + e * .10 + (klid * sin(t * .31) * .006)]; const ohyb = cl(-this.ot * .05, -.10, .10); k.set('panev', mul(Y(-ohyb), X(-p), Z(kl))); const pru = ch.p * .8 * sin(TAU2 * (ph - .12)) * jde * zv * sm(5, 8, v); k.set('hrbet', mul(X(pru * .55), Y(ohyb), Z(sin(TAU2 * ph) * .012 * jde))); k.set('hrud', mul(X(-pru * .4 + dy * .0025 * klid), Y(ohyb * .9)));
      // ---------- krk a hlava: vyvažují pohyb trupu, v klidu se kůň rozhlíží
      this.mrk -= dt; if (this.mrk < 0) { this.mrk = 1.6 + Math.random() * 3.6; this.cil = klid > .5 ? [(Math.random() - .5) * .7, (Math.random() - .45) * .22] : [(Math.random() - .5) * .12, 0]; this.usi = [0, 0, 0, 0].map(() => (Math.random() - .5) * .9); } const qh = 1 - Math.exp(-dt * 2.4), hl = this.cil || [0, 0]; this.nk[0] = mix(this.nk[0], hl[0] + cl(-this.ot * -.16, -.3, .3) + (st.hlava?.[0] || 0), qh); this.nk[1] = mix(this.nk[1], hl[1] + (st.hlava?.[1] || 0), qh);
      const kyv = ch.kyv * jde * zv * (v < 5 ? cos(TAU2 * 2 * (ph - ch.f[1] - .1)) : cos(TAU2 * (ph - .62))), dol = ch.krk * jde * (1 - air * .6) + p * .42 - e * .50 - brz * .16, n1 = this.nk; k.set('krk1', mul(X(dol * .62 + kyv * .6 - n1[1] * .5), Y(n1[0] * .40), Z(-kl * .3))); k.set('krk2', mul(X(dol * .30 + kyv * .3 - n1[1] * .3), Y(n1[0] * .32), Z(-kl * .3))); k.set('hlava', mul(X(-dol * .60 - kyv * .75 + .05 * rych + brz * .24 + e * .10 - n1[1] * .2 + dy * .006 * klid), Y(n1[0] * .30), Z(-kl * .3 - n1[0] * .12)));
      for (let n = 0; n < 4; n++) this.us[n] = mix(this.us[n], (this.usi?.[n] || 0) * (1 - rych * .7), 1 - Math.exp(-dt * 9)); const zpet = -.30 * rych - .25 * e; k.set('ucho_l', mul(X(zpet + this.us[1] * .12), Y(this.us[0] * .8))); k.set('ucho_r', mul(X(zpet + this.us[3] * .12), Y(this.us[2] * .8)));
      // ---------- ocas: řetěz, který zaostává za tělem
      const vlaj = cl(v * .030, 0, .36) + air * .16, mach = sin(t * .9) > .75 ? sin(t * 7) * .24 : 0; for (let n = 0; n < 6; n++) { const o = this.oc[n], c0 = (n === 0 ? .10 + vlaj * .62 : n === 1 ? vlaj * .62 : n < 4 ? vlaj * .16 - .02 : -vlaj * .10) + p * (n < 2 ? .5 : 0) + (n ? sin(TAU2 * (ph - n * .11)) * .075 * jde * sm(2, 7, v) : 0) + sin(t * 1.1 - n * .5) * .015, c1 = cl(this.ot * .10, -.25, .25) + mach * klid * (n ? .8 : .35) + sin(t * .8 - n * .6) * .03 + sin(TAU2 * ph - n * .5) * .035 * jde, h = min(dt, .033); for (const [a, c] of [[0, c0], [1, c1]]) { o[a + 2] += ((c - o[a]) * (90 - n * 9) - o[a + 2] * 11) * h; o[a] += o[a + 2] * h; } if (!dt) o[0] = c0; k.set('ocas' + n, mul(X(o[0]), Z(o[1]))); }
      k.place();
      // ---------- nohy
      const a = min(.70, s * ch.d / 2), uz = jde > .01 ? mix(1, .62, rych) : 1; this.dopad = null;
      this.N.forEach((N, n) => {
        const u = fr(ph - ch.f[n]), d = ch.d, na = u < d, J = N.J, jk = J.length - 1, vz = na_miste ? abs(this.ot) * .0 : 1; let dz = 0, h = 0, pk = 0, zat = 0, sv = 0, lift;
        if (na) { const q2 = u / d; dz = a * (1 - 2 * q2); pk = .80 * sm(.66, 1, q2) ** 1.4; zat = sin(Math.PI * min(1, q2 * 1.25)) * mix(.25, 1, sm(1, 9, v)); } else { const q2 = (u - d) / (1 - d); sv = sin(Math.PI * q2); dz = a * (-1 + 2 * (q2 - sin(TAU2 * q2) * .13)) + a * .10 * sin(Math.PI * q2) * q2; lift = ch.h * (N.z ? .80 : 1); h = lift * sin(Math.PI * q2 ** (N.z ? .85 : .78)) ** 1.25; pk = mix(mix(.80, N.z ? 1.15 : 1.75, sm(0, .32, q2)), -.14, sm(.38, .90, q2)) * (1 - sm(.93, 1, q2)); }
        if (N.na !== undefined && na && !N.na && jde > .5 && zv > .8) { this.dopad = { z: N.z, x: J[jk][0], v }; } N.na = na; dz *= jde * vz; h *= jde; pk *= jde; zat *= jde; if (na_miste) { h *= 1.2; dz = -N.sg * 0 + (na ? .10 * (1 - 2 * u / d) : -.10 + .2 * (u - d) / (1 - d)) * (N.z ? 1 : -1) * Math.sign(this.ot) * N.sg; }
        // v klidu si kůň občas odlehčí zadní nohu
        if (klid > .5 && N.z) { const od = sm(.55, .9, sin(t * .13 + (N.sg > 0 ? 0 : 2.6))) * klid * (1 - e); pk += od * .55; dz += od * .05; h += od * .006; }
        const x0 = J[jk][0] * uz; let z0 = J[jk][2] + dz, zz = st.zem ? st.zem(x0, z0) : -sin(0), sp = [J[jk][1] + N.spicka[0], J[jk][2] + N.spicka[1]], tp = [sp[0] + h + zz, sp[1] + dz], ho = rot(N.spicka, pk), K0 = [tp[0] - ho[0], tp[1] - ho[1]], pa = pk * .72 - .42 * zat, lp = N.l[jk - 1], r = rot(lp, pa), F = [x0, K0[0] - r[0], K0[1] - r[1]];
        // ve vzduchu a při vzepětí visí noha od těla
        const vol = N.z ? air : max(air, e); if (vol > .01) { const sk2 = cl((st.vy || 0) * .12, -1, 1), kop = e > .02 ? sin(t * 7 + N.sg * 1.4) * .10 * e : 0, c = N.z ? [J[jk - 1][1] + mix(.16, .05, sk2 * .5 + .5), J[jk - 1][2] - mix(-.16, .34, sk2 * .5 + .5)] : e > air ? [J[jk - 1][1] + .30 + N.sg * .05 + kop, J[jk - 1][2] + .20 + kop] : [J[jk - 1][1] + mix(.06, .36, sk2 * .5 + .5), J[jk - 1][2] + mix(.30, .16, sk2 * .5 + .5)]; const W = k.bod(N.rod, [J[jk - 1][0], ...c]); F = v3.mix(F, W, vol); pk = mix(pk, (N.z ? .7 : e > air ? 1.5 : mix(-.1, 1.5, sk2 * .5 + .5)) - p, vol); pa = mix(pa, pk * .75, vol); }
        this.noha(N, F, pk, pa, h / .25 * (N.z ? 0 : 1), dz);
      });
      k.uloz(); this.zine.step(dt, { vitr: st.vitr || [0, 0, -v], dol: st.dol, toc: this.ot }); return this;
    }
    noha(N, F, pk, pa, zdvih, dz) {
      const { k } = this, { i, J, l, len } = N, G0 = k.G[N.rod], inv = Q.inv(G0), c = v3.add(J[0], Q.rot(inv, v3.sub(F, k.bod(N.rod, J[0])))), jf = N.z ? 3 : 4, hl = J[0][1] - J[jf][1], al = atan2(c[0] - J[0][0] - (J[jf][0] - J[0][0]), hl), R = Q.mul(G0, Z(al)), ty = (c[1] - J[0][1]) / cos(al), tz = c[2] - J[0][2], out = [];
      if (N.z) { // stehno, bérec a nárt se skládají společně, jako u skutečného koně
        const poz = f => { const a = [-f * .62, f * .78, -f * .50], r = [0, 1, 2].map(n => rot(l[n], a[n])); return [a, [r[0][0] + r[1][0] + r[2][0], r[0][1] + r[1][1] + r[2][1]]]; }, D = hypot(ty, tz); let lo = -.52, hi = 1.45; for (let n = 0; n < 16; n++) { const m = (lo + hi) / 2, q = poz(m)[1]; if (hypot(...q) > D) lo = m; else hi = m; } const [a, s] = poz((lo + hi) / 2), th = -(uh([ty, tz]) - uh(s)); out.push(a[0] + th, a[1] + th, a[2] + th);
      } else {
        const E0 = [J[2][1] - J[0][1], J[2][2] - J[0][2]], L = (len[2] + len[3]) * .9985; let E = [E0[0] + .045 * zdvih, E0[1] + cl((tz - (J[4][2] - J[0][2])) * .30, -.15, .17) + .03 * zdvih], r = [ty - E[0], tz - E[1]], D = hypot(...r); if (D > L) { const q = min(.17, D - L) / D; E = [E[0] + r[0] * q, E[1] + r[1] * q]; r = [ty - E[0], tz - E[1]]; } const [a1, a2] = dva(E, len[0], len[1], true), [b1, b2] = dva(r, len[2], len[3], true); out.push(-(a1 - uh(l[0])), -(a2 - uh(l[1])), -(b1 - uh(l[2])), -(b2 - uh(l[3]))); // predloktí a holeň
      }
      out.forEach((a, n) => k.svet(i[n], Q.mul(R, X(a)))); const od = i[0]; k.place(od); k.svet(i[jf], X(pa)); k.svet(i[jf + 1], X(pk)); k.place(od);
    }
    get sedlo() { return this.k.matice(this.k.i('hrbet')); }
    /** Místo na koni převedené do soustavy sedla. */
    doSedla(w) { const b = this.k.i('hrbet'); return v3.add(this.m.J[b], Q.rot(Q.inv(this.k.G[b]), v3.sub(w, this.k.P[b]))); }
    /** Míry a pohyb jezdce pro postavu (modely/js/jizda.js). faze 0 až 1 je nasedání. */
    jezdec(o = {}) {
      const { h } = this.m, { ph, ch, v } = this, jde = sm(.3, 1.2, v), klus = sm(2.2, 3.2, v) * sm(6, 4.6, v), cval = sm(5, 7, v), r = sm(9, 13, v), hl = this.k.i('hlava'), u = h.udidlo, w = TAU2 * ph, e = this.rear || 0;
      const hop = klus * .085 * (.5 - .5 * cos(w)) + cval * (.020 - .028 * cos(w - 5.6)) + this.air * .05, kyv = klus * .10 * (.5 - .5 * cos(w)) + cval * (1 - r) * .07 * cos(w - 4.1) + r * .05 * cos(w - 4.1) + (1 - klus - cval) * jde * .02 * sin(w * 2) + e * .42 + this.air * .16 - (o.brzda || 0) * .22 + sin(this.t * 1.25) * .004;
      const S = h.sedlo, tah = .30 + r * .22 + e * .05 + cval * .05 * cos(w - 4.4); return { typ: 'kun', sedlo: S, tren: [[.350, S[1] - .665 + r * .05, .07], [-.350, S[1] - .665 + r * .05, .07]], ruce: [-.075, S[1] + .25 - r * .02, S[2] + tah], rych: r, hop, kyv, hopR: -hop * .5, bok: cl(this.ot * .05 * min(1, v / 6), -.14, .14), toc: cl(-this.ot * .2, -.5, .5), hlava: o.hlava || 0, hlavaX: -e * .3, predklon: [.05, .50], ven: .34, stuj: [.68, .10], faze: o.faze ?? 1, udidlo: [1, -1].map(s => this.doSedla(this.k.bod(hl, [u[0] * s, u[1] + .012, u[2] - .01]))), pres: [1, -1].map(s => this.doSedla(this.k.bod(this.k.i('krk1'), [.196 * s, 1.50, .60]))), zaves: h.zaves, kuze: o.kuze, telo: [[[0, 1.26, -.55], [0, 1.21, .0], .31, .335], [[0, 1.21, 0], [0, 1.24, .42], .335, .28], [[0, S[1] - .085, -.24], [0, S[1] - .085, .30], .13, .11]] };
    }
  }
  return { Jezdecky, CHODY };
})();
