/* 가게콕핏 컨시어지 — 만 원 팔면 얼마 남나 (v64.28, 가게 모드 홈)
   한 달 매출을 만 원짜리 한 장으로 보고, 나간 돈을 묶음별로 10원 단위로 잘라 보여 준다. 남은 조각이 남는 돈.
   장부가 충분히 쌓이기 전에는 숫자를 하나도 보여 주지 않는다(잘못된 이익률이 더 해롭다). 충분하다고 보는 기준:
     ① 첫 기록일부터 오늘까지 30일 이상
     ② 최근 석 달 안에 「완결된 한 달」이 있음 = 지난 달이고, 첫 기록이 그 달 7일 전이고, 매출 적힌 날 15일 이상, 가게 지출 3건 이상
        (매출 0인 달은 매출 적힌 날이 없어 저절로 빠짐)
     ③ 보여 줄 달: 이번 달에 매출 적힌 날 10일 이상 · 지출 3건 이상이면 이번 달, 아니면 완결된 지난달. 둘 다 아니면 안 보여 줌
     ④ v64.52 홈에서 지난 달을 고르면(sel) 그 달이 ②의 완결된 한 달일 때만 그 달로 */
(function (GC) {
  'use strict';
  const u = GC.u; const st = GC.store; const { esc } = u;
  const MIN_DAYS = 30, FULL_DAYS = 15, NOW_DAYS = 10, MIN_OUT = 3;
  const NEED = '아직 데이터가 부족해요 — 한 달 이상 매출·지출이 쌓여야 정확한 계산이 가능해요';
  const NOTE = '※ 고정비(월세·관리비), 인건비, 배달앱 수수료·광고비, 세금 등이 빠졌거나 월중 진행 중인 경우 실제 남는 돈과 다를 수 있어요.';
  // 묶음 = 지출 분석의 대분류(bench.groupOf)를 다섯으로 모은 것
  const PARTS = [['food', '재료', ['식자재·소모품']], ['people', '사람', ['인건비']], ['fee', '배달·광고', ['배달·광고']], ['keep', '가게 유지', ['임대·관리·공과', '수수료·세금']], ['etc', '그 밖', ['기타']]];
  const partOf = (cat) => { const g = GC.bench.groupOf(cat); return PARTS.find((p) => p[2].includes(g))[0]; };

  // sales · 묶음별 금액 → 만 원 한 장. 조각은 10원 단위, 남은 돈 = 10000 − 합계 (모자라면 음수)
  function cut(sales, groups) {
    if (!(sales > 0)) return null;
    const parts = PARTS.map(([k, n]) => ({ k, n, sum: groups[k] || 0, won: Math.round((groups[k] || 0) / sales * 1000) * 10 })).filter((p) => p.won > 0);
    return { parts, left: 10000 - parts.reduce((a, p) => a + p.won, 0) };
  }

  const storeRows = () => st.actual(st.S.ledger).filter((e) => e.type === 'sales' || e.scope !== 'personal');
  function monthOf(rows, k) {
    const m = { k, sales: 0, out: 0, outN: 0, days: new Set(), groups: {}, cats: {} };
    rows.forEach((e) => {
      if (u.ym(e.date) !== k) return;
      if (e.type === 'sales') { if (e.amount > 0) { m.sales += e.amount; m.days.add(e.date); } return; }
      const p = partOf(e.category); m.out += e.amount; m.outN++; m.groups[p] = (m.groups[p] || 0) + e.amount;
      (m.cats[p] = m.cats[p] || {})[e.category] = (m.cats[p][e.category] || 0) + e.amount;
    });
    return m;
  }
  // v64.33 급여를 적기 전이면 그 달(이번 달 · 지난달) 근로계약서 기준 예상 인건비를 미리 넣음. 인건비가 한 건이라도 적혀 있으면 그 금액만(이중 계산 금지)
  const CLOCK = '근로계약서 기준 예상 인건비';
  function clock(m) {
    m.hand = !!m.cats.people; const a = !m.hand && !st.S.demo && GC.staff && GC.staff.accrued(m.k); if (!a) return m;
    m.clock = a.won; m.out += a.won; m.groups.people = a.won; m.cats.people = { [CLOCK]: a.won }; return m;
  }
  // 보여 줄 달의 셈. 기준에 못 미치면 null. sel = 홈에서 고른 달(없거나 이번 달이면 ③)
  function pick(t, sel) {
    t = t || u.today();
    const rows = storeRows(); if (!rows.length) return null;
    const first = rows.reduce((a, e) => (e.date < a ? e.date : a), t);
    if (first > u.addDays(t, -MIN_DAYS)) return null;
    const full = (k) => { if (first > k + '-07') return null; const m = monthOf(rows, k); return m.days.size >= FULL_DAYS && m.outN >= MIN_OUT ? m : null; };
    if (sel && sel < u.ym(t)) { const m = full(sel); return m && clock(m); }
    const k = u.ym(t), p1 = u.prevYm(k), p2 = u.prevYm(p1), last = full(p1);
    if (!last && !full(p2) && !full(u.prevYm(p2))) return null;
    const now = monthOf(rows, k);
    return now.days.size >= NOW_DAYS && now.outN >= MIN_OUT ? clock(now) : last && clock(last);
  }
  const ready = (t, sel) => !!pick(t, sel);

  function title(s) { return s.left >= 0 ? '만 원 팔면 <b>' + u.won(s.left) + '</b> 남아요' : '만 원 팔 때마다 <b class="down">' + u.won(-s.left) + '</b> 모자라요'; }
  function html(t, sel) {
    const m = pick(t, sel);
    if (!m) return '<div class="slip-box" data-ready="0"><p class="slip-need">' + NEED + '</p></div>';
    const s = cut(m.sales, m.groups); const loss = s.left < 0;
    const all = s.parts.reduce((a, p) => a + p.won, 0) + Math.max(0, s.left);
    const piece = (cls, n, won) => '<span class="cut ' + cls + '" style="flex-grow:' + won + '">' + (won / all > .165 ? '<i>' + n + '</i><b>' + u.comma(won) + '</b>' : '') + '</span>';
    const now = m.k === u.ym(t);
    return '<div class="slip-box" data-ready="1" data-k="' + m.k + '"><div class="slip-h"><h3>' + title(s) + '</h3><span>' + (now ? '이번 달 오늘까지' : sel && sel < u.ym(t) ? u.monthFull(m.k) + ' 기준' : '지난달 기준') + ' · 이익률 ' + u.pct(m.sales - m.out, m.sales) + '%</span></div>' +
      '<div class="slip" role="img" aria-label="' + esc(s.parts.map((p) => p.n + ' ' + u.won(p.won)).join(', ') + ', ' + (loss ? '모자란 돈 ' : '남은 돈 ') + u.won(Math.abs(s.left))) + '">' +
      s.parts.map((p) => piece('c-' + p.k, p.n, p.won)).join('') + (s.left > 0 ? piece('keep-me', '남은 돈', s.left) : '') + '</div>' +
      '<div class="slip-key">' + s.parts.map((p) => '<button data-act="slip" data-g="' + p.k + '"><i class="c-' + p.k + '"></i><span>' + p.n + '</span><b>' + u.won(p.won) + '</b></button>').join('') + '</div>' +
      (m.clock ? '<button class="slip-c" data-act="staff">' + CLOCK + ' <b>' + u.man(m.clock) + '</b>을 ' + (now ? '한 달치로 ' : '') + '미리 넣었어요. 예상 지출은 ' + u.man(m.out) + '이에요</button>' :
        now && !m.hand && !st.S.demo && GC.staff && !GC.staff.linked() ? '<button class="slip-c" data-act="staff">이번 달 인건비가 아직 없어요. <b>직원관리 앱과 잇기</b></button>' : '') +
      '<p class="slip-n">' + NOTE + '</p></div>';
  }
  // 묶음을 누르면 무엇이 들어 있는지
  function open(g, sel) {
    const m = pick(null, sel); if (!m) return;
    const n = PARTS.find((p) => p[0] === g)[1];
    const list = Object.entries(m.cats[g] || {}).sort((a, b) => b[1] - a[1]);
    GC.ui.sheet('<p class="muted" style="margin-top:0">' + esc(u.monthLabel(m.k)) + ' 매출 ' + u.man(m.sales) + ' 가운데 ' + u.man(m.groups[g] || 0) + '이에요.</p><div class="panel">' +
      list.map(([c, v]) => '<button class="item" data-act="' + (c === CLOCK ? 'staff' : 'go-list-q') + '" data-q="' + esc(c) + '" data-k="' + m.k + '"><div class="it"><b>' + esc(c) + '</b><span>만 원에 ' + u.won(Math.round(v / m.sales * 1000) * 10) + '꼴</span></div><span class="ia">' + u.won(v) + '</span></button>').join('') + '</div>' +
      '<p class="muted small">' + NOTE + '</p>', { title: '만 원에서 ' + n + '에 나간 돈' });
  }

  GC.slip = { PARTS, NEED, NOTE, CLOCK, partOf, cut, pick, ready, html, open };
})(window.GC);
