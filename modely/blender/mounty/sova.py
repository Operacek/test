# Bájná sova podle stavby výra velkého: mohutná hlava bez krku, široká zaoblená křídla s pruhovanými letkami,
# krátké opeřené nohy a hranatý ocas. Barvy a světlo jsou vlastní. Klidová poloha je let, země je ve výšce ZEM.
# Spuštění: blender -b --factory-startup --python sova.py -- <složka modely>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from zaklad import *
ARG = sys.argv[sys.argv.index('--') + 1:]; KOREN = ARG[0]; rng = np.random.default_rng(11); ZEM = .36

RAM, LOK, ZAP, TIP = V(.36, 1.79, .36), V(1.02, 1.84, .02), V(1.92, 1.87, .44), V(2.62, 1.86, .26)   # rameno, loket, zápěstí, konec ruky
OSA = np.array([RAM + [-.04, 0, 0], LOK, ZAP, TIP]); SS = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(OSA, axis=0), axis=1))]); SS = SS / SS[-1]
ruka = lambda s: np.stack([np.interp(s, SS, OSA[:, k]) for k in range(3)], -1)
VEJ = np.array([0, SS[1], (SS[1] + SS[2]) / 2, SS[2], (SS[2] + 1) / 2, 1.])                              # kde na křídle sedí šest vějířových kostí
K = [('telo', -1, (0, 1.52, 0)), ('krk', 0, (0, 1.72, .80)), ('hlava', 1, (0, 1.82, 1.04)), ('ocas', 0, (0, 1.56, -.98)), ('ocas_l', 3, (.08, 1.56, -1.05)), ('ocas_r', 3, (-.08, 1.56, -1.05))]
for s, x in (('l', 1), ('r', -1)): b = len(K); K += [('stuha1_' + s, 3, (.13 * x, 1.55, -1.15)), ('stuha2_' + s, b, (.22 * x, 1.53, -1.95)), ('stuha3_' + s, b + 1, (.28 * x, 1.50, -2.7))]
for s, x in (('l', 1), ('r', -1)): b = len(K); K += [('stehno_' + s, 0, (.25 * x, 1.22, -.22)), ('berec_' + s, b, (.28 * x, 1.02, .02)), ('behak_' + s, b + 1, (.28 * x, .70, -.20)), ('prsty_' + s, b + 2, (.28 * x, ZEM + .085, -.06)), ('palec_' + s, b + 2, (.28 * x, ZEM + .085, -.13))]
for s, x in (('l', 1), ('r', -1)):
    b = len(K); m = V(x, 1, 1); K += [('rameno_' + s, 0, RAM * m), ('loket_' + s, b, LOK * m), ('zapesti_' + s, b + 1, ZAP * m)]
    for i, q in enumerate(VEJ): K.append((f'vej{i}_{s}', b + (0, 0, 1, 1, 2, 2)[i], ruka(q) * m))
OKO = V(.168, 1.885, 1.385)
for s, x in (('l', 1), ('r', -1)): K.append(('vicko_' + s, 2, tuple(OKO * V(x, 1, 1) - V(0, 0, .035))))
JM = [k[0] for k in K]; I = JM.index; nK = len(K); M = Model(K)
def w1(n, *kosti):
    w = np.zeros((n, nK))
    for jm, v in kosti: w[:, I(jm)] += v
    return w

# ---------- tělo: kapka, nejširší v ramenou, hlava na něj navazuje bez krku
TELO = [(-1.08, 1.57, 0, .09, .08, .11), (-.90, 1.56, 0, .17, .17, .21), (-.58, 1.54, 0, .29, .34, .36), (-.20, 1.52, 0, .39, .45, .46), (.18, 1.54, 0, .43, .48, .50), (.50, 1.60, 0, .42, .45, .475), (.78, 1.69, 0, .375, .40, .425), (1.0, 1.77, 0, .36, .38, .40)]
pole = Pole((0, .28, -1.3), (.72, 2.42, 1.75), .0110); a = pole.pridej
a(trubka(TELO), .05); a(elip((0, 1.85, 1.10), (.425, .395, .37)), .14, (V(0, 1.3, .6), V(.5, 2.4, 1.6))); a(elip((0, 1.36, .34), (.35, .25, .42)), .14, (V(0, 1, -.2), V(.45, 1.7, .9)))
a(elip((.172, 1.875, 1.452), (.205, .215, .075), otoc(ry=.38)), .04, (V(0, 1.6, 1.2), V(.45, 2.15, 1.6)), 'minus'); a(kaps((0, 2.06, 1.395), (0, 1.80, 1.455), .030, .036), .07, (V(0, 1.7, 1.25), V(.15, 2.15, 1.6))); a(kaps((.045, 1.985, 1.43), (.27, 2.09, 1.335), .030, .026), .035, (V(0, 1.85, 1.15), V(.4, 2.2, 1.6)))   # mísy závoje, hřbet nosu, obočí
ZN = [(-.20, 1.20, .25, .24, .25, .19), (-.06, 1.05, .28, .19, .20, .155), (-.10, .86, .28, .125, .13, .112), (-.175, .72, .28, .092, .095, .092), (-.155, .60, .28, .082, .086, .084), (-.10, .50, .28, .078, .084, .086), (-.075, .44, .28, .070, .078, .080)]
a(trubka(ZN), .09); P, T = pole.sit(15000); N = pole.smer(P, .014); ax = np.abs(P[:, 0]); y, z = P[:, 1], P[:, 2]; E = sousede(len(P), T)
W = np.zeros((len(P), nK)); sd = np.where(P[:, 0] >= 0, 0, 1); A = P.copy(); A[:, 0] = ax; noha = (trubka(ZN)(A) < trubka(TELO)(A) + .02) & (y < 1.08)
W[:, 0] = 1; m = z > .70; W[m] = 0; W[m, I('krk')] = 1; m = (z > .90) | ((y > 1.95) & (z > .82)); W[m] = 0; W[m, I('hlava')] = 1; m = z < -.94; W[m] = 0; W[m, I('ocas')] = 1
for s in (0, 1):
    for jm, lo, hi in (('stehno_', .98, 9), ('berec_', .70, .98), ('behak_', -1, .70)): m = noha & (sd == s) & (y > lo) & (y <= hi); W[m] = 0; W[m, I(jm + 'lr'[s])] = 1
W = rozmaz(W, E, np.where(noha & (y < .8), 6, 24)); ao = stin(pole, P, N, .2)
brisko = lambda Q, n: np.clip(hladce(.42, -.40, n[:, 1] + .22 * np.minimum(Q[:, 2], .6)), 0, 1)
c = np.zeros((len(P), 4)); c[:, 0] = np.where((z > 1.22) & (y > 1.58) | (y < 1.16) & (z > -.5), .86, brisko(P, N) * .8); c[:, 2] = .2; c[:, 3] = .35 + .4 * ao; M.dil(P, T, N, 7, W, None, c, np.tile([.32, .50], (len(P), 1)))
kd = KDTree(len(P)); [kd.insert(p, i) for i, p in enumerate(P)]; kd.balance()
def vaha(p): r = kd.find_n(p, 4); return np.mean([W[i] for _, i, _ in r], 0)
SZ = (.20, .70); hreb = lambda zz: max(yy for yy in np.linspace(1.5, 2.3, 400) if pole.hodnota(V(0, yy, zz)[None])[0] < 0); pod_sedlem = lambda p: SZ[0] - .01 < p[2] < SZ[1] + .01 and p[1] > 1.66 and abs(p[0]) < .42

# ---------- pero: obrys dělá síť, ne průhlednost, takže okraje jsou čisté i zblízka
KRYCI = lambda t: np.clip(t / .22, 0, 1)**.6 * np.sqrt(np.clip(1 - np.clip((t - .55) / .45, 0, 1)**2.0, 0, 1)); LETKA = lambda t: (.30 + .70 * np.clip(t / .18, 0, 1)**.7) * np.sqrt(np.clip(1 - np.clip((t - .86) / .14, 0, 1)**2.2, 0, 1))
PERA = []
def pero(koren, smer, nor, delka, sirka, w, c, rad=5, prohnuti=.08, klen=.10, bok=0., posun=.5, tvar=KRYCI, mat=7, zuzit=0.):
    """prohnuti = o kolik se konec stáčí dolů, klen = vyklenutí napříč, bok = zahnutí do strany, posun = kde leží brk, zuzit = prstovité zúžení konce."""
    smer = norm(np.asarray(smer, float)); nor = np.asarray(nor, float); nor = norm(nor - smer * (nor @ smer)); s = np.cross(nor, smer); t = np.linspace(0, 1, rad); t = np.where(t > .5, 1 - (1 - t)**1.25 * .5**-.25, t); D = koren + smer * (delka * t)[:, None] + s * (delka * bok * t**2)[:, None] - nor * (delka * prohnuti * t**2)[:, None]; tt = norm(np.gradient(D, axis=0)); nn = norm(nor - tt * (tt @ nor)[:, None]); ss = np.cross(nn, tt); ww = (sirka * np.maximum(tvar(t), .02) * (1 - zuzit * hladce(.48, .66, t)))[:, None]
    L = D - ss * ww * 2 * posun - nn * ww * klen; R = D + ss * ww * 2 * (1 - posun) - nn * ww * klen; Pp = np.stack([L, D, R], 1).reshape(-1, 3); Nn = np.stack([norm(nn - ss * klen * 1.4), nn, norm(nn + ss * klen * 1.4)], 1).reshape(-1, 3); i = np.arange(rad - 1)[:, None] * 3; Tt = (i[:, :, None] + np.array([[0, 1, 3], [1, 4, 3], [1, 2, 4], [2, 5, 4]])[None]).reshape(-1, 3); v = np.repeat(t, 3)
    PERA.append((Pp, Tt, Nn, np.repeat(tt, 3, 0), np.broadcast_to(w, (len(Pp), nK)), np.broadcast_to(c, (len(Pp), 4)) * np.stack([np.ones_like(v), np.ones_like(v), np.ones_like(v), .60 + .40 * hladce(0, .5, v)], 1), np.stack([np.tile([0, .5, 1], rad), v], 1), mat))
def zapis_pera():
    global PERA
    for mt in sorted({p[7] for p in PERA}):
        n0 = 0; G = [[] for _ in range(7)]
        for p in PERA:
            if p[7] != mt: continue
            for k in range(7): G[k].append(p[k] + n0 if k == 1 else p[k])
            n0 += len(p[0])
        G = [np.concatenate(g) for g in G]; M.dil(G[0], G[1], G[2], mt, G[4], G[3], G[5], G[6])
    print('per', len(PERA)); PERA = []
def rozmisti(hustota, kolik=70000):
    """Body rovnoměrně po těle, rozestup určuje hustota(bod, normála); 0 = nic."""
    Ar = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); t = rng.choice(len(T), kolik, p=Ar / Ar.sum()); u, v = rng.random((2, kolik)); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]; Q = P[T[t, 0]] * (1 - u - v)[:, None] + P[T[t, 1]] * u[:, None] + P[T[t, 2]] * v[:, None]; mr = .05; bun = {}; o = []
    for q, n in zip(Q, pole.smer(Q, .014)):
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
zavoj = lambda q: np.linalg.norm((np.array([abs(q[0]), q[1], q[2]]) - OKO) * [1, 1, .6])
def hustota(q, n):
    x = abs(q[0])
    if pod_sedlem(q) or q[1] < .42: return 0
    if x > .26 and 1.64 < q[1] < 1.95 and .10 < q[2] < .50: return .080
    if q[2] > 1.24 and q[1] > 1.55 and n[2] > .15: return .0215 if zavoj(q) > .100 and not (x < .026 and q[1] < 1.90) else 0
    if q[2] > .80: return .047
    if q[1] < 1.02: return .043
    return .066
for q, n, r in rozmisti(hustota):
    x = abs(q[0]); sg = 1 if q[0] >= 0 else -1; te = lambda d, zd_: norm(d - n * (d @ n)) + n * zd_; b = float(brisko(q[None], n[None])[0]); b = max(b, .88) if q[1] < 1.16 and x > .10 and q[2] > -.5 else b; b = float(np.clip(b + rng.normal(0, .17) * (1 - abs(2 * b - 1))**.5, 0, 1)); w = vaha(q); zd = rng.random(); rd = lambda a, c_: rng.uniform(a, c_)
    if r < .025:   # závoj: jemná peříčka se rozbíhají od oka, u zobáku bílé „vousy“, okraj tmavý
        e = np.array([q[0] - OKO[0] * sg, q[1] - OKO[1], (q[2] - OKO[2]) * .3]); d = np.linalg.norm(e); okr = hladce(.205, .255, d); stred = hladce(.055, .02, x) * hladce(1.93, 2.02, q[1]); bily = hladce(.16, .06, math.hypot(x - .07, q[1] - 1.78)); oc = hladce(.145, .10, d); pero(q, te(norm(e) if not stred else V(0, 1, -.3), .10), n, .066 + .02 * okr, .0185, w, [np.clip(.80 + .2 * bily - .78 * okr - .34 * oc * (1 - bily) - .6 * stred + rng.normal(0, .03), .04, 1), .3 * okr, .1, .98], 4, .04); continue
    if q[2] > .80: sm = V(q[0] * .45, .05 if q[1] > 1.9 else -.25, -1.); cel = hladce(.040, .0, abs(math.hypot(q[0], (q[2] - 1.16) * .9) - .14)) * (q[2] < 1.28) * (q[1] > 2.08); pero(q, te(sm, .13), n, r * rd(2.5, 2.9), r * .86, w, [b * .95, .25 + .75 * cel, zd, .97], 5, .10); continue
    if q[1] < 1.02 and x > .12: pero(q, te(V(0, -1, -.28), .14), n, r * rd(2.9, 3.6), r * .74, w, [rd(.86, 1), .05, zd, .92], 5, .05); continue
    sm = V(q[0] * .10, -.06 - .22 * b * hladce(-.9, .2, q[2]) - 2.2 * max(0, n[2]), -1); pero(q, te(sm, .17), n, r * rd(2.55, 3.0) * (1 + .15 * (1 - b)), r * .94, w, [b * .93, (.40 if b < .4 else .12), zd, .97], 5, .10)
for sg in (1, -1):   # okraj závoje, ouška, vousky u zobáku a obočí do V
    hl = w1(1, ('hlava', 1))[0]
    for vr in range(2):
        for a_ in np.linspace(-2.75, 1.85, 58):
            q = V((OKO[0] + math.cos(a_) * (.232 + .018 * vr)) * sg, OKO[1] - .005 + math.sin(a_) * (.238 + .018 * vr), 1.33 - .07 * max(0, math.cos(a_)))
            if abs(q[0]) < .02: continue
            for _ in range(8): q = q - pole.smer(q[None], .014)[0] * (pole.hodnota(q[None])[0] - .004)
            n = pole.smer(q[None], .014)[0]; sm = V(math.cos(a_) * sg, math.sin(a_), -.55); pero(q, sm + n * .22, n, .105, .021, vaha(q), [.06 if vr == 0 else .5, .55 if vr == 0 else .1, rng.random(), 1], 5, .16)
    for i in range(8): f = i / 7; q = V((.205 + .075 * f) * sg, 2.115 - .045 * f, 1.265 - .10 * f); pero(q, V((.50 + .5 * f) * sg, .80 - .25 * f, -.55 - .3 * f), V(.2 * sg, .5, .9), .34 - .16 * abs(f - .35) * 1.6, .034, hl, [.03 + .25 * (i % 2), .7, rng.random(), 1], 7, .10)
    for i in range(54): f = (i % 27) / 26; q = V((.030 + .016 * (i // 27)) * sg, 1.915 - .18 * f, 1.442 + .012 * f); pero(q, V((.55 - .15 * f) * sg, .22 - 1.25 * f, .16), V(.1 * sg, .2, 1), .085, .0075, hl, [1, 0, .2, .95], 5, .30)
    for i in range(34): f = i / 33; q = V((.042 + .215 * f) * sg, 2.000 + .075 * f, 1.455 - .110 * f); pero(q, V((.62 + .5 * f) * sg, .34 - .10 * f, .05 - .6 * f), V(-.1 * sg, .25, 1), .115 + .05 * f, .018, hl, [.9 if i % 3 == 0 else .05, .35, .1, 1], 5, .12)

# ---------- křídla: letky jsou široké a překrývají se, konec křídla je zaoblený
SMERY = norm(np.array([[-.08, 0, -1], [.0, 0, -1], [.05, 0, -1], [.27, 0, -1], [.86, 0, -.78], [1, 0, -.10]])); DELKY = np.array([1.04, 1.22, 1.27, 1.34, 1.52, 1.18])
def na_kridle(s): f = np.interp(s, VEJ, np.arange(6)); i = min(int(f), 4); return i, f - i
def letka(s, sg, del_k, sir, vys, c, rad, pred=0., proh=.05, bok=0., posun=.5, klon=0., spod=False, tvar=KRYCI, mat=7, zuzit=0.):
    i, f = na_kridle(s); d = norm(SMERY[i] * (1 - f) + SMERY[i + 1] * f); l = (DELKY[i] * (1 - f) + DELKY[i + 1] * f) * del_k; q = ruka(s) + [0, vys, pred]; d = norm(d + V(0, klon, 0)); m = V(sg, 1, 1); n = V(0, -1 if spod else 1, 0); w = np.zeros(nK); w[I(f'vej{i}_' + ('l' if sg > 0 else 'r'))] = 1 - f; w[I(f'vej{i + 1}_' + ('l' if sg > 0 else 'r'))] = f
    pero(q * m, d * m, n, l, sir, w, c, rad, proh * (-1 if spod else 1), .06, bok * (sg if not spod else -sg), posun if (sg > 0) != spod else 1 - posun, tvar, mat, zuzit)
for sg in (1, -1):
    prim = np.linspace(SS[2] + .015, .996, 10); sek = np.linspace(.0, SS[2] - .012, 15)
    for vr, (ton, dy, sp) in enumerate(((.05, 0, False),)):        # rub letky vybarví shader světle
        for j, s in enumerate(prim): letka(s, sg, 1, .124 - .018 * j / 9, -.010 + .0045 * j + dy, [ton, .9 if not vr else .15, .06 * (j % 3), 1], 13, proh=-.04, bok=.05, posun=.5 - .20 * (.3 + .7 * j / 9), tvar=LETKA, mat=10, zuzit=.34 * hladce(5, 8.5, j), spod=sp)
        for j, s in enumerate(sek): letka(s, sg, 1, .128, -.016 + .0022 * j + dy, [ton, .75 if not vr else .1, .06 * (j % 3), 1], 11, proh=.06, posun=.44, tvar=LETKA, mat=10, spod=sp)
    # krycí pera: velká pruhovaná řada, pak střední a malá jako šupiny
    for s in np.linspace(.0, .998, 29): letka(s, sg, .50 * (1 - .12 * (s > SS[2])), .088, .022 - .010 * s, [.05, .55, .05 * rng.random(), 1], 8, pred=.02, proh=.10, klon=.02, tvar=LETKA, mat=10)
    for vr, (n_, dl, si, vy, zar, pr) in enumerate([(36, .36, .068, .050, .35, .035), (42, .26, .056, .070, .30, .060), (46, .20, .049, .082, .25, .085), (50, .155, .044, .084, .2, .108), (52, .125, .040, .072, .2, .128)]):
        for s in np.linspace(.0, .998, n_): letka(np.clip(s + rng.normal(0, .004), 0, 1), sg, dl * rng.uniform(.92, 1.08) * (1 - .22 * (s > SS[2])), si, vy - .016 * s, [rng.uniform(.0, .12), zar * rng.uniform(.6, 1.2), rng.random(), .97], 5, pred=pr * (1 - .45 * s), proh=.14, klon=.02)
    for vr, (n_, dl, si, vy, pr) in enumerate([(30, .46, .086, -.040, .01), (38, .30, .064, -.060, .045), (44, .20, .052, -.070, .080), (48, .14, .044, -.064, .110)]):
        for s in np.linspace(.0, .99, n_): letka(s, sg, dl * (1 - .2 * (s > SS[2])), si, vy + .018 * s, [rng.uniform(.84, 1), .05, rng.random(), .88], 5, pred=pr * (1 - .45 * s), proh=.08, klon=-.02, spod=True)
    for s in np.linspace(.0, 1, 78):   # náběžná hrana
        for v_ in (.046, .016, -.018, -.046): i, f = na_kridle(s); w = np.zeros(nK); w[I(f'vej{i}_' + ('l' if sg > 0 else 'r'))] = 1 - f; w[I(f'vej{i + 1}_' + ('l' if sg > 0 else 'r'))] = f; q = ruka(s) + [0, v_ * (1.1 - .5 * s), (.140 if abs(v_) < .03 else .112) - .055 * s]; pero(q * V(sg, 1, 1), V(.80 * sg, 7 * v_, -.34), V(0, v_ * 20, 1), .115, .034, w, [rng.uniform(0, .1) if v_ > 0 else rng.uniform(.6, .9), .25, rng.random(), 1], 5, .10)
    sp = np.linspace(0, 1, 8); q, t, n, ta = lano(ruka(sp) * V(sg, 1, 1), [.095, .085, .074, .068, .062, .050, .040, .02], 10); q[:, 1] = 1.85 + (q[:, 1] - 1.85) * .8; w = np.zeros((len(q), nK))
    for u, s in enumerate(np.repeat(sp, 10)): i, f = na_kridle(s); w[u, I(f'vej{i}_' + ('l' if sg > 0 else 'r'))] = 1 - f; w[u, I(f'vej{i + 1}_' + ('l' if sg > 0 else 'r'))] = f
    M.dil(q, t if sg > 0 else t[:, ::-1], n, 7, w, ta, np.tile([.1, 0, 0, .5], (len(q), 1)), np.tile([.32, .5], (len(q), 1)))
    # lopatková pera zakrývají přechod křídla do zad
    for i in range(16): f = i / 15; pero(V((.20 + .24 * f) * sg, 1.90 - .07 * f, .22 - .10 * (i % 2)), V(.10 * sg * f, -.05, -1), V(.15 * sg, 1, 0), .62 - .10 * (i % 3), .085, w1(1, ('telo', 1))[0], [.04, .45, rng.random(), 1], 7, .07)
# ---------- ocas: dvanáct širokých pruhovaných per s rovným koncem
for j in range(12):
    u = (j + .5) / 6 - 1; uh = u * .36; d = V(math.sin(uh), 0, -math.cos(uh)); q = V(u * .16, 1.575 - .010 * abs(u) * 6, -.96 + .03 * abs(u)); w = w1(1, ('ocas', 1 - abs(u)), ('ocas_l' if u > 0 else 'ocas_r', abs(u)))[0]; pero(q, d, V(0, 1, 0), 1.10 - .07 * abs(u), .125, w, [.05, .8, .06 * (j % 2), 1], 11, .03, posun=.5 - .12 * u, tvar=LETKA, mat=10)
    for dl, yy, zz, si in ((.56, .030, .02, .095), (.42, .050, .10, .085), (.32, .066, .20, .075)): pero(q + [0, yy, zz], d + V(0, .01, 0), V(0, 1, 0), dl, si, w, [.05, .4, rng.random(), 1], 6, .07)
    for dl, yy, zz, si in ((.72, -.040, .0, .11), (.58, -.075, .10, .11), (.46, -.11, .20, .10)): pero(q + [0, yy, zz], d + V(0, -.03, 0), V(0, -1, 0), dl, si, w, [.98, 0, rng.random(), .9], 6, -.05)
for s, sg in (('l', 1), ('r', -1)):   # dvě světelné stuhy
    t = np.linspace(0, 1, 26); D = np.stack([sg * (.10 + .17 * np.sin(t * 1.6)), 1.555 - .05 * t, -1.0 - 2.35 * t], 1); zz = D[:, 2]; st = [I(f'stuha{i}_{s}') for i in (1, 2, 3)]; f = np.interp(-zz, [1.15, 1.95, 2.7], [0, 1, 2]); w = np.zeros((26, nK)); i = np.clip(f.astype(int), 0, 1); g = f - i; w[np.arange(26), np.array(st)[i]] = 1 - g; w[np.arange(26), np.array(st)[i + 1]] = g
    sir = .020 + .012 * np.sin(t * 3.1)**2 + .085 * np.exp(-((t - .91) / .060)**2); sir[-1] = .004; q, tr, n, ta, uv = pas(D, sir * 2, V(0, 1, 0)); M.dil(q, tr, n, 7, np.repeat(w, 2, 0), ta, np.tile([.05, 1, .3, 1], (len(q), 1)), np.stack([uv[:, 0], .35 + .62 * uv[:, 1]], 1))
zapis_pera()

# ---------- oči, víčka, zobák
def kulicka(c, r, n=18):
    a, b = np.meshgrid(np.linspace(0, np.pi, n), np.linspace(0, 2 * np.pi, n * 2, endpoint=False), indexing='ij'); q = np.stack([np.sin(a) * np.cos(b), np.sin(a) * np.sin(b), np.cos(a)], -1).reshape(-1, 3); t = []; m = n * 2
    for i in range(n - 1):
        for k in range(m): p, s = i * m + k, i * m + (k + 1) % m; t += [(p, p + m, s), (s, p + m, s + m)]
    return V(*c) + q * r, np.array(t), q
OR = .083
for x in (1, -1):
    st_ = OKO * V(x, 1, 1) - V(0, 0, .035); q, t, n = kulicka(st_, OR); R = otoc(ry=.16 * x).T; n2 = n @ R.T; M.dil(st_ + n2 * OR, t, n2, 2, 'hlava', None, np.tile([1, 0, 0, 1.], (len(q), 1)), np.where(n[:, 2:] > 0, n[:, :2] * .5 + .5, 0))
    a_, b_ = np.meshgrid(np.linspace(0, 1, 10), np.linspace(0, 1, 26), indexing='ij'); th = a_ * 1.30; fi = b_ * 2 * np.pi; q = np.stack([np.sin(th) * np.cos(fi), np.cos(th), np.sin(th) * np.sin(fi)], -1).reshape(-1, 3) @ otoc(rz=.34 * x).T.T; t = np.array([t_ for i in range(9) for k in range(25) for t_ in ((i * 26 + k, i * 26 + k + 1, i * 26 + 26 + k), (i * 26 + k + 1, i * 26 + 27 + k, i * 26 + 26 + k))]); M.dil(st_ + q * (OR + .004), t, q, 8, 'vicko_' + ('l' if x > 0 else 'r'), None, np.tile([.06, 0, 0, .8], (len(q), 1)))
    u = np.linspace(0, 2 * np.pi, 40, endpoint=False); q, t, n, ta = lano(np.stack([np.cos(u) * OR, np.sin(u) * OR, np.full(40, .010)], 1) @ R.T + st_, .0095, 8, True); M.dil(q, t, n, 8, 'hlava', ta, np.tile([.0, .0, 0, .9], (len(q), 1)))
def tvar_sit(f, lo, hi, krok, cil, mat, w, c): pl = Pole(lo, hi, krok); pl.D = f(pl.body((slice(None),) * 3)).astype(np.float32); q, t = pl.sit(cil); M.dil(q, t, pl.smer(q), mat, w, None, np.tile(c, (len(q), 1)), None)
tvar_sit(lambda P: smin(smin(kaps((0, 1.885, 1.435), (0, 1.860, 1.495), .036, .034)(P), kaps((0, 1.860, 1.495), (0, 1.795, 1.525), .034, .022)(P), .03), kaps((0, 1.795, 1.525), (0, 1.725, 1.505), .020, .003)(P), .022), (0, 1.66, 1.36), (.08, 1.96, 1.60), .0045, 900, 8, 'hlava', [.25, 0, 0, 1])

# ---------- pařáty: čtyři silné prsty opeřené až k drápům, dva dopředu, jeden do strany a jeden dozadu
def prst(kost, x0, z0, smer, l, sg, tl=.046):
    s = norm(V(*smer)); p0 = V(x0, ZEM + .085, z0); D = np.array([p0, p0 + s * l * .33 + [0, .022, 0], p0 + s * l * .68 + [0, -.012, 0], p0 + s * l + [0, -.030, 0]]); D = np.stack([np.interp(np.linspace(0, 3, 13), range(4), D[:, k]) for k in range(3)], 1); D[1:-1] = (D[:-2] + D[1:-1] * 2 + D[2:]) / 4; q, t, n, ta = lano(D, tl * np.interp(np.linspace(0, 1, 13), [0, .2, .33, .5, .68, .85, 1], [1.05, .95, 1.06, .88, 1.0, .86, .62]), 12); M.dil(q, t, n, 8, kost, ta, np.tile([.45, 0, 0, .9], (len(q), 1)))
    a = D[-1]; u = np.linspace(0, 1, 12); th = u * 1.55; C = a + s * (np.sin(th) * .125)[:, None] + V(0, 1, 0) * (.034 * np.sin(u * np.pi) - .062 * (1 - np.cos(th)))[:, None]; C[:, 1] = np.maximum(C[:, 1], ZEM + .004); q, t, n, ta = lano(C, .0265 * (1 - u)**.75 + .0008, 10); M.dil(q, t, n, 8, kost, ta, np.tile([0, 0, 0, 1], (len(q), 1)))
    st = np.cross(s, V(0, 1, 0))
    for r_ in range(4):
        for i in range(8): f = i / 8 * .62; k = (r_ - 1.5) / 1.5; i0 = f * 12; b = np.array([np.interp(i0, range(13), D[:, j]) for j in range(3)]) + V(0, 1, 0) * tl * .80 * (1 - .55 * abs(k)) + st * tl * .85 * k; pero(b, s + st * .30 * k + V(0, .10 - .25 * abs(k), 0), V(0, 1, 0) + st * 1.1 * k, .066 * (1 - .4 * f), .019, w1(1, (kost, 1))[0], [rng.uniform(.84, 1), 0, rng.random(), .95], 5, .24)
for s, sg in (('l', 1), ('r', -1)):
    for dx, dz, l, zz in ((.16, 1, .205, .02), (-.30, .96, .200, .02), (.95, .34, .165, -.03)): prst('prsty_' + s, .28 * sg + dx * .05 * sg, -.07 + zz, (dx * sg, 0, dz), l, sg)
    prst('palec_' + s, .28 * sg, -.145, (-.10 * sg, 0, -1), .125, sg, .042)
    for i in range(70): a_ = rng.uniform(0, 2 * np.pi); h_ = rng.uniform(0, 1); r_ = .082; b = V(.28 * sg + math.cos(a_) * r_, ZEM + .11 + .16 * h_, -.085 - .03 * h_ + math.sin(a_) * r_); pero(b, V(math.cos(a_) * .30, -1, math.sin(a_) * .30 + .1), V(math.cos(a_), .2, math.sin(a_)), .125, .032, w1(1, ('behak_' + s, .6), ('prsty_' + s, .4))[0], [rng.uniform(.85, 1), 0, rng.random(), .95], 5, .08)
zapis_pera()

# ---------- postroj: sedlo vzniká odsazením od hřbetu
kS = .0060; S = Pole((0, 1.42, .02), (.56, 2.26, .90), kS); Gd = S.body((slice(None),) * 3); d0 = pole.hodnota(Gd).astype(np.float32); X, Y, Z = Gd[..., 0], Gd[..., 1], Gd[..., 2]; sz = S.ax[2][None, None, :]; hrb = np.array([hreb(v) for v in S.ax[2]])[None, None, :]; kz = lambda a, b: hladce(a, b, sz)
obr = np.maximum(np.maximum(SZ[0] - Z, Z - SZ[1]), 1.64 + .9 * (Z - .45)**2 * 2 - Y); deska = lambda od, do, tv, k=.01: smax(smax(d0 - do, od - d0, .004), tv, k); decka = deska(.0, .046, obr, .02); lem = deska(.0, .056, np.maximum(obr, -(obr + .030)), .008)
vys = .080 + .125 * kz(.34, .21) + .070 * kz(.54, .65); sir = np.interp(sz, [.20, .28, .40, .54, .66], [.17, .19, .16, .125, .085]); sed = smax(smax(Y - (hrb + vys - .55 * X**2), X - sir, .04), smax(.205 - Z, Z - .655, .025), .035); sed = smax(sed, .033 - d0, .006); ob = (np.sqrt(((Z - .52) / .135)**2 + ((Y - 1.83) / .225)**2) - 1) * .135; kl = deska(.045, .063, smax(ob, -(X - .06), .02)); kl_lem = deska(.045, .068, smax(np.maximum(ob, -(ob + .012)), -(X - .09), .01), .004); kuz = smin(sed, kl, .008)
def z_pole(D, cil, mat, c):
    a = D[4:]; cel = np.concatenate([a[:0:-1], a], 0); q, t = z_mrizky(cel, V(-(a.shape[0] - 1) * kS, S.lo[1], S.lo[2]), kS, cil); pp = Pole.__new__(Pole); pp.k, pp.lo, pp.n, pp.D = kS, S.lo, S.n, D; n = pp.smer(q, kS * 1.4); cc = np.tile(np.array(c, float), (len(q), 1)); cc[:, 3] = np.clip(stin(pp, q, n, .06), .35, 1); M.dil(q, t, n, mat, 'telo', None, cc, np.stack([(q[:, 0] + .6) / 1.2, q[:, 2]], 1))
z_pole(decka, 4200, 5, [0, 0, 0, 1]); z_pole(lem, 3400, 5, [1, 0, 0, 1]); z_pole(kuz, 6500, 4, [0, 0, 0, 1]); z_pole(kl_lem, 2200, 4, [1, 0, 0, 1])
def remen(body, sir, odst, kost='telo', n=70, tl=.007):
    D = catmull([(b[2], b[1], b[0]) for b in body], n)[:, [2, 1, 0]]
    for _ in range(10): h = pole.hodnota(D); g = pole.smer(D, .016); D = D - g * (h - odst)[:, None]
    g = pole.smer(D, .016); t = norm(np.gradient(D, axis=0)); s = norm(np.cross(t, g)); q = np.concatenate([D - s * sir / 2 - g * .05, D - s * sir / 2 + g * tl, D + g * tl * 1.3, D + s * sir / 2 + g * tl, D + s * sir / 2 - g * .05]); tr = []
    for j in range(4):
        for k in range(n - 1): a, b, e, f = j * n + k, j * n + k + 1, (j + 1) * n + k, (j + 1) * n + k + 1; tr += [(a, b, e), (b, f, e)]
    tr = np.array(tr); gg = np.tile(g, (5, 1)); nn = normaly(q, tr); nn = np.where(((nn * gg).sum(1) < -.01)[:, None], -nn, nn); M.dil(q, tr, norm(nn + gg * .5), 4, kost, np.tile(t, (5, 1)), np.tile([0, 0, 0, .95], (len(q), 1)), np.stack([np.repeat([0, .02, .5, .98, 1], n), np.tile(np.linspace(0, 1, n), 5)], 1))
    for e in (-1, 1): q, tr, nn, ta = lano(D + s * e * (sir / 2 - .002) + g * tl, .0042, 6); M.dil(q, tr, nn, 6, kost, ta)
    return D, g
for sg in (1, -1): remen([(.30 * sg, 1.86, .50), (.44 * sg, 1.66, .52), (.43 * sg, 1.40, .52), (.25 * sg, 1.17, .48), (0, 1.10, .46)], .060, .050); remen([(.36 * sg, 1.72, .62), (.36 * sg, 1.52, .74), (.19 * sg, 1.37, .80), (0, 1.33, .81)], .050, .052)
def drahokam(p, n, r, kost='telo'):
    n = norm(V(*n)); a = norm(np.cross(n, V(0, 1, .2))); b = np.cross(n, a); m = 20; u = np.linspace(0, 2 * np.pi, m, endpoint=False)
    for prof, mat, c in (([(1.35, -.4), (1.35, .22), (1.18, .40), (1.0, .24)], 6, [0, 0, 0, 1]), ([(1.0, .22), (.72, .62), (0, .82)], 9, [0, 0, .3, 1])):
        q = np.concatenate([V(*p) + (a * np.cos(u)[:, None] + b * np.sin(u)[:, None]) * r * rr + n * h * r for rr, h in prof]); t = []
        for i in range(len(prof) - 1):
            for k in range(m): x, y_, z_, w_ = i * m + k, i * m + (k + 1) % m, (i + 1) * m + k, (i + 1) * m + (k + 1) % m; t += [(x, y_, z_), (y_, w_, z_)]
        t = np.array(t); nn = normaly(q, t); nn = nn if (nn @ n).sum() > 0 else -nn; M.dil(q, t, nn, mat, kost, None, np.tile(np.array(c, float), (len(q), 1)))
drahokam((0, 1.325, .880), (0, -.35, 1), .048)
for sg in (1, -1): drahokam((.470 * sg, 1.66, .555), (1 * sg, .1, .25), .030)
SY = float(np.interp(.42, S.ax[2], hrb[0, 0])) + .080; M.uloz(os.path.join(KOREN, '..', 'kovarna-3d', 'art', 'mounty', 'sova.gz'), sedlo=[0, SY, .42], zem=ZEM, smery=[[float(v) for v in d] for d in SMERY], konec=[float(v) for v in TIP], madlo=[.35, 1.74, .68]); print('sedlo', SY, 'kosti', nK)
