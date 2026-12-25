"""가게 방(식당·미용실·집)을 만들고 빛을 구워 GLB + 라이트맵 + 주변광 그림으로 낸다.
사용법: python3 room.py <mode> <tex폴더> <out폴더> [look|bake] [라이트맵 크기] [표본 수]"""
import sys, os, math, time, random
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit

ROOM = dict(x0=-4.8, x1=3.6, z0=-7.0, z1=3.4, h=3.3)          # 3d.html의 ROOM과 같아야 한다
WIN = dict(x0=-3.3, x1=2.1, y0=.62, y1=2.45)
CB = dict(x0=-1.45, x1=1.2, z0=-.78, z1=.02, top=.95)
X0, X1, Z0, Z1, H = (ROOM[k] for k in ('x0', 'x1', 'z0', 'z1', 'h')); CX, CZ = (X0 + X1) / 2, (Z0 + Z1) / 2
PI = math.pi


def materials(mode):
    R, S, HM = mode == 'restaurant', mode == 'salon', mode == 'home'
    if HM: mat('floor', 0xffffff, .42, tex='oak', nrm='oak_n', nk=.5, size=1.12)
    else: mat('floor', 0xffffff if R else 0xfbf7f4, .24, tex='stone' if R else 'marble', nrm='stone_n' if R else None, nk=.35, size=2.4 if R else 2.0)
    mat('wall', {'restaurant': 0xe9e1d4, 'salon': 0xe8dfda, 'home': 0xebe6dc}[mode], .82, nrm='plaster_n', nk=.18, size=1.6)
    mat('trim', 0xf3eee5, .45); mat('ceil', 0xf6f2ea, .9)
    mat('walnut', 0xffffff, .42, tex='walnut', nrm='walnut_n', nk=.35, size=1.1)
    mat('walnutx', 0xffffff, .38, tex='walnut', nrm='walnut_n', nk=.35, size=1.1, grain='x')
    mat('marble', 0xffffff, .16, tex='marble', size=1.5)
    mat('brass', 0xc9a267, .26, 1); mat('bronze', 0x3a2f27, .42, .8); mat('steel', 0xd9dadb, .2, 1)
    mat('leather', {'restaurant': 0x8a5a3c, 'salon': 0xd9c9b8, 'home': 0x9a6b48}[mode], .46, nrm='leather_n', nk=.35, size=.45)
    mat('fabric', {'restaurant': 0xd8cdbd, 'salon': 0xd9b9ab, 'home': 0xe2d9ca}[mode], .95, tex='fabric', nrm='fabric_n', nk=.9, size=.42)
    mat('fabric2', {'restaurant': 0x6f6a55, 'salon': 0xb99a8d, 'home': 0x8b8f78}[mode], .95, tex='fabric', nrm='fabric_n', nk=.9, size=.42)
    mat('sheer', 0xfaf6ee, .95, two=True); mat('ceramic', 0xf1ece3, .3); mat('dark', 0x2b2724, .5)
    mat('leaf', 0x3f5f35, .5, two=True); mat('leaf2', 0x5b7345, .55, two=True); mat('soil', 0x3a2c22, 1)
    mat('mirror', 0xf4f5f5, .03, 1); mat('glow', 0xffe9cb, 1, emit=5); mat('lamp', 0xfff0d8, .4, emit=3)
    mat('rug', 0xffffff, 1, tex='rug', nrm='rug_n', nk=.8, size=.8); mat('paper', 0xe9e0d0, .9)
    for i, c in enumerate((0x7a3b2e, 0x2f4858, 0xc8b48a, 0x51604a, 0xe5dccb)): mat(f'book{i}', c, .75)


# ---------------------------------------------------------------- 뼈대
def shell(mode):
    w, d = X1 - X0, Z1 - Z0
    quad('floor', [(X0, 0, Z1), (X1, 0, Z1), (X1, 0, Z0), (X0, 0, Z0)], 'floor')
    # 창 벽(두께가 있는 창틀 속)
    W = WIN; t = .22
    for a, b, y0, y1 in ((X0, W['x0'], 0, H), (W['x1'], X1, 0, H), (W['x0'], W['x1'], 0, W['y0']), (W['x0'], W['x1'], W['y1'], H)):
        quad('wall', [(a, y0, Z0), (b, y0, Z0), (b, y1, Z0), (a, y1, Z0)], 'wall')
    quad('trim', [(W['x0'], W['y0'], Z0), (W['x0'], W['y0'], Z0 - t), (W['x1'], W['y0'], Z0 - t), (W['x1'], W['y0'], Z0)][::-1])
    quad('trim', [(W['x0'], W['y1'], Z0), (W['x0'], W['y1'], Z0 - t), (W['x1'], W['y1'], Z0 - t), (W['x1'], W['y1'], Z0)])
    quad('trim', [(W['x0'], W['y0'], Z0), (W['x0'], W['y0'], Z0 - t), (W['x0'], W['y1'], Z0 - t), (W['x0'], W['y1'], Z0)])
    quad('trim', [(W['x1'], W['y0'], Z0), (W['x1'], W['y0'], Z0 - t), (W['x1'], W['y1'], Z0 - t), (W['x1'], W['y1'], Z0)][::-1])
    quad('wall', [(X0, 0, Z1), (X0, 0, Z0), (X0, H, Z0), (X0, H, Z1)], 'wall'); quad('wall', [(X1, 0, Z0), (X1, 0, Z1), (X1, H, Z1), (X1, H, Z0)], 'wall')
    quad('wall', [(X1, 0, Z1), (X0, 0, Z1), (X0, H, Z1), (X1, H, Z1)], 'wall')          # 보는 사람 뒤쪽 벽(밖에서는 안 보이는 한쪽 면)
    # 천장: 가장자리는 낮고 가운데가 올라간 우물천장 + 간접등
    e, lo, up = 1.0, H - .28, H
    a0, a1, c0, c1 = X0 + e, X1 - e, Z0 + e, Z1 - e
    for p in ([(X0, Z0), (X1, Z0), (a1, c0), (a0, c0)], [(X1, Z0), (X1, Z1), (a1, c1), (a1, c0)], [(X1, Z1), (X0, Z1), (a0, c1), (a1, c1)], [(X0, Z1), (X0, Z0), (a0, c0), (a0, c1)]):
        quad('ceil', [(x, lo, z) for x, z in p])
    quad('ceil', [(X0, up, Z0), (X1, up, Z0), (X1, up, Z1), (X0, up, Z1)])
    lip = .035
    for x, z, ww, dd in ((CX, c0, a1 - a0 + .1, .05), (CX, c1, a1 - a0 + .1, .05), (a0, CZ, .05, c1 - c0 + .1), (a1, CZ, .05, c1 - c0 + .1)): box('trim', ww, .12, dd, x, lo + .04, z, .008)
    for x, z, ww, dd in ((CX, c0 - .09, a1 - a0, .03), (CX, c1 + .09, a1 - a0, .03), (a0 - .09, CZ, .03, c1 - c0), (a1 + .09, CZ, .03, c1 - c0)): box('glow', ww, .012, dd, x, lo + .07, z, 0)
    # 걸레받이 · 천장 몰딩
    for x, z, ww, dd in ((CX, Z0 + .012, w, .024), (X0 + .012, CZ, .024, d), (X1 - .012, CZ, .024, d)):
        box('trim', ww, .15, dd, x, .075, z, .008); box('trim', ww, .07, dd * 1.6, x, lo - .035, z, .012); box('trim', ww, .03, dd * 2.6, x, lo - .012, z, .01)
    # 창틀: 가는 청동색 세로 3짝 + 가로 상부창
    wx, wy, ww, hh = (W['x0'] + W['x1']) / 2, (W['y0'] + W['y1']) / 2, W['x1'] - W['x0'], W['y1'] - W['y0']; zf = Z0 - .12
    frame('bronze', ww, hh, .055, .07, wx, wy, zf)
    for k in range(1, 4): box('bronze', .04, hh, .05, W['x0'] + ww * k / 4, wy, zf, .004, 1)
    box('bronze', ww, .035, .05, wx, W['y1'] - .42, zf, .004, 1)
    box('marble', ww + .16, .035, .34, wx, W['y0'] - .012, Z0 + .03, .006)
    # 창 위 월넛 간판 띠, 창 옆 월넛 루버 벽
    box('walnutx', ww + .5, .54, .05, wx, 2.74, Z0 + .03, .006); box('brass', ww + .5, .012, .062, wx, 2.475, Z0 + .035, .003, 1); box('brass', ww + .5, .012, .062, wx, 3.005, Z0 + .035, .003, 1)
    for a, b in ((X0 + .03, W['x0'] - .3), (W['x1'] + .3, X1 - .03)): flutes('walnut', a, b, .15, H - .3, Z0 + .012, .03)
    # 속커튼
    for a, b in ((W['x0'] - .18, W['x0'] + .62), (W['x1'] - .62, W['x1'] + .18)): curtain('sheer', a, b, .04, 2.46, Z0 + .13)
    # 오른쪽·왼쪽 벽 고전 몰딩
    ys = ((.16 + .84) / 2 + .02, .62), (1.92, 1.72)
    segs = [(-6.75, -5.45), (-5.25, -3.4), (-3.2, -1.35), (-1.15, .7), (.9, 2.75)]
    for a, b in segs:
        for y, h in ys: mould('trim', b - a, h, X1, y, (a + b) / 2, -PI / 2)
        mould('trim', b - a, .62, X0, ys[0][0], (a + b) / 2, PI / 2) if b < .3 else None
    for x, s in ((X1 - .014, -1), (X0 + .014, 1)):
        box('trim', .028, .05, d, x, .93, CZ, .01)
    # 천장 매입등 테두리 + 빛
    for x, z in downlights():
        lathe('trim', [(.062, 0), (.062, .012), (.045, .012)], x, (lo if not (a0 < x < a1 and c0 < z < c1) else up) - .012, z, 20)
        cyl('lamp', .043, .004, x, (lo if not (a0 < x < a1 and c0 < z < c1) else up) - .006, z, 16, 0)


def downlights():
    return [(x, z) for x in (X0 + .5, X1 - .5) for z in (-5.6, -3.4, -1.2, 1.0, 2.6)] + [(-2.2, -2.0), (1.0, -2.0), (-2.2, 1.6), (1.0, 1.6)]


def curtain(m, x0, x1, y0, y1, z, amp=.035, folds=9):
    bm = bmesh.new(); n = folds * 8; prev = None
    for i in range(n + 1):
        t = i / n; x = x0 + (x1 - x0) * t; k = math.sin(t * folds * 2 * PI) + .35 * math.sin(t * folds * 4.6 * PI + 1)
        q = [bm.verts.new(C(x, y0 + (y1 - y0) * s, z + amp * k * (1.15 - .55 * s))) for s in (0, .33, .66, 1)]
        if prev:
            for a in range(3): bm.faces.new((prev[a], q[a], q[a + 1], prev[a + 1]))
        prev = q
    return kit._finish(bm, 'curtain', m, 180)


def counter(mode):
    x0, x1, z0, z1, T = CB['x0'], CB['x1'], CB['z0'], CB['z1'], CB['top']; cx, cz, w, d = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    m = 'walnut' if mode != 'salon' else 'trim'
    box('dark', w - .16, .1, d - .16, cx, .05, cz, 0); box('brass', w - .1, .03, d - .1, cx, .115, cz, .004, 1)
    box(m, w - .06, T - .19, d - .06, cx, .13 + (T - .19) / 2, cz, .01)
    flutes(m, x0 + .035, x1 - .035, .13, T - .075, z1 - .03, .021)
    flutes(m, z0 + .035, z1 - .035, .13, T - .075, x0 + .03, .021, -1, axis='z'); flutes(m, z0 + .035, z1 - .035, .13, T - .075, x1 - .03, .021, 1, axis='z')
    box('glow', w - .12, .008, .014, cx, T - .066, z1 - .012, 0)
    box('marble', w + .1, .05, d + .1, cx, T - .025, cz, .009, 3)


def pendants(mode):
    for x in (-.95, -.12, .71):
        z = -.38; y = 2.12
        tube('brass', [(x, y + .12, z), (x, H, z)], .006, 6); cyl('brass', .055, .025, x, H - .012, z, 24); cyl('brass', .032, .07, x, y + .13, z, 20); cyl('brass', .062, .012, x, y + .092, z, 24)
        ball('lamp', .115, x, y, z, 32)


# ---------------------------------------------------------------- 가구
def chair(x, z, ry, m='leather'):
    """둥근 등받이 식당 의자. ry=0이면 앞이 +z"""
    c, s = math.cos(ry), math.sin(ry); P = lambda a, y, b: (x + a * c + b * s, y, z - a * s + b * c)
    for a, b in ((-.19, .18), (.19, .18), (-.18, -.17), (.18, -.17)): tube('walnut', [P(a * 1.12, 0, b * 1.12), P(a, .44, b)], [.011, .017], 10)
    cushion(m, .48, .085, .46, *P(0, .47, 0), puff=.25, ry=ry, n=8)
    pts = [P(.235 * math.sin(t), .69 + .02 * math.cos(t), -.235 * math.cos(t) + .02) for t in np.linspace(-1.75, 1.75, 18)]
    bm = bmesh.new(); prev = None                 # 감싸는 등받이
    for i, t in enumerate(np.linspace(-1.75, 1.75, 22)):
        k = math.cos(t * .82) ** .7; h0, h1 = .53, .62 + .2 * k; ring = []
        for j in range(10):
            u = 2 * PI * j / 10; r = .245 + .021 * math.cos(u) * (.6 + .4 * k); yy = (h0 + h1) / 2 + (h1 - h0) / 2 * np.sign(math.sin(u)) * abs(math.sin(u)) ** .6
            ring.append(bm.verts.new(C(*P(r * math.sin(t), yy, -r * math.cos(t) + .02 - (yy - .5) * .12))))
        if prev: [bm.faces.new((prev[j], prev[(j + 1) % 10], ring[(j + 1) % 10], ring[j])) for j in range(10)]
        else: bm.faces.new(ring[::-1])
        prev = ring
    bm.faces.new(prev); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); kit._finish(bm, 'chairback', m, 60)
    for a in (-.17, .17): tube('walnut', [P(a, .44, -.17), P(a * 1.02, .56, -.21)], .012, 8)


def round_table(x, z, r=.42, top='marble'):
    lathe('bronze', [(.24, 0), (.24, .012), (.21, .022), (.05, .04), (.03, .07), (.026, .4), (.03, .66), (.09, .70), (.16, .715)], x, 0, z, 32)
    lathe(top, [(r - .02, .715), (r, .725), (r, .738), (r - .006, .745), (0, .745)], x, 0, z, 48); lathe('brass', [(r - .012, .706), (r + .003, .712), (r + .003, .72), (r - .012, .722)], x, 0, z, 48)


def setting(x, z, y=.745, n=2):
    ball('ceramic', .035, x + .06, y + .05, z - .02, 16, sy=1.3); tube('leaf2', arc((x + .06, y + .08, z - .02), (x + .1, y + .26, z), (0, .02, 0), 6), .0025, 5); leaf_cloud('leaf', x + .09, y + .25, z, .06, .05, 14, .05, int(x * 10) & 255)
    for k in range(n):
        a = k * PI + .2; px, pz = x + .24 * math.sin(a), z + .24 * math.cos(a)
        lathe('ceramic', [(.05, 0), (.08, .006), (.11, .014), (.112, .016), (.08, .01), (0, .008)], px, y, pz, 28)
        box('fabric', .05, .008, .17, px - .17, y + .004, pz, .003, 1, ry=.05)
        lathe('ceramic', [(.026, 0), (.03, .004), (.034, .075), (.031, .075), (.027, .01), (0, .009)], px + .13, y, pz - .1 * math.cos(a), 20)


def plant(x, z, h=1.7, seed=1, pot='ceramic'):
    r = random.Random(seed); lathe(pot, [(.15, 0), (.17, .01), (.215, .36), (.22, .4), (.2, .4), (.195, .34)], x, 0, z, 36); cyl('soil', .19, .02, x, .345, z, 24)
    tips = []
    for k in range(5):
        a = k * 2.4 + r.random(); l = h * r.uniform(.55, .85); p = (x + .18 * h * math.cos(a) * r.uniform(.5, 1.1), .35 + l, z + .18 * h * math.sin(a) * r.uniform(.5, 1.1))
        tube('soil', arc((x + .03 * math.cos(a), .34, z + .03 * math.sin(a)), p, (.05 * math.cos(a + 2), 0, .05 * math.sin(a + 2)), 8), [.014 - .0011 * i for i in range(8)], 7); tips.append(p)
    for k, p in enumerate(tips): leaf_cloud('leaf' if k % 3 else 'leaf2', *p, .27 * h / 1.7, .3 * h / 1.7, 46, .19, seed * 10 + k)


def vase(x, y, z, r=.07, h=.2, m='ceramic', seed=0):
    lathe(m, [(r * .5, 0), (r, h * .35), (r * .9, h * .6), (r * .4, h * .85), (r * .5, h), (r * .42, h), (r * .32, h * .85)], x, y, z, 28)


def books(x, y, z, n, seed, ry=0, depth=.16):
    r = random.Random(seed); u = 0; c, s = math.cos(ry), math.sin(ry)
    for _ in range(n):
        t, h = r.uniform(.018, .042), r.uniform(.18, .25); box(f'book{r.randrange(5)}', t, h, depth, x + (u + t / 2) * c, y + h / 2, z - (u + t / 2) * s, .003, 1, ry=ry); u += t + .002


def wall_shelf(x, y, z, w, ry=0):
    box('walnutx' if abs(math.sin(ry)) < .5 else 'walnut', w, .035, .24, x, y, z, .004, 1, ry=ry)


def restaurant():
    # 창가 붙박이 긴 의자
    a, b = -3.2, 2.0; w = b - a; cx = (a + b) / 2
    box('walnutx', w, .3, .5, cx, .19, Z0 + .36, .006); box('dark', w - .06, .05, .44, cx, .025, Z0 + .35, 0)
    for k in range(4):
        ww = w / 4; x = a + ww * (k + .5); cushion('leather', ww - .01, .13, .54, x, .40, Z0 + .38, .12, n=9); cushion('leather', ww - .01, .34, .12, x, .60, Z0 + .13, .12, rx=.1, n=9)
    for x in (-2.35, -.6, 1.15):
        round_table(x, Z0 + 1.02, .40); setting(x, Z0 + 1.02, n=1); chair(x, Z0 + 1.72, PI)
    for x, z, r in ((-2.55, -3.35, .5), (.95, -3.75, .5), (-.75, -4.35, .46)):
        round_table(x, z, r); setting(x, z)
        for q in (.35, .35 + PI): chair(x + (r + .16) * math.sin(q), z + (r + .16) * math.cos(q), q + PI)
    plant(X0 + .5, Z0 + .55, 2.0, 3); plant(X1 - .5, Z0 + .6, 2.1, 8)
    # 뒤 벽 진열 선반(오른쪽 벽 쪽)
    for y in (1.35, 1.72, 2.09): wall_shelf(X1 - .14, y, -4.35, 1.5, PI / 2); box('glow', .01, .006, 1.4, X1 - .03, y - .022, -4.35, 0)
    r = random.Random(5)
    for y in (1.368, 1.738, 2.108):
        for k in range(8):
            z = -5.0 + k * .185
            if r.random() < .7: lathe('ceramic' if r.random() < .6 else 'brass', [(.03, 0), (.045, .02), (.05, .1), (.046, .1), (.04, .02), (0, .015)], X1 - .14, y, z, 18)
            else: vase(X1 - .14, y, z, .05, r.uniform(.14, .22), r.choice(('ceramic', 'dark')))


def salon():
    for x, z in ((-2.75, -4.3), (-.45, -4.7), (1.75, -4.3)):
        # 아치 거울 + 대리석 콘솔
        pts = [(x - .4, .12)] + [(x - .4 * math.cos(t), 1.72 + .4 * math.sin(t)) for t in np.linspace(0, PI, 20)] + [(x + .4, .12)]
        bm = bmesh.new(); f = bm.faces.new([bm.verts.new(C(px, py, z + .02)) for px, py in pts][::-1]); kit._finish(bm, 'mirror', 'mirror', 0)
        tube('brass', [(px, py, z + .02) for px, py in pts], .016, 8, closed=True); box('walnut', .8, 1.62, .03, x, .93, z - .005, .004, 1); tube('glow', [(px * 1 + (px - x) * .06, py + .01, z - .012) for px, py in pts[1:-1]], .006, 6)
        cyl('walnut', .4, .03, x, 1.72, z - .03, 40, rx=PI / 2)
        box('marble', .92, .035, .3, x, .80, z + .17, .006); box('trim', .84, .12, .26, x, .72, z + .16, .006); tube('brass', [(x - .1, .72, z + .295), (x + .1, .72, z + .295)], .005, 6)
        vase(x + .33, .818, z + .13, .045, .17); leaf_cloud('leaf2', x + .33, 1.05, z + .13, .08, .1, 24, .08, int(x * 9) & 255)
        for k, c in enumerate(('ceramic', 'brass', 'dark')): cyl(c, .022, .13 - .02 * k, x - .34 + k * .06, .818 + (.13 - .02 * k) / 2, z + .1, 16)
        # 미용 의자
        zc = z + .98; lathe('steel', [(.29, 0), (.29, .018), (.25, .03), (.05, .05), (.045, .3), (.07, .34)], x, 0, zc, 40)
        cushion('leather', .56, .16, .54, x, .47, zc, .18); cushion('leather', .54, .5, .14, x, .80, zc + .27, .18, rx=-.16)
        for s in (-1, 1): cushion('leather', .09, .07, .42, x + s * .31, .67, zc, .15, n=6); tube('steel', [(x + s * .31, .64, zc + .16), (x + s * .31, .5, zc + .2), (x + s * .2, .42, zc + .1)], .012, 8); 
        tube('steel', [(x - .16, .2, zc - .42), (x + .16, .2, zc - .42)], .014, 8); tube('steel', [(x, .3, zc), (x, .2, zc - .42)], .013, 8)
    # 창가 대기 소파 + 제품장
    sofa(-.6, Z0 + .62, 2.2); round_table(-.6 + 1.6, Z0 + .8, .28); setting(1.0, Z0 + .8, n=1)
    plant(X0 + .5, Z0 + .55, 2.0, 3); plant(X1 - .5, Z0 + .6, 2.1, 8)
    for y in (.5, .9, 1.3, 1.7, 2.1): wall_shelf(X1 - .16, y, -3.9, 1.7, PI / 2); box('glow', .01, .006, 1.6, X1 - .03, y - .022, -3.9, 0)
    r = random.Random(2)
    for y in (.518, .918, 1.318, 1.718, 2.118):
        for k in range(11): h = r.uniform(.11, .2); cyl(r.choice(('ceramic', 'ceramic', 'brass', 'dark', 'fabric')), r.uniform(.022, .034), h, X1 - .16, y + h / 2, -4.65 + k * .15, 16)


def sofa(x, z, w, ry=0, m='fabric', legs='walnut'):
    n = 3 if w > 2 else 2; d = .92
    box(m, w, .2, d - .06, x, .24, z, .05, 4); box(m, w, .52, .2, x, .5, z - d / 2 + .1, .08, 5)
    for s in (-1, 1): box(m, .2, .44, d - .04, x + s * (w / 2 - .1), .40, z, .085, 5)
    ww = (w - .42) / n
    for k in range(n): xx = x - w / 2 + .21 + ww * (k + .5); cushion(m, ww - .01, .19, .68, xx, .42, z + .09, .16, seed=k); cushion(m, ww - .02, .44, .2, xx, .68, z - .2, .28, rx=.16, seed=k + 5)
    for a in (-1, 1):
        for b in (-1, 1): cyl(legs, .022, .14, x + a * (w / 2 - .14), .07, z + b * (d / 2 - .14), 12, r2=.028)


def home():
    X, Z = -1.0, -4.55
    box('rug', 3.3, .018, 2.4, X, .009, Z + .95, .008, 2)
    sofa(X, Z, 2.5); cushion('fabric2', .44, .4, .16, X - .85, .69, Z + .05, .5, rx=.35, rz=.1, seed=9); cushion('leather', .4, .3, .14, X + .9, .64, Z + .08, .5, rx=.4, rz=-.12, seed=3)
    # 대리석 커피 테이블 두 개
    for x, z, r, h in ((X - .2, Z + 1.35, .5, .36), (X + .52, Z + 1.72, .32, .44)):
        lathe('marble', [(r - .015, h - .035), (r, h - .025), (r, h - .008), (r - .008, h), (0, h)], x, 0, z, 56)
        for k in range(3): a = k * 2 * PI / 3 + .4; tube('brass', [(x + r * .82 * math.cos(a), 0, z + r * .82 * math.sin(a)), (x + r * .6 * math.cos(a), h - .034, z + r * .6 * math.sin(a))], .011, 8)
        tube('brass', [(x + r * .72 * math.cos(t), h * .5, z + r * .72 * math.sin(t)) for t in np.linspace(0, 2 * PI, 40, endpoint=False)], .007, 6, closed=True)
    for k in range(3): box(f'book{(k * 2 + 1) % 5}', .26 - .02 * k, .03, .19, X - .38, .375 + .031 * k, Z + 1.3, .003, 1, ry=.2 + .1 * k)
    vase(X, .36, Z + 1.45, .06, .2); leaf_cloud('leaf2', X, .72, Z + 1.45, .12, .13, 34, .1, 4)
    # 라운지 의자
    lx, lz = X + 2.25, Z + 1.25
    chair_l(lx, lz, -.9); chair_l(X - 2.2, Z + 1.35, .95)
    # 장스탠드
    fx, fz = X - 1.62, Z - .1; cyl('brass', .15, .02, fx, .01, fz, 36); tube('brass', [(fx, .02, fz), (fx, 1.5, fz)], .01, 10); lathe('lamp', [(.21, 1.42), (.15, 1.72)], fx, 0, fz, 40)
    plant(X0 + .5, Z0 + .55, 2.0, 3); plant(X1 - .55, Z0 + .6, 2.1, 8)
    # 오른쪽 벽 책장
    xw = X1 - .17
    box('walnut', .04, 2.2, 2.3, X1 - .02, 1.1, -4.3, .004, 1)
    for z in (-5.45, -4.3, -3.15): box('walnut', .32, 2.2, .035, xw, 1.1, z, .004, 1)
    for y in (.1, .5, .92, 1.34, 1.76, 2.18): box('walnut', .32, .035, 2.3, xw, y, -4.3, .004, 1); box('glow', .008, .006, 2.2, X1 - .05, y - .022, -4.3, 0) if y > .4 else None
    for i, y in enumerate((.118, .518, .938, 1.358, 1.778)):
        books(xw, y, -3.2 if i % 2 else -4.4, 8 + i, i, PI / 2); books(xw, y, -4.42 if i % 2 else -3.6, 6, i + 20, PI / 2)
        vase(xw, y, -5.2 if i % 2 else -3.3 - .7, .06, .2, ('ceramic', 'dark')[i % 2])


def chair_l(x, z, ry, m='leather'):
    c, s = math.cos(ry), math.sin(ry); P = lambda a, y, b: (x + a * c + b * s, y, z - a * s + b * c)
    cushion(m, .62, .17, .62, *P(0, .38, .02), puff=.2, ry=ry); cushion(m, .62, .54, .17, *P(0, .68, -.28), puff=.2, ry=ry, rx=.24)
    for a in (-.35, .35):
        tube('walnut', [P(a, 0, .3), P(a, .53, .26), P(a, .56, .1), P(a, .54, -.3), P(a, 0, -.38)], .016, 10); tube('walnut', [P(a, .28, .28), P(a, .26, -.35)], .012, 8)
    tube('walnut', [P(-.35, .28, .28), P(.35, .28, .28)], .012, 8); tube('walnut', [P(-.35, .26, -.35), P(.35, .26, -.35)], .012, 8)


# ---------------------------------------------------------------- 그림자만 남기는 물건(앱에서 따로 그린다)
def casters(mode):
    box('dark', .95, 1.95, .7, 2.35, .975, -1.75, .02, ry=-.45)                 # 냉장고
    box('dark', .86, 1.2, .3, -2.6, .6, -1.45, .02, ry=.75)                     # 장부 책장
    box('dark', .3, .26, .28, -.55, .95 + .13, -.42); box('dark', .3, .12, .24, .05, 1.01, -.38); box('dark', .16, .13, .18, .47, 1.015, -.34)
    box('dark', 1.05, .72, .42, *(2.95, .36, 1.35), ry=-1.3)                    # 세무담당 책상


# ---------------------------------------------------------------- 빛
def lighting(mode, tex):
    sc = bpy.context.scene; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
    bg.inputs[0].default_value = lin(0xcfe0f2); bg.inputs[1].default_value = 1.3
    light('SUN', 0, 5, 0, 5.2, 0xffe2b8, math.radians(1.2), to=(3.4, 0.1, 5.2))   # 창(-z) 왼쪽 위에서 들어오는 아침 햇살
    W = WIN; light('AREA', (W['x0'] + W['x1']) / 2, (W['y0'] + W['y1']) / 2 + .1, Z0 - .3, 95, 0xdfeaf7, W['x1'] - W['x0'], to=((W['x0'] + W['x1']) / 2, 1.2, 0), sizey=W['y1'] - W['y0'])
    warm = 0xffd9a8; e = 1.0; a0, a1, c0, c1 = X0 + e, X1 - e, Z0 + e, Z1 - e; up = H - .13
    for x, z, sx, sz in ((CX, c0 - .06, a1 - a0, .05), (CX, c1 + .06, a1 - a0, .05), (a0 - .06, CZ, .05, c1 - c0), (a1 + .06, CZ, .05, c1 - c0)):
        o = light('AREA', x, up, z, 34, warm, sx, sizey=sz); o.rotation_euler = (PI, 0, 0)
    for x, z in downlights(): light('SPOT', x, (H - .3 if not (a0 < x < a1 and c0 < z < c1) else H - .02), z, 62, 0xffe0b5, .035, to=(x, 0, z), spot=78, blend=.9)
    for x in (-.95, -.12, .71): light('POINT', x, 2.12, -.38, 17, 0xffd6a0, .115)
    light('AREA', (CB['x0'] + CB['x1']) / 2, CB['top'] - .07, CB['z1'] + .012, 2.4, 0xffcf95, CB['x1'] - CB['x0'], to=((CB['x0'] + CB['x1']) / 2, 0, CB['z1'] + .06), sizey=.02)
    for x in (-3.9, 2.8): light('AREA', x, H - .33, Z0 + .14, 7, warm, 1.0, to=(x, 0, Z0 + .1), sizey=.04)
    if mode == 'home': light('POINT', -2.62, 1.55, -4.65, 16, 0xffd09a, .12)


# 자체 발광 물체가 이미 light()로 빛을 내므로 구울 때는 그늘을 만들지 않게 한다
def quiet_emitters(obs):
    for o in obs:
        if o.data.materials[0].name in ('glow', 'lamp', 'sheer'): o.visible_shadow = o.data.materials[0].name == 'sheer'


def build(mode, tex):
    reset(tex); materials(mode); shell(mode); counter(mode); pendants(mode); globals()[mode]()
    st = [o for o in bpy.context.scene.objects if o.type == 'MESH']; quiet_emitters(st); casters(mode)
    ca = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o not in st]; lighting(mode, tex); return st, ca


# ---------------------------------------------------------------- 굽기
VERT = {'chairback', 'cushion', 'leaves', 'leaf', 'tube', 'curtain', 'flutes', 'ball'}


def dice(o, step=.35):
    """가는 몰딩은 라이트맵 한 칸보다 얇아 얼룩진다 → 길이로 잘라 꼭짓점에 굽는다"""
    bm = bmesh.new(); bm.from_mesh(o.data)
    for a in range(3):
        v = [q.co[a] for q in bm.verts]; lo, hi = min(v), max(v); n = int((hi - lo) / step)
        for k in range(1, n + 1): c = [0, 0, 0]; e = [0, 0, 0]; c[a] = lo + (hi - lo) * k / (n + 1); e[a] = 1; bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=c, plane_no=e)
    bm.to_mesh(o.data); bm.free()


def split(st):
    """빛을 그림(라이트맵)에 구울 큰 면 / 꼭짓점에 구울 잔 모양 / 스스로 빛나는 것"""
    big, small, em = [], [], []
    for o in st:
        m = o.data.materials[0].name; k = o.name.split('.')[0]; d = max(o.dimensions)
        if m == 'trim': dice(o)
        (em if m in ('glow', 'lamp') else small if m == 'trim' else big if m == 'rug' or (m == 'marble' and d > .5) else small if k in VERT or k == 'lathe' or d < .32 else big).append(o)
    return big, small, em


def denoise(a, tmp):
    """OIDN으로 알갱이를 없앤다. 빈 칸은 이웃 색으로 먼저 채운다"""
    mask = (a.max(2) > 0).astype(np.float32)
    box3 = lambda v: sum(np.pad(v, [(1, 1), (1, 1)] + [(0, 0)] * (v.ndim - 2), mode='edge')[i:i + v.shape[0], j:j + v.shape[1]] for i in range(3) for j in range(3))
    for _ in range(12):
        n = box3(mask); g = (mask == 0) & (n > 0); a = np.where(g[..., None], box3(a * mask[..., None]) / np.maximum(n, 1e-6)[..., None], a); mask = np.where(g, 1, mask).astype(np.float32)
    h, w = a.shape[:2]; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    im = bpy.data.images.new('s', w, h, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'; px = np.ones((h, w, 4), np.float32); px[..., :3] = a; im.pixels.foreach_set(px.ravel()); im.update()
    t = bpy.data.node_groups.new('d', 'CompositorNodeTree'); sc.compositing_node_group = t; t.interface.new_socket(name='Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    i = t.nodes.new('CompositorNodeImage'); i.image = im; d = t.nodes.new('CompositorNodeDenoise'); d.inputs['HDR'].default_value = True; o = t.nodes.new('NodeGroupOutput'); t.links.new(i.outputs[0], d.inputs[0]); t.links.new(d.outputs[0], o.inputs[0])
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.render.compositor_device = 'CPU'; sc.render.resolution_x = w; sc.render.resolution_y = h
    sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; sc.render.filepath = tmp; bpy.ops.render.render(write_still=True)
    r = bpy.data.images.load(tmp); r.colorspace_settings.name = 'Non-Color'; v = np.empty(w * h * 4, np.float32); r.pixels.foreach_get(v); os.remove(tmp); return v.reshape(h, w, 4)[..., :3].copy()


def srgb8(a):
    return (np.where(a <= .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-9) ** (1 / 2.4) - .055) * 255 + .5).clip(0, 255).astype(np.uint8)


def bake(mode, st, ca, out, size, spp):
    from PIL import Image
    big, small, em = split(st); big = join(big, 'room'); small = join(small, 'props'); em = join(em, 'emit'); sc = bpy.context.scene
    lay = big.data.uv_layers.new(name='LM'); big.data.uv_layers.active = lay; bpy.ops.object.select_all(action='DESELECT'); big.select_set(True); bpy.context.view_layer.objects.active = big
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=2.5 / size, area_weight=0, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new('lm', size, size, float_buffer=True, alpha=False); img.colorspace_settings.name = 'Non-Color'; img.pixels.foreach_set(np.zeros(size * size * 4, np.float32))
    for m in big.data.materials: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; m.node_tree.nodes.active = n; n.select = True
    cycles(spp); sc.render.bake.use_selected_to_active = False
    for m in bpy.data.materials: m.use_backface_culling = False
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, use_clear=True, margin=0)
    big.data.uv_layers.active_index = 0; big.data.uv_layers['UVMap'].active_render = True
    for m in big.data.materials: m.node_tree.nodes.remove(m.node_tree.nodes.active)
    # 잔 모양: 꼭짓점마다 받은 빛
    c = small.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); small.data.color_attributes.active_color = c; small.data.color_attributes.render_color_index = 0
    bpy.ops.object.select_all(action='DESELECT'); small.select_set(True); bpy.context.view_layer.objects.active = small; sc.cycles.samples = spp * 4
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS')
    n = len(c.data); v = np.empty(n * 4, np.float32); c.data.foreach_get('color', v); v = np.nan_to_num(v.reshape(n, 4)); k = float(np.percentile(v[:, :3].max(1), 99.5)); v[:, :3] = np.sqrt((v[:, :3] / k).clip(0, 1)); v[:, 3] = 1; c.data.foreach_set('color', v.ravel()); small['k'] = k
    # 주변광 그림: 물건의 반사에 쓴다
    for o in ca: o.hide_render = True
    shoot(f'{out}/env.exr', (-.2, 1.45, .9), (-.2, 1.45, -5), 60, 512, 256, max(32, spp // 2), pano=True, exr=True)
    e = bpy.data.images.load(f'{out}/env.exr'); e.colorspace_settings.name = 'Non-Color'; q = np.empty(512 * 256 * 4, np.float32); e.pixels.foreach_get(q); os.remove(f'{out}/env.exr')
    Image.fromarray(srgb8((q.reshape(256, 512, 4)[::-1, :, :3] / 8).clip(0, 1))).save(f'{out}/room-{mode}-env.jpg', quality=88)
    a = np.empty(size * size * 4, np.float32); img.pixels.foreach_get(a); a = np.nan_to_num(a.reshape(size, size, 4)[..., :3]).clip(0, None); big['k'] = K = min(3., float(np.percentile(a.max(2)[a.max(2) > 0], 99.4)))      # 전등 바로 옆은 하얗게 날려도 된다. 대신 벽의 계조가 산다
    # 그림 없이 내보낸다: 무늬는 models/tex/*.jpg를 앱이 이름으로 붙인다(세 방이 같이 쓴다)
    for m in bpy.data.materials:
        if m.use_nodes and (b := m.node_tree.nodes.get('Principled BSDF')):
            for s in ('Base Color', 'Normal'): [m.node_tree.links.remove(l) for l in list(b.inputs[s].links)]
            m.use_backface_culling = m.name not in ('leaf', 'leaf2', 'sheer')
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in (big, small, em)]
    bpy.ops.export_scene.gltf(filepath=f'{out}/room-{mode}.raw.glb', export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_extras=True, export_unused_textures=False)
    a = denoise(np.minimum(a, K * 4), f'{out}/{mode}_dn.exr'); Image.fromarray(srgb8((a[::-1] / K).clip(0, 1))).save(f'{out}/room-{mode}.jpg', quality=88, subsampling=0); print('scale', K, k)


if __name__ == '__main__':
    mode, tex, out, act = sys.argv[1:5]; n = [int(v) for v in sys.argv[5:]]; t = time.time(); st, ca = build(mode, tex)
    print('tris', sum(len(o.data.polygons) for o in st), round(time.time() - t, 1))
    if act == 'look':
        s = n[0] if n else 24
        shoot(f'{out}/{mode}_wide.png', (-.05, 1.36, 2.3), (.05, 1.08, -.36), 60, 960, 600, s)
        shoot(f'{out}/{mode}_left.png', (2.4, 1.6, 2.6), (-2.5, .9, -4), 66, 960, 600, s)
    else: bake(mode, st, ca, out, *(n or (2048, 64))); print('bake', round(time.time() - t))
