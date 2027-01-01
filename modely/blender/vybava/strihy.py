# Střihy a tvary, díky kterým se sety liší. Rozdělení mezi sety hlídá funkce rozdel(): v jednom zaměření
# se neopakuje helma ani nárameníky a dva sety spolu smí mít společný nejvýš jeden další prvek.
from krejci import *
import krejci
HELMY = dict(
 valecnik='cepice brnen barbut hreben vlk hrnec ptak rohy vejir chochol maska krystal drak koruna mesic beran jednorozec slunce plamen kridla',
 paladin='cepice brnen barbut hrnec chochol vejir mesic prsteny krystal hreben maska kridla rohy jednorozec plamen ptak koruna drak slunce andel',
 mag='celenka kapuce klobouk mesic krystal satek plamen maska halo chapadla koruna brnen ptak listy prsteny slunce rohy vejir jednorozec andel',
 carodej='satek kapuce maska klobouk koruna vejir mesic brnen rohy prsteny halo drak chapadla jednorozec ptak krystal beran slunce andel plamen',
 vyvolavac='celenka kapuce mesic klobouk prsteny halo parohy koruna satek maska brnen rohy vejir chapadla krystal slunce plamen beran drak andel',
 lucistrelec='cepice celenka klobouk kapuce ptak beranice satek maska vlk koruna beran hreben chapadla kridla listy mesic slunce drak plamen halo',
 druid='celenka kapuce listy vlk brnen vejir satek klobouk beranice chapadla ptak koruna prsteny rohy mesic vetve jednorozec beran halo parohy')
RAMENA = dict(
 valecnik='miska ozub lamelyV trny srst stit peri rohy cepele vejir retezy krystaly drak lucerna veze spirala ulomky mesic plameny kridla',
 paladin='miska lamelyV retezy stit mesic spirala svice lucerna krystaly ozub cepele kridla listy prstence plameny vejir veze rohy slunce peri',
 mag='plast svice kov mesic krystaly lucerna plameny koule ozub chapadla veze stit cepele kvety peri slunce trny spirala prstence ulomky',
 carodej='plast svice kov peri lucerna spirala mesic kvety koule stit slunce drak retezy chapadla kridla trny lamelyV cepele ulomky plameny',
 vyvolavac='plast svice kov retezy prstence koule rohy krystaly lamelyV cepele lucerna veze kridla chapadla stit ozub kvety mesic ulomky spirala',
 lucistrelec='miska koren lamelyV plast peri srst retezy cepele kov stit rohy vejir spirala krystaly listy lucerna slunce drak plameny ulomky',
 druid='miska plast lamelyV srst listy kvety vejir houby rohy koule peri trny stit cepele mesic veze krystaly drak kridla koren')
HRUDI = dict(plat='hladka pasy kyl zebra lamely krouzkova svaly brigandina vrstvena jadro kabatec zrcadla supiny', latka='bunda tunika kabat sikma kratka dvourad kimono vesta mnich prosiv', kuze='kazajka vesta kabat supiny pasy brigandina kozesina sikma listova peri krunyr prosiv')
SUKNE = dict(plat='pruhy prapor faldy bez supinky krouzky vejir kridlice provazy ocas', latka='plna rozparek vrstvy sikma vlecka listky kratka dvojita', kuze='bez faldy pruhy listy provazy vejir ocas supinky kridlice')
BOTY = 'holen hroty vrstvy manzeta snerovane pasky srst kridla spicka ovinute'; RUKAVICE = 'hladke manzeta drapy prsteny bezprste pasky puklice'; NARAMKY = 'hladky pasky ostny kridlo krystal spirala stitek peri srst krouzky'; OPASKY = 'prezka korzet retez provaz vaky medailony sal zuby'; NOHY = 'hladke lampas prosiv balon ovinute pasky'; VZORY = '- uponky klikaty runy retez listy sestiuhel pruhy kosoctverce tecky vlny praskliny mrizka supinky zily'
def rozdel():
    """Rozdělí střihy mezi sety tak, aby se co nejmíň opakovaly. Vždy vyjde stejně."""
    for kl, l in recepty.SETY.items():
        d = recepty.DRUH[kl]; pool = dict(hrud=HRUDI[d], sukne=SUKNE[d], boty=BOTY, rukavice=RUKAVICE, naramky=NARAMKY, opasek=OPASKY, nohy=NOHY, vz=VZORY); h, r = HELMY[kl].split(), RAMENA[kl].split(); assert len(set(h)) == len(set(r)) == 20, (kl, len(set(h)), len(set(r))); best, bs = None, 1e9; g = np.random.default_rng(sum(map(ord, kl)))
        sl = list(pool); P = {k: v.split() for k, v in pool.items()}; X = np.stack([np.concatenate([g.permutation(len(P[k])) for _ in range(20 // len(P[k]) + 1)])[:20] for k in sl], 1)
        def cena(X): E = (X[:, None] == X[None]).sum(-1).astype(float); np.fill_diagonal(E, 0); return (np.maximum(E - 1, 0)**2).sum() + .02 * E.sum() + 3 * (X[1:, 0] == X[:-1, 0]).sum()
        c = cena(X)
        for _ in range(14000):
            k = g.integers(len(sl)); a, b = g.integers(20, size=2); Y = X.copy(); Y[a, k], Y[b, k] = X[b, k], X[a, k]; n = cena(Y)
            if n <= c: X, c = Y, n
        E = (X[:, None] == X[None]).sum(-1); np.fill_diagonal(E, 0)
        for i, s in enumerate(l): s.update({k: P[k][X[i, j]] for j, k in enumerate(sl)}, helma=h[i], ramena=r[i], cislo=i, zam=kl)
        yield kl, int(E.max()), float(E.mean())
zprava = list(rozdel())

# ---------- povrchy
_vz = zbrane._v
def vzor2(n, u, v):
    if n == 'sestiuhel': d = bunky(64, 'DISTANCE_TO_EDGE', 'par', (1, .87, 1), .12); return xss(.05, .0, d)
    if n == 'pruhy': return xss(.25, .45, sin_((u + v * .25) * 340.))
    if n == 'kosoctverce': return X.m('MAXIMUM', xss(.86, .97, abs_(sin_((u + v) * 105.))), xss(.86, .97, abs_(sin_((u - v) * 105.))))
    if n == 'tecky': d = bunky(70, 'F1', 'par', (1, 1, 1), 0.); return xss(.30, .22, d)
    if n == 'vlny': return xss(.35, .6, sin_(v * 330. + sin_(u * 95.) * 2.4))
    if n == 'praskliny': d = bunky(30, 'DISTANCE_TO_EDGE', 'par', (1, 1, 1), 1.); return xss(.055, .012, d)
    if n == 'mrizka': return X.m('MAXIMUM', xss(.90, .98, abs_(sin_(u * 150.))), xss(.90, .98, abs_(sin_(v * 150.))))
    if n == 'supinky': a = X.m('FRACT', v * 62.); b = X.m('FRACT', u * 62. + X.m('FLOOR', v * 62.) * .5) - .5; return xss(.06, .0, abs_(X.m('SQRT', b * b + a * a * .8) - .46))
    if n == 'zily': return xss(.05, .0, abs_(sum_(14, 'par', (1, .5, 1), 3, .5, 1.5) - .5))
    return _vz(n, u, v)
zaklad.vzor = zbrane.vzor = vzor2
def materialy2(r, druh):
    g = np.random.default_rng(77 * r['cislo'] + sum(map(ord, r['zam']))); krejci.materialy(r, druh); vz = r['vz']; lw = float(g.choice([.0065, .0095, .0125, .0165, .0205])); orn = (r['orn'],) if r['orn'] != '-' else (); l = kovmat(r['lem']); ld = {a: b for a, b in l.items() if a not in ('dulky', 'vlny')} | (dict(vlny=.4, dulky=.2) if l['druh'] == 'kov' else {}); k = kovmat(r['kov'])
    zar = r['zare'] != '-' and vz in ('praskliny', 'runy', 'zily') and r['vel'] > 1.1
    druhy = ld | dict(vys=.0008) if g.uniform() < .55 else {a: b for a, b in k.items()} | dict(barva=tuple(v * .45 for v in k['barva']), vys=-.0011)
    def mk(n, d, **q): MAT.pop(n, None); material(n, d['druh'], d['barva'], **{a: b for a, b in d.items() if a not in ('druh', 'barva')}, **q)
    w = {} if vz == '-' else dict(vzorek=(vz, druhy, lw + .004)); mk('kov', k, lem=(lw, ld, *orn), **w); mk('kovH', k, lem=(.0045, ld), **w)
    lat = latmat(r['latka']); barva2 = BARVA[r['dopl']] if r['dopl'] != r['latka'] else tuple(v * 1.8 + .02 for v in BARVA[r['latka']]); wl = {} if vz == '-' else dict(vzorek=(vz, dict(druh='latka', barva=barva2, vys=.0004) if g.uniform() < .5 else ld | dict(vys=.0004) if r['vel'] > 1.05 else dict(druh='latka', barva=tuple(v * .55 for v in lat['barva']), vys=-.0006), lw + .006))
    na = g.uniform() < .58; mk('latka', lat, lem=(lw + .003, ld, *orn), **(wl if na else {})); mk('dopl', latmat(r['dopl']), lem=(lw + .001, ld, *orn), sklad=.5, **({} if na or vz == '-' else dict(vzorek=(vz, ld | dict(vys=.0005), lw + .005)))); kz = latmat(r['latka'], 'kuze'); mk('kuzeL', kz, lem=(max(.0045, lw * .5), ld if druh != 'kuze' or r['vel'] > 1 else latmat(r['dopl'], 'kuze', .6), *orn), steh=lw * .5 + .004, **({} if vz == '-' else dict(vzorek=(vz, dict(druh='kuze', barva=tuple(v * .5 for v in kz['barva']), vys=-.0012), lw + .006))))
    mk('prosiv', latmat(r['dopl']), vzorek=('kosoctverce', dict(druh='latka', barva=tuple(v * .35 for v in BARVA[r['dopl']]), vys=-.0022), .003)); mk('sperk', ld); mk('vosk', dict(druh='kost', barva=(.62, .55, .42), barva2=(.45, .36, .24), drs=.3)); mk('chapadlo', dict(druh='kuze', barva=tuple(v * .8 + .01 for v in BARVA[r['dopl']]), barva2=BARVA[r['latka']], drs=.2)); mk('sklo', dict(druh='email', barva=tuple(v * .25 + .01 for v in ZARE.get(r['zare'], ((.5, .6, .7),))[0]), barva2=(.05, .06, .07)))

class Mistr(Krejci):
    def _N(s, p): return norm(p - s.ramC)
    def _P(s, u, q): return s.misa(np.array(float(u)), np.array(float(q)))
    def znak(s, k=1.):
        """Vlastní znak každého setu: růžice skládaná ze dvou druhů prvků, jiný počet cípů a jiný střed."""
        g = np.random.default_rng(1000 + 31 * s.r['cislo'] + sum(map(ord, s.r['zam']))); n = int(g.choice([2, 3, 4, 5, 6, 7, 8])); a0 = float(g.uniform(0, 1)) * 0 + (math.pi / n if g.uniform() < .4 else 0); A, B = g.choice(['list', 'roh', 'krystal', 'paprsek', 'pero', 'kruh', 'srp'], 2, replace=False); o = []; R = .044 * k
        def prvek(t, a, l, w):
            d = V(math.sin(a), math.cos(a), 0); p = d * .012 * k
            if t == 'list': return listek(tuple(p), tuple(d + V(0, 0, .15)), (0, 0, 1), l, w, 'lem')
            if t == 'roh': return roh(oblouk(tuple(p), tuple(p + d * l * .6 + V(0, 0, .004)), tuple(p + d * l + V(d[1], -d[0], 0) * l * .25), 7), w * .42, 'lem')
            if t == 'krystal': return krystal(w * .5, l * .8, 'gem', 6, .5, int(a * 10)).turn((0, 0, 1), -a).move(*(p + d * l * .2))
            if t == 'paprsek': return tah(np.array([p, p + d * l * .4, p + d * l]), [[1, 0], [0, 1], [-1, 0], [0, -1]], 'lem', np.array([[w * .25, .003], [w * .38, .0035], [.0004, .0004]]), up=(d[1], -d[0], 0))
            if t == 'pero': return s.pero(p, tuple(d), l, w * .5, 'lem', V(0, 0, 1), .05)
            if t == 'kruh': return prsten(l * .26, w * .16, 'lem', 16, 5).turn((1, 0, 0), math.pi / 2).move(*(p + d * l * .55))
            b = np.linspace(-1.1, 1.1, 9); return tah(np.stack([p[0] + d[0] * l * .5 + np.cos(b + math.pi / 2 - a) * l * .36, p[1] + d[1] * l * .5 + np.sin(b + math.pi / 2 - a) * l * .36, 0 * b + .002], -1), kruh(6), 'lem', w * .22 * np.cos(b * 1.3) + .0006)
        for i in range(n): a = a0 + i / n * TAU; o.append(prvek(A, a, R, .016 * k)); o.append(prvek(B, a + math.pi / n, R * .68, .012 * k))
        st = g.integers(4); G = [drahokam(.0120 * k, .011, 'gem', [4, 6, 8, 12][st]).turn((1, 0, 0), math.pi / 2).move(0, 0, .004)]; return o + G + ([prsten(.0155 * k, .0028, 'lem', 22, 6).turn((1, 0, 0), math.pi / 2)] if st % 2 else [])
    # ---------- nárameníky navíc
    def ramena(s):
        t = s.r['ramena']
        if t not in ('ozub', 'lamelyV', 'vejir', 'retezy', 'lucerna', 'spirala', 'mesic', 'svice', 'chapadla', 'koren'): return super().ramena()
        r = s.r; s.r = {**r, 'ramena': 'miska'}; v0 = s.v
        if t == 'lamelyV': s.misto = 'ramena'
        else: super().ramena(); s.v = v0
        s.r = r; k, v, e = s.k, s.v, .9 * s.k * s.v**1.35; pr = lambda d: s.L(s.rig(d, **s.RAMENO)); P, N = s._P, s._N; s.misto = 'ramena'; mk = 'kov' if s.druh != 'kuze' else 'kuzeL' if r['kov'] != 'kura' else 'kuraM'
        if t == 'lamelyV': # stupňovité, široké jako střecha pagody
            s.narameniste(mk, .088 * v**.6, 0, .009, .0026, .05, 104, .3)
            for i in range(4):
                R = (.094 + .020 * i) * k * v**.7; f = lambda u, q, i=i, R=R: (lambda th: s.ramC + s.paze.ax * (-.012 + .030 * i + .034 * q)[..., None] * 1. + (np.cos(th)[..., None] * s.paze.fr + np.sin(th)[..., None] * s.paze.sd) * (R + .018 * k * q + .020 * k * q * np.abs(np.sin(th * 1.5))**3)[..., None])((u * 2 - 1) * TH(100 - 6 * i)); q = lambda a, b: f(np.array(a), np.array(b)); c = np.cross(q(.52, .5) - q(.48, .5), q(.5, .55) - q(.5, .45)) @ (q(.5, .5) - s.ramC - s.paze.ax * .03); pr(plat(f if c > 0 else (lambda u, w, f=f: f(1 - u, w)), 18, 3, mk, lem=.008, vyska=.0024, tl=.005))
        elif t == 'ozub':
            for (u, q), R, n in (((.5, .48), .050, 12), ((.30, .62), .031, 9), ((.68, .66), .026, 8)):
                p = P(u, q); d = N(p); a = np.arange(n * 4) / (n * 4) * TAU; rr = np.where((np.arange(n * 4) % 4) < 2, R, R * .80); G = tah(np.array([[0, 0, -.004], [0, 0, 0], [0, 0, .008], [0, 0, .010]]), np.stack([np.cos(a) * rr, np.sin(a) * rr], -1), 'lem', [1, 1, 1, .94]); G.flat = True; pr(s.polep(p + d * .005, d, [G, prsten(R * .55, .0035, 'trn', 24, 6).turn((1, 0, 0), math.pi / 2).move(0, 0, .010), drahokam(R * .26, .010, 'gem', 8).turn((1, 0, 0), math.pi / 2).move(0, 0, .010)], k=e))
        elif t == 'vejir':
            for i in range(7): a = (i - 3) * .30; p = P(.5 + (i - 3) * .05, .24); d = norm(V(.30, 1, 0) + V(0, 0, a * 1.5)); l = (.150 - .012 * abs(i - 3)) * e; t_ = np.linspace(0, 1, 8); c = np.array([p + d * l * q + V(.02 * q * q, 0, 0) for q in t_]); pr(tah(c, [[1, 0], [.9, .5], [-.9, .5], [-1, 0], [0, -.5]], 'kovH' if s.druh != 'kuze' else 'kuzeL', np.stack([(.008 + .024 * t_) * k * np.where(t_ > .98, .55, 1), np.full(8, .0035)], -1), up=(0, 0, 1))); pr(koule(.0062 * k, 'gem', 10, 7).move(*(c[-1] + d * .004)))
        elif t == 'retezy':
            pts = [P(.18, .72), P(.34, .40), P(.5, .30), P(.66, .40), P(.82, .72)]
            for j, (A_, B_) in enumerate([(0, 2), (1, 3), (2, 4), (0, 4)]):
                a, b = pts[A_], pts[B_]; n = 15;
                for i in range(n): q = (i + .5) / n; p = a * (1 - q) + b * q; d = N(p); p = s.ramC + d * (np.linalg.norm(a - s.ramC) + .010 + .012 * v) + s.paze.ax * .050 * math.sin(q * math.pi) * (1 + .3 * j); w = norm(b - a); L_ = prsten(.0072 * k, .0019 * k, 'lem', 12, 5); x = norm(np.cross(d, w)); L_.turn((0, 0, 1), (i % 2) * 1.2); L_.scale(1, 1, 1.35); L_.frame(p, x, d, np.cross(x, d)) ; pr(L_)
            for p in pts: pr(s.polep(p + N(p) * .003, N(p), [nyt(.010, 'trn').turn((1, 0, 0), math.pi / 2)]))
        elif t == 'lucerna':
            p = P(.5, .34); d = N(p); q = p + V(.030, .115, 0) * e; pr(roh(oblouk([tuple(p - d * .01), tuple(p + V(.008, .085, 0) * e), tuple(p + V(.030, .150, 0) * e), tuple(p + V(.062, .135, 0) * e)], 0, 0, 16), .0085 * k, 'trn', .003)); c = p + V(.064, .085, 0) * e
            for y, R in ((.032, .0165), (-.030, .0185)): pr(soustruh(hladky([(y - .005, R), (y, R * 1.15), (y + .005, R * (.5 if y > 0 else 1))], 3), 'lem', 6).scale(e).move(*c))
            pr(krystal(.0125, .040, 'zare', 6, .5, 3).scale(e).move(*(c - V(0, .010, 0) * e))); [pr(tah(np.array([c + V(math.cos(a) * .0165, -.030, math.sin(a) * .0165) * e, c + V(math.cos(a) * .0165, .030, math.sin(a) * .0165) * e]), kruh(6), 'lem', .0019 * k)) for a in np.arange(6) / 6 * TAU]
        elif t == 'spirala':
            a = np.linspace(0, 1, 60); w = a * 15.; R = .062 * (1 - a)**.9 + .003; c0 = P(.5, .42); d = N(c0); x = norm(np.cross(V(0, 1, 0), d)); y = np.cross(d, x); c = c0 + d * (.016 + .050 * a)[:, None] * e + (np.cos(w)[:, None] * x + np.sin(w)[:, None] * y) * (R * e)[:, None]; pr(tah(c, kruh(12), 'kost' if r['kov'] in ('kost', 'popel', 'drevo', 'bila') else 'lem', (.0185 * (1 - a * .82)) * e * (1 + .06 * np.sin(a * 120)), up=tuple(d))); pr(koule(.0085 * e, 'gem', 12, 8).move(*(c[-1] + d * .004)))
        elif t == 'mesic':
            for z, o_ in ((1., 0), (.62, .030)): b = np.linspace(-2.15, 2.15, 30); p = P(.5, .36) + V(.010 + o_, .062 * z, 0) * e; R = .070 * e * z; th = np.cos(b / 2.15 * math.pi / 2)**.7; pr(tah(np.stack([p[0] + 0 * b, p[1] - np.cos(b) * R, p[2] + np.sin(b) * R], -1), [[1, 0], [.5, .7], [0, 1], [-.5, .7], [-1, 0], [0, -1]], 'lem', np.stack([.0006 + .0060 * th, .0006 + .0165 * th], -1) * k, up=(1, 0, 0)))
            pr(krystal(.013 * e, .034 * e, 'gem', 8, .5, 2).move(*(P(.5, .36) + V(.010, .070, 0) * e)))
        elif t == 'svice':
            for (u, q, h) in ((.5, .34, .070), (.36, .44, .048), (.64, .42, .056), (.47, .60, .036), (.58, .20, .040)): p = P(u, q); h *= e; pr([soustruh(hladky([(-.006, .0125), (h * .85, .0112), (h, .0100), (h - .003, .0055), (h - .004, 0)], 3), 'vosk', 14).scale(1, 1, 1).move(*p), soustruh(hladky([(-.010, .020), (-.004, .0215), (.002, .018), (.000, .012)], 3), 'lem', 18).move(*p), koule(.0060, 'zare', 10, 7).scale(1, 2.1, 1).move(*(p + V(0, h + .009, 0)))]); [pr(roh(np.array([p + V(math.cos(a) * .0110, h * .9, math.sin(a) * .0110), p + V(math.cos(a) * .0125, h * .5, math.sin(a) * .0125), p + V(math.cos(a) * .0118, h * .3, math.sin(a) * .0118)]), .0026, 'vosk', .0016)) for a in (.5, 2.4, 4.4)]
        elif t == 'chapadla':
            for i in range(6): u = .16 + i * .135; p = P(u, .34 + .12 * (i % 2)); d = N(p); q = np.linspace(0, 1, 20); z = (u - .5) * 2; c = p - d * .008 + np.outer(q, d * .060 + V(.030, .075, z * .07)) * e + np.stack([.020 * np.sin(q * 6 + i) * q, .050 * np.sin(q * 2.6) * q - .030 * q**3, .026 * np.cos(q * 5 + i * 2) * q], -1) * e; pr(tah(c, kruh(9), 'chapadlo', (.0150 * (1 - q)**.8 + .0012) * e)); [pr(koule(.0032 * e * (1 - q[j]), 'gem', 8, 5).move(*(c[j] + V(0, -.011 * (1 - q[j]), 0) * e))) for j in (4, 7, 10, 13)]
        elif t == 'koren':
            g = s.g
            for i in range(7): u = .14 + i * .12; p = P(u, .88); q = P(.5 + (u - .5) * .6, .22); d = N(P(u, .5)); c = oblouk([tuple(p), tuple(P(u, .55) + d * .016), tuple(q + d * .010), tuple(q + (V(.02, .05 + .06 * g.uniform(), 0) + V(0, 0, (u - .5) * .22)) * e)], 0, 0, 16); pr(tah(c, kruh(9), 'kuraM', np.linspace(.0135, .0032, 16) * k * (1 + .12 * np.sin(np.arange(16) * 1.7)))); [pr(listek(tuple(c[j]), tuple(d * .5 + V(*g.uniform(-.5, .8, 3))), tuple(d), .046 * e, .0125 * k, 'list')) for j in (9, 13, 15)]
        return s
    # ---------- helmy navíc
    def helma(s):
        t = s.r['helma']; nove = ('brnen', 'vejir', 'krystal', 'mesic', 'beran', 'jednorozec', 'prsteny', 'chapadla', 'andel', 'beranice', 'vetve')
        if t not in nove and not (t == 'hreben' and s.druh != 'plat') and not (t == 'cepice' and s.druh != 'plat') and not (t in ('kridla', 'slunce') and s.druh != 'plat'): return super().helma()
        s.misto = 'helma'; r, k, v, e = s.r, s.k, s.v, s.k * s.v; H = lambda d: s.S(s.rig(d, **s.HLAVA)); pl = s.druh == 'plat'; na = lambda a, y, off: s.hlava.at(np.array(TH(a)), np.array(y), off); vr, hz = s.vrch, s.hz
        if t == 'beranice':
            f = lambda u, q: (lambda a, y: s.hlava.c0 + np.stack([np.sin(a), 0 * a, np.cos(a)], -1) * ((s.hlava.r(a, np.minimum(y, vr - .03)) + .020 * k) * np.sqrt(np.clip(1 - np.clip((q - .6) / .42, 0, 1)**2.6, .0005, 1)))[..., None] + np.stack([0 * a, y, 0 * a], -1))(u * TAU, s.oko + .045 * k + (vr + .030 * k - s.oko - .045 * k) * q); s.S(s._o(f, 40, 12, 'kuzeL', {'tuh': s.HLAVA}, closed=True, open=(0, 0, 1, 0), lem=.006, vyska=.001, tl=.004)); d = s.tufty(lambda a, g: na(a * 360, s.oko + (.060 + g.uniform(-.018, .018)) * k, .022), lambda a, g: V(math.sin(a * TAU), .25, math.cos(a * TAU)), 190, .034 * k, 'srst', .0085); H(d)
            for x in (1, -1): s.S(s.rig(deska(s.hlava, x * TH(66), x * TH(122), s.brada - .004 * k, s.oko + .05 * k, .018 * k, 'kuzeL', 9, 8, lem=.005, vyska=.0012, tl=.005), **s.HLAVA)); H(s.tufty(lambda a, g, x=x: na(x * (66 + 56 * g.uniform()), s.brada + .010 * k + a * .055 * k, .020 * k), lambda a, g, x=x: V(x, -.4, .2), 50, .028 * k, 'srst', .0075))
            return s
        if t == 'cepice':
            s._o_kupole('kuzeL'); [H(tah(np.array([na(a, y, .018 * k + .0) if y < vr - .035 * k else V(0, vr + .016 * k, hz) for y in np.linspace(s.oko + .04 * k, vr - .036 * k, 7)]), kruh(6), 'bota', .0028)) for a in (0, 90, 180, 270)]; return s
        zaklad_ = s.r
        if pl: s.prilba('kov', 'trn', dict(brnen=34, andel=52, prsteny=46, mesic=40).get(t, 42), .0165, .004, nos=t in ('beran', 'mesic', 'vejir')); [setattr(q, 'slot', 'helma') for q in s.stred[-3:]]; of = .026
        else:
            kap = t in ('beran', 'chapadla', 'hreben', 'kridla', 'vejir') and not (s.druh == 'latka' and t in ('vejir', 'kridla')); of = .036 if kap else .0085
            if kap: s.kapuce('latka', 64, .028, .045, .012); s.stred[-1].slot = 'helma'
            if t != 'brnen': s.celenka('kuraM' if r['kov'] in ('kura', 'drevo') else 'kovH', .052, .018 + .005 * (v > 1), of, .003, .008); s.stred[-1].slot = 'helma'
        y0 = s.oko + .058 * k; top = (vr + .018 * k) if not pl else vr + .014 * k
        if t == 'brnen': # půlmaska přes oči a tvář
            f = lambda u, q: (lambda a, y: s.hlava.at(a, y, .012 * k + .010 * k * np.cos(a) + .010 * k * np.exp(-(a / .20)**2) * (1 - q)))((u * 2 - 1) * TH(74), (s.oko - .030 * k + .022 * k * np.abs(u * 2 - 1)**1.5) * (1 - q) + (s.oko + .058 * k + .018 * k * np.cos((u - .5) * 3)) * q); m = f
            d = deska(s.hlava, TH(-76), TH(76), lambda u: s.oko + .010 * k - .006 * k * np.cos((u - .5) * 12), lambda u: s.oko + .050 * k + .022 * k * np.abs(np.sin((u - .5) * 6)), lambda u, q: .015 * k + of * .35 + .010 * k * np.exp(-((u - .5) / .06)**2), 'kovH', 30, 6, lem=.0045, vyska=.0014, tl=.003); H(d); H(deska(s.hlava, TH(-76), TH(76), lambda u: s.oko - .046 * k + .030 * k * np.abs(u * 2 - 1), lambda u: s.oko - .010 * k - .006 * k * np.cos((u - .5) * 12), lambda u, q: .015 * k + of * .35 + .020 * k * np.exp(-((u - .5) / .07)**2) * (1 - q), 'kovH', 30, 6, lem=.0045, vyska=.0014, tl=.003)); [H(deska(s.hlava, TH(x * 76), TH(x * 40), s.oko - .012 * k, s.oko + .014 * k, .0155 * k + of * .35, 'kovH', 8, 3, lem=.002, vyska=0, tl=.002)) for x in (1, -1)]
            H(deska(s.hlava, TH(74), TH(286), s.oko + .004 * k, s.oko + .022 * k, .010 * k + of * .5, 'bota', 20, 2, lem=.002, vyska=0, tl=.002)); H(s.polep(na(0, s.oko + .060 * k, .030 * k), V(0, .2, 1), s.znak(.55)))
        if t == 'vejir':
            for i in range(11): a = (i - 5) * .21; p = V(0, top - .030 * k, hz + .020 * k); d = V(math.sin(a), math.cos(a), -.16); l = (.150 - .008 * abs(i - 5)) * e; H(s.pero(p + d * .065 * k, tuple(d), l, .0165 * k, 'pero' if r['ramena'] in ('peri', 'kridla', 'kvety', 'vejir') or i % 2 else 'lem', V(0, 0, 1), .04)); H(koule(.0055 * k, 'gem', 10, 6).move(*(p + d * (.065 * k + l)))) if i % 2 == 0 else None
            H(s.polep(V(0, top - .006 * k, hz + .090 * k), V(0, .5, 1), s.znak(.5)))
        if t == 'krystal':
            for i in range(9): a = (i - 4) * 34; l = (.105 if i % 2 == 0 else .066) * e * (1 - .05 * abs(i - 4)); q = na(a, y0, of); w = norm(V(math.sin(TH(a)) * .35, 1, math.cos(TH(a)) * .35)); c = krystal(.0125 * k * v**.4, l, 'gem', 6, .45, i); x = norm(np.cross(w, V(.1, 0, 1))); c.frame(q, x, w, np.cross(x, w)); H(c)
        if t == 'mesic':
            b = np.linspace(-2.0, 2.0, 32); R = .105 * e; c = V(0, top + R * .72, hz + (.02 if pl else .055) * k); th = np.cos(b / 2.0 * math.pi / 2)**.7; H(tah(np.stack([np.sin(b) * R, c[1] - np.cos(b) * R, c[2] + 0 * b], -1), [[1, 0], [.5, .7], [0, 1], [-.5, .7], [-1, 0], [0, -1]], 'lem', np.stack([.0006 + .0058 * th, .0006 + .0175 * th], -1) * k, up=(0, 0, 1))); H(krystal(.012 * k, .034 * e, 'gem', 8, .5, 1).move(*(c - V(0, R * .25, 0)))); [H(koule(.0042 * k, 'gem', 8, 6).move(*(c + V(math.sin(a) * R * .55, -math.cos(a) * R * .2 + R * .15, 0)))) for a in (-1.2, 1.2)]
        if t == 'hreben': [H(tah(oblouk(tuple(p), tuple(p + V(0, .045, -.030) * e), tuple(p + V(0, .070, -.100) * e), 10), [[1, 0], [.3, .6], [0, 1], [-.3, .6], [-1, 0], [0, -1]], 'trn', np.stack([np.linspace(.005, .0006, 10), np.linspace(.019, .001, 10) * k], -1), up=(1, 0, 0))) for i in range(6) for a in [.25 + i * .30] for p in [V(0, s.oko + .05 * k + (top - s.oko - .05 * k) * math.sin(min(a, 1.57)) ** .6, hz + .100 * k * math.cos(a))]]
        if t == 'slunce': c = V(0, s.oko + .060 * k, hz - .110 * k); R = .120 * e; H([q.turn((1, 0, 0), math.pi / 2).move(*c) for q in obruc(R, .0055, .0075, 'lem', 'zare', 56)]); [H(s.plamen(c + V(math.sin(a), math.cos(a), 0) * R, (math.sin(a), math.cos(a), 0), (.085 if i % 2 == 0 else .050) * e, .012 * k, 'lem' if i % 2 == 0 else 'zare', 1.5)) for i in range(18) for a in [i / 18 * TAU]]
        if t == 'andel':
            c = V(0, top + .055 * e, hz); H([q.turn((1, 0, 0), .18).move(*c) for q in obruc(.088 * e, .0048, .0060, 'lem', 'zare', 56)]); H([q.turn((1, 0, 0), -.10).move(*(c + V(0, .030 * e, 0))) for q in obruc(.060 * e, .0032, .0044, 'lem', 'zare', 44)])
            for x in (1, -1): [H(s.pero(na(72 + 10 * i, y0, of) * V(x, 1, 1), V(x * (.5 + .1 * i), .75 - .16 * i, -.6), (.120 - .012 * i) * e, .0155 * k, 'lem' if i % 2 else 'pero', V(x, 0, 0))) for i in range(5)]
        if t == 'prsteny': c = V(0, s.oko + .050 * k, hz); [H([q.turn(o, a).move(*c) for q in obruc(R * k, .0036, .0060, 'lem', 'zare', 64)]) for R, o, a in ((.155 + .02 * (v - 1), (0, 0, 1), .32), (.172 + .02 * (v - 1), (1, 0, 0), .55), (.188 + .02 * (v - 1), (1, 0, 1), -.45))[:3 if v > 1.1 else 2]]; [H(koule(.0095 * e, 'gem' if i % 2 else 'lem', 14, 9).move(*(c + V(math.cos(a) * .160, .05 * math.sin(a * 2), math.sin(a) * .160) * k))) for i, a in enumerate((.9, 2.4, 4.2, 5.4))]
        if t == 'jednorozec': p = V(0, s.oko + .078 * k, hz + float(s.hlava.r(np.array(0.), np.array(s.oko + .075 * k))) + of * .9); q = np.linspace(0, 1, 40); d = norm(V(0, 1, .55)); c = np.array([p + d * .235 * e * w + V(0, 0, -.045 * e * w * w) for w in q]); a3 = np.linspace(0, TAU, 19)[:-1]; H(tah(c, np.stack([np.cos(a3), np.sin(a3)], -1) * (1 + .16 * np.cos(a3 * 2))[:, None], 'kost' if s.r['zare'] == '-' else 'trn', .0165 * k * (1 - q) + .0008, twist=q * 24)); H(s.polep(p, V(0, .5, 1), [prsten(.0185, .0045, 'lem', 22, 6).turn((1, 0, 0), math.pi / 2)]))
        if t == 'vetve': [H(tah(oblouk([tuple(q), tuple(q + V(o[0] * .012, l * .5, o[2] * .012)), tuple(q + V(o[0] * .034 + .02 * math.sin(i * 2.1), l, o[2] * .034))], 0, 0, 10), kruh(7), 'kuraM', np.linspace(.0085, .0018, 10) * k)) or [H(listek(tuple(q + V(o[0] * .02, l * w, o[2] * .02)), (o[0] + math.sin(i * 3 + w * 9), .5, o[2]), (o[0], .5, o[2]), .042 * e, .0115 * k, 'list')) for w in (.45, .7, .95)] for i in range(13) for a in [i * 27.7] for o in [V(math.sin(TH(a)), 0, math.cos(TH(a)))] for q in [na(a, y0, of)] for l in [(.085 + .045 * ((i * 5) % 4) / 3) * e]]
        for x in (1, -1):
            q = na(80, y0 - .004 * k, of + .002) * V(x, 1, 1)
            if t == 'beran': a = np.linspace(0, 1, 46); w = .9 + a * 7.2; R = (.060 * (1 - a * .62)) * e; c = q + np.stack([x * (.012 + .050 * a) * e, -np.cos(w) * R + .030 * e, -np.sin(w) * R - .012], -1); c = c - c[0] + q; H(tah(c, kruh(12), 'kost' if r['kov'] in ('popel', 'kost', 'cerna', 'zelezo', 'drevo', 'med') else 'trn', (.0225 * (1 - a)**.75 + .0015) * k * v**.5 * (1 + .07 * np.sin(a * 110)), up=(1, 0, 0)))
            if t == 'kridla': [H(s.pero(q + V(0, .004 * i, -.006 * i), V(x * (.22 + .05 * i), 1. - .17 * i, -.55 - .13 * i), (.150 - .014 * i) * e, .0175 * k, 'pero' if i % 2 else 'lem', V(x, 0, 0))) for i in range(6)]
            if t == 'chapadla': [H(tah(q + np.stack([x * (.012 * j + .070 * w * (1 if j % 2 else .5) + .018 * np.sin(w * 7 + j)), .030 * np.sin(w * 3) * (2 - j) - .13 * w**1.4 * (j > 1) + .11 * w * (j < 2), -.045 * w * (1 + j * .5) + .022 * np.cos(w * 6 + j)], -1) * e, kruh(9), 'chapadlo', (.0145 * (1 - w)**.8 + .0012) * k * v**.4)) for j in range(4) for w in [np.linspace(0, 1, 22)]]
        return s
    # ---------- hruď
    def hrudnik(s):
        h = s.r['hrud']; T, k, v, r = s.T, s.k, s.v, s.r; stare = dict(plat=('hladka', 'lamely', 'kyl', 'svaly', 'supiny'), kuze=('kazajka', 'vesta', 'kabat', 'supiny'), latka=())[s.druh]
        if h in stare or s.druh == 'latka': super().hrudnik(); return s
        s.misto = 'hrud'; pl = s.druh == 'plat'; s.zaklad('krouz' if pl or h == 'pasy' else 'kosile', None, None, .5 if h in ('kozesina', 'krunyr') else 1.); m = 'kov' if pl else 'kuzeL'; ys = T.Y(4.45); tr = s.trup.bones
        pas_ = lambda a0, a1, y, sir, sk, mat, off: s.S(deska(s.trup, TH(a0), TH(a1), lambda u: y - sir / 2 + sk * (u - .5), lambda u: y + sir / 2 + sk * (u - .5), off, mat, max(8, int((a1 - a0) / 9)), 3, lem=.005, vyska=.0014, tl=.003))
        if h == 'pasy':
            s.hrud('kuzeL', .012, 0, 1.6, .06, 108, nv=10); [pas_(-96, 96, T.Y(1.9 + i * .58), .040 * k, .085 * k * (1 if i % 2 else -1), 'kov' if pl else 'kuzeD', .020 + .0022 * (i % 2)) for i in range(5)]; [pas_(104, 256, T.Y(2.1 + i * .8), .040 * k, 0, 'kov' if pl else 'kuzeD', .020) for i in range(3)]; s.S(s.nyty(s.trup, [(TH(a), T.Y(1.9 + i * .58) + .085 * k * (1 if i % 2 else -1) * a / 192) for i in range(5) for a in (-80, -40, 0, 40, 80)], .025, 'lem', .0052))
        elif h == 'zebra':
            s.hrud('kuze', .011, 0, 1.6, .06, 108, nv=8); mm = 'kost' if r['lem'] == 'kost' else 'lem'; s.S(deska(s.trup, TH(-7), TH(7), T.Y(2.2), T.Y(4.9), .022, m, 5, 10, lem=.005, vyska=.0015, tl=.004))
            for x in (1, -1):
                for i in range(7): y = T.Y(4.75 - i * .36); a = np.linspace(7, 104 - 4 * i, 16); c = np.array([s.trup.at(np.array(TH(x * q)), np.array(y - .050 * k * (j / 15) + .022 * k * math.sin(j / 15 * 3.1)), .019) for j, q in enumerate(a)]); d = tah(c, kruh(8, 1, .62), mm, np.linspace(.0125, .0050, 16) * k, up=(0, 1, 0)); d.bind = {'sub': tr}; s.S(d)
            s.hrud(m, .018, 0, 2.3, .05, zada=True, nv=8); s.stred = [q for q in s.stred if q is not s.stred[-2]] if False else s.stred; d = s.stred[-2]; s.stred.remove(d)
        elif h == 'krouzkova':
            for x in (1, -1): a = np.linspace(-44, 46, 20) * x; c = np.array([s.trup.at(np.array(TH(q)), np.array(y), .016) for q, y in zip(a, np.linspace(T.Y(5.) + .050 * k, T.Y(1.6), 20))]); d = tah(c, [[1, 0], [.9, .8], [-.9, .8], [-1, 0], [0, -.8]], 'kuzeD', np.tile([[.021 * k, .0034]], (20, 1)), up=(x * .7, .7, 0)); d.bind = {'sub': tr}; s.S(d)
            for th in (0., math.pi): D = plat(lambda u, q: np.stack([np.sin(-u * TAU) * (.06 + .94 * q) * .070, np.cos(u * TAU) * (.06 + .94 * q) * .070, .020 * (1 - q**2)], -1), 32, 6, 'kov', closed=True, open=(0, 0, 0, 1), lem=.011, vyska=.0026, tl=.006); s.S(s.na(s.trup, th, T.Y(3.55), .022, [D] + ([q.move(0, 0, .019) for q in s.znak(1.1)] if th == 0 else []), k=k * v**.4))
        elif h == 'brigandina':
            s.hrud('latka', .018, .003, 1.5, .055, 108, nv=14); s.S(s.nyty(s.trup, [(TH(a + 6 * (i % 2)), T.Y(1.75 + i * .42)) for i in range(7) for a in range(-90, 91, 15) if not (i > 5 and abs(a) > 60)], .0215, 'lem', .0052)); s.S(s.na(s.trup, 0, T.Y(4.5), .026, s.znak(.9 * v)))
        elif h == 'vrstvena':
            for i in range(5): a = T.Y(1.5 + i * .74); b = T.Y(1.5 + (i + 1.42) * .74) if i < 4 else T.Y(5.) + .01; hl = lambda u, a=a: a - .055 * k * (1 - np.abs(u * 2 - 1)) ** 1. + .02; s.S(deska(s.trup, TH(-102), TH(102), hl, lambda u, b=b, i=i: b - (.045 * k * (1 - np.abs(u * 2 - 1)) if i < 4 else .05 * k * np.exp(-((u * 2 - 1) / .3)**2) + .14 * k * ss(.52, .9, np.abs(u * 2 - 1)) - .05 * k), .016 + .0050 * (4 - i) * .6, m, 30, 4, lem=.009, vyska=.0028, tl=.005))
            s.hrud(m, .019, 0, 1.7, .05, nv=9); d = s.stred[-2]; s.stred.remove(d)
        elif h == 'jadro':
            s.hrud('kov', .023, 0, 2.0, .05, sval=.006); s.lamely('kov', 2, 1.4, 2.3, .016, .007); c = T.Y(3.85); s.S(s.na(s.trup, 0, c, .034, [prsten(.040, .0078, 'lem', 36, 9).turn((1, 0, 0), math.pi / 2), prsten(.028, .0034, 'trn', 28, 7).turn((1, 0, 0), math.pi / 2).move(0, 0, .004), koule(.0265, 'zare' if s.z else 'gem', 22, 14).scale(1, 1, .7)], k=k * v**.5))
            for a in (.5, 1.1, 2.05, 2.65, -.5, -1.1, -2.05, -2.65): L_ = .115 * k; q = np.linspace(.042, .042 + L_, 8); P_ = np.array([s.trup.at(np.array(w * math.sin(a) / .150), np.array(c + w * math.cos(a)), .030) for w in q]); d = tah(P_, [[1, 0], [0, 1], [-1, 0], [0, -1]], 'lem', np.stack([np.linspace(.0085, .0012, 8), np.full(8, .0040)], -1), up=(math.cos(a), -math.sin(a), 0)); d.bind = {'sub': tr}; s.S(d)
        elif h == 'kabatec':
            s.S(deska(s.trup, 0, TAU, T.Y(1.0), lambda u: T.Y(5.) + .050 * k - .16 * k * ss(.10, .24, np.minimum(np.abs(u - .25), np.abs(u - .75)) * -1 + .25) - .05 * k * np.exp(-(np.minimum(u, 1 - u) / .05)**2), lambda u, q: .0165 + .010 * ss(.7, 1, q) + .002 * np.sin(u * TAU * 6), 'latka', 50, 14, closed=True, open=(0, 0, 0, 1), lem=.012, vyska=.0015, tl=.004)); s.limec('kov', .055, .018, .012); s.S(s.na(s.trup, 0, T.Y(3.9), .024, s.znak(1.9 * v**.5))); s.pruh('latka', -40, 40, 0, .50, .018, 5, .006, .012, 14, 8).pruh('latka', 138, 222, 0, .50, .016, 5, .006, .012, 14, 8)
        elif h == 'zrcadla':
            for th, y, R in ((0., 3.5, .098), (math.pi, 3.6, .098), (TH(78), 2.9, .058), (TH(-78), 2.9, .058)): D = plat(lambda u, q, R=R: np.stack([np.sin(-u * TAU) * (.05 + .95 * q) * R, np.cos(u * TAU) * (.05 + .95 * q) * R, .016 * (1 - q**2) - .22 * (np.sin(u * TAU) * q * R)**2 / .11], -1), 34, 6, 'kov', closed=True, open=(0, 0, 0, 1), lem=.011, vyska=.0026, tl=.005); s.S(s.na(s.trup, th, T.Y(y), .019, [D] + ([q.move(0, 0, .016) for q in s.znak(1.5)] if th == 0 else []), k=k))
            [pas_(a, b, T.Y(y), .026 * k, 0, 'kuzeD', .014) for a, b, y in ((20, 62, 3.9), (-62, -20, 3.9), (20, 62, 2.7), (-62, -20, 2.7), (98, 160, 3.9), (200, 262, 3.9))]; [s.S(deska(s.trup, TH(x - 7), TH(x + 7), T.Y(3.8), T.Y(5.) + .045 * k, .017, 'kuzeD', 4, 6, lem=.004, vyska=.0008, tl=.003)) for x in (30, -30, 150, 210)]
        elif h == 'kozesina':
            s.hrud('srst', .018, 0, 1.5, .09, 76 + 20, nv=10); s.S([setattr(q, 'bind', {'sub': tr}) or q for q in s.tufty(lambda a, g: s.trup.at(np.array(TH(-150 + 300 * g.uniform())), np.array(T.Y(1.55 + 2.9 * a)), .018), lambda a, g: V(g.uniform(-.5, .5), -1, .6 if g.uniform() < .6 else -.6), 170, .046 * k, 'srst', .0095)]); [s.S(s.na(s.trup, 0, T.Y(y), .026, [rameno(np.array([[-.040, 0, 0], [0, 0, .006], [.040, 0, 0]]), lambda q: .007, lambda q: .005, 'kost', up=(0, 0, 1)), prsten(.0085, .0022, 'lem', 12, 5).turn((1, 0, 0), math.pi / 2).move(.034, 0, .004)])) for y in (2.2, 3.1, 4.0)]
        elif h == 'sikma':
            s.hrud('kuzeL', .015, 0, 1.45, .07, 112, nv=12); s.S(deska(s.trup, lambda q: TH(-62 + 66 * q), lambda q: TH(-44 + 70 * q), T.Y(1.5), T.Y(5.0), .021, 'kuzeD', 5, 14, lem=.005, vyska=.001, tl=.003)); s.S(s.nyty(s.trup, [(TH(-53 + 68 * (i / 6)), T.Y(1.7 + i * .52)) for i in range(7)], .0235, 'lem', .0062)); s.S(s.na(s.trup, TH(40), T.Y(4.3), .020, s.znak(.8 * v)))
        elif h in ('listova', 'peri'):
            s.hrud('kuzeD', .012, 0, 1.5, .07, 110, nv=9)
            for rr in range(7):
                for i in range(13):
                    a = TH(-100 + (i + .5 * (rr % 2)) * 200 / 12.5); y = T.Y(1.85 + rr * .44)
                    if rr > 5 and abs(a) > TH(60): continue
                    p = s.trup.at(np.array(a), np.array(y + .03 * k), .019); o = V(math.sin(a), .1, math.cos(a)); d = listek(tuple(p), tuple(V(0, -1, 0) + o * .25), tuple(o), .070 * k, .0215 * k, 'list') if h == 'listova' else s.pero(p, V(0, -1, 0) + o * .22, .082 * k, .0155 * k, 'pero' if (i + rr) % 2 else 'kosile', o); d.bind = {'sub': tr}; s.S(d)
        elif h == 'krunyr':
            [s.S(deska(s.trup, TH(a), TH(b), T.Y(c), T.Y(d_), of, 'kuraM' if r['kov'] in ('kura', 'drevo', 'kost') else 'kovH', 12, 9, lem=.007, vyska=.0020, tl=.006)) for a, b, c, d_, of in ((2, 62, 3.4, 4.9, .021), (-62, -2, 3.4, 4.9, .021), (4, 96, 2.35, 3.55, .018), (-96, -4, 2.35, 3.55, .018), (-60, 60, 1.35, 2.5, .016), (120, 240, 2.0, 4.9, .018))]; s.S(s.na(s.trup, 0, T.Y(3.45), .028, s.znak(.9 * v)))
        elif h == 'prosiv': s.hrud('prosiv', .021, 0, 1.35, .05, 112, nv=12); s.limecL('prosiv', .06, 12); [s.S(s.na(s.trup, TH(4), T.Y(y), .024, [tah(np.array([[-.030, 0, 0], [-.026, 0, .003], [.030, 0, .003], [.034, 0, 0]]), [[1, 0], [.7, 1], [-.7, 1], [-1, 0], [0, -1]], 'bota', np.tile([[.0065, .0016]], (4, 1)), up=(0, 1, 0)), nyt(.0062, 'lem').turn((1, 0, 0), math.pi / 2).move(.022, 0, .004)])) for y in np.linspace(1.8, 4.5, 5)]
        if pl and h in ('pasy', 'zebra', 'krouzkova', 'brigandina', 'vrstvena', 'zrcadla', 'jadro'): s.limec('kov' if h != 'krouzkova' else 'krouz', .045 + .02 * v, .016, .010)
        r2 = {**r, 'hrud': 'kazajka'}; s._zada(); return s
    def _zada(s):
        """Hřbetní trny a křídla sdílí s původní hrudí."""
        r = s.r; z = r['zada']
        if z == '-': return
        n0, l0 = len(s.stred), len(s.levo); d0 = s.druh; h0 = r['hrud']; s.r = {**r, 'hrud': 'kazajka', 'ramena': r['ramena']}; zk, zl, zh, zr, zn, zna = s.zaklad, s.limecL, s.hrud, s.nyty, s.na, s.znak; s.zaklad = lambda *a, **k: s; s.hrud = lambda *a, **k: s; s.limecL = lambda *a, **k: s; s.nyty = lambda *a, **k: []; s.na = lambda *a, **k: []; s.znak = lambda *a, **k: []; s.druh = 'kuze'
        try: Krejci.hrudnik(s)
        finally:
            for q in ('zaklad', 'hrud', 'limecL', 'nyty', 'na', 'znak'): s.__dict__.pop(q, None)
            s.druh = d0; s.r = r; s.stred = s.stred[:n0] + [q for q in s.stred[n0:] if (q.bind or {}).get('tuh') == s.ZADA]
    def roba(s):
        r, v, k, T, h = s.r, s.v, s.k, s.T, s.r['hrud']; zen = r['sukne']; s.zaklad('doplH' if h in ('kratka', 'vesta') else 'spod', None, None, 1.); g = s.g; top = lambda u: T.Y(5.) + .030 * k - .15 * k * ss(.10, .24, np.minimum(np.abs(u - .25), np.abs(u - .75)) * -1 + .25)
        mz = dict(bunda=5, tunika=4, kabat=13, sikma=4, kratka=27, dvourad=4, kimono=9, vesta=20, mnich=4, prosiv=5)[h]; dole = dict(kratka=2.55).get(h, 1.0); mat = 'prosiv' if h == 'prosiv' else 'latka'; of = .020 if h == 'prosiv' else .0135
        s.S(deska(s.trup, TH(mz), TH(360 - mz), T.Y(dole), lambda u: top(u) - (.075 if h != 'kimono' else .16) * k * np.exp(-(np.minimum(u, 1 - u) / (.035 if h != 'kimono' else .06))**2), lambda u, q: of + .017 * ss(.55, 1, q) + .0022 * np.sin(u * TAU * 7 + np.sin(q * 9)) * (1 - q), mat, 50, 13, open=(1, 1, int(h == 'kratka'), 1), lem=.014, vyska=.0016, tl=.004))
        knof = lambda l, R=.0060, of_=.0195: s.S(s.nyty(s.trup, l, of_, 'lem', R))
        if h in ('bunda', 'tunika'): s.S(deska(s.trup, TH(-12), TH(12), T.Y(1.0), T.Y(4.9), .0125, 'dopl', 9, 12, open=(0, 0, 0, 1), lem=.006, vyska=.0008, tl=.003)); knof([(TH(8.5), T.Y(t)) for t in np.linspace(1.9, 4.5, 6)], .0060, .0175)
        if h == 'kabat': s.S(deska(s.trup, TH(-20), TH(20), T.Y(1.0), T.Y(4.9), .0125, 'dopl', 9, 12, open=(0, 0, 0, 1), lem=.006, vyska=.0008, tl=.003)); [s.S(s.na(s.trup, 0, T.Y(t), .0165, [tah(np.array([[-.040, 0, 0], [-.036, 0, .003], [.036, 0, .003], [.040, 0, 0]]), [[1, 0], [.7, 1], [-.7, 1], [-1, 0], [0, -1]], 'kuzeD', np.tile([[.0068, .0016]], (4, 1)), up=(0, 1, 0)), prsten(.0085, .0020, 'lem', 14, 6).turn((1, 0, 0), math.pi / 2).move(0, 0, .005)])) for t in (2.1, 3.0, 3.9)]
        if h == 'sikma': s.S(deska(s.trup, lambda q: TH(-10 - 46 * (1 - q)), lambda q: TH(10 + 50 * q - 30 * (1 - q)), T.Y(1.0), T.Y(5.0), .020, 'dopl', 14, 14, lem=.010, vyska=.0014, tl=.004)); knof([(TH(-20 + 74 * i / 6), T.Y(1.4 + i * .56)) for i in range(7)], .0068, .026)
        if h == 'kratka': s.S(s.na(s.trup, 0, T.Y(4.1), .020, retizek((-.0, 0, .006), .001, 'lem', .0055, 1)[1:])); [s.S(s.na(s.trup, TH(x * 27), T.Y(4.0), .024, s.znak(.5))) for x in (1, -1)]
        if h == 'dvourad': s.S(deska(s.trup, TH(-27), TH(27), T.Y(1.0), lambda u: T.Y(4.75) + .04 * k * np.abs(u * 2 - 1), .0195, 'latka', 14, 12, lem=.010, vyska=.0016, tl=.004)); knof([(TH(x * 17), T.Y(t)) for t in np.linspace(1.9, 4.3, 5) for x in (1, -1)], .0085, .0255)
        if h == 'kimono':
            for x, o_ in ((1, .020), (-1, .024)): c = np.array([s.trup.at(np.array(TH(x * a)), np.array(y), o_) for a, y in zip(np.linspace(30, -26, 18), np.linspace(T.Y(5.) + .045 * k, T.Y(1.5), 18))]); d = tah(c, [[1, 0], [.9, .8], [-.9, .8], [-1, 0], [0, -.8]], 'dopl' if x > 0 else 'latka', np.tile([[.034 * k, .0038]], (18, 1)), up=(x, .55, 0)); d.bind = {'sub': s.trup.bones}; s.S(d)
        if h == 'vesta': [s.S(s.na(s.trup, 0, T.Y(t), .016, [tah(oblouk((-.055, .010 * q, 0), (0, -.003 * q, .008), (.055, -.010 * q, 0), 7), kruh(6), 'lem', .0024) for q in (1, -1)])) for t in (2.2, 2.9, 3.6)]
        if h == 'mnich': s.S(deska(s.trup, TH(-31), TH(31), T.Y(1.0), T.Y(5.0), .0205, 'dopl', 14, 13, open=(1, 1, 0, 1), lem=.014, vyska=.0016, tl=.004), deska(s.trup, TH(149), TH(211), T.Y(1.0), T.Y(5.0) + .02, .0205, 'dopl', 14, 13, open=(1, 1, 0, 1), lem=.014, vyska=.0016, tl=.004)); s.S(s.na(s.trup, 0, T.Y(3.7), .026, s.znak(1.5 * v**.5)))
        if h == 'prosiv': knof([(TH(0), T.Y(t)) for t in np.linspace(1.8, 4.6, 8)], .0052, .024)
        # límce podle střihu
        if h in ('dvourad', 'kabat', 'prosiv', 'bunda'): s.limecL('latka' if h != 'prosiv' else 'prosiv', .045 + .03 * v + (.03 if h == 'kabat' and v > 1.1 else 0), dict(dvourad=16, kabat=46, prosiv=24, bunda=32)[h])
        if h in ('kratka', 'sikma') and v > 1: s.S(deska(s.krk, TH(50), TH(310), T.j('Neck')[1] - .02 * k, lambda u: T.j('Neck')[1] + k * (.050 + .075 * np.sin(u * math.pi)**1.5), lambda u, q: .030 + .012 * (1 - q) + k * (.055 * q**1.4) * (.5 + .7 * np.sin(u * math.pi)), 'latka', 28, 8, lem=.012, vyska=.0018, tl=.005, bind={'tuh': {'Spine2': .8, 'Neck': .2}}))
        # rukávy
        sirka = dict(kimono=.075, mnich=.06, tunika=.03, vesta=None, kratka=.0).get(h, .012)
        if sirka is None:
            for O, a, b in ((s.paze, .05, s.pazeL * 1.02), (s.pred, 0, s.predL * .72)): s.L(deska(O, 0, TAU, a, b, lambda u, q: .013 + .024 * np.sin(np.clip(q, 0, 1) * math.pi)**.7 + .0035 * np.sin(u * TAU * 8), 'doplH', 30, 9, closed=True, open=(0, 0, 0, 0), lem=.002, vyska=0))
            Lk = s.lok.h1; s.L(deska(s.lok, 0, TAU, Lk * .06, Lk * .94, .0165, 'doplH', 24, 9, closed=True, open=(0, 0, 0, 0), lem=.002, vyska=0, bind={'sub': ['LeftForeArm', 'LeftArm']}))
        else: s.pohl = 'z'; s.rukav(mat, max(sirka, .030 + .035 * (v - .8)), .0155); s.pohl = 'm'; s.rukav(mat, min(sirka, .034), .0155)
        s.pohl = 'm'; sp = dict(bunda=.145, tunika=.30, sikma=.24, kratka=0, dvourad=.19, kimono=.27, mnich=.12, prosiv=.11)
        if h == 'kabat': s.ocas('latka', .50 if v < 1.3 else .60, 34); s.ocas('dopl', .20, 40, .016)
        elif h == 'vesta': s.ocas('latka', .40, 24)
        elif h == 'tunika': [s.pruh('latka', a, b, 0, .30, .005, 9, .007, .012, 22, 7, dol=lambda u: -.03 * np.abs(u * 2 - 1)) for a, b in ((8, 84), (94, 266), (276, 352))]; s.pruh('dopl', -13, 13, 0, .27, .014, 0, lem=.010, nu=8, nv=6)
        elif h == 'sikma': s.pruh('latka', 8, 352, 0, .17, .005, 9, .006, .012, 56, 6, dol=lambda u: .16 * u**2)
        elif h == 'kimono': [s.pruh('latka', a, b, 0, .27, .005, 5, .005, .014, 24, 6) for a, b in ((-4, 88), (96, 264), (272, 360 - 30))]
        elif h == 'mnich': s.pruh('latka', 8, 352, 0, .12, .004, 9, .005, .012, 56, 3); [s.pruh('dopl', a - 26, a + 26, 0, .40, .016, 0, lem=.014, nu=12, nv=8) for a in (0, 180)]
        elif h != 'kratka': s.pruh(mat, 8 if h != 'dvourad' else 2, 352, 0, sp[h], .005, 11, .005, .012, 56, 4)
        s.pohl = 'z'; zav = lambda a, b, t1, **q: s.pruh('latka', a, b, 0, t1, .0, 13, .016, .016, 70, 14, closed=a == 0 and b == 360, **q)
        if zen == 'plna': zav(0, 360, 1).pruh('dopl', lambda q: -14 - 3 * q, lambda q: 14 + 3 * q, 0, .95, .020, 0, lem=.013, nu=10, nv=12, dol=lambda u: -.07 * np.abs(u * 2 - 1))
        elif zen == 'rozparek': s.pruh('latka', lambda q: 20 + 9 * q, lambda q: 340 - 9 * q, 0, 1, .0, 13, .015, .016, 62, 14).pruh('dopl', lambda q: -12 + 2 * q, lambda q: 12 - 2 * q, 0, .88, .006, 0, lem=.012, nu=9, nv=10, dol=lambda u: -.14 * np.abs(u * 2 - 1))
        elif zen == 'vrstvy': [s.pruh(('latka', 'dopl', 'latka')[i], 0, 360, a, b, .004 + .014 * (2 - i), 15, .016, .012, 70, 7, closed=True) for i, (a, b) in enumerate(((0, .36), (0, .68), (0, 1.)))]
        elif zen == 'sikma': zav(0, 360, .52, dol=lambda u: .46 * (.5 - .5 * np.cos((u - .12) * TAU))); s.pruh('dopl', 200, 320, 0, .42, .020, 5, .006, .012, 18, 8, dol=lambda u: .22 * u)
        elif zen == 'vlecka': zav(0, 360, .62, dol=lambda u: .38 * np.maximum(np.sin(u * math.pi), 0)**1.5); [s.pruh('dopl', a - 15, a + 15, 0, .95, .018, 0, lem=.011, nu=9, nv=12, dol=lambda u: -.06 * np.abs(u * 2 - 1)) for a in (150, 210)]
        elif zen == 'listky': [s.pruh(('latka', 'dopl')[w], lambda q, a=a: a - 21 * (1 - .45 * q), lambda q, a=a: a + 21 * (1 - .45 * q), 0, (.95, .58)[w], .002 + .014 * w + .003 * (i % 2), 0, lem=.011, nu=8, nv=12, dol=lambda u: -.16 * np.abs(u * 2 - 1)**1.6) for w in (0, 1) for i in range(10) for a in [(i + .5 * w) * 36]]
        elif zen == 'kratka': zav(0, 360, .44); s.pruh('dopl', 0, 360, 0, .50, -.006, 17, .012, .010, 70, 7, closed=True)
        else: zav(0, 360, 1); s.pruh('dopl', lambda q: 34 + 16 * q, lambda q: 326 - 16 * q, 0, .66, .020, 9, .010, .016, 52, 10)
        s.pohl = None
        if h not in ('mnich', 'kratka', 'sikma'): s.S(s.na(s.trup, TH(0 if h != 'dvourad' else 46), T.Y(4.95 if h != 'dvourad' else 4.3), .032 if h != 'dvourad' else .020, s.znak(.62 * v)))
    # ---------- opasek, kalhoty, boty, ruce
    def opasky(s):
        t = s.r['opasek']; k, v, T = s.k, s.v, s.T; s.misto = 'opasek'; mm = 'kuzeD' if s.druh != 'latka' else 'kuzeL'; y = T.Y(1.38); H = {'tuh': {'Hips': 1.}}; pr = lambda O=.038, kk=1.: s.S(s.prezka(0, s.pasY, s.trup, O, 'lem', 'gem' if v > .92 else None, (.025 + .008 * v) * kk))
        if t == 'prezka': s.opasek(mm, 1.38, .056, .034, .0055); pr(.038, 1.25); s.S(s.nyty(s.trup, [(TH(a), s.pasY) for a in np.linspace(28, 332, 14)], .0375, 'lem', .0050))
        elif t == 'korzet': s.S(deska(s.trup, TH(9), TH(351), lambda u: y - .035 * k - .030 * k * np.exp(-(np.minimum(u, 1 - u) / .10)**2), lambda u: y + .060 * k + .035 * k * np.exp(-(np.minimum(u, 1 - u) / .08)**2), .031, mm, 46, 6, lem=.008, vyska=.0018, tl=.005)); s.pasY = y; s.pasO = .031; [s.S(s.na(s.trup, 0, y - .040 * k + i * .026 * k, .034, [tah(oblouk((-.026, .008 * q, 0), (0, -.002 * q, .004), (.026, -.008 * q, 0), 6), kruh(6), 'lem', .0020) for q in (1, -1)])) for i in range(5)]
        elif t == 'retez':
            s.pasY = y; s.pasO = .034; n = 34
            for i in range(n): a = i / n * TAU; p = s.trup.at(np.array(a), np.array(y - .010 * math.cos(a) * k), .036); o = norm(V(math.sin(a), 0, math.cos(a))); x = np.cross(V(0, 1, 0), o); d = prsten(.0135 * k, .0036 * k, 'lem', 16, 6).turn((0, 0, 1), 1.25 * (i % 2)); d.scale(1.25, 1, 1); d.frame(p, x, o, np.cross(x, o)) ; d.bind = H; s.S(d)
            s.S(s.polep(s.trup.at(np.array(0.), np.array(y - .010 * k), .046), V(0, 0, 1), s.znak(.9))); s.S([s.visi(q) for q in retizek(tuple(s.trup.at(np.array(TH(26)), np.array(y - .02), .044)), .15, 'lem', .0075, 17)]); [setattr(q, 'bind', H) for q in s.stred if q.slot == 'opasek' and q.bind is None]
        elif t == 'provaz':
            s.pasY = y; s.pasO = .032; a = np.linspace(0, TAU, 91)[:-1]
            for j in range(3): w = a * 24 + j * TAU / 3; c = s.trup.at(a, y + .0085 * k * np.sin(w), .034 + .0085 * np.cos(w)); d = tah(c, kruh(7), ('doplH', 'latkaH', 'doplH')[j], .0078 * k, up=(0, 1, 0), closed=True); d.bind = H; s.S(d)
            for x, l in ((14, .30), (19, .24)): s.pruh('doplH', x - 1.2, x + 1.2, 0, l, .020, 0, lem=.001, nu=3, nv=8, vyska=0); p = s.suk['bod'](np.array(TH(x)), np.array(l)); s.S(s.visi(soustruh(hladky([(-.070, .0125), (-.030, .0105), (-.008, .0065), (0, .010), (.010, .0075), (.016, .003)], 3), 'lem', 12).move(*(p + V(.004, 0, .020)))))
        elif t == 'vaky': s.opasek(mm, 1.38, .046, .034, .005); pr(.038, .9); s.pasO = .033; [s.S(s.vak(m, 'lem', TH(a), w, h)) for a, w, h, m in ((46, .046, .054, 'kuze'), (78, .058, .070, 'bota'), (300, .060, .064, 'kuze'), (330, .034, .044, 'bota'), (200, .07, .06, 'kuze'))]
        elif t == 'medailony': s.opasek('bota', 1.38, .030, .033, .004); [s.S(s.na(s.trup, TH(a), y, .036, [plat(lambda u, q: np.stack([np.sin(-u * TAU) * (.06 + .94 * q) * .024, np.cos(u * TAU) * (.06 + .94 * q) * .024, .005 * (1 - q**2)], -1), 20, 4, 'kovH', closed=True, open=(0, 0, 0, 1), lem=.005, vyska=.0018, tl=.003), drahokam(.0085, .008, 'gem', 8).turn((1, 0, 0), math.pi / 2).move(0, 0, .005)], k=1.35 if a == 0 else 1.)) for a in range(0, 360, 36)]
        elif t == 'sal':
            s.pasY = y; s.pasO = .036; [s.S(deska(s.trup, 0, TAU, lambda u, i=i: y - .040 * k + .030 * k * i + .008 * k * np.sin(u * TAU + i * 2), lambda u, i=i: y - .002 * k + .030 * k * i + .008 * k * np.sin(u * TAU + i * 2), .030 + .004 * (i % 2), 'doplH', 44, 3, closed=True, lem=.003, vyska=.0006, tl=.005)) for i in range(3)]; s.S(s.na(s.trup, TH(52), y, .040, [koule(.022, 'doplH', 14, 9).scale(1.1, .9, .7)])); s.pruh('dopl', 44, 62, 0, .46, .022, 3, .005, .010, 8, 9, dol=lambda u: .05 * u).pruh('dopl', 52, 68, 0, .34, .027, 3, .005, .010, 8, 8, dol=lambda u: -.05 * u)
        else: s.opasek(mm, 1.38, .040, .034, .005); pr(.038, .85); [s.S(s.visi(roh(oblouk(tuple(p), tuple(p + V(math.sin(TH(a)) * .010, -.024 * w, math.cos(TH(a)) * .010)), tuple(p + V(math.sin(TH(a)) * .002, -.056 * w, math.cos(TH(a)) * .002)), 8), .0078 * k, 'kost' if s.druh == 'kuze' or s.r['lem'] == 'kost' else 'lem'))) for i, a in enumerate(range(16, 346, 15)) for w in [.8 + .5 * ((i * 7) % 3) / 2] for p in [s.trup.at(np.array(TH(a)), np.array(y - .018), .040)]]
        if s.r['ramena'] in ('listy', 'kvety', 'koren'): [s.S(s.visi(listek(s.trup.at(np.array(TH(a)), np.array(y - .020), .046), V(math.sin(TH(a)) * .35, -1, math.cos(TH(a)) * .35), V(math.sin(TH(a)), .3, math.cos(TH(a))), .070 * k, .018 * k, 'list'))) for a in range(12, 372, 40)]
        return s
    def kalhoty(s):
        r = s.r; t, nh = r['sukne'], r['nohy']; zn = ('bez', 'pruhy', 'prapor', 'faldy', 'listy'); s.r = {**r, 'sukne': t if t in zn else 'bez'}; zk = s.zaklad; m0 = nh == 'prosiv' and s.druh != 'plat'
        if m0: s.zaklad = lambda a, b, c, *q: zk(a, 'prosiv', c, *q)
        v = s.v
        try: super().kalhoty()
        finally: s.__dict__.pop('zaklad', None); s.r = r
        s.misto = 'kalhoty'; k, T = s.k, s.T; m = 'kov' if s.druh == 'plat' else 'kuzeL'
        s.pohl = 'm' if s.druh == 'latka' else None; bal = .034 if s.druh == 'latka' or (r['hrud'] != 'kabat' and t in ('bez', 'provazy', 'ocas')) else .014
        if nh == 'balon' and s.druh != 'plat': s.L(deska(s.steh, 0, TAU, s.stehL * .22, s.stehL * 1.02, lambda u, q: .010 + bal * np.maximum(np.sin(q * math.pi), 0)**.8 + .004 * np.sin(u * TAU * 9 + q * 3), 'doplH' if s.druh == 'latka' else 'latkaH', 34, 11, closed=True, open=(0, 0, 0, 0), lem=.002, vyska=0))
        if nh == 'ovinute': [s.L(deska(s.steh if i < 5 else s.lyt, 0, TAU, lambda u, h=h: h + .014 * np.sin(u * TAU), lambda u, h=h: h + .026 + .014 * np.sin(u * TAU), .0125 + .002 * (i % 2), 'doplH', 22, 2, closed=True, lem=.002, vyska=.0005, tl=.003)) for i in range(5) for h in [s.stehL * (.52 + .09 * i)]]
        if nh == 'pasky': [s.L(deska(s.steh, 0, TAU, s.stehL * q - .012, s.stehL * q + .012, .0235 if s.druh == 'plat' else .0155, 'kuzeD', 24, 2, closed=True, lem=.003, vyska=.0007, tl=.004), s.na(s.steh, TH(20), s.stehL * q, .027 if s.druh == 'plat' else .019, [prsten(.0105, .0026, 'lem', 14, 5).turn((1, 0, 0), math.pi / 2)])) for q in (.34, .48)]; s.L(s.na(s.steh, TH(82), s.stehL * .42, .026, [plat(lambda u, q: np.stack([(u - .5) * .052, (q - .5) * .085, .020 * np.sin(np.clip(u, 0, 1) * math.pi)**.4 * np.sin(np.clip(q * .9 + .06, 0, 1) * math.pi)**.35], -1), 9, 8, 'bota', lem=.004, vyska=0, tl=.006)]))
        if nh == 'lampas' and s.druh == 'kuze': s.L(deska(s.steh, TH(64), TH(112), s.stehL * .22, s.stehL * 1., .0105, 'dopl', 5, 12, open=(1, 1, 0, 0), lem=.005, vyska=.0006, tl=.002))
        s.pohl = None; kon = lambda u: .05 * np.cos((u - .5) * 2.5) - .03
        if t == 'supinky' and s.druh != 'latka':
            for rr in range(4):
                for i in range(20): a = (i + .5 * (rr % 2)) * TAU / 20; p = s.suk['bod'](np.array(a), np.array(.26 - rr * .072)); o = V(math.sin(a), 0, math.cos(a)); d = s.supina(p + o * (.010 + .002 * rr), V(0, -1, 0) + o * .12, o, .088 * k, .0330 * k); y0, y1 = s.suk['sit'][0, 0, 1], s.suk['sit'][-1, 0, 1]; w = d.v - V(0, 0, s.zc); d.bind = {'suk': np.stack([np.arctan2(w[:, 0], w[:, 2]) / TAU % 1, np.clip((d.v[:, 1] - y0) / (y1 - y0), 0, 1)], 1)}; s.S(d)
        if t == 'krouzky': s.pruh('krouz', 0, 360, 0, .34, .004, 9, .007, .008, 60, 7, closed=True); s.pruh('dopl', -13, 13, 0, .46, .014, 0, lem=.012, nu=8, nv=8, dol=lambda u: -.10 * np.abs(u * 2 - 1))
        if t == 'vejir' and s.druh != 'latka': [s.pruh(m if i % 2 == 0 else 'kuzeL' if s.druh == 'plat' else 'latka', lambda q, b=b: b - 8 - 4 * q, lambda q, b=b: b + 8 + 4 * q, 0, .40 - .03 * abs(i - 2), .006 + .005 * (i % 2) + .004 * (2 - abs(i - 2)), 0, lem=.007, nu=5, nv=7, dol=kon, vyska=.002) for i in range(5) for a in [58 + 17 * i] for b in (a, 360 - a)]
        if t == 'kridlice': [s.pruh(m, lambda q, b=b: b - 33 + 6 * q, lambda q, b=b: b + 33 - 6 * q, 0, .42, .012, 0, lem=.012, nu=14, nv=9, dol=lambda u: .10 * np.cos((u - .5) * 2.8) - .06, vyska=.003, tl=.006) for b in (72, 288)]; s.pruh('latka', 140, 220, 0, .44, .006, 5, .006, .012, 14, 8)
        if t == 'provazy': [s.pruh('kuzeD' if i % 2 else 'bota', a - 4.5, a + 4.5, 0, .30 + .08 * ((i * 5) % 3) / 2, .006 + .004 * (i % 2), 0, lem=.003, nu=3, nv=7, vyska=.0008) or s.S(s.visi(nyt(.0082 * k, 'lem').turn((1, 0, 0), math.pi / 2).turn((0, 1, 0), TH(a)).move(*(s.suk['bod'](np.array(TH(a)), np.array(.27)) + V(math.sin(TH(a)), 0, math.cos(TH(a))) * (.011 + .004 * (i % 2)))))) for i in range(24) for a in [i * 15 + 7]]
        if t == 'ocas' and s.druh != 'latka': s.ocas('latka', .66, 62); [s.pruh(m, b - 14, b + 14, 0, .26, .012, 0, lem=.008, nu=7, nv=5, dol=kon, vyska=.002) for b in (34, 326)]
        return s
    def obuv(s):
        s.misto = 'boty'; t = s.r['boty']; k, v, L = s.k, s.v, s.lytL; pl = s.druh == 'plat'; vy = dict(holen=.60, hroty=.72, vrstvy=.66, manzeta=.62, snerovane=.78, pasky=.70, srst=.54, kridla=.48, spicka=.58, ovinute=.40)[t]; m = 'kuzeL' if s.druh == 'kuze' else 'bota'; km = 'kov' if pl else 'kuraM' if s.r['kov'] in ('kura', 'drevo') else 'kovH'; s.boty(m, 'podr', vy, .010); sub = {'sub': ['LeftLeg']}
        pred = lambda a, b, sir, of, mm: s.L(deska(s.lyt, TH(-sir), TH(sir), lambda u: L * a - .024 * np.exp(-((u - .5) / .18)**2), L * b, lambda u, q: of + .005 * np.exp(-((u - .5) / .05)**2), mm, 16, 9, lem=.008, vyska=.0020, tl=.004))
        if pl: s.strevic('kov', {'hroty': 5, 'spicka': 3, 'vrstvy': 6}.get(t, 4)) if t not in ('ovinute', 'srst', 'snerovane') else s.L(deska(s.noha, TH(-84), TH(84), s.nohL * .50, s.nohL * .86, lambda u, q: s._nart((u * 2 - 1) * TH(84), s.nohL * (.50 + .36 * q)) - s.noha.r((u * 2 - 1) * TH(84), s.nohL * (.50 + .36 * q)) + .016, 'kov', 14, 5, lem=.006, vyska=.0016, tl=.004))
        if t == 'holen': s.holen(km, .11, .96, .023, .0095, cel=True)
        elif t == 'hroty': pred(.16, .94, 70, .0245, km); p = s.lyt.at(np.array(0.), np.array(L * .12), .030); d = roh(oblouk(tuple(p - V(0, .03, 0)), tuple(p + V(0, .030, .014)), tuple(p + V(0, .100 * v, .008)), 12), .0165 * k, 'trn', k=.7); d.bind = sub; s.L(d); q = s.noha.c0 + s.noha.ax * s.nohL; d = roh(oblouk(tuple(q - V(0, 0, .02)), tuple(q + V(0, .006, .020)), tuple(q + V(0, .030, .042)), 9), .0145 * k, 'trn'); d.bind = {'sub': ['LeftToeBase']}; s.L(d)
        elif t == 'vrstvy': [s.L(deska(s.lyt, TH(-120), TH(120), L * (.20 + .125 * i), L * (.20 + .125 * i + .16), .021 + .006 * (1 - i / 6) + .0, km, 20, 3, lem=.006, vyska=.0020, tl=.004)) for i in range(6)]
        elif t == 'manzeta': s.L(deska(s.lyt, 0, TAU, L * (1 - vy) - .006, L * (1 - vy) + .085 * k, lambda u, q: .018 + .030 * np.sin(q * 1.9), 'dopl' if s.druh != 'plat' else 'kuzeL', 26, 5, closed=True, lem=.009, vyska=.0014, tl=.005))
        elif t == 'snerovane': [s.L([setattr(w, 'bind', sub) or w for w in s.na(s.lyt, 0, L * (1.05 - vy + i * .082), .0225, [tah(oblouk((-.026, .011 * q, 0), (0, -.002 * q, .004), (.026, -.011 * q, 0), 6), kruh(6), 'lem' if v > 1 else 'podr', .0022) for q in (1, -1)])]) for i in range(8)]; [s.L(s.nyty(s.lyt, [(TH(x * 24), L * (1.02 - vy + i * .082)) for i in range(9)], .0205, 'lem', .0036)) for x in (1, -1)]
        elif t == 'pasky': [s.L(deska(s.lyt, 0, TAU, L * q - .010, L * q + .010, .0245 - .006 * q, 'kuzeD', 22, 2, closed=True, lem=.003, vyska=.0008, tl=.005), s.na(s.lyt, TH(64), L * q, .0300 - .006 * q, [prsten(.0100, .0026, 'lem', 12, 5).turn((1, 0, 0), math.pi / 2)])) for q in (.36, .50, .64, .78, .90)]
        elif t == 'srst': ob = lambda a, q: s.lyt.at(np.array(a * TAU), np.array(L * (1.03 - vy) + q.uniform(-.014, .014)), .020); s.L([setattr(q, 'bind', sub) or q for q in s.tufty(ob, lambda a, q: norm(ob(a, q) - (s.lyt.c0 + s.lyt.ax * L * .4)) + V(0, -.5, 0), 100, .054 * k, 'srst', .0095)]); pred(.62, .95, 60, .022, 'kuzeD')
        elif t == 'kridla': s.L(deska(s.lyt, 0, TAU, L * .78, L * .90, .020, km, 22, 3, closed=True, lem=.006, vyska=.0018, tl=.004)); p = s.lyt.at(np.array(math.pi * .58), np.array(L * .84), .020); s.L([setattr(q, 'bind', sub) or q for i in range(5) for q in [s.pero(p + V(0, .006 * i, -.004 * i), V(.42, 1. - .22 * i, -.75), (.135 - .016 * i) * k * v**.5, .0150 * k, 'lem' if i % 2 == 0 else 'pero', V(1, 0, 0))]])
        elif t == 'spicka': q = s.noha.c0 + s.noha.ax * s.nohL * .93; d = tah(oblouk([tuple(q - V(0, .006, .01)), tuple(q + V(0, -.004, .035)), tuple(q + V(0, .018, .068)), tuple(q + V(0, .048, .070))], 0, 0, 14), kruh(12), m, np.linspace(.0270, .0035, 14) * k); d.bind = {'sub': ['LeftToeBase']}; s.L(d); d = koule(.0085 * k, 'lem', 12, 8).move(*(q + V(0, .054, .069))); d.bind = {'sub': ['LeftToeBase']}; s.L(d); s.L(deska(s.lyt, 0, TAU, L * (1 - vy) - .004, L * (1 - vy) + .030, .022, 'dopl', 24, 2, closed=True, lem=.009, vyska=.0014, tl=.004))
        else: [s.L(deska(s.lyt, 0, TAU, lambda u, h=h: L * h + .012 * np.sin(u * TAU), lambda u, h=h: L * h + .028 + .012 * np.sin(u * TAU), .0135 + .0025 * (i % 2), 'doplH' if s.druh != 'kuze' else 'kuzeD', 22, 2, closed=True, lem=.002, vyska=.0005, tl=.003)) for i in range(9) for h in [.18 + i * .088]]
        if v > 1.05 and t in ('holen', 'hroty', 'manzeta'): s.L(s.na(s.lyt, 0, L * (.22 if t != 'manzeta' else 1.08 - vy), .034 if t != 'manzeta' else .046, s.znak(.42)))
        return s
    def rukavice(s):
        s.misto = 'rukavice'; t = s.r['rukavice']; k, v, L = s.k, s.v, s.predL; pl = s.druh == 'plat'; T = s.T; HB = {'tuh': {'LeftHand': 1.}}
        if t == 'bezprste': s.slupka('rukavice_bez', lambda T: T.kosti(['LeftHand', 'LeftHandIndex1', 'LeftHandMiddle1', 'LeftHandRing1', 'LeftHandPinky1', 'LeftHandThumb1']) | (T.kosti(['LeftForeArm']) & (((T.P - T.j('LeftForeArm')) @ norm(T.j('LeftHand') - T.j('LeftForeArm'))) > np.linalg.norm(T.j('LeftHand') - T.j('LeftForeArm')) * .62)), .0024, 'kuze', 2, True, s.ruka)
        else: s.zaklad(None, None, 'kuze' if s.druh != 'latka' else 'kuzeD' if t in ('manzeta', 'pasky') else 'kuze')
        if t == 'manzeta': s.L(deska(s.pred, 0, TAU, L * .70, L * 1.01, lambda u, q: .0115 + .046 * (1 - q)**1.5, 'kov' if pl else 'kuzeL' if s.druh == 'kuze' else 'latka', 26, 6, closed=True, lem=.010, vyska=.0018, tl=.005))
        else: s.L(deska(s.pred, 0, TAU, L * .78, L * 1.0, lambda u, q: .0100 + .010 * (1 - q)**1.6, 'kov' if pl else 'kuzeD', 24, 4, closed=True, lem=.006, vyska=.0014, tl=.004))
        if pl and t not in ('bezprste', 'manzeta', 'prsteny'): s.rukavicka('kovH', .004)
        if t in ('prsteny', 'manzeta'): s.L(deska(s.ruka, TH(-60), TH(60), .006, s.rukaL * .88, .0068, 'kovH', 9, 5, lem=.0045, vyska=.0012, tl=.0025, bind=HB))
        if t == 'prsteny': s.L(s.na(s.ruka, 0, s.rukaL * .45, .0095, s.znak(.50), bind=HB)); [s.L(s._k(prsten(.0118 * k, .0026 * k, 'lem', 14, 5), T.j(f'LeftHand{p}1') * .6 + T.j(f'LeftHand{p}2') * .4, T.j(f'LeftHand{p}2') - T.j(f'LeftHand{p}1'), f'LeftHand{p}1')) for p in ('Index', 'Ring', 'Pinky')]
        if t == 'drapy':
            for p in ('Index', 'Middle', 'Ring', 'Pinky', 'Thumb'): a, b = T.j(f'LeftHand{p}3'), T.tip[T.at[f'LeftHand{p}3']]; w = norm(b - a); q = a * .35 + b * .65; l = (.036 if p != 'Thumb' else .028) * k * v**.5; d = roh(oblouk(tuple(q), tuple(q + w * l * .6 + s.hr * .004), tuple(q + w * l * 1.1 - s.hr * .010), 8), .0098 * k, 'trn'); d.bind = {'tuh': {f'LeftHand{p}3': 1.}}; s.L(d)
        if t == 'pasky': [s.L(deska(s.ruka, 0, TAU, s.rukaL * q - .007, s.rukaL * q + .007, .0055, 'bota', 20, 2, closed=True, lem=.002, vyska=.0005, tl=.002, bind=HB)) for q in (.30, .62)]; s.L(s.na(s.ruka, 0, s.rukaL * .46, .0080, [prsten(.0100, .0026, 'lem', 14, 5).turn((1, 0, 0), math.pi / 2)], bind=HB))
        if t == 'puklice': [s.L(s._k(soustruh([(0, .0115), (.005, .0105), (.013 if v > 1 else .009, 0)], 'lem', 4 if v > 1 else 10).scale(k), T.j(f'LeftHand{p}1') + s.hr * .0125 * k, s.hr, f'LeftHand{p}1')) for p in ('Index', 'Middle', 'Ring', 'Pinky')]
        if t == 'hladke' and v > 1: s.L(s.na(s.ruka, 0, s.rukaL * .45, .0115 if pl else .0045, s.znak(.34), bind=HB))
        return s
    def _k(s, d, p, osa, kost): y = norm(osa); x = norm(np.cross(y, V(.3, .2, 1))); d.frame(p, x, y, np.cross(x, y)); d.bind = {'tuh': {kost: 1.}}; return d
    def naramky(s):
        s.misto = 'naramky'; t = s.r['naramky']; k, v, L = s.k, s.v, s.predL; pl = s.druh == 'plat'; B = {'sub': ['LeftForeArm']}; m = 'kov' if pl else 'kuzeL' if s.druh == 'kuze' else 'kovH'; at = lambda a, h, o_: s.pred.at(np.array(float(a)), np.array(L * h), o_); N = lambda p, h: norm(p - (s.pred.c0 + s.pred.ax * L * h)); pr = lambda d: s.L([setattr(q, 'bind', B) or q for q in (d if isinstance(d, list) else [d])]); E = math.pi * .5
        if t not in ('spirala', 'krouzky', 'srst'): s.natepnik(m if t != 'pasky' else 'kuze', .22, .75, .0185, .0085 if pl else .0065, kyl=.004 if pl else .001, roz=.006 if pl else .002)
        if t == 'hladky': s.L(s.na(s.pred, 0, L * .48, .0265, s.znak(.62)))
        if t == 'pasky': [s.L(deska(s.pred, 0, TAU, L * h - .008, L * h + .008, .0235, 'kuzeD', 22, 2, closed=True, lem=.003, vyska=.0008, tl=.004), s.na(s.pred, TH(30), L * h, .0275, [prsten(.0082, .0022, 'lem', 12, 5).turn((1, 0, 0), math.pi / 2)])) for h in (.30, .44, .58, .70)]
        if t == 'ostny': [pr(roh(oblouk(tuple(p), tuple(p + n * .026 - s.pred.ax * .004), tuple(p + n * .046 * v**.6 - s.pred.ax * .024), 8), .0090 * k, 'trn', k=.7)) for h in (.30, .42, .54, .66) for a in (E - .5, E + .4) for p in [at(a, h, .024)] for n in [N(p, h)]]
        if t in ('kridlo', 'peri'): [pr(s.pero(p, n * .5 - s.pred.ax, (.092 - .008 * i) * k * v**.6, .0135 * k, 'lem' if t == 'kridlo' else 'pero' if i % 2 else 'kosile', n)) for i in range(5) for a in ((E,) if t == 'kridlo' else (E - .7, E, E + .7)) for h in [.66 - .09 * i] for p in [at(a, h, .023)] for n in [N(p, h)]]
        if t == 'krystal': [pr(s._kr(krystal(w * k, l * k * v**.5, 'gem', 6, .45, i), at(a, h, .020), N(at(a, h, .02), h) * 1. - s.pred.ax * .5)) for i, (a, h, l, w) in enumerate(((E, .46, .062, .0115), (E - .45, .54, .042, .0085), (E + .4, .38, .040, .0080), (E + .1, .64, .036, .0075)))]
        if t == 'spirala': a = np.linspace(0, 1, 70); th = a * TAU * 4.2; c = s.pred.at(th, L * (.24 + .48 * a), .0225); d = tah(c, kruh(8, 1, .55), 'lem', .0078 * k * np.minimum(1, np.minimum(a, 1 - a) * 9 + .25), up=tuple(s.pred.ax)); pr(d); pr(s._kr(koule(.0095 * k, 'gem', 12, 8), c[0], N(c[0], .24))); pr(s._kr(koule(.0095 * k, 'gem', 12, 8), c[-1], N(c[-1], .72)))
        if t == 'krouzky': [s.L(deska(s.pred, 0, TAU, L * h - .0065, L * h + .0065, .0205, ('lem', 'kovH')[i % 2], 24, 2, closed=True, lem=.0015, vyska=0, kulata=.002, tl=.005)) for i, h in enumerate((.26, .36, .46, .56, .66, .74))]
        if t == 'srst': s.natepnik('kuzeD', .26, .72, .0165, .005, kyl=0, roz=.001); [pr(s.tufty(lambda a, g, h=h: at(a * TAU, h, .018) + s.pred.ax * g.uniform(-.008, .008), lambda a, g, h=h: N(at(a * TAU, h, .02), h) - s.pred.ax * .3, 42, .034 * k, 'srst', .0080)) for h in (.26, .72)]
        if t == 'stitek': p = at(E, .46, .026); n = N(p, .46); D = plat(lambda u, q: np.stack([np.sin(-u * TAU) * (.06 + .94 * q) * .050, np.cos(u * TAU) * (.06 + .94 * q) * .050, .012 * (1 - q**2)], -1), 26, 5, 'kov' if s.druh != 'kuze' else 'kuzeL', closed=True, open=(0, 0, 0, 1), lem=.009, vyska=.0022, tl=.005); pr(s.polep(p + n * .008, n, [D] + [q.move(0, 0, .012) for q in s.znak(.62)], tuple(-s.pred.ax), k * v**.4))
        if pl: s.narloket('kov', lem=.006, spicka=.010 + .030 * ((s.r['cislo'] * 7) % 5) / 4)
        return s
    def _kr(s, d, p, osa): y = norm(osa); x = norm(np.cross(y, V(.3, .2, 1))); return d.frame(p, x, y, np.cross(x, y))
krejci.materialyHotove = materialy2
