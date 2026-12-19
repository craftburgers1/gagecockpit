/* 가게콕핏 — 오리지널 기능 잇기
   원래 가게콕핏(2d.html · 3d.html)의 공용 모듈을 이 앱에 그대로 붙여요. 저장 자리와 규칙은 원래 앱과 같아요.
   - soloInvite.js: 초대코드(KOK-) · 14일 무료코드 · 친구 초대 +7일 · 계급 · 9,900원 평생이용권 · 잠금 스위치(PAYWALL_ENABLED) · ?testgate=1 미리보기
                    · Google Play 결제(cockpit_lifetime_9900) · 첫 로그인 14일 · 용돈기입장 무료 — users/{uid}/membership/main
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
  // 장부가 열린 뒤(로그인 · 새로 열기) 한 번: 이용권 · 친구 초대 처리
  function ready() { try { if (window.soloInvite && live()) soloInvite.refresh(); } catch (e) { /* 규칙 게시 전이면 조용히 */ } }
  function repaint() { try { if (window.soloInvite) soloInvite.repaint(); } catch (e) { /* 무시 */ } }

  function board() {
    const c = live();
    if (!window.soloBoard || !c) { ui.toast(c ? '게시판을 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요' : '게시판은 구글 로그인 뒤에 쓸 수 있어요'); return; }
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
      ['board', 'people', '사장님 게시판', '다른 사장님들과 이야기 나누기'],
      ['open3d', 'cube', '3D 가게', '같은 장부를 가게 모습으로 보기 (새 화면)'],
      ['classic:deco', 'brush', '꾸미기', '화면 테마와 글꼴'],
      ['classic:shop', 'spark', '스티커 샵', '날짜 · 내역에 붙이는 스티커, 구매 복원'],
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
    render: () => '<p class="muted" style="margin:6px 4px 14px">원래 가게콕핏에 있던 기능이에요. 장부는 같은 계정이라 어디서 열어도 그대로예요.</p>' +
      '<div class="more-list">' + rowsHtml('data-act') + '</div>' +
      '<div class="panel"><h3>약관 · 개인정보</h3>' +
      '<button class="item" data-act="legal:terms"><div class="it"><b>이용약관</b></div>' + ic('chev') + '</button>' +
      '<button class="item" data-act="legal:privacy"><div class="it"><b>개인정보 처리방침</b></div>' + ic('chev') + '</button>' +
      '<a class="item" href="account-delete.html" target="_blank" rel="noopener"><div class="it"><b>계정 · 데이터 삭제</b></div>' + ic('chev') + '</a></div>',
    mount: () => repaint()
  };

  function act(a) {
    if (a.indexOf('classic:') === 0) { classic(a.slice(8)); return true; }
    if (a.indexOf('legal:') === 0) { legal(a.slice(6)); return true; }
    switch (a) {
      case 'invite': if (window.soloInvite) soloInvite.open(); else ui.toast('잠시 뒤 다시 눌러 주세요'); return true;
      case 'board': board(); return true;
      case 'open3d': location.href = '3d.html' + (pocketMode() ? '?mode=pocket' : ''); return true;
      case 'classic': classic(''); return true;
      case 'install': install(); return true;
      case 'aiguide': window.open('ai-agent.txt', '_blank', 'noopener'); return true;
    }
    return false;
  }

  GC.bridge = { act, ready, repaint, items, rowsHtml, pocketMode, live, classic };
})(window.GC);
