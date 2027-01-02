/* 가게콕핏 컨시어지 — 화면들
   처음 화면(컨시어지), 현황 이야기, 달력, 장부 내역, 지출 분석, 설정, 사용 설명서 */
(function (GC) {
  'use strict';
  const u = GC.u; const ui = GC.ui; const st = GC.store; const { esc, $, $$ } = u;
  const ic = ui.ic;
  const S = () => st.S;
  const cfg = () => st.S.config;
  const pocket = () => cfg() && cfg().mode === 'pocket';
  const L = () => pocket() ? { sales: '들어온 돈', out: '나간 돈', net: '남은 돈' } : { sales: '매출', out: '지출', net: '남은 돈' };

  const screens = {};

  // ───────── 어서 오세요 (아직 준비 전) ─────────
  // v64.36 카카오 버튼
  const kakao = (act, label) => (window.soloSns ? soloSns.button('data-act="' + (act || 'login-kakao') + '"', label) : '');
  const G = () => ui.google(); // v64.39 구글 G 로고
  screens.welcome = {
    title: '', render: () => {
      const cloud = GC.cloud && GC.cloud.on();
      if (pocketEntry()) return welcomePocket(cloud); // v64.14 용돈기입장으로 처음 열면 사장님 없이
      return '<section class="splash"><div class="mono fade" style="--d:0s">콕</div>' +
      '<h1>' + u.reveal('사장님, 어서 오세요.') + '<br>' + u.reveal('장부는 제가 도와드릴게요.', 4) + '</h1>' +
      '<p class="lead fade" style="--d:1.1s">물어보는 대로 답만 하시면 돼요.<br>한 번에 한 가지씩, 천천히 여쭐게요.</p>' +
      '<div class="fade" style="--d:1.4s">' +
      (cloud ? '<button class="btn pri block" data-act="login">' + G() + '구글 계정으로 시작하기</button>' + kakao() : '<button class="btn pri block" data-act="setup">내 가게로 시작하기</button>') +
      '<button class="btn ghost block" data-act="demo">견본 가게로 먼저 둘러보기</button></div>' +
      (cloud && GC.cloud.err ? '<p class="err">' + esc(GC.cloud.err) + '</p>' : '') +
      '<p class="fine fade" style="--d:1.6s">' + (cloud ? '지금 가게콕핏을 쓰시던 계정이면<br>적어 두신 장부가 그대로 이어져요.' : '로그인 없이 쓰면 적으신 내용은<br>이 기기 안에만 남아요.') + '</p></section>' + (GC.auto && GC.auto.byPickle ? GC.auto.guideHtml() : ''); // v64.4 피클이 로그인 전에도 할 일을 읽게
    }
  };

  // v64.14 용돈기입장 첫 화면: ?mode=pocket 으로 열었거나 용돈기입장 모양일 때
  function pocketEntry() { let pk = false; try { pk = sessionStorage.getItem('gcc.mode') === 'pocket'; } catch (e) { /* 무시 */ } return pk || pocket(); }
  function welcomePocket(cloud) {
    return '<section class="splash"><div class="mono fade" style="--d:0s">콕</div>' +
      '<h1>' + u.reveal('용돈기입장,') + '<br>' + u.reveal('가볍게 시작해요.', 1) + '</h1>' +
      '<p class="lead fade" style="--d:1.1s">몇 가지만 여쭤보고<br>이번 달 쓸 수 있는 돈을 알려 드릴게요.</p>' +
      '<div class="fade" style="--d:1.4s">' +
      (cloud ? '<button class="btn pri block" data-act="login">' + G() + '구글 계정으로 시작하기</button>' + kakao() : '<button class="btn pri block" data-act="pk-setup">용돈기입장 시작하기</button>') +
      '<button class="btn ghost block" data-act="demo">견본 용돈기입장으로 먼저 둘러보기</button></div>' +
      (cloud && GC.cloud.err ? '<p class="err">' + esc(GC.cloud.err) + '</p>' : '') +
      '<p class="fine fade" style="--d:1.6s">' + (cloud ? '쓰시던 계정이면<br>적어 두신 용돈기입장이 그대로 이어져요.' : '로그인 없이 쓰면 적으신 내용은<br>이 기기 안에만 남아요.') + '</p></section>' + (GC.auto && GC.auto.byPickle ? GC.auto.guideHtml() : '');
  }

  // ───────── 처음 화면 ─────────
  // 첫 화면 숫자 세 개와 예정 · 월말 예상 한 줄 (지금 앱 대시보드에 있던 것)
  // v64.2 이익률 맥락: 고정비가 덜 들어온 달이면 안내 + 고정비 일할 반영 예상 이익률 (이번 달만)
  function fixedMath(s, k, t) {
    const [y, mo] = k.split('-').map(Number); const b = k + '-' + u.pad(u.daysIn(y, mo));
    const planned = st.inRange(u.addDays(t, 1), b).filter((e) => e.type !== 'sales' && e.scope !== 'personal' && st.isFixedRow(e)).reduce((a, e) => a + e.amount, 0);
    const mf = s.fixed + planned; const day = +t.slice(8);
    const pro = Math.round(mf / u.daysIn(y, mo) * day);
    const dm = s.sales ? Math.round((s.sales - s.variable - pro) / s.sales * 1000) / 10 : null;
    const pk = u.prevYm(k); const [py, pm] = pk.split('-').map(Number);
    const prevFixed = st.summarize(st.inRange(pk + '-01', pk + '-' + u.pad(Math.min(day, u.daysIn(py, pm))))).fixed - st.stoppedSum(pk + '-01', pk + '-' + u.pad(Math.min(day, u.daysIn(py, pm))));
    const low = s.sales > 0 && (st.fixedDue(k).length > 0 || mf === 0 || mf < prevFixed / 2);
    return { mf, pro, dm, low };
  }
  // v64.33 근로계약서 기준 예상 인건비까지 넣은 이익률(만 원 지폐와 같은 숫자). 지폐가 지난달을 보여 줄 때는 이번 달 이야기가 아니라서 뺌
  const clockSay = (t) => { const m = GC.slip.pick(t); return m && m.clock && m.k === u.ym(t) ? '<p class="muted" style="margin:0">' + GC.slip.CLOCK + ' ' + u.man(m.clock) + '까지 넣으면 <b>' + u.pct(m.sales - m.out, m.sales) + '%</b>예요.</p>' : ''; };
  function marginCtx(s, k, t) {
    const x = fixedMath(s, k, t); let h = '<p class="mctx-o">' + esc(GC.bench.ownerLine(cfg(), st.actual(S().ledger))) + '</p>'; // v64.17 이익률 기준(사장님 인건비 빼기 전 / 뺀 뒤)
    if (x.mf > 0) h += '<p class="mctx-d">일할 반영 예상 이익률 <b>' + (x.dm == null ? '-' : x.dm + '%') + '</b></p><p class="mctx-s">※ 고정비를 이번 달 일수로 나눠 오늘까지 일할 환산한 추정치예요</p>';
    // v64.12 지난달 원가율(변동비율 · 고정비)을 이번 달에 대 본 보조 추정치 — 월말 거래처 · 고정비가 아직 안 적혀 높게 보이는 이익률 보정
    const est = k === u.ym(t) ? GC.bench.estMargin(cfg(), st.actual(S().ledger), t) : null;
    if (est != null) h += '<p class="mctx-d mctx-e">지난달 원가율 기준 예상 실질 이익률 <b>약 ' + est + '%</b></p><p class="mctx-s">※ 지난달 장부의 원가 · 고정비 비율을 이번 달 매출에 대 본 추정치예요</p>';
    if (s.sales > 0) h += '<p class="mctx-s mctx-m">※ 월말 거래처·고정비 등 미반영 지출에 따라 달라질 수 있어요</p>';
    if (x.low) h += '<p class="mctx">현재까지 입력된 기준 이익률은 ' + s.margin + '%예요. 아직 이번 달 가게 임대료·관리비나 월말 거래처 대금이 반영 전이라 실제 이익률은 낮아질 수 있어요.</p>' +
      '<button class="btn sm ghost mctx-b" data-act="fixed-in">고정비·예정 지출 넣기</button>';
    return h ? '<div class="mctx-w">' + h + '</div>' : '';
  }
  // v64.28 이익률은 「만 원 팔면」 카드(js/slip.js)로 옮겨 한 번만. 장부가 한 달치 안 되면 이익률은 어디에도 안 보여 줌
  function homeNums(m, k, t) {
    const top = '<div class="sum3 home-n two"><div><span>매출</span>' + u.fitB(u.man(m.sales)) + '</div><div><span>가게 지출</span>' + u.fitB(u.man(m.store)) + '</div></div>' + GC.slip.html(t, k);
    if (k < u.ym(t)) return top + (GC.slip.ready(t, k) ? '<div class="mctx-w"><p class="mctx-o">' + esc(GC.bench.ownerLine(cfg(), st.actual(S().ledger))) + '</p></div>' : ''); // 지난 달은 예상 · 일할 이야기 없이
    const [, end] = [k + '-01', k + '-' + u.pad(u.daysIn(...k.split('-').map(Number)))];
    const fut = st.inRange(u.addDays(t, 1), end).filter((e) => e.type !== 'sales');
    const futSum = fut.reduce((a, e) => a + e.amount, 0);
    const f = st.forecast();
    const bits = [];
    if (fut.length) bits.push('앞으로 나갈 돈 ' + fut.length + '건 ' + u.man(futSum));
    if (f) bits.push('이대로면 이달 말 ' + u.man(Math.round(f.net / 10000) * 10000) + ' 남을 것 같아요');
    return top + (GC.slip.ready(t) ? marginCtx(m, k, t) : st.fixedDue(k).length ? '<button class="btn sm ghost mctx-b" data-act="fixed-in">고정비·예정 지출 넣기</button>' : '') +
      (bits.length ? '<p class="home-f" data-act="brief">' + esc(bits.join(' · ')) + '</p>' : '');
  }
  // v64.52 홈에서 보는 달: 고른 달은 화면 상태 p.k 에. 이번 달이면 비워 둠(자정이 지나 달이 바뀌어도 이번 달). 용돈기입장은 늘 이번 달
  const firstYm = (cur) => S().ledger.reduce((a, e) => { const x = u.ym(e.date); return x < a ? x : a; }, cur);
  function homeYm(p) { const cur = u.ym(u.today()); if (pocket() || !p.k || p.k >= cur) delete p.k; return p.k || cur; }
  function homeNav(k, cur) {
    const go = (d, lb, off) => '<button type="button" data-act="home-m" data-d="' + d + '" aria-label="' + lb + '"' + (off ? ' disabled' : '') + '>' + ic('back', d > 0 ? 'flip' : '') + '</button>';
    return '<div class="mnav">' + go(-1, '지난달', k <= firstYm(cur)) + '<b data-act="mpick" role="button" tabindex="0">' + u.monthFull(k) + '</b>' + go(1, '다음 달', k >= cur) + '</div>';
  }
  // 달만 바꿀 때는 등장 효과 없이 바로
  function homeGo(p, k) { p.k = k; ui.refresh(); $('#view .scr').classList.add('still'); }
  screens.home = {
    title: '',
    render(hp) {
      const c = cfg(); const t = u.today(); const curK = u.ym(t); const k = homeYm(hp); const past = k < curK; const l = L();
      const cmp = st.compare(k); const m = cmp.cur; const p = cmp.prev; const now = cmp.curToDate;
      const y = pocket() ? null : st.yesterday();
      st.runRules(); // v64.28 새 달이면 「매달 저절로」 고정비를 먼저 적어 둠
      const due = st.fixedDue().filter((d) => d.date <= u.addDays(t, 3) && !st.rules().some((r) => r.category === d.category && r.scope === d.scope));
      const dSales = p.sales ? Math.round((now.sales - p.sales) / p.sales * 100) : null;
      let say = '';
      if (pocket()) say = '이번 달 ' + l.sales + ' ' + u.man(m.sales) + ', ' + l.out + ' ' + u.man(m.store + m.personal) + '이에요.';
      else if (past && !m.sales) say = m.count ? '이 달에는 매출이 적혀 있지 않아요.' : '이 달에는 적은 내역이 없어요.';
      else if (past) { const M = (x) => +x.slice(5) + '월', pm = M(u.prevYm(k));
        say = M(k) + ' 매출 ' + u.man(m.sales) + '. ' + (dSales == null ? '' : !dSales ? pm + '과 비슷해요.' : pm + '보다 ' + (dSales > 0 ? '<span class="up">' + dSales + '% 많아요</span>.' : '<span class="down">' + (-dSales) + '% 적어요</span>.')); }
      else if (!m.sales) say = '이번 달 매출은 아직 없어요. 오늘 첫 매출을 적어 볼까요?';
      else say = '이번 달 매출 ' + u.man(now.sales) + '. ' + (dSales == null ? '' : '지난달 같은 날보다 ' + (dSales >= 0 ? '<span class="up">' + dSales + '% 많아요</span>.' : '<span class="down">' + (-dSales) + '% 적어요</span>.'));
      const netNow = pocket() ? m.sales - m.store - m.personal : m.net;
      const goal = c.goal || 0;
      const nudges = [];
      const yOk = y && y.missing.length && !(S().setupAt && y.date < S().setupAt) && !(S().closed || {})[y.date] && !(c.offDays || []).includes(u.parse(y.date).getDay());
      // v64.19 자정~새벽엔 아직 정산 전이라 「손으로 적어야 하나?」 오해만 산다 → 06:00부터, 피클 먼저 (타일·요약 화면은 그대로)
      if (yOk && new Date().getHours() >= 6) nudges.push({ id: 'yday', cls: 'soft', icon: 'sun', text: '어제 <b>' + esc(y.missing.join(', ')) + '</b>' + u.josa(y.missing[y.missing.length - 1], '이', '가').slice(y.missing[y.missing.length - 1].length) + ' 아직 비어 있어요.<small class="muted nudge-hint">피클이 어제 매출을 채워 넣어요. 아직 안 들어왔으면 피클에게 부탁해 보세요.</small>', acts: [['yday-pickle', '🤖 피클에게 채워달라고 하기', 'pri'], ['yday-fill', '직접 적기', 'ghost'], ['yday-off', '어제는 쉬었어요', 'ghost'], ['yday', '어제 매출 보기', 'ghost']] });
      if (GC.backfill.worthAsking()) nudges.push({ id: 'backfill', icon: 'book', text: st.S.ledger.length < 40 ? '아직 장부가 가벼워요. <b>지난 내역도 함께 채워</b> 볼까요?' : '<b>지난 내역도 채워</b> 두면 지난해와 견줄 수 있어요.', acts: [['backfill', '함께 채우기', 'pri'], ['nudge-later', '나중에', 'ghost']] });
      const rh = st.recHint(); // v64.28 석 달 내리 나간 고정비 → 매달 저절로
      if (rh) nudges.push({ id: 'rec', icon: 'receipt', text: '<b>' + esc(u.josa(rh.category, '이', '가')) + '</b> 석 달 내리 ' + rh.day + '일쯤 ' + u.man(rh.amount) + ' 나갔어요. 매달 저절로 적을까요?', acts: [['rec-on', '그렇게 하기', 'pri'], ['rec-no', '이번 달은 괜찮아요', 'ghost']] });
      if (due.length) nudges.push({ id: 'fixed', icon: 'receipt', text: '이번 달 <b>' + esc(due.slice(0, 2).map((d) => d.category).join(', ')) + (due.length > 2 ? ' 등 ' + due.length + '건' : '') + '</b>, 지난달처럼 적을까요?', acts: [['fixed-all', '네, 적어 주세요', 'pri'], ['nudge-later', '나중에', 'ghost']] });
      const pn = GC.pocket.nudge(); if (pn) nudges.unshift(pn); // v64.14 호칭 · 예산이 비었으면 먼저
      const hide = S().seen['nudge-' + t] || [];
      const shown = nudges.filter((n) => !hide.includes(n.id) && !(past && n.id !== 'backfill')).slice(0, 2);
      return GC.rank.topHtml(c.name, S().demo) +
        (pocket() ? '' : '<div class="hello-row">') + '<h1 class="hello">' + u.reveal(u.greet() + ',') + '<br>' + '<em>' + u.reveal(pocket() ? GC.pocket.callName() + '.' : '사장님.', 2) + '</em></h1>' +
        // v64.38 인사말 오른쪽 커뮤니티 버튼(가게 모드만)
        (pocket() ? '' : '<button type="button" class="hello-cm fade" data-act="board" aria-label="자영업 커뮤니티 열기, 말 못 할 서로의 이야기를 해봐요" style="--d:.3s"><b><i aria-hidden="true">💬</i> 자영업 커뮤니티</b> <span><span>말 못 할 서로의</span> <span>이야기를 해봐요</span></span></button></div>') +
        '<p class="date-line fade" style="--d:.3s">' + esc(u.longDate(t)) + '</p>' + weekHtml(t) +
        GC.auto.reportHtml() +
        '<section class="brief fade" style="--d:.5s">' + (pocket() ? '' : homeNav(k, curK)) + '<div class="eyebrow">' + (past ? u.monthFull(k) : '이번 달') + ' ' + l.net + '</div>' +
        '<div class="big"><span data-count="' + netNow + '">0</span><small>원</small></div>' +
        '<p class="say">' + say + '</p>' +
        (pocket() ? '' : m.sales ? homeNums(m, k, t) : GC.slip.html(t, k)) + (!pocket() ? GC.bench.html(t, k) + (past ? '' : GC.deposit.html(t)) : '') +
        (goal ? '<div class="meter"><i style="--w:' + Math.min(100, u.pct(pocket() ? Math.max(0, netNow) : m.sales, goal)) + '%"></i></div><div class="meter-l"><span>' + (pocket() ? '모을 돈 ' : '목표 ') + u.man(goal) + '</span><span>' + u.pct(pocket() ? Math.max(0, netNow) : m.sales, goal) + '%</span></div>' : '') +
        '</section>' + GC.pocket.html(t) +
        shown.map((n, i) => '<div class="nudge fade ' + (n.cls || '') + '" style="--d:' + (.6 + i * .1) + 's"><div class="dot">' + ic(n.icon) + '</div><div><p>' + n.text + '</p><div class="acts">' +
          n.acts.map(([a, lb, cls]) => '<button class="btn sm ' + cls + '" data-act="' + a + '" data-n="' + n.id + '">' + lb + '</button>').join('') + '</div></div></div>').join('') +
        '<h2 class="ask-title fade" style="--d:.7s">무엇을 도와드릴까요?</h2>' +
        '<form class="qform fade" style="--d:.75s" data-quick autocomplete="off"><label for="qIn">' + (pocket() ? '말하듯 여러 건을 한 번에, 카드 문자도 붙여 넣으세요' : '말하듯 여러 건을 한 번에, 카드 문자도 통째로 붙여 넣으세요') + '</label>' +
        '<div class="qrow"><textarea id="qIn" rows="1" enterkeyhint="done" placeholder="' + esc(quickExample()) + '"></textarea>' +
        (GC.quick.canListen() ? '<button type="button" class="qmic" data-act="q-mic" aria-label="말로 적기">' + ic('mic') + '</button>' : '') +
        '<button type="submit" class="qgo">적기</button></div><p class="qhint" id="qHint" aria-live="polite"></p></form>' +
        '<button type="button" class="btn block qr-photo fade" data-act="in-photo" style="--d:.8s">📷 영수증 사진으로 넣기</button>' +
        '<div class="choices fade" style="--d:.85s">' +
        choice('write', 'pen', '하나씩 물어보며 적기', pocket() ? '들어온 돈, 나간 돈을 차근차근' : '매출이나 지출을 차근차근', 'main') + '</div>' +
        '<div class="tiles2 fade" style="--d:.9s">' + tile2('brief', 'chart', '이번 달 현황', '한 장씩 알려 드려요') +
        (pocket() ? tile2('go:list', 'list', '적은 내역', '찾고 고치기') : tile2('yday', 'sun', '어제 매출', y && y.missing.length ? '빠진 곳 ' + y.missing.length + '군데' : u.man(y.total) + ' 벌었어요')) +
        tile2('intake', 'receipt', '영수증 · 카드', '사진이나 엑셀로') + tile2('go:calendar', 'cal', '달력', '스티커도 붙여요') + '</div>' +
        '<div class="sec-label fade" style="--d:.95s">자주 찾는 곳</div><div class="chips fade" style="--d:.95s">' +
        (pocket() ? [] : [['alba', '직원관리']]).concat([['go:list', '장부 내역'], ['fx-manage', pocket() ? '매달 나가는 돈' : '고정비 관리'], ['go:analysis', '지출 분석'], pocket() ? ['go:jobs', '내 알바비'] : ['go:ledger', '복식장부'], ['go:receipts', '영수증함'], ['stk-shop', '스티커 샵'], ['board', '커뮤니티']]).map(([a, n]) => '<button class="chip' + (a === 'stk-shop' ? ' shop' : '') + '" data-act="' + a + '">' + esc(n) + '</button>').join('') + '</div>' +
        '<div class="choices fade" style="--d:1s;margin-top:16px">' + choice('more', 'grid', '다른 일 보기', '설정, 자동 입력, 더 많은 기능') + '</div>' +
        '<p class="foot">' + (S().demo ? '견본 가게예요 · 적으신 내용은 이 기기 안에만 남아요' : S().cloud ? '장부는 내 계정에 저장돼요 · 예전 화면 · 3D 가게와 같은 장부예요' : '적으신 내용은 이 기기 안에만 남아요') + '</p>';
    },
    mount(el) {
      bindQuick(el); if (GC.bridge) GC.bridge.repaint();
      const n = el.querySelector('[data-count]'); if (n) ui.countUp(n, +n.dataset.count, (v) => u.comma(v));
      const mt = el.querySelector('.meter i'); if (mt) requestAnimationFrame(() => setTimeout(() => { mt.style.width = mt.style.getPropertyValue('--w'); }, 50));
    }
  };
  function quickExample() {
    const c = cfg();
    if (pocket()) return '예) 어제 편의점 4500원, 버스 1500원';
    const app = (c.apps && c.apps[0]) || '포장';
    return '예) 어제 홀 85만 ' + app + ' 32만, 양파 3만 5천원';
  }
  function bindQuick(el) {
    const f = el.querySelector('[data-quick]'); if (!f) return;
    const inp = f.querySelector('#qIn'); const hint = f.querySelector('#qHint');
    const show = () => { inp.style.height = ''; if (inp.scrollHeight > inp.clientHeight + 4) inp.style.height = Math.min(160, inp.scrollHeight + 2) + 'px';
      const v = inp.value.trim(); if (!v) { hint.textContent = ''; return; }
      const k = GC.quick.kindOf(v), say = (a, b) => { hint.innerHTML = '<span>' + a + '</span> ' + esc(b); };
      if (k === 'many') { const r = GC.quick.many(v); return say(r.length + '건으로 알아들었어요', r.map((x) => x.category + ' ' + u.man(x.amount)).join(' · ')); }
      if (k === 'sms') return say('카드 문자', GC.sms.split(v).length + '통이에요. 「적기」를 누르면 바로 넣어요');
      if (k === 'auto' || k === 'table') return say(k === 'auto' ? '피클이 준 글' : '표', '이에요. 「적기」를 눌러 주세요');
      const d = GC.quick.describe(GC.quick.parse(v));
      if (d) say('이렇게 알아들었어요', d); else say('조금 더 말씀해 주세요', '예) 식자재 12만 원'); };
    const send = () => { const v = inp.value.trim(); if (!v) { inp.focus(); return; } GC.quick.take(v, () => { inp.value = ''; if (inp.isConnected) show(); }); };
    inp.addEventListener('input', show);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
    // 카드 문자는 붙여 넣는 순간 바로 등록(되돌리기 있음). 다른 말을 적던 중이면 기다림
    inp.addEventListener('paste', () => { const had = inp.value.trim(); setTimeout(() => { if (!had && GC.quick.kindOf(inp.value) === 'sms') send(); }, 0); });
    f.addEventListener('submit', (e) => { e.preventDefault(); send(); });
  }
  let rec = null;
  function quickMic(b) {
    if (rec) { try { rec.stop(); } catch (e) { /* 이미 멈춤 */ } rec = null; return; }
    const inp = document.getElementById('qIn'); if (!inp) return;
    rec = GC.quick.listen((t, done) => { inp.value = t; inp.dispatchEvent(new Event('input')); if (done) { rec = null; } },
      (state) => { b.classList.toggle('on', state === 'on'); if (state === 'on') { inp.placeholder = '듣고 있어요. 말씀해 주세요.'; } else { inp.placeholder = quickExample(); rec = null; } });
  }
  function moreSheet() {
    const grp = (t, items) => '<div class="sec-label">' + esc(t) + '</div><div class="more-list">' + items.filter(Boolean).map(([a, i, n, sub]) =>
      '<button class="mrow" data-m="' + a + '"><span class="ci">' + ic(i) + '</span><span class="ct"><b>' + esc(n) + '</b><span>' + esc(sub) + '</span></span>' + ic('chev') + '</button>').join('') + '</div>';
    const el = ui.sheet('<p class="cf-msg serif" style="font-size:1.3rem;font-weight:300">' + u.reveal('다른 일도 도와드릴게요.') + '</p>' +
      grp('살펴보기', [['go:calendar', 'cal', '달력', '날마다 얼마 벌고 썼는지, 그날의 한 줄'], ['go:list', 'list', '장부 내역', '찾기, 고치기, 지우기'], ['go:analysis', 'pie', '지출 분석', '지난달 같은 날까지와 견주기'],
        pocket() ? null : ['go:ledger', 'book', '복식장부', '손익계산서, 시산표, 엑셀로 받기'], ['go:receipts', 'camera', '영수증함', '붙여 둔 영수증 사진']]) +
      grp('정리하기', [['backfill', 'book', '지난 장부 채우기', '포스, 메일 영수증, 고정비, 문자로 한 번에'], ['fixed-copy', 'receipt', pocket() ? '지난달 매달 나가는 돈 불러오기' : '지난달 고정비 불러오기', '보고 계신 달에 지난달처럼 한 번에'], ['fx-manage', 'receipt', pocket() ? '매달 나가는 돈 관리' : '고정비 관리', '한눈에 보고, 안 나가는 것은 바로 종료'], ['go:cats', 'tag', '항목 정리', '항목 이름 바꾸기, 더하기, 빼기'], pocket() ? null : ['staff', 'people', '근로계약서로 인건비 미리 넣기', '직원관리 앱 근로계약서로 이번 달 예상 인건비 미리 보기'], ['goal', 'goal', pocket() ? '모을 돈 정하기' : '이번 달 목표', '목표를 정하면 얼마나 왔는지 알려 드려요'],
        pocket() ? null : ['go:channels', 'plug', '매출 연결', '포스와 배달앱 매출이 잘 들어오는지']]) +
      grp('계산해 보기', [pocket() ? ['go:jobs', 'pen', '내 알바비', '일한 시간만 적으면 받을 돈을 셈해 드려요'] : ['go:menus', 'receipt', '메뉴 원가', '한 개 팔면 얼마 남는지, 알맞은 판매가'], pocket() ? null : ['alba', 'people', '직원관리', '근태 · 근무표 · 급여는 직원관리 앱에서 (새 창)']]) +
      grp('도움', [['go:inlet', 'spark', '자동 입력', '피클이 매일 아침 매출과 지출을 채워요'], ['go:settings', 'gear', '설정', '글씨 크기 · 글씨체, 밝기, 가게 정보'], ['go:help', 'help', '사용 설명서', '처음이시면 여기부터']]) +
      (GC.bridge ? '<div class="sec-label">더 많은 기능</div><div class="more-list">' + GC.bridge.rowsHtml('data-m') + '</div>' : ''));
    if (GC.bridge) GC.bridge.repaint();
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (!b) return; ui.closeSheet(el);
      const a = b.dataset.m; if (a.startsWith('go:')) ui.go(a.slice(3)); else GC.screensAct(a, b); });
  }
  function choice(act, icon, t, s, cls) { return '<button class="choice ' + (cls || '') + '" data-act="' + act + '"><span class="ci">' + ic(icon) + '</span><span class="ct"><b>' + esc(t) + '</b><span>' + esc(s) + '</span></span>' + ic('chev') + '</button>'; }
  function tile2(act, icon, t, s) { return '<button class="tile2" data-act="' + act + '"><span class="ci">' + ic(icon) + '</span><b>' + esc(t) + '</b><span>' + esc(s) + '</span></button>'; }
  // 홈 「이번 주」 띠: 날짜를 누르면 그날 창, 「달력 크게」는 달력 화면. 날짜 스티커 · 그날 매출 막대
  function weekHtml(t) {
    const start = u.addDays(t, -u.parse(t).getDay()); const days = Array.from({ length: 7 }, (_, i) => u.addDays(start, i));
    const by = {}; st.actual(st.inRange(days[0], days[6])).forEach((e) => { if (e.type === 'sales') by[e.date] = (by[e.date] || 0) + e.amount; });
    const max = Math.max(1, ...days.map((d) => by[d] || 0));
    return '<section class="week fade" style="--d:.4s"><div class="week-h"><b>이번 주</b><button class="link" data-act="go:calendar">달력 크게 ' + ic('chev') + '</button></div><div class="week-g">' +
      days.map((d, i) => { const v = GC.bridge.dayGet(d); const n = by[d] || 0;
        return '<button class="wk-d' + (d === t ? ' today' : '') + (i === 0 ? ' sun' : i === 6 ? ' sat' : '') + '" data-act="day" data-date="' + d + '" aria-label="' + esc(u.longDate(d) + (n ? ', ' + L().sales + ' ' + u.won(n) : '') + (v ? ', 스티커 있음' : '')) + '">' +
          '<span class="wk-w">' + u.WD[i] + '</span><span class="wk-n">' + (+d.slice(8)) + '</span><span class="wk-s">' + (v ? GC.bridge.stickerHtml(v, 22) : d === t ? '<i class="wk-plus">+</i>' : '<i class="wk-dot"></i>') + '</span>' +
          '<span class="wk-b"><i style="height:' + Math.round(n / max * 100) + '%"></i></span></button>'; }).join('') + '</div></section>';
  }
  function tile(act, icon, t) { return '<button class="tile" data-act="' + act + '">' + ic(icon) + '<span>' + esc(t) + '</span></button>'; }

  // ───────── 현황: 기간 묻기 ─────────
  function askPeriod() {
    const k = u.ym(u.today());
    const el = ui.sheet('<p class="cf-msg serif" style="font-size:1.3rem;font-weight:300">' + u.reveal('어느 기간을 볼까요?') + '</p><div class="pills col">' +
      '<button class="pill big" data-per="' + k + '"><span>이번 달</span><small>' + esc(u.monthLabel(k)) + ' 1일부터 오늘까지</small></button>' +
      '<button class="pill big" data-per="' + u.prevYm(k) + '"><span>지난달</span><small>' + esc(u.monthLabel(u.prevYm(k))) + ' 한 달</small></button>' +
      '<button class="pill big" data-per="y' + k.slice(0, 4) + '"><span>올해 전체</span><small>' + k.slice(0, 4) + '년 1월부터</small></button></div>');
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-per]'); if (!b) return; ui.closeSheet(el); ui.go('brief', { per: b.dataset.per, i: 0 }); });
  }

  // ───────── 현황 이야기 (한 장씩) ─────────
  function buildCards(per) {
    const l = L(); const isYear = per[0] === 'y'; const t = u.today();
    const curK = u.ym(t); const PL = isYear ? '지난해' : '지난달';
    let s, prev, label, partial = false;
    if (isYear) { const c = st.compare(per.slice(1)); s = c.cur; prev = c.prev; partial = c.partial; label = per.slice(1) + '년'; }
    else { const c = st.compare(per); s = c.cur; prev = c.prev; partial = c.partial; label = u.monthLabel(per); if (partial) s = Object.assign({}, c.cur); }
    const cards = [];
    if (!s.count) return [{ end: true, eyebrow: label + ' 현황', h: label + '에는<br>아직 적은 것이 없어요.', body: '<div class="choices">' + choice('write', 'pen', '지금 적기', '오늘 매출이나 쓴 돈부터', 'main') + choice('backfill', 'book', '지난 장부 채우기', '포스, 메일 영수증, 고정비로 한 번에') + '</div>' }];
    const diff = (a, b) => b ? Math.round((a - b) / b * 100) : null;
    // 1. 매출
    const cmpS = prev ? diff(partial ? st.compare(isYear ? per.slice(1) : per).curToDate.sales : s.sales, prev.sales) : null;
    cards.push({ eyebrow: label + ' ' + l.sales, h: label + ' ' + l.sales + '은<br><b>' + esc(u.man(s.sales)) + '</b>이에요.',
      body: cmpS == null ? '' : '<p style="font-size:1.05rem;margin:0">' + (partial ? '' + PL + ' 같은 날까지와 견주면' : '' + PL + '과 견주면') + ' <b class="' + (cmpS >= 0 ? 'up' : 'down') + '">' + Math.abs(cmpS) + '% ' + (cmpS >= 0 ? '많아요' : '적어요') + '</b>.</p>',
      note: s.count + '건을 바탕으로 셈했어요.' + (partial ? ' 앞으로 적을 돈(예정)은 빼고 셈해요.' : '') });
    // 2. 어디서
    const bs = Object.entries(s.byS).sort((a, b) => b[1] - a[1]);
    if (bs.length > 1) {
      const top = bs[0];
      cards.push({ eyebrow: '어디서 많이 벌었나', h: '<b>' + esc(top[0].replace(' 매출', '')) + '</b>에서<br>가장 많이 벌었어요.', body: bars(bs.slice(0, 5), s.sales), note: '전체의 ' + u.pct(top[1], s.sales) + '%가 ' + esc(top[0]) + '이에요.' });
    }
    // 3. 나간 돈
    const be = Object.entries(s.byE).sort((a, b) => b[1] - a[1]);
    if (be.length) cards.push({ eyebrow: pocket() ? l.out : '가게에서 나간 돈', h: (pocket() ? l.out : '가게 지출') + '은<br><b>' + esc(u.man(s.store)) + '</b>이에요.', body: bars(be.slice(0, 4), s.store, true) +
      (pocket() ? '' : '<div class="kv" style="margin-top:16px">' + SPLIT(s) + '</div>'),
      note: be[0] ? esc(be[0][0]) + '에 가장 많이 썼어요.' : '' });
    // 4. 배달앱 수수료
    if (!pocket() && s.deliv) {
      const feeR = u.pct(s.fees, s.deliv);
      cards.push({ eyebrow: '배달앱', h: '배달 매출 ' + esc(u.man(s.deliv)) + ' 중<br><b>' + esc(u.man(s.fees)) + '</b>이 수수료예요.', body: '<div class="kv"><span>배달 매출</span><b>' + u.won(s.deliv) + '</b><span>배달앱 수수료</span><b>' + u.won(s.fees) + '</b><span class="tot">배달 매출 대비</span><b class="tot">' + feeR + '%</b></div>',
        note: s.fees ? '배달 1만 원을 팔면 약 ' + u.comma(Math.round(feeR * 100)) + '원이 수수료로 나가요.' : '이 기간에는 수수료를 아직 안 적으셨어요.' });
    }
    // 5. 남은 돈
    const net = pocket() ? s.sales - s.store : s.net;
    const pm = prev ? (pocket() ? null : prev.margin) : null;
    cards.push({ eyebrow: pocket() ? '남은 돈' : '가게에 남은 돈', h: (pocket() ? '' : l.sales + '에서 지출을 빼면<br>') + '<b>' + esc(u.man(net)) + '</b>' + (pocket() ? '이 남았어요.' : '이 남아요.'),
      body: pocket() ? '' : GC.slip && !GC.slip.ready(t) ? '<p class="slip-need">' + GC.slip.NEED + '</p>' : '<div class="figure">' + (s.sales ? s.margin : '-') + '<small style="font-size:1rem;color:var(--sub)"> % 이익률</small></div>' + (!isYear && per === curK ? clockSay(t) + marginCtx(s, curK, t) : '') + (pm != null && prev.sales ? '<p class="muted" style="margin:0">' + PL + ' 같은 기간은 ' + pm + '%였어요.</p>' : ''),
      note: pocket() ? '' : '이익률은 남은 돈을 매출로 나눈 값이에요.' });
    // 6. 월말 예상
    if (!isYear && per === curK && !pocket()) {
      const fc = st.forecast();
      if (fc) cards.push({ eyebrow: '이달 말에는', h: '이대로 가면 이달 말<br><b>' + esc(u.man(fc.net)) + '</b>이 남을 것 같아요.', body: '<div class="kv"><span>예상 매출</span><b>' + u.man(fc.sales) + '</b><span>예상 지출</span><b>' + u.man(fc.exp) + '</b><span class="tot">예상 남은 돈</span><b class="tot">' + u.man(fc.net) + '</b></div>', note: '지난 두 달 하루 평균 매출로 남은 ' + fc.remain + '일을 어림했어요.' });
    }
    // 7. 개인 지출과 실제 남는 돈
    if (s.personal) {
      const bp = Object.entries(s.byP).sort((a, b) => b[1] - a[1]);
      cards.push({ eyebrow: '집 살림까지 보면', h: '개인으로 ' + esc(u.man(s.personal)) + '을 쓰셔서<br>실제로 <b>' + esc(u.man(net - s.personal)) + '</b>이 남아요.', body: bars(bp.slice(0, 4), s.personal, true), note: '가게 돈과 집 돈을 나눠 적으시면 이렇게 따로 셈해 드려요.' });
    }
    // 8. 눈에 띄게 늘어난 지출 (같은 기간끼리)
    if (!isYear && prev) {
      const curE = partial ? st.compare(isYear ? per.slice(1) : per).curToDate.byE : s.byE;
      const up = Object.entries(curE).map(([k, v]) => ({ k, v, p: prev.byE[k] || 0 })).filter((x) => x.p > 0 && x.v - x.p >= 50000 && (x.v - x.p) / x.p >= 0.1)
        .sort((a, b) => (b.v - b.p) - (a.v - a.p))[0];
      if (up) cards.push({ eyebrow: '살펴볼 만한 것', h: '<b>' + esc(up.k) + '</b>' + u.josa(up.k, '이', '가').slice(up.k.length) + ' ' + PL + '보다<br>' + esc(u.man(up.v - up.p)) + ' 늘었어요.',
        body: '<div class="kv"><span>' + PL + ' ' + (partial ? '같은 날까지' : '') + '</span><b>' + u.won(up.p) + '</b><span>' + (partial ? '이번 달 오늘까지' : '이번 달') + '</span><b>' + u.won(up.v) + '</b><span class="tot">늘어난 비율</span><b class="tot">' + Math.round((up.v - up.p) / up.p * 100) + '%</b></div>',
        note: '값이 오른 건지, 많이 산 건지 장부 내역에서 한 번 보시면 좋아요.' });
    }
    const nexts = [];
    if (!isYear && per === curK && !pocket()) {
      const y = st.yesterday(); if (y && y.missing.length) nexts.push(choice('yday-fill', 'sun', '어제 빠진 매출 적기', y.missing.join(', ') + u.josa(y.missing[y.missing.length - 1], '이', '가').slice(y.missing[y.missing.length - 1].length) + ' 비어 있어요', 'main'));
      if (st.fixedDue().filter((d) => d.date <= u.addDays(t, 3)).length) nexts.push(choice('fixed-all', 'receipt', '이번 달 고정비 적기', '지난달처럼 한 번에 적어 드려요', nexts.length ? '' : 'main'));
    }
    cards.push({ end: true, eyebrow: '여기까지예요', h: nexts.length ? '이어서 이것부터 할까요?' : '더 자세히 보시겠어요?', body: '<div class="choices">' + nexts.join('') +
      choice('go:calendar', 'cal', '달력으로 보기', '날마다 얼마였는지') + choice('go:list', 'list', '장부 내역 보기', '한 건씩 찾아보기') +
      choice('go:analysis', 'pie', '지출 분석', '어디에 많이 썼는지') + choice('home', 'store', '처음으로', '') + '</div>' });
    return cards;
  }
  function bars(rows, total, alt) {
    const max = rows.length ? rows[0][1] : 1;
    return '<div class="bars">' + rows.map(([n, v]) => '<div class="bar-r' + (alt ? ' alt' : '') + '"><div class="bl"><span>' + esc(n) + '</span><b>' + u.man(v) + '</b></div><div class="bt"><i data-w="' + Math.max(3, v / max * 100) + '"></i></div></div>').join('') + '</div>';
  }
  screens.brief = {
    title: (p) => (p.per = p.per || u.ym(u.today()))[0] === 'y' ? p.per.slice(1) + '년 현황' : u.monthLabel(p.per) + ' 현황',
    render(p) {
      const cards = buildCards(p.per); const i = Math.min(p.i || 0, cards.length - 1); const c = cards[i];
      return '<div class="story"><div class="dots">' + cards.map((x, j) => '<i class="' + (j === i ? 'on' : '') + '"></i>').join('') + '</div>' +
        '<article class="card-s"><div class="eyebrow">' + esc(c.eyebrow) + '</div><h2>' + u.revealHtml(c.h) + '</h2>' +
        '<div class="fade" style="--d:.5s">' + (c.body || '') + '</div>' + (c.note ? '<p class="note fade" style="--d:.7s">' + c.note + '</p>' : '') + '</article>' +
        (c.end ? '' : '<div class="story-nav">' + (i > 0 ? '<button class="btn ghost" data-act="story" data-d="-1">이전</button>' : '') + '<button class="btn pri" data-act="story" data-d="1">' + (i === cards.length - 2 ? '마지막 장 보기' : '다음 이야기') + '</button></div>') + '</div>';
    },
    mount(el) {
      setTimeout(() => $$('.bt i', el).forEach((b) => { b.style.width = b.dataset.w + '%'; }), 60);
      const card = el.querySelector('.card-s'); if (!card) return;
      let x0 = null, y0 = 0;
      card.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
      card.addEventListener('touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; const dy = e.changedTouches[0].clientY - y0; x0 = null;
        if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx)) return;
        const c = ui.current(); const n = buildCards(c.p.per).length; const i = c.p.i || 0;
        if (dx < 0 && i < n - 1) story(1); else if (dx > 0 && i > 0) story(-1); });
    }
  };
  // 이야기 장은 화면 기록에 쌓지 않고 제자리에서 넘김
  function story(d) { const c = ui.current(); c.p.i = Math.max(0, (c.p.i || 0) + d); ui.refresh(); window.scrollTo(0, 0); }

  // ───────── 달력 ─────────
  // 공휴일 · 대체공휴일 · 설 · 추석 (지금 앱과 같은 계산, js/holidays.js)
  const hol = (d) => (window.soloHolidays ? window.soloHolidays.name(d) : '');
  screens.calendar = {
    title: '달력',
    render(p) {
      const k = p.k || u.ym(u.today()); p.k = k;
      const [y, m] = k.split('-').map(Number); const n = u.daysIn(y, m); const first = new Date(y, m - 1, 1).getDay();
      const s = st.month(k); const t = u.today(); const sv = calView() === 'sticker';
      const by = {}; st.actual(st.inRange(k + '-01', k + '-' + u.pad(n))).forEach((e) => { const o = by[e.date] = by[e.date] || { s: 0, x: 0 }; if (e.type === 'sales') o.s += e.amount; else o.x += e.amount; });
      let cells = '';
      for (let i = 0; i < first; i++) cells += '<div class="d blank"></div>';
      for (let d = 1; d <= n; d++) {
        const ds = k + '-' + u.pad(d); const w = (first + d - 1) % 7; const o = by[ds];
        cells += '<button class="d ' + (w === 0 ? 'sun ' : w === 6 ? 'sat ' : '') + (ds === t ? 'today ' : '') + (hol(ds) ? 'hol' : '') + '" data-act="day" data-date="' + ds + '" aria-label="' + esc(u.longDate(ds)) + '"><span class="n">' + d + '</span>' +
          (o && o.s ? '<span class="s">' + short(o.s) + '</span>' : '') + (o && o.x ? '<span class="x">-' + short(o.x) + '</span>' : '') + (S().diaries[ds] ? '<span class="dia"></span>' : '') + (GC.bridge.dayGet(ds) ? '<span class="stk">' + GC.bridge.stickerHtml(GC.bridge.dayGet(ds), sv ? 30 : 18) + '</span>' : '') + '</button>';
      }
      return '<div class="mnav"><button data-act="cal-m" data-d="-1" aria-label="지난달">' + ic('back') + '</button><b data-act="mpick" role="button" tabindex="0">' + esc(u.monthLabel(k)) + '</b><button data-act="cal-m" data-d="1" aria-label="다음 달">' + ic('back', 'flip') + '</button></div>' +
        '<div class="sum3">' + [['cal-in', L().sales, s.sales], ['cal-out', L().out, s.store], ['cal-net', L().net, s.net]].map(([a, l, v]) => '<button type="button" data-act="' + a + '" aria-label="' + esc(u.monthLabel(k) + ' ' + l + ' ' + u.man(v)) + ' 자세히 보기"><span>' + l + ic('chev') + '</span>' + u.fitB(u.man(v)) + '</button>').join('') + '</div>' +
        '<div class="cal-tools"><div class="seg2" role="group" aria-label="달력 보기">' + [['money', '금액'], ['sticker', '스티커']].map(([v, n]) => '<button data-act="cal-view" data-v="' + v + '" aria-pressed="' + (calView() === v) + '">' + n + '</button>').join('') + '</div>' +
        '<button class="chip shop" data-act="stk-shop">스티커 샵</button></div>' +
        '<div class="cal' + (sv ? ' sv' : '') + '">' + u.WD.map((w, i) => '<div class="wd ' + (i === 0 ? 'sun' : i === 6 ? 'sat' : '') + '">' + w + '</div>').join('') + cells + '</div>' +
        '<p class="muted small" style="text-align:center;margin-top:16px">날짜를 누르시면 그날 적은 것, 스티커, 일기를 볼 수 있어요. 초록 숫자는 ' + L().sales + '(만 원)이에요.</p>';
    }
  };
  // v64.49 달력 요약 칸 → 그 달 상세. 지출은 「지출 분석」 화면, 매출 · 남은 돈은 이 시트(닫으면 보던 달 그대로)
  const SPLIT = (s) => '<span>매달 나가는 돈' + (pocket() ? '' : ' (고정비)') + '</span><b>' + u.won(s.fixed) + '</b><span>그때그때 쓰는 돈' + (pocket() ? '' : ' (변동비)') + '</span><b>' + u.won(s.variable) + '</b>';
  function salesSheet(k) {
    const all = st.inRange(...st.monthRange(k)).filter((e) => e.type === 'sales'); const rows = st.actual(all); const s = st.month(k);
    const n = {}; rows.forEach((e) => { n[e.category] = (n[e.category] || 0) + 1; });
    const list = Object.entries(s.byS).sort((a, b) => b[1] - a[1]); const fut = all.filter((e) => e.date > u.today()).length; const dup = all.length - rows.length - fut;
    const note = (fut ? '예정 ' + fut + '건은 빼고 셈했어요. ' : '') + (dup ? '총매출로 적은 ' + dup + '건은 채널 매출과 겹쳐서 빼고 셈했어요.' : '');
    ui.sheet('<p class="muted" style="margin-top:0">' + rows.length + '건 · 모두 ' + u.won(s.sales) + '</p>' +
      (list.length ? '<div class="bars">' + list.map(([c, v]) => '<div class="bar-r"><div class="bl"><span>' + esc(c) + ' <small class="muted">' + n[c] + '건</small></span><b>' + u.man(v) + ' · ' + u.pct(v, s.sales) + '%</b></div><div class="bt"><i style="width:' + Math.max(2, v / list[0][1] * 100) + '%"></i></div></div>').join('') + '</div>' : '<p class="empty">이 달에는 적은 ' + (pocket() ? '들어온 돈이' : '매출이') + ' 없어요.</p>') +
      (note ? '<p class="muted small">' + note + '</p>' : '') +
      (all.length ? '<button class="btn soft block" data-act="cal-list" data-k="' + k + '" style="margin-top:16px">날짜별로 모두 보기</button>' : ''), { title: u.monthLabel(k) + ' ' + L().sales });
  }
  function netSheet(k) {
    const s = st.month(k); const l = L(); const own = !pocket() && s.personal;
    ui.sheet('<div class="kv net-kv" style="margin-top:0"><span>' + l.sales + '</span><b>' + u.won(s.sales) + '</b><span>' + (pocket() ? l.out : '가게 지출') + '</span><b>' + u.won(-s.store) + '</b><span class="tot">' + l.net + '</span><b class="tot' + (s.net < 0 ? ' down' : '') + '">' + u.won(s.net) + '</b>' +
      (!pocket() && s.sales && GC.slip.ready(u.today()) ? '<span>이익률</span><b>' + s.margin + '%</b>' : '') +
      (own ? '<span>개인 지출</span><b>' + u.won(-s.personal) + '</b><span class="tot">실제로 남은 돈</span><b class="tot' + (s.left < 0 ? ' down' : '') + '">' + u.won(s.left) + '</b>' : '') + '</div>' +
      (!pocket() && s.sales && !GC.slip.ready(u.today()) ? '<p class="slip-need"><b>이익률</b><br>' + GC.slip.NEED + '</p>' : '') +
      (s.store ? '<div class="panel" style="margin:16px 0 0"><h3>' + (pocket() ? '나간 돈' : '가게 지출') + ' 나눠 보기</h3><div class="kv">' + SPLIT(s) + '</div></div>' : '') +
      (s.plannedCount ? '<p class="muted small">앞으로 나갈 돈 ' + s.plannedCount + '건 ' + u.won(s.planned) + '은 아직 빼지 않았어요.</p>' : ''), { title: u.monthLabel(k) + ' ' + l.net });
  }
  const calView = () => { try { return localStorage.getItem('gcc.calView') === 'sticker' ? 'sticker' : 'money'; } catch (e) { return 'money'; } };
  const short = (v) => v >= 1e4 ? Math.round(v / 1e4) + '만' : u.comma(v);
  function daySheet(d) {
    const rows = S().ledger.filter((e) => e.date === d).sort((a, b) => (a.type === 'sales' ? 0 : 1) - (b.type === 'sales' ? 0 : 1));
    const sum = rows.reduce((a, e) => { if (e.type === 'sales') a.s += e.amount; else a.x += e.amount; return a; }, { s: 0, x: 0 });
    const cur = GC.bridge.dayGet(d);
    const html = '<div class="day-stk"><button class="day-stk-b" data-ds="pick" aria-label="' + (cur ? '이 날의 스티커 바꾸기' : '이 날에 스티커 붙이기') + '">' + (cur ? GC.bridge.stickerHtml(cur, 52) : '<span class="plus">+</span>') + '</button>' +
      '<div class="day-stk-t"><b>이 날의 스티커</b><div class="day-stk-a">' + (cur ? '<button class="btn sm ghost" data-ds="pick">바꾸기</button><button class="btn sm ghost" data-ds="del">떼기</button>' : '<button class="btn sm soft" data-ds="pick">스티커 붙이기</button>') + '</div>' +
      '<button class="link" data-ds="shop">스티커 샵 ' + ic('chev') + '</button></div></div>' +
      (hol(d) ? '<p class="muted" style="margin-top:0">' + esc(hol(d)) + '</p>' : '') +
      '<div class="sum3 two"><div><span>' + L().sales + '</span>' + u.fitB(u.won(sum.s)) + '</div><div><span>' + L().out + '</span>' + u.fitB(u.won(sum.x)) + '</div></div>' +
      (rows.length ? '<div class="panel">' + rows.map(itemRow).join('') + '</div>' : '<p class="empty">이 날은 아직 적은 것이 없어요.</p>') +
      '<button class="btn pri block" data-act="write-on" data-date="' + d + '">' + ic('pen') + ' 이 날 돈 적기</button>' +
      '<div class="field" style="margin-top:24px"><label>이 날의 일기 (300자까지)</label><textarea class="ta" id="diary" rows="4" maxlength="300" placeholder="예) 비가 와서 배달이 많았어요.">' + esc(S().diaries[d] || '') + '</textarea></div>' +
      '<button class="btn soft block" id="diarySave">일기 남기기</button>';
    const el = ui.sheet(html, { title: u.longDate(d) });
    const again = () => { ui.closeSheet(el); setTimeout(() => daySheet(d), 280); };
    el.addEventListener('click', (ev) => { const b = ev.target.closest('[data-ds]'); if (!b) return; const k = b.dataset.ds;
      if (k === 'shop') return GC.bridge.shop(b);
      if (k === 'del') { GC.bridge.daySet(d, ''); return again(); }
      if (window.soloStickers) soloStickers.openPicker({ title: '이 날의 스티커', current: cur, onPick: (v) => { GC.bridge.daySet(d, v); if (S().demo && v) ui.toast('견본이라 붙여 보기만 되고 저장되지 않아요'); again(); } }, b); });
    el.querySelector('#diarySave').onclick = () => { const v = el.querySelector('#diary').value.trim(); if (v) S().diaries[d] = v; else delete S().diaries[d]; st.save(); ui.toast(v ? '일기를 남겼어요' : '일기를 지웠어요'); ui.closeSheet(el); ui.refresh(); };
  }
  function itemRow(e) {
    const inc = e.type === 'sales';
    const fut = e.date > u.today();
    return '<button class="item' + (fut ? ' fut' : '') + '" data-act="detail" data-id="' + esc(e.id) + '">' + (pocket() && !inc ? GC.pocket.chip(e.category) : '') + '<div class="it"><b>' + (e.sticker ? '<span class="it-stk">' + GC.bridge.stickerHtml(e.sticker, 20) + '</span>' : '') + esc(e.category) + (fut ? '<span class="tag">예정</span>' : '') + (e.est ? '<span class="tag">어림</span>' : '') + (e.copiedFromMonth ? '<span class="tag">지난달처럼</span>' : '') + (e.rec ? '<span class="tag">매달</span>' : '') + (e.link ? '<span class="tag">링크</span>' : '') +
      (e.scope === 'personal' ? '<span class="tag p">개인</span>' : '') + (e.type === 'fixed' ? '<span class="tag">고정</span>' : '') + (e.by === 'pickle' ? '<span class="tag ai">AI</span>' : '') + (e.by === 'auto' ? '<span class="tag au">자동</span>' : '') + (e.by === 'sms' ? '<span class="tag au">문자</span>' : '') + (e.receipts && e.receipts.length ? '<span class="tag">영수증</span>' : '') + (e.src && GC.backfill.TAG(e.src) ? '<span class="tag bf">' + esc(GC.backfill.TAG(e.src)) + '</span>' : '') +
      '</b><span>' + esc(e.memo || u.dateLabel(e.date)) + '</span></div><span class="ia' + (inc ? ' gain' : '') + '">' + (inc ? '+' : '') + u.won(e.amount) + '</span></button>';
  }

  // ───────── 장부 내역 ─────────
  screens.list = {
    title: '장부 내역',
    render(p) {
      p.k = p.k || u.ym(u.today()); p.kind = p.kind || 'all'; p.q = p.q || '';
      return '<div class="search">' + ic('search') + '<input id="q" type="search" placeholder="항목이나 메모로 찾기 (예: 감자)" value="' + esc(p.q) + '" enterkeyhint="search"></div>' +
        '<div class="seg" role="group">' + [['all', '모두'], ['in', L().sales], ['out', pocket() ? L().out : '가게 지출'], ['personal', '개인']].filter((x) => !(pocket() && x[0] === 'personal')).map(([v, l]) => '<button data-act="list-kind" data-v="' + v + '" aria-pressed="' + (p.kind === v) + '">' + l + '</button>').join('') + '</div>' +
        '<div class="mnav" id="lm"><button data-act="list-m" data-d="-1" aria-label="이전">' + ic('back') + '</button><b data-act="mpick" data-y="1" role="button" tabindex="0">' + (p.q && p.all ? '모든 기간' : esc(u.monthLabel(p.k))) + '</b><button data-act="list-m" data-d="1" aria-label="다음 달">' + ic('back', 'flip') + '</button></div>' +
        (p.by ? '<button class="lcat" data-act="list-cat-off"><span><b>' + esc(p.by[1]) + '</b>만 보는 중</span><em>모두 보기</em></button>' : '') +
        (p.cat ? '<button class="lcat" data-act="list-cat-off">' + GC.pocket.chip(p.cat) + '<span><b>' + esc(p.cat) + '</b>만 보는 중</span><em>모두 보기</em></button>' : '') + '<div id="lr"></div>';
    },
    mount(el, p) {
      const draw = () => {
        const f = { kind: p.kind === 'personal' ? 'out' : p.kind === 'all' ? '' : p.kind, scope: p.kind === 'personal' ? 'personal' : p.kind === 'out' && !pocket() ? 'store' : '' };
        // v64.20 검색 중에도 기간 선택이 먹게: 「모든 기간」은 p.all 일 때만 (검색어를 처음 넣을 때 켜짐)
        if (!(p.q && p.all)) { const [a, b] = st.monthRange(p.k); f.from = a; f.to = b; }
        let rows = st.search(p.q, f);
        if (p.cat) rows = st.actual(rows).filter((e) => e.type !== 'sales' && e.category === p.cat); // v64.27 홈 항목 막대에서 온 목록: 합계가 막대와 같게 예정 줄은 뺌
        if (p.by) { const key = keyOf(p.by[0]); rows = st.actual(rows).filter((e) => e.type !== 'sales' && key(e) === p.by[1]); } // v64.51 품목군 · 거래처로 온 목록
        el.querySelector('#lm b').textContent = p.q && p.all ? '모든 기간' : u.monthLabel(p.k);
        const tIn = rows.filter((e) => e.type === 'sales').reduce((a, e) => a + e.amount, 0); const tOut = rows.filter((e) => e.type !== 'sales').reduce((a, e) => a + e.amount, 0);
        if (!rows.length) { el.querySelector('#lr').innerHTML = '<div class="empty">' + ic('search') + '<p>' + (p.q ? '"' + esc(p.q) + '" 글자가 들어간 내역이 ' + (p.all ? '' : '이 기간에는 ') + '없어요.' : p.by ? '이 기간에는 ' + esc(p.by[1]) + ' 지출이 없어요.' : p.cat ? '이 달에는 ' + esc(p.cat) + '에 쓴 돈이 없어요.' : '이 달에는 적은 것이 없어요.') + '</p></div>'; return; }
        let html = '<div class="sum3"><div><span>건수</span>' + u.fitB(rows.length + '건') + '</div><div><span>' + L().sales + '</span>' + u.fitB(u.man(tIn)) + '</div><div><span>' + L().out + '</span>' + u.fitB(u.man(tOut)) + '</div></div>';
        let cur = ''; let buf = '';
        rows.slice(0, 400).forEach((e) => { if (e.date !== cur) { if (buf) html += '<div class="panel">' + buf + '</div>'; buf = ''; cur = e.date; html += '<div class="day-h"><span>' + esc(u.dateLabel(e.date)) + (u.dateLabel(e.date).includes('월') ? '' : ' · ' + (+e.date.slice(5, 7)) + '월 ' + (+e.date.slice(8)) + '일') + '</span></div>'; } buf += itemRow(e); });
        if (buf) html += '<div class="panel">' + buf + '</div>';
        if (rows.length > 400) html += '<p class="muted small" style="text-align:center">앞의 400건만 보여 드려요. 찾는 말을 더 넣어 주세요.</p>';
        if (p.q && /식자재|감자|치즈|콜라|번|패티|소스|포장|컵/.test(p.q)) html += '<a class="btn soft block" target="_blank" rel="noopener" href="https://search.shopping.naver.com/search/all?query=' + encodeURIComponent(p.q) + '">' + ic('search') + ' "' + esc(p.q) + '" 최저가 찾아보기</a>';
        el.querySelector('#lr').innerHTML = html;
      };
      const q = el.querySelector('#q');
      let tm = 0; q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { const nq = q.value.trim(); if (!p.q && nq) p.all = true; else if (!nq) p.all = false; p.q = nq; draw(); }, 180); });
      draw();
      screens.list._draw = draw;
    }
  };

  // ───────── 지출 분석 ─────────
  // 지출 대분류: js/bench.js 로 옮김(경영 진단과 같은 분류를 씀)
  const groupOf = (cat) => GC.bench.groupOf(cat);

  // 항목 하나를 누르면: 그 안에서 어디에 썼는지 (메모·가게 이름으로 묶기)
  function catSheet(p, cat) {
    const [a, b] = st.monthRange(p.k);
    const rows = st.actual(st.inRange(a, b)).filter((e) => e.type !== 'sales' && e.category === cat && (p.sc === 'personal' ? e.scope === 'personal' : e.scope !== 'personal'));
    const g = {}; rows.forEach((e) => { const m = String(e.memo || '').split(' · ').pop().trim() || '메모 없음'; (g[m] = g[m] || { v: 0, n: 0 }); g[m].v += e.amount; g[m].n++; });
    const list = Object.entries(g).sort((x, y) => y[1].v - x[1].v); const tot = rows.reduce((s, e) => s + e.amount, 0); const top = list.length ? list[0][1].v : 1;
    ui.sheet('<p class="muted">' + esc(u.monthLabel(p.k)) + ' · ' + rows.length + '건 · ' + u.won(tot) + '</p><div class="bars" style="margin-top:16px">' +
      list.slice(0, 10).map(([m, o]) => '<div class="bar-r alt"><div class="bl"><span>' + esc(m) + ' <small class="muted">' + o.n + '건</small></span><b>' + u.man(o.v) + ' · ' + u.pct(o.v, tot) + '%</b></div><div class="bt"><i style="width:' + Math.max(2, o.v / top * 100) + '%"></i></div></div>').join('') + '</div>' +
      (list.length > 10 ? '<p class="muted small">그 밖에 ' + (list.length - 10) + '곳이 더 있어요.</p>' : '') +
      '<button class="btn soft block" data-act="go-list-q" data-q="' + esc(cat) + '" data-k="' + esc(p.k) + '" style="margin-top:16px">' + esc(cat) + ' 내역 모두 보기</button>', { title: cat });
  }

  // ── v64.51 품목군별 · 거래처별 ── 장부는 그대로 두고 js/items.js 가 그때그때 묶는다
  const I = GC.items;
  const VIEWS = [['group', '품목군별'], ['vendor', '거래처별'], ['cat', '항목별']];
  const keyOf = (v) => (v === 'group' ? I.itemGroupOf : v === 'vendor' ? I.vendorOf : (e) => e.category);
  const inSc = (p) => (e) => e.type !== 'sales' && (p.sc === 'personal' ? e.scope === 'personal' : e.scope !== 'personal');
  const anRows = (p, a, b) => st.actual(st.inRange(a, b)).filter(inSc(p));
  // 줄들 → [[이름, 금액, 건수]] 큰 순서. 「거래처 미기록」은 맨 뒤
  function tally(rows, key) {
    const g = {}; rows.forEach((e) => { const o = g[key(e)] = g[key(e)] || [key(e), 0, 0]; o[1] += e.amount; o[2]++; });
    return Object.values(g).sort((a, b) => (a[0] === I.NONE) - (b[0] === I.NONE) || b[1] - a[1]);
  }
  const sheetBars = (h, rows, key, tot) => { const l = tally(rows, key); const max = Math.max(...l.map((x) => x[1]), 1);
    return '<h3 class="an-h">' + h + '</h3><div class="bars">' + l.slice(0, 12).map(([n, v, c]) => '<div class="bar-r alt"><div class="bl"><span>' + esc(n) + ' <small class="muted">' + c + '건</small></span><b>' + u.man(v) + ' · ' + u.pct(v, tot) + '%</b></div><div class="bt"><i style="width:' + Math.max(2, v / max * 100) + '%"></i></div></div>').join('') + '</div>' +
      (l.length > 12 ? '<p class="muted small">그 밖에 ' + (l.length - 12) + '가지가 더 있어요.</p>' : ''); };
  // 품목군 · 거래처 하나를 누르면
  function pickSheet(p, name) {
    const rows = anRows(p, ...st.monthRange(p.k)).filter((e) => keyOf(p.v)(e) === name); const tot = rows.reduce((s, e) => s + e.amount, 0);
    ui.sheet('<p class="muted">' + esc(u.monthLabel(p.k)) + ' · ' + rows.length + '건 · ' + u.won(tot) + '</p>' +
      (p.v === 'group' ? sheetBars('항목별', rows, keyOf('cat'), tot) + sheetBars('거래처별', rows, I.vendorOf, tot) : sheetBars('품목군별', rows, I.itemGroupOf, tot)) +
      '<button class="btn soft block" data-act="go-list-by" data-v="' + p.v + '" data-q="' + esc(name) + '" style="margin-top:16px">내역 모두 보기</button>', { title: name });
  }

  screens.analysis = {
    title: '지출 분석',
    render(p) {
      p.k = p.k || u.ym(u.today()); p.sc = p.sc || 'store'; p.v = pocket() ? 'cat' : p.v || 'group';
      const cmp = st.compare(p.k); const s = cmp.cur; // 이번 달이면 지난달 같은 날까지와 견줌
      const total = p.sc === 'store' ? s.store : s.personal;
      const [ra, rb] = st.monthRange(p.k); const inR = st.inRange(ra, rb); const mine = anRows(p, ra, rb);
      const rows = tally(mine, keyOf(p.v)); const prevSrc = {}; tally(anRows(p, ...cmp.prevRange), keyOf(p.v)).forEach(([n, v]) => { prevSrc[n] = v; });
      const futN = inR.filter((e) => e.date > u.today() && e.type !== 'sales').length;
      const PL = p.k.length === 4 ? '지난해' : '지난달';
      let html = '<div class="mnav"><button data-act="an-m" data-d="-1" aria-label="이전">' + ic('back') + '</button><b data-act="mpick" data-y="1" role="button" tabindex="0">' + esc(u.monthLabel(p.k)) + '</b><button data-act="an-m" data-d="1" aria-label="다음 달">' + ic('back', 'flip') + '</button></div>' +
        (pocket() ? '' : '<div class="seg">' + [['store', '가게 지출'], ['personal', '개인 지출']].map(([v, l]) => '<button data-act="an-sc" data-v="' + v + '" aria-pressed="' + (p.sc === v) + '">' + l + '</button>').join('') + '</div>' +
          '<div class="seg an-v" role="group" aria-label="묶어 보기">' + VIEWS.map(([v, l]) => '<button data-act="an-v" data-v="' + v + '" aria-pressed="' + (p.v === v) + '">' + l + '</button>').join('') + '</div>');
      if (!rows.length) return html + '<div class="empty">' + ic('pie') + '<p>' + (p.k.length === 4 ? '이 해에는 ' : '이 달에는 ') + (p.sc === 'store' ? '가게' : '개인') + ' 지출이 없어요.</p></div>';
      const top = esc(rows[0][0]); const max = Math.max(...rows.map((r) => r[1]), 1);
      html += '<section class="card-s" style="min-height:0"><div class="eyebrow">모두 ' + u.won(total) + '</div><h2>' + (p.v !== 'vendor' ? '<b>' + top + '</b>에 가장 많이 쓰셨어요.' : rows[0][0] === I.NONE ? '아직 거래처를 적은 지출이 없어요.' : '<b>' + top + '</b>에서 가장 많이 사셨어요.') + '</h2>' +
        '<div class="bars">' + rows.map(([n, v, cnt]) => { const pv = prevSrc[n] || 0; const dv = v - pv;
          const diff = p.v === 'vendor' ? '' : pv && Math.abs(dv) >= 10000 ? ' <small class="' + (dv > 0 ? 'down' : 'up') + '">' + PL + '보다 ' + u.man(Math.abs(dv)) + ' ' + (dv > 0 ? '더 썼어요' : '덜 썼어요') + '</small>' : (!pv && cmp.prev.count ? ' <small class="muted">' + PL + '엔 없었어요</small>' : '');
          return '<button class="bar-r tap" data-act="' + (p.v === 'cat' ? 'an-cat' : 'an-pick') + '" data-c="' + esc(n) + '"><div class="bl"><span>' + (pocket() ? GC.pocket.chip(n) : '') + esc(n) + ' <small class="muted">' + cnt + '건</small>' + diff + '</span><b>' + u.man(v) + ' · ' + u.pct(v, total) + '%</b></div><div class="bt"><i data-w="' + Math.max(2, v / max * 100) + '"' + (pocket() ? ' style="background:' + GC.pocket.style(n).c + '"' : '') + '></i></div></button>'; }).join('') + '</div><p class="muted small" style="margin:12px 0 0">' +
        (p.v === 'cat' ? '항목을 누르시면 그 안에서 어디에 썼는지 보여 드려요.' : p.v === 'group' ? '누르시면 어떤 항목을 어느 거래처에서 샀는지 보여 드려요.' : '누르시면 그 거래처에서 무엇을 샀는지 보여 드려요.<br>메모 맨 앞에 [거래처]로 적힌 지출부터 거래처별로 묶여요.') + '</p>' + (futN ? '<p class="muted small" style="margin:12px 0 0">앞으로 나갈 돈 ' + futN + '건은 빼고 셈했어요.</p>' : '') + '</section>';
      if (p.sc === 'store' && !pocket()) html += '<section class="panel" style="margin-top:16px"><h3>고정비 · 변동비</h3><div class="kv">' + SPLIT(s) + '</div></section>';
      if (!pocket()) { // 용돈기입장은 항목이 이미 큰 분류
        const cats = tally(mine, keyOf('cat')); const gr = {}; cats.forEach(([n, v]) => { const g = groupOf(n); gr[g] = (gr[g] || 0) + v; });
        const gl = Object.entries(gr).sort((x, y) => y[1] - x[1]);
        if (cats.length > 3 && gl.length > 1) html += '<section class="panel" style="margin-top:16px;padding-bottom:12px"><h3>크게 나눠 보면</h3><div class="bars" style="margin-top:12px">' + gl.map(([n, v]) => '<div class="bar-r alt"><div class="bl"><span>' + esc(n) + '</span><b>' + u.man(v) + ' · ' + u.pct(v, total) + '%</b></div><div class="bt"><i data-w="' + Math.max(2, v / gl[0][1] * 100) + '"></i></div></div>').join('') + '</div></section>';
      }
      if (p.sc === 'store' && !pocket()) {
        const food = mine.filter(I.isFood); const g = st.itemGroups(food).filter(([n]) => I.FOOD.includes(n) || n === I.REST);
        if (g.length) {
          const mixed = food.filter((e) => I.split(e).mixed).length;
          html += '<section class="panel an-food" style="margin-top:16px;padding-bottom:12px"><h3>재료비를 메모로 나눠 보면</h3><div class="bars" style="margin-top:12px">' + g.map(([n, v]) => '<div class="bar-r alt"><div class="bl"><span>' + esc(n) + '</span><b>' + u.man(v) + '</b></div><div class="bt"><i data-w="' + Math.max(2, v / g[0][1] * 100) + '"></i></div></div>').join('') + '</div>' +
            '<p class="muted small">메모에 "감자튀김 40,200원, 콜라 36,670원"처럼 적어 두시면 적힌 금액대로 나눠 드려요.</p>' +
            (mixed ? '<p class="muted small">금액 없이 섞여 적힌 ' + mixed + '건은 첫 품목으로 넣었어요 — 한 품목군씩 나눠 적으면 더 정확해요.</p>' : '') + '</section>';
        }
      }
      return html;
    },
    mount(el) {
      setTimeout(() => $$('.bt i', el).forEach((b) => { b.style.width = b.dataset.w + '%'; }), 60);
    }
  };

  // ───────── 설정 ─────────
  screens.settings = {
    title: '설정',
    render() {
      const pr = S().prefs; const c = cfg();
      const seg = (k, opts, v) => '<div class="seg">' + opts.map(([val, l]) => '<button data-act="pref" data-k="' + k + '" data-v="' + val + '" aria-pressed="' + (String(v) === String(val)) + '">' + l + '</button>').join('') + '</div>';
      const cloud = GC.cloud && GC.cloud.on(); const me = cloud && GC.cloud.who();
      const acct = !cloud ? '' : '<div class="panel"><h3>계정</h3>' + (me
        ? '<div class="item"><div class="acct"><span class="av">' + esc((me.name || me.email || '나').slice(0, 1)) + '</span><div class="it"><b>' + esc(me.name || '내 계정') + '</b><span>' + esc(me.kakao ? '카카오 계정 · 문의 번호 ' + me.uid : me.email) + '</span></div></div></div>' +
          '<p class="muted small" style="margin:8px 0 12px">장부가 계정에 저장돼요. 휴대폰 · 컴퓨터 · 피클이 같은 장부를 봐요.</p>' +
          (me.kakao || !window.soloSns ? '' : kakao('link-kakao', '카카오 연결') + '<p class="muted small" style="margin:8px 0 12px">연결하면 카카오로 로그인해도 지금 이 장부가 열려요.</p>') +
          '<button class="item" data-act="logout"><div class="it"><b>로그아웃</b><span>이 기기의 사본만 지우고, 계정 장부는 그대로 둬요</span></div>' + ic('chev') + '</button>'
        : '<p style="margin:8px 0 12px">로그인하시면 장부가 계정에 저장돼서, 휴대폰을 바꿔도 그대로예요.</p><button class="btn pri block" data-act="login" style="margin-bottom:8px">' + G() + '구글 계정으로 로그인</button><div style="margin-bottom:16px">' + kakao() + '</div>') + '</div>';
      return acct + '<div class="panel"><h3>화면 · 글씨</h3>' +
        '<div class="switch"><span>글씨 크기</span>' + seg('font', [['m', '보통'], ['l', '크게'], ['xl', '아주 크게']], pr.font) + '</div>' +
        '<button class="switch tf-open" data-act="typeface"><span>글씨체</span><span class="tf-now"><b>' + esc(GC.typeface.name(pr.typeface)) + '</b>' + ic('chev') + '</span></button>' +
        '<div class="switch"><span>화면 밝기</span>' + seg('theme', [['light', '밝게'], ['dark', '어둡게']], pr.theme === 'dark' ? 'dark' : 'light') + '</div>' +
        '<div class="switch"><span>움직이는 효과</span>' + seg('motion', [[true, '켜기'], [false, '끄기']], pr.motion) + '</div></div>' +
        GC.push.panel() +
        (pocket() ? pocketPanel(c) : '<div class="panel"><h3>가게</h3>' +
        '<button class="item" data-act="setup-edit"><div class="it"><b>가게 정보 바꾸기</b><span>' + esc(c.name + ' · ' + c.industryName) + '</span></div>' + ic('chev') + '</button>' +
        '<button class="item" data-act="region-pick"><div class="it"><b>지역</b><span>' + esc(GC.bench.regionLabel(c.region) || '전국 평균(아직 고르지 않았어요)') + '</span></div>' + ic('chev') + '</button>' +
        '<button class="item" data-act="owner-pay"><div class="it"><b>사장님 인건비 기준</b><span>' + esc(ownerSum()) + '</span></div>' + ic('chev') + '</button>') +
        '<button class="item" data-act="goal"><div class="it"><b>' + (pocket() ? '모을 돈 정하기' : '매출 목표 정하기') + '</b><span>' + (c.goal ? u.man(c.goal) : '아직 정하지 않았어요') + '</span></div>' + ic('chev') + '</button>' +
        '<button class="item" data-act="go" data-to="cats"><div class="it"><b>항목 정리</b><span>' + (pocket() ? '들어온 돈 ' + c.sales.length + ' · 매달 나가는 돈 ' + GC.pocket.fixedList(c).length + ' · 자주 쓰는 곳 ' + c.variable.length : '매출 ' + c.sales.length + ' · 고정비 ' + c.fixed.length + ' · 변동비 ' + c.variable.length) + '가지</span></div>' + ic('chev') + '</button>' +
        '<div class="switch"><span>장부 방식</span><div class="seg"><button data-act="mode" data-v="pro" aria-pressed="' + (c.mode !== 'pocket') + '">가게 장부</button><button data-act="mode" data-v="pocket" aria-pressed="' + (c.mode === 'pocket') + '">용돈기입장</button></div></div></div>' +
        '<div class="panel"><h3>데이터</h3>' +
        '<button class="item" data-act="export-xlsx"><div class="it"><b>엑셀로 받기</b><span>장부 전체를 엑셀 파일로</span></div>' + ic('download') + '</button>' +
        '<button class="item" data-act="backup-save"><div class="it"><b>장부 파일로 보관하기</b><span>' + (S().seen.backupAt ? '마지막 보관 ' + esc(u.dateLabel(S().seen.backupAt)) : '휴대폰을 바꾸거나 지워질 때를 대비해요') + '</span></div>' + ic('download') + '</button>' +
        '<button class="item" data-act="backup-load"><div class="it"><b>보관한 파일 불러오기</b><span>보관해 둔 장부 파일로 되살려요</span></div>' + ic('upload') + '</button>' +
        (S().cloud ? '' : '<button class="item" data-act="redemo"><div class="it"><b>견본 데이터 다시 채우기</b><span>견본 가게로 처음부터 둘러봐요</span></div>' + ic('chev') + '</button>') +
        (GC.backfill.filledCount() ? '<button class="item" data-act="bf-wipe"><div class="it"><b>채운 지난 장부 지우기</b><span>지난 장부 채우기로 넣은 ' + GC.backfill.filledCount() + '건만 지워요</span></div>' + ic('chev') + '</button>' : '') +
        (S().cloud ? '' : '<button class="item" data-act="wipe"><div class="it"><b style="color:var(--warn)">모두 지우고 처음부터</b><span>이 기기에 적은 것을 모두 지워요</span></div>' + ic('chev') + '</button>') + '</div>' +
        '<div class="panel"><h3>도움</h3>' +
        '<button class="item" data-act="go" data-to="inlet"><div class="it"><b>자동 연결</b><span>' + (pocket() ? '카드 문자가 오면 바로 들어와요' : '포스 · 배달앱 · 메일은 피클이, 카드 문자는 휴대폰에서 바로') + '</span></div>' + ic('chev') + '</button>' +
        '<button class="item" data-act="go" data-to="help"><div class="it"><b>사용 설명서</b><span>무엇을 어떻게 하는지</span></div>' + ic('chev') + '</button>' +
        '<button class="item" data-act="go" data-to="origin"><div class="it"><b>더 많은 기능</b><span>초대 · 이용권, 커뮤니티, 3D 가게, 꾸미기, 스티커, 구글 시트, 언어</span></div>' + ic('chev') + '</button></div>' +
        '<p class="foot">가게콕핏 새 버전 1.0<br>' + (S().cloud ? '장부는 내 계정에 저장돼요' : S().demo ? '견본 가게예요. 적으신 내용은 이 기기 안에만 남아요' : '적으신 내용은 이 기기 안에만 남아요') + '</p>';
    },
    mount() { GC.push.sync(); }
  };

  // v64.14 용돈기입장 설정: 호칭 · 한 달 예산 · 매달 나가는 돈 · 인터뷰 다시 하기
  function pocketPanel(c) {
    const P = GC.pocket; const fa = P.fixedAmtSum(c); const it = (act, b, sp) => '<button class="item" data-act="' + act + '"><div class="it"><b>' + b + '</b><span>' + esc(sp) + '</span></div>' + ic('chev') + '</button>';
    return '<div class="panel pk-set"><h3>내 용돈기입장</h3>' +
      it('pk-nick', '호칭', P.nick(c) ? P.callName(c) : '아직 없어요 · 지금은 회원님') +
      it('pk-budget', '한 달 예산', c.budget ? u.man(c.budget) : '아직 정하지 않았어요') +
      it('fx-manage', '매달 나가는 돈', fa ? Object.keys(c.fixedAmt).length + '가지 · ' + u.won(fa) : '금액 넣기') +
      it('pk-redo', '용돈기입장 인터뷰 다시 하기', '호칭 · 예산 · 매달 나가는 돈을 한 번에') +
      (GC.bridge.pocketMode() ? it('pk-connect', '내 비서(피클)한테 연결하기', '피클에게 보낼 글 보기 · 다시 보내기') : '');
  }

  // ───────── 사용 설명서 ─────────
  screens.help = {
    title: '사용 설명서',
    render: () => '<div class="prose">' +
      '<h3>이 앱은 이렇게 쓰세요</h3><p>처음 화면에서 "무엇을 도와드릴까요?" 아래 버튼 하나만 누르시면 돼요. 그다음은 제가 한 가지씩 여쭤볼게요.</p>' +
      '<h3>돈 적기</h3><ol><li>"돈 적기"를 누르세요.</li><li>매출인지 지출인지 고르세요.</li><li>어디서 들어왔는지, 어디에 썼는지 고르세요.</li><li>금액을 누르세요. "+1만" 같은 버튼으로 빨리 넣을 수 있어요.</li><li>날짜를 고르고, 메모는 있으면 적으세요.</li><li>마지막 확인 화면에서 "장부에 적기"를 누르면 끝이에요.</li></ol>' +
      '<p>자주 적는 것은 첫 질문 아래 "지난번처럼 적기"를 누르시면 금액까지 채워져요.</p>' +
      '<h3>지난 장부 채우기</h3><p>장부가 아직 가벼우면 첫 화면에서 "지난 내역도 함께 채워 볼까요?"라고 여쭤요. 포스 매출, 메일 영수증, 알려 주신 고정비, 카드 문자, 기억나는 지출을 골라 주시면 한 번에 채워 드려요. 이미 적힌 것과 겹치는 건 빼고, 채운 줄에는 표시가 남아서 설정에서 한 번에 지울 수 있어요. 포스와 메일 영수증은 피클 자동 입력이 날마다 채워요.</p>' +
      '<h3>현황 보기</h3><p>"이번 달 현황 보기"를 누르시면 기간을 여쭤본 뒤, 매출 · 지출 · 남은 돈 · 이달 말 예상을 한 장씩 보여 드려요.</p>' +
      '<h3>어제 매출 확인</h3><p>매출 칸마다 어제 돈이 적혔는지 봐 드려요. 빠진 곳은 바로 이어서 적을 수 있어요.</p>' +
      '<h3>영수증 · 카드내역</h3><p>영수증 사진을 붙이거나, 홈택스 · 카드사 엑셀 파일을 올리시면 지출로 한 번에 옮겨 드려요. 같은 건은 두 번 적지 않아요.</p>' +
      '<h3>고치거나 지우기</h3><p>"장부 내역"에서 한 건을 누르면 고치기와 지우기가 나와요. 적거나 고치거나 지운 뒤에도 바로 "되돌리기"를 누르시면 이전으로 돌아가요.</p>' +
      '<h3>한 칸에 여러 건 적기</h3><p>첫 화면 칸에 ' + (pocket() ? '"어제 편의점 4500원, 버스 1500원"' : '"어제 홀 85만 배민 32만, 마트에서 양파 3만 5천원"') + '처럼 적으시면 여러 건을 나눠서 보여 드려요. 카드 승인 · 취소 문자 여러 통을 통째로 붙여 넣으셔도 돼요.</p>' +
      '<h3>글씨가 작으면</h3><p>설정에서 글씨 크기를 "크게"나 "아주 크게"로 바꾸세요.</p></div>'
  };

  // ───────── 달 · 해 고르기 (가운데 "12월"을 누르면) ─────────
  function monthPickHtml(yr, cur, yearOk, allOk) {
    const t = u.today(); const ty = t.slice(0, 4);
    const ys = new Set(S().ledger.map((e) => e.date.slice(0, 4))); ys.add(ty);
    const home = ui.current().name === 'home', now = u.ym(t), lo = home && firstYm(now); // v64.52 홈에서는 첫 기록 달 ~ 이번 달만
    const min = Math.min(...[...ys].map(Number)), max = home ? +ty : Math.max(+ty, ...[...ys].map(Number));
    return '<div class="ypick"><button class="bar-b" data-act="mpick-y" data-yr="' + (+yr - 1) + '" data-yo="' + (yearOk ? 1 : 0) + '"' + (+yr <= min ? ' disabled' : '') + ' aria-label="지난해">' + ic('back') + '</button><b>' + yr + '년</b><button class="bar-b" data-act="mpick-y" data-yr="' + (+yr + 1) + '" data-yo="' + (yearOk ? 1 : 0) + '"' + (+yr >= max ? ' disabled' : '') + ' aria-label="다음 해">' + ic('back', 'flip') + '</button></div>' +
      '<div class="mgrid">' + Array.from({ length: 12 }, (_, i) => { const k = yr + '-' + u.pad(i + 1); const has = st.inRange(k + '-01', k + '-31').length;
        return '<button class="mcell' + (k === cur ? ' on' : '') + (has ? ' has' : '') + '" data-act="mpick-go" data-k="' + k + '"' + (home && (k > now || k < lo) ? ' disabled' : '') + '>' + (i + 1) + '월</button>'; }).join('') + '</div>' +
      (yearOk ? '<button class="btn soft block" data-act="mpick-go" data-k="' + yr + '"' + (cur === yr ? ' aria-pressed="true"' : '') + '>' + yr + '년 전체 보기</button>' : '') +
      (allOk ? '<button class="btn ghost block" data-act="mpick-all" style="margin-top:8px">모든 기간 보기</button>' : '');
  }
  function monthPick(p, yearOk) {
    const yr = (p.k || u.ym(u.today())).slice(0, 4);
    ui.sheet(monthPickHtml(yr, p.k || u.ym(u.today()), yearOk, !!p.q), { title: '언제를 볼까요?' });
  }

  // ───────── 공통 동작 ─────────
  function act(a, b) {
    const p = ui.current() ? ui.current().p : {};
    if (a.startsWith('go:')) return ui.go(a.slice(3), {});
    switch (a) {
      case 'back': return ui.back();
      case 'home': return ui.home();
      case 'go': return ui.go(b.dataset.to, {});
      case 'setup': return GC.flows.setup();
      case 'login': return GC.app.login();
      case 'push-set': case 'push-test': case 'push-check': case 'push-card': return GC.push.act(a, b);
      case 'login-kakao': case 'link-kakao': return soloSns.start({ intent: a === 'link-kakao' ? 'link' : 'login', onErr: ui.toast });
      case 'logout': return ui.confirmBox('로그아웃할까요? 이 기기의 사본만 지우고 계정 장부는 그대로 둬요.', '로그아웃', '그대로 두기', () => GC.app.logout());
      case 'setup-edit': return pocket() ? GC.flows.pocketSetup({ edit: true }) : GC.flows.setup({ edit: true });
      case 'pk-setup': return GC.flows.pocketSetup();
      case 'pk-redo': return GC.flows.pocketSetup({ edit: true });
      case 'pk-nick': return GC.pocket.editNick();
      case 'pk-connect': return GC.pocket.connect();
      case 'pk-out': return GC.flows.write({ kind: 'out', scope: 'store' });
      case 'pk-cat': return ui.go('list', { k: u.ym(u.today()), kind: 'out', cat: b.dataset.c });
      case 'list-cat-off': delete p.cat; delete p.by; return ui.refresh();
      case 'pk-budget': return GC.pocket.editBudget();
      case 'pk-fixed': return GC.flows.fixedAmounts();
      case 'demo': st.startDemo(); GC.auto.primeDemo(); GC.app.applyPrefs(); ui.home(); setTimeout(() => ui.toast(pocket() ? '견본 용돈기입장이에요. 마음껏 눌러 보세요' : '견본 가게예요. 마음껏 눌러 보세요'), 600); return;
      case 'write': return GC.flows.write({});
      case 'more': return moreSheet();
      case 'backfill': return GC.backfill.start();
      case 'bf-wipe': return ui.confirmBox('지난 장부 채우기로 넣은 ' + GC.backfill.filledCount() + '건을 지울까요?', '지우기', '그대로 두기', () => { const n = GC.backfill.removeBatch(); ui.toast(n + '건을 지웠어요.'); ui.refresh(); }, true);
      case 'q-mic': return quickMic(b);
      case 'write-on': ui.closeSheet(); return GC.flows.write({ date: b.dataset.date });
      case 'brief': return askPeriod();
      case 'yday': return GC.tools.yesterdaySheet();
      case 'yday-fill': return GC.flows.fillYesterday();
      case 'yday-pickle': return GC.tools.shareYesterdayPickle();
      case 'yday-off': { const d = u.addDays(u.today(), -1); S().closed = Object.assign({}, S().closed, { [d]: 1 }); st.save(); ui.refresh(); return ui.toast('어제는 쉬신 날로 적어 둘게요'); }
      case 'fixed-all': if (b && b.closest('.fx-in')) ui.closeSheet(); return GC.flows.fixedAll(b && b.dataset.m);
      case 'fixed-in': { const n = st.fixedDue(u.ym(u.today())).length;
        return ui.sheet('<div class="choices fx-in">' + choice('fixed-all', 'receipt', '지난달 고정비 불러오기', n ? '아직 안 적은 ' + n + '건을 한 번에' : '지난달 고정비를 이번 달로') +
          choice('fixed-write', 'pen', '고정비·예정 지출 직접 넣기', '날짜에서 「다른 날」을 고르면 앞으로 낼 날도 넣을 수 있어요') +
          choice('fx-manage', 'list', '고정비 관리', '등록한 고정비를 보고 종료할 수 있어요') + '</div>', { title: '고정비·예정 지출 넣기' }); }
      case 'fx-manage': if (b && b.closest('.fx-in')) ui.closeSheet(); return GC.flows.fixedManage();
      case 'fx-end': return GC.flows.fixedEnd(b.dataset.c, b.dataset.s);
      case 'fx-new': ui.closeSheet(); return GC.flows.fixedNew();
      case 'fx-amt': ui.closeSheet(); return GC.flows.fixedAmounts();
      case 'staff': ui.closeSheet(); return GC.staff.sheet();
      case 'staff-on': return GC.staff.connect();
      case 'staff-off': return GC.staff.off();
      case 'slip': return GC.slip.open(b.dataset.g, homeYm(p));
      case 'rec-on': { const h = st.recHint(); if (!h) return ui.refresh(); let r; const k = st.track(() => { r = st.addRule(h); }); ui.refresh();
        return ui.undoToast(u.josa(h.category, '을', '를') + ' 매달 ' + h.day + '일에 저절로 적을게요', () => { k.undo(); st.dropRule(r.id); }); }
      case 'rec-no': { const h = st.recHint(); if (h) { const A = GC.auto._A(); A.recNo = Object.assign({}, A.recNo, { [h.category]: u.ym(u.today()) }); st.save(); } return ui.refresh(); }
      case 'fixed-write': ui.closeSheet(); return GC.flows.write({ kind: 'out', scope: 'store' });
      case 'fixed-copy': { const k = (p && p.k && p.k.length === 7) ? p.k : u.ym(u.today()); return GC.flows.fixedAll(k); }
      case 'nudge-later': { const k = 'nudge-' + u.today(); S().seen[k] = (S().seen[k] || []).concat(b.dataset.n); st.save(); return ui.refresh(); }
      case 'intake': return GC.tools.intake();
      case 'goal': return GC.flows.goal();
      case 'story': return story(+b.dataset.d);
      case 'cal-in': return salesSheet(p.k);
      case 'cal-out': return ui.go('analysis', { k: p.k, sc: 'store' });
      case 'cal-net': return netSheet(p.k);
      case 'cal-list': ui.closeSheet(); return ui.go('list', { k: b.dataset.k, kind: 'in' });
      case 'day': return daySheet(b.dataset.date);
      case 'detail': return GC.tools.detail(b.dataset.id);
      case 'home-m': return homeGo(p, (+b.dataset.d > 0 ? u.nextYm : u.prevYm)(homeYm(p)));
      case 'mpick': return monthPick(p, !!b.dataset.y);
      case 'mpick-go': ui.closeSheet(); if (ui.current().name === 'home') return homeGo(p, b.dataset.k); p.k = b.dataset.k; p.all = false; return ui.refresh();
      case 'mpick-all': ui.closeSheet(); p.all = true; return ui.refresh();
      case 'mpick-y': { const sh = b.closest('.sh-body'); if (sh) sh.innerHTML = monthPickHtml(b.dataset.yr, p.k || u.ym(u.today()), b.dataset.yo === '1', !!p.q); return; }
      case 'cal-view': try { localStorage.setItem('gcc.calView', b.dataset.v); } catch (e) { /* 무시 */ } return ui.refresh();
      case 'stk-shop': return GC.bridge.shop(b);
      case 'board': return GC.bridge.act('board');
      case 'cal-m': p.k = (+b.dataset.d > 0 ? u.nextYm : u.prevYm)(p.k); return ui.refresh();
      case 'list-m': p.all = false; p.k = (+b.dataset.d > 0 ? u.nextYm : u.prevYm)(p.k); return ui.refresh();
      case 'list-kind': p.kind = b.dataset.v; delete p.cat; delete p.by; return ui.refresh();
      case 'an-m': p.k = (+b.dataset.d > 0 ? u.nextYm : u.prevYm)(p.k); return ui.refresh();
      case 'an-sc': p.sc = b.dataset.v; return ui.refresh();
      case 'an-v': p.v = b.dataset.v; return ui.refresh();
      case 'an-pick': return pickSheet(p, b.dataset.c);
      case 'go-list-by': ui.closeSheet(); return ui.go('list', { k: p.k, kind: p.sc === 'personal' ? 'personal' : 'out', by: [b.dataset.v, b.dataset.q] });
      case 'an-cat': return catSheet(p, b.dataset.c);
      case 'go-list-q': ui.closeSheet(); return ui.go('list', { k: b.dataset.k.length === 4 ? u.ym(u.today()) : b.dataset.k, q: b.dataset.q, all: true });
      case 'typeface': return GC.typeface.open();
      case 'bench': return GC.bench.openSheet();
      case 'menu-ins': return GC.bench.menuSheet();
      case 'region-pick': return regionPick(b);
      case 'owner-pay': return ownerPick(b);
      case 'fixed-amt': return GC.flows.fixedAmounts();
      case 'pref': { const v = b.dataset.v; S().prefs[b.dataset.k] = v === 'true' ? true : v === 'false' ? false : v; st.save(); GC.app.applyPrefs(); return ui.refresh(); }
      case 'mode': cfg().mode = b.dataset.v; st.save(); ui.toast(b.dataset.v === 'pocket' ? '용돈기입장 모양으로 바꿨어요' : '가게 장부 모양으로 바꿨어요'); ui.refresh();
        if (b.dataset.v === 'pocket' && !S().demo && GC.pocket.needsSetup()) GC.flows.pocketSetup(); // v64.14 처음 고르면 인터뷰
        return;
      case 'export-xlsx': return GC.tools.exportPick();
      case 'redemo': return ui.confirmBox('지금 적힌 것을 지우고 견본 가게로 다시 채울까요?', '다시 채우기', '그대로 두기', () => { st.startDemo(); ui.home(); ui.toast('견본 데이터를 다시 채웠어요'); });
      case 'wipe': return ui.confirmBox('이 기기에 적은 것을 모두 지울까요? 되돌릴 수 없어요.', '모두 지우기', '그대로 두기', () => { st.reset(); GC.app.start(); }, true);
    }
    if (GC.tools.act && GC.tools.act(a, b, p)) return;
    if (GC.extras && GC.extras.act(a, b, p)) return;
    if (GC.auto && GC.auto.act(a, b, p)) return;
    if (GC.bridge && GC.bridge.act(a, b, p)) return;
  }

  // v64.17 지역 고르기 — 설정 · [판단 기준] 창에서. 권역별 외식업 전체 값을 「지역 참고」로 보여 줌
  function regionPick(b) {
    const back = !!(b && b.closest('.sh-wrap')); // [판단 기준] 창에서 열었으면 고른 뒤 다시 열어 바뀐 값이 바로 보이게
    const cur = cfg().region || '';
    const el = ui.sheet('<p class="muted small" style="margin:0 0 12px">고르시면 [판단 기준]에 그 지역 평균을 함께 보여 드려요.</p><div class="pills grid2">' +
      GC.bench.REGIONS.map((r) => ui.pill('region', r.key, r.name, cur, r.sub)).join('') + '</div>' +
      '<div class="pills col" style="margin-top:8px">' + ui.pill('region', '', '전국 평균으로 보기', cur, '지역 없음') + '</div>', { title: '가게 지역' });
    el.addEventListener('click', (e) => {
      const p = e.target.closest('[data-pick="region"]'); if (!p) return;
      cfg().region = p.dataset.val; st.save(); ui.closeSheet(el); if (back) ui.closeSheet();
      ui.toast(p.dataset.val ? GC.bench.regionOf(p.dataset.val).name + ' 기준을 함께 보여 드릴게요' : '전국 평균으로 보여 드릴게요'); ui.refresh();
      if (back) setTimeout(() => GC.bench.openSheet(), 300);
    });
  }
  // v64.17 사장님 인건비 기준 — 장부에 사장님 급여를 안 적음(빼기 전) / 지출로 적음(뺀 뒤)
  function ownerSum() { const o = GC.bench.ownerPayInfo(cfg(), st.actual(S().ledger)); return (o.mode === 'include' ? '사장님 인건비 뺀 뒤 순수 영업이익률 기준' : '사장님 인건비 빼기 전 기준(사장님 몫 포함)') + (o.how === 'auto' ? ' · 자동' : ''); }
  function ownerPick(b) {
    const back = !!(b && b.closest('.sh-wrap'));
    const el = ui.sheet('<p class="small" style="margin:0 0 12px">지금: <b>' + esc(ownerSum()) + '</b></p><div class="choices">' +
      (choice('exclude', 'pen', '장부에 사장님 급여를 안 적어요', '남은 돈이 사장님 몫이에요 · 사장님 인건비 빼기 전 기준(사장님 몫 포함)') +
       choice('include', 'pen', '장부에 사장님 급여를 지출로 적어요', '사장님 급여를 빼고 남는 돈을 봐요 · 사장님 인건비 뺀 뒤 순수 영업이익률 기준')).replace(/data-act="/g, 'data-own="') + '</div>', { title: '사장님 인건비 기준' });
    el.addEventListener('click', (e) => {
      const p = e.target.closest('[data-own]'); if (!p) return;
      cfg().ownerPay = p.dataset.own; st.save(); ui.closeSheet(el); if (back) ui.closeSheet();
      ui.toast('이익률 기준을 ' + (p.dataset.own === 'include' ? '사장님 인건비 뺀 뒤 순수 영업이익률 기준' : '사장님 인건비 빼기 전 기준') + '으로 바꿨어요'); ui.refresh();
      if (back) setTimeout(() => GC.bench.openSheet(), 300);
    });
  }

  GC.screens = screens;
  GC.screensAct = act;
  GC.screensUtil = { itemRow, daySheet, bars, choice };
})(window.GC);
