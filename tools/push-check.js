// v64.53 · v64.54 확인: 자동 등록 알림 · 홈 화면 팝업 카드(설정 칸 · android-native/ 소스) — 문구(functions/push.js) · 설정 「알림」 칸(켜기 · 끄기 · 막힘 · 로그아웃) · sw.js 가 실제로 받은 푸시와 누르기 · 360 · 390px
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

// android-native/: 빌드는 TWA 프로젝트에서 한다. 여기서는 빠진 것 · 어긋난 것만
function native() {
  const A = 'android-native/app/src/main/', J = A + 'java/com/craftburgers/storecockpit/', cls = ['Application', 'AutoConfig', 'AutoPushService', 'AutoNet', 'AutoBridgeActivity', 'AutoOverlayActivity', 'AutoNotify', 'AutoDismissReceiver'];
  const files = [...cls.map((n) => J + n + '.java'), A + 'AndroidManifest.native.xml', A + 'res/values/firebase_native.xml', A + 'res/values/auto_styles.xml', A + 'res/layout/auto_overlay.xml', A + 'res/layout/auto_guide.xml', 'android-native/README.md'];
  same('앱 소스 파일', files.filter((f) => !fs.existsSync(path.join(ROOT, f))), []);
  const M = src(A + 'AndroidManifest.native.xml'), java = Object.fromEntries(cls.map((n) => [n, src(J + n + '.java')])), all = files.map(src).join('\n');
  ok('매니페스트 조각', ['SYSTEM_ALERT_WINDOW', 'com.google.firebase.MESSAGING_EVENT', 'android:scheme="gagecockpit" android:host="overlay"', 'android.intent.category.BROWSABLE'].every((x) => M.includes(x)) && ['AutoPushService', 'AutoOverlayActivity', 'AutoDismissReceiver'].every((n) => new RegExp('name="\\.' + n + '"[^>]*exported="false"').test(M)) && /name="\.AutoBridgeActivity"[^>]*exported="true"/.test(M));
  ok('Firebase 설정 4개', ['google_app_id', 'gcm_defaultSenderId', 'project_id', 'google_api_key'].every((k) => new RegExp('<string name="' + k + '" translatable="false">[^<]+</string>').test(src(A + 'res/values/firebase_native.xml'))) && all.includes('1:327718577440:android:eb5903f4a0e0420c30a345'));
  ok('문구', java.AutoNotify.includes('"' + P.TITLE + '"') && all.includes('"자동으로 등록된 내역이 있어요"') && src(A + 'res/layout/auto_overlay.xml').includes('"장부 확인하기"') && java.AutoBridgeActivity.includes('홈 화면 팝업 카드를 켰어요') && java.AutoBridgeActivity.includes('홈 화면 팝업 카드를 껐어요'));
  const used = new Set([...Object.values(java).join().matchAll(/(?<!android\.)R\.(id|layout|drawable)\.(\w+)/g)].map((m) => m[1] + '/' + m[2])), xml = all;
  same('자바가 부르는 리소스가 있음', [...used].filter((x) => { const [t, n] = x.split('/'); return n !== 'ic_notification_icon' && !(t === 'id' ? xml.includes('@+id/' + n + '"') : fs.existsSync(path.join(ROOT, A, 'res', t, n + '.xml'))); }), []);
  ok('함수 이름이 서버와 같음', ['registerNativePush', 'unregisterNativePush'].every((n) => java.AutoNet.includes('"' + n + '"') && src('functions/push.js').includes('exports.' + n) && src('functions/index.js').includes('exports.' + n)));
  ok('로그 · 웹뷰 · 비밀값 없음', !/\bLog\.|System\.out|printStackTrace|WebView|BEGIN PRIVATE KEY|VAPID/.test(all));
  ok('카드 그림이 웹 그림과 같음', fs.readFileSync(path.join(ROOT, A + 'res/drawable-nodpi/auto_card_bg.jpg')).equals(fs.readFileSync(path.join(ROOT, 'assets/push-auto-card.jpg'))));
}

(async () => {
  copy(); native();
  if (!LIVE) await new Promise((r) => server.listen(PORT, r));
  const b = await chromium.launch({ channel: 'chromium' }); const errors = []; // 새 헤드리스: 알림이 진짜로 만들어짐
  async function open(width, sw, ua) {
    const c = await b.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: SHOTS ? 2 : 1, locale: 'ko-KR', timezoneId: 'Asia/Seoul', serviceWorkers: sw ? 'allow' : 'block', ...(ua && { userAgent: ua }) });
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
    const F = { doc: (db, ...a) => a.join('/'), setDoc: async (k, v) => { T.docs[k] = v; }, collection: (db, ...a) => a.join('/') + '/', getDocs: async (k) => { const docs = Object.keys(T.docs).filter((x) => x.startsWith(k)).map((ref) => ({ ref })); return { empty: !docs.length, docs }; }, Timestamp: { fromMillis: (n) => n }, deleteDoc: async (k) => { delete T.docs[k]; }, serverTimestamp: () => 'ts' };
    T.opened = []; GC.push._open = (u) => T.opened.push(u);
    T.login = (uid) => { const C = GC.cloud._C; C.M = { F, U: { signOut: async () => {} } }; C.db = {}; C.user = uid ? { uid, email: 'a@example.com', displayName: '민수', getIdToken: async () => 'tok' } : null; };
    const real = window.fetch; window.fetch = async (u, o) => { if (!/testAutoPush$/.test(u)) return real(u, o); T.calls.push([u, o.method, o.headers.Authorization, o.body]); return new Response(JSON.stringify(T.reply)); };
  });
  const see = (p) => p.evaluate(() => { const q = (s) => document.querySelector('#pushPanel' + (s[0] === ':' ? s.slice(6) : ' ' + s)); return { state: GC.push.state(), on: q('[data-act="push-set"][data-v="on"]').getAttribute('aria-pressed'), off: q('[data-act="push-set"][data-v="off"]').getAttribute('aria-pressed'), say: q('#pushSay') ? q('#pushSay').textContent : '', btn: q(':scope > .btn') ? q(':scope > .btn').textContent : '', docs: Object.keys(T.docs), asked: T.asked }; });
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
      await tap(p, '[data-act="push-set"][data-v="on"]'); v = await see(p); const saved = await p.evaluate(() => [Object.values(T.docs)[0], T.opt]);
      same(w + ' 켜기: 상태 · 시험 버튼', [v.state, v.on, v.say, v.btn, v.asked, v.docs.length], ['on', 'true', '켜져 있어요', '시험 알림 보내기', 1, 1]);
      ok(w + ' 저장 자리 users/me/pushSubs/{40자}', /^users\/me\/pushSubs\/[0-9a-f]{40}$/.test(v.docs[0]), v.docs);
      ok(w + ' 저장 모양', Object.keys(saved[0]).sort().join() === 'createdAt,endpoint,keys,ua,updatedAt' && saved[0].ua.length <= 60 && saved[0].keys.p256dh === 'pk' && saved[0].keys.auth === 'au', saved[0]); same(w + ' 구독 옵션', saved[1], { visible: true, key: 65 });
      same(w + ' 폭 · 누르기 44px · 한 줄', await fit(p), { wrap: false, over: 0, small: [], two: [] }); await shot(p, 'on-' + w);
      await go(p); v = await see(p); same(w + ' 다시 열어도 켜짐', [v.state, v.asked], ['on', 1]);
      await tap(p, '[data-act="push-test"]'); same(w + ' 시험 알림 호출', await p.evaluate(() => T.calls), [['https://asia-northeast3-alluser-77808.cloudfunctions.net/testAutoPush', 'POST', 'Bearer tok', '{"data":{}}']]); ok(w + ' 시험 알림 안내', (await toast(p)).includes('시험 알림을 보냈어요'));
      await p.evaluate(() => { T.reply = { error: { status: 'FAILED_PRECONDITION' } }; }); await tap(p, '[data-act="push-test"]'); ok(w + ' 켜진 기기가 없다는 답', (await toast(p)).includes('껐다가 다시'));
      await p.evaluate(() => { const old = T.sub; T.endpoint = 'https://fcm.googleapis.com/fcm/send/new'; old.endpoint = T.endpoint; }); await go(p); v = await see(p); ok(w + ' 푸시 주소가 바뀌면 새로 저장', v.docs.length === 2, v.docs);
      await p.evaluate(() => { const k = Object.keys(T.docs)[0]; delete T.docs[k]; });
      await tap(p, '[data-act="push-set"][data-v="off"]'); v = await see(p); same(w + ' 끄기: 문서와 구독 삭제', [v.state, v.docs.length, await p.evaluate(() => T.sub)], ['off', 0, null]);
      await tap(p, '[data-act="push-set"][data-v="on"]'); await p.evaluate(() => { T.login('other'); }); await go(p); v = await see(p); same(w + ' 다른 계정이 로그인하면 앞 사람 구독은 끊김', [v.state, await p.evaluate(() => T.sub)], ['off', null]);
      await p.evaluate(() => { T.login('me'); T.docs = {}; }); await go(p); await tap(p, '[data-act="push-set"][data-v="on"]'); await p.evaluate(() => GC.app.logout()); await sleep(300); same(w + ' 로그아웃하면 문서와 구독 삭제', await p.evaluate(() => [Object.keys(T.docs).length, T.sub]), [0, null]);
      await p.evaluate((l) => { const [ledger, config] = JSON.parse(l); GC.store.replace(Object.assign({}, GC.store.S, { setup: true, demo: true, ledger, config })); T.login('me'); T.perm = 'default'; T.next = 'denied'; }, led); await go(p); await tap(p, '[data-act="push-set"][data-v="on"]'); v = await see(p);
      same(w + ' 막힘', [v.state, v.say, v.btn, v.docs.length], ['denied', '알림이 막혀 있어요. 휴대폰 설정 → 앱 → Chrome(또는 가게콕핏) → 알림에서 허용으로 바꿔 주세요.', '다시 확인하기', 0]); same(w + ' 막힘 화면 폭', await fit(p), { wrap: false, over: 0, small: [], two: [] }); await shot(p, 'denied-' + w);
      await p.evaluate(() => { T.perm = 'default'; }); await tap(p, '[data-act="push-check"]'); same(w + ' 다시 확인하기', (await see(p)).state, 'off');
      await p.evaluate(() => { delete window.PushManager; }); await go(p); v = await see(p); same(w + ' 지원 안 됨', [v.state, v.say, v.btn], ['none', '이 브라우저는 알림을 지원하지 않아요', '']);
      await p.evaluate(() => sessionStorage.setItem('gcc.mode', 'pocket')); await go(p); ok(w + ' 용돈기입장으로 열면 칸 없음', !(await p.$('#pushPanel')));
      await c.close();
    }
    // ── 홈 화면 팝업 카드 ──
    const card1 = (p) => p.evaluate(() => { const x = document.querySelector('#pushCard'); return [x.querySelector('[role="status"]').textContent, [...x.querySelectorAll('button')].map((b) => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : ''))]; });
    const press = async (p, v) => { await p.click('#pushCard [data-v="' + v + '"]'); await sleep(250); };
    for (const w of [390, 360]) {
      const { c, p } = await open(w, false, 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'); await fake(p); await go(p);
      same(w + ' 팝업 카드 · 로그인 전', await card1(p), ['로그인하면 켤 수 있어요', ['로그인하기']]);
      await p.evaluate(() => T.login('me')); await go(p); same(w + ' 팝업 카드 · 처음엔 꺼짐', await card1(p), ['꺼져 있어요', ['홈 화면 팝업 카드 켜기', '홈 화면 팝업 카드 끄기*']]);
      const t0 = Date.now(); await press(p, 'on'); const r = await p.evaluate(() => [Object.entries(T.docs), T.opened]); const m = /^users\/me\/pushLink\/([0-9a-f]{32})$/.exec(r[0][0][0]);
      ok(w + ' 켜기: 연결 번호 저장 · 앱 열기', m && r[0].length === 1 && r[0][0][1].uid === 'me' && r[0][0][1].createdAt === 'ts' && Math.abs(r[0][0][1].exp - t0 - 180 * 864e5) < 5000 && r[1].join() === 'gagecockpit://overlay?uid=me&code=' + m[1], r);
      await p.evaluate(() => { T.docs['users/me/nativePush/x'] = {}; }); await sleep(1700); same(w + ' 1.5초 뒤 켜짐으로', await card1(p), ['켜져 있어요', ['홈 화면 팝업 카드 켜기*', '홈 화면 팝업 카드 끄기']]);
      same(w + ' 팝업 카드 폭 · 44px · 한 줄', (({ over, small, two }) => ({ over, small, two }))(await fit(p)), { over: 0, small: [], two: [] }); await shot(p, 'card-' + w);
      await tap(p, '[data-act="push-test"]'); ok(w + ' 팝업 카드만 켜도 시험 알림', (await p.evaluate(() => T.calls.length)) === 1 && (await toast(p)).includes('시험 알림을 보냈어요'));
      await press(p, 'off'); ok(w + ' 둘 다 꺼지면 시험 단추 없음', !(await p.$('[data-act="push-test"]'))); same(w + ' 끄기: 기기 · 연결 번호 삭제, 앱에도 알림', [await card1(p), await p.evaluate(() => [Object.keys(T.docs), T.opened[1]])], [['꺼져 있어요', ['홈 화면 팝업 카드 켜기', '홈 화면 팝업 카드 끄기*']], [[], 'gagecockpit://overlay?uid=me&off=1']]);
      await c.close();
    }
    { const { c, p } = await open(390); await fake(p); await p.evaluate(() => T.login('me')); await go(p); await press(p, 'on'); ok('컴퓨터에서는 안내만', (await toast(p)).includes('안드로이드 가게콕핏 앱에서만 켤 수 있어요') && await p.evaluate(() => !T.opened.length && !Object.keys(T.docs).length)); await c.close(); }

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
