/* 가게콕핏 컨시어지 — 한 줄로 적기
   "어제 배민 32만", "식자재 노브랜드 12만 8천원", "15일 월세 250만" 처럼
   말하듯 적은 한 줄을 읽어서 돈 적기 인터뷰를 미리 채워 준다.
   읽어 낸 것은 늘 확인 화면에서 한 번 보여 드리고 적는다. */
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
    if (/그저께|그제|엊그제/.test(s)) hits.push([u.addDays(t, -2), /그저께|엊그제|그제/]);
    else if (/어제/.test(s)) hits.push([u.addDays(t, -1), /어제/]);
    else if (/오늘/.test(s)) hits.push([t, /오늘/]);
    if ((m = s.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/)) || (m = s.match(/(?:^|\s)(\d{1,2})\/(\d{1,2})(?=\s|$)/))) {
      const mo = +m[1]; const da = +m[2];
      if (mo >= 1 && mo <= 12 && da >= 1 && da <= 31) {
        let y = +t.slice(0, 4); let d = y + '-' + u.pad(mo) + '-' + u.pad(Math.min(da, u.daysIn(y, mo)));
        if (d > t) { y--; d = y + '-' + u.pad(mo) + '-' + u.pad(Math.min(da, u.daysIn(y, mo))); }
        hits.push([d, new RegExp(m[0].trim().replace(/[/]/g, '\\/'))]);
      }
    } else if ((m = s.match(/(\d{1,2})\s*일(?![\d])/))) {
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
    [/고기|육류|삼겹/, ['육류']], [/원두|커피콩/, ['원두']], [/우유|시럽/, ['우유 · 시럽']],
    [/술|주류|맥주|소주/, ['주류', '주류 · 음료']], [/숯|가스통/, ['숯 · 가스']],
    [/수수료/, ['배달앱 수수료', '카드 수수료']], [/소모품|비품|세제|휴지|고무장갑/, ['소모품', '비품 · 소모품', '생필품', '생활용품']]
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

  GC.quick = { parse, describe, start, canListen, listen, _readAmount: readAmount, _readDate: readDate };
})(window.GC);
