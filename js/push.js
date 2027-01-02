/* 가게콕핏 — 자동 등록 알림(Web Push)
   설정 「자동 등록 알림 받기」를 켜면 이 기기의 푸시 주소를 users/{uid}/pushSubs/{id} 에 두고, 끄거나 로그아웃하면 지워요.
   보내는 쪽은 functions/push.js (피클이 ledger 에 적은 줄만). 알림을 띄우고 누르는 것은 sw.js 가 받아요.
   권한 창은 사장님이 직접 켤 때만 떠요.
   「홈 화면 팝업 카드」는 안드로이드 앱(android-native/) 몫이에요: 여기서 연결 번호 users/{uid}/pushLink/{code} 를 적고 gagecockpit://overlay 로 앱을 열면,
   앱이 그 번호로 자기 토큰을 users/{uid}/nativePush 에 등록해요. */
(function (GC) {
  'use strict';
  const ui = GC.ui; const esc = GC.u.esc;
  const VAPID_PUBLIC_KEY = 'BPXqgBBrVpPh-qOINtDpJLloeyFpwqIw21gJ3bAFgFhPKfUIhPClM_VTHB-qJldfo13TQrbn2Xgfzu8yJ-51ZdU'; // functions/push.js 와 같은 값
  const TEST_URL = 'https://asia-northeast3-alluser-77808.cloudfunctions.net/testAutoPush';
  const MARK = 'gcPushSub'; // 이 기기 구독이 누구의 어느 문서인지: uid/문서id
  let on = false, busy = '', card = false; // card: 이 계정에 팝업 카드를 켠 안드로이드 기기가 있음

  const C = () => GC.cloud && GC.cloud._C;
  const uid = () => { const c = C(); return c && c.user && c.db ? c.user.uid : ''; };
  const supported = () => 'Notification' in window && 'PushManager' in window && 'serviceWorker' in navigator;
  const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
  const mark = (v) => { try { if (v === undefined) return localStorage.getItem(MARK) || ''; if (v) localStorage.setItem(MARK, v); else localStorage.removeItem(MARK); } catch (e) { /* 저장이 막힌 브라우저 */ } return ''; };
  function keyBytes(s) { const b = atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, (c) => c.charCodeAt(0)); }
  async function idOf(endpoint) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint)); return [...new Uint8Array(h)].slice(0, 20).map((x) => x.toString(16).padStart(2, '0')).join(''); }
  const ref = (path) => { const c = C(); const [u, id] = path.split('/'); return c.M.F.doc(c.db, 'users', u, 'pushSubs', id); };
  async function current() { if (!supported()) return null; const r = await navigator.serviceWorker.getRegistration(); return r ? r.pushManager.getSubscription() : null; }
  async function save(sub) {
    const F = C().M.F; const j = sub.toJSON(); const path = uid() + '/' + await idOf(j.endpoint);
    await within(F.setDoc(ref(path), { endpoint: j.endpoint, keys: { p256dh: j.keys.p256dh, auth: j.keys.auth }, ua: navigator.userAgent.slice(0, 60), createdAt: F.serverTimestamp(), updatedAt: F.serverTimestamp() }), 10000);
    mark(path);
  }

  // ── 지금 상태를 기기에서 다시 읽기 (권한 창은 띄우지 않음) ──
  async function sync() {
    try {
      const sub = await current(); const me = uid();
      if (sub && me && mark().split('/')[0] !== me) { await sub.unsubscribe(); mark(''); on = false; } // 다른 계정이 켜 둔 알림: 이 기기로 남의 장부가 오지 않게(서버는 410 을 받고 그 문서를 지움)
      else {
        on = !!(sub && me && Notification.permission === 'granted');
        if (on && mark() !== me + '/' + await idOf(sub.endpoint)) await save(sub); // 브라우저가 푸시 주소를 바꾼 경우
      }
    } catch (e) { /* 못 읽으면 지난 상태 그대로 */ }
    await readCard();
  }
  async function enable() {
    if (!uid()) return ui.toast('로그인하면 알림을 받을 수 있어요');
    let sub = null;
    try {
      const perm = await Notification.requestPermission(); // 누른 바로 그 순간에 불러야 창이 뜬다
      if (perm !== 'granted') { if (perm !== 'denied') ui.toast('알림을 허용하셔야 켤 수 있어요'); return; }
      busy = '켜는 중이에요'; paint();
      const reg = await within(navigator.serviceWorker.ready, 10000);
      sub = await within(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC_KEY) }), 20000);
      await save(sub); on = true; ui.toast('알림을 켰어요');
    } catch (e) {
      if (sub) sub.unsubscribe().catch(() => {});
      on = false; ui.toast('알림을 켜지 못했어요. 인터넷을 확인하고 다시 해 주세요');
    } finally { busy = ''; paint(); }
  }
  // 끄기 · 로그아웃: 문서와 이 기기 구독을 함께 지움. 문서를 못 지워도 구독이 없어지면 서버가 410 을 받고 지움
  async function disable(quiet) {
    const path = mark();
    try {
      if (path && path.split('/')[0] === uid()) await within(C().M.F.deleteDoc(ref(path)), 5000).catch(() => {});
      const sub = await current(); if (sub) await sub.unsubscribe();
      mark(''); on = false; if (!quiet) ui.toast('알림을 껐어요');
    } catch (e) { if (!quiet) ui.toast('알림을 끄지 못했어요. 다시 해 주세요'); }
    paint();
  }
  async function test() {
    if (busy) return;
    busy = '보내는 중이에요'; paint();
    let msg = '시험 알림을 보내지 못했어요. 잠시 뒤에 다시 해 주세요';
    try {
      const r = await fetch(TEST_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + await C().user.getIdToken() }, body: '{"data":{}}', signal: AbortSignal.timeout(20000) });
      const b = await r.json(); const code = (b.error && b.error.status) || '';
      if (b.result && b.result.sent) msg = '시험 알림을 보냈어요';
      else if (code === 'UNAUTHENTICATED') msg = '로그인하면 알림을 받을 수 있어요';
      else if (code === 'FAILED_PRECONDITION') msg = '켜진 알림을 찾지 못했어요. 껐다가 다시 켜 주세요';
    } catch (e) { /* 위의 기본 안내 */ }
    busy = ''; paint(); ui.toast(msg);
  }

  // ── 홈 화면 팝업 카드 (안드로이드 앱) ──
  const mine = (col) => { const c = C(); return within(c.M.F.getDocs(c.M.F.collection(c.db, 'users', uid(), col)), 10000); };
  async function readCard() {
    try { card = !!uid() && !(await mine('nativePush')).empty; } catch (e) { /* 못 읽으면 지난 상태 그대로 */ }
    paint();
  }
  const openApp = (q) => GC.push._open('gagecockpit://overlay?uid=' + encodeURIComponent(uid()) + q);
  async function cardOn() {
    if (!/Android/i.test(navigator.userAgent)) return ui.toast('안드로이드 가게콕핏 앱에서만 켤 수 있어요');
    const F = C().M.F; const code = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
    try { await within(F.setDoc(F.doc(C().db, 'users', uid(), 'pushLink', code), { uid: uid(), createdAt: F.serverTimestamp(), exp: F.Timestamp.fromMillis(Date.now() + 180 * 864e5) }), 10000); }
    catch (e) { return ui.toast('켜지 못했어요. 인터넷을 확인하고 다시 해 주세요'); }
    openApp('&code=' + code); setTimeout(readCard, 1500);
  }
  async function cardOff() { // 연결 번호도 지워야 다른 기기의 앱이 토큰을 다시 올리지 않는다
    try { const F = C().M.F; for (const col of ['nativePush', 'pushLink']) await within(Promise.all((await mine(col)).docs.map((d) => F.deleteDoc(d.ref))), 10000); }
    catch (e) { return ui.toast('끄지 못했어요. 인터넷을 확인하고 다시 해 주세요'); }
    card = false; paint();
    if (/Android/i.test(navigator.userAgent)) openApp('&off=1'); else ui.toast('홈 화면 팝업 카드를 껐어요');
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && document.getElementById('pushPanel')) readCard(); }); // 앱에서 권한을 허용하고 돌아왔을 때
  function cardHtml() {
    const me = uid(); const b = (v, l) => '<button data-act="push-card" data-v="' + v + '" aria-pressed="' + (card === (v === 'on')) + '">' + l + '</button>';
    return '<div id="pushCard" style="border-top:1px solid var(--line);padding-top:16px"><b>홈 화면 팝업 카드</b>' +
      '<p class="muted small" style="margin:8px 0 12px">안드로이드 가게콕핏 앱에서 홈 화면이나 다른 앱 위에 큰 카드로 띄워 드려요. 권한을 허용하지 않으면 일반 알림으로 대신 보내 드려요.</p>' +
      '<p class="small" role="status" style="margin:0 0 12px">' + (!me ? '로그인하면 켤 수 있어요' : card ? '켜져 있어요' : '꺼져 있어요') + '</p>' +
      (me ? '<div class="seg" style="flex-direction:column;border-radius:29px;margin:0 0 12px">' + b('on', '홈 화면 팝업 카드 켜기') + b('off', '홈 화면 팝업 카드 끄기') + '</div>' // 이름이 길어 나란히 두면 360px 에서 꺾인다
        : '<button class="btn soft sm block" data-act="login" style="margin-bottom:12px">로그인하기</button>') + '</div>';
  }

  // ── 설정 「알림」 칸 ──
  const state = () => (!supported() ? 'none' : !uid() ? 'login' : Notification.permission === 'denied' ? 'denied' : on ? 'on' : 'off');
  const SAY = { none: '이 브라우저는 알림을 지원하지 않아요', login: '로그인하면 알림을 받을 수 있어요', on: '켜져 있어요',
    denied: '알림이 막혀 있어요. 휴대폰 설정 → 앱 → Chrome(또는 가게콕핏) → 알림에서 허용으로 바꿔 주세요.' };
  function inner() {
    const s = state(); const b = (v, l) => '<button data-act="push-set" style="padding:0 8px" data-v="' + v + '" aria-pressed="' + ((s === 'on') === (v === 'on')) + '"' + (busy || (s !== 'on' && s !== 'off') ? ' disabled' : '') + '>' + l + '</button>';
    const btn = (act, l) => '<button class="btn soft sm block" data-act="' + act + '" style="margin-bottom:12px"' + (busy ? ' disabled' : '') + '>' + l + '</button>';
    const say = busy || SAY[s] || '';
    return '<h3>알림</h3><div class="switch"><span>자동 등록 알림 받기</span><div class="seg">' + b('on', '켜기') + b('off', '끄기') + '</div></div>' +
      '<p class="muted small" style="margin:12px 0">피클이 매출·지출을 자동으로 등록하면 폰 알림으로 알려 드려요.</p>' +
      (say ? '<p class="small" id="pushSay" role="status" style="margin:0 0 12px">' + esc(say) + '</p>' : '') +
      (s === 'on' ? btn('push-test', '시험 알림 보내기') : s === 'denied' ? btn('push-check', '다시 확인하기') : s === 'login' ? btn('login', '로그인하기') : '') + cardHtml() + (card && s !== 'on' && s !== 'login' ? btn('push-test', '시험 알림 보내기') : ''); // 팝업 카드만 켠 사람도 시험할 수 있게
  }
  // 용돈기입장(pocket_ledger)은 알림 대상이 아니라 칸을 두지 않음
  const panel = () => (GC.bridge && GC.bridge.pocketMode() ? '' : '<div class="panel" id="pushPanel">' + inner() + '</div>');
  function paint() { const el = document.getElementById('pushPanel'); if (el) el.innerHTML = inner(); }
  function act(a, b) {
    if (a === 'push-card') return b.dataset.v === 'on' ? cardOn() : cardOff();
    if (a === 'push-test') return test();
    if (a === 'push-check') return sync().then(() => { if (state() === 'denied') ui.toast('아직 알림이 막혀 있어요'); });
    if (busy || (b.dataset.v === 'on') === on) return;
    return on ? disable() : enable();
  }
  GC.push = { sync, disable, panel, act, state, _open: (url) => { location.href = url; } };
})(window.GC);
