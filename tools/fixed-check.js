// v64.47 확인(390×844): 고정비 줄 더하기 · 빼기(지난 장부 채우기 · 가게 준비 · 용돈기입장 준비) · 이름 · 금액 · 날 기억 · 고정비 관리 [종료](지난 기록 그대로 · 예정 · 규칙 · 제안 · 예상에서 빠짐) · 되돌리기 · 다시 등록하면 되살아남
// 실행: 저장소 폴더에서 node tools/fixed-check.js [스크린샷 폴더] — LIVE=https://gagecockpit.com/ 을 주면 배포된 화면을 확인
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8793, LIVE = process.env.LIVE || '', BASE = LIVE || `http://localhost:${PORT}/`, SHOTS = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(q.url, BASE).pathname).slice(1) || 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const results = [];
const ok = (name, pass, info) => { results.push(!!pass); console.log((pass ? 'PASS ' : 'FAIL ') + name + (info !== undefined && !pass ? '  — ' + JSON.stringify(info) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const NOW = new Date('2026-12-20T10:00:00+09:00');

(async () => {
  if (!LIVE) await new Promise((r) => server.listen(PORT, r));
  const b = await chromium.launch(); const errors = [];
  async function open(q) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOTS ? 2 : 1, locale: 'ko-KR', timezoneId: 'Asia/Seoul', serviceWorkers: 'block' });
    await c.route((u) => !u.href.startsWith(BASE), (r) => r.abort());
    await c.addInitScript(() => { try { localStorage.setItem('soloInstallTipSeen', '1'); localStorage.setItem('soloTourDoneV1', '1'); } catch (e) {} });
    const p = await c.newPage(); await p.clock.setFixedTime(NOW);
    p.setDefaultTimeout(6000); p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text()); });
    await p.goto(BASE + 'app.html?' + q, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('[data-act="demo"]', { timeout: 30000 });
    await p.click('[data-act="demo"]'); await p.waitForSelector('h1.hello'); await sleep(700);
    return p;
  }
  const shot = async (p, n) => { if (!SHOTS) return; await sleep(900); await p.screenshot({ path: path.join(SHOTS, n + '.png') }); };
  const over = (p) => p.evaluate(() => { const s = document.getElementById('ivScroll'); return Math.max(document.documentElement.scrollWidth - innerWidth, s ? s.scrollWidth - s.clientWidth : 0); });
  const name = (p) => p.evaluate(() => { const iv = document.getElementById('iv'); return iv.hidden || !iv.classList.contains('on') ? '' : document.getElementById('ivName').textContent; });
  const next = async (p) => { await p.click('#ivNext'); await sleep(250); };
  const till = async (p, n) => { for (let i = 0; i < 14 && (await name(p)) !== n; i++) { const skip = await p.isVisible('#ivSkip'); await p.click(skip ? '#ivSkip' : (await p.isVisible('#ivNext')) ? '#ivNext' : '#ivStep .pill[aria-pressed="true"]'); await sleep(450); } return (await name(p)) === n; };
  const rows = (p) => p.$$eval('#ivStep .fx-r', (l) => l.map((r) => { const n = r.querySelector('.fx-n'); const i = r.querySelectorAll('input[data-num]'); return [n.value === undefined ? n.textContent : n.value, i[0].value, i[1].value].join('|'); }));
  const addRow = async (p, n, amt, day) => { await p.click('#ivStep [data-fx-add]'); await sleep(80); const r = p.locator('#ivStep .fx-r').last(); await r.locator('.fx-n').fill(n); if (amt) await r.locator('input[data-num]').nth(0).fill(String(amt)); if (day) await r.locator('input[data-num]').nth(1).fill(String(day)); };
  const L = (p, cat) => p.evaluate((cat) => GC.store.S.ledger.filter((e) => e.category === cat).map((e) => [e.date, e.type, e.amount].join('|')).sort(), cat);
  const cfg = (p) => p.evaluate(() => { const c = GC.store.S.config; return { fixed: c.fixed, amt: c.fixedAmt || {}, day: c.fixedDay || {}, pf: c.pocketFixed || [], stop: (GC.store.S.auto || {}).stopped || {} }; });
  const seed = (p, tpl, led, extra) => p.evaluate(([tpl, led, extra]) => { let i = 0; const S = GC.store.S; GC.store.replace({ setup: true, demo: false, setupAt: '2026-09-01', seen: {}, prefs: S.prefs, auto: { last: '2026-12-19', batches: [] },
    config: Object.assign(GC.store.templateFor(tpl), { name: tpl === 'pocket' ? '내 용돈기입장' : '행복버거', nick: '민수', budget: 500000 }, extra || {}), ledger: led.map(([type, date, category, amount]) => Object.assign({ id: String(1700000000000 + i++), by: 'owner', memo: '', createdAt: 1, type, date, category, amount }, type === 'sales' ? {} : { scope: 'store' })) }); GC.ui.home(); }, [tpl, led, extra]);
  const quiet = (p) => p.evaluate(() => { while (document.querySelector('.sh-wrap:not(.closing)')) GC.ui.closeSheet(); }).then(() => sleep(350));
  const undo = async (p) => { await p.click('#toast.on [data-act="toast"]'); await sleep(150); };
  const end = async (p, cat) => { await p.click('.fxm [data-act="fx-end"][data-c="' + cat + '"]'); await sleep(350); const t = await p.textContent('.sh-wrap:last-of-type .cf-msg'); await p.click('.sh-wrap [data-cf="1"]'); await sleep(350); return t; };
  const items = (p) => p.$$eval('.fxm .item', (l) => l.map((x) => x.querySelector('b').textContent + '/' + x.querySelector('.it > span').textContent));

  async function backfill(p, W) {
    // ── A) 지난 장부 채우기 · 고정비 화면 ──
    await p.evaluate(() => GC.backfill.start()); await sleep(400);
    ok(W + ' 고정비 화면까지', await till(p, '고정비')); const base = await rows(p); const no = await p.textContent('#ivNo');
    ok(W + ' 화면 번호 4 / 6 · [＋ 고정비 항목 추가]', no === '4 / 6' && /고정비 항목 추가/.test(await p.textContent('#ivStep .fx-add')), no);
    await addRow(p, '학원비', 120000, 31); await addRow(p, '정기후원', 30000); await addRow(p, '교통비', 55000, 5); await addRow(p, '잠깐', 7000, 3);
    const tap = await p.$$eval('#ivStep .fx button, #ivStep .fx input, #ivStep .fx-add', (l) => Math.min(...l.map((x) => Math.min(x.getBoundingClientRect().height, x.getBoundingClientRect().width))));
    ok(W + ' 누르는 자리 44px 이상 · 가로 넘침 0', tap >= 44 && (await over(p)) === 0, tap); await shot(p, W + '-add');
    // 가운데 줄을 빼도 다른 줄 값이 안 밀림
    await p.click('#ivStep [aria-label="정기후원 빼기"]').catch(async () => p.locator('#ivStep .fx-r').nth(base.length + 1).locator('[data-fx-del]').click());
    await p.locator('#ivStep .fx-r').last().locator('[data-fx-del]').click();
    ok(W + ' 가운데 줄 빼기: 나머지 값 그대로', JSON.stringify(await rows(p)) === JSON.stringify(base.concat(['학원비|120,000|31', '교통비|55,000|5'])), await rows(p));
    // 빈칸 · 같은 이름
    await p.click('#ivStep [data-fx-add]'); await p.click('#ivStep [data-fx-add]'); ok(W + ' 빈 줄이 있으면 또 만들지 않음', (await rows(p)).length === base.length + 3);
    const lr = p.locator('#ivStep .fx-r').last(); await lr.locator('.fx-n').fill('학원비'); await lr.locator('input[data-num]').nth(0).fill('130000');
    ok(W + ' 같은 이름 안내', /'학원비'는 이미 위에 있어요/.test(await p.textContent('#ivStep .fx-h')));
    await p.click('#ivStep [data-fx-add]'); ok(W + ' 같은 이름은 먼저 있던 줄에 합침', (await rows(p)).filter((x) => x.startsWith('학원비')).join() === '학원비|130,000|31', await rows(p));
    const l2 = p.locator('#ivStep .fx-r').last(); await l2.locator('input[data-num]').nth(0).fill('5000'); await next(p);
    ok(W + ' 이름 없이 금액만 적으면 알려 줌', (await name(p)) === '고정비' && /이름/.test(await p.textContent('#ivErr'))); await p.locator('#ivStep .fx-r').last().locator('[data-fx-del]').click();
    const lk = p.locator('#ivStep .fx-r').last().locator('input[data-num]').nth(1); await lk.fill('45'); await next(p); ok(W + ' 45일은 안 됨', /31일까지/.test(await p.textContent('#ivErr'))); await lk.fill('5');
    await next(p); await p.click('#ivBack'); await sleep(250); ok(W + ' 다음 → 뒤로 와도 그대로', (await rows(p)).slice(-2).join() === '학원비|130,000|31,교통비|55,000|5', await rows(p));
    const n0 = await p.evaluate(() => GC.store.S.ledger.length);
    await till(p, '확인'); await next(p); await sleep(400);
    const led = await L(p, '학원비'); const c = await cfg(p);
    ok(W + ' 기간 석 달 · 31일은 말일로 · 고정비로 채워짐', led.length === 3 && led.every((x) => /\|fixed\|130000$/.test(x)) && led.every((x) => { const [y, m, d] = x.split('|')[0].split('-').map(Number); return d === new Date(y, m, 0).getDate(); }) && (await L(p, '교통비')).length === 3 && (await p.evaluate(() => GC.store.S.ledger.length)) > n0, led);
    ok(W + ' 항목 · 금액 · 날을 기억(뺀 줄은 안 남음)', ['학원비', '교통비'].every((x) => c.fixed.includes(x)) && c.amt.학원비 === 130000 && c.day.학원비 === 31 && !c.fixed.includes('잠깐') && !c.fixed.includes('정기후원'), c);
    await quiet(p); await p.evaluate(() => GC.ui.home());
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForSelector('h1.hello', { timeout: 30000 }); await sleep(500);
    await p.evaluate(() => GC.backfill.start()); await sleep(400); await till(p, '고정비');
    ok(W + ' 새로고침하고 다시 열어도 이름 · 금액 · 날 그대로', (await rows(p)).slice(-2).join() === '학원비|130,000|31,교통비|55,000|5', await rows(p)); await shot(p, W + '-again');
    // 모두 빼도 막히지 않음 · 지난 기록은 그대로
    const before = await p.evaluate(() => GC.store.S.ledger.length);
    while (await p.$('#ivStep [data-fx-del]')) await p.click('#ivStep [data-fx-del]');
    ok(W + ' 모두 빼도 다음으로', (await rows(p)).length === 0 && (await next(p), await name(p)) !== '고정비'); await till(p, '확인');
    ok(W + ' 채울 것이 없으면 「마치기」', (await p.textContent('#ivNext')) === '마치기'); await next(p); await sleep(400);
    ok(W + ' 적힌 장부 · 등록 항목은 그대로', !(await name(p)) && (await p.evaluate(() => GC.store.S.ledger.length)) === before && (await cfg(p)).fixed.includes('학원비'));
  }

  // 종료 확인용 장부: 보험료는 석 달 내리 10일, 이번 달 10일(지남) + 28일(예정)
  const FIX = (cat, amt) => [['fixed', '2026-09-10', cat, amt], ['fixed', '2026-10-10', cat, amt], ['fixed', '2026-11-10', cat, amt]];
  async function stop(p, W, tpl) {
    const sales = ['2026-10-05', '2026-11-05', '2026-12-05'].map((d) => ['sales', d, tpl === 'pocket' ? '용돈' : '홀 매출', 9000000]);
    await seed(p, tpl, sales.concat(FIX('보험료', 92000), [['fixed', '2026-12-10', '보험료', 92000], ['fixed', '2026-12-28', '보험료', 92000]], FIX('통신비', 55000)), { fixed: ['저축', '통신비', '보험료'], fixedAmt: { 보험료: 92000 }, fixedDay: { 보험료: 10 }, pocketFixed: tpl === 'pocket' ? ['보험료'] : undefined });
    await p.evaluate(() => { GC.store.addRule({ category: '통신비', scope: 'store', amount: 55000, day: 25, memo: '' }); GC.store.S.config.fixedAmt.저축 = 10000; GC.store.save(); GC.ui.home(); }); await sleep(300);
    const snap = () => p.evaluate(() => { const S = GC.store.S; const o = (x) => Object.fromEntries(Object.entries(x || {}).sort()); return JSON.stringify([S.ledger.map((e) => e.id).sort(), S.config.fixed, o(S.config.fixedAmt), S.config.pocketFixed, S.auto.rules, S.auto.stopped || {}]); });
    const s0 = await snap(); const f0 = await p.evaluate(() => GC.store.forecast().exp);
    await p.click('.chips [data-act="fx-manage"]'); await sleep(400);
    const it = await items(p);
    ok(W + ' 홈에서 한 번에 목록: 이름 · 금액 · 며칠 · 어디서', it.includes('통신비 55,000원/매달 25일 · 매달 저절로 적어요') && it.includes('보험료 92,000원/매달 10일 · 넣어 둔 금액') && (await over(p)) === 0, it); await shot(p, W + '-manage');
    ok(W + ' [종료] 높이 44px 이상', (await p.$$eval('.fxm button', (l) => Math.min(...l.map((x) => x.getBoundingClientRect().height)))) >= 44);
    const t = await end(p, '보험료');
    ok(W + ' 확인 글: 그대로 남음 · 예정 1건 · 다음 달부터', /보험료.*종료할까요\? 지금까지 적힌 장부는 그대로 남아요\. .*1건은 빠지고, 다음 달부터 저절로 적지 않아요\./.test(t), t);
    ok(W + ' 지난 기록 그대로 · 28일 예정만 빠짐', (await L(p, '보험료')).join() === '2026-09-10|fixed|92000,2026-10-10|fixed|92000,2026-11-10|fixed|92000,2026-12-10|fixed|92000', await L(p, '보험료'));
    let c = await cfg(p); ok(W + ' 목록 · 금액에서 빠지고 종료 표시', !c.fixed.includes('보험료') && !c.amt.보험료 && !c.pf.includes('보험료') && c.stop['보험료|store'] === '2026-12' && !(await items(p)).some((x) => x.startsWith('보험료')), c);
    ok(W + ' 월말 예상 지출이 줄어듦', await p.evaluate((f0) => GC.store.forecast().exp < f0, f0)); await shot(p, W + '-ended');
    await undo(p); ok(W + ' 되돌리기: 장부 · 목록 · 금액 · 규칙 · 표시 모두 원래대로', (await snap()) === s0 && (await items(p)).some((x) => x.startsWith('보험료')), [s0, await snap()]);
    await end(p, '보험료'); await end(p, '통신비');
    ok(W + ' 저절로 적는 규칙도 종료 · 25일 예정이 빠짐', await p.evaluate(() => GC.store.rules().length === 0) && (await L(p, '통신비')).every((x) => x < '2026-12'), await L(p, '통신비'));
    // 석 달 제안 · 지난달처럼 · 다음 달
    await quiet(p); const q1 = await p.evaluate(() => ({ rec: GC.store.recHint(), due: GC.store.fixedDue().map((d) => d.category), old: GC.store.fixedDue('2026-11').length, names: GC.store.fixedNames(), sum: GC.pocket.fixedAmtSum(), fx: GC.store.isFixedRow({ type: 'variable', category: '보험료', scope: 'store' }) }));
    ok(W + ' 「저절로 적을까요」 · 「지난달처럼」에 다시 안 나옴', !q1.rec && !q1.due.length && !q1.names.includes('보험료') && q1.sum === 10000, q1);
    await p.clock.setFixedTime(new Date('2027-01-12T10:00:00+09:00')); await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForSelector('h1.hello', { timeout: 30000 }); await sleep(500);
    const nx = await p.evaluate(() => ({ jan: GC.store.S.ledger.filter((e) => e.date >= '2027-01' && e.type === 'fixed').length, rec: GC.store.recHint(), due: GC.store.fixedDue().length, past: GC.store.S.ledger.filter((e) => e.category === '보험료').length, nudge: /보험료|통신비/.test(Array.from(document.querySelectorAll('.nudge')).map((x) => x.textContent).join()) }));
    ok(W + ' 다음 달(1월): 저절로 안 적힘 · 제안 없음 · 지난 기록 4건 그대로', nx.jan === 0 && !nx.rec && nx.due === 0 && nx.past === 4 && !nx.nudge, nx);
    await p.clock.setFixedTime(NOW);
    // 다시 등록 → 되살아남
    await p.evaluate(() => GC.ui.go('cats')); await sleep(300); await p.click('[data-act="cat-add"][data-g="fixed"]'); await sleep(350); await p.fill('#ivStep input', '보험료'); await next(p); await sleep(400);
    c = await cfg(p); ok(W + ' 항목 정리에서 다시 더하면 종료 표시가 지워짐', c.fixed.includes('보험료') && !c.stop['보험료|store'] && c.stop['통신비|store'], c);
    await p.evaluate(() => GC.ui.home()); await p.click('.chips [data-act="fx-manage"]'); await sleep(350); await p.click('[data-act="fx-new"]'); await sleep(400);
    await p.locator('#ivStep .fx-n').fill('통신비'); await p.locator('#ivStep .fx-r input[data-num]').nth(0).fill('49000'); await p.locator('#ivStep .fx-r input[data-num]').nth(1).fill('7'); await next(p); await sleep(400);
    c = await cfg(p); ok(W + ' 관리 → 항목 추가로 다시 등록', c.fixed.includes('통신비') && c.amt.통신비 === 49000 && c.day.통신비 === 7 && !c.stop['통신비|store'], c);
    // 자동 연결 화면 · 이름 바꾸기
    await p.evaluate(() => { GC.store.addRule({ category: '통신비', scope: 'store', amount: 49000, day: 7, memo: '' }); GC.ui.go('inlet'); }); await sleep(400);
    await p.click('[data-act="rule-off"]'); await sleep(350); await p.click('.sh-wrap [data-cf="1"]'); await sleep(350);
    c = await cfg(p); ok(W + ' 자동 연결 화면의 [종료]도 같은 동작 · 이번 달 7일 줄은 그대로', c.stop['통신비|store'] === '2026-12' && !c.fixed.includes('통신비') && (await L(p, '통신비')).includes('2026-12-07|fixed|49000'), [c, await L(p, '통신비')]); await undo(p);
    ok(W + ' 거기서도 되돌리기', await p.evaluate(() => GC.store.rules().length === 1 && GC.store.S.config.fixedAmt.통신비 === 49000));
    await p.evaluate(() => { GC.store.renameFixed('통신비', '휴대폰'); }); c = await cfg(p); ok(W + ' 이름을 바꾸면 금액 · 날 · 규칙도 따라감', c.amt.휴대폰 === 49000 && !c.amt.통신비 && await p.evaluate(() => GC.store.rules()[0].category === '휴대폰'), c);
  }

  try {
    const q = await open('mode=pocket&start=1');
    await seed(q, 'pocket', [['sales', '2026-12-01', '용돈', 100000]]); await backfill(q, '용돈');
    await stop(q, '용돈', 'pocket');
    await q.evaluate(() => GC.ui.home()); await sleep(300);
    ok('용돈 홈 브리핑 「매달 나가는 고정비」 줄에서 바로 관리', (await q.$('.pkb [data-k="fixed"] [data-act="fx-manage"]')) !== null);
    // 용돈기입장 준비 인터뷰
    await q.evaluate(() => GC.flows.pocketSetup({ edit: true })); await sleep(350); await till(q, '매달 나가는 돈'); await addRow(q, '렌즈값', 15000, 12); await addRow(q, '학원비', 80000, 9); await next(q);
    ok('용돈 준비: 이미 있는 이름은 그 알약으로 · 금액이 채워짐', /^금액/.test(await name(q)), await name(q));
    while (/^금액/.test(await name(q))) await next(q); await next(q); await sleep(400); let c = await cfg(q);
    ok('용돈 준비 인터뷰에서도 직접 추가', c.pf.includes('렌즈값') && c.amt.렌즈값 === 15000 && c.day.렌즈값 === 12 && c.pf.includes('학원비') && c.amt.학원비 === 80000 && c.day.학원비 === 9, c);

    const p = await open('mode=pro&start=1');
    await seed(p, 'western', [['sales', '2026-12-01', '홀 매출', 100000]]); await backfill(p, '가게');
    await stop(p, '가게', 'western');
    // 가게 준비 인터뷰
    await p.evaluate(() => { Object.assign(GC.store.S.config, { pos: '토스포스', apps: [], ownerPay: 'exclude' }); GC.flows.setup({ edit: true }); }); await sleep(350); await till(p, '매달 나가는 돈'); await addRow(p, '정수기 렌탈', 38000, 25); await addRow(p, '월세', 1500000, 1); await shot(p, '가게-setup'); await next(p);
    const seen = []; while (/^고정비 /.test(await name(p))) { seen.push((await name(p)) + (await p.textContent('#kpN'))); await next(p); }
    await till(p, '확인'); await next(p); await sleep(400); c = await cfg(p);
    ok('가게 준비: 직접 추가 한 줄은 금액을 또 묻지 않음 · 월세는 알약으로 합쳐 금액이 채워짐', !seen.some((x) => /정수기/.test(x)) && seen.includes('고정비 월세1,500,000') && c.fixed.includes('정수기 렌탈') && c.amt['정수기 렌탈'] === 38000 && c.day['정수기 렌탈'] === 25 && c.amt.월세 === 1500000 && c.day.월세 === 1, [seen, c]);
    ok('콘솔 오류 0', !errors.length, errors);
  } catch (e) { ok('끝까지 실행', false, String(e && e.stack || e)); }
  await b.close(); server.close();
  const n = results.filter(Boolean).length; console.log('\n' + n + '/' + results.length + ' 통과'); process.exit(n === results.length ? 0 : 1);
})();
