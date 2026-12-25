// v64.25 히어로 3D 무대 확인(Playwright). 실행: node tools/hero-check.js [스크린샷 폴더] [Pretendard 웹폰트 폴더]. 실패가 하나라도 있으면 exit 1.
// 글자·버튼 겹침과 잘림(7폭 × 전/후) · 3D 켜짐과 전환 · 주소에 # 없음 · 버튼 링크 · 정지 이미지로 돌아가는 경우(WebGL 없음·움직임 줄이기·데이터 절약·파일 실패·그래픽 끊김) · 초대·용돈기입장·피클·TWA
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), [, , SHOTS, FONT] = process.argv;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.css': 'text/css' };
const server = http.createServer((q, r) => { const u = new URL(q.url, 'http://x').pathname.replace('/gagecockpit/', '/'), f = path.join(ROOT, u === '/' ? 'index.html' : u); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let bad = 0; const ok = (n, p, i) => { if (!p) bad++; console.log((p ? 'PASS ' : 'FAIL ') + n + (i ? '  — ' + i : '')); };

(async () => {
  await new Promise(r => server.listen(0, r)); const BASE = `http://localhost:${server.address().port}/gagecockpit/`;
  const gl = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  async function open(o = {}, url = '') {
    const c = await gl.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, deviceScaleFactor: o.dpr || 1, reducedMotion: o.reduce ? 'reduce' : 'no-preference', serviceWorkers: 'block', userAgent: o.ua });
    await c.route(/^https?:\/\/(?!localhost)/, r => { const u = r.request().url(); if (FONT && /pretendard/.test(u)) return r.fulfill({ path: path.join(FONT, u.split('/static/')[1]), headers: { 'access-control-allow-origin': '*' } }); return SHOTS && /fonts\.g/.test(u) ? r.continue() : r.fulfill({ body: '' }); });
    await c.addInitScript(o => {
      try { localStorage.setItem('soloInstallTipSeen', '1'); } catch (e) {}
      const g = HTMLCanvasElement.prototype.getContext; // 이 점검 환경은 소프트웨어 그래픽이라, 3D 를 볼 때만 「느린 그래픽 거르기」를 끈다
      HTMLCanvasElement.prototype.getContext = function (t, a) { if (o.nogl && /webgl/.test(t)) return null; return g.call(this, t, o.gl && a ? { ...a, failIfMajorPerformanceCaveat: false } : a); };
      if (o.save) Object.defineProperty(navigator, 'connection', { get: () => ({ saveData: true }) });
      if (o.gl) { const gp = WebGL2RenderingContext.prototype.getParameter; WebGL2RenderingContext.prototype.getParameter = function (k) { return k === 37446 ? 'GPU' : gp.call(this, k); };
        let cb = null, now = 1000, skip = false; window.requestAnimationFrame = f => { cb = f; return 1; }; window.cancelAnimationFrame = () => {}; // 시간을 손으로 흘린다
        for (const k of ['drawElements', 'drawArrays']) { const d = WebGL2RenderingContext.prototype[k]; WebGL2RenderingContext.prototype[k] = function (...a) { if (!skip) d.apply(this, a); }; }
        window.__go = s => { const end = now + s * 1000; skip = true; while (now < end - 17) { now += 16; cb(now); } skip = false; now = end + 40; cb(now); }; }
      if (o.twa) Object.defineProperty(Document.prototype, 'referrer', { get: () => 'android-app://com.craftburgers.gagecockpit/' });
    }, o);
    const p = await c.newPage(), err = [], req = []; p.on('pageerror', e => err.push(e.message)); p.on('console', m => m.type() === 'error' && err.push(m.text())); p.on('request', r => req.push(r.url()));
    if (o.break) await p.route('**/landing/hero3d.js', r => r.fulfill({ contentType: 'text/javascript', body: '' }));
    await p.goto(BASE + url, { waitUntil: 'load' }); return { c, p, err, req, click: i => p.locator('.k3-toggle button').nth(i).click(), three: () => req.some(u => /three-r160/.test(u)) };
  }
  const settle = p => p.waitForFunction(() => document.getElementById('kok3d').getAnimations({ subtree: true }).every(a => a.animationName), null, { polling: 100, timeout: 20000 }).catch(() => {});
  const state = async p => { await settle(p); return look(p); };
  const look = p => p.evaluate(() => { const k = document.getElementById('kok3d'), v = s => { const e = k.querySelector(s); return e.checkVisibility({ visibilityProperty: true, opacityProperty: true }); };
    return { cls: k.className, t0: v('.k3-t0 h2'), t1: v('.k3-t1 h2'), h: k.querySelector('.k3-t1 h2').textContent, go: v('.k3-go a'), canvas: v('canvas'), hash: location.hash, img: [...k.querySelectorAll('img')].map(i => i.complete && i.naturalWidth > 0), after: getComputedStyle(k.querySelector('.k3-p1')).opacity }; });
  const boxes = p => p.evaluate(() => { // 글자가 무대 밖으로 나가거나 서로 겹치는지
    const K = document.getElementById('kok3d').getBoundingClientRect(), r = [...document.querySelectorAll('#kok3d h2 b,#kok3d p:not(.k3-sr) span,.k3-toggle,.k3-hint,.k3-go a,.k3-go small')].filter(e => e.checkVisibility({ visibilityProperty: true })).map(e => [e.textContent.trim().slice(0, 9), e.getBoundingClientRect(), e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline']), out = [];
    r.forEach(([n, a, s], i) => { if (s || a.left < K.left + 4 || a.right > K.right - 4 || a.top < K.top || a.bottom > K.bottom) out.push('잘림 ' + n); r.slice(i + 1).forEach(([m, b]) => { if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) out.push('겹침 ' + n + '|' + m); }); });
    const lines = [...document.querySelectorAll('.k3-t1 h2 b')].map(b => { const g = document.createRange(); g.selectNodeContents(b); return Math.round(b.getBoundingClientRect().height / parseFloat(getComputedStyle(b).lineHeight)); });
    if (lines.join() !== '1,1') out.push('제목 줄수 ' + lines); if (document.documentElement.scrollWidth > innerWidth) out.push('가로 넘침'); return out; });

  try {
    // 1) 폭마다 글자·버튼 (3D 없이)
    await Promise.all([[320, 640], [360, 740], [390, 844], [768, 1024], [1000, 800], [1440, 900], [1920, 1080]].map(async ([w, h]) => {
      const t = await open({ w, h, nogl: true, dpr: 1 }), a = await boxes(t.p); await t.click(1); await t.p.waitForTimeout(1200); const b = await boxes(t.p), s = await state(t.p);
      ok(`${w}px 글자·버튼 겹침/잘림 0 (전·후)`, !a.length && !b.length, [...a, ...b].join(' / '));
      if (w >= 1000) { const v = await t.p.evaluate(() => { scrollTo(0, 0); const R = s => document.querySelector(s).getBoundingClientRect(); return [R('.hero-actions .btn-primary').bottom, R('.k3-toggle').bottom, innerHeight]; }); ok(`${w}px 첫 화면에 주 버튼과 [사용 전/후]가 함께`, v[0] <= v[2] && v[1] <= v[2], v.map(Math.round).join()); }
      ok(`${w}px WebGL 없음 → 정지 이미지·새 제목·버튼 · 3D 파일 안 받음 · 콘솔 에러 0`, s.t1 && !s.t0 && s.go && !s.canvas && s.after === '1' && s.img.every(Boolean) && s.h === '이제 AI가 자동으로 해줍니다' && !t.three() && !t.err.length, JSON.stringify([s, t.err]));
      await t.c.close();
    }));
    // 2) 3D 켜짐: 전 → 후 → 전, 연타, 주소, 콘솔
    await Promise.all([[390, 844], [360, 740], [1440, 900], [1920, 1080]].map(async ([w, h]) => {
      const t = await open({ w, h, gl: true, dpr: SHOTS && w < 1900 ? 2 : 1 }), shot = async n => { if (SHOTS) { await t.p.waitForTimeout(1000); await (w < 1000 ? t.p.locator('#kok3d') : t.p).screenshot({ path: path.join(SHOTS, `${w}-${n}.png`), timeout: 60000 }); } };
      const first = await t.p.evaluate(() => document.querySelector('.hero-actions .btn-primary').checkVisibility());
      if (w < 1000) await t.p.locator('#kok3d').scrollIntoViewIfNeeded();
      await t.p.waitForSelector('#kok3d.on', { timeout: 45000 }); const on = await state(t.p); await t.p.evaluate(() => __go(1)); await shot('0전');
      await t.click(1); await t.p.evaluate(() => __go(1.5)); await shot('1중간'); const mid = await state(t.p); await t.p.evaluate(() => __go(7.5)); await t.p.waitForTimeout(1300); const s = await state(t.p), box = await boxes(t.p); await shot('2후');
      ok(`${w}px 3D 켜짐 → [사용 후] 끝까지`, first && on.canvas && on.t0 && !/lit/.test(mid.cls) && s.t1 && s.go && /lit/.test(s.cls) && !box.length, JSON.stringify([s.cls, box]));
      await t.click(0); await t.p.evaluate(() => __go(5)); await t.p.waitForTimeout(1200); const z = await state(t.p); await shot('3다시전');
      for (const i of [1, 0, 1, 0, 1]) { await t.click(i); await t.p.evaluate(() => __go(.3)); } await t.p.evaluate(() => __go(9)); await t.p.waitForTimeout(1000); const e = await state(t.p);
      ok(`${w}px [사용 전] 되돌리기 · 연타 뒤 정상 · 주소에 # 없음 · 콘솔 에러 0`, z.t0 && !z.t1 && !z.go && !/lit/.test(z.cls) && e.t1 && e.go && e.hash === '' && !t.err.length, JSON.stringify([z.cls, e.cls, t.err]));
      if (w === 390) { await t.p.evaluate(() => document.querySelector('#kok3d canvas').dispatchEvent(new Event('webglcontextlost'))); const q = await state(t.p); ok('3D 도중 그래픽이 끊기면 정지 이미지로', !q.canvas && q.t1 && q.go, q.cls); }
      await t.c.close();
    }));
    // 3) 3D 준비 전에 눌러도 끝 장면으로 이어짐
    { const t = await open({ gl: true }); await t.click(1); await t.p.waitForSelector('#kok3d.on', { timeout: 45000 }); await t.p.evaluate(() => __go(.2)); await t.p.waitForTimeout(1000); const s = await state(t.p); if (SHOTS) await t.p.locator('#kok3d').screenshot({ path: path.join(SHOTS, 'early.png') }); ok('3D 준비 전 [사용 후] → 준비되면 사용 후 장면', s.canvas && s.t1 && s.go && !t.err.length, s.cls + t.err); await t.c.close(); }
    // 4) 정지 이미지로 두는 경우
    for (const [n, o] of [['움직임 줄이기', { gl: true, reduce: true }], ['데이터 절약', { gl: true, save: true }], ['느린(소프트웨어) 그래픽', {}]]) { const t = await open(o); await t.p.locator('#kok3d').scrollIntoViewIfNeeded(); await t.p.waitForTimeout(800); await t.click(1); await t.p.waitForTimeout(900); const s = await state(t.p); ok(`${n} → 정지 이미지 · 3D 파일 안 받음`, !t.three() && s.t1 && s.go && !s.canvas && !t.err.length, s.cls); await t.c.close(); }
    { const t = await open({ gl: true, break: true }); await t.p.locator('#kok3d').scrollIntoViewIfNeeded(); await t.p.waitForTimeout(1500); await t.click(1); await t.p.waitForTimeout(900); const s = await state(t.p); ok('3D 파일이 비었거나 깨짐 → 정지 이미지', s.t1 && s.go && !s.canvas && !t.err.length, s.cls); await t.c.close(); }
    // 5) 기존 동선
    { const t = await open({ nogl: true }, '?ref=KOK-AB23&start=1'), a = await t.p.evaluate(() => [localStorage.getItem('soloPendingRef'), getComputedStyle(document.getElementById('v6234Ref')).display, location.search]); await t.click(1); await t.p.waitForTimeout(900);
      const h = await t.p.evaluate(() => [document.querySelector('.k3-go a').getAttribute('href'), document.querySelector('.hero-actions .btn-primary').getAttribute('href')]); await t.p.click('.k3-go a'); await t.p.waitForTimeout(1200);
      ok('초대 링크 저장 · 띠 표시 → [가게콕핏 열어보기] → app.html · 코드 유지', a.join() === 'KOK-AB23,flex,?ref=KOK-AB23&start=1' && h[0] === h[1] && /\/app\.html\?mode=pro/.test(t.p.url()) && await t.p.evaluate(() => localStorage.getItem('soloPendingRef')) === 'KOK-AB23', t.p.url()); await t.c.close(); }
    { const t = await open({ gl: true }, '?mode=pocket'); await t.p.waitForTimeout(1000); ok('?mode=pocket → 용돈기입장 인트로만 · 3D·이미지 안 받음', await t.p.evaluate(() => !document.getElementById('kok3d').checkVisibility() && document.getElementById('pocketIntro').checkVisibility()) && !t.three() && !t.err.length, t.err.join()); await t.c.close(); }
    { const t = await open({ nogl: true }, '?by=pickle'); await t.p.waitForTimeout(800); ok('?by=pickle → app.html', /\/app\.html\?by=pickle/.test(t.p.url()), t.p.url()); await t.c.close(); }
    { const t = await open({ nogl: true }, '#key=val'); await t.p.waitForTimeout(800); ok('#key=val → app.html', /\/app\.html.*#key=val/.test(t.p.url()), t.p.url()); await t.c.close(); }
    { const t = await open({ nogl: true, twa: true, ua: 'Mozilla/5.0 (Linux; Android 13; SM-A145N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36' }); await t.click(1); await t.p.waitForTimeout(900); const s = await state(t.p); await t.p.click('.k3-go a'); await t.p.waitForTimeout(1000);
      ok('Play 앱(TWA·WebView) → 정지 이미지 · 전환 · 버튼 → app.html · soloTwa 유지', s.t1 && s.go && /app\.html\?mode=pro/.test(t.p.url()) && await t.p.evaluate(() => sessionStorage.getItem('soloTwa')) === '1', t.p.url()); await t.c.close(); }
  } catch (e) { ok('점검 중단', false, e.stack); }
  await gl.close(); server.close(); console.log(bad ? `실패 ${bad}건` : '모두 통과'); process.exit(bad ? 1 : 0);
})();
