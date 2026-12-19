# 가게콕핏 프리미엄 스티커(v58) 만들기 — stickers/premium/*.svg 를 이 파일에서 다시 만든다.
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

out = os.path.join(os.path.dirname(__file__), '..', 'stickers', 'premium')
os.makedirs(out, exist_ok=True)
for name, body in STK.items():
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" fill="none" stroke="{E}" stroke-width="2.5" '
           f'stroke-linecap="round" stroke-linejoin="round">{body}</svg>\n')
    with open(os.path.join(out, name + '.svg'), 'w', encoding='utf-8') as f:
        f.write(svg)
    assert len(svg.encode()) <= 3072, (name, len(svg))
print(len(STK), 'stickers ->', os.path.normpath(out))
