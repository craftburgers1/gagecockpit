# 가게콕핏 프리미엄 스티커(v58 · v64.13 장사 공감 24종 추가) 만들기 — stickers/premium/*.svg 를 이 파일에서 다시 만든다.
# 모두 직접 그린 벡터(이모지·외부 그림 없음). 96×96, 투명 배경, 선 2.5px 에스프레소 + 살구·황동·버터 채움.
# 실행: python3 tools/make_premium_stickers.py
import os

E, A, B, U, S, P = '#1e1c18', '#e7a17a', '#b89a6a', '#f7e9d2', '#93a98b', '#f4f1ec'
PINK, MINT, LAV, GOLD, DEEP = '#f2c4bd', '#cfe3cf', '#ddd3ea', '#d9b36c', '#8c6d3f'
HEAD = f'''<path d="M38 46l-3-18 15 9m35 9l3-18-15 9" fill="{P}"/>
<path d="M33 60c0-17 12-28 29-28s29 11 29 28c0 15-13 24-29 24S33 75 33 60z" fill="{P}"/>
<path d="M34 50c18-7 38-7 56 0"/><path d="M27 64l12 1m-12 5l12-2m58-4l-12 1m12 5l-12-2"/>'''
GOG = f'<circle cx="51" cy="47" r="7.5" fill="{U}"/><circle cx="73" cy="47" r="7.5" fill="{U}"/><path d="M58.5 47h7"/>'
DOTS = f'<circle cx="53" cy="62" r="2" fill="{E}" stroke="none"/><circle cx="71" cy="62" r="2" fill="{E}" stroke="none"/>'
BLUSH = f'<ellipse cx="45" cy="68" rx="4" ry="2.4" fill="{A}" stroke="none" opacity=".7"/><ellipse cx="79" cy="68" rx="4" ry="2.4" fill="{A}" stroke="none" opacity=".7"/>'


def kok(face):  # 콕냥 머리(index.html 의 콕냥과 같은 선) + 표정, 96 칸에 맞게
    return f'<g transform="translate(48 52) scale(1.22) translate(-62 -58)" stroke-width="2.1">{HEAD}{face}</g>'


def heart(x, y, s, fill):
    return f'<path transform="translate({x} {y}) scale({s})" d="M0 3C-1.5-1-7-1-7 3.5 -7 7 0 10 0 12 0 10 7 7 7 3.5 7-1 1.5-1 0 3z" fill="{fill}" stroke-width="{2.1 / s:.2f}"/>'


def stamp(word, color, rot=-8, size=15):
    return (f'<g transform="rotate({rot} 48 48)" stroke="{color}"><rect x="10" y="28" width="76" height="40" rx="8"/>'
            f'<rect x="15" y="33" width="66" height="30" rx="5" stroke-width="1.5"/>'
            f'<text x="48" y="54" text-anchor="middle" font-family="Georgia,\'Times New Roman\',serif" font-size="{size}" font-weight="700" '
            f'letter-spacing="1" fill="{color}" stroke="none">{word}</text></g>')


STK = {
    # ── free: 새 스타일 맛보기(무료) ──
    'free-sprout': f'<path d="M48 80V50"/><path d="M48 54c-4-14-16-20-28-18 0 12 12 22 28 18z" fill="{S}"/><path d="M48 48c4-14 16-20 28-18 0 12-12 22-28 18z" fill="{S}"/><path d="M30 80h36" stroke="{B}"/><path d="M36 86h24" stroke="{B}"/>',
    'free-heart': f'<path d="M48 80C30 68 16 56 16 40c0-10 8-18 17-18 7 0 12 4 15 9 3-5 8-9 15-9 9 0 17 8 17 18 0 16-14 28-32 40z" fill="{A}"/><path d="M28 38c1-5 4-8 8-8" stroke="{P}"/>',
    'free-coffee': f'<path d="M20 40h46v14c0 14-10 24-23 24S20 68 20 54z" fill="{P}"/><path d="M66 46h4c6 0 9 4 9 8s-3 8-9 8h-5"/><path d="M14 82h64" stroke="{B}"/><path d="M34 32c-3-4 3-6 0-11m12 11c-3-4 3-6 0-11" stroke="{B}"/><path d="M30 54c6 6 20 6 26 0" stroke="{A}"/>',
    'free-checkribbon': f'<path d="M36 62l-8 26 12-6 6 10 6-22m10-8l8 26-12-6-6 10-6-22" fill="{A}"/><circle cx="48" cy="40" r="26" fill="{U}"/><circle cx="48" cy="40" r="19" stroke="{B}"/><path d="M38 40l7 7 13-14"/>',
    # ── 콕냥 파일럿 ──
    'koknyang-smile': kok(DOTS + GOG + f'<path d="M59 69q3 2.5 6 0"/>'),
    'koknyang-wink': kok(f'<circle cx="53" cy="62" r="2" fill="{E}" stroke="none"/><path d="M68 62q3-3 6 0"/>' + GOG + '<path d="M58 69q4 4 8 0"/>' + BLUSH),
    'koknyang-love': kok(heart(53, 58, .55, A) + heart(71, 58, .55, A) + GOG + '<path d="M58 69q4 4 8 0"/>' + BLUSH),
    'koknyang-sleepy': kok(f'<path d="M49 62q4 3 8 0m10 0q4 3 8 0"/><path d="M60 70h4"/>' + GOG) + f'<path d="M80 8h7l-7 7h7m-16 2h5l-5 5h5" stroke="{B}" stroke-width="2"/>',
    'koknyang-wow': kok(f'<circle cx="53" cy="61" r="2.6" fill="{E}" stroke="none"/><circle cx="71" cy="61" r="2.6" fill="{E}" stroke="none"/><ellipse cx="62" cy="71" rx="3" ry="3.6" fill="{A}"/>' + GOG) + f'<path d="M14 26l4 4m-6 6h5m70-14l-4 4m6 6h-5" stroke="{B}"/>',
    'koknyang-pilot': f'<g transform="translate(48 50) scale(.86) translate(-62 -66)" stroke-width="2.6"><path d="M84 98c14 4 24-4 20-14-2-5-7-6-10-3"/><path d="M42 80c-5 8-6 18 0 24h40c6-6 5-16 0-24" fill="{P}"/>{HEAD}{GOG}{DOTS}<path d="M59 69q3 2.5 6 0"/><path d="M43 82c12 6 26 6 38 0l-1 5c-12 5-24 5-36 0z" fill="{A}"/><path d="M76 84l10 9 3-11" fill="{A}"/></g>',
    'koknyang-compass': f'<circle cx="48" cy="48" r="32" fill="{U}"/><circle cx="48" cy="48" r="25" stroke="{B}"/><path d="M48 18v6m0 48v6M18 48h6m48 0h6" stroke="{B}"/><path d="M48 30l7 18h-14z" fill="{A}"/><path d="M48 66l-7-18h14z" fill="{P}"/><circle cx="48" cy="48" r="3" fill="{E}" stroke="none"/>',
    'koknyang-plane': f'<path d="M14 54l60-26c6-2 10 3 6 7L62 50l-4 22-8 2-2-18-14 6-2 9-6 1-2-12z" fill="{P}"/><path d="M58 38l-24-6-6 4 18 10" fill="{A}"/><path d="M12 72c10-2 18-6 26-12" stroke="{B}" stroke-dasharray="3 6"/>',
    'koknyang-star': f'<path d="M48 14l9.5 20.5 22.5 2.5-16.8 15.2 4.6 22.3L48 63.4 28.2 74.5l4.6-22.3L16 37l22.5-2.5z" fill="{U}"/><path d="M48 26l6 13 14 1.6" stroke="{B}"/><circle cx="76" cy="18" r="2" fill="{A}" stroke="none"/><circle cx="18" cy="76" r="2.5" fill="{A}" stroke="none"/>',
    'koknyang-coffee': f'<path d="M22 38h44v18c0 13-9 22-22 22S22 69 22 56z" fill="{U}"/><path d="M66 44h3c6 0 9 4 9 9s-3 9-9 9h-4"/><path d="M28 38l-2-6c6 2 10-2 18-2s12 4 18 2l-2 6" fill="{A}"/><path d="M38 52l2-4 3 4m10 0l3-4 2 4" stroke-width="2"/><path d="M44 60q2 2 4 0" stroke-width="2"/><path d="M16 84h60" stroke="{B}"/>',
    'koknyang-gauge': f'<path d="M14 64a34 34 0 0 1 68 0z" fill="{E}"/><path d="M22 62a26 26 0 0 1 52 0" stroke="{B}"/><path d="M24 50l5 3m-2-14l5 4m7-11l3 5m10-7v6m10-5l-3 5m12 1l-5 4m10 7l-5 3" stroke="{B}" stroke-width="2"/><path d="M48 62l16-16" stroke="{A}" stroke-width="3.5"/><circle cx="48" cy="62" r="4" fill="{A}" stroke="{P}" stroke-width="2"/><path d="M14 64h68" /><path d="M30 76h36" stroke="{B}"/>',
    'koknyang-wings': f'<path d="M40 44C30 36 18 36 8 38c6 4 10 6 20 8-6 2-12 2-16 2 6 4 14 6 24 4-4 3-8 4-12 5 8 3 18 2 26-4z" fill="{U}"/><path d="M56 44c10-8 22-8 32-6-6 4-10 6-20 8 6 2 12 2 16 2-6 4-14 6-24 4 4 3 8 4 12 5-8 3-18 2-26-4z" fill="{U}"/><circle cx="48" cy="48" r="10" fill="{A}"/><path d="M44 48l3 3 5-6" stroke="{P}"/>',
    # ── 파스텔 카페·디저트 ──
    'cafe-latte': f'<path d="M18 40h52c0 22-10 38-26 38S18 62 18 40z" fill="{P}"/><path d="M70 46c8 0 10 4 10 8s-4 9-12 9"/><ellipse cx="44" cy="40" rx="26" ry="6" fill="#c9a27a"/><path d="M44 46c-6-4-8-10 0-12 8 2 6 8 0 12zm0 0v-10" stroke="{P}" stroke-width="2"/><path d="M14 84h62" stroke="{B}"/>',
    'cafe-croissant': f'<path d="M10 58c4-14 16-24 38-24s34 10 38 24c-6 4-12 4-16 0-6 6-14 8-22 8s-16-2-22-8c-4 4-10 4-16 0z" fill="#f0c98e"/><path d="M28 40l6 20m14-26v28m14-26l-6 24" stroke="{B}"/>',
    'cafe-cake': f'<path d="M16 50l48-20 16 20z" fill="{P}"/><path d="M16 50h64v24H16z" fill="{U}"/><path d="M16 62h64" stroke="{PINK}" stroke-width="5"/><path d="M16 50h64v24H16z"/><circle cx="62" cy="26" r="7" fill="#e86b62"/><path d="M62 19c0-4 3-6 6-6" />',
    'cafe-macaron': f'<path d="M18 40c0-12 14-18 30-18s30 6 30 18z" fill="{PINK}"/><path d="M16 44h64" stroke="{P}" stroke-width="6"/><path d="M16 41h64v6H16z" fill="{P}"/><path d="M18 50h60c0 12-14 18-30 18s-30-6-30-18z" fill="{PINK}"/><path d="M20 72c6 4 16 6 28 6s22-2 28-6" stroke="{B}" opacity=".7"/>',
    'cafe-cherry': f'<path d="M36 58c4-16 10-30 26-40m-2 0c2 14 4 26 12 34"/><path d="M62 18c8-6 16-4 20 0-6 6-14 6-20 0z" fill="{S}"/><circle cx="34" cy="66" r="14" fill="#e86b62"/><circle cx="70" cy="62" r="13" fill="#e86b62"/><path d="M28 60c1-3 3-5 6-5m30 1c1-3 3-4 5-4" stroke="{P}"/>',
    'cafe-flower': f'<g fill="{PINK}"><circle cx="48" cy="28" r="12"/><circle cx="67" cy="42" r="12"/><circle cx="60" cy="64" r="12"/><circle cx="36" cy="64" r="12"/><circle cx="29" cy="42" r="12"/></g><circle cx="48" cy="48" r="9" fill="{U}"/><path d="M48 80v12" stroke="{S}"/>',
    'cafe-donut': f'<circle cx="48" cy="50" r="30" fill="#f0c98e"/><path d="M22 44c2-14 14-22 26-22s24 8 26 22c-4 6-8 2-12 6-4-4-8 2-14-2-6 4-10-2-14 2-4-4-8 0-12-6z" fill="{PINK}"/><circle cx="48" cy="48" r="8" fill="{P}"/><path d="M34 32l3 2m14-6l-1 4m14 2l-3 2m-36 10l3 1" stroke="{S}" stroke-width="2"/>',
    'cafe-icecream': f'<path d="M30 50l18 38 18-38z" fill="#f0c98e"/><path d="M36 58l20 12m-16 6l12-14" stroke="{B}" stroke-width="2"/><circle cx="40" cy="40" r="13" fill="{MINT}"/><circle cx="58" cy="38" r="13" fill="{PINK}"/><circle cx="49" cy="24" r="11" fill="{U}"/>',
    'cafe-strawberry': f'<path d="M48 84C28 74 18 56 22 42c3-10 14-12 26-8 12-4 23-2 26 8 4 14-6 32-26 42z" fill="#e86b62"/><path d="M34 32c4-6 9-6 14-2 5-4 10-4 14 2-4 4-9 4-14 2-5 2-10 2-14-2z" fill="{S}"/><path d="M48 30v-10"/><g fill="{U}" stroke="none"><circle cx="38" cy="50" r="1.8"/><circle cx="56" cy="48" r="1.8"/><circle cx="46" cy="62" r="1.8"/><circle cx="60" cy="62" r="1.8"/><circle cx="36" cy="64" r="1.8"/></g>',
    'cafe-cookie': f'<path d="M48 16c18 0 32 14 32 32S66 80 48 80 16 66 16 48c0-6 2-11 4-15 4 3 10 2 12-2 3-4 2-9-1-12 5-2 11-3 17-3z" fill="#f0c98e"/><g fill="#6b4a32" stroke="none"><circle cx="40" cy="40" r="3.4"/><circle cx="58" cy="34" r="3"/><circle cx="62" cy="54" r="3.6"/><circle cx="42" cy="62" r="3"/><circle cx="30" cy="50" r="2.6"/></g>',
    'cafe-pudding': f'<path d="M26 72l6-38h32l6 38z" fill="#f2d48f"/><path d="M32 34c2-8 8-10 16-10s14 2 16 10c-6 4-10 0-16 4-6-4-10 0-16-4z" fill="#8c5a36"/><path d="M14 74h68c0 6-8 8-34 8s-34-2-34-8z" fill="{P}"/><circle cx="56" cy="20" r="5" fill="#e86b62"/>',
    'cafe-teapot': f'<path d="M24 50c0-14 10-22 24-22s24 8 24 22c0 14-10 24-24 24S24 64 24 50z" fill="{LAV}"/><path d="M72 46c6-4 14-10 16-18-6 0-10 6-14 12m-50 2c-8-4-12 6-6 12 3 3 6 4 6 4"/><path d="M38 28c0-4 4-6 10-6s10 2 10 6" fill="{P}"/><circle cx="48" cy="18" r="3" fill="{B}"/><path d="M24 54c14 4 34 4 48 0" stroke="{P}" stroke-width="3"/><path d="M30 80h36" stroke="{B}"/>',
    # ── 골드 스탬프·럭셔리 ──
    'gold-seal': f'<path d="M48 10l7 6 9-2 3 9 9 3-2 9 6 7-6 7 2 9-9 3-3 9-9-2-7 6-7-6-9 2-3-9-9-3 2-9-6-7 6-7-2-9 9-3 3-9 9 2z" fill="{GOLD}" stroke="{DEEP}"/><circle cx="48" cy="48" r="20" stroke="{DEEP}" fill="{U}"/><text x="48" y="55" text-anchor="middle" font-family="Georgia,serif" font-size="20" font-weight="700" fill="{DEEP}" stroke="none">콕</text>',
    'gold-soldout': stamp('SOLD OUT', '#c0583a', -10, 12),
    'gold-open': stamp('OPEN', '#5f7d55', -6, 19),
    'gold-off': stamp('% OFF', DEEP, 8, 18),
    'gold-ribbon': f'<path d="M40 56L28 88l10-4 6 8 8-30m4-6l12 32-10-4-6 8-8-30" fill="{A}"/><path d="M48 46c-10-14-30-18-30-6s20 10 30 6zm0 0c10-14 30-18 30-6s-20 10-30 6z" fill="{A}"/><circle cx="48" cy="46" r="7" fill="{GOLD}"/>',
    'gold-crown': f'<path d="M16 66L12 30l20 16 16-26 16 26 20-16-4 36z" fill="{GOLD}" stroke="{DEEP}"/><path d="M16 66h64v10H16z" fill="{GOLD}" stroke="{DEEP}"/><circle cx="48" cy="54" r="5" fill="{A}" stroke="{DEEP}"/><circle cx="12" cy="30" r="3" fill="{U}" stroke="{DEEP}"/><circle cx="48" cy="20" r="3" fill="{U}" stroke="{DEEP}"/><circle cx="84" cy="30" r="3" fill="{U}" stroke="{DEEP}"/>',
    'gold-wax': f'<path d="M48 14c10 0 14 6 22 8 8 4 8 12 10 20 2 10-4 14-6 22-4 8-12 8-20 12-8 2-14-2-22-4-8-4-10-12-12-20-2-10 2-16 6-24 6-8 12-14 22-14z" fill="#a8413a" stroke="#6e2a25"/><circle cx="48" cy="48" r="18" stroke="#e8a59b" stroke-width="2"/><path d="M48 36l3.5 7.5 8 1-6 5.5 1.6 8L48 54l-7 4 1.6-8-6-5.5 8-1z" fill="#e8a59b" stroke="none"/>',
    'gold-medal': f'<path d="M34 12l14 26 14-26m-38 0h20l10 18m14-18H52" stroke="{DEEP}" fill="{A}"/><circle cx="48" cy="60" r="24" fill="{GOLD}" stroke="{DEEP}"/><circle cx="48" cy="60" r="16" stroke="{DEEP}" stroke-width="1.8"/><path d="M48 50l3 7h7l-6 4 2 7-6-4-6 4 2-7-6-4h7z" fill="{U}" stroke="{DEEP}" stroke-width="1.5"/>',
    'gold-gem': f'<path d="M26 22h44l16 20-38 40-38-40z" fill="#cfe0e8" stroke="{DEEP}"/><path d="M10 42h76M26 22l10 20 12-20 12 20 10-20M36 42l12 40 12-40" stroke="{DEEP}" stroke-width="1.8"/><path d="M74 12l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="{GOLD}" stroke="none"/>',
    'gold-laurel': f'<path d="M48 84C24 76 14 56 20 30m28 54c24-8 34-28 28-54" stroke="{DEEP}"/><g fill="{GOLD}" stroke="{DEEP}" stroke-width="1.8"><path d="M20 34c-6-4-6-10-2-14 4 4 4 10 2 14z"/><path d="M18 48c-8-2-10-8-8-12 6 2 8 8 8 12z"/><path d="M22 62c-8 0-12-4-12-10 6 0 10 4 12 10z"/><path d="M30 74c-8 2-12-2-14-6 6-2 10 0 14 6z"/><path d="M76 34c6-4 6-10 2-14-4 4-4 10-2 14z"/><path d="M78 48c8-2 10-8 8-12-6 2-8 8-8 12z"/><path d="M74 62c8 0 12-4 12-10-6 0-10 4-12 10z"/><path d="M66 74c8 2 12-2 14-6-6-2-10 0-14 6z"/></g><path d="M48 36l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="{U}" stroke="{DEEP}"/>',
    'gold-best': stamp('BEST', DEEP, -4, 20),
    'gold-coin': f'<ellipse cx="50" cy="54" rx="30" ry="30" fill="{DEEP}" stroke="{DEEP}"/><circle cx="46" cy="48" r="30" fill="{GOLD}" stroke="{DEEP}"/><circle cx="46" cy="48" r="22" stroke="{DEEP}" stroke-width="1.8"/><text x="46" y="57" text-anchor="middle" font-family="Georgia,serif" font-size="26" font-weight="700" fill="{DEEP}" stroke="none">₩</text><path d="M28 34c3-4 7-6 11-7" stroke="{U}"/>',
}

# ── 장사 공감(v64.13, 무료) — 장사하는 하루의 속마음 24종. 얼굴형은 서로 다르게, 16px 에서도 읽히게 굵고 단순하게 ──
R, SK, WT = '#e86b62', '#f6dcc4', '#f0c98e'  # 기존 체리 빨강 · 살결 · 쿠키 빵색


def spark(x, y, s, fill=GOLD):  # 네 갈래 반짝이
    return f'<path d="M{x} {y - s}Q{x + s * .22:g} {y - s * .22:g} {x + s} {y}Q{x + s * .22:g} {y + s * .22:g} {x} {y + s}Q{x - s * .22:g} {y + s * .22:g} {x - s} {y}Q{x - s * .22:g} {y - s * .22:g} {x} {y - s}z" fill="{fill}" stroke-width="2"/>'


def limb(d, fill, w=6):  # 테두리 있는 굵은 팔다리
    return f'<path d="{d}" stroke-width="{w + 5}"/><path d="{d}" stroke="{fill}" stroke-width="{w}"/>'


def hair(cx, cy, r, fill=DEEP):
    return f'<path d="M{cx - r} {cy - 1}a{r} {r} 0 0 1 {2 * r} 0c{-r * .5:g} {-r * .45:g} {-r * 1.4:g} {-r * .5:g} {-2 * r} 0z" fill="{fill}"/>'


def star(cx, cy, r, fill=GOLD):
    import math
    pts = ' '.join(f'{cx + (r if i % 2 == 0 else r * .45) * math.sin(math.pi * i / 5):.1f} {cy - (r if i % 2 == 0 else r * .45) * math.cos(math.pi * i / 5):.1f}' for i in range(10))
    return f'<path d="M{pts}z" fill="{fill}"/>'


def drop(x, y, s=1, fill=LAV):
    return f'<path transform="translate({x} {y}) scale({s})" d="M0-7C-3-2-5 1-5 3.5a5 5 0 0 0 10 0C5 1 3-2 0-7z" fill="{fill}" stroke-width="{2.2 / s:.2f}"/>'


def dot(x, y, r=2.3):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{E}" stroke="none"/>'


def blush(x1, x2, y):
    return f'<g fill="{A}" stroke="none" opacity=".75"><ellipse cx="{x1}" cy="{y}" rx="4" ry="2.4"/><ellipse cx="{x2}" cy="{y}" rx="4" ry="2.4"/></g>'


FEEL = {
    'zombie': f'<path d="M14 58c0-15 11-26 27-26s27 11 27 26v8c0 12-12 20-27 20S14 78 14 66z" fill="{MINT}"/><path d="M24 56h11m12 0h11"/><path d="M25 56c1 4 9 4 10 0m13 0c1 4 9 4 10 0" fill="{P}"/>{dot(30, 58, 1.8)}{dot(53, 58, 1.8)}<path d="M30 72c3-3 5 2 8 0s5-3 8 0 4 2 6 0"/><path d="M22 46l8-3"/>'
              f'<path d="M62 32c0-11 6-18 13-18s13 7 13 18v8l-4-3-3 3-3-3-3 3-3-3-3 3-3-3z" fill="{P}"/>{dot(71, 27, 1.8)}{dot(79, 27, 1.8)}<path d="M73 33q2 2 4 0"/><path d="M60 40c-3 3-6 2-8 5" stroke="{B}" stroke-dasharray="1 5"/>',
    'runaway': f'<circle cx="32" cy="56" r="22" fill="{P}"/><circle cx="25" cy="51" r="3.5"/><circle cx="39" cy="51" r="3.5"/><ellipse cx="32" cy="64" rx="3" ry="4"/><path d="M14 40l-4-3" stroke="{B}"/>'
               f'<path d="M60 42c0-8 5-14 11-14s11 6 11 14-5 12-11 12-11-4-11-12z" fill="{LAV}"/>{dot(67, 40, 1.8)}{dot(75, 40, 1.8)}<path d="M66 54l-5 9h-4m19-9l4 8h4"/><path d="M81 38l4-7"/>{heart(86, 20, .9, R)}<path d="M54 32h-6m6 9h-10m8 9h-5" stroke="{B}"/>',
    'melting': f'<path d="M12 82c0-5 16-8 36-8s36 3 36 8-16 7-36 7-36-2-36-7z" fill="{PINK}"/><rect x="44" y="58" width="8" height="24" rx="3" fill="{WT}"/>'
               f'<path d="M30 62V42c0-10 8-16 18-16s18 6 18 16v20c0 4-5 4-5 0 0 6-6 6-6 0 0 3-4 3-4 0 0 5-6 5-6 0 0 3-4 3-4 0 0 4-5 4-5 0 0 6-6 6-6 0z" fill="{PINK}"/><path d="M37 45q3 3 6 0m10 0q3 3 6 0"/><ellipse cx="48" cy="54" rx="2.6" ry="3.2" fill="{A}"/>{drop(25, 46, .8)}'
               f'<circle cx="80" cy="16" r="7" fill="{GOLD}"/><path d="M80 4v-1m10 13h1m-4-9l1-1m-21 2l-1-1m14 19l1 1" stroke="{GOLD}" stroke-width="3"/>',
    'boiling': f'<path d="M16 60c0-14 14-22 32-22s32 8 32 22-14 26-32 26-32-12-32-26z" fill="{A}"/><path d="M30 60l4-4 4 4m20 0l4-4 4 4"/><path d="M38 70q10 8 20 0" fill="{P}"/>'
               f'<g transform="rotate(-9 48 36)"><path d="M20 40c4-8 14-12 28-12s24 4 28 12z" fill="{B}"/><rect x="43" y="22" width="10" height="6" rx="2" fill="{DEEP}"/></g><path d="M12 38l-4-2m80 0l-4 2" stroke="{B}"/>'
               f'<path d="M14 24c-4 0-4-6 0-6 0-5 7-5 7 0 4 0 4 6 0 6z" fill="{P}"/><path d="M76 16c-4 0-4-6 0-6 0-5 7-5 7 0 4 0 4 6 0 6z" fill="{P}"/><circle cx="30" cy="12" r="3" fill="{P}"/><path d="M68 52l4 4m0-4l-4 4" stroke="{R}" stroke-width="3"/>',
    'superman': f'<path d="M42 46C30 54 20 66 12 84c10-3 20-2 28 2l8-32z" fill="{A}"/>{limb("M41 72l-4 14m16-14l4 14", SK, 6)}<path d="M38 46h22l3 28H35z" fill="{MINT}"/>'
                f'{limb("M40 52l-6 9 5 5", SK, 6)}{limb("M58 50l10-16", SK, 6)}<circle cx="70" cy="28" r="6.5" fill="{SK}"/><circle cx="49" cy="32" r="13" fill="{SK}"/>{hair(49, 30, 13)}{dot(44, 34, 2)}{dot(54, 34, 2)}<path d="M44 40q5 4 10 0"/>'
                f'{spark(84, 12, 7)}{spark(18, 20, 6)}<path d="M74 46l8 2m-10 8l8 4" stroke="{B}"/>',
    'firepos': f'<path d="M14 62h56l4 22H10z" fill="{P}"/><g fill="{E}" stroke="none"><circle cx="26" cy="72" r="2"/><circle cx="36" cy="72" r="2"/><circle cx="46" cy="72" r="2"/><circle cx="56" cy="72" r="2"/></g><rect x="22" y="38" width="40" height="24" rx="4" fill="{MINT}"/><path d="M30 48h12m-12 6h20" stroke="{B}"/>'
               f'<path d="M42 34c-9-5-7-16 0-22 1 6 6 7 6 0 9 6 10 16 4 22z" fill="{A}"/><path d="M46 34c-3-3-2-7 1-10 2 4 5 5 3 10z" fill="{GOLD}"/>'
               f'<path d="M68 58l14-34 8 3-14 34z" fill="{P}"/><path d="M76 38l6 2m-9 6l6 2" stroke="{B}"/>{spark(16, 26, 5, R)}',
    'moneypile': f'<rect x="16" y="42" width="46" height="24" rx="4" fill="{MINT}" transform="rotate(-8 39 54)"/><rect x="12" y="54" width="48" height="26" rx="4" fill="{MINT}"/><circle cx="36" cy="67" r="6" fill="{P}"/><rect x="22" y="52" width="7" height="30" rx="2" fill="{GOLD}"/>'
                 f'<path d="M62 66v14c0 3 5 6 12 6s12-3 12-6V66" fill="{GOLD}"/><ellipse cx="74" cy="66" rx="12" ry="5" fill="{GOLD}"/><path d="M62 73c0 3 5 6 12 6s12-3 12-6" stroke="{DEEP}"/>'
                 f'<path d="M68 48V26h-8l12-14 12 14h-8v22z" fill="{A}"/>{spark(22, 24, 7)}{spark(48, 14, 4)}',
    'goal': f'<circle cx="40" cy="54" r="30" fill="{P}"/><circle cx="40" cy="54" r="21" fill="{A}"/><circle cx="40" cy="54" r="12" fill="{P}"/><circle cx="40" cy="54" r="4.5" fill="{E}" stroke="none"/>'
            f'{limb("M42 52L72 22", B, 3)}<path d="M72 22l2-12 5 5 5 5-12 2z" fill="{GOLD}"/><path d="M80 88V62"/><path d="M80 62l11 5-11 5z" fill="{R}"/>{spark(14, 16, 6)}',
    'soldout': f'<ellipse cx="40" cy="58" rx="28" ry="6" fill="{U}"/><path d="M12 58h56c0 16-12 26-28 26S12 74 12 58z" fill="{P}"/><path d="M12 58c0 3 12 6 28 6s28-3 28-6"/>'
               f'{limb("M50 50l22-18", P, 4)}<ellipse cx="76" cy="28" rx="7" ry="5" fill="{P}" transform="rotate(-40 76 28)"/>'
               f'<g transform="rotate(160 30 26)"><path d="M18 18h24v16H18z" fill="{WT}"/><path d="M18 18l-4-6h24l4 6" fill="{WT}"/></g><g fill="{E}" stroke="none"><circle cx="48" cy="20" r="1.8"/><circle cx="54" cy="26" r="1.6"/></g>{drop(86, 52, 1)}{drop(8, 40, .8)}',
    'delivery': f'<path d="M8 46h14m-18 12h16m-12 12h12" stroke="{B}"/><rect x="26" y="54" width="38" height="30" rx="3" fill="{WT}"/><path d="M45 54v12" stroke="{DEEP}"/><rect x="32" y="28" width="28" height="26" rx="3" fill="{WT}"/><path d="M46 28v10" stroke="{DEEP}"/>'
                f'<path d="M64 52h22l2 32H62z" fill="{P}"/><path d="M69 52c0-9 12-9 12 0"/>{heart(75, 62, .8, R)}{spark(80, 22, 6)}',
    'savior': f'<ellipse cx="48" cy="12" rx="13" ry="4.5" stroke-width="7"/><ellipse cx="48" cy="12" rx="13" ry="4.5" stroke="{GOLD}" stroke-width="3.5"/><path d="M20 88c0-16 12-26 28-26s28 10 28 26z" fill="{MINT}"/><path d="M38 66h20v22H38z" fill="{P}"/><path d="M43 76h10" stroke="{B}"/>'
              f'<circle cx="48" cy="38" r="15" fill="{SK}"/>{hair(48, 36, 15)}<path d="M40 41l3-3 3 3m4 0l3-3 3 3"/><path d="M43 47q5 4 10 0"/>{blush(39, 57, 46)}'
              f'<path d="M72 70c-4 0-6-2-6-6v-4c0-3 2-5 5-5h2l1-7c0-3 5-3 5 0l-1 7h2c3 0 4 3 3 5l-2 6c-1 3-3 4-6 4z" fill="{SK}"/>{spark(16, 20, 6)}{spark(84, 30, 5)}',
    'punk': f'<rect x="14" y="18" width="32" height="54" rx="7" fill="{P}"/><rect x="19" y="26" width="22" height="34" rx="3" fill="{LAV}"/><path d="M24 36l12 12m0-12L24 48" stroke="{R}" stroke-width="4"/><path d="M8 26l-4-3m4 14H3m5 12l-4 3m48-30l4-3m-4 14h5" stroke="{B}"/>'
            f'<path d="M70 8v8"/><path d="M62 30c0-12 16-12 16 0"/><path d="M60 30h20l-2 10 6 4v40H56V44l6-4z" fill="{A}"/><rect x="63" y="58" width="14" height="10" rx="2" fill="{P}"/>{drop(52, 16, 1)}{drop(88, 66, .8)}',
    'clean': f'{limb("M16 10l24 44", DEEP, 4)}<path d="M30 52l18-8 12 24-14 12z" fill="{GOLD}"/><path d="M40 52l8 20m-14-14l8 18" stroke="{DEEP}"/>'
             f'<path d="M54 54h30l-4 32H58z" fill="{MINT}"/><ellipse cx="69" cy="54" rx="15" ry="4" fill="{P}"/><circle cx="62" cy="44" r="6" fill="{P}"/><circle cx="74" cy="40" r="8" fill="{P}"/><circle cx="84" cy="48" r="4" fill="{P}"/>{spark(14, 74, 7)}{spark(86, 18, 5)}',
    'tax': f'<path d="M34 8h22v46l-4-3-3.5 3-3.5-3-3.5 3-3.5-3-4 3z" fill="{P}"/><path d="M40 18h10m-10 8h10m-10 8h6" stroke="{B}"/>'
           f'<rect x="8" y="40" width="30" height="46" rx="5" fill="{P}"/><rect x="13" y="46" width="20" height="10" rx="2" fill="{MINT}"/><g fill="{E}" stroke="none"><circle cx="16" cy="64" r="2.2"/><circle cx="23" cy="64" r="2.2"/><circle cx="30" cy="64" r="2.2"/><circle cx="16" cy="72" r="2.2"/><circle cx="23" cy="72" r="2.2"/><circle cx="30" cy="72" r="2.2"/><circle cx="16" cy="80" r="2.2"/><circle cx="23" cy="80" r="2.2"/></g>'
           f'<circle cx="66" cy="64" r="20" fill="{SK}"/><circle cx="58" cy="60" r="6" fill="{P}"/><circle cx="74" cy="60" r="6" fill="{P}"/><path d="M64 60h4"/>{dot(58, 61, 1.8)}{dot(74, 61, 1.8)}<path d="M58 75c3-3 5 2 8 0s5-3 8 0"/>{drop(86, 44, 1)}',
    'rain': f'<path d="M12 48c0-18 16-30 36-30s36 12 36 30c-3-4-9-4-12 0-3-4-9-4-12 0-3-4-9-4-12 0-3-4-9-4-12 0-3-4-9-4-12 0-3-4-9-4-12 0z" fill="{P}"/><path d="M48 18c-6 6-10 18-12 30 3-4 9-4 12 0 3-4 9-4 12 0-2-12-6-24-12-30zM48 18c-14 4-24 16-24 30 3-4 9-4 12 0-2-12 2-22 12-30z" fill="{A}"/>'
            f'{limb("M48 48v30c0 6-9 6-9 0", B, 3)}<path d="M18 86c0-3 9-5 22-5s22 2 22 5-9 4-22 4-22-1-22-4z" fill="{LAV}"/>{drop(10, 64, 1)}{drop(84, 62, 1)}{drop(70, 82, .8)}{drop(26, 70, .8)}',
    'rest': f'<ellipse cx="26" cy="60" rx="18" ry="10" fill="{P}"/><circle cx="32" cy="50" r="13" fill="{SK}"/><path d="M25 50q3 3 6 0m5 0q3 3 6 0"/>'
            f'<path d="M30 64c12-6 30-8 56-4v26H10V72c4-6 12-8 20-8z" fill="{LAV}"/><g fill="{P}" stroke="none"><circle cx="50" cy="74" r="2.6"/><circle cx="64" cy="70" r="2.6"/><circle cx="76" cy="78" r="2.6"/></g>'
            f'<path d="M48 24h10l-10 10h10" stroke="{B}" stroke-width="3"/><path d="M62 12h7l-7 7h7" stroke="{B}" stroke-width="2.6"/><path d="M82 8a12 12 0 1 0 8 20a10 10 0 1 1-8-20z" fill="{GOLD}"/>',
    'regular': f'<path d="M18 88c0-14 10-24 24-24s24 10 24 24z" fill="{PINK}"/>{limb("M60 72l12-26", SK, 6)}<circle cx="73" cy="42" r="6.5" fill="{SK}"/><path d="M82 32l4-3m-2 12h5" stroke="{B}"/>'
               f'<circle cx="42" cy="44" r="15" fill="{SK}"/>{hair(42, 42, 15, B)}{dot(37, 47, 2)}{dot(48, 47, 2)}<path d="M37 53q5 4 10 0"/>{blush(32, 53, 51)}{heart(14, 12, 1.1, R)}'
               f'<path d="M68 8a9 9 0 1 1-9 9"/><path d="M55 13l4 4 4-5"/>{spark(14, 66, 5)}',
    'stars': star(14, 52, 9) + star(30, 30, 10) + star(48, 20, 11) + star(66, 30, 10) + star(82, 52, 9) + heart(48, 56, 2.1, R) + spark(84, 14, 4) + spark(12, 14, 4),
    'solo': f'{limb("M40 66L22 44", SK, 5)}{limb("M56 66l18-22", SK, 5)}{limb("M38 74l-18 4", SK, 5)}{limb("M58 74l18 4", SK, 5)}<path d="M30 88c0-14 8-26 18-26s18 12 18 26z" fill="{A}"/>'
            f'<circle cx="48" cy="44" r="13" fill="{SK}"/>{hair(48, 42, 13)}{dot(43, 47, 2)}{dot(53, 47, 2)}<path d="M45 53h6"/>'
            f'<path d="M22 44l-6-8" stroke-width="4"/><ellipse cx="13" cy="31" rx="9" ry="6" fill="{DEEP}"/><rect x="70" y="24" width="14" height="22" rx="3" fill="{P}"/><path d="M88 26l4-3" stroke="{B}"/>'
            f'<path d="M8 76h14l2 14H6z" fill="{P}"/><path d="M11 76c0-6 8-6 8 0"/><path d="M76 74h12v12c0 3-2 4-6 4s-6-1-6-4z" fill="{MINT}"/>{drop(70, 14, .8)}',
    'quiet': f'<path d="M14 26h68l-5 12H19z" fill="{P}"/><path d="M28 26l-2 12m16-12v12m14-12l2 12m12-12l4 12" stroke="{A}" stroke-width="4"/><path d="M14 26h68l-5 12H19z"/><rect x="18" y="38" width="60" height="42" rx="3" fill="{U}"/><path d="M48 38v42M18 56h60" stroke="{B}"/>'
             f'<circle cx="33" cy="72" r="9" fill="{SK}"/>{dot(30, 72, 1.6)}{dot(36, 72, 1.6)}<path d="M30 77q3-2 6 0"/><path d="M8 86h80"/>'
             f'<path d="M78 80c-8 0-10-8-6-12 6-2 10 4 6 12z" fill="{GOLD}"/><path d="M60 72h-6m8 6h-8" stroke="{B}"/>',
    'closed': f'<rect x="12" y="24" width="64" height="12" rx="3" fill="{B}"/><rect x="16" y="36" width="56" height="48" fill="{P}"/><path d="M16 46h56m-56 10h56m-56 10h56m-56 10h56" stroke="{B}" stroke-width="2"/><rect x="16" y="36" width="56" height="48"/>'
              f'<path d="M30 54l4-4 4 4m12 0l4-4 4 4"/><path d="M38 62q6 5 12 0"/><path d="M40 72c0-6 8-6 8 0" stroke-width="3"/><rect x="37" y="72" width="14" height="11" rx="2" fill="{GOLD}"/>'
              f'<path d="M80 6a10 10 0 1 0 9 16a8 8 0 1 1-9-16z" fill="{GOLD}"/>{spark(86, 40, 5)}{spark(10, 12, 4)}',
    'coffee': f'<path d="M18 42h48v22c0 12-10 20-24 20S18 76 18 64z" fill="{MINT}"/><path d="M66 48h4c6 0 9 4 9 8s-3 8-9 8h-5"/><path d="M12 88h62" stroke="{B}"/><path d="M29 58q3 3 6 0m14 0q3 3 6 0"/><path d="M38 66q4 3 8 0"/>{blush(28, 56, 64)}'
              f'<path d="M36 34c-3-4 3-6 0-10m12 10c-3-4 3-6 0-10" stroke="{B}"/>{heart(42, 6, 1.1, A)}',
    'group': f'<path d="M4 88c0-12 8-20 20-20s20 8 20 20z" fill="{LAV}"/><path d="M52 88c0-12 8-20 20-20s20 8 20 20z" fill="{MINT}"/><circle cx="24" cy="54" r="11" fill="{SK}"/><circle cx="72" cy="54" r="11" fill="{SK}"/>{hair(24, 52, 11, B)}{hair(72, 52, 11)}'
             f'<path d="M26 88c0-14 10-24 22-24s22 10 22 24z" fill="{A}"/><circle cx="48" cy="48" r="13" fill="{SK}"/>{hair(48, 46, 13)}'
             f'{dot(21, 56, 1.7)}{dot(27, 56, 1.7)}{dot(69, 56, 1.7)}{dot(75, 56, 1.7)}{dot(43, 51, 1.9)}{dot(53, 51, 1.9)}<path d="M44 56q4 3 8 0"/>'
             f'<g transform="rotate(10 78 18)"><rect x="68" y="4" width="20" height="26" rx="2" fill="{P}"/><path d="M72 12h12m-12 6h12m-12 6h7" stroke="{B}"/></g><g stroke="none"><rect x="16" y="20" width="6" height="4" fill="{R}" transform="rotate(30 19 22)"/><rect x="34" y="12" width="6" height="4" fill="{GOLD}"/><rect x="50" y="22" width="6" height="4" fill="{A}" transform="rotate(-25 53 24)"/><circle cx="10" cy="36" r="2.5" fill="{GOLD}"/></g>',
    'feast': f'<path d="M8 86h80"/><rect x="14" y="62" width="14" height="24" rx="2" fill="{MINT}"/><rect x="34" y="46" width="14" height="40" rx="2" fill="{A}"/><rect x="54" y="28" width="14" height="58" rx="2" fill="{GOLD}"/>'
             f'<circle cx="80" cy="70" r="9" fill="{GOLD}"/><circle cx="80" cy="70" r="4.5" stroke="{DEEP}" stroke-width="2"/>'
             f'<path d="M22 22v-10m0 20v10M12 32h-8m28 0h-10m-17-7l4 4m-4 10l4-4m22-10l-4 4" stroke="{R}" stroke-width="3"/><circle cx="22" cy="32" r="4" fill="{GOLD}"/>{spark(82, 22, 7)}',
}
for k, v in FEEL.items():
    STK['feel-' + k] = v

out = os.path.join(os.path.dirname(__file__), '..', 'stickers', 'premium')
os.makedirs(out, exist_ok=True)
for name, body in STK.items():
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" fill="none" stroke="{E}" stroke-width="2.5" '
           f'stroke-linecap="round" stroke-linejoin="round">{body}</svg>\n')
    with open(os.path.join(out, name + '.svg'), 'w', encoding='utf-8') as f:
        f.write(svg)
    assert len(svg.encode()) <= 3072, (name, len(svg))
print(len(STK), 'stickers ->', os.path.normpath(out))
