# Dílna na výbavu: tvary, materiály, zapečení textur a vývoz pro hru.
# Souřadnice jsou stejné jako ve hře: x vlevo od postavy, y nahoru, z dopředu. Míry jsou v metrech.
import bpy, json, base64, os, math, struct
import numpy as np
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
TAU = math.tau
bl = lambda a: np.stack([a[..., 0], -a[..., 2], a[..., 1]], -1)
norm = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
V = lambda *a: np.array(a, float)
lerp = lambda a, b, t: a + (b - a) * t
def ss(a, b, v): t = np.clip((np.asarray(v, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def curve(pts, t):
    """Hladká křivka přes body (t, hodnota); hodnota může být číslo i vektor."""
    T = np.array([p[0] for p in pts], float); Y = np.array([np.atleast_1d(p[1]) for p in pts], float); t = np.asarray(t, float); n = len(T); d = np.diff(Y, axis=0) / np.diff(T)[:, None]; m = np.zeros_like(Y)
    for i in range(n):
        if i == 0: m[i] = d[0]
        elif i == n - 1: m[i] = d[-1]
        else: s = d[i - 1] * d[i]; m[i] = np.where(s > 0, 2 * s / np.where(np.abs(d[i - 1] + d[i]) < 1e-12, 1, d[i - 1] + d[i]), 0)
    f = np.clip(t, T[0], T[-1]); i = np.clip(np.searchsorted(T, f, 'right') - 1, 0, n - 2); h = T[i + 1] - T[i]; u = ((f - T[i]) / h)[..., None]; h = h[..., None]
    o = (2 * u**3 - 3 * u**2 + 1) * Y[i] + (u**3 - 2 * u**2 + u) * h * m[i] + (-2 * u**3 + 3 * u**2) * Y[i + 1] + (u**3 - u**2) * h * m[i + 1]
    return o[..., 0] if Y.shape[1] == 1 else o

# ---------- díly
class Dil:
    """Síť s vlastnostmi bodů: edge = vzdálenost od okraje, par = rozměr na ploše (pro šití a vzory)."""
    def __init__(s, v, f, mat, edge=None, par=None, bind=None):
        s.v = np.asarray(v, float).reshape(-1, 3); s.f = [tuple(int(i) for i in q) for q in f]; s.mat = mat if isinstance(mat, list) else [mat] * len(s.f); n = len(s.v)
        s.edge = np.full(n, 1.) if edge is None else np.asarray(edge, float).ravel(); s.par = np.zeros((n, 2)) if par is None else np.asarray(par, float).reshape(-1, 2); s.bind = bind; s.flat = False
        if len(s.edge) != n or len(s.par) != n: raise Exception(f'{mat}: bodu {n}, okraju {len(s.edge)}, rozmeru {len(s.par)}')
    def copy(s): d = Dil(s.v.copy(), s.f, list(s.mat), s.edge.copy(), s.par.copy(), s.bind); d.flat = s.flat; [setattr(d, k, getattr(s, k)) for k in ('slot', 'pohl', 'telo') if hasattr(s, k)]; return d
    def move(s, *p): s.v = s.v + V(*p); return s
    def scale(s, *k): s.v = s.v * (V(*k) if len(k) == 3 else k[0]); return s.flip() if len(k) == 3 and np.prod(k) < 0 else s
    def flip(s): s.f = [q[::-1] for q in s.f]; return s
    def turn(s, axis, a): s.v = s.v @ rot(axis, a).T; return s
    def frame(s, o, x, y, z): s.v = np.asarray(o) + s.v[:, :1] * x + s.v[:, 1:2] * y + s.v[:, 2:] * z; return s if np.dot(np.cross(x, y), z) > 0 else s.flip()
    def mirror(s):
        d = s.copy(); d.v[:, 0] *= -1; d.flip()
        if d.bind: d.bind = {**d.bind, 'mir': True}
        return d
    def paint(s, mat): s.mat = [mat] * len(s.f); return s
def ven(d, jen_uzavrene=False):
    """Otočí plochy dílu ven, kdyby vyšly naruby. Obrácený díl by se zapekl celý ve stínu."""
    T = [t for q in d.f for t in ([q] if len(q) == 3 else [(q[0], q[1], q[2]), (q[0], q[2], q[3])])]; H = {}
    for t in T:
        for i in range(3): k = (min(t[i], t[(i + 1) % 3]), max(t[i], t[(i + 1) % 3])); H[k] = H.get(k, 0) + 1
    if all(v == 2 for v in H.values()): t = np.array(T); o = d.v - d.v.mean(0); return d.flip() if (o[t[:, 0]] * np.cross(o[t[:, 1]], o[t[:, 2]])).sum() < 0 else d
    if jen_uzavrene: return d
    f = np.array([q[:3] for q in d.f]); a, b, c = d.v[f[:, 0]], d.v[f[:, 1]], d.v[f[:, 2]]; n = np.cross(b - a, c - a); m = a - d.v.mean(0); return d.flip() if (n * m).sum() < -.02 * np.linalg.norm(n, axis=1) @ np.linalg.norm(m, axis=1) else d
def rot(axis, a):
    x, y, z = norm(V(*axis)); c, s = math.cos(a), math.sin(a); k = 1 - c
    return np.array([[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]])
def grid_faces(m, n, cu=False, cv=False, o=0):
    F = []
    for i in range(m if cu else m - 1):
        for j in range(n if cv else n - 1): a, b = i, (i + 1) % m; c, d = j, (j + 1) % n; F.append((o + a * n + c, o + b * n + c, o + b * n + d, o + a * n + d))
    return F

def rows(L, n, open0, open1, lem):
    """Rozložení řad: u otevřeného okraje jsou hustší kvůli lemu. L = délka v metrech."""
    e = np.array([0, .0016, .004, lem * .8, lem, lem + .003]) / max(L, .02); e = e[e < .3]; a = list(e) if open0 else [0.]; b = list(1 - e[::-1]) if open1 else [1.]
    mid = np.linspace(a[-1], b[0], max(2, n))[1:-1]; return np.array(a + list(mid) + b)
def plat(f, nu, nv, mat, open=(1, 1, 1, 1), lem=.011, vyska=.0025, tl=.004, kulata=.0018, closed=False, relief=None, bind=None, vnitrek=None):
    """Plát: f(u, v) vrací body plochy pro u, v z 0..1. Okraje mají vystouplý lem a ohnutou hranu, rub se kreslí oboustranně.
    open = otevřené okraje (u=0, u=1, v=0, v=1); closed = plocha se v u uzavírá; relief(u, v, e) přidá výšku."""
    s = np.linspace(0, 1, 25); g = lambda a, b: np.asarray(f(a, b), float); P = g(*np.meshgrid(s, s, indexing='ij')); Lu = np.median(np.linalg.norm(np.diff(P, axis=0), axis=-1).sum(0)); Lv = np.median(np.linalg.norm(np.diff(P, axis=1), axis=-1).sum(1))
    if closed: open = (0, 0, open[2], open[3])
    U = np.linspace(0, 1, nu + 1)[:-1] if closed else rows(Lu, nu, open[0], open[1], lem); W = rows(Lv, nv, open[2], open[3], lem); uu, vv = np.meshgrid(U, W, indexing='ij'); P = g(uu, vv); h = 1e-3
    du = g(np.clip(uu + h, 0, 1) if not closed else uu + h, vv) - g(np.clip(uu - h, 0, 1) if not closed else uu - h, vv); dv = g(uu, np.clip(vv + h, 0, 1)) - g(uu, np.clip(vv - h, 0, 1)); N = norm(np.cross(du, dv))
    bad = np.linalg.norm(np.cross(du, dv), axis=-1) < 1e-12
    if bad.any(): N[bad] = norm(N[~bad].mean(0))
    # skutečná vzdálenost od otevřených okrajů podél plochy
    def dist(axis, a, b):
        D = np.linalg.norm(np.diff(P, axis=axis), axis=-1); D = np.concatenate([np.zeros_like(np.take(D, [0], axis)), np.cumsum(D, axis)], axis); T = np.take(D, [-1], axis); return np.minimum(D if a else 9. + 0 * D, T - D if b else 9. + 0 * D), D
    eu, cu = dist(0, open[0], open[1]); ev, cv = dist(1, open[2], open[3]); e = np.minimum(eu, ev); hgt = vyska * (1 - ss(lem - .002, lem + .002, e)) - kulata * (1 - np.sqrt(np.clip(1 - (1 - np.clip(e / .004, 0, 1))**2, 0, 1)))
    if relief is not None: hgt = hgt + relief(uu, vv, e)
    Q = P + N * hgt[..., None]; m, n = Q.shape[:2]; v = [Q.reshape(-1, 3)]; F = grid_faces(m, n, closed); E = [e.ravel()]; A = [np.stack([cu, cv], -1).reshape(-1, 2)]; cnt = m * n; idx = np.arange(cnt).reshape(m, n)
    # ohnutá hrana dovnitř
    loops = []
    if closed:
        if open[2]: loops.append((idx[:, 0], True, 1))
        if open[3]: loops.append((idx[:, -1], True, -1))
    else:
        if all(open): loops.append((np.concatenate([idx[:-1, 0], idx[-1, :-1], idx[:0:-1, -1], idx[0, :0:-1]]), True, 1))
        else:
            for o, l, d in ((open[2], idx[:, 0], 1), (open[1], idx[-1, :], 1), (open[3], idx[::-1, -1], 1), (open[0], idx[0, ::-1], 1)):
                if o: loops.append((l, False, d))
    Pi, Ni = P.reshape(-1, 3), N.reshape(-1, 3)
    for l, c, d in loops:
        k = len(l); r1 = Pi[l] - Ni[l] * tl; cen = Pi.mean(0); r2 = Pi[l] - Ni[l] * (tl * 1.6); inn = norm(cen - Pi[l]); inn = norm(inn - Ni[l] * (inn * Ni[l]).sum(-1, keepdims=True)); r2 = r2 + inn * .008
        v += [r1, r2]; E += [np.zeros(k), np.full(k, .004)]; A += [A[0][l], A[0][l]]
        for i in range(k if c else k - 1):
            j = (i + 1) % k; a, b, p, q = l[i], l[j], cnt + i, cnt + j; t = [(b, a, p, q), (q, p, p + k, q + k)]; F += t if d > 0 else [x[::-1] for x in t]
        cnt += 2 * k
    return Dil(np.concatenate(v), F, mat, np.concatenate(E), np.concatenate(A), bind)

def tah(path, sec, mat, scale=None, up=None, twist=None, caps=True, closed=False, flat=False, edge=None, par_k=1.):
    """Protažení průřezu sec (k, 2) podél cesty. scale: (n,) nebo (n, 2); první osa průřezu míří podle up."""
    P = np.asarray(path, float); n = len(P); T = np.gradient(P, axis=0) if not closed else np.roll(P, -1, 0) - np.roll(P, 1, 0); T = norm(T); sec = np.asarray(sec, float); S = np.ones((n, 2)) if scale is None else np.asarray(scale, float); S = np.full(n, float(S)) if S.ndim == 0 else S; S = np.stack([S, S], -1) if S.ndim == 1 else S
    u = V(*(up if up is not None else ((1, 0, 0) if abs(T[0][0]) < .9 else (0, 0, 1)))); X = []
    for i in range(n): u = norm(u - T[i] * np.dot(u, T[i])); X.append(u)
    X = np.array(X); Y = np.cross(T, X)
    if twist is not None: c, s = np.cos(twist)[:, None], np.sin(twist)[:, None]; X, Y = X * c + Y * s, Y * c - X * s
    sc = sec if sec.ndim == 3 else np.repeat(sec[None], n, 0); R = P[:, None] + X[:, None] * (sc[:, :, :1] * S[:, None, :1]) + Y[:, None] * (sc[:, :, 1:] * S[:, None, 1:]); k = sc.shape[1]; v = R.reshape(-1, 3); F = [q for q in grid_faces(n, k, closed, True)]
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=-1))]); per = np.linalg.norm(np.roll(R, -1, 1) - R, axis=-1); per = np.concatenate([np.zeros((n, 1)), np.cumsum(per, 1)[:, :-1]], 1); A = np.stack([per, np.repeat(L[:, None], k, 1)], -1).reshape(-1, 2)
    E = np.ones(n * k) if edge is None else (np.repeat(np.asarray(edge)[None], n, 0) * 1.).ravel()
    if caps and not closed: v = np.concatenate([v, P[:1], P[-1:]]); a, b = n * k, n * k + 1; F += [(a, (i + 1) % k, i) for i in range(k)] + [(b, (n - 1) * k + i, (n - 1) * k + (i + 1) % k) for i in range(k)]; A = np.concatenate([A, [[0, 0], [0, L[-1]]]]); E = np.concatenate([E, [1, 1]])
    d = Dil(v, [q[::-1] for q in F], mat, E, A); d.flat = flat; return d
kruh = lambda n=16, a=1., b=1.: np.stack([np.cos(np.arange(n) / n * TAU) * a, np.sin(np.arange(n) / n * TAU) * b], -1)
def soustruh(prof, mat, n=28, plo=1., hran=0, flat=False, tva=None):
    """Točený tvar podle osy y: prof = [(y, r)]. tva(úhel) mění poloměr po obvodu."""
    a = np.arange(n) / n * TAU; k = np.ones(n) if tva is None else tva(a); P = [[0, y, 0] for y, _ in prof]; r = np.array([max(q[1], 1e-5) for q in prof]); R = np.array([[[math.cos(t) * q * w * plo, y, math.sin(t) * q * w] for t, w in zip(a, k)] for (y, _), q in zip(prof, r)]); m = len(prof); L = np.concatenate([[0], np.cumsum(np.hypot(np.diff([q[0] for q in prof]), np.diff(r)))])
    A = np.stack([np.repeat((a * r.max())[None], m, 0), np.repeat(L[:, None], n, 1)], -1); d = Dil(R.reshape(-1, 3), grid_faces(m, n, False, True), mat, None, A); d.flat = flat; return d
def hladky(prof, k=6):
    """Zjemní obrys točeného tvaru."""
    p = np.array(prof, float); t = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=-1) + 1e-6)]); return [tuple(q) for q in curve(list(zip(t, p)), np.interp(np.linspace(0, len(p) - 1, (len(p) - 1) * k + 1), range(len(p)), t))]
def koule(r, mat, n=14, m=9): a = np.linspace(0, math.pi, m); return soustruh([(-math.cos(t) * r, math.sin(t) * r) for t in a], mat, n)
def drahokam(r, h, mat, n=8):
    d = soustruh([(-h * .35, 0), (-h * .1, r * .72), (0, r), (h * .12, r), (h * .45, r * .62), (h * .52, 0)], mat, n); d.flat = True; return d
def krystal(r, l, mat, n=6, spic=.35, seed=0):
    g = np.random.default_rng(seed); d = soustruh([(-l * .28, 0), (0, r), (l * (1 - spic), r * .8), (l, 0)], mat, n, tva=lambda a: 1 + g.uniform(-.14, .14, len(a))); d.flat = True; return d
def prsten(R, r, mat, n=36, k=10, plo=1.): a = np.arange(n) / n * TAU; return tah(np.stack([np.cos(a) * R, 0 * a, np.sin(a) * R], -1), kruh(k, r, r * plo), mat, up=(0, 1, 0), closed=True)
def nyt(r, mat): d = soustruh([(0, r), (r * .35, r * .96), (r * .62, r * .7), (r * .78, r * .3), (r * .8, 0)], mat, 10); return d
def roh(path, r0, mat, r1=.001, n=14, vroub=0., k=1.):
    """Roh nebo trn: zužuje se do špičky, vroub přidá prstence růstu."""
    P = np.asarray(path, float); t = np.linspace(0, 1, len(P)); r = (r0 - r1) * (1 - t**1.15) + r1; r = r * (1 + vroub * np.sin(t * len(P) * 1.6) * (1 - t)); return tah(P, kruh(n, 1, k), mat, r)
def oblouk(a, b, c, n=16):
    """Hladká cesta přes tři a více bodů."""
    q = [a, b, c] if not isinstance(a, list) else a; t = np.linspace(0, 1, len(q)); return curve(list(zip(t, [V(*p) for p in q])), np.linspace(0, 1, n))
def cepel(y0, delka, sirka, tl, mat, stred=None, zlab=.0, zuby=None, n=44, hrot=.16, brit=.3, asym=0.):
    """Čepel v rovině y–z: sirka(t) poloviční šířka, stred(t) prohnutí, zlab hloubka žlábku. Vlastnost edge je vzdálenost od ostří."""
    t = np.concatenate([np.linspace(0, 1 - hrot, n), 1 - hrot * (1 - np.linspace(0, 1, 15)[1:])**1.35]); w = np.array([sirka(x) for x in t]) * np.clip((1 - t) / hrot, 0, 1)**.62 + .0006; c = np.zeros_like(t) if stred is None else np.array([stred(x) for x in t]); zu = np.zeros((2, len(t))) if zuby is None else np.array([[zuby(x, s) for x in t] for s in (1, -1)]); h = tl * (1 - .45 * t) * np.clip((1 - t) / (hrot * .7), .06, 1)**.5
    f = [1, 1 - brit * .5, 1 - brit, .42, .24, .0]; z = [0, .46, .93, 1, 1 - zlab, 1 - zlab * 1.25]; R = []; E = []
    prof = [(q, k) for q, k in zip(f, z)]; ring = [(q, k, 1) for q, k in prof] + [(-q, k, 1) for q, k in prof[-2::-1]] + [(-q, k, -1) for q, k in prof[1:]] + [(q, k, -1) for q, k in prof[-2:0:-1]]
    for i in range(len(t)):
        ww = np.array([w[i] + zu[0, i] if q >= 0 else w[i] * (1 - asym) + zu[1, i] for q, _, _ in ring]); R.append([[h[i] * k * s, y0 + delka * t[i], c[i] + q * W] for (q, k, s), W in zip(ring, ww)]); E.append([(1 - abs(q)) * W for (q, _, _), W in zip(ring, ww)])
    k = len(ring); v = np.array(R).reshape(-1, 3); F = grid_faces(len(t), k, False, True); A = np.stack([v[:, 2], v[:, 1]], -1); return Dil(v, F, mat, np.array(E).ravel(), A)
def omotavka(y0, y1, r, mat, plo=.8, otocky=None, sila=.0022, tvar=None):
    """Rukojeť omotaná koženým páskem: skutečný šroubovitý reliéf."""
    L = y1 - y0; N = otocky or max(4, int(L / .012)); m, n = max(24, int(L / .0016)), 26; t = np.linspace(0, 1, m); a = np.arange(n) / n * TAU; tt, aa = np.meshgrid(t, a, indexing='ij'); ph = (tt * N + aa / TAU) % 1; h = sila * (np.clip(np.sin(ph * math.pi), 0, 1)**.35) ; b = r * (1 if tvar is None else tvar(tt)) + h; v = np.stack([np.cos(aa) * b * plo, y0 + tt * L, np.sin(aa) * b], -1); e = np.minimum(ph, 1 - ph) * L / N
    return Dil(v.reshape(-1, 3), grid_faces(m, n, False, True), mat, e.ravel(), np.stack([aa * r, tt * L], -1))
def rameno(path, w, h, mat, n=None, sec=10, hrana=.55, up=(1, 0, 0)):
    """Kovové rameno záštity nebo ozdoby: kosočtvercový průřez se zaoblením, šířka a výška podél cesty."""
    a = np.arange(sec) / sec * TAU; c = np.stack([np.sign(np.cos(a)) * np.abs(np.cos(a))**(1 / hrana) if hrana < 1 else np.cos(a), np.sign(np.sin(a)) * np.abs(np.sin(a))**(1 / hrana) if hrana < 1 else np.sin(a)], -1); t = np.linspace(0, 1, len(path)); return tah(path, c, mat, np.stack([[h(x) for x in t], [w(x) for x in t]], -1), up=up)
def ostri(d, k=1): d.edge[:] = 1; return d

# ---------- materiály
class X:
    """Zápis uzlů jako vzorce."""
    nt = None
    def __init__(s, o): s.o = o
    @staticmethod
    def n(t, **k):
        o = X.nt.nodes.new(t); [setattr(o, a, b) for a, b in k.items()]; return o
    @staticmethod
    def put(i, v):
        if isinstance(v, X): X.nt.links.new(v.o, i)
        elif v is not None: i.default_value = v
    def m(op, *a, **k):
        o = X.n('ShaderNodeMath', operation=op, **k)
        for i, v in enumerate(a): X.put(o.inputs[i], v)
        return X(o.outputs[0])
    def __add__(a, b): return X.m('ADD', a, b)
    __radd__ = __add__
    def __mul__(a, b): return X.m('MULTIPLY', a, b)
    __rmul__ = __mul__
    def __sub__(a, b): return X.m('SUBTRACT', a, b)
    def __rsub__(a, b): return X.m('SUBTRACT', b, a)
    def __truediv__(a, b): return X.m('DIVIDE', a, b)
    def __pow__(a, b): return X.m('POWER', a, b)
def xss(a, b, v): o = X.n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); X.put(o.inputs['Value'], v); o.inputs['From Min'].default_value = a; o.inputs['From Max'].default_value = b; return X(o.outputs['Result'])
def xmix(a, b, f):
    o = X.n('ShaderNodeMix', data_type='RGBA'); X.put(o.inputs['Factor'], f); i = [q for q in o.inputs if q.type == 'RGBA']
    for s, v in zip(i, (a, b)): X.put(s, v if isinstance(v, X) else (*v, 1))
    return X([q for q in o.outputs if q.type == 'RGBA'][0])
def xval(a, b, f): return a + (b - a) * f if isinstance(a, X) or isinstance(b, X) else f * (b - a) + a
def xbright(c, k): o = X.n('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY', clamp_result=False); o.inputs['Factor'].default_value = 1; i = [q for q in o.inputs if q.type == 'RGBA']; X.put(i[0], c if isinstance(c, X) else (*c, 1)); g = X.n('ShaderNodeCombineColor'); [X.put(q, k) for q in g.inputs[:3]]; X.nt.links.new(g.outputs[0], i[1]); return X([q for q in o.outputs if q.type == 'RGBA'][0])
def vec(kind, sc=(1, 1, 1)):
    if kind == 'par': o = X.n('ShaderNodeAttribute', attribute_name='par').outputs['Vector']
    else: o = X.n('ShaderNodeTexCoord').outputs['Object']
    m = X.n('ShaderNodeMapping'); m.inputs['Scale'].default_value = sc; X.nt.links.new(o, m.inputs['Vector']); return m.outputs[0]
def sum_(f, kind='obj', sc=(1, 1, 1), det=4, rough=.55, dist=0.):
    o = X.n('ShaderNodeTexNoise'); o.inputs['Scale'].default_value = f; o.inputs['Detail'].default_value = det; o.inputs['Roughness'].default_value = rough; o.inputs['Distortion'].default_value = dist; X.nt.links.new(vec(kind, sc), o.inputs['Vector']); return X(o.outputs[0])
def bunky(f, feat='F1', kind='obj', sc=(1, 1, 1), rnd=1.): o = X.n('ShaderNodeTexVoronoi', feature=feat); o.inputs['Scale'].default_value = f; o.inputs['Randomness'].default_value = rnd; X.nt.links.new(vec(kind, sc), o.inputs['Vector']); return X(o.outputs['Distance'])
def osa(kind, i): o = X.n('ShaderNodeSeparateXYZ'); X.nt.links.new(vec(kind), o.inputs[0]); return X(o.outputs[i])
def attr(n): return X(X.n('ShaderNodeAttribute', attribute_name=n).outputs['Fac'])
def hrany(r=.0035):
    b = X.n('ShaderNodeBevel', samples=6); b.inputs['Radius'].default_value = r; g = X.n('ShaderNodeNewGeometry'); d = X.n('ShaderNodeVectorMath', operation='DOT_PRODUCT'); X.nt.links.new(b.outputs[0], d.inputs[0]); X.nt.links.new(g.outputs['Normal'], d.inputs[1]); return 1 - X(d.outputs['Value'])
def spary(r=.03): o = X.n('ShaderNodeAmbientOcclusion', samples=12, only_local=False); o.inputs['Distance'].default_value = r; return X(o.outputs['AO'])

MAT = {}
def sin_(x): return X.m('SINE', x)
def abs_(x): return X.m('ABSOLUTE', x)
def povrch(s):
    """Jeden druh povrchu: vrací barvu, drsnost, kov a výšku."""
    k, c, r = s['druh'], s['barva'], s.get('drs', .4); c2 = s.get('barva2', tuple(v * .5 for v in c)); w = s['_w']; ao = s['_ao']; ed = s['_ed']; big = sum_(9, det=5); mid = sum_(60, det=4); fine = sum_(420, det=3); cav = 1 - ao
    if k == 'kov':
        sc = sum_(160, sc=(1, 1, .06), det=2) * .5 + sum_(210, sc=(.07, .6, 1), det=2) * .5; dent = sum_(26, det=2); st = s.get('odreni', 1.); dirt = xss(.3, .75, cav + (big - .5) * .5) * s.get('spina', .8); wear = xss(.03, .2, w + (mid - .5) * .12) * st
        col = xmix(c, tuple(min(1, v * 1.1) for v in c), big); col = xmix(col, c2, xss(.45, .75, big) * s.get('patina', .35)); col = xmix(col, tuple(min(.95, v * 1.5 + .1) for v in c), wear * .75); col = xbright(col, 1 - dirt * .72)
        return col, r + (big - .5) * .22 + (sc - .5) * .25 - wear * .14 + dirt * .35, 1 - dirt * .3, (dent - .5) * .0012 * s.get('vlny', 1.) + (sc - .5) * .00016 + xss(.62, .7, sum_(75, det=1)) * -.0004 * s.get('dulky', 1.)
    if k == 'cepel':
        sc = sum_(260, sc=(1, 1, .05), det=2); b = xss(.0065, .0045, ed); dirt = xss(.35, .8, cav + (big - .5) * .4) * .6; col = xmix(c, c2, xss(.4, .7, big) * .5); col = xmix(col, s.get('brit', (.72, .73, .74)), b * .85); nick = xss(.60, .66, sum_(130, det=1)) * b
        return xbright(col, 1 - dirt * .6), r + (big - .5) * .16 + (sc - .5) * .28 - b * .12 + dirt * .3, 1, (sc - .5) * .00012 - nick * .0006 + (sum_(30, det=3) - .5) * .0006 * s.get('kovani', 1.)
    if k == 'kuze':
        pore = bunky(560); wr = bunky(95, 'DISTANCE_TO_EDGE', sc=(1, 1, 1.7)); cr = xss(.06, .0, wr) * xss(.4, .65, big); wear = xss(.03, .22, w + (mid - .5) * .2); dirt = xss(.3, .8, cav); col = xmix(c, c2, xss(.35, .7, big) * .7); col = xmix(col, tuple(min(1, v * 2.1 + .03) for v in c), wear * .55 + cr * .15); col = xbright(col, (1 - dirt * .6) * (mid * .35 + .82))
        return col, r + .18 + (mid - .5) * .22 - wear * .08 + dirt * .1, 0, pore * .00022 - cr * .0006 + (mid - .5) * .0007
    if k == 'latka':
        fold = sum_(5.5, sc=(1, 1, .22), det=3, dist=.6); th = sum_(900, det=1); dirt = xss(.3, .85, cav); col = xmix(c, c2, xss(.38, .68, big) * .6); col = xbright(col, (1 - dirt * .5) * (mid * .3 + .85) * (th * .25 + .87)); wear = xss(.05, .3, w)
        return xmix(col, tuple(min(1, v * 1.8 + .02) for v in c), wear * .3), r + .3, 0, (fold - .5) * .006 * s.get('sklad', 1.) + (th - .5) * .0002 + (mid - .5) * .0005
    if k == 'krouzky':
        q = 1 / .0078; ring = lambda a, b: (lambda d: xss(.30, .36, d) * xss(.5, .44, d))(kruhy(q, a, b)); R1, R2 = ring(0, 0), ring(.5, .5); h = X.m('MAXIMUM', R1, R2); col = xmix((.012, .011, .01), c, h); return xbright(col, mid * .4 + .8), xval(.8, r, h), h, h * .0016
    if k == 'drevo':
        g = sum_(20, sc=(1, 1, .05), det=5, dist=.35); f = sum_(240, sc=(1, 1, .03), det=3); wear = xss(.04, .25, w); dirt = xss(.3, .8, cav); col = xmix(c, c2, xss(.35, .65, g)); col = xmix(col, tuple(min(1, v * 1.9 + .03) for v in c), wear * .5); hh = (g - .5) * .0016 * s.get('zily', 1.) + (f - .5) * .0005; kk = 1.
        if s.get('prkna'): pl = X.m('FRACT', osa('obj', 0) / s['prkna'] + 20.5); sp = X.m('MINIMUM', pl, 1 - pl); kk = xss(.0, .045, sp); hh = hh + xss(.0, .06, sp) * .0045; col = xbright(col, sum_(.9 / s['prkna'], sc=(1, 0, 0), det=0) * .9 + .55)
        return xbright(col, (1 - dirt * .65) * (f * .5 + .75) * (kk * .8 + .2)), r + .2 + (f - .5) * .3, 0, hh
    if k == 'kura':
        v = bunky(46, 'DISTANCE_TO_EDGE', sc=(1, 1, .3)); cr = xss(.16, .0, v + (mid - .5) * .12); col = xmix(c, c2, xss(.35, .7, big)); mos = xss(.56, .68, sum_(16, det=4)) * s.get('mech', .6); col = xmix(xbright(col, 1 - cr * .75), (.05, .085, .02), mos * (1 - cr)); return xbright(col, fine * .5 + .75), xval(r + .3, .95, mos), 0, cr * -.0035 + (fine - .5) * .0008 + mos * .001
    if k == 'kost':
        cr = xss(.035, .0, bunky(38, 'DISTANCE_TO_EDGE', sc=(1, 1, .35))) * xss(.5, .7, big); dirt = xss(.18, .7, cav + (big - .5) * .3); col = xmix(c, c2, dirt); return xbright(col, (1 - cr * .6) * (mid * .25 + .87)), r + .12 + dirt * .25, 0, cr * -.0007 + (sum_(120, sc=(1, 1, .15), det=3) - .5) * .0006
    if k == 'srst':
        f = sum_(300, sc=(1, 1, .05), det=2); return xbright(xmix(c, c2, xss(.3, .7, big)), f * .9 + .5), .85, 0, (f - .5) * .0006
    if k == 'papir':
        f = sum_(700, sc=(1, 1, .02), det=1); return xbright(xmix(c, c2, xss(.02, .0, ed) * .6 + xss(.45, .75, big) * .4), f * .35 + .8), .85, 0, (f - .5) * .0005
    if k == 'email':
        return xbright(xmix(c, c2, xss(.3, .7, big)), mid * .2 + .9), .22 + (mid - .5) * .1, 0, (mid - .5) * .0003
    if k == 'zare':
        v = bunky(s.get('bunek', 60), 'DISTANCE_TO_EDGE'); return xbright(xmix(c, c2, xss(.0, .25, v)), big * .5 + .75), .15, 0, 0. * mid
    raise Exception(k)
def kruhy(q, a, b):
    u, v = osa('par', 0) * q + a, osa('par', 1) * q * 1.18 + b; fu, fv = X.m('FRACT', u) - .5, X.m('FRACT', v) - .5; return X.m('SQRT', fu * fu + fv * fv)
def vzor(name, u, v):
    """Rytý ornament: vrací masku 0 až 1."""
    if name == 'uponky':
        d = bunky(58, 'SMOOTH_F1', 'par'); return xss(.25, .6, sin_(d * 30.))
    if name == 'klikaty': return xss(.3, .5, sin_(u * 320. + X.m('PINGPONG', v * 160., 1.) * 3.1))
    if name == 'runy':
        c = X.m('FRACT', u * 46.); r = bunky(92, 'DISTANCE_TO_EDGE', 'par', (1, 1.3, 1)); return xss(.09, .05, r) * xss(.08, .2, c) * xss(.92, .8, c)
    if name == 'retez': a = X.m('FRACT', (u + v) * 62.) - .5; return xss(.34, .24, abs_(a))
    if name == 'listy': d = bunky(40, 'F1', 'par', (1, 2.1, 1)); return xss(.42, .3, d)
    return 0.
def material(name, druh, barva, lem=None, steh=None, vzorek=None, zare=0, **k):
    """lem = (šířka, {povrch}, ornament), steh = vzdálenost šití od okraje, vzorek = (ornament, {povrch}, maska od okraje)."""
    m = bpy.data.materials.new(name)
    if not m.node_tree: m.use_nodes = True
    X.nt = m.node_tree; X.nt.nodes.clear(); ed = attr('edge'); w = hrany(); ao = spary(); com = dict(_w=w, _ao=ao, _ed=ed); u, v = osa('par', 0), osa('par', 1)
    col, rgh, met, h = povrch(dict(druh=druh, barva=barva, **k, **com)); J = lambda q: q if isinstance(q, X) else X.m('ADD', q, 0.)
    if vzorek:
        q = vzor(vzorek[0], u, v) * xss(vzorek[2], vzorek[2] + .003, ed) * (xss(vzorek[3], vzorek[3] - .003, ed) if len(vzorek) > 3 else 1.); c2, r2, m2, h2 = povrch({**vzorek[1], **com}); col = xmix(col, c2, q); rgh, met, h = xval(J(rgh), J(r2), q), xval(J(met), J(m2), q), J(h) + q * vzorek[1].get('vys', .0007)
    if lem:
        q = xss(lem[0], lem[0] - .0012, ed); c2, r2, m2, h2 = povrch({**lem[1], **com}); col = xmix(col, c2, q); rgh, met, h = xval(J(rgh), J(r2), q), xval(J(met), J(m2), q), xval(J(h), J(h2), q)
        if len(lem) > 2: o = vzor(lem[2], u, v) * xss(.0022, .0034, ed) * xss(lem[0] - .0015, lem[0] - .003, ed); h = h + o * .0011; col = xbright(col, 1 - (1 - o) * .35 * q)
    if steh:
        a = sin_((u + v) * 900.); q = xss(.0011, .0006, abs_(ed - steh)) * xss(-.3, .1, a); col = xmix(col, k.get('nit', (.32, .25, .15)), q); h = J(h) + q * .0008 - xss(.0016, .0009, abs_(ed - steh)) * .0003
    p = X.n('ShaderNodeBsdfPrincipled'); b = X.n('ShaderNodeBump'); b.inputs['Distance'].default_value = 1; b.inputs['Strength'].default_value = .9; X.put(b.inputs['Height'], J(h)); X.nt.links.new(b.outputs[0], p.inputs['Normal']); rgh = X.m('MAXIMUM', X.m('MINIMUM', J(rgh), 1.), .08); X.put(p.inputs['Base Color'], col); X.put(p.inputs['Roughness'], rgh); X.put(p.inputs['Metallic'], J(met))
    if zare: X.put(p.inputs['Emission Color'], col); p.inputs['Emission Strength'].default_value = zare * 2.2
    out = X.n('ShaderNodeOutputMaterial'); X.nt.links.new(p.outputs[0], out.inputs[0]); wide = spary(.09); cc = X.n('ShaderNodeCombineColor'); X.put(cc.inputs[0], wide); X.put(cc.inputs[1], rgh); X.put(cc.inputs[2], J(met))
    MAT[name] = dict(m=m, out=out, bsdf=p, col=col, orm=X(cc.outputs[0]), zare=zare, druh={'latka': 1, 'krouzky': 0, 'srst': 3}.get(druh, 2 if zare else 0)); return name

# ---------- sloučení, zapečení a vývoz
def slouc(dily, name):
    n = 0; v, f, mt, e, a, fl, own = [], [], [], [], [], [], []
    for k, d in enumerate(dily): v.append(d.v); f += [tuple(i + n for i in q) for q in d.f]; mt += d.mat; e.append(d.edge); a.append(d.par); fl += [not d.flat] * len(d.f); own.append(np.full(len(d.v), k)); n += len(d.v)
    me = bpy.data.meshes.new(name); me.from_pydata(bl(np.concatenate(v)).tolist(), [], f); names = list(dict.fromkeys(mt)); [me.materials.append(MAT[q]['m']) for q in names]; me.polygons.foreach_set('material_index', [names.index(q) for q in mt]); me.polygons.foreach_set('use_smooth', fl)
    me.attributes.new('edge', 'FLOAT', 'POINT').data.foreach_set('value', np.concatenate(e).astype(np.float32)); A = np.concatenate(a); me.attributes.new('par', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.concatenate([A, np.zeros((len(A), 1))], 1).astype(np.float32).ravel()); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o['mats'] = names; return o, np.concatenate(own)
def scena(gpu=True, vz=24):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = vz; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'
    if gpu:
        p = bpy.context.preferences.addons['cycles'].preferences
        for t in ('OPTIX', 'CUDA'):
            try: p.compute_device_type = t; p.get_devices(); l = [d for d in p.devices if d.type == t]; [setattr(d, 'use', d.type == t) for d in p.devices]
            except Exception: l = []
            if l: sc.cycles.device = 'GPU'; break
    print('pocita', sc.cycles.device); MAT.clear(); return sc
def rozbal(o, okraj=.0025, uhel=62):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; o.data.uv_layers.new(name='UV'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(uhel), island_margin=okraj, area_weight=.3, correct_aspect=False, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
def zapec(o, size, out, vz=24):
    sc = bpy.context.scene; sc.cycles.samples = vz; sc.view_settings.view_transform = 'Standard'; bk = sc.render.bake; bk.margin = 10; bk.use_selected_to_active = False; bk.normal_space = 'TANGENT'; L = {}
    for i, k in enumerate(('b', 'n', 'o')):
        im = bpy.data.images.new(k, size, size, float_buffer=False); im.colorspace_settings.name = 'sRGB' if k == 'b' else 'Non-Color'
        for q in o['mats']:
            M = MAT[q]; nt = M['m'].node_tree; t = M.get('tex') or nt.nodes.new('ShaderNodeTexImage'); M['tex'] = t; t.image = im; nt.nodes.active = t; s = M['out'].inputs[0]; [nt.links.remove(l) for l in list(s.links)]
            if k == 'n': nt.links.new(M['bsdf'].outputs[0], s)
            else: em = M.get('em') or nt.nodes.new('ShaderNodeEmission'); M['em'] = em; [nt.links.remove(l) for l in list(em.inputs[0].links)]; nt.links.new((M['col'] if k == 'b' else M['orm']).o, em.inputs[0]); nt.links.new(em.outputs[0], s)
        bpy.ops.object.bake(type='NORMAL' if k == 'n' else 'EMIT'); L[k] = im; st = sc.render.image_settings; st.file_format = 'WEBP'; st.color_mode = 'RGB'; st.quality = ({'b': 86, 'n': 88, 'o': 82} if size != 1280 else {'b': 78, 'n': 79, 'o': 72})[k]; im.file_format = 'WEBP'; im.filepath_raw = f'{out}_{k}.webp'; im.save(quality=st.quality)
    return L
def kontrola(o, im, own, dily):
    """Vypíše díly, které vyšly po zapečení skoro černé, tedy nejspíš naruby."""
    S = im.size[0]; px = np.empty(S * S * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(S, S, 4)[:, :, 0]; me = o.data; uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].uv.foreach_get('vector', uv); uv = np.clip(uv.reshape(-1, 2) * S, 0, S - 1).astype(int); li = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', li); a = px[uv[:, 1], uv[:, 0]]; w = own[li]; s = np.bincount(w, a, len(dily)) / np.maximum(np.bincount(w, minlength=len(dily)), 1); z = [f'{i}:{dily[i].mat[0]}={s[i]:.2f}' for i in range(len(dily)) if s[i] < .22]; print('tmave dily', o.name, len(z), 'z', len(dily), z[:14], flush=True)
def vyvez(o, out, extra=None, perv=None):
    """Zapíše síť: hlavička JSON a za ní čísla. perv = další vlastnosti bodů {jméno: pole}."""
    me = o.data; me.calc_loop_triangles(); nl = len(me.loops); g = lambda c, a, k, t: (lambda x: (c.foreach_get(a, x), x)[1])(np.empty(len(c) * k, t)); co = g(me.vertices, 'co', 3, np.float32).reshape(-1, 3); li = g(me.loops, 'vertex_index', 1, np.int32); cn = np.array([c.vector[:] for c in me.corner_normals], np.float32); uv = g(me.uv_layers[0].uv, 'vector', 2, np.float32).reshape(-1, 2); tl = g(me.loop_triangles, 'loops', 3, np.int32); mi = g(me.polygons, 'material_index', 1, np.int32); ls = g(me.polygons, 'loop_total', 1, np.int32); lm = np.repeat(mi, ls); kind = np.array([MAT[q]['druh'] for q in o['mats']])[lm]
    key = np.concatenate([li[:, None], np.round(uv * 65535).astype(np.int64), np.round(cn * 100).astype(np.int64), kind[:, None]], 1); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); idx = inv[tl].astype(np.uint16 if len(first) < 65536 else np.uint32); game = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1); src = li[first]
    arr = {'p': game(co[src]).astype('<f4'), 'n': np.round(np.concatenate([game(cn[first]), np.zeros((len(first), 1))], 1) * 127).astype('i1'), 'u': np.round(np.clip(np.stack([uv[first, 0], 1 - uv[first, 1]], 1), 0, 1) * 65535).astype('<u2'), 'k': kind[first].astype('u1'), 'i': idx}
    for k, a in (perv or {}).items():
        if a is None: arr.pop(k)
        else: arr[k] = a(src, first) if callable(a) else a[src]
    head, body, at = {'n': len(first), 'tri': len(idx) // 3, **(extra or {}), 'a': {}}, b'', 0
    for k, a in arr.items(): b = a.tobytes(); b += b'\0' * (-len(b) % 4); head['a'][k] = [at, a.dtype.str.lstrip('<|'), int(a.size)]; body += b; at += len(b)
    h = json.dumps(head).encode(); h += b' ' * (-len(h) % 4); open(out + '.bin', 'wb').write(struct.pack('<I', len(h)) + h + body); print(os.path.basename(out), 'bodu', len(first), 'troj', len(idx) // 3, 'kB', (len(body) + len(h)) // 1024, flush=True)

def svetla(sc, kam=(0, 0, 0), dal=3., sila=1.):
    from mathutils import Vector
    for l, e, s, c in (((1.6, -2.2, 2.2), 170, 1.2, (1, .94, .86)), ((-2.4, -1.2, .8), 60, 2.2, (.75, .86, 1)), ((.4, 2.4, 1.8), 150, 1.2, (1, .9, .78)), ((0, -2.6, -1.2), 22, 2, (.9, .95, 1))):
        q = bpy.data.lights.new('s', 'AREA'); q.energy = e * sila * (dal / 3)**2; q.size = s * dal / 3; q.color = c; o = bpy.data.objects.new('s', q); o.location = Vector(kam) + Vector(l) * dal / 3; sc.collection.objects.link(o); o.rotation_euler = (Vector(kam) - o.location).to_track_quat('-Z', 'Y').to_euler()
    w = bpy.data.worlds.new('w'); sc.world = w
    if not w.node_tree: w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.13, .14, .16, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9
def snimek(sc, soubor, oko, kam, W, H, vyska=None, mm=70, vz=40):
    from mathutils import Vector
    c = bpy.data.cameras.new('k'); o = bpy.data.objects.new('k', c); sc.collection.objects.link(o); o.location = oko; o.rotation_euler = (Vector(kam) - Vector(oko)).to_track_quat('-Z', 'Y').to_euler(); c.lens = mm
    if vyska: c.type = 'ORTHO'; c.ortho_scale = vyska * max(1, W / H)
    sc.camera = o; sc.render.resolution_x, sc.render.resolution_y = W, H; sc.cycles.samples = vz; sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 90; sc.view_settings.view_transform = 'AgX'; sc.render.filepath = soubor; bpy.ops.render.render(write_still=True)
