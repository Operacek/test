# Zbraně sedmi zaměření. Počátek je v dlani, osa y míří od malíčku k palci, ostří leží v ose z.
# Spuštění: blender -b --factory-startup --python zbrane.py -- <složka modely> nahled|zapec [jména]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from zaklad import *
import zaklad, openvdb

# ---------- organické tvary: hladké slití koulí a kapslí
def kaps(P, a, b, ra, rb=None):
    a, b = V(*a), V(*b); d = b - a; h = np.clip(((P - a) @ d) / max(d @ d, 1e-12), 0, 1); return np.linalg.norm(P - a - h[..., None] * d, axis=-1) - (ra + ((rb if rb is not None else ra) - ra) * h)
def elip(P, c, r): r = V(*r); q = (P - V(*c)); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / r**2, axis=-1); return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def telo(f, lo, hi, krok, mat, hrube=0.):
    lo, hi = V(*lo), V(*hi); n = np.ceil((hi - lo) / krok).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * krok for i in range(3)]; P = np.stack(np.meshgrid(*ax, indexing='ij'), -1); D = f(P)
    if hrube: D = D + hrube * (np.sin(P[..., 0] * 190 + np.sin(P[..., 1] * 130) * 2) * np.sin(P[..., 1] * 90) * np.sin(P[..., 2] * 170 + 1))
    band = krok * 3; g = openvdb.FloatGrid(band); g.copyFromArray(np.clip(D, -band, band).astype(np.float32)); g.gridClass = openvdb.GridClass.LEVEL_SET; v, t, q = g.convertToPolygons(isovalue=0., adaptivity=.0); v = lo + v * krok; d = Dil(v, [x[::-1] for x in q.tolist()] + [x[::-1] for x in t.tolist()], mat, None, np.stack([np.arctan2(v[:, 2], v[:, 0]) * .02, v[:, 1]], -1))
    a, b, c = (v[[f[k] for f in d.f[:400]]] for k in range(3)); cen = v.mean(0);
    if np.sum(np.cross(b - a, c - a) * (a - cen)) < 0: d.flip()
    return d
def listek(p, smer, nahoru, l, w, mat):
    """Zahnutý list se žilkou."""
    smer, n = norm(V(*smer)), norm(V(*nahoru)); s = norm(np.cross(smer, n)); n = np.cross(s, smer); t = np.linspace(0, 1, 9); u = np.linspace(-1, 1, 5); ww = w * np.sin(np.pi * np.clip(t, .02, .98)**.75); v = [[V(*p) + smer * l * a + s * b * q + n * (.22 * l * a * (1 - a) * 2 - .25 * l * a * a + abs(b) * q * .35) for b in u] for a, q in zip(t, ww)]; v = np.array(v).reshape(-1, 3); return Dil(v, grid_faces(9, 5), mat, np.array([[(1 - abs(b)) * q for b in u] for q in ww]).ravel(), np.array([[b * q, a * l] for a, q in zip(t, ww) for b in u]))
def slunce(r, mat, n=16, h=.004):
    """Znak slunce: kotouč a střídavě dlouhé paprsky, leží v rovině x–y, z míří ven."""
    o = [soustruh(hladky([(0, r * .36), (h * .9, r * .34), (h * 1.5, r * .24), (h * 1.3, r * .12), (h * 1.6, 0)], 3), mat, 32).turn((1, 0, 0), math.pi / 2)]
    for i in range(n):
        a = i / n * TAU; L = r * (1 if i % 2 == 0 else .74); w = r * .062; p = np.array([[0, r * .34, 0], [0, r * .44, 0], [0, L * .8, 0], [0, L, 0]], float); d = tah(p, [[1, 0], [0, 1], [-1, 0], [0, -1]], mat, np.array([[w * .8, h * .8], [w * 1.25, h], [w * .7, h * .7], [.0003, .0003]]), up=(1, 0, 0)); d.flat = True; o.append(d.turn((0, 0, 1), a))
    return o
def pera(n, l, w, mat, rozpeti=1.15, h=.0035):
    """Křídlo z per v rovině x–y, kořen v počátku, míří do +x."""
    o = []
    for i in range(n):
        k = i / (n - 1); a = -.15 + rozpeti * k; L = l * (1 - .52 * k); s = V(.012 * k, .01 * k + .004, h * (n - i) * .5); t = np.linspace(0, 1, 12); c = np.stack([s[0] + np.cos(a + .28 * t) * L * t, s[1] + np.sin(a + .28 * t) * L * t, s[2] + h * 2.2 * np.sin(t * 3)], -1); W = w * (1 - .35 * k) * np.sin(np.pi * np.clip(t * .86 + .12, 0, 1))**.6 + .0005; o.append(tah(c, [[1, 0], [.5, .62], [0, 1], [-.5, .62], [-1, 0], [0, -.5]], mat, np.stack([W, np.full(12, h)], -1), up=(-math.sin(a), math.cos(a), 0)))
    return o

def materialy():
    M = material
    TM, CERN, OCEL, ZLATO, STR, MOS = dict(druh='kov', barva=(.11, .108, .105), barva2=(.05, .035, .025), drs=.42), dict(druh='kov', barva=(.035, .033, .036), barva2=(.02, .012, .01), drs=.38), dict(druh='kov', barva=(.52, .53, .55), barva2=(.3, .3, .31), drs=.27, dulky=.25, vlny=.5), dict(druh='kov', barva=(.72, .44, .13), barva2=(.32, .16, .045), drs=.3, vlny=.5, dulky=.3), dict(druh='kov', barva=(.66, .67, .70), barva2=(.3, .32, .36), drs=.26, vlny=.5), dict(druh='kov', barva=(.50, .31, .12), barva2=(.16, .12, .06), drs=.38)
    k = lambda d: {q: v for q, v in d.items()}
    M('tmavy', **k(TM)); M('cerny', **k(CERN)); M('ocel', **k(OCEL)); M('zlato', **k(ZLATO)); M('stribro', **k(STR)); M('mosaz', **k(MOS)); M('bronz', 'kov', (.34, .19, .085), barva2=(.1, .07, .045), drs=.42)
    M('cepelT', 'cepel', (.20, .195, .19), barva2=(.10, .085, .075), drs=.34, kovani=2.2, brit=(.60, .59, .57)); M('cepelP', 'cepel', (.58, .59, .61), barva2=(.45, .46, .48), drs=.2, kovani=.4, brit=(.8, .81, .82)); M('cepelR', 'cepel', (.58, .59, .61), barva2=(.45, .46, .48), drs=.2, kovani=.4, brit=(.8, .81, .82), vzorek=('runy', {**ZLATO, 'vys': -.0006}, .0175))
    M('kuzeR', 'kuze', (.13, .018, .012), barva2=(.05, .008, .006), drs=.42); M('kuzeH', 'kuze', (.105, .05, .022), barva2=(.04, .02, .01), drs=.42); M('kuzeM', 'kuze', (.022, .04, .11), barva2=(.01, .016, .05), drs=.4); M('kuzeC', 'kuze', (.02, .016, .017), barva2=(.05, .01, .008), drs=.36); M('temneS', 'kov', (.30, .28, .34), barva2=(.10, .07, .12), drs=.3, vlny=.5, dulky=.3); M('kuzeV', 'kuze', (.085, .022, .12), barva2=(.03, .01, .045), drs=.4); M('kuzeS', 'kuze', (.36, .30, .22), barva2=(.16, .12, .08), drs=.45)
    M('drevoT', 'drevo', (.075, .038, .018), barva2=(.025, .013, .007), drs=.32); M('drevoS', 'drevo', (.20, .115, .055), barva2=(.085, .045, .02), drs=.35); M('drevoC', 'drevo', (.022, .015, .014), barva2=(.05, .018, .012), drs=.3); M('kura', 'kura', (.105, .07, .042), barva2=(.05, .034, .022), drs=.6); M('prkna', 'drevo', (.13, .070, .032), barva2=(.045, .024, .012), drs=.42, zily=1.2, prkna=.068)
    M('kost', 'kost', (.62, .54, .40), barva2=(.16, .10, .055), drs=.4); M('rohT', 'kost', (.10, .078, .058), barva2=(.03, .022, .016), drs=.3); M('email', 'email', (.012, .045, .21), barva2=(.006, .02, .10)); M('tetiva', 'latka', (.5, .44, .32), drs=.4); M('pero', 'srst', (.42, .36, .27), barva2=(.16, .11, .07)); M('list', 'latka', (.07, .14, .03), barva2=(.16, .13, .03), drs=.3, sklad=.3)
    M('zMag', 'zare', (.12, .5, 1.), barva2=(.55, .85, 1.), zare=3); M('zOhen', 'zare', (1., .17, .02), barva2=(1., .6, .15), zare=3.5); M('zFial', 'zare', (.42, .08, 1.), barva2=(.8, .5, 1.), zare=3); M('zJan', 'zare', (1., .42, .06), barva2=(1., .8, .3), zare=2.5); M('rubin', 'email', (.35, .006, .01), barva2=(.14, .002, .004)); M('safir', 'email', (.01, .09, .5), barva2=(.005, .03, .25))
    M('stitP', 'email', (.014, .05, .23), barva2=(.007, .022, .12), lem=(.026, ZLATO, 'uponky')); M('stitO', 'kov', (.56, .57, .59), barva2=(.34, .34, .36), drs=.25, dulky=.2, vlny=.5, lem=(.02, ZLATO, 'klikaty')); M('obruc', 'kov', (.13, .125, .12), barva2=(.06, .035, .02), drs=.45, lem=(.007, dict(druh='kov', barva=(.34, .19, .085), barva2=(.1, .07, .045), drs=.4)))
    M('papir', 'papir', (.62, .52, .34), barva2=(.30, .20, .10), vzorek=('pismo', dict(druh='papir', barva=(.05, .028, .018), barva2=(.05, .028, .018), vys=0.), .018)); M('orizka', 'papir', (.55, .45, .29), barva2=(.28, .19, .10))
    for n, c, c2, l in (('deskyM', (.016, .035, .12), (.007, .014, .05), STR), ('deskyC', (.018, .014, .015), (.06, .008, .006), ZLATO), ('deskyV', (.055, .016, .085), (.022, .008, .035), dict(druh='kov', barva=(.30, .28, .34), barva2=(.10, .07, .12), drs=.3, vlny=.5, dulky=.3))): M(n, 'kuze', c, barva2=c2, drs=.36, lem=(.011, l, 'uponky'), steh=.0155, nit=(.35, .28, .16))

# ---------- společné části
def jilec(g0, g1, r, mat, kov, hlavice, n=None): return [omotavka(g0, g1, r, mat, .76, n), soustruh([(g1 - .004, r * .9), (g1 - .002, r * 1.22), (g1 + .004, r * 1.3), (g1 + .008, r * 1.1)], kov, 24, .8), soustruh([(g0 - .006, r * 1.05), (g0 - .002, r * 1.25), (g0 + .004, r * 1.2), (g0 + .006, r * .9)], kov, 24, .8)] + hlavice
def tyc(y0, y1, r, mat, vlna=0, kr=0, n=22, plo=1): m = max(12, int((y1 - y0) / .016)); t = np.linspace(0, 1, m); p = np.stack([vlna * np.sin(t * kr), y0 + (y1 - y0) * t, vlna * np.cos(t * kr * .8) - vlna], -1); return tah(p, kruh(n), mat, np.array([r(x) if callable(r) else r for x in t]))
def pas(y, r, mat, h=.012, n=26, prof=None): return soustruh(hladky(prof or [(y - h, r), (y - h * .8, r * 1.22), (y - h * .25, r * 1.14), (y, r * 1.34), (y + h * .25, r * 1.14), (y + h * .8, r * 1.22), (y + h, r)], 3), mat, n)

# ---------- válečník: těžké temné železo, rudá kůže, trny
def valecnik_mec():
    o = [cepel(.085, .70, lambda t: curve([(0, .029), (.12, .0255), (.55, .031), (.8, .036), (1, .03)], t), .0062, 'cepelT', zlab=.3, hrot=.2, brit=.34, zuby=lambda t, s: .007 * max(0, 1 - abs(t - .1) / .035) + (.004 * max(0, 1 - abs(t - .2) / .02) if s > 0 else 0))]
    for s in (1, -1): o += [rameno(oblouk((0, .074, .006 * s), (0, .078, .055 * s), (0, .112, .094 * s), 16), lambda t: .0125 * (1 - t) ** .6 + .0008, lambda t: .0115 * (1 - t)**.45 + .0006, 'tmavy'), nyt(.0052, 'bronz').turn((0, 0, 1), -math.pi / 2).move(.0115, .0745, .026 * s), nyt(.0052, 'bronz').turn((0, 0, 1), math.pi / 2).move(-.0115, .0745, .026 * s)]
    o += [soustruh([(.058, .012), (.064, .019), (.088, .021), (.094, .013)], 'tmavy', 8, .78)]; o[-1].flat = True
    return o + jilec(-.058, .058, .0158, 'kuzeR', 'bronz', [soustruh([(-.108, 0), (-.104, .008), (-.096, .016), (-.082, .021), (-.07, .017), (-.06, .012)], 'tmavy', 6, .8)], 11)
def valecnik_velky():
    o = [cepel(.10, 1.16, lambda t: curve([(0, .030), (.08, .034), (.16, .058), (.45, .050), (.78, .062), (1, .045)], t), .0085, 'cepelT', zlab=.42, hrot=.2, brit=.3, n=70, zuby=lambda t, s: .020 * max(0, 1 - abs(t - .165) / .03) + (.011 * max(0, 1 - ((t * 9) % 1) * 1.25) if s < 0 and .28 < t < .74 else 0))]
    o += [cepel(.10, .42, lambda t: .017 * (1 - .5 * t), .0125, 'tmavy', hrot=.3, brit=.5)]
    for s in (1, -1):
        o += [roh(oblouk([(0, .088, .012 * s), (0, .078, .07 * s), (0, .105, .135 * s), (0, .175, .155 * s)], 0, 0, 22), .0155, 'rohT', vroub=.07), rameno(oblouk((0, .086, .004 * s), (0, .083, .035 * s), (0, .088, .062 * s), 10), lambda t: .019 * (1 - .25 * t), lambda t: .018 * (1 - .15 * t), 'tmavy'), prsten(.0165, .0035, 'bronz').turn((1, 0, 0), math.pi / 2).move(0, .0875, .060 * s)]
        for x in (1, -1): o += [nyt(.006, 'bronz').turn((0, 0, 1), -x * math.pi / 2).move(.0165 * x, .085, .03 * s), drahokam(.0105, .016, 'rubin', 8).turn((0, 0, 1), -x * math.pi / 2).move(.0165 * x, .0875, 0)]
    for y in (-.13, -.02): o += [pas(y, .0162, 'bronz', .009)]
    return o + jilec(-.30, .068, .0165, 'kuzeR', 'bronz', [soustruh([(-.375, 0), (-.365, .007), (-.345, .018), (-.33, .027), (-.315, .022), (-.306, .014)], 'tmavy', 8, .85)] + [roh(oblouk((0, -.33, .016 * s), (0, -.345, .034 * s), (0, -.375, .030 * s), 10), .008, 'tmavy') for s in (1, -1)], 30)
def valecnik_stit():
    R = .34; f = lambda u, v: np.stack([np.sin(u * TAU) * v * R, np.cos(u * TAU) * v * R, .085 * (1 - (v * .98)**2)**.8 + .01], -1); o = []
    o.append(plat(lambda u, v: f(u, .05 + v * .95), 96, 14, 'prkna', open=(0, 0, 0, 1), closed=True, lem=.003, vyska=0, tl=.014, relief=lambda u, v, e: 0 * u).flip())
    ob = plat(lambda u, v: f(u, .84 + v * .17) + np.array([0, 0, .005]), 96, 3, 'obruc', open=(0, 0, 1, 1), closed=True, lem=.007, vyska=.0028, tl=.008).flip(); o.append(ob)
    for i in range(12): a = (i + .5) / 12 * TAU; p = f(np.array(a / TAU), np.array(.925)); o.append(nyt(.0095, 'bronz').turn((1, 0, 0), math.pi / 2 - .0).move(*(p + V(0, 0, .006))))
    for i in range(4):
        a = i / 4 * TAU; c, s = math.cos(a), math.sin(a); t = np.linspace(0, 1, 2); g = lambda u, v, a=a: (lambda r, w: np.stack([np.sin(a) * r + np.cos(a) * w, np.cos(a) * r - np.sin(a) * w, .085 * (1 - np.minimum(.98, np.hypot(r, w) / R * .98)**2)**.8 + .0175], -1))((.07 + v * .225) , (u - .5) * (.052 - .018 * np.sin(v * 3.1))); o.append(plat(g, 5, 10, 'obruc', lem=.006, vyska=.0022, tl=.007).flip())
        for r in (.13, .26): o.append(nyt(.0068, 'bronz').turn((1, 0, 0), math.pi / 2).move(math.sin(a) * r, math.cos(a) * r, .085 * (1 - (r / R)**2)**.8 + .019))
    o.append(soustruh(hladky([(0, .088), (.006, .086), (.012, .074), (.035, .060), (.055, .036), (.066, .019)], 4), 'tmavy', 32).turn((1, 0, 0), math.pi / 2).move(0, 0, .083)); o.append(soustruh([(0, .020), (.03, .014), (.088, 0)], 'ocel', 4).turn((1, 0, 0), math.pi / 2).move(0, 0, .146)); o[-1].flat = True
    for i in range(8): a = i / 8 * TAU; o.append(nyt(.006, 'bronz').turn((1, 0, 0), math.pi / 2).move(math.cos(a) * .078, math.sin(a) * .078, .093))
    return o + zadni()
def zadni(y=0.):
    """Rub štítu: madlo a řemen na předloktí."""
    return [tah(oblouk([(-.05, y + .09, .012), (-.045, y + .09, -.03), (.045, y + .09, -.03), (.05, y + .09, .012)], 0, 0, 16), kruh(12), 'kuzeH', .0115), tah(oblouk([(-.06, y - .09, .012), (-.055, y - .09, -.05), (.055, y - .09, -.05), (.06, y - .09, .012)], 0, 0, 18), [[1, 0], [.8, 1], [-.8, 1], [-1, 0], [-.8, -1], [.8, -1]], 'kuzeH', np.tile([[.02, .0025]], (18, 1)), up=(0, 1, 0))]

# ---------- paladin: leštěná ocel, zlato, modrý smalt, znak slunce
def paladin_mec():
    o = [cepel(.088, .74, lambda t: curve([(0, .0245), (.1, .0235), (.7, .0215), (1, .018)], t), .0055, 'cepelR', zlab=.38, hrot=.14, brit=.26, n=60)]
    for s in (1, -1):
        for d in pera(5, .098, .0125, 'zlato', 1.0, .0026): o.append(d.turn((0, 1, 0), -math.pi / 2 if s > 0 else math.pi / 2).move(0, .070, .010 * s))
        for d in pera(5, .098, .0125, 'zlato', 1.0, -.0026): o.append(d.turn((0, 1, 0), -math.pi / 2 if s > 0 else math.pi / 2).move(0, .070, .010 * s))
        o += [drahokam(.0115, .013, 'safir', 10).turn((0, 0, 1), -s * math.pi / 2).move(.0125 * s, .078, 0), prsten(.0125, .0022, 'zlato', 28, 8).turn((0, 0, 1), math.pi / 2).move(.0135 * s, .078, 0)]
    o.append(soustruh(hladky([(.056, .012), (.062, .019), (.078, .0225), (.094, .018), (.108, .010), (.118, .004)], 4), 'zlato', 28, .68))
    return o + jilec(-.058, .056, .0152, 'kuzeM', 'zlato', [soustruh(hladky([(-.108, 0), (-.106, .006), (-.098, .0165), (-.084, .0205), (-.072, .016), (-.062, .011)], 4), 'zlato', 28, .7)] + [drahokam(.0085, .009, 'safir', 8).turn((0, 0, 1), -s * math.pi / 2).move(.0125 * s, -.085, 0) for s in (1, -1)], 13)
def paladin_kladivo():
    o = [tyc(-.44, .70, lambda t: .0155 + .002 * t, 'drevoT'), omotavka(-.36, -.16, .0172, 'kuzeM', .9, 20), omotavka(-.08, .10, .0172, 'kuzeM', .9, 18)]
    for y in (-.375, -.145, -.095, .115, .30, .46): o.append(pas(y, .0172, 'zlato', .012))
    o.append(soustruh(hladky([(-.50, 0), (-.495, .008), (-.48, .018), (-.462, .024), (-.445, .019), (-.43, .0165)], 4), 'zlato', 24))
    def kv(h, s, r=.35): a = np.linspace(0, TAU, 33)[:-1]; c, q = np.cos(a), np.sin(a); return np.stack([np.sign(c) * np.abs(c)**r * h, np.sign(q) * np.abs(q)**r * s], -1)
    z = np.array([-.118, -.112, -.100, -.080, -.074, -.052, -.046, 0, .046, .052, .074, .080, .100, .112, .118]); k = np.array([.84, .97, 1.02, 1.02, .90, .86, .78, .74, .78, .86, .90, 1.02, 1.02, .97, .84]); hl = tah(np.stack([0 * z, 0 * z + .60, z], -1), kv(.058, .070), 'ocel', k, up=(1, 0, 0)); o.append(hl)
    for s in (1, -1):
        for q, w in ((.077, 1.07), (.049, .95)): o.append(tah(np.array([[0, .60, (q - .006) * s], [0, .60, (q - .004) * s], [0, .60, (q + .004) * s], [0, .60, (q + .006) * s]]), kv(.058, .070), 'zlato', [w * .96, w, w, w * .96], up=(1, 0, 0)))
        o.append(soustruh(hladky([(0, .036), (.004, .034), (.007, .022), (.006, .01), (.012, 0)], 3), 'zlato', 24).turn((1, 0, 0), s * math.pi / 2).move(0, .60, .1175 * s))
        for d in slunce(.060, 'zlato', 16, .0045): o.append(d.turn((0, 1, 0), s * math.pi / 2).move(.0425 * s, .60, 0))
        o.append(drahokam(.0125, .014, 'safir', 10).turn((0, 0, 1), -s * math.pi / 2).move(.049 * s, .60, 0))
        for d in pera(5, .085, .0125, 'zlato', 1.1, .0024 * s): o.append(d.turn((0, 1, 0), -s * math.pi / 2).move(0, .675, .012 * s))
    return o + [soustruh(hladky([(.50, .0175), (.515, .027), (.53, .030), (.545, .024)], 4), 'zlato', 24), soustruh(hladky([(.655, .03), (.67, .034), (.685, .026), (.70, .017), (.735, .011), (.775, 0)], 4), 'zlato', 24)]
def paladin_stit():
    H0, H1 = .40, .46; W = lambda y: curve([(-.46, .004), (-.36, .085), (-.2, .172), (0, .225), (.18, .245), (.33, .238), (.40, .205)], y)
    def f(u, v, k=1., z=0., p=0.): y = -H1 * k + (H0 + H1) * k * v; w = W(np.clip(y / k, -H1, H0)) * k; x = (u * 2 - 1) * w; top = .05 * (np.abs(u * 2 - 1)**2) * ss(.6, 1, v) * k; return np.stack([x, y + top * 1., .075 * (1 - (x / .25)**2 * .75 - (y / .5)**2 * .45) + z + p * np.exp(-(x / .012)**2)], -1)
    o = [plat(lambda u, v: f(u, v, 1, 0, .006), 26, 34, 'stitP', lem=.027, vyska=.005, tl=.011), plat(lambda u, v: f(u, v, .64, .0075, .004) + np.array([0, .018, 0]), 20, 26, 'stitO', lem=.014, vyska=.003, tl=.006)]
    for d in slunce(.108, 'zlato', 16, .0062): o.append(d.move(0, .06, .0935))
    o += [drahokam(.021, .020, 'safir', 12).turn((1, 0, 0), math.pi / 2).move(0, .06, .104), prsten(.0225, .0035, 'zlato').turn((1, 0, 0), math.pi / 2).move(0, .06, .105)]
    for s in (1, -1):
        for d in pera(6, .165, .019, 'zlato', .95, .0035): o.append((d if s > 0 else d.scale(-1, 1, 1)).move(.03 * s, .295, .066))
        for y in (.30, .12, -.06, -.22): w = W(y) - .0135; o.append(nyt(.0062, 'zlato').turn((1, 0, 0), math.pi / 2).move(w * s, y, .075 * (1 - (w / .25)**2 * .75 - (y / .5)**2 * .45) + .005))
    return o + zadni()

# ---------- mág: půlnoční modř, stříbro, ledové krystaly
def mag_hul():
    o = [tyc(-.95, .46, lambda t: .0118 + .0030 * t, 'drevoT'), omotavka(-.10, .10, .0155, 'kuzeM', .95, 18), soustruh(hladky([(-1.0, 0), (-.985, .006), (-.95, .0135), (-.93, .0165), (-.915, .0128)], 4), 'stribro', 20)]
    for y in (-.115, .115, .30, .44): o.append(pas(y, .0150, 'stribro', .011))
    for k in range(3):
        a = np.linspace(0, 1, 40); q = k * TAU / 3 + a * 7.; r = .0168 + .014 * np.sin(a * 3.14)**2 * (a > .5); o.append(tah(np.stack([np.cos(q) * r, .30 + a * .16, np.sin(q) * r], -1), kruh(8), 'stribro', .0024 + .001 * np.sin(a * 3.14)))
    t = np.linspace(-.1, 1.1, 60); a = -2.35 + t * 4.7 - math.pi / 2 - .0; R = .115; c = np.stack([0 * a, .595 + np.sin(a - math.pi / 2 + math.pi / 2) * R, np.cos(a) * R], -1); th = np.clip(np.sin(np.clip(t, 0, 1) * math.pi), 0, 1)**.6; c[:, 1] = .60 - np.cos(-2.5 + t * 5.) * R; c[:, 2] = np.sin(-2.5 + t * 5.) * R; o.append(tah(c, [[1, 0], [.6, .55], [0, 1], [-.6, .55], [-1, 0], [-.6, -.55], [0, -1], [.6, -.55]], 'stribro', np.stack([.0006 + .0095 * th, .0008 + .024 * th], -1), up=(1, 0, 0)))
    o += [krystal(.026, .115, 'zMag', 6, .42, 3).move(0, .572, 0), soustruh(hladky([(.45, .014), (.47, .022), (.492, .026), (.505, .018)], 4), 'stribro', 24)]
    for s in (1, -1): o += [krystal(.0085, .052, 'zMag', 6, .5, 5).turn((1, 0, 0), s * .55).move(0, .712, .070 * s), krystal(.0065, .036, 'zMag', 6, .5, 7).turn((1, 0, 0), s * 1.3).move(0, .65, .118 * s), soustruh(hladky([(0, .009), (.006, .0115), (.012, .008)], 3), 'stribro', 14).turn((1, 0, 0), s * .55).move(0, .699, .061 * s)]
    for k in range(4): a = k * TAU / 4 + .78; o.append(roh(oblouk((math.cos(a) * .018, .495, math.sin(a) * .018), (math.cos(a) * .038, .53, math.sin(a) * .038), (math.cos(a) * .026, .585, math.sin(a) * .026), 12), .0052, 'stribro'))
    return o
def mag_hulka():
    o = [tyc(-.075, .25, lambda t: .0092 - .0042 * t, 'drevoT', n=16), omotavka(-.06, .05, .0098, 'kuzeM', .95, 12), pas(.058, .0098, 'stribro', .008), pas(-.066, .0098, 'stribro', .007), krystal(.0085, .03, 'zMag', 6, .5, 2).turn((1, 0, 0), math.pi).move(0, -.078, 0), krystal(.0125, .066, 'zMag', 6, .45, 1).move(0, .262, 0)]
    for k in range(2): a = np.linspace(0, 1, 70); q = k * math.pi + a * 15; r = .0100 - .0028 * a + .010 * ss(.82, 1, a) * np.sin(ss(.8, 1, a) * 2.6); o.append(tah(np.stack([np.cos(q) * r, .065 + a * .215, np.sin(q) * r], -1), kruh(8), 'stribro', .0019 * (1 - a * .35)))
    return o
def kniha(desky, kov, zare, ozdoba):
    """Otevřená kniha: hřbet podél y, líc míří do +z. Díly: 0 hřbet, 1 levá deska, 2 pravá deska, 3 otáčený list."""
    W, H, o = .150, .225, {0: [], 1: [], 2: [], 3: []}; o[0].append(plat(lambda u, v: np.stack([(u - .5) * .034, (v - .5) * H, -.009 - .006 * np.cos((u - .5) * 3.0)], -1), 8, 8, desky, lem=.004, vyska=.0008, tl=.004).flip())
    for y in (-.075, -.026, .026, .075): o[0].append(tah(np.array([[-.017, y, -.0125], [-.009, y, -.0165], [0, y, -.0178], [.009, y, -.0165], [.017, y, -.0125]]), kruh(8), kov, .0032))
    for k, s in ((1, 1), (2, -1)):
        g = lambda u, v: np.stack([(.014 + u * W), (v - .5) * H, -.010 + 0 * u], -1); d = plat(g, 12, 16, desky, lem=.0115, vyska=.0016, tl=.0045).flip(); q = [d]
        pg = lambda u, v: np.stack([(.002 + u * (W + .002)), (v - .5) * (H - .014), -.006 + .0205 * np.sin(np.clip(u * 1.25 + .12, 0, 1) * math.pi / 2) * (1 - .22 * u**2)], -1); q.append(plat(pg, 16, 10, 'papir', open=(0, 1, 1, 1), lem=.002, vyska=0, kulata=.0006, tl=.0155)); e = q[-1]; top = e.v[:, 2].max()
        rim = [i for i in range(len(e.f)) if min(e.edge[list(e.f[i])]) <= .0 and max(e.edge[list(e.f[i])]) < .0045]; e.mat = ['orizka' if i in set(rim) else m for i, m in enumerate(e.mat)]
        for a, b in ((0, 0), (1, 0), (1, 1), (0, 1)):
            if a: c = V(.014 + W - .010, (b - .5) * (H - .020), -.0155); q.append(soustruh(hladky([(0, .012), (.002, .0115), (.004, .005), (.0055, 0)], 3), kov, 4).turn((0, 1, 0), 0).turn((1, 0, 0), -math.pi / 2).move(*c)); q.append(nyt(.0036, kov).turn((1, 0, 0), -math.pi / 2).move(*(c + V(0, 0, -.004))))
        if s > 0: q += [x.turn((0, 1, 0), math.pi).move(.014 + W / 2, 0, -.0125) for x in ozdoba()]
        o[k] = q if s > 0 else [x.scale(-1, 1, 1) for x in q]
    o[3].append(plat(lambda u, v: np.stack([.002 + u * (W - .004), (v - .5) * (H - .018), .010 + .012 * np.sin(u * 2.4)], -1), 14, 8, 'papir', open=(0, 1, 1, 1), lem=.001, vyska=0, kulata=0, tl=.0004)); return o
def mag_kniha(): return kniha('deskyM', 'stribro', 'zMag', lambda: [prsten(.032, .0032, 'stribro').turn((1, 0, 0), math.pi / 2), drahokam(.018, .014, 'zMag', 8).turn((1, 0, 0), math.pi / 2)] + [roh(oblouk((math.cos(a) * .032, math.sin(a) * .032, 0), (math.cos(a + .2) * .046, math.sin(a + .2) * .046, .002), (math.cos(a + .1) * .058, math.sin(a + .1) * .058, 0), 8), .0035, 'stribro') for a in np.arange(8) / 8 * TAU])

# ---------- čaroděj (sorcerer): černý kov, zlato, žhavé uhlí
def carodej_hul():
    o = []
    for k in range(3): a = np.linspace(0, 1, 120); q = k * TAU / 3 + a * 26; r = .0085 + .0012 * np.sin(a * 40); o.append(tah(np.stack([np.cos(q) * r, -.93 + a * 1.40, np.sin(q) * r], -1), kruh(10), 'cerny', .0072))
    o += [omotavka(-.10, .10, .0165, 'kuzeC', .95, 17), soustruh([(-1.03, 0), (-.96, .010), (-.93, .0175), (-.90, .0125)], 'zlato', 6)]; o[-1].flat = True
    for y in (-.118, .118, .33): o.append(pas(y, .0168, 'zlato', .011))
    o += [soustruh(hladky([(.44, .015), (.46, .027), (.475, .030), (.49, .022), (.51, .027), (.525, .020)], 4), 'zlato', 24), koule(.048, 'zOhen', 28, 18).move(0, .60, 0)]
    for k in range(5): a = k * TAU / 5 + .3; c, s = math.cos(a), math.sin(a); o.append(roh(oblouk([(c * .018, .505, s * .018), (c * .058, .535, s * .058), (c * .066, .60, s * .066), (c * .044, .665, s * .044), (c * .030, .735 + .02 * (k % 2), s * .030)], 0, 0, 22), .0105, 'cerny', vroub=.10)); o.append(roh(oblouk((c * .060, .548, s * .060), (c * .085, .545, s * .085), (c * .104, .572, s * .104), 10), .0062, 'cerny')); o.append(prsten(.0098, .0022, 'zlato', 18, 6).turn((0, 1, 0), -a).turn((c * 0 + s, 0, -c), .25).move(c * .064, .575, s * .064))
    return o
def carodej_hulka():
    o = [omotavka(-.062, .05, .0102, 'kuzeC', .95, 11), pas(.058, .0102, 'zlato', .009), pas(-.068, .0102, 'zlato', .008), soustruh([(-.112, 0), (-.095, .006), (-.078, .0115), (-.07, .008)], 'cerny', 6), koule(.0125, 'zOhen', 16, 10).move(0, .262, 0)]
    for k in range(3): a = np.linspace(0, 1, 60); q = k * TAU / 3 + a * 9; r = .0055 * (1 - .4 * a) + .0165 * ss(.72, .9, a) * (1 - ss(.9, 1, a) * .75); o.append(roh(np.stack([np.cos(q) * r, .06 + a * .255, np.sin(q) * r], -1), .0058, 'cerny', .0012))
    return o
def oko(): return [soustruh(hladky([(0, .030), (.003, .029), (.006, .022), (.005, .019)], 3), 'zlato', 30).turn((1, 0, 0), math.pi / 2), koule(.0165, 'zOhen', 18, 10).scale(1, 1, .55).move(0, 0, .004)] + [roh(oblouk((0, .026, .002), (s * .012, .045, .004), (s * .004, .072, .001), 10), .0045, 'zlato').turn((0, 0, 1), a) for a in np.arange(4) / 4 * TAU for s in (1,)]
def carodej_kniha(): return kniha('deskyC', 'zlato', 'zOhen', oko)

# ---------- vyvolávač: hvězdný glóbus, prstence z temného stříbra, fialové krystaly
def obruc(R, s, v, mat='temneS', zar='zFial', n=64):
    """Plochý prstenec ležící v rovině x–z se svítící drážkou po vnějším obvodu."""
    a = np.arange(n) / n * TAU; c = np.stack([np.cos(a) * R, 0 * a, np.sin(a) * R], -1); sec = [[-v, -s], [-v * .7, -s * 1.15], [v * .7, -s * 1.15], [v, -s], [v, s], [v * .55, s * 1.2], [v * .42, s * .7], [-v * .42, s * .7], [-v * .55, s * 1.2], [-v, s]]
    return [tah(c, sec, mat, up=(0, 1, 0), closed=True), tah(c + norm(c) * s * .78, kruh(6, v * .34, s * .22), zar, up=(0, 1, 0), closed=True), tah(c - norm(c) * s * .78, kruh(6, v * .34, s * .22), zar, up=(0, 1, 0), closed=True)]
def retizek(p, l, mat, kam, n=None):
    """Řetízek z oček, na konci krystal."""
    n = n or int(l / .0085); o = [prsten(.0044, .0011, mat, 12, 5, .9).turn((1, 0, 0), math.pi / 2).turn((0, 1, 0), (i % 2) * math.pi / 2).scale(.8, 1.25, .8).move(p[0], p[1] - i * .0085, p[2]) for i in range(n)]; y = p[1] - n * .0085; return o + [soustruh(hladky([(y - .008, .0062), (y - .004, .0068), (y + .002, .004), (y + .006, .0012)], 3), mat, 12).move(p[0], 0, p[2]), krystal(kam, kam * 3.4, 'zFial', 6, .5, int(l * 1000)).turn((1, 0, 0), math.pi).move(p[0], y - .007 - kam * .6, p[2])]
def trojlist(n=25): a = np.linspace(0, TAU, n)[:-1]; return np.stack([np.cos(a), np.sin(a)], -1) * (1 + .13 * np.cos(a * 3))[:, None]
def vyvolavac_hul():
    t = np.linspace(0, 1, 110); o = [tah(np.stack([0 * t, -.93 + 1.37 * t, 0 * t], -1), trojlist(), 'drevoC', .0118 + .0028 * t, twist=t * 15)]
    o += [omotavka(-.10, .10, .0160, 'kuzeV', .95, 17), soustruh(hladky([(-1.0, 0), (-.99, .005), (-.965, .0115), (-.945, .019), (-.925, .0165), (-.91, .0125)], 4), 'temneS', 24)]
    for y in (-.116, .116): o.append(pas(y, .0160, 'temneS', .010))
    o += [soustruh(hladky([(.405, .0150), (.415, .024), (.428, .0265), (.436, .019), (.446, .0165), (.455, .0215), (.466, .018), (.476, .010), (.480, 0)], 4), 'temneS', 28)]; Y = .605
    for s in (1, -1): o.append(rameno(oblouk([(0, .440, .012 * s), (0, .468, .060 * s), (0, .530, .112 * s), (0, Y, .1275 * s)], 0, 0, 24), lambda t: .0085 - .003 * t, lambda t: .0055 - .0012 * t, 'temneS')); o += [koule(.0092, 'temneS', 14, 9).move(0, Y, .1275 * s), drahokam(.0052, .006, 'zFial', 8).turn((1, 0, 0), s * math.pi / 2).move(0, Y, .136 * s)]
    for R, s, v, os_, u in ((.116, .0034, .0078, (0, 0, 1), 1.12), (.094, .0030, .0064, (1, 0, .25), .95), (.071, .0027, .0054, (.55, 0, 1), -.75)): o += [d.turn(os_, u).move(0, Y, 0) for d in obruc(R, s, v)]
    o += [krystal(.021, .052, 'zFial', 8, .55, 3).move(0, Y, 0), krystal(.021, .052, 'zFial', 8, .55, 3).turn((1, 0, 0), math.pi).move(0, Y, 0)]
    for k in range(4): w = k * TAU / 4 + .5; o.append(koule(.0042 + .001 * (k % 2), 'zFial', 10, 7).move(math.cos(w) * .046, Y + .018 * math.sin(w * 2 + 1), math.sin(w) * .046))
    for k, l in enumerate((.060, .095, .045)): w = k * TAU / 3 + .5; o += retizek((math.cos(w) * .0275, .421, math.sin(w) * .0275), l, 'temneS', .0055)
    return o
def vyvolavac_hulka():
    t = np.linspace(0, 1, 50); o = [tah(np.stack([0 * t, .055 + .155 * t, 0 * t], -1), trojlist(19), 'drevoC', .0088 - .0034 * t, twist=t * 9), omotavka(-.062, .05, .0100, 'kuzeV', .95, 12), pas(.058, .0100, 'temneS', .008), pas(-.068, .0100, 'temneS', .008), krystal(.0078, .024, 'zFial', 6, .5, 2).turn((1, 0, 0), math.pi).move(0, -.080, 0), soustruh(hladky([(.200, .0058), (.206, .0098), (.212, .0082), (.220, .0045), (.224, 0)], 4), 'temneS', 20)]; Y = .262
    for s in (1, -1): o.append(rameno(oblouk((0, .210, .005 * s), (0, .226, .026 * s), (0, Y, .0375 * s), 14), lambda t: .0036 - .001 * t, lambda t: .0026, 'temneS'))
    for R, os_, u in ((.0355, (0, 0, 1), 1.2), (.0265, (1, 0, .3), 1.)): o += [d.turn(os_, u).move(0, Y, 0) for d in obruc(R, .0016, .0034, n=40)]
    return o + [krystal(.0088, .020, 'zFial', 8, .55, 4).move(0, Y, 0), krystal(.0088, .020, 'zFial', 8, .55, 4).turn((1, 0, 0), math.pi).move(0, Y, 0)]
def kruhy_():
    q = [d.turn((1, 0, 0), math.pi / 2) for R in (.060, .040) for d in obruc(R, .0022, .0030, n=56)] + [koule(.0135, 'zFial', 16, 10).scale(1, 1, .6)]
    for k in range(6): a = k * TAU / 6; q.append(rameno(np.array([[math.cos(a) * .016, math.sin(a) * .016, 0], [math.cos(a) * .028, math.sin(a) * .028, .0012], [math.cos(a) * .058, math.sin(a) * .058, 0]]), lambda t: .0030 - .0012 * t, lambda t: .0016, 'temneS', up=(0, 0, 1))); q.append(koule(.0046, 'temneS', 10, 7).move(math.cos(a) * .060, math.sin(a) * .060, .001))
    return q
def vyvolavac_kniha(): return kniha('deskyV', 'temneS', 'zFial', kruhy_)

# ---------- lučištník
def lucistrelec_luk():
    """Reflexní luk; ramena ohýbá až hra, kreslí se napnutý bez natažení. Šíp leží u osy z = 0, tětiva je na straně −z."""
    o = []
    for s in (1, -1):
        t = np.linspace(0, 1, 44); y = s * (.045 + .69 * t); z = .012 - .20 * t**2.1 + .115 * ss(.74, 1.08, t) ; w = .0165 * (1 - t)**.45 + .0068; h = .0115 * (1 - .45 * t) + .002; c = np.stack([0 * t, y, z], -1); o.append(tah(c, [[1, .25], [.7, .9], [0, 1.15], [-.7, .9], [-1, .25], [-.85, -.7], [0, -.9], [.85, -.7]], 'drevoS', np.stack([w, h], -1), up=(1, 0, 0), par_k=1)); o.append(tah(c[4:-3] + V(0, 0, .0092) * (1 - .5 * t[4:-3, None]), [[1, 0], [.6, .7], [-.6, .7], [-1, 0]], 'rohT', np.stack([w[4:-3] * .62, h[4:-3] * .42], -1), up=(1, 0, 0)))
        T = norm(c[-1] - c[-3]); o.append(roh(oblouk(tuple(c[-1] - T * .012), tuple(c[-1] + T * .022), tuple(c[-1] + T * .05 + V(0, 0, .014)), 12), .0084, 'kost'))
        for q in (.16, .46, .72): i = int(q * 43); o.append(tah(np.stack([c[i] + (c[i + 1] - c[i]) * k for k in (-.9, -.7, .7, .9)]), [[1, .3], [.7, 1], [0, 1.25], [-.7, 1], [-1, .3], [-.85, -.8], [0, -1], [.85, -.8]], 'mosaz', np.array([[w[i] * 1.0, h[i] * 1.0], [w[i] * 1.16, h[i] * 1.2], [w[i] * 1.16, h[i] * 1.2], [w[i], h[i]]]), up=(1, 0, 0)))
        o.append(omotavka(.052, .098, .0172, 'kuzeH', 1., 7) if s > 0 else omotavka(-.098, -.052, .0172, 'kuzeH', 1., 7)); o[-1].v[:, 2] = (o[-1].v[:, 2]) * .82 + .010
    g = omotavka(-.060, .060, .0165, 'kuzeH', .85, 12); g.v[:, 2] += .010; o.append(g); o += [prsten(.0168, .003, 'mosaz', 26, 8).move(0, .056, .010), prsten(.0168, .003, 'mosaz', 26, 8).move(0, -.056, .010)]; return o
def lucistrelec_kuse():
    """Kuše: pažba podél z (dopředu), ramena podél x. Dlaň drží rukojeť u spouště v počátku."""
    zz = np.array([-.33, -.325, -.27, -.18, -.10, -.05, .0, .10, .25, .38, .405, .41]); yy = np.array([.018, .018, .030, .046, .056, .060, .062, .062, .062, .062, .062, .062]); hh = np.array([.036, .044, .047, .034, .024, .025, .027, .024, .0215, .020, .018, .012]); ww = np.array([.012, .0155, .0165, .0155, .0165, .0195, .0205, .0195, .0175, .0175, .0165, .012]); t = np.linspace(-.33, .41, 50); C = np.stack([0 * t, np.interp(t, zz, yy), t], -1); a = np.linspace(0, TAU, 21)[:-1]; sec = np.stack([np.sign(np.cos(a)) * np.abs(np.cos(a))**.55, np.sign(np.sin(a)) * np.abs(np.sin(a))**.55], -1); o = [tah(C, sec, 'drevoT', np.stack([np.interp(t, zz, ww), np.interp(t, zz, hh)], -1), up=(1, 0, 0))]
    o.append(tah(np.array([[0, .034, .004], [0, .014, .0], [0, -.03, -.012], [0, -.064, -.024], [0, -.074, -.027]]), sec, 'drevoT', np.array([[.0155, .021], [.0150, .0165], [.0155, .0175], [.0165, .0195], [.013, .016]]), up=(1, 0, 0))); o.append(omotavka(-.055, .012, .0178, 'kuzeH', .9, 7)); o[-1].v[:, 2] += -.006 - (.0 - o[-1].v[:, 1]) * .30
    o += [tah(np.array([[0, .0835, .02], [0, .0835, .40]]), [[1, 0], [1, .5], [.25, .5], [.2, -.1], [-.2, -.1], [-.25, .5], [-1, .5], [-1, 0]], 'mosaz', [[.0125, .0075]] * 2, up=(1, 0, 0)), tah(oblouk((0, .032, .028), (0, .012, .034), (0, .000, .026), 10), kruh(8), 'tmavy', .0034), tah(oblouk([(0, .036, .070), (0, .004, .066), (0, -.008, .036), (0, -.004, .012)], 0, 0, 16), [[1, 0], [.7, 1], [-.7, 1], [-1, 0], [-.7, -1], [.7, -1]], 'mosaz', [[.006, .0018]] * 16, up=(1, 0, 0)), koule(.0125, 'kost', 14, 9).scale(1, 1, .8).move(0, .083, .022)]
    for s in (1, -1):
        u = np.linspace(0, 1, 34); c = np.stack([s * (.008 + .345 * u), .070 + .0 * u, .375 - .115 * u**1.9 + .03 * ss(.8, 1.1, u)], -1); w = .0195 * (1 - u * .58); h = .0098 * (1 - u * .5); o.append(tah(c, [[1, 0], [.8, .8], [0, 1], [-.8, .8], [-1, 0], [-.8, -.8], [0, -1], [.8, -.8]], 'ocel', np.stack([w, h], -1), up=(0, 1, 0))); o.append(roh(oblouk(tuple(c[-3]), tuple(c[-1]), tuple(c[-1] + V(s * .022, 0, .012)), 8), .0092, 'mosaz'))
        for q in (.10, .30): i = int(q * 33); o.append(tah(np.stack([c[i] + (c[i + 1] - c[i]) * k for k in (-1.1, -.8, .8, 1.1)]), [[1, 0], [.8, .9], [0, 1.1], [-.8, .9], [-1, 0], [-.8, -.9], [0, -1.1], [.8, -.9]], 'mosaz', np.array([[w[i], h[i]], [w[i] * 1.12, h[i] * 1.25], [w[i] * 1.12, h[i] * 1.25], [w[i], h[i]]]), up=(0, 1, 0)))
        o.append(plat(lambda a, b, s=s: np.stack([0 * a + s * (.0192), .045 + .034 * b + .006 * np.sin(a * 3.1) * (b - .5), .02 + a * .11], -1), 8, 4, 'mosaz', lem=.003, vyska=.0008, tl=.002) if s < 0 else plat(lambda a, b, s=s: np.stack([0 * a + s * (.0192), .045 + .034 * b + .006 * np.sin(a * 3.1) * (b - .5), .02 + a * .11], -1), 8, 4, 'mosaz', lem=.003, vyska=.0008, tl=.002).flip())
    o += [tah(oblouk([(.022, .062, .400), (.030, .062, .440), (0, .062, .468), (-.030, .062, .440), (-.022, .062, .400)], 0, 0, 28), kruh(10), 'tmavy', .0052)]
    for z in (.352, .392): o.append(tah(np.array([[0, .066, z - .009], [0, .066, z - .007], [0, .066, z + .007], [0, .066, z + .009]]), sec, 'kuzeH', [[.0235, .0270], [.0245, .0285], [.0245, .0285], [.0235, .0270]], up=(1, 0, 0)))
    return o
def sip_(l, hrot, kridla, r=.0040):
    o = [tah(np.array([[0, 0, 0], [0, .01, 0], [0, l, 0]]), kruh(10), 'drevoS', r), soustruh([(l - .012, r * 1.05), (l - .01, r * 1.6), (l + .006, r * 1.5), (l + .008, r)], 'mosaz', 12)]; b = cepel(l, hrot, lambda t: .0125 * (1 - t * .15) * (.35 + .65 * min(1, t * 5)), .0032, 'ocel', hrot=.85, brit=.5, n=8); o += [b, b.copy().turn((0, 1, 0), math.pi / 2), soustruh([(-.006, r * .8), (-.004, r * 1.35), (.006, r * 1.3), (.008, r)], 'kost', 10)]
    for k in range(3): a = k * TAU / 3; f = lambda u, v: np.stack([(r + v * .0165 * np.clip(np.sin(np.clip(u * 1.15 + .02, 0, 1) * math.pi), 0, 1)**.5 * (1 - .45 * u)), .016 + u * kridla + v * -.012, .0016 * np.sin(u * 5) * v], -1); d = plat(f, 10, 4, 'pero', lem=.001, vyska=0, kulata=0, tl=.0006); o.append(d.turn((0, 1, 0), a))
    return o
def sip(): return sip_(.80, .05, .12)
def sipka(): return sip_(.34, .042, .07, .0048)
def toulec():
    o = [soustruh(hladky([(-.36, 0), (-.358, .030), (-.335, .040), (-.1, .046), (.14, .052), (.175, .054)], 4), 'kuzeH', 30, .78)]
    for y, r in ((-.325, .0405), (-.06, .0475), (.165, .0545)): o.append(soustruh(hladky([(y - .016, r), (y - .013, r * 1.06), (y, r * 1.04), (y + .013, r * 1.06), (y + .016, r)], 3), 'mosaz' if y > .1 or y < -.3 else 'kuzeR', 30, .78))
    return o + [soustruh([(.172, .052), (.10, .046), (-.1, .04)], 'kuzeH', 24, .78).flip()] + [listek((0, -.02 + k * .05, .037 + .002 * k), (.35 * s, .8, .1), (0, 0, 1), .07, .016, 'mosaz') for k in range(2) for s in (1, -1)]

# ---------- druid: živé dřevo, listí, paroží, jantar
def druid_hul():
    def f(P):
        y = P[..., 1]; t = np.clip((y + .95) / 1.4, 0, 1); cx = .010 * np.sin(y * 7.) + .004 * np.sin(y * 19); cz = .008 * np.sin(y * 5.5 + 1); r = .0128 + .0052 * t + .0016 * np.sin(y * 31) + .004 * np.exp(-((y - .30) / .03)**2) + .0045 * np.exp(-((y + .42) / .025)**2); k = ss(.02, .16, np.abs(y)); d = np.hypot(P[..., 0] - cx * k, P[..., 2] - cz * k) - (r * k + .0145 * (1 - k)); d = smax(d, np.abs(y + .235) - .715, .01)
        for pts, a, b in koreny:
            for i in range(len(pts) - 1): u = i / (len(pts) - 1); w = (i + 1) / (len(pts) - 1); d = smin(d, kaps(P, pts[i], pts[i + 1], lerp(a, b, u), lerp(a, b, w)), .008)
        return d
    koreny = []
    for k in range(5):
        a = k * TAU / 5; c, s = math.cos(a), math.sin(a); q = a + .9; R = .070 + .010 * (k % 2); koreny.append((oblouk([(c * .010, .44, s * .010), (c * .050, .50, s * .050), (math.cos(q) * R, .585, math.sin(q) * R), (math.cos(q + .5) * R * .72, .670, math.sin(q + .5) * R * .72), (math.cos(q + .9) * .024, .722, math.sin(q + .9) * .024)], 0, 0, 13), .0115, .0042))
    for a, h, l in ((.4, .36, .10), (3.3, .31, .085), (5.1, -.45, .05)): c, s = math.cos(a), math.sin(a); koreny.append((oblouk((c * .012, h, s * .012), (c * l * .6, h + l * .45, s * l * .6), (c * l, h + l * 1.15, s * l), 7), .0075, .0028))
    b = telo(f, (-.11, -.96, -.11), (.11, .74, .11), .0048, 'kura', .0009); o = [b, omotavka(-.085, .085, .0172, 'kuzeH', .95, 14), krystal(.027, .095, 'zJan', 7, .4, 2).move(0, .565, 0), krystal(.013, .05, 'zJan', 6, .5, 5).turn((0, 0, 1), .5).move(.018, .548, .006), krystal(.011, .042, 'zJan', 6, .5, 8).turn((0, 0, 1), -.6).move(-.016, .55, -.008)]; g = np.random.default_rng(4)
    for pts, _, _ in koreny[:5]:
        for i in (4, 7, 10, 12): p = pts[i]; out = norm(V(p[0], 0, p[2]) + 1e-6); o.append(listek(p + out * .004, out * .7 + V(*g.uniform(-.6, .6, 3)) + V(0, .5, 0), out + V(0, .5, 0), g.uniform(.030, .050), g.uniform(.009, .014), 'list'))
    for pts, _, _ in koreny[5:]:
        for i in range(3, 7):
            for s in (1, -1): d = norm(pts[i] - pts[i - 1]); o.append(listek(pts[i], d + np.cross(d, V(0, 1, 0)) * s * .9, V(0, 1, 0) + d * .2, g.uniform(.028, .042), .0105, 'list'))
    for s in (1, -1): o.append(tah(oblouk([(.018 * s, .085, .004), (.026 * s, .03, .016), (.022 * s, -.04, .014), (.028 * s, -.11, .012)], 0, 0, 14), kruh(8), 'kuzeH', .0026)); o += [roh(oblouk((.028 * s, -.11, .012), (.030 * s, -.135, .012), (.026 * s, -.16, .018), 8), .0058, 'kost'), koule(.0062, 'zJan', 10, 7).move(.0275 * s, -.108, .012)]
    return o

ZBRANE = {f.__name__: f for f in (valecnik_mec, valecnik_velky, valecnik_stit, paladin_mec, paladin_kladivo, paladin_stit, mag_hul, mag_hulka, mag_kniha, carodej_hul, carodej_hulka, carodej_kniha, vyvolavac_hul, vyvolavac_hulka, vyvolavac_kniha, lucistrelec_luk, lucistrelec_kuse, druid_hul, sip, sipka, toulec)}
_v = zaklad.vzor
def vzor(n, u, v):
    if n == 'pismo': r = X.m('FRACT', v * 118.); w = sum_(190, 'par', (1, .0, 0), 1); w2 = sum_(640, 'par', (1, .55, 0), 2); return xss(.28, .38, r) * xss(.78, .66, r) * xss(.40, .47, w2) * xss(.36, .40, sum_(46, 'par', (1, 2.6, 0), 1) ) * 1.
    return _v(n, u, v)
zaklad.vzor = vzor

o_dily = {}
def postav(jm):
    d = ZBRANE[jm](); casti = None
    if isinstance(d, dict): casti = [k for k in d for _ in d[k]]; d = [x for k in d for x in d[k]]
    d = [ven(q, casti is not None) for q in d]
    o, own = slouc(d, jm); o_dily[jm] = (own, d); return o, (np.array(casti, 'u1')[own] if casti else None)
if __name__ == '__main__':
    root, co, *jm = sys.argv[sys.argv.index('--') + 1:]; jm = jm or list(ZBRANE); out = os.path.join(root, 'vybava'); os.makedirs(out, exist_ok=True)
    if co == 'nahled':
        sc = scena(vz=32); materialy(); svetla(sc, (0, 0, .0), 3.2, 1.); X0 = 0.; W = []
        for j in jm:
            o, _ = postav(j); stoji = 'stit' in j or 'kniha' in j or 'kuse' in j; c = np.array(o.bound_box); lo, hi = c.min(0), c.max(0); stoji = 'stit' in j or 'kniha' in j or 'kuse' in j; o.rotation_euler = (0, 0, 0 if stoji else -math.pi / 2 + .35); w = (hi[0] - lo[0] if stoji else hi[1] - lo[1]) + .09; k = 1 if not ('hulka' in j or 'kniha' in j) else 2.2; w *= k; o.scale = (k, k, k); o.location = (X0 + w / 2 - ((hi[0] + lo[0]) / 2 * k if stoji else 0), 0, -(lo[2] + hi[2]) / 2 * k); X0 += w; W.append((hi[2] - lo[2]) * k)
        H = max(W) * 1.08; snimek(sc, os.path.join(root, 'blender', 'nahled-zbrane.jpg'), (X0 / 2, -6, .0), (X0 / 2, 0, 0), 1700, int(1700 * H / X0), H)
        for j in jm: print(j, len(bpy.data.objects[j].data.polygons))
    else:
        for j in jm: scena(vz=24); materialy(); o, c = postav(j); rozbal(o); S = 1024 if not any(q in j for q in ('hulka', 'sip', 'toulec')) else 512; L = zapec(o, S, os.path.join(out, j)); kontrola(o, L['o'], *o_dily[j]); vyvez(o, os.path.join(out, j), None, None if c is None else {'c': c})
