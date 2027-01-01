# Postaví zbraně vedle sebe a uloží je do ukazka.blend. Okno spuštěné skriptem okno.py si je samo obnoví.
# Spuštění: blender -b --factory-startup --python ukazka.py -- <složka modely>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from zaklad import *
from mathutils import Vector
import zbrane
NAD = [('Válečník', ('valecnik_mec', 'valecnik_velky', 'valecnik_stit')), ('Paladin', ('paladin_mec', 'paladin_kladivo', 'paladin_stit')), ('Mág', ('mag_hul', 'mag_hulka', 'mag_kniha')), ('Čaroděj', ('carodej_hul', 'carodej_hulka', 'carodej_kniha')), ('Vyvolávač', ('vyvolavac_hul', 'vyvolavac_hulka', 'vyvolavac_kniha')), ('Lučištník', ('lucistrelec_luk', 'lucistrelec_kuse', 'toulec', 'sip', 'sipka')), ('Druid', ('druid_hul',))]
def uloz(root):
    """Uloží nejdřív stranou a pak přejmenuje, aby okno nikdy nečetlo rozepsaný soubor."""
    out = os.path.join(root, 'blender', 'ukazka.blend'); tmp = out.replace('.blend', '-pise.blend'); bpy.ops.wm.save_as_mainfile(filepath=tmp, compress=False, copy=True); os.replace(tmp, out); print('ulozeno', out)
if __name__ == '__main__':
    root = sys.argv[sys.argv.index('--') + 1]; sc = scena(vz=64); zbrane.materialy(); X0 = 0
    for n, l in NAD:
        od = X0
        for j in l:
            o, _ = zbrane.postav(j); stoji = any(q in j for q in ('stit', 'kniha')); o.rotation_euler = (0, 0, 0 if stoji else -1.15 if 'kuse' in j else -math.pi / 2 + .25); bpy.context.view_layer.update(); c = np.array([o.matrix_world @ Vector(q) for q in o.bound_box]); lo, hi = c.min(0), c.max(0); o.location = (X0 - lo[0], 0, -(lo[2] + hi[2]) / 2); X0 += hi[0] - lo[0] + .12
        t = bpy.data.curves.new(n, 'FONT'); t.body = n; t.size = .11; t.align_x = 'CENTER'; q = bpy.data.objects.new(n, t); q.location = ((od + X0) / 2, 0, -1.25); q.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(q); X0 += .22
    for o in sc.collection.objects: o.location.x -= X0 / 2
    uloz(root)
