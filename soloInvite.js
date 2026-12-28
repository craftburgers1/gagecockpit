/* soloInvite.js — v64.42 🎟️ 코드 칸 하나로 통합(처음부터 펼침 · 예시 없음) · v64.41 🔒 코드 연속 오입력 차단(5회 → 10·20·40·60분) · v64.40 첫 로그인 7일 · 무료코드 +14일(상시) · ?code=/?promo= 자동 적용 · 평생코드 칸 · v62.37 📒 용돈기입장(pocket) 모드는 계속 무료(잠금·14일·기간 배지 제외 — 배지는 「무료」) · v62.36 🎁 첫 로그인 14일 무료(기록 없는 계정만 1번) · v62.35 🏷️ 머리글 이용권 배지(planBadge) · 💳 Play 결제 되는 앱(v3 내부 테스트)에선 잠금 꺼져도 결제 버튼 · v62.34 📤 원탭 초대(링크만으로 7일) · 💳 Play 결제 · v62.33 🎟️ 초대코드 · 🎖️ 계급 · 잠금(게이트) 화면 (2D·3D 공용, 페이지 어댑터 방식)
 * 저장: users/{uid}/membership/main = { inviteCode, freeUntil(ms), lifetimeFree, lifetime, isMaster, paidRank, staffLifetime,
 *        usedCodes[], inviteCount, creditedRefs[], refSent, refCode, presidentGranted, welcomeAt }
 *       inviteCodes/{KOK-XXXX} = { uid, at }        — 코드 주인 확인(겹치면 5~6자리)
 *       referrals/{새 사용자 uid} = { refCode, refUid, newUid, at } — 새 사용자가 자기 이름으로 1번만 만든다(남의 문서에 쓰지 않음)
 * 근태앱 이용권(staffLifetime)과 가게콕핏 9,900원 평생이용(lifetime)은 서로 다른 상품 — 절대 섞지 않는다.
 * 순수 계산(rankOf·applyCode·creditPatch …)은 화면 없이 node tools/invite-check.js 로 확인한다. */
(function (root) {
  'use strict';
  const PAYWALL_ENABLED = false; // 🔒 잠금 스위치 — Google Play 비공개 테스트 중에는 반드시 false (?testgate=1 은 스위치와 무관하게 미리보기)
  const DAY = 864e5, REF_DAYS = 7, WELCOME_DAYS = 7;
  // 공용 무료 코드 — 한 계정에 코드마다 1번. month 가 있으면 그 달(한국 시간)에만, 없으면 상시
  const FREE_CODES = [
    { code: 'COCKPIT2027', days: 14 },
    { code: 'COCKPIT2612', month: '2026-12', days: 14 }
  ];
  // 사장님 전용 코드 — 원문은 저장소에 두지 않는다. SHA-256(대문자·띄어쓰기 없앤 코드)
  const MASTER_HASH = 'e65d0ee86c22942da7b35d682ab5ca5c67cb2e88a24d3216fcca2048000a263d';
  // 평생코드 — 위와 같은 방식(원문 없음). 코드를 바꿀 때는 이 한 줄만 교체
  const FAMILY_HASH = 'd44f10b9eed26ca64bff68213309d4fe24b9b1e6d78e7eb5f12ed7311156e7ea';
  const RANKS = [['훈련병', 0], ['이병', 1], ['일병', 2], ['상병', 3], ['병장', 5], ['하사', 7], ['중사', 10], ['상사', 13], ['소위', 16], ['중위', 20],
    ['대위', 25], ['소령', 30], ['중령', 36], ['대령', 42], ['준장', 50, '⭐'], ['소장', 65, '⭐⭐'], ['중장', 80, '⭐⭐⭐'], ['대장', 100, '⭐⭐⭐⭐'], ['대통령', 150, '🏆']];
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 헷갈리는 0·O·1·I 없음
  const LINK = 'https://gagecockpit.com/app.html?ref='; // + 코드 + '&start=1' (inviteUrl) — start=1 이 없으면 2d.html 이 소개로 보내 환영 카드를 못 본다
  const inviteUrl = code => LINK + code + '&start=1';
  const SHARE_TEXT = '사장님, 제가 쓰는 가게콕핏 초대할게요! 이 링크로 들어와서 시작하면 우리 둘 다 7일 무료로 연장돼요. (설치 없이 안드로이드·아이폰 어디서나 바로 열려요)';
  const SKU = 'cockpit_lifetime_9900', PLAY_BILLING = 'https://play.google.com/billing', PLAY_STORE = 'https://play.google.com/store/apps/details?id=com.craftburgers.storecockpit';
  const REF_RE = /^KOK-[A-Z2-9]{4,6}$/, PEND = 'soloPendingRef';
  const CODE_RE = /^[A-Z0-9-]{4,24}$/, PCODE = 'soloPendingCode', PTRIED = 'soloPendingCodeTried', GUARD = 'soloCodeGuard';
  const NOPE = '앗, 맞는 코드를 찾지 못했어요 — 글자를 한 번만 더 확인해 주세요 🐾';
  const TRIES = 5, LOCK_MIN = 10, LOCK_MAX = 60; // 연속 5회 틀리면 10분, 다시 잠길 때마다 두 배(최대 60분)
  const LIFETIME_PATCH = { lifetimeFree: true, lifetime: true, paidRank: '대통령' }; // 가게콕핏 9,900원 — 근태앱(staffLifetime)은 건드리지 않는다

  // ---------- 순수 계산 ----------
  const norm = s => String(s == null ? '' : s).toUpperCase().replace(/\s+/g, '');
  // 주소의 ?code= (없으면 ?promo=) → 대문자·띄어쓰기 없앤 코드, 모양이 아니면 ''
  const urlCode = search => { const q = new URLSearchParams(search), c = norm(q.get('code') || q.get('promo')); return CODE_RE.test(c) ? c : ''; };
  const kstMonth = now => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit' }).format(new Date(now)).slice(0, 7);
  function fmtDate(ms) { const p = {}; new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date(ms)).forEach(x => { p[x.type] = x.value; }); return p.year + '년 ' + +p.month + '월 ' + +p.day + '일'; }
  const isFree = (m, now) => !!m && ((m.freeUntil || 0) > now || !!m.lifetimeFree || !!m.isMaster || !!m.lifetime);
  // v62.37: pocket(용돈기입장 모드)이면 잠그지 않음. paywall 인자는 node 시험용(기본 = 스위치 상수)
  const gateNeeded = (m, now, pocket, paywall = PAYWALL_ENABLED) => !pocket && !!paywall && !isFree(m, now);
  function rankOf(count, paidRank) {
    const n = Math.max(0, count | 0);
    let i = 0; RANKS.forEach((r, k) => { if (n >= r[1]) i = k; });
    if (paidRank) { const k = RANKS.findIndex(r => r[0] === paidRank); if (k > i) i = k; } // 9,900원 = 화면 계급만 바로 대통령(실제 inviteCount 는 그대로)
    const cur = RANKS[i], nx = RANKS[i + 1] || null;
    return { name: cur[0], stars: cur[2] || '', min: cur[1], next: nx && nx[0], left: nx ? nx[1] - n : 0, pct: nx ? Math.max(0, Math.min(100, Math.round((n - cur[1]) / (nx[1] - cur[1]) * 100))) : 100 };
  }
  function codeFromHex(hex, len) { let s = ''; for (let i = 0; i < len; i++) s += ALPHA[parseInt(hex.substr(i * 2, 2), 16) & 31]; return 'KOK-' + s; }
  const ext = (m, now, days) => Math.max((m && m.freeUntil) || 0, now) + days * DAY;
  // 코드 넣기 → { ok, msg, patch?, ref?, had? }. masterOk·familyOk = 해시가 맞았는지(비동기 계산은 부르는 쪽에서). had = 이미 받은 코드(자동 적용은 조용히 넘김)
  function applyCode(m, raw, now, masterOk, myCode, familyOk) {
    m = m || {}; const code = norm(raw);
    if (!code) return { ok: false, blank: true, msg: '코드를 먼저 적어 주세요 🐾' };
    if (masterOk) {
      if (m.isMaster) return { ok: true, had: true, msg: '이미 사장님 전용 코드가 적용돼 있어요 👑' };
      return { ok: true, msg: '사장님 전용 코드가 확인됐어요 — 평생 무료예요 👑', patch: { isMaster: true, lifetimeFree: true, staffLifetime: true } };
    }
    if (familyOk) { // 가게콕핏만 평생 — 근태앱(staffLifetime)·계급(paidRank)은 그대로. usedCodes 에도 원문 대신 이름표
      const got = m.usedCodes || [];
      if (got.indexOf('FAMILY') >= 0) return { ok: true, had: true, msg: '이미 평생 무료 코드가 적용돼 있어요 👑' };
      return { ok: true, msg: '평생 무료 코드가 확인됐어요 — 평생 무료예요 👑', patch: { lifetimeFree: true, usedCodes: got.concat('FAMILY') } };
    }
    if (REF_RE.test(code)) {
      if (code === myCode) return { ok: false, had: true, msg: '내 초대 코드는 친구에게 보내 주세요 — 친구가 넣으면 둘 다 7일씩 더 받아요 🎁' };
      if (m.refSent) return { ok: false, had: true, msg: '친구 초대 혜택은 이미 받으셨어요 — 이번엔 내 코드를 친구에게 보내 보세요' };
      return { ok: true, ref: code, msg: '친구 코드를 받았어요 — 친구와 함께 7일씩 더 드릴게요 🎁' };
    }
    const f = FREE_CODES.find(c => c.code === code);
    if (!f) return { ok: false, msg: NOPE };
    if (f.month && f.month !== kstMonth(now)) return { ok: false, msg: '이 코드는 지난달(또는 다음 달) 코드예요 — 인스타에 올라온 이번 달 코드를 넣어 주세요' };
    const used = m.usedCodes || [];
    if (used.indexOf(code) >= 0) return { ok: false, had: true, msg: '이 코드는 이미 받으셨어요 — ' + (f.month ? '다음 달 새 코드를 기다려 주세요 🐾' : '친구를 초대하면 7일씩 더 늘어나요 🐾') };
    const until = ext(m, now, f.days);
    return { ok: true, msg: fmtDate(until) + '까지 무료로 쓰실 수 있어요 🎉', patch: { freeUntil: until, staffLifetime: true, usedCodes: used.concat(code) } };
  }
  // 🔒 연속 오입력 차단 — 기록 g = { fails, until, level }. 코드 칸 전부와 ?code= 자동 적용이 한 기록을 함께 쓴다
  // shortcut: 이 기기 기록이라 저장 공간을 지우거나 소스의 해시로 따로 맞춰 보는 것은 못 막음, 막으려면 서버 확인으로
  const lockMin = level => Math.min(LOCK_MIN * 2 ** (level || 0), LOCK_MAX);
  // 남은 잠금(ms). 최대 잠금보다 멀면 기기 시계가 바뀐 것이라 잠그지 않는다(영영 잠기는 것 방지)
  const guardLeft = (g, now) => { const n = ((g && g.until) || 0) - now; return n > 0 && n <= LOCK_MAX * 6e4 ? n : 0; };
  // applyCode 결과 r 을 반영한 새 기록(null = 처음으로). 이미 받은 코드 · 빈 칸 · 아직 확인 안 된 친구 코드(ref)는 그대로
  function guardNext(g, r, now) {
    g = g || {};
    if (r.ref || r.blank || (r.had && !r.ok)) return g;
    if (r.ok) return null;
    const fails = (g.fails || 0) + 1, level = g.level || 0;
    return fails < TRIES ? { fails, until: 0, level } : { fails: 0, until: now + lockMin(level) * 6e4, level: level + 1 };
  }
  const lockText = left => left > 0 ? '입력이 너무 많아요. ' + Math.ceil(left / 6e4) + '분 뒤에 다시 시도해 주세요 🐾' : '';
  // 두 번 이하로 남으면 미리 알림
  const warnText = g => { const n = TRIES - ((g && g.fails) || 0); return n <= 2 ? ' · ' + n + '번 더 틀리면 ' + lockMin(g.level) + '분 동안 잠겨요' : ''; };
  // 초대받은 사람: 친구 링크(또는 코드)로 로그인만 마치면 1번, 7일(v62.34 — 무료 코드 조건 없앰). 이미 받음·내 코드는 막는다
  const canSendRef = (m, pending, myCode) => !!m && !m.refSent && REF_RE.test(pending || '') && pending !== myCode;
  const joinPatch = (m, code, now) => ({ refSent: true, refCode: code, freeUntil: ext(m, now, REF_DAYS) });
  // 초대한 사람: 내 코드로 들어온 referrals 중 아직 안 센 사람마다 +1명 · +7일. 나 자신·중복 제외. 대통령이 되면 평생 무료 1번
  function creditPatch(m, refs, uid, now) {
    m = m || {}; const done = (m.creditedRefs || []).slice(); let n = m.inviteCount || 0, fu = m.freeUntil || 0, add = 0;
    (refs || []).forEach(r => { if (!r || r.refCode !== m.inviteCode || !r.newUid || r.newUid === uid || done.indexOf(r.newUid) >= 0) return; done.push(r.newUid); n++; fu = Math.max(fu, now) + REF_DAYS * DAY; add++; });
    if (!add) return null;
    const p = { inviteCount: n, freeUntil: fu, creditedRefs: done };
    if (rankOf(n).name === '대통령' && !m.presidentGranted) { p.lifetimeFree = true; p.presidentGranted = true; }
    return p;
  }
  // 🏷️ 머리글 이용권 배지 — 평생 > 남은 날(한국 날짜 차이) > 만료. 24시간 미만·만료 당일은 「오늘 만료」. 로그인 전·체험판(m 없음)은 숨김
  const kstDay = ms => Math.floor((ms + 9 * 36e5) / DAY); // 한국은 서머타임이 없어 +9시간 고정
  function planBadge(m, now, pocket) {
    if (!m) return { kind: 'none', text: '' };
    if (pocket) return { kind: 'free', text: '무료' }; // v62.37 용돈기입장은 기간과 상관없이 무료
    if (m.lifetimeFree || m.isMaster || m.lifetime) return { kind: 'lifetime', text: '👑 평생 무료' };
    const fu = m.freeUntil || 0;
    if (fu <= now) return { kind: 'expired', text: '만료 · 연장' };
    const n = kstDay(fu) - kstDay(now);
    return fu - now < DAY || n < 1 ? { kind: 'today', text: '오늘 만료' } : { kind: 'days', text: n + '일 남음' };
  }
  // 🎁 v62.36 첫 로그인 선물: 멤버십 기록에 무료 기간(freeUntil)도 평생(lifetime·lifetimeFree·isMaster)도 없고 받은 적도 없을 때만 7일(v64.40 — 전에는 14일). 하나라도 있으면 null(= 그대로). m 없음(읽기 실패·비로그인)도 null
  const welcomePatch = (m, now, pocket) => pocket || !m || m.freeUntil || m.lifetime || m.lifetimeFree || m.isMaster || m.welcomeAt ? null : { freeUntil: now + WELCOME_DAYS * DAY, welcomeAt: now };
  // 💳 결제 버튼 노출 — 잠금 켬·미리보기(?testgate=1)·Play 결제가 실제로 열리는 앱(playOk) 중 하나. 일반 브라우저·playBilling 꺼진 v2 앱은 숨김
  const buyVisible = (paywall, test, playOk) => !!(paywall || test || playOk);
  async function sha256(s) { const d = await root.crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return Array.prototype.map.call(new Uint8Array(d), b => ('0' + b.toString(16)).slice(-2)).join(''); }

  const api = { PAYWALL_ENABLED, FREE_CODES, RANKS, LIFETIME_PATCH, SKU, SHARE_TEXT, inviteUrl, norm, kstMonth, fmtDate, urlCode, isFree, gateNeeded, planBadge, buyVisible, welcomePatch, rankOf, codeFromHex, applyCode, guardLeft, guardNext, lockText, warnText, canSendRef, joinPatch, creditPatch, sha256, MASTER_HASH, FAMILY_HASH };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return; // node 확인용은 여기까지

  // ---------- 화면·저장 ----------
  const TEST = /[?&]testgate=1(&|$)/.test(location.search);
  let A = { user: () => null, demo: () => true, fb: () => null, login: () => {} }, M = null, UID = '', MYCODE = '', loading = null;
  const ses = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) {} return null; };
  const st = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; };
  // ?ref=KOK-XXXX 로 들어오면 기억해 둔다(로그인·코드 입력을 마치면 친구 초대로 1번)
  try { const r = norm(new URLSearchParams(location.search).get('ref')); if (REF_RE.test(r)) st(PEND, r); } catch (e) {}
  // ?code=·?promo= 로 들어오면 기억해 둔다(가게 모드로 로그인하면 자동으로 1번). 로그인 전에는 코드 칸에 미리 채움 — 해시로 확인하는 코드(사장님·평생)는 화면에 보이지 않게 채우지 않는다
  try { const c = urlCode(location.search); if (c) st(PCODE, c); } catch (e) {}
  let PRE = '';
  const guard = () => { try { return JSON.parse(st(GUARD)) || {}; } catch (e) { return {}; } };
  const lockMsg = () => lockText(guardLeft(guard(), Date.now()));
  // 결과를 기록에 반영하고 알릴 말을 돌려준다(방금 잠겼으면 잠금 안내)
  function judge(r) { const g = guardNext(guard(), r, Date.now()); st(GUARD, g && JSON.stringify(g)); return r.ok || r.had || r.blank ? r.msg : lockMsg() || r.msg + warnText(g); }
  const secret = async raw => { const h = await sha256(norm(raw)); return { master: h === MASTER_HASH, family: h === FAMILY_HASH }; };
  (async () => { const c = st(PCODE); if (!c || !CODE_RE.test(c)) return; try { const s = await secret(c); if (!s.master && !s.family && st(PCODE) === c) { PRE = c; paint(); } } catch (e) {} })();
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const live = () => { try { const u = A.user(), F = A.fb(); return u && u.uid && !A.demo() && F ? { u, F } : null; } catch (e) { return null; } };
  const pocketNow = () => { try { return !!(A && typeof A.pocket === 'function' && A.pocket()); } catch (e) { return false; } }; // v62.37 페이지 어댑터(2D v24IsPocket · 3D POCKET)
  const mref = (F, uid) => F.doc(F.db, 'users', uid, 'membership', 'main');
  async function save(F, uid, patch) { if (UID !== uid) return; Object.assign(M, patch); await F.setDoc(mref(F, uid), patch, { merge: true }); }

  // 내 코드 = UID 해시 4자리(겹치면 5·6자리). inviteCodes 에 내 이름으로 잡아야 저장 — 규칙이 아직 없으면 화면에만 보이고 다음에 다시 시도
  async function claim(F, uid) {
    const hex = await sha256(uid);
    for (let len = 4; len <= 6; len++) {
      const code = codeFromHex(hex, len), ref = F.doc(F.db, 'inviteCodes', code);
      try { const s = await F.getDoc(ref); if (s.exists()) { if ((s.data() || {}).uid === uid) return code; continue; } await F.setDoc(ref, { uid, at: Date.now() }); return code; }
      catch (e) { console.warn('[초대] 코드 자리 잡기 실패(규칙 게시 전이면 정상)', e && e.code); return ''; }
    }
    return '';
  }
  // 결과: 'done'(지금 7일 붙음) · 'already'(예전에 받음 — 같은 링크로 또 옴) · false
  async function sendRef(F, uid) {
    const pending = st(PEND);
    if (!canSendRef(M, pending, MYCODE)) { if (M && REF_RE.test(pending || '') && (M.refSent || pending === MYCODE)) { st(PEND, null); if (M.refSent) return 'already'; } return false; }
    try {
      const mine = F.doc(F.db, 'referrals', uid), had = await F.getDoc(mine);
      if (!had.exists()) {
        const o = await F.getDoc(F.doc(F.db, 'inviteCodes', pending)), owner = o.exists() ? (o.data() || {}).uid : '';
        if (!owner || owner === uid) { st(PEND, null); return false; } // 없는 코드·내 코드
        await F.setDoc(mine, { refCode: pending, refUid: owner, newUid: uid, at: Date.now() });
      }
      await save(F, uid, joinPatch(M, (had.exists() && (had.data() || {}).refCode) || pending, Date.now())); st(PEND, null); return 'done';
    } catch (e) { console.warn('[초대] 친구 초대 기록 실패(규칙 게시 전이면 정상)', e && e.code); return false; }
  }
  // 기억해 둔 코드 자동 적용 → 알릴 말('' = 조용히). 받았거나 이미 받은 코드면 지우고, 모르는 코드면 칸에 남겨 둔 채 다시 시도하지 않는다. 저장 실패는 다음에 열 때 다시
  // 용돈기입장에서는 미룬다: 어차피 무료라 14일이 그냥 지나가고, freeUntil 이 생기면 가게 모드 첫 7일(welcomePatch)도 못 받는다
  async function autoCode(F, uid) {
    const c = st(PCODE); if (!c || !CODE_RE.test(c) || pocketNow() || st(PTRIED) === c || lockMsg()) return ''; // 잠금 중이면 확인하지 않고 다음에 열 때
    try {
      const s = await secret(c); if (UID !== uid || lockMsg()) return '';
      const r = applyCode(M, c, Date.now(), s.master, MYCODE, s.family), said = judge(r);
      if (!r.ok && !r.had) { st(PTRIED, c); return said; }
      if (r.patch) await save(F, uid, r.patch);
      if (r.ref) st(PEND, r.ref); // 바로 뒤 sendRef() 가 처리하고 알린다
      dropCode(); return r.had || r.ref ? '' : s.master || s.family ? r.msg : c + ' 코드가 적용됐어요 — ' + r.msg.replace('로 쓰실 수 있어요', '');
    } catch (e) { console.warn('[초대] 코드 자동 적용 실패(다음에 열 때 다시)', e && e.code); return ''; }
  }
  const dropCode = () => { st(PCODE, null); st(PTRIED, null); PRE = ''; };
  async function credit(F, uid) {
    if (!M.inviteCode) return;
    try {
      const sn = await F.getDocs(F.query(F.collection(F.db, 'referrals'), F.where('refUid', '==', uid))), refs = [];
      sn.forEach(d => refs.push(d.data() || {}));
      const p = creditPatch(M, refs, uid, Date.now()); if (p) await save(F, uid, p);
    } catch (e) { console.warn('[초대] 초대 인원 확인 실패(규칙 게시 전이면 정상)', e && e.code); }
  }
  // 🎁 첫 로그인 7일 — 문서를 실제로 읽은 뒤(M 있음)·온라인일 때만. 트랜잭션 안에서 다시 읽고 판단 → 여러 기기에서 동시에 열어도 1번만, 이미 값이 있으면 그대로
  async function welcome(F, uid) {
    if (!welcomePatch(M, Date.now(), pocketNow()) || navigator.onLine === false || typeof F.runTransaction !== 'function') return;
    try { const ref = mref(F, uid);
      const r = await F.runTransaction(F.db, async t => { const s = await t.get(ref), cur = s.exists() ? (s.data() || {}) : {}, w = welcomePatch(cur, Date.now(), pocketNow()); if (w) t.set(ref, w, { merge: true }); return { w, cur }; });
      if (UID !== uid) return; Object.assign(M, r.w || r.cur); if (r.w) toast('🎁 가입 선물 — 7일 무료가 시작됐어요');
    } catch (e) { console.warn('[초대] 첫 로그인 7일 지급 실패(다음 로그인 때 다시)', e && e.code); }
  }
  // 로그인 뒤(페이지가 부른다)·카드를 열 때: 멤버십 읽기 → 코드 만들기 → 초대 기록 → 게이트 판단
  function refresh() {
    const L = live();
    if (!L) { M = null; UID = ''; MYCODE = ''; paint(); return Promise.resolve(); }
    if (loading && UID === L.u.uid) return loading;
    const { u, F } = L; UID = u.uid; MYCODE = ''; let sent = false, note = '';
    loading = (async () => {
      try { const s = await F.getDoc(mref(F, u.uid)); M = s.exists() ? (s.data() || {}) : {}; }
      catch (e) { console.warn('[초대] 멤버십 읽기 실패', e && e.code); M = null; return; }
      if (UID !== u.uid) return;
      await welcome(F, u.uid); // 초대 +7일보다 먼저(친구 링크로 온 새 사장님은 7 + 7일, 무료코드까지 있으면 7 + 14 + 7일)
      if (M.inviteCode) MYCODE = M.inviteCode; else { const c = await claim(F, u.uid); if (c) { MYCODE = c; try { await save(F, u.uid, { inviteCode: c }); } catch (e) { console.warn('[초대] 코드 저장 실패', e && e.code); } } }
      note = await autoCode(F, u.uid);
      sent = await sendRef(F, u.uid); await credit(F, u.uid);
      await restorePurchase(F, u.uid); // 평생이용이어도: 처리(consume) 못 한 구매가 Play 에 남아 있으면 마저 처리
    })().finally(() => { if (!M) loading = null; paint(); refAfter(sent); if (note) toast(note); if (M && gateNeeded(M, Date.now(), pocketNow())) openGate(); }); // 읽기 실패면 다음에 다시
    return loading;
  }
  async function register(raw, out) {
    const L = live(), fail = t => { say(t, false); if (lockMsg()) paint(); }, say = (t, ok) => { if (out) { out.textContent = t; out.dataset.ok = ok ? '1' : '0'; } };
    if (lockMsg()) return say(lockMsg(), false); // 잠금 중에는 해시 계산 · 확인을 하지 않는다
    if (!L) return say('로그인한 뒤에 넣어 주세요 — 받은 혜택이 사장님 계정에 저장돼요 🐾', false);
    await refresh(); if (!M) return say('잠시 연결이 느려요 — 조금 뒤 다시 눌러 주세요', false);
    const s = await secret(raw); if (lockMsg()) return fail(lockMsg()); // 기다리는 사이(여러 번 한꺼번에) 잠겼으면 여기서 멈춤
    const r = applyCode(M, raw, Date.now(), s.master, MYCODE, s.family), said = judge(r);
    if (!r.ok) return fail(said);
    try {
      if (r.patch) await save(L.F, L.u.uid, r.patch);
      if (r.ref) st(PEND, r.ref);
      if ((await sendRef(L.F, L.u.uid)) === 'done') { r.msg += ' · 친구 초대 7일도 더했어요 🎁'; st('soloRefDone', '1'); if (r.ref) judge({ ok: true }); }
      else if (r.ref && !st(PEND)) return fail(judge({ ok: false, msg: NOPE })); // 주인 없는 친구 코드 — 성공으로 치면 횟수를 0으로 되돌리는 데 쓰일 수 있다
    } catch (e) { console.warn('[초대] 저장 실패', e && e.code); return say('저장하지 못했어요 — 인터넷 연결을 확인하고 다시 눌러 주세요', false); }
    dropCode(); say(r.msg, true); paint(); if (r.patch || r.ref) { const g = document.getElementById('kivGate'); if (g && !TEST && isFree(M, Date.now())) g.remove(); }
  }
  // 💳 가게콕핏 9,900원 평생이용 — Play 스토어 앱(TWA) 안에서만 Digital Goods API + PaymentRequest 로 Google Play 결제창.
  // 일반 브라우저·미지원 앱·취소·실패는 NO_PLAY 안내. (근태앱 이용권 staffLifetime 은 별도 상품 — 여기서 절대 세팅하지 않는다)
  const NO_PLAY = 'Play 스토어 앱에서 설치·실행하면 결제할 수 있어요 (베타 준비 중)';
  // 한 번만 물어보고 기억(soloStickers.js 와 같은 방식) — 일반 크롬에 함수가 있어도 Play 밖이면 호출이 거부돼 null
  let svcP = null, PLAY_OK = false;
  function playSvc() {
    if (!svcP) svcP = (async () => { if (!('getDigitalGoodsService' in root) || !root.PaymentRequest) return null; try { const s = (await root.getDigitalGoodsService(PLAY_BILLING)) || null; PLAY_OK = !!s; return s; } catch (e) { return null; } })();
    return svcP;
  }
  const probe = () => playSvc().then(s => { if (s) paint(); }); // 결제 되는 앱이면 열린 카드에 버튼을 다시 그림(refresh() 경로는 끝에 paint() 가 있음)
  // v64.44 Play 는 3일(시험 결제는 몇 분) 안에 「처리됨」 신호가 없으면 결제를 자동 취소·환불한다. Digital Goods API 2.0(Chrome 96+)에는 acknowledge() 가 없고
  // 서버 없이 앱이 보낼 수 있는 신호는 consume() 뿐 → 평생이용을 계정(membership)에 먼저 저장한 뒤에만 consume. 실패하면 Play 목록에 남아 다음에 앱을 열 때 다시 처리
  // shortcut: consume 한 구매는 Play 「구매 목록」에서 빠지므로 복원은 계정 기록으로 한다. 서버(Play Developer API acknowledge)를 붙이면 그쪽으로 바꾼다
  async function settle(svc, token) { if (!token || token === true || typeof svc.consume !== 'function') return false; try { await svc.consume(token); return true; } catch (e) { console.warn('[결제] 구매 처리(consume) 실패', e && (e.name || e.message)); return false; } }
  async function ownedToken(svc) { const ps = (await svc.listPurchases()) || []; const p = ps.find(x => x && x.itemId === SKU); return p ? p.purchaseToken || true : ''; }
  async function onLifetimePurchase() {
    const svc = await playSvc(); if (!svc) return toast(NO_PLAY);
    const L = live(); if (!L) return toast('로그인한 뒤에 결제해 주세요 — 평생이용이 사장님 계정에 저장돼요 🐾');
    if (M && M.lifetime) return toast('이미 평생이용 중이에요 🏆'); // consume 한 상품은 다시 살 수 있게 열리므로 두 번 결제되지 않게
    let token = '';
    try {
      const d = await svc.getDetails([SKU]); if (!d || !d.length) throw new Error('상품 없음: ' + SKU);
      const req = new PaymentRequest([{ supportedMethods: PLAY_BILLING, data: { sku: SKU } }], { total: { label: '가게콕핏 평생이용', amount: { currency: 'KRW', value: '9900' } } });
      const res = await req.show();
      token = res.details && res.details.purchaseToken;
      await res.complete('success');
      if (!token) token = await ownedToken(svc);
    } catch (e) { console.warn('[결제] Play 결제 안 됨/취소', e && (e.name || e.message)); return toast(NO_PLAY); }
    try { await save(L.F, L.u.uid, LIFETIME_PATCH); }
    catch (e) { console.warn('[결제] 평생이용 저장 실패', e && e.code); return toast('결제는 끝났어요 — 저장이 늦어져요. 앱을 다시 열면 반영돼요'); } // consume 안 함 → 다음에 열 때 restorePurchase 가 저장 후 처리
    await settle(svc, token);
    toast('결제가 끝났어요 — 평생이용 · 대통령 진급! 🏆'); paint(); const g = document.getElementById('kivGate'); if (g && !TEST) g.remove();
  }
  // 앱을 열 때: 이미 산 평생이용이 있으면 조용히 한 번 반영(복원). 실패는 콘솔 경고만
  async function restorePurchase(F, uid) {
    try { const svc = await playSvc(); if (!svc) return; const t = await ownedToken(svc); if (!t) return; if (!M || !M.lifetime) await save(F, uid, LIFETIME_PATCH); await settle(svc, t); }
    catch (e) { console.warn('[결제] 구매 복원 확인 실패', e && (e.name || e.message || e.code)); }
  }

  // v64 「구매 복원」 버튼 — Play 앱 밖이면 안내, 산 기록이 없으면 그대로 알림(성공한 척 없음)
  async function restoreLifetime() {
    const L = live(); if (!L) return toast('로그인한 뒤에 복원해 주세요');
    const svc = await playSvc(); if (!svc) return toast('Play 스토어 앱에서 열면 구매를 복원할 수 있어요');
    try { const t = await ownedToken(svc); if (!t) return toast(M && M.lifetime ? '이미 평생이용 중이에요 🏆' : '이 계정의 Google Play 구매 기록이 없어요');
      await save(L.F, L.u.uid, LIFETIME_PATCH); await settle(svc, t); paint(); toast('평생이용을 복원했어요 · 대통령 진급 🏆'); }
    catch (e) { console.warn('[결제] 구매 복원 실패', e && (e.name || e.message || e.code)); toast('복원하지 못했어요 — 잠시 뒤 다시 눌러 주세요'); }
  }

  // ---------- 그리기 ----------
  function css() {
    if (document.getElementById('kivCss')) return;
    const s = document.createElement('style'); s.id = 'kivCss';
    s.textContent = '.kiv-bg{position:fixed;inset:0;z-index:9990;background:rgba(30,28,24,.45);display:flex;align-items:flex-end;justify-content:center;padding:12px;font-family:inherit}' +
      '@media(min-width:640px){.kiv-bg{align-items:center}}' +
      '.kiv-card{position:relative;width:100%;max-width:420px;max-height:92dvh;overflow:auto;background:var(--card,#fffdf9);color:var(--ink,#1e1c18);border:1px solid var(--rule,#ddd9d1);border-radius:24px;padding:20px 18px 18px;box-shadow:0 20px 48px -20px rgba(30,28,24,.55);box-sizing:border-box}' +
      '.kiv-card h2{margin:0 0 12px;font-size:18px;font-weight:800;letter-spacing:-.02em}.kiv-x{position:absolute;top:10px;right:10px;width:44px;height:44px;border:0;border-radius:999px;background:transparent;color:var(--muted-ink,#6b665d);font-size:18px;cursor:pointer}' +
      '.kiv-rank{display:flex;align-items:center;justify-content:space-between;gap:8px;background:radial-gradient(120% 90% at 100% 0,#2f2c27 0,var(--espresso,#1e1c18) 60%);color:var(--on-dark,#f4f1ec);border-radius:18px;padding:14px 16px}' +
      '.kiv-badge{display:inline-flex;align-items:center;gap:6px;font-size:20px;font-weight:800}.kiv-badge small{font-size:13px;color:var(--brass,#b89a6a)}.kiv-cnt{font-size:13px;font-weight:700;color:var(--closing,#c9c6bf);white-space:nowrap}' +
      '.kiv-next{margin:10px 2px 6px;font-size:13px;font-weight:700;color:var(--muted-ink,#6b665d)}.kiv-bar{height:10px;border-radius:999px;background:var(--cream,#eae6df);overflow:hidden}.kiv-bar i{display:block;height:100%;background:var(--apricot,#e7a17a);border-radius:999px}' +
      '.kiv-free{margin:12px 0 0;padding:10px 12px;border-radius:14px;background:var(--butter,#f7e9d2);color:var(--brass-ink,#7d6136);font-size:14px;font-weight:800}' +
      '.kiv-sec{margin-top:14px;padding-top:14px;border-top:1px dashed var(--rule,#ddd9d1)}.kiv-sec>p{margin:0 0 8px;font-size:13px;font-weight:800;color:var(--muted-ink,#6b665d)}' +
      '.kiv-sec>.kiv-code{font-size:22px;font-weight:800;letter-spacing:.06em;margin:0 0 8px}.kiv-row{display:flex;gap:8px}.kiv-row>*{flex:1;min-width:0}' +
      '.kiv-btn{min-height:44px;border-radius:999px;border:1px solid var(--rule,#ddd9d1);background:#fff;color:var(--ink,#1e1c18);font:inherit;font-size:14px;font-weight:800;padding:0 14px;cursor:pointer}' +
      '.kiv-btn.dark{background:var(--espresso,#1e1c18);color:var(--on-dark,#f4f1ec);border-color:var(--espresso,#1e1c18)}.kiv-btn.warm{background:var(--apricot,#e7a17a);color:var(--espresso,#1e1c18);border-color:var(--apricot,#e7a17a);width:100%}' +
      '.kiv-in{min-height:44px;border-radius:14px;border:1px solid var(--rule,#ddd9d1);background:#fff;padding:0 12px;font:inherit;font-size:16px;text-transform:uppercase;box-sizing:border-box}' +
      '.kiv-msg{margin:8px 2px 0;font-size:13px;font-weight:700;min-height:1em;color:var(--muted-ink,#6b665d)}.kiv-msg[data-ok="1"]{color:#3f6b3a}.kiv-msg[data-ok="0"]{color:#9a4f2c}' +
      '.kiv-sec>p.kiv-terms{margin:0 0 10px;font-size:11.5px;font-weight:400;line-height:1.6;color:var(--muted,#8a857c);word-break:keep-all;text-align:left}' +
      '.kiv-note{margin:6px 0 0;font-size:12px;color:var(--muted,#8a857c);text-align:center}.kiv-test{margin-top:12px;width:100%;border-style:dashed}' +
      '.kiv-gate{position:fixed;inset:0;z-index:9995;background:var(--paper,#f4f1ec);display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto;box-sizing:border-box}' +
      '.kiv-gate .kiv-card{box-shadow:none;text-align:left}.kiv-gate .v57kok{width:84px;height:80px;margin:0 auto 6px;color:var(--ink,#1e1c18)}.kiv-gate h2{text-align:center}.kiv-gate .kiv-lead{margin:0 0 4px;text-align:center;font-size:14px;line-height:1.6;color:var(--muted-ink,#6b665d)}' +
      '.kiv-pre{display:block;margin:0 auto 8px;width:max-content;font-size:12px;font-weight:800;padding:4px 10px;border-radius:999px;background:var(--butter,#f7e9d2);color:var(--brass-ink,#7d6136)}' +
      '.kiv-row>.kiv-in{flex:1 1 auto;min-width:0}.kiv-row>.kiv-reg{flex:0 0 auto;min-width:76px;padding:0 16px;white-space:nowrap}' + // 좁은 화면에서도 「등록」 한 줄
      '.kiv-btn.kiv-share{min-height:52px;font-size:16px;font-weight:800}.kiv-btn.kiv-share.big{min-height:56px;font-size:17px}' +
      '.kiv-link{display:block;margin:4px auto 0;min-height:32px;border:0;background:none;color:var(--muted-ink,#6b665d);font:inherit;font-size:12px;font-weight:700;text-decoration:underline;cursor:pointer}' +
      '.kiv-sec>p.kiv-lab{font-size:16px;color:var(--ink,#1e1c18)}' +
      '.kiv-wel{text-align:center}.kiv-wel .v57kok{display:block;width:84px;height:80px;margin:0 auto 6px;color:var(--ink,#1e1c18)}.kiv-wel h2{margin-bottom:8px}.kiv-wel p.kiv-lead{margin:0 0 14px;font-size:14px;line-height:1.6;color:var(--muted-ink,#6b665d)}' +
      'a.kiv-btn{display:flex;align-items:center;justify-content:center;text-decoration:none;box-sizing:border-box}' +
      '.kiv-toast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9999;background:var(--espresso,#1e1c18);color:var(--on-dark,#f4f1ec);font-size:14px;font-weight:800;padding:12px 18px;border-radius:999px;box-shadow:0 10px 24px -12px rgba(0,0,0,.5);max-width:90vw;text-align:center}';
    document.head.appendChild(s);
  }
  function toast(t) { if (typeof A.toast === 'function') { try { return A.toast(t); } catch (e) {} } css(); const o = document.querySelector('.kiv-toast'); if (o) o.remove(); const d = document.createElement('div'); d.className = 'kiv-toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 1800); }
  async function copy(t, okMsg) {
    let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) {}
    if (!ok) { const a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); }
    toast(ok ? okMsg || '복사했어요!' : '복사가 안 됐어요 — 길게 눌러 직접 복사해 주세요');
  }
  // 📤 원탭 초대 — 공유 시트(카톡·문자) 먼저, 없거나 실패하면 문구+링크 복사. 사용자가 닫은 것(AbortError)은 조용히
  async function share() {
    const code = (M && (M.inviteCode || MYCODE)) || ''; if (!code) return toast(live() ? '코드 준비 중이에요 — 잠시 뒤 다시 눌러 주세요' : '로그인하면 내 초대 코드가 생겨요 🐾');
    const url = inviteUrl(code);
    if (navigator.share) { try { await navigator.share({ title: '가게콕핏 초대', text: SHARE_TEXT, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    copy(SHARE_TEXT + '\n' + url, '공유 문구를 복사했어요 — 카톡·문자에 붙여 넣어 주세요!');
  }
  const freeText = m => !m ? '로그인하면 무료 기간이 여기 보여요' : pocketNow() ? '📒 용돈기입장은 계속 무료예요' : (m.lifetimeFree || m.isMaster || m.lifetime) ? '🎁 평생 무료' : (m.freeUntil || 0) > Date.now() ? '🎁 ' + fmtDate(m.freeUntil) + '까지 무료' : '🎁 지금은 남은 무료 기간이 없어요 — 무료코드를 넣으면 14일이 더 붙어요';
  // v64.2 결제 버튼 앞 유의사항(약관 제12조와 같은 뜻) — 「내 계급」(js/rank.js)도 이 문구를 그대로 씀
  const LIFETIME_TERMS = '9,900원 평생 이용권은 가게콕핏 앱(장부·분석·엑셀·문자 도우미·영수증함 등) 이용권입니다. ‘평생 이용’은 서비스가 정상적으로 운영되는 기간 동안 추가 기간 제한 없이 이용하는 것을 뜻하며, 서비스 종료·운영 중단 시에는 사전 공지 등 이용약관 제3조·제13조와 관련 법령에 따릅니다. 배달앱·포스 등 외부 사이트 자동 연동은 각 플랫폼의 보안·운영 정책 변경으로 제한될 수 있습니다. 이 경우 이메일 영수증, 안드로이드 문자 도우미, 영수증 사진 공유 등 대체 자동 입력 방식으로 지원됩니다.';
  const buyHtml = () => !(M && M.lifetime) && buyVisible(PAYWALL_ENABLED, TEST, PLAY_OK) ? '<div class="kiv-sec"><p class="kiv-terms">' + LIFETIME_TERMS + '</p><button type="button" class="kiv-btn warm" data-kiv="buy">가게콕핏 9,900원 평생이용 · 대통령 진급</button><p class="kiv-note">근태앱 이용권은 별도 상품이에요</p></div>' : '';
  // 코드 칸은 하나(v64.42): 무료코드 · 평생코드 · 친구 코드 · 사장님 코드 모두 여기서. 코드 모양을 짐작하지 못하게 예시는 보여 주지 않는다
  const formHtml = () => { const lock = lockMsg(); return '<div class="kiv-sec kiv-have"><p class="kiv-lab">🎟️ 무료이용 코드 넣기</p><div class="kiv-row"><input class="kiv-in" data-kiv="in" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="코드를 입력해 주세요" aria-label="코드 입력" value="' + esc(PRE) + '"><button type="button" class="kiv-btn dark kiv-reg" data-kiv="reg">등록</button></div><p class="kiv-msg" data-kiv="msg" aria-live="polite"' + (lock ? ' data-ok="0">' + esc(lock) : '>') + '</p></div>'; };
  const shareBtn = big => '<button type="button" class="kiv-btn warm kiv-share' + (big ? ' big' : '') + '" data-kiv="share">📤 카톡·문자로 친구 초대하기' + (big ? '' : ' (7일 무료)') + '</button>';
  function cardHtml() {
    const m = M, r = rankOf(m ? m.inviteCount : 0, m && m.paidRank), code = m ? (m.inviteCode || MYCODE) : '';
    return '<h2 id="kivT">🎖️ 내 계급 &amp; 초대</h2>' +
      '<div class="kiv-rank"><span class="kiv-badge">' + esc(r.name) + (r.stars ? ' <small>' + r.stars + '</small>' : '') + '</span><span class="kiv-cnt">초대 ' + ((m && m.inviteCount) || 0) + '명</span></div>' +
      (r.next ? '<p class="kiv-next">다음 계급 「' + esc(r.next) + '」까지 ' + r.left + '명 남았어요</p><div class="kiv-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + r.pct + '"><i style="width:' + r.pct + '%"></i></div>' : '<p class="kiv-next">가장 높은 계급이에요 — 고맙습니다, 대통령님 🏆</p>') +
      '<p class="kiv-free">' + esc(freeText(m)) + '</p>' +
      '<div class="kiv-sec"><p>내 초대 코드 — 친구가 넣으면 둘 다 7일씩 더</p>' + (code ? '<p class="kiv-code">' + esc(code) + '</p>' + shareBtn() + '<button type="button" class="kiv-link" data-kiv="cc">코드만 복사</button><p class="kiv-note">친구가 링크로 들어와 시작을 마치면 둘 다 자동으로 7일 늘어나요 · 안드로이드·아이폰 모두 돼요</p>'
        : '<p class="kiv-note" style="text-align:left">' + (m ? '코드 준비 중이에요 — 잠시 뒤 다시 열어 주세요' : '로그인하면 내 초대 코드가 생기고 계급이 올라가요') + '</p>') + '</div>' +
      formHtml() + buyHtml() + (TEST ? '<button type="button" class="kiv-btn kiv-test" data-kiv="gate">차단 화면 미리보기</button>' : '');
  }
  function wire(box) {
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-kiv]'); if (!b) return; const k = b.dataset.kiv, code = (M && (M.inviteCode || MYCODE)) || '';
      if (k === 'x') close(); else if (k === 'cc' && code) copy(code); else if (k === 'share') share();
      else if (k === 'reg') { const d = b.closest('.kiv-have'); b.disabled = true; register(d.querySelector('[data-kiv="in"]').value, d.querySelector('[data-kiv="msg"]')).finally(() => { b.disabled = false; }); }
      else if (k === 'buy') onLifetimePurchase(); else if (k === 'gate') { close(); openGate(true); } else if (k === 'peek') { const g = document.getElementById('kivGate'); if (g) g.remove(); }
    });
    box.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.kiv === 'in') { e.target.closest('.kiv-have').querySelector('[data-kiv="reg"]').click(); } if (e.key === 'Escape' && box.id === 'kivCard') close(); });
  }
  function paint() {
    const c = document.querySelector('#kivCard .kiv-card'); if (c) { const old = c.querySelector('.kiv-have'), val = old && old.querySelector('[data-kiv="in"]').value, msg = old && old.querySelector('[data-kiv="msg"]'); c.innerHTML = '<button type="button" class="kiv-x" data-kiv="x" aria-label="닫기">✕</button>' + cardHtml(); if (old) { const ok = msg.dataset.ok, n = c.querySelector('[data-kiv="msg"]'); if (val && ok !== '1') c.querySelector('[data-kiv="in"]').value = val; if (msg.textContent && !lockMsg() && !/^입력이 너무 많아요/.test(msg.textContent)) { n.textContent = msg.textContent; n.dataset.ok = ok; } } }
    const wb = document.querySelector('#kivWel [data-kiv="wgo"]'); if (wb) wb.innerHTML = live() ? '7일 혜택 받기' : (window.soloSns && soloSns.google ? soloSns.google('w i') : '') + '구글로 시작하고 7일 받기';
    const sub = M ? (() => { const r = rankOf(M.inviteCount, M.paidRank); return '🎖️ ' + r.name + ' · 초대 ' + (M.inviteCount || 0) + '명'; })() : '무료 코드 · 친구 초대';
    document.querySelectorAll('[data-kiv-sub]').forEach(s => { if (s.textContent !== sub) s.textContent = sub; });
    const pb = planBadge(M, Date.now(), pocketNow()); // 코드·초대·결제·복원 뒤 모두 paint() 를 거치므로 여기서 같이 갱신
    document.querySelectorAll('[data-kiv-plan]').forEach(b => { b.textContent = pb.text; b.dataset.kind = pb.kind; b.hidden = pb.kind === 'none'; b.setAttribute('aria-label', pb.text ? '이용권: ' + pb.text + ' — 내 계급 & 초대 열기' : ''); });
    try { root.dispatchEvent(new CustomEvent('kiv:change')); } catch (e) {} // v64 새 앱 계급 띠·「내 계급」 화면이 다시 그림
  }
  function open() {
    css(); close(); const bg = document.createElement('div'); bg.id = 'kivCard'; bg.setAttribute('data-i18n-skip', ''); // 반만 번역되지 않게 한국어 그대로
    bg.className = 'kiv-bg'; bg.setAttribute('role', 'dialog'); bg.setAttribute('aria-modal', 'true'); bg.setAttribute('aria-labelledby', 'kivT');
    bg.innerHTML = '<div class="kiv-card"></div>'; bg.addEventListener('click', e => { if (e.target === bg) close(); }); wire(bg); document.body.appendChild(bg); paint();
    const x = bg.querySelector('.kiv-x'); if (x) x.focus(); refresh(); probe();
  }
  function close() { const o = document.getElementById('kivCard'); if (o) o.remove(); }
  function openGate(preview) {
    if (document.getElementById('kivGate')) return; css(); try { if (root.soloTheme && root.soloTheme.sprite) root.soloTheme.sprite(); } catch (e) {}
    const g = document.createElement('div'); g.id = 'kivGate'; g.setAttribute('data-i18n-skip', ''); g.className = 'kiv-gate'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true'); g.setAttribute('aria-labelledby', 'kivGT');
    g.innerHTML = '<div class="kiv-card">' + (preview || TEST ? '<span class="kiv-pre">미리보기 화면이에요</span>' : '') +
      (document.getElementById('kok') ? '<svg class="v57kok" aria-hidden="true"><use href="#kok"/></svg>' : '') +
      '<h2 id="kivGT">콕냥이가 문 앞에서 기다렸어요</h2><p class="kiv-lead">무료 기간이 끝났어요! 무료코드를 넣으면 14일이 더 붙고, 친구 1명만 초대해도 7일이 바로 늘어나요.</p>' +
      '<div class="kiv-sec">' + shareBtn(true) + '</div>' + formHtml() + buyHtml() + '<div class="kiv-sec"><button type="button" class="kiv-btn" data-kiv="peek" style="width:100%">구경만 하기</button></div></div>';
    wire(g); document.body.appendChild(g); const i = g.querySelector('[data-kiv="share"]'); if (i) i.focus({ preventScroll: true });
  }
  // ---------- 🎁 친구 링크(?ref=)로 들어온 사람 ----------
  function sheet(id, label, html) { // 작은 카드 하나(바깥 누르기·Esc 로 닫힘)
    css(); const o = document.getElementById(id); if (o) o.remove(); try { if (root.soloTheme && root.soloTheme.sprite) root.soloTheme.sprite(); } catch (e) {}
    const bg = document.createElement('div'); bg.id = id; bg.className = 'kiv-bg'; bg.setAttribute('data-i18n-skip', ''); bg.setAttribute('role', 'dialog'); bg.setAttribute('aria-modal', 'true'); bg.setAttribute('aria-labelledby', id + 'T');
    bg.innerHTML = '<div class="kiv-card kiv-wel">' + (document.getElementById('kok') ? '<svg class="v57kok" aria-hidden="true"><use href="#kok"/></svg>' : '') + '<h2 id="' + id + 'T">' + label + '</h2>' + html + '</div>';
    bg.addEventListener('click', e => { if (e.target === bg) bg.remove(); }); bg.addEventListener('keydown', e => { if (e.key === 'Escape') bg.remove(); });
    document.body.appendChild(bg); const f = bg.querySelector('.kiv-btn'); if (f) f.focus({ preventScroll: true }); return bg;
  }
  function openRefWelcome() {
    const bg = sheet('kivWel', '사장님 친구가 가게콕핏을 초대했어요!', '<p class="kiv-lead">무료 7일 연장 혜택을 준비해 뒀어요<br>안드로이드·아이폰에서 바로 쓸 수 있어요</p><button type="button" class="kiv-btn warm kiv-share" data-kiv="wgo"></button><button type="button" class="kiv-link" data-kiv="later">나중에</button>');
    paint();
    bg.addEventListener('click', async e => {
      if (e.target === bg) { ses('kivRefLater', '1'); return; }
      const b = e.target.closest('[data-kiv]'); if (!b) return; ses('kivRefLater', '1'); bg.remove(); // 이번 방문에는 다시 안 뜬다
      if (b.dataset.kiv !== 'wgo') return;
      const L = live(); if (!L) { try { A.login(); } catch (err) {} return; } // 로그인 창 → 로그인 뒤 refresh() 가 sendRef 를 자동으로
      await refresh(); refAfter(await sendRef(L.F, L.u.uid));
    });
  }
  function openRefDone() {
    const bg = sheet('kivDone', '🎁 7일 무료가 붙었어요!', '<p class="kiv-lead">친구에게도 7일이 함께 갔어요</p><a class="kiv-btn warm kiv-share" href="' + PLAY_STORE + '" target="_blank" rel="noopener noreferrer">Google Play에서 앱 설치하기</a><button type="button" class="kiv-link" data-kiv="ok">앱 계속 쓰기</button>');
    bg.addEventListener('click', e => { if (e.target.closest('[data-kiv="ok"]')) bg.remove(); });
  }
  function refAfter(r) {
    if (r !== 'done' && r !== 'already') return;
    st('soloRefDone', '1'); const w = document.getElementById('kivWel'); if (w) w.remove(); // 소개 화면 띠도 이제 안 보이게
    if (r === 'done') openRefDone(); else toast('이미 7일 혜택을 받으셨어요');
  }
  // 서랍 카드(2D #v30Grid · 3D 서랍 공용). 누르면 카드
  const menuCard = id => '<button type="button"' + (id ? ' id="' + id + '"' : '') + ' data-v30-go="invite" class="' + ((root.soloCal && root.soloCal.MENU && root.soloCal.MENU.BIG) || '') + '"><span class="sk-ic" aria-hidden="true">🎟️</span><span class="text-sm font-bold text-slate-900 break-keep">초대코드 / 내 계급</span><span data-kiv-sub class="text-[11px] text-slate-500 truncate w-full">무료 코드 · 친구 초대</span></button>';
  function attach(o) {
    A = Object.assign(A, o || {}); probe(); if (TEST) setTimeout(() => openGate(true), 600);
    // 친구 링크로 왔으면 환영 카드 — 로그인 확인을 잠깐 기다린다(로그인돼 있으면 refresh() 가 바로 처리)
    if (REF_RE.test(st(PEND) || '') && !ses('kivRefLater')) setTimeout(() => { if (!live() && !document.getElementById('kivDone') && !document.getElementById('kivGate') && REF_RE.test(st(PEND) || '')) openRefWelcome(); }, 1500);
  }

  Object.assign(api, { register, restoreLifetime, probe, LIFETIME_TERMS, canBuy: () => buyVisible(PAYWALL_ENABLED, TEST, PLAY_OK), test: TEST, attach, refresh, repaint: paint, open, close, openGate, menuCard, onLifetimePurchase, share, openRefWelcome, openRefDone });
  // Object.assign 은 getter 의 그 순간 값만 복사하므로(늘 null) 진짜 getter 로 — v64 새 앱 계급 띠가 읽음
  Object.defineProperties(api, { membership: { get: () => M, configurable: true }, myCode: { get: () => (M && M.inviteCode) || MYCODE, configurable: true }, preCode: { get: () => PRE, configurable: true }, lockMsg: { get: lockMsg, configurable: true } });
  root.soloInvite = api;
})(typeof window !== 'undefined' ? window : globalThis);
