/* 가게콕핏 컨시어지 — 클라우드 장부 (Firebase)
   구글이나 카카오로 로그인하면 장부가 계정에 저장돼서, 휴대폰 · 컴퓨터 · 피클 브라우저가 같은 장부를 봐요.
   지금 가게콕핏(2d.html)과 같은 자리에 같은 모양으로 저장해요.
     users/{uid}/ledger/{id}        장부 한 줄 (용돈기입장은 pocket_ledger)
     users/{uid}/ledger_deleted/{id} 지운 줄 표시 (지금 앱이 바뀐 것만 받아 갈 때 씀)
     users/{uid}/settings/config    가게 이름 · 업종 · 매출/고정비/변동비 항목 (지금 앱과 함께 씀)
     users/{uid}/settings/concierge 새 앱에만 있는 설정 (개인 항목, 포스, 배달앱, 쉬는 날, 일기 등)
   ?mode=pocket 으로 열면(원래 앱과 같이) 업종과 상관없이 pocket_ledger 만 읽고 쓰고, settings/config(가게 설정)는 건드리지 않아요.
     그때 이 앱 설정은 users/{uid}/settings/concierge_pocket 에 따로 둬요.
   로그인은 원래 앱(2d.html · 3d.html)과 같은 기본 Firebase 앱을 써서, 한쪽에서 로그인하면 다른 쪽도 로그인돼 있어요.
   장부를 고치는 곳이 여러 군데라서, 저장할 때마다 "마지막으로 맞춘 모양"과 견줘 바뀐 줄만 올려요.
   다른 기기나 피클이 넣은 줄은 바로 받아서 화면에 반영해요. */
(function (GC) {
  'use strict';
  const u = GC.u;
  const conf = () => (window.GC_CONFIG && window.GC_CONFIG.firebase) || null;
  const VER = '10.7.1';
  const BASE = 'https://www.gstatic.com/firebasejs/' + VER + '/';
  const SHARED = ['name', 'industryKey', 'industryName', 'icon', 'sales', 'fixed', 'variable'];
  const EXTRA_KEYS = ['diaries', 'visits', 'closed', 'setupAt', 'auto', 'filled', 'prefs']; // v64.11 prefs(글씨 크기 · 밝기 · 효과 · 글씨체)도 계정에

  // 원래 앱처럼: ?mode=pocket 으로 들어온 이 탭은 용돈기입장 (app.html 첫 줄에서 gcc.mode 로 기억)
  const urlPocket = () => { try { return sessionStorage.getItem('gcc.mode') === 'pocket'; } catch (e) { return /[?&]mode=pocket\b/.test(location.search); } };
  const C = { pocketOnly: false, extDoc: 'concierge', M: null, app: null, auth: null, db: null, user: null, unsub: null, col: 'ledger', base: new Map(), baseCfg: '', baseExtra: '', timer: null, pulling: false, started: false, pendingRefresh: false, err: '' };

  const on = () => !!conf();
  const signedIn = () => !!C.user;

  async function sdk() {
    if (GC.cloud._sdk) return GC.cloud._sdk;
    const [A, U, F] = await Promise.all([import(BASE + 'firebase-app.js'), import(BASE + 'firebase-auth.js'), import(BASE + 'firebase-firestore.js')]);
    return { A, U, F };
  }

  // ── 시작: 로그인 상태가 정해지면 그 사람(또는 null)을 알려 줌 ──
  async function boot() {
    if (!on()) return null;
    try {
      C.M = await sdk();
      const { A, U, F } = C.M;
      C.app = (A.getApps && A.getApps().find((x) => x.name === '[DEFAULT]')) || A.initializeApp(conf());
      C.auth = U.getAuth(C.app);
      try { C.db = F.initializeFirestore(C.app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); }
      catch (e) { C.db = F.getFirestore(C.app); }
      try { await U.setPersistence(C.auth, U.browserLocalPersistence); } catch (e) { /* 저장이 막힌 브라우저 */ }
      try { await U.getRedirectResult(C.auth); } catch (e) { C.err = loginErr(e); }
      try { if (C.auth.authStateReady) await C.auth.authStateReady(); } catch (e) { /* 무시 */ }
      C.user = C.auth.currentUser || null;
      U.onAuthStateChanged(C.auth, (usr) => {
        const was = C.user && C.user.uid; C.user = usr || null;
        if (C.started && (usr ? usr.uid : null) !== was) { // 다른 탭에서 로그아웃 · 다른 계정
          stopListen(); if (!usr) { GC.store.reset(); GC.app.start(); }
        }
      });
      C.started = true;
      return C.user;
    } catch (e) {
      C.err = '연결 도구를 불러오지 못했어요. 인터넷을 확인해 주세요';
      return null;
    }
  }
  function loginErr(e) {
    const c = (e && e.code) || '';
    if (/popup-closed|cancelled-popup/.test(c)) return '';
    if (/unauthorized-domain/.test(c)) return '이 주소에서는 아직 로그인할 수 없어요. 정식 주소에서 열어 주세요';
    if (/network/.test(c)) return '인터넷 연결을 확인해 주세요';
    return '로그인하지 못했어요. 잠시 뒤에 다시 해 주세요';
  }
  async function signIn() {
    if (!on()) return null;
    if (!C.M) await boot();
    if (!C.M) throw new Error(C.err || '연결하지 못했어요');
    const { U } = C.M; const p = new U.GoogleAuthProvider();
    try { p.setCustomParameters({ prompt: 'select_account' }); } catch (e) { /* 무시 */ }
    try { const r = await U.signInWithPopup(C.auth, p); C.user = r.user; return r.user; }
    catch (e) {
      const c = (e && e.code) || '';
      if (/popup-blocked|operation-not-supported|web-storage/.test(c)) { await U.signInWithRedirect(C.auth, p); return null; }
      const m = loginErr(e); if (!m) return null; throw new Error(m);
    }
  }
  async function signOut() {
    stopListen();
    try { if (C.M && C.auth) await C.M.U.signOut(C.auth); } catch (e) { /* 무시 */ }
    C.user = null; C.base = new Map(); C.baseCfg = ''; C.baseExtra = '';
  }

  // ── 모양 바꾸기 ──
  const P = () => ['users', C.user.uid];
  function toRemote(e) {
    const o = {};
    Object.keys(e).forEach((k) => { const v = e[k]; if (v === undefined || k === 'updatedAt') return; if (k === 'by' && (v === 'owner' || !v)) return; o[k] = v; });
    o.id = String(e.id);
    return o;
  }
  function fromRemote(id, d) {
    const e = Object.assign({}, d); delete e.updatedAt;
    e.id = String(id || e.id);
    if (!e.by) e.by = 'owner';
    e.amount = Math.round(+e.amount || 0);
    if (e.type !== 'sales' && !e.scope) e.scope = 'store';
    return e;
  }
  const sig = (e) => JSON.stringify(toRemote(e), Object.keys(toRemote(e)).sort());
  function sharedCfg(c) { const o = {}; SHARED.forEach((k) => { if (c[k] !== undefined) o[k] = c[k]; }); return o; }
  function extraOf(S) {
    const c = Object.assign({}, S.config || {});
    // v64.27 ?mode=pocket 은 settings/config 를 안 쓰므로 이름 · 항목 목록도 concierge_pocket 에 (직접 만든 항목이 다시 열면 사라지던 것)
    SHARED.forEach((k) => { if (!C.pocketOnly || !['name', 'sales', 'fixed', 'variable'].includes(k)) delete c[k]; });
    const o = { config: c };
    EXTRA_KEYS.forEach((k) => { if (S[k] !== undefined) o[k] = S[k]; });
    return o;
  }

  // ── 처음 불러오기 ──
  // 결과: { found: 장부 설정이 계정에 있는지, rows: 줄 수 }
  async function pull() {
    const { F } = C.M; const db = C.db;
    // v64.1 읽기 오류는 '계정에 장부 없음'이 아니다 → 그대로 던져서 afterLogin 이 다시 시도 · 안내 (없음 = exists() false 일 때만)
    const cfgSnap = await F.getDoc(F.doc(db, ...P(), 'settings', 'config'));
    const extSnap = await F.getDoc(F.doc(db, ...P(), 'settings', 'concierge'));
    let remoteCfg = cfgSnap.exists() ? cfgSnap.data() : null;
    let ext = extSnap.exists() ? extSnap.data() : {};
    C.pocketOnly = urlPocket() && !(remoteCfg && remoteCfg.industryKey === 'pocket');
    let psNone = false; C.pocketNew = false;
    C.extDoc = C.pocketOnly ? 'concierge_pocket' : 'concierge';
    if (C.pocketOnly) { // 가게 설정 대신 용돈기입장 견본 항목 + 따로 둔 이 앱 설정
      const ps = await F.getDoc(F.doc(db, ...P(), 'settings', 'concierge_pocket')); ext = ps.exists() ? ps.data() : {}; psNone = !ps.exists();
      remoteCfg = { industryKey: 'pocket', name: (ext.config && ext.config.name) || '내 용돈기입장' };
    }
    if (!remoteCfg) return { found: false, rows: 0 };
    C.col = remoteCfg.industryKey === 'pocket' ? 'pocket_ledger' : 'ledger';
    const snap = await F.getDocs(F.collection(db, ...P(), C.col));
    const rows = []; snap.forEach((d) => rows.push(fromRemote(d.id, d.data())));
    // 상태 만들기: 계정 것이 원본
    const st = GC.store;
    const tpl = st.templateFor(remoteCfg.industryKey || 'western', (ext.config && ext.config.apps) || []);
    const rc = Object.assign({}, remoteCfg); delete rc.updatedAt;
    const config = Object.assign({}, tpl, (ext.config || {}), rc);
    if (!config.name) config.name = '내 가게';
    if (!Array.isArray(config.personal)) config.personal = st.PERSONAL.slice();
    const S = { v: 1, setup: true, demo: false, config, ledger: rows, cloud: C.user.uid };
    if (st.S && st.S.prefs) S.prefs = st.S.prefs;
    EXTRA_KEYS.forEach((k) => { if (ext[k] !== undefined) S[k] = ext[k]; });
    S.prefs = Object.assign({}, (st.S && st.S.prefs) || {}, ext.prefs || {}); // 계정 것이 우선, 없는 칸은 이 기기 것
    if (!S.prefs.typeface) S.prefs.typeface = 'base';
    if (!S.setupAt) S.setupAt = u.today();
    const up = config.industryKey === 'pocket' && !config.pocketCats; // v64.27 새 기본 항목 8개로 옮긴 적 없음
    st.replace(S, true);
    remember();
    C.pocketNew = C.pocketOnly && psNone && !rows.length; // v64.14 가게 계정이 용돈기입장을 처음 열었음 → 열고 나서 인터뷰
    C.up = up && !C.pocketNew;
    return { found: true, rows: rows.length };
  }
  function remember() {
    const S = GC.store.S; C.base = new Map(); S.ledger.forEach((e) => C.base.set(String(e.id), sig(e)));
    C.baseCfg = JSON.stringify(sharedCfg(S.config || {})); C.baseExtra = JSON.stringify(extraOf(S));
  }

  // ── 바뀐 것 올리기 ──
  function schedule() { if (!signedIn() || C.pulling) return; clearTimeout(C.timer); C.timer = setTimeout(push, 350); }
  function push() {
    if (!signedIn() || !C.M) return 0;
    const S = GC.store.S; if (!S || !S.setup || S.demo) return 0;
    const { F } = C.M; const db = C.db; const ops = [];
    const now = new Map();
    S.ledger.forEach((e) => { const id = String(e.id); const s = sig(e); now.set(id, s); if (C.base.get(id) !== s) ops.push(['set', id, e]); });
    C.base.forEach((s, id) => { if (!now.has(id)) ops.push(['del', id]); });
    const cfgS = JSON.stringify(sharedCfg(S.config || {}));
    const extS = JSON.stringify(extraOf(S));
    if (cfgS !== C.baseCfg && !C.pocketOnly) ops.push(['cfg']);
    if (extS !== C.baseExtra) ops.push(['ext']);
    if (!ops.length) return 0;
    for (let i = 0; i < ops.length; i += 200) {
      const b = F.writeBatch(db);
      ops.slice(i, i + 200).forEach((o) => {
        if (o[0] === 'set') b.set(F.doc(db, ...P(), C.col, o[1]), Object.assign(toRemote(o[2]), { updatedAt: F.serverTimestamp() }));
        else if (o[0] === 'del') { b.delete(F.doc(db, ...P(), C.col, o[1])); b.set(F.doc(db, ...P(), C.col + '_deleted', o[1]), { deletedAt: F.serverTimestamp() }); }
        else if (o[0] === 'cfg') b.set(F.doc(db, ...P(), 'settings', 'config'), sharedCfg(S.config), { merge: true });
        else if (o[0] === 'ext') b.set(F.doc(db, ...P(), 'settings', C.extDoc), JSON.parse(extS));
      });
      // 인터넷이 끊겨도 이 기기에 먼저 남고, 연결되면 올라가요
      b.commit().catch((e) => { if (/permission/.test((e && e.code) || '')) GC.ui.toast('계정에 저장하지 못했어요. 다시 로그인해 주세요'); });
    }
    C.base = now; C.baseCfg = cfgS; C.baseExtra = extS;
    return ops.length;
  }

  // ── 다른 기기 · 피클이 넣은 것 받기 ──
  function listen() {
    stopListen(); if (!signedIn()) return;
    const { F } = C.M;
    C.unsub = F.onSnapshot(F.collection(C.db, ...P(), C.col), (snap) => {
      if (snap.metadata && snap.metadata.hasPendingWrites) return; // 내가 방금 올린 것
      const S = GC.store.S; if (!S || S.demo) return;
      let changed = 0;
      snap.docChanges().forEach((ch) => {
        const id = String(ch.doc.id);
        if (ch.type === 'removed') {
          if (!C.base.has(id)) return; C.base.delete(id);
          const i = S.ledger.findIndex((x) => String(x.id) === id); if (i >= 0) { S.ledger.splice(i, 1); changed++; }
          return;
        }
        const e = GC.store.pocketRow(fromRemote(id, ch.doc.data()), S.config); const s = sig(e);
        if (C.base.get(id) === s) return;
        C.base.set(id, s);
        const i = S.ledger.findIndex((x) => String(x.id) === id);
        if (i >= 0) S.ledger[i] = e; else S.ledger.push(e);
        changed++;
      });
      if (!changed) return;
      C.pulling = true; GC.store.save(); C.pulling = false;
      refreshSoon();
    }, () => { /* 연결이 끊기면 Firestore가 다시 붙어요 */ });
  }
  function stopListen() { if (C.unsub) { try { C.unsub(); } catch (e) { /* 무시 */ } } C.unsub = null; }
  function refreshSoon() {
    const iv = document.getElementById('iv');
    const busy = (iv && !iv.hidden) || document.querySelector('.sh-wrap:not(.closing)');
    if (busy) { C.pendingRefresh = true; return; }
    GC.ui.refresh();
  }
  function flushRefresh() { if (C.pendingRefresh) { C.pendingRefresh = false; GC.ui.refresh(); } }

  // 로그인 직후: 계정에 장부가 있으면 받고, 없으면 이 기기 장부를 올릴지 정함
  async function afterLogin() {
    C.pulling = true;
    let r;
    // 새로고침 직후 첫 읽기가 잠깐 실패하는 일이 있어 짧게 두 번 더 해 본다. 그래도 안 되면 던짐(이 기기 장부는 안 건드림)
    // 실패한 채로는 C.pulling 을 그대로 둬서 schedule() 이 이 기기 사본을 계정에 올리지 않게 한다(다시 읽기 성공 · adopt 때 풀림)
    for (let i = 0; ; i++) {
      try { r = await pull(); break; } catch (e) { if (i >= 2) throw e; await new Promise((ok) => setTimeout(ok, 600 * (i + 1))); }
    }
    C.pulling = false;
    if (r.found) { listen(); if (C.up) { C.baseCfg = C.baseExtra = ''; schedule(); } return 'loaded'; } // 옮긴 항목 목록만 올림(장부 줄은 그대로)
    return 'empty';
  }
  // 새 가게로 시작했거나 이 기기 장부를 올리기로 했을 때
  function adopt() {
    C.pulling = false;
    const S = GC.store.S; S.cloud = C.user.uid; S.demo = false;
    C.col = S.config && S.config.industryKey === 'pocket' ? 'pocket_ledger' : 'ledger';
    C.base = new Map(); C.baseCfg = ''; C.baseExtra = '';
    GC.store.save(); push(); listen();
    try { if (GC.bridge) GC.bridge.ready(); } catch (e) { /* 무시 */ }
  }

  function who() { if (!C.user) return null; return { uid: C.user.uid, name: C.user.displayName || '', email: C.user.email || '', kakao: !!window.soloSns && soloSns.only(C.user) }; }

  GC.cloud = { on, boot, signIn, signOut, signedIn, afterLogin, adopt, push, schedule, listen, who, flushRefresh, get err() { return C.err; }, get pocketNew() { return !!C.pocketNew; }, set err(v) { C.err = v; },
    _sdk: null, _C: C, _toRemote: toRemote, _fromRemote: fromRemote };
})(window.GC);
