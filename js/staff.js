/* 가게콕핏 컨시어지 — 근로계약서 기준 예상 인건비 (v64.33, 가게 모드)
   직원관리 앱(다른 Firebase 프로젝트)에 사장님이 한 번 더 로그인하면 직원 · 근로계약서 · 급여명세서를 읽기만 해서, 급여를 적기 전에도 「만 원 팔면」 카드에 그 달 인건비를 미리 넣는다.
   - 기본은 근로계약서 기준 월 예상 급여(중간에 들어오거나 그만둔 달은 다닌 날수만큼). 그 달 급여명세서를 보냈으면 그 직원은 명세서의 총지급액으로 바꾼다(더하지 않음).
   - 장부에는 한 줄도 쓰지 않는다. 2D · 3D 장부 숫자는 그대로.
   - 그 달 인건비를 손(또는 피클)으로 한 건이라도 적으셨으면 그 금액만 쓴다(이중 계산 금지) → js/slip.js
   - 로그인 칸 이름(solo3dStaffAuth)이 3D 화면과 같아서 한쪽에서 이으면 다른 쪽도 이어진다.
   - 기기에는 달마다 합계(원)와 사람 수만 남긴다. 직원 이름 · 시급 · 계약 내용은 남기지 않는다. */
(function (GC) {
  'use strict';
  const u = GC.u; const KEY = 'gcc.staffLink', APP = 'solo3dStaffAuth';
  const T = { auth: null, db: null, user: null, staffs: null, terms: null, slips: null, stop: [], err: '', busy: false };
  const uid = () => { const w = GC.cloud && GC.cloud.who(); return w && w.uid; };
  // 이 가계부 계정으로 이은 것만 씀(다른 계정으로 들어오면 없는 셈)
  function saved() { try { const x = JSON.parse(localStorage.getItem(KEY)); return x && uid() && x.uid === uid() ? x : null; } catch (e) { return null; } }
  function keep(x) { try { if (x) localStorage.setItem(KEY, JSON.stringify(x)); else localStorage.removeItem(KEY); } catch (e) { /* 저장이 막힌 브라우저 */ } }
  const linked = () => !!saved();

  // ── 셈(직원관리 앱과 같은 식) ──
  const num = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
  const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || '');
  const kstDay = (v) => { const d = new Date(v || NaN); return isNaN(d) ? '' : new Date(+d + 324e5).toISOString().slice(0, 10); };
  const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
  function daysOf(c) {
    if (Array.isArray(c.scheduleDays) && c.scheduleDays.length) return c.scheduleDays.length;
    const t = String(c.workDays || '').replace(/\s/g, ''), r = t.match(/([월화수목금토일])[~\-〜]([월화수목금토일])/);
    return r ? (DAYS.indexOf(r[2]) - DAYS.indexOf(r[1]) + 7) % 7 + 1 : DAYS.filter((d) => t.includes(d)).length;
  }
  // 주 소정근로시간 = 근무요일 수 × 1일 소정근로시간(직원관리 앱 getContractWeeklyHoursFromContract). 모르면 0
  function weekHours(c) {
    let h = num(c.dailyHours) || 0;
    if (!(h > 0)) { const m = (v) => { const x = String(v || '').match(/^(\d{1,2}):(\d{2})$/); return x ? +x[1] * 60 + +x[2] : NaN; }; let n = m(c.endTime) - m(c.startTime); if (n < 0) n += 1440; h = n > 0 ? Math.max(0, n - (num(c.breakMinutes) || 0)) / 60 : 0; }
    return daysOf(c) * h;
  }
  const PAY = ['monthlyBasePay', 'monthlyMealAllowance', 'monthlyTransportAllowance', 'monthlyPositionAllowance', 'monthlyFixedOvertimePay'];
  const startOf = (c) => [c.startDate, c.contractDate].find(isDay) || '';
  // k 달에 다닌 날수(양끝 포함)
  function daysWorked(s, c, mine, k, last) {
    // 근무조건 변경 계약서의 시작일은 입사일이 아니라 바뀐 날이라, 그때는 가장 이른 계약의 시작일로 봄
    const from = (c.isAmendment === true ? mine.map(startOf).filter(Boolean).sort()[0] : startOf(c)) || kstDay(s.createdAt);
    const gone = s.status === 'resigned' || s.resignedAt ? (isDay(s.resignedAt) ? s.resignedAt : kstDay(s.resignedAtISO) || '0000') : '';
    const to = [k + '-' + u.pad(last), gone, isDay(c.endDate) ? c.endDate : ''].filter(Boolean).sort()[0], a = from > k + '-01' ? from : k + '-01';
    return a.slice(0, 7) === k && to >= a ? +to.slice(8) - +a.slice(8) + 1 : 0;
  }
  function expected(s, terms, k) {
    const mine = terms.filter((c) => String(c.staffId) === s.id).sort((a, b) => String(b.createdAt || b.contractDate || '').localeCompare(String(a.createdAt || a.contractDate || '')));
    const c = mine.find((x) => x.isStaffSigned === true) || mine[0] || {}, last = u.daysIn(+k.slice(0, 4), +k.slice(5, 7)), d = daysWorked(s, c, mine, k, last);
    if (c.wageType === 'monthly') return Math.round(PAY.reduce((a, x) => a + (num(c[x]) || 0), 0) * d / last);
    const w = weekHours(c) || weekHours({ scheduleDays: s.scheduleDays, workDays: s.workDays, startTime: s.workStartTime, endTime: s.workEndTime }), wage = num(c.wage) || num(s.wage) || 0;
    const holi = w >= 15 ? Math.floor(Math.min(w, 40) / 40 * 8 * wage) : 0; // 주휴수당: 주 15시간부터
    return Math.round((w * wage + holi) * d / 7);
  }
  const sentAt = (p) => (p.sentAt && p.sentAt.toMillis ? p.sentAt.toMillis() : +new Date(p.sentAt || 0) || 0);
  // k(YYYY-MM) 달의 인건비 { won, n }: 그 달 명세서를 보낸 직원은 명세서 총지급액, 나머지는 계약서 예상
  function sum(staffs, terms, slips, k) {
    let won = 0, n = 0;
    staffs.forEach((s) => {
      const p = slips.filter((x) => String(x.staffId) === s.id && String(x.periodStart || '').slice(0, 7) === k).sort((a, b) => sentAt(b) - sentAt(a))[0], y = (p && p.payload) || {};
      const v = [num(y.totalPay), num(y.grossPay)].find((x) => x !== null), pay = v !== undefined ? v : expected(s, terms, k);
      if (pay > 0) { won += pay; n++; }
    });
    return { won, n };
  }
  // 그 달(기본 이번 달) 예상 인건비 { won, n } — 이어 둔 적 없거나 셈해 둔 달이 아니면 null
  function accrued(k) { const x = saved(), a = x && x.m && x.m[k || u.ym(u.today())]; return a && a.won > 0 ? a : null; }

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
  function halt() { T.stop.forEach((f) => { try { f(); } catch (e) { /* 이미 멈춤 */ } }); Object.assign(T, { user: null, staffs: null, terms: null, slips: null, stop: [] }); }
  function listen(x) {
    if (T.user === x.uid) return;
    halt(); T.user = x.uid; T.err = '';
    const F = GC.cloud._C.M.F, col = (n) => F.collection(T.db, 'users', x.uid, n), rows = (s) => s.docs.map((d) => Object.assign({}, d.data(), { id: d.id }));
    const fail = () => { halt(); T.err = '직원 기록을 읽지 못했어요. 직원관리 앱에 쓰는 계정이 맞는지 봐 주세요'; paint(); };
    // 인터넷이 끊겨 빈 목록이 온 것은 무시(셈해 둔 합계를 0으로 덮지 않게)
    const on = (n, k, bad) => F.onSnapshot(col(n), (s) => { if (s.metadata && s.metadata.fromCache && !s.docs.length) return; T[k] = rows(s); tally(); }, bad);
    const skip = (k) => () => { T[k] = T[k] || []; tally(); }; // 계약서 · 명세서를 못 읽어도 읽은 것만으로 셈
    T.stop = [on('staffs', 'staffs', fail), on('contracts', 'terms', skip('terms')), on('payslips', 'slips', skip('slips'))];
  }
  function tally() {
    if (!T.staffs || !T.terms || !T.slips || !linked()) return;
    const k = u.ym(u.today()), m = {}, was = saved();
    [k, u.prevYm(k)].forEach((x) => { m[x] = sum(T.staffs, T.terms, T.slips, x); });
    keep({ uid: uid(), m });
    if (JSON.stringify(was.m) !== JSON.stringify(m)) paint();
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

  // 로그아웃: 이 기기를 다음 사람이 써도 앞사람 직원 기록이 이어지지 않게 직원관리 로그인도 같이 끊음
  async function leave() { keep(null); halt(); if (T.auth) try { await GC.cloud._C.M.U.signOut(T.auth); } catch (e) { /* 오프라인 */ } }

  // ── 화면 ──
  function body() {
    const on = linked(), k = u.ym(u.today()), got = [k, u.prevYm(k)].map((x) => [x, accrued(x)]).filter((x) => x[1]);
    if (!GC.cloud.signedIn()) return '<p class="muted" style="margin-top:0">먼저 가게콕핏에 로그인하시면 이을 수 있어요.</p>';
    return '<p class="muted" style="margin-top:0">직원관리 앱의 근로계약서를 읽어서, 급여를 적기 전에도 「만 원 팔면」 카드에 한 달 예상 인건비를 미리 넣어 드려요.</p>' +
      '<div class="panel">' + (on && !T.err && got.length ? got.map(([x, a]) => '<div class="item"><div class="it"><b>' + (x === k ? '이번 달 ' : '지난달 ') + a.n + '명</b><span>근로계약서 기준 예상 인건비</span></div><span class="ia">' + u.won(a.won) + '</span></div>').join('') :
        '<div class="item"><div class="it"><b>' + (on ? (T.err ? '다시 이어 주세요' : T.staffs && T.terms && T.slips ? '셈할 직원이 아직 없어요' : '기록을 읽고 있어요') : '아직 잇지 않았어요') + '</b><span>근로계약서 기준 예상 인건비</span></div></div>') + '</div>' +
      (T.err ? '<p class="slip-need" role="alert">' + T.err + '</p>' : '') +
      '<p class="muted small">계약서의 시급 · 근무시간 · 월급으로 어림한 한 달 금액이에요. 주휴수당은 주 15시간 이상일 때만 들어가요. 중간에 들어오거나 그만둔 달은 다닌 날수만큼만 셈하고, 그만둔 다음 달부터는 빠져요.</p>' +
      '<p class="muted small">급여명세서를 보내시면 그 직원은 명세서 금액으로 바뀌어요. 그 달 인건비를 장부에 적으시면 그 금액만 써요. 읽기만 하고 장부에는 적지 않아요.</p>' +
      (on && !T.err ? '<button class="btn block ghost" data-act="staff-off">그만 잇기</button>' : '<button class="btn block pri" data-act="staff-on"' + (T.busy ? ' disabled' : '') + '>' + (T.busy ? '잇는 중이에요' : '직원관리 앱과 잇기') + '</button>');
  }
  function sheet() { GC.ui.sheet('<div data-staff-link>' + body() + '</div>', { title: '근로계약서로 인건비 미리 넣기' }); if (GC.cloud.signedIn()) init().catch(() => { /* 누를 때 다시 */ }); }

  GC.staff = { sum, accrued, linked, start, connect, off, leave, sheet };
})(window.GC);
