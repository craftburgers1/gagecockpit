"""3D 가게에 쓰는 이어 붙는 재질 그림을 만든다(외부 사진 없음). 사용법: python3 textures.py <out>"""
import sys, os
import numpy as np
from PIL import Image

rng = np.random.default_rng(7)


def fbm(h, w, ay=1.0, ax=1.0, b=2.0, lo=0):
    """주기적인 잡음 0..1. ay/ax가 클수록 그 방향으로 길게 늘어진다. lo보다 큰 덩어리는 뺀다."""
    f = np.fft.fft2(rng.standard_normal((h, w)))
    fy = np.fft.fftfreq(h)[:, None] * h * ay; fx = np.fft.fftfreq(w)[None, :] * w * ax
    r = np.hypot(fx, fy)
    n = np.real(np.fft.ifft2(f * np.where(r > lo, 1 / (1 + r) ** b, 0)))
    n = (n - n.mean()) / n.std()
    return np.clip(n / 5 + .5, 0, 1)


def sample(a, y, x):
    """주기 텍스처 이중선형 표본"""
    h, w = a.shape[:2]; y0 = np.floor(y).astype(int); x0 = np.floor(x).astype(int); fy = y - y0; fx = x - x0
    g = lambda j, i: a[j % h, i % w]
    if a.ndim == 3: fy, fx = fy[..., None], fx[..., None]
    return (g(y0, x0) * (1 - fx) + g(y0, x0 + 1) * fx) * (1 - fy) + (g(y0 + 1, x0) * (1 - fx) + g(y0 + 1, x0 + 1) * fx) * fy


def ramp(t, stops):
    t = np.clip(t, 0, 1); xs = [s[0] for s in stops]
    return np.stack([np.interp(t, xs, [s[1][k] for s in stops]) for k in range(3)], -1)


def normal(hgt, k):
    dx = (np.roll(hgt, -1, 1) - np.roll(hgt, 1, 1)) * k; dy = (np.roll(hgt, -1, 0) - np.roll(hgt, 1, 0)) * k
    n = np.stack([-dx, dy, np.ones_like(hgt)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * 127.5 + 127.5


def save(name, a, q=86):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(os.path.join(OUT, name + '.jpg'), quality=q, subsampling=0)


def wood(h, w, stops, rings=9, pores=.22):
    """결이 세로(v)로 흐르는 무늬목"""
    y, x = np.mgrid[0:h, 0:w] / np.array([h, w])[:, None, None]
    warp = (fbm(h, w, 5, 1, 2.2) - .5) * 1.1 + (fbm(h, w, 14, 1, 1.8) - .5) * .25
    # 고리 수가 정수라야 좌우가 이어진다
    ring = .5 + .5 * np.sin(2 * np.pi * (x * rings + warp * rings * .55))
    fine = fbm(h, w, 90, 1, 1.0, 14); streak = fbm(h, w, 40, 1, 1.5, 5)
    t = .5 + (ring ** 1.6 - .4) * .34 + (streak - .5) * .55 + (fine - .5) * .5
    col = ramp(t, stops)
    pore = np.clip((fbm(h, w, 60, 1, .55, 60) - .6) * 6, 0, 1)
    return col * (1 - pores * pore[..., None]), t - pore * .4


OAK = [(0, (146, 118, 88)), (.4, (163, 134, 102)), (.7, (173, 144, 111)), (1, (181, 153, 120))]
WALNUT = [(0, (42, 26, 18)), (.35, (72, 46, 31)), (.65, (101, 68, 46)), (1, (132, 94, 65))]


def herringbone(S=1024, n=4):
    """한 변에 n쌍. 널 길이:폭 = 4:1 헤링본, 타일 하나 = 폭 8개"""
    wd, hw = wood(2048, 512, OAK, 5, .16)
    cells = 8; u = S / cells; L = 4
    img = np.zeros((S, S, 3)); hgt = np.zeros((S, S))
    yy, xx = np.mgrid[0:S, 0:S] / u
    cy, cx = np.floor(yy).astype(int), np.floor(xx).astype(int)
    k = (cx - cy) % (2 * L)                      # 0..L-1 가로 널, 그 뒤는 세로 널
    hor = k < L
    along = np.where(hor, k + xx % 1, (2 * L - 1 - k) + yy % 1); across = np.where(hor, yy % 1, xx % 1)
    ox = np.where(hor, cx - k, cx); oy = np.where(hor, cy, cy - (2 * L - 1 - k))
    pid = (ox % cells) * 31 + (oy % cells) * 131 + hor * 997
    r1 = np.sin(pid * 12.9898) * 43758.5453 % 1; r2 = np.sin(pid * 78.233) * 12543.123 % 1; r3 = np.sin(pid * 3.17) * 9543.7 % 1
    px, py = across * u * 1.3 + r1 * 512, along * u * 1.3 + r2 * 2048
    img = sample(wd, py, px) * (.93 + .11 * r3)[..., None] * (1 + (r1 - .5)[..., None] * np.array([.05, 0, -.07]))
    e = np.minimum(np.minimum(across, 1 - across), np.minimum(along, L - along)) * u
    gap = np.clip(e / 2.2, 0, 1)
    img *= (.42 + .58 * gap)[..., None]
    hgt = np.minimum(e / 4, 1) * .8 + sample(hw, py, px) * .22
    return img, normal(hgt, 1.6)


def marble(S, base, vein, k=1.0, seedlo=2):
    """굵은 결과 잔결이 섞인 대리석"""
    wy, wx = (fbm(S, S, 1, 1, 1.9) - .5), (fbm(S, S, 1, 1, 1.9) - .5)
    y, x = np.mgrid[0:S, 0:S].astype(float)
    a = fbm(S, S, 1.6, .7, 3.0); b = fbm(S, S, 1, 1, 2.4, 1)
    a = sample(a, y + wy * S * .5, x + wx * S * .5); b = sample(b, y + wx * S * .35, x + wy * S * .35)
    big = np.exp(-np.abs(a - .5) * 75) * (.35 + .65 * fbm(S, S, 1, 1, 2)); thin = np.exp(-np.abs(b - .5) * 130) * .6 * fbm(S, S, 1, 1, 2)
    cloud = (fbm(S, S, 1, 1, 1.8) - .5)
    t = np.clip((big * 1.25 + thin) * k, 0, 1)[..., None]
    return np.array(base) * (1 + cloud[..., None] * .1) * (1 - t) + np.array(vein) * t


def main():
    img, n = herringbone(); save('oak', img); save('oak_n', n)
    w, h = wood(1024, 512, WALNUT, 6, .3); save('walnut', w); save('walnut_n', normal(h, .5))
    save('marble', marble(1024, (240, 237, 231), (142, 132, 122)))
    # 트래버틴 큰 타일 2x2(한 장 1.2m), 줄눈 3mm
    S = 1024
    def slab():
        band = fbm(S, S, 1, 14, 1.3, 1); cl = fbm(S, S, 1, 2, 1.8)
        c = ramp(.5 + (band - .5) * 1.0 + (cl - .5) * .7, [(0, (196, 180, 158)), (.5, (221, 209, 191)), (1, (236, 227, 212))])
        pit = np.clip((fbm(S, S, 1, 5, .5, 50) - .72) * 7, 0, 1); return c * (1 - .2 * pit[..., None])
    A = [slab() for _ in range(4)]; t = np.zeros((S, S, 3)); H = S // 2
    for i, (y, x) in enumerate(((0, 0), (0, H), (H, 0), (H, H))): t[y:y + H, x:x + H] = A[i][:H, :H] * (.97 + .02 * i)
    hg = np.ones((S, S))
    for k in (0, H):
        for d, v in ((-1, .72), (0, .6), (1, .72)): t[(k + d) % S] *= v; t[:, (k + d) % S] *= v
        hg[k - 1 if k else S - 1:k + 2 if k else None] = 0; hg[:2] = 0; hg[:, k - 1 if k else S - 1:k + 2 if k else None] = 0; hg[:, :2] = 0
    save('stone', t); save('stone_n', normal(hg, .7))
    # 미장벽: 색은 재질에서 주고 아주 옅은 붓자국만
    p = fbm(512, 512, 1, 1.6, 1.3, 2); save('plaster_n', normal(p, 1.6))
    save('plaster', (np.ones((512, 512, 3)) * 246) * (.965 + .07 * fbm(512, 512, 1, 1.5, 1.5, 1))[..., None])
    # 부클레/리넨 짜임
    S = 512; y, x = np.mgrid[0:S, 0:S]; q = 2 * np.pi * 64 / S
    wv = np.abs(np.sin(x * q / 2 + (fbm(S, S) - .5) * 3)) * (((x // 8 + y // 8) % 2) == 0) + np.abs(np.sin(y * q / 2 + (fbm(S, S) - .5) * 3)) * (((x // 8 + y // 8) % 2) == 1)
    wv = wv * .7 + fbm(S, S, 1, 1, .4, 20) * .6
    save('fabric', np.ones((S, S, 3)) * (205 + 45 * wv)[..., None]); save('fabric_n', normal(wv, 1.4))
    # 가죽
    l = fbm(S, S, 1, 1, .7, 18); save('leather_n', normal(np.abs(l - .5) * 2, 2.2))
    # 러그: 낮은 결 + 테두리는 형상으로
    r = fbm(S, S, 1, 1, .5, 30) * .7 + fbm(S, S, 1, 1, 1.5) * .5
    save('rug', np.array((222, 212, 196)) * (.72 + .42 * r)[..., None]); save('rug_n', normal(r, 3.0))


if __name__ == '__main__':
    OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); main()
