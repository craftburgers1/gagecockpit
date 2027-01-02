// v64.50 확인(390×844 · 실제 터치 이벤트): 맨 위 · 맨 아래 끝에서 늘어났다가 원위치 · 문서 길이 그대로 · 충돌 없음 · 끄기
// 실행: 저장소 폴더에서 node tools/stretch-check.js [스크린샷 폴더] — LIVE=https://gagecockpit.com/ 을 주면 배포된 화면을 확인
// PART=app · 2d · 3d 로 나눠 동시에 돌릴 수 있음(없으면 전부)
// TW=tailwind.css: cdn.tailwindcss.com 이 막힌 곳에서 2D · 3D 를 볼 때 대신 넣을 CSS
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PART = process.env.PART || '', PORT = 8798 + ['', 'app', '2d', '3d'].indexOf(PART), LIVE = process.env.LIVE || '', BASE = LIVE || `http://localhost:${PORT}/`, SHOTS = process.argv[2], TW = process.env.TW;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(q.url, BASE).pathname).slice(1) || 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const results = [];
const ok = (name, pass, info) => { results.push(!!pass); console.log((pass ? 'PASS ' : 'FAIL ') + name + (info !== undefined && (!pass || process.env.V) ? '  — ' + JSON.stringify(info) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

(async () => {
  if (!LIVE) await new Promise((r) => server.listen(PORT, r));
  const b = await chromium.launch(); const errors = [];
  async function open(url, opt) {
    const c = await b.newContext(Object.assign({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOTS ? 2 : 1, locale: 'ko-KR', timezoneId: 'Asia/Seoul', serviceWorkers: 'block' }, opt));
    await c.route((u) => !u.href.startsWith(BASE) && !/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname), (r) => r.abort());
    await c.addInitScript(() => { try { localStorage.setItem('soloInstallTipSeen', '1'); localStorage.setItem('soloTourDoneV1', '1'); } catch (e) {} });
    const p = await c.newPage(); await p.clock.setFixedTime(new Date('2027-01-15T10:00:00+09:00')); p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => errors.push(url + ' ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(url + ' ' + m.text()); });
    await p.goto(BASE + url, { waitUntil: 'domcontentloaded' });
    if (TW && !/^app/.test(url)) await p.addStyleTag({ path: TW });
    const cdp = await c.newCDPSession(p);
    p.T = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    p.line = async (x0, y0, x1, y1, n = 12) => { for (let i = 1; i <= n; i++) { await p.T('touchMove', [x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]); await sleep(16); } await sleep(40); };
    p.cdp = cdp; return p;
  }
  // 지금 모양: 늘어난 대상의 변위 · 늘림 · 문서 길이 · 스크롤 위치
  const look = (p, sel) => p.evaluate((sel) => { const e = document.querySelector(sel), s = getComputedStyle(e), n = (t, i) => +((t || '').split(' ')[i] || '0').replace('px', '') || 0; return { t: n(s.translate, 1), z: s.scale === 'none' ? 1 : +s.scale.split(' ')[1], y: window.scrollY, h: document.documentElement.scrollHeight, on: s.willChange }; }, sel);
  const rest = (o) => o.t === 0 && o.z === 1 && o.on === 'auto';
  const toEnd = (p, top) => p.evaluate((top) => window.scrollTo(0, top ? 0 : 1e6), top).then(() => sleep(120));

  if (!PART || PART === 'app') {
  // ── 공식 · 버전 ──
  const p = await open('app.html?start=1'); await p.waitForSelector('[data-act="demo"]', { timeout: 30000 }); await p.click('[data-act="demo"]'); await p.waitForSelector('h1.hello'); await sleep(900);
  const f = await p.evaluate(() => { const s = window.soloStretch, o = [0, 1, 20, 60, 150, 400, 5000].map((d) => s.offset(d, s.max.page)), r = []; for (let t = 0; t <= .8; t += .02) r.push(s.spring(60, 0, t)); return { o, m: s.max, z: s.scale, r, neg: s.offset(-5, 76), in: s.spring(60, -9999, .2) }; });
  ok('감쇠 공식: 0 에서 시작 · 늘 커지지만 최대 변위를 안 넘음 · 갈수록 무거워짐', f.o[0] === 0 && f.neg === 0 && f.o.every((x, i) => !i || x > f.o[i - 1]) && f.o[6] < f.m.page && f.o[1] < .56 && f.o[3] / 60 < f.o[2] / 20, f.o);
  ok('최대 변위 화면 60~85px · 안쪽 칸은 더 작게 · 늘림 1.5~3%', f.m.page >= 60 && f.m.page <= 85 && f.m.inner < f.m.page && f.z >= .015 && f.z <= .03, f.m);
  ok('복귀 스프링: 흔들림 없이 줄기만 · 0.5초 안팎에 끝 · 반대쪽으로 안 넘어감', f.r.every((x, i) => !i || x <= f.r[i - 1]) && f.r[25] < 1 && f.r[15] > 1 && f.in >= 0, [f.r[15], f.r[25]]);
  const V = 'v64.53'; ok('버전 ' + V + ' (sw.js · 2d.html · 3d.html · 영/일 안내)', src('sw.js').includes("const VERSION = '" + V + "'") && src('2d.html').includes("window.APP_VERSION = '" + V + "'") && src('3d.html').includes("const APP_VERSION = '" + V + "'") && ['en', 'ja'].every((l) => src('soloI18n.' + l + '.js').includes('/* ' + V + ' */')));

  // ── app.html 화면마다 위 · 아래 ──
  for (const [name, arg] of [['home'], ['calendar'], ['list'], ['analysis'], ['settings']]) for (const top of [true, false]) {
    await p.evaluate(([n]) => (n === 'home' ? GC.ui.home() : GC.ui.go(n)), [name, arg]); await sleep(450); await toEnd(p, top); if (name === 'home') await sleep(400);
    const w = `app ${name} ${top ? '맨 위' : '맨 아래'}`, a = await look(p, '#view'), dir = top ? 1 : -1, y0 = top ? 300 : 600;
    await p.T('touchStart', [195, y0]); await p.line(195, y0, 195, y0 + dir * 100); const m1 = await look(p, '#view');
    await p.line(195, y0 + dir * 100, 195, y0 + dir * 220); const m2 = await look(p, '#view');
    const bar = await p.evaluate(() => { const x = document.querySelector('.bar'); return x ? x.getBoundingClientRect().top : 0; });
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `app-${name}-${top ? 'top' : 'bottom'}.png`) });
    ok(w + ' 손가락 따라 늘어남(점점 무겁게 · 상한 안)', m1.t * dir > 20 && m2.t * dir > m1.t * dir && Math.abs(m2.t) <= f.m.page && m2.z > 1 && m2.z <= 1.03, [m1, m2]);
    ok(w + ' 문서 길이 · 스크롤 위치 그대로', m1.h === a.h && m2.h === a.h && m1.y === a.y && m2.y === a.y, [a, m2]);
    if (!top) ok(w + ' 위 막대는 제자리', Math.abs(bar) < 1, bar);
    await p.T('touchEnd'); await sleep(120); const m3 = await look(p, '#view'); await sleep(600); const m4 = await look(p, '#view');
    ok(w + ' 놓으면 줄어들어 원위치 · 흔적 없음', Math.abs(m3.t) < Math.abs(m2.t) && m3.t * dir > 0 && rest(m4) && m4.y === a.y, [m3, m4]);
  }

  // ── 연속성: 1px 씩 움직여도 켜졌다 꺼졌다 하지 않음 · 되돌아오면 0 → 스크롤로 이어짐 ──
  await p.evaluate(() => GC.ui.go('list')); await sleep(450); await toEnd(p, false);
  const H = (await look(p, '#view')).y; await p.T('touchStart', [195, 600]); await p.line(195, 600, 195, 560, 8); const seq = [];
  for (let i = 0; i < 40; i++) { await p.T('touchMove', [195, 560 + (i % 2 ? 1 : -1)]); await sleep(17); seq.push((await look(p, '#view')).t); }
  ok('손가락이 1~2px 떨려도 늘림이 켜졌다 꺼지지 않음(이웃 프레임 차이 2px 미만)', seq.every((x) => x < -5) && seq.every((x, i) => !i || Math.abs(x - seq[i - 1]) < 2), seq);
  await p.line(195, 560, 195, 800, 24); const back = await look(p, '#view'); await p.T('touchEnd'); await sleep(500);
  ok('늘어난 채 되돌아오면 0 이 되고 끊김 없이 평소 스크롤로 이어짐', back.t === 0 && H - back.y > 120 && H - back.y < 240, [H, back]);
  await toEnd(p, false); await p.evaluate(() => window.scrollBy(0, -120)); await p.T('touchStart', [195, 700]); await p.line(195, 700, 195, 400, 24); const mid = await look(p, '#view'); await p.T('touchEnd'); await sleep(700);
  ok('스크롤하다가 끝에 닿아도 이어서 늘어남', mid.t < -20 && mid.y === H && rest(await look(p, '#view')), mid);
  await p.evaluate(() => window.scrollTo(0, 300)); await sleep(100); await p.T('touchStart', [195, 600]); await p.line(195, 600, 195, 500); const ms = await look(p, '#view'); await p.T('touchEnd'); await sleep(500);
  ok('가운데에서는 평소 스크롤만', ms.t === 0 && ms.y > 330, ms);

  // ── 성능: 늘리는 동안 레이아웃 0번 ──
  await toEnd(p, true); await sleep(500); await p.cdp.send('Performance.enable'); const met = async () => Object.fromEntries((await p.cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  await p.T('touchStart', [195, 300]); await p.line(195, 300, 195, 340, 4); const l0 = await met(); await p.line(195, 340, 195, 560, 30); const l1 = await met(); await p.T('touchEnd'); await sleep(700);
  ok('늘리는 30프레임 동안 레이아웃 0번', l1.LayoutCount - l0.LayoutCount === 0, l1.LayoutCount - l0.LayoutCount);

  // ── 충돌 ──
  await p.evaluate(() => GC.ui.go('analysis')); await sleep(450); await toEnd(p, true);
  await p.T('touchStart', [300, 400]); await p.line(300, 400, 120, 430); const hz = await look(p, '#view'); await p.line(120, 430, 120, 640); const hz2 = await look(p, '#view'); await p.T('touchEnd'); await sleep(400);
  ok('옆으로 시작한 손짓은 끝까지 안 늘어남', hz.t === 0 && hz2.t === 0, [hz, hz2]);
  await toEnd(p, true); await p.T('touchStart', [195, 300]); await p.line(195, 300, 195, 420); const one = await look(p, '#view'); await p.T('touchStart', [195, 420], [280, 500]); await p.T('touchMove', [195, 440], [280, 540]); await sleep(700); const two = await look(p, '#view'); await p.T('touchEnd'); await sleep(200);
  ok('두 손가락이 되면 바로 놓고 원위치', one.t > 20 && rest(two), [one, two]);
  await p.evaluate(() => GC.ui.go('calendar')); await sleep(450); await toEnd(p, true);
  const nb = await p.evaluate(() => { const r = document.querySelector('[data-act="cal-out"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await p.T('touchStart', nb); await p.line(nb[0], nb[1], nb[0], nb[1] + 120); await p.T('touchEnd'); await sleep(700);
  ok('버튼 위에서 당겼다 놓아도 눌리지 않음', (await p.evaluate(() => GC.ui.current().name)) === 'calendar');
  await p.touchscreen.tap(...nb); await sleep(500); ok('버튼 탭은 그대로 → 지출 분석', (await p.evaluate(() => GC.ui.current().name)) === 'analysis');
  await p.evaluate(() => GC.ui.go('calendar')); await sleep(400);
  for (const [a, t] of [['cal-in', '시트'], ['cal-net', '시트']]) { await p.tap(`[data-act="${a}"]`); await sleep(500); ok('v64.49 달력 버튼 ' + a, await p.evaluate(() => document.querySelectorAll('.sh-wrap.on').length === 1), t); await p.keyboard.press('Escape'); await sleep(400); }
  await p.mouse.move(195, 400); await p.mouse.wheel(0, -400); await sleep(150); ok('마우스 휠은 건드리지 않음', rest(await look(p, '#view')));
  await p.evaluate(() => { const i = document.createElement('input'); i.id = 'tIn'; document.querySelector('#view').prepend(i); i.focus(); }); await toEnd(p, true); await p.T('touchStart', [195, 400]); await p.line(195, 400, 195, 560); const fi = await look(p, '#view'); await p.T('touchEnd'); await p.evaluate(() => document.getElementById('tIn').remove()); ok('글을 적는 동안에는 안 늘어남', fi.t === 0, fi);

  // ── 시트 ──
  const sheet = () => p.evaluate(() => { const e = GC.ui.sheet('<div id="tB">' + '<p>줄</p>'.repeat(60) + '</div>', { title: '긴 시트' }); return !!e; }).then(() => sleep(500));
  const sh = () => p.evaluate(() => { const s = document.querySelector('.sh'); if (!s) return null; const t = getComputedStyle(s.querySelector('.sh-body')).translate; return { t: t === 'none' ? 0 : +t.split(' ')[1].replace('px', ''), top: s.scrollTop, h: s.scrollHeight, tf: getComputedStyle(s).transform, view: getComputedStyle(document.querySelector('#view')).translate, open: !!document.querySelector('.sh-wrap:not(.closing)') }; });
  await sheet(); await p.evaluate(() => { document.querySelector('.sh').scrollTop = 1e6; }); await sleep(100); const s0 = await sh();
  await p.T('touchStart', [195, 600]); await p.line(195, 600, 195, 380); const s1 = await sh(); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'app-sheet-bottom.png') }); await p.T('touchEnd'); await sleep(700); const s2 = await sh();
  ok('시트 맨 아래: 안쪽만 작게 늘어남 · 길이 · 위치 그대로 · 뒤 화면 가만히', s1.t < -12 && s1.t >= -f.m.inner && s1.h === s0.h && s1.top === s0.top && s1.view === 'none', [s0, s1]);
  ok('시트 맨 아래: 놓으면 원위치', s2.t === 0 && s2.top === s0.top && s2.open, s2);
  await p.evaluate(() => { document.querySelector('.sh').scrollTop = 60; }); await p.T('touchStart', [195, 400]); await p.line(195, 400, 195, 640, 20); const s3 = await sh(); await p.T('touchEnd'); await sleep(500);
  ok('시트를 스크롤해 맨 위에 닿아도 안 늘어남', s3.t === 0 && s3.top === 0, s3);
  await p.T('touchStart', [195, 400]); await p.line(195, 400, 195, 700); const s4 = await sh(); await p.T('touchEnd'); await sleep(500);
  ok('시트 맨 위에서 아래로 → 끌어 닫기 그대로(늘어남 없음)', s4.t === 0 && /, 300\)$/.test(s4.tf) && !(await sh()), s4);
  // 인터뷰
  await p.evaluate(() => GC.ui.ask({ name: '검사', form: {}, steps: [{ name: '긴 질문', q: () => '질문', body: () => '<p>줄</p>'.repeat(60) }], finish() {} })); await sleep(700);
  for (const top of [true, false]) { await p.evaluate((t) => { document.querySelector('#ivScroll').scrollTop = t ? 0 : 1e6; }, top); await sleep(100); const y = top ? 300 : 600, d = top ? 1 : -1;
    await p.T('touchStart', [195, y]); await p.line(195, y, 195, y + d * 180); const v1 = await look(p, '.iv-step'); await p.T('touchEnd'); await sleep(700); ok('인터뷰 ' + (top ? '맨 위' : '맨 아래') + ' 늘어났다 원위치', v1.t * d > 12 && rest(await look(p, '.iv-step')), v1); }

  // ── 끄기 ──
  await p.evaluate(() => { GC.ui.closeTop ? GC.ui.closeTop() : 0; document.querySelector('#iv').hidden = true; document.body.classList.remove('locked'); GC.store.S.prefs.motion = false; GC.app.applyPrefs(); GC.ui.home(); }); await sleep(500);
  await p.T('touchStart', [195, 300]); await p.line(195, 300, 195, 500); const off = await look(p, '#view'); await p.T('touchEnd'); ok('「움직이는 효과」를 끄면 안 늘어남', off.t === 0, off);
  ok('당겨서 새로고침은 꺼 둔 채로도 막힘', await p.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorY === 'none' && getComputedStyle(document.body).overscrollBehaviorY === 'none'));
  const r = await open('app.html?start=1', { reducedMotion: 'reduce' }); await r.waitForSelector('[data-act="demo"]', { timeout: 30000 }); await r.click('[data-act="demo"]'); await r.waitForSelector('h1.hello'); await sleep(500);
  await r.T('touchStart', [195, 300]); await r.line(195, 300, 195, 500); const rm = await look(r, '#view'); await r.T('touchEnd'); ok('기기의 「동작 줄이기」에서는 안 늘어남', rm.t === 0, rm);
  const io = await open('app.html?start=1', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' }); await io.waitForSelector('[data-act="demo"]', { timeout: 30000 }); await io.click('[data-act="demo"]'); await io.waitForSelector('h1.hello'); await sleep(500);
  await io.T('touchStart', [195, 300]); await io.line(195, 300, 195, 500); const ip = await look(io, '#view'); await io.T('touchEnd'); ok('아이폰: 기기 기본 고무줄에 맡김(겹치지 않음)', ip.t === 0 && await io.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorY === 'auto'), ip);

  }
  if (!PART || PART === '2d') {
  // ── 2D ──
  const q = await open('2d.html?start=1'); await sleep(3500); await q.addStyleTag({ content: '#loginModal,#soloAuthWait,#v48Splash,#v6214Ask{display:none!important}' }); await q.evaluate(() => { document.querySelector('#loginModal').classList.add('hidden'); });
  for (const v of ['home', 'cal', 'chart', 'channels', 'menu']) {
    await q.evaluate((v) => window.v30Go(v), v); await sleep(900); await toEnd(q, false); const a = await look(q, 'main'); await q.T('touchStart', [195, 600]); await q.line(195, 600, 195, 420); const m = await look(q, 'main'); if (SHOTS) await q.screenshot({ path: path.join(SHOTS, `2d-${v}-bottom.png`) }); await q.T('touchEnd'); await sleep(700);
    ok('2D ' + v + ' 맨 아래 늘어났다 원위치 · 문서 길이 그대로', m.t < -20 && m.h === a.h && m.y === a.y && rest(await look(q, 'main')), [a, m]);
  }
  await q.evaluate(() => window.v30Go('home')); await sleep(900); await toEnd(q, true); await q.evaluate(() => document.querySelector('#loginModal').classList.add('hidden')); // 로그인 확인이 늦게 끝나 다시 열리면 서랍이 안 나온다
  await q.T('touchStart', [195, 300]); await q.line(195, 300, 195, 440); const dr = await q.evaluate(() => ({ t: getComputedStyle(document.querySelector('main')).translate, d: document.querySelector('#v59Layer').classList.contains('v59drag') })); await q.T('touchEnd'); await sleep(500);
  ok('2D 맨 위 끌어내리기 = 서랍이 먼저(늘어남 없음)', dr.t === 'none' && dr.d && await q.evaluate(() => document.querySelector('#v59Layer').classList.contains('v59open')), dr);
  await q.T('touchStart', [195, 600]); await q.line(195, 600, 195, 300); await q.T('touchEnd'); await sleep(500); ok('2D 서랍은 위로 밀면 닫힘', !(await q.evaluate(() => document.querySelector('#v59Layer').classList.contains('v59open'))));
  await q.evaluate(() => { const d = document.createElement('div'); d.id = 'tall'; d.dataset.v30Part = 'home'; d.style.height = '1500px'; document.querySelector('main').appendChild(d); window.scrollTo(0, 60); }); await sleep(150); const t0 = await look(q, 'main');
  await q.T('touchStart', [195, 300]); await q.line(195, 300, 195, 560, 24); const t1 = await look(q, 'main'), hd = await look(q, 'header'); await q.T('touchEnd'); await sleep(700); await q.evaluate(() => document.getElementById('tall').remove());
  ok('2D 스크롤해 맨 위에 닿으면 머리글째 늘어남 · 문서 길이 그대로', t1.t > 20 && hd.t === t1.t && t1.h === t0.h && rest(await look(q, 'main')) && rest(await look(q, 'header')), [t0, t1, hd]);
  await toEnd(q, true); await q.T('touchStart', [320, 450]); await q.line(320, 450, 90, 460); const sw = await q.evaluate(() => [getComputedStyle(document.querySelector('main')).translate, document.querySelector('main').style.transform]); await q.T('touchEnd'); await sleep(1200);
  ok('2D 옆으로 넘기기 그대로 → 달력', sw[0] === 'none' && /translate3d\(-/.test(sw[1]) && await q.evaluate(() => document.querySelector('main').dataset.v30View) === 'cal', sw);

  }
  if (!PART || PART === '3d') {
  // ── 3D: 안쪽 스크롤 칸만(3D 가 안 떠도 되는 확인) ──
  const d = await open('3d.html'); await sleep(2500);
  const d3 = await d.evaluate(() => { document.querySelectorAll('#loader,#fallback').forEach((x) => x.remove()); const p = document.getElementById('panel'); p.classList.add('open'); p.style.zIndex = 99; document.getElementById('pBody').innerHTML = '<div id="tP">' + '<p>줄</p>'.repeat(80) + '</div>'; return !!document.querySelector('#stage'); }); await sleep(600);
  await d.evaluate(() => { document.getElementById('pBody').scrollTop = 1e6; }); await sleep(100); await d.T('touchStart', [195, 700]); await d.line(195, 700, 195, 500); const d1 = await look(d, '#tP'); await d.T('touchEnd'); await sleep(700);
  ok('3D 패널 안쪽 맨 아래 늘어났다 원위치', d3 && d1.t < -12 && rest(await look(d, '#tP')), d1);
  await d.evaluate(() => { document.getElementById('panel').classList.remove('open'); if (!document.querySelector('#stage canvas')) document.querySelector('#stage').appendChild(document.createElement('canvas')); window.__pd = 0; document.querySelector('#stage canvas').addEventListener('touchmove', () => {}, { passive: true }); addEventListener('touchmove', (e) => { window.__pd += e.defaultPrevented ? 1 : 0; }); }); await sleep(600);
  await d.T('touchStart', [195, 420]); await d.line(195, 420, 195, 600); const nz = await d.evaluate(() => [window.__pd, [...document.querySelectorAll('body *')].filter((x) => x.style.translate).length]); await d.T('touchEnd'); ok('3D 캔버스 터치에는 개입하지 않음', nz[0] === 0 && nz[1] === 0, nz);

  }
  ok('콘솔 에러 0', !errors.length, errors);
  await b.close(); server.close(); const bad = results.filter((x) => !x).length; console.log(`\n${results.length - bad}/${results.length} 통과`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
