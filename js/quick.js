/* 가게콕핏 컨시어지 — 한 줄로 적기
   "어제 배민 32만", "식자재 노브랜드 12만 8천원", "15일 월세 250만" 처럼
   말하듯 적은 한 줄을 읽어서 돈 적기 인터뷰를 미리 채워 준다.
   읽어 낸 것은 늘 확인 화면에서 한 번 보여 드리고 적는다.
   v64.28 "어제 홀 85만 배민 32만, 마트에서 양파 3만 5천원" 처럼 여러 건도 한 번에(many → 미리보기). 카드 문자 · 피클 글 · 엑셀 표를 붙여 넣으면 알아서 갈라 준다. */
(function (GC) {
  'use strict';
  const u = GC.u;

  // 숫자 읽기: 32만 / 32만 5천 / 3만5천원 / 325,000 / 1억 2천만 / 32.5만
  const NUM = /(\d[\d,]*(?:\.\d+)?)\s*(억|천만|백만|십만|만|천|백)?/g;
  const UNIT = { '억': 1e8, '천만': 1e7, '백만': 1e6, '십만': 1e5, '만': 1e4, '천': 1e3, '백': 100 };
  function readAmount(s) {
    // 금액으로 보이는 덩어리를 찾는다: 숫자+단위가 이어진 구간
    const re = /(\d[\d,]*(?:\.\d+)?\s*(?:억|천만|백만|십만|만|천|백)?\s*)+(원)?/g;
    let best = null; let m;
    while ((m = re.exec(s))) {
      const chunk = m[0];
      // 날짜(15일, 3월, 3/15)로 쓰인 숫자는 건너뛴다
      const after = s.slice(m.index + chunk.length, m.index + chunk.length + 1);
      if (/^[일월시분\/]/.test(after) && !/[만천백억원]/.test(chunk)) continue;
      if (/\/\s*$/.test(s.slice(0, m.index))) continue;
      let total = 0; let part; let hasUnit = false; NUM.lastIndex = 0;
      let carry = 0;
      while ((part = NUM.exec(chunk))) {
        const n = parseFloat(part[1].replace(/,/g, '')); if (isNaN(n)) continue;
        if (part[2]) { hasUnit = true; const mul = UNIT[part[2]];
          if (mul >= 1e4) { total += (carry + n) * mul; carry = 0; } else carry += n * mul;
        } else carry += n;
      }
      total += carry;
      if (!total) continue;
      const score = (hasUnit || m[2] ? 2 : 0) + (total >= 1000 ? 1 : 0);
      if (!best || score > best.score || (score === best.score && total > best.total)) best = { total: Math.round(total), score, text: chunk + (m[2] ? '' : '') };
    }
    return best;
  }

  function lastWeekday(target, today) {
    const d = u.parse(today); const cur = d.getDay();
    let back = (cur - target + 7) % 7;
    return u.addDays(today, -back);
  }
  function readDate(s, today) {
    const t = today || u.today();
    const hits = [];
    let m;
    if ((m = s.match(/(\d{4})\s?[.\/-]\s?(\d{1,2})\s?[.\/-]\s?(\d{1,2})(?!\d)/)) && +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= u.daysIn(+m[1], +m[2]) && +m[1] >= 2000) hits.push([m[1] + '-' + u.pad(+m[2]) + '-' + u.pad(+m[3]), new RegExp(m[0].replace(/[./]/g, '\\$&'))]);
    else if (/그저께|그제|엊그제/.test(s)) hits.push([u.addDays(t, -2), /그저께|엊그제|그제/]);
    else if (/어제|어저께/.test(s)) hits.push([u.addDays(t, -1), /어제|어저께/]);
    else if (/오늘/.test(s)) hits.push([t, /오늘/]);
    if ((m = s.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/)) || (m = s.match(/(?:^|\s)(\d{1,2})\/(\d{1,2})(?=\s|$)/))) {
      const mo = +m[1]; const da = +m[2];
      if (mo >= 1 && mo <= 12 && da >= 1 && da <= 31) {
        let y = +t.slice(0, 4); let d = y + '-' + u.pad(mo) + '-' + u.pad(Math.min(da, u.daysIn(y, mo)));
        if (d > t) { y--; d = y + '-' + u.pad(mo) + '-' + u.pad(Math.min(da, u.daysIn(y, mo))); }
        hits.push([d, new RegExp(m[0].trim().replace(/[/]/g, '\\/'))]);
      }
    } else if ((m = s.match(/지난\s*달\s*(\d{1,2})\s*일/))) {
      const k = u.prevYm(u.ym(t)); const [y, mo] = k.split('-').map(Number);
      if (+m[1] >= 1 && +m[1] <= 31) hits.push([k + '-' + u.pad(Math.min(+m[1], u.daysIn(y, mo))), new RegExp(m[0])]);
    } else if ((m = s.match(/(\d{1,2})\s*일(?![\d요])/))) {
      const da = +m[1];
      if (da >= 1 && da <= 31) {
        let k = u.ym(t); let [y, mo] = k.split('-').map(Number);
        let d = k + '-' + u.pad(Math.min(da, u.daysIn(y, mo)));
        if (d > t) { k = u.prevYm(k); [y, mo] = k.split('-').map(Number); d = k + '-' + u.pad(Math.min(da, u.daysIn(y, mo))); }
        hits.push([d, new RegExp(m[0])]);
      }
    } else if ((m = s.match(/(지난\s*주?\s*)?([일월화수목금토])요일/))) {
      let d = lastWeekday(u.WD.indexOf(m[2]), t);
      if (m[1] && d === t) d = u.addDays(t, -7);
      if (/주/.test(m[1] || '')) { const mon = lastWeekday(1, t); if (d >= mon) d = u.addDays(d, -7); } // 「지난주 수요일」 = 월요일에 시작하는 지난주의 수요일
      hits.push([d, new RegExp(m[0])]);
    }
    return hits[0] || null;
  }

  // 말 → 항목 (설정에 실제로 있는 항목에만 붙인다)
  const SALES_WORDS = /매출|벌었|벌어|팔았|판매|들어왔|들어온|입금|받았|수입|용돈|월급/;
  const OUT_WORDS = /샀|구입|구매|결제|지출|냈|썼|나갔|나간|지불|계산했|주문했|줬|주었|드렸|보냈|봤/;
  const ALIAS = [
    [/배달의\s*민족|배민/, ['배민']],
    [/쿠팡\s*이츠|쿠팡/, ['쿠팡이츠']],
    [/요기요/, ['요기요']], [/땡겨요/, ['땡겨요']],
    [/홀/, ['홀 매출']], [/포장|테이크아웃/, ['포장 매출']],
    [/알바비|알바|아르바이트비|직원\s*월급|급여|인건비|인건/, ['인건비']],
    [/장\s*봤|마트|노브랜드|이마트|코스트코|트레이더스|식자재|재료/, ['식자재', '장보기', '안주 식자재']],
    [/박스|봉투|용기|포장지|포장재/, ['포장재', '테이크아웃 컵 · 빨대']],
    [/전기|가스비|수도|관리비/, ['관리비', '아파트 관리비', '공과금']],
    [/인터넷|핸드폰|휴대폰|전화|통신/, ['통신비', '통신비 · 인터넷']],
    [/보험/, ['보험료']], [/세무|기장/, ['세무 기장료']],
    [/월세|임대료/, ['월세', '월세 · 대출이자', '집 월세']],
    [/광고|홍보|전단/, ['광고비', '마케팅 · 광고비']],
    [/병원|약국|약값/, ['병원 · 약']], [/외식|밥\s*먹|식당/, ['외식', '외식 · 배달']],
    [/주유|기름|택시|버스|지하철|교통/, ['교통 · 유류비', '교통']],
    [/고기|육류|삼겹|정육|패티/, ['육류', '식자재']], [/원두|커피콩/, ['원두']], [/우유|시럽/, ['우유 · 시럽']],
    [/술|주류|맥주|소주/, ['주류', '주류 · 음료']], [/숯|가스통/, ['숯 · 가스']],
    [/수수료/, ['배달앱 수수료', '카드 수수료']], [/소모품|비품|세제|휴지|고무장갑/, ['소모품', '비품 · 소모품', '생필품', '생활용품']],
    [/다이소|철물|문구/, ['소모품', '비품 · 소모품', '생필품']], [/채소|야채|양파|감자|상추|토마토|청과|축산|푸드|유통|농산|수산/, ['식자재', '장보기', '안주 식자재', '채소 · 쌈']],
    [/카페|커피|간식|편의점/, ['외식', '외식 · 배달']]
  ];
  function allCats(c) {
    const out = [];
    c.sales.forEach((x) => out.push({ type: 'sales', scope: 'store', category: x }));
    c.variable.forEach((x) => out.push({ type: 'variable', scope: 'store', category: x }));
    c.fixed.forEach((x) => out.push({ type: 'fixed', scope: 'store', category: x }));
    if (c.mode !== 'pocket') (c.personal || []).forEach((x) => out.push({ type: 'variable', scope: 'personal', category: x }));
    return out;
  }
  function readCategory(s, c, kindHint) {
    const cats = allCats(c);
    const personalHint = /개인|집에서|우리\s*집|생활비|살림/.test(s);
    const fits = (x) => (!kindHint || (kindHint === 'in') === (x.type === 'sales')) && (!personalHint || x.type === 'sales' || x.scope === 'personal' || c.mode === 'pocket');
    // 1) 항목 이름이 그대로 들어 있으면 가장 확실하다 (긴 이름부터)
    const direct = cats.filter(fits).map((x) => ({ x, keys: x.category.split(/\s*·\s*|\s+/).filter((k) => k.length >= 2 && k !== '매출') }))
      .map((o) => ({ ...o, full: s.includes(o.x.category), kw: o.keys.filter((k) => s.includes(k)) }))
      .filter((o) => o.full || o.kw.length)
      .map((o) => ({ ...o, rank: (o.full ? 100 + o.x.category.length : 0) + o.kw.join('').length * 2 - (o.x.scope === 'personal' && !personalHint && !o.full ? 50 : 0) - (o.full ? 0 : o.keys.length - o.kw.length) }))
      .sort((a, b) => b.rank - a.rank);
    if (direct.length) {
      let pick = direct[0];
      if (/수수료/.test(s)) pick = direct.find((o) => o.x.type !== 'sales') || null;
      else if (kindHint !== 'out') pick = direct.find((o) => o.x.type === 'sales') || direct[0];
      if (pick) return { ...pick.x, word: pick.full ? pick.x.category : pick.kw.sort((a, b) => b.length - a.length)[0] };
    }
    // 2) 흔히 쓰는 말
    for (const [re, names] of ALIAS) {
      const m = s.match(re); if (!m) continue;
      for (const n of names) {
        if (/수수료/.test(s) && !/수수료/.test(n) && ['배민', '쿠팡이츠', '요기요', '땡겨요'].includes(n)) continue;
        const hit = cats.filter(fits).find((x) => x.category === n || x.category === n + ' 매출' || x.category.startsWith(n + ' '));
        if (hit) return { ...hit, word: m[0] };
      }
    }
    if (c.industryKey === 'pocket') { // v64.27 용돈기입장 기본 항목 8개
      const g = GC.store.pocketGuess(s); const hit = g && cats.filter(fits).find((x) => x.category === g.n);
      if (hit) return { ...hit, word: s.match(g.re)[0] };
    }
    return null;
  }

  const PARTICLES = /^(은|는|이|가|을|를|에|에서|으로|로|와|과|도|만|좀|요|어요|했어요|했음|씀|원)$/;
  function parse(text, cfg, today) {
    const s = String(text || '').replace(/\s+/g, ' ').trim();
    const c = cfg || GC.store.S.config;
    const out = { text: s, amount: 0, date: '', category: '', type: '', scope: 'store', kind: '', memo: '' };
    if (!s) return out;
    let rest = s;
    const d = readDate(s, today);
    if (d) { out.date = d[0]; rest = rest.replace(d[1], ' '); }
    const a = readAmount(rest);
    if (a) { out.amount = a.total; rest = rest.replace(a.text, ' '); }
    let kind = SALES_WORDS.test(s) ? 'in' : OUT_WORDS.test(s) ? 'out' : '';
    const cat = readCategory(s, c, kind);
    if (cat) {
      out.category = cat.category; out.type = cat.type; out.scope = cat.scope;
      kind = cat.type === 'sales' ? 'in' : 'out';
      if (cat.word && !/마트|노브랜드|이마트|코스트코|트레이더스/.test(cat.word)) rest = rest.replace(cat.word, ' ');
    }
    out.kind = kind;
    if (kind === 'in' && !out.type) out.type = 'sales';
    // 남은 말 = 메모 (조사·군더더기·동사 빼고)
    rest = rest.replace(/[.,!?~]/g, ' ');
    out.memo = rest.split(' ').map((w) => w.replace(/(에서|으로|에|은|는|을|를|이랑|하고)$/, '')).filter((w) => w &&
      !SALES_WORDS.test(w) && !OUT_WORDS.test(w) && !PARTICLES.test(w) && !/^(매출|지출|개인|가게|돈|어|요|음|다|했|했어|했어요|해서|그리고)$/.test(w))
      .join(' ').trim().slice(0, 60);
    if (out.memo === out.category) out.memo = '';
    return out;
  }

  // ── v64.28 여러 건 한 번에 ──
  const N = '(?:\\d{1,3}(?:,\\d{3})+(?!\\d)|\\d+(?:\\.\\d+)?)', U = '(?:억|천만|백만|십만|만|천|백)';
  const NOT_WON = '(?!\\s*(?:개|명|장|박스|봉|kg|병|판|번|인분|잔|캔|팩|일|월|시|분|차|층|호|년|주|%|[\\/:]))';
  const AMTS = new RegExp('(?:' + N + '\\s*' + U + '\\s*)+(?:' + N + '(?!\\d)' + NOT_WON + ')?\\s*원?|' + N + '(?!\\d)' + NOT_WON + '\\s*원?', 'g');
  // 문장 속 금액을 모두: 32만 · 3만 5천원 · 325,000 · 1억 2천만 → [{ n, at, len }]. 날짜 · 개수 · 전화번호 같은 숫자는 뺀다
  function amounts(s) {
    const out = [];
    for (const m of s.matchAll(AMTS)) {
      const unit = /[만천백억원]/.test(m[0]);
      if (!unit && (/[\/:.\-]\s*$/.test(s.slice(0, m.index)) || /^\s*-\d/.test(s.slice(m.index + m[0].length)))) continue;
      let big = 0, small = 0; NUM.lastIndex = 0;
      for (let p; (p = NUM.exec(m[0]));) { const n = parseFloat(p[1].replace(/,/g, '')), w = UNIT[p[2]];
        if (!w) small += n; else if (w >= 1e4) { big += (small + n) * w; small = 0; } else small += n * w; }
      const n = Math.round(big + small);
      if (n >= 100 || (unit && n > 0)) out.push({ n, at: m.index, len: m[0].length });
    }
    return out;
  }
  const VERB = /^\s*(?:어치|정도|쯤)?\s*(?:샀|사고|사 |썼|쓰고|냈|내고|나갔|나감|나가고|벌었|벌고|팔았|팔고|들어왔|들어옴|들어오고|받았|받고|결제했|결제하고|지출했|줬|주고|보냈)[가-힣]*/;
  const MINE = /개인|집에서|우리\s*집|생활비|살림/;
  const DROP = /^(은|는|이|가|을|를|에|에서|으로|로|와|과|랑|도|만|좀|원|돈|가게|매출|지출|개인|그리고|또|했어|했어요|했음|들어감|씀|이요|요|값|비|사고|내고|쓰고|팔고|벌고)$/;
  // 여러 말 → 장부에 적을 줄. 날짜는 뒤 문장으로 이어지고, 항목을 모르면 '미분류' + unsure
  function many(text, cfg, today) {
    const c = cfg || GC.store.S.config, t = today || u.today(), out = []; let date = '';
    const all = SALES_WORDS.test(text) && !OUT_WORDS.test(text) ? 'in' : '';
    String(text || '').split(/\n|,(?!\d{3}(?!\d))|\.(?!\d)|그리고/).forEach((part) => {
      let s = part.replace(/\s+/g, ' ').trim() + ' ';
      const d = readDate(s, t); if (d) { date = d[0]; s = s.replace(d[1], ' '); }
      const am = amounts(s); let at = 0;
      am.forEach((a, i) => {
        let end = a.at + a.len; const v = s.slice(end).match(VERB);
        if (i === am.length - 1) end = s.length; else if (v) end += v[0].length; // 「양파 3만 샀고 배민 32만」 — 샀고는 앞의 것
        const bit = s.slice(at, a.at) + ' ' + s.slice(a.at + a.len, end); at = end;
        const dir = OUT_WORDS.test(bit) || /사고|내고|쓰고|나감/.test(bit) ? 'out' : SALES_WORDS.test(bit) ? 'in' : '';
        const cat = readCategory(bit, c, dir) || (dir === 'in' ? null : readCategory(bit, c, ''));
        const mine = MINE.test(bit) && c.mode !== 'pocket';
        const memo = bit.replace(/[.,!?~]/g, ' ').split(/\s+/).map((w) => w.replace(/(에서|으로|에다|이랑|하고|에|은|는|을|를)$/, ''))
          .filter((w) => w && !DROP.test(w) && !SALES_WORDS.test(w) && !OUT_WORDS.test(w) && !MINE.test(w) && !(cat && cat.category.replace(/\s/g, '').includes(w))).join(' ').slice(0, 60);
        out.push(Object.assign({ date: date || t, amount: a.n, memo }, cat ? { type: cat.type, scope: cat.scope, category: cat.category }
          : (dir || all) === 'in' ? { type: 'sales', scope: 'store', category: c.sales[0], unsure: 1 } : { type: 'variable', scope: mine ? 'personal' : 'store', category: '미분류', unsure: 1 }));
      });
    });
    return out;
  }
  // 붙여 넣은 것이 무엇인지: 'auto'(피클 글 · JSON) · 'table'(엑셀에서 복사한 표) · 'sms'(카드 문자) · 'many'(두 건 이상) · 'one'
  function kindOf(text) {
    const x = String(text || '').trim(); if (!x) return '';
    if (GC.auto && GC.auto.isPickle(x)) return 'auto';
    if (/\t/.test(x) && /날짜|일자|일시|승인일/.test(x) && /금액/.test(x)) return 'table';
    if (GC.sms && GC.sms.looks(x)) return 'sms';
    return many(x).length > 1 ? 'many' : 'one';
  }

  // 여러 건 미리보기: 항목 고치기 · 한 건 빼기 → N건 모두 적기. onDone 은 다 적은 뒤(입력 칸 비우기)
  function preview(rows, onDone) {
    const ui = GC.ui, st = GC.store, esc = u.esc, c = st.S.config, pocket = c.mode === 'pocket';
    const groups = [[pocket ? '들어온 돈' : '매출', 'sales', 'store', c.sales], [pocket ? '자주 쓰는 곳' : '가게 지출', 'variable', 'store', c.variable.concat(c.variable.includes('미분류') ? [] : ['미분류'])], [pocket ? '매달 나가는 돈' : '고정비', 'fixed', 'store', c.fixed]].concat(pocket ? [] : [['개인', 'variable', 'personal', c.personal || []]]);
    const val = (r) => r.type + '|' + (r.type === 'sales' ? 'store' : r.scope) + '|' + r.category;
    const same = (r) => st.S.ledger.some((e) => e.date === r.date && e.type === r.type && e.category === r.category && e.amount === r.amount);
    const line = (r, i) => { const w = r.type === 'sales' && st.lastSay(r.category, r.date);
      return '<div class="many' + (r.off ? ' off' : '') + '"><div class="m-main"><select data-mi="' + i + '" aria-label="' + (i + 1) + '번째 항목"' + (r.unsure ? ' class="unsure"' : '') + (r.off ? ' disabled' : '') + '>' +
        groups.map(([n, t, sc, list]) => '<optgroup label="' + n + '">' + list.map((x) => { const v = t + '|' + sc + '|' + x; return '<option value="' + esc(v) + '"' + (v === val(r) ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</optgroup>').join('') + '</select>' +
        '<small>' + esc([u.dateLabel(r.date), r.memo, r.unsure && '항목을 골라 주세요', same(r) && '같은 내역이 이미 있어요', w && w.label + ' ' + w.man].filter(Boolean).join(' · ')) + '</small></div>' +
        '<span class="m-amt' + (r.type === 'sales' ? ' gain' : '') + '">' + (r.type === 'sales' ? '+' : '') + u.won(r.amount) + '</span><button class="btn sm ghost" data-mx="' + i + '" style="padding:0 12px">' + (r.off ? '넣기' : '빼기') + '</button></div>'; };
    const body = () => { const on = rows.filter((r) => !r.off), sum = (f) => on.filter(f).reduce((a, r) => a + r.amount, 0), a = sum((r) => r.type === 'sales'), b = sum((r) => r.type !== 'sales');
      return '<div class="panel">' + rows.map(line).join('') + '</div><p class="muted" style="text-align:center;margin:12px 0">' + esc([a && groups[0][0] + ' ' + u.won(a), b && (pocket ? '나간 돈 ' : '지출 ') + u.won(b)].filter(Boolean).join(' · ')) + '</p>' +
        '<button class="btn pri block" data-mgo' + (on.length ? '' : ' disabled') + '>' + on.length + '건 모두 적기</button>'; };
    const el = ui.sheet('<div data-mb>' + body() + '</div>', { title: rows.length + '건으로 알아들었어요' }); const box = el.querySelector('[data-mb]');
    el.addEventListener('change', (e) => { const i = e.target.dataset.mi; if (i == null) return; const [type, scope, category] = e.target.value.split('|'); Object.assign(rows[+i], { type, scope, category, unsure: 0 }); box.innerHTML = body(); });
    el.addEventListener('click', (e) => {
      const x = e.target.closest('[data-mx]'); if (x) { const r = rows[+x.dataset.mx]; r.off = !r.off; box.innerHTML = body(); return; }
      if (!e.target.closest('[data-mgo]')) return;
      const on = rows.filter((r) => !r.off); ui.closeSheet(el);
      const k = st.track(() => on.forEach((r) => st.add({ type: r.type, scope: r.scope, date: r.date, category: r.category, amount: r.amount, memo: r.memo })));
      if (onDone) onDone(); ui.refresh(); ui.undoToast(on.length + '건을 장부에 적었어요', k.undo);
    });
  }
  // 홈의 한 칸: 무엇이든 받아서 알맞은 길로. done = 다 받았으니 칸을 비워도 됨
  function take(text, done) {
    const k = kindOf(text);
    if (k === 'many') return preview(many(text), done);
    if (k === 'table') { done(); return GC.tools.importRows(text.trim().split(/\r?\n/).map((l) => l.split('\t'))); }
    if (k === 'auto' || k === 'sms') { const r = GC.auto.ingestText(text, 'paste'); if (r.ok) done(); GC.ui.refresh(); return r.ok ? GC.ui.undoToast(r.msg, r.undo) : GC.ui.toast(r.msg); }
    start(text); done();
  }

  // 무엇을 읽어 냈는지 한 줄로
  function describe(p) {
    const bits = [];
    if (p.date) bits.push(u.dateLabel(p.date));
    if (p.category) bits.push(p.category);
    if (p.amount) bits.push(u.won(p.amount));
    if (p.memo) bits.push('“' + p.memo + '”');
    return bits.join(' · ');
  }

  // 돈 적기 인터뷰로 넘긴다. 다 읽었으면 확인 화면부터, 아니면 빈 곳부터 여쭌다.
  function start(text) {
    const p = parse(text);
    if (!p.amount && !p.category) {
      GC.ui.toast('잘 못 알아들었어요. 차근차근 여쭤볼게요.');
      GC.flows.write({});
      return p;
    }
    const pre = { memo: p.memo };
    if (p.kind) pre.kind = p.kind;
    if (p.type) pre.type = p.type;
    if (p.category) { pre.category = p.category; pre.scope = p.scope; }
    if (p.amount) pre.amount = p.amount;
    if (p.date) pre.date = p.date; else pre.date = u.today();
    pre.jump = p.category && p.amount ? '확인' : p.category ? '얼마' : p.kind ? '어디서' : '무엇을';
    GC.flows.write(pre);
    return p;
  }

  // 말로 적기 (기기가 받아쓰기를 지원할 때만 보여 준다)
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  function canListen() { return !!Rec; }
  function listen(onText, onState) {
    if (!Rec) return;
    let r;
    try { r = new Rec(); } catch (e) { GC.ui.toast('이 기기에서는 말로 적기를 쓸 수 없어요.'); return; }
    r.lang = 'ko-KR'; r.interimResults = true; r.maxAlternatives = 1;
    let final = '';
    r.onresult = (e) => { let t = ''; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; final = t; onText(t, false); };
    r.onerror = (e) => { onState('off'); GC.ui.toast(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? '마이크를 쓸 수 없어요. 글로 적어 주세요.' : '잘 안 들렸어요. 한 번 더 말씀해 주세요.'); };
    r.onend = () => { onState('off'); if (final) onText(final, true); };
    try { r.start(); onState('on'); } catch (e) { onState('off'); }
    return r;
  }

  GC.quick = { parse, describe, start, amounts, many, kindOf, take, canListen, listen, _readAmount: readAmount, _readDate: readDate };
})(window.GC);
