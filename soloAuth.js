/* soloAuth.js — 구글 로그인 공용(2D·3D). 일반 브라우저는 팝업, 안드로이드 앱(TWA·설치 앱)은 처음부터 페이지 이동.
 * v62.10: 페이지 이동은 Firebase signInWithRedirect(firebaseapp.com 교차 출처 + sessionStorage → TWA 에서 결과가 비어 돌아옴) 대신
 *   구글 OAuth2 로 id_token 을 같은 주소(origin+pathname)로 직접 받아 signInWithCredential 로 Firebase 세션을 만든다.
 *   state·nonce·시작 시각·돌아올 쿼리는 localStorage 에만 둔다(새 탭·새 인스턴스에서도 남게). 해시의 토큰은 이 파일을 읽자마자 주소에서 지운다.
 *   웹 OAuth 클라이언트가 등록된 프로젝트(CLIENT)만 이 방식, 나머지(3D 근태 연결 등)는 예전대로 signInWithRedirect.
 * 페이지를 열 때마다 resume() 이 돌아온 id_token(없으면 getRedirectResult)을 한 번 마무리한다(앱(auth)마다 1회, 다시 부르면 같은 결과).
 * 로그인 뒤 처리는 각 페이지의 onAuthStateChanged 가 그대로 맡는다(여기서 따로 하지 않음 → 중복 처리 없음).
 * fb = { signInWithPopup, signInWithRedirect, getRedirectResult, signInWithCredential, OAuthProvider } (firebase-auth 모듈 함수) */
// v62.1: 운영자(관리자) 계정 목록 — 2D·3D 게시판 관리자 화면·배지가 함께 읽는다. 화면 표시용이고 실제 권한은 Firestore 규칙이 판단한다
window.SOLO_ADMIN_EMAILS = ['solojayoungup@gmail.com', 'craftburgers@gmail.com'];
(function () {
  'use strict';
  var TWA = 'soloTwa', STAMP = 'soloAuthRedirectAt:', busy = {}, resumed = {}, ret = null;
  // 웹 OAuth 클라이언트 ID(프로젝트별). 승인된 리디렉션 URI 는 https://gagecockpit.com/ 의 2d.html · 3d.html · app.html(옛 주소는 /BUSINESS/2d.html · 3d.html)
  var CLIENT = { 'alluser-77808': '327718577440-7unk22te5b409hj5ikoa0uo1dhgf4a9q.apps.googleusercontent.com' };
  function st(store, k, v) { try { var s = window[store]; if (v === undefined) return s.getItem(k); if (v === null) s.removeItem(k); else s.setItem(k, v); } catch (e) {} return null; }
  function tr(s) { try { return window.soloI18n ? window.soloI18n.t(s) : s; } catch (e) { return s; } }
  // 안드로이드 앱 판별: 첫 화면 referrer(android-app://) 또는 index.html 이 남긴 탭 표시, 그리고 안드로이드 + 앱 화면(display-mode).
  // display-mode 는 앱이 새 인스턴스로 다시 열려도 그대로라 referrer 가 사라져도 판별이 유지된다. (localStorage 는 크롬과 공유라 판별에 쓰지 않음)
  function appMode() { try { return ['standalone', 'fullscreen', 'minimal-ui'].some(function (m) { return matchMedia('(display-mode: ' + m + ')').matches; }); } catch (e) { return false; } }
  var android = /Android/i.test(navigator.userAgent || '');
  try { if (/^android-app:\/\//.test(document.referrer || '')) st('sessionStorage', TWA, '1'); } catch (e) {}
  function isTwa() { return st('sessionStorage', TWA) === '1' || (android && appMode()); }
  var SILENT = ['auth/cancelled-popup-request']; // 두 번 누른 경우뿐 — 창을 닫은 것도 알려 준다(조용히 로그인 화면으로 돌아가지 않게)
  // 사용자에게 보여 줄 문장(영어 원문 오류는 보이지 않는다). 한/영/일 사전 키
  function message(e) {
    var c = (e && e.code) || '';
    if (SILENT.indexOf(c) >= 0) return '';
    if (c === 'solo/cancelled') return tr('로그인을 취소했어요 — 다시 눌러 주세요');
    if (c === 'solo/unfinished') return tr('로그인이 끝나지 않았어요 — 다시 눌러 주세요');
    if (c === 'auth/popup-closed-by-user' || c === 'auth/user-cancelled') return tr('로그인 창이 닫혔어요 — 로그인하려면 다시 눌러 주세요');
    if (c === 'auth/network-request-failed') return tr('로그인하지 못했어요 — 인터넷 연결을 확인하고 다시 눌러 주세요');
    if (c === 'auth/too-many-requests') return tr('로그인 시도가 너무 많아요 — 잠시 뒤 다시 눌러 주세요');
    return tr('로그인하지 못했어요 — 잠시 뒤 다시 눌러 주세요');
  }
  function key(auth) { return (auth && auth.app && auth.app.name) || '[DEFAULT]'; }
  // 시작 시각을 같은 프로필 저장소(localStorage)에 남긴다 → 돌아온 인스턴스가 새 탭이어도 "로그인이 끝나지 않았다"를 알 수 있다
  function redirect(fb, auth, provider) { st('localStorage', STAMP + key(auth), JSON.stringify({ at: Date.now() })); return fb.signInWithRedirect(auth, provider); }
  function client(auth) { try { return CLIENT[auth.app.options.projectId] || ''; } catch (e) { return ''; } }
  // 진행 중 로그인 기록(localStorage). v62.8 이 남긴 숫자(시작 시각)도 읽는다
  function pend(k) { var v = null; try { v = JSON.parse(st('localStorage', STAMP + k)); } catch (e) {} return typeof v === 'number' ? { at: v } : (v && typeof v === 'object' ? v : null); }
  function hex(a) { return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function rnd() { var a = new Uint8Array(16); crypto.getRandomValues(a); return hex(a); }
  // v62.10: 구글로 바로 이동해 id_token 을 이 주소의 해시로 받는다.
  // 구글에는 nonce 의 SHA-256 을 보내고 원래 값은 Firebase 가 대조한다(rawNonce) — 토큰에 nonce 가 있으면 Firebase 가 원래 값을 요구한다
  function idToken(auth) {
    var nonce = rnd(), state = rnd();
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce)).then(function (d) {
      var hash = hex(new Uint8Array(d)), q = {
        client_id: client(auth), response_type: 'id_token', scope: 'openid email profile', prompt: 'select_account',
        nonce: hash, state: state, redirect_uri: location.origin + location.pathname // 등록값과 한 글자라도 다르면 redirect_uri_mismatch — 쿼리·해시 금지
      };
      st('localStorage', STAMP + key(auth), JSON.stringify({ at: Date.now(), state: state, nonce: nonce, hash: hash, back: location.search }));
      location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + Object.keys(q).map(function (n) { return n + '=' + encodeURIComponent(q[n]); }).join('&'));
      return null; // 페이지가 떠난다. 한 번 더 눌러도 마지막 이동·마지막 기록이 짝이 맞는다
    });
  }
  function away(fb, auth, provider) { return client(auth) ? idToken(auth) : redirect(fb, auth, provider); }
  var FALLBACK = ['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/web-storage-unsupported'];
  // 클릭 직후 바로 부른다(팝업 차단 방지). 실패하면 onErr(사용자용 문장, 원래 오류)
  function login(fb, auth, provider, onErr) {
    var k = key(auth);
    if (busy[k]) return Promise.resolve(null); // 두 번 눌러도 한 번만
    busy[k] = true;
    var p = isTwa() ? away(fb, auth, provider) : fb.signInWithPopup(auth, provider).catch(function (e) {
      if (FALLBACK.indexOf((e && e.code) || '') >= 0) return away(fb, auth, provider);
      throw e;
    });
    return Promise.resolve(p).catch(function (e) { st('localStorage', STAMP + k, null); var m = message(e); if (m && onErr) onErr(m, e); return null; })
      .then(function (r) { busy[k] = false; return r; });
  }
  // v62.10: 구글에서 돌아온 해시(#id_token=…&state=… / #error=…&state=…)는 이 파일을 읽자마자 주소에서 지우고(주소창·뒤로가기에 토큰 남기지 않기)
  // 원래 쿼리(?mode=pro&start=1 등)를 되돌린다. 실제 로그인은 resume() 이 setPersistence 다음에 한다
  (function () { try {
    var h = location.hash || '';
    if (!/[#&](id_token|error)=/.test(h) || !/[#&]state=/.test(h)) return;
    var q = new URLSearchParams(h.slice(1)), s = q.get('state'), k = '[DEFAULT]', p = null;
    for (var i = 0; i < localStorage.length; i++) {
      var n = localStorage.key(i) || '', v = n.indexOf(STAMP) === 0 ? pend(n.slice(STAMP.length)) : null;
      if (v && v.state && v.state === s) { k = n.slice(STAMP.length); p = v; }
    }
    history.replaceState(history.state, '', location.pathname + ((p && p.back) || ''));
    ret = { k: k, p: p, token: q.get('id_token'), err: q.get('error') };
  } catch (e) {} })();
  function claims(t) { try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch (e) { return null; } }
  function finish(fb, auth, r) {
    return Promise.resolve().then(function () {
      if (r.err) throw { code: r.err === 'access_denied' ? 'solo/cancelled' : 'solo/unfinished' };
      if (!r.p || !r.token) throw { code: 'solo/unfinished' }; // state 가 맞는 기록이 없음(다른 데서 다시 시작했거나 위조)
      var c = claims(r.token);
      if (!c || c.nonce !== r.p.hash) throw { code: 'solo/unfinished' };
      return fb.signInWithCredential(auth, new fb.OAuthProvider('google.com').credential({ idToken: r.token, rawNonce: r.p.nonce }));
    });
  }
  // 페이지를 열 때 setPersistence 다음, onAuthStateChanged 보다 먼저 한 번 부른다(앱(auth)마다 1회).
  // 돌아온 id_token 이 있으면 그것으로, 없으면 getRedirectResult 로 마무리.
  // 10분 안에 페이지 이동 로그인을 시작했는데 돌아와서도 로그인이 안 됐으면, 조용히 로그인 화면으로 돌리지 않고 알려 준다.
  function resume(fb, auth, onErr) {
    var k = key(auth);
    if (resumed[k]) return resumed[k];
    var at = (pend(k) || {}).at || 0, r = ret && ret.k === k ? ret : null;
    st('localStorage', STAMP + k, null);
    if (r) ret = null;
    resumed[k] = Promise.resolve().then(function () { return r ? finish(fb, auth, r) : fb.getRedirectResult(auth); })
      .catch(function (e) { at = 0; var m = message(e); if (m && onErr) onErr(m, e); return null; })
      .then(function (res) {
        if (res || !at || Date.now() - at > 600000) return res;
        return Promise.resolve(auth.authStateReady && auth.authStateReady()).catch(function () {}).then(function () {
          if (!auth.currentUser && onErr) onErr(message({ code: 'solo/unfinished' }));
          return res;
        });
      });
    return resumed[k];
  }
  function isAdmin(email) { var e = String(email || '').trim().toLowerCase(); return !!e && (window.SOLO_ADMIN_EMAILS || []).indexOf(e) >= 0; }
  // v62.8: 소개 화면(index.html)·2d.html 시작부가 Firebase 없이 읽는 가벼운 로그인 표시. 각 페이지 기본 앱의 onAuthStateChanged 가 부른다
  function mark(user) { st('localStorage', 'soloSignedIn', user ? '1' : null); }
  window.soloAuth = { login: login, resume: resume, message: message, isTwa: isTwa, isAdmin: isAdmin, mark: mark };
})();
