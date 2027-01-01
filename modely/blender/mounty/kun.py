# Jezdecký kůň podle skutečných proporcí (kostra a boční fotografie teplokrevníka): výška v kohoutku 1,6 m,
# břicho v 53 % výšky, hlava asi 0,6 m. Žíně se tu nemodelují, zapisují se jen vodicí prameny a zbytek dělá zvirata.js.
# Spuštění: blender -b --factory-startup --python kun.py -- <složka modely> [hruby]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from zaklad import *
ARG = sys.argv[sys.argv.index('--') + 1:]; KOREN = ARG[0]; HRUBY = 'hruby' in ARG; rng = np.random.default_rng(7)

# ---------- kostra: jméno, rodič, kloub
K = [('panev', -1, (0, 1.38, -.55)), ('hrbet', 0, (0, 1.40, -.20)), ('hrud', 1, (0, 1.36, .18)), ('krk1', 2, (0, 1.40, .50)), ('krk2', 3, (0, 1.64, .745)), ('hlava', 4, (0, 1.90, .985)), ('ucho_l', 5, (.050, 1.975, 1.020)), ('ucho_r', 5, (-.050, 1.975, 1.020))]
for s, x in (('l', 1), ('r', -1)):
    b = len(K); K += [('lopatka_' + s, 2, (.15 * x, 1.50, .34)), ('rameno_' + s, b, (.175 * x, 1.19, .62)), ('predni_' + s, b + 1, (.168 * x, .955, .465)), ('zapesti_' + s, b + 2, (.158 * x, .49, .502)), ('spenka_' + s, b + 3, (.158 * x, .19, .495)), ('kopyto_' + s, b + 4, (.158 * x, .085, .548))]
for s, x in (('l', 1), ('r', -1)):
    b = len(K); K += [('stehno_' + s, 0, (.14 * x, 1.28, -.62)), ('berec_' + s, b, (.165 * x, .97, -.46)), ('hlezno_' + s, b + 1, (.15 * x, .585, -.778)), ('zspenka_' + s, b + 2, (.15 * x, .19, -.747)), ('zkopyto_' + s, b + 3, (.15 * x, .085, -.694))]
OC = [(1.475, -.865), (1.44, -.945), (1.36, -1.00), (1.25, -1.03), (1.14, -1.04), (1.04, -1.04)]; b = len(K)
for i, (y, z) in enumerate(OC): K.append((f'ocas{i}', b + i - 1 if i else 0, (0, y, z)))
JM = [k[0] for k in K]; KP = np.array([k[2] for k in K]); I = JM.index

# ---------- hlava se stavěla v jiných mírách, tady se zmenší a natočí na místo
HS, HA = .925, .085; HO, HN = V(0, 1.875, 1.115), V(0, 1.862, 1.082); cH, sH = math.cos(HA), math.sin(HA)
def hp(p): q = (V(*p) - HO) * HS; return HN + V(q[0], q[1] * cH + q[2] * sH, q[2] * cH - q[1] * sH)
def zpet(P): q = P - HN; return np.stack([q[..., 0], q[..., 1] * cH - q[..., 2] * sH, q[..., 2] * cH + q[..., 1] * sH], -1) / HS + HO
hl = lambda f: (lambda P: f(zpet(P)) * HS)

# ---------- tělo
TRUP = [(-.925, 1.29, 1.17, 1.22, .04), (-.89, 1.41, 1.03, 1.21, .13), (-.80, 1.505, .965, 1.22, .215), (-.66, 1.562, .945, 1.24, .262), (-.51, 1.587, .95, 1.24, .285), (-.35, 1.565, .95, 1.22, .276), (-.15, 1.528, .905, 1.18, .287), (.05, 1.528, .865, 1.15, .296), (.20, 1.540, .845, 1.14, .285), (.36, 1.545, .845, 1.15, .252), (.50, 1.53, .87, 1.18, .226), (.62, 1.46, .93, 1.2, .196), (.70, 1.36, 1.0, 1.19, .15), (.765, 1.25, 1.11, 1.18, .05)]
def trup(P):
    t = np.array(TRUP); z = P[..., 2]; q = catmull(np.stack([t[:, 0], t[:, 1] * 0, *t[:, 1:].T], 1), 160); g = lambda k: np.interp(z, q[:, 0], q[:, k]).astype(np.float32); top, bot, mid, w = g(2), g(3), g(4), g(5)
    y = P[..., 1] - mid; r = np.where(y > 0, top - mid, mid - bot); e = np.maximum(np.maximum(-.925 - z, z - .765), 0); k0 = np.sqrt((P[..., 0] / w)**2 + (y / r)**2); k1 = np.sqrt((P[..., 0] / w**2)**2 + (y / r**2)**2); d = k0 * (k0 - 1) / np.maximum(k1, 1e-9); return np.where(e > 0, np.maximum(d, 0) + e, d)
KRK = [(.38, 1.30, 0, .26, .33, .195), (.60, 1.47, 0, .232, .252, .145), (.74, 1.63, 0, .182, .192, .112), (.86, 1.77, 0, .140, .155, .094), (.95, 1.875, 0, .105, .125, .083), (1.0, 1.935, 0, .070, .09, .068)]
HLAVA = [(1.055, 1.945, 0, .07, .09, .068), (1.115, 1.875, 0, .078, .135, .088), (1.185, 1.79, 0, .076, .142, .098), (1.265, 1.685, 0, .066, .105, .080), (1.34, 1.585, 0, .054, .077, .059), (1.405, 1.50, 0, .056, .066, .056), (1.44, 1.452, 0, .052, .056, .052)]
PREDNI = [(.47, 1.10, .16, .14, .14, .09), (.475, .95, .165, .105, .118, .087), (.485, .80, .163, .081, .086, .068), (.495, .65, .16, .058, .060, .052), (.504, .505, .158, .057, .050, .055), (.495, .425, .158, .036, .044, .038), (.492, .31, .158, .030, .043, .030), (.497, .195, .158, .041, .053, .040), (.530, .128, .158, .035, .036, .038), (.551, .085, .158, .041, .041, .048)]
ZADNI = [(-.62, 1.34, .125, .20, .23, .14), (-.60, 1.15, .155, .225, .255, .140), (-.565, .99, .170, .178, .220, .120), (-.615, .84, .166, .114, .142, .089), (-.700, .705, .156, .069, .081, .057), (-.772, .59, .15, .061, .058, .050), (-.768, .48, .15, .043, .050, .038), (-.757, .34, .15, .033, .046, .033), (-.747, .195, .15, .043, .055, .041), (-.712, .128, .15, .036, .037, .039), (-.690, .085, .15, .042, .042, .049)]
def stavba(krok):
    Z = Pole((0, -.02, -1.02), (.37, 2.26, 1.52), krok); a = Z.pridej
    a(trup, .01, (V(0, .78, -.98), V(.32, 1.66, .83))); a(kaps((0, 1.555, .42), (0, 1.505, .12), .050, .045), .11, (V(0, 1.35, .0), V(.1, 1.65, .55)))
    a(trubka(KRK), .09); a(trubka(PREDNI), .085); a(trubka(ZADNI), .10)
    m = lambda c, r, k=.07, **o: a(elip(c, r, otoc(**o)), k, (V(*c) - max(r), V(*c) + max(r)))                   # jeden sval, vždycky měkce slitý
    m((.170, 1.33, .46), (.060, .22, .105), rx=-.48); m((.198, 1.12, .44), (.052, .150, .125), rx=.45); m((.155, 1.17, .635), (.07, .12, .085), rx=.3); m((.085, 1.10, .695), (.085, .14, .070), .06)   # lopatka, triceps, rameno, prsa
    m((.200, 1.33, -.64), (.078, .20, .19), .08, rx=.4); m((.188, 1.08, -.76), (.060, .25, .10), .07, rx=-.15); m((.200, 1.12, -.50), (.058, .19, .12), .08, rx=-.3); m((.190, 1.455, -.36), (.050, .035, .055), .08)   # hýžďový, zadní stehno, čtyřhlavý, kyčel
    m((.172, .84, .482), (.032, .11, .050), .04); m((.172, .845, -.61), (.042, .13, .07), .06, rx=-.7)
    a(kaps((.15, .615, -.802), (.152, .672, -.822), .029, .023), .03, (V(.1, .5, -.9), V(.2, .74, -.74))); a(kaps((.15, .672, -.822), (.162, .86, -.72), .015, .032), .035, (V(.1, .62, -.9), V(.2, .9, -.64)))   # pata hlezna a šlacha
    zar = lambda f, k, lo, hi: a(f, k, (V(*lo), V(*hi)), 'minus'); zar(kaps((0, 1.20, .79), (0, .98, .69), .012), .06, (0, .9, .6), (.1, 1.28, .88)); zar(kaps((.245, 1.18, -.845), (.235, .95, -.69), .006), .07, (.1, .85, -.95), (.3, 1.25, -.55)); zar(kaps((.135, 1.44, .66), (.10, 1.70, .88), .008), .06, (.0, 1.34, .55), (.2, 1.8, .98))   # mezi prsy, rýha stehna, hrdelní rýha
    Z.uhlad((V(0, .70, -1.0), V(.37, 1.66, .90)), .030, .05); Z.uhlad((V(0, 1.10, .25), V(.37, 1.95, 1.02)), .018, .05)
    def zebra(P): z = P[..., 2]; y = P[..., 1]; m = hladce(-.20, -.06, z) * hladce(.26, .12, z) * hladce(.93, 1.05, y) * hladce(1.36, 1.22, y); return .0011 * m * np.sin((z + (y - 1.1) * .25) * 92)
    a(zebra, 1, (V(.15, .88, -.3), V(.34, 1.45, .32)), 'pricti', .01)
    m((.172, .485, .465), (.022, .03, .022), .02); m((.158, .505, .548), (.033, .047, .018), .02)                  # kosti zápěstí
    # hlava ve svých mírách
    h = lambda f, k, lo, hi, jak='plus': a(hl(f), k, (np.minimum(hp((0, *lo)), hp((0, lo[0], hi[1]))) * [0, 1, 1] - .05, np.maximum(hp((0, *hi)), hp((0, hi[0], lo[1]))) * [0, 1, 1] + [.20, .05, .05]), jak); H = (1.35, 1.0), (2.1, 1.52)
    e = lambda c, r, k, jak='plus', **o: h(elip(c, r, otoc(**o)), k, (c[1] - max(r), c[2] - max(r)), (c[1] + max(r), c[2] + max(r)), jak); kp = lambda p, q, r0, r1, k, jak='plus': h(kaps(p, q, r0, r1), k, (min(p[1], q[1]) - .05, min(p[2], q[2]) - .05), (max(p[1], q[1]) + .05, max(p[2], q[2]) + .05), jak)
    h(trubka(HLAVA), .05, *H); e((.085, 1.735, 1.145), (.032, .085, .07), .03, rx=.55); e((.062, 1.88, 1.16), (.030, .030, .045), .025, rx=-.9); e((.088, 1.842, 1.178), (.020, .020, .032), .018, rx=-.9); kp((.088, 1.80, 1.235), (.062, 1.66, 1.325), .010, .008, .022)
    e((.040, 1.515, 1.435), (.026, .036, .030), .02, rx=-.8); e((.0, 1.44, 1.462), (.046, .030, .032), .02); e((0, 1.415, 1.405), (.036, .024, .034), .02)
    e((.101, 1.823, 1.196), (.020, .0125, .0235), .006, 'minus', rx=-.75); kp((.0925, 1.850, 1.178), (.0960, 1.838, 1.214), .0062, .0062, .010); kp((.0925, 1.812, 1.176), (.0935, 1.803, 1.210), .0045, .0045, .010)
    e((.060, 1.507, 1.464), (.017, .025, .012), .012, 'minus', rx=-.5); kp((.05, 1.432, 1.455), (.062, 1.478, 1.375), .0035, .0035, .008, 'minus'); kp((0, 1.43, 1.50), (.05, 1.432, 1.455), .0035, .0035, .008, 'minus')
    o = dict(ry=.45, rz=-.16); e((.058, 2.040, 1.052), (.029, .086, .023), .022, **o); e((.067, 2.050, 1.071), (.018, .066, .018), .007, 'minus', **o); return Z
pole = stavba(.010 if HRUBY else .006); P, T = pole.sit(33000); N = pole.smer(P, .008); print('telo', len(P), len(T))

# ---------- váhy kostí: nejdřív natvrdo podle části těla, potom se po síti rozmažou podle kloubu
dite = {'panev': (0, 1.40, -.20), 'hrbet': (0, 1.40, .18), 'hrud': (0, 1.38, .50), 'krk1': KP[4], 'krk2': KP[5], 'hlava': hp((0, 1.46, 1.44))}; U = []
for i, (n, u, p) in enumerate(K): U.append((V(*p), V(*p) + [0, -.085, .04] if 'kopyto' in n else V(*p) if n.startswith(('ucho', 'ocas')) else V(*dite[n]) if n in dite else KP[i + 1]))
ax = np.abs(P[:, 0]); side = np.where(P[:, 0] >= 0, 0, 1); A = P.copy(); A[:, 0] = ax; y, z = P[:, 1], P[:, 2]; Po = zpet(P)
D = np.stack([trup(A), np.minimum(trubka(KRK)(A) + np.where(z < .6, .05, 0), hl(trubka(HLAVA))(A)), np.where(y < 1.04, trubka(PREDNI)(A), 1), np.where(y < 1.38, trubka(ZADNI)(A) + hladce(1.04, 1.38, y) * .05, 1)], 1); part = D.argmin(1)
W = np.zeros((len(P), len(K)))
def seg(P, a, b): d = b - a; h = np.clip((P - a) @ d / max(d @ d, 1e-9), 0, 1); return np.linalg.norm(P - a - h[:, None] * d, axis=1)
for c, l in {0: ['panev', 'hrbet', 'hrud'], 1: ['hrud', 'krk1', 'krk2', 'hlava'], 2: ['lopatka_', 'rameno_', 'predni_', 'zapesti_', 'spenka_', 'kopyto_'], 3: ['stehno_', 'berec_', 'hlezno_', 'zspenka_', 'zkopyto_']}.items():
    for s in (0, 1): m = (part == c) & (side == s); ids = [I(n + 'lr'[s] if n.endswith('_') else n) for n in l]; d = np.stack([seg(P[m], *U[i]) for i in ids], 1); W[np.where(m)[0], np.array(ids)[d.argmin(1)]] = 1
lop = (part == 0) & (z > .28) & (z < .72) & (y > 1.06) & (ax > .13)
for s in (0, 1): m = lop & (side == s); W[m] = 0; W[m, I('lopatka_' + 'lr'[s])] = .6; W[m, I('hrud')] = .4
usi = (Po[:, 1] > 1.980) & (Po[:, 2] < 1.14) & (ax > .024) & (part == 1); W[usi] = 0; W[usi, [I('ucho_' + 'lr'[s]) for s in side[usi]]] = 1
E = sousede(len(P), T); noha = np.where(part >= 2, 1, 0) * hladce(1.0, .84, y); krokW = np.where(usi, 6, np.where(noha > .5, 9, np.where(part == 1, 45, 85))); krokW = np.where((part == 1) & (Po[:, 2] > 1.12), 10, krokW); W = rozmaz(W, E, krokW); W = rozmaz(W, E, np.where(krokW > 40, 24, 3)); kd = KDTree(len(P)); [kd.insert(p, i) for i, p in enumerate(P)]; kd.balance(); nej = lambda Q: [kd.find(q)[1] for q in Q]

# ---------- barevné kanály: [černé konce, bílé odznaky, světlé břicho a tlama, zastínění]
ao = .25 + .75 * stin(pole, P, N); yo, zo = Po[:, 1], Po[:, 2]; hlv = part == 1
cerna = np.maximum(hladce(.72, .44, y) * (part >= 2), hladce(1.56, 1.44, yo) * (zo > 1.25) * hlv); cerna = np.maximum(cerna, hladce(2.02, 2.10, yo) * .8 * (zo < 1.2) * hlv); cerna = np.maximum(cerna, hladce(.14, .0, ax) * hladce(1.40, 1.56, y) * (z < .5) * .30); cerna = np.maximum(cerna, hladce(.030, .018, np.linalg.norm(np.abs(Po * [1, 1, 1]) - V(.097, 1.825, 1.196), axis=1)) * .9)
osa = np.interp(zo, [1.1, 1.2, 1.3, 1.42, 1.5], [.018, .026, .013, .017, .02]); celo = hladce(1.0, .6, ax / (osa * (.85 + .3 * np.sin(yo * 31)))) * (N[:, 2] > .15) * hladce(1.475, 1.52, yo) * hladce(1.91, 1.86, yo) * (zo > 1.1) * hlv
bila = np.maximum(celo, hladce(.262, .228, y + .012 * np.sin(z * 70) + .01 * np.sin(P[:, 0] * 90)) * ((z < 0) & (P[:, 0] > 0))); svetla = np.maximum(hladce(1.02, .88, y) * (part == 0) * .8, hladce(1.60, 1.47, yo) * (zo > 1.2) * hlv * .35); svetla = np.maximum(svetla, hladce(1.06, .92, y) * (ax < .14) * (part >= 2) * .7)
L = np.zeros_like(P); L[part == 0] = [0, -.35, -1]; L[part == 2] = [0, -1, -.15]; L[part == 3] = [0, -1, -.25]; L[part == 1] = [0, -.62, -.62]; L[hlv & (zo > 1.1)] = [0, .72, -.62]; L[lop] = [0, -.9, -.6]; L = rozmaz(L, E, 30); L = norm(L - N * (L * N).sum(1, keepdims=True))
delka = np.clip(.35 + .65 * np.maximum(hladce(1.0, .88, y) * (part == 0), np.maximum(hladce(.25, .17, y) * (part >= 2) * (N[:, 2] < .1), hlv * (N[:, 1] < -.5) * .6)) - .2 * (hlv & (zo > 1.3)), .1, 1)     # délka srsti: na břiše a nad kopyty delší
M = Model(K); M.dil(P, T, N, 0, W, L, np.stack([cerna, bila, svetla, ao], 1), np.stack([delka, np.zeros(len(P))], 1)); SRST_N = len(T) * 3

# ---------- kopyta
for s, x in (('l', 1), ('r', -1)):
    for kost, zt, zb, xx in (('kopyto_' + s, .555, .583, .158), ('zkopyto_' + s, -.687, -.660, .15)):
        rad = [(.098, .0455, -.004), (.092, .0505, -.002), (.084, .0525, 0), (.045, .061, .3), (.006, .0685, .92), (0, .0655, 1), (0, .0, 1)]; n = 28; u = np.linspace(0, 2 * np.pi, n, endpoint=False); Q = []
        for yy, r, k in rad: zc = zt + (zb - zt) * max(k, 0); e = np.where(np.sin(u) < 0, .88, 1.1); Q.append(np.stack([xx * x + np.cos(u) * r, np.full(n, yy), zc + np.sin(u) * r * e], 1))
        Q = np.concatenate(Q); t = []
        for i in range(len(rad) - 1):
            for k in range(n): a, b, c, d = i * n + k, i * n + (k + 1) % n, (i + 1) * n + k, (i + 1) * n + (k + 1) % n; t += [(a, b, c), (b, d, c)]
        t = np.array(t); M.dil(Q, t, normaly(Q, t), 1, kost, None, np.tile([0, 1. if kost == 'zkopyto_l' else 0, 0, .9], (len(Q), 1)), np.stack([np.tile(u / 6.3, len(rad)), Q[:, 1] * 9], 1))
# ---------- oči
def kulicka(c, r, n=14):
    a, b = np.meshgrid(np.linspace(0, np.pi, n), np.linspace(0, 2 * np.pi, n * 2, endpoint=False), indexing='ij'); q = np.stack([np.cos(a), np.sin(a) * np.cos(b), np.sin(a) * np.sin(b)], -1).reshape(-1, 3); t = []; m = n * 2
    for i in range(n - 1):
        for k in range(m): p, s = i * m + k, i * m + (k + 1) % m; t += [(p, p + m, s), (s, p + m, s + m)]
    return c + q * r, np.array(t), q
for x in (1, -1): q, t, n = kulicka(hp((.0790 * x, 1.825, 1.195)), .0200 * HS); M.dil(q, t, n, 2, 'hlava', None, np.tile([0, 0, 0, 1.], (len(q), 1)), np.stack([(n[:, 1] + 1) / 2, (n[:, 2] + 1) / 2], 1))

# ---------- vodicí prameny hřívy, kštice, ohonu a střapců: [body, kosti pro každý bod]
def pramen(p, v, delka, n, odstup, tah=.55):
    p, v = V(*p), norm(V(*v)); o = [p.copy()]; l = delka / (n - 1)
    for i in range(n - 1):
        v = norm(v + V(0, -tah, 0)); q = p + v * l
        for _ in range(3):
            d = pole.hodnota(q[None])[0]
            if d < odstup: q = q + pole.smer(q[None], .012)[0] * (odstup - d)
        v = norm(q - p); p = p + v * l; o.append(p.copy())
    return np.array(o)
def dve(w): j = np.argsort(-w)[:2]; v = w[j] / w[j].sum(); return [int(j[0]), int(j[1]), round(float(v[0]), 3)]
ZINE = {'hriva': [], 'hriva2': [], 'kstice': [], 'ohon': [], 'strapec': []}; NB = 12; cisla = lambda D: [[round(float(v), 4) for v in p] for p in D]
hreben = catmull([(.34, 1.60), (.46, 1.66), (.60, 1.76), (.74, 1.87), (.86, 1.96), (.965, 2.01)], 100); tt = np.linspace(0, 1, 100)
for t in np.linspace(0, 1, 22):
    q = V(0, np.interp(t, tt, hreben[:, 1]), np.interp(t, tt, hreben[:, 0]))
    for _ in range(20): q[1:] -= pole.smer(q[None], .01)[0][1:] * (pole.hodnota(q[None])[0] + .002)
    D = pramen(q, (-.55, .55, -.02), .20 + .17 * math.sin(math.pi * min(1, t * .9 + .12)), NB, .012, .60); w = W[nej(D[:1])[0]]; ZINE['hriva'].append([cisla(D), [dve(w)] * NB]); D = pramen(q + [.004, 0, 0], (.60, .50, -.02), .14 + .15 * math.sin(math.pi * min(1, t * .9 + .12)), NB, .012, .62); ZINE['hriva2'].append([cisla(D), [dve(w)] * NB])
for x, zz in ((-.035, 0), (-.012, .01), (.012, .01), (.035, 0)): q = hp((x, 1.985, 1.09 + zz)); D = pramen(q, (x * 5, .5, 1), .24, NB, .010, .5); ZINE['kstice'].append([cisla(D), [[I('hlava'), I('hlava'), 1]] * NB])
oy, oz = np.array([a for a, _ in OC]), np.array([b for _, b in OC]); so = np.concatenate([[0], np.cumsum(np.hypot(np.diff(oy), np.diff(oz)))])
for u0, pocet, dl in ((.0, 7, 1.10), (.16, 7, 1.02), (.32, 7, .90)):
    for a_ in np.linspace(0, 2 * np.pi, pocet, endpoint=False) + u0 * 3:
        s = np.linspace(0, dl, NB); R = .034 * (1 - u0 * .6) + .042 * np.sin(np.pi * np.clip(s / dl * .72, 0, 1)); x = math.cos(a_) * R; dz = math.sin(a_) * R * .8; ss = u0 + s; yy = np.where(ss < so[-1], np.interp(ss, so, oy), oy[-1] - (ss - so[-1])); zz = np.where(ss < so[-1], np.interp(ss, so, oz), oz[-1] + (ss - so[-1]) * .02); D = np.stack([x, yy + math.sin(a_) * R * np.where(ss < .15, .8, 0), zz - dz], 1); kk = np.clip(np.interp(ss, so, np.arange(6)), 0, 4.999); ZINE['ohon'].append([cisla(D), [[I('ocas0') + int(v), I('ocas0') + int(v) + 1, round(float(1 - v % 1), 3)] for v in kk]])
# kořen ocasu
q, t, n, ta = lano([(0, 1.475, -.83), (0, 1.47, -.90), (0, 1.435, -.955), (0, 1.35, -1.005), (0, 1.22, -1.03), (0, 1.09, -1.035)], [.040, .038, .034, .029, .021, .004], 12); k_ = np.clip(np.interp(-q[:, 1], -oy, np.arange(6)), 0, 4.999); k_ = np.where(q[:, 2] > -.93, np.minimum(k_, .8), k_); w = np.zeros((len(q), len(K))); w[np.arange(len(q)), I('ocas0') + k_.astype(int)] = 1 - k_ % 1; w[np.arange(len(q)), I('ocas0') + k_.astype(int) + 1] = k_ % 1; M.dil(q, t, n, 0, w, ta, np.tile([.0, 0, 0, .5], (len(q), 1)), np.tile([0., 1.], (len(q), 1)))

# ---------- sedlo a dečka: obojí vzniká odsazením od hřbetu, proto přesně sedí
kS = .008 if HRUBY else .0046; S = Pole((0, 1.02, -.52), (.37, 1.88, .52), kS); G = S.body((slice(None),) * 3); d0 = pole.hodnota(G).astype(np.float32); X, Y, Zz = G[..., 0], G[..., 1], G[..., 2]; sz = S.ax[2][None, None, :]; kz = lambda a, b: hladce(a, b, sz)
def deska(od, do, tvar, k=.008): return smax(smax(d0 - do, od - d0, .004), tvar, k)
hrb = np.interp(S.ax[2], np.linspace(-.52, .52, 64), [max(yy for yy in np.linspace(1.3, 1.72, 160) if pole.hodnota(V(0, yy, zz)[None])[0] < 0) for zz in np.linspace(-.52, .52, 64)])[None, None, :]
spodek = 1.155 - .055 * hladce(-.10, -.40, Zz) + .30 * np.abs(Zz + .02)**2; obr = np.maximum(np.maximum(-.40 - Zz + .10 * hladce(1.30, 1.10, Y) * 0, Zz - .335), spodek - Y); decka = deska(.001, .017, obr); lem = deska(.0005, .0225, np.maximum(obr, -(obr + .030)), .006); lem2 = deska(.0005, .0195, np.maximum(obr + .048, -(obr + .058)), .004)
vys = .034 + .098 * kz(-.10, -.25) + .070 * kz(.20, .315); sir = np.interp(sz, [-.28, -.22, -.08, .08, .22, .33], [.130, .165, .14, .105, .10, .075]); sed = smax(smax(Y - (hrb + vys - .36 * X**2 * (1 + 3 * kz(-.05, .2)) + .012), X - sir, .035), smax(-.265 - Zz, Zz - .325, .02), .03); sed = smax(sed, .013 - d0, .006)
bok = lambda zs, ys, rz, ry: (np.sqrt(((Zz - zs) / rz)**2 + ((Y - ys) / ry)**2) - 1) * min(rz, ry)
klapka = deska(.014, .0265, smax(bok(.085, 1.385, .175, .250), -(X - .06), .02)); mala = deska(.024, .036, smax(bok(.05, 1.475, .115, .13), -(X - .07), .02)); valek = deska(.016, .050, smax(bok(.205, 1.345, .032, .13), -(X - .1), .02), .018); kl_lem = deska(.014, .0305, smax(np.maximum(bok(.085, 1.385, .175, .250), -(bok(.085, 1.385, .175, .250) + .010)), -(X - .09), .01), .004); kuze_ = smin(smin(smin(sed, klapka, .006), mala, .006), valek, .012)
def z_pole(D, cil, mat, c):
    a = D[4:]; cel = np.concatenate([a[:0:-1], a], 0); q, t = z_mrizky(cel, V(-(a.shape[0] - 1) * kS, S.lo[1], S.lo[2]), kS, cil); pp = Pole.__new__(Pole); pp.k, pp.lo, pp.n, pp.D = kS, S.lo, S.n, D; n = pp.smer(q, kS * 1.4); w = np.zeros((len(q), len(K))); w[:, I('hrbet')] = 1; cc = np.tile(np.array(c, float), (len(q), 1)); cc[:, 3] = np.clip(stin(pp, q, n, .05), .35, 1); M.dil(q, t, n, mat, w, None, cc, np.stack([(q[:, 0] + .4) / .8, (q[:, 2] + .5) / 1.1], 1))
z_pole(decka, 5600, 5, [0, 0, 0, 1]); z_pole(lem, 4200, 5, [1, 0, 0, 1]); z_pole(lem2, 2600, 5, [1, 0, 0, 1]); z_pole(kuze_, 10000, 4, [0, 0, 0, 1]); z_pole(kl_lem, 2600, 4, [1, 0, 0, 1])
# srolovaná přikrývka za sedlem
def vyska(zz): return float(np.interp(zz, S.ax[2], hrb[0, 0]))
yr = vyska(-.36) + .072; xs = np.linspace(-.27, .27, 25); D = np.stack([xs, yr - .55 * xs**2, np.full(25, -.355)], 1); r = np.where(np.abs(xs) > .262, .030, .060 + .003 * np.sin(xs * 60)); q, t, n, ta = lano(D, r, 16); M.dil(q, t, n, 5, 'hrbet', ta, np.tile([.0, 0, 0, .9], (len(q), 1)), np.stack([np.full(len(q), .5), q[:, 1]], 1))
for x in (-.17, .17):
    u = np.linspace(0, 2 * np.pi, 26, endpoint=False); q, t, n, ta = lano(np.stack([np.full(26, x), yr - .55 * x * x + np.cos(u) * .066, -.355 + np.sin(u) * .066], 1), .007, 6, True); q[:, 0] = x + (q[:, 0] - x) * 2.2; M.dil(q, t, n, 4, 'hrbet', ta, np.tile([0, 0, 0, 1], (len(q), 1)))
# zlatý okraj rozsochy vzadu a vpředu
for zz, sx, hh in ((-.262, .150, .0), (.318, .070, .0)):
    a_ = np.linspace(-1, 1, 31); D = []
    for v in a_:
        x = v * sx; lo_ = vyska(min(max(zz, -.51), .51)); c_ = [yy for yy in np.linspace(lo_ - .05, lo_ + .22, 260) if Pole.hodnota(type('q', (), {'k': kS, 'lo': S.lo, 'n': S.n, 'D': sed})(), V(x, yy, zz + (.012 if zz < 0 else -.012))[None])[0] < 0]
        if c_: D.append((x, max(c_) + .001, zz + (.006 if zz < 0 else -.006)))
    if len(D) > 5: q, t, n, ta = lano(D, .0058, 8); M.dil(q, t, n, 6, 'hrbet', ta)

# ---------- řemeny se zlatým lemem a cvočky
def remen(body, sir, odst, kost=None, tl=.005, n=60, lemy=True, cvoky=0, mat=4, smycka=False):
    D = catmull([(b[2], b[1], b[0]) for b in body], n)[:, [2, 1, 0]]
    for _ in range(10): h = pole.hodnota(D); g = pole.smer(D, .016); D = D - g * (h - odst)[:, None]
    D[1:-1] = (D[:-2] + 2 * D[1:-1] + D[2:]) / 4; g = pole.smer(D, .016); t = norm(np.gradient(D, axis=0)); s = norm(np.cross(t, g)); q = np.concatenate([D - s * sir / 2 - g * .006, D - s * sir / 2 + g * tl, D + g * tl * 1.3, D + s * sir / 2 + g * tl, D + s * sir / 2 - g * .006]); tr = []
    for j in range(4):
        for k in range(n - 1): a, b, e, f = j * n + k, j * n + k + 1, (j + 1) * n + k, (j + 1) * n + k + 1; tr += [(a, b, e), (b, f, e)]
    tr = np.array(tr); gg = np.tile(g, (5, 1)); nn = normaly(q, tr); nn = np.where(((nn * gg).sum(1) < -.01)[:, None], -nn, nn); w = W[nej(D)]; M.dil(q, tr, norm(nn + gg * .7), mat, np.tile(w, (5, 1)) if kost is None else kost, np.tile(t, (5, 1)), np.tile([0, 0, 0, .95], (len(q), 1)), np.stack([np.repeat([0, .02, .5, .98, 1], n), np.tile(np.linspace(0, 1, n), 5)], 1))
    if lemy:
        for e in (-1, 1): q, tr, nn, ta = lano(D + s * e * (sir / 2 - .002) + g * tl, .0022 if sir < .03 else .0030, 6); M.dil(q, tr, nn, 6, np.repeat(w, 6, 0) if kost is None else kost, ta)
    if cvoky:
        for k in np.linspace(3, n - 4, cvoky).astype(int): kotouc(D[k] + g[k] * tl, g[k], sir * .22, w[k] if kost is None else kost)
    return D, g, w
def kotouc(p, n, r, kost, mat=6, drahokam=0.):
    """Kovový terčík na řemeni, na přání s kamenem uprostřed."""
    n = norm(V(*n)); a = norm(np.cross(n, V(0, 1, .2))); b = np.cross(n, a); m = 16; u = np.linspace(0, 2 * np.pi, m, endpoint=False); casti = [([(1, -.15), (1, .12), (.84, .24), (.62, .14), (.45, .30), (0, .42)], mat, [0, 0, 0, 1])]
    if drahokam: casti = [([(1.3, -.15), (1.3, .14), (1.12, .26), (.95, .14)], 6, [0, 0, 0, 1]), ([(.96, .12), (.66, .36), (0, .46)], 8, [0, drahokam, 0, 1])]
    for prof, mt, c in casti:
        q = np.concatenate([V(*p) + (a * np.cos(u)[:, None] + b * np.sin(u)[:, None]) * r * rr + n * h * r for rr, h in prof]); t = []
        for i in range(len(prof) - 1):
            for k in range(m): x, y_, z_, w_ = i * m + k, i * m + (k + 1) % m, (i + 1) * m + k, (i + 1) * m + (k + 1) % m; t += [(x, y_, z_), (y_, w_, z_)]
        t = np.array(t); nn = normaly(q, t); nn = nn if (nn @ n).sum() > 0 else -nn; M.dil(q, t, nn, mt, np.tile(kost, (len(q), 1)) if not isinstance(kost, str) else kost, None, np.tile(np.array(c, float), (len(q), 1)))
def strapec(p, kost, dl=.15):
    """Střapec: krátký pramen žíní pod kovovou čepičkou."""
    p = V(*p); q, t, n, ta = lano([p + [0, .012, 0], p, p + [0, -.02, 0], p + [0, -.024, 0]], [.003, .009, .012, .010], 10); M.dil(q, t, n, 6, np.tile(kost, (len(q), 1)), ta); w = np.asarray(kost); ZINE['strapec'].append([cisla([p + V(0, -.018 - dl * s, 0) for s in np.linspace(0, 1, NB)]), [dve(w)] * NB])
for s in (1, -1):
    D, g, w = remen([(.20 * s, 1.42, .27), (.245 * s, 1.33, .44), (.20 * s, 1.24, .64), (.10 * s, 1.18, .745), (0, 1.17, .765)], .042, .010, cvoky=7)                                          # poprsní řemen
    for k in (22, 34, 46): strapec(D[k] + g[k] * .016 - V(0, .030, 0), w[k], .10)
    remen([(.17 * s, 1.47, -.38), (.235 * s, 1.44, -.52), (.24 * s, 1.36, -.70), (.17 * s, 1.33, -.86), (.04 * s, 1.40, -.90)], .030, .010, cvoky=8)                                             # přes záď
    remen([(.04 * s, 1.60, -.50), (.15 * s, 1.56, -.54), (.235 * s, 1.43, -.60)], .022, .010); 
remen([(0, 1.56, -.38), (0, 1.60, -.52), (0, 1.56, -.70), (0, 1.48, -.86)], .030, .010, cvoky=6); remen([(0, 1.16, .765), (0, 1.02, .71), (0, .92, .56), (0, .86, .36), (0, .855, .17)], .034, .010)
b_ = W[nej([V(0, 1.18, .77)])[0]]; kotouc((0, 1.18, .790), (0, -.05, 1), .030, b_, drahokam=.5)
for s in (1, -1):
    for zz in (-.385, .322): strapec(V(.262 * s if zz < 0 else .262 * s, 1.125 if zz < 0 else 1.165, zz), np.eye(len(K))[I('hrbet')], .12); 
# podbřišník
def okolo(z0, odst, n=72):
    o = []
    for a in np.linspace(0, 2 * np.pi, n, endpoint=False):
        d = V(math.sin(a), math.cos(a), 0); lo_, hi_ = 0., .8; c = V(0, 1.18, z0)
        for _ in range(26): m = (lo_ + hi_) / 2; lo_, hi_ = (m, hi_) if pole.hodnota((c + d * m)[None])[0] < odst else (lo_, m)
        o.append(c + d * lo_)
    return np.array(o)
O = okolo(.13, .006); O = O[O[:, 1] < 1.22]; O = O[np.argsort(np.arctan2(O[:, 0], -(O[:, 1] - 1.18)))]; remen([tuple(p) for p in O[::3]], .085, .008, n=70)
# uzdečka
H = 'hlava'; hh = lambda *b: [tuple(hp(p)) for p in b]
for s in (1, -1):
    remen(hh((.0, 2.0, 1.035), (.05 * s, 1.975, 1.045), (.085 * s, 1.90, 1.075), (.10 * s, 1.80, 1.115), (.10 * s, 1.72, 1.175), (.075 * s, 1.60, 1.295), (.066 * s, 1.497, 1.385)), .020, .007, H, cvoky=5)
    remen(hh((0, 1.945, 1.155), (.05 * s, 1.945, 1.13), (.078 * s, 1.93, 1.085)), .024, .009, H, cvoky=3); remen(hh((0, 1.685, 1.335), (.045 * s, 1.67, 1.325), (.085 * s, 1.64, 1.265), (.06 * s, 1.60, 1.19), (0, 1.585, 1.165)), .026, .008, H)
    remen(hh((.088 * s, 1.90, 1.07), (.085 * s, 1.80, 1.02), (.045 * s, 1.725, 1.02), (0, 1.71, 1.03)), .014, .007, H, lemy=False); kotouc(hp((.092 * s, 1.925, 1.095)), (s, .2, .25), .020, H, drahokam=.35)
    u = np.linspace(0, 2 * np.pi, 22, endpoint=False); q, t, n, ta = lano(np.array([hp((.071 * s, 1.482 + math.cos(v) * .032, 1.392 + math.sin(v) * .032)) for v in u]), .0042, 8, True); M.dil(q, t, n, 6, H, ta)
kotouc(hp((0, 1.930, 1.178)), (0, .45, 1), .019, H, drahokam=.5)
SY = vyska(.03) + .047; ud = hp((.071, 1.452, 1.392)); M.h = {'sedlo': [0, SY, .03], 'udidlo': [float(v) for v in ud], 'zaves': [.158, SY - .115, .13], 'srst': SRST_N, 'zine': ZINE}
M.uloz(os.path.join(KOREN, '..', 'kovarna-3d', 'art', 'mounty', 'kun.gz')); print('sedlo', SY, {k: len(v) for k, v in ZINE.items()})
