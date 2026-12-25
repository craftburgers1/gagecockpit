"""사람 모형: MakeHuman(CC0) 기본 몸·옷·머리를 섞고 자세를 잡아 GLB로 낸다.
사용법: python3 people.py <makehuman data폴더(public/data)> <targets.json> <out폴더> [이름,…] [look]"""
import sys, os, math, json, tempfile
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
from mathutils import Vector, Quaternion, Matrix, Euler
from mathutils.bvhtree import BVHTree
from PIL import Image, ImageEnhance

DATA, TLIST, OUT = sys.argv[1:4]; TMP = tempfile.mkdtemp()
BASE = json.load(open(f'{DATA}/models/human_full_size.json')); META = BASE['metadata']; NV = 19158
V0 = np.array(BASE['vertices'], np.float64).reshape(-1, 3)
T = json.load(open(TLIST))['targets']; TBIN = np.memmap(f'{DATA}/targets/targets.bin', '<i2', 'r').reshape(len(T), -1, 3); TI = {k.split('targets/', 1)[1][:-7]: i for i, k in enumerate(T)}
BONES = BASE['bones']; HEADS = [i for i, b in enumerate(BONES) if b['name'].endswith('____head')]; NAME = {i: BONES[i]['name'][:-8] for i in HEADS}


BASE_BODY = np.unique(np.array(BASE['faces']).reshape(-1, 10)[np.array(BASE['faces']).reshape(-1, 10)[:, 5] == 0][:, 1:5])


def morph(w):
    v = V0.copy()
    for k, a in w.items(): v += TBIN[TI[k]] * (a * 1e-3)
    return v


SMILE = {f'expression/units/asian/{k}': a for k, a in (('mouth-corner-puller', .55), ('mouth-elevation', .15), ('eye-left-slit', .15), ('eye-right-slit', .15), ('eyebrows-left-inner-up', .5), ('eyebrows-right-inner-up', .5))}


def body(g, old, race='asian', extra=None, weight=0.):
    """old 0~1: 청년~노년, weight -1~1. 키는 K로 맞춘다"""
    w = {}
    for age, a in (('young', 1 - old), ('old', old)):
        if a <= 0: continue
        w[f'macrodetails/{race}-{g}-{age}'] = a
        for wt, b in (('averageweight', 1 - abs(weight)), ('maxweight' if weight > 0 else 'minweight', abs(weight))):
            if b <= 0: continue
            w[f'macrodetails/universal-{g}-{age}-averagemuscle-{wt}'] = a * b; w[f'macrodetails/proportions/{g}-{age}-averagemuscle-{wt}-idealproportions'] = a * b * .6
    return morph({**w, **SMILE, **(extra or {})})


def quat(a, b):
    return Vector(a).normalized().rotation_difference(Vector(b).normalized())


class Pose:
    """뼈마다 세계 회전을 정하고, 안 정한 뼈는 부모를 따른다"""
    def __init__(s, v):
        J = META['joint_pos_idxs']; s.rest = {NAME[i]: Vector(v[J[NAME[i] + '____head']].mean(0)) for i in HEADS}; s.tail = {NAME[i]: Vector(v[J[NAME[i] + '____tail']].mean(0)) for i in HEADS}
        s.par = {NAME[i]: (BONES[BONES[i]['parent']]['name'].replace('____head', '') if BONES[i]['parent'] >= 0 else None) for i in HEADS}; s.G = {}; s.add = {}
        for k, p in s.par.items():
            if p == k or p not in s.rest: s.par[k] = None

    def aim(s, bones, d):
        a, b = s.rest[bones[0]], s.tail[bones[-1]]; q = quat(b - a, d)
        for n in bones: s.G[n] = q

    def solve(s):
        R, P = {}, {}
        def go(n):
            if n in R: return
            p = s.par[n]
            if p: go(p)
            r = R[p] if p else Quaternion(); r = s.G.get(n, r)
            if n in s.add: r = s.add[n] @ r
            R[n] = r; P[n] = (P[p] + R[p] @ (s.rest[n] - s.rest[p])) if p else s.rest[n].copy()
        for n in s.rest: go(n)
        s.M = np.stack([np.array((Matrix.Translation(P[NAME[i]]) @ R[NAME[i]].to_matrix().to_4x4() @ Matrix.Translation(-s.rest[NAME[i]])))[:3] if i in NAME else np.zeros((3, 4)) for i in range(len(BONES))]); s.P = P

    def skin(s, v, d):
        k = d['influencesPerVertex']; idx = np.array(d['skinIndices']).reshape(-1, k)[:len(v)]; w = np.array(d['skinWeights'], np.float64).reshape(-1, k)[:len(v)]; w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
        return np.einsum('nk,nkij,nj->ni', w, s.M[idx], np.c_[v, np.ones(len(v))])


def faces(d, keep=None):
    f = np.array(d['faces']).reshape(-1, 10); assert (f[:, 0] == 11).all()
    if keep is not None: f = f[np.isin(f[:, 5], keep)]
    return f[:, 1:5], f[:, 6:10], np.array(d['uvs'][0]).reshape(-1, 2)


def picture(path, size=512, tint=None, sat=1, bri=1, gray=None, alpha=False):
    im = Image.open(path).convert('RGBA'); a = im.getchannel('A'); im = im.convert('RGB')
    if gray is not None:                             # 무늬는 남기고 단색 옷감으로
        g = np.asarray(im.convert('L'), np.float32); g = g / np.percentile(g, 80); lo, hi = gray; g = np.clip(lo + (hi - lo) * g, .15, 1.15)
        im = Image.fromarray((np.array(tint, np.float32)[None, None] * g[..., None]).clip(0, 255).astype(np.uint8))
    elif tint is not None: im = Image.fromarray((np.asarray(im, np.float32) * np.array(tint)[None, None]).clip(0, 255).astype(np.uint8))
    im = ImageEnhance.Color(im).enhance(sat); im = ImageEnhance.Brightness(im).enhance(bri)
    if alpha: im.putalpha(a)
    return im.resize((size, size), Image.LANCZOS)


def tmat(name, im, rough, alpha=False):
    p = f'{TMP}/{name}.png'; im.save(p); mat(name, 0xffffff, rough, two=alpha); nt = kit.MATS[name].node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(p, check_existing=False); b = nt.nodes['Principled BSDF']; nt.links.new(t.outputs[0], b.inputs['Base Color'])
    if alpha: nt.links.new(t.outputs[1], b.inputs['Alpha'])


def mesh(name, m, v, q, uvq, uvs, drop=None, smooth=True):
    """다리미터→미터, 앞(+z)은 그대로. 좌표는 three.js 기준"""
    if drop is not None: k = ~drop[q].all(1); q, uvq = q[k], uvq[k]
    used, inv = np.unique(q, return_inverse=True); inv = inv.reshape(q.shape)
    me = bpy.data.meshes.new(name); me.from_pydata([C(*p) for p in v[used] * K], [], inv.tolist()); u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', uvs[uvq].ravel().astype(np.float32)); me.polygons.foreach_set('use_smooth', [smooth] * len(q)); me.materials.append(kit.MATS[m]); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o


def fit(d, v):
    m = d['metadata']; ref, w, off = np.array(m['ref_vIdxs']), np.array(m['weights']), np.array(m['offsets']); return (v[ref] * w[..., None]).sum(1) + off


def find(kind, n):
    return f'{DATA}/proxies/{kind}/{n}'


def drape(cloth, y0, y1, span, y_waist, r_add=.012, name='apron', m='apron', taper=None):
    """앞치마: 옷 위에 둥글게 걸친 천. 몸 축에서 밖으로 잰 반지름을 부드럽게 이어 만든다(미터)"""
    dg = bpy.context.evaluated_depsgraph_get(); vs = np.array([o_.matrix_world @ q.co for o_ in cloth for q in o_.data.vertices]); trees = [BVHTree.FromObject(o, dg) for o in cloth]; cz = -np.median(vs[(vs[:, 2] > y0) & (vs[:, 2] < y1), 1]) - .01
    nu, nv = 40, 44; R = np.zeros((nv, nu)); ys = np.linspace(y0, y1, nv); th = np.linspace(-span, span, nu)
    for j, y in enumerate(ys):
        for i, t in enumerate(th):
            d = Vector((math.sin(t), -math.cos(t), 0)); o = Vector((0, -cz, y)) + d * .6; hits = [h for h in (b.ray_cast(o, -d, .6) for b in trees) if h[0] is not None]; R[j, i] = .6 - min([h[3] for h in hits], default=.6)
    med = np.median(R[R > .02]); R = np.clip(R, med * .55, med * 1.6)
    for j in range(nv - 2, -1, -1):                  # 허리 아래로는 천이 곧게 떨어진다
        if ys[j] < y_waist: R[j] = np.maximum(R[j], R[j + 1] * .996)
    pad = lambda a: np.pad(a, 3, mode='edge')
    for _ in range(5): p = pad(R); R = np.maximum(R, sum(p[3 + a:3 + a + nv, 3 + b:3 + b + nu] for a in (-2, -1, 0, 1, 2) for b in (-2, -1, 0, 1, 2)) / 25)
    R += r_add; bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); g = []
    for j, y in enumerate(ys):
        k = taper(y) if taper else 1; g.append([bm.verts.new(C((R[j, i] + .004 * math.sin(th[i] * 14) * max(0, (y_waist - y) / (y_waist - y0))) * math.sin(th[i] * k) if k != 1 else (R[j, i] + .004 * math.sin(th[i] * 14) * max(0, (y_waist - y) / (y_waist - y0))) * math.sin(th[i]), y, cz + R[j, i] * math.cos(th[i] * k))) for i in range(nu)])
    for j in range(nv - 1):
        for i in range(nu - 1): f = bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i])); [setattr(l[uv], 'uv', (i / nu, j / nv)) for l in f.loops]
    return kit._finish(bm, name, m, 180), R, cz, ys


K = .1                                          # 데시미터→미터에 키 보정을 곱한 값


def person(n):
    global K
    c = CAST[n]; reset('/nonexistent'); v = body(c['g'], c['old'], c.get('race', 'asian'), c.get('extra'), c.get('weight', 0)); K = c['h'] / np.ptp(v[BASE_BODY, 1]); p = Pose(v); parts = []
    for s, k in ((1, 'L'), (-1, 'R')):
        up, lo = c['arm' + k] if 'arm' + k in c else c['arm']; f = lambda d: (d[0] * s, d[1], d[2])
        p.aim([f'upperarm01.{k}', f'upperarm02.{k}'], f(up)); p.G[f'shoulder01.{k}'] = Quaternion().slerp(p.G[f'upperarm01.{k}'], .35); p.aim([f'lowerarm01.{k}', f'lowerarm02.{k}'], f(lo)); p.G[f'wrist.{k}'] = p.G[f'lowerarm02.{k}']
        if c.get('sit'):
            p.aim([f'upperleg01.{k}', f'upperleg02.{k}'], f((.2, -.12, 1))); p.aim([f'lowerleg01.{k}', f'lowerleg02.{k}'], f((.02, -1, .12))); p.G[f'foot.{k}'] = Quaternion()
        else:
            st = c.get('stance', 0) * s; p.aim([f'upperleg01.{k}', f'upperleg02.{k}'], f((.06, -1, .05 + .05 * st))); p.aim([f'lowerleg01.{k}', f'lowerleg02.{k}'], f((.03, -1, -.03 + .04 * st))); p.G[f'foot.{k}'] = Quaternion((0, 1, 0), s * .14)
        across = p.rest[f'finger5-1.{k}'] - p.rest[f'finger2-1.{k}']
        for q in range(2, 6):
            ax = p.G[f'wrist.{k}'] @ across.normalized(); fd = p.tail[f'finger{q}-3.{k}'] - p.rest[f'finger{q}-1.{k}']; sg = 1 if (Quaternion(across.normalized(), .3) @ fd).y < fd.y else -1
            for j in (1, 2, 3): p.add[f'finger{q}-{j}.{k}'] = Quaternion(ax, 0)
            r = p.G[f'wrist.{k}']; a = 0
            for j in (1, 2, 3): a += c.get('curl', .28) * (.7 + .12 * q); p.G[f'finger{q}-{j}.{k}'] = Quaternion(ax, sg * a) @ r
    h = c.get('head', (0, 0, 0)); p.G['neck01'] = Euler([x * .4 for x in h]).to_quaternion(); p.G['head'] = Euler(h).to_quaternion(); p.solve()
    bv = p.skin(v, BASE); hide = np.zeros(NV, bool); layers = []
    for kind, item, mk in c['wear']:
        d = json.load(open(f'{find(kind, item)}/{item}.json')); tx = d['materials'][0].get('mapDiffuse', ''); hide |= np.array(d['metadata']['deleteVerts'], bool); w = p.skin(fit(d, v), d); q, uq, uv = faces(d); layers.append((kind, item, mk, w, q, uq, uv, f'{find(kind, item)}/{"textures/brown_eye.png" if kind == "eyes" else tx}'))
    tmat('skin', picture(next(e.path for e in os.scandir(f'{DATA}/skins/{c["skin"]}/textures')), 1024, sat=c.get('sat', .9), bri=c.get('bri', 1.08)), .52)
    q, uq, uv = faces(BASE, [0]); parts.append(mesh('body', 'skin', bv, q, uq, uv, hide)); cloth = []
    for kind, item, mk, w, q, uq, uv, tx in layers:
        a = kind in ('hair', 'eyebrows'); nm = item if kind != 'eyes' else 'eyes'; tmat(nm, picture(tx, mk.pop('size', 512), alpha=a, **{k: x for k, x in mk.items() if k != 'rough'}), mk.get('rough', .85), a); o = mesh(nm, nm, w, q, uq, uv); parts.append(o); cloth += [o] if kind == 'clothes' and not item.startswith('shoes') else []
    lo = min((o.matrix_world @ q_.co).z for o in parts for q_ in o.data.vertices)
    if c.get('extra_fn'): parts += c['extra_fn'](cloth, parts, p, lo)
    for o in parts: o.location.z -= lo if not c.get('sit') else lo
    bpy.context.view_layer.update(); return parts


def apron(color, top=1.24, bottom=.52, waist=.98, bib=True):
    def f(cloth, parts, p, lo):
        mat('apron', color, .9); mat('strap', color, .9); mat('brass', 0xc9a267, .3, 1); H = lambda y: y + lo; A = []
        A.append(drape(cloth, H(bottom), H(waist), 1.5, H(waist))[0])
        if bib:
            o, R, cz, ys = drape(cloth, H(waist - .02), H(top), .62, H(waist - .1), .013, 'bib'); A.append(o); neck = p.P['neck01'] * K; j = -1
            for s in (-1, 1):
                i = 0 if s < 0 else -1; a = Vector((s * R[j, i] * math.sin(.62), ys[j] - .012, cz + R[j, i] * math.cos(.62))); mid = Vector((s * .085, neck[1] + .0, neck[2] + .035)); b = Vector((s * .02, neck[1] + .035, neck[2] - .062)); A.append(tube('strap', arc(tuple(a), tuple(mid), (0, .01, .035), 8) + [tuple(b)], .0075, 8)); A.append(ball('brass', .009, a.x, a.y, a.z + .004, 12))
        o = drape(cloth, H(waist - .03), H(waist + .02), 2.6, H(waist - .2), .015, 'belt', 'strap')[0]; A.append(o); return A
    return f


def look_(hair, brow, *cl, htint=None, shoe='shoes03'):
    return [('hair', hair, dict(rough=.55, tint=htint, size=512)), ('eyebrows', brow, dict(size=256, rough=.8, tint=(.35, .3, .28))), ('eyes', 'Low-Poly', dict(size=128, rough=.1))] + list(cl) + [('clothes', shoe, dict(size=256, rough=.5))]
STAND = ((.16, -1, .0), (.05, -1, .22)); FOLD = ((.2, -1, .12), (-.62, -.12, .75))
CAST = {
    'staff': dict(h=1.64, g='female', old=.12, skin='young_asian_female', arm=((.17, -1, .1), (-.5, -.18, .7)), head=(-.03, 0, 0), stance=.6, wear=look_('ponytail01', 'eyebrow001', ('clothes', 'male_casualsuit06', dict(gray=(.55, 1.0), tint=(238, 234, 226), rough=.92)), htint=(.55, .5, .5)), extra_fn=apron(0x29362f)),
    'clerk': dict(h=1.63, g='female', old=.4, skin='middleage_asian_female', sit=True, arm=((.2, -1, .32), (-.28, .02, 1)), head=(.16, 0, 0), wear=look_('ponytail01', 'eyebrow001', ('clothes', 'male_elegantsuit01', dict(tint=(1.5, 1.75, 2.3), rough=.85)), htint=(.4, .34, .34))),
    'owner': dict(h=1.74, g='male', old=.38, skin='middleage_asian_male', arm=STAND, head=(.0, .1, 0), stance=.8, wear=look_('short01', 'eyebrow006', ('clothes', 'male_casualsuit01', dict(gray=(.35, 1.05), tint=(52, 62, 74), rough=.9))), extra_fn=apron(0x5b4636, bib=False)),
    'guest1': dict(h=1.77, g='male', old=.1, skin='young_asian_male', arm=STAND, stance=-.8, wear=look_('short02', 'eyebrow006', ('clothes', 'male_casualsuit05', dict(sat=.6, rough=.9)), shoe='shoes01')),
    'guest2': dict(h=1.66, g='female', old=.05, skin='young_asian_female', arm=((.2, -1, .02), (.0, -1, .3)), stance=.9, wear=look_('long01', 'eyebrow001', ('clothes', 'male_elegantsuit01', dict(tint=(4.6, 3.9, 3.1), rough=.9)), shoe='shoes01')),
    'guest3': dict(h=1.72, g='male', old=.55, skin='middleage_asian_male', weight=.25, arm=STAND, stance=.5, wear=look_('short04', 'eyebrow006', ('clothes', 'male_casualsuit01', dict(gray=(.4, 1.05), tint=(118, 126, 132), rough=.9)))),
}

if __name__ == '__main__':
    names = sys.argv[4].split(',') if len(sys.argv) > 4 and sys.argv[4] != 'all' else list(CAST); look = 'look' in sys.argv
    for n in names:
        parts = person(n); tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts); hi = max((o.matrix_world @ q.co).z for o in parts for q in o.data.vertices); print(n, tris, 'tris', round(hi, 3), 'm', flush=True)
        if look:
            mat('g', 0xcfc6b8, .7); box('g', 20, .02, 20, 0, -.011, 0, 0, 1); w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = .7; light('AREA', -2, 2.6, 2.2, 90, 0xfff0dc, 1.6, to=(0, 1, 0)); s = c = 0
            shoot(f'{OUT}/{n}.png', (.9, 1.35, 2.7), (0, hi * .52, 0), 38, 300, 456, 12); shoot(f'{OUT}/{n}-face.png', (.35, hi - .1, .85), (0, hi - .17, 0), 34, 300, 300, 12); continue
        from things import shade, save
        o = join(parts, n); shade([o], .12, 32)
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.export_scene.gltf(filepath=f'{OUT}/{n}.raw.glb', export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_image_format='WEBP', export_image_quality=80)
