// v64 확인(Playwright · 360px): 계급 띠 · 「내 계급」 · 초대 조용한 실패 막기 · 홈 재배치 · 달력 스티커 · 2D 교차 · 밝게/어둡게/아주 크게 넘침 0 · 콘솔 오류 0
// 실행: 저장소 폴더에서 node tools/v64-check.js [스크린샷 폴더]  (FIREBASE_DIR 은 app-check 와 같음)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8769, BASE = `http://localhost:${PORT}/gagecockpit/`, SHOTS = process.argv[2];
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
  const demoPage = async (q = '') => {
    const c = await ctx(); const p = await c.newPage(); watch(p, 'v64' + q);
    await p.goto(BASE + 'app.html?start=1' + q, { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('.splash [data-act="demo"]', { timeout: 8000 }); await p.click('[data-act="demo"]');
    await p.waitForSelector('h1.hello', { timeout: 5000 }); await sleep(1200); return { c, p };
  };
  const look = (p, mode, font) => p.evaluate(([m, f]) => { document.documentElement.dataset.theme = m; document.documentElement.dataset.font = f; }, [mode, font]);
  // 문서 폭 + 실제 요소 오른쪽 끝(가로 스크롤 띠·바깥 창 안쪽은 제외) — overflow-x:hidden 이 넘침을 숨겨도 잡는다
  const over = (p) => p.evaluate(() => {
    const clip = (e) => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return true; } return false; };
    let r = 0; document.querySelectorAll('body *').forEach((e) => { const b = e.getBoundingClientRect(); if (b.width && b.right > r && !clip(e) && getComputedStyle(e).position !== 'fixed') r = Math.max(r, b.right); });
    return Math.max(document.documentElement.scrollWidth - innerWidth, Math.round(r - innerWidth)); });
  try {
    // ── 1) 계급 띠 ──
    let { c, p } = await demoPage('&testgate=1');
    await p.waitForSelector('#kivGate', { timeout: 4000 }).catch(() => {}); await p.click('#kivGate [data-kiv="peek"]').catch(() => {}); await sleep(300);
    const top = await p.evaluate(() => { const s = document.querySelector('.rk-top'); const st = s && s.querySelector('[data-rk-strip]');
      return { store: s && s.querySelector('.rk-store').textContent, gear: !!(s && s.querySelector('[data-to="settings"]')), name: st && st.querySelector('.rk-name').textContent, plan: st && (st.querySelector('.rk-plan') || {}).textContent, h: st && st.getBoundingClientRect().height, svg: !!(st && st.querySelector('.rk-svg')), first: s === document.querySelector('.scr').firstElementChild }; });
    ok('홈 맨 위 = 가게 이름 · 설정 · 계급 띠 한 덩어리 (견본: 훈련병 체험 · 견본)', top.first && top.gear && top.name === '훈련병 체험' && top.plan === '견본' && top.svg && top.h >= 56, top);
    await shot(p, 'v64-1-strip-demo');
    await p.click('[data-rk-strip]'); await p.waitForSelector('.rk-hero', { timeout: 3000 });
    const rs = await p.evaluate(() => ({ steps: document.querySelectorAll('.rk-step').length, svgs: document.querySelectorAll('.rk-step .rk-svg').length, tests: document.querySelectorAll('[data-rk="t"]').length, cur: (document.querySelector('.rk-step.cur span') || {}).textContent }));
    ok('계급 띠 → 「내 계급」 화면 · 계급 사다리 19칸(계급장 그림) · 미리보기 단추', rs.steps === 19 && rs.svgs === 19 && rs.tests === 9 && rs.cur === '훈련병', rs);
    const writes = await p.evaluate(() => { window.__w = 0; const S = GC.store.S; const before = JSON.stringify(S.ledger.length); return before; });
    const want = { '훈련병': ['훈련병', '20일 남음', 'days'], '일병 · 2일': ['일병', '2일 남음', 'soon'], '준장': ['준장', '40일 남음', 'days'], '대통령': ['대통령', '👑 평생 무료', 'lifetime'], '평생': ['상병', '👑 평생 무료', 'lifetime'], '용돈': ['이병', '무료', 'free'], '오늘 만료': ['이병', '오늘 만료', 'today'], '만료': ['이병', '만료 · 연장', 'expired'] };
    const got = {};
    for (const [lab, w] of Object.entries(want)) {
      await p.click('[data-rk="t"]:text-is("' + lab + '")'); await sleep(250);
      got[lab] = await p.evaluate(() => { const pl = document.querySelector('.rk-plancard .rk-plan'); return [document.querySelector('.rk-h').textContent, pl ? pl.textContent : '', pl ? pl.dataset.kind : '']; });
      if (lab === '대통령') await shot(p, 'v64-2-rank-president');
    }
    const bad = Object.entries(want).filter(([l, w]) => got[l].join('|') !== w.join('|'));
    ok('미리보기 8가지: 계급 · planBadge 문구 그대로 · 색 종류', !bad.length, bad.map(([l]) => [l, got[l]]));
    await p.click('[data-rk="t"]:text-is("준장")'); await sleep(200); await p.evaluate(() => GC.ui.home()); await sleep(900);
    const hs = await p.evaluate(() => { const st = document.querySelector('[data-rk-strip]'); return [st.querySelector('.rk-name').textContent, st.querySelector('.rk-plan').textContent, st.dataset.tier, st.querySelector('.rk-next').textContent]; });
    ok('홈 계급 띠도 같은 상태(준장 · 40일 남음 · 별 계급장 · 다음 계급까지)', hs.join('|') === '준장|40일 남음|star|소장까지 15명', hs);
    for (const [m, f] of [['light', 'm'], ['dark', 'm'], ['dark', 'xl'], ['light', 'xl']]) { await look(p, m, f); await sleep(150); await shot(p, 'v64-4-strip-' + m + '-' + f); ok('계급 띠 ' + m + '/' + f + ' 가로 넘침 0 · 띠 한 줄', (await over(p)) === 0 && (await p.evaluate(() => { const s = document.querySelector('[data-rk-strip]').getBoundingClientRect(); return s.height < 90; }))); }
    await look(p, 'light', 'm'); await p.click('[data-rk-strip]'); await sleep(500);
    await p.click('[data-rk="t"]:text-is("일병 · 2일")'); await sleep(200);
    await p.click('[data-rk="share"]'); await sleep(200);
    const pv = await p.evaluate(() => ({ toast: document.getElementById('toast').textContent, m: GC.rank.preview && GC.rank.preview.m.inviteCount }));
    ok('미리보기는 저장 안 함(공유·등록·결제 막힘 안내)', /미리보기에서는 저장하지 않아요/.test(pv.toast), pv);
    await p.click('[data-rk="t"]:text-is("실제 상태")'); await sleep(200);
    ok('「실제 상태」 → 미리보기 꺼짐', await p.evaluate(() => !GC.rank.preview && document.querySelector('.rk-h').textContent === '훈련병'));
    await c.close();
    // ── 2) 초대: 코드 자리를 못 잡으면 코드 대신 「준비 중」 · 권한 오류면 받아 둔 친구 코드 유지 ──
    ({ c, p } = await demoPage());
    const inv = await p.evaluate(async () => {
      const deny = () => { const e = new Error('denied'); e.code = 'permission-denied'; return Promise.reject(e); };
      const store = {}; const ref = (db, ...seg) => seg.join('/');
      const F = { db: {}, doc: ref, collection: ref, query: (x) => x, where: () => null,
        getDoc: (k) => /^inviteCodes\//.test(k) ? deny() : Promise.resolve({ exists: () => !!store[k], data: () => store[k] }),
        setDoc: (k, v) => { if (/^(inviteCodes|referrals)\//.test(k)) return deny(); store[k] = Object.assign(store[k] || {}, v); return Promise.resolve(); },
        getDocs: () => deny(), runTransaction: null };
      localStorage.setItem('soloPendingRef', 'KOK-ZZZZ');
      const warn = console.warn; console.warn = () => {};
      soloInvite.attach({ user: () => ({ uid: 'u-test' }), demo: () => false, pocket: () => false, fb: () => F });
      await soloInvite.refresh(); console.warn = warn;
      return { code: soloInvite.myCode, pend: localStorage.getItem('soloPendingRef'), m: !!soloInvite.membership };
    });
    ok('규칙 게시 전: 내 코드 안 보임(코드 준비 중) · 친구 코드(KOK-ZZZZ)는 지우지 않음 · membership 읽힘', inv.code === '' && inv.pend === 'KOK-ZZZZ' && inv.m, inv);
    await p.evaluate(() => { GC.store.S.demo = false; GC.bridge.live = () => ({ user: { uid: 'u-test' } }); GC.ui.go('rank'); }); await sleep(500);
    const wait = await p.evaluate(() => ({ w: (document.querySelector('.rk-wait') || {}).textContent, dis: (document.querySelector('[data-rk="share"]') || {}).disabled }));
    ok('「내 계급」: 「코드 준비 중이에요」 + 초대 버튼 잠김', wait.w === '코드 준비 중이에요' && wait.dis === true, wait);
    // 진급 축하: 마지막으로 본 계급(훈련병 0명) → 친구 2명(일병)
    const cele = await p.evaluate(async () => { localStorage.setItem('gcc.rankSeen:u-test', JSON.stringify({ i: 0, n: 0 })); soloInvite.membership.inviteCount = 2; soloInvite.repaint();
      await new Promise((r) => setTimeout(r, 500)); const sh = document.querySelector('.sh-wrap:not(.closing) .rk-cele'); return { t: sh && sh.textContent, seen: localStorage.getItem('gcc.rankSeen:u-test'), strip: (document.querySelector('.rk-h') || {}).textContent }; });
    ok('친구가 늘어 진급하면 「🎉 일병으로 진급했어요!」 카드 · 본 계급 기억', /일병으로 진급했어요/.test(cele.t || '') && /"i":2/.test(cele.seen) && cele.strip === '일병', cele);
    await shot(p, 'v64-3-promo');
    await c.close();
    // ── 6) 홈: 이번 주 띠 · 타일 · 자주 찾는 곳 ──
    ({ c, p } = await demoPage());
    const hm = await p.evaluate(() => ({ wk: document.querySelectorAll('.week .wk-d').length, today: document.querySelectorAll('.wk-d.today').length,
      tiles: [...document.querySelectorAll('.tiles2 .tile2')].map((x) => x.dataset.act), chips: [...document.querySelectorAll('.chips .chip')].map((x) => x.textContent.trim()),
      write: (document.querySelector('.choices .choice.main b, .choices .choice b') || {}).textContent }));
    ok('홈: 이번 주 7칸(오늘 1) · 타일 4(현황·어제·영수증·달력) · 자주 찾는 곳 6 · 「하나씩 물어보며 적기」 유지', hm.wk === 7 && hm.today === 1 && hm.tiles.length === 4 && hm.tiles.includes('go:calendar') && hm.chips.length === 6 && hm.chips.some((t) => /스티커 샵/.test(t)) && hm.write === '하나씩 물어보며 적기', hm);
    await p.click('.wk-d.today'); await sleep(400);
    const ds = await p.evaluate(() => !!document.querySelector('.sheet .day-stk, .day-stk'));
    await p.evaluate(() => GC.ui.closeSheet()); await sleep(300);
    await p.click('.week-h [data-act="go:calendar"]'); await sleep(400);
    ok('이번 주 날짜 → 그날 창(스티커 자리 포함) · 「달력 크게」 → 달력', ds && (await p.evaluate(() => GC.ui.current().name)) === 'calendar');
    for (const [m, f] of [['light', 'm'], ['dark', 'xl']]) { await look(p, m, f); await p.evaluate(() => GC.ui.home()); await sleep(300); await shot(p, 'v64-6-home-' + m + f); }
    await look(p, 'light', 'm');
    // ── 7) 달력 스티커(견본: 붙이고·바꾸고·떼기, 저장 안 됨) ──
    const lsBefore = await p.evaluate(() => Object.keys(localStorage).filter((k) => /soloGagebuStickers/.test(k)).map((k) => k + '=' + localStorage.getItem(k)).join('|'));
    await p.evaluate(() => GC.ui.go('calendar')); await sleep(300);
    const d0 = await p.evaluate(() => { const b = document.querySelector('.cal .d.today') || document.querySelector('.cal .d[data-date]'); return b.dataset.date; });
    await p.click('.cal .d[data-date="' + d0 + '"]'); await sleep(400);
    await p.click('[data-ds="pick"]'); await p.waitForSelector('#stkPick:not([hidden])', { timeout: 3000 });
    await p.click('#stkPick .stk-grid button:not(.locked)'); await sleep(500);
    const st1 = await p.evaluate((d) => ({ v: GC.bridge.dayGet(d), sheet: !!document.querySelector('.day-stk-t [data-ds="del"]'), cell: !!document.querySelector('.cal .d[data-date="' + d + '"] .stk') }), d0);
    await p.click('[data-ds="pick"]'); await p.waitForSelector('#stkPick:not([hidden])', { timeout: 3000 });
    await p.click('#stkPick .stk-grid button:not(.locked):not([aria-pressed="true"])'); await sleep(500);
    const st2 = await p.evaluate((d) => GC.bridge.dayGet(d), d0);
    await p.click('[data-ds="del"]'); await sleep(400);
    const st3 = await p.evaluate((d) => GC.bridge.dayGet(d), d0);
    const lsAfter = await p.evaluate(() => Object.keys(localStorage).filter((k) => /soloGagebuStickers/.test(k)).map((k) => k + '=' + localStorage.getItem(k)).join('|'));
    ok('달력 날짜 창: 스티커 붙이기 → 바꾸기 → 떼기 (견본은 기기에 저장 안 함)', st1.v && st1.sheet && st1.cell && st2 && st2 !== st1.v && st3 === '' && lsBefore === lsAfter, { st1, st2, st3, lsBefore, lsAfter });
    await p.evaluate(() => GC.ui.closeSheet()); await sleep(200);
    await p.evaluate((d) => GC.bridge.daySet(d, '🍔'), d0);
    await p.click('[data-act="cal-view"][data-v="sticker"]'); await sleep(300);
    const cv = await p.evaluate(() => ({ sv: !!document.querySelector('.cal.sv'), mem: localStorage.getItem('gcc.calView'), pressed: document.querySelector('[data-v="sticker"]').getAttribute('aria-pressed') }));
    ok('달력 「돈 / 스티커」 보기 전환 · 기억(gcc.calView)', cv.sv && cv.mem === 'sticker' && cv.pressed === 'true', cv);
    for (const [m, f] of [['light', 'm'], ['dark', 'm'], ['light', 'xl']]) { await look(p, m, f); await p.evaluate(() => GC.ui.refresh()); await sleep(250); await shot(p, 'v64-7-cal-sv-' + m + f); }
    await p.click('[data-act="cal-view"][data-v="money"]'); await sleep(250);
    for (const [m, f] of [['light', 'm'], ['dark', 'xl']]) { await look(p, m, f); await p.evaluate(() => GC.ui.refresh()); await sleep(250); await shot(p, 'v64-7-cal-money-' + m + f); }
    await look(p, 'light', 'm');
    // ── 8) 스티커 샵: 견본에서도 값이 보이는 구매 단추 ──
    await p.evaluate(() => GC.ui.home()); await sleep(300);
    await p.click('.chips .chip.shop'); await p.waitForSelector('#stkShop:not([hidden])', { timeout: 3000 });
    const sh = await p.evaluate(() => [...document.querySelectorAll('#stkShop .stk-btn.pri, #stkShop .stk-btn.apr')].map((b) => b.textContent));
    await p.click('#stkShop .stk-btn.pri, #stkShop .stk-btn.apr'); await sleep(300);
    const shToast = await p.evaluate(() => (document.getElementById('toast') || {}).textContent || '');
    ok('스티커 샵: 견본에서도 「🔒 값 구매」 단추가 보이고, 누르면 안내만(결제 흉내 없음)', sh.length > 0 && sh.every((t) => /구매/.test(t) && /원|₩/.test(t)) && /체험판/.test(shToast), { sh, shToast });
    await shot(p, 'v64-8-shop');
    await c.close();
    // ── 9) 이 기기 모드: 2D 와 같은 칸(soloGagebuStickers:guest)에 같은 모양으로 ──
    ({ c, p } = await demoPage());
    await p.evaluate(() => { GC.store.S.demo = false; GC.store.save(); });
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForSelector('h1.hello', { timeout: 6000 }); await sleep(800);
    const day = await p.evaluate(() => GC.u.today());
    await p.evaluate((d) => GC.bridge.daySet(d, 'p:cafe/latte'), day);
    const g1 = await p.evaluate(() => localStorage.getItem('soloGagebuStickers:guest'));
    ok('이 기기 모드: 날짜 스티커가 soloGagebuStickers:guest 에 {날짜: 값} 으로 저장', JSON.parse(g1 || '{}')[day] === 'p:cafe/latte', g1);
    const p2 = await c.newPage(); watch(p2, '2d');
    await p2.goto(BASE + '2d.html?start=1', { waitUntil: 'domcontentloaded' }); await sleep(2500);
    const two = await p2.evaluate((d) => { try { const k = 'soloGagebuStickers:guest'; const m = v18LoadStickers(k); const seen = m[d]; m['2026-01-02'] = '🌸'; delete m[d]; v18SaveStickers(m, k); return { seen }; } catch (e) { return { err: e.message }; } }, day);
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForSelector('h1.hello', { timeout: 6000 }); await sleep(600);
    const back = await p.evaluate((d) => ({ gone: GC.bridge.dayGet(d), jan: GC.bridge.dayGet('2026-01-02') }), day);
    ok('2D 교차: 새 앱이 붙인 스티커를 2D 가 읽고, 2D 가 바꾼(지움·추가) 값이 새 앱에 보임', two.seen === 'p:cafe/latte' && back.gone === '' && back.jan === '🌸', { two, back });
    await p2.close();
    // 내역(장부 줄) 스티커
    const it = await p.evaluate(() => { const t = GC.u.today(); const e = GC.store.S.ledger.filter((x) => x.date <= t).sort((a, b) => (a.date < b.date ? 1 : -1))[0]; GC.store.update(e.id, { sticker: '⭐' }); GC.ui.go('list'); return e.id; });
    await sleep(400);
    const its = await p.evaluate(() => document.querySelectorAll('.it-stk').length);
    ok('내역 줄 스티커: 장부 줄에 붙인 스티커가 목록에 보임', its >= 1, its);
    await p.evaluate((id) => GC.store.update(id, { sticker: '' }), it);
    // Play 앱 밖(일반 브라우저) 구매 → Play 안내 + 스토어 링크
    await p.evaluate(() => soloStickers.attach({ user: () => ({ uid: 'tester' }) }));
    await p.evaluate(() => soloStickers.openShop()); await p.waitForSelector('#stkShop:not([hidden])', { timeout: 3000 });
    await p.click('#stkShop .stk-btn.pri, #stkShop .stk-btn.apr'); await sleep(500);
    const play = await p.evaluate(() => { const s = document.getElementById('stkPlay'); const a = s && s.querySelector('a.stk-btn'); return { open: !!s && !s.hidden, href: a && a.href, step: /가게콕핏의 ✦ 스티커 샵\(달력·자주 찾는 곳\)에서 팩을 골라 구매해요/.test(s ? s.textContent : '') }; });
    ok('일반 브라우저에서 구매 → 「Google Play 앱에서 구매」 안내(새 앱 동선 문구) + [Play 스토어에서 열기]', play.open && /id=com\.craftburgers\.storecockpit/.test(play.href || '') && play.step, play);
    await c.close();
    // Play 앱인데 상품이 아직 없을 때
    c = await ctx(); await c.addInitScript(() => { window.getDigitalGoodsService = async () => ({ getDetails: async () => [], listPurchases: async () => [] }); });
    p = await c.newPage(); watch(p, 'play');
    await p.goto(BASE + 'app.html?start=1', { waitUntil: 'domcontentloaded' }); await p.waitForSelector('.splash [data-act="demo"]', { timeout: 8000 }); await p.click('[data-act="demo"]'); await sleep(800);
    await p.evaluate(() => { GC.store.S.demo = false; GC.store.save(); soloStickers.attach({ user: () => ({ uid: 'tester' }) }); soloStickers.openShop(); }); await sleep(400);
    await p.click('#stkShop .stk-btn.pri, #stkShop .stk-btn.apr'); await sleep(800);
    const pt = await p.evaluate(() => (document.getElementById('toast') || {}).textContent || '');
    ok('Play 앱 · 상품 아직 없음 → 「지금은 결제를 준비 중이에요 · 곧 열려요」', /지금은 결제를 준비 중이에요/.test(pt), pt);
    await c.close();
    // ── 10) 모든 화면 360px 넘침 0 (밝게/어둡게 × 보통/아주 크게) ──
    ({ c, p } = await demoPage());
    const ovr = [];
    for (const [m, f] of [['light', 'm'], ['dark', 'm'], ['light', 'xl'], ['dark', 'xl']]) {
      await look(p, m, f);
      for (const s of ['home', 'calendar', 'list', 'analysis', 'ledger', 'receipts', 'settings', 'rank']) {
        await p.evaluate((n) => { try { n === 'home' ? GC.ui.home() : GC.ui.go(n); } catch (e) {} }, s); await sleep(250);
        const o = await over(p); if (o > 0) ovr.push(s + ':' + m + f + ':' + o);
      }
    }
    ok('모든 화면 넘침 0 (8화면 × 밝게/어둡게 × 보통/아주 크게)', ovr.length === 0, ovr);
    await c.close();
    // ── 11) 예전 화면(2D) 「← 가게콕핏」: z-index 40 · 아래 여백 · 창이 열리면 숨김 ──
    c = await ctx(); p = await c.newPage(); watch(p, '2dback');
    await p.goto(BASE + '2d.html?start=1', { waitUntil: 'load' }); await sleep(2000);
    // 시험 기기엔 계정이 없어 로그인 창이 떠 있음(이때 숨는 게 맞음) → 닫은 상태로 본다
    await p.evaluate(() => { const l = document.getElementById('loginModal'); if (l) l.classList.add('hidden'); }); await sleep(700);
    const bk1 = await p.evaluate(() => { const a = document.getElementById('v63Back'); return a && { z: getComputedStyle(a).zIndex, vis: a.style.visibility, pad: parseInt(getComputedStyle(document.body).paddingBottom, 10) }; });
    await p.evaluate(() => { try { openDecoModal(); } catch (e) { soloStickers.openShop(); } }); await sleep(900);
    const bk2 = await p.evaluate(() => document.getElementById('v63Back').style.visibility);
    ok('2D 「← 가게콕핏」: 평소엔 보이고(z 40 · 아래 여백) 창이 열리면 숨김', bk1 && bk1.z === '40' && bk1.vis === '' && bk1.pad >= 60 && bk2 === 'hidden', { bk1, bk2 });
    await c.close();
    // ── 12) v64.1 용돈기입장 견본: ?mode=pocket 에서 「견본 가게로 먼저 둘러보기」 ──
    c = await ctx(); p = await c.newPage(); watch(p, 'pocketdemo');
    await p.goto(BASE + 'app.html?mode=pocket&start=1', { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('.splash [data-act="demo"]', { timeout: 8000 }); await p.click('[data-act="demo"]');
    await p.waitForSelector('h1.hello', { timeout: 5000 }); await sleep(1500);
    const pd = await p.evaluate(() => { const S = GC.store.S, L = S.ledger; const cats = (t) => [...new Set(L.filter((e) => e.type === t).map((e) => e.category))].sort().join(',');
      return { name: document.querySelector('.rk-store').textContent, mode: S.config.mode, ik: S.config.industryKey, sales: cats('sales'), variable: cats('variable'), fixed: cats('fixed'),
        tiles: [...document.querySelectorAll('.tiles2 .tile2 b')].map((b) => b.textContent), chips: [...document.querySelectorAll('.chips .chip')].map((b) => b.textContent),
        plan: (document.querySelector('[data-rk-strip] .rk-plan') || {}).textContent, kind: (document.querySelector('[data-rk-strip] .rk-plan') || { dataset: {} }).dataset.kind, burger: /버거/.test(document.body.innerText) }; });
    ok('용돈기입장 견본: 이름 · 용돈/아르바이트 · 간식·식비·교통·학용품 · 저축·통신비·구독료 · 타일 「적은 내역」 · 칩 「내 알바비」(복식장부 없음) · 이용권 「무료」',
      pd.name === '견본 용돈기입장' && pd.mode === 'pocket' && pd.ik === 'pocket' && pd.sales === '아르바이트,용돈' && pd.variable === '간식,교통,식비,학용품' && pd.fixed === '구독료,저축,통신비' &&
      pd.tiles.includes('적은 내역') && !pd.tiles.includes('어제 매출') && pd.chips.includes('내 알바비') && !pd.chips.includes('복식장부') && pd.plan === '무료' && pd.kind === 'free' && !pd.burger, pd);
    for (const s of ['home', 'calendar', 'list', 'analysis']) { await p.evaluate((n) => (n === 'home' ? GC.ui.home() : GC.ui.go(n)), s); await sleep(300); }
    const anaEmpty = await p.evaluate(() => /없어요\./.test(document.querySelector('main').innerText));
    ok('용돈기입장 견본: 홈 · 달력 · 내역 · 분석(지출이 잡힘) 넘침 0', (await over(p)) === 0 && !anaEmpty, anaEmpty);
    await shot(p, 'v64-12-pocket-demo');
    await c.close();
    // ── 13) v64.1 새로고침 때 클라우드 첫 읽기 실패 ≠ '계정에 장부 없음' ──
    ({ c, p } = await demoPage());
    const cl = await p.evaluate(async () => {
      const C = GC.cloud._C, keep = { M: C.M, db: C.db, user: C.user };
      const mk = (fails, exists) => { let n = 0; return { F: {
        doc: (...a) => a.slice(1).join('/'), collection: (...a) => a.slice(1).join('/'),
        getDoc: async (path) => { if (n++ < fails) { const e = new Error('Failed to get document because the client is offline.'); e.code = 'unavailable'; throw e; }
          return { exists: () => exists && /config$/.test(path), data: () => ({ industryKey: 'western', name: '구름 가게' }) }; },
        getDocs: async () => ({ forEach: (f) => [{ id: '1', data: () => ({ id: '1', date: '2026-12-01', type: 'sales', category: '홀 매출', amount: 1000 }) }].forEach(f) }),
        onSnapshot: () => () => {}, serverTimestamp: () => 0, setDoc: async () => {}, deleteDoc: async () => {}, writeBatch: () => ({ set() {}, delete() {}, commit: async () => { window.__pushed = (window.__pushed || 0) + 1; } }) } }; };
      C.db = {}; C.user = { uid: 'u-cloud' };
      // 로컬 장부(이 기기 사본) 준비
      GC.store.S.demo = false; GC.store.S.cloud = 'u-cloud'; GC.store.save(); const n0 = GC.store.S.ledger.length;
      const out = {};
      C.M = mk(1, true); out.retry = await GC.cloud.afterLogin().catch((e) => 'throw:' + e.message);
      GC.store.S.demo = false; GC.store.S.ledger = GC.store.S.ledger.concat(Array.from({ length: 5 }, (_, i) => ({ id: 'L' + i, date: '2026-12-02', type: 'sales', category: '홀 매출', amount: 100 }))); GC.store.save();
      const n1 = GC.store.S.ledger.length;
      C.M = mk(99, true); const t0 = Date.now();
      await GC.app.afterLogin(true);
      await new Promise((r) => setTimeout(r, 300));
      const msg = [...document.querySelectorAll('.cf-msg')].map((x) => x.textContent).join('|');
      window.__pushed = 0; GC.store.save(); await new Promise((r) => setTimeout(r, 600));
      out.fail = { pushedAfterFail: window.__pushed, msg, upload: /올릴까요/.test(msg), retryBtn: !!document.querySelector('[data-cf="1"]') && document.querySelector('[data-cf="1"]').textContent, keptLocal: GC.store.S.ledger.length === n1, ms: Date.now() - t0 };
      C.M = mk(0, true); document.querySelector('[data-cf="1"]').click(); await new Promise((r) => setTimeout(r, 600));
      out.after = GC.ui.current().name;
      C.M = mk(0, false); out.empty = await GC.cloud.afterLogin();
      Object.assign(C, keep); C.unsub = null;
      return out; });
    ok('클라우드 첫 읽기 1번 실패 → 자동 재시도로 「loaded」', cl.retry === 'loaded', cl);
    ok('읽기가 계속 실패 → 올리기 확인 없이 「장부를 불러오지 못했어요 · 다시 시도」, 이 기기 장부 그대로(계정에 올리지도 않음) · 다시 시도로 회복', /불러오지 못했어요/.test(cl.fail.msg) && !cl.fail.upload && cl.fail.retryBtn === '다시 시도' && cl.fail.keptLocal && cl.fail.ms >= 1500 && cl.fail.pushedAfterFail === 0 && cl.after === 'home', cl);
    ok('config 문서가 정말 없을 때만 「empty」(올리기 확인 경로)', cl.empty === 'empty', cl);
    await c.close();
//__MORE__
  } catch (e) { ok('예외 없음', false, e.stack); }
  ok('콘솔 오류 0', errors.length === 0, errors);
  await b.close(); server.close();
  const bad = results.filter((x) => !x).length;
  console.log(`\n${results.length - bad}/${results.length} 통과`);
  process.exit(bad ? 1 : 0);
})();
