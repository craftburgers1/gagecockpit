/* 가게콕핏 컨시어지 — 자동 연결
   포스 · 배달앱 · 메일: 피클이 매일 아침 읽어서 피클 브라우저의 가게콕핏(?by=pickle) 「피클 입력 창」에 넣어요.
     로그인해 두면 같은 계정 장부라서 사장님 휴대폰에도 바로 들어와요 (js/cloud.js).
   카드 문자: 휴대폰에서 바로 (js/sms.js).
   들어온 것은 다시 묻지 않고, 첫 화면에서 "어제 매출 ○원, 지출 ○원이 자동으로 등록됐어요"라고만 알려 드려요.
   한 번에 들어온 묶음은 통째로 되돌릴 수 있어요. 자세한 것은 docs/AUTO.md */
(function (GC) {
  'use strict';
  const u = GC.u; const ui = GC.ui; const st = GC.store; const { esc } = u;
  const ic = ui.ic;
  const S = () => st.S;
  const cfg = () => st.S.config;
  const pocket = () => cfg() && cfg().mode === 'pocket';
  const SRC = { pickle: '피클', claude: 'Claude 예약작업', paste: '붙여 넣기', share: '공유', demo: '피클', sms: '카드 문자' };
  const HEAD = '가게콕핏 자동입력';

  function A() {
    const s = S();
    if (!s.auto) s.auto = { last: '', batches: [] };
    if (!s.auto.key) s.auto.key = newKey();
    if (!s.auto.store) s.auto.store = newKey().slice(3, 7) + newKey().slice(8, 10);
    if (!s.auto.batches) s.auto.batches = [];
    return s.auto;
  }
  function newKey() {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let k = '';
    const rnd = (n) => { try { const a = new Uint32Array(n); crypto.getRandomValues(a); return [...a]; } catch (e) { return Array.from({ length: n }, () => Math.floor(Math.random() * 4294967295)); } };
    rnd(8).forEach((x, i) => { k += abc[x % abc.length] + (i === 3 ? '-' : ''); });
    return 'GK-' + k;
  }

  // ── 받은 내용 읽기 ──
  // 한 줄에 하나: 날짜 | 매출·지출·고정비·개인 | 항목 | 금액 | 메모
  // JSON도 받아요: {"key":"GK-…","rows":[{"date","type","category","amount","memo"}]}
  const TYPE = { 매출: ['sales'], 들어온돈: ['sales'], 수입: ['sales'], 지출: ['variable', 'store'], 변동비: ['variable', 'store'], 고정비: ['fixed', 'store'], 개인: ['variable', 'personal'], 개인지출: ['variable', 'personal'] };
  function normDate(s) {
    s = String(s || '').trim(); const t = u.today();
    let m = s.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})$/);
    if (m) return m[1] + '-' + u.pad(+m[2]) + '-' + u.pad(+m[3]);
    m = s.match(/^(\d{1,2})[-./](\d{1,2})$/) || s.match(/^(\d{1,2})월\s*(\d{1,2})일$/);
    if (m) { let d = t.slice(0, 4) + '-' + u.pad(+m[1]) + '-' + u.pad(+m[2]); if (d > t) d = (+t.slice(0, 4) - 1) + d.slice(4); return d; }
    if (s === '어제') return u.addDays(t, -1);
    if (s === '오늘') return t;
    return '';
  }
  function fitCat(type, scope, cat) {
    const c = cfg(); cat = String(cat || '').trim();
    const list = type === 'sales' ? c.sales : type === 'fixed' ? c.fixed : scope === 'personal' ? (c.personal || c.variable) : c.variable;
    if (list.includes(cat)) return { cat, known: true };
    const near = list.find((x) => x.replace(/\s/g, '') === cat.replace(/\s/g, '') || (cat.length >= 2 && (x.indexOf(cat) >= 0 || cat.indexOf(x.replace(/ 매출$/, '')) === 0)));
    if (near) return { cat: near, known: true };
    return { cat: cat || (type === 'sales' ? '기타 매출' : '기타 지출'), known: false };
  }
  function parse(text) {
    const out = { key: '', rows: [], bad: [] };
    const raw = String(text || '').trim(); if (!raw) return out;
    if (raw[0] === '{') {
      try { const j = JSON.parse(raw); out.key = String(j.key || ''); (j.rows || []).forEach((r, i) => row([r.date, r.type, r.category, r.amount, r.memo], 'JSON ' + (i + 1) + '번째')); }
      catch (e) { out.bad.push(['', '형식을 읽지 못했어요']); }
      return out;
    }
    raw.split(/\r?\n/).forEach((line) => {
      const l = line.trim(); if (!l || l.replace(/\s/g, '') === HEAD.replace(/\s/g, '')) return;
      const km = l.match(/^열쇠\s*[:：]\s*(\S+)/); if (km) { out.key = km[1]; return; }
      const parts = l.split(/\s*[|\t]\s*/); if (parts.length < 4) { if (/\d/.test(l)) out.bad.push([l, '칸이 모자라요']); return; }
      row(parts, l);
    });
    return out;
    function row(p, line) {
      const date = normDate(p[0]); const tk = String(p[1] || '').replace(/\s/g, ''); const ty = TYPE[tk] || (/sales|income/i.test(tk) ? ['sales'] : /fixed/i.test(tk) ? ['fixed', 'store'] : /personal/i.test(tk) ? ['variable', 'personal'] : /variable|expense/i.test(tk) ? ['variable', 'store'] : null);
      const amount = Math.round(+String(p[3] == null ? '' : p[3]).replace(/[^\d.]/g, '') || 0);
      if (!date) return out.bad.push([line, '날짜를 모르겠어요']);
      if (date > u.today()) return out.bad.push([line, '앞으로의 날짜예요']);
      if (!ty) return out.bad.push([line, '매출인지 지출인지 모르겠어요']);
      if (!amount || amount > 1e9) return out.bad.push([line, '금액을 모르겠어요']);
      const f = fitCat(ty[0], ty[1], p[2]);
      out.rows.push({ date, type: ty[0], scope: ty[1], category: f.cat, known: f.known, amount, memo: String(p[4] || '').trim().slice(0, 200) });
    }
  }

  // ── 누가 넣었는지 ──
  // 피클 브라우저는 주소 끝에 ?by=pickle 을 붙여 열어요. 그 창에서 넣은 줄은 by:'pickle' (지금 앱과 같음)
  const BY = { pickle: 'pickle', paste: 'pickle', share: 'pickle', demo: 'pickle', claude: 'auto', sms: 'sms' };
  const AUTO = { pickle: 1, auto: 1, sms: 1 };
  const isAuto = (e) => !!AUTO[e.by];
  let byPickle = false;
  try { if (/[?&]by=pickle\b/.test(location.search)) sessionStorage.setItem('gcc.by', 'pickle'); byPickle = sessionStorage.getItem('gcc.by') === 'pickle'; } catch (e) { byPickle = /[?&]by=pickle\b/.test(location.search); }
  GC.byWho = () => (byPickle ? 'pickle' : 'owner');

  // ── 장부에 넣기 (다시 묻지 않음) ──
  function ingest(rows, source, at) {
    const c = cfg();
    const id = 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    let n = 0, sales = 0, out = 0, dup = 0;
    const by = BY[source] || 'auto'; const t0 = at || Date.now();
    rows.forEach((r) => {
      if (!(r.extra && r.extra.smsKey) && S().ledger.some((x) => x.date === r.date && x.type === r.type && x.category === r.category && x.amount === r.amount && (x.memo || '') === (r.memo || ''))) { dup++; return; }
      if (!r.known && r.category !== '미분류') { const g = r.type === 'sales' ? 'sales' : r.type === 'fixed' ? 'fixed' : r.scope === 'personal' ? 'personal' : 'variable'; if (c[g] && !c[g].includes(r.category)) c[g].push(r.category); }
      const row = { type: r.type, scope: r.scope, date: r.date, category: r.category, amount: r.amount, memo: r.memo, by, src: 'auto:' + source, batch: id, createdAt: t0 };
      Object.assign(row, r.extra || {});
      st.add(row);
      n++; if (r.type === 'sales') sales += r.amount; else out += r.amount;
    });
    st.save();
    return { id, n, dup, sales, out };
  }
  // 들어온 묶음은 장부 줄에서 바로 셈 (어느 기기에서 들어왔든 똑같이 보이게)
  function batches() {
    const m = new Map();
    S().ledger.forEach((e) => {
      if (!e.batch || !isAuto(e)) return;
      let b = m.get(e.batch);
      if (!b) { b = { id: e.batch, at: e.createdAt || 0, source: String(e.src || '').replace(/^auto:/, '') || (e.by === 'sms' ? 'sms' : 'pickle'), n: 0, sales: 0, out: 0, from: e.date, to: e.date }; m.set(e.batch, b); }
      b.n++; if (e.type === 'sales') b.sales += e.amount; else b.out += e.amount;
      if (e.date < b.from) b.from = e.date; if (e.date > b.to) b.to = e.date;
      if ((e.createdAt || 0) > b.at) b.at = e.createdAt;
    });
    return [...m.values()].sort((a, b) => b.at - a.at);
  }
  function undo(id) {
    const rows = S().ledger.filter((e) => e.batch === id);
    S().ledger = S().ledger.filter((e) => e.batch !== id);
    st.save(); return rows;
  }
  function redo(id, rows) { rows.forEach((r) => S().ledger.push(r)); st.save(); }

  // ── 견본 가게: 매일 아침 7시쯤 피클이 어제 것을 보낸 것처럼 ──
  const CARD = [['베스트코 세종점', '식자재', 'store', 260000, 220000], ['노브랜드 세종점', '식자재', 'store', 60000, 90000], ['코스트코 세종점', '식자재', 'store', 180000, 160000],
    ['다이소 세종도담점', '소모품', 'store', 12000, 26000], ['쿠팡 메일 영수증', '포장재', 'store', 70000, 50000], ['스타벅스 도담', '외식', 'personal', 6000, 9000]];
  function seeded(d) { let s = +d.replace(/\D/g, '') % 2147483647; return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; }
  const r1k = (n) => Math.round(n / 1000) * 1000;
  function demoDay(d) {
    const c = cfg(); const rnd = seeded(d); const we = [0, 5, 6].includes(u.parse(d).getDay()); const rows = [];
    if (pocket()) return rows;
    const hall = c.sales.find((x) => /홀/.test(x)) || c.sales[0];
    rows.push({ date: d, type: 'sales', category: hall, amount: r1k(we ? 560000 + rnd() * 160000 : 380000 + rnd() * 260000), memo: c.pos || '포스', known: true });
    (c.apps || []).forEach((app, i) => { const cat = c.sales.find((x) => x.indexOf(app) === 0); if (cat) rows.push({ date: d, type: 'sales', category: cat, amount: r1k((i ? (we ? 160000 : 70000) : (we ? 250000 : 120000)) + rnd() * (i ? 100000 : 150000)), memo: app + ' 정산', known: true }); });
    rows.push({ date: d, type: 'variable', scope: 'store', category: fitCat('variable', 'store', '식자재').cat, known: true, amount: r1k(40000 + rnd() * 90000), memo: '쿠팡 메일 영수증' });
    return rows;
  }
  // 견본 카드 문자: 문자 도우미가 받아 둔 것처럼
  function demoSms(d) {
    const rnd = seeded(d + 'sms'); const k = 1 + (rnd() < .5 ? 1 : 0); const out = [];
    const [, mo, da] = d.split('-');
    for (let j = 0; j < k; j++) {
      const p = CARD[Math.floor(rnd() * CARD.length)]; const amt = r1k(p[3] + rnd() * p[4]); const hh = 9 + Math.floor(rnd() * 11); const mm = Math.floor(rnd() * 60);
      const card = p[2] === 'personal' ? '현대카드 M 승인\n홍*동\n' : '신한카드(1234)승인 홍*동\n';
      out.push('[Web발신]\n' + card + u.comma(amt) + '원 일시불\n' + mo + '/' + da + ' ' + u.pad(hh) + ':' + u.pad(mm) + '\n' + p[0] + '\n누적1,234,000원');
    }
    return out;
  }
  function morning() { const d = new Date(); d.setHours(7, 2, 0, 0); return Math.min(d.getTime(), Date.now()); }
  function sync() {
    if (!S().setup || !cfg() || !S().demo) return null;
    const a = A(); const y = u.addDays(u.today(), -1);
    let from = a.last ? u.addDays(a.last, 1) : y;
    if (from < u.addDays(y, -13)) from = u.addDays(y, -13);
    if (from > y) return null;
    let rows = []; let sms = [];
    for (let d = from; d <= y; d = u.addDays(d, 1)) { rows = rows.concat(demoDay(d)); if (!pocket()) sms = sms.concat(demoSms(d)); }
    a.last = y;
    const c = cfg(); c.cards = c.cards || { '현대 ': 'personal', '현대': 'personal' };
    const r = ingest(rows, 'demo', morning());
    if (sms.length && GC.sms) GC.sms.ingest(sms, 'sms');
    return r;
  }
  // 견본을 처음 열 때: 어제 줄은 비워 두고 아침에 자동으로 들어온 것으로
  function primeDemo() {
    const y = u.addDays(u.today(), -1);
    S().ledger = S().ledger.filter((e) => !(e.date === y && e.type !== 'fixed'));
    S().auto = null; A().last = u.addDays(y, -1);
    st.save(); sync();
  }

  // ── 첫 화면 보고 ──
  function report() {
    const y = u.addDays(u.today(), -1); const t = u.today();
    const rows = S().ledger.filter((e) => isAuto(e) && e.date === y);
    const todaySms = S().ledger.filter((e) => e.by === 'sms' && e.date === t);
    if (!rows.length && !todaySms.length) return null;
    const sales = rows.filter((e) => e.type === 'sales'); const outAll = rows.filter((e) => e.type !== 'sales');
    const own = outAll.filter((e) => e.scope === 'personal'); const out = outAll.filter((e) => e.scope !== 'personal');
    const sms = out.filter((e) => e.by === 'sms');
    const at = rows.reduce((m, e) => Math.max(m, e.createdAt || 0), 0);
    const where = [...new Set(sales.map((e) => e.memo || e.category))].slice(0, 4);
    const mail = out.filter((e) => e.by !== 'sms');
    if (mail.length) where.push('메일 영수증 ' + mail.length + '건');
    if (sms.length) where.push('카드 문자 ' + sms.length + '건');
    if (own.length) where.push('개인 카드 ' + own.length + '건은 개인 지출로');
    const unk = rows.concat(todaySms).filter((e) => e.category === '미분류').length;
    const bs = batches().filter((x) => x.to >= y && x.from <= y); const b = bs.find((x) => x.source !== 'sms') || bs[0];
    return { date: y, sales: sales.reduce((s, e) => s + e.amount, 0), out: out.reduce((s, e) => s + e.amount, 0), n: rows.length, where, batch: b, at, source: b ? SRC[b.source] : '',
      today: todaySms.length, todaySum: todaySms.reduce((s, e) => s + e.amount, 0), unk };
  }
  function whenAt(ms) { const w = when(ms); return w === '방금' ? '방금' : w + '에'; }
  function when(ms) {
    if (!ms) return '';
    if (Date.now() - ms < 10 * 60000 && Date.now() >= ms) return '방금';
    const d = new Date(ms); const today = u.ymd(d) === u.today();
    const h = d.getHours(); const m = d.getMinutes();
    const ap = h < 6 ? '새벽' : h < 12 ? '오전' : h < 18 ? '오후' : '저녁'; const hh = h % 12 || 12;
    return (today ? '오늘 ' : u.dateLabel(u.ymd(d)) + ' ') + ap + ' ' + hh + '시' + (m ? ' ' + m + '분' : '');
  }
  function reportHtml() {
    const r = report();
    const inbox = byPickle ? pickleInboxHtml() : '';
    if (!r) {
      if (pocket() || batches().length || S().seen.pickleAt) return inbox;
      return inbox + '<section class="autorep off fade" style="--d:.4s"><div class="ar-i">' + ic('spark') + '</div><div><p>매일 아침 매출과 지출이 <b>저절로 들어오게</b> 할 수 있어요. 카드 문자도 바로 들어와요.</p><button class="btn sm soft" data-act="go" data-to="inlet">연결하기</button></div></section>';
    }
    const head = r.n ? '어제 매출 <b>' + esc(u.man(r.sales)) + '</b>' + (r.out ? ', 지출 <b>' + esc(u.man(r.out)) + '</b>' : '') + '이 자동으로 등록됐어요.' : '';
    const todayL = r.today ? '오늘 카드 문자 <b>' + r.today + '건, ' + esc(u.man(r.todaySum)) + '</b>도 지출로 들어왔어요.' : '';
    return inbox + '<section class="autorep fade" style="--d:.4s"><div class="eyebrow">' + ic('check') + ' 자동으로 등록됐어요' + (r.at ? ' · ' + esc(when(r.at)) : '') + '</div>' +
      (head ? '<p class="ar-say">' + head + '</p>' : '') + (todayL ? '<p class="ar-say' + (head ? ' sm' : '') + '">' + todayL + '</p>' : '') +
      (r.where.length ? '<p class="ar-where">' + esc(r.where.join(' · ')) + '</p>' : '') +
      (r.unk ? '<p class="ar-where">항목을 모르는 ' + r.unk + '건은 \'미분류\'로 두었어요. 눌러서 고르시면 다음부터는 알아서 넣어요.</p>' : '') +
      '<button class="ar-more" data-act="auto-view">들어온 내역 보기 ' + ic('chev') + '</button></section>';
  }
  function view() {
    const r = report(); if (!r) { ui.go('inlet'); return; }
    const t = u.today();
    const rows = S().ledger.filter((e) => isAuto(e) && (e.date === r.date || (e.by === 'sms' && e.date === t)))
      .sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : 0) || (a.type === 'sales' ? 0 : 1) - (b.type === 'sales' ? 0 : 1) || b.amount - a.amount);
    const tag = (e) => e.by === 'sms' ? '<span class="tag au">문자</span>' : '<span class="tag ai">피클</span>';
    const el = ui.sheet('<p class="cf-msg serif" style="font-size:1.25rem;font-weight:300">' + u.reveal('자동으로 들어온 내역이에요.') + '</p>' +
      '<div class="panel">' + rows.map((e) => '<button class="item" data-act="detail" data-id="' + esc(e.id) + '"><div class="it"><b>' + esc(e.category) + ' ' + tag(e) + (e.scope === 'personal' ? ' <span class="tag p">개인</span>' : '') + '</b><span>' + esc((e.date === t ? '오늘 ' : '어제 ') + (e.time ? e.time + ' ' : '') + (e.memo || '')) + '</span></div><span class="ia' + (e.type === 'sales' ? ' in' : '') + '">' + esc(u.won(e.amount)) + '</span></button>').join('') + '</div>' +
      '<p class="muted small">틀린 줄은 눌러서 고치시면 돼요. 같은 가게는 다음부터 고치신 항목으로 들어가요.</p>' +
      '<div style="display:grid;gap:10px;margin-top:12px"><button class="btn pri block" data-d="ok">확인했어요</button>' +
      (r.batch ? '<button class="btn ghost block" data-d="undo">' + (r.batch.source === 'sms' ? '이번에 들어온 카드 문자 되돌리기' : '피클이 넣은 것 모두 되돌리기') + '</button>' : '') + '</div>');
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-d],[data-act="detail"]'); if (!b) return; ui.closeSheet(el);
      if (b.dataset.d === 'undo') undoAsk(r.batch.id);
    });
  }
  function undoAsk(id) {
    const b = batches().find((x) => x.id === id); if (!b) return;
    ui.confirmBox(b.n + '건을 장부에서 뺄까요? 바로 다시 넣을 수도 있어요.', '되돌리기', '그대로 두기', () => {
      const rows = undo(id); ui.refresh();
      ui.toast(rows.length + '건을 되돌렸어요', { label: '다시 넣기', run: () => { redo(id, rows); ui.refresh(); } });
    });
  }

  // ── 피클에게 보낼 지시문 ──
  const appUrl = () => (window.GC_CONFIG && window.GC_CONFIG.appUrl) || location.href.split(/[?#]/)[0];
  function prompt() {
    const c = cfg(); const y = u.addDays(u.today(), -1);
    const cloud = GC.cloud && GC.cloud.on();
    const hall = c.sales.find((x) => /홀/.test(x)) || c.sales[0];
    const url = appUrl() + '?by=pickle';
    const L = [];
    L.push('너는 내 가게 전담 비서야. 내 가계부 앱 「가게콕핏」에 매일 매출과 지출을 대신 적어 줘.');
    L.push('나한테 다시 묻지 말고, 다 넣은 다음 결과만 한 줄로 알려 주면 돼.');
    L.push('');
    L.push('[내 가게]');
    L.push('- 가게 이름: ' + c.name + ' (' + (c.industryName || '가게') + ')');
    if (!pocket()) {
      L.push('- 계산하는 포스: ' + (c.pos || '모름 (처음에 한 번 물어봐 줘)'));
      L.push('- 배달앱: ' + ((c.apps || []).length ? c.apps.join(', ') : '안 씀'));
    }
    L.push('- 가게콕핏 주소: ' + url);
    L.push('');
    L.push('[처음 한 번만]');
    L.push('1. 가게콕핏 주소를 피클 브라우저로 열어 줘.' + (cloud ? ' 구글 로그인은 내가 직접 할게.' : ''));
    if (!pocket()) {
      L.push('2. ' + (c.pos || '포스') + '에 사장님용 웹 대시보드가 있는지 먼저 확인하고 같이 찾아 줘. 로그인은 내가 직접 할게. 메뉴는 짐작하지 말고 눈으로 확인하고, 배달 매출 · 카드 정산까지 한 번에 보이면 포스 한 곳에서 다 처리해.');
      if ((c.apps || []).length) L.push('3. ' + c.apps.join(', ') + ' 사장님 사이트도 차례로 열어 줘. 로그인은 내가 직접 할게.');
    }
    L.push((pocket() ? '2' : (c.apps || []).length ? '4' : '3') + '. 내 메일함(지메일, 네이버 메일 등 내가 쓰는 곳)에서 결제 · 주문 · 영수증 메일을 읽을 수 있게 해 줘.');
    L.push('- 하나 연결할 때마다 어제 금액을 읽어서 "이 금액 맞나요?" 하고 한 번만 물어봐. 그다음부터는 묻지 마.');
    const alt = (pocket() ? [] : ['배달앱 개별 연결']).concat(['이메일 정산서 · 주문 메일(쿠팡 · 네이버페이)', '안드로이드 문자 · 알림 도우미', (pocket() ? '' : '마감표 · ') + '영수증 사진 1장 공유(' + url + ')']);
    L.push('- ' + (pocket() ? '' : '포스에서 안 보이거나 ') + '사이트 로그인이 막히면 계속 시도하지 말고 ' + alt.map((x, i) => '①②③④'[i] + ' ' + x).join(' ') + ' 순으로 나한테 가장 편한 길을 골라 줘.');
    L.push('');
    L.push('[매일 아침 7시]');
    L.push('1. 어제 하루치를 읽어.');
    if (!pocket()) {
      L.push('   - 포스: 일별 매출에서 어제 총매출 → "' + hall + '"');
      (c.apps || []).forEach((app) => { const cat = c.sales.find((x) => x.indexOf(app) === 0); if (cat) L.push('   - ' + app + ': 매출 · 정산 화면에서 어제 주문금액 → "' + cat + '"'); });
    }
    L.push('   - 메일: 어제 온 결제 · 주문 · 영수증 메일 → 지출. 쿠팡 · 네이버 같은 쇼핑몰은 사이트를 열지 말고 메일로만 봐.');
    L.push('   - 카드 승인 문자는 가게콕핏이 휴대폰에서 직접 받으니까 넣지 마.');
    if (cloud) {
      L.push('2. 가게콕핏 주소를 열면 첫 화면에 「피클 입력 창」이 있어. 거기에 아래 형식으로 붙여 넣고 「장부에 넣기」를 눌러.');
      L.push('3. "○건 넣었어요"가 뜨면 끝이야. 이미 있는 줄은 앱이 알아서 빼.');
    } else {
      L.push('2. 아래 형식으로 정리해서 나한테 보내 줘. 내가 그 메시지를 길게 눌러 가게콕핏으로 공유할게.');
    }
    L.push('');
    L.push('[형식] 첫 줄은 꼭 이 말로 시작하고, 한 줄에 하나씩.');
    L.push(HEAD);
    if (!pocket()) L.push(y + ' | 매출 | ' + hall + ' | 1284000 | ' + (c.pos || '포스'));
    L.push(y + ' | 지출 | ' + (c.variable[0] || '식자재') + ' | 87400 | 메일 영수증의 가게 이름');
    L.push('(종류는 매출, 지출, 고정비, 개인 중 하나. 금액은 숫자만. 항목 이름은 아래 목록 그대로.)');
    L.push('');
    L.push('[항목 이름]');
    L.push('- 매출: ' + c.sales.join(', '));
    L.push('- 지출: ' + c.variable.join(', '));
    L.push('- 고정비: ' + c.fixed.join(', '));
    if (!pocket() && (c.personal || []).length) L.push('- 개인: ' + c.personal.join(', '));
    L.push('');
    L.push('[다 넣고 나한테 보낼 말] 한 줄만: "어제 매출 1,284,000원, 지출 87,400원 넣었어요."');
    L.push('');
    L.push('[꼭 지킬 것]');
    L.push('- 비밀번호 · 인증번호는 채팅으로 받지 마. 로그인은 내가 화면에서 직접 해.');
    L.push('- 화면이나 메일에서 읽은 숫자만 써. 짐작한 숫자는 넣지 마. 0원이거나 평소의 3배가 넘으면 넣기 전에 물어봐.');
    L.push('- 못 읽은 곳은 빼고 "못 읽은 곳: ○○ (로그인이 풀렸어요)"처럼 알려 줘.');
    L.push('- 쿠팡 · 네이버페이 같은 주문 메일은 취소 메일이 오지 않는 한 묻지 말고 넣어. 취소 메일이 오면 그 줄을 지워.');
    L.push('- 날짜 · 항목 · 금액 · 주문번호(건수)가 완전히 같은 중복 건은 묻지 말고 1건만 남겨.');
    if (!pocket()) {
      L.push('- 입금 예정액 같은 예상치는 꼭 "추정치"라고 붙여. 포스에 정산 · 입금 예정 메뉴가 없으면 카드 매출 + 영업일 주기(카드 2~3영업일, 주말 · 공휴일 빼고)로 추정해.');
      L.push('- 이익률을 말할 때는 아직 안 들어온 고정비(임대료 · 관리비 · 월말 거래처 대금)가 있는지 짚고, 앱의 「일할 반영 예상 이익률」도 함께 말해 줘.');
    }
    L.push('- 내가 직접 적은 줄은 고치거나 지우지 마. 결제 · 주문 · 송금은 절대 하지 마.');
    return L.join('\n');
  }

  // ── 영수증 사진과 함께 피클에게 보낼 지시문 (사진은 공유 시트로 함께 감) ──
  function receiptPrompt(n) {
    const c = cfg(); const cloud = GC.cloud && GC.cloud.on();
    const L = [];
    L.push('너는 내 가게 전담 비서야. 같이 보낸 영수증 사진' + (n > 1 ? ' ' + n + '장' : '') + '을 읽어서 내 가계부 앱 「가게콕핏」 장부에 지출로 적어 줘.');
    L.push('');
    L.push('[내 가게]');
    L.push('- 가게 이름: ' + c.name + ' (' + (c.industryName || '가게') + ')');
    L.push('- 가게콕핏 주소: ' + appUrl() + '?by=pickle');
    L.push('');
    L.push('[할 일]');
    L.push('1. 영수증마다 날짜 · 가게명(구매처) · 품목 · 합계 금액을 읽어.');
    L.push('2. 아래 형식으로 영수증 한 장에 한 줄씩 정리해. 항목은 아래 목록에서 가장 맞는 것으로 골라.');
    if (cloud) {
      L.push('3. 가게콕핏 주소를 피클 브라우저로 열면 첫 화면에 「피클 입력 창」이 있어. 거기에 붙여 넣고 「장부에 넣기」를 눌러.');
      L.push('4. "○건 넣었어요"가 뜨면 끝이야. 나한테는 "영수증 ○장, 합계 ○원 넣었어요." 한 줄만 보내 줘.');
    } else {
      L.push('3. 정리한 글을 나한테 보내 줘. 내가 그 메시지를 길게 눌러 가게콕핏으로 공유할게.');
    }
    L.push('');
    L.push('[형식] 첫 줄은 꼭 이 말로 시작하고, 한 줄에 하나씩.');
    L.push(HEAD);
    L.push(u.today() + ' | 지출 | ' + (c.variable[0] || '식자재') + ' | 87400 | 가게명 · 품목');
    L.push('(날짜는 영수증에 찍힌 날 YYYY-MM-DD, 오늘보다 뒤면 안 돼. 종류는 지출, 고정비, 개인 중 하나. 금액은 숫자만. 항목 이름은 아래 목록 그대로.)');
    L.push('');
    L.push('[항목 이름]');
    L.push('- 지출: ' + c.variable.join(', '));
    L.push('- 고정비: ' + c.fixed.join(', '));
    if ((c.personal || []).length) L.push('- 개인: ' + c.personal.join(', '));
    if (!pocket()) L.push('- (참고) 매출: ' + c.sales.join(', '));
    L.push('');
    L.push('[꼭 지킬 것]');
    L.push('- 사진에서 읽은 숫자만 써. 짐작하지 마. 날짜나 금액이 흐리거나 잘려서 안 보이면 넣기 전에 나한테 물어봐.');
    L.push('- 영수증이 아닌 사진이면 넣지 말고 알려 줘.');
    L.push('- 비밀번호 · 인증번호는 채팅으로 받지 마. 로그인은 내가 화면에서 직접 해.');
    L.push('- 내가 직접 적은 줄은 고치거나 지우지 마. 결제 · 주문 · 송금은 절대 하지 마.');
    return L.join('\n');
  }

  // ── 피클에게 공유하기: 버튼 하나로 복사 + 공유 창 ──
  function sharePrompt() {
    const text = prompt();
    let copied = false;
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => { copied = true; }, () => {}); } catch (e) { /* 무시 */ }
    const done = () => { S().seen.pickleAt = Date.now(); st.save(); ui.refresh(); };
    if (navigator.share) {
      navigator.share({ title: '가게콕핏 피클 연결', text }).then(() => {
        done(); ui.toast('피클로 보냈어요. 피클이 묻는 대로 답해 주세요');
      }, (err) => {
        if (err && err.name === 'AbortError') { ui.toast('공유를 닫았어요. 글은 복사해 두었으니 피클에 붙여 넣으셔도 돼요'); return; }
        ui.copy(text, '복사했어요. 피클 앱을 열고 붙여 넣어 주세요'); done();
      });
    } else {
      setTimeout(() => { if (copied) { ui.toast('복사했어요. 피클 앱을 열고 붙여 넣어 주세요'); done(); } else { ui.copy(text, '복사했어요. 피클 앱을 열고 붙여 넣어 주세요'); done(); } }, 150);
    }
  }
  function showPrompt() {
    ui.sheet('<div class="prompt">' + esc(prompt()) + '</div><button class="btn pri block" data-act="pickle-share" style="margin-top:14px">' + ic('copy') + ' 복사하고 피클로 공유하기</button>', { title: '피클에게 보낼 글' });
  }

  // ── 피클 입력 창 (피클 브라우저에서 ?by=pickle 로 열었을 때 첫 화면 맨 위) ──
  function pickleInboxHtml() {
    return '<section class="panel pk-in" id="pickleInbox" aria-label="피클 입력 창"><h3>피클 입력 창</h3>' +
      '<p class="muted small" style="margin:4px 0 10px">"' + HEAD + '"로 시작하는 글을 붙여 넣고 「장부에 넣기」를 누르세요.</p>' +
      '<textarea id="pickleText" class="ta" rows="6" aria-label="피클 입력 창 내용" placeholder="' + esc(HEAD + '\n' + u.addDays(u.today(), -1) + ' | 매출 | 홀 매출 | 1284000 | 토스포스') + '"></textarea>' +
      '<button class="btn pri block" id="pickleGo" data-act="pickle-in" style="margin-top:10px">장부에 넣기</button>' +
      '<p id="pickleResult" role="status" class="xlive"></p></section>';
  }
  function pickleIn() {
    const ta = document.getElementById('pickleText'); const out = document.getElementById('pickleResult');
    const text = ta ? ta.value : '';
    const r = ingestText(text, 'pickle');
    if (out) out.textContent = r.msg;
    if (r.ok && ta) ta.value = '';
    ui.toast(r.msg);
    if (r.ok) setTimeout(() => ui.refresh(), 50);
    setTimeout(() => { const o = document.getElementById('pickleResult'); if (o) o.textContent = r.msg; }, 80);
  }

  // 글 한 덩어리를 받아서: 피클 형식이면 장부 줄로, 아니면 카드 문자로
  function ingestText(text, source) {
    const raw = String(text || '').trim();
    if (!raw) return { ok: false, msg: '붙여 넣은 글이 없어요' };
    const isPickle = raw.replace(/\s/g, '').indexOf(HEAD.replace(/\s/g, '')) >= 0 || /^\s*\{/.test(raw) || /^\s*\d{4}-\d{2}-\d{2}\s*\|/m.test(raw);
    if (isPickle) {
      const p = parse(raw);
      const a = A();
      if (p.key && p.key !== a.key && /^GK-/.test(p.key)) return { ok: false, msg: '다른 가게 열쇠가 적힌 글이에요. 피클에게 새 글을 받아 주세요' };
      if (!p.rows.length) return { ok: false, msg: '읽을 수 있는 줄이 없어요' + (p.bad.length ? ' (' + p.bad[0][1] + ')' : '') };
      const r = ingest(p.rows, source);
      const msg = r.n ? r.n + '건 넣었어요 (매출 ' + u.won(r.sales) + ', 지출 ' + u.won(r.out) + ')' + (r.dup ? ', 이미 있던 ' + r.dup + '건은 뺐어요' : '') + (p.bad.length ? ', 못 읽은 줄 ' + p.bad.length + '개' : '') : '모두 이미 들어와 있어요';
      return { ok: true, n: r.n, id: r.id, msg };
    }
    if (GC.sms) { const r = GC.sms.ingest(raw, 'sms'); return { ok: !!(r.n || r.cancel), n: r.n, id: r.id, msg: GC.sms.say(r) }; }
    return { ok: false, msg: '읽지 못했어요' };
  }

  // ── 붙여 넣기 (사장님이 직접: 피클 글이든 카드 문자든) ──
  function pasteFlow() {
    const f = { txt: '' };
    ui.ask({ name: '붙여 넣기', form: f, last: '장부에 넣기', steps: [
      { name: '붙여 넣기', q: '복사한 글을<br>붙여 넣어 주세요.', lead: '카드 문자도, 피클이 보낸 글도 돼요. 여러 개를 한꺼번에 넣으셔도 나눠서 읽어요.',
        body: (f) => '<textarea class="iv-in ta" data-k="txt" rows="8" placeholder="' + esc('[Web발신]\n신한카드(1234)승인 홍*동\n45,000원 일시불\n12/18 13:45 베스트코 세종점') + '">' + esc(f.txt) + '</textarea>' +
          (navigator.clipboard && navigator.clipboard.readText ? '<button class="btn soft block" data-pastebtn="1" style="margin-top:10px">복사한 것 바로 넣기</button>' : '') + '<p class="xlive" id="xLive"></p>',
        live: (body, f) => {
          const pb = body.querySelector('[data-pastebtn]');
          if (pb && !pb.__b) { pb.__b = 1; pb.onclick = async (ev) => { ev.preventDefault(); try { const t = await navigator.clipboard.readText(); const ta = body.querySelector('textarea'); ta.value = t; f.txt = t; ta.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) { ui.toast('복사한 글을 읽지 못했어요. 칸을 길게 눌러 붙여 넣어 주세요'); } }; }
          const el = body.querySelector('#xLive'); if (!el) return; if (!f.txt.trim()) { el.textContent = ''; return; }
          const raw = f.txt;
          if (raw.indexOf(HEAD) >= 0 || /^\s*\d{4}-\d{2}-\d{2}\s*\|/m.test(raw)) { const p = parse(raw); el.textContent = '피클 글 ' + p.rows.length + '줄을 읽었어요' + (p.bad.length ? ', ' + p.bad.length + '줄은 읽지 못했어요' : ''); }
          else { const ms = GC.sms.split(raw).map((m) => GC.sms.read(m)); const ok = ms.filter((x) => x.ok); el.textContent = '카드 문자 ' + ok.length + '건을 읽었어요' + (ms.length > ok.length ? ', ' + (ms.length - ok.length) + '건은 결제 문자가 아니에요' : ''); }
        },
        check: (f) => f.txt.trim() ? '' : '붙여 넣은 글이 없어요.' }
    ], finish: (f) => {
      const r = ingestText(f.txt, 'paste');
      ui.refresh();
      ui.toast(r.msg, r.ok && r.id ? { label: '되돌리기', run: () => { undo(r.id); ui.refresh(); } } : null);
    } });
  }

  // 공유로 받은 글 · 문자 도우미가 넘긴 문자 (앱이 열릴 때 한 번)
  function takeIncoming() {
    if (!S().setup || !cfg()) return null;
    let res = null;
    try {
      const q = new URLSearchParams(location.search);
      const shared = [q.get('title'), q.get('text'), q.get('url')].filter(Boolean).join('\n');
      const inbox = GC.sms && GC.sms.fromHash(location.hash);
      if (inbox && inbox.length) {
        const r = GC.sms.ingest(inbox, 'sms'); res = { msg: GC.sms.say(r), id: r.id, ok: !!(r.n || r.cancel) };
      } else if (shared.trim() && (q.has('text') || q.has('share'))) {
        res = ingestText(shared, 'share');
      }
      if (res) { const clean = location.pathname + (byPickle ? '?by=pickle' : ''); history.replaceState(history.state, '', clean); }
    } catch (e) { /* 무시 */ }
    return res;
  }

  // ── 연결 화면 ──
  GC.screens.inlet = {
    title: '자동 연결',
    render() {
      const bs = batches(); const pk = bs.find((b) => b.source !== 'sms'); const sm = bs.find((b) => b.source === 'sms');
      const cards = GC.sms ? GC.sms.cards() : [];
      const cloud = GC.cloud && GC.cloud.on(); const signed = cloud && GC.cloud.signedIn();
      const statusRow = (b, none) => '<div class="item"><div class="it"><b>' + (b ? esc(whenAt(b.at)) + ' ' + b.n + '건 들어왔어요' : none) + '</b><span>' + (b ? esc((b.sales ? '매출 ' + u.man(b.sales) + ' · ' : '') + '지출 ' + u.man(b.out)) : '') + '</span></div>' + (b ? '<button class="btn sm ghost" data-act="inlet-undo" data-id="' + esc(b.id) + '">되돌리기</button>' : '') + '</div>';
      return '<p class="muted" style="margin:6px 4px 16px">한 번 연결해 두시면 매출과 지출이 저절로 들어오고, 첫 화면에서 "자동으로 등록됐어요"라고만 알려 드려요. 다시 여쭙지 않아요.</p>' +
        (cloud && !signed ? '<div class="panel"><h3>먼저 로그인</h3><p style="margin:6px 0 12px">로그인해 두셔야 피클이 넣은 것이 이 휴대폰에도 들어와요.</p><button class="btn pri block" data-act="login">구글 계정으로 로그인</button></div>' : '') +
        '<div class="panel"><h3>' + ic('mail') + ' 포스 · 배달앱 · 메일은 피클이</h3>' +
        '<ol class="steps-ol"><li>아래 버튼을 누르면 피클에게 보낼 글이 <b>복사</b>되고 <b>공유 창</b>이 열려요.</li><li>공유 창에서 <b>피클</b>을 눌러 주세요.</li><li>피클이 묻는 대로 답하시고, 로그인할 때만 직접 해 주세요.</li></ol>' +
        statusRow(pk, S().seen.pickleAt ? '피클에게 보냈어요. 내일 아침부터 들어와요' : '아직 연결하지 않았어요') +
        '<button class="btn pri block" data-act="pickle-share" style="margin-top:12px">' + ic('spark') + ' 복사하고 피클로 공유하기</button>' +
        '<button class="btn ghost block" data-act="inlet-show" style="margin:10px 0 4px">보낼 글 먼저 읽어 보기</button></div>' +
        '<div class="panel"><h3>' + ic('phone') + ' 카드 문자는 휴대폰에서 바로</h3>' +
        statusRow(sm, '아직 들어온 카드 문자가 없어요') +
        '<ol class="steps-ol" style="margin-top:12px"><li><b>안드로이드 문자 도우미</b>를 설치하시면 카드 승인 문자가 올 때마다 모아 두었다가, 가게콕핏을 열 때 지출로 바로 넣어요.</li>' +
        '<li>도우미 없이도 돼요. 문자를 <b>길게 눌러 공유 → 가게콕핏</b>을 고르시면 바로 들어가요.</li>' +
        '<li>승인 취소 문자가 오면 같은 결제를 장부에서 빼요.</li></ol>' +
        '<button class="btn soft block" data-act="inlet-paste" style="margin-top:12px">복사한 문자 붙여 넣기</button>' +
        (cards.length ? '<div class="sec-label" style="margin-top:16px">들어온 카드</div>' + cards.map((x) => {
          const sc = (cfg().cards || {})[x.card] || 'store';
          return '<div class="switch"><span>' + esc(x.card) + ' <small class="muted">' + x.n + '건</small></span><div class="seg"><button data-act="card-scope" data-card="' + esc(x.card) + '" data-v="store" aria-pressed="' + (sc === 'store') + '">가게 카드</button><button data-act="card-scope" data-card="' + esc(x.card) + '" data-v="personal" aria-pressed="' + (sc === 'personal') + '">개인 카드</button></div></div>';
        }).join('') : '') + '</div>' +
        (bs.length ? '<div class="panel"><h3>최근 들어온 것</h3>' + bs.slice(0, 8).map((b) =>
          '<div class="item"><div class="it"><b>' + esc(when(b.at)) + ' · ' + b.n + '건</b><span>' + esc((SRC[b.source] || '') + ' · ' + (b.from === b.to ? u.dateLabel(b.from) : u.dateLabel(b.from) + '~' + u.dateLabel(b.to)) + (b.sales ? ' · 매출 ' + u.man(b.sales) : '') + (b.out ? ' · 지출 ' + u.man(b.out) : '')) + '</span></div>' +
          '<button class="btn sm ghost" data-act="inlet-undo" data-id="' + esc(b.id) + '">되돌리기</button></div>').join('') + '</div>' : '');
    }
  };

  function act(a, b) {
    switch (a) {
      case 'inlet': ui.go('inlet'); return true;
      case 'auto-view': view(); return true;
      case 'pickle-share': if (document.querySelector('.sh-wrap')) ui.closeSheet(); sharePrompt(); return true;
      case 'inlet-copy': ui.copy(prompt(), '복사했어요. 피클 앱에 붙여 넣어 주세요'); return true;
      case 'inlet-show': showPrompt(); return true;
      case 'inlet-paste': pasteFlow(); return true;
      case 'inlet-undo': undoAsk(b.dataset.id); return true;
      case 'pickle-in': pickleIn(); return true;
      case 'card-scope': { const n = GC.sms.setCardScope(b.dataset.card, b.dataset.v); ui.refresh(); ui.toast(b.dataset.card + '는 ' + (b.dataset.v === 'personal' ? '개인 카드' : '가게 카드') + '로 넣을게요' + (n ? '. 이미 들어온 ' + n + '건도 바꿨어요' : '')); return true; }
    }
    return false;
  }

  GC.screens.ai = GC.screens.inlet; // 예전 "AI 비서" 화면은 연결 화면으로 합침
  GC.auto = { sync, primeDemo, parse, ingest, ingestText, undo, batches, report, reportHtml, prompt, receiptPrompt, act, when, takeIncoming, isAuto, get byPickle() { return byPickle; }, HEAD, _A: A, _sharePrompt: sharePrompt };
})(window.GC);
