"""bpy 모형 도구. 좌표는 전부 three.js 기준(x 오른쪽, y 위, z 보는 사람 쪽, m)."""
import bpy, bmesh, math, os
import numpy as np
from mathutils import Matrix, Vector

TEX = None
MATS = {}
C = lambda x, y, z: Vector((x, -z, y))           # three → blender


def reset(tex):
    global TEX
    TEX = tex; MATS.clear(); bpy.ops.wm.read_factory_settings(use_empty=True)


def lin(h):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c) + (1,)


def mat(name, color=0xffffff, rough=.5, metal=0, tex=None, nrm=None, nk=.6, size=1.0, emit=0, grain='y', two=False, coat=0):
    """size = 텍스처 한 장이 덮는 길이(m). grain = 무늬목 결 방향('y' 위아래, 'x' 옆, 'z' 앞뒤)"""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(color); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .15
    img = lambda f, cs: (lambda n: (setattr(n, 'image', bpy.data.images.load(os.path.join(TEX, f + '.jpg'), check_existing=True)), setattr(n.image.colorspace_settings, 'name', cs), n)[-1])(nt.nodes.new('ShaderNodeTexImage'))
    if tex:
        t = img(tex, 'sRGB')
        if color == 0xffffff: nt.links.new(t.outputs[0], b.inputs['Base Color'])
        else:
            x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1
            nt.links.new(t.outputs[0], x.inputs[6]); x.inputs[7].default_value = lin(color); nt.links.new(x.outputs[2], b.inputs['Base Color'])
    if nrm:
        t = img(nrm, 'Non-Color'); n = nt.nodes.new('ShaderNodeNormalMap'); n.inputs[0].default_value = nk
        nt.links.new(t.outputs[0], n.inputs[1]); nt.links.new(n.outputs[0], b.inputs['Normal'])
    if emit: b.inputs['Emission Color'].default_value = lin(color); b.inputs['Emission Strength'].default_value = emit
    m.use_backface_culling = not two
    m['size'] = size; m['grain'] = grain; m['tex'] = tex or ''; m['nrm'] = nrm or ''; m['nk'] = float(nk); MATS[name] = m
    return name


def _finish(bm, name, m, smooth=40, uv='world', at=None):
    """uv: 'world' = 면 방향별 실측 투영"""
    me = bpy.data.meshes.new(name); s = MATS[m]['size']; g = MATS[m]['grain']
    l = bm.loops.layers.uv.new('UVMap'); bm.normal_update()
    off = (hash(name) % 97) / 97 if g != 'y' or 'walnut' in m else 0
    for f in bm.faces:
        n = f.normal; a = max(range(3), key=lambda i: abs(n[i]))
        for lp in f.loops:
            p = lp.vert.co; x, y, z = p.x, p.z, -p.y
            u, v = ((z, y), (x, z), (x, y))[(0, 2, 1)[a]]
            if g == 'x': u, v = ((y, z), (z, x), (y, x))[(0, 2, 1)[a]]
            if g == 'z': u, v = ((y, z), (x, z), (x, y))[(0, 2, 1)[a]]
            lp[l].uv = (u / s + off, v / s + off)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); me.materials.append(MATS[m])
    if smooth:
        me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(smooth))
        w = ob.modifiers.new('wn', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 80
    return ob


def xf(bm, x, y, z, ry=0, rx=0, rz=0):
    """three 순서의 자리·회전(ry는 위에서 본 회전)"""
    M = Matrix.Translation(C(x, y, z)) @ Matrix.Rotation(ry, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(-rz, 4, 'Y')
    bmesh.ops.transform(bm, matrix=M, verts=bm.verts)


def box(m, w, h, d, x, y, z, b=.006, seg=2, ry=0, rx=0, rz=0, name='box'):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    b = min(b, w * .49, h * .49, d * .49)
    if b > 0: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
    xf(bm, x, y, z, ry, rx, rz); return _finish(bm, name, m)


def lathe(m, prof, x, y, z, seg=28, ry=0, rx=0, rz=0, name='lathe', smooth=35, sx=1, sz=1):
    """prof = [(반지름, 높이)…] 아래에서 위로"""
    bm = bmesh.new(); rings = []
    for r, h in prof:
        rings.append([bm.verts.new((r * sx * math.cos(2 * math.pi * k / seg), r * sz * math.sin(2 * math.pi * k / seg), h)) for k in range(seg)] if r > 1e-5 else [bm.verts.new((0, 0, h))])
    for a, c in zip(rings, rings[1:]):
        for k in range(seg):
            q = [a[k % len(a)], a[(k + 1) % len(a)], c[(k + 1) % len(c)], c[k % len(c)]]; q = list(dict.fromkeys(q))
            if len(q) > 2: bm.faces.new(q)
    for r, flip in ((rings[0], True), (rings[-1], False)):
        if len(r) > 2: bm.faces.new(r[::-1] if flip else r)
    xf(bm, x, y, z, ry, rx, rz); return _finish(bm, name, m, smooth)


def cyl(m, r, h, x, y, z, seg=20, b=.003, r2=None, **k):
    r2 = r if r2 is None else r2; b = min(b, r * .4, r2 * .4, h * .4)
    return lathe(m, [(r - b, 0), (r, b), (r2, h - b), (r2 - b, h)], x, y - h / 2, z, seg, **k)


def ball(m, r, x, y, z, seg=24, sx=1, sy=1, sz=1, name='ball', **k):
    n = seg // 2
    return lathe(m, [(r * math.sin(math.pi * i / n), -r * sy * math.cos(math.pi * i / n)) for i in range(n + 1)], x, y, z, seg, name=name, smooth=180, sx=sx, sz=sz, **k)


def tube(m, pts, r, seg=10, closed=False, name='tube', smooth=60):
    """three 좌표 점들을 따라가는 관"""
    P = [C(*p) for p in pts]; bm = bmesh.new(); rings = []; n = len(P); up = None
    for i, p in enumerate(P):
        a = P[i - 1] if i or closed else p; c = P[(i + 1) % n] if i < n - 1 or closed else p
        t = (c - a).normalized(); up = (up - t * up.dot(t)).normalized() if up and (up - t * up.dot(t)).length > 1e-3 else t.orthogonal().normalized(); s = t.cross(up)
        rr = r[i] if isinstance(r, (list, tuple)) else r
        rings.append([bm.verts.new(p + (up * math.cos(2 * math.pi * k / seg) + s * math.sin(2 * math.pi * k / seg)) * rr) for k in range(seg)])
    for i in range(n if closed else n - 1):
        a, c = rings[i], rings[(i + 1) % n]
        for k in range(seg): bm.faces.new((a[k], a[(k + 1) % seg], c[(k + 1) % seg], c[k]))
    if not closed: bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return _finish(bm, name, m, smooth)


def arc(p, q, bulge, n=10):
    """p→q 사이를 bulge만큼 부풀린 점들"""
    p, q, b = map(np.array, (p, q, bulge)); return [tuple(p + (q - p) * t + b * 4 * t * (1 - t)) for t in np.linspace(0, 1, n)]


def cushion(m, w, h, d, x, y, z, puff=.35, ry=0, rx=0, rz=0, n=10, name='cushion', seed=0):
    """모서리가 부드럽게 눌린 쿠션"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=n, use_grid_fill=True)
    e = .22                                       # 초타원 지수가 작을수록 네모
    r = np.random.default_rng(seed); ph = r.uniform(0, 6, 6)
    for v in bm.verts:
        a = np.array(v.co); k = (np.abs(a) ** (2 / e)).sum() ** (e / 2); a = a / max(k, 1e-6) if k > 1 else a
        s = 1 - puff * (abs(a[0]) ** 3 + abs(a[1]) ** 3) / 2
        wr = .012 * math.sin(a[0] * 5 + ph[0]) * math.sin(a[1] * 4 + ph[1])
        v.co = (a[0] * w / 2, a[1] * d / 2, a[2] * h / 2 * s * 1.08 + wr * min(h, .2) * 2)
    xf(bm, x, y, z, ry, rx, rz); return _finish(bm, name, m, 180)


def flutes(m, x0, x1, y0, y1, z, r=.016, face=1, seg=6, name='flutes', axis='x'):
    """반원 기둥이 촘촘한 벽판. axis='z'면 x=z값 자리에 서고 앞뒤로 늘어선다"""
    n = max(2, round((x1 - x0) / (2 * r))); r = (x1 - x0) / n / 2; bm = bmesh.new(); prev = None; ys = np.linspace(y0, y1, max(2, round((y1 - y0) / .3) + 1))
    for i in range(n):
        for k in range(seg + 1 if i == n - 1 else seg):
            a = math.pi * k / seg; u = x0 + r * (2 * i + 1) - r * math.cos(a); w = z + face * r * .85 * math.sin(a)
            p = (u, w) if axis == 'x' else (w, u); c = [bm.verts.new(C(p[0], y, p[1])) for y in ys]
            if prev:
                for q in range(len(ys) - 1): bm.faces.new((prev[q], c[q], c[q + 1], prev[q + 1]) if (face > 0) == (axis == 'x') else (prev[q + 1], c[q + 1], c[q], prev[q]))
            prev = c
    return _finish(bm, name, m, 50)


def frame(m, w, h, t, d, x, y, z, ry=0, b=.004, name='frame'):
    """네모 테두리. w,h는 바깥 크기, t 두께, d 깊이"""
    c, s = math.cos(ry), math.sin(ry); o = []
    for dx, dy, ww, hh in ((0, h / 2 - t / 2, w, t), (0, -h / 2 + t / 2, w, t), (-w / 2 + t / 2, 0, t, h - 2 * t), (w / 2 - t / 2, 0, t, h - 2 * t)):
        o.append(box(m, ww, hh, d, x + dx * c, y + dy, z - dx * s, b, 1, ry=ry, name=name))
    return o


def mould(m, w, h, x, y, z, ry=0, t=.032):
    """고전 몰딩 액자: 볼록한 띠 두 겹"""
    n = (math.sin(ry), math.cos(ry))
    frame(m, w, h, t, .022, x + n[0] * .008, y, z + n[1] * .008, ry, .007); frame(m, w - t * 2.2, h - t * 2.2, .012, .012, x + n[0] * .004, y, z + n[1] * .004, ry, .003)


def quad(m, pts, name='quad'):
    bm = bmesh.new(); bm.faces.new([bm.verts.new(C(*p)) for p in pts]); return _finish(bm, name, m, 0)


def leaf_cloud(m, x, y, z, rx, ry, n, size, seed=0, name='leaves', bend=.35, up=.5):
    """잎 낱장 n개"""
    r = np.random.default_rng(seed); bm = bmesh.new()
    for i in range(n):
        d = r.normal(size=3); d /= np.linalg.norm(d); k = r.uniform(.55, 1) ** .5
        p = Vector((x + d[0] * rx * k, -(z + d[2] * rx * k), y + d[1] * ry * k))
        t = Vector((d[0], -d[2], d[1] * .5 + r.uniform(-.2, up) + .2)).normalized(); leaf(bm, p, t, size * r.uniform(.7, 1.25), r.uniform(-.5, .5), bend)
    return _finish(bm, name, m, 180)


def leaf(bm, p, t, L, roll, bend, wide=.42, nseg=4):
    s = t.cross(Vector((0, 0, 1))); s = (s if s.length > .05 else Vector((1, 0, 0))).normalized(); u = s.cross(t).normalized(); s = (s * math.cos(roll) + u * math.sin(roll)); u = s.cross(t).normalized()
    prev = None
    for i in range(nseg + 1):
        k = i / nseg; c = p + t * L * k - Vector((0, 0, 1)) * L * bend * k * k; w = L * wide / 2 * math.sin(math.pi * min(1, k * .93 + .05)) ** .8
        q = [bm.verts.new(c - s * w + u * w * .35), bm.verts.new(c), bm.verts.new(c + s * w + u * w * .35)]
        if prev: bm.faces.new((prev[0], prev[1], q[1], q[0])); bm.faces.new((prev[1], prev[2], q[2], q[1]))
        prev = q


def light(kind, x, y, z, power, color=0xffffff, size=.1, to=None, spot=70, blend=.8, sizey=None):
    l = bpy.data.lights.new('L', kind); l.energy = power; l.color = lin(color)[:3]; o = bpy.data.objects.new('L', l); o.location = C(x, y, z)
    if kind == 'AREA': l.shape = 'RECTANGLE'; l.size = size; l.size_y = sizey or size
    elif kind == 'SUN': l.angle = size
    else: l.shadow_soft_size = size
    if kind == 'SPOT': l.spot_size = math.radians(spot); l.spot_blend = blend
    if to: o.rotation_euler = (C(*to) - C(x, y, z)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o); return o


def since(before):
    return [o for o in bpy.context.scene.objects if o not in before and o.type == 'MESH']


def join(obs, name):
    """수정자를 적용하고 하나로 합친다"""
    dg = bpy.context.evaluated_depsgraph_get(); bm = bmesh.new(); mats = []; me = bpy.data.meshes.new(name); norms = []
    for o in obs:
        e = o.evaluated_get(dg); t = bpy.data.meshes.new_from_object(e, preserve_all_data_layers=True, depsgraph=dg)
        t.transform(o.matrix_world); o.data = t; o.modifiers.clear(); o.matrix_world = Matrix()
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name; bm.free(); return o


def export(path, obs, q=82):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_animations=False, export_image_format='WEBP', export_image_quality=q, export_vertex_color='NONE')


def cycles(samples, w=960, h=720, denoise=True, exposure=0):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = denoise
    sc.cycles.max_bounces = 8; sc.cycles.diffuse_bounces = 5; sc.cycles.sample_clamp_indirect = 6; sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
    sc.render.resolution_x = w; sc.render.resolution_y = h; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = exposure


def shoot(path, cam, to, fov=60, w=960, h=720, samples=32, pano=False, dof=None, exposure=0, exr=False):
    cycles(samples, w, h, exposure=exposure); sc = bpy.context.scene; c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); sc.camera = o
    o.location = C(*cam); o.rotation_euler = (C(*to) - C(*cam)).to_track_quat('-Z', 'Y').to_euler(); c.clip_start = .02
    c.sensor_fit = 'VERTICAL'; c.angle = math.radians(fov)
    if pano: c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'
    if dof: c.dof.use_dof = True; c.dof.focus_distance = dof[0]; c.dof.aperture_fstop = dof[1]
    if exr: sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'
    else: sc.render.image_settings.file_format = 'PNG'
    sc.render.filepath = path; bpy.ops.render.render(write_still=True); bpy.data.objects.remove(o)
