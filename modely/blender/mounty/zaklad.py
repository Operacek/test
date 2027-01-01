# Společný základ pro jezdecká zvířata: hladké tvary v mřížce vzdáleností, síť, váhy kostí a zápis do hry.
# Osy jako ve hře: x vlevo, y nahoru, z dopředu, metry. Modely jsou souměrné podle x.
import math, json, gzip, os, struct
import numpy as np, openvdb, bpy, bmesh
from mathutils.kdtree import KDTree

V = lambda *a: np.array(a, dtype=np.float64)
norm = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def hladce(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def catmull(uzly, n):
    """Hladká křivka přes uzly libovolného rozměru, n bodů rovnoměrně podle délky prvních dvou složek."""
    K = np.array(uzly, float); P = np.vstack([2 * K[0] - K[1], K, 2 * K[-1] - K[-2]]); o = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, 24, endpoint=False):
            a, b, c, d = P[i - 1:i + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    o = np.array(o + [K[-1]]); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(o[:, :2], axis=0), axis=1))]); q = np.linspace(0, s[-1], n)
    return np.stack([np.interp(q, s, o[:, k]) for k in range(o.shape[1])], 1)

# ---------- tvary: funkce bodu P (…,3), vrací vzdálenost
def koule(c, r): c = V(*c); return lambda P: np.linalg.norm(P - c, axis=-1) - r
def elip(c, r, osy=None):
    c, r = V(*c), V(*r); M = None if osy is None else np.array(osy, float)
    def f(P):
        q = P - c
        if M is not None: q = q @ M.T
        k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / r**2, axis=-1); return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
    return f
def kaps(a, b, ra, rb=None):
    a, b = V(*a), V(*b); d = b - a; rb = ra if rb is None else rb
    def f(P): h = np.clip(((P - a) @ d) / max(d @ d, 1e-12), 0, 1); return np.linalg.norm(P - a - h[..., None] * d, axis=-1) - (ra + (rb - ra) * h)
    return f
def otoc(rx=0, ry=0, rz=0):
    """Řádky jsou osy natočeného tělesa."""
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]); Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]); return (Z @ Y @ X).T
def trubka(uzly, n=40):
    """Trubka s oválným průřezem v rovině z–y. Uzel: z, y, střed x, poloměr vpřed, poloměr vzad, půlka šířky.
    Vpřed je vlevo od směru, kterým trubka jde (u nohy dolů = před nohu, u krku nahoru = hřeben)."""
    K = catmull(uzly, n)
    def f(P):
        z, y, x = P[..., 2], P[..., 1], P[..., 0]; best = np.full(z.shape, 1e9, np.float32); arg = np.zeros(z.shape, np.int16); T = np.zeros(z.shape, np.float32)
        for i in range(n - 1):
            a, b = K[i, :2], K[i + 1, :2]; d = b - a; l2 = max(d @ d, 1e-12); t = np.clip(((z - a[0]) * d[0] + (y - a[1]) * d[1]) / l2, 0, 1); q = (z - a[0] - t * d[0])**2 + (y - a[1] - t * d[1])**2; m = q < best; best[m] = q[m]; arg[m] = i; T[m] = t[m]
        A, B = K[arg], K[arg + 1]; C = A + (B - A) * T[..., None]; G = np.gradient(K[:, :2], axis=0); D = norm(G[arg] + (G[arg + 1] - G[arg]) * T[..., None]); dz, dy = z - C[..., 0], y - C[..., 1]; v = -dz * D[..., 1] + dy * D[..., 0]; u = dz * D[..., 0] + dy * D[..., 1]
        r = np.where(v > 0, C[..., 3], C[..., 4]); w = C[..., 5]; e = np.minimum(r, w); X = x - C[..., 2]; k0 = np.sqrt((X / w)**2 + (v / r)**2 + (u / e)**2); k1 = np.sqrt((X / w**2)**2 + (v / r**2)**2 + (u / e**2)**2); return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
    f.meze = (V(min((K[:, 2] - K[:, 5]).min(), 0), (K[:, 1] - K[:, 3:5].max(1)).min(), (K[:, 0] - K[:, 3:5].max(1)).min()), V((K[:, 2] + K[:, 5]).max(), (K[:, 1] + K[:, 3:5].max(1)).max(), (K[:, 0] + K[:, 3:5].max(1)).max())); f.osa = K; return f

class Pole:
    """Mřížka vzdáleností pro polovinu x ≥ 0, druhá se zrcadlí."""
    def __init__(s, lo, hi, krok):
        s.k = krok; s.lo = V(-4 * krok, lo[1], lo[2]); s.n = np.ceil((V(*hi) - s.lo) / krok).astype(int) + 1; s.D = np.full(s.n, 1., np.float32); s.ax = [s.lo[i] + np.arange(s.n[i]) * krok for i in range(3)]
    def _rez(s, lo, hi, pad): return tuple(slice(max(0, int((lo[i] - pad - s.lo[i]) / s.k)), min(s.n[i], int((hi[i] + pad - s.lo[i]) / s.k) + 2)) for i in range(3))
    def body(s, r): P = np.stack(np.meshgrid(*[s.ax[i][r[i]] for i in range(3)], indexing='ij'), -1); P[..., 0] = np.abs(P[..., 0]); return P
    def pridej(s, f, k=.03, meze=None, jak='plus', pad=None):
        lo, hi = meze or getattr(f, 'meze', (s.lo, s.lo + s.n * s.k)); r = s._rez(lo, hi, pad or k * 1.5 + .06); d = f(s.body(r)).astype(np.float32); a = s.D[r]
        s.D[r] = smin(a, d, k) if jak == 'plus' else smax(a, -d, k) if jak == 'minus' else a + d; return s
    def uhlad(s, meze, r, okraj=.07):
        """Rozmaže tvar ve výřezu, k okrajům výřezu postupně míň."""
        c = s._rez(*meze, 0); a = s.D[c].copy(); n = max(1, int(round(r / s.k))); b = a
        for _ in range(2):
            for o in range(3):
                q = np.take(b, np.clip(np.arange(-n - 1, b.shape[o] + n), 0, b.shape[o] - 1), axis=o); q = np.cumsum(q, axis=o, dtype=np.float64); m = 2 * n + 1; b = ((np.take(q, np.arange(m, q.shape[o]), axis=o) - np.take(q, np.arange(0, q.shape[o] - m), axis=o)) / m).astype(np.float32)
        w = 1
        for o in (1, 2): x = s.ax[o][c[o]]; e = np.minimum(x - x[0], x[-1] - x) / okraj; w = w * np.clip(e, 0, 1).reshape([-1 if j == o else 1 for j in range(3)])
        s.D[c] = a + (b - a) * (w * w * (3 - 2 * w)); return s
    def hodnota(s, P, posun=None):
        """Vzdálenost v libovolných bodech (trilineárně), zrcadlí x."""
        q = np.array(P, float); q[..., 0] = np.abs(q[..., 0]); q = (q - s.lo) / s.k; i = np.clip(np.floor(q).astype(int), 0, s.n - 2); f = np.clip(q - i, 0, 1); D = s.D; o = 0
        for c in range(8):
            b = [(c >> j) & 1 for j in range(3)]; w = 1
            for j in range(3): w = w * (f[..., j] if b[j] else 1 - f[..., j])
            o = o + w * D[i[..., 0] + b[0], i[..., 1] + b[1], i[..., 2] + b[2]]
        return o
    def smer(s, P, e=None):
        e = e or s.k * 1.2; P = np.array(P, float); o = np.zeros_like(P)
        for j in range(3): d = np.zeros(3); d[j] = e; o[..., j] = s.hodnota(P + d) - s.hodnota(P - d)
        return norm(o)
    def sit(s, cil=None):
        """Celá (zrcadlená) síť. cil = počet trojúhelníků po zjednodušení. Vrací body, trojúhelníky."""
        D = s.D[4:]; c = np.concatenate([D[:0:-1], D], 0); lo = V(-(D.shape[0] - 1) * s.k, s.lo[1], s.lo[2]); return z_mrizky(c, lo, s.k, cil)

def z_mrizky(c, lo, krok, cil=None):
    b = krok * 3; g = openvdb.FloatGrid(b); g.copyFromArray(np.clip(c, -b, b).astype(np.float32)); g.gridClass = openvdb.GridClass.LEVEL_SET; v, t, q = g.convertToPolygons(isovalue=0., adaptivity=0.); v = lo + v * krok; me = bpy.data.meshes.new('s'); me.from_pydata(v.tolist(), [], q.tolist() + t.tolist()); return zjednodus(me, cil)
def zjednodus(me, cil=None):
    ob = bpy.data.objects.new('s', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('t', 'TRIANGULATE'); n = sum(len(p.vertices) - 2 for p in me.polygons)
    if cil and n > cil: m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = cil / n; m.use_collapse_triangulate = True; m.use_symmetry = True; m.symmetry_axis = 'X'
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.to_mesh(); P = np.zeros(len(q.vertices) * 3); q.vertices.foreach_get('co', P); q.calc_loop_triangles(); T = np.zeros(len(q.loop_triangles) * 3, int); q.loop_triangles.foreach_get('vertices', T); e.to_mesh_clear(); bpy.data.objects.remove(ob); P, T = P.reshape(-1, 3), T.reshape(-1, 3)
    a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; vol = np.einsum('ij,ij->i', a, np.cross(b, c)).sum(); return P, T[:, ::-1] if vol < 0 else T
def sousede(n, T): E = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); return np.vstack([E, E[:, ::-1]])
def rozmaz(W, E, kolik, sila=.5):
    """Vyhlazení hodnot po síti. kolik smí být číslo, nebo pole s počtem kroků pro každý bod."""
    n = len(W); deg = np.maximum(np.bincount(E[:, 0], minlength=n), 1)[:, None]; kolik = np.broadcast_to(kolik, n)
    for it in range(int(kolik.max())):
        S = np.zeros_like(W)
        for k in range(W.shape[1]): S[:, k] = np.bincount(E[:, 0], W[E[:, 1], k], minlength=n)
        m = (kolik > it)[:, None] * sila; W = W * (1 - m) + S / deg * m
    return W
def stin(pole, P, N, dosah=.16):
    o = np.zeros(len(P)); s = 0
    for i, h in enumerate(np.linspace(.012, dosah, 7)): w = .75**i; o += w * np.clip((h - pole.hodnota(P + N * h)) / h, 0, 1); s += w
    return np.clip(1 - o / s * 1.25, .12, 1)

# ---------- zápis
class Model:
    """Skládá díly do jednoho balíku. mat: 0 srst, 1 kopyto, 2 oko, 3 žíně, 4 kůže, 5 látka, 6 kov, 7 peří, 8 zobák a drápy, 9 světlo."""
    def __init__(s, kosti): s.kosti = kosti; s.jm = [k[0] for k in kosti]; s.d = {k: [] for k in 'pntcujwm'}; s.i = []; s.n = 0; s.h = {}
    def dil(s, P, T, N, mat, W, tan=None, c=None, uv=None):
        """W: pole (n, počet kostí), nebo jméno kosti. c: čtyři kanály 0 až 1."""
        n = len(P); tan = np.tile([0, -1., 0], (n, 1)) if tan is None else tan; c = np.ones((n, 4)) * [0, 0, 0, 1] if c is None else c; uv = np.zeros((n, 2)) if uv is None else uv
        if isinstance(W, str): j = np.zeros((n, 4), int); j[:, 0] = s.jm.index(W); w = np.zeros((n, 4)); w[:, 0] = 1
        else: j = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, j, 1); w = np.where(w < .01, 0, w); w /= w.sum(1, keepdims=True)
        wi = np.round(w * 255).astype(int); wi[:, 0] += 255 - wi.sum(1)
        for k, v in zip('pntcujwm', (P, N, tan, c, uv, j, wi, np.broadcast_to(mat, n))): s.d[k].append(np.asarray(v))
        s.i.append(np.asarray(T) + s.n); s.n += n
    def uloz(s, soubor, **vic):
        q = {k: np.concatenate(v) for k, v in s.d.items()}; I = np.concatenate(s.i).astype('<u4' if s.n > 65535 else '<u2').ravel(); M = float(np.abs(q['p']).max()) * 1.0001; n = s.n
        p = np.zeros((n, 4), '<i2'); p[:, :3] = np.round(q['p'] / M * 32767); p[:, 3] = q['m']; b = lambda a: np.concatenate([np.round(np.clip(a, -1, 1) * 127), np.zeros((n, 1))], 1).astype('i1')
        casti = {'p': p, 'n': b(norm(q['n'])), 't': b(norm(q['t'])), 'c': np.round(np.clip(q['c'], 0, 1) * 255).astype('u1'), 'u': np.round(np.clip(q['u'], 0, 1) * 65535).astype('<u2'), 'j': q['j'].astype('u1'), 'w': q['w'].astype('u1'), 'i': I}
        a, tela, at = {}, [], 0
        for k, v in casti.items(): r = v.tobytes(); r += b'\0' * (-len(r) % 4); a[k] = [at, v.dtype.str.replace('|', ''), v.size]; tela.append(r); at += len(r)
        h = json.dumps({'a': a, 'n': n, 'mer': M, 'kosti': [[k, u, [round(float(x), 4) for x in z]] for k, u, z in s.kosti], **s.h, **vic}).encode(); h += b' ' * (-(len(h) + 4) % 4); os.makedirs(os.path.dirname(soubor), exist_ok=True)
        with open(soubor, 'wb') as f: f.write(gzip.compress(struct.pack('<I', len(h)) + h + b''.join(tela), 9, mtime=0))
        print(f'{os.path.basename(soubor)}: {n} bodu, {len(I) // 3} trojuhelniku, {os.path.getsize(soubor) // 1024} kB')

def pas(draha, sirka, normala):
    """Pás podél dráhy (n, 3). Vrací body, trojúhelníky, normály, tečny, uv (u napříč, v podél)."""
    D = np.asarray(draha, float); n = len(D); t = norm(np.gradient(D, axis=0)); N = np.broadcast_to(normala, D.shape); s = norm(np.cross(t, N)); N = norm(np.cross(s, t)); w = np.broadcast_to(sirka, n)[:, None] / 2
    P = np.stack([D - s * w, D + s * w], 1).reshape(-1, 3); i = np.arange(n - 1) * 2; T = np.concatenate([np.stack([i, i + 1, i + 2], 1), np.stack([i + 1, i + 3, i + 2], 1)]); v = np.linspace(0, 1, n); return P, T, np.repeat(N, 2, 0), np.repeat(t, 2, 0), np.stack([np.tile([0, 1], n), np.repeat(v, 2)], 1)
def lano(draha, r, hran=8, zavri=False):
    """Kulatý provázek nebo drát podél dráhy."""
    D = np.asarray(draha, float); n = len(D); t = norm(np.gradient(D, axis=0)) if not zavri else norm(np.roll(D, -1, 0) - np.roll(D, 1, 0)); a = norm(np.cross(t, np.where(np.abs(t[:, :1]) < .9, [[1., 0, 0]], [[0, 1., 0]]))); b = np.cross(t, a); u = np.linspace(0, 2 * np.pi, hran, endpoint=False); r = np.broadcast_to(r, n)[:, None, None]; N = a[:, None] * np.cos(u)[None, :, None] + b[:, None] * np.sin(u)[None, :, None]; P = (D[:, None] + N * r).reshape(-1, 3); T = []
    for i in range(n if zavri else n - 1):
        for k in range(hran): p, q = i * hran + k, i * hran + (k + 1) % hran; e, f = (i + 1) % n * hran + k, (i + 1) % n * hran + (k + 1) % hran; T += [(p, q, e), (q, f, e)]
    return P, np.array(T), N.reshape(-1, 3), np.repeat(t, hran, 0)
def normaly(P, T):
    N = np.zeros_like(P); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for k in range(3): np.add.at(N, T[:, k], f)
    return norm(N)
