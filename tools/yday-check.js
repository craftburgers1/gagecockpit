// v64.37 「어제 매출」 확인(Playwright · 390×844): 배달 매출은 금액이 있을 때만 · 비어 있는 배달앱은 재촉하지 않음 · 콘솔 오류 0
// 실행: 저장소 폴더에서 node tools/yday-check.js [스크린샷 폴더]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8773, BASE = `http://localhost:${PORT}/`, SHOTS = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(q.url, BASE).pathname));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let bad = 0;
const ok = (n, pass, info) => { if (!pass) bad++; console.log((pass ? 'PASS ' : 'FAIL ') + n + (pass ? '' : ' — ' + JSON.stringify(info))); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const b = await chromium.launch(); const errors = [];
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
  await c.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await c.addInitScript(() => { localStorage.setItem('soloInstallTipSeen', '1'); localStorage.setItem('soloTourDoneV1', '1');
    const R = Date, off = R.parse('2026-12-21T10:00:00+09:00') - R.now();
    window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }; });
  const p = await c.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_FAILED/.test(m.text())) errors.push(m.text()); });
  await p.goto(BASE + 'app.html?start=1', { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('.splash [data-act="demo"]'); await p.$eval('.splash [data-act="demo"]', (x) => x.click());
  await p.waitForSelector('h1.hello'); await sleep(4000); // 견본 안내 토스트가 사라진 뒤
  const shot = async (n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png') }); };
  // 어제 매출을 rows 로 바꾸고 홈 · 현황 · 시트에 보이는 것을 읽는다
  const day = async (rows, name) => {
    const home = await p.evaluate((rows) => { document.querySelectorAll('.sh-wrap').forEach((x) => x.remove());
      const st = GC.store, S = st.S, d = GC.u.addDays(GC.u.today(), -1); delete S.setupAt; S.config.offDays = []; S.closed = {}; S.seen = {};
      S.config.sales = ['홀 매출', '배달 매출', '배민 매출', '쿠팡이츠 매출', '요기요 매출', '땡겨요 매출', '포장 매출'];
      S.ledger = S.ledger.filter((e) => !(e.date === d && e.type === 'sales'));
      rows.forEach(([category, amount]) => st.add({ date: d, type: 'sales', category, amount })); GC.ui.go('brief', { i: 99 });
      const next = document.querySelector('main').innerHTML.includes('yday-fill'); GC.ui.home();
      const n = document.querySelector('.nudge [data-act="yday-fill"]');
      return { next, nudge: n && n.closest('.nudge').textContent, tile: Array.from(document.querySelectorAll('[data-act="yday"]')).find((x) => !x.closest('.nudge')).textContent, ask: GC.tools.yesterdayPicklePrompt().split('\n')[1] }; }, rows);
    await sleep(900); await shot(name + '-home');
    await p.evaluate(() => GC.tools.yesterdaySheet()); await sleep(600); await shot(name + '-sheet');
    return Object.assign(home, await sheet());
  };
  const sheet = () => p.evaluate(() => { const w = document.querySelector('.sh-wrap:not(.closing)');
    return { rows: Array.from(w.querySelectorAll('.panel .item')).map((x) => [(x.querySelector('.status-dot') || {}).className || '', x.querySelector('b').textContent, (x.querySelector('.it span') || {}).textContent || '', (x.querySelector('.ia') || {}).textContent || '']),
      btn: Array.from(w.querySelectorAll('.btn')).map((x) => x.textContent) }; });
  const row = (r, n) => r.rows.find((x) => x[1] === n);
  const red = (r) => r.rows.filter((x) => /late/.test(x[0])).map((x) => x[1]);
  const pay = async (n) => { for (const k of n) await p.click('#iv [data-kp="' + k + '"]'); await p.click('#ivNext'); await sleep(700); };
  const amt = (cat) => p.evaluate((cat) => GC.store.yesterday().list.find((x) => x.c === cat).amt, cat);

  let r = await day([['홀 매출', 500000], ['배민 매출', 200000], ['쿠팡이츠 매출', 100000]], '1');
  ok('① 배달 매출 없음 · 빨간 점 0', !row(r, '배달 매출') && !red(r).length, r);
  ok('① 요기요 · 땡겨요 회색 점 + 「주문 없음 · 필요하면 적기」', ['요기요 매출', '땡겨요 매출'].every((n) => /none/.test(row(r, n)[0]) && row(r, n)[2] === '주문 없음 · 필요하면 적기'), r.rows);
  ok('① 버튼은 「매출 더 적기」 하나', r.btn.join() === '매출 더 적기', r.btn);
  ok('① 홈 알림 · 타일 · 다음 할 일 재촉 없음 · 합계 80만', !r.nudge && !r.next && /80만 원 벌었어요/.test(r.tile) && row(r, '어제 합계')[3].includes('800,000'), r);
  await p.click('[data-d="one"][data-c="요기요 매출"]'); await sleep(600); await shot('1-one');
  ok('① 요기요 줄 → 요기요 금액만 묻기(1 / 1)', await p.evaluate(() => document.querySelector('#ivNo').textContent === '1 / 1' && document.querySelector('.iv-q').textContent.includes('요기요')));
  await pay(['3', '00', '00']); ok('① 요기요 3만 원이 어제 장부에 적힘', (await amt('요기요 매출')) === 30000);
  await day([['홀 매출', 500000]], '1b'); await p.click('[data-d="more"]'); await sleep(600); await shot('1-more');
  await p.click('#iv [data-val="땡겨요 매출"]'); await sleep(700); await pay(['5', '00', '00']);
  ok('① 매출 더 적기 → 땡겨요 골라 5만 원', (await amt('땡겨요 매출')) === 50000);

  r = await day([['홀 매출', 500000], ['배달 매출', 70000], ['배달 매출', 30000]], '2');
  ok('② 적힌 배달 매출(두 건)은 목록 · 합계에 모두 들어감', /ok/.test(row(r, '배달 매출')[0]) && row(r, '배달 매출')[3].includes('100,000') && row(r, '어제 합계')[3].includes('600,000') && !red(r).length, r);

  r = await day([], '3');
  ok('③ 0건: 배달 매출 빼고 모두 빠진 곳 5', red(r).length === 5 && !row(r, '배달 매출') && r.btn.join() === '빠진 5곳 이어서 적기' && r.next && /빠진 곳 5군데/.test(r.tile) && r.nudge && !/배달 매출/.test(r.nudge + r.ask), r);

  r = await day([['배민 매출', 200000]], '4');
  ok('④ 홀만 빠짐: 알림 · 피클 글 · 버튼에 홀 매출만', red(r).join() === '홀 매출' && r.btn.join() === '빠진 1곳 이어서 적기' && /어제 홀 매출이 아직/.test(r.nudge) && r.ask.endsWith(': 홀 매출'), r);
  await p.click('[data-d="fill"]'); await sleep(600); await pay(['9', '00', '00']);
  ok('④ 확인 화면에 조용한 배달앱 없음 · 합계 29만', await p.evaluate(() => { const t = document.querySelector('.receipt').textContent; return !/요기요|땡겨요/.test(t) && t.includes('290,000'); }));
  await p.click('#ivNext'); await sleep(700); ok('④ 홀 9만 원 적힘', (await amt('홀 매출')) === 90000);
  ok('콘솔 오류 0', !errors.length, errors);
  await b.close(); server.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
