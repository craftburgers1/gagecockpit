// v64.49 확인(360 · 390px): 달력 요약 칸(매출 · 지출 · 남은 돈) → 보고 있는 달 상세 → 뒤로/닫기 하면 같은 달 달력 · 금액 한 줄 · 용돈콕핏 같은 흐름
// 실행: 저장소 폴더에서 node tools/calsum-check.js [스크린샷 폴더] — LIVE=https://gagecockpit.com/ 을 주면 배포된 화면을 확인
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8797, LIVE = process.env.LIVE || '', BASE = LIVE || `http://localhost:${PORT}/`, SHOTS = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(q.url, BASE).pathname).slice(1) || 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const results = [];
const ok = (name, pass, info) => { results.push(!!pass); console.log((pass ? 'PASS ' : 'FAIL ') + name + (info !== undefined && !pass ? '  — ' + JSON.stringify(info) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  if (!LIVE) await new Promise((r) => server.listen(PORT, r));
  const b = await chromium.launch(); const errors = [];
  async function open(q) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOTS ? 2 : 1, locale: 'ko-KR', timezoneId: 'Asia/Seoul', serviceWorkers: 'block' });
    await c.route((u) => !u.href.startsWith(BASE) && !/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname), (r) => r.abort());
    await c.addInitScript(() => { try { localStorage.setItem('soloInstallTipSeen', '1'); localStorage.setItem('soloTourDoneV1', '1'); } catch (e) {} });
    const p = await c.newPage(); await p.clock.setFixedTime(new Date('2027-01-15T10:00:00+09:00')); // 오늘은 1월, 보는 달은 12월
    p.setDefaultTimeout(6000); p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text()); });
    await p.goto(BASE + 'app.html?' + q, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('[data-act="demo"]', { timeout: 30000 });
    await p.click('[data-act="demo"]'); await p.waitForSelector('h1.hello'); await sleep(700);
    return p;
  }
  const seed = (p, tpl, led) => p.evaluate(([tpl, led]) => { let i = 0; const S = GC.store.S; GC.store.replace({ setup: true, demo: false, setupAt: '2026-09-01', seen: {}, prefs: S.prefs, auto: { last: '2027-01-15', batches: [] },
    config: Object.assign(GC.store.templateFor(tpl), { name: tpl === 'pocket' ? '내 용돈기입장' : '행복버거', nick: '민수' }), ledger: led.map(([type, date, category, amount, scope]) => Object.assign({ id: String(1700000000000 + i++), by: 'owner', memo: '', createdAt: 1, type, date, category, amount }, type === 'sales' ? {} : { scope: scope || 'store' })) }); GC.ui.home(); }, [tpl, led]);
  const shot = async (p, n) => { if (!SHOTS) return; await sleep(900); await p.screenshot({ path: path.join(SHOTS, n + '.png') }); };
  const at = (p) => p.evaluate(() => { const c = GC.ui.current(); return [c.name, c.p.k, (document.querySelector('.mnav b') || {}).textContent, document.querySelectorAll('.sh-wrap:not(.closing)').length].join('|'); });
  const top = (p) => p.evaluate(() => { const s = [...document.querySelectorAll('.sh-wrap:not(.closing)')].pop(); return s ? { t: s.querySelector('h2').textContent, x: s.querySelector('.sh-body').innerText.replace(/\s+/g, ' ') } : { t: '', x: '' }; });
  // 칸마다: 한 줄 · 글자가 칸 안쪽 폭을 안 넘음
  const fit = (p, sel) => p.evaluate((sel) => [...document.querySelectorAll(sel + ' b')].map((el) => { const r = document.createRange(); r.selectNodeContents(el); const t = r.getBoundingClientRect(), box = el.parentElement, c = box.getBoundingClientRect(), cs = getComputedStyle(box);
    return { t: el.textContent, one: r.getClientRects().length === 1, in: t.right <= c.right - parseFloat(cs.paddingRight) + .5 && t.left >= c.left, px: +parseFloat(getComputedStyle(el).fontSize).toFixed(1) }; }), sel);
  const good = (l) => l.length > 0 && l.every((x) => x.one && x.in);
  const DEC = '2026-12|2026년 12월|0';

  async function run(p, W, X) {
    await p.evaluate(() => GC.ui.go('calendar')); await sleep(300); await p.click('[data-act="cal-m"][data-d="-1"]'); await sleep(300);
    const bt = await p.$$eval('.sum3 > button[type="button"]', (l) => l.map((x) => [x.querySelector('span').textContent, x.querySelector('b').textContent, x.getAttribute('aria-label'), x.getBoundingClientRect().height]));
    ok(W + ' 버튼 3개 · 이름 · 금액 · 읽기 이름 · 44px 이상', bt.map((x) => x[0]).join() === X.lab.join() && bt.map((x) => x[1]).join() === X.amt.join() && bt.every((x) => x[2] === '2026년 12월 ' + x[0] + ' ' + x[1] + ' 자세히 보기' && x[3] >= 44), bt);
    await shot(p, W + '-calendar');
    // 매출(들어온 돈): 시트 → × · Esc · 바깥 → 같은 달
    for (const how of ['x', 'esc', 'dim', 'phone']) {
      await p.click('[data-act="cal-in"]'); await sleep(350); const s = await top(p);
      if (how === 'x') { ok(W + ' ' + X.lab[0] + ' → 12월 시트: 어디서 얼마', s.t === '2026년 12월 ' + X.lab[0] && X.sales.every((t) => s.x.includes(t)) && !s.x.includes(X.jan), s); await shot(p, W + '-sales'); await p.click('.sh-wrap .bar-b[data-act="sheet-close"]'); }
      else if (how === 'esc') await p.keyboard.press('Escape'); else if (how === 'dim') await p.mouse.click(195, 20); else await p.goBack();
      await sleep(400); ok(W + ' ' + X.lab[0] + ' 닫기(' + how + ') → 12월 달력', (await at(p)) === 'calendar|' + DEC, await at(p));
    }
    await p.click('[data-act="cal-in"]'); await sleep(350); await p.click('[data-act="cal-list"]'); await sleep(400);
    const li = await p.evaluate(() => ({ kind: GC.ui.current().p.kind, k: GC.ui.current().p.k, n: document.querySelectorAll('#lr .item').length, gain: document.querySelectorAll('#lr .item .ia.gain').length }));
    ok(W + ' 날짜별로 모두 보기 → 장부 내역 12월 · 들어온 돈만', li.kind === 'in' && li.k === '2026-12' && li.n > 0 && li.n === li.gain, li);
    await p.click('[data-act="list-m"][data-d="-1"]'); await sleep(200); await p.click('.bar [data-act="back"]'); await sleep(300);
    ok(W + ' 내역에서 달을 바꿔도 뒤로 → 12월 달력', (await at(p)) === 'calendar|' + DEC, await at(p));
    // 지출(나간 돈): 지출 분석
    await p.click('[data-act="cal-out"]'); await sleep(400);
    const an = await p.evaluate(() => ({ n: GC.ui.current().name, p: GC.ui.current().p, x: document.querySelector('#view').innerText.replace(/\s+/g, ' ') }));
    ok(W + ' ' + X.lab[1] + ' → 12월 지출 분석', an.n === 'analysis' && an.p.k === '2026-12' && an.p.sc === 'store' && X.out.every((t) => an.x.includes(t)) && !(X.no && X.no.test(an.x)), an); await shot(p, W + '-out');
    await p.click('.bar [data-act="back"]'); await sleep(300); ok(W + ' ' + X.lab[1] + ' 뒤로 → 12월 달력', (await at(p)) === 'calendar|' + DEC, await at(p));
    // 남은 돈: 키보드 Enter 로 열고 Esc 로 닫으면 포커스가 그 버튼으로
    await p.focus('[data-act="cal-net"]'); await p.keyboard.press('Enter'); await sleep(350); const s = await top(p);
    ok(W + ' 남은 돈 → 12월 셈', s.t === '2026년 12월 남은 돈' && X.net.every((t) => s.x.includes(t)) && !(X.no && X.no.test(s.x)), s); await shot(p, W + '-net');
    await p.keyboard.press('Escape'); await sleep(400);
    ok(W + ' 남은 돈 Esc → 12월 달력 · 포커스 돌아옴', (await at(p)) === 'calendar|' + DEC && (await p.evaluate(() => document.activeElement.dataset.act)) === 'cal-net', await at(p));
    // 폭 · 글씨 크기 · 화면마다 금액 한 줄
    for (const [w, font] of [[360, 'm'], [390, 'm'], [360, 'l'], [360, 'xl'], [390, 'xl']]) {
      await p.setViewportSize({ width: w, height: 844 }); await p.evaluate((f) => { document.documentElement.dataset.font = f; }, font); await sleep(150);
      const f = await fit(p, '#view .sum3'); const col = await p.evaluate(() => getComputedStyle(document.querySelector('.sum3')).gridTemplateColumns.split(' ').length);
      ok(W + ' ' + w + 'px 글씨 ' + font + ': 달력 금액 한 줄 · ' + (font === 'm' ? '3칸' : '1열') + ' · 가로 넘침 0', good(f) && col === (font === 'm' ? 3 : 1) && (await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)), [f, col]);
      if (w === 360 && font === 'm') await shot(p, W + '-360');
      await p.click('[data-act="day"][data-date="2026-12-05"]'); await sleep(350); const d = await fit(p, '.sh-wrap .sum3'); await p.keyboard.press('Escape'); await sleep(350);
      await p.evaluate(() => GC.ui.go('list', { k: '2026-12' })); await sleep(200); const l = await fit(p, '#lr .sum3'); await p.evaluate(() => GC.ui.back()); await sleep(200);
      ok(W + ' ' + w + 'px 글씨 ' + font + ': 날짜 창 · 장부 내역 금액 한 줄', good(d) && good(l), [d, l]);
    }
    await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => { document.documentElement.dataset.font = 'm'; });
  }

  const store = async () => {
    const p = await open('mode=pro&start=1');
    await seed(p, 'western', [['sales', '2026-12-05', '홀 매출', 12650000], ['sales', '2026-12-06', '배민 매출', 11000000], ['sales', '2026-12-06', '일일 총매출', 11000000], ['fixed', '2026-12-05', '월세', 1500000], ['variable', '2026-12-07', '식자재', 11610000], ['variable', '2026-12-08', '여가', 540000, 'personal'],
      ['sales', '2026-11-05', '홀 매출', 5000000], ['sales', '2027-01-05', '쿠팡이츠 매출', 7000000]]);
    await run(p, '가게', { lab: ['매출', '지출', '남은 돈'], amt: ['2,365만 원', '1,311만 원', '1,054만 원'], sales: ['2건 · 모두 23,650,000원', '홀 매출 1건 1,265만 원 · 53.5%', '배민 매출', '총매출로 적은 1건'], jan: '쿠팡이츠', out: ['기타 식자재', '임대료', '고정비 · 변동비', '1,500,000원', '11,610,000원'], net: ['23,650,000원', '-13,110,000원', '10,540,000원', '개인 지출 -540,000원', '실제로 남은 돈 10,000,000원', '고정비', '변동비'] });
    ok('가게 이익률: 한 달치가 쌓이기 전에는 숫자 대신 안내', await p.evaluate(() => { GC.ui.go('calendar', { k: '2026-12' }); document.querySelector('[data-act="cal-net"]').click(); const x = document.querySelector('.sh-wrap:last-of-type .sh-body').innerText; const r = GC.slip.ready(GC.u.today()); GC.ui.closeSheet(); return r ? /44\.6%/.test(x) : !/%/.test(x) && x.includes(GC.slip.NEED); }));
    // 긴 금액 · 손해 난 달 · 빈 달
    await seed(p, 'western', [['sales', '2026-12-05', '홀 매출', 123450000], ['variable', '2026-12-05', '식자재', 246900000]]);
    for (const w of [360, 390]) { await p.setViewportSize({ width: w, height: 844 }); await p.evaluate(() => GC.ui.go('calendar', { k: '2026-12' })); await sleep(300); const f = await fit(p, '#view .sum3'); ok(w + 'px 「1억 2,345만 원」 · 「-1억 2,345만 원」도 한 줄 · 11px 이상', good(f) && f[0].t === '1억 2,345만 원' && f[2].t === '-1억 2,345만 원' && f.every((x) => x.px >= 11), f); if (w === 360) await shot(p, '긴금액-360'); }
    const tf = await p.evaluate(async () => { await GC.typeface.loadAll(); return GC.typeface.LIST.map((x) => x.id || x.key || x[0]); }); const bad = []; await p.setViewportSize({ width: 360, height: 844 });
    for (const t of tf) { await p.evaluate(async (t) => { document.documentElement.dataset.typeface = t; await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 3000))]); }, t); await sleep(120); const f = await fit(p, '#view .sum3'); if (!good(f)) bad.push([t, f]); }
    ok('글씨체 ' + tf.length + '가지 모두 360px 한 줄', tf.length > 5 && !bad.length, bad.length ? bad : tf);
    await p.evaluate(() => { delete document.documentElement.dataset.typeface; GC.ui.go('calendar', { k: '2026-08' }); }); await sleep(300); await p.click('[data-act="cal-in"]'); await sleep(350);
    ok('적은 것이 없는 달도 열림', /적은 매출이 없어요/.test((await top(p)).x), await top(p)); await p.keyboard.press('Escape');
  };
  const pocket = async () => {
    const q = await open('mode=pocket&start=1');
    await seed(q, 'pocket', [['sales', '2026-12-05', '용돈', 300000], ['sales', '2026-12-20', '알바비', 420000], ['fixed', '2026-12-05', '통신비', 55000], ['variable', '2026-12-07', '식비', 145000], ['sales', '2027-01-02', '세뱃돈', 50000]]);
    await run(q, '용돈', { lab: ['들어온 돈', '나간 돈', '남은 돈'], amt: ['72만 원', '20만 원', '52만 원'], sales: ['2건 · 모두 720,000원', '용돈', '알바비'], jan: '세뱃돈', out: ['식비', '통신비'], net: ['들어온 돈 720,000원', '나간 돈 -200,000원', '남은 돈 520,000원', '매달 나가는 돈 55,000원', '그때그때 쓰는 돈 145,000원'], no: /가게|매출|이익률|개인|고정비|변동비/ });
  };
  try {
    await Promise.all([store(), pocket()]); // 창이 따로라 함께 돌려도 됨
    ok('콘솔 오류 0', !errors.length, errors);
  } catch (e) { ok('끝까지 실행', false, String(e && e.stack || e)); }
  await b.close(); server.close();
  const n = results.filter(Boolean).length; console.log('\n' + n + '/' + results.length + ' 통과'); process.exit(n === results.length ? 0 : 1);
})();
