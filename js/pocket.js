/* 가게콕핏 컨시어지 — 용돈기입장 (v64.27)
   호칭(config.nick, 없으면 회원님) · 첫 인터뷰(호칭 → 한 달 예산 → 매달 나가는 돈 → 금액 → 확인) · 홈 「이번 달 용돈 브리핑」과 한 줄 솔루션
   용돈기입장 값은 계정에 따로 올라가는 칸(nick · budget · fixedAmt · pocketFixed · pocketOnboarded · pocketAt)에만 둔다.
   (?mode=pocket 으로 연 가게 계정은 name · industryKey · sales · fixed · variable 같은 공유 칸을 올리지 않음 — js/cloud.js) */
(function (GC) {
  'use strict';
  const u = GC.u; const ui = GC.ui; const st = GC.store; const { esc } = u;
  const cfg = () => (st.S && st.S.config) || {};
  const on = () => cfg().mode === 'pocket';
  const BASE = ['구독료', '통신비', '교통비', '저축', '보험료', '학원비', '할부금'];
  const TIPK = ['budget', 'top', 'fixed', 'tip'];
  const own = (c) => c.industryKey === 'pocket' || c.industryKey === 'home'; // 용돈기입장 전용 설정(가게 설정과 안 섞임)

  // ── 호칭 ──
  const nick = (c) => String((c || cfg()).nick || '').trim().slice(0, 12);
  function callName(c) { return (nick(c).replace(/님$/, '').trim() || '회원') + '님'; }

  // 「매달 나가는 돈」 목록 = 인터뷰에서 고른 것 ∪ 금액 넣은 것 ∪ 항목 정리의 고정 항목
  function fixedList(c) { c = c || cfg(); return Array.from(new Set([].concat(c.pocketFixed || [], Object.keys(c.fixedAmt || {}), c.fixed || []))).filter((x) => !st.isStopped(x)); }
  function fixedAmtSum(c) { c = c || cfg(); return Object.values(c.fixedAmt || {}).reduce((a, v) => a + (+v || 0), 0); }

  // ── 이번 달 용돈 브리핑 (앱 계산) ──
  // { lines:[{k,text,value,note,act,w}], tips:[문장] }
  function compute(c, t) {
    const k = u.ym(t); const [y, mo] = k.split('-').map(Number); const dim = u.daysIn(y, mo); const day = +t.slice(8);
    const m = st.month(k); const spent = m.store + m.personal; const B = +c.budget || 0;
    const left = B - spent; const daysLeft = dim - day + 1; const perDay = Math.max(0, Math.floor(left / daysLeft / 100) * 100);
    const sp = B ? Math.round(spent / B * 100) : 0; const dp = Math.round(day / dim * 100);
    const lines = []; const tips = [];
    if (B) {
      if (spent > B) lines.push({ k: 'budget', text: '예산을 ' + u.man(spent - B) + ' 넘었어요', value: sp + '%', note: '목표 예산 ' + u.man(B) + ' · 이번 달 쓴 돈 ' + u.man(spent), w: 100, tone: 'warn' });
      else lines.push({ k: 'budget', text: '목표 예산 ' + u.man(B) + ' 중 ' + sp + '% 썼어요', value: '', note: '남은 기간(오늘 포함) ' + daysLeft + '일 동안 하루 약 ' + u.won(perDay) + ' 쓸 수 있어요', w: sp });
    } else lines.push({ k: 'budget', text: '한 달 예산을 정하면 페이스를 알려 드려요', act: ['pk-budget', '예산 정하기'] });
    const by = Object.assign({}, m.byE); Object.entries(m.byP).forEach(([n, v]) => { by[n] = (by[n] || 0) + v; });
    const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0];
    if (top && spent > 0) lines.push({ k: 'top', text: top[0] + '에 제일 많이 나갔어요 · ' + u.man(top[1]), value: u.pct(top[1], spent) + '%' });
    else lines.push({ k: 'top', text: '아직 나간 돈이 없어요', note: '쓴 돈을 적으면 어디에 많이 나가는지 알려 드려요' });
    const fRows = st.actual(st.inRange(k + '-01', t)).filter((e) => e.type !== 'sales' && st.isFixedRow(e) && !st.isStopped(e.category, e.scope)); // 종료한 것은 쓴 돈에는 남고 「매달 나가는」에서만 빠짐
    const fx = fRows.reduce((a, e) => a + e.amount, 0); const fa = fixedAmtSum(c);
    if (fx > 0) lines.push({ k: 'fixed', text: '매달 나가는 고정비 ' + u.won(fx), note: Array.from(new Set(fRows.map((e) => e.category))).join(' · ') + ' · 이번 달 적은 것' });
    else if (fa > 0) lines.push({ k: 'fixed', text: '매달 나가는 고정비 ' + u.won(fa), note: Object.keys(c.fixedAmt).join(' · ') + ' · 넣어 둔 금액' });
    else lines.push({ k: 'fixed', text: '매달 나가는 돈을 넣어 두면 더 정확해져요', act: ['pk-fixed', '넣기'] });
    // 한 줄 솔루션
    if (!B) tips.push('한 달 예산을 정하면 이번 달 쓸 수 있는 돈을 알려 드려요.');
    else if (spent > B) tips.push('예산을 ' + u.man(spent - B) + ' 넘었어요. 남은 기간은 꼭 나가는 돈만 쓰는 게 좋아요.');
    else if (sp > dp + 5 || (day > 1 && spent > 0 && left / daysLeft < spent / day)) tips.push('조금 아껴 쓰면 이번 달 목표 안에 들어와요. 하루 ' + u.won(perDay) + ' 안쪽으로 써 보세요.');
    else if (sp <= dp) tips.push('페이스 아주 좋아요! 남은 돈은 저축이나 비상금으로 빼 둬도 좋겠어요.');
    else tips.push('지금 페이스면 예산에 딱 맞아요. 이대로만 써요.');
    if (!m.sales && spent > 0) tips.push('받은 용돈·수입도 적어 두면 남은 돈이 더 정확해져요.');
    return { lines, tips };
  }
  // 피클이 쓴 용돈 브리핑(settings/briefing · basis 'pocket' · k budget/top/fixed/tip) — 3일 신선도는 경영 진단과 같은 규칙
  function fromPickle(t) {
    const S = st.S; if (!S || S.demo || !GC.bench) return null;
    const r = GC.bench.fromDoc(GC.bench._doc, t); if (!r) return null;
    const ls = r.lines.filter((x) => TIPK.includes(x.k)); if (!ls.length) return null;
    return { date: r.date, lines: ls.filter((x) => x.k !== 'tip'), tips: ls.filter((x) => x.k === 'tip').map((x) => x.text + (x.note ? ' ' + x.note : '')) };
  }
  function get(t) { return fromPickle(t) || Object.assign({ date: '' }, compute(cfg(), t)); }
  // v64.27 항목 아이콘 · 색: 기본 8개는 정해진 색(--pc1~8), 그 밖(직접 만든 항목 · 매달 나가는 돈)은 회색에 아이콘만 짐작
  function style(cat) {
    const x = st.POCKET_CATS.find((y) => y.n === cat); const g = x || st.pocketGuess(cat);
    return { c: 'var(--pc' + (x ? x.v : 0) + ')', ic: g ? g.ic : 'receipt' };
  }
  function chip(cat) { const s = style(cat); return '<i class="pc-i" aria-hidden="true" style="--c:' + s.c + '">' + ui.ic(s.ic) + '</i>'; }

  // v64.27 이번 달 어디에 얼마나 썼나 — 매달 나가는 돈까지 넣어 위 브리핑의 「쓴 돈」과 합계가 같다
  function where(t) {
    const m = st.month(u.ym(t)); const by = Object.assign({}, m.byE); Object.entries(m.byP).forEach(([n, v]) => { by[n] = (by[n] || 0) + v; });
    return { total: m.store + m.personal, rows: Object.entries(by).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]) };
  }
  function whereHtml(t) {
    const w = where(t); const head = '<section class="brief pkw fade" style="--d:.6s" id="pkWhere"><div class="eyebrow">이번 달 어디에 얼마나 썼나</div>';
    if (!w.rows.length) return head + '<div class="pkw-0"><p>이번 달은 아직 쓴 돈이 없어요.<br>쓴 돈을 적으면 항목별로 나눠서 보여 드려요.</p><button class="btn soft" data-act="pk-out">쓴 돈 적기</button></div></section>';
    const row = ([n, v]) => { const p = Math.round(v / w.total * 100);
      return '<button class="pkw-r" data-act="pk-cat" data-c="' + esc(n) + '">' + chip(n) + '<span class="pkw-b"><span class="pkw-t"><span>' + esc(n) + '</span><span class="pkw-v"><b>' + u.won(v) + '</b><em>' + (p || '1 미만') + '%</em></span></span>' +
        '<span class="pkw-bar"><i style="width:' + Math.max(2, v / w.total * 100) + '%;background:' + style(n).c + '"></i></span></span></button>'; };
    const cut = w.rows.length > 7 ? 6 : 7;
    return head + '<div class="big num">' + u.won(w.total) + '</div><div class="pkw-l">' + w.rows.slice(0, cut).map(row).join('') +
      (w.rows.length > cut ? '<details><summary>나머지 ' + (w.rows.length - cut) + '개 항목 더 보기</summary>' + w.rows.slice(cut).map(row).join('') + '</details>' : '') + '</div>' +
      '<p class="muted small pkw-n">항목을 누르면 이번 달에 쓴 내역을 보여 드려요.</p></section>';
  }
  function html(t) {
    if (!on()) return '';
    const r = get(t);
    const fxl = r.lines.find((x) => x.k === 'fixed'); if (fxl && !fxl.act && st.fixedItems().length) fxl.act = ['fx-manage', '관리 · 종료']; // v64.47
    const head = r.date ? '<span>피클 브리핑 · ' + (+r.date.slice(5, 7)) + '월 ' + (+r.date.slice(8)) + '일</span>' : '';
    return '<section class="brief pkb fade" style="--d:.55s" data-mode="' + (r.date ? 'pickle' : 'app') + '"><div class="pkb-h"><div class="eyebrow">이번 달 용돈 브리핑</div>' + head + '</div>' +
      '<ul class="diag-l pkb-l">' + r.lines.map((x) => '<li data-k="' + esc(x.k) + '"><p>' + esc(x.text) + (x.value ? ' <b class="' + (x.tone === 'warn' ? 'down' : '') + '">(' + esc(x.value) + ')</b>' : '') + '</p>' +
        (x.w != null ? '<div class="meter pkb-m"><i style="width:' + Math.min(100, Math.max(0, x.w)) + '%"></i></div>' : '') +
        (x.note ? '<small>' + esc(x.note) + '</small>' : '') + (x.act ? '<button class="btn sm soft diag-a" data-act="' + x.act[0] + '">' + esc(x.act[1]) + '</button>' : '') + '</li>').join('') + '</ul>' +
      (r.tips.length ? '<div class="pkb-tip" data-k="tip"><b>한 줄 솔루션</b>' + r.tips.slice(0, 2).map((x) => '<p>' + esc(x) + '</p>').join('') + '</div>' : '') + '</section>' + whereHtml(t);
  }
  // 홈 부드러운 배너: 호칭 · 예산이 비었으면
  function nudge() {
    const c = cfg(); if (!on() || st.S.demo || (nick(c) && c.budget)) return null;
    return { id: 'pocket', icon: 'pen', text: '호칭과 한 달 예산을 넣으면 <b>이번 달 페이스</b>를 알려 드려요.', acts: [['pk-setup', '넣기', 'pri'], ['nudge-later', '나중에', 'ghost']] };
  }
  // 처음 고를 때 인터뷰를 띄울지
  const needsSetup = (c) => { c = c || cfg(); return !c.pocketOnboarded && !nick(c) && !c.budget; };

  // ── 첫 인터뷰 ──
  function setup(opt) {
    opt = opt || {};
    const S = st.S; let fresh = !S.setup || S.demo || !S.config; const old = fresh ? {} : S.config;
    const cands = Array.from(new Set(BASE.concat(old.pocketFixed || [], own(old) ? Object.keys(old.fixedAmt || {}) : [])));
    const f = { nick: nick(old), budget: old.budget || 0, send: true, fixedPick: (old.pocketFixed || []).filter((x) => cands.includes(x)) };
    cands.forEach((x, i) => { f['fa' + i] = (old.fixedAmt || {})[x] || 0; });
    const edit = !!opt.edit; const link = !edit && GC.bridge.pocketMode(); // 가게 계정이 모양만 바꿔 볼 때는 피클 연결을 권하지 않음
    // 확인에서 저장(여러 번 눌러도 같은 결과) — 다음의 피클 연결 화면은 닫아도 적은 것이 남는다
    const commit = (f) => {
      const t = u.today(); const was = fresh;
      if (fresh) { const prefs = st.S.prefs; st.reset(); if (prefs) st.S.prefs = prefs; st.S.config = Object.assign(st.templateFor('pocket'), { name: '내 용돈기입장', industryKey: 'pocket', industryName: '용돈기입장', mode: 'pocket' }); }
      const c = st.S.config;
      const n = String(f.nick || '').trim().slice(0, 12); if (n) c.nick = n; else delete c.nick;
      if (f.budget > 0) c.budget = Math.round(f.budget); else delete c.budget;
      const rows = GC.fx.list(f); const picked = Array.from(new Set((f.fixedPick || []).concat(rows.map((x) => x.name))));
      const fa = own(c) ? {} : Object.assign({}, c.fixedAmt || {}); // 가게 설정을 함께 쓰는 「용돈기입장 모양」이면 가게 고정비 금액은 그대로
      cands.forEach((x, i) => { delete fa[x]; if (picked.includes(x) && f['fa' + i] > 0) fa[x] = Math.round(f['fa' + i]); });
      rows.forEach((x) => { if (x.amt > 0) fa[x.name] = x.amt; if (x.day) c.fixedDay = Object.assign({}, c.fixedDay, { [x.name]: x.day }); }); if (f.fxDay) c.fixedDay = Object.assign({}, c.fixedDay, f.fxDay); st.revive(picked);
      if (Object.keys(fa).length) c.fixedAmt = fa; else delete c.fixedAmt;
      c.pocketFixed = picked; c.pocketOnboarded = true; c.pocketAt = t;
      if (fresh) { st.S.setup = true; st.S.setupAt = t; st.S.demo = false; fresh = false; }
      st.save();
      if (GC.cloud && GC.cloud.signedIn() && !st.S.cloud) GC.cloud.adopt();
      if (was) ui.home(); else ui.refresh();
      return '';
    };
    const total = (f) => cands.reduce((a, x, i) => a + ((f.fixedPick || []).includes(x) ? (+f['fa' + i] || 0) : 0), 0) + GC.fx.list(f).reduce((a, x) => a + x.amt, 0);
    const fxPick = GC.fx.pills(cands, 'fixedPick', (n) => 'fa' + cands.indexOf(n));
    const row = (k, v, to) => '<div class="r"><span>' + esc(k) + '</span><b>' + esc(v) + '<button type="button" data-goto="' + esc(to) + '">고치기</button></b></div>';
    ui.ask({
      name: edit ? '용돈기입장 다시 정하기' : '용돈기입장 준비', form: f, last: link ? '복사하고 피클로 공유하기' : edit ? '저장하기' : '시작하기', keep: ['fixedPick', 'budget', 'nick', 'send'],
      steps: [
        { name: '호칭', q: '어떻게 불러드릴까요?', lead: '홈 인사말에 이 이름을 넣어 드려요. 닉네임도 좋아요.', skip: '나중에', skipKeys: ['nick'],
          body: (f) => '<input class="iv-in" data-k="nick" maxlength="12" placeholder="예) 민수" value="' + esc(f.nick || '') + '"><div class="iv-hint" id="hNick"></div>',
          live: (el, f) => { const h = el.querySelector('#hNick'); if (h) h.innerHTML = String(f.nick || '').trim() ? '홈에서 <b>' + esc(callName({ nick: f.nick })) + '</b>으로 불러 드려요.' : '비워 두면 <b>회원님</b>으로 불러 드려요.'; } },
        { name: '한 달 예산', q: '한 달에 쓸 수 있는 돈은<br>얼마예요?', lead: '용돈·생활비 예산이에요. 이번 달 페이스를 알려 드려요.', skip: '나중에', skipKeys: ['budget'],
          body: (f) => ui.amountPad(f, 'budget') },
        { name: '매달 나가는 돈', q: '매달 꼭 나가는 돈이<br>있나요?', lead: '구독료·통신비·교통비처럼 매달 비슷하게 나가는 돈이에요. 고르신 것만 금액을 이어서 여쭤요.', skip: '없어요', skipKeys: ['fixedPick', 'fxRows'], click: GC.fx.click, live: GC.fx.live, check: fxPick,
          body: (f) => '<div class="pills">' + cands.map((x) => ui.multi('fixedPick', x, x, f.fixedPick || [])).join('') + '</div>' + GC.fx.html(f, '직접 추가') },
        ...cands.map((x, i) => ({ name: '금액 ' + x, when: (f) => (f.fixedPick || []).includes(x), q: "'" + esc(x) + "'" + u.josa(x, '은', '는').slice(x.length) + '<br>한 달에 얼마예요?',
          lead: '대략이어도 괜찮아요. 모르면 나중에 넣어도 돼요.', skip: '나중에', skipKeys: ['fa' + i], body: (f) => ui.amountPad(f, 'fa' + i) })),
        { name: '확인', q: '이렇게 준비했어요.', lead: '맞으면 아래 버튼을 눌러 주세요.', check: commit, next: link ? () => '맞아요, 다음' : null,
          body: (f) => { const pk = (f.fixedPick || []).concat(GC.fx.list(f)); const tt = total(f);
            return '<div class="receipt">' + row('호칭', String(f.nick || '').trim() ? callName({ nick: f.nick }) : '나중에', '호칭') + row('한 달 예산', f.budget > 0 ? u.man(f.budget) : '나중에', '한 달 예산') +
              row('매달 나가는 돈', pk.length ? pk.length + '가지' + (tt ? ' · 합계 ' + u.man(tt) : '') : '없음', '매달 나가는 돈') + '</div>'; },
          click: (e) => { const b = e.target.closest('[data-goto]'); if (b) ui.ivGoName(b.dataset.goto); } },
        Object.assign(linkStep(), { when: () => link, skip: '나중에', skipKeys: ['send'], noAsk: true })
      ],
      finish: (f) => {
        if (edit) { ui.toast('용돈기입장 설정을 저장했어요'); return; }
        if (link) ui.home();
        if (link && f.send) { GC.auto.act('pickle-share'); return; }
        setTimeout(() => ui.toast('용돈기입장 준비가 끝났어요. ' + callName() + ', 첫 내역을 적어 볼까요?'), 500);
      }
    });
  }
  // v64.27 내 비서(피클)한테 연결하기 — 첫 인터뷰의 마지막 단계 · 설정에서 다시 보기
  function linkStep() {
    return { name: '피클 연결', q: '내 비서(피클)한테<br>연결하기', lead: '피클이 사용법을 미리 읽고 준비해 둬요. 그다음부터는 영수증 사진만 보내면 돼요.',
      body: () => '<ol class="steps-ol"><li>아래 버튼을 누르면 글이 <b>복사</b>되고 <b>공유 창</b>이 열려요.</li><li>공유 창에서 <b>피클</b>을 눌러 주세요.</li><li>로그인할 때만 직접 해 주세요.</li></ol>' +
        '<p class="muted small" style="margin:16px 2px 8px">피클에게 가는 글이에요</p><div class="prompt" id="pkPrompt">' + esc(GC.auto.prompt()) + '</div>' };
  }
  function connect() {
    ui.ask({ name: '피클 연결', form: {}, noAsk: true, last: '복사하고 피클로 공유하기', steps: [linkStep()], finish: () => { ui.refresh(); GC.auto.act('pickle-share'); } });
  }
  // 설정: 호칭 · 예산 한 칸씩
  function editNick() {
    const c = cfg(); const f = { nick: nick(c) };
    ui.ask({ name: '호칭 바꾸기', form: f, noAsk: true, last: '저장하기', steps: [{ name: '호칭', q: '어떻게 불러드릴까요?', lead: '비워 두면 회원님으로 불러 드려요.',
      body: (f) => '<input class="iv-in" data-k="nick" maxlength="12" placeholder="예) 민수" value="' + esc(f.nick || '') + '">' }],
    finish: (f) => { const n = String(f.nick || '').trim().slice(0, 12); if (n) c.nick = n; else delete c.nick; st.save(); ui.toast(callName(c) + '으로 불러 드릴게요'); ui.refresh(); } });
  }
  function editBudget() {
    const c = cfg(); const f = { budget: c.budget || 0 };
    ui.ask({ name: '한 달 예산', form: f, noAsk: true, last: '저장하기', steps: [{ name: '한 달 예산', q: '한 달에 쓸 수 있는 돈은<br>얼마예요?', lead: '용돈·생활비 예산이에요. 0원으로 두면 예산 없이 써요.',
      body: (f) => ui.amountPad(f, 'budget') }],
    finish: (f) => { if (f.budget > 0) c.budget = Math.round(f.budget); else delete c.budget; st.save(); ui.toast(c.budget ? '한 달 예산을 ' + u.josa(u.man(c.budget), '으로', '로') + ' 정했어요' : '예산을 비웠어요'); ui.refresh(); } });
  }

  GC.pocket = { on, nick, callName, fixedList, fixedAmtSum, compute, get, html, nudge, needsSetup, setup, connect, style, chip, where, editNick, editBudget, BASE };
  GC.flows.pocketSetup = setup;
})(window.GC);
