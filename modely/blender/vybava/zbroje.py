# Sedm setů zbroje. Každý díl se tvaruje podle těla, stejný předpis běží na muži i ženě, proto sedí oběma.
# Spuštění: blender -b --factory-startup --python zbroje.py -- <složka modely> nahled|ukazka|zapec [jména]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from zaklad import *
import zaklad, zbrane
from zbrane import listek, slunce, pera, obruc, retizek, rameno, vzor
NC, NR = 24, 8   # síť sukně, kterou ve hře hýbe fyzika

class Telo:
    def __init__(s, root, sex):
        d = json.load(open(os.path.join(root, 'blender', f'telo_{sex}.json'), encoding='utf8')); a = lambda k, t, n: np.frombuffer(base64.b64decode(d[k]), t).reshape(-1, n)
        s.sex = sex; s.P = a('P', '<f4', 3).astype(float); s.N = a('N', '<f4', 3).astype(float); s.tri = a('tri', '<u4', 3); s.low = a('low', '<u2', 4).astype(int); s.nV = d['nV']; s.J = a('J', 'u1', 4); s.W = a('W', 'u1', 4); s.names = d['names'] + ['LeftArmT', 'RightArmT', 'LeftForeArmT', 'RightForeArmT']; s.at = {n: i for i, n in enumerate(s.names)}; s.Q = np.array(d['joints']); s.tip = np.array(d['tips']); s.tall = d['tall']; s.hands = d['hands']; s.eyes = np.array(d['eyes']); s.k = s.tall / 1.878
        dom = s.J[np.arange(len(s.J)), s.W.argmax(1)]; al = {52: 12, 53: 32, 54: 14, 55: 34}; s.dom = np.array([al.get(i, i) for i in range(256)])[dom]; s.kds = {}; s.bvh = {}
    def j(s, n): return s.Q[s.at[n]].copy()
    def kosti(s, bones):
        """Body těla patřící kostem; název končící * znamená i všechny prsty."""
        ids = [i for i, n in enumerate(s.names) if any(n == b or (b.endswith('*') and n.startswith(b[:-1])) for b in bones)]; return np.isin(s.dom, ids)
    def strom(s, bones):
        k = tuple(bones)
        if k not in s.bvh: m = s.kosti(bones); f = s.tri[m[s.tri].sum(1) >= 2]; s.bvh[k] = BVHTree.FromPolygons(s.P.tolist(), f.tolist())
        return s.bvh[k]
    def kd(s, bones):
        k = tuple(bones) if bones else None
        if k not in s.kds:
            ix = np.nonzero(s.kosti(bones))[0] if bones else np.arange(len(s.P)); t = KDTree(len(ix)); [t.insert(s.P[i], int(i)) for i in ix]; t.balance(); s.kds[k] = t
        return s.kds[k]
    def Y(s, t): j = lambda n: s.Q[s.at[n]][1]; return np.interp(t, [0, 1, 2, 3, 4, 5, 6], [j('LeftUpLeg') - .10 * s.k, j('LeftUpLeg'), j('Spine') - .01, j('Spine1') + .02, (j('Spine2') + j('LeftArm')) / 2 - .02, j('LeftArm') + .015, j('Neck')])
class Obal:
    """Povrch těla změřený kolem osy: poloměr podle úhlu a výšky, vyhlazený. Úhel 0 míří dopředu, kladný doleva."""
    def __init__(s, T, c0, c1, bones, h0, h1, front=(0, 0, 1), nh=44, nt=72, sm=(3, 3), dal=.42, konvex=0):
        s.c0 = np.array(c0, float); ax = np.array(c1, float) - s.c0; s.L = np.linalg.norm(ax); s.ax = ax / s.L; f = V(*front); s.fr = norm(f - s.ax * (f @ s.ax)); s.sd = np.cross(s.ax, s.fr); s.h0, s.h1 = h0, h1; B = T.strom(bones); R = np.full((nh, nt), np.nan); s.T = T; s.bones = bones
        for i, h in enumerate(np.linspace(h0, h1, nh)):
            o = s.c0 + s.ax * h
            for k in range(nt):
                a = k / nt * TAU; q = math.cos(a) * s.fr + math.sin(a) * s.sd; loc, n, ix, dd = B.ray_cast(tuple(o + q * dal), tuple(-q), dal)
                if loc is not None: R[i, k] = dal - dd
        for i in range(nh):
            m = ~np.isnan(R[i])
            if m.sum() > 6: x = np.arange(nt); R[i] = np.interp(x, np.concatenate([x[m] - nt, x[m], x[m] + nt]), np.tile(R[i][m], 3))
        ok = np.nonzero(~np.isnan(R[:, 0]))[0]
        for i in range(nh):
            if np.isnan(R[i, 0]): R[i] = R[ok[np.abs(ok - i).argmin()]]
        R0 = R.copy()
        for _ in range(sm[0]): R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4; R = np.maximum(R, R0 - .004) if konvex else R
        for _ in range(sm[1]): R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4; R = np.maximum(R, R0 - .004) if konvex else R
        s.R = R
    def r(s, th, h):
        nh, nt = s.R.shape; y = np.clip((np.asarray(h, float) - s.h0) / (s.h1 - s.h0) * (nh - 1), 0, nh - 1.001); x = (np.asarray(th, float) / TAU % 1) * nt; i, k = y.astype(int), x.astype(int) % nt; a, b = y - i, x - np.floor(x); k2 = (k + 1) % nt; return (s.R[i, k] * (1 - b) + s.R[i, k2] * b) * (1 - a) + (s.R[i + 1, k] * (1 - b) + s.R[i + 1, k2] * b) * a
    def at(s, th, h, off=0.): th = np.asarray(th, float); h = np.asarray(h, float); r = s.r(th, h) + off; return s.c0 + s.ax * h[..., None] + (np.cos(th)[..., None] * s.fr + np.sin(th)[..., None] * s.sd) * np.asarray(r)[..., None]
fn = lambda x: x if callable(x) else (lambda q: np.full(np.shape(q), float(x)))
def deska(O, th0, th1, h0, h1, off, mat, nu=14, nv=10, bind=None, **k):
    """Plát na obalu. th0, th1 smí záviset na v, h0, h1 na u, off na (úhel, výška 0–1)."""
    t0, t1, a0, a1 = fn(th0), fn(th1), fn(h0), fn(h1); of = off if callable(off) else (lambda u, v: np.full(np.shape(u), float(off))); closed = k.get('closed', False)
    def f(u, v): th = t0(v) + (t1(v) - t0(v)) * u; h = a0(u) + (a1(u) - a0(u)) * v; return O.at(th, h, of(u, v))
    p, du, dv = f(np.array(.5), np.array(.5)), f(np.array(.52), np.array(.5)) - f(np.array(.48), np.array(.5)), f(np.array(.5), np.array(.52)) - f(np.array(.5), np.array(.48)); o = O.c0 + O.ax * ((p - O.c0) @ O.ax); flip = np.cross(du, dv) @ (p - o) < 0
    g = (lambda u, v: f(1 - u, v)) if flip else f; rl = k.pop('relief', None)
    if flip and rl: r0 = rl; rl = lambda u, v, e: r0(1 - u, v, e)
    if flip and 'open' in k: q = k['open']; k['open'] = (q[1], q[0], q[2], q[3])
    d = plat(g, nu, nv, mat, relief=rl, **k); d.bind = bind if bind is not None else {'sub': O.bones}; return d
TH = lambda deg: math.radians(deg) if np.ndim(deg) == 0 else np.radians(deg)

class Dilna:
    """Jeden set na jednom těle. Díly v levo se samy zrcadlí vpravo."""
    def __init__(s, T, masky):
        s.T = T; s.M = masky; s.stred = []; s.levo = []; k = s.k = T.k; j = T.j; s.zc = .028
        TR = ['Hips', 'Spine', 'Spine1', 'Spine2', 'LeftShoulder', 'RightShoulder', 'Neck', 'LeftUpLeg', 'RightUpLeg']; s.trup = Obal(T, (0, 0, s.zc), (0, 1, s.zc), TR, T.Y(0) - .06 * k, T.Y(6), sm=(5, 5)); s.krk = Obal(T, (0, 0, .018), (0, 1, .018), ['Neck', 'Head'], j('Neck')[1] - .01, j('Head')[1] + .02, sm=(4, 3))
        A, E, H = j('LeftArm'), j('LeftForeArm'), j('LeftHand'); s.pazeL = np.linalg.norm(E - A); s.predL = np.linalg.norm(H - E); up = V(.45, .9, 0); s.paze = Obal(T, A, E, ['LeftArm'], .02, s.pazeL, up, sm=(4, 4)); s.pred = Obal(T, E, H, ['LeftForeArm'], 0, s.predL + .01, up, sm=(4, 3)); U, L, F = j('LeftUpLeg'), j('LeftLeg'), j('LeftFoot'); s.stehL = np.linalg.norm(L - U); s.lytL = np.linalg.norm(F - L); s.steh = Obal(T, U, L, ['LeftUpLeg'], .08, s.stehL, sm=(4, 4)); s.lyt = Obal(T, L, F, ['LeftLeg', 'LeftFoot'], -.02, s.lytL + .01, sm=(4, 4)); s.kol = Obal(T, L + (U - L) * .3, L + (F - L) * .3, ['LeftLeg', 'LeftUpLeg'], 0, s.stehL * .6, sm=(5, 4)); s.lok = Obal(T, E + (A - E) * .35, E + (H - E) * .35, ['LeftArm', 'LeftForeArm'], 0, np.linalg.norm((A - E) * .35) + np.linalg.norm((H - E) * .35), (-.3, 0, -1), sm=(5, 4))
        m = T.kosti(['LeftFoot', 'LeftToeBase']); q = T.P[m]; s.pata, s.spic = q[:, 2].min(), q[:, 2].max(); tx = T.P[m & (T.P[:, 2] > s.spic - .05 * k)][:, 0].mean(); hx = T.P[m & (T.P[:, 2] < s.pata + .05 * k)][:, 0].mean(); s.nohL = s.spic - s.pata; s.noha = Obal(T, (hx, .040 * k, s.pata), (tx, .034 * k, s.spic), ['LeftFoot', 'LeftToeBase'], .012, s.nohL - .012, (0, 1, 0), nt=48, sm=(4, 4), dal=.2, konvex=1)
        hm = T.kosti(['Head', 'Neck']) ; s.vrch = T.P[T.kosti(['Head'])][:, 1].max(); s.oko = T.eyes[:, 1].mean(); s.hz = float((T.P[T.kosti(['Head'])][:, 2].max() - .02 + T.P[T.kosti(['Head'])][:, 2].min()) / 2); s.hlava = Obal(T, (0, 0, s.hz), (0, 1, s.hz), ['Head', 'Neck'], j('Neck')[1], s.vrch - .004, sm=(4, 3), dal=.3); s.brada = s.oko - .115 * k
        h = T.hands[0]; s.hr = norm(-np.array(h['n'])); M1 = j('LeftHandMiddle1'); s.ruka = Obal(T, H, M1 + (M1 - H) * .1, ['LeftHand*'], .0, np.linalg.norm(M1 - H) * 1.05, s.hr, sm=(4, 3), dal=.12); s.rukaL = np.linalg.norm(M1 - H); s.suk = None
    def S(s, *d): s.stred += [x for q in d for x in (q if isinstance(q, list) else [q])]; return s
    def L(s, *d): s.levo += [x for q in d for x in (q if isinstance(q, list) else [q])]; return s
    # ---------- oděv šitý přímo na tělo
    def slupka(s, jm, maska, off, mat, hlad=5, levo=False, osa_=None):
        """Oděv z ploch těla. Výběr ploch se určí na muži a na ženě se použije stejný."""
        T = s.T
        if jm not in s.M: s.M[jm] = np.nonzero(maska(T)[T.low].all(1))[0]
        q = T.low[s.M[jm]]; ids, inv = np.unique(q, return_inverse=True); q = inv.reshape(-1, 4); P = T.P[ids] + T.N[ids] * off; n = len(ids); E = np.unique(np.sort(np.concatenate([q[:, [0, 1]], q[:, [1, 2]], q[:, [2, 3]], q[:, [3, 0]]]), 1), axis=0, return_counts=True); E, cnt = E; kr = np.zeros(n, bool); kr[E[cnt == 1].ravel()] = True; val = np.maximum(np.bincount(E.ravel(), minlength=n), 1)[:, None]
        for _ in range(hlad): A = np.zeros_like(P); np.add.at(A, E[:, 0], P[E[:, 1]]); np.add.at(A, E[:, 1], P[E[:, 0]]); P = np.where(kr[:, None], P, lerp(P, A / val, .55)); dd = ((P - T.P[ids]) * T.N[ids]).sum(1); P = P + T.N[ids] * np.maximum(off * .7 - dd, 0)[:, None]
        e = np.where(kr, 0., 9.); l = np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1)
        for _ in range(12): np.minimum.at(e, E[:, 0], e[E[:, 1]] + l); np.minimum.at(e, E[:, 1], e[E[:, 0]] + l)
        O = osa_ or s.trup; w = P - O.c0; h = w @ O.ax; par = np.stack([np.arctan2(w @ O.sd, w @ O.fr) * np.median(O.R), h], 1); d = Dil(P, q.tolist(), mat, e, par, {'pres': ids}); d.telo = ids[~kr]; (s.L if levo else s.S)(d); return s
    def zaklad(s, kosile, kalhoty, rukavice, rukavy=1., vystrih=5.55):
        T = s.T; y = T.P[:, 1]
        if kosile: s.slupka('kosile', lambda T: (T.kosti(['Spine', 'Spine1', 'Spine2', 'LeftShoulder', 'RightShoulder', 'LeftArm', 'RightArm', 'Hips', 'Neck'] + (['LeftForeArm', 'RightForeArm'] if rukavy >= 1 else []))) & (T.P[:, 1] > T.Y(1.2)) & ((T.P[:, 1] < T.Y(vystrih)) | (np.abs(T.P[:, 0]) > .095)) & ((np.abs(T.P[:, 0]) < .5) | (rukavy < 1)), .0055, kosile, 7)
        if kalhoty: s.slupka('kalhoty', lambda T: T.kosti(['Hips', 'Spine', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg']) & (T.P[:, 1] < T.Y(1.75)) & (T.P[:, 1] > .13), .0060, kalhoty, 7)
        if rukavice: s.slupka('rukavice', lambda T: T.kosti(['LeftHand*']) | (T.kosti(['LeftForeArm']) & (((T.P - T.j('LeftForeArm')) @ norm(T.j('LeftHand') - T.j('LeftForeArm'))) > np.linalg.norm(T.j('LeftHand') - T.j('LeftForeArm')) * .62)), .0022, rukavice, 2, True, s.ruka)
        return s
    def boty(s, mat, podr, vyska=.55, lem=.012, tl=.010, spicka=None):
        k = s.k; O = s.noha; L = s.nohL
        def zao(v): return np.clip(1 - np.abs(v * 2 - 1)**np.where(v < .5, 7, 4.2), .0, 1)**.5
        def f(off, yl): return lambda u, v: (lambda P: np.stack([P[..., 0], np.maximum(P[..., 1], yl), P[..., 2]], -1))(O.c0 + O.ax * ((-.012 + v * (L + .026)))[..., None] + (np.cos(u * TAU)[..., None] * O.fr + np.sin(u * TAU)[..., None] * O.sd) * ((s._nart(u * TAU, np.clip(v * L, .012, L - .012)) + off) * zao(v) + .0004)[..., None])
        g = f(tl, .012); s.L(s._ven(plat(g, 26, 22, mat, closed=True, open=(0, 0, 0, 0), vyska=0, kulata=0), O)); b = plat(lambda u, v: (lambda P: np.stack([P[..., 0], .0005 + .019 * v, P[..., 2]], -1))(s._podr(u, tl + .0045)), 40, 2, podr, closed=True, open=(0, 0, 1, 1), lem=.002, vyska=0, tl=.03); s.L(s._ven(b, O))
        s.L(deska(s.lyt, 0, TAU, s.lytL * (1 - vyska), s.lytL + .012, lambda u, v: .012 + .006 * (1 - v)**2, mat, 26, 12, closed=True, open=(0, 0, 1, 0), lem=lem, vyska=.0015)); return s
    def _nart(s, a, x):
        """Poloměr boty: do stran podle chodidla, nahoru hladký nárt, který plynule přejde do holeně."""
        O, k, t = s.noha, s.k, np.clip(x / s.nohL, 0, 1); w = (O.r(np.full(np.shape(a), TAU / 4), x) + O.r(np.full(np.shape(a), -TAU / 4), x)) / 2; h = curve([(0, .070), (.14, .098), (.30, .104), (.48, .070), (.70, .042), (.88, .030), (1, .024)], t) * k; c, q = np.cos(a), np.sin(a); e = 1 / np.sqrt((c / h)**2 + (q / np.maximum(w, .02))**2); return np.where(c > 0, e, O.r(a, x) * (1 - ss(0, .5, -c)) * 1. + ss(0, .5, -c) * O.r(a, x))
    def _podr(s, u, off):
        """Obrys podrážky při pohledu shora."""
        if not hasattr(s, 'obrys'):
            m = s.T.kosti(['LeftFoot', 'LeftToeBase']) & (s.T.P[:, 1] < .05 * s.k); q = s.T.P[m][:, [0, 2]]; c = q.mean(0); a = np.arange(72) / 72 * TAU; D = np.stack([np.sin(a), np.cos(a)], 1); h = (q @ D.T).max(0); R = np.array([min((h[i] - c @ D[i]) / max(D[i] @ D[k_], 1e-3) for i in range(72) if D[i] @ D[k_] > .15) for k_ in range(72)]); s.obrys = (c, R)
        c, R = s.obrys; a = (u % 1) * TAU; r = np.interp((u % 1) * 72, np.arange(73), np.append(R, R[0])) + off; return np.stack([c[0] + np.sin(a) * r, 0 * r, c[1] + np.cos(a) * r], -1)
    def _ven(s, d, O):
        f = np.array([q[:3] for q in d.f]); n = np.cross(d.v[f[:, 1]] - d.v[f[:, 0]], d.v[f[:, 2]] - d.v[f[:, 0]]); c = d.v[f[:, 0]]; o = O.c0 + np.outer((c - O.c0) @ O.ax, O.ax); d.bind = {'sub': O.bones}; return d.flip() if (n * (c - o)).sum() < 0 else d
    def na(s, O, th, h, off, dily, k=1., otoc=0., bind=None):
        """Přilepí ozdobu (osa z míří ven) na povrch obalu."""
        p = O.at(np.array(float(th)), np.array(float(h)), off); e = 4e-3; a = O.at(np.array(th + .03), np.array(float(h)), off) - O.at(np.array(th - .03), np.array(float(h)), off); b = O.at(np.array(float(th)), np.array(h + e), off) - O.at(np.array(float(th)), np.array(h - e), off); z = norm(np.cross(a, b)); o = O.c0 + O.ax * ((p - O.c0) @ O.ax); z = z if z @ (p - o) > 0 else -z; y = norm(O.ax - z * (O.ax @ z)); y = y if y[1] >= 0 or abs(O.ax[1]) < .3 else -y; x = np.cross(y, z); r = []
        for d in dily: d = d.copy(); d.scale(k); d.turn((0, 0, 1), otoc) if otoc else 0; d.frame(p, x, y, z); d.bind = bind or {'sub': O.bones}; r.append(d)
        return r
    def nyty(s, O, l, off, mat, r=.0045, bind=None): return [x for th, h in l for x in s.na(O, th, h, off, [nyt(r, mat).turn((1, 0, 0), math.pi / 2)], bind=bind)]
    # ---------- kovové a kožené díly
    def hrud(s, mat, off=.020, kyl=.010, dole=2.1, vystrih=.055, sir=104, zada=True, sval=.0, nv=18):
        T = s.T; yA = T.Y(5); yd = T.Y(dole); k = s.k
        def horni(u): a = np.abs(u * 2 - 1); return yA + .062 * k - vystrih * k * np.exp(-(a / .28)**2) * 1.0 - (.155 * k) * ss(.52, .90, a)
        def dolni(u): return yd + .016 * np.cos((u * 2 - 1) * 2.2) * -1 + .012
        of = lambda u, v: off + .017 * ss(.50, .95, v) * ss(.20, .75, np.abs(u * 2 - 1)) + kyl * np.exp(-((u - .5) / .035)**2) * ss(.05, .3, v) * ss(1., .7, v) + sval * np.exp(-((np.abs(u - .5) - .19) / .12)**2) * ss(.35, .7, v) * ss(1, .8, v)
        s.S(deska(s.trup, TH(-sir), TH(sir), dolni, horni, of, mat, 34, nv, lem=.013, vyska=.0032, tl=.006))
        if zada: s.S(deska(s.trup, TH(180 - 84), TH(180 + 84), lambda u: dolni(u), lambda u: yA + .070 * k - .030 * k * np.exp(-((u * 2 - 1) / .3)**2) - .165 * k * ss(.52, .92, np.abs(u * 2 - 1)), lambda u, v: off * .85 - .004 + .016 * ss(.5, .95, v), mat, 28, 14, lem=.013, vyska=.0032, tl=.006))
        return s
    def lamely(s, mat, n=3, od=1.15, do=2.25, off=.016, lem=.007):
        for i in range(n): a = s.T.Y(od + (do - od) * i / n); b = s.T.Y(od + (do - od) * (i + 1.45) / n); s.S(deska(s.trup, 0, TAU, a, b, lambda u, v, i=i: off + .0045 * (1 - v) + .0012 * (n - i), mat, 44, 3, closed=True, lem=lem, vyska=.002, tl=.004))
        return s
    def limec(s, mat, vys=.055, off=.012, roz=.012, lem=.008, mez=0., nv=6):
        k = s.k; y0 = s.T.j('Neck')[1] - .035 * k; f = lambda u, v: off + .030 * (1 - v)**2 + roz * v**2
        s.S(deska(s.krk, TH(mez), TAU - TH(mez), y0, lambda u: y0 + vys * k * (1 - .25 * np.cos(u * TAU)), f, mat, 30, nv, closed=mez == 0, lem=lem, vyska=.002, tl=.004, bind={'tuh': {'Spine2': .55, 'Neck': .45}})); return s
    def opasek(s, mat, t=1.35, sir=.055, off=.030, lem=.006): y = s.T.Y(t); s.pasY = y; s.pasO = off; s.S(deska(s.trup, 0, TAU, y - sir / 2, y + sir / 2, off, mat, 48, 4, closed=True, lem=lem, vyska=.0018, tl=.006)); return s
    def narameniste(s, mat, R=.098, vrstev=3, lem=.010, vys=.003, nahoru=.0, rozsah=112, delka=.50, spic=0., kyl=.0, sklon=0., mat2=None, strih=None):
        """Nárameník: miska přes rameno a pod ní překryté pláty po nadloktí."""
        T, k = s.T, s.k; A = T.j('LeftArm'); D = s.paze.ax; fr, sd = s.paze.fr, s.paze.sd; c = A + D * .012 * k + V(0, .006, 0); R = R * k; b = {'tuh': {'LeftArm': .42, 'LeftShoulder': .58}}; rz = TH(rozsah)
        def misa(u, v):
            th = (u * 2 - 1) * rz * (1 - .12 * v); ps = lerp(TH(158), TH(74), v); q = np.cos(th)[..., None] * fr + np.sin(th)[..., None] * sd; r = R * (1 + nahoru * ss(.35, .0, v) * np.cos(th * .8) + spic * np.exp(-(th / .22)**2) * v + kyl * np.exp(-(th / .10)**2)); return c + (q * np.sin(ps)[..., None] * np.array([1.02]) + D * np.cos(ps)[..., None]) * r[..., None]
        flip = np.cross(misa(np.array(.52), np.array(.5)) - misa(np.array(.48), np.array(.5)), misa(np.array(.5), np.array(.52)) - misa(np.array(.5), np.array(.48))) @ (misa(np.array(.5), np.array(.5)) - c) < 0; g = (lambda u, v: misa(1 - u, v)) if flip else misa; s.L(plat(g, 26, 14, mat, lem=lem, vyska=vys, tl=.006, bind=b)); s.ramC, s.ramR, s.misa = c, R, misa
        for i in range(vrstev):
            h0 = .010 + R * .22 + i * delka * s.pazeL / max(vrstev, 1) * .8; h1 = h0 + delka * s.pazeL / max(vrstev, 1) * 1.15; w = rz * (.98 - .05 * i); of = lambda u, v, i=i: .020 * k + R * .16 * (1 - i / (vrstev + .5)) * (1 - .4 * v) + .004 * v + (spic * R * .5 * np.exp(-((u - .5) / .09)**2) * v)
            dol = (lambda u, h1=h1: h1 + strih(u)) if strih else h1; s.L(deska(s.paze, -w, w, h0, dol, of, (mat2 or mat), 22, 5, lem=lem * .8, vyska=vys * .8, tl=.005, bind={'sub': ['LeftArm'], 'mix': {'LeftArm': .8, 'LeftShoulder': .2}}))
        return s
    def narloket(s, mat, r=.0, lem=.007, spicka=.02): L = s.lok.h1; s.L(deska(s.lok, TH(-98), TH(98), L * .22, L * .80, lambda u, v: .016 + .012 * np.sin(v * math.pi) + spicka * np.exp(-((u - .5) / .13)**2 - ((v - .5) / .2)**2), mat, 16, 10, lem=lem, vyska=.002, tl=.004, bind={'sub': ['LeftForeArm'], 'mix': {'LeftForeArm': .55, 'LeftArm': .45}})); return s
    def natepnik(s, mat, a=.16, b=.97, off=.015, lem=.009, kyl=.005, roz=.012, cel=True, **k): L = s.predL; s.L(deska(s.pred, 0 if cel else TH(-130), TAU if cel else TH(130), L * a, L * b, lambda u, v: off + roz * (1 - v)**2 + (kyl * np.exp(-((u if not cel else ((u + .5) % 1)) - .5)**2 / .0016)), mat, 26, 10, closed=cel, lem=lem, vyska=.0024, tl=.004, **k)); return s
    def rukavicka(s, mat, lem=.005):
        L = s.rukaL; s.L(deska(s.ruka, TH(-72), TH(72), -.004, L * .98, lambda u, v: .0085 + .003 * np.sin(v * 3.1), mat, 12, 7, lem=lem, vyska=.0014, tl=.003, bind={'tuh': {'LeftHand': 1.}})); T = s.T
        for p in ('Index', 'Middle', 'Ring', 'Pinky', 'Thumb'):
            J = [T.j(f'LeftHand{p}{i}') for i in (1, 2, 3)] + [T.tip[T.at[f'LeftHand{p}3']]]
            for i in range(3):
                a, b = J[i], J[i + 1]; ax = norm(b - a); n = norm(s.hr - ax * (s.hr @ ax)); q = np.cross(ax, n); r = (.0125 if p == 'Thumb' else .0112) * s.k * (1 - .07 * i); f = lambda u, v, a=a, b=b, n=n, q=q, r=r: a + (b - a) * (v * 1.05 - .06)[..., None] + (np.cos((u * 2 - 1) * 1.5)[..., None] * n + np.sin((u * 2 - 1) * 1.5)[..., None] * q) * (r + .0012 * (1 - v))[..., None]; c = np.cross(f(np.array(.6), np.array(.5)) - f(np.array(.4), np.array(.5)), b - a) @ n; s.L(plat(f if c > 0 else (lambda u, v, f=f: f(1 - u, v)), 6, 3, mat, lem=.0022, vyska=.0006, kulata=.0006, tl=.0015, bind={'tuh': {f'LeftHand{p}{i + 1}': 1.}}))
        return s
    def stehno(s, mat, a=.16, b=.80, rozsah=118, off=.018, lem=.010, kyl=.005): L = s.stehL; s.L(deska(s.steh, TH(-rozsah * .62), TH(rozsah), lambda u: L * (a + .10 * (1 - u)**2), L * b, lambda u, v: off + kyl * np.exp(-((u - .38) / .035)**2), mat, 20, 12, lem=lem, vyska=.0028, tl=.005)); return s
    def koleno(s, mat, lem=.008, spicka=.018): L = s.kol.h1; s.L(deska(s.kol, TH(-88), TH(88), L * .24, L * .80, lambda u, v: .018 + .010 * np.sin(v * 3.14) + spicka * np.exp(-((u - .5) / .12)**2 - ((v - .48) / .2)**2), mat, 16, 12, lem=lem, vyska=.0024, tl=.005, bind={'sub': ['LeftLeg', 'LeftUpLeg'], 'mix': {'LeftLeg': .6, 'LeftUpLeg': .4}})); return s
    def holen(s, mat, a=.10, b=.95, off=.021, lem=.010, kyl=.007, cel=False): L = s.lytL; w = 180 if cel else 128; s.L(deska(s.lyt, 0 if cel else TH(-w), TAU if cel else TH(w), lambda u: L * a - .020 * np.exp(-((u - .5) / .16)**2) * (not cel), L * b, lambda u, v: off + .004 * (1 - v) + (0 if cel else kyl * np.exp(-((u - .5) / .03)**2)), mat, 24, 14, closed=cel, lem=lem, vyska=.0028, tl=.005)); return s
    def strevic(s, mat, n=4, lem=.006):
        for i in range(n):
            L = s.nohL; a, b = .22 + i * .70 / n, .22 + (i + 1.35) * .70 / n; s.L(deska(s.noha, TH(-96), TH(96), L * a, L * min(b, .965), lambda u, v, i=i, a=a, b=b: s._nart((u * 2 - 1) * TH(96), L * (a + (min(b, .965) - a) * v)) - s.noha.r((u * 2 - 1) * TH(96), L * (a + (min(b, .965) - a) * v)) + .0155 + .0035 * (1 - v), mat, 16, 3, lem=lem, vyska=.0016, tl=.004))
        O, L = s.noha, s.nohL
        def spice(u, v): x = L * (.72 + .30 * v); a = (u * 2 - 1) * TH(112); P = O.c0 + O.ax * (x + .004)[..., None] + (np.cos(a)[..., None] * O.fr + np.sin(a)[..., None] * O.sd) * ((s._nart(a, np.clip(x, .012, L - .012)) + .0165) * np.clip(1 - np.clip((x / L - .74) / .285, 0, 1)**3.2, 0, 1)**.5 + .0006)[..., None]; return np.stack([P[..., 0], np.maximum(P[..., 1], .008), P[..., 2]], -1)
        s.L(s._ven(plat(spice, 20, 12, mat, open=(1, 1, 1, 0), lem=lem, vyska=.0016, tl=.004), O)); return s
    # ---------- látka kolem hlavy a ramen
    def plast(s, mat, r1=.26, cip=.0, lem=.014, off=.016, vlny=.0, nv=12, bind=None, predni=0., r0=.056):
        """Límec přes ramena: výšku určí tělo pod ním."""
        T, k = s.T, s.k; B = T.strom(['Spine1', 'Spine2', 'LeftShoulder', 'RightShoulder', 'LeftArm', 'RightArm', 'Neck', 'Spine']); NT, NS = 72, 20; Hh = np.zeros((NT, NS)); yN = T.j('Neck')[1]; rr = lambda a, t: (r0 + (r1 - r0) * t) * k * (1 - .44 * np.cos(a)**2 * ss(0, .6, t)) ; X = np.zeros((NT, NS, 3))
        for i in range(NT):
            a = i / NT * TAU
            for j in range(NS):
                t = j / (NS - 1); r = float(rr(np.array(a), np.array(t))); x, z = math.sin(a) * r, .010 + math.cos(a) * r; l = B.ray_cast((x, yN + .25, z), (0, -1, 0), .9)[0]; Hh[i, j] = l[1] if l is not None else np.nan; X[i, j] = (x, 0, z)
        for i in range(NT):
            m = ~np.isnan(Hh[i]); Hh[i] = np.interp(np.arange(NS), np.arange(NS)[m], Hh[i][m]); Hh[i] = np.minimum.accumulate(np.minimum(Hh[i], yN + .03 * k)); Hh[i] = np.maximum(Hh[i], Hh[i][0] - .30 * k)
        for _ in range(10): Hh = (np.roll(Hh, 1, 0) + 2 * Hh + np.roll(Hh, -1, 0)) / 4; Hh[:, 1:-1] = (Hh[:, :-2] + 2 * Hh[:, 1:-1] + Hh[:, 2:]) / 4
        def f(u, v):
            a = u * TAU; t = v * (1 + cip * np.maximum(0, np.cos(a))**6 + cip * .8 * np.maximum(0, -np.cos(a))**6); t = t * (1 + vlny * np.sin(a * 8)); tt = np.clip(t, 0, 1.); i = (a / TAU % 1) * NT; i0 = i.astype(int) % NT; w = i - np.floor(i); i1 = (i0 + 1) % NT; j = np.clip(tt * (NS - 1), 0, NS - 1.001); j0 = j.astype(int); q = j - j0; g = lambda A: (A[i0, j0] * (1 - w) + A[i1, j0] * w) * (1 - q) + (A[i0, j0 + 1] * (1 - w) + A[i1, j0 + 1] * w) * q; r = rr(a, t); y = g(Hh) - np.maximum(t - 1, 0) * (r1 - r0) * k * 1.9; return np.stack([np.sin(a) * r, y + off + .006 * np.sin(a * 11 + 1) * t, .010 + np.cos(a) * r + np.cos(a) * off * .9], -1)
        d = plat(f, 60, nv, mat, closed=True, open=(0, 0, 0, 1), lem=lem, vyska=.0016, tl=.004); n = np.cross(d.v[d.f[0][1]] - d.v[d.f[0][0]], d.v[d.f[0][2]] - d.v[d.f[0][0]]); ok = np.array([np.cross(d.v[q[1]] - d.v[q[0]], d.v[q[2]] - d.v[q[0]])[1] for q in d.f[:300]]).sum()
        if ok < 0: d = plat(lambda u, v: f(1 - u, v), 60, nv, mat, closed=True, open=(0, 0, 0, 1), lem=lem, vyska=.0016, tl=.004)
        d.bind = {'sub': ['Spine1', 'Spine2', 'LeftShoulder', 'RightShoulder', 'LeftArm', 'RightArm', 'Neck'], 'hlad': 24}; s.S(d); return s
    def kapuce(s, mat, otvor=62, off=.026, zad=.05, lem=.012, dolu=0.):
        k = s.k; O = s.hlava; y0 = s.T.j('Neck')[1] - .045 * k; y1 = s.vrch + .018 * k
        def f(u, v):
            g = TH(otvor) * (1 - .28 * ss(.55, 1., v)) * (1 + .1 * np.sin(v * 3.1)) * (1 - ss(.80, .96, v)) + .002; th = g + (TAU - 2 * g) * u; h = y0 + (y1 - y0) * v; top = ss(.70, 1.0, v); r = O.r(th, np.minimum(h, s.vrch - .012)) + off * k * (1.05 - .1 * np.cos(th)) + .062 * k * (1 - ss(0, .26, v)); r = r * np.sqrt(np.clip(1 - (np.clip((v - .66) / .36, 0, 1))**2.6, 0.001, 1)); back = -np.cos(th); p = O.c0 + np.stack([np.sin(th) * r, h + .012 * k * top * 0, np.cos(th) * r], -1); p[..., 2] -= zad * k * ss(.45, .95, v) * (.35 + .65 * np.maximum(back, 0)); p[..., 1] += .012 * k * ss(.6, .9, v) * np.maximum(np.cos(th), 0); return p
        q = lambda a, b: f(np.array(a), np.array(b)); c = np.cross(q(.52, .4) - q(.48, .4), q(.5, .42) - q(.5, .38)) @ (q(.5, .4) - V(0, q(.5, .4)[1], s.hz)); g = f if c > 0 else (lambda u, v: f(1 - u, v)); s.S(plat(g, 44, 26, mat, open=(1, 1, 0, 0), lem=lem, vyska=.0016, tl=.006, bind={'sub': ['Head', 'Neck'], 'kapuce': (y0, s.brada)})); return s
    def celenka(s, mat, y=.030, sir=.022, off=.006, lem=.004, spic=.0, bind={'tuh': {'Head': 1.}}): h = s.oko + y * s.k; s.S(deska(s.hlava, 0, TAU, lambda u: h - sir / 2 - spic * .4 * np.exp(-((np.minimum(u, 1 - u)) / .03)**2), lambda u: h + sir / 2 + spic * np.exp(-((np.minimum(u, 1 - u)) / .035)**2), off, mat, 48, 3, closed=True, lem=lem, vyska=.0012, tl=.003, bind=bind)); s.cY = h; return s
    def prilba(s, mat, mat2, otvor=38, tvar=.016, hreben=.0, lem=.009, nos=True):
        k = s.k; O = s.hlava; H = {'tuh': {'Head': 1.}}; yo = s.oko + .032 * k; y1 = s.vrch + .012 * k; yd = s.brada - .012 * k
        def kupole(u, v): th = u * TAU; h = yo + (y1 - yo) * np.sin(v * math.pi / 2); r = (O.r(th, np.minimum(h, s.vrch - .03)) + tvar * k) ; q = np.clip((h - (yo + (y1 - yo) * .18)) / ((y1 - yo) * .82), 0, 1); r = r * np.sqrt(np.clip(1 - q**2.3, 0.0004, 1)); p = O.c0 + np.stack([np.sin(th) * r, h + hreben * np.exp(-(np.sin(th) / .09)**2) * ss(0, .3, v) * ss(1.02, .8, v), np.cos(th) * r], -1); return p
        s.S(s._o(kupole, 52, 16, mat, H, closed=True, open=(0, 0, 1, 0), lem=lem, vyska=.003, tl=.005))
        def lice(u, v): g = TH(otvor) * (1 - .62 * ss(.75, .25, v) * 1.) * (1 + .15 * ss(.85, 1, v)); th = g + (TAU - 2 * g) * u; h = yd + (yo + .004 - yd) * v; back = ss(.3, .45, u) * ss(.7, .55, u); h = h - .030 * k * back * (1 - v); r = O.r(th, np.maximum(h, s.brada - .02)) + tvar * k * (.95) + .010 * k * (1 - v) * back + .010 * k * np.exp(-((np.minimum(u, 1 - u)) / .05)**2) * (1 - v); return O.c0 + np.stack([np.sin(th) * r, h, np.cos(th) * r], -1)
        s.S(s._o(lice, 50, 16, mat, H, lem=lem, vyska=.003, tl=.005))
        if nos: z = lambda y: float(O.r(np.array(0.), np.array(y))) + tvar * k; P = np.array([[0, yo + .022 * k, s.hz + z(yo + .01) + .001], [0, yo, s.hz + z(yo) + .003], [0, s.oko - .006 * k, s.hz + z(s.oko) + .012 * k], [0, s.oko - .046 * k, s.hz + z(s.oko) + .022 * k]]); d = tah(curve(list(zip([0, .3, .7, 1], P)), np.linspace(0, 1, 12)), [[1, 0], [.5, .7], [0, 1], [-.5, .7], [-1, 0], [0, -.5]], mat2, np.stack([np.linspace(.013, .0085, 12) * k, np.full(12, .004)], -1), up=(1, 0, 0)); d.bind = H; s.S(d)
        s.helY, s.helD = yo, tvar * k; return s
    def _o(s, f, nu, nv, mat, bind, **k):
        q = lambda a, b: f(np.array(a), np.array(b)); p = q(.5, .4); c = np.cross(q(.52, .4) - q(.48, .4), q(.5, .42) - q(.5, .38)) @ (p - V(0, p[1], s.hz)); return plat(f if c > 0 else (lambda u, v: f(1 - u, v)), nu, nv, mat, bind=bind, **k)
    def hl(s, *d):
        for x in d:
            for q in (x if isinstance(x, list) else [x]): q.bind = {'tuh': {'Head': 1.}}; s.S(q)
        return s
    def rukav(s, mat, zvon=.05, lem=.014, od=.0, do=.98, vrasky=.004, nadl=True):
        if nadl: s.L(deska(s.paze, 0, TAU, .03, s.pazeL * 1.02, lambda u, v: .012 + vrasky * np.sin(v * 26 + np.sin(u * TAU) * 1.5) * .7 + .006 * v, mat, 26, 16, closed=True, open=(0, 0, 0, 0), lem=.002, vyska=0))
        Lk = s.lok.h1; s.L(deska(s.lok, 0, TAU, Lk * .06, Lk * .94, lambda u, v: .0165 + .004 * np.sin(v * math.pi) + vrasky * .7 * np.sin(v * 15 + np.sin(u * TAU) * 1.5), mat, 26, 14, closed=True, open=(0, 0, 0, 0), lem=.002, vyska=0, bind={'sub': ['LeftForeArm', 'LeftArm']}))
        L = s.predL; w = zvon * s.k; D = s.pred; dolu = norm(V(0, -1, 0) - D.ax * (V(0, -1, 0) @ D.ax)); af = math.atan2(dolu @ D.sd, dolu @ D.fr)
        s.L(deska(D, 0, TAU, -.004, lambda u: L * do + w * .9 * np.maximum(0, np.cos(u * TAU - af))**2, lambda u, v: .018 + vrasky * np.sin(v * 22 + np.sin(u * TAU) * 2) * (1 - v) + w * (.25 + .9 * np.maximum(0, np.cos(u * TAU - af))**1.5) * v**2, mat, 30, 18, closed=True, open=(0, 0, 0, 1), lem=lem, vyska=.0015, tl=.006, bind={'sub': ['LeftForeArm'], 'mix': None})); return s
    # ---------- sukně a pásy látky, které ve hře vlají
    def sukne(s, dolu=.10, roz=.10, t0=1.30):
        T, k = s.T, s.k; y0 = T.Y(t0); y1 = dolu * k; th = np.arange(NC) / NC * TAU; U, F = T.j('LeftUpLeg'), T.j('LeftFoot')
        def bod(a, t):
            a = np.asarray(a, float); t = np.asarray(t, float); y = y0 + (y1 - y0) * t; r0 = s.trup.r(a, np.maximum(y, T.Y(.35))) + .022; f = np.clip((y0 - y) / (y0 - .1 * k), 0, 1); rx = U[0] + .085 * k + (F[0] - U[0] + .02) * f + roz * k * f**1.2; rz = .135 * k + .04 * k * f + roz * k * f**1.2; e = 1 / np.sqrt((np.sin(a) / rx)**2 + (np.cos(a) / rz)**2); q = ss(0, .42, f); r = np.maximum(r0 * (1 - q) + e * q, r0 * (1 - ss(.3, .6, f))); return np.stack([np.sin(a) * r, y, s.zc + np.cos(a) * r], -1)
        s.suk = dict(bod=bod, sit=np.stack([bod(th, np.full(NC, j / (NR - 1))) for j in range(NR)])); return s
    def pruh(s, mat, a0, a1, t0=.0, t1=1., off=.0, zahyby=0, hl_=.012, lem=.014, nu=18, nv=22, dol=None, closed=False, relief=None, vyska=.0016, tl=.004):
        """Pás nebo celá sukně; a0, a1 ve stupních (mohou záviset na v)."""
        bod = s.suk['bod']; A, B = fn(a0), fn(a1); dl = dol or (lambda u: 0 * u); par = lambda u, v: (np.radians(A(v) + (B(v) - A(v)) * u), t0 + (t1 + dl(u) - t0) * v)
        def f(u, v): a, t = par(u, v); p = bod(a, t); n = np.stack([np.sin(a), 0 * a, np.cos(a)], -1); z = hl_ * s.k * np.sin(a * zahyby + 1.3 * np.sin(a * 3)) * ss(.02, .5, t) if zahyby else 0 * a; return p + n * (off + z + .0005)[..., None]
        q = lambda a, b: f(np.array(a), np.array(b)); c = np.cross(q(.52, .4) - q(.48, .4), q(.5, .42) - q(.5, .38)) @ (q(.5, .4) * V(1, 0, 1) - V(0, 0, s.zc)); fl = c < 0; d = plat((lambda u, v: f(1 - u, v)) if fl else f, nu, nv, mat, closed=closed, open=(0, 0, 0, 1) if closed else (1, 1, 0, 1), lem=lem, vyska=vyska, tl=tl, relief=relief); w = d.v - V(0, 0, s.zc); y0, y1 = s.suk['sit'][0, 0, 1], s.suk['sit'][-1, 0, 1]; d.bind = {'suk': np.stack([np.arctan2(w[:, 0], w[:, 2]) / TAU % 1, np.clip((d.v[:, 1] - y0) / (y1 - y0), 0, 1)], 1)}; s.S(d); return s
    def visi(s, d):
        """Ozdoba zavěšená na sukni."""
        y0, y1 = s.suk['sit'][0, 0, 1], s.suk['sit'][-1, 0, 1]; c = d.v.mean(0) - V(0, 0, s.zc); d.bind = {'suk': np.tile([[math.atan2(c[0], c[2]) / TAU % 1, np.clip((c[1] - y0) / (y1 - y0), 0, 1)]], (len(d.v), 1))}; return d
    def srst(s, body, smery, n, l, mat, tl=.006, sem=1, bind=None):
        """Kožešina z jednotlivých chomáčů; body a smery jsou funkce parametru 0–1 a náhody."""
        g = np.random.default_rng(sem); o = []
        for i in range(n):
            t = (i + g.uniform()) / n; p = body(t, g); q = norm(smery(t, g) + g.normal(0, .28, 3)); L = l * g.uniform(.7, 1.25); w = tl * g.uniform(.7, 1.2); d = tah(np.stack([p, p + q * L * .45 + V(0, -L * .06, 0), p + q * L * .8 + V(0, -L * .22, 0), p + q * L + V(0, -L * .42, 0)]), [[1, 0], [-.5, .8], [-.5, -.8]], mat, np.array([w, w * .9, w * .5, .0004]), caps=False); d.bind = bind; o.append(d)
        return o
    def prezka(s, th, h, O, off, kov, dr=None, r=.030, bind=None):
        q = [soustruh(hladky([(-.003, r), (.002, r * 1.02), (.0055, r * .93), (.005, r * .78), (.008, r * .62), (.0095, r * .3), (.0095, 0)], 4), kov, 32).turn((1, 0, 0), math.pi / 2)]
        if dr: q.append(drahokam(r * .42, r * .36, dr, 10).turn((1, 0, 0), math.pi / 2).move(0, 0, .009))
        return s.na(O, th, h, off, q, bind=bind)
    def vak(s, mat, kov, th, w=.05, h=.06, d=.026):
        f = lambda u, v: np.stack([(u - .5) * w * (1 + .1 * np.sin(v * 3.1)), (v - .5) * h, d * (np.sin(np.clip(u, .0, 1) * math.pi)**.4) * (np.sin(np.clip(v * .93 + .05, 0, 1) * math.pi)**.35)], -1); kl = lambda u, v: np.stack([(u - .5) * w * 1.08, h * (.53 - .55 * v) + .008 * np.cos((u - .5) * 5) * v * -1, d * (np.sin(np.clip(u, .0, 1) * math.pi)**.4) * .6 + d * .5 * np.sin(np.clip(v + .12, 0, 1) * 2.4)], -1); g = lambda u, v: kl(u, 1 - v); return s.na(s.trup, th, s.pasY - .030, s.pasO + .004, [plat(f, 10, 9, mat, lem=.004, vyska=0, tl=.006), plat(g, 10, 7, mat, lem=.005, vyska=.0008, tl=.003), nyt(.005, kov).turn((1, 0, 0), math.pi / 2).move(0, -h * .03, d * 1.12)], bind={'tuh': {'Hips': 1.}})

# ---------- materiály setů
OC = dict(druh='kov', barva=(.52, .53, .55), barva2=(.3, .3, .31), drs=.28, dulky=.2, vlny=.5); ZL = dict(druh='kov', barva=(.72, .44, .13), barva2=(.32, .16, .045), drs=.3, vlny=.4, dulky=.2); ST = dict(druh='kov', barva=(.62, .64, .68), barva2=(.28, .30, .35), drs=.28, vlny=.4, dulky=.2); BR = dict(druh='kov', barva=(.34, .19, .085), barva2=(.1, .07, .045), drs=.42); MO = dict(druh='kov', barva=(.50, .31, .12), barva2=(.16, .12, .06), drs=.38, dulky=.3); TS = dict(druh='kov', barva=(.30, .28, .34), barva2=(.10, .07, .12), drs=.3, vlny=.5, dulky=.3)
def materialy():
    zbrane.materialy(); M = material; L = lambda c, c2, **k: dict(druh='latka', barva=c, barva2=c2, **k); K = lambda c, c2, **k: dict(druh='kuze', barva=c, barva2=c2, **k)
    M('V.plat', 'kov', (.105, .103, .10), barva2=(.05, .035, .025), drs=.40, lem=(.011, BR, 'klikaty')); M('V.krouz', 'krouzky', (.17, .165, .16), drs=.42); M('V.kuze', 'kuze', (.040, .024, .016), barva2=(.016, .010, .008), drs=.45, steh=.010); M('V.ruda', 'kuze', (.15, .018, .012), barva2=(.055, .008, .006), drs=.42, lem=(.009, BR, 'klikaty'), steh=.0125); M('V.srst', 'srst', (.12, .075, .045), barva2=(.035, .022, .015)); M('V.trn', 'kov', (.20, .195, .19), barva2=(.06, .05, .04), drs=.34)
    M('P.plat', 'kov', OC['barva'], barva2=OC['barva2'], drs=.24, dulky=.15, vlny=.5, lem=(.013, ZL, 'uponky')); M('P.krouz', 'krouzky', (.42, .42, .43), drs=.32); M('P.modra', 'latka', (.014, .045, .22), barva2=(.008, .022, .12), drs=.5, lem=(.017, ZL | dict(druh='kov'), 'uponky')); M('P.bila', 'latka', (.56, .52, .44), barva2=(.36, .31, .24), drs=.5, lem=(.010, ZL, 'uponky')); M('P.kuze', 'kuze', (.022, .034, .085), barva2=(.01, .015, .04), drs=.42, steh=.01)
    for p, a, b, t, orn, c in (('M', (.014, .038, .17), (.007, .016, .075), ST, 'uponky', (.06, .17, .42)), ('C', (.022, .014, .016), (.055, .006, .007), ZL, 'klikaty', (.24, .012, .010)), ('S', (.060, .016, .105), (.022, .008, .045), TS, 'uponky', (.18, .045, .30))): M(p + '.roba', 'latka', a, barva2=b, drs=.46, lem=(.017, t, orn)); M(p + '.spod', 'latka', tuple(v * .55 for v in a), barva2=b, drs=.5); M(p + '.pruh', 'latka', c, barva2=tuple(v * .45 for v in c), drs=.42, lem=(.014, t, orn), sklad=.5); M(p + '.kov', **t, lem=(.007, t | dict(barva=tuple(min(1, v * 1.15) for v in t['barva'])), orn)); M(p + '.kuze', 'kuze', tuple(v * .8 + .008 for v in a), barva2=b, drs=.4, lem=(.006, t, orn), steh=.0095)
    M('L.kuze', 'kuze', (.115, .058, .026), barva2=(.045, .023, .012), drs=.42, steh=.0085, lem=(.0045, K((.055, .028, .014), (.03, .016, .009), drs=.4))); M('L.tmava', 'kuze', (.040, .024, .014), barva2=(.018, .012, .008), drs=.42, steh=.0085); M('L.latka', 'latka', (.030, .060, .024), barva2=(.014, .030, .014), drs=.5, lem=(.012, K((.070, .038, .018), (.03, .017, .01), drs=.4)), steh=.015); M('L.kalhoty', 'latka', (.050, .042, .030), barva2=(.024, .020, .015), drs=.5); M('L.kov', **MO)
    M('D.kuze', 'kuze', (.090, .060, .034), barva2=(.036, .028, .016), drs=.48, steh=.010); M('D.mech', 'latka', (.050, .068, .022), barva2=(.085, .060, .028), drs=.55, lem=(.012, K((.10, .064, .034), (.04, .028, .016), drs=.45), 'listy')); M('D.kalhoty', 'kuze', (.052, .040, .026), barva2=(.024, .020, .013), drs=.5); M('D.srst', 'srst', (.17, .125, .080), barva2=(.055, .040, .028)); M('D.kura', 'kura', (.115, .080, .050), barva2=(.05, .036, .024), drs=.55, mech=.9); M('D.list', 'latka', (.065, .135, .028), barva2=(.17, .12, .028), drs=.35, sklad=.3)

# ---------- sety
def valecnik(s):
    s.zaklad('V.krouz', 'V.kuze', 'V.kuze').boty('V.kuze', 'drevoC', .5); s.lamely('V.plat', 3, 1.25, 2.55, .018).hrud('V.plat', .024, .013, 2.25, .050, sval=.010); k, T = s.k, s.T; s.limec('V.plat', .060, .018, .010); s.opasek('V.ruda', 1.30, .062, .030).S(s.prezka(0, s.pasY, s.trup, .034, 'bronz', 'rubin', .036)); s.S(s.nyty(s.trup, [(TH(a), s.pasY) for a in range(40, 330, 26)], .034, 'bronz', .006))
    s.narameniste('V.plat', .118, 3, .011, .0034, .16, 112, .56, .10, .05); b = {'tuh': {'LeftArm': .42, 'LeftShoulder': .58}}
    for u, v, l in ((.50, .46, .085), (.30, .52, .060), (.70, .52, .060), (.5, .16, .060)):
        p = s.misa(np.array(u), np.array(v)); n = norm(p - s.ramC); d = roh(oblouk(tuple(p - n * .006), tuple(p + n * l * .55 * k + V(0, .006, 0)), tuple(p + n * l * .8 * k + V(0, .030 * k, 0)), 14), .0125 * k, 'V.trn', k=.8); d.bind = b; q = prsten(.0135 * k, .0032, 'bronz', 20, 6); z = n; x = norm(np.cross(V(0, 1, .2), z)); q.frame(p + n * .003, x, z, np.cross(x, z)); q.bind = b; s.L(d, q)
    yN = T.j('Neck')[1]; ob = lambda t, g: (lambda a: np.array([math.sin(a) * .118 * k, yN - .030 * k + .012 * math.cos(a * 2) - .010 * max(0, math.cos(a)) + g.uniform(-.012, .012), .004 + math.cos(a) * .098 * k]))(TH(50) + t * TH(260)); sm = lambda t, g: (lambda a: V(math.sin(a), .42, math.cos(a)))(TH(50) + t * TH(260)); s.S(s.srst(ob, sm, 260, .060 * k, 'V.srst', .0085, 3, {'sub': ['Spine2', 'LeftShoulder', 'RightShoulder']}))
    s.narloket('V.plat', spicka=.030).natepnik('V.plat', .18, .96, .017, kyl=.010, roz=.016).rukavicka('V.plat').stehno('V.plat', .20, .80).koleno('V.plat', spicka=.034).holen('V.plat', .12, .96, cel=True).strevic('V.plat')
    s.sukne(.52, .03, 1.30).pruh('V.ruda', lambda v: -15 + 2 * v, lambda v: 15 - 2 * v, .0, .80, .012, 0, lem=.009, nu=10, dol=lambda u: -.06 * np.abs(u * 2 - 1)); s.pruh('V.ruda', lambda v: 166 + 2 * v, lambda v: 194 - 2 * v, 0, .74, .012, 0, lem=.009, nu=10)
    for a in (24, 52, 80, 108, 136): [s.pruh('V.plat' if a in (24, 80, 136) else 'V.ruda', c - 13, c + 13, .0, .46 if a in (24, 80, 136) else .52, .010 + .004 * (i % 2), 0, lem=.009, nu=7, nv=7, dol=lambda u: .05 * np.cos((u - .5) * 2.4) - .03, vyska=.0026) for i, c in enumerate((a, 360 - a))]
    s.prilba('V.plat', 'V.trn', 40, .017, .018)
    for i in range(5): t = .12 + i * .17; y = s.helY + (s.vrch + .030 * k - s.helY) * math.sin(min(1, t + .12) * math.pi / 2); z = s.hz + .088 * k * math.cos(t * math.pi * 1.05); l = (.050 + .020 * math.sin(t * 3.1)) * k; s.hl(tah(oblouk((0, y - .012, z), (0, y + l * .55, z - l * .40), (0, y + l * .75, z - l * 1.15), 10), [[1, 0], [.3, .6], [0, 1], [-.3, .6], [-1, 0], [0, -1]], 'V.trn', np.stack([np.linspace(.0052, .0006, 10), np.linspace(.0190, .0010, 10) * k], -1), up=(1, 0, 0)))
    for x in (1, -1): s.hl(s.na(s.hlava, x * TH(72), s.helY - .006, s.helD + .004, [nyt(.0095, 'bronz').turn((1, 0, 0), math.pi / 2)]))
def paladin(s):
    s.zaklad('P.krouz', 'P.krouz', 'P.kuze').boty('P.kuze', 'drevoC', .5); k, T = s.k, s.T; s.lamely('P.plat', 2, 1.45, 2.45, .016).hrud('P.plat', .023, .007, 2.15, .040, sval=.008); s.limec('P.plat', .070, .016, .016); y = T.Y(4.35); s.S(s.na(s.trup, 0, y, .032, slunce(.072 * k, 'zlato', 16, .0052) + [drahokam(.0145, .013, 'safir', 12).turn((1, 0, 0), math.pi / 2).move(0, 0, .007)]))
    s.opasek('P.modra', 1.32, .060, .028, .008).S(s.prezka(0, s.pasY, s.trup, .032, 'zlato', 'safir', .034)); s.narameniste('P.plat', .124, 3, .013, .0036, .26, 114, .54, 0, .0); b = {'tuh': {'LeftArm': .42, 'LeftShoulder': .58}}
    p = s.misa(np.array(.5), np.array(.50)); n = norm(p - s.ramC); up = norm(V(-.5, 1, 0) - n * (V(-.5, 1, 0) @ n)); x = np.cross(up, n)
    for d in slunce(.040 * k, 'zlato', 12, .0042): d.frame(p + n * .003, x, up, n); d.bind = b; s.L(d)
    d = drahokam(.0105, .010, 'safir', 10).turn((1, 0, 0), math.pi / 2); d.frame(p + n * .008, x, up, n); d.bind = b; s.L(d)
    s.narloket('P.plat', spicka=.018).natepnik('P.plat', .16, .96, .016, kyl=.004, roz=.020).rukavicka('P.plat').stehno('P.plat', .18, .80, kyl=.003).koleno('P.plat', spicka=.020).holen('P.plat', .11, .96, cel=True).strevic('P.plat'); L = s.kol.h1; s.L(s.na(s.kol, 0, L * .5, .048, [drahokam(.011, .010, 'safir', 10).turn((1, 0, 0), math.pi / 2), prsten(.0125, .0026, 'zlato', 24, 6).turn((1, 0, 0), math.pi / 2)], bind={'tuh': {'LeftLeg': .6, 'LeftUpLeg': .4}}))
    s.sukne(.40, .05, 1.32).pruh('P.modra', lambda v: -17 - 1 * v, lambda v: 17 + 1 * v, 0, .97, .016, 0, lem=.017, nu=14, dol=lambda u: -.10 * np.abs(u * 2 - 1)).pruh('P.modra', lambda v: 161 - 2 * v, lambda v: 199 + 2 * v, 0, .97, .012, 9, .006, lem=.017, nu=16)
    th = 0.; yy = s.suk['sit'][0, 0, 1]; y1 = s.suk['sit'][-1, 0, 1]
    for d in slunce(.046 * k, 'zlato', 12, .0035): q = s.suk['bod'](np.array(0.), np.array(.52)); d.move(0, q[1], q[2] + .021); s.S(s.visi(d))
    for a in (36, 66, 96, 126): [s.pruh('P.plat', c - 15, c + 15, 0, .42 if a < 100 else .36, .010 + .004 * (i % 2), 0, lem=.011, nu=8, nv=8, dol=lambda u: .05 * np.cos((u - .5) * 2.6) - .03, vyska=.003) for i, c in enumerate((a, 360 - a))]
    s.prilba('P.plat', 'zlato', 46, .016, .010); s.hl(s.na(s.hlava, 0, s.helY + .030 * k, s.helD + .002, [drahokam(.012, .010, 'safir', 10).turn((1, 0, 0), math.pi / 2), prsten(.0135, .0028, 'zlato', 24, 6).turn((1, 0, 0), math.pi / 2)]))
    for x in (1, -1):
        for d in pera(5, .150 * k, .0215 * k, 'zlato', .62, .0026): d.turn((0, 1, 0), math.pi / 2); d.turn((1, 0, 0), .55); d.scale(x, 1, 1); d.move(x * .098 * k, s.helY + .002, s.hz + .012); s.hl(d)
def _roba(s, p, **k):
    s.zaklad(p + '.spod', p + '.spod', k.get('rukavice', p + '.kuze'), 1.).boty(p + '.kuze', 'drevoC', .45); T = s.T; s.S(deska(s.trup, 0, TAU, T.Y(1.0), lambda u: T.Y(5.) + .030 * s.k - .15 * s.k * ss(.10, .24, np.minimum(np.abs(u - .25), np.abs(u - .75)) * -1 + .25), lambda u, v: .013 + .010 * ss(.7, 1, v) + .0025 * np.sin(u * TAU * 7 + np.sin(v * 9)) * (1 - v), p + '.roba', 60, 20, closed=True, open=(0, 0, 0, 0), vyska=0, lem=.002)); return s
def mag(s):
    _roba(s, 'M'); k, T = s.k, s.T; s.rukav('M.roba', .085, .017); s.S(deska(s.trup, TH(-19), TH(19), T.Y(1.1), T.Y(5.25), .019, 'M.pruh', 10, 20, lem=.013, vyska=.0016)); s.opasek('M.kuze', 1.75, .075, .024, .006).S(s.prezka(0, s.pasY, s.trup, .027, 'stribro', 'zMag', .036)); s.S(s.na(s.trup, TH(28), s.pasY, .027, [nyt(.010, 'stribro').turn((1, 0, 0), math.pi / 2)]), s.na(s.trup, TH(-28), s.pasY, .027, [nyt(.010, 'stribro').turn((1, 0, 0), math.pi / 2)]))
    s.sukne(.055, .10, 1.62).pruh('M.roba', 0, 360, 0, 1, .0, 15, .016, .019, 96, 24, closed=True).pruh('M.pruh', lambda v: -15 - 3 * v, lambda v: 15 + 3 * v, 0, .95, .020, 0, lem=.014, nu=12, dol=lambda u: -.06 * np.abs(u * 2 - 1)).pruh('M.pruh', lambda v: 62, lambda v: 84, 0, .62, .020, 0, lem=.012, nu=9, dol=lambda u: -.05 * np.abs(u * 2 - 1)).pruh('M.pruh', lambda v: 276, lambda v: 298, 0, .62, .020, 0, lem=.012, nu=9, dol=lambda u: -.05 * np.abs(u * 2 - 1))
    s.plast('M.roba', .235, .32, .017, .022).plast('M.pruh', .165, .30, .013, .034).kapuce('M.roba', 64, .030, .045, .014); s.natepnik('M.kov', .30, .84, .012, .007, kyl=.002, roz=.002); s.L(s.na(s.pred, 0, s.predL * .56, .014, [drahokam(.011, .011, 'zMag', 8).turn((1, 0, 0), math.pi / 2)]))
    y = T.Y(5.05); s.S(s.na(s.trup, 0, y - .012 * k, .050, [d for d in [drahokam(.0165, .014, 'zMag', 8).turn((1, 0, 0), math.pi / 2), prsten(.0195, .0034, 'stribro', 28, 8).turn((1, 0, 0), math.pi / 2)]] + [roh(oblouk((math.cos(a) * .020, math.sin(a) * .020, 0), (math.cos(a) * .032, math.sin(a) * .032, .002), (math.cos(a) * .046, math.sin(a) * .046, 0), 7), .0038, 'stribro') for a in np.arange(6) / 6 * TAU + .52]))
    c, R = s.T.j('LeftArm'), .085 * k
    for i, (a, l, r) in enumerate(((.10, .085, .0125), (-.45, .060, .0095), (.55, .055, .0085))): n = norm(V(.42 + .1 * i, 1, a)); p = c + n * (R * .98); d = krystal(r, l, 'zMag', 6, .5, i); x = norm(np.cross(n, V(0, 0, 1))); d.frame(p, x, n, np.cross(x, n)); d.bind = {'tuh': {'LeftArm': .35, 'LeftShoulder': .65}}; s.L(d)
    d = narameni_kryt(s, 'M.kov', .100, 88, .62); s.L(d)
def narameni_kryt(s, mat, R, rozsah, v1=.7):
    """Malý nárameník pro róby: jen miska."""
    l0 = len(s.levo); s.narameniste(mat, R, 0, .007, .002, .12, rozsah, .3); return []
def carodej(s):
    _roba(s, 'C'); k, T = s.k, s.T; s.rukav('C.roba', .060, .016); s.S(deska(s.trup, TH(-24), TH(24), T.Y(1.1), lambda u: T.Y(4.9) + .02 * np.abs(u * 2 - 1), .019, 'C.pruh', 12, 20, lem=.014, vyska=.0018)); s.opasek('C.kuze', 1.70, .085, .024, .007).S(s.prezka(0, s.pasY, s.trup, .027, 'zlato', 'zOhen', .034))
    for a in (22, 44, 316, 338): s.S(s.na(s.trup, TH(a), s.pasY, .027, [soustruh([(0, .011), (.004, .009), (.016, 0)], 'zlato', 4).turn((1, 0, 0), math.pi / 2)]))
    s.sukne(.050, .10, 1.58); s.pruh('C.roba', lambda v: 20 + 8 * v, lambda v: 340 - 8 * v, 0, 1, .0, 13, .015, .019, 84, 24).pruh('C.pruh', lambda v: -13 + 2 * v, lambda v: 13 - 2 * v, 0, .88, .006, 0, lem=.013, nu=11, dol=lambda u: -.14 * np.abs(u * 2 - 1))
    for a in (40, 64, 296, 320): s.pruh('C.pruh', lambda v, a=a: a - 8 + 2 * v, lambda v, a=a: a + 8 - 2 * v, 0, .55, .022, 0, lem=.010, nu=7, nv=12, dol=lambda u: -.12 * np.abs(u * 2 - 1))
    s.plast('C.roba', .200, .25, .016, .020)
    O = s.krk; y0 = T.j('Neck')[1] - .02 * k; s.S(deska(O, TH(46), TH(314), y0, lambda u: y0 + k * (.070 + .085 * np.sin(u * math.pi)**1.5), lambda u, v: .030 + .012 * (1 - v) + k * (.055 * v**1.4) * (.5 + .7 * np.sin(u * math.pi)), 'C.roba', 34, 12, lem=.014, vyska=.002, tl=.006, bind={'tuh': {'Spine2': .8, 'Neck': .2}}))
    s.narameniste('C.kov', .104, 2, .008, .0024, .22, 92, .30, .22, .03); b = {'tuh': {'LeftArm': .42, 'LeftShoulder': .58}}
    for u, v, l in ((.5, .40, .100), (.33, .42, .066), (.67, .42, .066)): p = s.misa(np.array(u), np.array(v)); n = norm(p - s.ramC); d = roh(oblouk(tuple(p - n * .004), tuple(p + n * l * .5 * k + V(.004, .014, 0)), tuple(p + n * l * .62 * k + V(-.016, .062 * k, 0)), 14), .0100 * k, 'cerny', vroub=.06); d.bind = b; s.L(d)
    p = s.misa(np.array(.5), np.array(.72)); n = norm(p - s.ramC); d = koule(.0125, 'zOhen', 16, 10); d.move(*(p + n * .006)); d.bind = b; s.L(d); s.natepnik('C.kov', .28, .86, .012, .007, kyl=.004, roz=.006)
    s.celenka('C.kov', .052, .020, .008, .003, .016)
    for i, a in enumerate((0, 26, -26, 52, -52, 80, -80)): l = (.085 - .010 * ((i + 1) // 2)) * k; q = s.hlava.at(np.array(TH(a)), np.array(s.cY + .006), .009); o = norm(V(math.sin(TH(a)), 0, math.cos(TH(a)))); s.hl(tah(oblouk(tuple(q), tuple(q + V(0, l * .55, 0) + o * .012), tuple(q + V(0, l, 0) - o * .002), 10), [[1, 0], [.4, .6], [0, 1], [-.4, .6], [-1, 0], [0, -.6]], 'zlato', np.stack([np.linspace(.0085, .0005, 10) * k, np.linspace(.0034, .0005, 10)], -1), up=tuple(np.cross(V(0, 1, 0), o))))
    s.hl(s.na(s.hlava, 0, s.cY + .004, .013, [drahokam(.0088, .009, 'zOhen', 8).turn((1, 0, 0), math.pi / 2)]))
def vyvolavac(s):
    _roba(s, 'S'); k, T = s.k, s.T; s.rukav('S.roba', .110, .017); s.S(deska(s.trup, TH(-15), TH(15), T.Y(1.1), T.Y(5.2), .019, 'S.pruh', 9, 20, lem=.012, vyska=.0016)); s.opasek('S.kuze', 1.55, .060, .026, .006); y = s.pasY; s.S(s.na(s.trup, 0, y, .032, [d.turn((1, 0, 0), math.pi / 2) for R in (.038, .025) for d in obruc(R, .0026, .0034, n=40)] + [krystal(.0085, .024, 'zFial', 6, .5, 1).move(0, -.004, .004)]))
    s.sukne(.055, .09, 1.45).pruh('S.roba', 0, 360, 0, 1, .0, 11, .019, .019, 96, 24, closed=True).pruh('S.pruh', lambda v: -11 - 5 * v, lambda v: 11 + 5 * v, 0, .93, .022, 0, lem=.013, nu=11, dol=lambda u: -.10 * np.abs(u * 2 - 1))
    for a in (38, 322): s.pruh('S.pruh', lambda v, a=a: a - 9, lambda v, a=a: a + 9, 0, .44, .022, 0, lem=.011, nu=8, nv=10, dol=lambda u: -.14 * np.abs(u * 2 - 1))
    for a, l in ((58, .10), (70, .15), (302, .12), (290, .07)):
        p = s.trup.at(np.array(TH(a)), np.array(y - .030), .040)
        for d in retizek(tuple(p), l * k, 'temneS', .0068, int(l / .0085)): s.S(s.visi(d))
    s.plast('S.roba', .270, .42, .018, .020, nv=14).plast('S.pruh', .150, .55, .012, .034); s.kapuce('S.roba', 58, .032, .075, .014); h = s.oko + .046 * k; s.celenka('S.kov', .050, .013, .010, .0022, .010); s.hl(s.na(s.hlava, 0, h - .004, .016, [drahokam(.0078, .008, 'zFial', 8).turn((1, 0, 0), math.pi / 2)]))
    c = T.j('LeftArm'); b = {'tuh': {'LeftArm': .35, 'LeftShoulder': .65}}; n = norm(V(.55, 1, .0)); q = c + n * .098 * k
    for R, o, u in ((.060, (0, 0, 1), -.45), (.044, (1, 0, .2), .8)):
        for d in obruc(R * k, .0026, .0052, n=48): d.turn(o, u).move(*(q + n * .012)); d.bind = b; s.L(d)
    for t, y in ((0, 1), (math.pi, 1)): d = krystal(.0145, .036, 'zFial', 8, .55, 3).turn((1, 0, 0), t).move(*(q + n * .016)); d.bind = b; s.L(d)
    s.narameniste('S.kov', .092, 0, .007, .002, .05, 84, .3); s.natepnik('S.kov', .40, .80, .012, .006, kyl=.0, roz=.003)
def lucistrelec(s):
    s.zaklad('L.latka', 'L.kalhoty', 'L.tmava').boty('L.kuze', 'drevoC', .80, .010); k, T = s.k, s.T; s.hrud('L.kuze', .015, .003, 1.55, .075, 112, sval=.003, nv=20); s.S(deska(s.trup, TH(-7), TH(7), T.Y(1.7), T.Y(4.9), .019, 'L.tmava', 5, 20, lem=.004, vyska=.0006, tl=.003)); s.S(s.nyty(s.trup, [(TH(x * 9.5), T.Y(t)) for t in np.linspace(2., 4.6, 7) for x in (1, -1)], .018, 'L.kov', .0042))
    yy = lambda u: T.Y(1.75) + (T.Y(4.95) - T.Y(1.75)) * u; P = np.array([s.trup.at(np.array(TH(a)), np.array(y), .026) for a, y in zip(np.linspace(-52, 40, 26), np.linspace(T.Y(5.) + .045 * k, T.Y(1.7), 26))]); N = norm(P * V(1, 0, 1) - V(0, 0, s.zc)); d = tah(P, [[1, 0], [.9, .8], [-.9, .8], [-1, 0], [-.9, -.8], [.9, -.8]], 'L.tmava', np.tile([[.019 * k, .0032]], (26, 1)), up=tuple(np.cross(norm(P[1] - P[0]), N[0]))); d.bind = {'sub': s.trup.bones}; s.S(d); s.S(s.na(s.trup, TH(-8), (T.Y(5.) + T.Y(1.7)) / 2, .030, [soustruh(hladky([(0, .021), (.004, .021), (.007, .018), (.005, .012), (.008, .007), (.009, 0)], 3), 'L.kov', 24).turn((1, 0, 0), math.pi / 2)]))
    s.opasek('L.tmava', 1.38, .050, .026, .005).S(s.prezka(TH(4), s.pasY, s.trup, .029, 'L.kov', None, .026)); [s.S(s.vak('L.kuze', 'L.kov', TH(a), w, h)) for a, w, h in ((62, .052, .062), (292, .060, .070), (228, .05, .06))]
    s.narameniste('L.kuze', .100, 3, .009, .0016, .03, 104, .46); s.L(s.nyty(s.paze, [(TH(x), s.pazeL * .22) for x in (-70, 0, 70)], .045, 'L.kov', .005, {'sub': ['LeftArm'], 'mix': {'LeftArm': .8, 'LeftShoulder': .2}}))
    s.natepnik('L.kuze', .22, .95, .012, .008, kyl=0, roz=.005)
    for t in (.34, .55, .76): s.L(deska(s.pred, 0, TAU, s.predL * t - .007, s.predL * t + .007, .019 + .003 * (1 - t), 'L.tmava', 24, 2, closed=True, lem=.002, vyska=.0006, tl=.004), s.na(s.pred, TH(170), s.predL * t, .024, [prsten(.0075, .0018, 'L.kov', 14, 6).turn((1, 0, 0), math.pi / 2)]))
    for t in (.34, .62): s.L(deska(s.lyt, 0, TAU, s.lytL * t - .009, s.lytL * t + .009, .024 - .008 * t, 'L.tmava', 24, 2, closed=True, lem=.002, vyska=.0006, tl=.006), s.na(s.lyt, TH(70), s.lytL * t, .030 - .008 * t, [prsten(.0090, .0022, 'L.kov', 14, 6).turn((1, 0, 0), math.pi / 2)]))
    s.koleno('L.kuze', .006, .004).stehno('L.kuze', .30, .74, 96, .013, .007, 0)
    s.sukne(.50, .05, 1.38).pruh('L.latka', lambda v: 24 + 4 * v, lambda v: 172 - 6 * v, 0, 1, .004, 9, .009, .012, 30, 16).pruh('L.latka', lambda v: 188 + 6 * v, lambda v: 336 - 4 * v, 0, 1, .004, 9, .009, .012, 30, 16)
    for a in (34, 62, 298, 326): s.pruh('L.kuze', a - 13, a + 13, 0, .46, .016 + .003 * (a in (62, 298)), 0, lem=.006, nu=7, nv=9, dol=lambda u: .05 * np.cos((u - .5) * 2.6) - .04, vyska=.0012)
    s.plast('L.latka', .215, .22, .012, .018).kapuce('L.latka', 66, .026, .040, .012); s.S(s.na(s.trup, 0, T.Y(5.) + .006, .058, [listek((0, -.016, 0), (0, 1, .1), (0, 0, 1), .040, .012, 'L.kov'), listek((0, -.014, 0), (.7, .7, .1), (0, 0, 1), .032, .010, 'L.kov'), listek((0, -.014, 0), (-.7, .7, .1), (0, 0, 1), .032, .010, 'L.kov')]))
def druid(s):
    s.zaklad('D.kuze', 'D.kalhoty', 'D.kuze', .5).boty('D.kuze', 'kura', .62, .010); k, T = s.k, s.T; s.hrud('D.mech', .014, .0, 1.5, .085, 108, sval=.0, nv=20); g = np.random.default_rng(7)
    for i in range(6): y = T.Y(2.0 + i * .46); [s.S(x) for x in s.na(s.trup, 0, y, .021, [tah(oblouk((-.024, .008 * q, 0), (0, -.004 * q, .006), (.024, -.008 * q, 0), 8), kruh(6), 'kuzeS', .0022) for q in (1, -1)])]
    s.opasek('D.kuze', 1.38, .056, .028, .006); s.S(s.na(s.trup, 0, s.pasY, .034, [soustruh(hladky([(-.003, .030), (.005, .030), (.008, .024), (.004, .019)], 3), 'D.kura', 20).turn((1, 0, 0), math.pi / 2), drahokam(.015, .014, 'zJan', 9).turn((1, 0, 0), math.pi / 2)], bind={'tuh': {'Hips': 1.}})); [s.S(s.vak('D.kuze', 'kost', TH(a), .052, .062)) for a in (64, 300)]
    s.narameniste('D.kura', .102, 0, .006, .002, .06, 100, .3); b = {'tuh': {'LeftArm': .42, 'LeftShoulder': .58}}
    for r in range(3):
        for i in range(8): u = .08 + (i + .5 * (r % 2)) * .84 / 7.5; v = .96 - r * .26; p = s.misa(np.array(min(u, .95)), np.array(v)); n = norm(p - s.ramC); d = listek(p + n * .006, s.paze.ax * .9 + n * .30, n, (.072 - .006 * r) * k, .0185 * k, 'D.list'); d.bind = b; s.L(d)
    yN = T.j('Neck')[1]; rng = (TH(28), TH(304)); ob = lambda t, q: (lambda a: np.array([math.sin(a) * .135 * k * (1 + q.uniform(-.12, .12)), yN - .046 * k - .020 * abs(math.sin(a)) + q.uniform(-.014, .014), .004 + math.cos(a) * .105 * k]))(rng[0] + t * rng[1]); sm = lambda t, q: (lambda a: V(math.sin(a), .25, math.cos(a)))(rng[0] + t * rng[1]); s.S(s.srst(ob, sm, 320, .062 * k, 'D.srst', .009, 5, {'sub': ['Spine2', 'LeftShoulder', 'RightShoulder']}))
    L = s.predL
    for i in range(7): t = .20 + i * .105; s.L(deska(s.pred, 0, TAU, lambda u, t=t: L * t + .010 * np.sin(u * TAU), lambda u, t=t: L * t + .026 + .010 * np.sin(u * TAU), .0095 + .002 * (i % 2), 'D.kuze', 22, 2, closed=True, lem=.002, vyska=.0005, tl=.003))
    ob2 = lambda t, q: s.lyt.at(np.array(t * TAU), np.array(s.lytL * .40 + q.uniform(-.012, .012)), .018); sm2 = lambda t, q: norm(ob2(t, q) - (s.lyt.c0 + s.lyt.ax * s.lytL * .4)) + V(0, -.5, 0); s.L(s.srst(ob2, sm2, 110, .050 * k, 'D.srst', .0085, 8, {'sub': ['LeftLeg']})); s.koleno('D.kura', .005, .008)
    s.sukne(.42, .06, 1.38)
    for r, (n, t1, of) in enumerate(((11, .98, .004), (11, .66, .014))):
        for i in range(n): a = (i + .5 * r) * 360 / n + g.uniform(-3, 3); w = 19.5 - 3 * r; s.pruh(('D.mech', 'D.kuze')[(i + r) % 2], lambda v, a=a, w=w: a - w * (1 - .35 * v), lambda v, a=a, w=w: a + w * (1 - .35 * v), 0, t1 + g.uniform(-.08, .02), of + .003 * (i % 2), 0, lem=.010, nu=7, nv=14, dol=lambda u: -.16 * np.abs(u * 2 - 1)**1.5, vyska=.001)
    for i in range(14): a = TH(i * 360 / 14 + 8); p = s.trup.at(np.array(a), np.array(s.pasY - .018), .046); d = listek(p, V(math.sin(a) * .35, -1, math.cos(a) * .35), V(math.sin(a), .3, math.cos(a)), .075 * k, .019 * k, 'D.list'); s.S(s.visi(d))
    s.celenka('D.kura', .052, .024, .008, .003, .006); s.hl(s.na(s.hlava, 0, s.cY, .016, [drahokam(.0100, .010, 'zJan', 9).turn((1, 0, 0), math.pi / 2)]))
    for x in (1, -1):
        p = s.hlava.at(np.array(TH(56)), np.array(s.cY + .004), .006) * V(x, 1, 1); e = lambda *q: p + V(x * q[0], q[1], q[2]) * k; hl_ = oblouk([tuple(p), tuple(e(.050, .055, -.010)), tuple(e(.105, .120, -.040)), tuple(e(.120, .205, -.030)), tuple(e(.095, .285, .010))], 0, 0, 30); s.hl(roh(hl_, .0125 * k, 'kost', .0016, vroub=.05))
        for i, v, l in ((8, V(.25, .75, .75), .075), (14, V(.95, .55, .35), .085), (20, V(-.55, .9, .35), .070), (24, V(.75, .8, -.1), .055)): q = hl_[i]; w = norm(v * V(x, 1, 1)); s.hl(roh(oblouk(tuple(q), tuple(q + w * l * .5 * k + V(x * .006, 0, 0)), tuple(q + w * l * k + V(0, .018, 0)), 12), .0075 * k, 'kost', .0012))
        for a in (30, 44, 74, 92, 112): q = s.hlava.at(np.array(TH(a)), np.array(s.cY), .012) * V(x, 1, 1); s.hl(listek(q, V(x * math.sin(TH(a)) * .8, .45, math.cos(TH(a)) * .8 - .6), V(x * math.sin(TH(a)), .4, math.cos(TH(a))), .044 * k, .0115 * k, 'D.list'))

SETY = {f.__name__: f for f in (valecnik, paladin, mag, carodej, vyvolavac, lucistrelec, druid)}
VLASY = dict(valecnik=0, paladin=0, mag=0, carodej=1, vyvolavac=0, lucistrelec=0, druid=1)   # jestli jsou pod pokrývkou hlavy vidět vlasy
def postav(T, jm, masky): s = Dilna(T, masky); SETY[jm](s); s.stred = [ven(q, True) for q in s.stred]; s.levo = [ven(q, True) for q in s.levo]; skryj(s, masky); return s
def skryj(s, masky):
    """Kalhoty a košile schované pod pláty se vyhodí, jinak při pokrčení nohy prolezou ven. Rozhoduje muž, žena převezme stejný výběr."""
    vse = s.stred + s.levo; sl = [q for q in vse if hasattr(q, 'telo')]
    if 'skryte' not in masky:
        v, f, n = [], [], 0
        for q in [x for x in s.stred + s.levo + [x.mirror() for x in s.levo] if not hasattr(x, 'telo') and len(x.v) > 60 and not (x.bind and x.bind.get('suk') is not None) and x.mat[0].split('.')[-1] in ('plat', 'kuze', 'mech', 'kura', 'roba', 'ruda', 'tmava')]: v.append(q.v); f += [tuple(i + n for i in x) for x in q.f]; n += len(q.v)
        B = BVHTree.FromPolygons(np.concatenate(v).tolist(), f); masky['skryte'] = []
        for d in sl:
            N = s.T.N[d.bind['pres']]; c = np.array([B.ray_cast(tuple(p - m * .002), tuple(m), .05)[0] is not None for p, m in zip(d.v, N)]); q = np.array(d.f)
            for _ in range(2): bad = ~c[q].all(1); c[np.unique(q[bad])] = False
            masky['skryte'].append(c[q].all(1))
    for d, z in zip(sl, masky['skryte']): d.f = [x for x, h in zip(d.f, z) if not h]; d.mat = [x for x, h in zip(d.mat, z) if not h]
def vahy(T, dily):
    """Kosti a body těla, na kterých díl drží: (J, W, trojice bodů, jejich váhy, poloha v sukni)."""
    JJ, WW, BI, BW, SU = [], [], [], [], []
    for d in dily:
        b = d.bind or {}; n = len(d.v); su = b.get('suk'); SU.append(np.full((n, 2), -1.) if su is None else su); bones = b.get('sub'); K = T.kd(bones); m = 24 if b.get('hlad') else 8; J = np.zeros((n, 4), 'u1'); W = np.zeros((n, 4), 'u1'); I = np.zeros((n, 3), int); Q = np.zeros((n, 3)); pr = b.get('pres'); tu = b.get('tuh')
        for i, p in enumerate(d.v):
            near = K.find_n(p, m); dd = np.array([q[2] for q in near]); ix = [q[1] for q in near]; I[i] = ix[:3]; w = 1 / (dd[:3] + .004); Q[i] = w / w.sum(); a = {}
            if su is not None: a = {T.at['Hips']: 1.}
            elif tu: a = {T.at[k]: v for k, v in tu.items()}
            elif pr is not None: a = {int(j): float(v) for j, v in zip(T.J[pr[i]], T.W[pr[i]]) if v}; I[i] = [pr[i]] * 3
            else:
                w = 1 / (dd + (.05 if b.get('hlad') else .012))
                for q, x in zip(ix, w):
                    for j, v in zip(T.J[q], T.W[q]):
                        if v: a[int(j)] = a.get(int(j), 0) + x * v
                if b.get('mix'): t = sum(a.values()); a = {j: v / t * .35 for j, v in a.items()}; [a.__setitem__(T.at[k], a.get(T.at[k], 0) + v * .65) for k, v in b['mix'].items()]
                if b.get('kapuce'): y0, y1 = b['kapuce']; h = float(ss(y0, y1 + .02, p[1])); a = {T.at['Head']: h, T.at['Neck']: (1 - h) * .5, T.at['Spine2']: (1 - h) * .5}
            l = sorted(a.items(), key=lambda q: -q[1])[:4]; t = sum(v for _, v in l)
            for c, (j, v) in enumerate(l): J[i, c] = j; W[i, c] = round(v / t * 255)
        JJ.append(J); WW.append(W); BI.append(I); BW.append(Q); SU[-1] = np.asarray(SU[-1])
    return [np.concatenate(q) for q in (JJ, WW, BI, BW, SU)]
def zakryte(T, dily):
    """Které body těla zbroj zakrývá, aby neprosvítaly."""
    v, f, n = [], [], 0; ob = np.zeros(len(T.P), bool)
    for d in dily:
        if d.bind and d.bind.get('suk') is not None: continue
        for q in ([d] if not hasattr(d, 'telo') else []): v.append(q.v); f += [tuple(i + n for i in x) for x in q.f]; n += len(q.v)
    B = BVHTree.FromPolygons(np.concatenate(v).tolist(), f)
    for i in range(len(T.P)):
        if T.kosti_hlava[i]: continue
        p = T.P[i] - T.N[i] * .004; h = B.ray_cast(tuple(p), tuple(T.N[i]), .055)[0]; ob[i] = h is not None
    return ob
def sousedi(T, ob, kol=1):
    for _ in range(kol): bad = ~ob[T.tri].all(1); ob = ob.copy(); ob[np.unique(T.tri[bad])] = False
    return ob
def telo_mesh(T, M):
    d = Dil(T.P, T.tri.tolist(), 'telo'); return d
if __name__ == '__main__':
    import time; t0 = time.time(); root, co, *jm = sys.argv[sys.argv.index('--') + 1:]; sexy = [q for q in jm if q in ('m', 'z')]; jm = [q for q in jm if q not in ('m', 'z')] or list(SETY); out = os.path.join(root, 'vybava'); os.makedirs(out, exist_ok=True); TM = Telo(root, 'm'); TZ = Telo(root, 'z')
    for T in (TM, TZ): T.kosti_hlava = T.kosti(['Head'])
    if co in ('nahled', 'ukazka'):
        sc = scena(vz=40); materialy(); material('telo', 'kuze', (.45, .27, .19), barva2=(.40, .23, .16), drs=.35); X0 = 0.
        for j in jm:
            mk = {}; Dilna_m = postav(TM, j, mk)
            for T in [dict(m=TM, z=TZ)[q] for q in (sexy or ['m'])]:
                s = Dilna_m if T is TM else postav(T, j, mk); d = s.stred + s.levo + [q.mirror() for q in s.levo]
                for a, rz in enumerate((.45, math.pi - .5) if co == 'nahled' else (0.,)): o, _ = slouc(d + [telo_mesh(T, None)], f'{j}-{T.sex}{a}'); o.rotation_euler = (0, 0, rz); o.location = (X0, 0, 0); X0 += .98 if co == 'nahled' else 1.15
                print(j, T.sex, 'ploch', sum(len(q.f) for q in d), round(time.time() - t0, 1), 's', flush=True)
        if co == 'ukazka': [setattr(o.location, 'x', o.location.x - X0 / 2) for o in sc.collection.objects]; import ukazka; ukazka.uloz(root)
        else: svetla(sc, ((X0 - .98) / 2, 0, .95), 3.4, 1.3); W = max(900, min(1900, int(430 * X0 / .98))); snimek(sc, os.path.join(root, 'blender', f'nahled-zbroje.jpg'), ((X0 - .98) / 2, -9, 1.35), ((X0 - .98) / 2, 0, .95), W, int(W * 2.05 / X0) if X0 > 2 else 1000, 2.05, vz=40)
    else:
        LP = np.arange(256); [LP.__setitem__(TM.at[n], TM.at[n.replace('Left', 'R@').replace('Right', 'Left').replace('R@', 'Right')]) for n in TM.names]
        for j in jm:
            scena(vz=20); materialy(); mk = {}; S = {'m': postav(TM, j, mk), 'z': postav(TZ, j, mk)}; A = S['m']; d = A.stred + A.levo; o, own = slouc(d, j); rozbal(o, .0016); 
            # pásy a sukně se ve hře hýbou, proto se při zapékání odsunou stranou a nevrhnou stín na nohy ani na sebe
            pos = np.concatenate([q.v + (V(0, -3. - 2.2 * (i % 9), 3. * (i // 9)) if q.bind and q.bind.get('suk') is not None else 0) for i, q in enumerate(d)]); o.data.vertices.foreach_set('co', bl(pos).astype(np.float32).ravel()); o.data.update()
            L = zapec(o, 2048, os.path.join(out, 'set_' + j)); kontrola(o, L['o'], own, d); levo = np.concatenate([np.full(len(q.v), i >= len(A.stred)) for i, q in enumerate(d)])
            me = o.data; extra = {'vlasy': VLASY[j], 'nc': NC, 'nr': NR, 'sit': {}}; pv = {}; zk = np.ones(len(TM.P), bool)
            for x, T in (('m', TM), ('z', TZ)):
                B = S[x]; dx = B.stred + B.levo; V_ = np.concatenate([q.v for q in dx]); assert len(V_) == len(levo), (j, len(V_), len(levo)); Jx, Wx, I, Q, Su = vahy(T, dx); extra['sit'][x] = np.round(B.suk['sit'], 5).tolist(); ob = zakryte(T, dx + [q.mirror() for q in B.levo])
                for q in dx:
                    if hasattr(q, 'telo'): ob[q.telo] = True
                f = [p for q in range(0)]; zk &= ob; co = np.empty(len(V_) * 3, np.float32); me.vertices.foreach_set('co', bl(V_).astype(np.float32).ravel()); me.update(); cn = np.zeros((len(V_), 3)); li = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', li); nn = np.array([c.vector[:] for c in me.corner_normals]); pv[x] = dict(p=V_, J=Jx, W=Wx, I=I, Q=Q, S=Su, nn=np.stack([nn[:, 0], nn[:, 2], -nn[:, 1]], 1))
            me.vertices.foreach_set('co', bl(pv['m']['p']).astype(np.float32).ravel()); me.update(); zk = sousedi(TM, zk, 1)
            per = {'lv': levo.astype('u1')}
            for x in 'mz':
                q = pv[x]; per['p' + x] = np.round(np.concatenate([q['p'], 0 * q['p'][:, :1]], 1) * 12000).astype('<i2'); nn = q['nn']; per['n' + x] = (lambda nn: lambda src, first: np.round(np.concatenate([nn[first], 0 * nn[first][:, :1]], 1) * 127).astype('i1'))(nn)
            q = pv['m']; per['j'] = q['J']; per['w'] = q['W']; per['b'] = np.concatenate([q['I'], 0 * q['I'][:, :1]], 1).astype('<u2'); w = np.round(q['Q'] * 255); w[:, 0] = 255 - w[:, 1] - w[:, 2]; per['q'] = np.concatenate([w, 0 * w[:, :1]], 1).astype('u1'); per['p'] = per['n'] = None
            per['s'] = np.round(np.clip(pv['m']['S'], -1, 1) * 32767).astype('<i2'); extra['zrcadlo'] = [int(v) for v in LP[:56]]; extra['zakryto'] = base64.b64encode(np.packbits(zk, bitorder='little').tobytes()).decode(); vyvez(o, os.path.join(out, 'set_' + j), extra, per); print(j, 'zakryto', int(zk.sum()), 'z', len(zk), round(time.time() - t0, 1), 's', flush=True)
