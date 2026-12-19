// 가게콕핏 앱 아이콘(콕냥) 생성기 — node tools/make-icons.mjs
// 원본: 2d.html·index.html 의 <symbol id="kok" viewBox="0 0 120 112">. 형태는 그대로, 작은 크기에서 보이게 선만 굵게.
// 렌더는 Playwright Chromium(SVG → PNG). 결과: icons/*.png, icons/kok-icon.svg, icons/preview/*, icons/alt/*
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'); // 전역 설치(NODE_PATH)도 찾게 require 로

const DIR = fileURLToPath(new URL('../icons/', import.meta.url));
const PAPER = '#f4f1ec', INK = '#1e1c18';
// 콕냥 외곽(선 두께 포함 전)의 최소 외접원: 중심·반지름(원본 좌표). 아래 selfCheck 가 실제 픽셀로 다시 잰다
const CX = 65.5, CY = 66, R = 49;

// sw: 선 굵기(원본 1.5), dot: 눈 반지름(원본 2)
const kok = ({ sw, dot, ink, face, lens = "#f7e9d2" }) => `
  <g fill="none" stroke="${ink}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M84 98c14 4 24-4 20-14-2-5-7-6-10-3"/>
    <path d="M42 80c-5 8-6 18 0 24h40c6-6 5-16 0-24"/>
    <path d="M50 104v-6m24 6v-6"/>
    <path d="M33 60c0-17 12-28 29-28s29 11 29 28c0 15-13 24-29 24S33 75 33 60z" fill="${face}"/>
    <path d="M38 46l-3-18 15 9m35 9l3-18-15 9"/>
    <path d="M34 50c18-7 38-7 56 0"/>
    <circle cx="51" cy="47" r="7.5" fill="${lens}"/>
    <circle cx="73" cy="47" r="7.5" fill="${lens}"/>
    <path d="M58.5 47h7"/>
    <path d="M59 69q3 2.5 6 0"/>
    <path d="M27 64l12 1m-12 5l12-2m58-4l-12 1m12 5l-12-2"/>
    <path d="M43 82c12 6 26 6 38 0"/>
    <path d="M76 84l10 9 3-11"/>
  </g>
  <circle cx="53" cy="62" r="${dot}" fill="${ink}"/>
  <circle cx="71" cy="62" r="${dot}" fill="${ink}"/>
  <path d="M43 82c12 6 26 6 38 0l-1 5c-12 5-24 5-36 0z" fill="#e7a17a" opacity=".85"/>`;

// fit: 캔버스 대비 외접원 지름 비율(any 0.8 = 마스크 안전영역, maskable 은 그 70%)
function svg({ size = 512, fit = 0.8, sw = 4.2, dot = 3.4, bg = PAPER, ink = INK, face = PAPER, lens }) {
  const s = (size * fit) / (2 * (R + sw / 2));
  const t = `translate(${size / 2} ${size / 2}) scale(${+s.toFixed(5)}) translate(${-CX} ${-CY})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
    (bg ? `<rect width="${size}" height="${size}" fill="${bg}"/>` : '') +
    `<g transform="${t}">${kok({ sw, dot, ink, face, lens })}</g></svg>`;
}

const ANY = { fit: 0.8 }, MASK = { fit: 0.56 }, MARK = { fit: 1, bg: null, sw: 5, dot: 4 };
const SMALL = { fit: 0.94, sw: 5, dot: 4 }; // 탭 아이콘: 마스크가 없으니 크게, 선 더 굵게
const OUT = [
  ['icon-512.png', svg({ ...ANY, size: 512 })],
  ['icon-192.png', svg({ ...ANY, size: 192 })],
  ['icon-maskable-512.png', svg({ ...MASK, size: 512 })],
  ['icon-maskable-192.png', svg({ ...MASK, size: 192 })],
  ['apple-touch-icon-180.png', svg({ ...ANY, size: 180 })],
  ['favicon-32.png', svg({ ...SMALL, size: 32 })],
  ['mark-64.png', svg({ ...MARK, size: 64 })],
  ['alt/icon-512-espresso.png', svg({ ...ANY, size: 512, bg: INK, ink: PAPER, face: INK, lens: "#b89a6a" })],
  // 미리보기: 런처·헤더에서 실제로 보일 크기
  ['preview/any-512.png', svg({ ...ANY, size: 512 })],
  ['preview/any-192.png', svg({ ...ANY, size: 192 })],
  ['preview/any-48.png', svg({ ...ANY, size: 48 })],
  ['preview/maskable-48.png', svg({ ...MASK, size: 48 })],
  ['preview/mark-30.png', svg({ ...MARK, size: 30 })],
];

mkdirSync(DIR + 'preview', { recursive: true });
mkdirSync(DIR + 'alt', { recursive: true });
writeFileSync(DIR + 'kok-icon.svg', svg({ ...ANY, size: 512 }) + '\n');

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, src] of OUT) {
  const size = +src.match(/width="(\d+)"/)[1];
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block}</style>${src}`);
  writeFileSync(DIR + name, await page.screenshot({ omitBackground: true }));
}

// 자체 점검: 512 any·maskable 에서 배경이 아닌 픽셀이 모두 지름 80%(·56%) 원 안에 있는가
async function maxRadius(src) {
  await page.setViewportSize({ width: 512, height: 512 });
  await page.setContent(`<style>html,body{margin:0}</style><canvas id=c width=512 height=512></canvas>`);
  return page.evaluate(async (s) => {
    const img = new Image(); img.src = 'data:image/svg+xml,' + encodeURIComponent(s); await img.decode();
    const x = document.getElementById('c').getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, 512, 512).data; let m = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (Math.abs(d[i] - 0xf4) + Math.abs(d[i + 1] - 0xf1) + Math.abs(d[i + 2] - 0xec) < 24) continue;
      const p = i / 4, dx = (p % 512) + 0.5 - 256, dy = Math.floor(p / 512) + 0.5 - 256;
      m = Math.max(m, Math.hypot(dx, dy));
    }
    return m;
  }, src);
}
const rAny = await maxRadius(svg({ ...ANY })), rMask = await maxRadius(svg({ ...MASK }));
console.log(`외곽 반지름 any ${rAny.toFixed(1)}/204.8 · maskable ${rMask.toFixed(1)}/143.4`);
await browser.close();
if (rAny > 204.8 || rMask > 143.4) { console.error('안전영역 밖으로 나감 — CX·CY·R 조정'); process.exit(1); }
