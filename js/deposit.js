/* 가게콕핏 컨시어지 — 내일 예정 입금액 (v64.2)
   ① 피클이 새벽에 저장한 users/{uid}/settings/expectedDeposits (date 가 내일일 때만)
   ② 없으면 장부 매출로 자동 계산: 카드/홀 +2 · 배민 +3 · 쿠팡이츠 +4 · 요기요 +5 영업일(토·일·공휴일 빼고). 땡겨요는 월말 정산이라 뺌
   어디까지나 추정치 — 화면에 늘 그렇게 적는다 */
(function (GC) {
  const u = GC.u;
  const CH = [['card', '카드', 2], ['baemin', '배민', 3], ['coupangeats', '쿠팡이츠', 4], ['yogiyo', '요기요', 5], ['ddangyo', '땡겨요', 0], ['other', '기타', 0]];
  const ALIAS = { card: 'card', hall: 'card', toss: 'card', baemin: 'baemin', coupangeats: 'coupangeats', coupang: 'coupangeats', yogiyo: 'yogiyo', ddangyo: 'ddangyo', other: 'other' };
  const hol = (d) => (window.soloHolidays ? window.soloHolidays.name(d) : '');
  const isBiz = (d) => { const w = u.parse(d).getDay(); return w !== 0 && w !== 6 && !hol(d); };
  function addBiz(d, n) { let x = d; while (n > 0) { x = u.addDays(x, 1); if (isBiz(x)) n--; } return x; }
  function chanOf(cat) {
    const c = String(cat || '');
    if (/땡겨요/.test(c)) return '';
    if (/배민/.test(c)) return 'baemin';
    if (/쿠팡이츠/.test(c)) return 'coupangeats';
    if (/요기요/.test(c)) return 'yogiyo';
    if (/홀|매장|포장|기타|키오스크/.test(c)) return 'card';
    return '';
  }
  // 장부 매출로: 매출일 d 에서 채널 주기만큼 영업일을 더한 날이 내일인 매출을 더함 (최근 12일)
  function auto(t, ledger) {
    const tom = u.addDays(t, 1);
    if (!isBiz(tom)) return { src: 'auto', date: tom, total: 0, ch: {}, off: true, any: true };
    const from = u.addDays(t, -12); const ch = {}; let any = false;
    (ledger || []).forEach((e) => {
      if (e.type !== 'sales' || e.date < from || e.date > t) return; any = true;
      const k = chanOf(e.category); const n = k && CH.find((x) => x[0] === k)[2];
      if (n && addBiz(e.date, n) === tom) ch[k] = (ch[k] || 0) + e.amount;
    });
    return { src: 'auto', date: tom, total: Object.values(ch).reduce((a, b) => a + b, 0), ch, off: false, any };
  }
  // 피클 값: date 가 내일이 아니면 버림(오래된 값). 채널 이름은 별칭도 받음
  function fromDoc(doc, t) {
    if (!doc || doc.date !== u.addDays(t, 1)) return null;
    const ch = {}; Object.entries(doc.channels || {}).forEach(([k, v]) => { const key = ALIAS[String(k).toLowerCase()] || 'other'; const n = Math.round(+v || 0); if (n > 0) ch[key] = (ch[key] || 0) + n; });
    const sum = Object.values(ch).reduce((a, b) => a + b, 0);
    return { src: 'doc', date: doc.date, total: Math.round(+doc.total || 0) || sum, ch, off: false, any: true };
  }
  let docVal = null; let loaded = false;
  // 로그인 뒤 한 번 읽음. 없거나 오류면 조용히 자동 계산으로 (앱 열기를 막지 않음). 견본 · ?testgate=1 에서는 읽지 않음
  async function load() {
    const B = GC.bridge; const c = B && B.live && B.live();
    if (loaded || !c || /[?&]testgate=1(&|$)/.test(location.search)) return;
    loaded = true;
    try {
      const F = c.M.F; const sn = await F.getDoc(F.doc(c.db, 'users', c.user.uid, 'settings', 'expectedDeposits'));
      docVal = sn.exists() ? sn.data() : null;
      if (docVal && GC.ui.current().name === 'home') GC.ui.refresh();
    } catch (e) { docVal = null; console.warn('[입금 예정] 읽기 실패 — 장부로 계산해요', e && e.code); }
  }
  function get(t) {
    const S = GC.store.S; const useDoc = S && !S.demo && !/[?&]testgate=1(&|$)/.test(location.search);
    return (useDoc && fromDoc(docVal, t)) || auto(t, GC.store.actual(S ? S.ledger : []));
  }
  function html(t) {
    const r = get(t);
    if (r.src === 'auto' && !r.any) return ''; // 최근 매출이 하나도 없으면 띄우지 않음
    const parts = CH.filter(([k]) => r.ch[k] > 0).map(([k, n]) => n + ' ' + u.won(r.ch[k]));
    const line = r.off ? '내일은 휴무일이라 입금 예정이 없어요' : '총 ' + u.won(r.total) + (parts.length ? ' (' + parts.join(' + ') + ')' : '');
    return '<div class="dep" data-dep="' + r.src + '"><div class="dep-h"><span>내일 예정 입금액</span><small>' + u.esc(u.longDate(r.date).replace(/^\d+년 /, '')) + '</small></div>' +
      '<p class="dep-v">' + u.esc(line) + '</p>' +
      '<p class="dep-n">※ 실제 정산·공휴일 등에 따라 달라질 수 있는 추정치입니다</p>' +
      '<p class="dep-s">' + (r.src === 'doc' ? '피클이 저장한 값' : '장부 매출 기준 자동 계산') + '</p></div>';
  }
  GC.deposit = { load, get, html, auto, fromDoc, addBiz, isBiz, chanOf, set _doc(v) { docVal = v; } };
})(window.GC);
