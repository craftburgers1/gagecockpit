// v64.25 히어로 3D 무대의 정지 이미지(landing/hero-*.webp)를 실제 3D 장면에서 찍는다. 실행: node tools/hero-poster.js [Pretendard 웹폰트 폴더(CDN 이 막힌 곳에서만)] (Playwright · python3 Pillow 필요)
const { chromium } = require('playwright'), { execFileSync } = require('child_process');
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.css': 'text/css' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, new URL(q.url, 'http://x').pathname); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => server.listen(0, r)); const base = `http://localhost:${server.address().port}/index.html`, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hero-'));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all([['', 390, 1400], ['-wide', 1440, 1000]].map(async ([suffix, width, height]) => {
    const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: 2 }); p.on('pageerror', e => console.log('ERR', e.stack));
    if (process.argv[2]) await p.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ path: path.join(process.argv[2], r.request().url().split('/static/')[1]), headers: { 'access-control-allow-origin': '*' } }));
    await p.addInitScript(() => { // 시간을 손으로 흘린다 · 소프트웨어 그래픽도 허용
      let cb = null, now = 1000; window.requestAnimationFrame = f => { cb = f; return 1; }; window.cancelAnimationFrame = () => {};
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }); Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
      const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, a) { return o.call(this, t, a && { ...a, failIfMajorPerformanceCaveat: false }); };
      const gp = WebGL2RenderingContext.prototype.getParameter; WebGL2RenderingContext.prototype.getParameter = function (k) { return k === 37446 ? 'GPU' : gp.call(this, k); };
      let skip = false; for (const k of ['drawElements', 'drawArrays']) { const d = WebGL2RenderingContext.prototype[k]; WebGL2RenderingContext.prototype[k] = function (...a) { if (!skip) d.apply(this, a); }; }
      window.__go = s => { const end = now + s * 1000; skip = true; while (now < end - 17) { now += 16; cb(now); } skip = false; now = end + 40; cb(now); };
    });
    await p.goto(base); await p.waitForSelector('#kok3d.on', { timeout: 60000 });
    await p.addStyleTag({ content: '.k3-copy,.k3-foot{visibility:hidden!important}.k3-copy *,.k3-foot *{visibility:hidden!important}.k3::after{display:none}.k3{border-radius:0!important}*{transition:none!important}' });
    for (const [name, i] of [['before', 0], ['after', 1]]) {
      if (i) await p.evaluate(() => document.querySelectorAll('.k3-toggle button')[1].click());
      await p.evaluate(s => window.__go(s), i ? 9 : 2); await p.waitForTimeout(1500);
      const f = path.join(tmp, name + suffix + '.png'); await p.locator('#kok3d').screenshot({ path: f, timeout: 60000 });
      execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=80,method=6)', f, path.join(ROOT, 'landing', `hero-${name}${suffix}.webp`)]);
    }
  }));
  await b.close(); server.close();
})();
