# Vyrábí sety podle návrhů v recepty.py. Každý set má osm samostatných kusů, které jdou nosit i jednotlivě.
# Spuštění: blender -b --factory-startup --python krejci.py -- <složka modely> nahled|ukazka|zapec <zaměření nebo zaměření:číslo> …
import sys, os, gzip, copy, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from zaklad import *
import zaklad, zbrane, zbroje, recepty
from zbroje import Dilna, Telo, Obal, deska, fn, TH, BVHTree, vahy, sousedi, NC, NR
from zbrane import listek, slunce, pera, obruc, retizek, rameno
KUSY = ['helma', 'ramena', 'hrud', 'opasek', 'kalhoty', 'boty', 'rukavice', 'naramky']
KOV = dict(zelezo=((.17, .165, .16), (.07, .05, .035), .46), popel=((.25, .24, .23), (.12, .10, .09), .44), tmava=((.105, .103, .10), (.05, .035, .025), .40), cerna=((.036, .034, .037), (.02, .013, .011), .36), obsidian=((.020, .018, .026), (.045, .03, .055), .16), ocel=((.50, .51, .53), (.28, .28, .29), .28), lestena=((.64, .65, .67), (.40, .41, .43), .18), stribro=((.62, .64, .68), (.28, .30, .35), .27), zlato=((.72, .44, .13), (.32, .16, .045), .28), bronz=((.36, .20, .09), (.11, .075, .045), .40), med=((.46, .20, .095), (.14, .10, .06), .38), ruzova=((.60, .33, .27), (.26, .12, .10), .28), modra=((.11, .19, .34), (.04, .07, .14), .28), ruda=((.30, .035, .028), (.10, .016, .014), .30), zelena=((.07, .22, .13), (.03, .09, .05), .28), fialova=((.18, .085, .31), (.07, .03, .12), .28), tyrkys=((.065, .29, .30), (.03, .11, .12), .28), bila=((.72, .69, .63), (.42, .36, .28), .34), kost=((.56, .48, .35), (.16, .10, .055), .42), drevo=((.15, .085, .040), (.055, .030, .016), .40), kura=((.105, .073, .045), (.05, .036, .024), .58))
BARVA = dict(cerna=(.022, .019, .020), hneda=(.105, .052, .024), tmavohneda=(.045, .026, .015), ruda=(.24, .016, .012), vinova=(.115, .014, .026), modra=(.018, .055, .25), nocni=(.012, .022, .078), azur=(.07, .21, .44), tyrkys=(.025, .20, .21), zelena=(.045, .17, .045), lesni=(.026, .065, .024), mech=(.060, .078, .024), zluta=(.42, .25, .045), zlata=(.50, .30, .07), bila=(.56, .54, .49), kremova=(.50, .42, .29), seda=(.14, .14, .145), fialova=(.085, .022, .155), levandule=(.25, .16, .40), ruzova=(.44, .13, .24), oranz=(.42, .11, .015), pisek=(.30, .20, .105))
ZARE = dict(led=((.14, .52, 1.), (.55, .86, 1.)), ohen=((1., .17, .02), (1., .6, .15)), fial=((.42, .08, 1.), (.8, .5, 1.)), jantar=((1., .42, .06), (1., .8, .3)), zelen=((.12, 1., .25), (.6, 1., .55)), ruda=((1., .04, .03), (1., .35, .2)), bila=((.75, .85, 1.), (1., 1., 1.)), zlata=((1., .62, .14), (1., .88, .5)), tyrkys=((.05, .85, .80), (.5, 1., .92)), ruzova=((1., .22, .55), (1., .65, .85)))
S_VLASY = ('koruna', 'celenka', 'halo', 'parohy', 'listy', 'rohy')   # pod touhle pokrývkou jsou vidět vlasy
M_JEMNE = lambda **k: dict(lem=.002, vyska=0, kulata=.0004, **k)

def kovmat(n):
    if n not in KOV: return latmat(n, 'kuze')
    c, c2, r = KOV[n]; return dict(druh='kost' if n == 'kost' else 'drevo' if n == 'drevo' else 'kura' if n == 'kura' else 'kov', barva=c, barva2=c2, drs=r, **({} if n in ('kost', 'drevo', 'kura') else dict(dulky=1. if n in ('zelezo', 'tmava', 'bronz', 'popel', 'med') else .25, vlny=.6)))
def latmat(n, k='latka', t=1.): c = tuple(v * t for v in BARVA[n]); return dict(druh=k, barva=c, barva2=tuple(v * .5 for v in c), drs=.46)
materialyHotove = None
def materialy(r, druh):
    M = material; k, l = kovmat(r['kov']), kovmat(r['lem']); orn = (r['orn'],) if r['orn'] != '-' else (); ld = lambda d: {a: b for a, b in d.items() if a not in ('dulky', 'vlny')} | dict(vlny=.4, dulky=.2)
    jm = lambda d: dict(d); mk = lambda n, d, **q: M(n, d['druh'], d['barva'], **{a: b for a, b in d.items() if a not in ('druh', 'barva')}, **q)
    mk('kov', k, lem=(.0115, ld(l), *orn)); mk('kovH', k); mk('lem', l); mk('trn', kovmat(r['lem'] if r['kov'] in ('bila', 'lestena', 'zlato') else r['kov'])); mk('supina', k, lem=(.0035, ld(l)))
    mk('krouz', dict(druh='krouzky', barva=tuple(min(.45, v * 1.3 + .05) for v in k['barva']), drs=.4)); mk('kuze', latmat(r['latka'] if druh != 'plat' else 'tmavohneda' if r['latka'] in ('bila', 'kremova', 'seda') else 'cerna', 'kuze'), steh=.009); mk('kuzeL', latmat(r['latka'], 'kuze'), lem=(.0060, ld(l) if druh != 'kuze' else latmat(r['dopl'], 'kuze', .6), *orn), steh=.0095); mk('kuzeD', latmat(r['dopl'], 'kuze'), lem=(.0050, ld(l), *orn), steh=.0085); mk('bota', latmat(r['dopl'] if r['dopl'] not in ('bila', 'kremova', 'azur', 'ruzova', 'zlata') else 'tmavohneda', 'kuze', .75), steh=.010)
    mk('latka', latmat(r['latka']), lem=(.0155, ld(l), *orn)); mk('latkaH', latmat(r['latka'])); mk('spod', latmat(r['latka'], t=.62)); mk('kosile', latmat(r['dopl'] if r['dopl'] != r['latka'] else 'tmavohneda', t=.7)); mk('dopl', latmat(r['dopl']), lem=(.0130, ld(l), *orn), sklad=.5); mk('doplH', latmat(r['dopl']))
    mk('srst', dict(druh='srst', barva=tuple(v * 1.5 + .05 for v in BARVA[r['latka']]), barva2=tuple(v * .5 + .012 for v in BARVA[r['latka']]))); mk('pero', dict(druh='srst', barva=tuple(v * 1.3 + .02 for v in BARVA[r['dopl']]), barva2=tuple(v * .6 + .01 for v in BARVA[r['latka']]))); mk('list', dict(druh='latka', barva=tuple(v * 1.5 for v in BARVA['zelena' if r['dopl'] in ('hneda', 'seda', 'cerna', 'tmavohneda') else r['dopl']]), barva2=BARVA['mech'], sklad=.3)); M('podr', 'drevo', (.03, .02, .016), barva2=(.05, .02, .014), drs=.4); M('kost', 'kost', (.60, .52, .38), barva2=(.16, .10, .055), drs=.4); M('tma', 'latka', (.004, .004, .005), drs=.6); M('kuraM', 'kura', KOV['kura'][0], barva2=KOV['kura'][1], drs=.55, mech=.9)
    if r['zare'] != '-': c, c2 = ZARE[r['zare']]; M('zare', 'zare', c, barva2=c2, zare=3); M('gem', 'zare', c, barva2=c2, zare=3)
    else: c = BARVA[r['dopl']]; M('zare', 'email', tuple(min(.6, v * 1.6 + .02) for v in c), barva2=c); M('gem', 'email', tuple(min(.6, v * 1.8 + .03) for v in c), barva2=c)

class Krejci(Dilna):
    misto = 'hrud'; pohl = None
    def zacni(s, r, druh, masky, g): s.r, s.druh, s.M, s.g, s.v = r, druh, masky, g, r['vel']; s.stred, s.levo = [], []; s.z = r['zare'] != '-'; return s
    def _zn(s, l):
        for d in l: d.slot = s.misto; d.pohl = s.pohl; d.mat = ['gem' if m == 'zFial' else m for m in d.mat]
        return l
    def S(s, *d): s.stred += s._zn([x for q in d for x in (q if isinstance(q, list) else [q])]); return s
    def L(s, *d): s.levo += s._zn([x for q in d for x in (q if isinstance(q, list) else [q])]); return s
    def obe(s, f):
        """Totéž vlevo i vpravo pro díly na ose těla."""
        for x in (1, -1): s.S(f(x))
    def rig(s, d, **kosti):
        for q in (d if isinstance(d, list) else [d]): q.bind = {'tuh': kosti}
        return d
    HLAVA, RAMENO, ZADA = dict(Head=1.), dict(LeftArm=.42, LeftShoulder=.58), dict(Spine2=1.)
    def polep(s, p, n, dily, up=(0, 1, 0), k=1.):
        """Přenese ozdobu (osa z ven) na bod p s normálou n."""
        n = norm(n); u = V(*up); y = norm(u - n * (u @ n)); x = np.cross(y, n); o = []
        for d in dily: d = d.copy(); d.scale(k); d.frame(p, x, y, n); o.append(d)
        return o
    def znak(s, k=1.):
        """Znak setu na hruď, opasek a přilbu podle jeho tématu."""
        t = s.r['ramena']; gem = [drahokam(.0135, .012, 'gem', 10).turn((1, 0, 0), math.pi / 2).move(0, 0, .004)]; ob = [prsten(.0165, .0032, 'lem', 24, 7).turn((1, 0, 0), math.pi / 2)]
        if t in ('slunce', 'plameny'): return slunce(.050 * k, 'lem', 16, .0045) + gem
        if t in ('kridla', 'peri'): return ob + gem + [q if x > 0 else q.scale(-1, 1, 1) for x in (1, -1) for q in [w.move(.014, 0, 0) for w in pera(5, .078 * k, .0115 * k, 'lem', .85, .0026)]]
        if t in ('listy', 'kvety', 'houby'): return gem + [listek((0, 0, 0), (math.sin(a), math.cos(a), .15), (0, 0, 1), .044 * k, .0125 * k, 'lem') for a in np.arange(5) / 5 * TAU]
        if t in ('prstence', 'koule', 'ulomky'): return ob + gem + [q.turn((1, 0, 0), math.pi / 2) for q in obruc(.034 * k, .0024, .0034, 'lem', 'zare', 32)]
        if t in ('krystaly',): return ob + [krystal(.0085 * k, .034 * k, 'gem', 6, .5, i).turn((0, 0, 1), -a) for i, a in enumerate((0, .7, -.7))] + gem
        if t in ('trny', 'rohy', 'drak', 'cepele', 'veze'): return ob + gem + [roh(oblouk((math.cos(a) * .014, math.sin(a) * .014, 0), (math.cos(a) * .030 * k, math.sin(a) * .030 * k, .003), (math.cos(a) * .046 * k, math.sin(a) * .046 * k, .001), 7), .0052, 'lem') for a in np.arange(4) / 4 * TAU + .785]
        return ob + gem
    def plamen(s, p, smer, l, w, mat='zare', f=0.):
        smer = norm(V(*smer)); b = norm(np.cross(smer, V(.3, .1, 1))); t = np.linspace(0, 1, 12); c = np.array([p + smer * l * q + b * .16 * l * math.sin(q * 5.5 + f) * q for q in t]); ww = w * np.sin(np.pi * np.clip(t * .82 + .16, 0, 1))**.8 + .0006; return tah(c, [[1, 0], [.4, .7], [0, 1], [-.4, .7], [-1, 0], [0, -.9]], mat, np.stack([ww, ww * .34], -1), up=tuple(b))
    def pero(s, p, smer, l, w, mat, n, hnuti=.18): smer = norm(V(*smer)); n = norm(n); t = np.linspace(0, 1, 9); c = np.array([p + smer * l * q + n * hnuti * l * math.sin(q * 1.9) * q - V(0, .10 * l * q * q, 0) for q in t]); b = norm(np.cross(smer, n)); ww = w * np.sin(np.pi * np.clip(t * .84 + .13, 0, 1))**.55 + .0005; return tah(c, [[1, 0], [.5, .5], [0, 1], [-.5, .5], [-1, 0], [0, -.4]], mat, np.stack([ww, np.full(9, max(.0016, w * .13))], -1), up=tuple(b))

    # ---------- nárameníky
    def ramena(s):
        s.misto = 'ramena'; r, v, k, g, t = s.r, s.v, s.k, s.g, s.r['ramena']; plat_ = s.druh == 'plat'; cloth = s.druh == 'latka'
        if t == 'plast' or cloth and t != 'kov' and r['helma'] != 'kapuce': s.plast('latka' if cloth or t == 'plast' else 'kuzeL', .205 + .03 * v, .26, .015, .024, nv=8); s.stred[-1].slot = 'ramena'
        if t == 'plast' and cloth:
            if v > .9: s.plast('dopl', .155, .25, .012, .036, nv=6)
            return s
        mat = 'kov' if plat_ or cloth else 'kuraM' if r['kov'] == 'kura' else 'kuzeL'; R = (.106 if plat_ else .096 if not cloth else .094) * v**.8; n = 3 if plat_ else 2 if s.druh == 'kuze' else (1 if v > 1.2 else 0); up = .06 + .12 * max(0, v - .85); b = s.RAMENO
        if t in ('stit',): R *= 1.06
        s.narameniste(mat, R, n, .0105 if plat_ else .007, .0030 if plat_ else .0018, up, 110 if plat_ else 100, .50 if n > 1 else .3, .07 if t in ('cepele', 'drak', 'veze') else 0, .03 if plat_ and v > 1.1 else 0)
        P = lambda u, q: s.misa(np.array(float(u)), np.array(float(q))); N = lambda p: norm(p - s.ramC); pr = lambda d: s.L(s.rig(d, **b)); e = .9 * k * v**1.35
        if t == 'miska':
            if v > .9: pr(s.polep(P(.5, .55) , N(P(.5, .55)), [nyt(.011, 'lem').turn((1, 0, 0), math.pi / 2)]))
        elif t == 'kov': p = P(.5, .5); pr(s.polep(p + N(p) * .002, N(p), s.znak(.72)))
        elif t == 'trny':
            for u, q, l in ((.5, .44, .085), (.30, .5, .060), (.70, .5, .060), (.5, .14, .055), (.42, .78, .045), (.60, .78, .045)): p = P(u, q); d = N(p); pr([roh(oblouk(tuple(p - d * .006), tuple(p + d * l * .55 * e + V(0, .006, 0)), tuple(p + d * l * .85 * e + V(0, .026 * e, 0)), 11), .0120 * k, 'trn', k=.8)] + s.polep(p + d * .002, d, [prsten(.0128, .0030, 'lem', 16, 5).turn((1, 0, 0), math.pi / 2)]))
        elif t == 'rohy':
            for z, l in ((0, 1.), (.55, .72), (-.55, .72)): p = P(.5 + z * .32, .42); d = N(p); pr(roh(oblouk([tuple(p - d * .01), tuple(p + d * .055 * e * l + V(0, .010, 0)), tuple(p + d * .090 * e * l + V(.012, .055 * e * l, 0)), tuple(p + d * .070 * e * l + V(-.010, .125 * e * l, 0))], 0, 0, 20), .0205 * k * l, 'kost' if r['kov'] in ('kost', 'drevo', 'popel', 'cerna', 'zelezo') else 'trn', .0016, vroub=.07))
        elif t == 'cepele':
            for i in range(4): p = P(.5 + (i - 1.5) * .13, .30 + .05 * i); d = N(p); l = (.150 - .020 * i) * e; c = oblouk(tuple(p - d * .008), tuple(p + d * l * .45 + V(.010, l * .40, 0)), tuple(p + d * l * .42 + V(-.006, l * 1.02, -.02)), 12); t_ = np.linspace(0, 1, 12); pr(tah(c, [[1, 0], [0, 1], [-1, 0], [0, -1]], 'trn', np.stack([.026 * k * v**.5 * np.sin(np.pi * np.clip(t_ * .72 + .26, 0, 1))**.8 + .0006, .0042 * (1 - t_) + .0008], -1), up=(0, 0, 1)))
        elif t == 'krystaly':
            for i, (u, q, l, w) in enumerate(((.5, .36, .125, .0175), (.36, .42, .085, .0130), (.64, .42, .090, .0135), (.46, .62, .055, .0105), (.58, .18, .062, .0100), (.27, .55, .048, .009))): p = P(u, q); d = norm(N(p) + V(0, .5, 0) + V(*g.uniform(-.2, .2, 3))); c = krystal(w * k * v**.5, l * e, 'gem', 6, .45, i); x = norm(np.cross(d, V(0, .2, 1))); c.frame(p, x, d, np.cross(x, d)); pr(c)
        elif t == 'plameny':
            for i in range(7): u = .14 + i * .12; p = P(u, .30 + .10 * (i % 2)); d = N(p); pr(s.plamen(p - d * .006, d * .55 + V(.10, 1., 0) + V(0, 0, (u - .5) * .5), (.155 - .020 * abs(i - 3)) * e, .020 * k * v**.5, 'zare', i * 1.3))
        elif t == 'kridla' or t == 'peri':
            m = 'lem' if t == 'kridla' and not cloth else 'pero' if t == 'peri' else 'zare' if s.z and v > 1.25 else 'lem'; cnt = 8 if t == 'kridla' else 11
            for i in range(cnt): a = i / (cnt - 1); u = .18 + .64 * a if t == 'peri' else .40 + .14 * a; q = (.24 + .42 * (i % 3) / 2) if t == 'peri' else .22 + .05 * i; p = P(u, q); d = N(p); w = d * .6 + V(.35, .30 - .6 * a, (u - .5) * 1.4) if t == 'peri' else V(.42 + .55 * a, 1. - .85 * a, -.55 + .10 * a); pr(s.pero(p - d * .004, w, ((.100 if t == 'peri' else .205 - .013 * i)) * e, (.0140 if t == 'peri' else .0205) * k * v**.4, m, d))
        elif t == 'slunce': p = P(.5, .50); d = N(p); pr(s.polep(p + d * .004, d, slunce(.062 * e, 'lem', 16, .006) + [drahokam(.016, .014, 'gem', 12).turn((1, 0, 0), math.pi / 2).move(0, 0, .008)])); [pr(s.pero(P(.5 + (i - 2) * .09, .12), V(.25, 1, (i - 2) * .32), .085 * e * (1 - .12 * abs(i - 2)), .010 * k, 'lem', N(P(.5, .12)))) for i in range(5) if v > 1.2]
        elif t == 'stit': p = P(.5, .52); d = N(p); f = lambda u, q: np.stack([np.sin(u * TAU) * q * .078, np.cos(u * TAU) * q * .078, .030 * (1 - q**2)**.7], -1); D = plat(lambda u, q: f(1 - u, .04 + .96 * q), 30, 7, 'kov', closed=True, open=(0, 0, 0, 1), lem=.011, vyska=.0026, tl=.006); pr(s.polep(p + d * .010, d, [D] + [q.move(0, 0, .030) for q in s.znak(.8)], k=e * .95))
        elif t == 'veze':
            for i, (u, q, h) in enumerate(((.5, .34, .135), (.33, .46, .090), (.67, .46, .090), (.5, .66, .060))): p = P(u, q); d = norm(N(p) * .8 + V(0, 1, 0)); c = soustruh([(-.008, .020), (0, .0225), (.006, .018), (h * .55, .0135), (h * .60, .0175), (h * .66, .0135), (h, .0004)], 'kov' if plat_ else 'lem', 4 if i % 2 == 0 else 6); c.flat = True; x = norm(np.cross(d, V(0, 0, 1))); c.scale(k * v**.6, e / k, k * v**.6); c.frame(p - d * .004, x, d, np.cross(x, d)); pr(c); G = drahokam(.0085, .010, 'gem', 8); G.frame(p + d * (h * .60 * e / k) * 1. + np.cross(x, d) * .012 * k, x, d, np.cross(x, d)); pr(G)
        elif t == 'drak':
            for rr in range(4):
                for i in range(6): u = .10 + (i + .5 * (rr % 2)) * .80 / 5.5; p = P(min(u, .95), .92 - rr * .20); d = N(p); pr(s.supina(p + d * .004, s.paze.ax * .8 + d * .45, d, .046 * k * v**.5, .0195 * k * v**.5))
            for i in range(5): p = P(.5, .12 + i * .17); d = N(p); pr(roh(oblouk(tuple(p), tuple(p + d * .040 * e + V(-.004, .016, 0)), tuple(p + d * .052 * e + V(-.022, .050 * e, 0)), 9), .0115 * k, 'trn', .0012, k=.6))
        elif t == 'srst': pr(s.tufty(lambda a, q: (lambda p: p + N(p) * .002)(P(.06 + .88 * a, .10 + q.uniform(0, .75))), lambda a, q: N(P(.06 + .88 * a, .4)) * .8 + s.paze.ax * .6, 130, .058 * k * v**.5, 'srst', .0095))
        elif t in ('prstence', 'koule', 'ulomky'):
            c = P(.5, .40); d = N(c); q = c + d * .052 * e + V(0, .030 * e, 0)
            if t == 'prstence': [pr([w.turn(o, a).move(*q) for w in obruc(R_ * e, .0026, .0056, 'lem', 'zare', 40)]) for R_, o, a in ((.064, (0, 0, 1), -.45), (.047, (1, 0, .2), .85), (.033, (.3, .2, 1), 1.5))[:3 if v > 1.2 else 2]]; pr([krystal(.0120 * e, .030 * e, 'gem', 8, .55, 3).turn((1, 0, 0), a).move(*q) for a in (0, math.pi)])
            elif t == 'koule': pr([koule(.030 * e, 'gem', 20, 13).move(*q)]); [pr(roh(oblouk([tuple(c + V(0, 0, z) * .5 - d * .004), tuple(q + (V(-.25, -.5, 0) + V(0, 0, z * 30)) * .030 * e), tuple(q + V(.0, .2, z * 34) * .034 * e), tuple(q + V(0, 1.05, z * 14) * .032 * e)], 0, 0, 12), .0068 * k, 'trn')) for z in (.026, -.026)]; pr(roh(oblouk([tuple(c + d * .006), tuple(q + V(1.05, -.4, 0) * .032 * e), tuple(q + V(1.0, .5, 0) * .034 * e), tuple(q + V(.3, 1.15, 0) * .032 * e)], 0, 0, 12), .0068 * k, 'trn'))
            else:
                for i in range(8): a = i / 8 * TAU; h = .040 + .020 * (i % 3); p = q + V(math.cos(a) * .052, h - .030, math.sin(a) * .060) * e; w = norm(V(math.cos(a) * .4, 1, math.sin(a) * .4)); x = norm(np.cross(w, V(.1, .2, 1))); K = krystal(.0100 * e * (1 - .2 * (i % 2)), (.070 - .012 * (i % 3)) * e, 'gem' if i % 2 == 0 else 'trn', 5, .42, i); K.frame(p, x, w, np.cross(x, w)); pr(K)
                pr([w.turn((0, 0, 1), -.35).move(*q) for w in obruc(.040 * e, .0026, .0052, 'lem', 'zare', 36)])
        elif t == 'listy':
            for rr in range(3):
                for i in range(7): u = .08 + (i + .5 * (rr % 2)) * .84 / 6.5; p = P(min(u, .95), .96 - rr * .28); d = N(p); pr(listek(p + d * .005, s.paze.ax * .9 + d * .35, d, .074 * k * v**.6, .0195 * k * v**.6, 'list'))
        elif t == 'kvety':
            for u, q, z in ((.5, .36, 1.), (.32, .50, .7), (.68, .52, .75)):
                p = P(u, q); d = N(p); x = norm(np.cross(d, V(0, .1, 1))); y = np.cross(d, x); [pr(listek(p + d * .004, (x * math.cos(a) + y * math.sin(a)) + d * .55, d, .044 * e * z, .0165 * e * z, 'dopl' if i < 6 else 'list')) for i, a in enumerate(list(np.arange(6) / 6 * TAU) + list(np.arange(4) / 4 * TAU + .4))]; pr(koule(.0095 * e * z, 'gem', 12, 8).move(*(p + d * .012 * e)))
        elif t == 'houby':
            for u, q, z in ((.5, .34, 1.), (.34, .46, .7), (.64, .44, .8), (.46, .62, .55), (.60, .66, .45)): p = P(u, q); d = norm(N(p) + V(0, .8, 0)); x = norm(np.cross(d, V(0, .1, 1))); c = [soustruh(hladky([(-.006, .009), (.03, .0075), (.045, .010)], 3), 'kost', 12), soustruh(hladky([(.040, .008), (.036, .034), (.044, .040), (.060, .034), (.072, .018), (.076, 0)], 4), 'dopl', 20)]; [w.scale(e * z) for w in c]; [w.frame(p, x, d, np.cross(x, d)) for w in c]; pr(c)
        return s
    def supina(s, p, smer, n, l, w, mat='supina'):
        smer, n = norm(V(*smer)), norm(n); x = norm(np.cross(smer, n)); n = np.cross(x, smer); t = np.linspace(0, 1, 5); u = np.linspace(-1, 1, 5); ww = w * np.array([.72, 1., 1., .70, .04]); v = [[p + smer * l * a + x * b * q + n * (.006 * (1 - b * b) + .010 * math.sin(a * 2.6)) for b in u] for a, q in zip(t, ww)]; return Dil(np.array(v).reshape(-1, 3), grid_faces(5, 5), mat, np.array([[min((1 - abs(b)) * q, (1 - a) * l) for b in u] for a, q in zip(t, ww)]).ravel(), np.array([[b * q, a * l] for a, q in zip(t, ww) for b in u]))
    def tufty(s, body, smery, n, l, mat, tl=.008): return s.srst(body, smery, n, l, mat, tl, int(s.g.integers(1e6)))

    # ---------- hlava
    def helma(s):
        s.misto = 'helma'; r, v, k, h = s.r, s.v, s.k, s.r['helma']; H = lambda d: s.S(s.rig(d, **s.HLAVA)); plat_ = s.druh == 'plat'; vr, hz = s.vrch, s.hz
        na = lambda a, y, off: s.hlava.at(np.array(TH(a)), np.array(y), off); ven_ = lambda a: V(math.sin(TH(a)), 0, math.cos(TH(a)))
        if plat_ or h in ('barbut', 'hrnec', 'drak') and s.druh != 'latka':
            m = 'kov' if plat_ else 'kuzeL'; ot = dict(cepice=70, hrnec=3, slunce=30, maska=3, ptak=44).get(h, 42)
            if h == 'cepice': s._o_kupole(m)
            elif h == 'vlk': s.vlk()
            else: s.prilba(m, 'trn', ot, .0165, .012 if h in ('hreben', 'chochol') else .003, nos=h not in ('hrnec', 'maska', 'ptak')); [setattr(q, 'slot', 'helma') for q in s.stred[-3:]]
            yo = s.oko + .032 * k
            if h in ('hrnec', 'maska'):
                f = lambda u, q: (lambda a, y: s.hlava.c0 + np.stack([np.sin(a) * (s.hlava.r(a, np.maximum(y, s.brada)) + (.024 + .012 * np.cos(a * 1.1)) * k), y, np.cos(a) * (s.hlava.r(a, np.maximum(y, s.brada)) + (.024 + .012 * np.cos(a * 1.1)) * k)], -1))((u * 2 - 1) * TH(64), s.brada - .016 * k + (yo + .012 * k - s.brada + .016 * k) * q); s.S(s._o(f, 20, 12, 'kov', {'tuh': s.HLAVA}, lem=.007, vyska=.002, tl=.004))
                for x in (1, -1): a = x * np.linspace(.12, .50, 7); y = s.oko - .002 + .006 * k * np.linspace(0, 1, 7); rr = np.array([float(s.hlava.r(np.array(q), np.array(s.oko))) for q in a]) + (.0262 + .012 * np.cos(a * 1.1)) * k; H(tah(np.stack([np.sin(a) * rr, y, s.hz + np.cos(a) * rr], -1), [[1, 0], [0, 1], [-1, 0], [0, -1]], 'zare' if s.z else 'tma', np.stack([np.array([.1, .8, 1, 1, 1, .8, .1]) * .0062 * k, np.full(7, .0022)], -1), up=(0, 1, 0)))
                for i in range(5): H(s.polep(na(-22 + 11 * i, s.brada + .012 * k, .037 * k), ven_(-22 + 11 * i), [soustruh([(0, .0032), (.001, .0030), (.0012, 0)], 'tma', 8).turn((1, 0, 0), math.pi / 2)]))
        elif h == 'kapuce': s.kapuce('latka' if s.druh == 'latka' else 'latka', 62, .028, .05 + .03 * (v - .85), .013); s.stred[-1].slot = 'helma'
        elif h == 'vlk': s.vlk()
        elif h == 'maska':
            s.kapuce('latka', 64, .028, .045, .012); s.stred[-1].slot = 'helma'; s.S(s.rig(deska(s.hlava, TH(-62), TH(62), s.brada - .020 * k, lambda u: s.oko - .020 * k + .012 * k * np.abs(u * 2 - 1) - .004 * np.cos((u - .5) * 9), lambda u, q: .013 * k + .016 * k * np.exp(-((u - .5) / .10)**2) * np.sin(q * 2.6), 'dopl' if s.druh == 'latka' else 'kuzeD', 18, 9, lem=.005, vyska=.001, tl=.003), **s.HLAVA))
        elif h == 'satek':
            f = lambda u, q: (lambda a, y: s.hlava.c0 + np.stack([np.sin(a) * 1., 0 * a, np.cos(a) * 1.], -1) * ((s.hlava.r(a, np.minimum(y, vr - .03)) + .020 * k + .0035 * np.sin(q * 30 + a * 2)) * np.sqrt(np.clip(1 - np.clip((q - .5) / .52, 0, 1)**2.4, .0005, 1)))[..., None] + np.stack([0 * a, y, 0 * a], -1))(u * TAU, s.oko + .038 * k + .010 * k * np.cos(u * TAU) + (vr + .030 * k - s.oko - .038 * k) * np.sin(q * math.pi / 2)); s.S(s._o(f, 44, 16, 'latka', {'tuh': s.HLAVA}, closed=True, open=(0, 0, 1, 0), lem=.010, vyska=.0014, tl=.004)); H(s.polep(na(0, s.oko + .064 * k, .024 * k), V(0, .2, 1), s.znak(.6))); s.plast('dopl', .135, .2, .010, .020, nv=6, r0=.050) if False else None
            s.S(s.rig(deska(s.hlava, TH(112), TH(248), s.T.j('Neck')[1] - .03 * k, s.oko + .03 * k, lambda u, q: .020 + .010 * np.sin(u * 20) * (1 - q), 'latka', 16, 8, lem=.010, vyska=.0012, tl=.003), Head=.6, Neck=.4))
        elif h == 'klobouk':
            f = lambda u, q: (lambda a, rr: np.stack([np.sin(a) * rr, s.oko + .060 * k - .030 * k * q**1.6 + .016 * k * np.sin(a * 2 + .6) * q**2 + .030 * k * np.abs(np.sin(a))**2 * q**2 * (s.druh == 'kuze'), s.hz + np.cos(a) * rr], -1))(u * TAU, s.hlava.r(u * TAU, np.full(np.shape(u), s.oko + .06 * k)) + .010 * k + (.120 if s.druh == 'latka' else .098) * k * q); D = plat(f, 48, 7, 'latka' if s.druh == 'latka' else 'kuzeL', closed=True, open=(0, 0, 0, 1), lem=.011, vyska=.0015, tl=.004); D = D if np.cross(D.v[D.f[40][1]] - D.v[D.f[40][0]], D.v[D.f[40][2]] - D.v[D.f[40][0]])[1] > 0 else D.flip(); H(D); hh = (.20 + .05 * v if s.druh == 'latka' else .085) * k; t_ = np.linspace(0, 1, 16); c = np.stack([.012 * np.sin(t_ * 4) * k * (s.druh == 'latka'), s.oko + .056 * k + hh * t_, s.hz - (.075 * k * t_**2.2 if s.druh == 'latka' else 0 * t_)], -1); R0 = float(s.hlava.r(np.array(1.57), np.array(s.oko + .06 * k))) + .012 * k; R1 = float(s.hlava.r(np.array(0.), np.array(s.oko + .06 * k))) + .012 * k; kn = (1 - t_**1.15) * (1 + .03 * np.sin(t_ * 22)) + .012 if s.druh == 'latka' else np.sqrt(np.clip(1 - t_**4, .0004, 1)); H(tah(c, kruh(30), 'latkaH' if s.druh == 'latka' else 'kuze', np.stack([R0 * kn, R1 * kn], -1), up=(1, 0, 0))); pa = np.arange(40) / 40 * TAU; H(tah(np.stack([np.cos(pa) * (R0 * .985), np.full(40, s.oko + .068 * k), s.hz + np.sin(pa) * (R1 * .985)], -1), [[1, 0], [.8, 1], [-.8, 1], [-1, 0], [-.8, -1], [.8, -1]], 'dopl' if s.druh == 'latka' else 'kuzeD', np.tile([[.013 * k, .0040]], (40, 1)), up=(0, 1, 0), closed=True)); H(s.polep(V(0, s.oko + .068 * k, s.hz + R1 + .004), V(0, 0, 1), s.znak(.5), k=.8))
            if s.druh == 'kuze': [H(s.pero(V((R0) * .95, s.oko + .070 * k, s.hz + .02 - i * .02), V(.25, .55 + .1 * i, -1), (.19 - .03 * i) * k, .016 * k, 'pero', V(1, 0, 0))) for i in range(3)]
        if h in ('celenka', 'koruna', 'halo', 'parohy', 'listy', 'rohy', 'plamen', 'slunce', 'chochol', 'kridla', 'hreben', 'drak', 'ptak') :
            if not plat_ and h in ('celenka', 'koruna', 'halo', 'parohy', 'listy', 'rohy', 'plamen', 'drak', 'ptak'):
                if h in ('drak', 'ptak', 'plamen') : s.kapuce('latka', 64, .027, .045, .012); s.stred[-1].slot = 'helma'
                of = .034 if h in ('drak', 'ptak', 'plamen') else .0075; s.celenka('kovH' if r['kov'] not in ('kura', 'drevo') else 'kuraM', .052, .018 + .006 * (v > 1), of, .003, .010 if h != 'celenka' else .006); s.stred[-1].slot = 'helma'; H(s.polep(na(0, s.cY + .001, of + .007), V(0, 0, 1), [drahokam(.0088, .009, 'gem', 9).turn((1, 0, 0), math.pi / 2)]))
            o0 = .026 if plat_ else .034 if h in ('drak', 'ptak', 'plamen') else .010; yb = s.oko + .060 * k; e = k * v
            if h == 'koruna':
                for i in range(9): a = (i - 4) * (26 if v < 1.2 else 24); l = (.050 + .034 * math.cos(TH(a) * .8)) * e; q = na(a, yb, o0); o = ven_(a); H(tah(oblouk(tuple(q), tuple(q + V(0, l * .55, 0) + o * .014), tuple(q + V(0, l, 0) + o * .002), 9), [[1, 0], [.4, .6], [0, 1], [-.4, .6], [-1, 0], [0, -.6]], 'lem', np.stack([np.linspace(.0110, .0005, 9) * k * v**.5, np.linspace(.0042, .0005, 9)], -1), up=tuple(np.cross(V(0, 1, 0), o)))); H(drahokam(.0052, .006, 'gem', 8).turn((1, 0, 0), math.pi / 2).move(0, 0, 0).turn((0, 1, 0), TH(a)).move(*(q + o * .010 + V(0, .010, 0)))) if i % 2 == 0 else None
            if h in ('halo', 'slunce'):
                R = (.135 if h == 'halo' else .15) * e; c = V(0, s.oko + .055 * k, hz - .115 * k - (.03 if plat_ else 0)); H([q.turn((1, 0, 0), math.pi / 2).move(*c) for q in obruc(R, .0040, .0060, 'lem', 'zare', 64)])
                for i in range(16 if h == 'slunce' else 12): a = i / (16 if h == 'slunce' else 12) * TAU; l = (.060 if i % 2 == 0 else .032) * e; p0 = c + V(math.sin(a), math.cos(a), 0) * (R + .004); H(tah(np.array([p0, p0 + (p0 - c) / np.linalg.norm(p0 - c) * l * .35, p0 + (p0 - c) / np.linalg.norm(p0 - c) * l]), [[1, 0], [0, 1], [-1, 0], [0, -1]], 'lem' if i % 2 == 0 else 'zare', np.array([[.006, .004], [.0085, .004], [.0004, .0004]]) * k, up=(0, 0, 1)))
            if h == 'plamen': [H(s.plamen(na(0, s.oko + .07 * k, .0) * V(0, 0, 0) + V(0, s.helY + .045 * k + .050 * k * math.sin(min(1, i * .14 + .1) * math.pi) if plat_ else vr + .010 * k, hz + (.060 - .034 * i) * k), V(0, 1, -.35 - .12 * i), (.15 - .010 * i) * e, .024 * k, 'zare', i)) for i in range(6)]
            if h == 'chochol':
                for i in range(26): t_ = i / 25; y = s.helY + (vr + .028 * k - s.helY) * math.sin(min(1, t_ * .9 + .18) * math.pi / 2); z = hz + .082 * k * math.cos(t_ * math.pi * .98); H(s.pero(V(0, y - .004, z), V((i % 3 - 1) * .10, 1. - .9 * t_, -.55 - .7 * t_), (.085 + .030 * math.sin(t_ * 3.1)) * e, .0135 * k, 'pero', V((i % 3 - 1) * .5, 0, -1), .25))
            if h == 'hreben':
                for i in range(5): t_ = .12 + i * .17; y = s.helY + (vr + .030 * k - s.helY) * math.sin(min(1, t_ + .12) * math.pi / 2); z = hz + .088 * k * math.cos(t_ * math.pi * 1.05); l = (.050 + .020 * math.sin(t_ * 3.1)) * e; H(tah(oblouk((0, y - .012, z), (0, y + l * .55, z - l * .40), (0, y + l * .75, z - l * 1.15), 10), [[1, 0], [.3, .6], [0, 1], [-.3, .6], [-1, 0], [0, -1]], 'trn', np.stack([np.linspace(.0052, .0006, 10), np.linspace(.0190, .0010, 10) * k], -1), up=(1, 0, 0)))
            for x in (1, -1):
                q = na(78, yb - .006 * k, o0 + .002) * V(x, 1, 1)
                if h == 'kridla': [H(s.pero(q + V(0, .004 * i, -.006 * i), V(x * (.22 + .05 * i), 1. - .17 * i, -.55 - .13 * i), (.160 - .014 * i) * e, .0185 * k, 'lem', V(x, 0, 0))) for i in range(6)]
                if h == 'rohy': H(roh(oblouk([tuple(q), tuple(q + V(x * .060, .012, -.006) * e), tuple(q + V(x * .100, .070, .004) * e), tuple(q + V(x * .072, .150, .034) * e)], 0, 0, 26), .0205 * k * v**.5, 'kost' if r['kov'] in ('popel', 'kost', 'cerna', 'zelezo', 'drevo') else 'trn', .0014, vroub=.06)); H(s.polep(q, V(x, 0, 0), [prsten(.021, .0045, 'lem', 20, 6).turn((1, 0, 0), math.pi / 2)]))
                if h == 'drak': [H(roh(oblouk(tuple(q + V(-x * .012 * i, .020 * i, -.012 * i) * k), tuple(q + V(x * (.040 - .008 * i), .050 + .022 * i, -.060) * e), tuple(q + V(x * (.030 - .010 * i), .075 + .034 * i, -.150 + .010 * i) * e), 16), (.0165 - .0022 * i) * k, 'trn', .0012, vroub=.05)) for i in range(4)]; [H(s.supina(na(a * 1., yb + .012 * k, o0) * V(x, 1, 1), V(0, .35, -1), V(x * math.sin(TH(a)), .5, math.cos(TH(a))), .040 * k, .016 * k)) for a in (20, 48, 78, 108)]
                if h == 'parohy':
                    p = na(56, s.cY + .004, .008) * V(x, 1, 1); E = lambda *w: p + V(x * w[0], w[1], w[2]) * e; c = oblouk([tuple(p), tuple(E(.050, .055, -.010)), tuple(E(.105, .120, -.040)), tuple(E(.120, .205, -.030)), tuple(E(.095, .285, .010))], 0, 0, 24); H(roh(c, .0125 * k * v**.4, 'kost' if r['kov'] != 'kura' else 'kuraM', .0016, vroub=.05))
                    for i, w, l in ((6, V(.25, .75, .75), .075), (11, V(.95, .55, .35), .085), (15, V(-.55, .9, .35), .070), (19, V(.75, .8, -.1), .055)): q2 = c[i]; w = norm(w * V(x, 1, 1)); H(roh(oblouk(tuple(q2), tuple(q2 + w * l * .5 * e + V(x * .006, 0, 0)), tuple(q2 + w * l * e + V(0, .018, 0)), 9), .0075 * k, 'kost' if r['kov'] != 'kura' else 'kuraM', .0012))
                if h in ('parohy', 'listy') and r['ramena'] not in ('srst', 'krystaly'): [H(listek(na(a, s.cY, .012) * V(x, 1, 1), V(x * math.sin(TH(a)) * .8, .45 + .5 * (h == 'listy'), math.cos(TH(a)) * .8 - .6), V(x * math.sin(TH(a)), .4, math.cos(TH(a))), (.044 if h == 'parohy' else .070) * e, (.0115 if h == 'parohy' else .0175) * k, 'list')) for a in ((30, 44, 74, 92, 112) if h == 'parohy' else (14, 30, 46, 62, 78, 94, 110, 126, 142, 158))]
            if h == 'ptak':
                p = na(0, s.oko + .046 * k, o0 + .006); z0 = p[2]; c = oblouk([(0, s.oko + .074 * k, z0 - .030 * k), (0, s.oko + .050 * k, z0 + .012 * k), (0, s.oko + .012 * k, z0 + .050 * k), (0, s.oko - .040 * k, z0 + .058 * k)], 0, 0, 14); H(tah(c, [[1, 0], [.62, .62], [0, 1], [-.62, .62], [-1, 0], [0, -.3]], 'kovH', np.stack([np.linspace(.040, .001, 14) * k, np.linspace(.016, .0012, 14) * k], -1), up=(1, 0, 0)))
                for x in (1, -1): H(s.polep(na(30, s.oko + .046 * k, o0 + .009) * V(x, 1, 1), V(x * .5, .1, 1), [koule(.0085, 'gem', 12, 8).scale(1, 1, .5), prsten(.0098, .0024, 'lem', 18, 6).turn((1, 0, 0), math.pi / 2)])); [H(s.pero(na(70 + 14 * i, s.oko + (.062 + .006 * i) * k, o0) * V(x, 1, 1), V(x * .35, .55 - .05 * i, -1), (.125 - .010 * i) * e, .0150 * k, 'pero', V(x, .3, 0))) for i in range(5)]
        return s
    def _o_kupole(s, m):
        k = s.k; yo, y1 = s.oko + .036 * k, s.vrch + .012 * k; f = lambda u, v: (lambda th, h: s.hlava.c0 + np.stack([np.sin(th), 0 * th, np.cos(th)], -1) * ((s.hlava.r(th, np.minimum(h, s.vrch - .03)) + .016 * k) * np.sqrt(np.clip(1 - np.clip((h - (yo + (y1 - yo) * .18)) / ((y1 - yo) * .82), 0, 1)**2.3, .0004, 1)))[..., None] + np.stack([0 * th, h, 0 * th], -1))(u * TAU, yo + (y1 - yo) * np.sin(v * math.pi / 2)); s.S(s._o(f, 44, 13, m, {'tuh': s.HLAVA}, closed=True, open=(0, 0, 1, 0), lem=.010, vyska=.003, tl=.005)); s.helY, s.helD = yo, .016 * k
        for x in (1, -1): s.S(s.rig(deska(s.hlava, x * TH(62), x * TH(118), s.brada + .012 * k, yo + .004, lambda u, v: .0145 * k, m, 9, 9, lem=.006, vyska=.0016, tl=.004), **s.HLAVA))
    def vlk(s):
        """Vlčí kápě: kožešina přes hlavu, čenich nad čelem a uši."""
        k = s.k; s.kapuce('srst', 60, .032, .05, .004); s.stred[-1].slot = 'helma'; H = lambda d: s.S(s.rig(d, **s.HLAVA)); z = s.hz + float(s.hlava.r(np.array(0.), np.array(s.oko + .07 * k))); y = s.oko + .078 * k
        H(tah(oblouk([(0, y + .030 * k, z - .045 * k), (0, y + .020 * k, z + .012 * k), (0, y - .004 * k, z + .060 * k), (0, y - .016 * k, z + .078 * k)], 0, 0, 14), [[1, 0], [.72, .72], [0, 1], [-.72, .72], [-1, 0], [-.6, -.5], [.6, -.5]], 'srst', np.stack([np.linspace(.050, .016, 14) * k, np.linspace(.030, .012, 14) * k], -1), up=(1, 0, 0))); H(koule(.0105 * k, 'tma', 12, 8).move(0, y - .010 * k, z + .082 * k))
        for x in (1, -1):
            H(s.polep(V(x * .030 * k, y + .012 * k, z + .016 * k), V(x * .7, .4, .7), [koule(.0070 * k, 'gem', 10, 7)])); p = V(x * .058 * k, s.vrch - .004 * k, s.hz + .012 * k); c = oblouk(tuple(p - V(0, .02, 0)), tuple(p + V(x * .012, .040, .004) * k), tuple(p + V(x * .010, .088, -.006) * k), 9); H(tah(c, [[1, 0], [.5, .5], [0, .8], [-.5, .5], [-1, 0], [0, -.2]], 'srst', np.stack([np.linspace(.030, .001, 9) * k, np.linspace(.014, .001, 9) * k], -1), up=(1, 0, 0))); [H(roh(oblouk(tuple(q), tuple(q + V(0, -.010, .004) * k), tuple(q + V(0, -.021, .002) * k), 6), .0042 * k, 'kost')) for q in (V(x * .016 * k, y - .026 * k, z + .062 * k), V(x * .026 * k, y - .020 * k, z + .040 * k))]
        ob = lambda t, g: (lambda a: V(0, s.T.j('Neck')[1] - .045 * k + g.uniform(-.01, .012), .0) + V(math.sin(a) * .120 * k, 0, .004 + math.cos(a) * .105 * k))(TH(40) + t * TH(280)); d = s.tufty(ob, lambda t, g: (lambda a: V(math.sin(a), -.15, math.cos(a)))(TH(40) + t * TH(280)), 90, .055 * k, 'srst', .0095)
        for q in d: q.bind = {'tuh': dict(Spine2=.7, Neck=.3)}
        s.S(d)

    # ---------- hruď
    def hrudnik(s):
        s.misto = 'hrud'; r, v, k, T, h = s.r, s.v, s.k, s.T, s.r['hrud']
        if s.druh == 'latka': s.roba()
        else:
            kab = h == 'kabat'; ruk = 1. if s.druh == 'plat' or h in ('kabat', 'kazajka') else .5; s.zaklad('krouz' if s.druh == 'plat' or h == 'supiny' else 'kosile' if s.druh == 'kuze' else 'spod', None, None, ruk)
            if s.druh == 'plat':
                if h == 'lamely': s.lamely('kov', 3, 1.35, 2.75, .017, .008); s.hrud('kov', .023, .006, 2.45, .05, sval=.006)
                elif h == 'supiny': s.hrud('kovH', .018, 0, 1.55, .05, nv=12); s.supiny()
                else: s.lamely('kov', 2, 1.40, 2.35, .016, .008); s.hrud('kov', .023, dict(kyl=.014, hladka=.002, svaly=.004)[h], 2.1, .05, sval=dict(svaly=.016, kyl=.006, hladka=.004)[h])
                s.limec('kov', .050 + .016 * v, .016, .010 + .008 * max(0, v - 1))
            else:
                m = 'kuzeL'; s.hrud(m, .0155, .002, 1.45, .070, 112, sval=.003, nv=14)
                if h == 'supiny': s.supiny()
                if h == 'kazajka': s.S(deska(s.trup, TH(-7), TH(7), T.Y(1.6), T.Y(4.9), .0195, 'kuzeD', 5, 12, lem=.004, vyska=.0006, tl=.003)); s.S(s.nyty(s.trup, [(TH(x * 9.5), T.Y(t)) for t in np.linspace(1.9, 4.6, 6) for x in (1, -1)], .0185, 'lem', .0044))
                if h in ('vesta', 'kabat'): [s.S(s.na(s.trup, 0, T.Y(1.9 + i * .55), .0215, [tah(oblouk((-.026, .009 * q, 0), (0, -.004 * q, .006), (.026, -.009 * q, 0), 7), kruh(6), 'lem' if h == 'kabat' else 'bota', .0024) for q in (1, -1)])) for i in range(5)]
                if kab: s.ocas('latka', .62 if v < 1.2 else .72, 30); s.limecL('kuzeL', .05)
            ys = T.Y(4.35 if s.druh == 'plat' else 4.9); big = s.druh == 'plat' or v > 1.1
            if big and r['ramena'] not in ('miska', 'srst', 'stit'): s.S(s.na(s.trup, 0, ys, .034 if s.druh == 'plat' else .024, s.znak(1.15 * v if s.druh == 'plat' else .7 * v)))
        if r['zada'] == 'hroty':
            for i in range(5): y = T.Y(2.4 + i * .52); p = s.trup.at(np.array(math.pi), np.array(y), .018); l = (.075 + .030 * i) * k * v**.8; s.S(s.rig(roh(oblouk(tuple(p), tuple(p + V(0, l * .30, -l * .55)), tuple(p + V(0, l * .95, -l * .80)), 12), .0165 * k, 'trn', .0012, k=.6), **s.ZADA))
        if r['zada'] == 'kridla':
            zar = s.z and r['ramena'] in ('plameny', 'ulomky', 'prstence'); p0 = s.trup.at(np.array(TH(160)), np.array(T.Y(4.55)), .030); s.L(s.rig(roh(oblouk([tuple(p0 + V(-.02, -.02, .01)), tuple(p0 + V(.06, .10, -.05) * k), tuple(p0 + V(.20, .20, -.10) * k), tuple(p0 + V(.33, .19, -.12) * k)], 0, 0, 18), .017 * k, 'lem', .005), **s.ZADA))
            for i in range(12):
                a = i / 11; b = oblouk([tuple(p0), tuple(p0 + V(.06, .10, -.05) * k), tuple(p0 + V(.20, .20, -.10) * k), tuple(p0 + V(.33, .19, -.12) * k)], 0, 0, 12)[i]; w = V(.15 + .75 * a, .55 * a - .75 + .55 * a**2, -.22); l = (.30 + .20 * math.sin(a * 2.4)) * k; s.L(s.rig(s.plamen(b, w, l * 1.1, .030 * k, 'zare', i) if zar else s.pero(b, w, l, .030 * k, 'lem' if r['ramena'] != 'listy' else 'list', V(0, .2, -1), -.10), **s.ZADA))
                if i % 2 == 0 and not zar: s.L(s.rig(s.pero(b + V(0, .004, .008), w + V(.1, .1, 0), l * .58, .024 * k, 'pero', V(0, .2, -1), -.08), **s.ZADA))
        return s
    def limecL(s, mat, vys, mez=34): k = s.k; y0 = s.T.j('Neck')[1] - .032 * k; s.S(deska(s.krk, TH(mez), TH(360 - mez), y0, lambda u: y0 + vys * k * (.7 + .5 * np.sin(u * math.pi)), lambda u, v: .016 + .028 * (1 - v)**2 + .020 * v**1.6, mat, 26, 6, lem=.009, vyska=.0014, tl=.004, bind={'tuh': {'Spine2': .7, 'Neck': .3}})); return s
    def supiny(s):
        T, k = s.T, s.k; d = []
        for rr in range(8):
            y = T.Y(1.7 + rr * .40); m = 15
            for i in range(m):
                a = TH(-98 + (i + .5 * (rr % 2)) * 196 / (m - .5));
                if y > T.Y(4.3) and abs(a) > TH(66): continue
                p = s.trup.at(np.array(a), np.array(y + .030 * k), .0235); d.append(s.supina(p, V(0, -1, 0) + V(math.sin(a), 0, math.cos(a)) * .22, V(math.sin(a), .1, math.cos(a)), .056 * k, .0245 * k))
        for q in d: q.bind = {'sub': s.trup.bones}
        s.S(d)
    def ocas(s, mat, t1, mez=30, off=.006):
        """Šosy kabátu: vpředu otevřené, vzadu s rozparkem, kalhoty zůstanou vidět."""
        n0 = len(s.stred); s.pruh(mat, lambda v: mez + 10 * v, lambda v: 172 - 5 * v, 0, t1, off, 9, .008, .012, 24, 11).pruh(mat, lambda v: 188 + 5 * v, lambda v: 360 - mez - 10 * v, 0, t1, off, 9, .008, .012, 24, 11); return s
    def roba(s):
        """Kouzelníci. Muž: bunda do pasu, kabát se šosy nebo tunika s rozparky a pod tím kalhoty. Žena: róba."""
        r, v, k, T, h = s.r, s.v, s.k, s.T, s.r['hrud']; s.zaklad('spod', None, None, 1.)
        zv = lambda u, q: .0135 + .010 * ss(.7, 1, q) + .0022 * np.sin(u * TAU * 7 + np.sin(q * 9)) * (1 - q); hor = lambda u: T.Y(5.) + .030 * k - .15 * k * ss(.10, .24, np.minimum(np.abs(u - .25), np.abs(u - .75)) * -1 + .25)
        # bunda: dvě přední půlky přes sebe s lemem a zapínáním
        mz = 5 if h != 'kabat' else 13; s.S(deska(s.trup, TH(mz), TH(360 - mz), T.Y(1.0), lambda u: T.Y(5.) + .030 * k - .15 * k * ss(.10, .24, np.minimum(np.abs(u - .25), np.abs(u - .75)) * -1 + .25) - .075 * k * np.exp(-(np.minimum(u, 1 - u) / .035)**2), zv, 'latka', 50, 14, open=(1, 1, 0, 1), lem=.014, vyska=.0016, tl=.004)); s.S(deska(s.trup, TH(-mz - 7), TH(mz + 7), T.Y(1.0), T.Y(4.9), .0125, 'dopl', 9, 12, open=(0, 0, 0, 1), lem=.006, vyska=.0008, tl=.003))
        if h != 'kabat': s.S(s.nyty(s.trup, [(TH(8.5), T.Y(t)) for t in np.linspace(1.9, 4.5, 6)], .0175, 'lem', .0060))
        else: [s.S(s.na(s.trup, 0, T.Y(t), .0165, [tah(np.array([[-.040, 0, 0], [-.036, 0, .003], [.036, 0, .003], [.040, 0, 0]]), [[1, 0], [.7, 1], [-.7, 1], [-1, 0], [0, -1]], 'kuzeD', np.tile([[.0068, .0016]], (4, 1)), up=(0, 1, 0)), prsten(.0085, .0020, 'lem', 14, 6).turn((1, 0, 0), math.pi / 2).move(0, 0, .005)])) for t in (2.1, 3.0, 3.9)]
        s.limecL('latka', .045 + .03 * v, 30 if h != 'kabat' else 44)
        s.pohl = 'z'; zen = r['sukne']; rk = lambda z: s.rukav('latka', z, .0155)
        rk(.045 + .035 * (v - .8)); s.pohl = 'm'; rk(.012); s.pohl = 'm'
        # muž: délka podle střihu, vždy s rozparky a nad kolena
        if h == 'bunda': s.pruh('latka', 8, 352, 0, .145, .004, 11, .005, .012, 60, 4)
        elif h == 'tunika': [s.pruh('latka', a, b, 0, .30, .005, 9, .007, .012, 24, 7, dol=lambda u: -.03 * np.abs(u * 2 - 1)) for a, b in ((8, 84), (94, 266), (276, 352))]; s.pruh('dopl', -13, 13, 0, .27, .014, 0, lem=.010, nu=8, nv=7)
        else: s.ocas('latka', .50 if v < 1.3 else .60, 34); s.ocas('dopl', .20, 40, .016)
        s.pohl = 'z'
        if zen == 'plna': s.pruh('latka', 0, 360, 0, 1, .0, 13, .016, .018, 74, 16, closed=True).pruh('dopl', lambda q: -14 - 3 * q, lambda q: 14 + 3 * q, 0, .95, .020, 0, lem=.013, nu=10, nv=14, dol=lambda u: -.07 * np.abs(u * 2 - 1))
        elif zen == 'rozparek': s.pruh('latka', lambda q: 20 + 9 * q, lambda q: 340 - 9 * q, 0, 1, .0, 13, .015, .018, 66, 16).pruh('dopl', lambda q: -12 + 2 * q, lambda q: 12 - 2 * q, 0, .88, .006, 0, lem=.012, nu=9, nv=12, dol=lambda u: -.14 * np.abs(u * 2 - 1))
        else: s.pruh('latka', 0, 360, 0, 1, .0, 11, .017, .018, 74, 16, closed=True); [s.pruh('dopl', lambda q, a=a: a - 17 * (1 - .3 * q), lambda q, a=a: a + 17 * (1 - .3 * q), 0, .58 if i % 2 == 0 else .44, .018 + .004 * (i % 2), 0, lem=.011, nu=7, nv=8, dol=lambda u: -.14 * np.abs(u * 2 - 1)) for i, a in enumerate((0, 42, 84, 126, 234, 276, 318))]
        s.pohl = None; s.S(s.na(s.trup, 0, T.Y(4.95), .032, s.znak(.62 * v)))
        if s.z and v > 1.1: [s.S(s.na(s.trup, TH(a), T.Y(4.1), .0225, [krystal(.0062, .022, 'gem', 6, .5, 2)])) for a in (26, -26)]
    def opasky(s):
        s.misto = 'opasek'; r, v, k = s.r, s.v, s.k; sir = (.050 if s.druh == 'kuze' else .058) * (1 + .25 * (v - .85)); s.opasek('kuzeD' if s.druh != 'latka' else 'kuzeL', 1.38, sir, .034, .0055); s.S(s.prezka(0, s.pasY, s.trup, .038, 'lem', 'gem' if v > .92 else None, .025 + .008 * v)); H = {'tuh': {'Hips': 1.}}; n = 8 if v > 1 else 5
        s.S(s.nyty(s.trup, [(TH(a), s.pasY) for a in np.linspace(28, 332, n * 2)], .0375, 'lem', .0050))
        if v > 1.15: [s.S(s.na(s.trup, TH(a), s.pasY, .038, s.znak(.45)[:3] if r['ramena'] not in ('slunce', 'plameny') else [drahokam(.0095, .009, 'gem', 8).turn((1, 0, 0), math.pi / 2)])) for a in (40, -40)]
        if s.druh == 'kuze' or v < 1: s.pasO = .032; [s.S(s.vak('kuze', 'lem', TH(a), .048, .056)) for a in ((66, 296) if s.druh == 'kuze' else (290,))]
        if s.druh == 'latka' and v >= 1: [s.S([s.visi(d) for d in retizek(tuple(s.trup.at(np.array(TH(a)), np.array(s.pasY - .028), .042)), l, 'lem', .0062, int(l / .0085))]) for a, l in ((56, .07), (68, .11), (304, .09))]
        if r['ramena'] in ('listy', 'kvety'): [s.S(s.visi(listek(s.trup.at(np.array(TH(a)), np.array(s.pasY - .020), .046), V(math.sin(TH(a)) * .35, -1, math.cos(TH(a)) * .35), V(math.sin(TH(a)), .3, math.cos(TH(a))), .070 * k, .018 * k, 'list'))) for a in range(12, 372, 30)]
        return s
    def kalhoty(s):
        s.misto = 'kalhoty'; r, v, k, T = s.r, s.v, s.k, s.T; s.zaklad(None, 'krouz' if s.druh == 'plat' and v > .95 else 'kuze' if s.druh == 'plat' else 'spod' if s.druh == 'latka' else 'doplH' if r['dopl'] not in ('bila', 'ruzova', 'kremova') else 'spod', None)
        s.S(deska(s.trup, 0, TAU, T.Y(1.26), T.Y(1.62), .0095, 'bota', 40, 2, closed=True, lem=.003, vyska=.0006, tl=.003)); m = 'kov' if s.druh == 'plat' else 'kuzeL'
        if s.druh == 'plat': s.stehno('kov', .20, .80, 118, .018, .0095, .004).koleno('kov', .007, .018 + .016 * (v - .8)); L = s.kol.h1; s.L(s.na(s.kol, 0, L * .5, .046 + .016 * (v - .8), [drahokam(.0095, .009, 'gem', 8).turn((1, 0, 0), math.pi / 2)], bind={'tuh': {'LeftLeg': .6, 'LeftUpLeg': .4}})) if v > 1 else None
        elif s.druh == 'kuze':
            s.koleno('kuzeD' if r['kov'] != 'kura' else 'kuraM', .006, .006)
            if v > 1: s.stehno('kuzeL', .30, .74, 96, .013, .007, 0)
        else: s.pohl = None; s.L(deska(s.steh, TH(64), TH(112), s.stehL * .22, s.stehL * 1., .0085, 'dopl', 5, 12, open=(1, 1, 0, 0), lem=.005, vyska=.0006, tl=.002))
        t = r['sukne']; st = ('kov', 'kuzeL') if s.druh == 'plat' else ('kuzeL', 'latka')
        kon = lambda u: .05 * np.cos((u - .5) * 2.5) - .03; spic = lambda u: -.12 * np.abs(u * 2 - 1)**1.3
        if s.druh != 'latka':
            if t in ('pruhy', 'prapor'):
                c = (26, 54, 82, 110, 138) if t == 'pruhy' else (36, 66, 96, 126)
                for i, a in enumerate(c): [s.pruh(st[i % 2] if t == 'pruhy' else st[0], b - 13.5, b + 13.5, 0, (.36 if a < 100 else .32) * (1 + .15 * (v - 1)), .008 + .004 * (i % 2), 0, lem=.008, nu=6, nv=6, dol=kon if i % 2 == 0 else spic, vyska=.0024 if s.druh == 'plat' else .0012) for b in (a, 360 - a)]
            if t == 'prapor': s.pruh('dopl' if r['latka'] in ('cerna', 'seda', 'hneda', 'tmavohneda') else 'latka', lambda q: -15 - 2 * q, lambda q: 15 + 2 * q, 0, .62, .013, 0, lem=.014, nu=10, nv=12, dol=spic).pruh('dopl' if r['latka'] in ('cerna', 'seda', 'hneda', 'tmavohneda') else 'latka', lambda q: 163 - 2 * q, lambda q: 197 + 2 * q, 0, .62, .010, 7, .006, lem=.014, nu=12, nv=12); y = s.suk['bod'](np.array(0.), np.array(.34)); s.S([s.visi(q.move(0, y[1], y[2] + .0185)) for q in s.znak(.8)])
            if t == 'pruhy': s.pruh('dopl', -12, 12, 0, .44, .012, 0, lem=.010, nu=8, nv=8, dol=spic).pruh('dopl', 168, 192, 0, .42, .010, 0, lem=.010, nu=8, nv=8, dol=spic)
            if t == 'faldy' and r['hrud'] != 'kabat': [s.pruh('latka', a, b, 0, .44, .005, 9, .008, .012, 26, 8) for a, b in ((20, 172), (188, 340))]
            if t == 'listy': [s.pruh(('latka', 'kuzeL')[(i + w) % 2], lambda q, a=a, W_=W_: a - W_ * (1 - .35 * q), lambda q, a=a, W_=W_: a + W_ * (1 - .35 * q), 0, t1 + .03 * ((i * 7) % 3 - 1), of + .003 * (i % 2), 0, lem=.009, nu=6, nv=8, dol=lambda u: -.13 * np.abs(u * 2 - 1)**1.5, vyska=.001) for w, (n, t1, of, W_) in enumerate(((10, .52, .003, 20.5), (10, .34, .012, 18))) for i in range(n) for a in [(i + .5 * w) * 360 / n]]
        return s
    def obuv(s):
        s.misto = 'boty'; v = s.v
        if s.druh == 'plat': s.boty('bota', 'podr', .5).holen('kov', .11, .96, .023, .0095, cel=True).strevic('kov', 4 if v > 1 else 3)
        else:
            vy = (.62 if s.druh == 'kuze' else .70) + .08 * (v - 1); m = 'kuzeL' if s.druh == 'kuze' else 'bota'; s.boty(m, 'podr', vy, .010)
            for t in ((.40, .66) if s.druh == 'kuze' else (.32,)): s.L(deska(s.lyt, 0, TAU, s.lytL * t - .009, s.lytL * t + .009, .0265 - .008 * t, 'kuzeD', 22, 2, closed=True, lem=.002, vyska=.0006, tl=.005), s.na(s.lyt, TH(70), s.lytL * t, .0320 - .008 * t, [prsten(.0090, .0022, 'lem', 12, 5).turn((1, 0, 0), math.pi / 2)]))
            if v > 1.05: s.L(deska(s.lyt, TH(-66), TH(66), lambda u: s.lytL * (1.02 - vy) - .028 * np.exp(-((u - .5) / .18)**2), s.lytL * .93, lambda u, q: .0245 + .005 * np.exp(-((u - .5) / .05)**2), 'kovH' if s.r['kov'] not in ('kura',) else 'kuraM', 14, 10, lem=.007, vyska=.0018, tl=.004)); s.L(s.na(s.lyt, 0, s.lytL * (1.08 - vy), .034, [drahokam(.0088, .008, 'gem', 8).turn((1, 0, 0), math.pi / 2)]))
            if s.r['ramena'] == 'srst': ob = lambda t, q: s.lyt.at(np.array(t * TAU), np.array(s.lytL * (1.03 - vy) + q.uniform(-.012, .012)), .020); s.L([setattr(q, 'bind', {'sub': ['LeftLeg']}) or q for q in s.tufty(ob, lambda t, q: norm(ob(t, q) - (s.lyt.c0 + s.lyt.ax * s.lytL * .4)) + V(0, -.5, 0), 80, .048 * s.k, 'srst', .009)])
        return s
    def rukavice(s):
        s.misto = 'rukavice'; v = s.v; s.zaklad(None, None, 'kuze'); L = s.predL; kb = lambda u, q: .0100 + .016 * (1 - q)**1.6
        s.L(deska(s.pred, 0, TAU, L * .74, L * 1.0, kb, 'kov' if s.druh == 'plat' else 'kuzeD', 24, 5, closed=True, lem=.007, vyska=.0016, tl=.004))
        if s.druh == 'plat': s.rukavicka('kovH', .004)
        elif v > 1: s.L(deska(s.ruka, TH(-60), TH(60), .006, s.rukaL * .88, lambda u, q: .0068, 'kovH' if s.druh == 'latka' and s.r['kov'] != 'kura' else 'kuzeL', 9, 5, lem=.0045, vyska=.0012, tl=.0025, bind={'tuh': {'LeftHand': 1.}})); s.L(s.na(s.ruka, 0, s.rukaL * .45, .0095, [drahokam(.0080, .008, 'gem', 8).turn((1, 0, 0), math.pi / 2)], bind={'tuh': {'LeftHand': 1.}}))
        return s
    def naramky(s):
        s.misto = 'naramky'; v, L = s.v, s.predL; m = 'kov' if s.druh == 'plat' else 'kuzeL' if s.druh == 'kuze' else 'kovH'; s.natepnik(m, .20, .76, .0185, .0085 if s.druh == 'plat' else .0065, kyl=.006 if s.druh == 'plat' else .002, roz=.008 if s.druh == 'plat' else .003)
        if s.druh == 'plat': s.narloket('kov', lem=.006, spicka=.016 + .018 * (v - .85))
        if s.druh == 'kuze': [s.L(deska(s.pred, 0, TAU, L * t - .006, L * t + .006, .0250 + .002 * (1 - t), 'bota', 22, 2, closed=True, lem=.002, vyska=.0006, tl=.004)) for t in (.34, .50, .66)]
        elif v > .95: s.L(s.na(s.pred, 0, L * .46, .0265, s.znak(.50)))
        t = s.r['ramena']
        if v > 1.1 and t in ('trny', 'cepele', 'drak', 'rohy', 'veze'): [s.L(setattr(q, 'bind', {'sub': ['LeftForeArm']}) or q) for a in (.32, .46, .60) for p in [s.pred.at(np.array(math.pi * .5), np.array(L * a), .024)] for n in [norm(p - (s.pred.c0 + s.pred.ax * L * a))] for q in [roh(oblouk(tuple(p), tuple(p + n * .028 - s.pred.ax * .006), tuple(p + n * .042 - s.pred.ax * .030), 8), .0085 * s.k, 'trn', k=.6)]]
        if v > 1.1 and t in ('kridla', 'peri'): [s.L(setattr(q, 'bind', {'sub': ['LeftForeArm']}) or q) for i in range(4) for p in [s.pred.at(np.array(math.pi * .5), np.array(L * (.62 - .10 * i)), .022)] for n in [norm(p - (s.pred.c0 + s.pred.ax * L * (.62 - .10 * i)))] for q in [s.pero(p, n * .55 - s.pred.ax, (.075 + .008 * i) * s.k * v**.5, .012 * s.k, 'lem' if t == 'kridla' else 'pero', n)]]
        return s
    def vse(s):
        s.sukne(.055, .09, 1.42); s.hrudnik(); s.ramena(); s.helma(); s.opasky(); s.kalhoty(); s.obuv(); s.rukavice(); s.naramky(); s.stred = [ven(q, True) for q in s.stred]; s.levo = [ven(q, True) for q in s.levo]; return s

zaklad_rows = zaklad.rows
def rows_(L, n, a, b, lem):
    """Méně řad u lemu než u prvních setů, aby 140 setů nebylo zbytečně těžkých."""
    e = np.array([0, .0020, lem * .88, lem + .0018]) / max(L, .02); e = e[e < .3] if lem > .0025 else np.array([0.]); p = list(e) if a else [0.]; q = list(1 - e[::-1]) if b else [1.]; m = np.linspace(p[-1], q[0], max(2, int(n * .80) + 1))[1:-1]; return np.array(p + list(m) + q)
zaklad.rows = rows_; zbroje.plat.__globals__['rows'] = rows_

def skryj_kus(s, masky):
    """Oděv schovaný pod pláty téhož kusu se vyhodí."""
    for sl in KUSY:
        vse = [q for q in s.stred + s.levo if q.slot == sl]; sp = [q for q in vse if hasattr(q, 'telo')]
        if not sp: continue
        if sl + '_skr' not in masky:
            v, f, n = [], [], 0
            for q in [x for x in vse + [x.mirror() for x in s.levo if x.slot == sl] if not hasattr(x, 'telo') and len(x.v) > 60 and not (x.bind and x.bind.get('suk') is not None) and x.pohl is None and x.mat[0] in ('kov', 'kovH', 'kuzeL', 'kuzeD', 'latka', 'dopl', 'bota', 'kuraM')]: v.append(q.v); f += [tuple(i + n for i in x) for x in q.f]; n += len(q.v)
            l = []
            if f:
                B = BVHTree.FromPolygons(np.concatenate(v).tolist(), f)
                for d in sp:
                    N = s.T.N[d.bind['pres']]; c = np.array([B.ray_cast(tuple(p - m * .002), tuple(m), .05)[0] is not None for p, m in zip(d.v, N)]); q = np.array(d.f)
                    for _ in range(2): bad = ~c[q].all(1); c[np.unique(q[bad])] = False
                    l.append(c[q].all(1))
            masky[sl + '_skr'] = l
        for d, z in zip(sp, masky[sl + '_skr']): d.f = [x for x, h in zip(d.f, z) if not h]; d.mat = [x for x, h in zip(d.mat, z) if not h]
def zakryte_kusy(T, s):
    """Pro každý kus zvlášť: které body kůže zakrývá."""
    o = {}
    for sl in KUSY:
        vse = [q for q in s.stred + s.levo if q.slot == sl and q.pohl in (None, T.sex)]; ob = np.zeros(len(T.P), bool); v, f, n = [], [], 0
        for d in vse + [q.mirror() for q in s.levo if q.slot == sl and q.pohl in (None, T.sex)]:
            if hasattr(d, 'telo'): continue
            if d.bind and d.bind.get('suk') is not None or len(d.v) < 60: continue
            v.append(d.v); f += [tuple(i + n for i in x) for x in d.f]; n += len(d.v)
        for d in vse:
            if hasattr(d, 'telo'):
                ob[d.telo] = True
                # středy hran a ploch sítě těla patří ke stejné látce
                W = ob[:T.nV]; q = T.low; fc = W[q].all(1); ob[len(T.P) - len(q):] |= fc
                if d in s.levo: m = T.P[d.telo] * V(-1, 1, 1); kd = T.kd(None); ob[[kd.find(p)[1] for p in m]] = True
        if f:
            B = BVHTree.FromPolygons(np.concatenate(v).tolist(), f); lo, hi = np.concatenate(v).min(0) - .03, np.concatenate(v).max(0) + .03; ix = np.nonzero(((T.P > lo) & (T.P < hi)).all(1) & ~T.kosti_hlava & ~ob)[0]
            for i in ix: p = T.P[i] - T.N[i] * .004; ob[i] = B.ray_cast(tuple(p), tuple(T.N[i]), .055)[0] is not None
        # mezilehlé body: zakryté, když jsou zakryté všechny sousední
        near = np.zeros(len(T.P), int); cnt = np.zeros(len(T.P), int); t = T.tri
        for a, b in ((0, 1), (1, 2), (2, 0)): np.add.at(near, t[:, a], ob[t[:, b]]); np.add.at(cnt, t[:, a], 1)
        ob |= (near >= cnt * .5) & (cnt > 0) & any(hasattr(d, 'telo') for d in vse); o[sl] = ob
    return o

ZRC = None
def postav(D, sex, kl, i, masky):
    r = recepty.SETY[kl][i]; s = copy.copy(D[sex]); s.zacni(r, recepty.DRUH[kl], masky, np.random.default_rng(1000 * i + len(kl))); s.vse(); skryj_kus(s, masky); return s, r
def vyrob(D, TM, TZ, kl, i, out, size):
    t0 = time.time(); scena(vz=14); r = recepty.SETY[kl][i]; materialyHotove(r, recepty.DRUH[kl]); mk = {}; A, _ = postav(D, 'm', kl, i, mk); B, _ = postav(D, 'z', kl, i, mk); d = A.stred + A.levo; dz = B.stred + B.levo; jm = f'{kl}_{i:02d}'; assert len(d) == len(dz) and all(len(a.v) == len(b.v) and len(a.f) == len(b.f) for a, b in zip(d, dz)), jm
    o, own = slouc(d, jm); rozbal(o, .0018); levo = np.concatenate([np.full(len(q.v), k >= len(A.stred)) for k, q in enumerate(d)]); kus = np.concatenate([np.full(len(q.v), KUSY.index(q.slot) + 16 * (0 if q.pohl is None else 1 if q.pohl == 'm' else 2)) for q in d]); me = o.data
    # při zapékání stojí každý kus i každý pás látky stranou, takže na sebe nevrhají stín
    pos = np.concatenate([q.v + (V(3. + 2.2 * (k % 9), -4., 3. * (k // 9)) if q.bind and q.bind.get('suk') is not None else V(0, 0, 2.5 * KUSY.index(q.slot) + (30 if q.pohl == 'm' else 60 if q.pohl == 'z' else 0))) for k, q in enumerate(d)]); me.vertices.foreach_set('co', bl(pos).astype(np.float32).ravel()); me.update(); L = zapec(o, size, os.path.join(out, 'set_' + jm), 14)
    J, W, I, Q, Su = vahy(TM, d); LP = np.arange(56); [LP.__setitem__(TM.at[n], TM.at[n.replace('Left', 'R@').replace('Right', 'Left').replace('R@', 'Right')]) for n in TM.names]
    extra = {'nc': NC, 'nr': NR, 'kusy': KUSY, 'sit': {'m': np.round(A.suk['sit'], 4).tolist(), 'z': np.round(B.suk['sit'], 4).tolist()}, 'zrcadlo': [int(v) for v in LP], 'vlasy': int(r['helma'] in S_VLASY and recepty.DRUH[kl] != 'plat'), 'zakryto': {}}; per = {'lv': levo.astype('u1'), 'c': kus.astype('u1')}
    zm, zz = zakryte_kusy(TM, A), zakryte_kusy(TZ, B)
    for sl in KUSY: z = sousedi(TM, zm[sl] & zz[sl], 1); extra['zakryto'][sl] = base64.b64encode(np.packbits(z, bitorder='little').tobytes()).decode()
    li = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', li)
    for x, l in (('z', dz), ('m', d)):
        v = np.concatenate([q.v for q in l]); me.vertices.foreach_set('co', bl(v).astype(np.float32).ravel()); me.update(); nn = np.array([c.vector[:] for c in me.corner_normals]); nn = np.stack([nn[:, 0], nn[:, 2], -nn[:, 1]], 1); per['p' + x] = np.round(np.concatenate([v, 0 * v[:, :1]], 1) * 12000).astype('<i2'); per['n' + x] = (lambda nn: lambda src, first: np.round(np.concatenate([nn[first], 0 * nn[first][:, :1]], 1) * 127).astype('i1'))(nn)
    w = np.round(Q * 255); w[:, 0] = 255 - w[:, 1] - w[:, 2]; per.update(j=J, w=W, b=np.concatenate([I, 0 * I[:, :1]], 1).astype('<u2'), q=np.concatenate([w, 0 * w[:, :1]], 1).astype('u1'), s=np.round(np.clip(Su, -1, 1) * 32767).astype('<i2'), p=None, n=None); f = os.path.join(out, 'set_' + jm); vyvez(o, f, extra, per); b = open(f + '.bin', 'rb').read(); gzip.open(f + '.gz', 'wb', 9).write(b); os.remove(f + '.bin'); print('HOTOVO', jm, r['jmeno'], 'kB', os.path.getsize(f + '.gz') // 1024, '+', sum(os.path.getsize(f'{f}_{q}.webp') for q in 'bno') // 1024, 'zakryto', {q: int(np.unpackbits(np.frombuffer(base64.b64decode(extra['zakryto'][q]), 'u1')).sum()) for q in KUSY}, round(time.time() - t0, 1), 's', flush=True)
