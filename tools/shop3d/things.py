"""카운터 위 물건·가구 모형. 앱이 움직이는 부분(냉장고 문)은 따로 나눈 노드로 낸다.
사용법: python3 things.py <tex폴더> <out폴더> [이름,이름…] [look]"""
import sys, os, math, random
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
PI = math.pi


def materials():
    mat('walnut', 0xffffff, .42, tex='walnut', nrm='walnut_n', nk=.35, size=1.1); mat('walnutx', 0xffffff, .38, tex='walnut', nrm='walnut_n', nk=.35, size=1.1, grain='x')
    mat('marble', 0xffffff, .16, tex='marble', size=1.5)
    mat('brass', 0xc9a267, .26, 1); mat('steel', 0xd9dadb, .24, 1); mat('alu', 0xb9bbbd, .34, 1); mat('graphite', 0x2c2b2a, .38, .55); mat('lacquer', 0x26352f, .28, .1)
    mat('screen', 0x08090a, .08); mat('dark', 0x1f1c1a, .55); mat('ceramic', 0xf1ece3, .22); mat('coffee', 0x2a1409, .12); mat('paper', 0xf3eee4, .92); mat('linen', 0xd9cdb8, .95, tex='fabric', nrm='fabric_n', nk=.8, size=.42)
    mat('leather', 0x6d2f27, .5, nrm='leather_n', nk=.35, size=.45); mat('tan', 0x9a6b48, .5, nrm='leather_n', nk=.35, size=.45); mat('kraft', 0xb08d62, .9)
    mat('leaf', 0x4a6540, .55, two=True); mat('leaf2', 0x6d8060, .6, two=True); mat('soil', 0x3a2c22, 1); mat('white', 0xf4f2ee, .4); mat('glass', 0xdfe9e8, .04); mat('glow', 0xffe9cb, 1, emit=3)
    mat('fir', 0x23402a, .75, two=True); mat('red', 0x8e1f1f, .25, .3); mat('gold', 0xd9ae5f, .22, 1); mat('bulb', 0xffd58a, 1, emit=4)
    for i, c in enumerate((0x6d2f27, 0x26384a, 0x3d4a35, 0xcdbd9b, 0x4a3426)): mat(f'bind{i}', c, .55, nrm='leather_n', nk=.3, size=.45)


def tilt(x, y, z, a, oy=0, oz=0):
    """x축으로 a만큼 기운 판 위의 점"""
    return x, oy + y * math.cos(a) - z * math.sin(a), oz + y * math.sin(a) + z * math.cos(a)


# ------------------------------------------------------------ 카운터 위
def pos():
    a = -.35; T = lambda x, y, z: tilt(x, y, z, a, .24, -.06)
    box('alu', .22, .012, .19, 0, .006, -.05, .005, 3); box('alu', .05, .2, .014, 0, .12, -.105, .004, 3, rx=-.12)
    box('alu', .365, .252, .016, *T(0, 0, -.004), .007, 3, rx=a); box('screen', .358, .245, .008, *T(0, 0, .0095), .003, 2, rx=a)
    # 카드 단말기
    box('graphite', .078, .024, .15, .255, .02, .03, .01, 3, ry=-.15, rx=.12); box('screen', .06, .004, .05, .257, .0345, -.002, .001, 1, ry=-.15, rx=.12)
    for r in range(4):
        for c in range(3): box('alu', .014, .004, .011, .238 + c * .019 + r * -.0024, .0312 - r * .002, .045 + r * .0155, .0015, 1, ry=-.15, rx=.12)


def printer():
    box('graphite', .15, .115, .185, 0, .0585, 0, .016, 4); box('dark', .125, .004, .1, 0, .1165, -.02, .001, 1); box('dark', .1, .006, .008, 0, .118, .035, .001, 1); box('alu', .15, .003, .186, 0, .04, 0, .001, 1)
    p = [(0, .11, .035), (0, .15, .037), (0, .19, .028), (0, .215, .005), (0, .222, -.022)]
    bm = bmesh.new(); q = None
    for _, y, z in p:
        r = [bm.verts.new(C(-.038, y, z)), bm.verts.new(C(.038, y, z))]
        if q: bm.faces.new((q[0], q[1], r[1], r[0]))
        q = r
    o = kit._finish(bm, 'paper', 'paper', 180); MATS['paper'].use_backface_culling = False


def laptop():
    box('alu', .38, .013, .262, 0, .0075, .02, .006, 3); box('dark', .325, .002, .115, 0, .0142, -.012, .0005, 1); box('alu', .12, .0012, .07, 0, .0143, .105, .0005, 1)
    for r in range(5):
        for c in range(13): box('graphite', .0205, .003, .0175, -.1475 + c * .0246, .0158, -.056 + r * .0222, .002, 1)
    a = -.3; T = lambda x, y, z: tilt(x, y, z, a, .0145, -.108)
    box('alu', .38, .252, .007, *T(0, .126, 0), .003, 3, rx=a); box('screen', .372, .243, .002, *T(0, .127, .0042), .0008, 1, rx=a)
    journal(.38, 0, .06, -.25)


def journal(x, y, z, ry, m='tan', w=.2, d=.27):
    c, s = math.cos(ry), math.sin(ry); P = lambda a, h, b: (x + a * c + b * s, y + h, z - a * s + b * c)
    box(m, w, .005, d, *P(0, .003, 0), .002, 2, ry=ry); box('paper', w - .012, .02, d - .014, *P(.003, .0155, 0), .003, 1, ry=ry); box(m, w, .005, d, *P(0, .028, 0), .002, 2, ry=ry); box(m, .006, .03, d, *P(-w / 2 + .002, .0155, 0), .003, 2, ry=ry)
    tube('brass', [P(.03, .036, .085), P(.055, .036, -.06)], [.0048, .0042], 12); box('brass', .003, .002, .035, *P(.056, .0405, -.04), .0005, 1, ry=ry - .17)


def safe():
    # 위: 문짝과 다이얼, 아래(y .025~.125)는 앱의 서랍이 드나드는 자리
    box('lacquer', .4, .13, .34, 0, .2, 0, .012, 4); box('lacquer', .4, .022, .34, 0, .013, 0, .006, 2)
    for s in (-1, 1): box('lacquer', .028, .12, .34, s * .186, .08, 0, .005, 2)
    box('lacquer', .37, .115, .02, 0, .08, -.158, .003, 1)
    frame('brass', .345, .105, .005, .004, 0, .2, .171); z = .171
    cyl('brass', .034, .012, -.075, .2, z + .004, 40, .003, rx=PI / 2); cyl('graphite', .026, .014, -.075, .2, z + .012, 40, .003, rx=PI / 2); cyl('brass', .009, .02, -.075, .2, z + .016, 20, .003, rx=PI / 2)
    for k in range(20): t = k * PI / 10; box('brass', .0014, .005, .001, -.075 + .021 * math.sin(t), .2 + .021 * math.cos(t), z + .0195, 0, 1, rz=-t)
    cyl('brass', .013, .03, .07, .2, z + .012, 24, .003, rx=PI / 2); tube('brass', [(.07, .2, z + .025), (.125, .2, z + .027)], [.0075, .0055], 14); ball('brass', .0085, .127, .2, z + .027, 16)
    for a in (-1, 1): cyl('dark', .012, .012, a * .16, .004, .13, 12)


def top():
    """카운터 소품: 장부 · 커피 · 꽃병 · 쟁반 (좌표는 세계 기준, 상판 높이 0)"""
    journal(-.98, 0, -.25, .25, 'leather', .22, .29)
    lathe('ceramic', [(.03, 0), (.055, .003), (.072, .012), (.07, .013), (.05, .006), (0, .006)], .8, 0, -.13, 40)
    lathe('ceramic', [(.02, .006), (.024, .009), (.036, .03), (.04, .055), (.0375, .055), (.034, .032), (.02, .014), (0, .013)], .8, 0, -.13, 40); lathe('coffee', [(.0365, .047), (0, .047)], .8, 0, -.13, 32)
    tube('ceramic', [(.838, .046, -.13), (.855, .046, -.13), (.862, .034, -.13), (.852, .022, -.13), (.836, .021, -.13)], .0036, 10); tube('steel', [(.755, .0165, -.09), (.835, .015, -.075)], [.0028, .0016], 8)
    # 꽃병
    x, z = -1.24, -.58; lathe('ceramic', [(.035, 0), (.062, .03), (.07, .08), (.05, .14), (.026, .175), (.03, .2), (.025, .2), (.02, .175)], x, 0, z, 36); r = random.Random(4)
    for k in range(7):
        t = k * .9 + r.random() * .4; p = (x + math.cos(t) * r.uniform(.06, .17), r.uniform(.36, .52), z + math.sin(t) * r.uniform(.05, .13)); pts = arc((x, .16, z), p, (0, .03, 0), 8); tube('soil', pts, .0018, 5)
        bm = bmesh.new()
        for i, q in enumerate(pts[2:]):
            for s in (-1, 1): leaf(bm, C(*q), Vector((math.cos(t + s * 1.3), -math.sin(t + s * 1.3), .5)).normalized(), .048 - .003 * i, r.uniform(-.4, .4), .2, .72)
        kit._finish(bm, 'eucalyptus', 'leaf2', 180)
    box('paper', .08, .0012, .15, .98, .001, -.14, 0, 1, ry=.4); box('paper', .08, .0012, .13, 1.02, .0022, -.2, 0, 1, ry=-.3)


# ------------------------------------------------------------ 가구
FW, FH, FD = .92, 1.92, .66                    # 3d.html과 같아야 한다
SHELF_Y = (.52, .94, 1.36)


def fridge():
    w, h, d = FW, FH, FD
    box('graphite', w, h, .03, 0, h / 2, -d / 2 + .015, .004); [box('graphite', .035, h, d, s * (w / 2 - .0175), h / 2, 0, .006) for s in (-1, 1)]
    box('graphite', w, .14, d, 0, h - .07, 0, .008); box('graphite', w, .11, d, 0, .055, 0, .008); box('brass', w - .02, .006, .004, 0, h - .14, d / 2 + .001, .001, 1); box('brass', .11, .012, .004, 0, h - .07, d / 2 + .001, .001, 1)
    for k in range(9): box('dark', w - .2, .004, .004, 0, .03 + k * .007, d / 2, 0, 1)
    box('white', w - .07, h - .25, .006, 0, .11 + (h - .25) / 2, -d / 2 + .034, 0, 1); [box('white', .006, h - .25, d - .05, s * (w / 2 - .038), .11 + (h - .25) / 2, 0, 0, 1) for s in (-1, 1)]; box('white', w - .07, .006, d - .05, 0, .113, 0, 0, 1); box('white', w - .07, .006, d - .05, 0, h - .143, 0, 0, 1)
    box('glow', w - .12, .008, .03, 0, h - .15, d / 2 - .07, 0, 1); [box('glow', .008, h - .32, .02, s * (w / 2 - .046), .11 + (h - .25) / 2, d / 2 - .06, 0, 1) for s in (-1, 1)]
    for y in SHELF_Y: box('glass', w - .08, .008, d - .12, 0, y, -.02, .002, 1); box('steel', w - .08, .014, .008, 0, y, d / 2 - .078, .002, 1)
    for x in np.linspace(-.3, .3, 4): cyl('ceramic', .055, .16, float(x), .2, -.05, 24, .01); cyl('walnut', .05, .02, float(x), .29, -.05, 24, .004)
    body = since([]); parts = {'body': body}
    for n, s in (('doorL', -1), ('doorR', 1)):       # 문은 경첩이 원점
        b = list(bpy.context.scene.objects); dw, dh = w / 2 - .004, h - .27; cx = -s * dw / 2
        frame('graphite', dw, dh, .034, .035, cx, dh / 2, .02, 0, .004); box('glass', dw - .06, dh - .06, .006, cx, dh / 2, .02, 0, 1)
        hx = -s * (dw - .017); tube('brass', [(hx, dh * .28, .04), (hx, dh * .28, .068), (hx, dh * .74, .068), (hx, dh * .74, .04)], .0065, 12); parts[n] = since(b)
    return parts


def binder(i, x, y, z, w=.06, h=.3, d=.235, rz=0):
    box(f'bind{i}', w, h, d, x, y, z, .006, 2, rz=rz)
    if not rz: [box('brass', w * .7, .0016, .001, x, y + q * h, z + d / 2 + .0002, 0, 1) for q in (.42, .39, -.4)]; cyl('brass', .009, .003, x, y - .3 * h, z + d / 2 + .001, 14, .001, rx=PI / 2)


def shelf():
    W, Ht, D = .86, 1.2, .3
    for s in (-1, 1): box('walnut', .028, Ht, D, s * (W / 2 - .014), Ht / 2, 0, .004, 1)
    for y in (.04, .47, .86, Ht - .014): box('walnutx', W - .05, .028, D - .01, 0, y - .014 if y < 1 else y, 0, .003, 1)
    box('walnut', W - .04, Ht - .05, .012, 0, Ht / 2, -D / 2 + .008, 0, 1); box('dark', W - .1, .03, D - .06, 0, .012, 0, 0, 1)
    for y in (.44, .83, 1.165): box('brass', W - .06, .004, .006, 0, y, D / 2 - .008, .001, 1); box('glow', W - .1, .005, .008, 0, y - .001, D / 2 - .03, 0, 1)
    for i in range(6): binder((0, 1, 2, 4, 3, 1)[i], -.28 + i * .068, .04 + .15, .01)
    for i in range(4): binder((3, 0, 4, 2)[i], -.3 + i * .066, .47 + .135, .01, h=.27)
    box('linen', .24, .16, .2, .24, .12, .0, .008, 2); box('linen', .25, .04, .21, .24, .215, .0, .006, 2)
    for k, m in enumerate(('bind1', 'bind3', 'bind0')): box(m, .24 - .02 * k, .032, .19, .18, .487 + .033 * k, 0, .003, 1, ry=.06 * k)
    x = -.2; lathe('brass', [(.045, 0), (.045, .015), (.012, .03), (.01, .07), (.02, .085), (.055, .15), (.06, .19), (.056, .19), (.05, .15), (0, .1)], x, .86, 0, 32)
    lathe('ceramic', [(.05, 0), (.065, .05), (.06, .1), (.055, .1)], .2, .86, 0, 32); leaf_cloud('leaf', .2, 1.02, 0, .08, .07, 40, .075, 3)


def supply():
    """바닥에 서는 부자재 수납장"""
    W, Ht, D = 1.3, 2.05, .4
    box('dark', W - .06, .08, D - .06, 0, .04, 0, 0, 1)
    for s in (-1, 1): box('walnut', .032, Ht - .08, D, s * (W / 2 - .016), .08 + (Ht - .08) / 2, 0, .004, 1)
    box('walnut', W - .05, Ht - .1, .012, 0, Ht / 2 + .04, -D / 2 + .008, 0, 1)
    for y in (.1, .72, 1.16, 1.6, Ht - .016): box('walnutx', W - .06, .032, D - .01, 0, y, 0, .003, 1)
    for y in (1.135, 1.575, Ht - .036): box('glow', W - .1, .006, .01, 0, y, D / 2 - .03, 0, 1)
    for s in (-1, 1):                               # 아래 여닫이문
        frame('walnut', W / 2 - .04, .58, .05, .022, s * (W / 4 - .012), .41, D / 2 - .004); box('walnut', W / 2 - .13, .49, .01, s * (W / 4 - .012), .41, D / 2 - .008, 0, 1); box('brass', .01, .12, .018, s * .05, .5, D / 2 + .018, .003, 2)
    for x in (-.42, 0, .42): box('linen', .36, .26, .3, x, .87, .01, .012, 2); box('brass', .07, .03, .002, x, .88, .162, .0005, 1)
    r = random.Random(3)
    for k in range(5): x = -.5 + k * .115; lathe('glass', [(.045, 0), (.048, .01), (.048, .17), (.04, .19), (.0, .19)], x, 1.176, .02, 24); lathe(('coffee', 'paper', 'kraft', 'leaf2', 'coffee')[k], [(.0, .004), (.043, .006), (.043, r.uniform(.09, .15)), (0, .13)], x, 1.176, .02, 20); cyl('walnut', .044, .025, x, 1.176 + .2, .02, 24)
    for j in range(3): box('kraft', .3, .09, .24, .3, 1.222 + j * .092, 0, .004, 1, ry=.03 * j)
    for k in range(4): lathe('white', [(0, 0), (.055, 0), (.055, .22), (.02, .22), (.02, .2)], -.5 + k * .118, 1.616, 0, 24)
    for k in range(3): box('paper', .22, .035, .28, .12, 1.634 + .036 * k, 0, .004, 1)
    for k in range(3): cyl('kraft', .042, .22, .36 + k * .09, 1.727, 0, 20, .003)


def desk():
    """세무담당 책상: 앞이 +z(사람은 -z쪽에 앉아 +z를 본다)"""
    box('walnutx', 1.05, .032, .52, 0, .724, 0, .005, 2); box('walnutx', .95, .09, .46, 0, .66, 0, .004, 1); box('walnutx', .98, .42, .018, 0, .46, .14, .003, 1)
    for a in (-1, 1):
        for b in (-1, 1): tube('brass', [(a * .47, 0, b * .2), (a * .47, .63, b * .2)], [.011, .015], 12)
    # 노트북 뒷면이 앞을 본다
    box('alu', .31, .012, .215, .02, .747, -.06, .005, 2); a = .28; box('alu', .31, .205, .006, .02, .747 + .1 * math.cos(a), .05 + .1 * math.sin(a), .003, 2, rx=a); cyl('graphite', .014, .001, .02, .747 + .105 * math.cos(a), .0545 + .105 * math.sin(a), 20, 0, rx=a + PI / 2)
    # 스탠드
    x, z = -.41, .06; cyl('brass', .065, .014, x, .747, z, 32); tube('brass', [(x, .75, z), (x, 1.08, z), (x + .015, 1.12, z), (x + .13, 1.135, z)], .0055, 12); lathe('lacquer', [(.075, 0), (.066, .05), (.03, .075), (.028, .075), (.062, .048), (.071, 0)], x + .15, 1.07, z, 32); ball('glow', .024, x + .15, 1.085, z, 16)
    for k in range(4): box(('paper', 'bind1', 'paper', 'bind0')[k], .21, .012 + .008 * (k % 2), .28, .36, .748 + .017 * k, -.02, .002, 1, ry=.05 * k - .05)
    lathe('ceramic', [(.03, 0), (.036, .01), (.038, .085), (.035, .085), (.032, .012), (0, .01)], -.27, .74, -.13, 28)
    # 의자
    lathe('steel', [(.24, .02), (.22, .035), (.03, .055), (.026, .4), (.05, .42)], 0, 0, -.52, 32); cushion('tan', .48, .1, .46, 0, .455, -.52, .2); cushion('tan', .46, .44, .08, 0, .79, -.77, .2, rx=-.1); tube('steel', [(0, .42, -.6), (0, .5, -.8), (0, .72, -.81)], .012, 10)


def tree():
    """전나무 크리스마스트리 1.95m"""
    r = random.Random(9); Ht = 1.95; tube('soil', [(0, 0, 0), (0, Ht - .1, 0)], [.04, .008], 8); lathe('linen', [(.17, 0), (.2, .02), (.19, .2), (.16, .24), (0, .24)], 0, 0, 0, 28)
    bm = bmesh.new(); n = 0
    for lv in range(26):
        y = .3 + (Ht - .36) * (lv / 25) ** .92; R = .66 * (1 - (y - .25) / (Ht - .2)) + .03; m = max(5, int(17 * R / .66 + 4)); off = r.random() * 6
        for k in range(m):
            t = off + 2 * PI * k / m + r.uniform(-.12, .12); L = R * r.uniform(.82, 1.08); dr = Vector((math.cos(t), -math.sin(t), -.22 + r.uniform(-.08, .1))).normalized(); base = C(0, y, 0)
            q = int(2 + 5 * L / .66)
            for i in range(q):          # 가지를 따라 바늘잎 다발
                p = base + dr * L * (.25 + .75 * i / (q - 1)); p.z -= .12 * (L * i / q) ** 2
                for s in (-1, 1, 0): v = (dr + Vector((-dr.y, dr.x, 0)) * s * .9 + Vector((0, 0, .32 if s == 0 else r.uniform(-.15, .25)))).normalized(); leaf(bm, p, v, .15 * r.uniform(.75, 1.15), r.uniform(-.6, .6), .15, .26, 2)
    kit._finish(bm, 'needles', 'fir', 180)
    for k in range(34):
        y = .42 + (Ht - .62) * r.random() ** 1.3; R = .66 * (1 - (y - .25) / (Ht - .2)) + .02; t = k * 2.4; ball(('gold', 'red', 'gold', 'white')[k % 4], r.uniform(.022, .034), R * math.cos(t), y - .03, R * math.sin(t), 12)
    for k in range(80): y = .35 + (Ht - .5) * k / 80; R = .64 * (1 - (y - .25) / (Ht - .2)) + .045; t = k * .62; ball('bulb', .0085, R * math.cos(t), y, R * math.sin(t), 4)
    bm = bmesh.new(); f = [bm.verts.new(C((.09 if k % 2 == 0 else .04) * math.sin(k * PI / 5), Ht + .05 + (.09 if k % 2 == 0 else .04) * math.cos(k * PI / 5), .0)) for k in range(10)]; a, b = bm.verts.new(C(0, Ht + .05, .022)), bm.verts.new(C(0, Ht + .05, -.022))
    for k in range(10): bm.faces.new((f[k], a, f[(k + 1) % 10])); bm.faces.new((f[(k + 1) % 10], b, f[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); kit._finish(bm, 'star', 'gold', 0)
    for x, z, w, h, m, m2 in ((.5, .42, .3, .22, 'red', 'gold'), (.16, .62, .24, .16, 'paper', 'red'), (-.45, .5, .26, .26, 'lacquer', 'gold')):
        box(m, w, h, w, x, h / 2, z, .004, 1, ry=.3); box(m2, w + .004, h + .002, .03, x, h / 2, z, .001, 1, ry=.3); box(m2, .03, h + .002, w + .004, x, h / 2, z, .001, 1, ry=.3)
        for s in (-1, 1): tube(m2, [(x, h, z), (x + s * .05, h + .045, z), (x + s * .075, h + .02, z), (x, h, z)], .006, 6)


ALL = ('pos', 'printer', 'laptop', 'safe', 'top', 'fridge', 'shelf', 'supply', 'desk', 'tree')


def shade(obs, dist=.35, spp=64):
    """구석의 그늘(AO)을 꼭짓점 색으로 굽는다"""
    sc = bpy.context.scene; cycles(spp); w = sc.world or bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = dist
    for o in obs:
        c = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = c; o.data.color_attributes.render_color_index = 0
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
        n = len(c.data); v = np.empty(n * 4, np.float32); c.data.foreach_get('color', v); v = np.nan_to_num(v.reshape(n, 4)); v[:, :3] = (.22 + .78 * v[:, :3]).clip(0, 1); v[:, 3] = 1; c.data.foreach_set('color', v.ravel())


def save(path, obs):
    for m in bpy.data.materials:
        if m.use_nodes and (b := m.node_tree.nodes.get('Principled BSDF')): [m.node_tree.links.remove(l) for s in ('Base Color', 'Normal') for l in list(b.inputs[s].links)]
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_extras=True, export_unused_textures=False)


if __name__ == '__main__':
    tex, out = sys.argv[1:3]; names = sys.argv[3].split(',') if len(sys.argv) > 3 and sys.argv[3] != 'all' else ALL; look = 'look' in sys.argv
    for n in names:
        reset(tex); materials(); parts = globals()[n](); parts = parts if isinstance(parts, dict) else {n: since([])}
        obs = {k: join(v, k) for k, v in parts.items()}; tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in obs.values())
        if look:
            for k, s in (('doorL', -1), ('doorR', 1)):
                if k in obs: obs[k].location = C(s * FW / 2, .11, FD / 2)
            hi = max(o.dimensions.z for o in obs.values()); mid = hi / 2; dist = max(max(o.dimensions) for o in obs.values()) * 1.9
            mat('g', 0xcfc6b8, .7); box('g', 20, .02, 20, 0, -.011, 0, 0, 1); w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = .6
            light('AREA', -dist, dist * 1.4, dist, 60 * dist * dist, 0xfff0dc, dist, to=(0, mid, 0)); cx = obs[n].bound_box if n in obs else None; X = -.1 if n == 'top' else 0
            shoot(f'{out}/{n}.png', (X + dist * .38, mid + dist * .42, dist * .92), (X, mid * .9, 0), 34, 640, 560, 24); print(n, tris); continue
        for k, o in obs.items():
            for q in obs.values(): q.hide_render = q is not o
            shade([o])
        save(f'{out}/{n}.raw.glb', list(obs.values())); print(n, tris, flush=True)
