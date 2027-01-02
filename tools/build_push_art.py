# 자동 등록 알림의 큰 그림 → assets/push-auto-card.jpg (1200×600 JPEG, 100KB 이하)와 안드로이드 팝업 카드의 같은 그림. 글자 없음(제목 · 본문은 알림이 따로 보여 줌).
# 저장소의 콕냥 스티커(stickers/premium/koknyang-*.svg)와 금화(gold-coin)를 그대로 확대해 그린다.
# 실행: NODE_PATH=$(npm root -g) python3 tools/build_push_art.py   (필요: node + playwright 크로미움)
import os, re, shutil, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'push-auto-card.jpg')
PAPER, CREAM, INK, BRASS, APRICOT, SAGE, BUTTER, CARD = '#F4F1EC', '#EAE6DF', '#1E1C18', '#B89A6A', '#E7A17A', '#93A98B', '#F7E9D2', '#FFFDF9'


def art(name, x, y, size, rot=0):
    s = open(os.path.join(ROOT, 'stickers', 'premium', name + '.svg'), encoding='utf-8').read()
    s = re.sub(r'<svg ', f'<svg x="{-size / 2}" y="{-size / 2}" width="{size}" height="{size}" ', s, count=1)
    return f'<g transform="translate({x} {y}) rotate({rot})">{s}</g>'


bars = ''.join(f'<rect x="{708 + i * 62}" y="{392 - h}" width="38" height="{h}" rx="8" fill="{c}"/>'
               for i, (h, c) in enumerate([(56, CREAM), (84, CREAM), (70, CREAM), (112, SAGE), (150, APRICOT)]))
rows = ''.join(f'<circle cx="724" cy="{y}" r="9" fill="{c}"/><rect x="746" y="{y - 6}" width="{w}" height="12" rx="6" fill="{CREAM}"/><rect x="{1006 - v}" y="{y - 6}" width="{v}" height="12" rx="6" fill="{INK}"/>'
               for y, w, v, c in [(446, 110, 76, SAGE), (484, 84, 58, APRICOT)])
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="600" viewBox="0 0 1200 600">
<rect width="1200" height="600" fill="{PAPER}"/>
<path d="M0 470C240 430 420 510 640 480S1030 420 1200 462V600H0z" fill="{INK}"/>
<path d="M0 470C240 430 420 510 640 480S1030 420 1200 462" fill="none" stroke="{BRASS}" stroke-width="5"/>
<circle cx="352" cy="270" r="206" fill="{BUTTER}"/>
<g transform="rotate(3 857 300)">
<rect x="664" y="112" width="386" height="420" rx="28" fill="{INK}" opacity=".10" transform="translate(8 12)"/>
<rect x="664" y="112" width="386" height="420" rx="28" fill="{CARD}" stroke="{INK}" stroke-width="5"/>
<rect x="708" y="158" width="150" height="16" rx="8" fill="{BRASS}"/><rect x="708" y="190" width="236" height="24" rx="12" fill="{INK}"/>
{bars}<path d="M700 396H1014" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>{rows}
<circle cx="1038" cy="126" r="46" fill="{SAGE}" stroke="{INK}" stroke-width="5"/><path d="M1017 127l15 15 28-31" fill="none" stroke="{CARD}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
</g>
{art('koknyang-love', 352, 288, 400, -3)}{art('gold-coin', 560, 440, 120, 10)}{art('gold-coin', 138, 424, 84, -12)}
</svg>'''
js = '''const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:600}});
await p.setContent('<style>*{margin:0}svg{display:block}</style>'+require('fs').readFileSync(0,'utf8'));await p.screenshot({path:process.argv[1],type:'jpeg',quality:88});await b.close()})()'''
os.makedirs(os.path.dirname(OUT), exist_ok=True)
subprocess.run(['node', '-e', js, OUT], input=svg, text=True, check=True)
size = os.path.getsize(OUT)
assert size <= 100 * 1024, size
print(OUT, size)
shutil.copyfile(OUT, os.path.join(ROOT, 'android-native', 'app', 'src', 'main', 'res', 'drawable-nodpi', 'auto_card_bg.jpg'))
