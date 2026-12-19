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
  const over = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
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
//__MORE__
  } catch (e) { ok('예외 없음', false, e.stack); }
  ok('콘솔 오류 0', errors.length === 0, errors);
  await b.close(); server.close();
  const bad = results.filter((x) => !x).length;
  console.log(`\n${results.length - bad}/${results.length} 통과`);
  process.exit(bad ? 1 : 0);
})();
