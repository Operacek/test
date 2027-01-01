# Složí z připravených dat celou postavu do souboru .blend: tělo, prádlo, kůže, oči, vlasy a kostra s vahami.
# Spuštění: blender --background --factory-startup --python postava.py -- <složka modely> <m|z>
import bpy, sys, json, base64, os, math
import numpy as np
root, sex = sys.argv[sys.argv.index('--') + 1:][:2]; name = {'m': 'muz', 'z': 'zena'}[sex]
d = json.load(open(os.path.join(root, 'blender', f'cela_{sex}.json'), encoding='utf8'))
arr = lambda k, t: np.frombuffer(base64.b64decode(d[k]), dtype=t)
bl = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1).astype(np.float32)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
P = bl(arr('P', '<f4').reshape(-1, 3)); quad = arr('quad', '<u4').reshape(-1, 4); uv = arr('uv', '<f4').reshape(-1, 2); pos = arr('pos', '<u4'); J = arr('J', 'u1').reshape(-1, 4); W = arr('W', 'u1').reshape(-1, 4); cloth = arr('cloth', '<f4')

def material(n):
    m = bpy.data.materials.new(n)
    if not m.node_tree: m.use_nodes = True
    return m, m.node_tree, m.node_tree.nodes['Principled BSDF']
def image(f, data):
    i = bpy.data.images.load(os.path.join(root, 'kuze', f)); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; i.pack(); return i
def texture(nt, f, data):
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = image(f, data); return t

# ---------- kůže a prádlo
skin, nt, b = material('Kůže'); col = texture(nt, f'{sex}0.jpg', False); mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs[0].default_value = 1
ins = [i for i in mix.inputs if i.type == 'RGBA']; nt.links.new(col.outputs['Color'], ins[0]); ins[1].default_value = (*[min(1, t * 1.25) for t in d['tone']], 1); nt.links.new([o for o in mix.outputs if o.type == 'RGBA'][0], b.inputs['Base Color'])
nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(texture(nt, f'n{sex}.jpg', True).outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal']); b.inputs['Roughness'].default_value = .48; b.inputs['Subsurface Weight'].default_value = .12; b.inputs['Subsurface Radius'].default_value = (1, .35, .2); b.inputs['Subsurface Scale'].default_value = .012

me = bpy.data.meshes.new('Tělo'); n = len(quad); me.vertices.add(len(P)); me.vertices.foreach_set('co', P.ravel()); me.loops.add(n * 4); me.loops.foreach_set('vertex_index', pos[quad].ravel().astype(np.int32)); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n * 4, 4, dtype=np.int32))
u = uv[quad.ravel()].copy(); u[:, 1] = 1 - u[:, 1]; me.uv_layers.new(name='UV').data.foreach_set('uv', u.ravel().astype(np.float32)); me.materials.append(skin); me.polygons.foreach_set('use_smooth', np.ones(n, bool)); me.update(calc_edges=True); me.validate()
# okraj prádla počítá materiál z hodnoty „pradlo“ v bodech, proto je hladký
me.attributes.new('pradlo', 'FLOAT', 'POINT').data.foreach_set('value', cloth.astype(np.float32)); nt = skin.node_tree; at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'pradlo'; gt = nt.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = 0; nt.links.new(at.outputs['Factor'], gt.inputs[0]); fb2 = nt.nodes.new('ShaderNodeBsdfPrincipled'); fb2.inputs['Base Color'].default_value = (.045, .05, .058, 1); fb2.inputs['Roughness'].default_value = .85; ms = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(gt.outputs[0], ms.inputs[0]); nt.links.new(b.outputs[0], ms.inputs[1]); nt.links.new(fb2.outputs[0], ms.inputs[2]); nt.links.new(ms.outputs[0], [q for q in nt.nodes if q.type == 'OUTPUT_MATERIAL'][0].inputs['Surface'])
body = bpy.data.objects.new('Tělo', me); sc.collection.objects.link(body)

# ---------- kostra a váhy
ad = bpy.data.armatures.new('Kostra'); arm = bpy.data.objects.new('Kostra', ad); sc.collection.objects.link(arm); arm.show_in_front = True; ad.display_type = 'STICK'; bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT'); H = bl(np.array(d['head'])); T = bl(np.array(d['tail'])); eb = []
for i, (bn, up) in enumerate(d['bones']):
    e = ad.edit_bones.new(bn); e.head = H[i].tolist(); t = T[i] if np.linalg.norm(T[i] - H[i]) > .004 else H[i] + [0, 0, .03]; e.tail = t.tolist(); e.parent = eb[up] if up >= 0 else None; eb.append(e)
bpy.ops.object.mode_set(mode='OBJECT'); groups = [body.vertex_groups.new(name=bn) for bn, _ in d['bones']]
for i, g in enumerate(groups):
    w = np.where(J == i, W, 0).sum(1)
    for v in np.unique(w[w > 0]): g.add(np.nonzero(w == v)[0].tolist(), float(v) / 255, 'REPLACE')
body.parent = arm; body.modifiers.new('Kostra', 'ARMATURE').object = arm

def to_head(o):
    o.parent = arm; o.parent_type = 'BONE'; o.parent_bone = 'Head'; bpy.context.view_layer.update(); o.matrix_world = __import__('mathutils').Matrix.Identity(4)
# ---------- oči
em, nt, eb2 = material('Oko'); eb2.inputs['Roughness'].default_value = .05; at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'barva'; nt.links.new(at.outputs['Color'], eb2.inputs['Base Color'])
for k, c in enumerate(bl(np.array(d['eyes']))):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=96, radius=1, rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; bpy.ops.object.transform_apply(rotation=True); o.name = ('Oko levé', 'Oko pravé')[k]; m = o.data; co = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', co); co = co.reshape(-1, 3); r = np.hypot(co[:, 0], co[:, 2]); f = co[:, 1] < 0; C = np.tile([.72, .67, .63, 1], (len(co), 1)); C[f & (r < .47)] = [*np.array(d['iris']) * 1.3, 1]; C[f & (r < .18)] = [.002, .002, .002, 1]
    m.color_attributes.new('barva', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', C.astype(np.float32).ravel()); m.vertices.foreach_set('co', (co * d['eyeR'] + c).astype(np.float32).ravel()); m.materials.append(em); m.update(); bpy.ops.object.shade_smooth(); to_head(o)

# ---------- vlasy, obočí a vousy jako skutečné křivky
S = bl(arr('hair', '<f4').reshape(-1, 3)); sizes = arr('sizes', '<u4').astype(np.int32); hc = bpy.data.hair_curves.new('Vlasy'); hc.add_curves(sizes.tolist()); hc.points.foreach_set('position', S.ravel()); hc.points.foreach_set('radius', arr('rad', '<f4')); hm, nt, hb = material('Vlasy'); hb.inputs['Base Color'].default_value = (*d['hairColor'], 1); hb.inputs['Roughness'].default_value = .38; hc.materials.append(hm); ho = bpy.data.objects.new('Vlasy', hc); sc.collection.objects.link(ho); to_head(ho)

# ---------- světla, kamera a nastavení
def light(n, loc, e, size, c):
    l = bpy.data.lights.new(n, 'AREA'); l.energy = e; l.size = size; l.color = c; o = bpy.data.objects.new(n, l); o.location = loc; sc.collection.objects.link(o); o.rotation_euler = (__import__('mathutils').Vector((0, 0, 1.2)) - o.location).to_track_quat('-Z', 'Y').to_euler()
light('Hlavní světlo', (1.8, -2.4, 2.6), 130, 1.2, (1, .93, .85)); light('Doplňkové světlo', (-2.4, -1.4, 1.6), 45, 2, (.8, .9, 1)); light('Zadní světlo', (-.8, 2.4, 2.4), 110, 1, (1, .92, .8))
wd = bpy.data.worlds.new('Okolí'); sc.world = wd; wd.color = (.04, .04, .045); cam = bpy.data.cameras.new('Kamera'); cam.lens = 70; co = bpy.data.objects.new('Kamera', cam); sc.collection.objects.link(co); tall = float(P[:, 2].max()); co.location = (1.6, -4.6, tall * .6); co.rotation_euler = (__import__('mathutils').Vector((0, 0, tall * .5)) - co.location).to_track_quat('-Z', 'Y').to_euler(); sc.camera = co
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = 700, 1000; sc.render.threads_mode = 'FIXED'; sc.render.threads = 12
bpy.ops.object.select_all(action='DESELECT'); out = os.path.join(root, 'blender', name + '.blend'); bpy.ops.wm.save_as_mainfile(filepath=out, compress=True)
if '--nahled' in sys.argv:
    sc.cycles.samples = 16; sc.render.filepath = os.path.join(root, 'blender', name + '.png'); bpy.ops.render.render(write_still=True)
print('HOTOVO', out, round(os.path.getsize(out) / 1e6, 1), 'MB', 'kosti', len(ad.bones), 'vlasu', len(sizes), flush=True)
