# Bájná sova: tělo, závoj kolem očí, tisíce jednotlivých per, křídla s letkami, pařáty a postroj.
# Klidová poloha je let s roztaženými křídly. Spuštění: blender -b --factory-startup --python sova.py -- <složka modely>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from zaklad import *
ARG = sys.argv[sys.argv.index('--') + 1:]; KOREN = ARG[0]; rng = np.random.default_rng(11)

RAM, LOK, ZAP, TIP = V(.44, 1.80, .28), V(1.27, 1.84, .00), V(2.38, 1.86, .36), V(3.30, 1.85, .20)   # rameno, loket, zápěstí, konec ruky
OSA = np.array([RAM + [.06, 0, 0], LOK, ZAP, TIP]); SS = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(OSA, axis=0), axis=1))]); SS = SS / SS[-1]
ruka = lambda s: np.stack([np.interp(s, SS, OSA[:, k]) for k in range(3)], -1)
VEJ = np.array([0, SS[1], (SS[1] + SS[2]) / 2, SS[2], (SS[2] + 1) / 2, 1.])                              # kde na křídle sedí šest vějířových kostí
K = [('telo', -1, (0, 1.52, 0)), ('krk', 0, (0, 1.72, .86)), ('hlava', 1, (0, 1.84, 1.16)), ('ocas', 0, (0, 1.56, -1.02)), ('ocas_l', 3, (.08, 1.56, -1.10)), ('ocas_r', 3, (-.08, 1.56, -1.10))]
for s, x in (('l', 1), ('r', -1)): b = len(K); K += [('stuha1_' + s, 3, (.15 * x, 1.55, -1.25)), ('stuha2_' + s, b, (.24 * x, 1.53, -2.15)), ('stuha3_' + s, b + 1, (.30 * x, 1.50, -3.0))]
for s, x in (('l', 1), ('r', -1)): b = len(K); K += [('stehno_' + s, 0, (.27 * x, 1.30, -.10)), ('berec_' + s, b, (.33 * x, .86, .12)), ('behak_' + s, b + 1, (.33 * x, .42, -.16)), ('prsty_' + s, b + 2, (.33 * x, .085, -.02)), ('palec_' + s, b + 2, (.33 * x, .085, -.08))]
for s, x in (('l', 1), ('r', -1)):
    b = len(K); m = V(x, 1, 1); K += [('rameno_' + s, 0, RAM * m), ('loket_' + s, b, LOK * m), ('zapesti_' + s, b + 1, ZAP * m)]
    for i, q in enumerate(VEJ): K.append((f'vej{i}_{s}', b + (0, 0, 1, 1, 2, 2)[i], ruka(q) * m))
for s, x in (('l', 1), ('r', -1)): K.append(('vicko_' + s, 2, (.182 * x, 1.895, 1.492)))
JM = [k[0] for k in K]; I = JM.index; nK = len(K); M = Model(K)
def w1(n, *kosti):
    w = np.zeros((n, nK))
    for jm, v in kosti: w[:, I(jm)] += v
    return w

# ---------- tělo
TELO = [(-1.16, 1.56, 0, .10, .09, .10), (-.95, 1.55, 0, .20, .19, .22), (-.60, 1.52, 0, .33, .36, .39), (-.20, 1.50, 0, .43, .47, .50), (.20, 1.52, 0, .46, .49, .53), (.55, 1.58, 0, .42, .45, .46), (.85, 1.68, 0, .35, .38, .38), (1.05, 1.78, 0, .34, .36, .38)]
pole = Pole((0, -.05, -1.4), (.75, 2.45, 1.9), .0115); a = pole.pridej
a(trubka(TELO), .05); a(elip((0, 1.88, 1.24), (.455, .405, .40)), .10, (V(0, 1.4, .8), V(.5, 2.4, 1.7)))
a(elip((0, 1.34, .36), (.36, .26, .42)), .12, (V(0, 1, -.1), V(.4, 1.7, .9)))                                                # prsa
a(elip((.185, 1.885, 1.600), (.235, .235, .085), otoc(ry=.42)), .03, (V(0, 1.6, 1.35), V(.5, 2.2, 1.75)), 'minus')               # mísy závoje
a(kaps((0, 2.10, 1.545), (0, 1.80, 1.615), .030, .038), .06, (V(0, 1.7, 1.4), V(.15, 2.2, 1.75)))                              # hřbet nosu
a(kaps((.06, 2.035, 1.585), (.30, 2.125, 1.47), .030, .030), .035, (V(0, 1.9, 1.3), V(.42, 2.25, 1.75)))                       # obočí
ZN = [(-.06, 1.20, .28, .22, .24, .19), (.06, .98, .32, .155, .165, .14), (.02, .78, .33, .11, .11, .105), (-.09, .56, .33, .078, .078, .078), (-.15, .42, .33, .066, .070, .068), (-.09, .24, .33, .060, .064, .062), (-.05, .12, .33, .062, .070, .066)]
a(trubka(ZN), .07); P, T = pole.sit(15000); N = pole.smer(P, .014); ax = np.abs(P[:, 0]); y, z = P[:, 1], P[:, 2]; E = sousede(len(P), T)
W = np.zeros((len(P), nK)); sd = np.where(P[:, 0] >= 0, 0, 1); A = P.copy(); A[:, 0] = ax; noha = (trubka(ZN)(A) < trubka(TELO)(A) + .02) & (y < 1.12)
W[:, 0] = 1; m = z > .74; W[m] = 0; W[m, I('krk')] = 1; m = (z > 1.0) | ((y > 1.95) & (z > .9)); W[m] = 0; W[m, I('hlava')] = 1; m = z < -.98; W[m] = 0; W[m, I('ocas')] = 1
for s in (0, 1):
    for jm, lo, hi in (('stehno_', .84, 9), ('berec_', .41, .84), ('behak_', -1, .41)): m = noha & (sd == s) & (y > lo) & (y <= hi); W[m] = 0; W[m, I(jm + 'lr'[s])] = 1
W = rozmaz(W, E, np.where(noha & (y < .7), 5, 22))
briško = lambda Q, n: np.clip(hladce(.45, -.55, n[:, 1] + .25 * np.minimum(Q[:, 2], .6)) , 0, 1)
ao = stin(pole, P, N, .2); c = np.zeros((len(P), 4)); c[:, 0] = briško(P, N) * .7; c[:, 3] = ao * .55; M.dil(P, T, N, 7, W, None, c, np.tile([.32, .3], (len(P), 1)))
kd = KDTree(len(P)); [kd.insert(p, i) for i, p in enumerate(P)]; kd.balance()
def vaha(p): r = kd.find_n(p, 4); w = np.mean([W[i] for _, i, _ in r], 0); return w

# ---------- sedlo: míry předem, aby pod ním nerostlo peří
SZ = (.28, .78); hreb = lambda zz: max(yy for yy in np.linspace(1.5, 2.3, 400) if pole.hodnota(V(0, yy, zz)[None])[0] < 0); pod_sedlem = lambda p: SZ[0] - .02 < p[2] < SZ[1] + .02 and p[1] > 1.50 and pole.hodnota(np.array(p)[None])[0] < .1

# ---------- pero
TV = lambda t: np.clip(t / .16, 0, 1)**.55 * np.sqrt(np.clip(1 - np.clip((t - .62) / .38, 0, 1)**2.3 * .985, 0, 1))
def pero(koren, smer, nor, delka, sirka, w, c, rad=4, prohnuti=.08, klen=.10, bok=0., posun=.5):
    """Jedno pero: brk uprostřed, prapor po stranách. prohnuti = o kolik se konec stáčí dolů, bok = zahnutí do strany, posun = kde napříč leží brk."""
    smer = norm(np.asarray(smer, float)); nor = np.asarray(nor, float); nor = norm(nor - smer * (nor @ smer)); s = np.cross(nor, smer); t = np.linspace(0, 1, rad); D = koren + smer * (delka * t)[:, None] + s * (delka * bok * t**2)[:, None] - nor * (delka * prohnuti * t**2)[:, None]; tt = norm(np.gradient(D, axis=0)); nn = norm(nor - tt * (tt @ nor)[:, None]); ss = np.cross(nn, tt); ww = (sirka * TV(t))[:, None]; L = D - ss * ww * 2 * posun - nn * ww * klen; R = D + ss * ww * 2 * (1 - posun) - nn * ww * klen
    Pp = np.stack([L, D, R], 1).reshape(-1, 3); nl = norm(nn - ss * klen * 1.6); nr = norm(nn + ss * klen * 1.6); Nn = np.stack([nl, nn, nr], 1).reshape(-1, 3); i = np.arange(rad - 1)[:, None] * 3; Tt = (i[:, :, None] + np.array([[0, 1, 3], [1, 4, 3], [1, 2, 4], [2, 5, 4]])[None]).reshape(-1, 3); u = np.tile([0, .5, 1], rad); v = np.repeat(t, 3)
    PERA.append((Pp, Tt, Nn, np.repeat(tt, 3, 0), np.broadcast_to(w, (len(Pp), nK)), np.broadcast_to(c, (len(Pp), 4)) * np.stack([np.ones_like(v), np.ones_like(v), np.ones_like(v), .55 + .45 * hladce(0, .5, v)], 1), np.stack([u, v], 1)))
PERA = []
def rozmisti(hustota, kolik=60000):
    """Body rovnoměrně po těle, rozestup určuje hustota(bod, normála); 0 = nic."""
    Ar = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); t = rng.choice(len(T), kolik, p=Ar / Ar.sum()); u, v = rng.random((2, kolik)); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]; Q = P[T[t, 0]] * (1 - u - v)[:, None] + P[T[t, 1]] * u[:, None] + P[T[t, 2]] * v[:, None]; mr = .05; bun = {}; o = []
    nq = pole.smer(Q, .014)
    for q, n in zip(Q, nq):
        r = hustota(q, n)
        if r <= 0: continue
        g = tuple(np.floor(q / mr).astype(int)); k = int(math.ceil(r / mr)); ok = True
        for i in range(-k, k + 1):
            for j in range(-k, k + 1):
                for l in range(-k, k + 1):
                    for e in bun.get((g[0] + i, g[1] + j, g[2] + l), ()):
                        if (e[0] - q[0])**2 + (e[1] - q[1])**2 + (e[2] - q[2])**2 < r * r: ok = False; break
                    if not ok: break
                if not ok: break
            if not ok: break
        if ok: bun.setdefault(g, []).append(q); o.append((q, n, r))
    return o
OKO = V(.182, 1.895, 1.535); tvar = lambda q: np.linalg.norm((np.array([abs(q[0]), q[1], q[2]]) - OKO) * [1, 1, .6])
def hustota(q, n):
    x = abs(q[0])
    if pod_sedlem(q) and x < .44: return 0
    if q[1] < .13: return 0
    if x > .30 and 1.62 < q[1] < 1.98 and .08 < q[2] < .46: return .085
    if q[2] > 1.40 and q[1] > 1.55 and n[2] > .15: return .0245 if tvar(q) > .112 and not (x < .030 and q[1] < 1.90) else 0
    if q[2] > .95: return .052
    if q[1] < .95: return .050
    return .078
for q, n, r in rozmisti(hustota):
    x = abs(q[0]); sg = 1 if q[0] >= 0 else -1; te = lambda d, zd_: norm(d - n * (d @ n)) + n * zd_; b = float(briško(q[None], n[None])[0]); w = vaha(q); zr = 0.; zd = rng.random()
    if r < .03:    # závoj: peříčka se paprskovitě rozbíhají od oka, okraj je tmavý a svítí
        e = np.array([q[0] - OKO[0] * sg, q[1] - OKO[1], (q[2] - OKO[2]) * .3]); d = np.linalg.norm(e); okr = hladce(.235, .285, d); stred = hladce(.06, .02, x) * hladce(1.95, 2.05, q[1]); sm = te(norm(e) if not stred else V(0, 1, -.3), .16); pero(q, sm, n, .078 + .03 * okr, .0155, w, [max(.10, .97 - .80 * okr - .30 * hladce(.150, .115, d) - .8 * stred), .45 * okr + .3 * stred, zd, .95], 3, .05); continue
    if q[2] > .95: sm = V(q[0] * .55, .10 if q[1] > 1.9 else -.35, -1.); cel = hladce(.045, .0, abs(math.hypot(q[0], (q[2] - 1.28) * .9) - .15)) * (q[2] < 1.40) * (q[1] > 2.1); pero(q, te(sm, .20), n, r * 2.9, r * .78, w, [b * .9, .22 + .78 * cel, zd, .95], 3, .10); continue
    if q[1] < .95 and x > .15: pero(q, te(V(0, -1, -.18), .16), n, r * 2.6, r * .70, w, [.9, .10, zd, .9], 3, .06); continue
    sm = V(q[0] * .10, -.10 - .30 * b * hladce(-.9, .2, q[2]), -1); pero(q, te(sm, .17), n, r * 2.75 * (1 + .25 * (1 - b)), r * .88, w, [b, (.42 if b < .5 else .30) * (.5 + rng.random() * .6), zd, .95], 4, .10)
# okraj závoje: dvojitá řada delších per
for sg in (1, -1):
    for a_ in np.linspace(-2.75, 1.95, 64):
        q = V((OKO[0] + math.cos(a_) * .262) * sg, OKO[1] + math.sin(a_) * .268, 1.50 - .07 * max(0, math.cos(a_)))
        if abs(q[0]) < .02: continue
        for _ in range(8): q = q - pole.smer(q[None], .014)[0] * (pole.hodnota(q[None])[0] - .004)
        n = pole.smer(q[None], .014)[0]; sm = V(math.cos(a_) * sg, math.sin(a_), -.55); pero(q, sm + n * .35, n, .15, .026, vaha(q), [.10, .75, rng.random(), 1], 4, .16)
    # ouška z dlouhých světelných per
    for i in range(9): f = i / 8; q = V((.235 + .075 * f) * sg, 2.165 - .045 * f, 1.40 - .10 * f); pero(q, V((.42 + .5 * f) * sg, .85 - .25 * f, -.62 - .3 * f), V(.2 * sg, .5, .9), .48 - .22 * abs(f - .35) * 1.6, .040, w1(1, ('hlava', 1))[0], [.06 + .1 * f, 1, rng.random(), 1], 7, .10)
    # vousky kolem zobáku
    for i in range(44): f = (i % 22) / 21; q = V((.034 + .016 * (i // 22)) * sg, 1.925 - .17 * f, 1.598 + .012 * f); pero(q, V((.62 - .25 * f) * sg, .30 - 1.2 * f, .22), V(.1 * sg, .2, 1), .075, .008, w1(1, ('hlava', 1))[0], [.72, 0, rng.random(), .9], 4, .30)
    for i in range(30): f = i / 29; q = V((.045 + .235 * f) * sg, 2.030 + .085 * f, 1.605 - .125 * f); pero(q, V((.55 + .5 * f) * sg, .42 - .12 * f, .05 - .6 * f), V(-.1 * sg, .25, 1), .125 + .05 * f, .020, w1(1, ('hlava', 1))[0], [.10, .55, rng.random(), 1], 4, .12)   # obočí

# ---------- křídla
SMERY = np.array([[-.10, 0, -1], [.0, 0, -1], [.05, 0, -1], [.26, 0, -1], [.80, 0, -.72], [1, 0, -.20]]); SMERY = norm(SMERY); DELKY = np.array([.84, 1.02, 1.06, 1.20, 1.66, 1.42])
def na_kridle(s):
    f = np.interp(s, VEJ, np.arange(6)); i = min(int(f), 4); f -= i; return i, f
def letka(s, sg, del_k, sir, vys, c, rad, pred=0., proh=.05, bok=0., posun=.5, klon=0., smer_k=1., spod=False):
    i, f = na_kridle(s); d = norm(SMERY[i] * (1 - f) + SMERY[i + 1] * f); d = norm(d * smer_k + V(0, 0, -1) * (1 - smer_k)); l = (DELKY[i] * (1 - f) + DELKY[i + 1] * f) * del_k; q = ruka(s) + [0, vys, 0] + V(0, 0, 1) * pred; d = norm(d + V(0, klon, 0)); m = V(sg, 1, 1); n = V(0, -1 if spod else 1, 0); w = np.zeros(nK); w[I(f'vej{i}_' + ('l' if sg > 0 else 'r'))] = 1 - f; w[I(f'vej{i + 1}_' + ('l' if sg > 0 else 'r'))] = f
    b = bok * (sg if not spod else -sg); pero(q * m, d * m, n, l, sir, w, c, rad, proh * (-1 if spod else 1), .07, b, posun if (sg > 0) != spod else 1 - posun)
for sg in (1, -1):
    prim = np.linspace(SS[2] + .012, .995, 10); sek = np.linspace(.03, SS[2] - .012, 17)
    for j, s in enumerate(prim): letka(s, sg, 1, .105 - .020 * (j / 9), -.012 + .0035 * j, [.03, .95, rng.random(), 1], 11, proh=-.05, bok=.05, posun=.5 - .24 * (.4 + .6 * j / 9))
    for j, s in enumerate(sek): letka(s, sg, 1, .105, -.016 + .0015 * j, [.10, .80, rng.random(), 1], 9, proh=.07, posun=.42)
    for vr, (n_, dl, si, vy, zar, ton, pr) in enumerate([(30, .56, .082, .026, .62, .02, .01), (36, .38, .066, .050, .50, .05, .03), (42, .26, .054, .070, .42, .02, .055), (46, .19, .046, .080, .30, .0, .085), (50, .14, .040, .076, .25, .03, .115)]):
        for s in np.linspace(.0, .998, n_): letka(np.clip(s + rng.normal(0, .004), 0, 1), sg, dl * rng.uniform(.93, 1.07) * (1 - .18 * (s > SS[2]) * (vr > 0)), si, vy - .014 * s, [ton, zar * rng.uniform(.8, 1.1), rng.random(), .95], 5, pred=pr * (1 - .45 * s), proh=.12, klon=.03)
    for vr, (n_, dl, si, vy, zar, ton, pr) in enumerate([(28, .55, .085, -.045, .20, .80, .0), (34, .36, .066, -.068, .12, .95, .03), (40, .24, .055, -.080, .08, 1, .065), (44, .16, .046, -.072, .08, .9, .10)]):
        for s in np.linspace(.0, .99, n_): letka(s, sg, dl * (1 - .2 * (s > SS[2])), si, vy + .016 * s, [ton, zar, rng.random(), .85], 4, pred=pr * (1 - .45 * s), proh=.08, klon=-.03, spod=True)
    for s in np.linspace(.0, 1, 74):   # náběžná hrana
        for v_, nn_ in ((.050, .6), (.018, .3), (-.020, -.3), (-.050, -.5)): i, f = na_kridle(s); w = np.zeros(nK); w[I(f'vej{i}_' + ('l' if sg > 0 else 'r'))] = 1 - f; w[I(f'vej{i + 1}_' + ('l' if sg > 0 else 'r'))] = f; q = ruka(s) + [0, v_ * (1.1 - .5 * s), (.125 if abs(v_) < .03 else .095) - .05 * s]; pero(q * V(sg, 1, 1), V(.80 * sg, 7 * v_, -.34), V(0, v_ * 20, 1), .125, .036, w, [.05 if v_ > 0 else .6, .45, rng.random(), 1], 4, .10)
    r_ = [.085, .078, .070, .066, .060, .050, .040, .02]; sp = np.linspace(0, 1, 8); q, t, n, ta = lano(ruka(sp) * V(sg, 1, 1), r_, 10); q[:, 1] = 1.845 + (q[:, 1] - 1.845) * .8; w = np.zeros((len(q), nK)); sq = np.repeat(sp, 10)
    for u, s in enumerate(sq): i, f = na_kridle(s); w[u, I(f'vej{i}_' + ('l' if sg > 0 else 'r'))] = 1 - f; w[u, I(f'vej{i + 1}_' + ('l' if sg > 0 else 'r'))] = f
    M.dil(q, t if sg > 0 else t[:, ::-1], n, 7, w, ta, np.tile([.1, 0, 0, .5], (len(q), 1)), np.tile([.32, .3], (len(q), 1)))
# ---------- ocas: dvanáct per ve vějíři a dvě dlouhé světelné stuhy
for j in range(12):
    u = (j + .5) / 6 - 1; uh = u * .50; d = V(math.sin(uh), 0, -math.cos(uh)); q = V(u * .15, 1.575 - .012 * abs(u) * 6, -1.02 + .03 * abs(u)); w = w1(1, ('ocas', 1 - abs(u)), ('ocas_l' if u > 0 else 'ocas_r', abs(u)))[0]; pero(q, d, V(0, 1, 0), 1.34 - .18 * abs(u), .105, w, [.06, .85, rng.random(), 1], 9, .03, posun=.5 - .16 * u)
    pero(q + [0, .03, .0], d, V(0, 1, 0), .70, .085, w, [.03, .6, rng.random(), 1], 6, .05); pero(q + [0, -.035, .0], d, V(0, -1, 0), .74, .09, w, [.9, .15, rng.random(), .85], 5, -.03)
    pero(q + [0, .055, .12], d, V(0, 1, 0), .48, .075, w, [.03, .5, rng.random(), 1], 5, .07)
for s, sg in (('l', 1), ('r', -1)):
    t = np.linspace(0, 1, 26); D = np.stack([sg * (.14 + .17 * np.sin(t * 1.6)), 1.555 - .05 * t, -1.10 - 2.85 * t], 1); zz = D[:, 2]; st = [I(f'stuha{i}_{s}') for i in (1, 2, 3)]; f = np.interp(-zz, [1.25, 2.15, 3.0], [0, 1, 2]); w = np.zeros((26, nK)); i = np.clip(f.astype(int), 0, 1); g = f - i; w[np.arange(26), np.array(st)[i]] = 1 - g; w[np.arange(26), np.array(st)[i + 1]] = g
    sir = .035 + .030 * np.sin(t * 3.1)**2 + .085 * np.exp(-((t - .90) / .07)**2); sir[-1] = .004; q, tr, n, ta, uv = pas(D, sir * 2, V(0, 1, 0)); M.dil(q, tr, n, 7, np.repeat(w, 2, 0), ta, np.tile([.05, 1, .3, 1], (len(q), 1)), np.stack([uv[:, 0], .35 + .6 * uv[:, 1]], 1))
n0 = 0; G = [[], [], [], [], [], [], []]
for p in PERA:
    for k in range(7): G[k].append(p[k] + n0 if k == 1 else p[k])
    n0 += len(p[0])
G = [np.concatenate(g) for g in G]; M.dil(G[0], G[1], G[2], 7, G[4], G[3], G[5], G[6]); print('per', len(PERA))

# ---------- oči, zobák, pařáty
def kulicka(c, r, n=18):
    a, b = np.meshgrid(np.linspace(0, np.pi, n), np.linspace(0, 2 * np.pi, n * 2, endpoint=False), indexing='ij'); q = np.stack([np.sin(a) * np.cos(b), np.sin(a) * np.sin(b), np.cos(a)], -1).reshape(-1, 3); t = []; m = n * 2
    for i in range(n - 1):
        for k in range(m): p, s = i * m + k, i * m + (k + 1) % m; t += [(p, p + m, s), (s, p + m, s + m)]
    return V(*c) + q * r, np.array(t), q
for x in (1, -1):
    q, t, n = kulicka((OKO[0] * x, OKO[1], 1.492), .104); R = otoc(ry=.16 * x).T; n2 = n @ R.T; M.dil(V(OKO[0] * x, OKO[1], 1.492) + n2 * .104, t, n2, 2, 'hlava', None, np.tile([1, 0, 0, 1.], (len(q), 1)), np.where(n[:, 2:] > 0, n[:, :2] * .5 + .5, 0))
    a_, b_ = np.meshgrid(np.linspace(0, 1, 10), np.linspace(0, 1, 26), indexing='ij'); th = a_ * 1.28; fi = b_ * 2 * np.pi; q = np.stack([np.sin(th) * np.cos(fi), np.cos(th), np.sin(th) * np.sin(fi)], -1).reshape(-1, 3); na = .62; kx = otoc(rx=-na * .0, rz=.30 * x).T; q = q @ kx.T; t = np.array([t_ for i in range(9) for k in range(25) for t_ in ((i * 26 + k, i * 26 + k + 1, i * 26 + 26 + k), (i * 26 + k + 1, i * 26 + 27 + k, i * 26 + 26 + k))]); M.dil(V(OKO[0] * x, OKO[1], 1.492) + q * .1085, t, q, 8, 'vicko_' + ('l' if x > 0 else 'r'), None, np.tile([.28, 0, 0, .8], (len(q), 1)))
    q = np.linspace(0, 2 * np.pi, 40, endpoint=False); ring = np.stack([np.cos(q) * .104, np.sin(q) * .104, np.full(40, .012)], 1) @ R.T + V(OKO[0] * x, OKO[1], 1.505); q, t, n, ta = lano(ring, .0125, 8, True); M.dil(q, t, n, 8, 'hlava', ta, np.tile([.0, .0, 0, .9], (len(q), 1)))
def tvar_sit(f, lo, hi, krok, cil, mat, w, c):
    pl = Pole(lo, hi, krok); pl.D = f(pl.body((slice(None),) * 3)).astype(np.float32); q, t = pl.sit(cil); M.dil(q, t, pl.smer(q), mat, w, None, np.tile(c, (len(q), 1)), None)
zob = lambda P: smin(smin(kaps((0, 1.895, 1.585), (0, 1.865, 1.665), .046, .042)(P), kaps((0, 1.865, 1.665), (0, 1.790, 1.705), .042, .027)(P), .03), kaps((0, 1.790, 1.705), (0, 1.715, 1.685), .024, .003)(P), .025)
tvar_sit(lambda P: np.maximum(zob(P), -np.abs(P[..., 1] - 1.0) * 0 - 1), (0, 1.66, 1.5), (.09, 1.98, 1.78), .0055, 900, 8, 'hlava', [1, 0, 0, 1])
def prst(kost, x0, z0, smer, l, sg):
    """Opeřený prst s drápem."""
    s = norm(V(*smer)); p0 = V(x0, .092, z0); D = np.array([p0, p0 + s * l * .35 + [0, .035, 0], p0 + s * l * .72 + [0, .004, 0], p0 + s * l + [0, -.022, 0]]); D = np.stack([np.interp(np.linspace(0, 3, 10), range(4), D[:, k]) for k in range(3)], 1); q, t, n, ta = lano(D, np.interp(np.linspace(0, 1, 10), [0, .3, .55, .8, 1], [.050, .044, .040, .040, .030]), 10); M.dil(q, t, n, 8, kost, ta, np.tile([.25, 0, 0, .9], (len(q), 1)))
    a = D[-1]; u = np.linspace(0, 1, 9); C = a + s * (np.sin(u * 1.5) * .155)[:, None] + V(0, 1, 0) * (.030 * np.sin(u * np.pi) - .085 * u**1.7)[:, None]; C[:, 1] = np.maximum(C[:, 1], .004); q, t, n, ta = lano(C, .026 * (1 - u)**.75 + .001, 8); M.dil(q, t, n, 8, kost, ta, np.tile([0, .0, 0, 1], (len(q), 1)))
    for i in range(16): f = (i % 8) / 8 * .8; b = p0 + s * l * f + [0, .05, 0]; st = np.cross(s, V(0, 1, 0)); k = 1 if i < 8 else -1; PR.append((b + st * .022 * k, s + st * .25 * k + V(0, .0, 0), V(0, 1, 0) + st * .6 * k, kost))
PR = []; PERA = []
for s, sg in (('l', 1), ('r', -1)):
    for dx, dz, l, zz in ((.10, 1, .25, .02), (.62, .80, .23, .01), (-.36, .95, .22, .02)): prst('prsty_' + s, .33 * sg + dx * .05 * sg, zz, (dx * sg, 0, dz), l, sg)
    prst('palec_' + s, .33 * sg, -.10, (.12 * sg, 0, -1), .17, sg)
for b, d, n, k in PR: pero(b, d, n, .10, .030, w1(1, (k, 1))[0], [.9, .1, rng.random(), .9], 3, .2)
n0 = 0
for p in PERA: M.dil(p[0], p[1], p[2], 7, p[4], p[3], p[5], p[6])

# ---------- postroj: sedlo vzniká odsazením od hřbetu
kS = .0062; S = Pole((0, 1.40, .10), (.56, 2.22, .98), kS); Gd = S.body((slice(None),) * 3); d0 = pole.hodnota(Gd).astype(np.float32); X, Y, Z = Gd[..., 0], Gd[..., 1], Gd[..., 2]; sz = S.ax[2][None, None, :]; hrb = np.array([hreb(v) for v in S.ax[2]])[None, None, :]; kz = lambda a, b: hladce(a, b, sz)
obr = np.maximum(np.maximum(SZ[0] - Z, Z - SZ[1]), 1.60 + .9 * (Z - .53)**2 * 2 - Y); deska = lambda od, do, tv, k=.01: smax(smax(d0 - do, od - d0, .004), tv, k); decka = deska(.0, .050, obr, .02); lem = deska(.0, .060, np.maximum(obr, -(obr + .030)), .008)
vys = .085 + .125 * kz(.42, .29) + .070 * kz(.62, .73); sir = np.interp(sz, [.28, .36, .48, .62, .74], [.17, .19, .16, .125, .085]); sed = smax(smax(Y - (hrb + vys - .55 * X**2), X - sir, .04), smax(.285 - Z, Z - .735, .025), .035); sed = smax(sed, .035 - d0, .006); kl = deska(.048, .066, smax((np.sqrt(((Z - .60) / .135)**2 + ((Y - 1.80) / .235)**2) - 1) * .135, -(X - .06), .02)); kuz = smin(sed, kl, .008)
def z_pole(D, cil, mat, c):
    a = D[4:]; cel = np.concatenate([a[:0:-1], a], 0); q, t = z_mrizky(cel, V(-(a.shape[0] - 1) * kS, S.lo[1], S.lo[2]), kS, cil); pp = Pole.__new__(Pole); pp.k, pp.lo, pp.n, pp.D = kS, S.lo, S.n, D; n = pp.smer(q, kS * 1.4); cc = np.tile(np.array(c, float), (len(q), 1)); cc[:, 3] = np.clip(stin(pp, q, n, .06), .25, 1); M.dil(q, t, n, mat, 'telo', None, cc, np.stack([(q[:, 0] + .6) / 1.2, q[:, 2]], 1))
z_pole(decka, 4200, 5, [0, 0, 0, 1]); z_pole(lem, 3400, 5, [1, 0, 0, 1]); z_pole(kuz, 6500, 4, [0, 0, 0, 1])
def remen(body, sir, odst, mat, c, kost='telo', n=70, tl=.008, zavri=False):
    D = catmull([(b[2], b[1], b[0]) for b in body], n)[:, [2, 1, 0]]
    for _ in range(10): h = pole.hodnota(D); g = pole.smer(D, .016); D = D - g * (h - odst)[:, None]
    g = pole.smer(D, .016); t = norm(np.gradient(D, axis=0)); s = norm(np.cross(t, g)); q = np.concatenate([D - s * sir / 2 - g * .05, D - s * sir / 2 + g * tl, D + s * sir / 2 + g * tl, D + s * sir / 2 - g * .05]); tr = []
    for j in range(3):
        for k in range(n - 1): a, b, e, f = j * n + k, j * n + k + 1, (j + 1) * n + k, (j + 1) * n + k + 1; tr += [(a, b, e), (b, f, e)]
    tr = np.array(tr); nn = normaly(q, tr); gg = np.tile(g, (4, 1)); nn = np.where(((nn * gg).sum(1) < -.01)[:, None], -nn, nn); M.dil(q, tr, norm(nn + gg * .5), mat, kost, np.tile(t, (4, 1)), np.tile(np.array(c, float), (len(q), 1)), np.stack([np.repeat([0, .02, .98, 1], n), np.tile(np.linspace(0, 1, n), 4)], 1)); return D
for sg in (1, -1):
    remen([(.30 * sg, 1.84, .60), (.45 * sg, 1.62, .62), (.43 * sg, 1.35, .60), (.25 * sg, 1.14, .55), (0, 1.07, .52)], .070, .052, 4, [0, 0, 0, .95]); remen([(.34 * sg, 1.72, .72), (.33 * sg, 1.48, .84), (.18 * sg, 1.34, .88), (0, 1.29, .88)], .055, .055, 4, [0, 0, 0, .95])
def drahokam(p, n, r, kost='telo'):
    n = norm(V(*n)); a = norm(np.cross(n, V(0, 1, .2))); b = np.cross(n, a); m = 20; u = np.linspace(0, 2 * np.pi, m, endpoint=False)
    for prof, mat, c in (([(1.35, -.02), (1.35, .012), (1.18, .022), (1.0, .014)], 6, [0, 0, 0, 1]), ([(1.0, .012), (.72, .034), (0, .046)], 9, [0, 0, .3, 1])):
        q = np.concatenate([V(*p) + (a * np.cos(u)[:, None] + b * np.sin(u)[:, None]) * r * rr + n * h for rr, h in prof]); t = []
        for i in range(len(prof) - 1):
            for k in range(m): x, y_, z_, w_ = i * m + k, i * m + (k + 1) % m, (i + 1) * m + k, (i + 1) * m + (k + 1) % m; t += [(x, y_, z_), (y_, w_, z_)]
        t = np.array(t); nn = normaly(q, t); nn = nn if (nn @ n).sum() > 0 else -nn; M.dil(q, t, nn, mat, kost, None, np.tile(np.array(c, float), (len(q), 1)))
drahokam((0, 1.285, .955), (0, -.35, 1), .052)
for sg in (1, -1): drahokam((.455 * sg, 1.60, .665), (1 * sg, .1, .35), .032)
# zlaté kroužky na bězích
for s, sg in (('l', 1), ('r', -1)): u = np.linspace(0, 2 * np.pi, 26, endpoint=False); q, t, n, ta = lano(np.stack([.33 * sg + np.cos(u) * .088, np.full(26, .235), -.088 + np.sin(u) * .090], 1), .016, 8, True); M.dil(q, t, n, 6, 'behak_' + s, ta)
SY = float(np.interp(.50, S.ax[2], hrb[0, 0])) + .085; M.uloz(os.path.join(KOREN, '..', 'kovarna-3d', 'art', 'mounty', 'sova.gz'), sedlo=[0, SY, .50], smery=[[float(v) for v in d] for d in SMERY], konec=[float(v) for v in TIP], zaves=[.17, SY - .07, .62], madlo=[.36, 1.70, .80]); print('sedlo', SY, 'kosti', nK)
