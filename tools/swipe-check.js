// v62.11 옆으로 넘기기 확인(Playwright · 실제 터치 이벤트). 실행: 저장소 폴더에서 python3 -m http.server 8765 를 켠 뒤 node tools/swipe-check.js
// 출력: follow(손가락 대비 화면 이동) · commitLeft/Right(놓은 뒤 프레임별 [ms, 뷰, 복제층 x, 실제 화면 x, 투명도]) · 3D(d3*) · errors
const { chromium } = require('playwright');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, locale: 'ko-KR' });
  const out = {}, errs = [];
  await ctx.addInitScript(() => { try { localStorage.setItem('soloTourDoneV1', '1'); } catch (e) {} document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '#loginModal{display:none!important}'; document.head.appendChild(st); }); });
  async function page(url) {
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(url + ' pageerror ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) errs.push(url + ' console ' + m.text()); });
    await p.goto('http://localhost:8765/' + url, { waitUntil: 'load' }); await p.waitForTimeout(2500);
    const cdp = await ctx.newCDPSession(p);
    const T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y, id: 1 }] });
    // 손가락 끌기: from → to, steps 번, 한 번에 stepMs
    async function drag(x0, y0, x1, y1, steps, stepMs, end = 'touchEnd') { await T('touchStart', x0, y0); for (let i = 1; i <= steps; i++) { await sleep(stepMs); await T('touchMove', x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps); } await sleep(stepMs); await T(end, x1, y1); }
    return { p, T, drag };
  }
  const sampler = `window.__f = []; (function loop() { const m = document.querySelector('main'), c = document.querySelector('main[aria-hidden="true"]'); const cs = getComputedStyle(m);
     window.__f.push({ t: Math.round(performance.now()), v: m.dataset.v30View, mt: cs.transform, mo: cs.opacity, ct: c ? getComputedStyle(c).transform : null }); if (window.__f.length < 400) requestAnimationFrame(loop); })();`;
  const tx = s => { if (!s || s === 'none') return 0; const m = s.match(/matrix(3d)?\(([^)]+)\)/); if (!m) return NaN; const a = m[2].split(',').map(Number); return Math.round(m[1] ? a[12] : a[4]); };

  // ---------- 2D ----------
  const { p, T, drag } = await page('2d.html');
  await p.evaluate(() => { const d = document.getElementById('v44Dash'); d.dataset.v30Part = 'home'; }); // no-op guard
  // ① 드래그 중 1:1
  await T('touchStart', 300, 450); const pts = [290, 270, 240, 200, 160];
  const follow = [];
  for (const x of pts) { await T('touchMove', x, 452); await sleep(40); follow.push({ finger: x - 300, main: tx(await p.evaluate(() => getComputedStyle(document.querySelector('main')).transform)) }); }
  out.follow = follow;
  // ② 임계 넘김(손 떼면 이어서 미끄러짐 → 전체 메뉴)
  await p.evaluate(sampler); await T('touchEnd', 160, 452); await sleep(700);
  let f = await p.evaluate(() => window.__f);
  out.commitLeft = { frames: f.filter(x => x.ct || x.mt !== 'none' || x.mo !== '1').slice(0, 40).map(x => [x.t - f[0].t, x.v, tx(x.ct), tx(x.mt), x.mo]), endView: f[f.length - 1].v, cloneLeft: await p.evaluate(() => !!document.querySelector('main[aria-hidden="true"]')), mainStyle: await p.evaluate(() => document.querySelector('main').getAttribute('style')), htmlClip: await p.evaluate(() => document.documentElement.classList.contains('v6211clip')) };
  await p.screenshot({ path: 'after-left.png' });
  // ③ 전체 메뉴(cal)에서 조금만(60px 천천히) 오른쪽 → 제자리
  await p.evaluate(sampler); await drag(150, 500, 210, 502, 10, 30); await sleep(500);
  f = await p.evaluate(() => window.__f); out.shortRight = { view: f[f.length - 1].v, maxT: Math.max(...f.map(x => tx(x.mt))), endT: tx(f[f.length - 1].mt), mainStyle: await p.evaluate(() => document.querySelector('main').getAttribute('style')) };
  // 오른쪽 크게 → 첫 화면(pop, history.back → popstate 비동기)
  await T('touchStart', 100, 500); for (let i = 1; i <= 8; i++) { await sleep(25); await T('touchMove', 100 + 180 * i / 8, 502); } await sleep(25); await p.evaluate(sampler); await T('touchEnd'); await sleep(800);
  f = await p.evaluate(() => window.__f);
  out.commitRight = { frames: f.filter(x => x.ct || x.mt !== 'none' || x.mo !== '1').slice(0, 40).map(x => [x.t - f[0].t, x.v, tx(x.ct), tx(x.mt), x.mo]), endView: f[f.length - 1].v, clone: await p.evaluate(() => !!document.querySelector('main[aria-hidden="true"]')) };
  // 튕기기(짧고 빠르게 50px / 50ms) → 전체 메뉴
  await T('touchStart', 300, 450); for (const x of [288, 270, 250, 230]) { await sleep(4); await T('touchMove', x, 451); } await sleep(4); await T('touchEnd'); await sleep(700); out.flick = await p.evaluate(() => document.querySelector('main').dataset.v30View);
  await p.evaluate(() => document.querySelector('#v30Bar [data-v30-go="home"]').click()); await sleep(900); out.backBtn = await p.evaluate(() => document.querySelector('main').dataset.v30View);
  // 갈 곳 없는 쪽(첫 화면에서 오른쪽) → 저항 0.35배, 제자리
  await T('touchStart', 100, 450); for (const x of [110, 140, 180, 200]) { await T('touchMove', x, 451); await sleep(40); }
  out.rubber = { finger: 100, main: tx(await p.evaluate(() => getComputedStyle(document.querySelector('main')).transform)) }; await T('touchEnd', 200, 451); await sleep(500);
  out.rubber.view = await p.evaluate(() => document.querySelector('main').dataset.v30View); out.rubber.endT = tx(await p.evaluate(() => getComputedStyle(document.querySelector('main')).transform));
  // ④ 세로 스크롤: 첫 화면을 길게(테스트용 칸) 만든 뒤 세로로 끌기
  await p.evaluate(() => { const d = document.createElement('div'); d.id = 'tallTest'; d.dataset.v30Part = 'home'; d.style.height = '2000px'; document.querySelector('main').appendChild(d); window.scrollTo(0, 0); });
  await p.evaluate(sampler); await drag(200, 700, 205, 300, 12, 16); await sleep(600);
  f = await p.evaluate(() => window.__f);
  out.vertical = { scrollY: await p.evaluate(() => window.scrollY), anyTransform: f.some(x => x.mt !== 'none'), view: f[f.length - 1].v };
  // touchcancel 도중 → 제자리
  await p.evaluate(() => { document.getElementById('tallTest').remove(); window.scrollTo(0, 0); });
  await T('touchStart', 300, 450); for (const x of [280, 240, 200]) { await T('touchMove', x, 451); await sleep(30); } await T('touchCancel'); await sleep(400);
  out.cancel = { view: await p.evaluate(() => document.querySelector('main').dataset.v30View), t: tx(await p.evaluate(() => getComputedStyle(document.querySelector('main')).transform)) };
  // 서랍 열려 있으면 넘기지 않음
  await p.evaluate(() => document.getElementById('v44More').click()); await sleep(900);
  out.drawer = await p.evaluate(() => { const c = document.getElementById('v59Cal'); if (!c) return 'no v59Cal'; c.classList.add('v59open'); return 'opened'; });
  await drag(100, 600, 300, 601, 8, 20); await sleep(600); out.drawerView = await p.evaluate(() => document.querySelector('main').dataset.v30View);
  await p.evaluate(() => document.getElementById('v59Cal').classList.remove('v59open'));
  out.v2dErrorsSoFar = errs.length;

  // ---------- 3D ----------
  const d3 = await page('3d.html');
  await d3.p.evaluate(() => { window.calLayer = document.getElementById('soloCalLayer'); window.openCal = () => document.querySelector('button.tg[aria-label="달력 보기"]').click(); });
  await d3.p.evaluate(() => { const x = document.querySelector('[aria-label="닫기"]'); }); await d3.p.keyboard.press('Escape'); await d3.p.waitForTimeout(300);
  await d3.p.evaluate(() => openCal()); await d3.p.waitForTimeout(1200);
  for (let i = 0; i < 3; i++) { await d3.p.evaluate(() => { const b = [...document.querySelectorAll('#sm button')].find(b => /건너뛰기/.test(b.textContent)) || document.querySelector('#sm.open [aria-label="닫기"]'); if (b) b.click(); }); await d3.p.waitForTimeout(500); }
  out.d3sm = await d3.p.evaluate(() => { const sm = document.getElementById('sm'); return sm ? sm.className : 'none'; });
  out.d3open = await d3.p.evaluate(() => calLayer.hidden ? 'hidden' : 'open'); await d3.p.screenshot({ path: '3d-cal.png' });
  await d3.T('touchStart', 120, 500); for (const x of [140, 180, 220]) { await d3.T('touchMove', x, 501); await sleep(40); }
  out.d3follow = tx(await d3.p.evaluate(() => getComputedStyle(calLayer).transform));
  for (const x of [260, 300]) { await d3.T('touchMove', x, 501); await sleep(30); } await d3.T('touchEnd', 300, 501);
  await sleep(120); out.d3mid = { t: tx(await d3.p.evaluate(() => getComputedStyle(calLayer).transform)), hidden: await d3.p.evaluate(() => calLayer.hidden) };
  await sleep(500); out.d3end = await d3.p.evaluate(() => ({ hidden: calLayer.hidden, style: calLayer.getAttribute('style') }));
  // 다시 열면 제자리에서 보이는지
  await d3.p.evaluate(() => openCal()); await sleep(300); out.d3reopen = await d3.p.evaluate(() => ({ hidden: calLayer.hidden, t: getComputedStyle(calLayer).transform }));
  // 짧게 → 제자리
  await d3.drag(120, 500, 170, 501, 8, 40); await sleep(400); out.d3short = await d3.p.evaluate(() => ({ hidden: calLayer.hidden, t: getComputedStyle(calLayer).transform }));
  out.errors = errs;
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})();
