// v64 확인(Playwright · 360px): 계급 띠 · 「내 계급」 · 초대 조용한 실패 막기 · 홈 재배치 · 달력 스티커 · 2D 교차 · 밝게/어둡게/아주 크게 넘침 0 · 콘솔 오류 0
// 실행: 저장소 폴더에서 node tools/v64-check.js [스크린샷 폴더]  (FIREBASE_DIR 은 app-check 와 같음)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8769, BASE = `http://localhost:${PORT}/`, SHOTS = process.argv[2];
const FB = process.env.FIREBASE_DIR || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.css': 'text/css' };
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, BASE).pathname);
  if (!u.startsWith('/')) { r.writeHead(404); return r.end(); }
  const f = path.join(ROOT, u.slice('/'.length) || 'index.html');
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
    const c = await b.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOTS ? 2 : 1, locale: 'ko-KR', timezoneId: opts.tz, reducedMotion: opts.reduce ? 'reduce' : 'no-preference' });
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
  // ── 0) v64.48 익명·가명 통계 활용: 약관 제6조의2 · 제14조 · 처리방침 1·5·16번 · 기존 번호 그대로 · 영/일 번역 빠짐 없음 · privacy.html 반영 ──
  { const c = await ctx(), p = await c.newPage(), PV = fs.readFileSync(path.join(ROOT, 'privacy.html'), 'utf8'), out = {};
    for (const l of ['ko', 'en', 'ja']) {
      await p.goto(BASE + 'manifest.webmanifest'); await p.evaluate((x) => localStorage.setItem('soloLang', x), l); await p.setContent('<html><head></head><body></body></html>');
      for (const f of ['soloLegal.js', 'soloI18n.js'].concat(l === 'ko' ? [] : ['soloI18n.' + l + '.js'])) await p.addScriptTag({ url: BASE + f });
      out[l] = await p.evaluate(() => Object.fromEntries(['terms', 'privacy'].map((k) => { const d = document.createElement('div'); d.innerHTML = SoloLegal.html(k); const secs = {}; let h = '';
        d.querySelectorAll('h4,li,p').forEach((e) => { const t = soloI18n.t(e.textContent); if (e.tagName === 'H4') secs[h = t] = []; else (secs[h] = secs[h] || []).push(t); }); return [k, secs]; })));
    }
    const sec = (l, k, re) => { const h = Object.keys(out[l][k]).find((x) => re.test(x)); return h ? out[l][k][h].join('\n') : ''; };
    const t6 = sec('ko', 'terms', /^제6조의2 /), t14 = sec('ko', 'terms', /^제14조 /), p1 = sec('ko', 'privacy', /^1\. /), p5 = sec('ko', 'privacy', /^5\. /), p16 = sec('ko', 'privacy', /^16\. /);
    ok('약관 제6조의2: 활용 목적 · 제28조의2 · 복원 금지 · 원데이터 제3자 제공 없음 · 제7조 / 제14조와 연결', /통계 작성, 업종·상권별 벤치마크·리포트 제공, 서비스 개선, 시장조사 및 연구/.test(t6) && /제28조의2/.test(t6) && /복원하지 않습니다/.test(t6) && /별도 동의 없이 제3자에게 제공하지 않습니다/.test(t6) && /제7조/.test(t6) && /권리는 이용자에게 있습니다/.test(t14) && /제6조의2/.test(t14), { t6, t14 });
    ok('처리방침 1·5·16번: 목적 · 통계 결과는 개인정보 아님 · 식별 항목 제거 · 소수 매장 제외 / 8번 AI 학습 금지 그대로', /익명·가명 형태로 가공/.test(p1) && /개인정보가 아닙니다/.test(p5) && /제3자에게 제공하지 않습니다/.test(p5) && /제28조의2/.test(p16) && /떼어 내고/.test(p16) && /소수 매장/.test(p16) && /모델의 학습에 사용하지 않습니다/.test(sec('ko', 'privacy', /^8\. /)), { p1, p5, p16 });
    const nums = (k, re) => Object.keys(out.ko[k]).map((h) => (re.exec(h) || [])[1]).filter(Boolean).join();
    ok('기존 번호 그대로: 약관 1~18조(6조의2 끼움) · 처리방침 1~17', nums('terms', /^제(\d+조(?:의\d+)?)/) === '1조,2조,3조,4조,5조,6조,6조의2,' + Array.from({ length: 12 }, (_, i) => i + 7 + '조').join() && nums('privacy', /^(\d+)\./) === Array.from({ length: 17 }, (_, i) => i + 1).join());
    const left = ['en', 'ja'].flatMap((l) => ['terms', 'privacy'].flatMap((k) => Object.entries(out[l][k]).filter((e, i) => k === 'privacy' || /^(제6조의2|제14조|부칙)/.test(Object.keys(out.ko.terms)[i])).flat(2).filter((t) => /[가-힣]/.test(t.replace(/자영업자 홀로서기/g, ''))).map((t) => l + ' ' + k + ': ' + t.slice(0, 60))));
    ok('처리방침 전체 · 약관 제6조의2 · 제14조 · 부칙: 영/일 번역 안 된 줄 0', left.length === 0, left);
    ok('privacy.html 에 16 · 17번이 한 · 영 · 일 모두', ['16. 가명·익명정보의 처리와 통계 활용', '16. Processing of pseudonymized', '16. 仮名・匿名情報の処理と統計活用', '17. 알림 구독 정보', '17. Notification subscription information', '17. 通知の購読情報'].every((x) => PV.includes(x)) && (PV.match(/2027-01-02/g) || []).length === 3);
    await c.close(); }
  const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png') }); };
  const demoPage = async (q = '') => {
    const c = await ctx(); const p = await c.newPage(); watch(p, 'v64' + q);
    await p.goto(BASE + 'app.html?start=1' + q, { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('.splash [data-act="demo"]', { timeout: 8000 }); await p.$eval('.splash [data-act="demo"]', (x) => x.click()); // ?testgate=1 차단 화면이 위에 떠 있어도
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
    ok('친구가 늘어 진급하면 「일병으로 진급했어요」 카드 · 본 계급 기억', /일병으로 진급했어요/.test(cele.t || '') && /"i":2/.test(cele.seen) && cele.strip === '일병', cele);
    await shot(p, 'v64-3-promo');
    await c.close();
    // ── 6) 홈: 이번 주 띠 · 타일 · 자주 찾는 곳 ──
    ({ c, p } = await demoPage());
    const hm = await p.evaluate(() => ({ wk: document.querySelectorAll('.week .wk-d').length, today: document.querySelectorAll('.wk-d.today').length,
      tiles: [...document.querySelectorAll('.tiles2 .tile2')].map((x) => x.dataset.act), chips: [...document.querySelectorAll('.chips .chip')].map((x) => x.textContent.trim()),
      write: (document.querySelector('.choices .choice.main b, .choices .choice b') || {}).textContent }));
    ok('홈: 이번 주 7칸(오늘 1) · 타일 4(현황·어제·영수증·달력) · 자주 찾는 곳 8(맨 앞 직원관리) · 「하나씩 물어보며 적기」 유지', hm.wk === 7 && hm.today === 1 && hm.tiles.length === 4 && hm.tiles.includes('go:calendar') && hm.chips.length === 8 && hm.chips.includes('고정비 관리') && hm.chips[0] === '직원관리' && hm.chips.some((t) => /스티커 샵/.test(t)) && hm.write === '하나씩 물어보며 적기', hm);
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
    ok('용돈기입장 견본: 이름 · 용돈/아르바이트 · 기본 지출 항목 8개 · 저축·통신비·구독료 · 타일 「적은 내역」 · 칩 「내 알바비」(복식장부 없음) · 이용권 「무료」',
      pd.name === '견본 용돈기입장' && pd.mode === 'pocket' && pd.ik === 'pocket' && pd.sales === '아르바이트,용돈' && pd.variable === ['식비', '카페·간식', '생활·공과금', '쇼핑·의류', '여가·취미', '교통·주유', '건강·병원', '경조사·기타'].sort().join(',') && pd.fixed === '구독료,저축,통신비' &&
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
    // ── 14) v64.2 내일 예정 입금액 ──
    ({ c, p } = await demoPage());
    const dp = await p.evaluate(() => { const D = GC.deposit; const L = (d, cat, a) => ({ type: 'sales', date: d, category: cat, amount: a });
      const led = [L('2026-12-16', '배민 매출', 300000), L('2026-12-17', '배민 매출', 999), L('2026-12-17', '홀 매출', 500000), L('2026-12-18', '홀 매출', 7), L('2026-12-15', '쿠팡이츠 매출', 200000),
        L('2026-12-14', '요기요 매출', 50000), L('2026-12-16', '땡겨요 매출', 88888), L('2026-12-17', '포장 매출', 20000)];
      const a = D.auto('2026-12-20', led); // 12/21(월) 입금: 카드 12/17(+2) · 배민 12/16(+3) · 쿠팡이츠 12/15(+4) · 요기요 12/14(+5), 주말 건너뜀
      const off = D.auto('2026-12-24', led); // 12/25 성탄절
      return { a, off, hol: D.addBiz('2026-12-23', 2), sat: D.addBiz('2026-12-19', 1),
        doc: D.fromDoc({ date: '2026-12-21', total: 0, channels: { hall: 100, toss: 10, coupang: 50, baemin: 5, ddangyo: 7 } }, '2026-12-20'), stale: D.fromDoc({ date: '2026-12-20', total: 9, channels: {} }, '2026-12-20'),
        ch: ['홀 매출', '포장 매출', '키오스크', '배민 매출', '쿠팡이츠 매출', '요기요 매출', '땡겨요 매출', '일일 총매출'].map(D.chanOf) }; });
    ok('영업일 역산: 12/21(월) 입금 = 카드 12/17(+2) · 배민 12/16(+3) · 쿠팡이츠 12/15(+4) · 요기요 12/14(+5), 땡겨요 제외 · 주말·공휴일 건너뜀',
      dp.a.ch.card === 520000 && dp.a.ch.baemin === 300000 && dp.a.ch.coupangeats === 200000 && dp.a.ch.yogiyo === 50000 && !dp.a.ch.ddangyo && dp.a.total === 1070000 && dp.hol === '2026-12-28' && dp.sat === '2026-12-21', dp);
    ok('내일이 공휴일(12/25)이면 입금 예정 없음', dp.off.off && dp.off.total === 0, dp.off);
    ok('피클 값: date 가 내일일 때만 · 채널 별칭(hall·toss→카드, coupang→쿠팡이츠) · 날짜 다르면 버림 · 채널 분류', dp.doc && dp.doc.ch.card === 110 && dp.doc.ch.coupangeats === 50 && dp.doc.ch.baemin === 5 && dp.doc.ch.ddangyo === 7 && dp.doc.total === 172 && dp.stale === null &&
      dp.ch.join(',') === 'card,card,card,baemin,coupangeats,yogiyo,,', dp);
    const hd = await p.evaluate(() => { const t = GC.u.today(); const r = GC.deposit.auto(t, GC.store.actual(GC.store.S.ledger)); const el = document.querySelector('.brief .dep');
      return { el: !!el, src: el && el.dataset.dep, v: el && el.querySelector('.dep-v').textContent, n: el && el.querySelector('.dep-n').textContent, s: el && el.querySelector('.dep-s').textContent, want: r.off ? '내일은 휴무일이라 입금 예정이 없어요' : '총 ' + GC.u.won(r.total), afterSum: !!document.querySelector('.home-n ~ .dep, .home-n ~ * .dep') || !!(el && document.querySelector('.home-n').compareDocumentPosition(el) & 4) }; });
    ok('홈: 현황 요약 아래 「내일 예정 입금액」(견본 = 자동 계산) + 추정치 문구 + 출처', hd.el && hd.src === 'auto' && hd.v.startsWith(hd.want) && hd.n === '※ 실제 정산·공휴일 등에 따라 달라질 수 있는 추정치입니다' && hd.s === '장부 매출 기준 자동 계산' && hd.afterSum, hd);
    const dd = await p.evaluate(() => { const tom = GC.u.addDays(GC.u.today(), 1); const out = {};
      GC.deposit._doc = { date: tom, total: 1234000, channels: { card: 1000000, baemin: 234000 } }; GC.ui.home(); out.demo = document.querySelector('.dep').dataset.dep; // 견본은 피클 값 안 씀
      GC.store.S.demo = false; GC.ui.home(); const el = document.querySelector('.dep'); out.src = el.dataset.dep; out.v = el.querySelector('.dep-v').textContent; out.s = el.querySelector('.dep-s').textContent;
      GC.deposit._doc = { date: GC.u.today(), total: 5, channels: {} }; GC.ui.home(); out.stale = document.querySelector('.dep').dataset.dep;
      GC.deposit._doc = null; GC.store.S.demo = true; GC.ui.home(); return out; });
    ok('피클 값(내일 날짜)이 있으면 그 값: 「총 1,234,000원 (카드 1,000,000원 + 배민 234,000원)」 · 피클이 저장한 값 · 날짜 다르면 자동 계산 · 견본은 자동 계산', dd.demo === 'auto' && dd.src === 'doc' && dd.v === '총 1,234,000원 (카드 1,000,000원 + 배민 234,000원)' && dd.s === '피클이 저장한 값' && dd.stale === 'auto', dd);
    // ── 15) v64.2 이익률 맥락 안내 · 일할 반영 예상 이익률 ──
    const mc = await p.evaluate(() => { const st = GC.store, u = GC.u, t = u.today(), k = u.ym(t); const s = st.month(k); const [y, mo] = k.split('-').map(Number);
      const planned = st.S.ledger.filter((e) => e.date > t && e.date.slice(0, 7) === k && e.type !== 'sales' && e.scope !== 'personal' && st.isFixedRow(e)).reduce((a, e) => a + e.amount, 0);
      const mf = s.fixed + planned; const pro = Math.round(mf / u.daysIn(y, mo) * +t.slice(8)); const dm = Math.round((s.sales - s.variable - pro) / s.sales * 1000) / 10;
      const w = document.querySelector('.brief .mctx-w');
      return { due: st.fixedDue(k).length, mf, dm, d: w && w.querySelector('.mctx-d b').textContent, ds: w && w.querySelector('.mctx-s').textContent, msg: w && (w.querySelector('.mctx') || {}).textContent, btn: w && !!w.querySelector('[data-act="fixed-in"]'),
        want: '현재까지 입력된 기준 이익률은 ' + s.margin + '%예요. 아직 이번 달 가게 임대료·관리비나 월말 거래처 대금이 반영 전이라 실제 이익률은 낮아질 수 있어요.' }; });
    ok('홈: 일할 반영 예상 이익률 = (매출 − 변동비 − 월 고정비÷일수×오늘) ÷ 매출 · 추정치 문구', mc.mf > 0 && mc.d === mc.dm + '%' && mc.ds === '※ 고정비를 이번 달 일수로 나눠 오늘까지 일할 환산한 추정치예요', mc);
    ok('홈: 안 적은 지난달 고정비가 있으면 이익률 맥락 안내(문구 그대로) + [고정비·예정 지출 넣기]', mc.due > 0 && mc.msg === mc.want && mc.btn, mc);
    await p.click('.brief [data-act="fixed-in"]'); await sleep(500);
    const fx = await p.evaluate(() => [...document.querySelectorAll('.sh-wrap:not(.closing) .fx-in .choice b')].map((b) => b.textContent));
    await p.click('.fx-in [data-act="fixed-all"]'); await sleep(700);
    const fx2 = await p.evaluate(() => ({ sheet: !!document.querySelector('.sh-wrap:not(.closing) .fx-in'), ask: GC.ui.current().name, txt: document.body.innerText.includes('고정비') }));
    ok('[고정비·예정 지출 넣기] → 「지난달 고정비 불러오기」·「고정비·예정 지출 직접 넣기」 · 불러오기 = 기존 고정비 흐름', fx.join('|') === '지난달 고정비 불러오기|고정비·예정 지출 직접 넣기|고정비 관리' && !fx2.sheet && fx2.txt, { fx, fx2 });
    await p.evaluate(() => { while (GC.ui.closeSheet()) {} GC.ui.home(); }); await sleep(300);
    await p.evaluate(() => GC.ui.go('brief', { per: GC.u.ym(GC.u.today()), i: 0 })); await sleep(300);
    const bc = await p.evaluate(async () => { for (let i = 0; i < 9 && !document.querySelector('.card-s .figure'); i++) { const n = document.querySelector('[data-act="story"][data-d="1"]'); if (!n) break; n.click(); await new Promise((r) => setTimeout(r, 250)); }
      const w = document.querySelector('.card-s .mctx-w'); return { fig: !!document.querySelector('.card-s .figure'), d: w && !!w.querySelector('.mctx-d'), msg: w && !!w.querySelector('.mctx'), btn: w && !!w.querySelector('[data-act="fixed-in"]') }; });
    ok('현황 이야기 「남은 돈」 카드: 이익률 아래 일할 반영 예상 이익률 + 맥락 안내 + 버튼', bc.fig && bc.d && bc.msg && bc.btn, bc);
    const ov2 = [];
    for (const [m, f] of [['light', 'm'], ['dark', 'm'], ['light', 'xl'], ['dark', 'xl']]) { await look(p, m, f); for (const s of ['brief', 'home']) { await p.evaluate((n) => (n === 'home' ? GC.ui.home() : GC.ui.refresh()), s); await sleep(300); const o = await over(p); if (o > 0) ov2.push(s + m + f + o); } await shot(p, 'v64-15-home-' + m + f); }
    const darkInk = await p.evaluate(() => getComputedStyle(document.querySelector('.dep-v')).color);
    ok('입금액 · 이익률 안내: 360px 넘침 0 (밝게/어둡게 × 보통/아주 크게) · 어둡게에서 밝은 글씨', ov2.length === 0 && /rgb\((2[0-9]{2}|1[89][0-9])/.test(darkInk), { ov2, darkInk });
    await look(p, 'light', 'm');
    await c.close();
    // ── 16) v64.2 9,900원 평생 이용권 고지 (내 계급 · kivCard · gate, 결제 버튼 위) · 약관 ──
    ({ c, p } = await demoPage('&testgate=1'));
    const TERMS = '9,900원 평생 이용권은 가게콕핏 앱(장부·분석·엑셀·문자 도우미·영수증함 등) 이용권입니다. ‘평생 이용’은 서비스가 정상적으로 운영되는 기간 동안 추가 기간 제한 없이 이용하는 것을 뜻하며, 서비스 종료·운영 중단 시에는 사전 공지 등 이용약관 제3조·제13조와 관련 법령에 따릅니다. 배달앱·포스 등 외부 사이트 자동 연동은 각 플랫폼의 보안·운영 정책 변경으로 제한될 수 있습니다. 이 경우 이메일 영수증, 안드로이드 문자 도우미, 영수증 사진 공유 등 대체 자동 입력 방식으로 지원됩니다.';
    const before = (root, tsel, bsel) => { const t = root && root.querySelector(tsel), b = root && root.querySelector(bsel); return { t: t && t.textContent, above: !!(t && b && (t.compareDocumentPosition(b) & 4)) }; };
    const gate = await p.evaluate((src) => { const before = new Function('return ' + src)(); return before(document.getElementById('kivGate'), '.kiv-terms', '[data-kiv="buy"]'); }, before.toString());
    await p.evaluate(() => { const g = document.getElementById('kivGate'); if (g) g.remove(); soloInvite.open(); }); await sleep(400);
    const card = await p.evaluate((src) => { const before = new Function('return ' + src)(); return before(document.getElementById('kivCard'), '.kiv-terms', '[data-kiv="buy"]'); }, before.toString());
    await p.evaluate(() => { const k = document.getElementById('kivCard'); if (k) k.remove(); GC.ui.go('rank'); }); await sleep(500);
    await p.click('[data-rk="t"]'); await sleep(400); // 미리보기 상태(첫 번째: 평생 아님) — 견본 상태에는 결제 칸이 없음
    const rk = await p.evaluate((src) => { const before = new Function('return ' + src)(); return before(document.querySelector('.rk-life'), '.rk-terms', '[data-rk="buy"]'); }, before.toString());
    ok('평생 이용권 고지: 차단 화면(gate) · kivCard · 「내 계급」 모두 문구 그대로, 결제 버튼 위', [gate, card, rk].every((x) => x.t === TERMS && x.above), { gate, card, rk });
    const rko = []; for (const [m, f] of [['light', 'm'], ['dark', 'xl']]) { await look(p, m, f); await p.evaluate(() => GC.ui.refresh()); await sleep(300); const o = await over(p); if (o > 0) rko.push(m + f + o); await shot(p, 'v64-16-rank-' + m + f); }
    ok('「내 계급」 고지 포함 360px 넘침 0 (밝게 보통 · 어둡게 아주 크게)', rko.length === 0, rko);
    await c.close();
    const LG = fs.readFileSync(path.join(ROOT, 'soloLegal.js'), 'utf8'), PV = fs.readFileSync(path.join(ROOT, 'privacy.html'), 'utf8');
    ok('약관 제12조: 평생 이용권 범위 · 외부 연동 제한 · 대체 자동 입력 · 버전 2027-01-02 · privacy.html 다시 만듦', /9,900원 평생 이용권은 가게콕핏 앱\(장부·분석·엑셀·문자 도우미·영수증함 등\)/.test(LG) && /대체 자동 입력 방식으로 지원합니다/.test(LG) &&
      LG.includes("VERSION = '2027-01-02', NOTICE = '2027년 1월 2일', EFFECTIVE = '2027년 1월 2일'") && (PV.match(/2027-01-02/g) || []).length === 3);
    // ── 17) v64.3 피클 지침 v60 ──
    {
      const AG = fs.readFileSync(path.join(ROOT, 'ai-agent.txt'), 'utf8'), D2 = fs.readFileSync(path.join(ROOT, '2d.html'), 'utf8'), PK = fs.readFileSync(path.join(ROOT, 'soloPickle.js'), 'utf8');
      ok('cardsales.or.kr 가 ai-agent.txt · 2d.html · soloPickle.js 어디에도 없음', ![AG, D2, PK].some((t) => t.includes('cardsales.or.kr')) && !/카드매출조회/.test(AG + D2 + PK));
      const emb = (/<script type="text\/plain" id="ai-agent-instructions">([\s\S]*?)<\/script>/.exec(D2) || [])[1] || '';
      ok('ai-agent.txt 머리 v64 · 2026-12-31 · 2d.html 사본과 똑같음', AG.includes('(v64 · 2026-12-31 ·') && emb.trim() === AG.trim());
      const need = ['사장님용 웹 대시보드', '시간대별 판매량 / 매장 관리 / 매장 상품 관리 / 매출(기간별·상품별) / 정산(결제수단·입금처)', '카드사별 입금 예정액·정산 예정 메뉴는 없고, 여신금융협회 연동도 없다',
        '카드/홀 +2~3영업일, 주말·공휴일 제외', '① 배달앱 개별 연결', '② 이메일 정산서·주문 메일', '③ 안드로이드 문자·알림 도우미', '④ 마감표·영수증 사진 1장 공유', 'POS 내 정산 메뉴 또는 카드 매출 + 평일·공휴일 영업일 주기로 내일 입금 예정액을 추정',
        '포스·카드사 앱·가맹점 계약서로 확인하고, 모르면 "확인 필요"', '취소 메일이 오지 않는 한 일일이 묻지 않고 자동 등록', '완전히 같은 중복 건이 이미 들어가 있으면 묻지 않고 1건만 남기고',
        '※ 실제 정산·공휴일 등에 따라 달라질 수 있는 추정치입니다', '일할 반영 예상 이익률', 'users/{uid}/settings/expectedDeposits',
        "{ date:'YYYY-MM-DD'(입금 예정일), total:숫자, channels:{ card, baemin, coupangeats, yogiyo, ddangyo, other }, updatedAt }", '카드 +2, 배민 +3, 쿠팡이츠 +4, 요기요 +5 영업일'];
      const miss = need.filter((x) => !AG.includes(x));
      ok('ai-agent.txt v60: POS 우선 · 토스플레이스 실제 메뉴 · 단계별 대안 · 수수료율 · 자동 등록 · 중복 정리 · 추정치 · 일할 이익률 · expectedDeposits 모양', miss.length === 0, miss);
      ({ c, p } = await demoPage());
      await p.addScriptTag({ url: BASE + 'soloPickle.js' });
      const pr = await p.evaluate(() => { // tools.js aiPrompt(): 화면은 연결 화면으로 합쳐져(auto.js) 「ai-copy」 동작으로만 닿음 → 복사 내용을 가로채 본다
        let ai = ''; const keep = GC.ui.copy; GC.ui.copy = (t) => { ai = t; }; const bt = document.createElement('button'); bt.dataset.act = 'ai-copy'; document.querySelector('main').appendChild(bt); bt.click(); bt.remove(); GC.ui.copy = keep;
        return { auto: (() => { const d = document.createElement('div'); d.innerHTML = GC.auto.guideHtml(); return d.textContent; })(), short: GC.auto.prompt(), pk: soloPickle.prompt({ full: true }), pks: soloPickle.prompt({ full: true, mode: 'salon' }), fee: soloPickle.feeLine({ rev: soloPickle.REV.find((r) => !r.credit).k }), ai }; });
      const has = (t, xs) => xs.filter((x) => !t.includes(x));
      const m1 = has(pr.auto, ['웹 대시보드', '① 배달앱 개별 연결', '④ 마감표 · 영수증 사진 1장 공유', '취소 메일', '1건만 남겨요', '"추정치"', '일할 반영 예상 이익률']); // v64.4: 긴 지침은 공유 글이 아니라 앱 안 「피클이 읽을 안내」에
      const m2 = has(pr.pk, ['사장님용 웹 대시보드가 있는지 먼저', '① 배달앱 개별 연결', '④ 마감표·영수증 사진 1장 공유', '"추정치"', '취소 메일', '1건만 남기고', '일할 반영 예상 이익률', '6. 매일 자정', '7. 예약 알림']);
      const m3 = pr.ai === pr.short ? [] : ['AI 비서 복사 글 ≠ 짧은 글'];
      ok('앱이 주는 지침 전부 반영: 「피클에게 보낼 글」 · soloPickle 프롬프트(번호 이어짐) · AI 비서 화면 · 수수료율 안내', !m1.length && !m2.length && !m3.length && /5\. 매일 자정/.test(pr.pks) && /포스·카드사 앱·가맹점 계약서/.test(pr.fee), { m1, m2, m3, fee: pr.fee });
      await c.close();
    }
    // ── 18) v64.4 피클에게 가는 글은 2~3줄 · 자세한 할 일은 앱 안 「피클이 읽을 안내」 + ai-agent.txt ──
    {
      const LONG = ['전담 비서', '[형식]', '짐작하지 마', '항목 이름', '비밀번호', '웹 대시보드', '여신금융협회', '#ai-agent-instructions'];
      const RC = '같이 보낸 영수증 사진을 읽어서 장부에 적어 주세요.';
      const shortOk = (t) => typeof t === 'string' && t.length < 300 && /https:\/\/gagecockpit\.com\/\?(mode=pocket&)?by=pickle/.test(t) && t.includes('앱 안에 있는 피클 안내') && !LONG.some((x) => t.includes(x));
      ({ c, p } = await demoPage());
      await p.addScriptTag({ url: BASE + 'soloPickle.js' });
      const sp = await p.evaluate(async () => {
        let shared = null, clip = null;
        Object.defineProperty(navigator, 'share', { configurable: true, value: (d) => { shared = d; return Promise.resolve(); } });
        try { navigator.clipboard.writeText = (t) => { clip = t; return Promise.resolve(); }; } catch (e) { /* 없음 */ }
        const bt = document.createElement('button'); bt.dataset.act = 'pickle-share'; document.querySelector('main').appendChild(bt); bt.click(); bt.remove();
        await new Promise((r) => setTimeout(r, 400));
        return { pr: GC.auto.prompt(), rc: GC.auto.receiptPrompt(2), share: shared && shared.text, clip, sk: soloPickle.shortPrompt(), skp: soloPickle.shortPrompt(undefined, true), rs: soloPickle.receiptShort() };
      });
      const bad = Object.entries(sp).filter(([k, v]) => k !== 'clip' && !shortOk(v)).map(([k, v]) => k + ':' + v);
      ok('공유 글 짧음(300자 미만 · 링크 · 「앱 안에 있는 피클 안내」 · 긴 지침 문장 없음): prompt · receiptPrompt · sharePrompt · soloPickle.shortPrompt(가게·용돈) · receiptShort', !bad.length && sp.share === sp.pr, bad);
      ok('영수증 공유는 한 줄만 덧붙임 · 앱과 2D·3D 문장이 같음', sp.rc === sp.pr + '\n' + RC && sp.rs === sp.sk + '\n' + RC && sp.pr === sp.sk && sp.pr.split('\n').length === 1, sp);
      const MAIL = '구매·결제·취소 영수증 메일이 실제로 오는 메일 계정으로 연결';
      ok('v64.43 메일 연결: 프롬프트(앱 · 2D · 3D 대신 쓰는 글까지 같은 문장) · AI 지침 · 용돈기입장 지침', sp.pr.includes(MAIL) && ['2d.html', '3d.html', 'soloPickle.js'].every((f) => fs.readFileSync(path.join(ROOT, f), 'utf8').includes(sp.pr.slice(sp.pr.indexOf(') 앱이에요')))) && ['ai-agent.txt', 'ai-agent-pocket.txt'].every((f) => fs.readFileSync(path.join(ROOT, f), 'utf8').includes(MAIL)), sp.pr);
      await p.evaluate(() => GC.ui.go('inlet')); await sleep(400);
      const il = await p.evaluate(() => ({ t: document.querySelector('main').textContent, pre: (document.querySelector('main .prompt') || {}).textContent || '', show: !!document.querySelector('main [data-act="inlet-show"]') }));
      await p.evaluate(() => GC.auto.act('inlet-show')); await sleep(400);
      const shTxt = await p.evaluate(() => (document.querySelector('.sh-wrap:not(.closing)') || {}).textContent || '');
      ok('자동 연결 화면 · 「피클에게 보낼 글」 시트 = 짧은 글 + 「자세한 안내는 피클이 앱에 들어오면 스스로 읽어요」', il.pre === sp.pr && il.t.includes('자세한 안내는 피클이 앱에 들어오면 스스로 읽어요') && shTxt.includes(sp.pr) && shTxt.includes('자세한 안내는 피클이 앱에 들어오면 스스로 읽어요'), { pre: il.pre, sh: shTxt.slice(0, 200) });
      await c.close();
      // 2D · 3D 복사 경로(파일): 긴 지시문 상수가 없고 모든 복사가 짧은 글 하나로
      const D2 = fs.readFileSync(path.join(ROOT, '2d.html'), 'utf8'), D3 = fs.readFileSync(path.join(ROOT, '3d.html'), 'utf8');
      ok('2D·3D 피클 복사/공유 경로 = 짧은 글(soloPickle.shortPrompt) · 긴 지시문 상수 없음', !/PICKLE_FULL_ROUTINE_PROMPT|PICKLE_MESSAGE|AI_FULL|AI_SHORT/.test(D2 + D3) &&
        /function getCurrentPickleMessage\(\) \{ return getPickleShortPrompt\(\); \}/.test(D2) && /function getPickleFullPrompt\(\) \{ return getPickleShortPrompt\(\); \}/.test(D2) && /function getPickleStartPrompt\(\) \{ return getPickleShortPrompt\(\); \}/.test(D2) &&
        /const aiFullText = \(\) => aiShortText\(\), aiStartText = \(\) => aiShortText\(\);/.test(D3) && /function pkAiPrompt\(\) \{ return aiShortText\(true\); \}/.test(D3) && !/soloPickle\.prompt\(/.test(D2 + D3));
      // ?by=pickle 화면: 피클 입력 창 + 지침 링크 + 「피클이 읽을 안내」
      ({ c, p } = await demoPage('&by=pickle'));
      const pg = await p.evaluate(() => { const g = document.getElementById('pickleGuide');
        return { inbox: !!document.getElementById('pickleInbox'), g: !!g, links: document.querySelectorAll('a[href="ai-agent.txt"]').length, t: document.querySelector('main').textContent, gt: g ? g.textContent : '' }; });
      const KNOW = ['웹 대시보드', '토스플레이스는 정산 메뉴에 결제수단 · 입금처만 있고 입금 예정 메뉴는 없어요', '① 배달앱 개별 연결', '② 이메일 정산서 · 주문 메일', '③ 안드로이드 문자 · 알림 도우미', '④ 마감표 · 영수증 사진 1장 공유',
        '여신금융협회 사이트는 쓰지 않아요', '카드 매출 + 영업일 주기', '취소 메일이 오지 않는 한 묻지 않고 적어요', '완전히 같은 중복은 묻지 않고 1건만 남겨요', '"추정치"', '일할 반영 예상 이익률', 'settings/expectedDeposits'];
      const km = KNOW.filter((x) => !pg.gt.includes(x));
      ok('?by=pickle 화면: 피클 입력 창 · 「🤖 피클이 읽을 안내 (AI 지침 전문)」 ai-agent.txt 링크 · 「피클은 이 페이지와 ai-agent.txt의 지침을 먼저 읽어 주세요」', pg.inbox && pg.g && pg.links >= 2 && pg.t.includes('🤖 피클이 읽을 안내 (AI 지침 전문)') && pg.t.includes('피클은 이 페이지와 ai-agent.txt의 지침을 먼저 읽어 주세요'), { inbox: pg.inbox, g: pg.g, links: pg.links });
      ok('피클이 읽을 안내: ① 기본 정보(견본은 「로그인 후 보여요」) ② 할 일 — POS 우선 · 단계별 대안 · 여신협회 제외/영업일 주기 · 주문 메일 · 중복 · 추정치 · 일할 이익률 · expectedDeposits ③ 지침 전문', !km.length && pg.gt.includes('로그인 후 보여요') && pg.gt.includes('③ 지침 전문'), km);
      for (const m of ['light', 'dark']) { await look(p, m, 'normal'); await p.evaluate(() => document.getElementById('pickleGuide').scrollIntoView()); await sleep(250); const o = await over(p); await shot(p, '18-pickle-guide-' + m); ok('?by=pickle 안내 360px 넘침 0 (' + m + ')', o <= 0, o); }
      await c.close();
      // 로그인 전 시작 화면(?by=pickle)에도 안내가 보임
      c = await ctx(); p = await c.newPage(); watch(p, 'v64-welcome');
      await p.goto(BASE + 'app.html?start=1&by=pickle', { waitUntil: 'domcontentloaded' }); await p.waitForSelector('.splash', { timeout: 8000 }); await sleep(600);
      const wl = await p.evaluate(() => ({ g: (document.getElementById('pickleGuide') || {}).textContent || '', link: !!document.querySelector('#pickleGuide a[href="ai-agent.txt"]') }));
      await shot(p, '18b-pickle-welcome');
      ok('로그인 전 시작 화면(?by=pickle)에도 「피클이 읽을 안내」 · 「로그인 후 보여요」 · 지침 링크', wl.g.includes('로그인 후 보여요') && wl.link && wl.g.includes('피클은 이 페이지와 ai-agent.txt의 지침을 먼저 읽어 주세요'), wl.g.slice(0, 120));
      await c.close();
    }
    // ── 19) v64.5 실폰 지적 4건: 매출 줄 가로 배치 · AI 배지 · 홈 「직원관리」 · 시트 끌어 닫기/×/바깥 · 기본 밝게 ──
    {
      const rows = (p) => p.evaluate(() => Array.from(document.querySelectorAll('.item')).filter((x) => x.offsetParent && x.querySelector(':scope > .ia')).map((x) => {
        const it = x.querySelector('.it'), b = it.querySelector('b'), ia = x.querySelector(':scope > .ia'), r = x.getBoundingClientRect(), ri = it.getBoundingClientRect(), ra = ia.getBoundingClientRect();
        const lh = parseFloat(getComputedStyle(b).lineHeight) || 24;
        return { name: b.textContent.slice(0, 20), gain: ia.classList.contains('gain'), itW: Math.round(ri.width), iaW: Math.round(ra.width), rowW: Math.round(r.width), bH: Math.round(b.getBoundingClientRect().height), lh,
          right: Math.abs(ra.right - r.right) < 2, tags: Array.from(b.querySelectorAll('.tag')).map((t) => { const q = t.getBoundingClientRect(); return { cls: t.className, w: Math.round(q.width), inside: q.right <= ri.right + 1, disp: getComputedStyle(t).display }; }) };
      }));
      const rowBad = (rs) => rs.filter((x) => x.itW < x.rowW * 0.4 || x.iaW > x.rowW * 0.5 || !x.right || x.bH > x.lh * 2.6 || x.tags.some((t) => t.w > 140 || t.w > x.itW * 0.8 || !t.inside || t.disp !== 'inline-block'));
      ({ c, p } = await demoPage());
      await p.evaluate(() => { const t = GC.u.today(), x = GC.store.S.ledger.find((e) => e.type !== 'sales');
        GC.store.add({ date: t, type: 'sales', category: '홀 매출', amount: 675000, by: 'pickle', memo: '피클' });
        GC.store.add({ date: t, type: x.type, scope: x.scope, category: x.category, amount: 32000, by: 'pickle', memo: '피클' }); });
      const openDay = () => p.evaluate(() => { const bt = document.createElement('button'); bt.dataset.act = 'day'; bt.dataset.date = GC.u.today(); document.querySelector('main').appendChild(bt); bt.click(); bt.remove(); });
      for (const [m, f] of [['light', 'm'], ['dark', 'm'], ['light', 'xl'], ['dark', 'xl']]) {
        await look(p, m, f); await p.evaluate(() => GC.ui.go('home')); await sleep(300); await openDay(); await sleep(500);
        const rs = await rows(p), bad = rowBad(rs), hall = rs.find((x) => x.gain && /홀 매출/.test(x.name));
        if (m === 'light' && f === 'm') await shot(p, '19-day-sheet');
        ok('날짜 상세 시트: 매출 줄도 제목 가로 · 금액 오른쪽 작게 · AI 배지 inline-block 잘림/늘어남 없음 (' + m + ' · ' + f + ')', hall && hall.tags.some((t) => /ai/.test(t.cls)) && !bad.length && (await over(p)) <= 0, { hall, bad });
        await p.evaluate(() => GC.ui.closeSheet()); await sleep(350);
        await p.evaluate(() => GC.ui.go('list')); await sleep(400);
        const ls = await rows(p), lb = rowBad(ls);
        ok('장부 내역 목록 줄 같은 배치 (' + m + ' · ' + f + ')', ls.some((x) => x.gain) && ls.some((x) => !x.gain) && !lb.length && (await over(p)) <= 0, lb.slice(0, 3));
      }
      await look(p, 'light', 'm');
      ok('금액 수정자는 .ia.gain (입력창 .in 과 안 겹침) · .in 규칙은 입력창에만', await p.evaluate(() => !document.querySelector('.ia.in, b.in') && !!document.querySelector('.ia.gain')) && /input\.in, select\.in, textarea\.in \{/.test(fs.readFileSync(path.join(ROOT, 'css/app.css'), 'utf8')) && !/^\.in \{/m.test(fs.readFileSync(path.join(ROOT, 'css/app.css'), 'utf8')));
      // 홈 「직원관리」 칩 → 근태관리 앱 새 창
      await p.evaluate(() => GC.ui.go('home')); await sleep(500);
      const ch = await p.evaluate(() => { const cs = Array.from(document.querySelectorAll('.chips .chip')); let url = '', tgt = ''; const keep = window.open; window.open = (u, t) => { url = u; tgt = t; return null; };
        const a = cs.find((x) => x.dataset.act === 'alba'); if (a) a.click(); window.open = keep; return { n: cs.length, first: cs[0] && cs[0].textContent, url, tgt }; });
      for (const m of ['light', 'dark']) { await look(p, m, 'm'); await p.evaluate(() => document.querySelector('.chips').scrollIntoView({ block: 'center' })); await sleep(200); if (m === 'light') await shot(p, '19b-home-chips'); ok('홈 칩 8개 360px 넘침 0 (' + m + ')', (await over(p)) <= 0); }
      await look(p, 'light', 'm');
      ok('홈 「자주 찾는 곳」 맨 앞 「직원관리」 → 근태관리 앱 새 창', ch.n === 8 && ch.first === '직원관리' && ch.url === 'https://staff.gagecockpit.com/' && ch.tgt === '_blank', ch);
      // 「다른 일 보기」: × · 바깥 · 끌어 닫기
      const open = async () => { await p.evaluate(() => { GC.ui.go('home'); }); await sleep(300); await p.click('[data-act="more"]'); await sleep(500); };
      const isOpen = () => p.evaluate(() => !!document.querySelector('.sh-wrap:not(.closing)'));
      await open();
      const mx = await p.evaluate(() => { const b = document.querySelector('.sh-wrap:not(.closing) .sh-head.x-only [data-act="sheet-close"]'); const q = b && b.getBoundingClientRect(); const t = document.querySelector('.sh-wrap:not(.closing) .sh-body').textContent;
        return { x: !!b, right: q && Math.round(q.right), top: q && Math.round(q.top), alba: !!document.querySelector('.sh-wrap:not(.closing) [data-m="alba"]') && t.includes('직원관리') }; });
      await shot(p, '19c-more-sheet');
      await p.click('.sh-wrap:not(.closing) .sh-head.x-only [data-act="sheet-close"]'); await sleep(400);
      ok('「다른 일 보기」 우측 상단 × → 닫힘 · 서랍에도 「직원관리」', mx.x && mx.right > 300 && mx.top < 200 && mx.alba && !(await isOpen()), mx);
      await open(); await p.mouse.click(180, 30); await sleep(400);
      ok('바깥 어두운 곳 탭 → 바로 닫힘', !(await isOpen()));
      const grip = async () => p.evaluate(() => { const g = document.querySelector('.sh-wrap:not(.closing) .sh-grip').getBoundingClientRect(); return { x: Math.round(g.left + g.width / 2), y: Math.round(g.top + g.height / 2) }; });
      const mdrag = async (x, y, d) => { await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 8; i++) { await p.mouse.move(x, y + d * i / 8); await sleep(16); } await p.mouse.up(); await sleep(450); };
      await open(); let g = await grip(); await mdrag(g.x, g.y, 40);
      const small = { open: await isOpen(), tf: await p.evaluate(() => document.querySelector('.sh-wrap:not(.closing) .sh').style.transform) };
      g = await grip(); await mdrag(g.x, g.y + 120, -100); const up = await isOpen();
      g = await grip(); await mdrag(g.x, g.y, 320);
      ok('마우스로 끌기: 조금(40px)은 제자리 · 위로는 그대로 · 많이(320px) 끌면 닫힘', small.open && !small.tf && up && !(await isOpen()), { small, up });
      const cdp = await c.newCDPSession(p);
      const tdrag = async (x, y, d, steps = 8) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        for (let i = 1; i <= steps; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + d * i / steps }] }); await sleep(16); }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(450); };
      await open(); await p.evaluate(() => { document.querySelector('.sh-wrap:not(.closing) .sh').scrollTop = 300; }); await sleep(100);
      await tdrag(180, 500, 200); const scrolled = { open: await isOpen(), st: await p.evaluate(() => document.querySelector('.sh-wrap:not(.closing) .sh').scrollTop) };
      await p.evaluate(() => { document.querySelector('.sh-wrap:not(.closing) .sh').scrollTop = 0; }); await sleep(100);
      await tdrag(180, 400, 260); const bodyPull = await isOpen();
      ok('손가락으로 끌기: 본문이 스크롤된 상태면 스크롤만 · 맨 위에서 아래로 당기면 닫힘', scrolled.open && scrolled.st < 300 && !bodyPull, { scrolled, bodyPull });
      await open(); g = await grip(); await tdrag(g.x, g.y, 90, 2); const flick = await isOpen();
      await openDay(); await sleep(500); g = await grip(); await tdrag(g.x, g.y, 300); const day = await isOpen();
      ok('빠르게 튕기면 닫힘 · 날짜 상세 시트도 같은 끌어 닫기', !flick && !day, { flick, day });
      await openDay(); await sleep(500); await p.click('.sh-wrap:not(.closing) [data-ds="pick"]').catch(() => {}); await sleep(500);
      const stk = await p.evaluate(() => { const k = document.getElementById('stkPick'); return !!k && !k.hidden; });
      await p.keyboard.press('Escape'); await sleep(400); const under = await isOpen();
      if (under) { g = await grip(); await tdrag(g.x, g.y, 300); }
      ok('날짜 시트 버튼 탭은 끌기로 오인 안 됨(스티커 고르기 열림) · 고르기 닫은 뒤 날짜 시트 끌어 닫기', stk && under && !(await isOpen()), { stk, under });
      await c.close();
      // 기본 테마: 기기가 다크 모드여도 밝게
      c = await ctx(); p = await c.newPage(); watch(p, 'v64-theme'); await p.emulateMedia({ colorScheme: 'dark' });
      const th = () => p.evaluate(() => ({ t: document.documentElement.dataset.theme, meta: document.querySelector('meta[name="theme-color"]').content, bg: getComputedStyle(document.body).backgroundColor }));
      const light = (x) => x.t === 'light' && x.meta === '#f6f2ea' && (x.bg.match(/\d+/g) || [0]).slice(0, 3).every((v) => +v > 200);
      await p.goto(BASE + 'app.html?start=1', { waitUntil: 'domcontentloaded' }); await p.waitForSelector('.splash', { timeout: 8000 }); await sleep(500);
      const t1 = await th();
      await p.$eval('.splash [data-act="demo"]', (x) => x.click()); await p.waitForSelector('h1.hello', { timeout: 5000 }); await sleep(500); const t2 = await th();
      await p.evaluate(() => { GC.store.S.prefs.theme = 'auto'; GC.store.save(); }); // 예전 기본값을 저장해 둔 사용자
      await p.reload({ waitUntil: 'domcontentloaded' }); await sleep(1500); const t3 = await th();
      await p.evaluate(() => GC.app.applyPrefs()); await p.emulateMedia({ colorScheme: 'light' }); await p.emulateMedia({ colorScheme: 'dark' }); await sleep(200); const t4 = await th();
      await shot(p, '19d-dark-device-light-app');
      ok('기기 다크 모드에서도 첫 진입 · 견본 · 예전 auto 저장값 · 새로고침 · 기기 테마 변경 모두 밝게(#f6f2ea)', [t1, t2, t3, t4].every(light), { t1, t2, t3, t4 });
      await p.evaluate(() => GC.ui.go('settings')); await sleep(500);
      const seg = await p.evaluate(() => Array.from(document.querySelectorAll('[data-act="pref"][data-k="theme"]')).map((b) => b.textContent + ':' + b.getAttribute('aria-pressed')));
      await p.click('[data-act="pref"][data-k="theme"][data-v="dark"]'); await sleep(300); const d1 = await th();
      await p.reload({ waitUntil: 'domcontentloaded' }); await sleep(1500); const d2 = await th();
      await p.evaluate(() => GC.ui.go('settings')); await sleep(500); await p.click('[data-act="pref"][data-k="theme"][data-v="light"]'); await sleep(300);
      await p.reload({ waitUntil: 'domcontentloaded' }); await sleep(1500); const l2 = await th();
      ok('설정 화면 밝기 = 「밝게」·「어둡게」 2개 · 어둡게 저장은 새로고침해도 유지 · 다시 밝게도 유지', seg.join() === '밝게:true,어둡게:false' && d1.t === 'dark' && d1.meta === '#15130f' && d2.t === 'dark' && light(l2), { seg, d1, d2, l2 });
      await c.close();
      const SRC = ['js/app.js', 'soloTheme.js', '2d.html', '3d.html', 'index.html', 'app.html', 'css/app.css'].map((f) => fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f), 'utf8') : '').join('\n');
      ok('앱 · 2D · 3D · 인트로 어디에도 기기 다크 모드 자동 전환(prefers-color-scheme: dark) 없음', !/prefers-color-scheme:\s*dark/.test(SRC));
    }
    // ── 20) v64.6 모든 시트 공통 ×·끌어 닫기·바깥 탭 · 「자동으로 들어온 내역이에요.」 시트 줄 ──
    {
      ({ c, p } = await demoPage());
      const rows = (q) => p.evaluate((sel) => Array.from(document.querySelectorAll(sel + ' .item')).filter((x) => x.offsetParent && x.querySelector(':scope > .ia')).map((x) => {
        const it = x.querySelector('.it'), b = it.querySelector('b'), ia = x.querySelector(':scope > .ia'), r = x.getBoundingClientRect(), ri = it.getBoundingClientRect(), ra = ia.getBoundingClientRect();
        return { name: b.textContent.slice(0, 20), gain: ia.classList.contains('gain'), itW: Math.round(ri.width), iaW: Math.round(ra.width), rowW: Math.round(r.width), bH: Math.round(b.getBoundingClientRect().height), lh: parseFloat(getComputedStyle(b).lineHeight) || 24,
          tags: Array.from(b.querySelectorAll('.tag')).map((t) => { const g = t.getBoundingClientRect(); return { txt: t.textContent, w: Math.round(g.width), inside: g.right <= ri.right + 1, disp: getComputedStyle(t).display }; }) }; }), q);
      await p.evaluate(() => { const y = GC.u.addDays(GC.u.today(), -1); GC.auto.ingestText('가게콕핏 자동입력\n' + y + ' | 매출 | 홀 매출 | 675000 | 피클 확인\n' + y + ' | 지출 | 식자재 | 32000 | 피클 확인', 'pickle'); });
      for (const [m, f] of [['light', 'm'], ['dark', 'm'], ['light', 'xl'], ['dark', 'xl']]) {
        await look(p, m, f); await p.evaluate(() => GC.auto.act('auto-view')); await sleep(600);
        const rs = await rows('.sh-wrap:not(.closing)'), hall = rs.find((x) => x.gain && /홀 매출/.test(x.name));
        const bad = rs.filter((x) => x.itW < x.rowW * 0.4 || x.iaW > x.rowW * 0.5 || x.bH > x.lh * 2.6 || x.tags.some((t) => t.w > 140 || t.w > x.itW * 0.8 || !t.inside || t.disp !== 'inline-block'));
        if (m === 'light' && f === 'm') await shot(p, '20-auto-view');
        ok('「자동으로 들어온 내역이에요.」 시트: 홀 매출 가로 · 「피클」 배지 작게 · 금액 .gain (' + m + ' · ' + f + ')', hall && hall.tags.some((t) => t.txt === '피클' && t.w < 80) && rs.some((x) => !x.gain) && !bad.length && (await over(p)) <= 0, { hall, bad });
        await p.evaluate(() => GC.ui.closeSheet()); await sleep(350);
      }
      await look(p, 'light', 'm');
      const id = await p.evaluate(() => GC.store.S.ledger[0].id);
      const clickAct = (a, extra) => p.evaluate(([a, extra]) => { const bt = document.createElement('button'); bt.dataset.act = a; Object.assign(bt.dataset, extra || {}); document.querySelector('main').appendChild(bt); bt.click(); bt.remove(); }, [a, extra]);
      const SHEETS = [['자동으로 들어온 내역', () => p.evaluate(() => GC.auto.act('auto-view'))], ['피클에게 보낼 글', () => p.evaluate(() => GC.auto.act('inlet-show'))], ['어제 매출', () => clickAct('yday')],
        ['다른 일 보기', () => clickAct('more')], ['영수증 · 카드', () => clickAct('intake')], ['날짜 상세', async () => clickAct('day', { date: await p.evaluate(() => GC.u.today()) })],
        ['한 건 보기', () => clickAct('detail', { id: String(id) })], ['확인 창(confirmBox)', () => p.evaluate(() => GC.ui.confirmBox('지울까요?', '지우기', '아니요', () => {}))]];
      const cdp = await c.newCDPSession(p);
      const isOpen = () => p.evaluate(() => !!document.querySelector('.sh-wrap:not(.closing)'));
      const reset = async () => { await p.evaluate(() => { document.querySelectorAll('.sh-wrap').forEach((x) => x.remove()); GC.ui.go('home'); }); await sleep(300); };
      const res = [];
      for (const [name, open] of SHEETS) {
        const r = { name };
        await reset(); await open(); await sleep(500);
        const x = await p.evaluate(() => { const w = Array.from(document.querySelectorAll('.sh-wrap:not(.closing)')).pop(); const b = w && w.querySelector('.sh-head [data-act="sheet-close"]'); const q = b && b.getBoundingClientRect();
          const st = w && w.querySelector('.sh').getBoundingClientRect(); return q ? { right: Math.round(q.right), top: Math.round(q.top - st.top), w: Math.round(q.width), vis: getComputedStyle(b).visibility !== 'hidden' } : null; });
        r.x = !!(x && x.vis && x.right > 300 && x.right <= 360 && x.top >= 0 && x.top < 70 && x.w >= 40); r.pos = x;
        if (x) { await p.click('.sh-wrap:not(.closing) .sh-head [data-act="sheet-close"]'); await sleep(400); r.xClose = !(await isOpen()); }
        await reset(); await open(); await sleep(500); await p.mouse.click(180, 20); await sleep(400); r.dim = !(await isOpen());
        await reset(); await open(); await sleep(500);
        const g = await p.evaluate(() => { const e = Array.from(document.querySelectorAll('.sh-wrap:not(.closing) .sh-grip')).pop().getBoundingClientRect(); return { x: Math.round(e.left + e.width / 2), y: Math.round(e.top + e.height / 2) }; });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [g] });
        for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: g.x, y: g.y + 40 * i }] }); await sleep(16); }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(450); r.drag = !(await isOpen());
        res.push(r);
      }
      const fail = res.filter((r) => !(r.x && r.xClose && r.dim && r.drag));
      ok('모든 시트(자동 내역 · 피클에게 보낼 글 · 어제 매출 · 다른 일 보기 · 영수증 · 날짜 상세 · 한 건 보기 · 확인 창): 우측 상단 × · 바깥 탭 · 손잡이 끌기 모두 닫힘', !fail.length, fail);
      await reset(); await p.evaluate(() => GC.auto.act('inlet-show')); await sleep(500);
      const foc = await p.evaluate(() => { const a = document.activeElement; return a && !a.closest('.sh-head.x-only'); });
      ok('덧붙인 × 가 첫 포커스를 빼앗지 않음(본문 첫 칸부터)', foc);
      const UI = fs.readFileSync(path.join(ROOT, 'js/ui.js'), 'utf8');
      ok('× 는 ui.sheet 공통 기본값(opt.close === false 일 때만 뺌) · 다른 곳에서 시트를 따로 만들지 않음', /opt\.title \|\| opt\.close !== false/.test(UI) && !['auto', 'tools', 'screens', 'extras', 'flows', 'rank', 'bridge', 'backfill'].some((f) => /class="sh-wrap|className = 'sh-wrap/.test(fs.readFileSync(path.join(ROOT, 'js/' + f + '.js'), 'utf8'))));
      await c.close();
    }
    // ── 21) v64.7 스티커 고르기(#stkPick) · 스티커 샵(#stkShop) 창도 끌어 닫기 (× · 바깥 탭은 그대로) ──
    {
      ({ c, p } = await demoPage());
      const cdp = await c.newCDPSession(p);
      const tdrag = async (pt, d, steps = 8) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt] });
        for (let i = 1; i <= steps; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: pt.x, y: pt.y + d * i / steps }] }); await sleep(16); }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(450); };
      const vis = (id) => p.evaluate((i) => { const k = document.getElementById(i); return !!k && !k.hidden; }, id);
      const grab = (id) => p.evaluate((i) => { const g = document.querySelector('#' + i + ' .stk-grab').getBoundingClientRect(); return { x: Math.round(g.left + g.width / 2), y: Math.round(g.top + g.height / 2) }; }, id);
      const openPick = async () => { await p.evaluate(() => { document.querySelectorAll('.sh-wrap').forEach((x) => x.remove()); const bt = document.createElement('button'); bt.dataset.act = 'day'; bt.dataset.date = GC.u.today(); document.querySelector('main').appendChild(bt); bt.click(); bt.remove(); });
        await sleep(500); await p.click('.sh-wrap:not(.closing) [data-ds="pick"]'); await sleep(500); };
      const openShop = async () => { await p.evaluate(() => { document.querySelectorAll('.sh-wrap').forEach((x) => x.remove()); GC.ui.go('home'); }); await sleep(300); await p.evaluate(() => { const bt = document.createElement('button'); bt.dataset.act = 'stk-shop'; document.querySelector('main').appendChild(bt); bt.click(); bt.remove(); }); await sleep(600); };
      const r = {};
      await openPick(); r.pickOpen = await vis('stkPick'); let g = await grab('stkPick');
      await tdrag(g, 40); r.small = await vis('stkPick'); r.tf = await p.evaluate(() => document.querySelector('#stkPick .stk-box').style.transform);
      g = await grab('stkPick'); await tdrag(g, 320); r.pickClosed = !(await vis('stkPick')); r.dayStays = await p.evaluate(() => !!document.querySelector('.sh-wrap:not(.closing)'));
      await shot(p, '21-after-pick-drag');
      await openPick(); g = await grab('stkPick'); await p.mouse.move(g.x, g.y); await p.mouse.down(); for (let i = 1; i <= 8; i++) { await p.mouse.move(g.x, g.y + 40 * i); await sleep(16); } await p.mouse.up(); await sleep(450); r.mouse = !(await vis('stkPick'));
      await openPick(); await p.click('#stkPick .stk-x'); await sleep(200); r.x = !(await vis('stkPick'));
      await openPick(); await p.mouse.click(180, 15); await sleep(200); r.bg = !(await vis('stkPick'));
      ok('스티커 고르기: 조금(40px)은 제자리 · 손잡이 끌기/마우스 끌기로 닫힘(밑의 날짜 시트는 그대로) · × · 바깥 탭 그대로', r.pickOpen && r.small && !r.tf && r.pickClosed && r.dayStays && r.mouse && r.x && r.bg, r);
      const s = {};
      await openShop(); s.open = await vis('stkShop'); await shot(p, '21b-shop');
      const sc = await p.evaluate(() => { const box = document.querySelector('#stkShop .stk-box'); const el = Array.from(box.querySelectorAll('*')).find((x) => /auto|scroll/.test(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight + 40);
        if (!el) return null; el.scrollTop = 200; const q = el.getBoundingClientRect(); return { x: Math.round(q.left + q.width / 2), y: Math.round(q.top + 60), st: el.scrollTop }; });
      if (sc && sc.st > 0) { await tdrag({ x: sc.x, y: sc.y }, 200); s.scrolledStays = await vis('stkShop'); } else s.scrolledStays = 'no-scroller';
      g = await grab('stkShop'); await tdrag(g, 320); s.closed = !(await vis('stkShop'));
      await openShop(); g = await grab('stkShop'); await tdrag({ x: g.x, y: g.y + 60 }, 260); s.topPull = !(await vis('stkShop'));
      ok('스티커 샵: 안쪽이 스크롤된 상태면 스크롤만 · 손잡이 끌기 · 맨 위에서 아래로 당기면 닫힘', s.open && s.scrolledStays === true && s.closed && s.topPull, s);
      const SK = fs.readFileSync(path.join(ROOT, 'soloStickers.js'), 'utf8');
      ok('soloStickers.js 시트 공통(sheet())에 dragClose · 닫을 때 s.close()', /dragClose\(s\);/.test(SK) && /setTimeout\(function \(\) \{ s\.close\(\); reset\(\); \}, 200\)/.test(SK));
      await c.close();
    }
    // ── 22) v64.8 메모 5/6 안내·예시 분기 · 「다음」/「없어요」 버튼이 입력을 바로 따라옴 ──
    {
      const ivState = () => p.evaluate(() => ({ name: document.getElementById('ivName').textContent, lead: (document.querySelector('#ivStep .iv-lead') || {}).textContent || '',
        ph: (document.querySelector('#ivStep input[data-k="memo"]') || {}).placeholder || '', next: document.getElementById('ivNext').textContent, hidden: document.getElementById('ivNext').hidden }));
      const toMemo = async (pre) => { await p.evaluate((pr) => { GC.flows.write(pr); GC.ui.ivGoName('메모'); }, pre); await sleep(500); return ivState(); };
      const closeIv = async () => { await p.click('#ivClose'); await sleep(300); if (await p.$('.sh-wrap:not(.closing) [data-cf="1"]')) { await p.click('.sh-wrap:not(.closing) [data-cf="1"]'); } await sleep(400); };
      const memo = '#ivStep input[data-k="memo"]';
      // 용돈기입장
      c = await ctx(); p = await c.newPage(); watch(p, 'v648-pocket');
      await p.goto(BASE + 'app.html?mode=pocket&start=1', { waitUntil: 'domcontentloaded' }); await p.waitForSelector('.splash [data-act="demo"]', { timeout: 8000 }); await p.click('[data-act="demo"]');
      await p.waitForSelector('h1.hello', { timeout: 5000 }); await sleep(800);
      const pin = await toMemo({ type: 'sales', category: '용돈', amount: 30000, date: await p.evaluate(() => GC.u.today()) });
      await shot(p, '22-pocket-in-memo');
      ok('용돈 「들어온 돈」 메모: 「어디서 받은 돈인지…」 · 「예) 할아버지 용돈, 심부름값」 · 빈 칸은 「없어요」', pin.name === '메모' && pin.lead === '어디서 받은 돈인지 적어 두면 나중에 찾기 쉬워요.' && pin.ph === '예) 할아버지 용돈, 심부름값' && pin.next === '없어요', pin);
      await p.fill(memo, '할아버지용돈'); const t1 = (await ivState()).next;
      await p.fill(memo, ''); const t2 = (await ivState()).next;
      await p.fill(memo, '   '); const t3 = (await ivState()).next;
      await p.fill(memo, ''); await p.focus(memo); const cdp = await c.newCDPSession(p); let ime = 'cdp';
      try { await cdp.send('Input.imeSetComposition', { text: '할', selectionStart: 1, selectionEnd: 1 }); } catch (e) { ime = 'none'; }
      await sleep(100); const t4 = (await ivState()).next;
      try { await cdp.send('Input.insertText', { text: '할' }); } catch (e) { /* 없음 */ } await sleep(100); const t5 = (await ivState()).next;
      await p.fill(memo, '할아버지 용돈'); await p.click('#ivBack'); await sleep(400); await p.click('#ivNext'); await sleep(500); const back = await ivState();
      await p.fill(memo, '   '); await p.click('#ivNext'); await sleep(500); const conf = await p.evaluate(() => document.getElementById('ivStep').textContent);
      ok('입력→「다음」 · 지우면/공백만→「없어요」 · 한글 조합 중·조합 끝→「다음」 · 뒤로 갔다 와도 「다음」 · 공백 메모는 확인 화면에 안 남음', t1 === '다음' && t2 === '없어요' && t3 === '없어요' && t4 === '다음' && t5 === '다음' && back.name === '메모' && back.next === '다음' && !/메모/.test(conf.replace('이렇게 적을게요.', '')), { t1, t2, t3, ime, t4, t5, back, conf: conf.slice(0, 80) });
      await closeIv();
      const pout = await toMemo({ type: 'variable', scope: 'store', category: '간식', amount: 3000, date: await p.evaluate(() => GC.u.today()) });
      ok('용돈 「나간 돈」 메모: 「어디에 썼는지…」 · 「예) 편의점 간식, 문구점」', pout.lead === '어디에 썼는지 적어 두시면 나중에 찾기 쉬워요.' && pout.ph === '예) 편의점 간식, 문구점', pout);
      await closeIv();
      await p.evaluate(() => GC.flows.write({ kind: 'in' })); await sleep(500);
      const nw0 = await ivState(); await p.click('#ivStep [data-val="new|sales|store"]'); await sleep(300); const nw1 = await ivState();
      const php = await p.evaluate(() => document.querySelector('#newCatBox input').placeholder);
      await p.fill('#newCatBox input', '세뱃돈'); await p.click('#ivNext'); await sleep(500); const nw2 = await ivState();
      ok('「＋ 직접 적기」: 고르기 전엔 다음 버튼 없음 → 고르면 「다음」 보임 → 이름 적고 누르면 다음 칸(얼마) · 들어온 돈 예시는 「예) 세뱃돈」', nw0.hidden && !nw1.hidden && nw1.next === '다음' && nw2.name === '얼마' && /세뱃돈/.test(php), { nw0, nw1, nw2, php });
      await c.close();
      // 가게(매장)
      ({ c, p } = await demoPage());
      const sin = await toMemo({ type: 'sales', category: '홀 매출', amount: 100000, date: await p.evaluate(() => GC.u.today()) });
      ok('가게 매출 메모: 「어디서 들어온 매출인지…」 · 「예) 홀 단체 주문, 배달 특이사항」', sin.lead === '어디서 들어온 매출인지, 메모할 내용이 있으면 적어 두세요.' && sin.ph === '예) 홀 단체 주문, 배달 특이사항' && sin.next === '없어요', sin);
      await closeIv();
      const withMemo = await p.evaluate(() => { const e = GC.store.S.ledger.find((x) => x.type !== 'sales' && x.memo); return e && { type: e.type, scope: e.scope, category: e.category, amount: e.amount, date: GC.u.today() }; });
      const sout = await toMemo(withMemo);
      ok('가게 지출 메모: 예전 문구·예시 그대로', sout.lead === '어디서 샀는지, 무엇을 샀는지 적어 두시면 나중에 찾기 쉬워요.' && sout.ph === '예) 노브랜드 감자튀김 2봉', sout);
      await p.click('#ivStep [data-memo]'); await sleep(200); const chip = await ivState();
      ok('전에 쓰신 메모 칩을 누르면 바로 「다음」', chip.next === '다음', chip);
      await closeIv();
      await c.close();
    }
    // ── 23) v64.10 v64.9 회귀 2곳: 계급 띠 견본 문구 다 보임 · 지출 분석 막대 비교 문구와 금액 사이 8px ──
    {
      ({ c, p } = await demoPage());
      const rk = [];
      const fits = (ff, tag) => p.evaluate(([ff, tag]) => { const e = document.querySelector('.rk-next'); return { f: ff, tag, t: e.textContent, sw: e.scrollWidth, cw: e.clientWidth, sh: e.scrollHeight, ch: e.clientHeight }; }, [ff, tag]);
      for (const f of ['m', 'l', 'xl']) { await look(p, 'light', f); await p.evaluate(() => GC.ui.go('home')); await sleep(400);
        rk.push(await fits(f, 'demo'));
        // 실사용 상태 문구(가장 긴 경우): 「대통령까지 100명」+「만료 · 연장」, 「가장 높은 계급이에요」+「👑 평생 무료」
        for (const [nx, pl] of [['대통령까지 100명', '만료 · 연장'], ['가장 높은 계급이에요', '👑 평생 무료']]) {
          await p.evaluate(([nx, pl]) => { const s = document.querySelector('[data-rk-strip]'); s.querySelector('.rk-next').textContent = nx; s.querySelector('.rk-plan').textContent = pl; }, [nx, pl]);
          rk.push(await fits(f, nx)); }
      }
      ok('홈 계급 띠: 견본 「로그인하면 내 계급이 생겨요」·실사용 문구 모두 말줄임 없이 다 보임 (보통 · 크게 · 아주 크게)', rk.filter((x) => x.tag === 'demo').every((x) => x.t === '로그인하면 내 계급이 생겨요') && rk.every((x) => x.sw <= x.cw && x.sh <= x.ch + 1), rk);
      await look(p, 'light', 'm'); await p.evaluate(() => GC.ui.go('analysis')); await sleep(900);
      const gaps = await p.evaluate(() => Array.from(document.querySelectorAll('.bar-r .bl')).filter((x) => x.offsetParent).map((x) => { const s = x.querySelector('span'), b = x.querySelector('b'); if (!s || !b) return null;
        const r = document.createRange(); r.selectNodeContents(s); const sr = r.getBoundingClientRect(); return Math.round(b.getBoundingClientRect().left - sr.right); }).filter((v) => v !== null));
      ok('지출 분석 막대: 비교 문구와 금액 사이 8px 이상(모든 줄)', gaps.length > 0 && gaps.every((g) => g >= 8), gaps);
      await c.close();
    }
    // ── 24) v64.19 「어제 매출 비어 있어요」 배너: 06:00부터 · 부드러운 톤 · 🤖 피클에게 채워달라고 하기 먼저 ──
    {
      const KST = (hm) => Date.parse('2026-12-21T' + hm + ':00+09:00');
      c = await ctx({ tz: 'Asia/Seoul' });
      // 페이지의 Date 를 가짜 시각으로(흐르는 시계) — window.__now(t) 로 시각만 바꾼다
      await c.addInitScript((t0) => { const R = Date; let off = t0 - R.now();
        class D extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }
        window.Date = D; window.__now = (t) => { off = t - R.now(); }; }, KST('00:30'));
      p = await c.newPage(); watch(p, 'v64.19');
      await p.goto(BASE + 'app.html?start=1', { waitUntil: 'domcontentloaded' });
      await p.waitForSelector('.splash [data-act="demo"]', { timeout: 8000 }); await p.$eval('.splash [data-act="demo"]', (x) => x.click());
      await p.waitForSelector('h1.hello', { timeout: 5000 }); await sleep(1000);
      // 어제(12/20 일요일) 첫 채널만 남기고 비운다 · 쉬는 날/시작일 조건은 끈다
      const miss = await p.evaluate(() => { const S = GC.store.S; delete S.setupAt; S.config.offDays = []; S.closed = {}; S.seen = {};
        const y0 = GC.store.yesterday(); const keep = y0.list.map((x) => x.c).find((c) => /배민/.test(c)) || y0.list[0].c; // v64.37 배달앱만 남기면 홀 매출이 빠진 곳
        S.ledger = S.ledger.filter((e) => !(e.date === y0.date && e.type === 'sales' && e.category !== keep));
        if (!S.ledger.some((e) => e.date === y0.date && e.type === 'sales')) GC.store.add({ date: y0.date, type: 'sales', category: keep, amount: 500000 });
        GC.ui.home(); return GC.store.yesterday(); });
      await sleep(700);
      const home = () => p.evaluate(() => { const n = document.querySelector('.nudge[data-n="yday"], .nudge:has([data-n="yday"])');
        const tile = Array.from(document.querySelectorAll('[data-act="yday"]')).find((x) => !x.closest('.nudge'));
        return { banner: !!n, cls: n && n.className, text: n && n.querySelector('p').textContent, hint: n && (n.querySelector('.nudge-hint') || {}).textContent,
          btns: n ? Array.from(n.querySelectorAll('.acts button')).map((x) => [x.dataset.act, x.textContent, x.classList.contains('pri') ? 'pri' : x.classList.contains('ghost') ? 'ghost' : '', x.dataset.n]) : [],
          tile: tile && tile.textContent }; });
      ok('v64.19 시험 준비: 어제 2026-12-20 · 빠진 채널 1곳 이상', miss.date === '2026-12-20' && miss.missing.length >= 1, miss);
      let h = await home();
      ok('v64.19 KST 00:30 → 배너 없음 · 타일 「어제 매출 · 빠진 곳 ' + miss.missing.length + '군데」 그대로', !h.banner && h.tile && h.tile.includes('어제 매출') && h.tile.includes('빠진 곳 ' + miss.missing.length + '군데'), h);
      await shot(p, 'v64-24-0030');
      await p.click('[data-act="yday"]'); await sleep(500);
      const ys = await p.evaluate(() => { const w = document.querySelector('.sh-wrap:not(.closing)'); return w && w.textContent; });
      ok('v64.19 00:30 타일 누르면 어제 매출 시트(2026년 12월 20일 · 아직 비어 있어요)', ys && ys.includes('2026년 12월 20일') && ys.includes('아직 비어 있어요'), ys);
      await p.keyboard.press("Escape"); await sleep(400);
      const at = async (hm) => { await p.evaluate((t) => { window.__now(t); GC.ui.home(); }, KST(hm)); await sleep(600); return home(); };
      const h559 = await at('05:59'), h600 = await at('06:00'), h610 = await at('06:10');
      ok('v64.19 05:59 없음 · 06:00 · 06:10 있음', !h559.banner && h600.banner && h610.banner, [h559.banner, h600.banner, h610.banner]);
      h = h610; const josa = (w) => { const k = w.charCodeAt(w.length - 1) - 0xac00; return k >= 0 && k <= 11171 && k % 28 ? '이' : '가'; };
      const last = miss.missing[miss.missing.length - 1];
      ok('v64.19 문구 「어제 ' + miss.missing.join(', ') + josa(last) + ' 아직 비어 있어요.」 + 안내 한 줄', h.text.startsWith('어제 ' + miss.missing.join(', ') + josa(last) + ' 아직 비어 있어요.') && /피클이 어제 매출을 채워 넣어요/.test(h.hint || ''), h);
      const want = [['yday-pickle', '🤖 피클에게 채워달라고 하기', 'pri', 'yday'], ['yday-fill', '직접 적기', 'ghost', 'yday'], ['yday-off', '어제는 쉬었어요', 'ghost', 'yday'], ['yday', '어제 매출 보기', 'ghost', 'yday']];
      ok('v64.19 버튼 순서 · pri/ghost · data-n=yday', JSON.stringify(h.btns) === JSON.stringify(want), h.btns);
      ok('v64.19 붉은 warn 아님(soft)', !/\bwarn\b/.test(h.cls) && /\bsoft\b/.test(h.cls), h.cls);
      const tone = await p.evaluate(() => { const n = document.querySelector('.nudge.soft'); const o = document.createElement('div'); o.style.background = 'var(--warn-soft)'; document.body.appendChild(o);
        const r = [getComputedStyle(n).backgroundColor, getComputedStyle(o).backgroundColor]; o.remove(); return r; });
      ok('v64.19 배경색 = 금빛(경고색 아님)', tone[0] !== tone[1], tone);
      for (const m of ['light', 'dark']) { await look(p, m, 'm'); await sleep(200); await shot(p, 'v64-24-banner-' + m);
        const lay = await p.evaluate(() => { const bs = Array.from(document.querySelectorAll('.nudge.soft .acts button')).map((x) => x.getBoundingClientRect()); return { y0: bs[0].top, rest: Math.min(...bs.slice(1).map((r) => r.top)), right: Math.max(...bs.map((r) => r.right)) }; });
        ok('v64.19 ' + m + ': 피클 버튼 맨 위 한 줄 · 버튼 넘침 0 · 가로 넘침 0', lay.y0 < lay.rest && lay.right <= 360 && (await over(p)) <= 0, lay); }
      await look(p, 'light', 'm');
      // ④ 피클에게 부탁
      const pm = (mode) => p.evaluate((mode) => { window.__sh = []; window.__clip = '';
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.__clip = t; } } });
        Object.defineProperty(navigator, 'share', { configurable: true, value: mode === 'none' ? undefined : async (d) => { window.__sh.push(d); if (mode === 'abort') throw new DOMException('x', 'AbortError'); if (mode === 'deny') throw new DOMException('x', 'NotAllowedError'); } }); }, mode);
      const after = () => p.evaluate(() => ({ clip: window.__clip, sh: window.__sh, toast: document.querySelector('#toast.on') && document.querySelector('#toast').textContent, banner: !!document.querySelector('[data-n="yday"]'), sheet: (document.querySelector('.sh-wrap:not(.closing)') || {}).textContent || '' }));
      const prompt = await p.evaluate(() => GC.tools.yesterdayPicklePrompt());
      const first = await p.evaluate(() => GC.auto.prompt());
      const lines = prompt.split('\n');
      ok('v64.19 지시문 3줄: 피클 연결 글 · 어제(2026년 12월 20일 일요일) 빠진 채널 전부 · 부탁', lines.length === 3 && lines[0] === first && lines[0].includes('?by=pickle') && lines[1] === '어제(2026년 12월 20일 일요일) 매출 중 아직 비어 있는 항목: ' + miss.missing.join(', ') && /피클이 채워 넣어 주세요/.test(lines[2]), lines);
      await pm('abort'); await p.click('.nudge [data-act="yday-pickle"]'); await sleep(500); let a = await after();
      ok('v64.19 공유 닫음(AbortError) → 배너 유지 · 「공유를 닫았어요…」 · 복사됨', a.banner && /공유를 닫았어요/.test(a.toast || '') && a.clip === prompt && a.sh.length === 1 && a.sh[0].text === prompt && a.sh[0].title === '가게콕핏 어제 매출', a);
      await pm('deny'); await p.click('.nudge [data-act="yday-pickle"]'); await sleep(500); a = await after();
      ok('v64.19 공유 실패 → 「복사했어요. 피클 앱을 열고 붙여 넣어 주세요」 · 배너 유지', a.banner && /피클 앱을 열고 붙여 넣어/.test(a.toast || '') && a.clip === prompt, a);
      await pm('ok'); await p.click('.nudge [data-act="yday-pickle"]'); await sleep(600); a = await after();
      const seen = await p.evaluate(() => GC.store.S.seen['nudge-' + GC.u.today()]);
      ok('v64.19 공유 성공 → 클립보드·공유 같은 글 · 배너 사라짐 · seen 에 yday · 토스트', !a.banner && a.clip === prompt && a.sh[0].text === prompt && (seen || []).includes('yday') && /피클에게 부탁했어요/.test(a.toast || ''), [a, seen]);
      h = await home(); ok('v64.19 배너 숨긴 뒤에도 타일 「어제 매출」 그대로', h.tile && h.tile.includes('빠진 곳'), h);
      await p.evaluate(() => { GC.store.S.seen = {}; GC.ui.home(); }); await sleep(500);
      await pm('none'); await p.click('.nudge [data-act="yday-pickle"]'); await sleep(600); a = await after();
      ok('v64.19 공유 미지원 → 복사 + 「다시 복사」 안내 시트 · 배너 숨김', a.clip === prompt && /클립보드에 복사했어요/.test(a.sheet) && !!(await p.$('.sh-wrap:not(.closing) [data-cp]')), a);
      await p.evaluate(() => { document.querySelectorAll(".sh-wrap").forEach((x) => x.remove()); GC.store.S.seen = {}; GC.ui.home(); }); await sleep(600);
      // ⑤ 나머지 버튼
      await p.click('.nudge [data-act="yday-fill"]'); await sleep(700);
      const iv = await p.evaluate(() => { const e = document.querySelector('#iv'); return e && !e.hidden && e.textContent; });
      ok('v64.19 직접 적기 → 어제 매출 적기 인터뷰', !!iv && iv.includes('어제 ' + miss.missing[0]), iv && iv.slice(0, 80));
      await p.click('#ivClose'); await sleep(300); if (await p.$('.sh-wrap:not(.closing) [data-cf="1"]')) await p.click('.sh-wrap:not(.closing) [data-cf="1"]'); await sleep(500);
      await p.evaluate(() => GC.ui.home()); await sleep(500);
      await p.click('.nudge [data-act="yday"]'); await sleep(500);
      const ys2 = await p.evaluate(() => { const w = document.querySelector('.sh-wrap:not(.closing)'); return w && w.textContent; });
      ok('v64.19 어제 매출 보기 → 어제 매출 시트', ys2 && ys2.includes('어제 합계'), ys2);
      await p.keyboard.press("Escape"); await sleep(400);
      await p.click('.nudge [data-act="yday-off"]'); await sleep(600);
      a = await after(); const closed = await p.evaluate(() => (GC.store.S.closed || {})['2026-12-20']);
      ok('v64.19 어제는 쉬었어요 → closed[2026-12-20] · 배너 사라짐', !!closed && !a.banner, [closed, a.banner]);
      await c.close();
    }
    // ── 25) v64.20 장부 내역: 검색 중에도 기간 선택이 먹고 검색어는 그대로 · 검색창 360px 넘침 0 ──
    {
      ({ c, p } = await demoPage());
      const K = await p.evaluate(() => { const u = GC.u, st = GC.store; const k = u.ym(u.today()), k1 = u.prevYm(k), k2 = u.prevYm(k1);
        [[k + '-03', 'variable', 'store', '식자재', 120000, '한우상점 패티'], [k + '-05', 'variable', 'personal', '식비', 9000, '한우상점 직원식'], [k1 + '-10', 'variable', 'store', '식자재', 230000, '한우상점 정육'],
         [k1 + '-12', 'sales', undefined, '홀 매출', 50000, '한우상점 단체'], [k2 + '-07', 'variable', 'store', '식자재', 70000, '한우상점']].forEach(([date, type, scope, category, amount, memo]) => st.add({ date, type, scope, category, amount, memo }));
        GC.ui.go('list'); return { k, k1, k2 }; });
      await sleep(700);
      const Q = '한우상점';
      // 화면이 보여 주는 것 vs 같은 조건으로 장부에서 직접 찾은 것
      const view = () => p.evaluate(() => { const lr = document.querySelector('#lr'); const b = lr.querySelectorAll('.sum3 b');
        return { label: document.querySelector('#lm b').textContent, q: document.querySelector('#q').value, sum: Array.from(b).map((x) => x.textContent), ids: Array.from(lr.querySelectorAll('.item[data-id]')).map((x) => x.dataset.id).sort() }; });
      const want = (q, k, kind) => p.evaluate(([q, k, kind]) => { const st = GC.store, u = GC.u;
        const f = { kind: kind === 'personal' ? 'out' : kind === 'all' ? '' : kind, scope: kind === 'personal' ? 'personal' : kind === 'out' ? 'store' : '' };
        if (k) { const [a, b] = st.monthRange(k); f.from = a; f.to = b; }
        const rows = st.search(q, f); const tIn = rows.filter((e) => e.type === 'sales').reduce((a, e) => a + e.amount, 0), tOut = rows.filter((e) => e.type !== 'sales').reduce((a, e) => a + e.amount, 0);
        return { sum: rows.length ? [rows.length + '건', u.man(tIn), u.man(tOut)] : [], ids: rows.map((e) => e.id).sort(), label: k ? u.monthLabel(k) : '모든 기간' }; }, [q, k, kind]);
      const same = (v, w) => v.label === w.label && JSON.stringify(v.sum) === JSON.stringify(w.sum) && JSON.stringify(v.ids) === JSON.stringify(w.ids);
      const type = async (t) => { await p.fill('#q', t); await sleep(450); };
      await type(Q); let v = await view(), w = await want(Q, null, 'all');
      ok('v64.20 검색어 처음 입력 → 「모든 기간」 · 전체 기간 결과(5건)', same(v, w) && v.ids.length === 5, [v, w]);
      await p.click('[data-act="list-m"][data-d="-1"]'); await sleep(500); v = await view(); w = await want(Q, K.k1, 'all');
      ok('v64.20 검색 중 「<」 → 검색어 유지 · 지난달 라벨 · 건수/매출/지출/목록 = 그 달 검색 결과', v.q === Q && same(v, w) && v.ids.length === 2, [v, w]);
      await p.click('[data-act="list-m"][data-d="1"]'); await sleep(500); v = await view(); w = await want(Q, K.k, 'all');
      ok('v64.20 검색 중 「>」 → 이번 달 · 검색어 유지 · 결과 일치', v.q === Q && same(v, w) && v.ids.length === 2, [v, w]);
      await p.click('#lm b'); await sleep(500);
      const sh = await p.evaluate(() => { const w = document.querySelector('.sh-wrap:not(.closing)'); return { t: w && w.textContent, all: !!(w && w.querySelector('[data-act="mpick-all"]')) }; });
      ok('v64.20 기간 라벨 → 「언제를 볼까요?」 시트 · 「모든 기간 보기」 버튼', /언제를 볼까요/.test(sh.t || '') && sh.all, sh);
      await p.click('.sh-wrap:not(.closing) [data-act="mpick-go"][data-k="' + K.k2 + '"]').catch(async () => { // 다른 해면 해를 넘긴다
        await p.click('.sh-wrap:not(.closing) [data-act="mpick-y"][aria-label="지난해"]'); await sleep(200); await p.click('.sh-wrap:not(.closing) [data-act="mpick-go"][data-k="' + K.k2 + '"]'); });
      await sleep(600); v = await view(); w = await want(Q, K.k2, 'all');
      ok('v64.20 월 고르기 → 검색어 유지 · 그 달(' + w.label + ')만', v.q === Q && same(v, w) && v.ids.length === 1, [v, w]);
      await p.click('#lm b'); await sleep(400); await p.click('.sh-wrap:not(.closing) [data-act="mpick-all"]'); await sleep(600); v = await view(); w = await want(Q, null, 'all');
      ok('v64.20 「모든 기간 보기」 → 검색어 유지 · 모든 기간 복귀', v.q === Q && same(v, w), [v, w]);
      await p.click('[data-act="list-m"][data-d="1"]'); await sleep(500); v = await view(); w = await want(Q, K.k1, 'all');
      ok('v64.20 「모든 기간」에서 「>」 → 고른 달(' + K.k2.slice(5) + '월) 기준 다음 달 · 검색어 유지', v.q === Q && same(v, w), [v, w]);
      await type(Q + ' 정육'); v = await view(); w = await want(Q + ' 정육', K.k1, 'all');
      ok('v64.20 월 고른 뒤 검색어 더 입력 → 고른 달 유지', v.label === w.label && same(v, w) && v.ids.length === 1, [v, w]);
      await type('한우'); v = await view(); w = await want('한우', K.k1, 'all');
      ok('v64.20 검색어 일부 지워도 고른 달 유지', same(v, w), [v, w]);
      const kinds = [];
      let at = K.k1;
      for (const [kind, k] of [['in', K.k1], ['out', K.k1], ['personal', K.k], ['all', K.k]]) {
        if (k !== at) { await p.click('[data-act="list-m"][data-d="1"]'); await sleep(400); at = k; }
        await p.click('[data-act="list-kind"][data-v="' + kind + '"]'); await sleep(500);
        v = await view(); w = await want('한우', k, kind); kinds.push([kind, same(v, w) && v.q === '한우', v.sum, w.sum]); }
      ok('v64.20 종류 세그(매출 · 가게 지출 · 개인 · 모두) + 검색어 + 기간 함께 필터', kinds.every((x) => x[1]), kinds);
      await type(''); v = await view(); w = await want('', K.k, 'all');
      ok('v64.20 검색어 모두 지움 → 월 보기 복귀(' + w.label + ')', v.label === w.label && same(v, w), [v, w]);
      await type(Q); v = await view();
      ok('v64.20 다시 검색 → 다시 「모든 기간」', v.label === '모든 기간', v);
      await shot(p, 'v64-25-list-search');
      for (const m of ['light', 'dark']) { await look(p, m, 'm'); await sleep(150);
        const wd = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, s: (() => { const e = document.querySelector('.search'); return [e.clientWidth, e.scrollWidth]; })() }));
        ok('v64.20 ' + m + ': 장부 내역 검색창 360px 가로 넘침 0 (scrollWidth ≤ 360 · innerWidth 360)', wd.sw <= 360 && wd.iw === 360 && wd.s[1] <= wd.s[0] && (await over(p)) <= 0, wd); }
      await look(p, 'light', 'm');
      await c.close();
    }
    // ── 26) v64.21 효자 메뉴: briefing.menuInsights → 경영 진단 아래 2줄 띠 + 자세히 시트 · 없으면 빈 박스 없음 · 용돈기입장 미노출 ──
    {
      ({ c, p } = await demoPage());
      const MI = { forMonth: '2026-11', hero: [{ name: '치즈버거', qty: 412, revenue: 3708000, estCost: 1360000, fee: 420000, estProfit: 1928000, sharePct: 31, note: '배달 비중 60% · 수수료 빼도 가장 많이 남아요' }, { name: '더블버거', qty: 205, revenue: 2460000, estCost: 1010000, fee: 300000, estProfit: 1150000, sharePct: 18 }],
        watch: [{ name: '감자튀김 세트', qty: 530, revenue: 3445000, estCost: 1550000, fee: 980000, estProfit: 915000, marginPct: 12, note: '배달 수수료가 커서 남는 게 적어요' }], coverageNote: '정육 거래처 11월분은 사장님 확인 금액으로 넣었어요' };
      const setDoc = (mi) => p.evaluate((mi) => { GC.store.S.demo = false; const t = GC.u.today();
        GC.bench._doc = { forDate: t, forMonth: GC.u.ym(t), basis: 'ledger', lines: [{ k: 'sales', text: '이번 달은 매출이 잘 나오고 있어요', value: '61%', note: '목표 2,500만 원' }], updatedAt: Date.now(), by: 'pickle', ...(mi === undefined ? {} : { menuInsights: mi }) };
        GC.ui.go('home'); }, mi);
      const strip = () => p.evaluate(() => { const m = document.querySelector('.mi'); const d = document.querySelector('.diag');
        return { has: !!m, rows: m ? Array.from(m.querySelectorAll('.mi-r')).map((r) => r.textContent) : [], act: m && m.dataset.act, tag: m && m.tagName, afterDiag: !!(m && d && (d.compareDocumentPosition(m) & 4)), hint: !!document.querySelector('.mi-hint'), boxes: document.querySelectorAll('.mi, .mi-c').length,
          fit: m ? Array.from(m.querySelectorAll('.mi-r > span')).every((x) => x.getBoundingClientRect().right <= m.getBoundingClientRect().right + 0.5) : true }; });
      await setDoc(MI); await sleep(900);
      let st = await strip();
      ok('v64.21 menuInsights 있음 → 경영 진단 아래 2줄 띠(👑 효자 메뉴 · ⚠️ 남는 게 적은 메뉴) · 버튼 data-act=menu-ins · 힌트 없음', st.has && st.tag === 'BUTTON' && st.act === 'menu-ins' && st.afterDiag && !st.hint && st.rows.length === 2 && st.rows[0] === '👑효자 메뉴치즈버거 · 더블버거' && st.rows[1] === '⚠️남는 게 적은 메뉴감자튀김 세트', st);
      for (const m of ['light', 'dark']) { await look(p, m, 'm'); await sleep(150); const el = await p.$('.mi'); await el.scrollIntoViewIfNeeded(); await shot(p, 'v64-26-strip-' + m);
        ok('v64.21 ' + m + ': 띠 360px 가로 넘침 0', (await over(p)) <= 0 && (await p.evaluate(() => document.documentElement.scrollWidth)) <= 360); }
      await look(p, 'light', 'm');
      await setDoc({ ...MI, hero: [{ name: '트러플 머쉬룸 스위스 치즈 더블 패티 버거', estProfit: 1 }, { name: '할라피뇨 베이컨 체다 스모크 버거 세트', estProfit: 1 }, { name: '오리지널 클래식 버거 라지 세트', estProfit: 1 }] }); await sleep(700);
      st = await strip();
      ok('v64.21 긴 메뉴 이름 → 말줄임 · 띠 안에 들어감 · 가로 넘침 0', st.has && st.fit && (await over(p)) <= 0, st);
      await setDoc(MI); await sleep(700);
      await p.click('.mi'); await sleep(600);
      const sh = await p.evaluate(() => { const w = document.querySelector('.sh-wrap:not(.closing)'); return w && { t: w.textContent, cards: w.querySelectorAll('.mi-c').length, add: (w.querySelector('[data-mi="add"]') || {}).textContent, menus: (w.querySelector('[data-mi="menus"]') || {}).textContent }; });
      const needs = ['효자 메뉴', '치즈버거', '412개', '3,708,000원', '1,360,000원', '420,000원', '1,928,000원', '전체 이익 중31%', '배달 비중 60%', '남는 게 적은 메뉴', '감자튀김 세트', '남는 비율12%', '판매 수량', '추정 원가', '배달 수수료', '월 순이익 기여', '11월 기준', '추정치', '포스 상품별 매출과 장부·메일 매입 내역으로 피클이 추정한 값이에요. 실제와 다를 수 있어요.', '정육 거래처 11월분'];
      ok('v64.21 띠 누르면 자세히 시트: 수량 · 매출 · 추정 원가 · 수수료 · 순이익 기여 · 비율 · note · 추정치 안내 · coverageNote · 버튼 2개', sh && sh.cards === 3 && needs.every((x) => sh.t.includes(x)) && sh.add === '빠진 고기·주류 매입 더 넣기' && sh.menus === '직접 원가 수정하기', sh && needs.filter((x) => !sh.t.includes(x)));
      await p.click('.sh-wrap:not(.closing) [data-mi="menus"]'); await sleep(700);
      ok('v64.21 「직접 원가 수정하기」 → 메뉴 원가 화면', await p.evaluate(() => GC.ui.current().name === 'menus' && !document.querySelector('.sh-wrap:not(.closing)')));
      await p.evaluate(() => GC.ui.go('home')); await sleep(600); await p.click('.mi'); await sleep(500);
      await p.click('.sh-wrap:not(.closing) [data-mi="add"]'); await sleep(700);
      const iv = await p.evaluate(() => { const e = document.querySelector('#iv'); return e && !e.hidden && e.textContent; });
      ok('v64.21 「빠진 고기·주류 매입 더 넣기」 → 기존 지출 적기 인터뷰(어디에 쓰신 돈이에요?)', !!iv && /어디에 쓰신 돈이에요/.test(iv), iv && iv.slice(0, 80));
      await p.click('#ivClose'); await sleep(300); if (await p.$('.sh-wrap:not(.closing) [data-cf="1"]')) await p.click('.sh-wrap:not(.closing) [data-cf="1"]'); await sleep(400);
      // 잘못된 데이터 방어
      await setDoc({ hero: [{ name: '콜라', qty: 120 }], watch: [] }); await sleep(600); st = await strip();
      ok('v64.21 hero 만 → 효자 메뉴 한 줄만', st.has && st.rows.length === 1 && st.rows[0] === '👑효자 메뉴콜라', st);
      await setDoc({ hero: [null, 5, 'x', { name: '' }, { name: '   ' }, { name: '사이다', qty: '많이', revenue: NaN, estProfit: Infinity, note: 7 }], watch: 'x', coverageNote: { a: 1 }, forMonth: 'oops' }); await sleep(600); st = await strip();
      await p.click('.mi'); await sleep(500);
      const bad = await p.evaluate(() => { const w = document.querySelector('.sh-wrap:not(.closing)'); return w && { t: w.textContent, rows: w.querySelectorAll('.receipt .r').length }; });
      ok('v64.21 잘못된 항목 섞임 → 이름 있는 것만 · 잘못된 숫자 줄 안 그림 · 안 깨짐', st.rows.length === 1 && st.rows[0] === '👑효자 메뉴사이다' && bad && bad.rows === 0 && !/NaN|Infinity|undefined|\[object|oops/.test(bad.t) && /추정치/.test(bad.t), [st, bad]);
      await p.keyboard.press('Escape'); await sleep(400);
      const none = [];
      for (const mi of [{ hero: [], watch: [] }, 'garbage', null, 42]) { await setDoc(mi); await sleep(500); const x = await strip(); none.push([mi, x.has, x.boxes, x.hint]); }
      await setDoc(undefined); await sleep(500); const nd = await strip(); none.push(['(필드 없음)', nd.has, nd.boxes, nd.hint]);
      ok('v64.21 hero · watch 비었거나 잘못된 값 · 필드 없음 → 띠 · 빈 박스 없음 · 장부 충분하면 힌트도 없음', none.every((x) => !x[1] && !x[2] && !x[3]), none);
      // 장부가 적을 때만 한 줄 힌트
      await p.evaluate(() => { const S = GC.store.S; const t = GC.u.today(); S.ledger = S.ledger.filter((e) => e.date <= t && e.date >= GC.u.addDays(t, -6)); GC.ui.go('home'); }); await sleep(700);
      const hint = await p.evaluate(() => { const h = document.querySelector('.mi-hint'); return { t: h && h.textContent, inDiag: !!(h && h.closest('.diag')), cls: h && h.className, mi: !!document.querySelector('.mi') }; });
      ok('v64.21 장부 적음(7일치) · menuInsights 없음 → 경영 진단 끝에 조용한 한 줄 힌트(diag-n) · 띠 없음', hint.t === '한 달치 매출·매입이 쌓이거나 지난 1~2달 내역을 불러오면 우리 가게 진짜 효자 메뉴도 짚어 드려요' && hint.inDiag && /diag-n/.test(hint.cls) && !hint.mi, hint);
      ok('v64.21 힌트 상태 360px 가로 넘침 0', (await over(p)) <= 0);
      await setDoc(MI); await sleep(600); st = await strip();
      ok('v64.21 장부 적어도 menuInsights 있으면 띠만(힌트 없음)', st.has && !st.hint, st);
      await c.close();
      // 용돈기입장(?mode=pocket) — 피클 문서에 menuInsights 가 있어도 안 그림
      c = await ctx(); p = await c.newPage(); watch(p, 'v64.21-pocket');
      await p.goto(BASE + 'app.html?mode=pocket&start=1', { waitUntil: 'domcontentloaded' });
      await p.waitForSelector('.splash [data-act="demo"]', { timeout: 8000 }); await p.$eval('.splash [data-act="demo"]', (x) => x.click()); await p.waitForSelector('h1.hello', { timeout: 5000 }); await sleep(900);
      const pk = await p.evaluate((mi) => { GC.store.S.demo = false; const t = GC.u.today();
        GC.bench._doc = { forDate: t, forMonth: GC.u.ym(t), basis: 'ledger', lines: [{ k: 'sales', text: 'x' }], menuInsights: mi }; GC.ui.go('home');
        return new Promise((r) => setTimeout(() => r({ pocket: GC.store.S.config.mode, mi: !!document.querySelector('.mi'), hint: !!document.querySelector('.mi-hint'), fn: GC.bench.menuIns(), txt: /효자 메뉴/.test(document.body.textContent) }), 700)); }, MI);
      ok('v64.21 ?mode=pocket → 효자 메뉴 띠 · 힌트 · 문구 없음', pk.pocket === 'pocket' && !pk.mi && !pk.hint && pk.fn === null && !pk.txt, pk);
      await c.close();
    }
    // ── 27) v64.22 2d.html 증분 동기화: 변경분 ch 를 rows 에 합침 · 사본이 뒤처지면 서버 전체 보정 · 스킴 v 없는 기기 전체 재동기화 ──
    {
      c = await ctx(); p = await c.newPage(); watch(p, 'v64.22');
      await p.goto(BASE + '2d.html?start=1', { waitUntil: 'load' }); await sleep(2000);
      // 가짜 Firestore(서버 · 기기 사본 · 지운 기록)로 loadUserDataFromCloud() 를 그대로 돌린다
      const run = (sc) => p.evaluate(async (sc) => {
        const TS = { fromMillis: (m) => ({ toMillis: () => m }) };
        const server = new Map(sc.server.map((x) => [x.id, x])), cache = new Map(sc.cache.map((x) => [x.id, x])), del = sc.del || [], calls = [];
        const mk = (x) => ({ id: x.id, data: () => ({ id: x.id, type: 'sales', date: x.date || '2026-12-21', category: '홀 매출', amount: x.amt, memo: '', updatedAt: TS.fromMillis(x.u) }) });
        const snap = (a) => ({ docs: a, size: a.length, forEach: (f) => a.forEach(f) });
        const cfgDoc = { id: 'config', data: () => ({ name: '시험 가게', icon: '🍔', industryKey: 'burger', industryName: '양식·버거', sales: ['홀 매출'], fixed: ['월세'], variable: ['식자재'] }) };
        window.collection = (db, ...pp) => ({ path: pp.join('/') }); window.query = (ref, w) => ({ ref, w }); window.where = (f, op, v) => ({ f, op, v }); window.Timestamp = TS;
        window.doc = (db, path, id) => ({ path, id });
        window.getDoc = async (r) => { calls.push('getDoc:' + r.id); if (!server.has(r.id)) cache.delete(r.id); return {}; };
        window.getDocsFromCache = async (ref) => (ref.path.endsWith('/settings') ? snap([cfgDoc]) : snap([...cache.values()].map(mk)));
        window.getDocs = async (q) => {
          if (q.path && q.path.endsWith('/settings')) return snap([cfgDoc]);
          if (q.path) { calls.push('full'); if (sc.fullFails) throw new Error('offline'); server.forEach((x) => cache.set(x.id, x)); return snap([...server.values()].map(mk)); }
          const v = q.w.v.toMillis();
          if (q.ref.path.endsWith('_deleted')) return snap(del.filter((g) => g.at > v).map((g) => ({ id: g.id, data: () => ({ deletedAt: TS.fromMillis(g.at) }) })));
          calls.push('ch'); const a = [...server.values()].filter((x) => x.u > v); if (sc.chToCache) a.forEach((x) => cache.set(x.id, x)); return snap(a.map(mk));
        };
        const K = 'v31sync:users/U/ledger';
        if (sc.st) localStorage.setItem(K, JSON.stringify(Object.assign({ f: Date.now() - 3600e3 }, sc.st))); else localStorage.removeItem(K);
        currentUser = { uid: 'U' };
        await loadUserDataFromCloud();
        return { calls, ids: dbData.map((r) => r.id).sort(), sum: dbData.reduce((a, r) => a + r.amount, 0), st: JSON.parse(localStorage.getItem(K) || 'null') };
      }, sc);
      const A = { id: 'A', u: 100, amt: 15874100, date: '2026-12-20' }, B = { id: 'B', u: 200, amt: 500000, date: '2026-12-20' }, C = { id: 'C', u: 400, amt: 1188300 }, D = { id: 'D', u: 600, amt: 30000 };
      // ① 평소: ch 가 사본에 들어감 → 서버 전체 안 부름 · 합친 rows · 지운 B 빠짐
      let r = await run({ server: [A, C, D], cache: [A, B, C], st: { v: 2, u: 400, d: 0, n: 3 }, chToCache: true, del: [{ id: 'B', at: 500 }] });
      ok('v64.22 평소 증분: 변경분 D 합침 · 지운 B 빠짐 · 서버 전체 안 부름 · 기준시각 600 · 스킴 v2', r.ids.join() === 'A,C,D' && !r.calls.includes('full') && r.calls.includes('ch') && r.st.u === 600 && r.st.v === 2 && r.st.n === 3, r);
      // ② ch 가 사본에 없는 문서 → rows 에 합침(서버 전체가 실패해도 남음) + 전체 보정 시도
      r = await run({ server: [A, B, C, D], cache: [A, B, C], st: { v: 2, u: 400, d: 0, n: 3 }, fullFails: true });
      ok('v64.22 ch 가 사본에 없는 문서(D) → rows 에 합침 · 전체 보정 시도(실패해도 D 남음)', r.ids.join() === 'A,B,C,D' && r.calls.includes('full') && r.sum === 15874100 + 500000 + 1188300 + 30000, r);
      // ③ 사본이 기준시각보다 옛것(사장님 폰 상태): 사본 A,B(~200) · 기준시각 500 · 새벽 저장분 C(400) 는 ch(>500)로 안 옴 → 전체 보정으로 C 복구
      r = await run({ server: [A, B, C, D], cache: [A, B], st: { v: 2, u: 500, d: 0, n: 2 }, chToCache: true });
      ok('v64.22 사본이 뒤처짐(stale) → 서버 전체 보정 · 새벽 저장분 1,188,300원 복구', r.calls.includes('full') && r.ids.join() === 'A,B,C,D' && r.sum === 15874100 + 500000 + 1188300 + 30000 && r.st.u === 600, r);
      // ④ 스킴 v 없는 예전 기준시각(v31sync 구버전) → 증분 안 타고 전체 재동기화 · v2 로 저장
      r = await run({ server: [A, B, C], cache: [A, B], st: { u: 500, d: 0 }, chToCache: true });
      ok('v64.22 v31sync 구버전(스킴 v 없음) → 이번 한 번 서버 전체 재동기화 · C 복구 · v:2 저장', r.calls[0] === 'full' && !r.calls.includes('ch') && r.ids.join() === 'A,B,C' && r.st.v === 2 && r.st.n === 3, r);
      r = await run({ server: [A, B, C], cache: [A, B, C], st: { v: 1, u: 400, d: 0 } });
      ok('v64.22 스킴 v 가 낮으면(v:1) 전체 재동기화', r.calls[0] === 'full' && r.st.v === 2, r);
      // 순수 합치기: 지운 뒤 다시 적은 문서는 남고, 지운 것만 빠짐
      const mg = await p.evaluate(() => { const TS = (m) => ({ toMillis: () => m }); const ms = (v) => (v && v.toMillis ? v.toMillis() : 0); const d = (id, u) => ({ id, data: () => ({ id, updatedAt: TS(u) }) });
        const m = window.v6422Merge([d('A', 100), d('B', 200), d('E', 250)], [d('E', 900), d('F', 950)], [{ id: 'B', at: 300 }, { id: 'E', at: 800 }], { u: 200, d: 0, n: 3 }, ms);
        return { ids: m.docs.map((x) => x.id).sort().join(), u: m.u, d: m.d, stale: m.stale, why: m.why }; });
      ok('v64.22 합치기: 지운 B 빠짐 · 지운 뒤 다시 적은 E 남음 · 새 F 추가 · 기준시각 950/800 · F 는 사본에 없어 보정 표시', mg.ids === 'A,E,F' && mg.u === 950 && mg.d === 800 && mg.stale && mg.why.length === 1, mg);
      await p.evaluate(() => { currentUser = null; });
      await c.close();
    }
//__MORE__
  } catch (e) { ok('예외 없음', false, e.stack); }
  ok('콘솔 오류 0', errors.length === 0, errors);
  await b.close(); server.close();
  const bad = results.filter((x) => !x).length;
  console.log(`\n${results.length - bad}/${results.length} 통과`);
  process.exit(bad ? 1 : 0);
})();
