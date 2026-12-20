// v63 통합판 화면 흐름 확인(Playwright · 360px). 실행: 저장소 폴더에서 node tools/app-check.js [스크린샷 폴더] — 실패가 하나라도 있으면 exit 1
// 소개(index.html) → 「무료로 가게콕핏 시작하기」 → 피클 설치 확인 → 바로 입장 → 컨시어지 시작 화면 → 견본 가게 → 첫 화면
// → 돈 적기 인터뷰(한 화면에 질문 하나) 끝까지 → 장부 한 줄 늘어남 → 더보기의 「더 많은 기능」(초대·이용권 카드 열림)
// → /?by=pickle 은 소개를 건너뛰고 피클 입력 창 → 붙여 넣은 줄이 by:'pickle' 로 들어감 → ?mode=pocket 기억 · ?testgate=1 미리보기
// 콘솔 오류(console.error · pageerror)는 0이어야 한다. 바깥 CDN 은 끊고(가짜 성공 없음), Firebase SDK 는 FIREBASE_DIR(npm firebase@10.7.1)이
// 있으면 그 파일로 대신 준다 — 없으면 SDK 를 못 불러 로그인 버튼에 안내 문구가 뜨는 것까지만 본다.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8768, BASE = `http://localhost:${PORT}/gagecockpit/`, SHOTS = process.argv[2];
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

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const b = await chromium.launch();
  const errors = [];
  async function ctx(opts = {}) {
    const c = await b.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOTS ? 2 : 1, locale: 'ko-KR', reducedMotion: opts.reduce ? 'reduce' : 'no-preference' });
    await c.route(/^https?:\/\/(?!localhost)/, (route) => {
      const m = /^https:\/\/www\.gstatic\.com\/firebasejs\/10\.7\.1\/(firebase-(?:app|auth|firestore)\.js)$/.exec(route.request().url());
      if (m && FB) return route.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(FB, m[1])) });
      // Firebase 로그인 확인 요청 등은 끊는다(시험 기기에는 계정이 없음)
      return route.abort();
    });
    await c.addInitScript(() => { try { localStorage.setItem('soloInstallTipSeen', '1'); localStorage.setItem('soloTourDoneV1', '1'); } catch (e) {} });
    return c;
  }
  const watch = (p, tag) => {
    p.on('pageerror', (e) => errors.push(tag + ' pageerror ' + e.message));
    p.on('console', (m) => { if (m.type() !== 'error') return; const t = m.text();
      // 시험 환경이 일부러 끊은 바깥 요청(글꼴·CDN·Firebase 서버)은 앱 오류가 아니다
      if (/Failed to load resource|net::ERR_FAILED|ERR_BLOCKED|firestore\.googleapis|identitytoolkit|securetoken|googleapis\.com/.test(t)) return;
      errors.push(tag + ' console ' + t); });
  };
  const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png') }); };
  try {
    const c = await ctx(); const p = await c.newPage(); watch(p, 'flow');
    // 1) 소개
    await p.goto(BASE, { waitUntil: 'domcontentloaded' }); await sleep(800);
    const intro = await p.evaluate(() => ({ h1: [...document.querySelectorAll('.hero h1 > span')].map((s) => s.textContent).join('|'), kok: !!document.querySelector('svg.kok, .kok'),
      paper: getComputedStyle(document.body).backgroundColor, over: document.documentElement.scrollWidth - innerWidth,
      pro: [...document.querySelectorAll('a')].filter((a) => /무료로 가게콕핏 시작하기/.test(a.textContent)).map((a) => a.getAttribute('href')),
      pocket: [...document.querySelectorAll('a')].filter((a) => a.getClientRects().length && /용돈기입장/.test(a.textContent)) /* v64.15 보완: 숨은 용돈기입장 인트로 제외 */.map((a) => a.getAttribute('href')) }));
    ok('소개 = 원래 인트로(3줄 제목 · 콕냥 · 종이색 · 가로 넘침 0)', intro.h1 === '완전자동 딸깍|가계부, 근태앱|가게콕핏' && intro.kok && intro.paper === 'rgb(244, 241, 236)' && intro.over === 0, intro);
    ok('소개 버튼: PRO → app.html?mode=pro&start=1&intro=1 · 용돈기입장 → app.html?mode=pocket&start=1', intro.pro.length === 2 && intro.pro.every((h) => h === 'app.html?mode=pro&start=1&intro=1') && intro.pocket.every((h) => h === 'app.html?mode=pocket&start=1'), intro);
    await shot(p, '1-intro');
    // 2) 시작 → 피클 설치 확인 → 바로 입장
    await p.click('a.btn-primary'); await p.waitForSelector('#v6214Ask:not([hidden])', { timeout: 5000 }); await sleep(1600);
    ok('시작 → app.html · 「피클 AI 설치하셨나요?」 · 주소에서 intro 지움', /\/app\.html\?mode=pro&start=1$/.test(p.url()) && await p.$eval('#v6214T1', (h) => h.getAttribute('aria-label')) === '피클 AI 설치하셨나요?', p.url());
    await shot(p, '2-pickle-ask');
    await p.click('#v6214Ask .p1 [data-a="go"]'); await sleep(900);
    ok('바로 입장 → 확인 화면 닫힘', !(await p.$('#v6214Ask')));
    // 3) 컨시어지 시작 화면
    await p.waitForSelector('.splash [data-act="demo"]', { timeout: 8000 });
    const wel = await p.evaluate(() => ({ login: !!document.querySelector('[data-act="login"]'), err: (document.querySelector('.splash .err') || {}).textContent || '' }));
    ok('시작 화면: 구글 로그인 + 견본 둘러보기' + (FB ? ' (Firebase SDK 불러옴 · 안내 문구 없음)' : ''), wel.login && (!FB || !wel.err), wel);
    await shot(p, '3-welcome');
    await p.click('[data-act="demo"]'); await p.waitForSelector('h1.hello', { timeout: 5000 }); await sleep(1500);
    const home = await p.evaluate(() => ({ hello: document.querySelector('h1.hello').textContent, brief: !!document.querySelector('.brief .big'), ask: (document.querySelector('.ask-title') || {}).textContent,
      choices: [...document.querySelectorAll('.choices .choice b')].map((x) => x.textContent), tiles: document.querySelectorAll('.tiles2 .tile2').length, week: document.querySelectorAll('.week .wk-d').length, over: document.documentElement.scrollWidth - innerWidth, n: JSON.parse(localStorage.getItem('gcc.v1') || localStorage.getItem(Object.keys(localStorage).find((k) => /^gcc/.test(k)) || '') || '{}').ledger?.length || 0 }));
    ok('첫 화면: 인사 → 남은 돈 한 줄 → 「무엇을 도와드릴까요?」 → 큰 버튼 + 타일 4 + 이번 주 7칸', /사장님/.test(home.hello) && home.brief && home.ask === '무엇을 도와드릴까요?' && home.choices[0] === '하나씩 물어보며 적기' && home.tiles === 4 && home.week === 7 && home.over === 0, home);
    await shot(p, '4-home');
    const before = await p.evaluate(() => GC.store.S.ledger.length);
    // 4) 돈 적기 인터뷰
    await p.click('[data-act="write"]'); await p.waitForSelector('#iv:not([hidden])');
    await p.click('#ivStep .pill[data-val="out"]'); await sleep(700);
    ok('인터뷰 2번째 질문 「어디에 쓰신 돈이에요?」', /어디에 쓰신 돈/.test(await p.textContent('#ivStep')));
    await shot(p, '5-iv-where');
    await p.click('#ivStep .pill[data-pick="pickcat"]:not([data-val^="new|"])'); await sleep(700);
    await p.click('#ivStep [data-kp="+10000"]'); await p.click('#ivStep [data-kp="+10000"]'); await sleep(200);
    ok('금액 판 「2만 원」으로 읽어 줌', /2만/.test(await p.textContent('#kpR')), await p.textContent('#kpR'));
    await shot(p, '6-iv-amount');
    await p.click('#ivNext'); await sleep(700);
    await p.click('#ivStep .pill[data-val="today"]'); await sleep(700);
    await p.fill('#ivStep input[data-k="memo"]', '통합 확인 메모'); await p.click('#ivNext'); await sleep(700);
    ok('확인 화면 「이렇게 적을게요.」', /이렇게 적을게요/.test(await p.textContent('#iv')));
    await shot(p, '7-iv-confirm');
    await p.click('#ivNext'); await sleep(900);
    const after = await p.evaluate(() => { const L = GC.store.S.ledger; const e = L[L.length - 1]; return { n: L.length, e: { type: e.type, amount: e.amount, memo: e.memo, date: e.date, scope: e.scope } }; });
    ok('장부에 한 줄 적힘(지출 20,000원 · 오늘 · 메모)', after.n === before + 1 && after.e.amount === 20000 && after.e.memo === '통합 확인 메모' && after.e.type !== 'sales', after);
    await shot(p, '8-iv-done');
    await p.evaluate(() => { GC.ui.closeSheet && GC.ui.closeSheet(); GC.ui.home(); }); await sleep(800);
    // 5) 더보기 → 더 많은 기능
    await p.click('[data-act="more"]'); await sleep(900);
    const more = await p.evaluate(() => ({ labels: [...document.querySelectorAll('.sec-label')].map((x) => x.textContent), rows: [...document.querySelectorAll('.sh-wrap .mrow b')].map((x) => x.textContent) }));
    const want = ['초대코드 · 이용권 · 내 계급', '사장님 게시판', '3D 가게', '꾸미기', '스티커 샵', '구글 시트 · 드라이브', '언어 · 세부 설정', '홈 화면에 추가', 'AI 비서 지침', '예전 가계부 화면', '직원관리', '달력', '장부 내역', '지출 분석', '복식장부', '영수증함', '지난 장부 채우기', '자동 입력', '설정'];
    const miss = want.filter((w) => !more.rows.includes(w));
    ok('더보기: 컨시어지 기능 + 「더 많은 기능」(원래 앱 기능) 모두 있음', more.labels.includes('더 많은 기능') && !miss.length, { miss, labels: more.labels });
    await shot(p, '9-more');
    await p.click('.sh-wrap .mrow[data-m="invite"]'); await p.waitForSelector('.rk-hero', { timeout: 4000 }); await sleep(400);
    ok('초대코드 · 이용권 → 「내 계급」 화면(soloInvite 계산)', /계급/.test(await p.textContent('.rk-hero')) && (await p.$$('.rk-step')).length === 19);
    await shot(p, '10-invite');
    await p.evaluate(() => GC.ui.home()); await sleep(500);
    // 5-1) 영수증 사진 → 인터뷰 없이 지시문 복사 + 공유 시트(navigator.share 는 가짜로 바꿔 둠)
    await p.evaluate(() => { GC.ui.closeSheet(); GC.ui.closeSheet(); });  await sleep(400);
    const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    const mock = (mode) => p.evaluate((mode) => {
      window.__sh = []; window.__clip = '';
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.__clip = t; } } });
      if (mode === 'none') { Object.defineProperty(navigator, 'share', { configurable: true, value: undefined }); return; }
      let first = true;
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: (d) => !!(d && d.files && d.files.length) });
      Object.defineProperty(navigator, 'share', { configurable: true, value: async (d) => {
        window.__sh.push({ n: d.files.length, type: d.files[0].type, title: d.title, text: d.text });
        if (mode === 'deny' && first) { first = false; throw new DOMException('no gesture', 'NotAllowedError'); }
      } });
    }, mode);
    // v64.16: 「영수증 사진」 → 소스 선택 시트(📷 지금 바로 찍기 = capture=environment 한 장 / 🖼️ 앨범에서 고르기 = 여러 장) → filechooser
    const files = (n) => Array.from({ length: n }, (_, i) => ({ name: 'r' + i + '.png', mimeType: 'image/png', buffer: PNG }));
    const viaSource = async (src, n) => {
      await p.waitForSelector('.sh-wrap:not(.closing) [data-ps="cam"]', { timeout: 3000 });
      const btns = await p.$$eval('.sh-wrap:not(.closing) [data-ps] .ct b', (bs) => bs.map((b) => b.textContent));
      const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('.sh-wrap:not(.closing) [data-ps="' + src + '"]')]);
      const el = fc.element(), info = { btns, multi: fc.isMultiple(), accept: await el.getAttribute('accept'), capture: await el.getAttribute('capture') };
      await fc.setFiles(files(n)); await sleep(800); return info;
    };
    const pickPhotos = async (n, src) => {
      await p.evaluate(() => { GC.ui.closeSheet(); GC.tools.intake(); }); await sleep(500);
      const sub = await p.textContent('.sh-wrap:not(.closing) [data-act="in-photo"]');
      await p.click('.sh-wrap:not(.closing) [data-act="in-photo"]'); await sleep(300);
      return Object.assign({ sub }, await viaSource(src, n));
    };
    const n0 = await p.evaluate(() => GC.store.S.ledger.length);
    const state = () => p.evaluate(() => ({ iv: !document.getElementById('iv').hidden, sh: window.__sh, clip: window.__clip, toast: (document.getElementById('toast') || {}).textContent || '', rp: !!document.querySelector('.sh-wrap:not(.closing) [data-rp]') }));
    await mock('ok'); const f1 = await pickPhotos(2, 'album'); const r1 = await state();
    ok('영수증 사진 부제 그대로 → 소스 선택 시트 「📷 지금 바로 찍기」·「🖼️ 앨범에서 고르기」', /피클에게 바로 보내 장부에 적어요/.test(f1.sub) && f1.btns.join('|') === '📷 지금 바로 찍기|🖼️ 앨범에서 고르기', f1);
    ok('앨범에서 고르기 → image/* · 여러 장 · capture 없음', f1.multi && f1.accept === 'image/*' && f1.capture === null, f1);
    ok('사진 고르면 인터뷰로 안 감 · 짧은 글(2~3줄) 클립보드 복사', !r1.iv && r1.clip.length < 300 && r1.clip.includes('https://craftburgers1.github.io/gagecockpit/?by=pickle') && r1.clip.includes('앱 안에 있는 피클 안내') && r1.clip.includes('같이 보낸 영수증 사진을 읽어서 장부에 적어 주세요.') && !/짐작하지 마|\[형식\]/.test(r1.clip), { iv: r1.iv, clip: r1.clip });
    ok('바로 navigator.share(사진 2장 + 지시문, 「가게콕핏 영수증」) → 「피클로 보냈어요」', r1.sh.length === 1 && r1.sh[0].n === 2 && r1.sh[0].type === 'image/png' && r1.sh[0].title === '가게콕핏 영수증' && r1.sh[0].text === r1.clip && /피클로 보냈어요/.test(r1.toast) && !r1.rp, { sh: r1.sh.map((x) => [x.n, x.title]), toast: r1.toast, rp: r1.rp });
    await mock('ok'); const f0 = await pickPhotos(1, 'cam'); const r0 = await state();
    ok('지금 바로 찍기 → image/* · capture="environment" · 한 장(multiple 아님)', f0.accept === 'image/*' && f0.capture === 'environment' && !f0.multi, f0);
    ok('찍은 사진 → 인터뷰 없이 복사 + navigator.share(1장) → 「피클로 보냈어요」', !r0.iv && r0.clip.includes('같이 보낸 영수증 사진을 읽어서 장부에 적어 주세요.') && r0.sh.length === 1 && r0.sh[0].n === 1 && r0.sh[0].text === r0.clip && /피클로 보냈어요/.test(r0.toast) && !r0.rp, { sh: r0.sh, toast: r0.toast });
    for (const src of ['cam', 'album']) {
      const nm = src === 'cam' ? '찍기' : '앨범', k = src === 'cam' ? 1 : 2;
      await mock('deny'); await pickPhotos(k, src);
      const r2 = await p.evaluate(() => ({ calls: window.__sh.length, btn: (document.querySelector('.sh-wrap:not(.closing) [data-rp="share"]') || {}).textContent || '', thumbs: document.querySelectorAll('.sh-wrap:not(.closing) .thumbs img').length }));
      if (src === 'cam') await shot(p, '10b-receipt-retry');
      await p.click('.sh-wrap:not(.closing) [data-rp="share"]'); await sleep(700);
      const r3 = await p.evaluate(() => ({ calls: window.__sh.length, open: !!document.querySelector('.sh-wrap:not(.closing) [data-rp]'), toast: (document.getElementById('toast') || {}).textContent || '' }));
      ok(`(${nm}) 공유 실패(NotAllowedError) → 썸네일 + 「🤖 피클에 바로 보내기」 시트 → 탭하면 다시 공유 · 시트 닫힘`, r2.calls === 1 && /피클에 바로 보내기/.test(r2.btn) && r2.thumbs === k && r3.calls === 2 && !r3.open && /피클로 보냈어요/.test(r3.toast), { r2, r3 });
      await mock('none'); await pickPhotos(k, src);
      const r4 = await p.evaluate(() => ({ txt: (document.querySelector('.sh-wrap:not(.closing) .sh-body') || {}).textContent || '', copy: !!document.querySelector('.sh-wrap:not(.closing) [data-rp="copy"]'), clip: window.__clip }));
      if (src === 'cam') await shot(p, '10c-receipt-noshare');
      ok(`(${nm}) 공유 미지원 → 「클립보드에 복사했어요」 안내 + 다시 복사`, /피클 지시문을 클립보드에 복사했어요/.test(r4.txt) && r4.copy && r4.clip.includes('같이 보낸 영수증 사진을 읽어서 장부에 적어 주세요.'), r4);
      ok(`(${nm}) 영수증 사진은 장부를 직접 늘리지 않음(피클이 적음)`, (await p.evaluate(() => GC.store.S.ledger.length)) === n0);
    }
    // v64.16: 「영수증 붙이기」(attachPhoto)도 같은 두 갈래 — 찍기 1장 · 앨범 여러 장 붙음
    const rid = await p.evaluate(() => { GC.ui.closeSheet(); const e = GC.store.S.ledger.find((x) => !(x.receipts || []).length); return e && e.id; });
    const have = () => p.evaluate((id) => (GC.store.get(id).receipts || []).length, rid);
    await p.evaluate((id) => GC.tools.attachPhoto(id), rid); const a1 = await viaSource('cam', 1); const h1 = await have();
    await p.evaluate((id) => GC.tools.attachPhoto(id), rid); const a2 = await viaSource('album', 2); const h2 = await have();
    ok('영수증 붙이기 → 두 갈래 · 찍기(capture · 한 장) 1장 붙음 · 앨범(여러 장) 2장 더 붙음 · 장부 줄 수 그대로', !!rid && a1.btns.length === 2 && a1.capture === 'environment' && !a1.multi && h1 === 1 && a2.capture === null && a2.multi && h2 === 3 && (await p.evaluate(() => GC.store.S.ledger.length)) === n0, { a1, a2, h1, h2 });
    // v64.18 「한 건 보기」 최저가 3갈래(피클 추천 / 쿠팡 / 네이버) · 「메모」 라벨 한 줄
    const Q = '해쉬브라운감자 640g', MEMO = '해쉬브라운감자 640g 3개 (3,580원×3, 노브랜드 세종아름점, 신한카드 일시불)';
    const hid = await p.evaluate((m) => { GC.ui.closeSheet(); return GC.store.add({ type: 'variable', scope: 'store', category: '식자재', amount: 10740, date: '2026-12-18', memo: m, by: 'pickle' }).id; }, MEMO);
    const n18 = await p.evaluate(() => GC.store.S.ledger.length);
    const openDetail = async () => { await p.evaluate((id) => { GC.ui.closeSheet(); GC.tools.detail(id); }, hid); await sleep(500); };
    await openDetail();
    const dv = await p.evaluate(() => { const el = document.querySelector('.sh-wrap:not(.closing)'); const rows = Array.from(el.querySelectorAll('.receipt .r')); const sp = rows.map((r) => r.firstElementChild);
      const memo = sp.find((x) => x.textContent === '메모'), date = sp.find((x) => x.textContent === '날짜'), who = sp.find((x) => x.textContent === '적은 이'), lh = parseFloat(getComputedStyle(memo).lineHeight), sh = el.querySelector('.sh-body');
      const btn = el.querySelector('[data-d="shop"]');
      return { btn: btn && btn.textContent.trim(), tag: btn && btn.tagName, href: !!el.querySelector('a[href*="search.shopping.naver.com"]'), ws: getComputedStyle(memo).whiteSpace, ...(() => { const r = document.createRange(); r.selectNodeContents(memo); const rs = Array.from(r.getClientRects()); return { rects: new Set(rs.map((x) => Math.round(x.top))).size, mh: Math.round(r.getBoundingClientRect().height) }; })(), lh: Math.round(lh),
        left: [date, memo, who].map((x) => Math.round(x.getBoundingClientRect().left)), memoVal: memo.nextElementSibling.textContent, over: Math.max(document.documentElement.scrollWidth - innerWidth, sh.scrollWidth - sh.clientWidth) }; });
    ok('v64.18 한 건 보기: 「"해쉬브라운감자 640g" 최저가 비교하기」 버튼(네이버 바로가기 링크 없음)', dv.btn === '"' + Q + '" 최저가 비교하기' && dv.tag === 'BUTTON' && !dv.href, dv);
    ok('v64.18 「메모」 라벨 한 줄(nowrap · 한 줄 높이) · 날짜/메모/적은 이 왼쪽 맞춤 · 메모 값 그대로 · 360px 넘침 0', dv.ws === 'nowrap' && dv.rects === 1 && dv.mh <= dv.lh + 1 && new Set(dv.left).size === 1 && dv.memoVal === MEMO && dv.over <= 0, dv);
    await p.click('.sh-wrap:not(.closing) [data-d="shop"]'); await sleep(500);
    const bp = await p.evaluate(() => { const el = document.querySelector('.sh-wrap:not(.closing)'); const cs = Array.from(el.querySelectorAll('[data-bp]'));
      return { title: el.querySelector('.sh-head h2').textContent, keys: cs.map((x) => x.dataset.bp), t: cs.map((x) => x.querySelector('.ct b').textContent), sub: cs.map((x) => x.querySelector('.ct > span').textContent), main: cs[0].classList.contains('main'), mains: cs.filter((x) => x.classList.contains('main')).length, rec: (cs[0].querySelector('.bp-rec') || {}).textContent,
        over: Math.max(document.documentElement.scrollWidth - innerWidth, ...cs.map((x) => x.scrollWidth - x.clientWidth)) }; });
    ok('v64.18 최저가 비교 시트: 제목 「"해쉬브라운감자 640g" 최저가 비교」 · ①피클(강조 · 추천 배지) ②쿠팡 ③네이버 · 부제 · 넘침 0', bp.title === '"' + Q + '" 최저가 비교' && bp.keys.join() === 'pickle,coupang,naver' && bp.main && bp.mains === 1 && bp.rec === '추천' &&
      bp.t.join('|') === '🤖 피클에게 진짜 최저가 찾게 하기 추천|🛒 쿠팡에서 바로 보기|🟢 네이버 쇼핑에서 바로 보기' && bp.sub.join('|') === '네이버 쇼핑 · 쿠팡 · 식자재몰을 배송비까지 비교해요|쿠팡 검색 결과를 새 창에서 열어요|네이버 쇼핑 검색 결과를 새 창에서 열어요' && bp.over <= 0, bp);
    // 피클: 지시문 복사 + navigator.share({ title, text }) — 공유 성공 / 닫음 / 실패 / 미지원
    const tmock = (mode) => p.evaluate((mode) => {
      window.__sh = []; window.__clip = ''; window.__open = [];
      window.open = (u, t, f) => { window.__open.push([u, t, f]); return null; };
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.__clip = t; } } });
      Object.defineProperty(navigator, 'share', { configurable: true, value: mode === 'none' ? undefined : async (d) => { window.__sh.push(d); if (mode === 'abort') throw new DOMException('x', 'AbortError'); if (mode === 'deny') throw new DOMException('x', 'NotAllowedError'); } });
    }, mode);
    const pickleRun = async (mode) => { await tmock(mode); await openDetail(); await p.click('.sh-wrap:not(.closing) [data-d="shop"]'); await sleep(450); await p.click('.sh-wrap:not(.closing) [data-bp="pickle"]'); await sleep(600);
      return p.evaluate(() => ({ sh: window.__sh.map((d) => ({ title: d.title, text: d.text, files: 'files' in d })), clip: window.__clip, toast: (document.getElementById('toast') || {}).textContent || '', sheet: ((document.querySelector('.sh-wrap:not(.closing) .sh-body') || {}).textContent || ''), again: !!document.querySelector('.sh-wrap:not(.closing) [data-cp]') })); };
    const WANT = ['가게콕핏 장부에 적은 품목의 최저가를 찾아줘.', '· 품목: 해쉬브라운감자 640g', '· 수량: 3개', '· 이번에 산 내용: ' + MEMO, '· 이번에 낸 금액: 10,740원', '· 산 날짜: 2026년 12월 18일 금요일', '· 항목: 식자재', '', '네이버 쇼핑·쿠팡·식자재몰 등에서 같은 규격·수량 기준으로, 배송비까지 포함한 실제 결제 최저가를 비교해서 알려줘.'].join('\n');
    const k1 = await pickleRun('ok');
    ok('v64.18 피클 항목 → 지시문(품목 · 3개 · 메모 원문 · 10,740원 · 2026년 12월 18일 · 식자재 · 배송비까지 비교) 클립보드 복사 + navigator.share({ title, text }) 같은 글 · 「피클에게 물어봤어요」',
      k1.clip === WANT && k1.sh.length === 1 && k1.sh[0].title === '가게콕핏 최저가 비교' && k1.sh[0].text === WANT && !k1.sh[0].files && /피클에게 물어봤어요/.test(k1.toast) && !k1.sheet, k1);
    const pp = await p.evaluate(() => [GC.tools.bestPricePrompt({ memo: '칠리새우 400g', amount: 8980, date: '2026-12-01', category: '개인 생활비' }, '칠리새우 400g'), GC.tools.bestPricePrompt({ memo: '', amount: 5000, date: '2026-12-01', category: '소모품' }, '소모품'), GC.tools.bestPricePrompt({ memo: '콜라 1.5L 2병, 4,000원', amount: 4000, date: '2026-12-01', category: '음료' }, '콜라 1.5L')]);
    ok('v64.18 지시문: 무게(400g)는 수량 아님 → 수량 줄 없음 · 메모 없으면 「이번에 산 내용」 줄 없음 · 「2병」은 수량', !pp[0].includes('· 수량') && pp[0].includes('· 이번에 산 내용: 칠리새우 400g') && !/· 이번에 산 내용|· 수량/.test(pp[1]) && pp[2].includes('· 수량: 2병'), pp);
    const k2 = await pickleRun('abort');
    ok('v64.18 공유를 닫으면(AbortError) 「공유를 닫았어요. 글은 복사해 두었으니…」 · 복사는 됨', k2.sh.length === 1 && k2.clip === WANT && /공유를 닫았어요\. 글은 복사해 두었으니 피클에 붙여 넣으셔도 돼요/.test(k2.toast), k2);
    const k3 = await pickleRun('deny');
    ok('v64.18 공유 실패(NotAllowedError) → 안내 시트 + 「다시 복사」', k3.sh.length === 1 && k3.clip === WANT && /공유 창을 열지 못했어요/.test(k3.sheet) && k3.again, k3);
    await p.click('.sh-wrap:not(.closing) [data-cp]'); await sleep(300);
    ok('v64.18 「다시 복사」 → 같은 글 다시 복사', (await p.evaluate(() => window.__clip)) === WANT);
    const k4 = await pickleRun('none');
    ok('v64.18 공유 미지원 → 「피클 지시문을 클립보드에 복사했어요」 + 「다시 복사」', k4.clip === WANT && /피클 지시문을 클립보드에 복사했어요\. 피클 앱에 붙여 넣어 주세요/.test(k4.sheet) && k4.again, k4);
    // 쿠팡 · 네이버: 주소는 soloSearch.build*Url 한 곳 · 새 탭(noopener)
    const urls = await p.evaluate((q) => ({ c: soloSearch.buildCoupangUrl(q), n: soloSearch.buildNaverUrl(q), note: soloSearch.partnerNote() }), Q);
    ok('v64.18 buildCoupangUrl / buildNaverUrl(기존 주소) · 파트너스 미연결이라 안내 문구 없음', urls.c === 'https://www.coupang.com/np/search?q=' + encodeURIComponent(Q) && urls.n === 'https://search.shopping.naver.com/search/all?query=' + encodeURIComponent(Q) && urls.note === '', urls);
    const opened = [];
    for (const k of ['coupang', 'naver']) { await tmock('ok'); await openDetail(); await p.click('.sh-wrap:not(.closing) [data-d="shop"]'); await sleep(450); await p.click('.sh-wrap:not(.closing) [data-bp="' + k + '"]'); await sleep(400);
      opened.push(await p.evaluate(() => ({ o: window.__open, open: !!document.querySelector('.sh-wrap:not(.closing)') }))); }
    ok('v64.18 쿠팡 · 네이버 항목 → 시트 닫고 새 탭(_blank · noopener)으로 각 검색 주소', opened[0].o.length === 1 && opened[0].o[0][0] === urls.c && opened[0].o[0][1] === '_blank' && /noopener/.test(opened[0].o[0][2]) && !opened[0].open &&
      opened[1].o.length === 1 && opened[1].o[0][0] === urls.n && !opened[1].open, opened);
    ok('v64.18 최저가 비교는 장부를 바꾸지 않음', (await p.evaluate(() => GC.store.S.ledger.length)) === n18);
    await p.evaluate((id) => { GC.store.remove(id); }, hid);
    await p.evaluate(() => GC.ui.closeSheet()); await sleep(400);
    // 6) ?by=pickle → 소개 건너뜀 → 피클 입력 창
    const p2 = await c.newPage(); watch(p2, 'pickle');
    await p2.goto(BASE + '?by=pickle', { waitUntil: 'domcontentloaded' }); await p2.waitForSelector('#pickleInbox', { timeout: 8000 });
    ok('/?by=pickle → app.html?by=pickle · 피클 입력 창', /\/app\.html\?by=pickle/.test(p2.url()), p2.url());
    const y = await p2.evaluate(() => GC.u.addDays(GC.u.today(), -1));
    await p2.fill('#pickleText', '가게콕핏 자동입력\n' + y + ' | 지출 | 식자재 | 43210 | 통합 확인 피클 줄');
    await p2.click('#pickleGo'); await sleep(600);
    const pk = await p2.evaluate(() => { const e = GC.store.S.ledger.find((x) => x.memo === '통합 확인 피클 줄'); return { msg: document.getElementById('pickleResult').textContent, by: e && e.by, amount: e && e.amount }; });
    ok('피클 줄 저장(by:pickle · 43,210원)', pk.by === 'pickle' && pk.amount === 43210 && /1건 넣었어요/.test(pk.msg), pk);
    await shot(p2, '11-pickle');
    await p2.close(); await c.close();

    // 7) 바로가기: ?mode=pocket 기억 · ?ref= 저장 · ?testgate=1 미리보기 · 직접 열면 소개로
    const c2 = await ctx(); const q = await c2.newPage(); watch(q, 'links');
    await q.goto(BASE + 'app.html', { waitUntil: 'domcontentloaded' }); await sleep(600);
    ok('app.html 직접(시작 표시 없음) → 소개로', /\/gagecockpit\/(index\.html)?$/.test(q.url()), q.url());
    await q.goto(BASE + 'app.html?mode=pocket&start=1&ref=kok-abcd', { waitUntil: 'domcontentloaded' }); await sleep(600);
    const s1 = await q.evaluate(() => ({ mode: sessionStorage.getItem('gcc.mode'), ref: localStorage.getItem('soloPendingRef') }));
    ok('?mode=pocket 기억 · ?ref=KOK- 저장', s1.mode === 'pocket' && s1.ref === 'KOK-ABCD', s1);
    await q.goto(BASE + 'app.html?start=1&testgate=1', { waitUntil: 'domcontentloaded' }); await q.waitForSelector('#kivGate', { timeout: 5000 }).catch(() => {});
    ok('?testgate=1 → 잠금 화면 미리보기(soloInvite)', !!(await q.$('#kivGate')));
    await shot(q, '12-testgate');
    await c2.close();
  } catch (e) { ok('예외 없음', false, e.stack); }
  ok('콘솔 오류 0', errors.length === 0, errors);
  await b.close(); server.close();
  const bad = results.filter((x) => !x).length;
  console.log(`\n${results.length - bad}/${results.length} 통과`);
  process.exit(bad ? 1 : 0);
})();
