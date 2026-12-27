/* 가게콕핏 컨시어지 — 출퇴근 기록으로 쌓인 사람값 (v64.29, 가게 모드)
   직원관리 앱(다른 Firebase 프로젝트)에 사장님이 한 번 더 로그인하면 이번 달 출퇴근 기록을 읽기만 해서, 급여를 적기 전에도 「만 원 팔면」 카드에 미리 넣는다.
   - 장부에는 한 줄도 쓰지 않는다. 2D · 3D 장부 숫자는 그대로.
   - 이번 달 인건비를 손(또는 피클)으로 한 건이라도 적으셨으면 그 금액만 쓴다(이중 계산 금지) → js/slip.js
   - 로그인 칸 이름(solo3dStaffAuth)이 3D 화면과 같아서 한쪽에서 이으면 다른 쪽도 이어진다.
   - 기기에는 합계(원)만 남긴다. 직원 이름 · 시급 · 계약 내용은 남기지 않는다. */
(function (GC) {
  'use strict';
  const u = GC.u; const KEY = 'gcc.staffLink', APP = 'solo3dStaffAuth';
  const T = { auth: null, db: null, user: null, staffs: null, att: null, terms: [], stop: [], err: '', busy: false };
  const uid = () => { const w = GC.cloud && GC.cloud.who(); return w && w.uid; };
  // 이 가계부 계정으로 이은 것만 씀(다른 계정으로 들어오면 없는 셈)
  function saved() { try { const x = JSON.parse(localStorage.getItem(KEY)); return x && uid() && x.uid === uid() ? x : null; } catch (e) { return null; } }
  function keep(x) { try { if (x) localStorage.setItem(KEY, JSON.stringify(x)); else localStorage.removeItem(KEY); } catch (e) { /* 저장이 막힌 브라우저 */ } }
  const linked = () => !!saved();

  // ── 셈(직원관리 앱과 같은 규칙): 저장된 일급이 있으면 그 값, 없으면 일한 시간 × 그때 시급. 월급제는 월급을 오늘까지 날수만큼 ──
  // shortcut: 주휴수당은 넣지 않음(계약 · 개근 판정은 직원관리 앱이 맡음) → 급여를 확정해 장부에 적으면 그 금액으로 바뀜
  const num = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
  function payOf(a, wage, now) {
    const saved = num(a.pay); if (a.endTime && saved !== null) return saved;
    const end = a.endTime || (a.startTime.slice(0, 10) === now.slice(0, 10) ? now : ''); // 아직 퇴근 전이면 지금까지
    const all = end ? Math.round((new Date(end) - new Date(a.startTime)) / 60000) : 0; if (!(all > 0)) return 0;
    const opt = num(a.breakOption), was = num(a.breakMinutes);
    const rest = opt !== null ? opt : !a.breakOption && was !== null ? was : all >= 480 ? 60 : all >= 240 ? 30 : 0;
    return Math.floor(Math.max(0, all - rest) * (num(a.wageAtTime) || wage || 0) / 60);
  }
  function sum(staffs, att, terms, now) {
    const ym = now.slice(0, 7), day = +now.slice(8, 10), last = u.daysIn(+ym.slice(0, 4), +ym.slice(5, 7)); let won = 0, n = 0;
    staffs.forEach((s) => {
      const mine = terms.filter((c) => String(c.staffId) === s.id).sort((a, b) => String(b.createdAt || b.contractDate || '').localeCompare(String(a.createdAt || a.contractDate || '')));
      const c = mine.find((x) => x.isStaffSigned === true) || mine[0] || {};
      const recs = att.filter((a) => String(a.staffId) === s.id && typeof a.startTime === 'string' && a.startTime.slice(0, 7) === ym && a.startTime.slice(0, 16) <= now);
      if (!recs.length) return; // 이번 달에 나온 적 없는 사람(그만둔 사람 포함)은 셈하지 않음
      n++;
      if (c.wageType === 'monthly') won += Math.round(['monthlyBasePay', 'monthlyMealAllowance', 'monthlyTransportAllowance', 'monthlyPositionAllowance', 'monthlyFixedOvertimePay'].reduce((a, k) => a + (num(c[k]) || 0), 0) * day / last);
      else won += recs.reduce((a, r) => a + payOf(r, num(c.wage) || s.wage, now), 0);
    });
    return { won, n };
  }
  // 이번 달 쌓인 사람값 { won, n } — 이어 둔 적 없거나 지난달 값이면 null
  function accrued() { const x = saved(); return x && x.ym === u.ym(u.today()) && x.won > 0 ? { won: x.won, n: x.n } : null; }

  // ── 잇기 ──
  async function init() {
    if (T.auth) return true;
    const M = GC.cloud._C.M; if (!M) return false;
    const { A, U, F } = M;
    const app = A.getApps().find((x) => x.name === APP) || A.initializeApp(window.GC_CONFIG.staff, APP);
    T.auth = U.getAuth(app); T.db = F.getFirestore(app);
    try { await U.setPersistence(T.auth, U.browserLocalPersistence); } catch (e) { /* 저장이 막힌 브라우저 */ }
    try { if (T.auth.authStateReady) await T.auth.authStateReady(); } catch (e) { /* 무시 */ }
    U.onAuthStateChanged(T.auth, (x) => { if (!x) halt(); else if (linked()) listen(x); });
    return true;
  }
  function halt() { T.stop.forEach((f) => { try { f(); } catch (e) { /* 이미 멈춤 */ } }); Object.assign(T, { user: null, staffs: null, att: null, terms: [], stop: [] }); }
  function listen(x) {
    if (T.user === x.uid) return;
    halt(); T.user = x.uid; T.err = '';
    const F = GC.cloud._C.M.F, col = (n) => F.collection(T.db, 'users', x.uid, n), rows = (s) => s.docs.map((d) => Object.assign({}, d.data(), { id: d.id }));
    const fail = () => { halt(); T.err = '출퇴근 기록을 읽지 못했어요. 직원관리 앱에 쓰는 계정이 맞는지 봐 주세요'; paint(); };
    T.stop = [
      F.onSnapshot(col('staffs'), (s) => { T.staffs = rows(s).map((r) => ({ id: r.id, wage: num(r.wage) || 0 })); tally(); }, fail),
      F.onSnapshot(F.query(col('attendance'), F.where('startTime', '>=', u.ym(u.today()) + '-01T00:00')), (s) => { T.att = rows(s); tally(); }, fail),
      F.onSnapshot(col('contracts'), (s) => { T.terms = rows(s); tally(); }, () => { /* 계약을 못 읽으면 시급으로만 셈 */ }),
    ];
  }
  function tally() {
    if (!T.staffs || !T.att || !linked()) return;
    const d = new Date(), now = u.today() + 'T' + u.pad(d.getHours()) + ':' + u.pad(d.getMinutes());
    const r = sum(T.staffs, T.att, T.terms, now), was = saved();
    keep({ uid: uid(), ym: now.slice(0, 7), won: r.won, n: r.n });
    if (was.won !== r.won || was.ym !== now.slice(0, 7) || !was.ym) paint();
  }
  // 홈을 보고 계실 때만 다시 그림(적던 글이 있으면 다음에)
  function paint() {
    const s = document.querySelector('[data-staff-link]'); if (s) s.innerHTML = body();
    const q = document.getElementById('qIn'); if (q && !q.value && document.activeElement !== q && !document.querySelector('#iv.on') && (s || !document.querySelector('.sh-wrap'))) GC.ui.refresh();
  }
  async function start() { if (linked() && GC.cloud.signedIn()) try { if (await init() && T.auth.currentUser) listen(T.auth.currentUser); } catch (e) { /* 다음에 열 때 다시 */ } }

  async function connect() {
    if (T.busy) return; T.busy = true; T.err = ''; paint();
    try {
      if (!(await init())) throw new Error('x');
      const U = GC.cloud._C.M.U;
      if (!T.auth.currentUser) { const p = new U.GoogleAuthProvider(), w = GC.cloud.who(); p.setCustomParameters(w && w.email ? { login_hint: w.email } : {}); await U.signInWithPopup(T.auth, p); }
      keep({ uid: uid() }); listen(T.auth.currentUser);
    } catch (e) { const c = (e && e.code) || ''; T.err = /closed|cancelled/.test(c) ? '' : /blocked/.test(c) ? '로그인 창이 막혔어요. 팝업을 허용하고 다시 눌러 주세요' : '잇지 못했어요. 인터넷을 확인하고 다시 해 주세요'; }
    T.busy = false; paint();
  }
  function off() { keep(null); halt(); T.err = ''; paint(); GC.ui.toast('더는 읽지 않아요. 직원관리 앱 기록은 그대로예요'); }

  // 로그아웃: 이 기기를 다음 사람이 써도 앞사람 출퇴근 기록이 이어지지 않게 직원관리 로그인도 같이 끊음
  async function leave() { keep(null); halt(); if (T.auth) try { await GC.cloud._C.M.U.signOut(T.auth); } catch (e) { /* 오프라인 */ } }

  // ── 화면 ──
  function body() {
    const a = accrued(), on = linked();
    if (!GC.cloud.signedIn()) return '<p class="muted" style="margin-top:0">먼저 가게콕핏에 로그인하시면 이을 수 있어요.</p>';
    return '<p class="muted" style="margin-top:0">직원관리 앱의 이번 달 출퇴근 기록을 읽어서, 급여를 적기 전에도 「만 원 팔면」 카드에 사람값을 미리 넣어 드려요.</p>' +
      '<div class="panel"><div class="item"><div class="it"><b>' + (on ? (T.err ? '다시 이어 주세요' : a ? '이번 달 ' + a.n + '명' : T.att ? '이번 달 기록이 아직 없어요' : '기록을 읽고 있어요') : '아직 잇지 않았어요') + '</b><span>오늘까지 쌓인 사람값</span></div>' + (a ? '<span class="ia">' + u.won(a.won) + '</span>' : '') + '</div></div>' +
      (T.err ? '<p class="slip-need" role="alert">' + T.err + '</p>' : '') +
      '<p class="muted small">읽기만 하고 장부에는 적지 않아요. 이번 달 인건비를 장부에 적으시면 그 금액만 써요. 주휴수당은 빠져 있어 실제 급여보다 적을 수 있어요.</p>' +
      (on && !T.err ? '<button class="btn block ghost" data-act="staff-off">그만 잇기</button>' : '<button class="btn block pri" data-act="staff-on"' + (T.busy ? ' disabled' : '') + '>' + (T.busy ? '잇는 중이에요' : '직원관리 앱과 잇기') + '</button>');
  }
  function sheet() { GC.ui.sheet('<div data-staff-link>' + body() + '</div>', { title: '출퇴근 기록으로 사람값 잇기' }); if (GC.cloud.signedIn()) init().catch(() => { /* 누를 때 다시 */ }); }

  GC.staff = { sum, payOf, accrued, linked, start, connect, off, leave, sheet };
})(window.GC);
