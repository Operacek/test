# Živé okno: otevřený Blender, který hlídá ukazka.blend a po každém uložení si načte nové modely.
# Spuštění: blender --factory-startup --python okno.py -- <složka modely>
import bpy, sys, os
root = sys.argv[sys.argv.index('--') + 1]; zdroj = os.path.join(root, 'blender', 'ukazka.blend'); stav = {'cas': 0, 'prvni': True}
def pohled(vse=False):
    for w in bpy.context.window_manager.windows:
        for a in w.screen.areas:
            if a.type != 'VIEW_3D': continue
            v = a.spaces[0]; v.shading.type = 'MATERIAL'; v.overlay.show_floor = v.overlay.show_axis_x = v.overlay.show_axis_y = v.overlay.show_relationship_lines = False
            if vse:
                v.region_3d.view_rotation = (.7071, .7071, 0, 0)
                with bpy.context.temp_override(window=w, area=a, region=[r for r in a.regions if r.type == 'WINDOW'][0]): bpy.ops.view3d.view_all()
def hlidej():
    try:
        cas = os.path.getmtime(zdroj)
        if cas != stav['cas']:
            for o in list(bpy.data.objects): bpy.data.objects.remove(o)
            bpy.data.orphans_purge(do_recursive=True)
            with bpy.data.libraries.load(zdroj) as (a, b): b.objects = a.objects
            for o in b.objects: bpy.context.scene.collection.objects.link(o)
            pohled(stav['prvni']); stav.update(cas=cas, prvni=False); zapis('nacteno', len(b.objects), 'modelu')
    except FileNotFoundError: pass
    except Exception as e: zapis('chyba', e)
    return 2.
def zapis(*a):
    with open(zdroj.replace('.blend', '.log'), 'a', encoding='utf8') as q: q.write(' '.join(map(str, a)) + '\n')
bpy.app.timers.register(hlidej, first_interval=1.5, persistent=True)
