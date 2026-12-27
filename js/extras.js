/* 가게콕핏 컨시어지 — 계산해 보기
   메뉴 원가 · 마진 · 알맞은 판매가 (가게), 내 알바비 (용돈 · 알바) */
(function (GC) {
  'use strict';
  const u = GC.u; const ui = GC.ui; const st = GC.store; const { esc } = u;
  const ic = ui.ic;
  const S = () => st.S;
  const cfg = () => st.S.config;
  const pocket = () => cfg() && cfg().mode === 'pocket';
  const MIN_WAGE = 10320; // 2026년 최저시급
  const TARGET = 0.33;    // 알맞은 원가율로 보는 기준
  const pct = (x) => Math.round(x * 100) + '%';
  const up100 = (x) => Math.ceil(x / 100) * 100;
  const uid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ───────── 메뉴 원가 ─────────
  const menus = () => (S().menus = S().menus || []);
  const DEMO_ITEMS = [['번', 400], ['패티', 1800], ['치즈', 300], ['채소', 200], ['소스', 150], ['포장', 350]];

  // 장부에서 배달앱 수수료가 배달 매출의 몇 %인지 셈
  function feeRate() {
    const since = u.prevYm(u.prevYm(u.ym(u.today())));
    let fee = 0, deliv = 0;
    S().ledger.forEach((e) => {
      if (u.ym(e.date) < since) return;
      if (e.type !== 'sales' && /배달앱 수수료/.test(e.category)) fee += e.amount;
      if (e.type === 'sales' && /배민|배달의민족|쿠팡|요기요|땡겨요|배달/.test(e.category)) deliv += e.amount;
    });
    const r = deliv ? fee / deliv : 0;
    return r >= 0.08 && r <= 0.5 ? { r, from: 'ledger' } : { r: 0.3, from: 'guess' };
  }
  function rowsOf(f) {
    const out = [];
    for (let i = 0; i < f.n; i++) { const n = String(f['in' + i] || '').trim(); const c = +f['ic' + i] || 0; if (n || c) out.push({ n: n || '재료', c }); }
    return out;
  }
  function calc(m) {
    const cost = m.items.reduce((s, x) => s + x.c, 0);
    const fr = feeRate();
    const r = { cost, ratio: m.price ? cost / m.price : 0, margin: m.price - cost, fee: fr, suggest: up100(cost / TARGET) };
    r.dMargin = Math.round(m.price * (1 - fr.r)) - cost;
    r.dSuggest = up100(cost / (TARGET * (1 - fr.r)));
    return r;
  }
  // v64.28 가게 · 배달앱 두 자리에서 남는 돈과 33% 맞는 값을 늘 함께 (홀만 하는 메뉴도 배달앱에 올리면 얼마인지 보이게)
  const gain = (v) => (v < 0 ? u.won(-v) + ' 손해예요' : u.won(v) + ' 남아요');
  const want = (r) => '33% 맞추려면 ' + (pocket() ? u.won(r.suggest) : '홀 ' + u.won(r.suggest) + ' · 배달앱 ' + u.won(r.dSuggest));
  const feeSay = (r) => (r.fee.from === 'ledger' ? '배달앱 수수료는 최근 석 달 장부로 셈한 ' + pct(r.fee.r) + '예요.' : '배달앱 수수료는 장부에 충분히 없어서 30%로 어림한 값이에요.');
  function resultHtml(m) {
    const r = calc(m); const app = !pocket();
    const rr = (k, v, cls) => '<div class="r' + (cls ? ' ' + cls : '') + '"><span>' + esc(k) + '</span><b>' + v + '</b></div>';
    const fine = r.ratio <= TARGET;
    return '<div class="receipt">' + rr('판매가', u.won(m.price)) + rr('재료값', u.won(r.cost)) + rr('원가율', pct(r.ratio)) +
      rr(app ? '가게에서 팔면' : '한 개 팔면', gain(r.margin), 'total') + (app ? rr('배달앱에서 팔면', gain(r.dMargin)) : '') + '</div>' +
      '<p class="xnote">' + (fine ? '<b>원가율 알맞아요.</b> 재료값이 파는 값의 33% 안쪽이에요.' : '원가율이 ' + pct(r.ratio) + '로 조금 높아요. 33%에 맞추려면 이만큼 받으시면 돼요.') + '</p>' +
      '<div class="receipt" style="margin-top:12px">' + rr(app ? '33% 맞는 값 · 홀' : '33% 맞는 값', u.won(r.suggest)) + (app ? rr('33% 맞는 값 · 배달앱', u.won(r.dSuggest)) : '') + '</div>' +
      (app ? '<p class="muted small" style="margin:12px 2px 0">' + esc(feeSay(r)) + '</p>' : '') +
      '<p class="muted small" style="text-align:center;margin-top:12px">인건비, 월세 같은 고정비는 뺀 값이에요.</p>';
  }
  function menuFlow(edit) {
    const e = edit || null;
    const f = e ? { name: e.name, price: e.price, n: e.items.length || 1, ch: e.ch } : { name: '', price: 0, n: 1, ch: '' };
    if (e) e.items.forEach((x, i) => { f['in' + i] = x.n; f['ic' + i] = x.c; });
    const names = [...new Set(menus().map((m) => m.name))];
    ui.ask({ name: '메뉴 원가', form: f, last: '저장하기', steps: [
      { name: '메뉴', q: '어떤 메뉴를 셈해 볼까요?', lead: '메뉴 하나씩 셈해 드려요.',
        body: (f) => '<input class="iv-in" data-k="name" maxlength="20" placeholder="예) 클래식 버거" value="' + esc(f.name) + '">' +
          (S().demo && !names.length ? '<div class="pills" style="margin-top:16px">' + ['클래식 버거', '치즈 버거', '감자튀김'].map((n) => '<button type="button" class="pill" data-mn="' + esc(n) + '"><span>' + esc(n) + '</span></button>').join('') + '</div>' : ''),
        click: (ev, f) => { const b = ev.target.closest('[data-mn]'); if (!b) return; f.name = b.dataset.mn; ui.ivNext(false); },
        check: (f) => String(f.name).trim() ? '' : '메뉴 이름을 적어 주세요.' },
      { name: '판매가', q: (f) => String(f.name).trim() + ',<br>얼마에 파세요?', lead: '홀에서 받는 값으로 알려주세요.',
        body: (f) => ui.amountPad(f, 'price'), check: (f) => f.price > 0 ? '' : '값을 눌러 주세요.' },
      { name: '재료', q: '한 개 만들 때<br>재료값이 얼마 드세요?', lead: '대략이면 충분해요. 포장재도 넣으시면 더 정확해요.',
        body: (f) => {
          let h = '<div class="xrows">';
          for (let i = 0; i < f.n; i++) h += '<div class="xrow"><input class="iv-in sm" data-k="in' + i + '" maxlength="12" placeholder="재료" value="' + esc(f['in' + i] || '') + '">' +
            '<input class="iv-in sm num" data-k="ic' + i + '" data-num inputmode="numeric" placeholder="0" value="' + (f['ic' + i] ? u.comma(f['ic' + i]) : '') + '"><span>원</span></div>';
          h += '</div><button type="button" class="btn soft sm" data-xadd>+ 재료 더하기</button>';
          if (S().demo) h += '<div class="sec-label" style="margin-top:20px">견본 재료값</div><div class="pills">' + DEMO_ITEMS.map(([n, c]) => '<button type="button" class="pill" data-xi="' + esc(n) + '" data-xc="' + c + '"><span>' + esc(n) + '</span><small>' + u.comma(c) + '원</small></button>').join('') + '</div>';
          return h + '<p class="xlive" id="xLive"></p>';
        },
        live: (body, f) => { const c = rowsOf(f).reduce((s, x) => s + x.c, 0); const el = body.querySelector('#xLive'); if (el) el.textContent = c ? '재료값 ' + u.won(c) + ' · 원가율 ' + pct(c / f.price) : ''; },
        click: (ev, f) => {
          if (ev.target.closest('[data-xadd]')) { f.n++; ui.ivGoName('재료'); return; }
          const b = ev.target.closest('[data-xi]'); if (!b) return;
          let i = 0; while (i < f.n && (String(f['in' + i] || '').trim() || f['ic' + i])) i++;
          if (i >= f.n) f.n++;
          f['in' + i] = b.dataset.xi; f['ic' + i] = +b.dataset.xc; ui.ivGoName('재료');
        },
        check: (f) => rowsOf(f).some((x) => x.c > 0) ? '' : '재료값을 하나 이상 적어 주세요.' },
      { name: '어디서', when: () => !pocket(), q: '어디서 파세요?', auto: true,
        body: (f) => '<div class="pills col">' + ui.pill('ch', 'hall', '홀 · 포장만', f.ch) + ui.pill('ch', 'both', '배달앱으로도 팔아요', f.ch, '수수료를 뺀 값도 셈해 드려요') + '</div>',
        check: (f) => f.ch ? '' : '하나를 골라 주세요.' },
      { name: '결과', q: (f) => { const m = { price: f.price, items: rowsOf(f), ch: f.ch }; const r = calc(m); return r.margin >= 0 ? '한 개 팔면<br>' + u.won(r.margin) + ' 남아요.' : '한 개 팔면<br>' + u.won(-r.margin) + ' 손해예요.'; },
        body: (f) => resultHtml({ price: f.price, items: rowsOf(f), ch: f.ch }) }
    ], finish: (f) => {
      const m = { id: e ? e.id : uid(), name: String(f.name).trim(), price: f.price, items: rowsOf(f), ch: f.ch || 'hall', at: u.today() };
      const list = menus(); const i = list.findIndex((x) => x.id === m.id);
      if (i >= 0) list[i] = m; else list.push(m);
      st.save(); ui.toast(u.josa(m.name, '을', '를') + ' 적어 두었어요');
      if (ui.current().name === 'menus') ui.refresh(); else ui.go('menus');
    } });
  }
  GC.screens.menus = {
    title: '메뉴 원가',
    render() {
      const list = menus();
      if (!list.length) return '<div class="empty"><p class="serif" style="font-size:1.25rem">' + u.reveal('메뉴 하나를 고르시면 얼마 남는지 셈해 드려요.') + '</p>' +
        '<p class="muted">판매가와 재료값만 알려 주시면 돼요.</p><button class="btn pri block" data-act="menu-new" style="margin-top:20px">메뉴 셈하기</button></div>';
      return '<p class="muted" style="margin:8px 4px 16px">누르시면 자세히 보거나 고칠 수 있어요.</p><div class="panel">' +
        list.map((m) => { const r = calc(m); return '<button class="item" data-act="menu-open" data-id="' + esc(m.id) + '"><div class="it"><b>' + esc(m.name) + '</b><span style="white-space:normal">원가율 ' + pct(r.ratio) + ' · 한 개 ' + esc(gain(r.margin)) + '</span><span class="m-want">' + (r.ratio <= TARGET ? '원가율 알맞아요 · ' : '') + esc(want(r)) + '</span></div><span class="ia">' + esc(u.won(m.price)) + '</span>' + ic('chev') + '</button>'; }).join('') +
        '</div>' + (pocket() ? '' : '<p class="muted small" style="margin:0 4px 16px">' + esc(feeSay(calc(list[0]))) + '</p>') + '<button class="btn pri block" data-act="menu-new">다른 메뉴 셈하기</button>';
    }
  };
  function menuOpen(id) {
    const m = menus().find((x) => x.id === id); if (!m) return;
    const el = ui.sheet('<p class="cf-msg serif" style="font-size:1.3rem;font-weight:300">' + esc(m.name) + '</p>' + resultHtml(m) +
      '<div style="display:grid;gap:12px;margin-top:16px"><button class="btn pri block" data-d="edit">값 고치기</button><button class="btn ghost block" data-d="del" style="color:var(--warn)">목록에서 빼기</button></div>');
    el.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-d]'); if (!b) return; ui.closeSheet(el);
      if (b.dataset.d === 'edit') { menuFlow(m); return; }
      const list = menus(); const i = list.indexOf(m); list.splice(i, 1); st.save(); ui.refresh();
      ui.toast('목록에서 뺐어요', { label: '되돌리기', run: () => { menus().splice(i, 0, m); st.save(); ui.refresh(); } });
    });
  }

  // ───────── 내 알바비 ─────────
  const jobs = () => (S().jobs = S().jobs || []);
  const toMin = (t) => { const [h, m] = String(t || '').split(':').map(Number); return isNaN(h) ? null : h * 60 + (m || 0); };
  function workMin(f) {
    const a = toMin(f.s), b = toMin(f.e); if (a == null || b == null) return 0;
    let d = b - a; if (d <= 0) d += 1440;
    return Math.max(0, d - (+f.brk || 0));
  }
  const hm = (m) => Math.floor(m / 60) + '시간' + (m % 60 ? ' ' + (m % 60) + '분' : '');
  const payOf = (f) => Math.round(f.wage * workMin(f) / 60);
  function jobFlow() {
    const last = jobs()[jobs().length - 1];
    const f = { place: last ? last.place : '', wage: last ? last.wage : MIN_WAGE, date: u.today(), s: last ? last.s : '', e: last ? last.e : '', brk: last ? String(last.brk) : '' };
    const places = [...new Set(jobs().map((j) => j.place))].slice(-4);
    const back = (n) => u.addDays ? u.addDays(u.today(), -n) : new Date(Date.now() - n * 864e5 - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    ui.ask({ name: '알바비 적기', form: f, keep: ['wage', 'date', 'place', 's', 'e', 'brk'], last: '적어 두기', steps: [
      { name: '어디서', q: '어디서 일하셨어요?',
        body: (f) => '<input class="iv-in" data-k="place" maxlength="20" placeholder="예) 동네 편의점" value="' + esc(f.place) + '">' +
          (places.length ? '<div class="pills" style="margin-top:16px">' + places.map((p) => '<button type="button" class="pill" data-xp="' + esc(p) + '"><span>' + esc(p) + '</span></button>').join('') + '</div>' : ''),
        click: (ev, f) => { const b = ev.target.closest('[data-xp]'); if (!b) return; f.place = b.dataset.xp; ui.ivNext(false); },
        check: (f) => String(f.place).trim() ? '' : '일한 곳을 적어 주세요.' },
      { name: '시급', q: '시급은 얼마예요?', lead: '2026년 최저시급은 10,320원이에요.',
        body: (f) => ui.amountPad(f, 'wage') + '<div class="pills" style="margin-top:16px"><button type="button" class="pill" data-xw="' + MIN_WAGE + '"><span>최저시급</span><small>10,320원</small></button></div>',
        click: (ev, f) => { const b = ev.target.closest('[data-xw]'); if (!b) return; f.wage = +b.dataset.xw; document.getElementById('kpN').textContent = u.comma(f.wage); document.getElementById('kpR').textContent = u.readWon(f.wage); },
        check: (f) => f.wage <= 0 ? '시급을 눌러 주세요.' : f.wage < MIN_WAGE ? '' : '' },
      { name: '언제', q: '언제 일하셨어요?', auto: (f, k) => k === 'date',
        body: (f) => '<div class="pills">' + [[0, '오늘'], [1, '어제'], [2, '그제']].map(([n, l]) => ui.pill('date', back(n), l, f.date)).join('') + '</div>' +
          '<input class="iv-in" type="date" data-k="date" value="' + esc(f.date) + '" style="margin-top:16px">',
        check: (f) => f.date ? '' : '날짜를 골라 주세요.' },
      { name: '몇 시부터', q: '몇 시부터 몇 시까지<br>일하셨어요?', lead: '밤을 넘기셨어도 그대로 적으시면 돼요.',
        body: (f) => '<div class="xtime"><label><span>시작</span><input class="iv-in" type="time" data-k="s" value="' + esc(f.s) + '"></label><label><span>끝</span><input class="iv-in" type="time" data-k="e" value="' + esc(f.e) + '"></label></div>' +
          '<div class="sec-label" style="margin-top:20px">쉬는 시간</div><div class="pills">' + [['0', '없었어요'], ['30', '30분'], ['60', '1시간']].map(([v, l]) => ui.pill('brk', v, l, f.brk)).join('') + '</div><p class="xlive" id="xLive"></p>',
        live: (body, f) => { const el = body.querySelector('#xLive'); const m = workMin(f); if (el) el.textContent = m ? hm(m) + ' 일했어요 · ' + u.won(payOf(f)) : ''; },
        check: (f) => !f.s || !f.e ? '시작과 끝 시간을 골라 주세요.' : f.brk === '' ? '쉬는 시간을 골라 주세요.' : workMin(f) <= 0 ? '시간을 다시 봐 주세요.' : '' },
      { name: '확인', q: (f) => u.dateLabel(f.date) + ' 알바비는<br>' + u.won(payOf(f)) + '이에요.',
        body: (f) => '<div class="receipt"><div class="r"><span>일한 곳</span><b>' + esc(f.place) + '</b></div><div class="r"><span>일한 시간</span><b>' + esc(f.s + ' ~ ' + f.e) + '</b></div>' +
          '<div class="r"><span>쉬는 시간 빼고</span><b>' + esc(hm(workMin(f))) + '</b></div><div class="r"><span>시급</span><b>' + esc(u.won(f.wage)) + '</b></div>' +
          '<div class="r total"><span>받을 돈</span><b>' + esc(u.won(payOf(f))) + '</b></div></div>' +
          (f.wage < MIN_WAGE ? '<p class="xnote">시급이 2026년 최저시급 10,320원보다 적어요. 한 번 확인해 보세요.</p>' : '') +
          '<p class="muted small" style="text-align:center;margin-top:12px">받으시면 목록에서 받았다고 표시해 주세요.</p>' }
    ], finish: (f) => {
      jobs().push({ id: uid(), place: String(f.place).trim(), wage: f.wage, date: f.date, s: f.s, e: f.e, brk: +f.brk || 0, min: workMin(f), pay: payOf(f), paid: false, booked: '' });
      st.save(); ui.toast('알바비를 적어 두었어요');
      if (ui.current().name === 'jobs') ui.refresh(); else ui.go('jobs');
    } });
  }
  GC.screens.jobs = {
    title: '내 알바비',
    render(p) {
      const k = p.k || (p.k = u.ym(u.today()));
      const list = jobs().filter((j) => u.ym(j.date) === k).sort((a, b) => b.date.localeCompare(a.date));
      const sum = list.reduce((s, j) => s + j.pay, 0); const got = list.filter((j) => j.paid).reduce((s, j) => s + j.pay, 0);
      const min = list.reduce((s, j) => s + j.min, 0);
      return '<div class="mnav"><button class="bar-b" data-act="job-m" data-d="-1" aria-label="지난달">' + ic('back') + '</button><b>' + esc(u.monthLabel(k)) + '</b><button class="bar-b" data-act="job-m" data-d="1" aria-label="다음 달" style="transform:scaleX(-1)">' + ic('back') + '</button></div>' +
        '<div class="sum3"><div><span>번 돈</span><b>' + esc(u.man(sum)) + '</b></div><div><span>받은 돈</span><b>' + esc(u.man(got)) + '</b></div><div><span>아직 못 받음</span><b>' + esc(u.man(sum - got)) + '</b></div></div>' +
        (list.length ? '<p class="muted small" style="margin:0 4px 12px">모두 ' + list.length + '번, ' + esc(hm(min)) + ' 일하셨어요.</p><div class="panel">' + list.map((j) =>
          '<button class="item" data-act="job-open" data-id="' + esc(j.id) + '"><div class="it"><b>' + esc(j.place) + (j.paid ? ' <span class="tag ok">받음</span>' : '') + '</b><span>' + esc(u.dateLabel(j.date) + ' · ' + j.s + '~' + j.e + ' · ' + hm(j.min)) + '</span></div><span class="ia' + (j.paid ? ' gain' : '') + '">' + esc(u.won(j.pay)) + '</span></button>').join('') + '</div>'
          : '<div class="empty"><p class="muted">이 달에는 적은 알바비가 없어요.</p></div>') +
        '<button class="btn pri block" data-act="job-new">일한 날 적기</button>';
    }
  };
  function jobOpen(id) {
    const j = jobs().find((x) => x.id === id); if (!j) return;
    const c = cfg(); const cat = c.sales.includes('아르바이트') ? '아르바이트' : c.sales[0];
    const el = ui.sheet('<p class="cf-msg"><b>' + esc(j.place) + '</b><br><span class="muted small">' + esc(u.dateLabel(j.date) + ' · ' + hm(j.min) + ' · ' + u.won(j.pay)) + '</span></p><div style="display:grid;gap:12px">' +
      (j.paid ? '<button class="btn ghost block" data-d="unpaid">아직 못 받았어요</button>' : '<button class="btn pri block" data-d="paid">받았어요</button>') +
      (j.booked ? '<p class="muted small" style="text-align:center">들어온 돈에 이미 적었어요.</p>' : '<button class="btn soft block" data-d="book">받고 들어온 돈에 적기</button>') +
      '<button class="btn ghost block" data-d="del" style="color:var(--warn)">지우기</button></div>');
    el.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-d]'); if (!b) return; ui.closeSheet(el);
      const d = b.dataset.d;
      if (d === 'paid' || d === 'unpaid') { j.paid = d === 'paid'; st.save(); ui.refresh(); ui.toast(j.paid ? '받았다고 표시했어요' : '아직 못 받은 걸로 바꿨어요'); return; }
      if (d === 'book') {
        const e = st.add({ type: 'sales', date: j.date, category: cat, amount: j.pay, memo: j.place + ' ' + hm(j.min), scope: 'store', link: 'job:' + j.id });
        j.paid = true; j.booked = e && e.id ? e.id : 'y'; st.save(); ui.refresh();
        ui.toast(u.josa(cat, '으로', '로') + ' 장부에 적었어요'); return;
      }
      const list = jobs(); const i = list.indexOf(j); list.splice(i, 1); st.save(); ui.refresh();
      ui.toast('지웠어요' + (j.booked ? '. 장부에 적은 돈은 그대로 있어요' : ''), { label: '되돌리기', run: () => { jobs().splice(i, 0, j); st.save(); ui.refresh(); } });
    });
  }

  function act(a, b, p) {
    switch (a) {
      case 'menu-new': menuFlow(); return true;
      case 'menu-open': menuOpen(b.dataset.id); return true;
      case 'job-new': jobFlow(); return true;
      case 'job-open': jobOpen(b.dataset.id); return true;
      case 'job-m': p.k = (+b.dataset.d > 0 ? u.nextYm : u.prevYm)(p.k); ui.refresh(); return true;
    }
    return false;
  }

  GC.extras = { act, menuFlow, jobFlow, calc, feeRate, workMin, payOf };
})(window.GC);
