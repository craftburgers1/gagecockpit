"""식빵 자세의 회색 고양이. 사용법: python3 cat.py <out폴더> [look]"""
import sys, os, math, random
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
from mathutils import noise
OUT = sys.argv[1]; reset('/nonexistent')
mat('fur', 0xffffff, .95); mat('eye', 0x6f7a35, .06); mat('pupil', 0x050505, .05); mat('nose', 0x8d5a52, .5); mat('hair', 0xf2efe9, .6); mat('inear', 0x9c7d75, .9)
S = [(0, .085, -.03, .098, .085, .15), (0, .1, -.1, .1, .092, .1), (0, .095, .07, .078, .09, .09), (0, .115, .1, .06, .075, .06),   # 몸통, 엉덩이, 가슴, 목
     (0, .195, .135, .066, .058, .06), (.03, .182, .165, .032, .028, .03), (-.03, .182, .165, .032, .028, .03), (0, .19, .18, .034, .024, .028), (0, .17, .175, .024, .016, .022), (0, .222, .13, .05, .035, .045),
     (.04, .022, .15, .024, .02, .042), (-.04, .022, .15, .024, .02, .042), (.075, .06, -.1, .045, .06, .085), (-.075, .06, -.1, .045, .06, .085)]
HY = .035                                         # 머리를 몸에서 이만큼 더 들어 올린다
S = [(x, y + HY, z, a * 1.06, b * 1.06, c) if y >= .17 else (x, y, z, a, b, c) for x, y, z, a, b, c in S] + [(0, .16, .115, .054, .07, .055)]
for x, y, z, a, b, c in S: ball('fur', 1, x, y, z, 28, a, b, c)
for s in (-1, 1):                                 # 귀
    bm = bmesh.new(); tip = Vector((s * .056, .312 + HY, .118)); ring = [Vector((s * .046, .235 + HY, .125)) + Vector((math.cos(t) * .031, math.sin(t) * .004 - math.cos(t) * s * .012, math.sin(t) * .013)) for t in np.linspace(0, 2 * math.pi, 12, False)]
    a = [bm.verts.new(C(*p)) for p in ring]; t = bm.verts.new(C(*tip)); [bm.faces.new((a[i], a[(i + 1) % 12], t)) for i in range(12)]; bm.faces.new(a[::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); kit._finish(bm, 'ear', 'fur', 180)
tube('fur', [(.07, .03, -.19), (.13, .026, -.13), (.142, .026, -.03), (.125, .025, .06), (.09, .024, .12)], [.026, .027, .026, .024, .019], 14)
o = join(since([]), 'cat'); bpy.context.view_layer.objects.active = o; o.select_set(True)
m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .0055; m = o.modifiers.new('s', 'SMOOTH'); m.factor = .6; m.iterations = 9
bpy.ops.object.modifier_apply(modifier='r'); bpy.ops.object.modifier_apply(modifier='s'); me = o.data; me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.materials.clear(); me.materials.append(kit.MATS['fur'])


def color(p):
    """은회색 태비: 등 쪽은 진하고 배·주둥이·앞발은 밝다"""
    x, y, z = p.x, p.z, -p.y; n = noise.noise(p * 38) * .5 + noise.noise(p * 90) * .3; w = noise.noise(p * 14)
    s = math.sin((z * 62 if z < .1 else abs(x) * 105 + y * 22) + w * 2.4 + abs(x) * 9); d = max(0, s - .15) * (1 if y > .045 else .3); c = np.array([.33, .325, .32]) * (1 + .3 * n) * (1 - .62 * d)
    k = max(0, 1 - math.hypot(x / .036, (y - .176 - HY) / .022)) * (z > .15) + max(0, 1 - math.hypot(x / .05, (y - .1) / .06)) * (z > .12) + (y < .04) * (z > .12) * .8; k = min(1, k * 1.8)
    return c * (1 - k) + np.array([.74, .71, .67]) * k


V = [v.co.copy() for v in me.vertices]; N = [v.normal.copy() for v in me.vertices]; COL = [color(p) for p in V]
c = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.c_[np.array(COL), np.ones(len(V))].astype(np.float32).ravel())
r = random.Random(1); bm = bmesh.new(); L = bm.verts.layers.float_color.new('Col')     # 짧은 털: 삼각형 하나가 한 올
flow = Vector((0, 1, -.35))
for _ in range(15000):
    i = r.randrange(len(V)); n = N[i]; face = V[i].y < -.13 and (V[i].z > .15 + HY or V[i].z < .05); h = r.uniform(.004, .006) if face else r.uniform(.010, .016); d = (n * .3 + flow - n * flow.dot(n) + Vector((r.uniform(-.2, .2), r.uniform(-.2, .2), r.uniform(-.2, .2)))).normalized(); s = d.cross(n).normalized() * (.0011 if face else .0017); b = V[i]; a = np.append(COL[i] * r.uniform(.78, 1.2), 1)
    if V[i].z > .25 + HY: continue
    vs = [bm.verts.new(b - s), bm.verts.new(b + s), bm.verts.new(b + d * h)]
    for q, k in zip(vs, (.92, .92, 1.12)): q[L] = (*(a[:3] * k).clip(0, 1), 1)
    bm.faces.new(vs)
fm = bpy.data.meshes.new('coat'); bm.to_mesh(fm); fo = bpy.data.objects.new('coat', fm); bpy.context.scene.collection.objects.link(fo); fm.materials.append(kit.MATS['fur']); kit.MATS['fur'].use_backface_culling = False
fm.polygons.foreach_set('use_smooth', [True] * len(fm.polygons)); b0 = list(bpy.context.scene.objects)
for s in (-1, 1):
    ball('eye', .0135, s * .0262, .2015 + HY, .182, 24); ball('pupil', 1, s * .0282, .202 + HY, .1925, 16, .0052, .0095, .003)
    for k in range(5): tube('hair', [(s * .014, .178 + HY + k * .002, .2), (s * .05, .18 + HY + (k - 2) * .006, .205 - k * .002), (s * .088, .172 + HY + (k - 2) * .013, .19 - k * .004)], [.0005, .0004, .0002], 4)
ball('nose', 1, 0, .1885 + HY, .2085, 16, .006, .0045, .004)
for q in since(b0): k = q.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); k.data.foreach_set('color', [1.] * 4 * len(q.data.vertices))
parts = [o, fo] + [q for q in since(b0)]; print('cat', sum(sum(len(p.vertices) - 2 for p in q.data.polygons) for q in parts), flush=True)
if 'look' in sys.argv:
    nt = kit.MATS['fur'].node_tree; a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; nt.links.new(a.outputs[0], nt.nodes['Principled BSDF'].inputs['Base Color'])
    mat('g', 0xcfc6b8, .7); box('g', 20, .02, 20, 0, -.011, 0, 0, 1); w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = .7; light('AREA', -.6, 1.2, .9, 14, 0xfff0dc, .8, to=(0, .1, 0)); shoot(f'{OUT}/cat.png', (.34, .34, .72), (0, .12, .02), 34, 560, 480, 20)
else: join(parts, 'cat'); bpy.ops.object.select_all(action='DESELECT'); q = bpy.context.scene.objects['cat']; q.select_set(True); bpy.ops.export_scene.gltf(filepath=f'{OUT}/cat.raw.glb', export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
