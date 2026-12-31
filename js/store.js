/* 가게콕핏 컨시어지 — 장부 데이터와 계산
   장부 한 줄의 모양은 지금 가게콕핏(2d.html)과 같게 둔다:
   { id, type:'sales'|'fixed'|'variable', date:'YYYY-MM-DD', category, amount, memo,
     scope:'store'|'personal'(지출만), by:'owner'|'pickle', link, receipts:[{id,name,thumb}], createdAt }
   로그인하지 않으면 이 기기 안에만, 로그인하면 계정(클라우드)에도 저장한다 (js/cloud.js). */
(function (GC) {
  'use strict';
  const u = GC.u;
  const KEY = 'gcc.v1';

  // ── 업종 템플릿 (지금 앱의 사용 용도 템플릿을 옮김) ──
  const DELIVERY = ['배민', '쿠팡이츠', '요기요', '땡겨요'];
  const POS = ['토스포스', '포스뱅크', '오케이포스', '이지포스', '유니온포스', '페이히어', '배민포스', '단말기만 써요', '기타'];
  const BASE_FIXED = ['월세', '관리비', '인건비', '통신비', '보험료', '세무 기장료'];
  // v64.27 용돈기입장 기본 지출 항목 8개. ic · v(색 --pc1~8, css/app.css)는 막대 · 칩 · 내역에 똑같이 쓴다. re = 말 · 가게 이름으로 항목 짐작(보는 순서는 POCKET_GUESS)
  const POCKET_CATS = [
    { n: '식비', ic: 'bowl', v: 1, re: /식비|외식|밥|식당|점심|장\s*(봤|보기)|(?<!스)마트|반찬|배달|배민|쿠팡\s*이츠|요기요|김밥|치킨|피자|분식|떡볶이|노브랜드|코스트코/ },
    { n: '카페·간식', ic: 'cup', v: 2, re: /카페|커피|간식|스타벅스|투썸|이디야|빵|베이커리|디저트|아이스크림|음료|편의점|GS25|세븐일레븐|과자/i },
    { n: '생활·공과금', ic: 'bulb', v: 3, re: /생활|공과금|관리비|전기|가스비|수도|통신|휴대폰|인터넷|세제|휴지|생필품|다이소|세탁|월세|보험/ },
    { n: '쇼핑·의류', ic: 'bag', v: 4, re: /쇼핑|의류|옷|신발|운동화|가방|화장품|쿠팡(?!\s*이츠)|네이버페이|무신사|문구|학용품/ },
    { n: '여가·취미', ic: 'ticket', v: 5, re: /여가|취미|문화|영화|CGV|공연|여행|숙박|게임|노래방|운동(?!화)|헬스|구독|넷플릭스|유튜브|장난감/i },
    { n: '교통·주유', ic: 'car', v: 6, re: /교통|주유|기름값|택시|버스|지하철|기차|KTX|주차|톨비|하이패스/i },
    { n: '건강·병원', ic: 'cross', v: 7, re: /건강|병원|약국|약값|치과|한의원|의원|영양제/ },
    { n: '경조사·기타', ic: 'gift', v: 8, re: /경조사|축의|부의|조의|결혼식|장례|선물|회비|기부/ }
  ];
  const POCKET_GUESS = [6, 5, 7, 1, 4, 2, 3, 0].map((i) => POCKET_CATS[i]);
  const pocketGuess = (t) => POCKET_GUESS.find((x) => x.re.test(String(t || ''))) || null;
  // 예전 기본 항목(이 앱 · 2d.html) → 새 항목
  const POCKET_OLD = { 간식: '카페·간식', '학식·식비': '식비', 학용품: '쇼핑·의류', 교통: '교통·주유', 장난감: '여가·취미', 생활용품: '생활·공과금' };
  // 옛 이름이면 새 이름으로. 그 이름을 직접 항목으로 더해 쓰고 있으면 그대로
  const pocketCat = (n, c) => (c && c.industryKey === 'pocket' && Object.prototype.hasOwnProperty.call(POCKET_OLD, n) && !c.variable.includes(n) ? POCKET_OLD[n] : n);
  // 예전 기본 항목 이름으로 적힌 줄을 새 항목으로 보여 줌(처음 이름은 was 에 남김). 계정의 줄은 고쳐 쓸 때만 바뀜
  function pocketRow(e, c) {
    if (e.type !== 'variable') return e;
    const n = pocketCat(e.category, c); if (n !== e.category) { e.was = e.category; e.category = n; }
    return e;
  }
  // 용돈기입장 설정을 새 8개로 한 번만 옮김(pocketCats 표시) — 직접 만든 항목은 뒤에 그대로
  function pocketUp(s) {
    const c = s && s.config; if (!c || c.industryKey !== 'pocket') return;
    if (!c.pocketCats) {
      const base = POCKET_CATS.map((x) => x.n);
      c.variable = base.concat((c.variable || []).filter((x) => !POCKET_OLD[x] && !base.includes(x))); c.pocketCats = base.length;
    }
    (s.ledger || []).forEach((e) => pocketRow(e, c));
  }
  const INDUSTRIES = [
    { k: 'western', n: '양식 · 버거', sub: '버거, 파스타, 브런치', v: ['식자재', '포장재', '소모품', '광고비', '배달앱 수수료'] },
    { k: 'korean', n: '한식', sub: '백반, 찌개, 국밥', v: ['식자재', '쌀 · 양곡', '포장재', '소모품', '배달앱 수수료'] },
    { k: 'meat', n: '고깃집', sub: '삼겹살, 갈비', v: ['육류', '채소 · 쌈', '주류 · 음료', '숯 · 가스', '소모품'] },
    { k: 'cafe', n: '카페 · 디저트', sub: '커피, 베이커리', v: ['원두', '우유 · 시럽', '베이커리 디저트', '테이크아웃 컵 · 빨대', '비품 · 소모품'] },
    { k: 'bunsik', n: '분식', sub: '떡볶이, 김밥', v: ['떡 · 어묵', '식자재', '포장재', '소모품', '배달앱 수수료'] },
    { k: 'japanese', n: '일식', sub: '초밥, 돈가스', v: ['수산물', '식자재', '주류', '소모품', '배달앱 수수료'] },
    { k: 'hof', n: '호프 · 주점', sub: '맥주, 안주', v: ['주류', '안주 식자재', '소모품', '광고비', '배달앱 수수료'] },
    { k: 'general', n: '미용 · 일반 가게', sub: '미용실, 공방, 소매', sales: ['일일 총매출', '시술 · 서비스 매출', '제품 판매 매출'], v: ['소모품', '마케팅 · 광고비', '카드 수수료', '기타 변동비'] },
    { k: 'home', n: '우리 집 가계부', sub: '가게 없이 집 살림만', pocketish: true,
      sales: ['월급', '부수입', '이자 수익'], f: ['아파트 관리비', '월세 · 대출이자', '통신비 · 인터넷', '보험료', '구독료'], v: ['장보기', '외식 · 배달', '교통 · 유류비', '생필품', '문화 · 여가'] },
    { k: 'pocket', n: '용돈기입장', sub: '아이 · 학생 용돈 관리', pocketish: true,
      sales: ['용돈', '아르바이트', '기타 수입'], f: ['저축', '통신비', '구독료'], v: POCKET_CATS.map((x) => x.n) }
  ];
  const PERSONAL = ['식비', '외식', '생활용품', '개인 쇼핑', '집 월세', '공과금', '여가비', '자동차 할부금', '전자기기', '병원 · 약'];

  function templateFor(k, apps) {
    const t = INDUSTRIES.find((x) => x.k === k) || INDUSTRIES[0];
    const sales = t.sales ? t.sales.slice() : ['홀 매출'].concat((apps || []).map((a) => a + ' 매출'), ['포장 매출', '기타 매출']);
    return {
      industryKey: t.k, industryName: t.n,
      mode: t.k === 'pocket' || t.k === 'home' ? 'pocket' : 'pro',
      sales, fixed: t.f ? t.f.slice() : BASE_FIXED.slice(), variable: t.v.slice(), personal: PERSONAL.slice()
    };
  }

  // ── 상태 ──
  let S = null;
  let mem = null; // 저장이 막힌 브라우저용
  function blank() {
    return { v: 1, setup: false, demo: false, config: null, ledger: [], diaries: {}, visits: {}, prefs: { font: 'm', theme: 'light', motion: true, typeface: 'base' }, seen: {} };
  }
  function load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = mem; }
    try { S = raw ? JSON.parse(raw) : blank(); } catch (e) { S = blank(); }
    S = Object.assign(blank(), S); pocketUp(S);
    return S;
  }
  function save() {
    pocketUp(S);
    if (GC.cloud && S && S.cloud) GC.cloud.schedule();
    const raw = JSON.stringify(S);
    try { localStorage.setItem(KEY, raw); GC.store.full = false; } catch (e) {
      mem = raw;
      // 이 기기 저장 공간이 가득 참 (영수증 사진이 많을 때) — 화면에 알리고 파일 보관을 권한다
      if (!GC.store.full) { GC.store.full = true; try { window.dispatchEvent(new Event('gc-full')); } catch (x) {} }
    }
  }
  function reset() { S = blank(); save(); }
  function replace(state) { S = Object.assign(blank(), state); save(); }

  // ── 체험 데이터 (지금 앱의 buildDemoLedger 와 같은 결) ──
  function demoConfig() {
    const c = templateFor('western', ['배민', '쿠팡이츠']);
    return Object.assign(c, { name: '견본 버거 하우스', pos: '토스포스', apps: ['배민', '쿠팡이츠'], goal: 45000000,
      fixed: ['월세', '관리비', '인건비', '통신비', '보험료', '정수기 렌탈'] });
  }
  function buildDemo() {
    const out = [];
    const t = u.today(); const td = u.parse(t);
    let seed = 0; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    const r1k = (n) => Math.round(n / 1000) * 1000;
    const add = (o) => out.push(Object.assign({ id: u.uid() + out.length, by: 'owner', createdAt: Date.now() }, o));
    const months = [];
    for (let i = 2; i >= 0; i--) { const d = new Date(td.getFullYear(), td.getMonth() - i, 1); months.push([d.getFullYear(), d.getMonth() + 1]); }
    months.forEach(([y, m], mi) => {
      seed = y * 100 + m;
      const cur = mi === 2;
      const last = cur ? td.getDate() - 1 : u.daysIn(y, m);
      let deliv = 0, sales = 0, costs = 0;
      const D = (d) => y + '-' + u.pad(m) + '-' + u.pad(d);
      for (let d = 1; d <= last; d++) {
        const dt = D(d); const we = [0, 5, 6].includes(new Date(y, m - 1, d).getDay());
        const hall = r1k(we ? 560000 + rnd() * 160000 : 380000 + rnd() * 260000);
        const bm = r1k(we ? 250000 + rnd() * 80000 : 120000 + rnd() * 170000);
        const cp = r1k(we ? 160000 + rnd() * 50000 : 70000 + rnd() * 110000);
        add({ type: 'sales', date: dt, category: '홀 매출', amount: hall, memo: we ? '주말 홀 매출' : '홀 매출 (토스포스)' });
        add({ type: 'sales', date: dt, category: '배민 매출', amount: bm, memo: '배민 주문' });
        const isYesterday = cur && d === last;
        if (!isYesterday) add({ type: 'sales', date: dt, category: '쿠팡이츠 매출', amount: cp, memo: '쿠팡이츠 주문' });
        sales += hall + bm + (isYesterday ? 0 : cp); deliv += bm + (isYesterday ? 0 : cp);
        if (d % 2 === 0) {
          const shops = [['코스트코', ['코카콜라 1.5L 12입', '체다 치즈 1.8kg']], ['노브랜드', ['맥케인 감자튀김 2kg', '버거번 12입']], ['베스트코', ['다짐육 5kg', '베이컨 1kg', '양상추 4kg', '토마토 5kg']]];
          const [shop, items] = shops[d % 3];
          const amt = r1k(250000 + rnd() * 230000);
          add({ type: 'variable', scope: 'store', date: dt, category: '식자재', amount: amt, memo: shop + ' · ' + items.join(', ') });
          costs += amt;
        }
        if ([3, 10, 17, 24].includes(d)) { const a = r1k(60000 + rnd() * 50000); add({ type: 'variable', scope: 'store', date: dt, category: '포장재', amount: a, memo: '버거 박스 · 종이봉투' }); costs += a; }
        if (d === 7) { add({ type: 'variable', scope: 'store', date: dt, category: '소모품', amount: 42000, memo: '주방세제 · 위생장갑' }); costs += 42000; }
        if (d === 19) { add({ type: 'variable', scope: 'store', date: dt, category: '소모품', amount: 36000, memo: '키친타월 · 물티슈' }); costs += 36000; }
        if (d === 8) { add({ type: 'variable', scope: 'store', date: dt, category: '광고비', amount: 100000, memo: '배달앱 광고 충전' }); costs += 100000; }
        if (d === 20) { add({ type: 'variable', scope: 'store', date: dt, category: '광고비', amount: 50000, memo: 'SNS 광고' }); costs += 50000; }
        if ([7, 14, 21].includes(d) || d === u.daysIn(y, m)) {
          const fee = r1k(deliv * 0.15 + (deliv / 16000) * 3500);
          if (fee > 0) add({ type: 'variable', scope: 'store', date: dt, category: '배달앱 수수료', amount: fee, memo: '중개 · 결제 수수료와 배달비' });
          costs += fee; deliv = 0;
        }
        // 개인 소비
        const P = { 3: ['생활용품', 23000, '다이소'], 6: ['외식', 48000, '가족 외식'], 9: ['식비', 64000, '이마트 장보기'], 12: ['외식', 9000, '스타벅스'], 13: ['여가비', 17000, '넷플릭스 · 유튜브'], 16: ['식비', 21000, '반찬가게'], 18: ['공과금', 186000, '아파트 관리비'], 22: ['개인 쇼핑', 120000, '겨울 옷'], 26: ['자동차 할부금', 420000, '할부 26회차'], 27: ['집 월세', 650000, '집 월세'] };
        if (P[d]) add({ type: 'variable', scope: 'personal', date: dt, category: P[d][0], amount: P[d][1], memo: P[d][2] });
      }
      // 고정비
      const F = [[1, '월세', 1500000, '상가 월세'], [5, '관리비', 180000, '상가 관리비'], [10, '통신비', 55000, '인터넷 · 전화'], [15, '보험료', 92000, '화재 · 배상 보험'], [25, '정수기 렌탈', 38000, '정수기']];
      F.forEach(([d, c, a, memo]) => { if (d <= last) add({ type: 'fixed', scope: 'store', date: D(d), category: c, amount: a, memo, copiedFromMonth: cur ? u.prevYm(y + '-' + u.pad(m)) : undefined }); });
      if (10 <= last) {
        const pay = Math.min(5500000, Math.max(4500000 * Math.min(1, last / 22), sales * 0.25));
        add({ type: 'fixed', scope: 'store', date: D(10), category: '인건비', amount: r1k(pay), memo: (m === 1 ? 12 : m - 1) + '월 알바 급여 3명 (주휴 포함)' });
      }
    });
    return out;
  }
  // 용돈기입장 견본(?mode=pocket 으로 들어온 탭): 용돈 · 아르바이트 / 기본 지출 항목 8개 / 저축 · 통신비 · 구독료
  function buildPocketDemo() {
    const out = []; const t = u.today(); const td = u.parse(t);
    let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    const r100 = (n) => Math.round(n / 100) * 100;
    const add = (o) => out.push(Object.assign({ id: u.uid() + out.length, by: 'owner', createdAt: Date.now(), scope: o.type === 'sales' ? undefined : 'store' }, o)); // 용돈기입장도 적기 화면 기본값(store)과 같게 → 지출 분석에 잡힘
    for (let i = 2; i >= 0; i--) {
      const md = new Date(td.getFullYear(), td.getMonth() - i, 1); const y = md.getFullYear(), m = md.getMonth() + 1;
      const last = i ? u.daysIn(y, m) : td.getDate(); const D = (d) => y + '-' + u.pad(m) + '-' + u.pad(d);
      add({ type: 'sales', date: D(1), category: '용돈', amount: 100000, memo: '이번 달 용돈' });
      [[1, '저축', 30000, '적금 자동이체'], [10, '통신비', 25000, '휴대폰 요금'], [15, '구독료', 10900, '음악 · 영상 구독']].forEach(([d, c, a, memo]) => { if (d <= last) add({ type: 'fixed', date: D(d), category: c, amount: a, memo }); });
      for (let d = 1; d <= last; d++) {
        const wd = new Date(y, m - 1, d).getDay();
        if (wd === 6) add({ type: 'sales', date: D(d), category: '아르바이트', amount: 52000, memo: '편의점 주말 알바' });
        if (wd >= 1 && wd <= 5) add({ type: 'variable', date: D(d), category: '교통·주유', amount: 2800, memo: '버스 왕복' });
        if (rnd() < 0.45) add({ type: 'variable', date: D(d), category: '카페·간식', amount: r100(1500 + rnd() * 4500), memo: ['편의점', '동네 카페', '아이스크림', '빵집'][Math.floor(rnd() * 4)] });
        if (rnd() < 0.2) add({ type: 'variable', date: D(d), category: '식비', amount: r100(6000 + rnd() * 6000), memo: '친구랑 점심' });
        if ([4, 18].includes(d)) add({ type: 'variable', date: D(d), category: '쇼핑·의류', amount: r100(3000 + rnd() * 9000), memo: d === 4 ? '양말' : '노트 · 펜' });
        const P = { 3: ['생활·공과금', 6500, '다이소 세제 · 휴지'], 6: ['건강·병원', 4800, '약국'], 9: ['여가·취미', 14000, '영화'], 13: ['경조사·기타', 15000, '친구 생일 선물'] };
        if (P[d]) add({ type: 'variable', date: D(d), category: P[d][0], amount: P[d][1], memo: P[d][2] });
      }
    }
    return out;
  }
  function startDemo() {
    let pk = false; try { pk = sessionStorage.getItem('gcc.mode') === 'pocket'; } catch (e) { /* 무시 */ }
    S = blank(); S.setup = true; S.demo = true;
    if (pk) { S.config = Object.assign(templateFor('pocket'), { name: '견본 용돈기입장', goal: 50000, nick: '콕냥', budget: 300000, fixedAmt: { 저축: 30000, 통신비: 25000, 구독료: 10900 }, pocketOnboarded: true }); S.ledger = buildPocketDemo(); S.diaries[u.addDays(u.today(), -3)] = '친구 생일 선물 샀어요. 이번 주 간식은 참기!'; }
    else { S.config = demoConfig(); S.ledger = buildDemo(); S.diaries[u.addDays(u.today(), -3)] = '점심에 단체 주문 12개. 번이 모자라서 노브랜드 다녀옴.'; }
    save();
  }

  // ── 장부 다루기 ──
  // 장부 줄 번호: 지금 가게콕핏과 같이 숫자(만든 시각, 밀리초). 같은 순간에 여러 줄이면 1씩 올림
  let lastId = 0;
  function nextId() { const t = Math.max(Date.now(), lastId + 1); lastId = t; return String(t); }
  function add(e) {
    const row = Object.assign({ id: nextId(), by: GC.byWho ? GC.byWho() : 'owner', createdAt: Date.now() }, e);
    if (row.type === 'sales') delete row.scope; else if (!row.scope) row.scope = 'store';
    row.amount = Math.round(Math.abs(+row.amount || 0));
    S.ledger.push(row); save(); return row;
  }
  function update(id, patch) { const r = S.ledger.find((x) => x.id === id); if (r) { Object.assign(r, patch, { updatedAt: Date.now() }); save(); } return r; }
  function remove(id) { const i = S.ledger.findIndex((x) => x.id === id); if (i >= 0) { const [r] = S.ledger.splice(i, 1); save(); return r; } }
  function restore(r) { S.ledger.push(r); save(); }
  function get(id) { return S.ledger.find((x) => x.id === id); }
  // v64.28 되돌리기: fn 이 더하고 · 고치고 · 지운 줄만 기억했다가 그 줄만 되돌린다.
  //   (장부를 통째로 되감으면 그 사이 다른 기기 · 피클이 넣은 줄까지 사라진다. 줄 단위라 js/cloud.js 도 바뀐 줄만 올린다)
  function track(fn) {
    const old = new Map(S.ledger.map((e) => [e.id, Object.assign({}, e)]));
    const cats = {}; ['sales', 'fixed', 'variable', 'personal'].forEach((g) => { cats[g] = ((S.config || {})[g] || []).slice(); });
    const gone = Object.assign({}, S.auto && S.auto.gone);
    const out = fn();
    const now = new Map(S.ledger.map((e) => [e.id, e])); const added = [], back = [];
    now.forEach((e, id) => { const o = old.get(id); if (!o) added.push(id); else if (Object.keys(Object.assign({}, o, e)).some((k) => o[k] !== e[k])) back.push(o); });
    old.forEach((o, id) => { if (!now.has(id)) back.push(o); });
    return { out, n: added.length + back.length, undo() {
      const ids = new Set(added.concat(back.map((o) => o.id)));
      S.ledger = S.ledger.filter((e) => !ids.has(e.id)).concat(back);
      Object.keys(cats).forEach((g) => { if (S.config && S.config[g]) S.config[g] = S.config[g].filter((c) => cats[g].includes(c) || S.ledger.some((e) => e.category === c)); });
      if (S.auto) S.auto.gone = gone;
      save();
    } };
  }

  const isExp = (e) => e.type !== 'sales';
  const isPersonal = (e) => isExp(e) && e.scope === 'personal';
  const CH_RE = /홀|매장|배민|배달|쿠팡|요기요|땡겨요|포장/;
  const FIXED_RE = /임대|월세|임차|관리비|공과|수수료|세금|세무|회계|부가세|가맹|로열티|통신|인터넷|보험|인건비|급여|월급|이자|렌탈/;
  const FEE_RE = /수수료/;

  // 실제 값: 미래 날짜는 빼고(예정), 채널 매출이 있는 날의 '일일 총매출'은 겹치니 뺀다
  const TOTAL_RE = /총\s*매출/;
  function actual(list) {
    const t = u.today();
    const chDays = new Set(list.filter((e) => e.type === 'sales' && !TOTAL_RE.test(e.category) && CH_RE.test(e.category)).map((e) => e.date));
    return list.filter((e) => e.date <= t && !(e.type === 'sales' && TOTAL_RE.test(e.category) && chDays.has(e.date)));
  }
  function inRange(a, b) { return S.ledger.filter((e) => e.date >= a && e.date <= b); }
  function monthRange(k) { if (k.length === 4) return [k + '-01-01', k + '-12-31']; const [y, m] = k.split('-').map(Number); return [k + '-01', k + '-' + u.pad(u.daysIn(y, m))]; }

  function summarize(list) {
    const rows = actual(list);
    const s = { sales: 0, store: 0, personal: 0, fixed: 0, variable: 0, fees: 0, deliv: 0, byS: {}, byE: {}, byP: {}, count: rows.length, planned: 0, plannedCount: 0 };
    rows.forEach((e) => {
      if (e.type === 'sales') { s.sales += e.amount; s.byS[e.category] = (s.byS[e.category] || 0) + e.amount; if (/배민|배달|쿠팡|요기요|땡겨요/.test(e.category)) s.deliv += e.amount; }
      else if (e.scope === 'personal') { s.personal += e.amount; s.byP[e.category] = (s.byP[e.category] || 0) + e.amount; }
      else {
        s.store += e.amount; s.byE[e.category] = (s.byE[e.category] || 0) + e.amount;
        if (isFixedRow(e)) s.fixed += e.amount; else s.variable += e.amount;
        if (FEE_RE.test(e.category)) s.fees += e.amount;
      }
    });
    const t = u.today();
    list.filter((e) => e.date > t && isExp(e) && e.scope !== 'personal').forEach((e) => { s.planned += e.amount; s.plannedCount++; });
    s.net = s.sales - s.store; s.margin = u.pct(s.net, s.sales); s.left = s.net - s.personal;
    return s;
  }
  function isFixedRow(e) {
    const c = S.config; if (c && c.industryKey === 'pocket' && e.type === 'variable' && c.variable.includes(e.category)) return false; // 「생활·공과금」이 이름 때문에 고정비로 세지 않게
    return e.type === 'fixed' || (S.config && S.config.fixed.includes(e.category)) || isStopped(e.category, e.scope) || FIXED_RE.test(e.category); // 종료해서 목록에서 빠진 항목도 지난 기록은 고정비로
  }

  function month(k) { const [a, b] = monthRange(k); return summarize(inRange(a, b)); }
  function year(y) { return summarize(inRange(y + '-01-01', y + '-12-31')); }

  // 지난달 같은 기간과 비교 (이번 달을 볼 때는 1일~오늘 날짜까지). prevRange = 견준 기간 [부터, 까지]
  function prevRange(k) {
    const t = u.today(); const pk = u.prevYm(k); const [a, b] = monthRange(pk);
    if (k !== t.slice(0, k.length)) return [a, b];
    return [a, k.length === 4 ? pk + t.slice(4) : pk + '-' + u.pad(Math.min(+t.slice(8), +b.slice(8)))];
  }
  function compare(k) { return Object.assign(compareOf(k), { prevRange: prevRange(k) }); }
  function compareOf(k) {
    const t = u.today(); const cur = month(k);
    if (k.length === 4) { // 한 해 전체: 올해면 지난해 같은 날까지와 견줌
      const py = String(+k - 1);
      if (k === t.slice(0, 4)) return { cur, prev: summarize(inRange(py + '-01-01', py + t.slice(4))), curToDate: summarize(inRange(k + '-01-01', t)), partial: true };
      return { cur, prev: year(py), curToDate: cur, partial: false };
    }
    const pk = u.prevYm(k); const [py, pm] = pk.split('-').map(Number);
    let prev;
    if (k === u.ym(t)) {
      const d = Math.min(+t.slice(8), u.daysIn(py, pm));
      prev = summarize(inRange(pk + '-01', pk + '-' + u.pad(d)));
      const curToDate = summarize(inRange(k + '-01', t));
      return { cur, prev, curToDate, partial: true };
    }
    prev = month(pk);
    return { cur, prev, curToDate: cur, partial: false };
  }

  // 월말 예상 (지금 앱의 v625 계산과 같은 방식)
  function forecast() {
    const t = u.today(); const k = u.ym(t); const [y, m] = k.split('-').map(Number);
    const p1 = u.prevYm(k), p2 = u.prevYm(p1);
    const s1 = month(p1), s2 = month(p2);
    if (!s1.sales || !s2.sales) return null;
    const d1 = u.daysIn(...p1.split('-').map(Number)), d2 = u.daysIn(...p2.split('-').map(Number));
    const avg = (s1.sales + s2.sales) / (d1 + d2);
    const passed = +t.slice(8) - 1; // 어제까지
    const remain = u.daysIn(y, m) - passed;
    const cur = summarize(inRange(k + '-01', u.addDays(t, -1)));
    const varRatio = (s1.variable + s2.variable) / (s1.sales + s2.sales);
    const fixedAvg = (s1.fixed + s2.fixed - stoppedSum(...monthRange(p1)) - stoppedSum(...monthRange(p2))) / 2; // v64.47 종료한 고정비는 앞으로 나갈 돈으로 안 침
    const all = month(k); const fixedNow = all.fixed - stoppedSum(...monthRange(k));
    const eS = cur.sales + avg * remain;
    const eE = cur.store + all.planned + Math.max(0, fixedAvg - fixedNow - all.planned) + avg * remain * varRatio;
    return { sales: eS, exp: eE, net: eS - eE, remain };
  }

  function salesChannels() {
    const c = S.config; if (!c) return [];
    return c.sales.filter((x) => !TOTAL_RE.test(x) && !/기타|포장/.test(x));
  }
  // v64.37 앱별 매출과 겹치는 묶음 항목 「배달 매출」: 금액이 있을 때만 보여 준다
  const DELIV_ALL = /^배달(\s*매출)?$/, DELIV_APP = /배달|배민|쿠팡|요기요|땡겨요/;
  // 어제 매출 확인. missing = 적어 달라고 알릴 곳, quiet = 비어 있어도 조용히 두는 배달앱(그날 다른 매출이 있을 때)
  function yesterday() {
    const d = u.addDays(u.today(), -1);
    const rows = S.ledger.filter((e) => e.date === d && e.type === 'sales');
    const names = Array.from(new Set(salesChannels().filter((c) => !DELIV_ALL.test(c.trim())).concat(rows.map((e) => e.category))));
    const list = names.map((c) => ({ c, amt: rows.filter((e) => e.category === c).reduce((a, e) => a + e.amount, 0) })).filter((x) => x.amt || !DELIV_ALL.test(x.c.trim()));
    const some = list.some((x) => x.amt);
    list.forEach((x) => { x.quiet = !x.amt && some && DELIV_APP.test(x.c); });
    return { date: d, list, total: list.reduce((a, x) => a + x.amt, 0), missing: list.filter((x) => !x.amt && !x.quiet).map((x) => x.c), quiet: list.filter((x) => x.quiet).map((x) => x.c) };
  }

  // 이번 달에 아직 안 적은 고정비 (지난달에 있었던 것)
  function fixedDue(month) {
    const k = month || u.ym(u.today()); const pk = u.prevYm(k);
    const [a, b] = monthRange(pk); const [ca, cb] = monthRange(k);
    const prev = inRange(a, b).filter((e) => e.type === 'fixed' && !isStopped(e.category, e.scope, k));
    // 이번 달에 이미 있는 것은 같은 항목 · 같은 구분 수만큼 빼고, 나머지(같은 항목 두 건도)는 모두 보여 준다
    const left = {};
    inRange(ca, cb).filter((e) => e.type === 'fixed').forEach((e) => { const key = e.category + '|' + (e.scope || 'store'); left[key] = (left[key] || 0) + 1; });
    const [y, m] = k.split('-').map(Number);
    return prev.filter((e) => { const key = e.category + '|' + (e.scope || 'store'); if (left[key]) { left[key]--; return false; } return true; })
      .map((e) => ({ category: e.category, amount: e.amount, memo: e.memo, scope: e.scope || 'store', date: k + '-' + u.pad(Math.min(+e.date.slice(8), u.daysIn(y, m))), from: e.id }))
      .sort((x, y2) => x.date.localeCompare(y2.date));
  }

  // v64.28 지난주 같은 요일 매출: 같은 항목 · 같은 요일, 4주 안에서 가장 가까운 날의 합계 → { date, amount, weeks }
  function lastSame(category, date) {
    for (let w = 1; w <= 4; w++) {
      const d = u.addDays(date, -7 * w);
      const amount = S.ledger.reduce((a, e) => a + (e.type === 'sales' && e.category === category && e.date === d ? e.amount : 0), 0);
      if (amount) return { date: d, amount, weeks: w };
    }
    return null;
  }
  // 「지난주 52만 원」 / 지난주가 비어 있으면 「2주 전 48만 원」. 용돈기입장에는 없음
  function lastSay(category, date) {
    const p = S.config && S.config.mode !== 'pocket' && category && lastSame(category, date);
    return p ? { label: p.weeks === 1 ? '지난주' : p.weeks + '주 전', wd: u.wd(p.date), man: u.man(p.amount).replace(/만 원$/, '만') } : null;
  }

  // ── v64.28 매달 저절로 적는 고정비 ── S.auto.rules = [{ id, category, scope, amount, day, memo, last:'YYYY-MM' }] (S.auto 는 계정에도 올라감)
  const rules = () => (S.auto && S.auto.rules) || [];
  const dueDay = (k, day) => { const [y, m] = k.split('-').map(Number); return k + '-' + u.pad(Math.min(day, u.daysIn(y, m))); };
  // 지난 석 달에 꼭 한 건씩, 금액 차이 5% 안쪽으로 나간 고정비 하나. 인건비 · 이미 규칙이 있는 것 · 이번 달에 미룬 것은 뺀다
  function recHint() {
    const k = u.ym(u.today()), p1 = u.prevYm(k), p2 = u.prevYm(p1), ks = [p1, p2, u.prevYm(p2)];
    const no = (S.auto && S.auto.recNo) || {}; const by = {};
    S.ledger.forEach((e) => { if (e.type !== 'fixed' || !ks.includes(u.ym(e.date)) || /인건비|급여|월급/.test(e.category)) return;
      const g = e.category + '|' + (e.scope || 'store'); (by[g] = by[g] || []).push(e); });
    const hit = Object.values(by).filter((r) => r.length === 3 && new Set(r.map((e) => u.ym(e.date))).size === 3)
      .filter((r) => { const a = r.map((e) => e.amount); return Math.min(...a) > 0 && Math.max(...a) <= Math.min(...a) * 1.05; })
      .map((r) => r.sort((a, b) => b.date.localeCompare(a.date))[0])
      .filter((e) => no[e.category] !== k && !isStopped(e.category, e.scope) && !rules().some((x) => x.category === e.category && x.scope === (e.scope || 'store')))
      .sort((a, b) => b.amount - a.amount)[0];
    return hit ? { category: hit.category, scope: hit.scope || 'store', amount: hit.amount, day: +hit.date.slice(8), memo: hit.memo || '' } : null;
  }
  function addRule(h) {
    if (!S.auto) S.auto = { last: '', batches: [] };
    revive([h.category], h.scope);
    const r = { id: nextId(), category: h.category, scope: h.scope, amount: h.amount, day: h.day, memo: h.memo, last: u.prevYm(u.ym(u.today())) };
    S.auto.rules = rules().concat(r); runRules(); return r;
  }
  function dropRule(id) { if (S.auto) { S.auto.rules = rules().filter((r) => r.id !== id); save(); } } // 방금 만든 규칙 되돌리기용. 그만두는 것은 stopFixed

  // ── v64.47 고정비 등록 · 종료 ── S.auto.stopped = { '항목|scope': 종료한 달 'YYYY-MM' } · config.fixedDay = { 항목: 매달 나가는 날 }
  const fxKey = (cat, scope) => cat + '|' + (scope || 'store');
  const lastExp = (cat) => S.ledger.reduce((m, e) => (e.category === cat && e.type !== 'sales' && (!m || e.date > m.date) ? e : m), null);
  // k 를 주면 그 달이 종료한 달부터인지까지 봄(종료 전 달은 예전처럼 불러올 수 있게)
  function isStopped(cat, scope, k) { const m = S.auto && S.auto.stopped && S.auto.stopped[fxKey(cat, scope)]; return !!m && (!k || k >= m); }
  function stoppedSum(a, b) { const t = u.today(); return inRange(a, b).reduce((n, e) => n + (e.date <= t && isExp(e) && e.scope !== 'personal' && isStopped(e.category, e.scope) && isFixedRow(e) ? e.amount : 0), 0); }
  // 다시 등록하면 종료 표시를 지움
  function revive(names, scope) {
    if (!S.auto || !S.auto.stopped) return; const m = Object.assign({}, S.auto.stopped);
    names.forEach((n) => { delete m[fxKey(n, scope)]; }); S.auto.stopped = m;
  }
  function fixedNames() { const c = S.config; return c.mode === 'pocket' && GC.pocket ? GC.pocket.fixedList(c) : c.fixed.filter((x) => !isStopped(x)); }
  // 인터뷰에 미리 채울 금액 · 날
  function fixedInfo(name) {
    const c = S.config; const r = rules().find((x) => fxKey(x.category, x.scope) === fxKey(name)); const e = lastExp(name);
    return { name, amt: +(c.fixedAmt || {})[name] || (e ? e.amount : 0), day: (r && r.day) || (c.fixedDay || {})[name] || (e ? +e.date.slice(8) : '') };
  }
  // list = [{ name, amt, day }] — 항목 목록 · 금액 · 날을 기억하고 종료 표시를 지움
  function saveFixed(list) {
    const c = S.config;
    list.forEach((x) => {
      if (!c.fixed.includes(x.name)) c.fixed.push(x.name);
      if (x.amt > 0) c.fixedAmt = Object.assign({}, c.fixedAmt, { [x.name]: Math.round(x.amt) });
      const day = +x.day || fixedInfo(x.name).day || 25;
      c.fixedDay = Object.assign({}, c.fixedDay, { [x.name]: day });
      rules().forEach((r) => { if (fxKey(r.category, r.scope) === fxKey(x.name)) { r.day = day; if (x.amt > 0) r.amount = Math.round(x.amt); } });
    });
    revive(list.map((x) => x.name)); save();
  }
  function renameFixed(a, b) {
    const c = S.config;
    ['fixedAmt', 'fixedDay'].forEach((g) => { if (c[g] && a in c[g]) { const o = Object.assign({}, c[g]); o[b] = o[a]; if (a !== b) delete o[a]; c[g] = o; } });
    if (c.pocketFixed) c.pocketFixed = c.pocketFixed.map((x) => (x === a ? b : x));
    rules().forEach((r) => { if (r.category === a && r.scope === 'store') r.category = b; });
    revive([b]);
  }
  // 지금 등록된 고정비: 매달 저절로 규칙 ∪ 넣어 둔 금액 · 날 ∪ 이번 달 · 지난달에 적힌 고정비 → [{ category, scope, amount, day, from }]
  function fixedItems() {
    const c = S.config; const k = u.ym(u.today()); const by = {};
    const put = (cat, scope, from, amount, day) => { if (isStopped(cat, scope)) return; const g = fxKey(cat, scope);
      if (!by[g]) by[g] = { category: cat, scope: scope || 'store', from, amount: 0, day: 0 };
      const o = by[g]; if (!o.amount) o.amount = +amount || 0; if (!o.day) o.day = +day || 0; };
    const month1 = (m) => { const g = {}; inRange(...monthRange(m)).filter((e) => e.type === 'fixed').forEach((e) => { const o = g[fxKey(e.category, e.scope)] = g[fxKey(e.category, e.scope)] || { e, sum: 0 }; o.sum += e.amount; }); return Object.values(g); };
    const now = month1(k); const sumOf = (r) => { const o = now.find((x) => fxKey(x.e.category, x.e.scope) === fxKey(r.category, r.scope)); return o ? o.sum : r.amount; };
    rules().forEach((r) => put(r.category, r.scope, '매달 저절로 적어요', sumOf(r), r.day));
    const fa = c.fixedAmt || {}, fd = c.fixedDay || {};
    Array.from(new Set(Object.keys(fa).concat(c.pocketFixed || [], Object.keys(fd).filter((x) => c.fixed.includes(x))))).forEach((n) => put(n, 'store', '넣어 둔 금액', fa[n], fd[n]));
    now.forEach((x) => put(x.e.category, x.e.scope, '이번 달 장부', x.sum, x.e.date.slice(8)));
    month1(u.prevYm(k)).forEach((x) => put(x.e.category, x.e.scope, '지난달 장부', x.sum, x.e.date.slice(8)));
    return Object.values(by);
  }
  const fixedAhead = (cat, scope) => S.ledger.filter((e) => e.type === 'fixed' && e.date > u.today() && fxKey(e.category, e.scope) === fxKey(cat, scope));
  // 종료: 오늘까지 적힌 줄은 그대로, 내일부터 잡힌 줄 · 규칙 · 넣어 둔 금액만 뺌. 되돌리는 함수를 돌려줌
  function stopFixed(cat, scope) {
    const c = S.config; const g = fxKey(cat, scope); const store = (scope || 'store') === 'store';
    if (!S.auto) S.auto = { last: '', batches: [] };
    const gone = rules().filter((r) => fxKey(r.category, r.scope) === g); const ahead = fixedAhead(cat, scope);
    const at = store ? c.fixed.indexOf(cat) : -1, pf = store ? (c.pocketFixed || []).indexOf(cat) : -1, amt = store ? (c.fixedAmt || {})[cat] : undefined;
    S.auto.rules = rules().filter((r) => !gone.includes(r));
    S.ledger = S.ledger.filter((e) => !ahead.includes(e));
    if (at >= 0) c.fixed.splice(at, 1);
    if (pf >= 0) c.pocketFixed.splice(pf, 1);
    if (amt !== undefined) { const o = Object.assign({}, c.fixedAmt); delete o[cat]; if (Object.keys(o).length) c.fixedAmt = o; else delete c.fixedAmt; }
    S.auto.stopped = Object.assign({}, S.auto.stopped, { [g]: u.ym(u.today()) });
    save();
    return () => {
      revive([cat], scope); S.auto.rules = rules().concat(gone); S.ledger = S.ledger.concat(ahead);
      if (at >= 0 && !c.fixed.includes(cat)) c.fixed.splice(at, 0, cat);
      if (pf >= 0 && !c.pocketFixed.includes(cat)) c.pocketFixed.splice(pf, 0, cat);
      if (amt !== undefined) c.fixedAmt = Object.assign({}, c.fixedAmt, { [cat]: amt });
      save();
    };
  }
  // 새 달이 되면 규칙마다 한 건. 줄 번호를 규칙 번호 + 달로 정해 두 기기가 같은 달을 적어도 한 줄이 된다. 그 달에 이미 적혀 있으면 넣지 않음
  function runRules() {
    const k = u.ym(u.today()); let n = 0;
    if (rules().every((r) => r.last >= k)) return 0;
    rules().forEach((r) => {
      for (let m = u.nextYm(r.last); m <= k; m = u.nextYm(m)) {
        r.last = m; const [y, mo] = m.split('-').map(Number);
        const id = String(+r.id - 1e12 + y * 12 + mo);
        if (S.ledger.some((e) => e.id === id || (e.type === 'fixed' && e.category === r.category && (e.scope || 'store') === r.scope && u.ym(e.date) === m))) continue;
        const was = S.ledger.filter((e) => e.rec === r.id).sort((a, b) => b.date.localeCompare(a.date))[0]; // 지난달에 금액을 고치셨으면 그 금액으로
        S.ledger.push({ id, type: 'fixed', scope: r.scope, date: dueDay(m, r.day), category: r.category, amount: was ? was.amount : r.amount, memo: r.memo, by: 'owner', rec: r.id, createdAt: Date.now() }); n++;
      }
    });
    save(); return n;
  }

  // 지난번처럼 적기 (같은 종류에서 항목·금액·메모가 다른 최근 4개)
  function recent(kind, n) {
    const seen = new Set(); const out = [];
    S.ledger.slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0) || b.date.localeCompare(a.date)).forEach((e) => {
      if (kind === 'in' ? e.type !== 'sales' : e.type === 'sales') return;
      const key = e.category + '|' + e.amount + '|' + (e.memo || '');
      if (!seen.has(key) && out.length < (n || 4)) { seen.add(key); out.push(e); }
    });
    return out;
  }

  function search(q, f) {
    const terms = (q || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    return S.ledger.filter((e) => {
      if (f.kind === 'in' && e.type !== 'sales') return false;
      if (f.kind === 'out' && e.type === 'sales') return false;
      if (f.scope && (e.type === 'sales' || (e.scope || 'store') !== f.scope)) return false;
      if (f.from && e.date < f.from) return false;
      if (f.to && e.date > f.to) return false;
      const hay = (e.category + ' ' + (e.was || '') + ' ' + (e.memo || '')).toLowerCase();
      return terms.every((t) => hay.includes(t));
    }).sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
  }

  // 재료비를 메모의 품목별 금액으로 나눠 묶음 (규칙은 js/items.js split)
  function itemGroups(rows) {
    const g = {};
    rows.forEach((e) => GC.items.split(e).parts.forEach(([n, v]) => { if (v) g[n] = (g[n] || 0) + v; }));
    return Object.entries(g).sort((a, b) => b[1] - a[1]);
  }

  // 채널 연결 상태 (매일 쓰는 곳은 2일, 나머지는 35일 안에 기록이 있으면 정상)
  const CHANNELS = [
    { k: 'toss', n: '토스포스', re: /홀|매장|포스/, daily: true },
    { k: 'baemin', n: '배달의민족', re: /배민/, daily: true },
    { k: 'coupangeats', n: '쿠팡이츠', re: /쿠팡이츠/, daily: true },
    { k: 'yogiyo', n: '요기요', re: /요기요/ },
    { k: 'ddangyo', n: '땡겨요', re: /땡겨요/ },
    { k: 'coupang', n: '쿠팡 (쇼핑)', re: /쿠팡(?!이츠)/ },
    { k: 'naver', n: '네이버쇼핑 · 페이', re: /네이버/ },
    { k: 'bestco', n: '베스트코', re: /베스트코/ }
  ];
  function channelStatus() {
    const t = u.today();
    return CHANNELS.map((c) => {
      const rows = S.ledger.filter((e) => c.re.test(e.category + ' ' + (e.memo || '')) && e.date <= t);
      const lastRow = rows.reduce((m, e) => (!m || e.date > m ? e.date : m), '');
      const v = S.visits[c.k];
      const last = [lastRow, v || ''].sort().pop();
      const limit = c.daily ? 2 : 35;
      let st = 'none';
      if (last) st = (u.parse(t) - u.parse(last)) / 864e5 <= limit ? 'ok' : 'late';
      return Object.assign({}, c, { last, st });
    }).filter((c) => {
      // 가게에서 쓰는 곳만: 포스는 늘, 배달앱은 준비 때 고른 것, 나머지는 장부에 한 번이라도 나온 곳
      const apps = (S.config && S.config.apps) || [];
      if (c.k === 'toss') return true;
      const app = { baemin: '배민', coupangeats: '쿠팡이츠', yogiyo: '요기요', ddangyo: '땡겨요' }[c.k];
      if (app) return apps.includes(app) || c.st !== 'none';
      return c.st !== 'none';
    }).map((c) => (c.k === 'toss' && S.config && S.config.pos && !/단말기|기타/.test(S.config.pos) ? Object.assign(c, { n: S.config.pos }) : c));
  }

  GC.store = {
    load, save, reset, replace, startDemo, full: false, get S() { return S; },
    INDUSTRIES, POCKET_CATS, pocketGuess, pocketCat, pocketRow, DELIVERY, POS, PERSONAL, BASE_FIXED, templateFor,
    add, nextId, update, remove, restore, get, isExp, isPersonal, isFixedRow, actual, inRange, monthRange, summarize, month, year, compare, forecast,
    track, lastSame, lastSay, rules, recHint, addRule, dropRule, runRules,
    isStopped, stoppedSum, revive, fixedNames, fixedInfo, saveFixed, renameFixed, fixedItems, fixedAhead, stopFixed,
    yesterday, fixedDue, recent, search, itemGroups, channelStatus, salesChannels
  };
})(window.GC);
