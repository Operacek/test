# Blender: na husté síti vymodeluje vrásky, rty, svaly a póry a přenese je do textur pro web.
# Spuštění: blender --background --factory-startup --python kuze.py -- <složka modely> <m|z> [velikost]
import bpy, sys, json, base64, os, time
import numpy as np
root, sex, size = (sys.argv[sys.argv.index('--') + 1:] + ['4096'])[:3]; size = int(size); t0 = time.time()
d = json.load(open(os.path.join(root, 'blender', f'{sex}.json'), encoding='utf8'))
arr = lambda k, t: np.frombuffer(base64.b64decode(d[k]), dtype=t)
P = arr('P', '<f4').reshape(-1, 3); quad = arr('quad', '<u4').reshape(-1, 4); uv = arr('uv', '<f4').reshape(-1, 2); pos = arr('pos', '<u4')
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene

def build(name):
    me = bpy.data.meshes.new(name); n = len(quad)
    me.vertices.add(len(P)); me.vertices.foreach_set('co', np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1).ravel())
    me.loops.add(n * 4); me.loops.foreach_set('vertex_index', pos[quad].ravel().astype(np.int32))
    me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n * 4, 4, dtype=np.int32))
    l = me.uv_layers.new(name='UV'); u = uv[quad.ravel()].copy(); u[:, 1] = 1 - u[:, 1]; l.data.foreach_set('uv', u.ravel().astype(np.float32))
    me.update(calc_edges=True); me.validate(); me.polygons.foreach_set('use_smooth', np.ones(n, bool)); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
lo = build('telo'); hi = build('detail')
bpy.context.view_layer.objects.active = hi; hi.select_set(True); m = hi.modifiers.new('s', 'SUBSURF'); m.levels = 2; m.subdivision_type = 'CATMULL_CLARK'; bpy.ops.object.modifier_apply(modifier='s')
me = hi.data; nv = len(me.vertices); C = np.empty(nv * 3, np.float32); me.vertices.foreach_get('co', C); C = C.reshape(-1, 3); N = np.empty(nv * 3, np.float32); me.vertices.foreach_get('normal', N); N = N.reshape(-1, 3)
E = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', E); E = E.reshape(-1, 2); val = np.bincount(E.ravel(), minlength=nv).astype(np.float32)[:, None]
def soft(X, k):
    for _ in range(k):
        S = np.zeros_like(X)
        for c in range(X.shape[1]): S[:, c] = np.bincount(E[:, 0], X[E[:, 1], c], nv) + np.bincount(E[:, 1], X[E[:, 0], c], nv)
        X = S / np.maximum(val, 1)
    return X

# ---------- souřadnice hlavy: x do stran, y nahoru, z dopředu; stejné měřítko jako u vlasů
M = d['measure']; x = C[:, 0] * .0765 / M['wide']; y = 1.605 + (C[:, 2] - M['chin']) / (M['top'] - M['chin']) * .237; z = -.115 + (-C[:, 1] - M['back']) / (M['front'] - M['back']) * .23
ey = 1.605 + (d['eye'][1] - M['chin']) / (M['top'] - M['chin']) * .237; ex = abs(d['eye'][0]) * .0765 / M['wide']; ax = np.abs(x); ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
head = ss(1.56, 1.6, y) * (C[:, 2] > d['head'] - .06); front = ss(.0, .04, z) * head; man = sex == 'm'
H = np.zeros(nv, np.float32)
def noise(f, s):
    r = np.random.default_rng(s); o = np.zeros(nv, np.float32)
    for _ in range(7): k = r.normal(size=3); k *= f / np.linalg.norm(k); o += np.sin(C @ k.astype(np.float32) + r.uniform(0, 6.28))
    return o / 2.6
wob = noise(180, 3)
def crease(dist, width, depth, mask):  # rýha s měkkým valem po stranách
    global H; q = (dist / width) ** 2; H += (-np.exp(-q) + .35 * np.exp(-q / 7)) * depth * mask
def curve(pts, width, depth, mask=1., sym=True):
    px = ax if sym else x; best = np.full(nv, 9., np.float32); along = np.zeros(nv, np.float32); k = len(pts) - 1
    for i in range(k):
        a, b = np.array(pts[i]), np.array(pts[i + 1]); e = b - a; t = np.clip(((px - a[0]) * e[0] + (y - a[1]) * e[1]) / (e @ e), 0, 1); q = np.hypot(px - a[0] - t * e[0], y - a[1] - t * e[1]); w = q < best; best[w] = q[w]; along[w] = ((i + t) / k)[w]
    crease(best + wob * width * .12, width, depth, mask * front * np.sin(np.clip(along, .04, .96) * np.pi) ** .6)
g = 1. if man else .45
for i, h in enumerate((.043, .052, .0605, .069)): crease(y - ey - h - .0035 * np.cos(x * 62 + i) - wob * .0007, .0011, .00016 * g * (1 - .12 * i), front * ss(.046, .022, ax) * (.6 + .4 * np.sin(x * 90 + i * 2)))
curve([(.0065, ey + .012), (.0078, ey + .022), (.0062, ey + .031)], .0011, .00018 * g)
for a, l in ((.42, .017), (.12, .019), (-.16, .018), (-.45, .015)): curve([(ex + .0205, ey - .001 + a * .004), (ex + .0205 + l * .55 * np.cos(a), ey + l * .55 * np.sin(a)), (ex + .0205 + l * np.cos(a * 1.25), ey + l * np.sin(a * 1.25))], .0008, .00015 * g)
curve([(ex - .015, ey - .0085), (ex - .004, ey - .0135), (ex + .011, ey - .0125), (ex + .019, ey - .007)], .0011, .00016 * g); curve([(ex - .014, ey - .012), (ex - .003, ey - .0185), (ex + .012, ey - .0175)], .0014, .00013 * g)
lip = 1.6555; curve([(.0165, lip + .029), (.0235, lip + .018), (.0305, lip + .005), (.0325, lip - .004)], .0026, .00042 * g); curve([(.0315, lip - .002), (.0345, lip - .010)], .0015, .0002 * g)
rty = np.clip(1.15 - np.hypot(x / .0275, (y - lip) / .0098), 0, .3) / .3 * front * ss(.05, .075, z)
H += rty * (np.abs(np.sin(x * 1750 + np.sin(y * 900) * .7 + wob * 2.2)) ** .5 - .6) * .00011
neck = ss(1.60, 1.57, y) * ss(1.49, 1.52, y) * (ax < .075) * ss(-.07, 0, z)
for h in (1.572, 1.548, 1.523): crease(y - h - .006 * np.cos(x * 30) - wob * .0008, .0013, .00018 * (1 if man else .7), neck)
# ---------- svaly: zvýrazní se rozdíl mezi povrchem a jeho vyhlazenou podobou
S = soft(C, 90); S2 = soft(S, 160); rel = np.einsum('ij,ij->i', (C - S) * .9 + (S - S2) * 1.5, N); arms = 1 - head; H += np.clip(rel, -.004, .004) * arms * (.42 if man else .12) * (C[:, 2] > .12)
H += noise(75, 9) * noise(140, 5) * .00010 * arms + noise(420, 8) * .00002
out = C + N * H[:, None]; me.vertices.foreach_set('co', out.ravel().astype(np.float32)); me.update()
# ---------- masky pro póry: nos a tváře hrubé, rty bez pórů
nose = np.exp(-((ax / .019) ** 2 + ((y - ey + .03) / .024) ** 2)) * ss(.06, .09, z); cheek = np.exp(-(((ax - .036) / .022) ** 2 + ((y - ey + .038) / .026) ** 2)) * front; fore = front * ss(.03, .045, y - ey)
pore = np.clip(.3 + nose * 1. + cheek * .6 + fore * .25, 0, 1.2) * (1 - rty) * (1 - .6 * np.exp(-(((ax - ex) / .019) ** 2 + ((y - ey) / .011) ** 2)))
ca = me.color_attributes.new('maska', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.stack([pore, rty, head, np.ones(nv)], 1).astype(np.float32).ravel())
print('sit', nv, 'bodu', round(time.time() - t0, 1), 's', flush=True)

# ---------- jemná struktura kůže v materiálu
mat = bpy.data.materials.new('kuze'); mat.use_nodes = True; nt = mat.node_tree; L = nt.links; nd = nt.nodes
def node(t, **k):
    o = nd.new(t); [setattr(o, a, b) for a, b in k.items()]; return o
def math(op, a, b=None):
    o = node('ShaderNodeMath', operation=op)
    for i, v in enumerate((a, b)):
        if v is None: continue
        if isinstance(v, (int, float)): o.inputs[i].default_value = v
        else: L.new(v, o.inputs[i])
    return o.outputs[0]
geo = node('ShaderNodeTexCoord').outputs['Object']; at = node('ShaderNodeAttribute', attribute_name='maska'); sep = node('ShaderNodeSeparateColor'); L.new(at.outputs['Color'], sep.inputs[0])
def vor(scale, feature, rnd=1.):
    o = node('ShaderNodeTexVoronoi', feature=feature); o.inputs['Scale'].default_value = scale; o.inputs['Randomness'].default_value = rnd; L.new(geo, o.inputs['Vector']); return o.outputs['Distance']
def ramp(v, a, b):
    o = node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); L.new(v, o.inputs['Value']); o.inputs['From Min'].default_value = a; o.inputs['From Max'].default_value = b; return o.outputs['Result']
pits = math('MULTIPLY', ramp(vor(820, 'F1'), .38, .06), sep.outputs[0]); lines = math('MULTIPLY', ramp(vor(1050, 'DISTANCE_TO_EDGE'), .16, .0), .34); big = math('MULTIPLY', ramp(vor(360, 'DISTANCE_TO_EDGE'), .07, .0), .22)
depth = math('ADD', math('ADD', pits, lines), big); bump = node('ShaderNodeBump', invert=True); bump.inputs['Strength'].default_value = 1; bump.inputs['Distance'].default_value = .00013; L.new(depth, bump.inputs['Height'])
bs = nd['Principled BSDF']; L.new(bump.outputs[0], bs.inputs['Normal']); hi.data.materials.append(mat)
em = node('ShaderNodeEmission'); cc = node('ShaderNodeCombineColor'); L.new(math('SUBTRACT', 1., math('MULTIPLY', depth, .62)), cc.inputs[0]); L.new(sep.outputs[0], cc.inputs[1]); L.new(sep.outputs[1], cc.inputs[2]); L.new(cc.outputs[0], em.inputs[0]); outp = nd['Material Output']

lm = bpy.data.materials.new('cil'); lm.use_nodes = True; lo.data.materials.append(lm); tn = lm.node_tree.nodes.new('ShaderNodeTexImage'); lm.node_tree.nodes.active = tn
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 2; sc.render.threads_mode = 'FIXED'; sc.render.threads = 12; sc.view_settings.view_transform = 'Standard'
b = sc.render.bake; b.use_selected_to_active = True; b.cage_extrusion = .006; b.max_ray_distance = .014; b.margin = 12; b.normal_space = 'TANGENT'
def bake(kind, s, name, q):
    im = bpy.data.images.new(name, s, s); im.colorspace_settings.name = 'Non-Color'; tn.image = im; bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo; bpy.ops.object.bake(type=kind)
    im.filepath_raw = os.path.join(root, 'kuze', name + '.jpg'); im.file_format = 'JPEG'; im.save(quality=q); print(name, round(time.time() - t0, 1), 's', flush=True)
bake('NORMAL', size, 'n' + sex, 90); L.new(em.outputs[0], outp.inputs['Surface']); bake('EMIT', size // 2, 'c' + sex, 88)
