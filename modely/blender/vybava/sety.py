# Výroba 140 setů podle recepty.py a strihy.py.
# Spuštění: blender -b --factory-startup --python sety.py -- <složka modely> nahled|ukazka|zapec|prehled [m] [z] <zaměření nebo zaměření:čísla> [/znovu] [/zad] [/r=5]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from strihy import *
import strihy, krejci
if __name__ == '__main__':
    root, co, *jm = sys.argv[sys.argv.index('--') + 1:]; sexy = [q for q in jm if q in ('m', 'z')] or ['m']; cile = []
    for q in [x for x in jm if x not in ('m', 'z') and not x.startswith('/')]:
        a, *b = q.split(':'); l = range(20) if not b else [int(c) for c in b[0].split(',')]; cile += [(a, i) for i in l]
    if co == 'prehled':
        for kl, mx, pr in zprava: print(kl, 'dva sety maji nejvic', mx, 'z 8 dalsich prvku stejnych, prumer', round(pr, 2))
        sys.exit()
    TM, TZ = Telo(root, 'm'), Telo(root, 'z'); D = {}
    for x, T in (('m', TM), ('z', TZ)): T.kosti_hlava = T.kosti(['Head']); D[x] = Mistr(T, {})
    out = os.path.join(os.path.dirname(root), 'kovarna-3d', 'art', 'vybava')
    if co == 'zkouska':
        import traceback; zle = 0
        for kl, i in cile:
            try:
                MAT.clear(); mk = {}; r = recepty.SETY[kl][i]; A, B = postav(D, 'm', kl, i, mk)[0], postav(D, 'z', kl, i, mk)[0]; a, b = A.stred + A.levo, B.stred + B.levo; zle0 = [f'{x.slot}/{x.mat[0]}: {len(x.v)} a {len(y.v)}' for x, y in zip(a, b) if len(x.v) != len(y.v) or len(x.f) != len(y.f)]; materialy2(r, recepty.DRUH[kl]); chybi = {m for d in a for m in d.mat} - set(MAT); kusu = {q.slot for q in a}
                if len(a) != len(b) or zle0 or chybi or len(kusu) != 8: raise Exception(f'dilu {len(a)} a {len(b)}, lisi se {zle0[:4]}, chybi material {chybi}, kusu {len(kusu)}')
                if any(not np.isfinite(d.v).all() for d in a + b): raise Exception('neplatna cisla: ' + str({d.slot + '/' + d.mat[0] for d in a + b if not np.isfinite(d.v).all()}))
            except Exception as e: zle += 1; tb = traceback.extract_tb(e.__traceback__)[-1]; print('ZLE', kl, i, {k: r[k] for k in ('helma', 'ramena', 'hrud', 'sukne', 'opasek', 'nohy', 'boty', 'rukavice', 'naramky')}, type(e).__name__, str(e)[:220], os.path.basename(tb.filename), tb.lineno, tb.line[:100], flush=True)
        print('zkouska', len(cile), 'setu, chyb', zle); sys.exit()
    if co == 'zapec':
        for kl, i in cile:
            if '/znovu' not in jm and os.path.exists(os.path.join(out, f'set_{kl}_{i:02d}.gz')): continue
            try: vyrob(D, TM, TZ, kl, i, out, 1280)
            except Exception as e: import traceback; print('ZLE', kl, i, e, traceback.format_exc()[-600:], flush=True)
    else:
        sc = scena(vz=24); X0 = 0.; n = 0; POC = int(next((q[3:] for q in jm if q.startswith('/r=')), 10)); STEP = .92;
        for kl, i in cile:
            MAT.clear(); r = recepty.SETY[kl][i]; materialy2(r, recepty.DRUH[kl]); material('telo', 'kuze', (.45, .27, .19), barva2=(.40, .23, .16), drs=.35); mk = {}; A = postav(D, 'm', kl, i, mk)
            for x in sexy:
                s = A[0] if x == 'm' else postav(D, x, kl, i, mk)[0]; T = D[x].T; d = [q for q in s.stred + s.levo + [w for w in (dict_(q) for q in s.levo)] if q.pohl in (None, x)] if False else [q for q in s.stred + s.levo if q.pohl in (None, x)] + [w for q in s.levo if q.pohl in (None, x) for w in [q.mirror()]]
                o, _ = slouc(d + [Dil(T.P, T.tri.tolist(), 'telo')], f'{kl}{i}{x}'); o.location = ((n % POC) * STEP, 0, -(n // POC) * 2.25); o.rotation_euler = (0, 0, .40 if '/zad' not in jm else math.pi - .5); n += 1
            print(kl, i, r['jmeno'], 'ploch', sum(len(q.f) for q in d), flush=True)
        if co == 'ukazka': import ukazka; ukazka.uloz(root)
        else:
            rad = -(-n // POC); sl = min(n, POC); W = 1300; H = rad * 2.25; B = sl * STEP; W = 1300; c = ((sl - 1) * STEP / 2, 0, 1.06 - (rad - 1) * 1.125); svetla(sc, c, 3.6 * max(1, B / 3.5), 1.35); snimek(sc, os.path.join(root, 'blender', 'nahled-sety.jpg'), (c[0], -14, c[2] + .8), c, W, int(W * H / B), H if H > B else B * H / B, vz=24)
