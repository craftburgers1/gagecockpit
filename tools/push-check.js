// v64.53 확인: 자동 등록 알림 — 문구(functions/push.js) · 설정 「알림」 칸(켜기 · 끄기 · 막힘 · 로그아웃) · sw.js 가 실제로 받은 푸시와 누르기 · 360 · 390px
// 실행: (cd functions && npm ci) 한 번 → 저장소 폴더에서 node tools/push-check.js [스크린샷 폴더]. LIVE=https://gagecockpit.com/ 을 주면 배포된 화면으로
// 묶음 발송(한 번의 자동 등록 = 한 장) · 404 · 410 정리는 functions/push.test.js (cd functions && npm test)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8813, LIVE = process.env.LIVE || '', BASE = LIVE || `http://localhost:${PORT}/`, SHOTS = process.argv[2];
const { _test: P } = require('../functions/push.js');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(q.url, BASE).pathname).slice(1) || 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const results = [];
const ok = (name, pass, info) => { results.push(!!pass); console.log((pass ? 'PASS ' : 'FAIL ') + name + (info !== undefined && !pass ? '  — ' + JSON.stringify(info) : '')); };
const same = (name, got, want) => ok(name, JSON.stringify(got) === JSON.stringify(want), got);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

function copy() {
  const now = Date.parse('2027-01-02T09:00:00+09:00'), E = '이 자동으로 등록되었어요';
  const s = (amount, date = '2027-01-01', x) => ({ by: 'pickle', type: 'sales', category: '홀 매출', amount, date, memo: '계좌 110-123-456789', ...x }), o = (amount, category, type = 'variable') => ({ by: 'pickle', type, category, amount, date: '2027-01-01', memo: '비밀' });
  const t = (name, rows, want, at = now) => same(name, P.bodyOf(rows, at), want);
  t('매출만 · 어제', [s(1234000)], '어제 매출 1,234,000원' + E);
  t('매출만 · 오늘', [s(5000, '2027-01-02')], '오늘 매출 5,000원' + E);
  t('매출만 · 다른 날', [s(5000, '2026-12-31')], '12월 31일 매출 5,000원' + E);
  t('한국 시간 자정 직후에도 어제', [s(5000, '2027-01-01')], '어제 매출 5,000원' + E, Date.parse('2027-01-02T00:05:00+09:00'));
  t('여러 줄 합산', [s(1000000), s(200000), s(34000)], '어제 매출 1,234,000원' + E);
  t('여러 날 매출', [s(1000), s(2000, '2026-12-31')], '매출 3,000원(2일치)' + E);
  t('지출만', [o(50000, '식자재')], '지출 50,000원(식자재)' + E);
  t('지출 같은 항목 여러 줄', [o(50000, '식자재'), o(1000, '식자재')], '지출 51,000원(식자재)' + E);
  t('지출 여러 항목 → 가장 큰 것 외', [o(1000, '소모품'), o(900000, '월세', 'fixed'), o(50000, '식자재')], '지출 951,000원(월세 외)' + E);
  t('항목 이름이 없는 지출', [o(1000, '')], '지출 1,000원(미분류)' + E);
  t('매출 + 지출', [s(1234000), o(50000, '식자재')], '어제 매출 1,234,000원 · 지출 50,000원' + E);
  t('0원 · 환불만', [s(0), o(-3000, '식자재')], '자동으로 등록된 내역이 있어요');
  const c = P.cardOf(P.bodyOf([s(1000), o(2000, '식자재')], now)), flat = JSON.stringify(c);
  ok('메모 · 계좌가 들어가지 않음', !/계좌|110-|비밀/.test(flat), flat);
  same('카드 모양', [c.title, c.tag, c.renotify, c.vibrate, c.icon, c.badge, c.image, c.data, c.actions], ['하루를 돌아볼 시간이에요', 'auto-ledger', true, [200, 100, 200], '/icons/icon-192.png', '/icons/favicon-32.png', 'https://gagecockpit.com/assets/push-auto-card.jpg', { url: 'https://gagecockpit.com/' }, [{ action: 'open', title: '장부 확인하기' }, { action: 'close', title: '닫기' }]]);
  same("by 가 'pickle' 인 줄만", ['pickle', 'owner', 'sms', 'auto', undefined].map((by) => P.isFresh({ by }, now)), [true, false, false, false, false]);
  ok('VAPID 공개키가 화면과 서버에서 같음', src('js/push.js').includes("VAPID_PUBLIC_KEY = '" + P.VAPID_PUBLIC_KEY + "'") && Buffer.from(P.VAPID_PUBLIC_KEY, 'base64url').length === 65);
  const jpg = fs.readFileSync(path.join(ROOT, 'assets/push-auto-card.jpg')); ok('그림 100KB 이하 JPEG', jpg.length <= 102400 && jpg[0] === 0xff && jpg[1] === 0xd8, jpg.length);
}

(async () => {
  copy();
  if (!LIVE) await new Promise((r) => server.listen(PORT, r));
  const b = await chromium.launch({ channel: 'chromium' }); const errors = []; // 새 헤드리스: 알림이 진짜로 만들어짐
  async function open(width, sw) {
    const c = await b.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: SHOTS ? 2 : 1, locale: 'ko-KR', timezoneId: 'Asia/Seoul', serviceWorkers: sw ? 'allow' : 'block' });
    if (sw) await c.grantPermissions(['notifications'], { origin: new URL(BASE).origin });
    await c.route((u) => !u.href.startsWith(BASE) && !/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname), (r) => r.abort());
    await c.addInitScript(() => { try { localStorage.setItem('soloInstallTipSeen', '1'); localStorage.setItem('soloTourDoneV1', '1'); } catch (e) {} });
    const p = await c.newPage(); p.setDefaultTimeout(10000);
    p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text()); });
    await p.goto(BASE + 'app.html?mode=pro&start=1', { waitUntil: 'domcontentloaded' }); await p.waitForSelector('[data-act="demo"]', { timeout: 30000 });
    await p.click('[data-act="demo"]'); await p.waitForSelector('h1.hello'); return { c, p };
  }
  // 계정 · 권한 · 푸시 서버를 가짜로: 무엇이 저장되고 지워지는지 window.T 에 남는다
  const fake = (p) => p.evaluate(() => {
    const T = window.T = { docs: {}, asked: 0, perm: 'default', next: 'granted', sub: null, subs: 0, opt: null, calls: [], reply: { result: { sent: 1 } } };
    Object.defineProperty(Notification, 'permission', { configurable: true, get: () => T.perm });
    Notification.requestPermission = async () => { T.asked++; return (T.perm = T.next); };
    const reg = { pushManager: { getSubscription: async () => T.sub, subscribe: async (o) => { T.opt = { visible: o.userVisibleOnly, key: o.applicationServerKey.length }; const n = ++T.subs; T.endpoint = T.endpoint || 'https://fcm.googleapis.com/fcm/send/abc';
      return (T.sub = { endpoint: T.endpoint, toJSON: () => ({ endpoint: T.endpoint, keys: { p256dh: 'pk', auth: 'au' } }), unsubscribe: async () => { T.sub = null; return true; } }); } } };
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { ready: Promise.resolve(reg), getRegistration: async () => reg } });
    const F = { doc: (db, ...a) => a.join('/'), setDoc: async (k, v) => { T.docs[k] = v; }, deleteDoc: async (k) => { delete T.docs[k]; }, serverTimestamp: () => 'ts' };
    T.login = (uid) => { const C = GC.cloud._C; C.M = { F, U: { signOut: async () => {} } }; C.db = {}; C.user = uid ? { uid, email: 'a@example.com', displayName: '민수', getIdToken: async () => 'tok' } : null; };
    const real = window.fetch; window.fetch = async (u, o) => { if (!/testAutoPush$/.test(u)) return real(u, o); T.calls.push([u, o.method, o.headers.Authorization, o.body]); return new Response(JSON.stringify(T.reply)); };
  });
  const see = (p) => p.evaluate(() => { const q = (s) => document.querySelector('#pushPanel ' + s); return { state: GC.push.state(), on: q('[data-v="on"]').getAttribute('aria-pressed'), off: q('[data-v="off"]').getAttribute('aria-pressed'), say: q('#pushSay') ? q('#pushSay').textContent : '', btn: q('.btn') ? q('.btn').textContent : '', docs: Object.keys(T.docs), asked: T.asked }; });
  const go = async (p) => { await p.evaluate(() => GC.ui.go('settings', {})); await sleep(250); };
  const tap = async (p, s) => { await p.click('#pushPanel ' + s); await sleep(250); };
  const toast = (p) => p.evaluate(() => document.querySelector('#toast').textContent);
  const fit = (p) => p.evaluate(() => ({ wrap: document.querySelector('#pushPanel .seg').getBoundingClientRect().top > document.querySelector('#pushPanel .switch span').getBoundingClientRect().bottom, over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('#pushPanel button')].map((x) => x.getBoundingClientRect().height).filter((h) => h < 44), two: [...document.querySelectorAll('#pushPanel .switch span,#pushPanel button')].filter((x) => { const r = document.createRange(); r.selectNodeContents(x); return new Set([...r.getClientRects()].map((z) => Math.round(z.top))).size > 1; }).map((x) => x.textContent) }));
  const shot = async (p, n) => { if (SHOTS) { await p.evaluate(() => document.querySelector('#toast').classList.remove('on')); await sleep(600); await p.locator('#pushPanel').scrollIntoViewIfNeeded(); await p.locator('#pushPanel').screenshot({ path: path.join(SHOTS, n + '.png') }); } };
  try {
    for (const w of [390, 360]) {
      const { c, p } = await open(w); await fake(p); await go(p);
      let v = await see(p); same(w + ' 로그인 전: 안내와 로그인 버튼', [v.state, v.say, v.btn], ['login', '로그인하면 알림을 받을 수 있어요', '로그인하기']);
      const led = await p.evaluate(() => JSON.stringify([GC.store.S.ledger, GC.store.S.config]));
      await p.evaluate(() => T.login('me')); await go(p); v = await see(p);
      same(w + ' 처음엔 꺼짐 · 화면만 열어서는 권한을 묻지 않음', [v.state, v.on, v.off, v.asked, v.docs.length], ['off', 'false', 'true', 0, 0]); await shot(p, 'off-' + w);
      const words = await p.textContent('#pushPanel'); ok(w + ' 문구', words.includes('자동 등록 알림 받기') && words.includes('피클이 매출·지출을 자동으로 등록하면 폰 알림으로 알려 드려요.'), words);
      await tap(p, '[data-v="on"]'); v = await see(p); const saved = await p.evaluate(() => [Object.values(T.docs)[0], T.opt]);
      same(w + ' 켜기: 상태 · 시험 버튼', [v.state, v.on, v.say, v.btn, v.asked, v.docs.length], ['on', 'true', '켜져 있어요', '시험 알림 보내기', 1, 1]);
      ok(w + ' 저장 자리 users/me/pushSubs/{40자}', /^users\/me\/pushSubs\/[0-9a-f]{40}$/.test(v.docs[0]), v.docs);
      ok(w + ' 저장 모양', Object.keys(saved[0]).sort().join() === 'createdAt,endpoint,keys,ua,updatedAt' && saved[0].ua.length <= 60 && saved[0].keys.p256dh === 'pk' && saved[0].keys.auth === 'au', saved[0]); same(w + ' 구독 옵션', saved[1], { visible: true, key: 65 });
      same(w + ' 폭 · 누르기 44px · 한 줄', await fit(p), { wrap: false, over: 0, small: [], two: [] }); await shot(p, 'on-' + w);
      await go(p); v = await see(p); same(w + ' 다시 열어도 켜짐', [v.state, v.asked], ['on', 1]);
      await tap(p, '[data-act="push-test"]'); same(w + ' 시험 알림 호출', await p.evaluate(() => T.calls), [['https://asia-northeast3-alluser-77808.cloudfunctions.net/testAutoPush', 'POST', 'Bearer tok', '{"data":{}}']]); ok(w + ' 시험 알림 안내', (await toast(p)).includes('시험 알림을 보냈어요'));
      await p.evaluate(() => { T.reply = { error: { status: 'FAILED_PRECONDITION' } }; }); await tap(p, '[data-act="push-test"]'); ok(w + ' 켜진 기기가 없다는 답', (await toast(p)).includes('껐다가 다시'));
      await p.evaluate(() => { const old = T.sub; T.endpoint = 'https://fcm.googleapis.com/fcm/send/new'; old.endpoint = T.endpoint; }); await go(p); v = await see(p); ok(w + ' 푸시 주소가 바뀌면 새로 저장', v.docs.length === 2, v.docs);
      await p.evaluate(() => { const k = Object.keys(T.docs)[0]; delete T.docs[k]; });
      await tap(p, '[data-v="off"]'); v = await see(p); same(w + ' 끄기: 문서와 구독 삭제', [v.state, v.docs.length, await p.evaluate(() => T.sub)], ['off', 0, null]);
      await tap(p, '[data-v="on"]'); await p.evaluate(() => { T.login('other'); }); await go(p); v = await see(p); same(w + ' 다른 계정이 로그인하면 앞 사람 구독은 끊김', [v.state, await p.evaluate(() => T.sub)], ['off', null]);
      await p.evaluate(() => { T.login('me'); T.docs = {}; }); await go(p); await tap(p, '[data-v="on"]'); await p.evaluate(() => GC.app.logout()); await sleep(300); same(w + ' 로그아웃하면 문서와 구독 삭제', await p.evaluate(() => [Object.keys(T.docs).length, T.sub]), [0, null]);
      await p.evaluate((l) => { const [ledger, config] = JSON.parse(l); GC.store.replace(Object.assign({}, GC.store.S, { setup: true, demo: true, ledger, config })); T.login('me'); T.perm = 'default'; T.next = 'denied'; }, led); await go(p); await tap(p, '[data-v="on"]'); v = await see(p);
      same(w + ' 막힘', [v.state, v.say, v.btn, v.docs.length], ['denied', '알림이 막혀 있어요. 휴대폰 설정 → 앱 → Chrome(또는 가게콕핏) → 알림에서 허용으로 바꿔 주세요.', '다시 확인하기', 0]); same(w + ' 막힘 화면 폭', await fit(p), { wrap: false, over: 0, small: [], two: [] }); await shot(p, 'denied-' + w);
      await p.evaluate(() => { T.perm = 'default'; }); await tap(p, '[data-act="push-check"]'); same(w + ' 다시 확인하기', (await see(p)).state, 'off');
      await p.evaluate(() => { delete window.PushManager; }); await go(p); v = await see(p); same(w + ' 지원 안 됨', [v.state, v.say, v.btn], ['none', '이 브라우저는 알림을 지원하지 않아요', '']);
      await p.evaluate(() => sessionStorage.setItem('gcc.mode', 'pocket')); await go(p); ok(w + ' 용돈기입장으로 열면 칸 없음', !(await p.$('#pushPanel')));
      await c.close();
    }
    // ── 진짜 서비스 워커에 푸시를 넣어 본다 ──
    const { c, p } = await open(390, true); const sw = c.serviceWorkers()[0] || await c.waitForEvent('serviceworker'); await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
    const cdp = await c.newCDPSession(p); let id = ''; cdp.on('ServiceWorker.workerRegistrationUpdated', (e) => e.registrations.forEach((r) => { if (r.scopeURL === BASE) id = r.registrationId; })); await cdp.send('ServiceWorker.enable'); await sleep(500);
    const push = async (data) => { await cdp.send('ServiceWorker.deliverPushMessage', { origin: new URL(BASE).origin, registrationId: id, data }); await sleep(500); return sw.evaluate(async () => (await self.registration.getNotifications()).map((n) => ({ title: n.title, body: n.body, tag: n.tag, image: n.image, actions: n.actions.map((a) => a.action + ':' + a.title), data: n.data, re: n.renotify }))); };
    const card = P.cardOf('어제 매출 1,234,000원이 자동으로 등록되었어요');
    let n = await push(JSON.stringify(card)); same('받은 푸시가 카드로 뜸', n, [{ title: card.title, body: card.body, tag: 'auto-ledger', image: card.image, actions: ['open:장부 확인하기', 'close:닫기'], data: card.data, re: true }]);
    for (const [name, d] of [['깨진', '{'], ['빈', ''], ['null', 'null']]) { n = await push(d); same(name + ' 데이터 → 기본 문구 · 한 장만', n.map((x) => [x.title, x.body]), [['하루를 돌아볼 시간이에요', '자동으로 등록된 내역이 있어요']]); }
    const click = (action, wins) => sw.evaluate(async ([action, wins]) => { const log = []; const n = (await self.registration.getNotifications())[0] || { data: { url: 'https://gagecockpit.com/' } };
      const m = self.clients.matchAll, o = self.clients.openWindow; self.clients.matchAll = async () => wins.map((url) => ({ url, focus: async () => log.push('focus ' + url) })); self.clients.openWindow = async (u) => log.push('open ' + u);
      const e = new Event('notificationclick'); let wait; Object.assign(e, { action, notification: { data: n.data, close: () => log.push('close') }, waitUntil: (x) => { wait = x; } }); self.dispatchEvent(e); await wait; self.clients.matchAll = m; self.clients.openWindow = o; return log; }, [action, wins]);
    same('장부 확인하기 · 창 없음 → 홈 열기', await click('open', ['https://example.com/']), ['close', 'open https://gagecockpit.com/']);
    same('카드 몸통 · 창 있음 → 그 창으로', await click('', [BASE + 'app.html']), ['close', 'focus ' + BASE + 'app.html']);
    same('닫기 → 알림만 닫음', await click('close', [BASE + 'app.html']), ['close']);
    const miss = await sw.evaluate(async () => { const c = await caches.open(SHELL); const r = []; for (const u of ['js/push.js', 'assets/push-auto-card.jpg']) if (!(await c.match(u))) r.push(u); return r; }); same('오프라인 보관 목록', miss, []);
    await c.close();
    same('콘솔 오류 없음', errors, []);
  } catch (e) { ok('끝까지 실행', false, e.message); }
  await b.close(); server.close();
  console.log(results.filter(Boolean).length + '/' + results.length); process.exit(results.every(Boolean) ? 0 : 1);
})();
