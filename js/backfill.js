/* 가게콕핏 컨시어지 — 지난 장부 함께 채우기
   장부가 아직 얇을 때, 지난 몇 달을 한 번에 채워 드리는 인터뷰.
   재료: 포스 매출, 메일로 온 영수증, 사장님이 알려 주신 고정비, 카드 문자, 기억나는 대로.
   시험판에서는 포스·메일을 실제로 잇지 않는다. 견본 가게일 때만 견본 자료로 흉내 내고,
   내 가게로 시작하셨을 때는 "정식 버전에서 이어져요"라고 알려 드린다.
   채운 줄에는 src 표시를 남겨서, 나중에 따로 보거나 한 번에 지울 수 있게 한다. */
(function (GC) {
  'use strict';
  const u = GC.u; const ui = GC.ui; const st = GC.store; const esc = u.esc;

  const SRC = {
    pos: { n: '포스 매출', sub: '그날그날 매출을 가져와요', tag: '포스' },
    mail: { n: '메일로 온 영수증', sub: '쿠팡, 식자재 주문 영수증', tag: '메일' },
    fixed: { n: '매달 나가는 돈', sub: '월세, 인건비처럼 알려 주시면 달마다', tag: '고정비' },
    sms: { n: '카드 · 은행 문자', sub: '문자를 복사해 붙여 주시면 읽어요', tag: '문자' },
    memory: { n: '기억나는 대로', sub: '"11월 3일 냉장고 수리 45만"처럼', tag: '기억' }
  };
  const TAG = (src) => (SRC[(src || '').replace('backfill:', '')] || {}).tag || '';

  // ── 기간: 지금 장부의 가장 오래된 날 앞쪽을 채운다 (비어 있으면 어제까지) ──
  function earliest() { return st.S.ledger.reduce((m, e) => (!m || e.date < m ? e.date : m), ''); }
  function range(months) {
    const e = earliest(); const t = u.today();
    let endK, end;
    if (e && e < u.ym(t) + '-01') { endK = u.prevYm(u.ym(e)); end = endK + '-' + u.pad(u.daysIn(...endK.split('-').map(Number))); }
    else if (e) { end = u.addDays(e, -1); endK = u.ym(end); }
    else { end = u.addDays(t, -1); endK = u.ym(end); }
    let k = endK; for (let i = 1; i < months; i++) k = u.prevYm(k);
    return { start: k + '-01', end, startK: k, endK };
  }
  function eachDay(a, b, fn) { for (let d = a; d <= b; d = u.addDays(d, 1)) fn(d); }
  function monthsIn(r) { const out = []; let k = r.startK; while (k <= r.endK) { out.push(k); k = u.nextYm(k); } return out; }
  const rlabel = (r) => u.monthLabel(r.startK) + (r.startK === r.endK ? '' : ' ~ ' + u.monthLabel(r.endK));

  // ── 견본 포스: 지금 장부의 요일별 평균으로 그날 매출을 만든다 ──
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const r1k = (n) => Math.round(n / 1000) * 1000;
  function weekdayAvg() {
    const by = {}; // cat -> [7] {sum, n}
    st.S.ledger.filter((e) => e.type === 'sales').forEach((e) => {
      const w = u.parse(e.date).getDay(); const o = by[e.category] = by[e.category] || Array.from({ length: 7 }, () => ({ s: 0, n: 0 }));
      o[w].s += e.amount; o[w].n++;
    });
    return by;
  }
  function posRows(r, f) {
    const rows = []; seed = 7;
    if (st.S.demo) {
      const avg = weekdayAvg();
      eachDay(r.start, r.end, (d) => {
        const w = u.parse(d).getDay();
        Object.keys(avg).forEach((cat) => { const o = avg[cat][w]; if (!o.n) return;
          rows.push({ type: 'sales', date: d, category: cat, amount: r1k(o.s / o.n * (0.85 + rnd() * 0.3)), memo: '견본 포스에서 가져옴' }); });
      });
    } else if (f.avgDay > 0) {
      const off = (f.offDays || []).map(Number); const cat = st.S.config.sales[0];
      eachDay(r.start, r.end, (d) => { if (off.includes(u.parse(d).getDay())) return;
        rows.push({ type: 'sales', date: d, category: cat, amount: r1k(f.avgDay), memo: '하루 평균으로 어림', est: true }); });
    }
    return rows;
  }
  // ── 견본 메일 영수증 ──
  const MAIL = [['식자재', '쿠팡 로켓배송 주문', 180000, 90000], ['식자재', '노브랜드 온라인 주문', 120000, 60000], ['포장재', '포장나라 주문', 70000, 30000], ['소모품', '다이소몰 주문', 40000, 20000], ['광고비', '네이버 광고 충전', 100000, 0]];
  function mailRows(r) {
    if (!st.S.demo) return []; seed = 11;
    const c = st.S.config; const rows = [];
    monthsIn(r).forEach((k) => {
      const [y, m] = k.split('-').map(Number); const n = u.daysIn(y, m);
      MAIL.forEach(([cat, memo, base, spread], i) => {
        if (!c.variable.includes(cat)) return;
        const times = i < 2 ? 4 : 1;
        for (let t = 0; t < times; t++) {
          const day = Math.min(n, 3 + Math.floor(t * 7 + rnd() * 5) + i);
          const d = k + '-' + u.pad(day); if (d < r.start || d > r.end) continue;
          rows.push({ type: 'variable', scope: 'store', date: d, category: cat, amount: r1k(base + rnd() * spread), memo: '메일 영수증 · ' + memo });
        }
      });
    });
    return rows;
  }
  // ── 고정비 ──
  function lastAmount(cat) { const r = st.S.ledger.filter((e) => e.category === cat && e.type !== 'sales').sort((a, b) => b.date.localeCompare(a.date))[0]; return r ? r.amount : 0; }
  function lastDay(cat) { const r = st.S.ledger.filter((e) => e.category === cat && e.type !== 'sales').sort((a, b) => b.date.localeCompare(a.date))[0]; return r ? +r.date.slice(8) : 0; }
  function fixedRows(r, f) {
    const rows = []; const c = st.S.config;
    c.fixed.forEach((cat, i) => {
      const amt = +f['fx' + i] || 0; if (!amt) return;
      const day = +f['fd' + i] || lastDay(cat) || 25;
      monthsIn(r).forEach((k) => { const [y, m] = k.split('-').map(Number); const d = k + '-' + u.pad(Math.min(day, u.daysIn(y, m)));
        if (d < r.start || d > r.end) return;
        rows.push({ type: 'fixed', scope: 'store', date: d, category: cat, amount: amt, memo: '알려 주신 고정비' }); });
    });
    return rows;
  }
  // ── 카드 · 은행 문자 읽기 ──
  const CARD = /(신한|국민|KB|삼성|현대|롯데|하나|우리|BC|비씨|NH|농협|씨티|카카오|토스)\s*(카드|체크|뱅크|은행)?/;
  function splitMsgs(text) {
    return String(text || '').replace(/\r/g, '').split(/\n\s*\n|(?=\[Web발신\])|(?=\[국외발신\])/).map((s) => s.trim()).filter(Boolean);
  }
  function readSms(msg, today) {
    const t = today || u.today();
    if (/취소|거절|승인거절/.test(msg)) return { skip: '취소 문자', msg };
    const am = msg.match(/(\d{1,3}(?:,\d{3})+|\d{4,})\s*원/); if (!am) return { skip: '금액 없음', msg };
    const amount = +am[1].replace(/,/g, '');
    let date = '';
    const dm = msg.match(/(\d{1,2})[\/.-](\d{1,2})(?:\s+\d{1,2}:\d{2})?/) || msg.match(/(\d{1,2})월\s*(\d{1,2})일/);
    if (dm) { const mo = +dm[1], da = +dm[2]; if (mo >= 1 && mo <= 12 && da >= 1 && da <= 31) { let y = +t.slice(0, 4); date = y + '-' + u.pad(mo) + '-' + u.pad(da); if (date > t) date = (y - 1) + '-' + u.pad(mo) + '-' + u.pad(da); } }
    if (!date) return { skip: '날짜 없음', msg };
    const income = /입금|급여입금/.test(msg) && !/출금/.test(msg);
    // 가게 이름: 문자 끝 쪽, 숫자·시간·누적 같은 말을 뺀 마지막 덩어리
    const lines = msg.replace(/\[Web발신\]|\[국외발신\]/g, '').split(/\n/).map((s) => s.trim()).filter(Boolean);
    let shop = '';
    for (let i = lines.length - 1; i >= 0 && !shop; i--) {
      const l = lines[i].replace(/(\d{1,2}[\/.-]\d{1,2})|(\d{1,2}:\d{2})|([\d,]+\s*원)|누적|잔액|일시불|할부|\d+개월|승인|사용|출금|입금|체크|[*]+/g, ' ').replace(CARD, ' ').replace(/[가-힣]\*[가-힣]?님?/g, ' ').replace(/\s+/g, ' ').trim();
      if (l && !/^[\d\s.,:-]+$/.test(l) && l.length >= 2) shop = l.slice(0, 30);
    }
    const p = GC.quick.parse(shop + ' ' + (income ? '입금' : '결제'));
    const c = st.S.config;
    let type = income ? 'sales' : (p.type && p.type !== 'sales' ? p.type : 'variable');
    let category = income ? (c.sales.find((x) => /기타/.test(x)) || c.sales[c.sales.length - 1]) : (p.category && p.type !== 'sales' ? p.category : '');
    let scope = income ? undefined : (p.scope || 'store');
    if (!income && !category) category = '기타 지출';
    return { type, scope, date, category, amount, memo: (shop ? shop + ' · ' : '') + '문자', guess: !p.category };
  }
  // ── 기억나는 대로 ──
  function memoryRows(text) {
    const ok = []; const bad = [];
    String(text || '').split(/\n/).map((s) => s.trim()).filter(Boolean).forEach((line) => {
      const p = GC.quick.parse(line);
      if (!p.amount) return bad.push([line, '금액이 없어요']);
      if (!p.date) return bad.push([line, '날짜가 없어요']);
      const type = p.type || 'variable';
      ok.push({ type, scope: type === 'sales' ? undefined : (p.scope || 'store'), date: p.date, category: p.category || (type === 'sales' ? st.S.config.sales[0] : '기타 지출'), amount: p.amount, memo: p.memo || line.slice(0, 40) });
    });
    return { ok, bad };
  }

  // ── 겹침 빼기 ──
  function dedupe(rows) {
    const have = new Set(st.S.ledger.map((e) => e.date + '|' + e.amount + '|' + e.category));
    const haveDA = new Set(st.S.ledger.filter((e) => e.type !== 'sales').map((e) => e.date + '|' + e.amount));
    const salesDay = new Set(st.S.ledger.filter((e) => e.type === 'sales').map((e) => e.date + '|' + e.category));
    const fixedMonth = new Set(st.S.ledger.filter((e) => e.type === 'fixed').map((e) => u.ym(e.date) + '|' + e.category));
    const seen = new Set(); const out = []; let dup = 0;
    rows.forEach((r) => {
      const k = r.date + '|' + r.amount + '|' + r.category;
      const isDup = have.has(k) || seen.has(k) ||
        (r.type === 'sales' && r.src === 'backfill:pos' && salesDay.has(r.date + '|' + r.category)) ||
        (r.type === 'fixed' && fixedMonth.has(u.ym(r.date) + '|' + r.category)) ||
        (r.src === 'backfill:sms' && haveDA.has(r.date + '|' + r.amount));
      if (isDup) { dup++; return; }
      seen.add(k); out.push(r);
    });
    return { rows: out, dup };
  }
  function collect(f) {
    const r = range(+f.months || 3); const src = f.src || [];
    let rows = [];
    const tagAll = (list, s) => list.map((x) => Object.assign(x, { src: 'backfill:' + s }));
    if (src.includes('pos')) rows = rows.concat(tagAll(posRows(r, f), 'pos'));
    if (src.includes('mail')) rows = rows.concat(tagAll(mailRows(r), 'mail'));
    if (src.includes('fixed')) rows = rows.concat(tagAll(fixedRows(r, f), 'fixed'));
    if (src.includes('sms')) rows = rows.concat(tagAll(splitMsgs(f.sms).map((m) => readSms(m)).filter((x) => !x.skip), 'sms'));
    if (src.includes('memory')) rows = rows.concat(tagAll(memoryRows(f.mem).ok, 'memory'));
    return Object.assign(dedupe(rows), { range: r });
  }
  function sum(rows) { const s = { sales: 0, exp: 0, n: rows.length, by: {} }; rows.forEach((x) => { if (x.type === 'sales') s.sales += x.amount; else s.exp += x.amount; s.by[x.src] = (s.by[x.src] || 0) + 1; }); return s; }

  // ── 인터뷰 ──
  function start() {
    seed = 7;
    const c = st.S.config; const demo = st.S.demo;
    const e = earliest(); const count = st.S.ledger.length;
    const f = { months: '3', src: demo ? ['pos', 'mail', 'fixed'] : ['fixed', 'memory'], sms: '', mem: '', avgDay: 0, offDays: [] };
    c.fixed.forEach((cat, i) => { f['fx' + i] = lastAmount(cat); f['fd' + i] = lastDay(cat) || ''; });
    const preview = (rows, max) => '<div class="bf-list">' + rows.slice(0, max || 6).map((x) => '<div class="r"><span>' + esc(u.dateLabel(x.date)) + ' · ' + esc(x.category) + (x.guess ? ' <em>짐작</em>' : '') + '<small>' + esc(x.memo || '') + '</small></span><b class="' + (x.type === 'sales' ? 'gain' : '') + '">' + u.won(x.amount) + '</b></div>').join('') +
      (rows.length > (max || 6) ? '<p class="muted small" style="margin:8px 0 0">그 밖에 ' + (rows.length - (max || 6)) + '건</p>' : '') + '</div>';
    const steps = [
      { name: '지난 장부', q: count < 40 ? '아직 장부가 가벼워요.<br>지난 내역도 함께 채워 볼까요?' : '지난 내역도 채워 두면<br>지난해와 견줄 수 있어요.',
        lead: '하나씩 다 적지 않으셔도 돼요. 포스 매출, 메일 영수증, 알려 주시는 고정비로 제가 어림해서 채우고, 빠진 지출은 문자나 기억으로 보태 주시면 합쳐 드려요.',
        body: () => '<div class="receipt"><div class="r"><span>지금 적힌 장부</span><b>' + u.comma(count) + '건</b></div>' +
          (e ? '<div class="r"><span>가장 오래된 날</span><b>' + esc(u.longDate(e)) + '</b></div>' : '') + '</div>' +
          '<p class="muted small" style="margin-top:16px">채운 내역에는 따로 표시를 해 두어서, 마음에 안 드시면 한 번에 지울 수 있어요.</p>',
        next: () => '네, 채워 볼게요' },
      { name: '기간', q: '얼마나 거슬러 올라갈까요?', auto: true,
        lead: e && e < u.ym(u.today()) + '-01' ? '지금 장부가 시작되는 ' + u.monthLabel(u.ym(e)) + ' 앞쪽을 채워요.' : '',
        body: (f) => '<div class="pills col">' + ['1', '3', '6'].map((n) => { const r = range(+n); return ui.pill('months', n, n === '1' ? '한 달' : n + '달', f.months, rlabel(r)); }).join('') + '</div>' },
      { name: '재료', q: '무엇으로 채울까요?', lead: '여러 개 고르셔도 돼요.',
        body: (f) => '<div class="pills col">' + Object.keys(SRC).map((k) => {
          const off = !demo && (k === 'pos' || k === 'mail');
          return '<button type="button" class="pill big" data-multi="src" data-val="' + k + '" aria-pressed="' + f.src.includes(k) + '"><span>' + esc(SRC[k].n) + '</span><small>' + esc(off ? (k === 'pos' ? '포스 기록은 피클 자동 입력이 채워요. 여기서는 하루 평균으로 어림해요' : '메일 영수증은 피클 자동 입력이 채워요') : SRC[k].sub) + '</small></button>'; }).join('') + '</div>' +
          (demo ? '<p class="muted small" style="margin-top:12px">견본 가게라서 포스와 메일은 견본 자료로 보여 드려요.</p>' : ''),
        check: (f) => (f.src || []).length ? '' : '하나 이상 골라 주세요.' },
      { name: '포스 매출', when: (f) => f.src.includes('pos'),
        q: () => demo ? '포스에서 매출을 찾았어요.' : '그때 하루 매출이<br>대략 얼마였어요?',
        lead: () => demo ? '' : '정확하지 않아도 괜찮아요. 쉬는 요일은 빼고, 날마다 같은 금액으로 어림해 둘게요.',
        body: (f) => {
          if (demo) { const r = range(+f.months); const rows = posRows(r, f); seed = 7; const s = sum(rows); return '<p class="iv-lead" style="margin-top:0">' + esc(rlabel(r)) + ', ' + u.comma(new Set(rows.map((x) => x.date)).size) + '일치 매출이에요.</p><div class="figure">' + esc(u.man(s.sales)) + '</div>' + preview(rows, 4); }
          return ui.amountPad(f, 'avgDay') + '<div class="sec-label">쉬는 요일</div><div class="pills">' + u.WD.map((w, i) => ui.multi('offDays', String(i), w, f.offDays)).join('') + '</div>';
        },
        check: (f) => demo || f.avgDay > 0 ? '' : '하루 매출을 눌러 주세요.' },
      { name: '메일 영수증', when: (f) => f.src.includes('mail') && demo,
        q: '메일에서 영수증을 찾았어요.', lead: '쿠팡, 식자재, 포장재 주문 메일이에요.',
        body: (f) => { const rows = mailRows(range(+f.months)); seed = 7; return '<div class="figure">' + rows.length + '<small style="font-size:1rem;color:var(--sub)"> 건 · ' + esc(u.man(sum(rows).exp)) + '</small></div>' + preview(rows, 5); } },
      { name: '고정비', when: (f) => f.src.includes('fixed'),
        q: '매달 나가는 돈을<br>알려 주세요.', lead: '아는 것만 적으시면 돼요. 비워 두신 건 빼고 채워요.',
        body: (f) => '<div class="fx">' + c.fixed.map((cat, i) => '<div class="fx-r"><b>' + esc(cat) + '</b><input class="iv-in" inputmode="numeric" data-num data-k="fx' + i + '" placeholder="얼마" value="' + (f['fx' + i] ? u.comma(f['fx' + i]) : '') + '">' +
          '<span class="fx-d"><input class="iv-in" inputmode="numeric" data-k="fd' + i + '" maxlength="2" placeholder="25" value="' + esc(f['fd' + i] || '') + '">일</span></div>').join('') + '</div>' +
          '<p class="muted small" style="margin-top:12px">오른쪽 칸은 매달 나가는 날이에요.</p>',
        check: (f) => c.fixed.some((x, i) => +f['fx' + i] > 0) ? '' : '하나 이상 적어 주세요.' },
      { name: '카드 문자', when: (f) => f.src.includes('sms'), skip: true, skipKeys: ['sms'],
        q: '카드나 은행 문자를<br>붙여 주세요.', lead: '문자를 길게 눌러 복사하신 뒤 여기에 붙이시면 돼요. 여러 개를 한꺼번에 붙이셔도 나눠서 읽어요.',
        body: (f) => '<textarea class="iv-in" data-k="sms" rows="6" placeholder="[Web발신]&#10;신한카드 승인 홍*동&#10;45,000원 일시불&#10;11/03 14:22 이마트 세종점">' + esc(f.sms) + '</textarea><div id="bfSms"></div>',
        live: (el, f) => { const box = el.querySelector('#bfSms'); if (!box) return; const msgs = splitMsgs(f.sms); if (!msgs.length) { box.innerHTML = ''; return; }
          const rs = msgs.map((m) => readSms(m)); const ok = rs.filter((x) => !x.skip); const bad = rs.filter((x) => x.skip);
          box.innerHTML = '<div class="sec-label">읽은 문자 ' + ok.length + '건' + (bad.length ? ' · 뺀 문자 ' + bad.length + '건' : '') + '</div>' + (ok.length ? preview(ok, 5) : '') +
            (bad.length ? '<p class="muted small">' + bad.slice(0, 3).map((x) => esc(x.skip)).join(', ') + ' 때문에 뺐어요.</p>' : '') +
            (ok.some((x) => x.guess) ? '<p class="muted small">"짐작"이 붙은 건 항목을 제가 짐작했어요. 적은 뒤 장부 내역에서 고치실 수 있어요.</p>' : ''); } },
      { name: '기억나는 대로', when: (f) => f.src.includes('memory'), skip: true, skipKeys: ['mem'],
        q: '기억나시는 지출을<br>한 줄씩 말씀해 주세요.', lead: '날짜와 금액만 있으면 돼요. 한 줄에 하나씩이요.',
        body: (f) => '<textarea class="iv-in" data-k="mem" rows="6" placeholder="11월 3일 냉장고 수리 45만&#10;10월 20일 간판 교체 120만&#10;11월 15일 직원 회식 23만 원">' + esc(f.mem) + '</textarea><div id="bfMem"></div>',
        live: (el, f) => { const box = el.querySelector('#bfMem'); if (!box) return; const m = memoryRows(f.mem); if (!m.ok.length && !m.bad.length) { box.innerHTML = ''; return; }
          box.innerHTML = (m.ok.length ? '<div class="sec-label">알아들은 것 ' + m.ok.length + '건</div>' + preview(m.ok, 5) : '') +
            (m.bad.length ? '<p class="muted small">' + m.bad.slice(0, 3).map(([l, why]) => '"' + esc(l.slice(0, 20)) + '" ' + why).join('<br>') + '</p>' : ''); } },
      { name: '확인', q: '이렇게 채울게요.', next: () => '장부에 채우기',
        body: (f) => { const res = collect(f); seed = 7; const s = sum(res.rows);
          return '<div class="receipt"><div class="r"><span>기간</span><b>' + esc(rlabel(res.range)) + '</b></div>' +
            Object.keys(SRC).filter((k) => s.by['backfill:' + k]).map((k) => '<div class="r"><span>' + esc(SRC[k].n) + '</span><b>' + s.by['backfill:' + k] + '건</b></div>').join('') +
            (s.sales ? '<div class="r"><span>매출</span><b class="gain">' + u.won(s.sales) + '</b></div>' : '') +
            (s.exp ? '<div class="r"><span>지출</span><b>' + u.won(s.exp) + '</b></div>' : '') +
            '<div class="r total"><span>모두</span><b>' + u.comma(s.n) + '건</b></div></div>' +
            (res.dup ? '<p class="muted small" style="margin-top:12px;text-align:center">이미 적혀 있는 것과 겹치는 ' + res.dup + '건은 뺐어요.</p>' : '') +
            (!s.n ? '<p class="muted" style="margin-top:12px;text-align:center">채울 내역이 없어요. 뒤로 가서 재료를 더 골라 주세요.</p>' : ''); },
        check: (f) => { const n = collect(f).rows.length; seed = 7; return n ? '' : '채울 내역이 없어요.'; } }
    ];
    ui.ask({ name: '지난 장부 채우기', form: f, steps, keep: ['months', 'src'], finish: (f) => {
      seed = 7; const res = collect(f); const c2 = st.S.config; if ((f.offDays || []).length) c2.offDays = f.offDays.map(Number);
      if (res.rows.some((x) => x.category === '기타 지출') && !c2.variable.includes('기타 지출')) { c2.variable.push('기타 지출'); }
      const batch = 'bf' + Date.now();
      res.rows.forEach((x) => st.add(Object.assign(x, { batch })));
      st.S.seen.backfillDone = (st.S.seen.backfillDone || 0) + 1; st.save();
      done(res, batch);
    } });
  }
  function done(res, batch) {
    const s = sum(res.rows);
    const el = ui.sheet('<div class="done"><div class="seal">' + ui.ic('check') + '</div>' +
      '<h2 class="iv-q" style="font-size:1.4rem">' + u.reveal('지난 장부를 채웠어요.') + '</h2>' +
      '<p class="muted fade" style="--d:.4s">' + esc(rlabel(res.range)) + ' · ' + u.comma(s.n) + '건<br>이제 그때와 지금을 견줘 볼 수 있어요.</p></div>' +
      '<div class="fade" style="--d:.6s;display:grid;gap:12px;margin-top:20px">' +
      '<button class="btn pri block" data-d="brief">' + esc(u.monthLabel(res.range.endK)) + ' 현황 보기</button>' +
      '<div class="row2"><button class="btn ghost" data-d="undo">방금 채운 것 지우기</button><button class="btn ghost" data-d="home">처음으로</button></div></div>');
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-d]'); if (!b) return; ui.closeSheet(el);
      const d = b.dataset.d;
      if (d === 'brief') ui.go('brief', { per: res.range.endK, i: 0 });
      if (d === 'undo') { const n = removeBatch(batch); ui.toast(n + '건을 지웠어요.'); }
      if (d === 'home' || d === 'undo') { if (ui.current() && ui.current().name !== 'home') ui.home(); else ui.refresh(); }
    });
  }
  function removeBatch(batch) {
    const before = st.S.ledger.length;
    st.S.ledger = st.S.ledger.filter((e) => batch ? e.batch !== batch : !(e.src || '').startsWith('backfill:'));
    st.save(); return before - st.S.ledger.length;
  }
  function filledCount() { return st.S.ledger.filter((e) => (e.src || '').startsWith('backfill:')).length; }
  // 첫 화면에서 권할지: 장부가 석 달이 안 되고, 아직 채운 적이 없을 때
  function worthAsking() {
    if (st.S.seen.backfillDone) return false;
    const e = earliest(); if (!e) return st.S.setup;
    const t = u.today(); return e > u.addDays(t, -100);
  }

  GC.backfill = { start, removeBatch, filledCount, worthAsking, TAG, _readSms: readSms, _splitMsgs: splitMsgs, _memoryRows: memoryRows, _range: range };
})(window.GC);
