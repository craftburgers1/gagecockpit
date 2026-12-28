/* 가게콕핏 — 오리지널 기능 잇기
   원래 가게콕핏(2d.html · 3d.html)의 공용 모듈을 이 앱에 그대로 붙여요. 저장 자리와 규칙은 원래 앱과 같아요.
   - soloInvite.js: 초대코드(KOK-) · 무료코드 +14일(?code= 자동 적용) · 가족·친지 평생코드 · 친구 초대 +7일 · 계급 · 9,900원 평생이용권 · 잠금 스위치(PAYWALL_ENABLED) · ?testgate=1 미리보기
                    · Google Play 결제(cockpit_lifetime_9900) · 첫 로그인 7일 · 용돈기입장 무료 — users/{uid}/membership/main
   - soloBoard.js:  사장님 게시판 (자체 화면, community_board)
   - 예전 화면에서 그대로 쓰는 기능: 2d.html?open=키 로 그 기능 창을 바로 열어요(꾸미기 · 스티커 샵 · 구글 시트 · 언어 · 사용설명서).
     그 화면들은 Tailwind 디자인에 묶여 있어서 옮기지 않고 원래 자리에서 열어요. 장부는 같은 계정이라 그대로예요. */
(function (GC) {
  'use strict';
  const ui = GC.ui; const u = GC.u; const { esc } = u; const ic = ui.ic;
  const C = () => GC.cloud && GC.cloud._C;
  const S = () => GC.store.S;
  // 실제 계정 장부가 열려 있을 때만 (견본·이 기기 모드는 null)
  const live = () => { const c = C(); return c && c.user && c.M && c.db && S() && S().setup && !S().demo ? c : null; };
  // 이용권 잠금에서 빼는 용돈기입장: 원래 앱처럼 ?mode=pocket 으로 열었거나 업종이 용돈기입장인 계정 (설정의 "용돈기입장 모양"은 보기만 바꿈)
  const pocketMode = () => { try { if (sessionStorage.getItem('gcc.mode') === 'pocket') return true; } catch (e) { /* 무시 */ } return !!(S() && S().config && S().config.industryKey === 'pocket'); };
  function fb() {
    const c = live(); if (!c) return null; const F = c.M.F;
    return { db: c.db, doc: F.doc, getDoc: F.getDoc, setDoc: F.setDoc, collection: F.collection, query: F.query, where: F.where, getDocs: F.getDocs, runTransaction: F.runTransaction, deleteDoc: F.deleteDoc };
  }

  if (window.soloInvite) {
    soloInvite.attach({ user: () => { const c = live(); return c ? { uid: c.user.uid } : null; }, demo: () => !live(), pocket: pocketMode,
      login: () => GC.app.login(), fb });
  }
  // ── 날짜 스티커: 2D · 3D 와 같은 자리 · 같은 값 (이 기기 soloGagebuStickers:{uid|guest} + users/{uid}/settings/stickers {map, updatedAt}) ──
  //    값은 이모지 1개 또는 'p:팩/이름'. 하루에 1개. 견본은 메모리에만(저장 안 함)
  let demoMap = {};
  const skKey = () => 'soloGagebuStickers:' + (live() ? live().user.uid : 'guest');
  function dayMap() {
    if (S() && S().demo) return demoMap;
    try { const m = JSON.parse(localStorage.getItem(skKey()) || '{}'); return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; } catch (e) { return {}; }
  }
  const dayGet = (d) => dayMap()[d] || '';
  function daySet(d, v) {
    const m = dayMap(); if (v) m[d] = v; else delete m[d];
    if (S() && S().demo) { demoMap = m; ui.refresh(); return; }
    try { localStorage.setItem(skKey(), JSON.stringify(m)); } catch (e) { /* 저장 공간 */ }
    const c = live();
    if (c) c.M.F.setDoc(c.M.F.doc(c.db, 'users', c.user.uid, 'settings', 'stickers'), { map: m, updatedAt: Date.now() })
      .catch((e) => { console.warn('[스티커] 클라우드 저장 실패(이 기기에는 저장됨)', e && e.code); ui.toast('스티커를 이 기기에만 저장했어요'); });
    ui.refresh();
  }
  // 로그인 뒤 한 번: 2D 와 같은 합치기(같은 날은 클라우드 우선, 이 기기에만 있던 날은 클라우드에도)
  async function syncStickers() {
    const c = live(); if (!c) return; const F = c.M.F, ref = F.doc(c.db, 'users', c.user.uid, 'settings', 'stickers'), key = skKey();
    try {
      const sn = await F.getDoc(ref); const x = sn.exists() ? sn.data() : null; const cloud = x && x.map && typeof x.map === 'object' ? x.map : null;
      if (!cloud || !live() || skKey() !== key) return;
      const local = dayMap(); const merged = Object.assign({}, local, cloud);
      localStorage.setItem(key, JSON.stringify(merged));
      if (Object.keys(local).some((k) => !(k in cloud))) await F.setDoc(ref, { map: merged, updatedAt: Date.now() });
      ui.refresh();
    } catch (e) { console.warn('[스티커] 클라우드 읽기 실패(이 기기 기록만 사용)', e && e.code); }
  }
  // 스티커 하나 → 글자(HTML). soloStickers.pic 그림(프리미엄 SVG · 무료 webp) 그대로
  function stickerHtml(v, px) { if (!v || !window.soloStickers) return ''; const n = soloStickers.pic(v, px); return n.nodeType === 1 ? n.outerHTML : esc(n.textContent); }
  let SU = null; // soloStickers 는 await 앞뒤로 같은 사용자 객체인지 견줌 → 같은 uid 면 같은 객체
  if (window.soloStickers) {
    soloStickers.attach({ user: () => { const c = live(); if (!c) return (SU = null); if (!SU || SU.uid !== c.user.uid) SU = { uid: c.user.uid }; return SU; },
      demo: () => !!(S() && S().demo), toast: (m) => ui.toast(m),
      fb: () => { const c = live(); return c ? { db: c.db, doc: c.M.F.doc, getDoc: c.M.F.getDoc, setDoc: c.M.F.setDoc } : null; },
      items: () => (S() ? S().ledger : []), dayGet, daySet,
      saveItem: (item, v) => { GC.store.update(item.id, { sticker: v }); return Promise.resolve(); }, // 장부 줄에 sticker 한 칸 (나머지 칸은 그대로 올라감)
      refresh: () => ui.refresh() });
  }
  function shop(from) { if (window.soloStickers) soloStickers.openShop('', from); else ui.toast('잠시 뒤 다시 눌러 주세요'); }

  // 장부가 열린 뒤(로그인 · 새로 열기) 한 번: 이용권 · 친구 초대 · 스티커 처리
  function ready() {
    try { if (window.soloInvite && live()) soloInvite.refresh(); } catch (e) { /* 규칙 게시 전이면 조용히 */ }
    if (live()) { try { if (GC.deposit) GC.deposit.load(); } catch (e) { /* 무시 */ } try { if (GC.bench) GC.bench.load(); } catch (e) { /* 무시 */ } syncStickers(); try { if (window.soloStickers) soloStickers.afterLogin(); } catch (e) { /* 무시 */ } }
  }
  function repaint() { try { if (window.soloInvite) soloInvite.repaint(); } catch (e) { /* 무시 */ } }

  function board() {
    const c = live();
    if (!window.soloBoard || !c) { ui.toast(c ? '커뮤니티를 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요' : '커뮤니티는 로그인 뒤에 쓸 수 있어요'); return; }
    const F = c.M.F; const admins = window.SOLO_ADMIN_EMAILS || [];
    const fs = { collection: F.collection, doc: F.doc, setDoc: F.setDoc, getDoc: F.getDoc, getDocs: F.getDocs, deleteDoc: F.deleteDoc, query: F.query, where: F.where };
    soloBoard.open({ db: c.db, fs, user: { uid: c.user.uid, email: c.user.email }, isAdmin: admins.indexOf(c.user.email) >= 0 });
  }

  // 예전 화면의 그 기능 창으로 (같은 탭 · 같은 로그인)
  function classic(key) { location.href = '2d.html?start=1' + (pocketMode() ? '&mode=pocket' : '') + (key ? '&open=' + key : ''); }

  // 홈 화면에 추가: 안드로이드 크롬은 설치 창, 아이폰은 방법 안내
  let installEv = null;
  window.addEventListener('beforeinstallprompt', (e) => { installEv = e; });
  function install() {
    if (installEv) { const e = installEv; installEv = null; try { e.prompt(); } catch (err) { /* 이미 씀 */ } return; }
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    ui.sheet('<div class="prose"><p>' + (ios ? 'Safari 아래쪽 <b>공유 버튼</b>을 누르고 <b>홈 화면에 추가</b>를 고르세요.' : '브라우저 오른쪽 위 <b>⋮ 메뉴</b>에서 <b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 고르세요.') +
      '</p><p>이미 앱으로 여셨다면 따로 하실 일은 없어요.</p></div>', { title: '홈 화면에 추가' });
  }

  function legal(kind) {
    if (!window.SoloLegal) { window.open(kind === 'privacy' ? 'privacy.html' : 'privacy.html', '_blank', 'noopener'); return; }
    ui.sheet('<div class="prose solo-legal">' + SoloLegal.html(kind) + '</div>', { title: kind === 'terms' ? '이용약관' : '개인정보 처리방침' });
  }

  // 더보기 서랍 · 「더 많은 기능」 화면에 같이 쓰는 목록 [동작, 아이콘, 이름, 설명]
  function items() {
    return [
      ['invite', 'gift', '초대코드 · 이용권 · 내 계급', '무료 코드, 친구 초대 +7일, 9,900원 평생이용'],
      (S() && S().config && S().config.mode === 'pocket') || pocketMode() ? ['board', 'people', '커뮤니티', '다른 사람들과 이야기 나누기'] : ['board', 'people', '자영업 커뮤니티', '다른 사장님들과 이야기 나누기'],
      ['open3d', 'cube', '3D 가게', '같은 장부를 가게 모습으로 보기 (새 화면)'],
      ['classic:deco', 'brush', '꾸미기', '화면 테마와 글꼴'],
      ['stk-shop', 'spark', '스티커 샵', '날짜 · 내역에 붙이는 스티커, 구매 · 구매 복원'],
      ['classic:sheet', 'upload', '구글 시트 · 드라이브', '세무용 장부를 구글 시트로, 영수증 사진은 드라이브에'],
      ['classic:set', 'gear', '언어 · 세부 설정', '한국어 · English · 日本語, 로그인 · 알림'],
      ['install', 'phone', '홈 화면에 추가', '앱처럼 바로 열기'],
      ['aiguide', 'help', 'AI 비서 지침', '피클 · 다른 AI가 읽는 업무 지시서 전문'],
      ['classic', 'store', '예전 가계부 화면', '원래 화면의 모든 기능 그대로']
    ];
  }
  function rowsHtml(attr) {
    return items().map(([a, i, n, sub]) => '<button class="mrow" ' + attr + '="' + a + '"><span class="ci">' + ic(i) + '</span><span class="ct"><b>' + esc(n) + '</b><span' + (a === 'invite' ? ' data-kiv-sub' : '') + '>' + esc(sub) + '</span></span>' + ic('chev') + '</button>').join('');
  }

  GC.screens.origin = {
    title: '더 많은 기능',
    render: () => '<p class="muted" style="margin:8px 4px 16px">원래 가게콕핏에 있던 기능이에요. 장부는 같은 계정이라 어디서 열어도 그대로예요.</p>' +
      '<div class="more-list">' + rowsHtml('data-act') + '</div>' +
      '<div class="panel"><h3>약관 · 개인정보</h3>' +
      '<button class="item" data-act="legal:terms"><div class="it"><b>이용약관</b></div>' + ic('chev') + '</button>' +
      '<button class="item" data-act="legal:privacy"><div class="it"><b>개인정보 처리방침</b></div>' + ic('chev') + '</button>' +
      '<a class="item" href="account-delete.html" target="_blank" rel="noopener"><div class="it"><b>계정 · 데이터 삭제</b></div>' + ic('chev') + '</a></div>' +
      (isAdmin() ? '<button class="btn soft block" data-act="conncheck" style="margin-top:16px">' + ic('gear') + ' 연결 점검 (관리자)</button>' : ''),
    mount: () => repaint()
  };

  // 🛠 관리자 「연결 점검」: 로그인한 계정으로 경로마다 읽기·쓰기를 해 보고 ✅/❌ (시험 문서는 내 자리에만 쓰고 바로 지움)
  const isAdmin = () => { const c = live(); return !!(c && (window.SOLO_ADMIN_EMAILS || []).indexOf(c.user.email) >= 0); };
  async function connCheck() {
    const c = live(); if (!c) { ui.toast('로그인 뒤에 점검할 수 있어요'); return; }
    const F = c.M.F, db = c.db, uid = c.user.uid, D = (...p) => F.doc(db, ...p);
    const el = ui.sheet('<p class="muted">점검하는 중이에요…</p><ul class="cc-list"></ul>', { title: '연결 점검' }); const ul = el.querySelector('.cc-list');
    const t = async (name, fn) => { let ok = true, msg = ''; try { await fn(); } catch (e) { ok = false; msg = (e && (e.code || e.message)) || '실패'; }
      ul.insertAdjacentHTML('beforeend', '<li>' + (ok ? '✅ ' : '❌ ') + esc(name) + (msg ? ' <small class="muted">' + esc(msg) + '</small>' : '') + '</li>'); return ok; };
    const code = (window.soloInvite && soloInvite.myCode) || 'KOK-TEST';
    const r = [
      await t('장부 읽기 (ledger)', () => F.getDocs(F.query(F.collection(db, 'users', uid, C().col), F.limit ? F.limit(1) : undefined))),
      await t('사용자 문서 쓰기 (users/{uid} · 스티커 팩)', () => F.setDoc(D('users', uid), { connCheckAt: Date.now() }, { merge: true })),
      await t('이용권 읽기 (membership/main)', () => F.getDoc(D('users', uid, 'membership', 'main'))),
      await t('설정 쓰기·지우기 (settings)', async () => { await F.setDoc(D('users', uid, 'settings', '_check'), { at: Date.now() }); await F.deleteDoc(D('users', uid, 'settings', '_check')); }),
      await t('날짜 스티커 읽기 (settings/stickers)', () => F.getDoc(D('users', uid, 'settings', 'stickers'))),
      await t('스티커 구매 기록 쓰기·지우기 (sticker_purchases)', async () => { await F.setDoc(D('users', uid, 'sticker_purchases', '_check'), { at: Date.now() }); await F.deleteDoc(D('users', uid, 'sticker_purchases', '_check')); }),
      await t('초대 코드 읽기 (inviteCodes)', () => F.getDoc(D('inviteCodes', code))),
      await t('초대 기록 찾기 (referrals)', () => F.getDocs(F.query(F.collection(db, 'referrals'), F.where('refUid', '==', uid))))
    ];
    const bad = r.filter((x) => !x).length;
    el.querySelector('.sh-body > p').innerHTML = bad ? '❌ ' + bad + '곳이 막혀 있어요. <b>docs/firestore_rules_v64.txt</b> 를 Firebase 콘솔 규칙에 붙여 넣고 [게시]해 주세요.' : '✅ 모두 열려 있어요.';
  }

  function act(a) {
    if (a.indexOf('classic:') === 0) { classic(a.slice(8)); return true; }
    if (a.indexOf('legal:') === 0) { legal(a.slice(6)); return true; }
    switch (a) {
      case 'invite': case 'rank': ui.go('rank'); return true; // v64 「내 계급」 화면 (2D · 3D 는 예전 카드 그대로)
      case 'board': board(); return true;
      case 'open3d': location.href = '3d.html' + (pocketMode() ? '?mode=pocket' : ''); return true;
      case 'classic': classic(''); return true;
      case 'install': install(); return true;
      case 'conncheck': connCheck(); return true;
      case 'stk-shop': shop(document.activeElement); return true;
      case 'aiguide': window.open(GC.auto.guideFile(), '_blank', 'noopener'); return true;
    }
    return false;
  }

  GC.bridge = { act, ready, repaint, items, rowsHtml, pocketMode, live, classic, dayGet, daySet, stickerHtml, shop };
})(window.GC);
