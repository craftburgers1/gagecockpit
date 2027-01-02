/* 가게콕핏 컨시어지 — 시작 */
(function (GC) {
  'use strict';
  const u = GC.u; const ui = GC.ui; const st = GC.store;

  function applyPrefs() {
    const p = st.S.prefs; const r = document.documentElement;
    if (p.theme !== 'dark') p.theme = 'light'; // v64.5: 직접 「어둡게」를 고른 경우만 어둡게. 예전 기본값 'auto'도 밝게(기기 다크 모드를 따라가지 않음)
    const dark = p.theme === 'dark';
    r.dataset.theme = dark ? 'dark' : 'light';
    r.dataset.font = p.font || 'm';
    r.dataset.motion = p.motion === false ? 'off' : 'on';
    if (GC.typeface) { const tf = GC.typeface.valid(p.typeface); r.dataset.typeface = tf; GC.typeface.load(tf); } // v64.11 글씨체: 고른 것 하나만 불러옴
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = dark ? '#15130f' : '#f6f2ea';
  }
  function wait(msg) {
    document.getElementById('view').innerHTML = '<section class="splash"><div class="mono">콕</div><p class="lead">' + u.esc(msg || '장부를 펼치고 있어요') + '</p></section>';
  }
  // 장부가 준비된 뒤: 첫 화면 + 들어온 것 알리기
  function open() {
    try { GC.auto.sync(); } catch (e) { /* 자동 입력은 실패해도 앱은 열림 */ }
    ui.go('home', {}, { replace: true });
    if (GC.staff && !(st.S.config && st.S.config.mode === 'pocket') && !st.S.demo) GC.staff.start();
    try { if (GC.bridge) GC.bridge.ready(); } catch (e) { /* 이용권 확인은 실패해도 앱은 열림 */ }
    let r = null; try { r = GC.auto.takeIncoming(); } catch (e) { r = null; }
    if (r) { ui.refresh(); setTimeout(() => ui.undoToast(r.msg, r.ok && r.undo), 400); }
  }
  async function start() {
    applyPrefs();
    const cloud = GC.cloud && GC.cloud.on();
    if (cloud) {
      wait();
      const user = await GC.cloud.boot();
      if (user) return afterLogin(true);
      if (GC.cloud._C.started) GC.push.disable(true); // 다른 화면에서 로그아웃한 기기에 알림이 계속 오지 않게
      if (st.S.cloud) st.reset(); // 다른 계정 · 로그아웃한 뒤 남은 사본은 쓰지 않음
    }
    if (!st.S.setup || !st.S.config) ui.go('welcome', {}, { replace: true });
    else open();
  }
  // 로그인한 사람의 장부 펼치기
  async function afterLogin(quiet) {
    wait();
    let r;
    try { r = await GC.cloud.afterLogin(); }
    catch (e) { // v64.1 읽기 실패: 올리기 확인 · 새로 시작으로 가지 않고 다시 시도만 권함. 이 기기 장부(st.S)는 그대로 둔다
      ui.go('welcome', {}, { replace: true });
      ui.confirmBox('장부를 불러오지 못했어요. 인터넷을 확인하고 다시 시도해 주세요. 이 기기에 있는 장부는 그대로 두었어요.', '다시 시도', '닫기', () => afterLogin(quiet));
      return;
    }
    applyPrefs(); GC.push.sync();
    if (r === 'loaded') {
      open();
      if (GC.cloud.pocketNew) { setTimeout(() => GC.flows.pocketSetup(), 450); return; } // v64.14 용돈기입장 처음: 인터뷰
      if (!quiet) setTimeout(() => ui.toast('장부를 불러왔어요'), 500); return;
    }
    // 계정에 아직 장부가 없음
    const S = st.S; const local = S.setup && !S.demo && S.config && S.ledger.length;
    if (local) {
      ui.go('welcome', {}, { replace: true });
      ui.confirmBox('이 기기에 적어 두신 장부 ' + S.ledger.length + '건을 계정에 올릴까요? 올리면 다른 기기와 피클도 같은 장부를 봐요.', '올리기', '새로 시작하기', () => { GC.cloud.adopt(); open(); ui.toast('계정에 올렸어요'); });
      // '새로 시작하기'를 고르면 확인 서랍만 닫히고 시작 화면이 남아요 → 내 가게로 시작하기
      return;
    }
    st.reset(); applyPrefs();
    ui.go('welcome', {}, { replace: true });
    let pk = false; try { pk = sessionStorage.getItem('gcc.mode') === 'pocket'; } catch (e) { /* 무시 */ }
    if (pk) GC.flows.pocketSetup(); else GC.flows.setup(); // v64.14 용돈기입장으로 들어온 새 계정은 용돈기입장 인터뷰
  }
  async function login() {
    try {
      const user = await GC.cloud.signIn();
      if (!user) return; // 창을 닫았거나 페이지 이동으로 로그인 중
      await afterLogin(false);
    } catch (e) { GC.cloud.err = e.message; ui.refresh(); ui.toast(e.message); }
  }
  async function logout() {
    if (GC.staff) await GC.staff.leave();
    await GC.push.disable(true);
    await GC.cloud.signOut();
    st.reset(); applyPrefs();
    ui.go('welcome', {}, { replace: true });
    ui.toast('로그아웃했어요. 이 기기의 사본만 지웠고, 계정 장부는 그대로예요');
  }
  function boot() {
    st.load();
    ui.bindIv();
    // 한 곳에서만 받음 (화면이 바뀌어 버튼이 떨어져 나가도 두 번 실행되지 않게)
    document.body.addEventListener('click', (e) => { if (!e.target.closest('#iv')) onAct(e); });
    window.addEventListener('gc-full', () => ui.toast('이 기기 저장 공간이 가득 찼어요. 설정에서 장부 파일로 보관해 주세요', { label: '보관하기', run: () => GC.screensAct('backup-save', document.body) }));
    // 앱으로 설치 · 공유 받기 · 오프라인 (정식 주소에서만)
    try { if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/claude|claudeusercontent/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) { /* 무시 */ }
    start();
  }
  function onAct(e) {
    const b = e.target.closest('[data-act]'); if (!b || b.dataset.act === 'sheet-close' || b.dataset.act === 'toast') return;
    e.preventDefault();
    GC.screensAct(b.dataset.act, b);
  }
  GC.app = { applyPrefs, start, login, logout, afterLogin };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window.GC);
