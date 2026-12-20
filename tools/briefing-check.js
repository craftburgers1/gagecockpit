// v64.12 홈 경영 진단 확인: 진단 엔진(순수 함수) · 홈 순서(이번 주 달력 → 브리핑) · 경영 진단 블록 · [판단 기준] 창 ·
// 피클 진단(settings/briefing) 표시 · 장부 없는 새 사장님(setup) 진단 · 고정비 금액 스텝 · 이익률 안내 · ai-agent.txt 12번 · 360px 넘침 0 · 콘솔 오류 0
// 실행: 저장소 폴더에서 node tools/briefing-check.js [스크린샷 폴더]  (FIREBASE_DIR 은 app-check 와 같음)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), PORT = 8775, BASE = `http://localhost:${PORT}/gagecockpit/`, SHOTS = process.argv[2];
const FB = process.env.FIREBASE_DIR || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.css': 'text/css' };
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, BASE).pathname);
  if (!u.startsWith('/gagecockpit/')) { r.writeHead(404); return r.end(); }
  const f = path.join(ROOT, u.slice('/gagecockpit/'.length) || 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const results = [];
const ok = (name, pass, info) => { results.push(!!pass); console.log((pass ? 'PASS ' : 'FAIL ') + name + (info !== undefined && !pass ? '  — ' + (typeof info === 'string' ? info : JSON.stringify(info)) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── 0) 진단 엔진 — 브라우저 없이(util.js + bench.js 를 그대로 읽어서) ──
function engine() {
  const box = { location: { search: '' }, console };
  box.window = box; vm.createContext(box);
  ['js/util.js', 'js/bench.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), box, { filename: f }));
  return box.GC;
}
function unit() {
  const GC = engine(), B = GC.bench, T = '2026-12-20';
  const L = []; const add = (date, type, category, amount, scope) => L.push({ date, type, category, amount, scope: scope || 'store' });
  for (let d = 1; d <= 30; d++) add('2026-11-' + String(d).padStart(2, '0'), 'sales', d % 2 ? '홀 매출' : '배민 매출', 800000);
  add('2026-11-05', 'variable', '식자재', 7800000); add('2026-11-01', 'fixed', '가게 임대료', 2500000); add('2026-11-01', 'fixed', '관리비', 300000); add('2026-11-01', 'fixed', '포스기임대료', 30000);
  add('2026-11-10', 'fixed', '인건비', 3000000); add('2026-11-11', 'variable', '배달앱 수수료', 1300000);
  for (let d = 1; d <= 20; d++) add('2026-12-' + String(d).padStart(2, '0'), 'sales', '홀 매출', 900000);
  add('2026-12-03', 'variable', '식자재', 2000000);
  const cfg = { industryKey: 'western', industryName: '양식 · 버거', goal: 25000000, fixed: ['월세', '관리비', '인건비'] };
  const r = B.diagnose(cfg, L, T); const by = {}; r.lines.forEach((x) => { by[x.k] = x; });
  ok('엔진 ledger: 지난달(11월) 기준 · 매출 「잘 나오고 있어요 (72%)」 · 식자재 32.5% 적정(기준 44.6%보다 낮아요) · 월세(가게 임대료만, 포스기임대료 뺌) 10.4% 높아요 · 관리비·공과 포함 11.8% · 인건비 12.5% · 배달 비중 50% > 평균 41.5% → 「비중이 높아요」(평균 2.2%) · 남은 돈 37.8%(평균 23.6%)',
    r.mode === 'ledger' && r.basis === '비율은 11월 장부 기준' && r.lines.length === 6 && by.sales.text === '이번 달은 매출이 잘 나오고 있어요' && by.sales.value === '72%' && /목표 2,500만 원 · 지난달 같은 날보다 13% 많아요/.test(by.sales.note) &&
    by.food.value === '32.5%' && by.food.text === '식자재비 비율은 적정 수준이에요' && by.food.note === '기준 44.6%보다 낮아요' &&
    by.rent.value === '10.4%' && by.rent.text === '월세가 매출에 비해 높아요' && by.rent.note === '적정 7.7% · 월 185만 원 · 관리비·공과 포함 11.8%' &&
    by.labor.value === '12.5%' && by.delivery && by.delivery.text === '배달 수수료·배달비 비중이 높아요' && by.delivery.value === '5.4%' && by.delivery.note === '배달 매출의 10.8% · 평균 2.2%(배달 비중 41.5% 기준)' && by.profit.value === '37.8%' && by.profit.note === '사장님 인건비 빼기 전 기준 · 평균 23.6%(사장님 몫 포함)' && r.ownerPay === 'exclude' && !r.hint, r);
  // v64.17 사장님 인건비 기준: 기본(빼기 전) · include(뺀 뒤 순수 영업이익률) · 장부의 '사장님 급여' 자동 감지 · 직원 인건비에서 사장님 급여 제외
  const ri = B.diagnose(Object.assign({}, cfg, { ownerPay: 'include' }), L, T), pi = ri.lines.find((x) => x.k === 'profit');
  ok('v64.17 ownerPay include → 「사장님 인건비 뺀 뒤 순수 영업이익률 기준 · 평균 7.3%」 · 37.8% > 7.3% 많아요', ri.ownerPay === 'include' && pi.note === '사장님 인건비 뺀 뒤 순수 영업이익률 기준 · 평균 7.3%' && pi.text === '내 손에 남은 돈은 평균보다 많아요', pi);
  const L2 = L.concat([{ date: '2026-11-25', type: 'fixed', category: '사장님 급여', amount: 3000000, scope: 'store' }]);
  const ra = B.diagnose(cfg, L2, T), ba = {}; ra.lines.forEach((x) => { ba[x.k] = x; });
  const oi = B.ownerPayInfo(cfg, L2), oe = B.ownerPayInfo(Object.assign({}, cfg, { ownerPay: 'exclude' }), L2);
  ok('v64.17 장부에 「사장님 급여」 → 자동 감지 include · 직원 인건비 12.5% 그대로(사장님 급여 제외) · 남은 돈 25.3% · 평균 7.3% · 명시 exclude 면 detected 로 드러냄',
    oi.mode === 'include' && oi.how === 'auto' && oi.detected && oi.cats.join() === '사장님 급여' && ra.ownerPay === 'include' && ba.labor.value === '12.5%' && ba.profit.value === '25.3%' && ba.profit.note === '사장님 인건비 뺀 뒤 순수 영업이익률 기준 · 평균 7.3%' &&
    oe.mode === 'exclude' && oe.how === 'set' && oe.detected && B.ownerPayInfo({}, L).mode === 'exclude' && B.ownerPayInfo({}, L).how === 'auto' && !B.ownerPayInfo({}, L).detected &&
    ['대표자 급여', '사장 월급', '점주 급여', '오너 급여', '내 월급', '사장님 인건비'].every((x) => B.OWNER_RE.test(x)) && !B.OWNER_RE.test('인건비') && !B.OWNER_RE.test('알바 급여'), { oi, oe, labor: ba.labor, profit: ba.profit });
  ok('v64.17 홈 이익률 기준 한 줄(업종 · 기준별)', B.ownerLine(cfg, L) === '이익률은 사장님 인건비 빼기 전 기준(사장님 몫 포함)이에요 · 평균 23.6%' && B.ownerLine(Object.assign({}, cfg, { ownerPay: 'include' }), L) === '이익률은 사장님 인건비 뺀 뒤 순수 영업이익률 기준이에요 · 평균 7.3%' &&
    B.ownerLine({ industryKey: 'general' }, []) === '이익률은 사장님 인건비 빼기 전 기준(사장님 몫 포함)이에요', [B.ownerLine(cfg, L), B.ownerLine({ industryKey: 'general' }, [])]);
  const RG = B.REGIONS.map((x) => [x.key, x.name, x.sub, x.food, x.emp, x.family, x.owner, x.rent, x.tax, x.etc, x.op, x.n, x.avg].join('/'));
  ok('v64.17 권역 6개(KOSIS DT_114054_028 지역별) 원표 그대로 · regionLabel', RG.join('|') === ['seoul/서울권/서울/39.3/14.7/3.8/13.7/8.5/6.6/6.5/7/491/31063', 'metro/수도권/인천 · 경기/37.8/13.3/4/13.5/9.3/6.5/7.1/8.4/595/24420',
    'chungcheong/충청권/대전 · 세종 · 충북 · 충남/36/16.9/1.7/15.2/8.2/7.3/6.7/8/581/23307', 'honam/호남권/광주 · 전북 · 전남 · 제주/45.8/16.1/1.7/9.8/6.9/5.7/2.6/11.3/467/21710',
    'gyeongnam/경남권/부산 · 울산 · 경남/45.3/13/3/12.7/7.2/4.8/6/8/611/26990', 'gyeongbuk/경북권/대구 · 강원 · 경북/39.2/12/6.3/14.8/5.2/4.4/7.1/11/393/26444'].join('|') &&
    B.regionLabel('chungcheong') === '충청권(대전 · 세종 · 충북 · 충남)' && B.regionLabel('') === '' && B.regionOf('x') === null, RG);
  ok('엔진: 지난달 원가율 기준 예상 실질 이익률 41.9%(추정)', B.estMargin(cfg, L, T) === 41.9, B.estMargin(cfg, L, T));
  const s1 = B.diagnose({ industryKey: 'cafe', industryName: '카페 · 디저트', goal: 20000000, fixedAmt: { 월세: 1500000, 관리비: 200000 } }, [], T);
  ok('엔진 setup(카페 · 목표 2천만 · 월세 150만): 「월세가 평소 매출에 비해 조금…」 아님 → 7.5% 적정 · 고정비 8.5% · 카페·디저트 평균 식자재비 39.1%(커피 전문점 기준) · 안내 한 줄',
    s1.mode === 'setup' && s1.lines[0].k === 'rent' && s1.lines[0].value === '7.5%' && s1.lines[0].text === '월세는 평소 매출에 비해 적정 수준이에요' && s1.lines[0].note === '적정 8.4% 이하 · 월 168만 원까지' &&
    s1.lines[1].text === '매달 나가는 고정비는 평소 매출의 8.5%예요' && s1.lines[2].text === '카페·디저트 평균 식자재비는 매출의 39.1%예요' && /월 782만 원 · 직원 인건비 16\.4%\(월 328만 원\)/.test(s1.lines[2].note) && s1.foot === '아직 장부가 없어 목표 매출과 처음 입력한 고정비로 진단했어요' && !s1.needAmt, s1);
  const s2 = B.diagnose({ industryKey: 'western', industryName: '양식 · 버거', goal: 20000000, fixedAmt: { 월세: 2080000 } }, [], T);
  ok('엔진 setup(양식 · 버거 · 월세 208만 / 목표 2천만 = 10.4%): 「월세가 평소 매출에 비해 높아요」 · 적정 7.7% · 월 154만 원', s2.lines[0].text === '월세가 평소 매출에 비해 높아요' && s2.lines[0].value === '10.4%' && s2.lines[0].note === '적정 7.7% · 월 154만 원', s2.lines[0]);
  const s3 = B.diagnose({ industryKey: 'cafe', industryName: '카페 · 디저트', goal: 20000000 }, [], T);
  ok('엔진 setup(고정비 금액 없음): 「월세·고정비 금액 넣기」 필요 표시', s3.mode === 'setup' && s3.needAmt === true, s3);
  const n1 = B.diagnose({ industryKey: 'korean', industryName: '한식' }, [{ date: '2026-12-02', type: 'sales', category: '홀 매출', amount: 3000000 }, { date: '2026-12-02', type: 'variable', category: '식자재', amount: 200000, scope: 'store' }], T);
  ok('엔진 새 사장님(지난달 없음 · 식자재 6.7% < 한식 기준 41.2%의 절반): 「아직 빠진 식자재·월말 결제 거래처 내역이 있는지 확인해 보세요」 · 적정이라 말하지 않음',
    n1.hint === B.CHECK && n1.hint === '아직 빠진 식자재·월말 결제 거래처 내역이 있는지 확인해 보세요' && !n1.lines.some((x) => /적정/.test(x.text)), n1);
  ok('엔진: 장부 · 목표 · 고정비 금액 모두 없으면 진단 없음 · 미용·일반 가게는 기준 없음 · 임대료 판별', B.diagnose({ industryKey: 'western' }, [], T).mode === 'none' && B.rowFor('general') === null && B.isRent('가게 임대료') && B.isRent('월세') && !B.isRent('포스기임대료') && !B.isRent('정수기 렌탈'));
  const R = B.ROWS.map((x) => [x.name, x.food, x.emp, x.family, x.owner, x.rent, x.tax, x.etc, x.op, x.n, x.avg].join('/'));
  ok('판단 기준표: 전체 + 16개 업종(17행) 원표 수치 그대로(전체 · 피자햄버거 · 유흥주점 · 커피 · 기타 비알코올 확인) · 배달앱 사용료', B.ROWS.length === 17 && R[15] === '커피 전문점/39.1/16.4/2.6/12.9/8.4/6/5.8/8.9/261/19694' && R[16] === '기타 비알코올(음료)/37.8/11.1/2/17.2/9.8/5.5/6.1/10.5/91/14971' && R[13] === '생맥주 전문점/40.1/16.4/2.1/12.4/9/6.4/5.3/8.3/76/24484' && B.ROWS.map((x) => x.dc == null ? '-' : x.dc).join() === '1.47,1.2,2.06,1.02,1.24,1.81,1.04,2.2,2.51,1.25,1.72,0.82,-,1.02,1.89,0.84,1.3' && B.ROWS[7].ds === 41.5 && B.ROWS[15].ds === 8.8 && B.MAP.cafe === 'coffee' && B.MAP.hof === 'beer' && R[0] === '외식업 전체/40.7/14.3/3.3/13.3/7.7/5.9/6/8.7/3138/25526' && R[7] === '피자·햄버거·샌드위치/44.6/13.3/3.6/12.7/7.7/4.4/6.4/7.3/143/30267' && R[11] === '일반 유흥주점/37.2/16.7/0.4/15.1/11.6/6.4/8.9/3.7/41/19990', R);
  const T2 = '2026-12-20', fd = (d) => ({ forDate: d, forMonth: '2026-12', basis: 'ledger', lines: [{ k: 'sales', text: '피클이 쓴 줄', value: '1%', note: 'n' }], by: 'pickle' });
  ok('피클 진단 유효 기간: 오늘~3일 전만 · 이번 달/지난달만', !!B.fromDoc(fd('2026-12-20'), T2) && !!B.fromDoc(fd('2026-12-17'), T2) && !B.fromDoc(fd('2026-12-16'), T2) && !B.fromDoc(fd('2026-12-21'), T2) && !B.fromDoc(Object.assign(fd('2026-12-20'), { forMonth: '2026-10' }), T2) && !!B.fromDoc(Object.assign(fd('2026-12-20'), { forMonth: '2026-11' }), T2));
}

(async () => {
  try { unit(); } catch (e) { ok('엔진 시험 중 오류 없음', false, e.stack); }
  // ── ai-agent.txt 12번 · 2d.html 사본 · 앱 안 「피클이 읽을 안내」 ──
  const AG = fs.readFileSync(path.join(ROOT, 'ai-agent.txt'), 'utf8'), D2 = fs.readFileSync(path.join(ROOT, '2d.html'), 'utf8'), AU = fs.readFileSync(path.join(ROOT, 'js/auto.js'), 'utf8');
  const emb = (/<script type="text\/plain" id="ai-agent-instructions">([\s\S]*?)<\/script>/.exec(D2) || [])[1] || '';
  const need = ['12. 홈 브리핑 경영진단 — 콕핏에 들어올 때마다', '13. 안전·금지', '14. 마지막', 'users/{uid}/settings/briefing', "forDate:'YYYY-MM-DD'", "forMonth:'YYYY-MM'", "basis:'ledger'|'setup'", "by:'pickle'", 'updatedAt', '오늘 이미 쓴 진단이라도 장부가 바뀌었으면 다시 쓴다', '장부를 새로 적거나 고친 뒤마다', '매일 아침 브리핑', '지난달 원가율 기준 예상 실질 이익률', '아직 빠진 식자재·월말 결제 거래처 내역이 있는지 확인해 보세요', '±2%p', '국가승인통계 제114054호', '피자·햄버거·샌드위치 44.6 / 13.3 / 7.7 / 7.3', '커피 전문점 39.1 / 16.4 / 8.4 / 8.9', '기타 비알코올(음료) 37.8 / 11.1 / 9.8 / 10.5', '커피 전문점 0.84(8.8%)', '피자·햄버거·샌드위치 2.20(41.5%)', '카페·디저트 → 커피 전문점(가까운 업종 제과·베이커리)', '호프·주점 → 생맥주 전문점(가까운 업종 기타 주점)', '소매업 9.8%', '비제조업 4.3%'];
  const miss = need.filter((x) => !AG.includes(x));
  ok('ai-agent.txt v62: 12번 홈 브리핑 경영진단(언제 · 주기적 갱신 · 기준 · 계산식 · 이익률 현실화 · 경로 · 모양) · 13 안전 · 14 마지막 · (13번) 참조 · 2d.html 사본과 똑같음', AG.includes('(v62 · 2026-12-20 ·') && !miss.length && !AG.includes('(12번)') && !AG.includes('커피전문점 항목 없음') && emb.trim() === AG.trim(), miss);
  ok('「피클이 읽을 안내」: 기본 정보에 목표 매출 · 고정비 금액 · 할 일에 브리핑 경영진단(들어올 때마다 · 장부 바뀌면 다시 · settings/briefing 모양)', /목표 매출\(평소 매출\)/.test(AU) && /매달 나가는 고정비 금액/.test(AU) && /<b>브리핑 경영진단<\/b>/.test(AU) && /오늘 이미 쓴 진단이라도 장부가 바뀌었으면 다시 써요/.test(AU) && /settings\/briefing/.test(AU) && /forMonth/.test(AU));

  await new Promise((r) => server.listen(PORT, r));
  const b = await chromium.launch();
  const errors = [];
  async function ctx() {
    const c = await b.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOTS ? 2 : 1, locale: 'ko-KR' });
    await c.route(/^https?:\/\/(?!localhost)/, (route) => {
      const m = /^https:\/\/www\.gstatic\.com\/firebasejs\/10\.7\.1\/(firebase-(?:app|auth|firestore)\.js)$/.exec(route.request().url());
      if (m && FB) return route.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(FB, m[1])) });
      return route.abort();
    });
    await c.addInitScript(() => { try { localStorage.setItem('soloInstallTipSeen', '1'); localStorage.setItem('soloTourDoneV1', '1'); } catch (e) {} });
    return c;
  }
  const watch = (p, tag) => {
    p.on('pageerror', (e) => errors.push(tag + ' pageerror ' + e.message));
    p.on('console', (m) => { if (m.type() !== 'error') return; const t = m.text();
      if (/Failed to load resource|net::ERR_FAILED|ERR_BLOCKED|firestore\.googleapis|identitytoolkit|securetoken|googleapis\.com/.test(t)) return;
      errors.push(tag + ' console ' + t); });
  };
  const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: true }); };
  const over = (p) => p.evaluate(() => {
    const clip = (e) => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return true; } return false; };
    let r = 0; document.querySelectorAll('body *').forEach((e) => { const b = e.getBoundingClientRect(); if (b.width && b.right > r && !clip(e) && getComputedStyle(e).position !== 'fixed') r = Math.max(r, b.right); });
    return Math.max(document.documentElement.scrollWidth - innerWidth, Math.round(r - innerWidth)); });
  const diag = (p) => p.evaluate(() => { const d = document.querySelector('.brief .diag'); if (!d) return null; const bt = d.querySelector('[data-act="bench"]');
    return { mode: d.dataset.mode, head: (d.querySelector('.diag-h span') || {}).textContent || '', lines: Array.from(d.querySelectorAll('.diag-l li')).map((li) => li.textContent), btn: bt && bt.textContent, btnH: bt && Math.round(bt.getBoundingClientRect().height),
      amt: !!d.querySelector('[data-act="fixed-amt"]'), warn: (d.querySelector('.diag-w') || {}).textContent || '', foot: Array.from(d.querySelectorAll('.diag-n')).map((x) => x.textContent) }; });
  try {
    // ── 1) 견본 가게: 홈 순서 · 경영 진단 · 이익률 안내 ──
    const c = await ctx(); const p = await c.newPage(); watch(p, 'brief');
    await p.goto(BASE + 'app.html?start=1', { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('.splash [data-act="demo"]', { timeout: 8000 }); await p.$eval('.splash [data-act="demo"]', (x) => x.click());
    await p.waitForSelector('h1.hello', { timeout: 5000 }); await sleep(1500);
    const order = await p.evaluate(() => { const scr = document.querySelector('.scr'); const kids = Array.from(scr.children); const ix = (sel) => kids.findIndex((x) => x.matches(sel));
      const dl = scr.querySelector('.date-line'); return { afterDate: dl.nextElementSibling && dl.nextElementSibling.className, hello: ix('h1.hello'), date: ix('.date-line'), week: ix('.week'), brief: ix('.brief'), ask: ix('.ask-title'),
        dWeek: getComputedStyle(scr.querySelector('.week')).getPropertyValue('--d').trim(), dBrief: getComputedStyle(scr.querySelector('.brief')).getPropertyValue('--d').trim() }; });
    ok('홈 순서: 계급 띠 → 인사 → 날짜 → 「이번 주」 달력(날짜 바로 다음) → 이번 달 브리핑 → 무엇을 도와드릴까요? · 나타나는 순서(--d) .4s → .5s', /\bweek\b/.test(order.afterDate) && order.hello < order.date && order.date + 1 === order.week && order.week < order.brief && order.brief < order.ask && order.dWeek === '.4s' && order.dBrief === '.5s', order);
    const d1 = await diag(p);
    const place = await p.evaluate(() => { const br = document.querySelector('.brief'); const kids = Array.from(br.children); const ix = (s) => kids.findIndex((x) => x.matches(s)); return { nums: ix('.home-n'), diag: ix('.diag'), dep: ix('.dep') }; });
    ok('견본 홈 브리핑: 경영 진단(장부 기준) · 줄 2~6개 · [판단 기준] 버튼 44px · 숫자 아래 · 입금 예정 위', d1 && d1.mode === 'ledger' && d1.lines.length >= 2 && d1.lines.length <= 6 && d1.btn === '[판단 기준]' && d1.btnH >= 44 && place.diag > place.nums && (place.dep < 0 || place.diag < place.dep) && /장부 기준/.test(d1.head), { d1, place });
    const mc = await p.evaluate(() => Array.from(document.querySelectorAll('.brief .mctx-s, .brief .mctx-d')).map((x) => x.textContent));
    ok('이익률 아래 「※ 월말 거래처·고정비 등 미반영 지출에 따라 달라질 수 있어요」', mc.includes('※ 월말 거래처·고정비 등 미반영 지출에 따라 달라질 수 있어요'), mc);
    const est = await p.evaluate(() => { const v = GC.bench.estMargin(GC.store.S.config, GC.store.actual(GC.store.S.ledger), GC.u.today()); const e = document.querySelector('.brief .mctx-e'); return { v, t: e && e.textContent }; });
    ok('지난달이 있는 견본: 「지난달 원가율 기준 예상 실질 이익률 약 ○○%」 보조 줄(추정치 안내와 함께)', est.v == null ? !est.t : est.t === '지난달 원가율 기준 예상 실질 이익률 약 ' + est.v + '%' && mc.some((x) => /추정치/.test(x)), est);
    for (const f of ['m', 'xl']) { await p.evaluate((f) => { document.documentElement.dataset.font = f; }, f); await sleep(200); ok('견본 홈 360px 넘침 0 (' + f + ')', (await over(p)) <= 0); }
    // v64.17 홈: 이익률 기준 한 줄 · 적기 바로 아래 「📷 영수증 사진으로 넣기」 → v64.16 소스 선택 시트
    const hm = await p.evaluate(() => { const o = document.querySelector('.brief .mctx-w > .mctx-o'); const q = document.querySelector('.scr .qform'), nb = q && q.nextElementSibling, w = document.querySelector('.scr .choices [data-act="write"]');
      return { line: o && o.textContent, first: !!o && o.parentElement.firstElementChild === o, next: nb && nb.className, txt: nb && nb.textContent, act: nb && nb.dataset.act, before: !!(nb && w && (nb.compareDocumentPosition(w) & Node.DOCUMENT_POSITION_FOLLOWING)),
        inChoices: !!(nb && nb.closest('.choices')), h: nb && Math.round(nb.getBoundingClientRect().height), w: nb && Math.round(nb.getBoundingClientRect().width), qw: q && Math.round(q.getBoundingClientRect().width) }; });
    ok('v64.17 홈 이익률 아래 맨 앞 「이익률은 사장님 인건비 빼기 전 기준(사장님 몫 포함)이에요 · 평균 23.6%」', hm.line === '이익률은 사장님 인건비 빼기 전 기준(사장님 몫 포함)이에요 · 평균 23.6%' && hm.first, hm);
    ok('v64.17 홈 qform 바로 다음 「📷 영수증 사진으로 넣기」(data-act in-photo · .choices 밖 · 「하나씩 물어보며 적기」 앞 · 높이 ≥ 44 · 가로 꽉)', /\bqr-photo\b/.test(hm.next) && hm.txt === '📷 영수증 사진으로 넣기' && hm.act === 'in-photo' && !hm.inChoices && hm.before && hm.h >= 44 && hm.w === hm.qw, hm);
    await p.click('.scr .qr-photo'); await sleep(500);
    const ps = await p.$$eval('.sh-wrap:not(.closing) [data-ps] .ct b', (bs) => bs.map((b) => b.textContent));
    ok('v64.17 「📷 영수증 사진으로 넣기」 탭 → 「📷 지금 바로 찍기」·「🖼️ 앨범에서 고르기」 소스 시트', ps.join('|') === '📷 지금 바로 찍기|🖼️ 앨범에서 고르기', ps);
    await p.evaluate(() => GC.ui.closeSheet()); await sleep(400);
    for (const th of ['dark', 'light']) for (const f of ['m', 'xl']) { await p.evaluate(([th, f]) => { GC.store.S.prefs.theme = th; GC.app.applyPrefs(); document.documentElement.dataset.font = f; }, [th, f]); await sleep(250); ok('v64.17 홈 360px 넘침 0 (' + th + ' · ' + f + ')', (await over(p)) <= 0); }
    await p.evaluate(() => { document.documentElement.dataset.font = 'm'; }); await shot(p, 'brief-home-demo');
    // ── 2) [판단 기준] 창 ──
    await p.click('.brief .diag [data-act="bench"]'); await sleep(500);
    const sh = await p.evaluate(() => { const el = document.querySelector('.sh-wrap:not(.closing)'); if (!el) return null; const t = el.textContent;
      return { title: el.querySelector('.sh-head h2').textContent, rows: el.querySelectorAll('.bn-tr:not(.bn-th)').length, me: Array.from(el.querySelectorAll('.bn-tr.me')).map((x) => x.firstElementChild.textContent), meCard: (el.querySelector('.bn-me .eyebrow') || {}).textContent,
        kosis: !!el.querySelector('a[href="https://kosis.kr/statHtml/statHtml.do?orgId=114&tblId=DT_114054_028"]'), mafra: !!el.querySelector('a[href^="https://www.mafra.go.kr/"]'), krei: !!el.querySelector('a[href="https://www.krei.re.kr/foodInfo/page/352"]'),
        src: ['국가승인통계 제114054호', '2024년 실적', '공정거래위원회', '서비스업조사', '소상공인 실태조사', '참고값', '3~4월', '±2%p', '음식점이 아닌 업종', 'DT_114054_028 지역별'].filter((x) => !t.includes(x)) }; });
    ok('[판단 기준] 창: 제목 · 내 업종(양식 · 버거 → 피자·햄버거·샌드위치) 강조 카드 · 표 17줄(전체 + 16개 업종) 중 내 업종 강조 · 판단 방법 · 비외식업 · 출처 3곳 링크 · 다른 기관에 항목별 기준이 없는 이유',
      sh && sh.title === '판단 기준' && sh.rows === 17 && sh.me.join() === '피자·햄버거·샌드위치' && /양식 · 버거 → 피자·햄버거·샌드위치 기준/.test(sh.meCard) && sh.kosis && sh.mafra && sh.krei && !sh.src.length, sh);
    for (const f of ['m', 'xl']) { await p.evaluate((f) => { document.documentElement.dataset.font = f; }, f); await sleep(200); ok('[판단 기준] 창 360px 넘침 0 (' + f + ')', (await over(p)) <= 0); }
    // v64.17 지역 참고: 지역 없음 = 전국 평균 → 충청권 → 호남권 · 지금 우리 가게 기준(사장님 인건비) 카드
    const rgv = () => p.evaluate(() => { const el = document.querySelector('.sh-wrap:not(.closing) .bn-rg'); const o = document.querySelector('.sh-wrap:not(.closing) .bn-own'); return el && { h: el.querySelector('h3').textContent, v: Array.from(el.querySelectorAll('.bn-rk div')).map((d) => d.textContent).join('|'), t: el.textContent, btn: (el.querySelector('[data-act="region-pick"]') || {}).textContent, own: o && o.textContent, ownBtn: o && !!o.querySelector('[data-act="owner-pay"]') }; });
    const g0 = await rgv();
    ok('v64.17 [판단 기준] 지역 없음 → 「지역 참고 — 전국 평균(외식업 전체)」 40.7/14.3/7.7/8.7 · 대표자·가족 16.6% · 3,138곳 · 2억 5,526만 원 · 지역 고르기 안내 · 한계 문구',
      g0 && g0.h === '지역 참고 — 전국 평균(외식업 전체)' && g0.v === '식재료비40.7%|직원 인건비14.3%|임차료7.7%|영업이익률8.7%' && g0.t.includes('대표자·가족 인건비 16.6%(대표자 13.3 · 가족 3.3) · 세금과공과 5.9% · 기타 6.0% · 3,138곳 · 연평균 매출 2억 5,526만 원') &&
      g0.t.includes('설정 → 가게 정보에서 지역을 고르면 그 권역 기준을 보여 드려요') && g0.t.includes('업종별 기준은 전국 업종 평균이에요. 지역 참고는 같은 조사의 권역별 외식업 전체 값이에요(권역×업종 수치는 공표되지 않아요).') && g0.btn === '지역 고르기', g0);
    ok('v64.17 [판단 기준] 「지금 우리 가게 기준」: 빼기 전 기준 · 평균 23.6%(7.3 + 12.7 + 3.6) · [기준 바꾸기] · 두 기준 설명', g0.own.includes('지금은 사장님 인건비 빼기 전 기준(사장님 몫 포함)이에요. 장부에 사장님 급여가 없어 남은 돈에 사장님 몫이 들어 있어요. 평균 23.6%(영업이익률 7.3% + 대표자 12.7% + 가족 3.6%)와 견줘요.') && g0.ownBtn &&
      await p.evaluate(() => { const t = document.querySelector('.sh-wrap:not(.closing)').textContent; return t.includes('사장님 인건비 빼기 전 기준(사장님 몫 포함): 장부에 사장님 급여를 안 적은 경우') && t.includes('(피자·햄버거·샌드위치면 7.3 + 12.7 + 3.6 = 23.6%)') && t.includes('사장님 인건비 뺀 뒤 순수 영업이익률 기준: 장부에 사장님 급여를 지출로 적은 경우. 공식 영업이익률(피자·햄버거·샌드위치면 7.3%)과 견줘요.') && !t.includes('장부에는 사장님 급여가 없어서'); }), g0.own);
    const pickRegion = async (k) => { await p.click('.sh-wrap:not(.closing) .bn-rg [data-act="region-pick"]'); await sleep(450); await p.click('.sh-wrap:not(.closing) [data-pick="region"][data-val="' + k + '"]'); await sleep(900); return rgv(); };
    const g1 = await pickRegion('chungcheong');
    ok('v64.17 지역 고르기(충청권) → config.region · [판단 기준] 다시 열려 36.0/16.9/8.2/8.0 · 대표자·가족 16.9%(15.2 · 1.7) · 581곳 · 2억 3,307만 원 · [지역 바꾸기]',
      (await p.evaluate(() => GC.store.S.config.region)) === 'chungcheong' && g1 && g1.h === '지역 참고 — 충청권(대전 · 세종 · 충북 · 충남) 외식업 전체' && g1.v === '식재료비36.0%|직원 인건비16.9%|임차료8.2%|영업이익률8.0%' &&
      g1.t.includes('대표자·가족 인건비 16.9%(대표자 15.2 · 가족 1.7) · 세금과공과 7.3% · 기타 6.7% · 581곳 · 연평균 매출 2억 3,307만 원') && !g1.t.includes('설정 → 가게 정보에서 지역을 고르면') && g1.btn === '지역 바꾸기', g1);
    for (const f of ['m', 'xl']) { await p.evaluate((f) => { document.documentElement.dataset.font = f; }, f); await sleep(200); ok('v64.17 [판단 기준] 지역 카드 360px 넘침 0 (' + f + ')', (await over(p)) <= 0); }
    await p.evaluate(() => { document.documentElement.dataset.font = 'm'; });
    const g2 = await pickRegion('honam');
    ok('v64.17 호남권으로 바꾸면 45.8/16.1/6.9/11.3', g2 && g2.h === '지역 참고 — 호남권(광주 · 전북 · 전남 · 제주) 외식업 전체' && g2.v === '식재료비45.8%|직원 인건비16.1%|임차료6.9%|영업이익률11.3%', g2);
    await p.click('.sh-wrap:not(.closing) .bn-own [data-act="owner-pay"]'); await sleep(450);
    const opt = await p.$$eval('.sh-wrap:not(.closing) [data-own] .ct', (xs) => xs.map((x) => x.textContent));
    await p.click('.sh-wrap:not(.closing) [data-own="include"]'); await sleep(900);
    const g3 = await rgv(); const toast = await p.evaluate(() => (document.getElementById('toast') || {}).textContent || '');
    ok('v64.17 [기준 바꾸기] → 두 선택(안 적어요 / 지출로 적어요) → include 저장 · 카드 「뺀 뒤 순수 영업이익률 기준 · 평균 7.3%」 · 토스트',
      opt.length === 2 && opt[0].startsWith('장부에 사장님 급여를 안 적어요') && opt[1].startsWith('장부에 사장님 급여를 지출로 적어요') && (await p.evaluate(() => GC.store.S.config.ownerPay)) === 'include' &&
      g3.own.includes('지금은 사장님 인건비 뺀 뒤 순수 영업이익률 기준이에요. 장부에 사장님 급여를 지출로 적고 있어요. 평균 7.3%와 견줘요.') && /이익률 기준을 사장님 인건비 뺀 뒤 순수 영업이익률 기준으로 바꿨어요/.test(toast), { opt, own: g3.own, toast });
    await p.evaluate(() => { document.documentElement.dataset.font = 'm'; }); await shot(p, 'brief-bench-sheet');
    await p.click('.sh-wrap:not(.closing) .sh-head [data-act="sheet-close"]'); await sleep(400);
    ok('[판단 기준] 창 × 로 닫힘', await p.evaluate(() => !document.querySelector('.sh-wrap:not(.closing)')));
    ok('v64.17 include 면 홈 이익률 줄 「뺀 뒤 순수 영업이익률 기준이에요 · 평균 7.3%」', (await p.evaluate(() => (document.querySelector('.brief .mctx-o') || {}).textContent)) === '이익률은 사장님 인건비 뺀 뒤 순수 영업이익률 기준이에요 · 평균 7.3%');
    await p.evaluate(() => GC.ui.go('settings')); await sleep(400);
    const st1 = await p.evaluate(() => ['region-pick', 'owner-pay'].map((a) => { const b = document.querySelector('.scr .item[data-act="' + a + '"]'); return b && b.textContent; }));
    ok('v64.17 설정 → 가게: 「지역 · 호남권(광주 · 전북 · 전남 · 제주)」 · 「사장님 인건비 기준 · 뺀 뒤 순수 영업이익률 기준」', st1[0] === '지역호남권(광주 · 전북 · 전남 · 제주)' && st1[1] === '사장님 인건비 기준사장님 인건비 뺀 뒤 순수 영업이익률 기준', st1);
    await p.click('.scr .item[data-act="region-pick"]'); await sleep(400); await p.click('.sh-wrap:not(.closing) [data-pick="region"][data-val=""]'); await sleep(500);
    ok('v64.17 설정에서 「전국 평균으로 보기」 → region 비움 · 「전국 평균(아직 고르지 않았어요)」', (await p.evaluate(() => GC.store.S.config.region)) === '' && (await p.evaluate(() => document.querySelector('.scr .item[data-act="region-pick"]').textContent)) === '지역전국 평균(아직 고르지 않았어요)');
    await p.evaluate(() => { GC.store.S.config.ownerPay = ''; GC.store.save(); GC.ui.go('home'); }); await sleep(400);
    // ── 3) 피클 진단(settings/briefing) — 견본이 아닌 장부에서만 ──
    await p.evaluate(() => { GC.store.S.demo = false; const t = GC.u.today();
      GC.bench._doc = { forDate: t, forMonth: GC.u.ym(t), basis: 'ledger', lines: [{ k: 'sales', text: '이번 달은 매출이 잘 나오고 있어요', value: '61%', note: '목표 2,500만 원' }, { k: 'food', text: '식자재비 비율은 적정 수준이에요', value: '32.6%', note: '기준 44.6%' }, { k: 'profit', text: '내 손에 남은 돈은 평균보다 많아요', value: '37.5%', note: '지난달 원가율 기준 약 21%(추정)' }], updatedAt: Date.now(), by: 'pickle' };
      GC.ui.go('home'); }); await sleep(400);
    const d2 = await diag(p); const td = await p.evaluate(() => { const t = GC.u.today(); return (+t.slice(5, 7)) + '월 ' + (+t.slice(8)) + '일'; });
    ok('피클이 오늘 쓴 진단이 있으면 그 줄을 보여 줌 · 「피클 진단 · ○월 ○일」 · [판단 기준] 그대로', d2 && d2.mode === 'pickle' && d2.head === '피클 진단 · ' + td && d2.lines.length === 3 && d2.lines[0].startsWith('이번 달은 매출이 잘 나오고 있어요 (61%)') && d2.btn === '[판단 기준]', d2);
    await p.evaluate(() => { const d = GC.bench._doc; d.forDate = GC.u.addDays(GC.u.today(), -5); GC.bench._doc = d; GC.ui.refresh(); }); await sleep(300);
    const d3 = await diag(p);
    ok('피클 진단이 5일 지났으면 앱이 셈한 진단으로', d3 && d3.mode === 'ledger' && !/피클/.test(d3.head), d3);
    await p.evaluate(() => { GC.bench._doc = null; });
    // ── 4) 장부 없는 새 사장님(setup): 업종 · 목표 매출 · 처음 넣은 고정비만으로 ──
    await p.evaluate(() => { GC.store.replace({ setup: true, demo: false, setupAt: GC.u.today(), config: Object.assign(GC.store.templateFor('cafe', []), { name: '시험 카페', goal: 20000000, fixedAmt: { 월세: 800000 } }), ledger: [] }); GC.ui.go('home'); }); await sleep(500);
    const d4 = await diag(p);
    ok('setup(카페 · 목표 2,000만 · 월세 80만, 장부 0건): 월세 4% 적정 · 고정비 비율 · 카페·디저트(커피 전문점) 평균 식자재비 39.1% · 「아직 장부가 없어…」 · [판단 기준]',
      d4 && d4.mode === 'setup' && d4.lines.length === 3 && d4.lines[0].startsWith('월세는 평소 매출에 비해 적정 수준이에요 (4%)') && /적정 8\.4% 이하 · 월 168만 원까지/.test(d4.lines[0]) && /매달 나가는 고정비는 평소 매출의 4%예요/.test(d4.lines[1]) && /카페·디저트 평균 식자재비는 매출의 39\.1%예요/.test(d4.lines[2]) && d4.foot.includes('아직 장부가 없어 목표 매출과 처음 입력한 고정비로 진단했어요') && d4.btn === '[판단 기준]', d4);
    ok('setup 홈 360px 넘침 0', (await over(p)) <= 0); await shot(p, 'brief-home-setup');
    await p.click('.brief .diag [data-act="bench"]'); await sleep(400);
    ok('setup [판단 기준]: 카페 → 커피 전문점 강조 · 가까운 업종 제과(베이커리) 안내 · 배달앱 사용료(배달 비중) 0.84% (8.8%) · 「조사에 따로 없어」 같은 틀린 안내 없음', await p.evaluate(() => { const el = document.querySelector('.sh-wrap:not(.closing)'); const kv = Array.from(el.querySelectorAll('.bn-me .bn-kv')).map((x) => x.firstElementChild.textContent + '=' + x.children[1].textContent);
      return Array.from(el.querySelectorAll('.bn-tr.me')).map((x) => x.firstElementChild.textContent).join() === '커피 전문점' && /카페 · 디저트 → 커피 전문점 기준/.test(el.querySelector('.bn-me .eyebrow').textContent) && /가까운 업종인 제과\(베이커리\)/.test(el.textContent) && kv.includes('배달앱 사용료(배달 비중)=0.84% (8.8%)') && !/따로 없어 가장 가까운/.test(el.textContent); }));
    await p.click('.sh-wrap:not(.closing) .sh-head [data-act="sheet-close"]'); await sleep(400);
    // 고정비 금액이 없으면 [월세·고정비 금액 넣기] → 항목별 금액 → config.fixedAmt
    await p.evaluate(() => { delete GC.store.S.config.fixedAmt; GC.store.save(); GC.ui.refresh(); }); await sleep(300);
    const d5 = await diag(p);
    ok('고정비 금액이 없으면 「월세 금액을 넣으면 적정한지 바로 알려 드려요」 + [월세·고정비 금액 넣기]', d5 && d5.amt && d5.foot.some((x) => x === '월세 금액을 넣으면 적정한지 바로 알려 드려요'), d5);
    await p.click('.brief .diag [data-act="fixed-amt"]'); await sleep(500);
    const q1 = await p.evaluate(() => ({ open: !document.getElementById('iv').hidden, q: document.querySelector('#ivStep .iv-q').textContent }));
    for (const k of ['1', '2', '0', '0', '0', '0', '0']) await p.click('[data-kp="' + k + '"]').catch(() => {});
    await p.click('#ivNext'); await sleep(250);
    let guard = 0; while (guard++ < 12 && await p.evaluate(() => !document.getElementById('iv').hidden)) { await p.click('#ivSkip:not([hidden]), #ivNext').catch(() => {}); await sleep(200); }
    const fa = await p.evaluate(() => GC.store.S.config.fixedAmt);
    ok('[월세·고정비 금액 넣기]: 「\'월세\'는 한 달에 얼마예요?」부터 항목별로 묻고 config.fixedAmt 에 저장 → 진단에 월세 6%', q1.open && /'월세'는\s*한 달에 얼마예요\?/.test(q1.q) && fa && fa['월세'] === 1200000 && (await diag(p)).lines[0].includes('(6%)'), { q1, fa });
    // ── 5) 가게 정보 바꾸기(온보딩과 같은 흐름): 고른 고정비마다 금액 스텝 · 미리 채움 ──
    await p.evaluate(() => { GC.store.S.config.fixedAmt = { 월세: 800000 }; GC.store.save(); GC.flows.setup({ edit: true }); }); await sleep(400);
    const names = await p.evaluate(() => { GC.ui.ivGoName('고정비 월세'); return { q: document.querySelector('#ivStep .iv-q').textContent, n: document.getElementById('kpN').textContent, skip: document.getElementById('ivSkip').textContent, lead: (document.querySelector('#ivStep .iv-lead') || {}).textContent }; });
    ok('가게 정보 바꾸기: 고정비 금액 스텝 「\'월세\'는 한 달에 얼마예요?」 · 「나중에」 · 안내 문구 · 기존 금액 80만 미리 채움', /'월세'는\s*한 달에 얼마예요\?/.test(names.q) && names.n === '800,000' && names.skip === '나중에' && names.lead === '나중에 알게 되면 적어도 돼요. 지금 넣으면 바로 진단해 드려요.', names);
    await p.evaluate(() => GC.ui.ivGoName('확인')); await sleep(200); await p.click('#ivNext'); await sleep(400);
    ok('바꾸기를 끝내도 config.fixedAmt 유지(월세 80만)', await p.evaluate(() => GC.store.S.config.fixedAmt && GC.store.S.config.fixedAmt['월세'] === 800000));
    // v64.17 인터뷰: 「지역」 → 「사장님 급여」 스텝(포스 다음 · 매달 나가는 돈 앞) · 고르면 바로 다음 · 확인 화면 · config.region / config.ownerPay 저장
    await p.evaluate(() => GC.flows.setup({ edit: true })); await sleep(400);
    const iv1 = await p.evaluate(() => { GC.ui.ivGoName('포스'); const a = document.getElementById('ivNo').textContent; GC.ui.ivGoName('지역'); const b = document.getElementById('ivNo').textContent; GC.ui.ivGoName('매달 나가는 돈'); const c = document.getElementById('ivNo').textContent; GC.ui.ivGoName('지역');
      return { order: [a, b, c].map((x) => parseInt(x, 10)), name: document.getElementById('ivName').textContent, q: document.querySelector('#ivStep .iv-q').textContent.replace(/\s+/g, ' ').trim(), lead: document.querySelector('#ivStep .iv-lead').textContent, skip: document.getElementById('ivSkip').hidden ? '' : document.getElementById('ivSkip').textContent,
        pills: Array.from(document.querySelectorAll('#ivStep .pills.grid2 [data-pick="region"]')).map((x) => x.textContent) }; });
    ok('v64.17 인터뷰 「지역」: 포스 다음 · 매달 나가는 돈 앞 · 「가게가 어느 지역에 있나요?」 · 안내 · 「나중에」 · 6개 권역(지역 부제)', iv1.order[1] === iv1.order[0] + 1 && iv1.order[2] === iv1.order[1] + 2 && iv1.name === '지역' && iv1.q === '가게가 어느 지역에 있나요?' && iv1.lead === '고르시면 그 지역 평균 기준을 함께 보여 드려요.' && iv1.skip === '나중에' &&
      iv1.pills.join('|') === '서울권서울|수도권인천 · 경기|충청권대전 · 세종 · 충북 · 충남|호남권광주 · 전북 · 전남 · 제주|경남권부산 · 울산 · 경남|경북권대구 · 강원 · 경북', iv1);
    await p.click('#ivStep [data-pick="region"][data-val="chungcheong"]'); await sleep(700);
    const iv2 = await p.evaluate(() => ({ name: document.getElementById('ivName').textContent, q: document.querySelector('#ivStep .iv-q').textContent.replace(/\s+/g, ' ').trim(), pills: Array.from(document.querySelectorAll('#ivStep [data-pick="ownerPay"]')).map((x) => x.textContent) }));
    ok('v64.17 지역 고르면 바로 「사장님 급여」: 「사장님 급여(내 인건비)를 장부에 적으세요?」 · 안 적어요 / 지출로 적어요', iv2.name === '사장님 급여' && iv2.q === '사장님 급여(내 인건비)를 장부에 적으세요?' && iv2.pills.join('|') === '안 적어요남은 돈이 사장님 몫이에요|지출로 적어요사장님 급여를 빼고 남는 돈을 봐요', iv2);
    await p.click('#ivStep [data-pick="ownerPay"][data-val="include"]'); await sleep(700);
    const iv3 = await p.evaluate(() => { const a = document.getElementById('ivName').textContent; GC.ui.ivGoName('확인'); return { after: a, rec: Array.from(document.querySelectorAll('#ivStep .receipt .r')).map((r) => r.firstElementChild.textContent + '=' + r.lastElementChild.firstChild.textContent) }; });
    await p.click('#ivNext'); await sleep(400);
    const sv = await p.evaluate(() => ({ region: GC.store.S.config.region, ownerPay: GC.store.S.config.ownerPay }));
    ok('v64.17 「사장님 급여」 고르면 다음 · 확인 화면 「지역=충청권」「사장님 급여=지출로 적어요」 · 바꾸기 → config.region chungcheong · ownerPay include', iv3.after !== '사장님 급여' && iv3.rec.includes('지역=충청권') && iv3.rec.includes('사장님 급여=지출로 적어요') && sv.region === 'chungcheong' && sv.ownerPay === 'include', { iv3, sv });
    await p.evaluate(() => GC.flows.setup({ edit: true })); await sleep(300);
    await p.evaluate(() => GC.ui.ivGoName('지역')); await p.click('#ivSkip'); await sleep(300); await p.evaluate(() => GC.ui.ivGoName('확인')); await p.click('#ivNext'); await sleep(400);
    ok('v64.17 가게 정보 바꾸기에서 「나중에」를 눌러도 저장된 지역 유지', (await p.evaluate(() => GC.store.S.config.region)) === 'chungcheong');
    // ── 6) 음식점이 아닌 업종(미용 · 일반 가게): 항목별 기준 없음 + 참고치 ──
    await p.evaluate(() => { GC.store.S.config.industryKey = 'general'; GC.store.S.config.industryName = '미용 · 일반 가게'; GC.store.save(); GC.bench.openSheet(); }); await sleep(400);
    const nf = await p.evaluate(() => { const el = document.querySelector('.sh-wrap:not(.closing)'); return { me: el.querySelector('.bn-me').textContent, rows: el.querySelectorAll('.bn-tr.me').length, all: el.textContent }; });
    ok('미용 · 일반 가게 [판단 기준]: 공식 항목별 기준 없음 · 소상공인 실태조사 2023년(소매업 9.8% · 기타 개인서비스업 32.7% · 전체 12.6%) · 한국은행 기업경영분석 2025년 결산(도매·소매 2.9% · 비제조업 4.3%) · 2024년부터 재무 항목 빠짐 · 강조 줄 없음',
      /공식적인 비용 항목별 기준이 없어요/.test(nf.me) && /소상공인 실태조사」 2023년 기준 영업이익률\(대표자 인건비 빼기 전\): 소매업 9\.8% · 기타 개인서비스업 32\.7% · 소상공인 전체 12\.6%/.test(nf.me) && /기업경영분석」 2025년 결산\(법인\) 영업이익률: 도매 · 소매 2\.9% · 비제조업 4\.3%/.test(nf.me) && /2024년 기준 조사부터 소상공인 실태조사에서 재무 항목이 빠졌어요/.test(nf.all) && nf.rows === 0, nf.me.slice(0, 200));
    ok('미용 · 일반 가게 [판단 기준] 360px 넘침 0', (await over(p)) <= 0);
    await p.click('.sh-wrap:not(.closing) .sh-head [data-act="sheet-close"]'); await sleep(300);
    ok('콘솔 오류 0', !errors.length, errors.slice(0, 5));
    await c.close();
  } catch (e) { ok('실행 중 오류 없음', false, e.stack); }
  await b.close(); server.close();
  console.log('\n' + results.filter(Boolean).length + '/' + results.length + ' 통과');
  process.exit(results.every(Boolean) ? 0 : 1);
})();
