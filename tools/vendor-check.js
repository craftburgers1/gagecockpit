// v64.51 확인: 지출 품목군 · 거래처 판정, 메모 금액 나누기, 지출 분석 3가지 보기(360 · 390px), 피클 지침 · 프롬프트
// 실행: 저장소 폴더에서 node tools/vendor-check.js [스크린샷 폴더] — LIVE=https://gagecockpit.com/ 을 주면 배포된 화면을 확인
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8811, LIVE = process.env.LIVE || '', BASE = LIVE || `http://localhost:${PORT}/`, SHOTS = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(q.url, BASE).pathname).slice(1) || 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const results = [];
const ok = (name, pass, info) => { results.push(!!pass); console.log((pass ? 'PASS ' : 'FAIL ') + name + (info !== undefined && !pass ? '  — ' + JSON.stringify(info) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const BIG = '[쿠팡] 맥케인 3/8 스트레이트컷 감자튀김(냉동) 1개 40,200원, TYP 비닐 컵캐리어 2구 1000매 1개 29,900원, 코카콜라 제로 레몬라임 1개 36,670원, 배송비 0원 (쿠팡 주문 14104794475929)';
const TWO = '[쿠팡] 맥케인 감자튀김 2개 80,400원, 코카콜라 제로 1개 37,320원 (쿠팡 주문 12345678901234)';
const NOAMT = '토마토3kg×2, 모짜렐라, 레겐스부르거×2';
const S = 'store', P = 'personal';
// 12월(지난달 · 완결) · 11월(견줄 달)
const LEDGER = [['sales', '2026-12-05', '홀 매출', 9000000, '포스'],
  ['variable', '2026-12-02', '쿠팡 식자재/소모품', 106770, BIG, S], ['variable', '2026-12-03', '쿠팡 식자재/소모품', 117720, TWO, S], ['variable', '2026-12-04', '코스트코', 52000, '스프라이트 355ml 2박스', S],
  ['variable', '2026-12-04', '코스트코', 31000, '코스트코 중앙점', S], ['variable', '2026-12-05', '식자재', 50000, NOAMT, S], ['variable', '2026-12-16', '주류', 154000, '[A주류도매] 생맥주 20L 1통 154,000원', S],
  ['variable', '2026-12-16', 'B맥주업체', 88000, '[B맥주업체] 소주 1박스', S], ['variable', '2026-12-20', '탄산음료', 24000, '[C식자재마트] 콜라 1.5L 12개 24,000원', S], ['variable', '2026-12-21', '꽃', 15000, '장미 포장 포함', S],
  ['fixed', '2026-12-01', '월세', 2000000, '12월 매장 월세', S], ['variable', '2026-12-22', '광고비', 70000, '치즈버거 사진 촬영', S], ['variable', '2026-12-10', '외식', 33000, '가족 저녁', P], ['variable', '2026-12-11', '쿠팡', 20000, '양말', P],
  ['variable', '2026-11-16', '주류', 100000, '[A주류도매] 생맥주', S]];

(async () => {
  // ── 파일 ──
  if (!LIVE) {
    const src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'); const AG = src('ai-agent.txt'), D2 = src('2d.html');
    ok('js/items.js: app.html(store.js 앞) · 셸', /js\/items\.js"><\/script>\s*<script src="js\/store\.js"/.test(src('app.html')) && src('sw.js').includes("'js/items.js'"));
    const emb = (/id="ai-agent-instructions">([\s\S]*?)<\/script>/.exec(D2) || [])[1] || ''; ok('ai-agent.txt = 2d.html 사본', emb.trim() === AG.trim());
    const LINE = '지출은 품목군 하나로 모으고 메모 맨 앞에 [거래처]를 적어 주세요.'; ok('짧은 프롬프트 한 문장이 네 곳에 똑같이', ['js/auto.js', 'soloPickle.js', '2d.html', '3d.html'].every((f) => src(f).split(LINE).length === 2));
  }
  if (!LIVE) await new Promise((r) => server.listen(PORT, r));
  const b = await chromium.launch(); const errors = [];
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOTS ? 2 : 1, locale: 'ko-KR', timezoneId: 'Asia/Seoul', serviceWorkers: 'block' });
  await c.route((u) => !u.href.startsWith(BASE) && !/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname), (r) => r.abort());
  await c.addInitScript(() => { try { localStorage.setItem('soloInstallTipSeen', '1'); localStorage.setItem('soloTourDoneV1', '1'); } catch (e) {} });
  const p = await c.newPage(); await p.clock.setFixedTime(new Date('2027-01-15T10:00:00+09:00')); p.setDefaultTimeout(6000);
  p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (/error|warning/.test(m.type()) && !/Failed to load resource|net::ERR|Service Worker registration/.test(m.text())) errors.push(m.text()); });
  await p.goto(BASE + 'app.html?start=1', { waitUntil: 'domcontentloaded' }); await p.waitForSelector('[data-act="demo"]', { timeout: 30000 }); await p.click('[data-act="demo"]'); await p.waitForSelector('h1.hello'); await sleep(500);
  const demo = await p.evaluate(() => ['store', 'personal'].map((sc) => { const p1 = { sc }; return document.createElement('div').innerHTML = GC.screens.analysis.render(p1); }).every((h) => h.includes('품목군별')));
  ok('견본 가게도 품목군별이 기본', demo);

  // ── 판정 ──
  const G = [['식자재', '콜라 1박스', '탄산음료'], ['식자재', '제로콜라 30개', '탄산음료'], ['쿠팡 식자재/소모품', '코카콜라 제로 레몬라임 1개', '탄산음료'], ['코스트코', '스프라이트', '탄산음료'], ['식자재', '트레비 탄산수', '탄산음료'], ['식자재', '토닉워터', '탄산음료'],
    ['식자재', '오렌지주스 1L', '주스/음료'], ['식자재', '생수 2L 6개', '주스/음료'], ['B맥주업체', '소주 1박스', '주류'], ['A주류도매(맥주)', '', '주류'], ['주류', '', '주류'], ['식자재', '한돈 삼겹살', '육류/패티'], ['식자재', '버거번 30개', '빵/번'], ['식자재', '모짜렐라 치즈', '치즈/유제품'],
    ['식자재', '국내산 양상추 12개', '야채/과일'], ['식자재', '토마토 소스', '소스/조미료'], ['식자재', '해쉬브라운감자 640g', '냉동/튀김'], ['식자재', '', '기타 식자재'], ['원두', '', '기타 식자재'], ['식자재', '감자튀김 봉투 1000매', '소모품/포장재'], ['포장재', '', '소모품/포장재'],
    ['배달앱 수수료', '배민', '배달수수료'], ['월세', '', '임대료'], ['인건비', '치킨 담당 알바', '인건비'], ['관리비', '', '관리비/공과금'], ['통신비', '', '관리비/공과금'], ['카드 수수료', '', '기타'], ['광고비', '치즈버거 사진', '기타'], ['포스기임대료', '', '기타'],
    ['꽃', '장미 포장 포함', '꽃'], ['시술 재료', '', '시술 재료'], ['판매 상품', '컵', '판매 상품'], ['원단', '린넨', '원단'], ['식비', '치킨', '식비'], ['육류/패티', '콜라', '육류/패티']];
  const gg = await p.evaluate((G) => G.map(([category, memo]) => GC.items.itemGroupOf({ category, memo, amount: 1000 })), G);
  ok('품목군 판정 ' + G.length + '가지', G.every((x, i) => x[2] === gg[i]), G.map((x, i) => [x, gg[i]]).filter(([x, g]) => x[2] !== g));
  const V = [[{ memo: '[A주류도매] 생맥주' }, 'A주류도매'], [{ memo: ' ［B맥주업체］ 소주' }, 'B맥주업체'], [{ memo: '(지난달 복사) [C식자재마트] 양파' }, 'C식자재마트'], [{ vendor: '온라인몰', memo: '[마트] 양파' }, '온라인몰'], [{ memo: '감자 (쿠팡 주문 123)' }, '쿠팡'], [{ category: '네이버 식자재/소모품', memo: '' }, '네이버페이'],
    [{ category: '코스트코', memo: '치즈' }, '코스트코'], [{ category: '식자재', memo: '양파' }, '거래처 미기록'], [{ category: '광고비', memo: '쿠팡이츠 광고' }, '거래처 미기록'], [{ memo: '[스무 글자를 훌쩍 넘겨 버리는 아주아주 긴 설명 글] 양파' }, '거래처 미기록'], [{ memo: '양파 [A주류도매]' }, '거래처 미기록'], [{ memo: '[Web발신] 승인' }, '거래처 미기록']];
  const vv = await p.evaluate((V) => V.map(([e]) => GC.items.vendorOf(e)), V); ok('거래처 판정 ' + V.length + '가지', V.every((x, i) => x[1] === vv[i]), vv);
  // ── 메모 금액 나누기 ──
  const sp = await p.evaluate(([BIG, TWO, NOAMT]) => { const s = (amount, memo, category) => { const r = GC.items.split({ category: category || '쿠팡 식자재/소모품', memo, amount }); return Object.assign(Object.fromEntries(r.parts), { mixed: r.mixed, sum: r.parts.reduce((a, x) => a + x[1], 0) }); };
    return { big: s(106770, BIG), two: s(117720, TWO), no: s(50000, NOAMT, '식자재'), disc: s(17001, '감자튀김 10,000원, 콜라 10,000원, 할인 -2,999원'), mul: s(28640, '해쉬브라운감자 640g 8개 (3,580원×8, 노브랜드, 신한카드)', '식자재'), x: s(35800, '감자튀김 3,580원×8, 콜라 7,160원'), one: s(60000, '고기·패티 50,000원, 치즈 10,000원', '식자재'), sign: s(9000, '감자 40,200원 콜라', '식자재'),
      groups: GC.store.itemGroups([{ category: '쿠팡 식자재/소모품', memo: BIG, amount: 106770 }]) }; }, [BIG, TWO, NOAMT]);
  ok('106,770원 = 냉동/튀김 40,200 · 탄산음료 36,670 · 소모품/포장재 29,900', sp.big['냉동/튀김'] === 40200 && sp.big['탄산음료'] === 36670 && sp.big['소모품/포장재'] === 29900 && !sp.big.mixed && Object.fromEntries(sp.groups)['탄산음료'] === 36670, sp);
  ok('117,720원 = 감자튀김 80,400 · 탄산음료 37,320', sp.two['냉동/튀김'] === 80400 && sp.two['탄산음료'] === 37320, sp.two);
  ok('할인은 비율대로 · 합 = 결제금액 · 단가×수량 · 「고기·패티」는 한 품목', sp.disc.sum === 17001 && Math.abs(sp.disc['냉동/튀김'] - sp.disc['탄산음료']) <= 1 && sp.mul['냉동/튀김'] === 28640 && sp.x['냉동/튀김'] === 28640 && sp.x['탄산음료'] === 7160 && sp.one['육류/패티'] === 50000, sp);
  ok('금액 없이 섞이면 나누지 않고 첫 품목에 전액 + 표시', sp.no['야채/과일'] === 50000 && sp.no.mixed && sp.no.sum === 50000, sp.no);
  const kw = await p.evaluate(() => [soloSearch.itemKeyword({ memo: '[쿠팡] 코카콜라 제로 레몬라임 48개 36,670원', category: '탄산음료' }), soloSearch.chipWord('[쿠팡] 코카콜라 제로')]); ok('최저가 검색어 · 칩은 [거래처]를 건너뜀', kw[0] === '코카콜라 제로 레몬라임' && kw[1] === '코카콜라', kw);
  const big = await p.evaluate(() => GC.items.STD.map((n) => [n, GC.bench.groupOf(n), GC.tools.account ? GC.tools.account({ category: n, memo: '' }) : '']));
  ok('표준 품목군이 경영 진단 대분류에도 맞게(식자재 · 음료 · 주류 · 소모품 → 식자재·소모품)', big.slice(0, 11).every((x) => x[1] === '식자재·소모품') && big.slice(11).map((x) => x[1]).join() === '배달·광고,임대·관리·공과,인건비,임대·관리·공과,기타', big);

  // ── 입력 창 ──
  await p.evaluate((L) => { let i = 0; const S = GC.store.S; GC.store.replace({ setup: true, demo: false, setupAt: '2026-09-01', seen: {}, prefs: S.prefs, auto: { last: '2027-01-15', batches: [] },
    config: Object.assign(GC.store.templateFor('western'), { name: '행복버거' }), ledger: L.map(([type, date, category, amount, memo, scope]) => Object.assign({ id: String(1700000000000 + i++), by: 'owner', createdAt: 1, type, date, category, amount, memo }, scope ? { scope } : {})) }); GC.ui.home(); }, LEDGER);
  const inn = await p.evaluate(() => { const T = '가게콕핏 자동입력\n2027-01-10 | 지출 | 소모품/포장재 | 29900 | [쿠팡] 컵캐리어 29,900원\n2027-01-10 | 지출 | 기타 식자재 | 9000 | [마트] 대란 9,000원'; const r = GC.auto.parse(T).rows; const a = GC.auto.ingest(r, 'pickle'), d = GC.auto.ingest(GC.auto.parse(T).rows, 'pickle');
    return { cats: r.map((x) => x.category), memo: r[0].memo, n: a.n, dup: d.dup, before: GC.store.month('2026-12').store }; });
  ok('피클 입력: 표준 품목군 이름 그대로 저장 · [거래처] 메모 그대로 · 두 번 넣으면 빠짐', inn.cats.join() === '소모품/포장재,기타 식자재' && inn.memo.startsWith('[쿠팡] ') && inn.n === 2 && inn.dup === 2, inn);

  // ── 화면 ──
  const keep = await p.evaluate(() => JSON.stringify([GC.store.S.ledger, GC.store.S.config]));
  const shot = async (n, full) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await sleep(900); await p.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: !!full }); } };
  const view = () => p.evaluate(() => ({ on: [...document.querySelectorAll('.an-v button')].map((x) => x.textContent + (x.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(), h: (document.querySelector('.card-s h2') || {}).textContent, eb: (document.querySelector('.card-s .eyebrow') || {}).textContent,
    bars: [...document.querySelectorAll('.card-s .bar-r')].map((x) => x.querySelector('.bl').innerText.replace(/\s+/g, ' ')), food: (document.querySelector('.an-food') || {}).innerText || '', t: document.querySelector('#view').innerText }));
  const sheet = () => p.evaluate(() => { const s = [...document.querySelectorAll('.sh-wrap:not(.closing)')].pop(); return s ? s.innerText.replace(/\s+/g, ' ') : ''; });
  await p.evaluate(() => GC.ui.go('analysis', { k: '2026-12', sc: 'store' })); await sleep(400);
  let v = await view(); const sum = await p.evaluate(() => GC.store.month('2026-12').store);
  ok('기본 = 품목군별 · 합계 그대로', v.on === '품목군별*,거래처별,항목별' && v.eb.includes(sum.toLocaleString('ko-KR')) && v.h === '임대료에 가장 많이 쓰셨어요.', v);
  ok('주류는 거래처가 달라도 한 묶음(2건 24만 · 지난달보다)', v.bars.some((x) => /^주류 2건 지난달보다 14만 원 더 썼어요 24만 원/.test(x)) && v.bars.some((x) => x.startsWith('꽃 1건')), v.bars);
  ok('재료비 패널: 콜라 · 스프라이트가 탄산음료로(36,670+37,320+52,000+24,000 = 15만) · 소모품 없음 · 섞인 1건 안내', /탄산음료\s*15만 원/.test(v.food) && !v.food.includes('소모품/포장재') && v.food.includes('금액 없이 섞여 적힌 1건은 첫 품목으로 넣었어요'), v.food);
  ok('고정비 · 변동비, 크게 나눠 보면 그대로', v.t.includes('고정비 · 변동비') && v.t.includes('크게 나눠 보면')); await shot('group-390', true);
  await p.click('[data-act="an-pick"][data-c="주류"]'); await sleep(400); let s = await sheet();
  ok('품목군 시트: 항목별 · 거래처별', /주류.*2건 · 242,000원.*항목별.*주류 1건.*B맥주업체 1건.*거래처별.*A주류도매 1건.*B맥주업체 1건/.test(s), s); await shot('group-sheet-390');
  await p.click('[data-act="go-list-by"]'); await sleep(400);
  const li = () => p.evaluate(() => ({ n: document.querySelectorAll('#lr .item').length, t: document.querySelector('#view').innerText })); let l = await li();
  ok('내역 모두 보기 → 주류 2건만', l.n === 2 && l.t.includes('주류만 보는 중'), l); await p.click('[data-act="list-cat-off"]'); await sleep(300); ok('모두 보기 → 풀림', (await li()).n > 2);
  await p.click('.bar [data-act="back"]'); await sleep(300);
  await p.click('[data-act="an-v"][data-v="vendor"]'); await sleep(300); v = await view();
  ok('거래처별: 쿠팡이 가장 많음 · 미기록은 맨 뒤 · 안내 한 줄', v.h === '쿠팡에서 가장 많이 사셨어요.' && v.bars[0].startsWith('쿠팡 2건') && v.bars[v.bars.length - 1].startsWith('거래처 미기록') && v.t.includes('메모 맨 앞에 [거래처]로 적힌 지출부터 거래처별로 묶여요.'), v); await shot('vendor-390', true);
  await p.click('[data-act="an-pick"][data-c="코스트코"]'); await sleep(400); s = await sheet(); ok('거래처 시트: 품목군별 + 내역 버튼', /코스트코.*2건 · 83,000원.*품목군별.*탄산음료 1건.*내역 모두 보기/.test(s), s); await shot('vendor-sheet-390');
  await p.click('[data-act="go-list-by"]'); await sleep(400); l = await li(); ok('거래처 내역 → 코스트코 2건만', l.n === 2, l); await p.click('.bar [data-act="back"]'); await sleep(300);
  await p.click('[data-act="an-v"][data-v="cat"]'); await sleep(300); v = await view(); ok('항목별: 예전 그대로(장부 항목 이름)', v.bars.some((x) => x.startsWith('쿠팡 식자재/소모품 2건')) && v.bars.some((x) => x.startsWith('B맥주업체 1건')), v.bars); await shot('cat-390');
  await p.click('[data-act="an-cat"][data-c="주류"]'); await sleep(400); ok('항목 시트 그대로', (await sheet()).includes('주류 내역 모두 보기')); await p.keyboard.press('Escape'); await sleep(400);
  await p.click('[data-act="an-sc"][data-v="personal"]'); await sleep(300); await p.click('[data-act="an-v"][data-v="group"]'); await sleep(300); v = await view(); ok('개인 지출도 세 가지 보기 · 모르는 항목은 이름 그대로', v.on.startsWith('품목군별*') && v.bars[0].startsWith('외식 1건') && !v.food, v.bars);
  await p.click('[data-act="an-pick"][data-c="외식"]'); await sleep(350); await p.click('[data-act="go-list-by"]'); await sleep(350); l = await li(); ok('개인 내역 → 1건', l.n === 1, l); await p.click('.bar [data-act="back"]'); await sleep(300);
  for (const w of [360, 390]) for (const font of ['m', 'xl']) for (const vw of ['group', 'vendor', 'cat']) {
    await p.setViewportSize({ width: w, height: 844 }); await p.evaluate(([f, vw]) => { document.documentElement.dataset.font = f; GC.ui.current().p.sc = 'store'; GC.ui.current().p.v = vw; GC.ui.refresh(); }, [font, vw]); await sleep(120);
    const o = await p.evaluate(() => { const bt = [...document.querySelectorAll('.an-v button')]; return { over: document.documentElement.scrollWidth - innerWidth, row: new Set(bt.map((x) => Math.round(x.getBoundingClientRect().top))).size, fit: bt.every((x) => x.scrollWidth <= x.clientWidth && x.clientHeight >= 44 && x.clientHeight < 70), bar: [...document.querySelectorAll('.bl')].every((x) => x.scrollWidth <= x.clientWidth + 1) }; });
    ok(w + 'px 글씨 ' + font + ' ' + vw + ': 버튼 3개 한 줄 · 넘침 0', o.over <= 0 && o.row === 1 && o.fit && o.bar, o); if (w === 360 && font === 'm' && vw === 'group') await shot('group-360');
  }
  await p.evaluate(() => { document.documentElement.dataset.font = 'm'; });
  ok('보기만 했을 뿐 장부 · 설정은 한 글자도 안 바뀜', (await p.evaluate(() => JSON.stringify([GC.store.S.ledger, GC.store.S.config]))) === keep);
  // 용돈기입장은 전환 없음
  await p.evaluate(() => { GC.store.S.config = Object.assign(GC.store.templateFor('pocket'), { name: '내 용돈기입장' }); GC.store.S.config.mode = 'pocket'; GC.ui.go('analysis', { k: '2026-12', sc: 'store' }); }); await sleep(300);
  v = await view(); ok('용돈기입장: 전환 버튼 없음 · 항목 그대로', v.on === '' && v.bars.length > 0 && !v.food, v.on);
  // 피클 안내 · 지침
  const ag = await p.evaluate(async () => ({ g: GC.auto.guideHtml(), t: await (await fetch('ai-agent.txt', { cache: 'no-store' })).text() }));
  ok('ai-agent.txt v64: 5-1 지출 정리 · 표준 품목군 16개 · [거래처] · ÷2 금지 · 14번 점검', ag.t.includes('(v64 · 2026-12-31 ·') && ag.t.includes('5-1. 지출 정리 — 품목군 × 거래처') && (await p.evaluate((t) => GC.items.STD.every((n) => t.includes('| ' + n + ' |')), ag.t)) && ag.t.includes('| 주류 | 88000 | [B맥주업체] 소주 1박스 88,000원') && /6\) 지출을 적었다면/.test(ag.t));
  await p.evaluate(() => { GC.store.S.config = Object.assign(GC.store.templateFor('western'), { name: '행복버거' }); }); const gh = await p.evaluate(() => GC.auto.guideHtml()); ok('앱 안 「피클이 읽을 안내」에도 품목군·거래처', gh.includes('<b>품목군·거래처</b>') && gh.includes('÷2 금지') && gh.includes('[거래처명]'));
  ok('콘솔 에러 0', !errors.length, errors);
  await b.close(); server.close();
  console.log('\n' + results.filter(Boolean).length + '/' + results.length + ' 통과'); process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
