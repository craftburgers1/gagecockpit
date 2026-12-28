/* 가게콕핏 컨시어지 — 인터뷰로 진행하는 일들
   가게 준비, 돈 적기, 목표 정하기, 어제 매출 채우기, 고정비 한 번에 적기 */
(function (GC) {
  'use strict';
  const u = GC.u; const ui = GC.ui; const st = GC.store; const { esc } = u;

  // ───────── v64.47 고정비 줄: 이름 · 금액 · 나가는 날 · 빼기 ─────────
  // 지난 장부 채우기 · 가게 준비 · 용돈기입장 준비 · 고정비 관리가 같이 씀. f.fxRows = [{ id, own }], 값은 f['fxn'|'fxa'|'fxd' + id] (줄을 더하고 빼도 안 밀림)
  const fx = {
    push(f, x) { const id = f.fxSeq = (f.fxSeq || 0) + 1; f['fxn' + id] = (x && x.name) || ''; f['fxa' + id] = (x && x.amt) || 0; f['fxd' + id] = (x && x.day) || ''; f.fxRows = (f.fxRows || []).concat({ id, own: !x }); return id; },
    name: (f, r) => String(f['fxn' + r.id] || '').trim(),
    list: (f) => (f.fxRows || []).map((r) => ({ name: fx.name(f, r), amt: +f['fxa' + r.id] || 0, day: +f['fxd' + r.id] || 0 })).filter((x) => x.name),
    rows: (f) => (f.fxRows || []).map((r) => { const n = esc(fx.name(f, r)), k = r.id;
      return '<div class="fx-r">' + (r.own ? '<input class="iv-in fx-n" data-k="fxn' + k + '" maxlength="16" placeholder="항목 이름 예) 보험료" aria-label="항목 이름" value="' + n + '">' : '<b class="fx-n">' + n + '</b>') +
        '<button type="button" class="fx-x" data-fx-del="' + k + '" aria-label="' + (n || '이 줄') + ' 빼기">' + ui.ic('close') + '</button>' +
        '<input class="iv-in" inputmode="numeric" data-num data-k="fxa' + k + '" placeholder="얼마" aria-label="' + n + ' 금액" value="' + (f['fxa' + k] ? u.comma(f['fxa' + k]) : '') + '">' +
        '<span class="fx-d"><input class="iv-in" inputmode="numeric" data-num data-k="fxd' + k + '" maxlength="2" placeholder="25" aria-label="' + n + ' 나가는 날" value="' + esc(f['fxd' + k] || '') + '">일</span></div>'; }).join(''),
    html: (f, label) => '<div class="fx">' + fx.rows(f) + '</div><p class="muted small fx-h" aria-live="polite" hidden></p><button type="button" class="btn ghost block fx-add" data-fx-add>＋ ' + label + '</button>',
    draw(f) { const el = document.querySelector('#ivStep .fx'); if (el) el.innerHTML = fx.rows(f); },
    drop(f, id) { f.fxRows = f.fxRows.filter((r) => r.id !== id); },
    // 같은 이름이 또 있으면 먼저 있던 줄(또는 알약)에 합침. take(이름, 금액, 날) 이 참이면 알약 쪽에서 받은 것
    settle(f, take) {
      const seen = {};
      (f.fxRows || []).slice().forEach((r) => { const n = fx.name(f, r); if (!n) return; const a = +f['fxa' + r.id] || 0, d = +f['fxd' + r.id] || 0;
        if (seen[n]) { if (a) f['fxa' + seen[n]] = a; if (d) f['fxd' + seen[n]] = d; fx.drop(f, r.id); } else if (take && take(n, a, d)) fx.drop(f, r.id); else seen[n] = r.id; });
    },
    check(f, take) {
      f.fxRows = (f.fxRows || []).filter((r) => fx.name(f, r) || +f['fxa' + r.id]); let err = '';
      f.fxRows.forEach((r) => { if (!fx.name(f, r)) err = '항목 이름을 적어 주세요.'; else if (+f['fxd' + r.id] > 31) err = '나가는 날은 1일부터 31일까지예요.'; });
      if (!err) fx.settle(f, take); fx.draw(f); return err;
    },
    // 알약으로 고르는 화면: 이미 있는 이름을 적으면 그 알약을 고르고, 금액은 이어지는 금액 칸(key)에 채움
    pills: (names, pick, key) => (f) => fx.check(f, (n, a, d) => { const has = typeof names === 'function' ? names(f) : names; if (!has.includes(n)) return false;
      if (!(f[pick] || []).includes(n)) f[pick] = (f[pick] || []).concat(n); if (a) f[key(n)] = a; if (d) f.fxDay = Object.assign({}, f.fxDay, { [n]: d }); return true; }),
    live(el, f) { const h = el.querySelector('.fx-h'); if (!h) return; const ns = (f.fxRows || []).map((r) => fx.name(f, r)).filter(Boolean); const d = ns.find((n, i) => ns.indexOf(n) !== i);
      h.hidden = !d; h.textContent = d ? "'" + d + "'" + u.josa(d, '은', '는').slice(d.length) + ' 이미 위에 있어요. 그 줄에 합쳐 드려요.' : ''; },
    click(e, f) {
      const del = e.target.closest('[data-fx-del]'), add = e.target.closest('[data-fx-add]'); if (!del && !add) return;
      let id = 0;
      if (del) fx.drop(f, +del.dataset.fxDel);
      else { fx.settle(f); const blank = (f.fxRows || []).find((r) => !fx.name(f, r)); id = blank ? blank.id : fx.push(f); }
      fx.draw(f); fx.live(document.getElementById('ivStep'), f); document.getElementById('ivErr').textContent = '';
      const to = id && document.querySelector('#ivStep [data-k="fxn' + id + '"]'); if (to) { to.focus({ preventScroll: true }); to.closest('.fx-r').scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    }
  };
  GC.fx = fx;

  // ───────── v64.47 고정비 관리: 한눈에 보고 [종료] ─────────
  const fxW = () => (st.S.config.mode === 'pocket' ? '매달 나가는 돈' : '고정비');
  function manageHtml() {
    const l = st.fixedItems(); const sum = l.reduce((a, x) => a + x.amount, 0);
    return (l.length ? '<p class="muted small" style="margin:0">' + l.length + '가지 · 한 달 ' + u.won(sum) + '<br>종료해도 지금까지 적힌 장부는 그대로 남아요.</p>' + l.map((x) =>
      '<div class="item"><div class="it"><b>' + esc(x.category) + ' ' + (x.amount ? u.won(x.amount) : '금액 없음') + '</b><span>' + (x.scope === 'personal' ? '개인 · ' : '') + (x.day ? '매달 ' + x.day + '일 · ' : '') + x.from + '</span></div>' +
      '<button class="btn sm ghost" data-act="fx-end" data-c="' + esc(x.category) + '" data-s="' + x.scope + '" aria-label="' + esc(x.category) + ' 종료">종료</button></div>').join('')
      : '<p class="muted">아직 등록한 ' + u.josa(fxW(), '이', '가') + ' 없어요.</p>') +
      '<div class="row2" style="margin-top:16px"><button class="btn ghost" data-act="fx-new">＋ 항목 추가</button><button class="btn ghost" data-act="fx-amt">금액 고치기</button></div>';
  }
  function fixedManage() { ui.sheet('<div class="fxm">' + manageHtml() + '</div>', { title: fxW() + ' 관리' }); }
  function fixedEnd(cat, scope) {
    const n = st.fixedAhead(cat, scope).length; const paint = () => { ui.refresh(); const el = document.querySelector('.sh-wrap:not(.closing) .fxm'); if (el) el.innerHTML = manageHtml(); return el; };
    document.getElementById('toast').classList.remove('on'); // 바로 앞 종료의 알림이 [종료하기]를 가리지 않게
    ui.confirmBox((st.S.config.mode === 'pocket' ? cat + ', 매달 나가는 돈에서' : cat + ' 고정비를') + ' 종료할까요? 지금까지 적힌 장부는 그대로 남아요. ' + (n ? '앞으로 나갈 예정으로 적어 둔 ' + n + '건은 빠지고, ' : '') + '다음 달부터 저절로 적지 않아요.', '종료하기', '그만두기', () => {
      const undo = st.stopFixed(cat, scope); if (!paint()) ui.closeSheet(); // 내역 한 건 창에서 눌렀으면 그 창을 닫음
      ui.undoToast(u.josa(cat, '을', '를') + ' 종료했어요. 다음 달부터는 저절로 적지 않아요', () => { undo(); paint(); });
    });
  }
  function fixedNew() {
    const f = {}; fx.push(f);
    ui.ask({ name: fxW() + ' 추가', form: f, noAsk: true, last: '저장하기', steps: [{ name: fxW() + ' 추가', q: '매달 나가는 돈을<br>더해 주세요.', lead: '오른쪽 칸은 매달 나가는 날이에요. 비워 두면 25일로 적어 둬요.',
      body: (f) => fx.html(f, '하나 더'), click: fx.click, live: fx.live, check: (f) => fx.check(f) || (fx.list(f).length ? '' : '항목 이름을 적어 주세요.') }],
    finish: (f) => { const l = fx.list(f); st.saveFixed(l); ui.refresh(); ui.toast(l.length + '가지를 ' + fxW() + '에 더했어요'); } });
  }

  // ───────── 가게 준비 (처음 한 번) ─────────
  function setup(opt) {
    opt = opt || {};
    const old = st.S.config || {};
    const f = { name: old.name || '', industry: old.industryKey || '', apps: (old.apps || []).slice(), pos: old.pos || '', fixedPick: (old.fixed || []).slice(), goal: old.goal || 0, region: old.region || '', ownerPay: old.ownerPay || '' };
    // v64.12 고른 고정비마다 금액 한 칸(나중에 가능): 고를 수 있는 모든 이름에 스텝을 미리 만들고 고른 것만 보여 줌
    const FA = Array.from(new Set(st.BASE_FIXED.concat(...st.INDUSTRIES.map((x) => x.f || []), old.fixed || [])));
    FA.forEach((x, i) => { f['fa' + i] = (old.fixedAmt || {})[x] || 0; });
    ui.ask({
      name: opt.edit ? '가게 정보 바꾸기' : '가게 준비', form: f, last: opt.edit ? '바꾸기' : '준비 끝내기', keep: ['apps', 'fixedPick', 'goal', 'region', 'ownerPay'],
      steps: [
        { name: '글씨 크기', when: () => !opt.edit, q: '글씨는 이 정도면<br>잘 보이세요?', lead: '고르시는 대로 바로 바뀌어요. 나중에 설정에서 바꿀 수 있어요.',
          body: (f) => '<div class="pills col">' + [['m', '보통', '지금 이 글씨 그대로'], ['l', '크게', '조금 더 크게'], ['xl', '아주 크게', '돋보기 없이도 편하게']].map(([v, n, sub]) => ui.pill('font', v, n, st.S.prefs.font || 'm', sub)).join('') + '</div>',
          onPick: (f, k, v) => { if (k === 'font') { st.S.prefs.font = v; st.save(); GC.app.applyPrefs(); } }, next: () => '이대로 좋아요' },
        { name: '가게 이름', q: '가게 이름을 알려주세요.', lead: '장부 맨 위에 적어 둘게요. 나중에 바꿀 수 있어요.',
          body: (f) => '<input class="iv-in" data-k="name" maxlength="30" placeholder="예) 행복버거" value="' + esc(f.name) + '">',
          check: (f) => (f.name || '').trim() ? '' : '가게 이름을 적어 주세요.' },
        { name: '어떤 가게', q: (f) => (f.name ? esc(u.josa(f.name.trim(), '은', '는')) : '') + ' 어떤 가게예요?', lead: '고르시면 자주 쓰는 항목을 미리 채워 둘게요.', auto: true,
          body: (f) => '<div class="pills grid2">' + st.INDUSTRIES.map((x) => ui.pill('industry', x.k, x.n, f.industry, x.sub)).join('') + '</div>',
          onPick: (f, k, v) => { if (k === 'industry' && (!opt.edit || v !== old.industryKey)) f.fixedPick = st.templateFor(v, f.apps).fixed; },
          check: (f) => f.industry ? '' : '하나를 골라 주세요.' },
        { name: '배달앱', q: '쓰시는 배달앱을 모두 골라 주세요.', lead: '없으면 그냥 다음을 누르시면 돼요.', when: (f) => !isPocket(f.industry) && f.industry !== 'general',
          body: (f) => '<div class="pills">' + st.DELIVERY.map((a) => ui.multi('apps', a, a, f.apps)).join('') + '</div>' +
            '<div class="iv-hint" id="hApps"></div>',
          live: (el, f) => { el.querySelector('#hApps').innerHTML = f.apps.length ? '매출 칸이 <b>홀 · ' + esc(f.apps.join(' · ')) + ' · 포장</b>으로 나뉘어요.' : '매출은 <b>홀 · 포장</b>으로 나눠서 적어요.'; } },
        { name: '포스', q: '계산은 무엇으로 하세요?', lead: '매출을 어디서 확인하실지 알려 드릴 때 써요.', auto: true, when: (f) => !isPocket(f.industry),
          body: (f) => '<div class="pills">' + st.POS.map((p) => ui.pill('pos', p, p, f.pos)).join('') + '</div>' },
        // v64.17 지역 → [판단 기준] 지역 참고(권역별 외식업 전체) · 사장님 급여를 적는지 → 이익률 견줄 기준. 바꾸기에서 「나중에」는 저장된 값을 그대로 둠
        { name: '지역', q: '가게가 어느 지역에 있나요?', lead: '고르시면 그 지역 평균 기준을 함께 보여 드려요.', auto: true, skip: true, skipKeys: opt.edit ? [] : ['region'], when: (f) => !isPocket(f.industry),
          body: (f) => '<div class="pills grid2">' + GC.bench.REGIONS.map((r) => ui.pill('region', r.key, r.name, f.region, r.sub)).join('') + '</div>' },
        { name: '사장님 급여', q: '사장님 급여(내 인건비)를 장부에 적으세요?', lead: '적는지에 따라 이익률을 견줄 기준이 달라져요.', auto: true, skip: true, skipKeys: opt.edit ? [] : ['ownerPay'], when: (f) => !isPocket(f.industry),
          body: (f) => '<div class="pills col">' + [['exclude', '안 적어요', '남은 돈이 사장님 몫이에요'], ['include', '지출로 적어요', '사장님 급여를 빼고 남는 돈을 봐요']].map(([v, n, sub]) => ui.pill('ownerPay', v, n, f.ownerPay, sub)).join('') + '</div>' },
        { name: '매달 나가는 돈', q: (f) => isPocket(f.industry) ? '매달 꼭 나가는 돈을 골라 주세요.' : '매달 꼭 나가는 돈을 골라 주세요.', lead: (f) => isPocket(f.industry) ? '고르신 것은 "매달 나가는 돈"으로 따로 모아서 보여 드려요.' : '고르신 것은 "고정비"로 따로 모아서 보여 드려요.',
          body: (f) => { const base = baseFixed(f); const all = Array.from(new Set(base.concat(f.fixedPick))); return '<div class="pills">' + all.map((x) => ui.multi('fixedPick', x, x, f.fixedPick)).join('') + '</div>' + fx.html(f, '직접 추가') + '<div class="iv-hint">나중에 <b>항목 정리</b>에서도 더하거나 뺄 수 있어요.</div>'; },
          click: fx.click, live: fx.live, check: fx.pills((f) => baseFixed(f).concat(f.fixedPick), 'fixedPick', (n) => 'fa' + FA.indexOf(n)) },
        ...FA.map((x, i) => ({ name: '고정비 ' + x, when: (f) => !isPocket(f.industry) && f.fixedPick.includes(x), q: "'" + esc(x) + "'" + u.josa(x, '은', '는').slice(x.length) + '<br>한 달에 얼마예요?',
          lead: '나중에 알게 되면 적어도 돼요. 지금 넣으면 바로 진단해 드려요.', skip: '나중에', skipKeys: ['fa' + i], body: (f) => ui.amountPad(f, 'fa' + i) })),
        { name: '목표', q: (f) => isPocket(f.industry) ? '한 달에 얼마를 모으고 싶으세요?' : '한 달 매출 목표가 있으세요?', lead: '몰라도 괜찮아요. 나중에 정해도 돼요.', skip: true, skipKeys: ['goal'],
          body: (f) => ui.amountPad(f, 'goal') },
        { name: '확인', q: '이렇게 준비했어요.', lead: '맞으면 아래 버튼을 눌러 주세요.',
          body: (f) => { const t = st.templateFor(f.industry, f.apps); const ind = st.INDUSTRIES.find((x) => x.k === f.industry) || {};
            return '<div class="receipt">' +
              row('가게 이름', f.name, '가게 이름') + row('업종', ind.n || '', '어떤 가게') +
              (!isPocket(f.industry) && f.industry !== 'general' ? row('배달앱', f.apps.join(', ') || '없음', '배달앱') : '') +
              (!isPocket(f.industry) ? row('포스', f.pos || '정하지 않음', '포스') + row('지역', (GC.bench.regionOf(f.region) || {}).name || '나중에', '지역') +
                row('사장님 급여', f.ownerPay === 'include' ? '지출로 적어요' : f.ownerPay === 'exclude' ? '안 적어요' : '나중에', '사장님 급여') : '') +
              row('매달 나가는 돈', (f.fixedPick.length + fx.list(f).length ? f.fixedPick.length + fx.list(f).length + '가지' : '없음'), '매달 나가는 돈') +
              row(isPocket(f.industry) ? '모을 돈' : '매출 목표', f.goal ? u.man(f.goal) : '나중에', '목표') +
              row(isPocket(f.industry) ? '들어온 돈 칸' : '매출 칸', t.sales.join(', '), '') + '</div>'; },
          click: (e) => { const b = e.target.closest('[data-goto]'); if (b) ui.ivGoName(b.dataset.goto); } }
      ],
      finish: (f) => {
        const t = st.templateFor(f.industry, f.apps);
        const keepVar = old.variable && old.industryKey === f.industry ? old.variable : t.variable;
        const keepSales = old.sales && old.industryKey === f.industry && sameApps(old.apps, f.apps) ? old.sales : t.sales;
        const cfg = Object.assign({}, old, t, { name: f.name.trim(), apps: f.apps, pos: f.pos, fixed: f.fixedPick.length || fx.list(f).length || opt.edit ? f.fixedPick : t.fixed, goal: f.goal || 0, variable: keepVar, sales: keepSales, personal: old.personal || t.personal, region: f.region || '', ownerPay: f.ownerPay || '' });
        const fa = {}; FA.forEach((x, i) => { if (f.fixedPick.includes(x) && f['fa' + i] > 0) fa[x] = Math.round(f['fa' + i]); });
        if (Object.keys(fa).length) cfg.fixedAmt = fa; else delete cfg.fixedAmt;
        if (f.fxDay) cfg.fixedDay = Object.assign({}, cfg.fixedDay, f.fxDay);
        st.S.config = cfg; st.revive(cfg.fixed); st.saveFixed(fx.list(f)); st.S.setup = true; st.S.setupAt = u.today(); st.S.demo = false; st.save();
        if (GC.cloud && GC.cloud.signedIn() && !st.S.cloud) GC.cloud.adopt(); // 로그인한 채로 새 가게를 시작하면 계정에 저장
        if (opt.edit) { ui.toast('가게 정보를 바꿨어요'); ui.refresh(); return; }
        ui.home();
        setTimeout(() => ui.toast('준비가 끝났어요. 첫 장부를 적어 볼까요?'), 500);
      }
    });
    function row(k, v, to) { return '<div class="r"><span>' + esc(k) + '</span><b>' + esc(v) + (to ? '<button type="button" data-goto="' + esc(to) + '">고치기</button>' : '') + '</b></div>'; }
  }
  const isPocket = (k) => k === 'home' || k === 'pocket';
  function sameApps(a, b) { return (a || []).join() === (b || []).join(); }
  function baseFixed(f) { return st.templateFor(f.industry || 'western', f.apps).fixed; }

  // ───────── 돈 적기 ─────────
  // pre: { kind:'in'|'out', type, category, amount, date, memo, scope }
  function write(pre) {
    pre = pre || {};
    const c = st.S.config; const pocket = c.mode === 'pocket';
    const f = Object.assign({ kind: '', type: '', category: '', scope: 'store', amount: 0, when: '', date: u.today(), memo: '' }, pre);
    if (pre.type) f.kind = pre.type === 'sales' ? 'in' : 'out';
    if (pre.date) f.when = pre.date === u.today() ? 'today' : pre.date === u.addDays(u.today(), -1) ? 'yday' : 'other';
    const L = pocket ? { in: '들어온 돈', out: '나간 돈' } : { in: '매출', out: '지출' };
    const steps = [
      { name: '무엇을', q: '어떤 돈을 적으실까요?', auto: true, when: () => !pre.kind && !pre.type,
        body: (f) => '<div class="pills col">' + ui.pill('kind', 'in', pocket ? '들어온 돈' : '매출 · 들어온 돈', f.kind, pocket ? '용돈, 월급, 그 밖의 수입' : '홀, 배달, 포장으로 번 돈') +
          ui.pill('kind', 'out', pocket ? '나간 돈' : '지출 · 나간 돈', f.kind, pocket ? '쓴 돈, 내야 하는 돈' : '재료비, 월세, 개인 생활비') + '</div>' + recallBox(),
        onPick: (f, k, v) => { if (k === 'kind') { f.type = v === 'in' ? 'sales' : ''; f.category = ''; } },
        click: (e, f) => { const b = e.target.closest('[data-recall]'); if (!b) return; const r = st.get(b.dataset.recall); if (!r) return;
          Object.assign(f, { kind: r.type === 'sales' ? 'in' : 'out', type: r.type, category: r.category, scope: r.scope || 'store', amount: r.amount, memo: r.memo || '' });
          ui.ivGo(steps.filter((s) => !s.when || s.when(f)).findIndex((s) => s.name === '언제')); } },
      { name: '어디서', q: (f) => f.kind === 'in' ? '어디서 들어온 돈이에요?' : '어디에 쓰신 돈이에요?', auto: (f, k, v) => !String(v).startsWith('new|'),
        lead: (f) => f.kind === 'in' ? '' : pocket ? '' : '가게 돈과 집 돈은 나눠서 셈해 드려요.',
        body: (f) => catBody(f),
        onPick: (f, k, v) => { if (k !== 'pickcat') return;
          const box = document.getElementById('newCatBox');
          if (v.startsWith('new|')) { const [, t, sc] = v.split('|'); f.newT = t; f.newSc = sc; f.category = ''; if (box) { box.hidden = false; const i = box.querySelector('input'); if (i) i.focus(); } return; }
          f.newT = null; if (box) box.hidden = true; const [t, sc, cat] = v.split('|'); f.type = t; f.scope = sc; f.category = cat; },
        check: (f) => {
          if (f.newT) {
            const name = String(f.newcat || '').trim(); if (!name) return '새 항목 이름을 적어 주세요.';
            const c = st.S.config; const key = f.newT === 'sales' ? 'sales' : f.newT === 'fixed' ? 'fixed' : f.newSc === 'personal' ? 'personal' : 'variable';
            if (!c[key].includes(name)) { c[key].push(name); if (key === 'fixed') st.revive([name]); st.save(); }
            f.type = f.newT; f.scope = f.newSc; f.category = name; f.newT = null; return '';
          }
          return f.category ? '' : '하나를 골라 주세요.'; },
        showNext: (f) => !!(f.newT || f.category) }, // v64.8: 「＋ 직접 적기」로 이름을 적을 때도 다음 버튼이 보이게
      { name: '얼마', q: (f) => esc(f.category) + ', 얼마예요?', lead: '숫자를 누르시면 바로 읽어 드려요.',
        body: (f) => (f.type === 'sales' ? lastHtml(f.category, f.date) : '') + ui.amountPad(f, 'amount'), check: (f) => f.amount > 0 ? '' : '금액을 눌러 주세요.' },
      { name: '언제', q: '언제 일이에요?', auto: (f, k, v) => v !== 'other',
        body: (f) => '<div class="pills">' + ui.pill('when', 'today', '오늘', f.when, u.dateLabel(u.today()) === '오늘' ? shortDate(u.today()) : '') + ui.pill('when', 'yday', '어제', f.when, shortDate(u.addDays(u.today(), -1))) + ui.pill('when', 'other', '다른 날', f.when) + '</div>' +
          '<div id="otherDate" ' + (f.when === 'other' ? '' : 'hidden') + ' style="margin-top:16px"><input class="iv-in" type="date" data-k="date" value="' + esc(f.date) + '"></div>',
        onPick: (f, k, v) => { if (v === 'today') f.date = u.today(); if (v === 'yday') f.date = u.addDays(u.today(), -1);
          if (v === 'other') { document.getElementById('otherDate').hidden = false; } },
        check: (f) => (f.when && f.date) ? '' : '날짜를 골라 주세요.' },
      { name: '메모', q: '짧게 남길 말이 있으세요?', lead: (f) => memoHint(f, pocket).lead, skip: true, skipKeys: ['memo'], next: (f) => String(f.memo || '').trim() ? '다음' : '없어요',
        body: (f) => '<input class="iv-in" data-k="memo" maxlength="60" placeholder="' + esc(memoHint(f, pocket).ph) + '" value="' + esc(f.memo) + '">' + memoChips(f) },
      { name: '확인', q: '이렇게 적을게요.', next: () => '장부에 적기',
        body: (f) => '<div class="receipt">' +
          r('종류', f.type === 'sales' ? L.in : L.out + (pocket ? '' : (f.scope === 'personal' ? ' · 개인' : ' · 가게')), 0) +
          r('항목', f.category, 1) + r('날짜', u.dateLabel(f.date) + (u.dateLabel(f.date).includes('월') ? '' : ' · ' + shortDate(f.date)), 3) +
          (String(f.memo || '').trim() ? r('메모', f.memo.trim(), 4) : '') +
          '<div class="r total"><span>금액</span><b>' + u.won(f.amount) + '<button type="button" data-goto="2">고치기</button></b></div></div>' + (f.type === 'sales' ? lastHtml(f.category, f.date) : '') +
          '<p class="muted small" style="margin-top:16px;text-align:center">' + esc(u.readWon(f.amount)) + '</p>',
        click: (e, f) => { const b = e.target.closest('[data-goto]'); if (!b) return; const want = ['무엇을', '어디서', '얼마', '언제', '메모'][+b.dataset.goto];
          const idx = steps.filter((s) => !s.when || s.when(f)).findIndex((s) => s.name === want); if (idx >= 0) ui.ivGo(idx); } }
    ];
    function r(k, v, g) { return '<div class="r"><span>' + esc(k) + '</span><b>' + esc(v) + '<button type="button" data-goto="' + g + '">고치기</button></b></div>'; }
    const vis = steps.filter((s) => !s.when || s.when(f));
    const i0 = pre.jump ? Math.max(0, vis.findIndex((s) => s.name === pre.jump)) : 0;
    ui.ask({ name: '돈 적기', form: f, steps, i: i0, keep: ['scope', 'date', 'when', 'kind', 'type', 'amount'], finish: (f) => {
      // 같은 날 채널별 매출과 총매출을 함께 적으면 두 번 세게 되니 먼저 여쭙기 (지금 앱과 같은 확인)
      const TOT = /총\s*매출/, CH = /홀|매장|배민|배달|쿠팡|요기요|땡겨요|포장/;
      const sameDay = f.type === 'sales' ? st.S.ledger.filter((e) => e.type === 'sales' && e.date === f.date) : [];
      const clash = TOT.test(f.category) ? sameDay.some((e) => !TOT.test(e.category) && CH.test(e.category)) : CH.test(f.category) && sameDay.some((e) => TOT.test(e.category));
      const save = () => {
        const k = st.track(() => st.add({ type: f.type, date: f.date, category: f.category, amount: f.amount, memo: (f.memo || '').trim(), scope: f.type === 'sales' ? undefined : f.scope, link: pre.link || '' })); const row = k.out;
        if (pre.onSaved) pre.onSaved(row);
        doneSheet(row, pre, k.undo);
      };
      const dl = u.dateLabel(f.date);
      if (clash) return ui.confirmBox(dl + (/^(오늘|어제|그제)$/.test(dl) ? '는' : '에는') + ' 이미 ' + (TOT.test(f.category) ? '홀 · 배달 매출이 나눠서' : '총매출이') + ' 적혀 있어요. 함께 적으면 두 번 세지 않게 총매출은 합계에서 빼고 보여 드려요. 그래도 적을까요?', '그래도 적기', '적지 않기', save);
      save();
    } });
  }
  const shortDate = (d) => { const x = u.parse(d); return (x.getMonth() + 1) + '월 ' + x.getDate() + '일 ' + u.WD[x.getDay()] + '요일'; };

  // v64.28 매출 금액 칸 옆 「지난주 토요일 52만」 — 같은 항목 · 같은 요일
  function lastHtml(c, d) { const p = st.lastSay(c, d); return p ? '<p class="lastwk">' + p.label + ' ' + p.wd + '요일 <b>' + esc(p.man) + '</b></p>' : ''; }

  function recallBox() {
    const list = st.S.ledger.slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).filter((e, i, arr) => arr.findIndex((x) => x.category === e.category && x.amount === e.amount) === i).slice(0, 3);
    if (!list.length) return '';
    return '<div class="sec-label" style="margin-top:32px">지난번처럼 적기</div><div class="recall">' + list.map((e) =>
      '<button type="button" data-recall="' + esc(e.id) + '"><div><b>' + esc(e.category) + '</b><span> ' + esc(e.memo || (e.type === 'sales' ? '매출' : '지출')) + '</span></div><em>' + u.won(e.amount) + '</em></button>').join('') + '</div>';
  }
  function catBody(f) {
    const c = st.S.config; const pocket = c.mode === 'pocket';
    const cur = f.category ? f.type + '|' + (f.type === 'sales' ? 'store' : f.scope) + '|' + f.category : '';
    const p = (t, sc, cat, sub) => { const h = ui.pill('pickcat', t + '|' + sc + '|' + cat, cat, cur, sub); return pocket && t !== 'sales' ? h.replace('<span>', '<span class="pc-p">' + GC.pocket.chip(cat)) : h; };
    const nw = (t, sc) => ui.pill('pickcat', 'new|' + t + '|' + sc, '＋ 직접 적기', '');
    const box = '<div id="newCatBox" hidden style="margin-top:16px"><input class="iv-in" data-k="newcat" maxlength="20" placeholder="새 항목 이름, ' + (f.kind === 'in' ? (pocket ? '예) 세뱃돈' : '예) 단체 도시락') : '예) 꽃값') + '"></div>';
    if (f.kind === 'in') return '<div class="pills grid2">' + c.sales.map((x) => p('sales', 'store', x)).join('') + nw('sales', 'store') + '</div>' + box;
    if (pocket) return '<div class="sec-label">자주 쓰는 곳</div><div class="pills">' + c.variable.map((x) => p('variable', 'store', x)).join('') + nw('variable', 'store') + '</div>' +
      '<div class="sec-label">매달 나가는 돈</div><div class="pills">' + (GC.pocket ? GC.pocket.fixedList(c) : c.fixed).map((x) => p('fixed', 'store', x)).join('') + nw('fixed', 'store') + '</div>' + box;
    return '<div class="sec-label">가게 · 그때그때 쓰는 돈</div><div class="pills">' + c.variable.map((x) => p('variable', 'store', x)).join('') + nw('variable', 'store') + '</div>' +
      '<div class="sec-label">가게 · 매달 나가는 돈</div><div class="pills">' + c.fixed.map((x) => p('fixed', 'store', x)).join('') + nw('fixed', 'store') + '</div>' +
      '<div class="sec-label">개인 · 집 살림</div><div class="pills">' + c.personal.map((x) => p('variable', 'personal', x)).join('') + nw('variable', 'personal') + '</div>' + box;
  }
  // v64.8 메모 안내 · 예시는 들어온 돈/나간 돈 · 가게/용돈기입장에 맞게
  function memoHint(f, pocket) {
    if (f.kind === 'in') return pocket ? { lead: '어디서 받은 돈인지 적어 두면 나중에 찾기 쉬워요.', ph: '예) 할아버지 용돈, 심부름값' }
      : { lead: '어디서 들어온 매출인지, 메모할 내용이 있으면 적어 두세요.', ph: '예) 홀 단체 주문, 배달 특이사항' };
    return pocket ? { lead: '어디에 썼는지 적어 두시면 나중에 찾기 쉬워요.', ph: '예) 편의점 간식, 문구점' }
      : { lead: '어디서 샀는지, 무엇을 샀는지 적어 두시면 나중에 찾기 쉬워요.', ph: '예) 노브랜드 감자튀김 2봉' };
  }
  function memoChips(f) {
    const ms = Array.from(new Set(st.S.ledger.filter((e) => e.category === f.category && e.memo).sort((a, b) => b.date.localeCompare(a.date)).map((e) => e.memo))).slice(0, 4);
    if (!ms.length) return '';
    return '<div class="sec-label">전에 쓰신 메모</div><div class="pills">' + ms.map((m) => '<button type="button" class="pill" data-memo="' + esc(m) + '"><span>' + esc(m) + '</span></button>').join('') + '</div>';
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-memo]'); if (!b) return;
    const inp = document.querySelector('#ivStep input[data-k="memo"]'); if (!inp) return;
    inp.value = b.dataset.memo; inp.dispatchEvent(new Event('input', { bubbles: true }));
  });

  function doneSheet(row, pre, undo) {
    const c = st.S.config;
    const m = st.month(u.ym(row.date));
    const line = row.type === 'sales'
      ? u.monthLabel(u.ym(row.date)) + ' 매출은 지금까지 ' + u.man(m.sales) + '이에요.'
      : u.monthLabel(u.ym(row.date)) + (row.scope === 'personal' ? ' 개인 지출은 ' + u.man(m.personal) : ' 가게 지출은 ' + u.man(m.store)) + '이에요.';
    const el = ui.sheet('<div class="done"><div class="seal">' + ui.ic('check') + '</div>' +
      '<h2 class="iv-q" style="font-size:1.4rem">' + u.reveal('장부에 적었어요.') + '</h2>' +
      '<p class="muted fade" style="--d:.4s">' + esc(row.category) + ' ' + u.won(row.amount) + '<br>' + esc(line) + '</p></div>' +
      '<div class="fade" style="--d:.6s;display:grid;gap:12px;margin-top:20px">' +
      (pre.next ? '<button class="btn pri block" data-d="next">' + esc(pre.next.label) + '</button>' : '<button class="btn pri block" data-d="more">하나 더 적기</button>') +
      '<div class="row2"><button class="btn ghost" data-d="photo">' + ui.ic('camera') + ' 영수증 붙이기</button><button class="btn ghost" data-d="home">처음으로</button></div><button class="link" data-d="undo" style="justify-self:center">방금 적은 것 되돌리기</button></div>');
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-d]'); if (!b) return; GC.ui.closeSheet(el);
      const d = b.dataset.d;
      if (d === 'more') write({ kind: row.type === 'sales' ? 'in' : 'out', date: row.date });
      if (d === 'undo') { undo(); ui.toast('되돌렸어요'); }
      if (d === 'home') ui.undoToast('장부에 적었어요', () => { undo(); });
      if (d === 'next') pre.next.run();
      if (d === 'photo') GC.tools.attachPhoto(row.id);
      if (d === 'home') { if (GC.ui.current().name !== 'home') GC.ui.home(); else GC.ui.refresh(); }
      if (d !== 'home' && d !== 'more' && d !== 'next' && GC.ui.current()) GC.ui.refresh();
    });
    if (GC.ui.current()) GC.ui.refresh();
  }

  // ───────── 어제 매출 채우기 ─────────
  function fillYesterday() {
    const y = st.yesterday();
    if (!y.missing.length) { ui.toast('어제 매출은 다 적혀 있어요'); return; }
    const f = {}; y.missing.forEach((c, i) => { f['a' + i] = 0; });
    const steps = y.missing.map((c, i) => ({ name: c, q: '어제 ' + esc(c) + '은 얼마였어요?', lead: hintFor(c), skip: '없었어요', skipKeys: ['a' + i], next: () => '다음',
      body: (f) => lastHtml(c, y.date) + ui.amountPad(f, 'a' + i), check: (f) => f['a' + i] > 0 ? '' : '금액을 눌러 주세요. 어제 이 매출이 없었으면 "없었어요"를 누르세요.' }));
    steps.push({ name: '확인', q: '어제 매출을 이렇게 적을게요.', next: () => '장부에 적기',
      body: (f) => '<div class="receipt">' + y.list.filter((x) => !x.quiet).map((x) => { const i = y.missing.indexOf(x.c); const v = i >= 0 ? f['a' + i] || 0 : x.amt;
        return '<div class="r"><span>' + esc(x.c) + (i >= 0 ? '' : ' <span class="tag">적혀 있음</span>') + '</span><b>' + (v ? u.won(v) : '없음') + '</b></div>'; }).join('') +
        '<div class="r total"><span>어제 합계</span><b>' + u.won(y.list.reduce((a, x) => { const i = y.missing.indexOf(x.c); return a + (i >= 0 ? f['a' + i] || 0 : x.amt); }, 0)) + '</b></div></div>' });
    ui.ask({ name: '어제 매출', form: f, steps, finish: (f) => {
      const k = st.track(() => y.missing.forEach((c, i) => { if (f['a' + i] > 0) st.add({ type: 'sales', date: y.date, category: c, amount: f['a' + i], memo: '' }); }));
      ui.undoToast(k.n ? '어제 매출 ' + k.n + '건을 적었어요' : '적을 것이 없었어요', k.n && k.undo); ui.refresh();
    } });
  }
  // v64.37 조용히 둔 배달앱 매출을 한 곳만 적기. c 가 없으면 어디인지 먼저 고른다
  function addYesterday(c) {
    const y = st.yesterday();
    if (!c && y.quiet.length === 1) c = y.quiet[0];
    const steps = [{ name: '얼마', q: (f) => '어제 ' + esc(f.c) + '은 얼마였어요?', lead: (f) => hintFor(f.c),
      body: (f) => lastHtml(f.c, y.date) + ui.amountPad(f, 'a'), check: (f) => f.a > 0 ? '' : '금액을 눌러 주세요.' }];
    if (!c) steps.unshift({ name: '어디서', q: '어디 매출을 더 적을까요?', auto: true, body: (f) => '<div class="pills col">' + y.quiet.map((x) => ui.pill('c', x, x, f.c)).join('') + '</div>', check: (f) => f.c ? '' : '하나를 골라 주세요.' });
    ui.ask({ name: '어제 매출', form: { c: c || '', a: '' }, keep: ['c'], steps, last: '장부에 적기', finish: (f) => {
      const k = st.track(() => st.add({ type: 'sales', date: y.date, category: f.c, amount: f.a, memo: '' }));
      ui.undoToast('어제 ' + f.c + '을 적었어요', k.undo); ui.refresh();
    } });
  }
  function hintFor(c) {
    const pos = (st.S.config.pos || '');
    if (/배민/.test(c)) return '배민셀프서비스 앱의 정산 화면에서 어제 주문 금액을 보시면 돼요.';
    if (/쿠팡/.test(c)) return '쿠팡이츠 스토어 앱의 매출 관리에서 어제 금액을 보시면 돼요.';
    if (/요기요/.test(c)) return '요기요 사장님 앱에서 어제 주문 금액을 보시면 돼요.';
    if (/땡겨요/.test(c)) return '땡겨요 사장님 앱에서 어제 주문 금액을 보시면 돼요.';
    if (/홀|매장/.test(c)) return pos && !/단말기|기타/.test(pos) ? pos + '의 어제 매출 합계에서 배달 몫을 뺀 금액이에요.' : '카드 단말기 어제 합계에서 배달 몫을 뺀 금액이에요.';
    return '';
  }

  // ───────── 이번 달 고정비 한 번에 적기 ─────────
  function fixedAll(month) {
    const k = month || u.ym(u.today());
    const due = st.fixedDue(k);
    const W = st.S.config.mode === 'pocket' ? '매달 나가는 돈' : '고정비'; // v64.8 용돈기입장에서는 「매달 나가는 돈」
    if (!due.length) { const had = st.S.ledger.some((e) => e.type === 'fixed' && e.date.startsWith(u.prevYm(k))); ui.toast(had ? u.monthLabel(k) + ' ' + u.josa(W, '은', '는') + ' 다 적혀 있어요' : u.monthLabel(u.prevYm(k)) + '에 적힌 ' + u.josa(W, '이', '가') + ' 없어서 불러올 것이 없어요'); return; }
    const f = { pick: due.map((d) => d.from) };
    ui.ask({ name: W, form: f, keep: ['pick'], noAsk: true, steps: [
      { name: '고르기', q: '지난달처럼 적을까요?', lead: u.monthLabel(u.prevYm(k)) + '에 적으신 ' + u.josa(W, '이에요', '예요') + '. 적을 것만 남겨 주세요.', next: () => '이대로 적기',
        body: (f) => '<div class="pills col">' + due.map((d) => '<button type="button" class="pill" data-multi="pick" data-val="' + esc(d.from) + '" aria-pressed="' + f.pick.includes(d.from) + '"><span>' + esc(d.category) + ' · ' + u.won(d.amount) + '</span><small>' + esc((d.scope === 'personal' ? '개인 · ' : '') + (d.memo ? d.memo + ' · ' : '') + u.dateLabel(d.date) + (d.date > u.today() ? ' 예정' : '')) + '</small></button>').join('') + '</div>' +
          '<div class="iv-hint">금액이 달라졌으면 적은 뒤 <b>장부 내역</b>에서 고치시면 돼요.</div>',
        check: (f) => f.pick.length ? '' : '하나 이상 남겨 주세요.' }
    ], finish: (f) => {
      const picked = due.filter((d) => f.pick.includes(d.from));
      const tr = st.track(() => picked.forEach((d) => st.add({ type: 'fixed', scope: d.scope, date: d.date, category: d.category, amount: d.amount, memo: d.memo || '', copiedFromMonth: u.prevYm(k) })));
      ui.undoToast(W + ' ' + picked.length + '건을 적었어요', tr.undo); ui.refresh();
    } });
  }

  // ───────── 월세 · 고정비 금액 (경영 진단용, v64.12) ─────────
  function fixedAmounts() {
    const c = st.S.config; const pk = c.mode === 'pocket' && GC.pocket; const W = pk ? '매달 나가는 돈' : '고정비';
    const items = st.fixedNames(); const old = c.fixedAmt || {}; // v64.14 용돈기입장은 「매달 나가는 돈」 목록
    if (!items.length) { ui.toast('먼저 항목 정리에서 ' + W + ' 항목을 더해 주세요'); return; }
    const f = {}; items.forEach((x, i) => { f['a' + i] = old[x] || 0; });
    const steps = items.map((x, i) => ({ name: x, q: "'" + esc(x) + "'" + u.josa(x, '은', '는').slice(x.length) + '<br>한 달에 얼마예요?', lead: '모르는 것은 나중에 넣어도 돼요.', skip: '나중에', skipKeys: ['a' + i], next: () => '다음',
      body: (f) => ui.amountPad(f, 'a' + i) }));
    ui.ask({ name: W + ' 금액', form: f, noAsk: true, last: '저장하기', steps, finish: (f) => {
      const fa = pk ? Object.assign({}, old) : {}; items.forEach((x, i) => { delete fa[x]; if (f['a' + i] > 0) fa[x] = Math.round(f['a' + i]); });
      if (Object.keys(fa).length) c.fixedAmt = fa; else delete c.fixedAmt;
      st.save(); ui.toast(!Object.keys(fa).length ? '넣은 금액이 없어요' : pk ? '매달 나가는 돈을 넣었어요. 용돈 브리핑에 바로 반영했어요' : '고정비 금액을 넣었어요. 경영 진단에 바로 반영했어요'); ui.refresh();
    } });
  }

  // ───────── 목표 ─────────
  function goal() {
    const c = st.S.config; const pocket = c.mode === 'pocket';
    const pk = u.prevYm(u.ym(u.today())); const prev = st.month(pk);
    const f = { goal: c.goal || 0 };
    ui.ask({ name: '목표', form: f, keep: ['goal'], noAsk: true, last: '정하기', steps: [
      { name: '목표', q: pocket ? '한 달에 얼마를 모으고 싶으세요?' : '이번 달 매출 목표를 정해 볼까요?',
        lead: prev.sales ? '지난달 매출은 ' + u.man(prev.sales) + '이었어요.' : '대략으로 정하셔도 괜찮아요.',
        body: (f) => ui.amountPad(f, 'goal') + (prev.sales && !pocket ? '<div class="pills" style="margin-top:16px">' +
          [1, 1.05, 1.1].map((k) => { const v = Math.round(prev.sales * k / 1e5) * 1e5; return '<button type="button" class="pill" data-kp-set="' + v + '"><span>' + (k === 1 ? '지난달만큼' : '지난달보다 ' + Math.round((k - 1) * 100) + '%') + '</span><small>' + u.man(v) + '</small></button>'; }).join('') + '</div>' : ''),
        click: (e, f) => { const b = e.target.closest('[data-kp-set]'); if (!b) return; f.goal = +b.dataset.kpSet; document.getElementById('kpN').textContent = u.comma(f.goal); document.getElementById('kpR').textContent = u.readWon(f.goal); },
        check: (f) => f.goal > 0 ? '' : '금액을 눌러 주세요.' }
    ], finish: (f) => { c.goal = f.goal; st.save(); ui.toast('목표를 ' + u.josa(u.man(f.goal), '으로', '로') + ' 정했어요'); ui.refresh(); } });
  }

  GC.flows = { setup, write, fillYesterday, addYesterday, fixedAll, fixedAmounts, fixedManage, fixedEnd, fixedNew, goal, hintFor };
})(window.GC);
