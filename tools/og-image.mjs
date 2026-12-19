// 링크 미리보기(og:image) 생성기 → icons/og-koknyang.png (1200×630)
// 마스코트는 icons/kok-icon.svg(앱 아이콘과 같은 콕냥) 원본을 그대로 벡터로 확대해 그린다(배경 rect 만 뺌).
// 글꼴: 제목 Noto Serif KR(Google Fonts, 쓰는 글자만 받는 text= 서브셋) · 나머지 Pretendard(jsDelivr) — 렌더 때 받아 쓴다.
//
// 실행(저장소 폴더에서, Node 18+):
//   npx -y -p playwright -c "playwright install chromium && node tools/og-image.mjs"
//   (Playwright·Chromium 이 이미 있으면 그냥 node tools/og-image.mjs)
// 그림이 바뀌면 파일 이름(URL)도 바꿔야 메신저 미리보기 캐시가 새 그림을 띄운다 — index·2d·3d.html 의 og:image·twitter:image 같이.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, delimiter } from 'node:path';

// playwright 찾기: 저장소 → NODE_PATH(전역) → npx -p 가 PATH 에 넣은 node_modules/.bin 의 옆
function loadPlaywright() {
  const bases = [import.meta.url, ...(process.env.PATH || '').split(delimiter).filter((p) => /node_modules[\\/]\.bin$/.test(p)).map((p) => join(p, 'x.js'))];
  for (const b of bases) { try { return createRequire(b)('playwright'); } catch {} }
  throw new Error('playwright 를 찾지 못했어요 — 위 사용법의 npx 명령으로 실행하세요');
}
const { chromium } = loadPlaywright();

const ICONS = fileURLToPath(new URL('../icons/', import.meta.url));
const OUT = ICONS + 'og-koknyang.png';
const W = 1200, H = 630, SAFE = 80;
const PAPER = '#F7F3EC', ESPRESSO = '#1F1916', BRASS = '#9A7B4F', BUTTER = '#F2E6D3', MUTED = '#7A7368';
const TITLE = '가게콕핏', SUB = '스마트 가계부', LINE = '완전자동 딸깍 가계부 · 근태앱';

const kok = readFileSync(ICONS + 'kok-icon.svg', 'utf8').replace(/<rect[^>]*\/>/, '');
// 콕냥 아이콘(512 viewBox)을 620px 로 — 머리 중심이 x≈450 에 오게(정사각 가운데 크롭 285~915 안에 얼굴 전체)
const K = 620, KL = 157, KT = 5;

const html = `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@500&text=${encodeURIComponent(TITLE)}&display=block">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard-dynamic-subset.css">
<style>
  html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:${PAPER}}
  .disc{position:absolute;left:${450 - 228}px;top:${315 - 228}px;width:456px;height:456px;border-radius:50%;background:${BUTTER}}
  #kok{position:absolute;left:${KL}px;top:${KT}px;width:${K}px;height:${K}px}
  #txt{position:absolute;left:720px;top:50%;transform:translateY(-50%);color:${ESPRESSO};font-family:'Pretendard Variable','Pretendard',sans-serif}
  h1{margin:0;font-family:'Noto Serif KR',serif;font-weight:500;font-size:100px;line-height:1.1;letter-spacing:-3px}
  .rule{width:56px;height:3px;background:${BRASS};margin:30px 0 26px;border-radius:2px}
  .sub{font-size:40px;font-weight:600;letter-spacing:-.5px}
  .line{margin-top:16px;font-size:25px;font-weight:500;color:${MUTED};letter-spacing:-.3px;white-space:nowrap}
</style>
<div class="disc"></div>
<div id="kok">${kok.replace('<svg ', '<svg style="width:100%;height:100%;display:block" ')}</div>
<div id="txt"><h1>${TITLE}</h1><div class="rule"></div><div class="sub">${SUB}</div><div class="line">${LINE}</div></div>`;

const proxy = process.env.HTTPS_PROXY || process.env.https_proxy; // 프록시 뒤(사내망·CI)에서도 글꼴을 받게
const browser = await chromium.launch(proxy ? { proxy: { server: proxy } } : {});
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: 'networkidle' });
const m = await page.evaluate(async ([t, s, l]) => {
  await document.fonts.ready;
  await Promise.all([document.fonts.load(`500 100px "Noto Serif KR"`, t), document.fonts.load(`600 40px "Pretendard Variable"`, s + l)]);
  const r = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
  return { serif: document.fonts.check(`500 100px "Noto Serif KR"`, t), sans: document.fonts.check(`600 40px "Pretendard Variable"`, s),
    head: r(document.querySelector('#kok path[d^="M33 60"]')), txt: r(document.getElementById('txt')),
    line: r(document.querySelector('.line')) };
}, [TITLE, SUB, LINE]);
const png = await page.screenshot({ type: 'png' });
await browser.close();

// 자체 점검: 글꼴 실제 적용 · 정사각 가운데 크롭(285~915)에 콕냥 얼굴 전체 · 글자 안전 영역 · 크기 1200×630 · 1MB 이하
const fail = [];
if (!m.serif || !m.sans) fail.push(`글꼴 못 받음 serif=${m.serif} sans=${m.sans}`);
const c0 = (W - H) / 2, c1 = c0 + H;
if (m.head.l < c0 || m.head.r > c1) fail.push(`정사각 크롭에서 얼굴 잘림 ${JSON.stringify(m.head)}`);
for (const [k, b] of [['얼굴', m.head], ['글자', m.txt], ['마지막 줄', m.line]])
  if (b.l < SAFE || b.t < SAFE || b.r > W - SAFE || b.b > H - SAFE) fail.push(`${k} 안전 영역 밖 ${JSON.stringify(b)}`);
const pw = png.readUInt32BE(16), ph = png.readUInt32BE(20);
if (pw !== W || ph !== H) fail.push(`크기 ${pw}×${ph}`);
if (png.length > 1024 * 1024) fail.push(`용량 ${png.length}B > 1MB`);
if (fail.length) { console.error('실패:\n- ' + fail.join('\n- ')); process.exit(1); }
writeFileSync(OUT, png);
console.log(`icons/og-koknyang.png ${pw}×${ph} · ${(png.length / 1024).toFixed(1)}KB · 얼굴 x ${m.head.l.toFixed(0)}~${m.head.r.toFixed(0)} · 글자 x ${m.txt.l.toFixed(0)}~${m.txt.r.toFixed(0)} y ${m.txt.t.toFixed(0)}~${m.txt.b.toFixed(0)}`);
