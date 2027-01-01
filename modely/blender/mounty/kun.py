# Jezdecký kůň: tělo se svaly, hlava, kopyta, hříva a ocas z pramenů, sedlo na míru hřbetu a uzdečka.
# Spuštění: blender -b --factory-startup --python kun.py -- <složka modely> [hruby]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from zaklad import *
ARG = sys.argv[sys.argv.index('--') + 1:]; KOREN = ARG[0]; HRUBY = 'hruby' in ARG; rng = np.random.default_rng(7)

# ---------- kostra: jméno, rodič, kloub
K = [('panev', -1, (0, 1.36, -.50)), ('hrbet', 0, (0, 1.38, -.18)), ('hrud', 1, (0, 1.34, .20)), ('krk1', 2, (0, 1.34, .52)), ('krk2', 3, (0, 1.60, .79)), ('hlava', 4, (0, 1.90, 1.04)), ('ucho_l', 5, (.055, 1.985, 1.045)), ('ucho_r', 5, (-.055, 1.985, 1.045))]
for s, x in (('l', 1), ('r', -1)):
    b = len(K); K += [('lopatka_' + s, 2, (.15 * x, 1.42, .40)), ('rameno_' + s, b, (.175 * x, 1.12, .62)), ('predni_' + s, b + 1, (.168 * x, .94, .43)), ('zapesti_' + s, b + 2, (.16 * x, .52, .458)), ('spenka_' + s, b + 3, (.16 * x, .205, .452)), ('kopyto_' + s, b + 4, (.16 * x, .09, .505))]
for s, x in (('l', 1), ('r', -1)):
    b = len(K); K += [('stehno_' + s, 0, (.14 * x, 1.24, -.55)), ('berec_' + s, b, (.165 * x, .94, -.385)), ('hlezno_' + s, b + 1, (.15 * x, .575, -.735)), ('zspenka_' + s, b + 2, (.15 * x, .205, -.70)), ('zkopyto_' + s, b + 3, (.15 * x, .09, -.652))]
OC = [(1.435, -.84), (1.40, -.945), (1.24, -1.01), (1.05, -1.03), (.86, -1.03), (.68, -1.02)]; b = len(K)
for i, (y, z) in enumerate(OC): K.append((f'ocas{i}', b + i - 1 if i else 0, (0, y, z)))
JM = [k[0] for k in K]; KP = np.array([k[2] for k in K])

# ---------- tělo
TRUP = [(-.90, 1.25, 1.17, 1.21, .05), (-.86, 1.35, 1.06, 1.2, .135), (-.78, 1.435, .97, 1.2, .21), (-.65, 1.515, .93, 1.2, .262), (-.50, 1.55, .915, 1.2, .282), (-.35, 1.535, .895, 1.18, .27), (-.15, 1.492, .84, 1.14, .283), (.05, 1.47, .785, 1.10, .292), (.22, 1.475, .76, 1.09, .278), (.38, 1.50, .765, 1.1, .246), (.52, 1.485, .82, 1.14, .225), (.64, 1.40, .91, 1.16, .195), (.73, 1.28, 1.0, 1.14, .14), (.79, 1.19, 1.08, 1.13, .05)]
def trup(P):
    t = np.array(TRUP); z = P[..., 2]; q = catmull(np.stack([t[:, 0], t[:, 1] * 0, *t[:, 1:].T], 1), 160); g = lambda k: np.interp(z, q[:, 0], q[:, k]).astype(np.float32); top, bot, mid, w = g(2), g(3), g(4), g(5)
    y = P[..., 1] - mid; r = np.where(y > 0, top - mid, mid - bot); e = np.maximum(np.maximum(-.90 - z, z - .79), 0); k0 = np.sqrt((P[..., 0] / w)**2 + (y / r)**2); k1 = np.sqrt((P[..., 0] / w**2)**2 + (y / r**2)**2); d = k0 * (k0 - 1) / np.maximum(k1, 1e-9); return np.where(e > 0, np.maximum(d, 0) + e, d)
KRK = [(.40, 1.24, 0, .24, .33, .175), (.60, 1.38, 0, .205, .30, .14), (.78, 1.57, 0, .165, .215, .108), (.93, 1.76, 0, .135, .165, .088), (1.03, 1.895, 0, .105, .125, .078), (1.075, 1.955, 0, .07, .09, .066)]
HLAVA = [(1.055, 1.945, 0, .07, .09, .068), (1.115, 1.875, 0, .078, .135, .088), (1.185, 1.79, 0, .076, .142, .098), (1.265, 1.685, 0, .066, .105, .080), (1.34, 1.585, 0, .054, .077, .059), (1.405, 1.50, 0, .056, .066, .056), (1.44, 1.452, 0, .052, .056, .052)]
PREDNI = [(.44, 1.05, .165, .12, .13, .085), (.435, .93, .168, .095, .115, .080), (.447, .78, .165, .071, .073, .060), (.455, .62, .16, .050, .047, .046), (.462, .525, .16, .053, .046, .051), (.452, .445, .16, .034, .043, .036), (.450, .33, .16, .029, .041, .029), (.455, .212, .16, .040, .051, .039), (.487, .138, .16, .034, .035, .037), (.508, .09, .16, .040, .040, .047)]
ZADNI = [(-.60, 1.30, .125, .20, .22, .13), (-.53, 1.10, .158, .21, .245, .132), (-.480, .96, .172, .165, .20, .116), (-.555, .81, .166, .104, .132, .084), (-.655, .68, .156, .063, .076, .054), (-.728, .575, .15, .057, .054, .047), (-.724, .47, .15, .041, .047, .037), (-.712, .34, .15, .032, .044, .032), (-.700, .212, .15, .042, .053, .040), (-.668, .138, .15, .035, .036, .038), (-.648, .09, .15, .041, .041, .048)]
def stavba(krok):
    Z = Pole((0, -.02, -1.0), (.36, 2.24, 1.55), krok); a = Z.pridej
    a(trup, .01, (V(0, .7, -.95), V(.31, 1.6, .85)))
    a(kaps((0, 1.515, .46), (0, 1.455, .16), .062, .05), .10, (V(0, 1.3, .05), V(.1, 1.6, .6)))                  # kohoutek
    a(trubka(KRK), .07); a(trubka(HLAVA), .045); a(trubka(PREDNI), .075); a(trubka(ZADNI), .09)
    m = lambda c, r, k=.04, **o: a(elip(c, r, otoc(**o)), k, (V(*c) - max(r), V(*c) + max(r)))                   # jeden sval
    m((.175, 1.27, .50), (.060, .235, .115), .05, rx=-.42); m((.195, 1.07, .425), (.050, .145, .13), .055, rx=.5); m((.160, 1.11, .635), (.07, .11, .085), .06, rx=.3)   # lopatka, triceps, rameno
    m((.088, 1.08, .685), (.082, .13, .075), .055); m((.10, .93, .54), (.050, .075, .12), .075)                          # prsní svaly
    m((.200, 1.27, -.60), (.075, .21, .18), .07, rx=.5); m((.182, 1.03, -.70), (.058, .24, .095), .06, rx=-.25); m((.198, 1.06, -.45), (.055, .18, .11), .07, rx=-.35)   # hýždě, zadní stehno, čtyřhlavý
    m((.195, 1.42, -.33), (.045, .035, .05), .07)                                                                     # kyčelní hrbol
    m((.165, .86, .455), (.030, .11, .045), .025); m((.17, .80, -.55), (.040, .135, .065), .05, rx=-.75)               # předloktí, bérec
    a(kaps((.15, .60, -.765), (.152, .655, -.782), .030, .024), .03, (V(.1, .5, -.85), V(.2, .72, -.7))); a(kaps((.15, .655, -.782), (.162, .82, -.66), .016, .03), .03, (V(.1, .6, -.85), V(.2, .86, -.6)))   # pata hlezna a šlacha
    m((.168, .50, .425), (.022, .03, .022), .02); m((.16, .525, .505), (.032, .045, .018), .02)
    Z.uhlad((V(0, .66, -.95), V(.36, 1.46, -.18)), .022); Z.uhlad((V(0, .72, .30), V(.36, 1.40, .85)), .012)
    m((.085, 1.735, 1.145), (.032, .085, .07), .025, rx=.55)                                                             # skráň
    m((.062, 1.88, 1.16), (.030, .030, .045), .022, rx=-.9); m((.088, 1.842, 1.178), (.020, .020, .032), .016, rx=-.9); a(kaps((.088, 1.80, 1.235), (.062, 1.66, 1.325), .010, .008), .02, (V(.04, 1.6, 1.2), V(.12, 1.84, 1.36)))   # nadočnice, lícní hrana
    m((.040, 1.515, 1.435), (.026, .036, .030), .02, rx=-.8); m((.0, 1.44, 1.462), (.046, .030, .032), .02); m((0, 1.415, 1.405), (.036, .024, .034), .02)   # nozdra, pysky
    zar = lambda f, k, lo, hi: a(f, k, (V(*lo), V(*hi)), 'minus')                                                        # vybrání
    zar(elip((.101, 1.823, 1.196), (.020, .0125, .0235), otoc(rx=-.75)), .006, (.06, 1.78, 1.15), (.13, 1.87, 1.24))         # oční důlek
    a(kaps((.0925, 1.850, 1.178), (.0960, 1.838, 1.214), .0062), .010, (V(.06, 1.8, 1.14), V(.13, 1.88, 1.25))); a(kaps((.0925, 1.812, 1.176), (.0935, 1.803, 1.210), .0045), .010, (V(.06, 1.78, 1.14), V(.13, 1.84, 1.25)))   # víčka
    zar(elip((.060, 1.507, 1.464), (.017, .025, .012), otoc(rx=-.5)), .012, (.02, 1.46, 1.43), (.09, 1.55, 1.5))         # nozdra
    zar(kaps((.05, 1.432, 1.455), (.062, 1.478, 1.375), .0035), .008, (0, 1.40, 1.33), (.09, 1.50, 1.50)); zar(kaps((0, 1.43, 1.50), (.05, 1.432, 1.455), .0035), .008, (0, 1.4, 1.42), (.09, 1.46, 1.53))   # tlama
    zar(kaps((0, 1.17, .80), (0, .93, .70), .012), .05, (0, .85, .6), (.1, 1.25, .88)); zar(kaps((.24, 1.24, .30), (.25, 1.02, .33), .004), .05, (.1, .95, .2), (.3, 1.3, .42)); zar(kaps((.125, 1.35, .70), (.095, 1.66, .97), .006), .045, (.0, 1.28, .6), (.2, 1.75, 1.05)); zar(elip((.285, 1.28, -.25), (.03, .10, .05)), .06, (.15, 1.1, -.35), (.33, 1.42, -.15))
    def zebra(P): z = P[..., 2]; y = P[..., 1]; m = hladce(-.22, -.08, z) * hladce(.28, .14, z) * hladce(.86, 1.0, y) * hladce(1.38, 1.22, y); return .0022 * m * np.sin((z + (y - 1.1) * .25) * 92)
    a(zebra, 1, (V(.15, .8, -.3), V(.33, 1.45, .32)), 'pricti', .01)
    # uši: lastura otevřená dopředu a do strany
    o = otoc(ry=.45, rz=-.16); a(elip((.064, 2.055, 1.052), (.030, .098, .024), o), .022, (V(.0, 1.93, .98), V(.13, 2.19, 1.13))); zar(elip((.073, 2.065, 1.072), (.019, .076, .019), o), .007, (.0, 1.96, 1.0), (.13, 2.17, 1.13)); return Z
pole = stavba(.010 if HRUBY else .006); P, T = pole.sit(34000); N = pole.smer(P, .008); print('telo', len(P), len(T))

# ---------- váhy kostí: nejdřív natvrdo podle části těla, potom se po síti rozmažou podle kloubu
def useky():
    o = []; dite = {'panev': (0, 1.38, -.18), 'hrbet': (0, 1.38, .20), 'hrud': (0, 1.34, .52), 'krk1': KP[4], 'krk2': KP[5], 'hlava': (0, 1.46, 1.44)}
    for i, (n, u, p) in enumerate(K):
        if n.startswith(('kopyto', 'zkopyto')): q = V(*p) + [0, -.09, .04]
        elif n.startswith(('ucho', 'ocas')): q = V(*p)
        elif n in dite: q = V(*dite[n])
        else: q = KP[i + 1]
        o.append((V(*p), q))
    return o
U = useky(); ax = np.abs(P[:, 0]); side = np.where(P[:, 0] >= 0, 0, 1); part = np.zeros(len(P), int)     # 0 trup, 1 krk a hlava, 2 přední, 3 zadní
fT, fK, fH, fP, fZ = trup, trubka(KRK), trubka(HLAVA), trubka(PREDNI), trubka(ZADNI); A = P.copy(); A[:, 0] = ax
D = np.stack([fT(A), np.minimum(fK(A) + np.where(P[:, 2] < .6, .05, 0), fH(A)), np.where(P[:, 1] < 1.0, fP(A), 1), np.where(P[:, 1] < 1.34, fZ(A) + hladce(1.0, 1.34, P[:, 1]) * .05, 1)], 1); part = D.argmin(1)
W = np.zeros((len(P), len(K)))
def seg(P, a, b): d = b - a; h = np.clip((P - a) @ d / max(d @ d, 1e-9), 0, 1); return np.linalg.norm(P - a - h[:, None] * d, axis=1)
skup = {0: ['panev', 'hrbet', 'hrud'], 1: ['hrud', 'krk1', 'krk2', 'hlava'], 2: ['lopatka_', 'rameno_', 'predni_', 'zapesti_', 'spenka_', 'kopyto_'], 3: ['stehno_', 'berec_', 'hlezno_', 'zspenka_', 'zkopyto_']}
for c, l in skup.items():
    for s in (0, 1):
        m = (part == c) & (side == s); ids = [JM.index(n + 'lr'[s] if n.endswith('_') else n) for n in l]; d = np.stack([seg(P[m], *U[i]) for i in ids], 1); W[np.where(m)[0], np.array(ids)[d.argmin(1)]] = 1
lop = (part == 0) & (P[:, 2] > .30) & (P[:, 2] < .74) & (P[:, 1] > 1.0) & (ax > .13);
for s in (0, 1): m = lop & (side == s); W[m] = 0; W[m, JM.index('lopatka_' + 'lr'[s])] = .62; W[m, JM.index('hrud')] = .38
usi = (P[:, 1] > 1.985) & (P[:, 2] < 1.14) & (ax > .025); W[usi] = 0; W[usi, [JM.index('ucho_' + 'lr'[s]) for s in side[usi]]] = 1
E = sousede(len(P), T); noha = np.where(part >= 2, 1, 0) * hladce(.95, .80, P[:, 1]); krokW = np.where(usi, 6, np.where(noha > .5, 9, np.where(part == 1, 45, 80))); krokW = np.where((part == 1) & (P[:, 2] > 1.12), 10, krokW); W = rozmaz(W, E, krokW); W = rozmaz(W, E, np.where(krokW > 40, 20, 3))

# ---------- barevné kanály: [černé konce, bílé odznaky, světlé břicho a tlama, zastínění]
ao = stin(pole, P, N); y, z = P[:, 1], P[:, 2]; sum_ = lambda f: np.sin(P @ V(*f)) * .5 + .5
cerna = np.maximum(hladce(.74, .48, y) * (part >= 2), hladce(1.56, 1.44, y) * (z > 1.25)); cerna = np.maximum(cerna, hladce(2.02, 2.10, y) * .8 * (z < 1.2)); cerna = np.maximum(cerna, hladce(.035, .0, ax) * hladce(1.45, 1.52, y) * (z < .3) * (z > -.85) * .55)
cerna = np.maximum(cerna, hladce(.030, .018, np.linalg.norm(A - V(.097, 1.825, 1.196), axis=1)) * .9); osa = np.interp(z, [1.1, 1.2, 1.3, 1.42, 1.5], [.018, .026, .013, .017, .02]); celo = hladce(1.0, .6, ax / (osa * (.85 + .3 * np.sin(y * 31)))) * (N[:, 2] > .15) * hladce(1.475, 1.52, y) * hladce(1.91, 1.86, y) * (z > 1.1)
pon = {('spenka_r', 'x'): 0, }; bila = np.maximum(celo, hladce(.27, .235, y + .012 * np.sin(z * 70) + .01 * np.sin(P[:, 0] * 90)) * ((z < 0) & (P[:, 0] > 0))); svetla = np.maximum(hladce(.95, .80, y) * (part == 0) * .8, hladce(1.60, 1.47, y) * (z > 1.2) * .35); svetla = np.maximum(svetla, hladce(1.0, .86, y) * (ax < .14) * (part >= 2) * .7)
# směr srsti: od hlavy dozadu a po nohách dolů
L = np.zeros_like(P); L[part == 0] = [0, -.35, -1]; L[part == 2] = [0, -1, -.15]; L[part == 3] = [0, -1, -.25]; kd = norm(np.array([KP[2] - KP[4]]))[0]; L[part == 1] = [0, -.62, -.62]; L[(part == 1) & (z > 1.1)] = [0, .72, -.62]; L[lop] = [0, -.9, -.6]; L = rozmaz(L, E, 30); L = norm(L - N * (L * N).sum(1, keepdims=True))
M = Model(K); M.dil(P, T, N, 0, W, L, np.stack([cerna, bila, svetla, ao], 1))

# ---------- kopyta
for s, x in (('l', 1), ('r', -1)):
    for kost, zt, zb, xx in (('kopyto_' + s, .512, .540, .16), ('zkopyto_' + s, -.645, -.618, .15)):
        rad = [(.100, .0455, -.004), (.094, .0505, -.002), (.086, .0525, 0), (.045, .061, .3), (.006, .0685, .92), (0, .0655, 1), (0, .0, 1)]; n = 28; u = np.linspace(0, 2 * np.pi, n, endpoint=False); Q = []
        for yy, r, k in rad: zc = zt + (zb - zt) * max(k, 0); e = np.where(np.sin(u) < 0, .88, 1.1); Q.append(np.stack([xx * x + np.cos(u) * r, np.full(n, yy), zc + np.sin(u) * r * e], 1))
        Q = np.concatenate(Q); t = [];
        for i in range(len(rad) - 1):
            for k in range(n): a, b, c, d = i * n + k, i * n + (k + 1) % n, (i + 1) * n + k, (i + 1) * n + (k + 1) % n; t += [(a, b, c), (b, d, c)]
        t = np.array(t); M.dil(Q, t, normaly(Q, t), 1, kost, None, np.tile([0, 1. if kost == 'zkopyto_l' else 0, 0, .9], (len(Q), 1)), np.stack([np.tile(u / 6.3, len(rad)), Q[:, 1] * 9], 1))
# ---------- oči
def kulicka(c, r, n=14):
    a, b = np.meshgrid(np.linspace(0, np.pi, n), np.linspace(0, 2 * np.pi, n * 2, endpoint=False), indexing='ij'); q = np.stack([np.cos(a), np.sin(a) * np.cos(b), np.sin(a) * np.sin(b)], -1).reshape(-1, 3); t = []; m = n * 2
    for i in range(n - 1):
        for k in range(m): p, s = i * m + k, i * m + (k + 1) % m; t += [(p, p + m, s), (s, p + m, s + m)]
    return V(*c) + q * r, np.array(t), q
for x in (1, -1): q, t, n = kulicka((.0790 * x, 1.825, 1.195), .0200); M.dil(q, t if x > 0 else t, n, 2, 'hlava', None, np.tile([0, 0, 0, 1.], (len(q), 1)), np.stack([(n[:, 1] + 1) / 2, (n[:, 2] + 1) / 2], 1))

# ---------- žíně: pramen padá vlastní vahou a klouže po těle
def pramen(p, v, delka, n, odstup, tah=.55, rozptyl=.0):
    p, v = V(*p), norm(V(*v)); o = [p.copy()]; l = delka / (n - 1)
    for i in range(n - 1):
        v = norm(v + V(0, -tah, 0)); q = p + v * l
        for _ in range(3):
            d = pole.hodnota(q[None])[0]
            if d < odstup: q = q + pole.smer(q[None], .012)[0] * (odstup - d)
        v = norm(q - p); p = p + v * l; o.append(p.copy())
    return np.array(o)
def vahy_u(p):
    """Kost podle nejbližšího místa na těle."""
    i = np.argpartition(((P - p)**2).sum(1), 4)[:4]; return W[i].mean(0)
def zine(p, v, delka, sirka, n, odstup, tah, kost=None, tmav=0.):
    D = pramen(p, v, delka, n, odstup, tah); t = np.linspace(0, 1, n); q, tr, nn, ta, uv = pas(D, sirka * (.55 + .8 * np.sin(np.pi * np.clip(t * .8 + .15, 0, 1))) * (1 - .55 * t**3), pole.smer(D, .02)); c = np.zeros((len(q), 4)); c[:, 0] = rng.random(); c[:, 1] = rng.random(); c[:, 2] = tmav; c[:, 3] = np.repeat(.55 + .45 * hladce(0, .35, t), 2) * (1 - tmav * .5)
    if kost is None:
        w0 = vahy_u(D[0]); ww = np.stack([vahy_u(d) for d in D]); k = np.repeat(t, 2)[:, None] * .55; ww = w0 * (1 - k) + np.repeat(ww, 2, 0) * k
    else: ww = kost(np.repeat(D, 2, 0))
    M.dil(q, tr, nn, 3, ww, ta, c, uv)
hreben = catmull([(.36, 1.545), (.50, 1.57), (.64, 1.70), (.80, 1.865), (.94, 2.00), (1.03, 2.06)], 100)
def na_hreben(t):
    q = V(0, np.interp(t, np.linspace(0, 1, 100), hreben[:, 1]), np.interp(t, np.linspace(0, 1, 100), hreben[:, 0]))
    for _ in range(12): q[1:] -= pole.smer(q[None], .01)[0][1:] * (pole.hodnota(q[None])[0] - .001)
    return q
for vr in range(5):
    for t in np.linspace(.02, .985, 92):
        t = np.clip(t + rng.normal(0, .006), 0, 1); q = na_hreben(t); dl = (.24 + .20 * math.sin(math.pi * min(1, t * 1.05 + .08))) * rng.uniform(.80, 1.18); strana = -1 if rng.random() < .93 else 1; zine(q + V(rng.normal(0, .006), 0, 0), (strana * (.75 - vr * .12), .75 - vr * .18, rng.normal(.02, .16)), dl, rng.uniform(.030, .052), 9, .005 + vr * .005, .55, tmav=.5 * (4 - vr) / 4)
for i in range(46): zine((rng.normal(0, .020), 1.995 + rng.normal(0, .006), 1.085 + rng.normal(0, .012)), (rng.normal(0, .20), .45, 1), rng.uniform(.17, .27), rng.uniform(.013, .022), 8, .007 + .005 * (i % 4), .5, tmav=.3 * (i % 3) / 2)
ob = [JM.index(f'ocas{i}') for i in range(6)]; oy = np.array([y for y, _ in OC])
def ocasni(Q):
    w = np.zeros((len(Q), len(K))); x = np.interp(-Q[:, 1], -oy, np.arange(6)); x = np.where(Q[:, 2] > -.93, np.minimum(x, .6), x); i = np.clip(x.astype(int), 0, 4); f = np.clip(x - i, 0, 1); w[np.arange(len(Q)), np.array(ob)[i]] = 1 - f; w[np.arange(len(Q)), np.array(ob)[i + 1]] = f; return w
repka = kaps((0, 1.435, -.83), (0, 1.40, -.945), .038, .032);
q, t, n, ta = lano([(0, 1.44, -.82), (0, 1.43, -.90), (0, 1.385, -.955), (0, 1.29, -.985), (0, 1.17, -1.0), (0, 1.10, -1.005)], [.030, .034, .031, .027, .020, .004], 12); M.dil(q, t, n, 0, ocasni(q), ta, np.tile([.95, 0, 0, .7], (len(q), 1)))
for i in range(270):
    u = rng.random()**1.25; z0 = np.interp(u, [0, .35, 1], [-.87, -.955, -1.0]); y0 = np.interp(u, [0, .35, 1], [1.455, 1.40, 1.16]); a = rng.uniform(0, 2 * np.pi); r = .034 * (1 - u * .4); p = V(math.cos(a) * r, y0 + abs(math.sin(a)) * r * (1 - u), z0 - math.sin(a) * r * u); D = np.zeros((15, 3)); dl = rng.uniform(.78, 1.0) * (y0 - .30 - .10 * rng.random()); s = np.linspace(0, 1, 15); roz = V(math.cos(a), 0, -math.sin(a) * .8) * rng.uniform(.03, .105)
    D[:, 1] = p[1] - dl * s**1.08; D[:, 0] = p[0] + roz[0] * np.sin(np.pi * .62 * s) + .010 * np.sin(s * 9 + a * 3) * s; D[:, 2] = p[2] - (.10 * (1 - u)) * hladce(0, .18, s) + roz[2] * np.sin(np.pi * .62 * s) + .010 * np.cos(s * 8 + a * 5) * s; dr = norm(V(math.cos(a), .0, -math.sin(a) + .01)); q, t, n, ta, uv = pas(D, rng.uniform(.020, .038) * (.6 + .7 * np.sin(np.pi * np.clip(s * .75 + .1, 0, 1))) * (1 - .5 * s**3), dr); tm = .5 * (rng.random() < .5); c = np.zeros((len(q), 4)); c[:] = [rng.random(), rng.random(), tm, 1]; c[:, 3] = np.repeat(.5 + .5 * hladce(0, .3, s), 2) * (1 - tm * .5); M.dil(q, t, n, 3, ocasni(q), ta, c, uv)

# ---------- sedlo a dečka: obojí vzniká odsazením od hřbetu, proto přesně sedí
kS = .008 if HRUBY else .0048; S = Pole((0, 1.02, -.42), (.36, 1.80, .52), kS); G = S.body((slice(None),) * 3); d0 = pole.hodnota(G).astype(np.float32); X, Y, Zz = G[..., 0], G[..., 1], G[..., 2]
def deska(od, do, tvar, k=.008): return smax(smax(d0 - do, od - d0, .004), tvar, k)
okraj = lambda z0, z1, yd, r: np.maximum(np.maximum(z0 - Zz, Zz - z1), yd + .12 * np.abs(Zz - (z0 + z1) / 2)**2 * 4 - Y) + 0 * r
hrb = np.interp(S.ax[2], np.linspace(-.42, .52, 60), [max(yy for yy in np.linspace(1.3, 1.65, 140) if pole.hodnota(V(0, yy, zz)[None])[0] < 0) for zz in np.linspace(-.42, .52, 60)])[None, None, :]
decka = deska(.001, .016, okraj(-.30, .36, 1.10, 0)); lem = deska(.0005, .0215, np.maximum(okraj(-.30, .36, 1.10, 0), -(okraj(-.30, .36, 1.10, 0) + .022)), .006)
sz = S.ax[2][None, None, :]; kz = lambda a, b: hladce(a, b, sz)
vys = .034 + .088 * hladce(-.10, -.25, sz) * 1 + .062 * hladce(.20, .315, sz); sir = np.interp(sz, [-.28, -.22, -.08, .08, .22, .33], [.135, .165, .14, .105, .10, .075]); sed = smax(smax(Y - (hrb + vys - .36 * X**2 * (1 + 3 * hladce(-.05, .2, sz)) + .012), X - sir, .035), smax(-.265 - Zz, Zz - .325, .02), .03); sed = smax(sed, .013 - d0, .006)
bok = lambda P, zs, ys, rz, ry: (np.sqrt(((P[..., 2] - zs) / rz)**2 + ((P[..., 1] - ys) / ry)**2) - 1) * min(rz, ry)
klapka = deska(.014, .0255, smax(bok(G, .085, 1.34, .175, .245), -(X - .06), .02)); mala = deska(.022, .034, smax(bok(G, .05, 1.43, .115, .13), -(X - .07), .02)); valek = deska(.016, .048, smax(bok(G, .205, 1.30, .032, .13) + .0 * X, -(X - .1), .02), .018)
kuze_ = smin(smin(smin(sed, klapka, .006), mala, .006), valek, .012); lp = np.array([0., 0, 0])
def z_pole(D, cil, mat, c, kost='hrbet'):
    a = D[4:]; cel = np.concatenate([a[:0:-1], a], 0); q, t = z_mrizky(cel, V(-(a.shape[0] - 1) * kS, S.lo[1], S.lo[2]), kS, cil); pp = Pole.__new__(Pole); pp.k, pp.lo, pp.n, pp.D = kS, S.lo, S.n, D; n = pp.smer(q, kS * 1.4); w = np.zeros((len(q), len(K))); w[:, JM.index('hrbet')] = 1
    if kost is None: w = W[[i for i in nej(q)]]
    cc = np.zeros((len(q), 4)); cc[:] = c; cc[:, 3] = np.clip(stin(pp, q, n, .05) * (.6 + .4 * hladce(.0, .03, pole.hodnota(q))), .2, 1); M.dil(q, t, n, mat, w, None, cc, np.stack([(q[:, 0] + .4) / .8, (q[:, 2] + .5) / 1.1], 1))
kd_ = KDTree(len(P)); [kd_.insert(p, i) for i, p in enumerate(P)]; kd_.balance(); nej = lambda Q: [kd_.find(q)[1] for q in Q]
z_pole(decka, 5200, 5, [0, 0, 0, 1]); z_pole(lem, 3600, 5, [1, 0, 0, 1]); z_pole(kuze_, 9000, 4, [0, 0, 0, 1])
# podbřišník: pás kolem trupu
def okolo(z0, odst, y_od=None, n=72):
    o = []
    for a in np.linspace(0, 2 * np.pi, n, endpoint=False):
        d = V(math.sin(a), math.cos(a), 0); lo_, hi_ = 0., .8; c = V(0, 1.12, z0)
        for _ in range(26): m = (lo_ + hi_) / 2; lo_, hi_ = (m, hi_) if pole.hodnota((c + d * m)[None])[0] < odst else (lo_, m)
        o.append(c + d * lo_)
    return np.array(o)
def popruh(z0, sir, odst, mat, c, od=None):
    r = [okolo(z0 + dz, odst + h) for dz, h in ((-sir / 2, -.006), (-sir / 2, .003), (sir / 2, .003), (sir / 2, -.006))]; n = len(r[0]); q = np.concatenate(r); t = []
    for j in range(3):
        for k in range(n): a, b, e, f = j * n + k, j * n + (k + 1) % n, (j + 1) * n + k, (j + 1) * n + (k + 1) % n; t += [(a, e, b), (b, e, f)]
    t = np.array(t); m = q[t].mean(1)[:, 1] < 1.16; t = t[m]; u = np.unique(t); mp = np.full(len(q), -1); mp[u] = np.arange(len(u)); q, t = q[u], mp[t]; nn = normaly(q, t);
    if (nn * pole.smer(q, .01)).sum() < 0: t = t[:, ::-1]; nn = -nn
    M.dil(q, t, nn, mat, W[nej(q)], None, np.tile(c, (len(q), 1)), np.stack([q[:, 0] + .5, (q[:, 2] - z0) / sir + .5], 1))
popruh(.13, .085, .006, 4, [0, 0, 0, .8])
# poprsní řemen kolem hrudi
def remen(body, sir, odst, mat=4, c=(0, 0, 0, .9), zavri=False, kost=None, tl=.004, n=60):
    D = catmull([(b[2], b[1], b[0]) for b in body], n)[:, [2, 1, 0]];
    for _ in range(8): h = pole.hodnota(D); g = pole.smer(D, .012); D = D - g * (h - odst)[:, None]
    g = pole.smer(D, .012); t = norm(np.gradient(D, axis=0)); s = norm(np.cross(t, g)); q = np.concatenate([D - s * sir / 2 - g * .004, D - s * sir / 2 + g * tl, D + s * sir / 2 + g * tl, D + s * sir / 2 - g * .004]); tr = []
    for j in range(3):
        for k in range(n - 1): a, b, e, f = j * n + k, j * n + k + 1, (j + 1) * n + k, (j + 1) * n + k + 1; tr += [(a, b, e), (b, f, e)]
    tr = np.array(tr); nn = normaly(q, tr)
    if (nn * np.tile(g, (4, 1))).sum() < 0: tr = tr[:, ::-1]; nn = -nn
    nn = norm(nn + np.tile(g, (4, 1)) * .6); M.dil(q, tr, nn, mat, W[nej(q)] if kost is None else kost, np.tile(t, (4, 1)), np.tile(c, (len(q), 1)), np.stack([np.repeat([0, .02, .98, 1], n), np.tile(np.linspace(0, 1, n), 4)], 1)); return D
def kotouc(p, n, r, kost, mat=6):
    """Kovový terčík na řemeni."""
    n = norm(V(*n)); a = norm(np.cross(n, V(0, 1, .2))); b = np.cross(n, a); q, t = [], []; m = 18; prof = [(1, -.002), (1, .004), (.86, .008), (.62, .005), (.45, .010), (0, .013)]
    for rr, h in prof: u = np.linspace(0, 2 * np.pi, m, endpoint=False); q.append(V(*p) + (a * np.cos(u)[:, None] + b * np.sin(u)[:, None]) * r * rr + n * h)
    q = np.concatenate(q)
    for i in range(len(prof) - 1):
        for k in range(m): x, y_, z_, w_ = i * m + k, i * m + (k + 1) % m, (i + 1) * m + k, (i + 1) * m + (k + 1) % m; t += [(x, y_, z_), (y_, w_, z_)]
    t = np.array(t); nn = normaly(q, t);
    if (nn @ n).sum() < 0: t = t[:, ::-1]; nn = -nn
    M.dil(q, t, nn, mat, W[nej(np.repeat(V(*p)[None], len(q), 0))] if kost is None else kost, None, np.tile([0, 0, 0, 1.], (len(q), 1)))
for s in (1, -1): remen([(.21 * s, 1.36, .26), (.24 * s, 1.26, .45), (.19 * s, 1.16, .66), (.09 * s, 1.11, .76), (0, 1.10, .78)], .036, .008)
remen([(0, 1.09, .78), (.0, .98, .72), (0, .86, .58), (0, .78, .36), (0, .765, .17)], .034, .008); kotouc((0, 1.105, .806), (0, -.1, 1), .036, None)
# uzdečka
H = 'hlava'
for s in (1, -1):
    remen([(.0, 2.0, 1.035), (.05 * s, 1.975, 1.045), (.085 * s, 1.90, 1.075), (.10 * s, 1.80, 1.115), (.10 * s, 1.72, 1.175), (.075 * s, 1.60, 1.295), (.066 * s, 1.497, 1.385)], .020, .006, kost=H)        # lícnice
    remen([(0, 1.945, 1.155), (.05 * s, 1.945, 1.13), (.078 * s, 1.93, 1.085)], .020, .007, kost=H)                                                       # čelenka
    remen([(0, 1.685, 1.335), (.045 * s, 1.67, 1.325), (.085 * s, 1.64, 1.265), (.06 * s, 1.60, 1.19), (0, 1.585, 1.165)], .024, .007, kost=H)              # nánosník
    remen([(.088 * s, 1.90, 1.07), (.085 * s, 1.80, 1.02), (.045 * s, 1.725, 1.02), (0, 1.71, 1.03)], .014, .006, kost=H)
    kotouc((.088 * s, 1.925, 1.098), (s, .2, .25), .019, H); u = np.linspace(0, 2 * np.pi, 22, endpoint=False); q, t, n, ta = lano(np.stack([np.full(22, .071 * s), 1.482 + np.cos(u) * .030, 1.392 + np.sin(u) * .030], 1), .0042, 8, True); M.dil(q, t, n, 6, H, ta)
kotouc((0, 1.945, 1.172), (0, .35, 1), .016, H)
M.h = {'sedlo': [0, float(hrb[0, 0, np.argmin(np.abs(S.ax[2] - .03))]) + .047, .03], 'udidlo': [.071, 1.452, 1.392], 'zaves': [.155, 1.40, .13], 'trup': [[-.5, 1.22, .275, .30], [.05, 1.12, .30, .345], [.42, 1.16, .255, .33]], 'hrbet': [[round(float(zz), 3), round(float(np.interp(zz, S.ax[2], hrb[0, 0])), 3)] for zz in np.linspace(-.4, .5, 10)]}
M.uloz(os.path.join(KOREN, '..', 'kovarna-3d', 'art', 'mounty', 'kun.gz')); print('sedlo', M.h['sedlo'])
