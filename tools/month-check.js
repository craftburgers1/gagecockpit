// v64.52 확인: 홈 달 고르기(남은 돈 · 만 원 팔면 · 경영 진단 · 목표가 고른 달 기준) · 매출 0원 문구 · 미래 달 막힘 · 저장값 그대로 · 360 · 390px
// 실행: 저장소 폴더에서 node tools/month-check.js [스크린샷 폴더] — LIVE=https://gagecockpit.com/ 을 주면 배포된 화면을 확인
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8812, LIVE = process.env.LIVE || '', BASE = LIVE || `http://localhost:${PORT}/`, SHOTS = process.argv[2];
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
  async function open(q, now) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOTS ? 2 : 1, locale: 'ko-KR', timezoneId: 'Asia/Seoul', serviceWorkers: 'block' });
    await c.route((u) => !u.href.startsWith(BASE) && !/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname), (r) => r.abort());
    await c.addInitScript(() => { try { localStorage.setItem('soloInstallTipSeen', '1'); localStorage.setItem('soloTourDoneV1', '1'); } catch (e) {} });
    const p = await c.newPage(); await p.clock.setFixedTime(new Date(now)); p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text()); });
    await p.goto(BASE + 'app.html?' + q, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('[data-act="demo"]', { timeout: 30000 });
    await p.click('[data-act="demo"]'); await p.waitForSelector('h1.hello'); await sleep(900); return p;
  }
  const seed = (p, led, goal) => p.evaluate(([led, goal]) => { let i = 0; const S = GC.store.S; GC.store.replace({ setup: true, demo: false, setupAt: '2026-09-01', seen: {}, prefs: S.prefs, auto: { last: GC.u.today(), batches: [] },
    config: Object.assign(GC.store.templateFor('western'), { name: '행복버거', goal }), ledger: led.map(([type, date, category, amount, scope]) => Object.assign({ id: String(1700000000000 + i++), by: 'owner', memo: '', createdAt: 1, type, date, category, amount }, type === 'sales' ? {} : { scope: scope || 'store' })) }); GC.ui.go('home', {}, { replace: true }); }, [led, goal]);
  // 화면에 보이는 것 한 벌
  const see = (p) => p.evaluate(() => { const q = (s) => { const x = document.querySelector('.brief ' + s); return x ? x.textContent.replace(/\s+/g, ' ').trim() : ''; }; const at = (s) => document.querySelector('.brief ' + s);
    return { nav: q('.mnav b'), prev: !at('[data-d="-1"]').disabled, next: !at('[data-d="1"]').disabled, eye: q('.eyebrow'), net: +at('[data-count]').dataset.count, say: q('.say'), slip: q('.slip-h'), k: (at('.slip-box') || { dataset: {} }).dataset.k || '', need: !!at('.slip-need'),
      diag: q('.diag'), basis: q('.diag-h span'), sales: q('.diag [data-k="sales"]'), meter: q('.meter-l'), dep: !!at('.dep'), f: !!at('.home-f'), all: document.querySelector('.brief').textContent.replace(at('.big').textContent, ''), // 큰 금액은 올라가는 중일 수 있어 net 으로 봄
      yday: !!document.querySelector('[data-act="yday-pickle"]') }; });
  const step = async (p, d) => { await p.click('.brief [data-act="home-m"][data-d="' + d + '"]'); await sleep(150); return see(p); };
  const shot = async (p, n) => { if (!SHOTS) return; await sleep(1500); await p.evaluate(() => { const x = document.querySelector('.brief'); window.scrollTo(0, x.getBoundingClientRect().top + scrollY - 12); }); await sleep(200); await p.screenshot({ path: path.join(SHOTS, n + '.png') }); };
  const sheet = '.sh-wrap:not(.closing) ';
  try {
    // ── 견본: 2027-01-15 ──
    let p = await open('mode=pro&start=1', '2027-01-15T10:00:00+09:00');
    const led0 = await p.evaluate(() => JSON.stringify([GC.store.S.ledger, GC.store.S.config]));
    let a = await see(p); const DEC = await p.evaluate(() => { const m = GC.store.month('2026-12'), n = GC.store.month('2026-11'); return { net: m.net, goal: GC.u.pct(m.sales, GC.store.S.config.goal), g: Math.round(m.sales / GC.store.S.config.goal * 100), man: GC.u.man(m.sales), d: Math.round((m.sales - n.sales) / n.sales * 100), mar: GC.u.pct(m.net, m.sales), food: Math.round((m.byE['식자재'] + m.byE['포장재'] + m.byE['소모품']) / m.sales * 1000) / 10 }; });
    ok('처음은 이번 달: 2027년 1월 · 「이번 달 남은 돈」 · › 막힘 · ‹ 열림 · 입금 예정 있음', a.nav === '2027년 1월' && a.eye === '이번 달 남은 돈' && !a.next && a.prev && a.dep, a); await shot(p, 'now-390');
    let x = await step(p, -1);
    const cmp = DEC.d ? '11월보다 ' + Math.abs(DEC.d) + '% ' + (DEC.d > 0 ? '많아요' : '적어요') : '11월과 비슷해요';
    ok('‹ → 2026년 12월: 제목 · 큰 금액(달력 남은 돈과 같음) · 한 줄 설명', x.nav === '2026년 12월' && x.eye === '2026년 12월 남은 돈' && x.net === DEC.net && x.say === '12월 매출 ' + DEC.man + '. ' + cmp + '.', [x, DEC]);
    ok('만 원 지폐: 2026년 12월 기준 · 그 달 이익률', x.k === '2026-12' && x.slip.includes('2026년 12월 기준 · 이익률 ' + DEC.mar + '%'), [x.slip, DEC]);
    ok('경영 진단: 비율은 2026년 12월 장부 기준 · 12월 매출은 목표의 ○%였어요 · 11월과 견줌 · 식자재비도 12월', x.basis === '비율은 2026년 12월 장부 기준' && x.sales.startsWith('12월 매출은 목표의 ' + DEC.g + '%였어요') && x.sales.endsWith(cmp) && x.diag.includes('(' + DEC.food + '%)') , [x.diag, DEC]);
    ok('지난 달에는 「같은 날」 · 「이번 달」 · 입금 예정 · 월말 예상 · 어제 매출 알림이 없음', !/같은 날|이번 달|이대로면/.test(x.all) && !x.dep && !x.f && !x.yday, x.all);
    ok('목표 미터: 12월 매출 / 목표', x.meter.endsWith(DEC.goal + '%') && x.next, [x.meter, DEC]);
    ok('달력 「남은 돈」 시트와 같은 금액', await p.evaluate((n) => { GC.ui.go('calendar', { k: '2026-12' }); document.querySelector('[data-act="cal-net"]').click(); const t = document.querySelector('.sh-wrap:not(.closing) .sh-body').innerText.replace(/\s+/g, ' '); GC.ui.closeSheet(); return t.includes(GC.u.won(n)); }, DEC.net)); await sleep(350);
    await p.click('.bar [data-act="back"]'); await sleep(200); ok('달력에 다녀와도(뒤로) 12월 그대로', (await see(p)).nav === '2026년 12월');
    await p.evaluate(() => GC.ui.go('settings')); await p.click('.bar [data-act="home"]'); await sleep(200); ok('다른 화면에서 처음 화면 버튼으로 와도 12월 그대로', (await see(p)).nav === '2026년 12월');
    await p.click('.slip-key [data-g="food"]'); await sleep(350); ok('지폐 묶음 시트도 12월', (await p.textContent(sheet + '.sh-body')).includes('2026년 12월 매출 ' + DEC.man), await p.textContent(sheet + '.sh-body')); await p.keyboard.press('Escape'); await sleep(350);
    ok('시트를 닫아도 12월 그대로', (await see(p)).nav === '2026년 12월');
    await shot(p, 'dec-390');
    // 달 고르기 시트
    await p.click('.brief .mnav b'); await sleep(350);
    const cells = () => p.$$eval(sheet + '.mcell', (l) => l.map((e) => [e.dataset.k, e.disabled]));
    let c = await cells(); ok('달 고르기(2026년): 첫 기록 11월부터만', c.length === 12 && c.every(([k, d]) => d === (k < '2026-11')), c);
    await p.click(sheet + '[aria-label="다음 해"]'); await sleep(150); c = await cells();
    ok('달 고르기(2027년): 1월만 열리고 2월부터 막힘 · 다음 해 막힘', c.every(([k, d]) => d === (k > '2027-01')) && await p.$eval(sheet + '[aria-label="다음 해"]', (e) => e.disabled), c); await shot(p, 'pick-390');
    await p.click(sheet + '[data-k="2027-01"]'); await sleep(350); x = await see(p);
    ok('시트에서 1월 → 처음 화면과 똑같음', JSON.stringify(x) === JSON.stringify(a), [x, a]);
    await step(p, -1); x = await step(p, 1); ok('› 로 이번 달 복귀 · › 막힘 · 처음과 똑같음', JSON.stringify(x) === JSON.stringify(a) && !x.next, x);
    await step(p, -1); x = await step(p, -1); ok('첫 기록 달(2026년 11월)에서 ‹ 막힘', x.nav === '2026년 11월' && !x.prev && x.next, x);
    // 폭 · 글씨 크기
    for (const [w, font] of [[360, 'm'], [390, 'm'], [360, 'xl'], [390, 'xl']]) {
      await p.setViewportSize({ width: w, height: 844 }); await p.evaluate((f) => { document.documentElement.dataset.font = f; }, font); const bad = [];
      for (const d of [1, 1, -1]) { await step(p, d); const m = await p.evaluate(() => { const n = document.querySelector('.brief .mnav'), t = n.querySelector('b'), r = document.createRange(); r.selectNodeContents(t); return { over: document.documentElement.scrollWidth - innerWidth, one: r.getClientRects().length === 1, h: [...n.children].map((e) => Math.round(e.getBoundingClientRect().height)), w: n.scrollWidth <= n.clientWidth }; }); if (m.over > 0 || !m.one || !m.w || m.h.some((v) => v < 44)) bad.push(m); }
      ok(w + 'px 글씨 ' + font + ': 달 줄 한 줄 · 44px · 가로 넘침 0', !bad.length, bad); if (w === 360 && font === 'm') await shot(p, 'dec-360'); await step(p, -1);
    }
    await p.evaluate(() => { document.documentElement.dataset.font = 'm'; });
    ok('장부 · 가게 설정 저장값 그대로', (await p.evaluate(() => JSON.stringify([GC.store.S.ledger, GC.store.S.config]))) === led0);
    ok('앱을 새로 열면 이번 달', await (async () => { await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForSelector('h1.hello, [data-act="demo"]'); await sleep(500); if (await p.$('[data-act="demo"]')) { await p.click('[data-act="demo"]'); await p.waitForSelector('h1.hello'); } return (await see(p)).nav === '2027년 1월'; })());

    // ── 새해 첫날: 이번 달 매출 0 ──
    p = await open('mode=pro&start=1', '2027-01-01T08:27:00+09:00'); const D = (m, d) => m + '-' + String(d).padStart(2, '0');
    const full = (m, n, amt) => Array.from({ length: n }, (_, i) => ['sales', D(m, i + 1), '홀 매출', amt]).concat([['fixed', D(m, 1), '월세', 1600000], ['variable', D(m, 5), '식자재', 5000000], ['variable', D(m, 15), '식자재', 2400000]]);
    const base = full('2026-10', 31, 700000).concat([['fixed', '2026-11-02', '월세', 1600000]], full('2026-12', 31, 790000)); // 11월은 매출 없이 지출만, 9월은 개인 지출, 8월은 빈 달, 7월에 첫 기록
    await seed(p, base.concat([['sales', '2026-07-03', '홀 매출', 500000], ['variable', '2026-09-03', '여가', 50000, 'personal']]), 25000000);
    x = await see(p); ok('이번 달 매출 0: 「아직 매출이 없어요 (0%)」 · 「목표 2,500만 원」만 · 비율은 지난달', x.sales === '아직 매출이 없어요 (0%)목표 2,500만 원' && x.basis === '비율은 2026년 12월 장부 기준' && !/목표 페이스|100% 적/.test(x.all) && /지난달 기준/.test(x.slip), x); await shot(p, 'jan1-390');
    x = await step(p, -1); ok('12월: 11월 매출이 0이면 견주는 말 없이', x.say === '12월 매출 2,449만 원.' && x.sales === '12월 매출은 목표의 98%였어요목표 2,500만 원' && x.k === '2026-12' && x.slip.includes('이익률 63.3%') && x.meter.endsWith('98%'), x);
    x = await step(p, -1); ok('11월(지출만): 매출이 적혀 있지 않아요 · 지폐는 부족 안내 · 진단은 매출 없음 한 줄뿐', x.net === -1600000 && x.say === '이 달에는 매출이 적혀 있지 않아요.' && x.need && !x.k && x.sales === '아직 매출이 없어요 (0%)목표 2,500만 원' && await p.evaluate(() => document.querySelectorAll('.brief .diag-l li').length === 1) && x.meter.endsWith('0%') && !/NaN|Infinity|100% 적|같은 날/.test(x.all), x); await shot(p, 'nosales-390');
    await step(p, -1); x = await step(p, -1); ok('9월(개인 지출만): 매출이 적혀 있지 않아요', x.nav === '2026년 9월' && x.say === '이 달에는 매출이 적혀 있지 않아요.' && x.net === 0, x);
    x = await step(p, -1); ok('8월(빈 달)도 건너뛰지 않음: 적은 내역이 없어요 · 경영 진단 숨김', x.nav === '2026년 8월' && x.say === '이 달에는 적은 내역이 없어요.' && !x.diag && x.need && x.net === 0 && x.prev, x); await shot(p, 'empty-390');
    x = await step(p, -1); ok('7월(첫 기록 · 며칠뿐): ‹ 막힘 · 이익률 숫자 없음', x.nav === '2026년 7월' && !x.prev && x.need && !x.diag.includes('내 손에'), x);
    // 목표 없음
    await seed(p, base, 0); x = await see(p); ok('목표 없음 · 이번 달 매출 0: % 없이 「아직 매출이 없어요」', x.sales === '아직 매출이 없어요', x);
    await seed(p, full('2026-11', 30, 1000000).concat(full('2026-12', 31, 790000)), 0); x = await step(p, -1); ok('목표 없음 · 12월: 11월보다 적었어요 (-18%)', x.sales === '12월 매출은 11월보다 적었어요 (-18%)11월 한 달과 견줘서' && x.say === '12월 매출 2,449만 원. 11월보다 18% 적어요.', x);
    // 피클 진단은 고른 달 것만
    const doc = (o) => p.evaluate((o) => { GC.bench._doc = Object.assign({ basis: 'ledger', by: 'pickle', lines: [{ k: 'sales', text: '피클이 쓴 줄', value: '1%', note: '' }] }, o); GC.ui.refresh(); return document.querySelector('.brief .diag').dataset.mode; }, o);
    const m1 = [await doc({ forDate: '2027-01-01', forMonth: '2026-12' }), await doc({ forDate: '2026-12-31', forMonth: '2026-12' }), await doc({ forDate: '2027-01-01', forMonth: '2027-01' }), await doc({ forDate: '2027-01-01', forMonth: '2026-12', lines: [{ k: 'sales', text: '이번 달 매출은 목표 페이스예요' }] })];
    await step(p, 1); const m2 = [await doc({ forDate: '2027-01-01', forMonth: '2026-12' }), await doc({ forDate: '2027-01-01', forMonth: '2027-01' })];
    ok('피클 진단: 고른 달을 진단한 것만(12월은 달이 끝난 뒤 쓴 것만)', m1.join() === 'pickle,ledger,ledger,ledger' && m2.join() === 'ledger,pickle', [m1, m2]);

    // 용돈기입장은 그대로
    p = await open('mode=pocket&start=1', '2027-01-15T10:00:00+09:00'); ok('용돈기입장: 달 고르기 없음 · 이번 달', !(await p.$('.brief .mnav')) && /^이번 달/.test(await p.textContent('.brief .eyebrow')));
    ok('콘솔 오류 0', !errors.length, errors);
  } catch (e) { ok('끝까지 실행', false, String(e && e.stack || e)); }
  await b.close(); server.close();
  const n = results.filter(Boolean).length; console.log('\n' + n + '/' + results.length + ' 통과'); process.exit(n === results.length ? 0 : 1);
})();
