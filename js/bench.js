/* 가게콕핏 컨시어지 — 경영 진단 · 판단 기준 (v64.12 · v64.17 권역별 지역 참고 · 사장님 인건비 기준)
   판단 기준: 농림축산식품부 · 한국농촌경제연구원 「2025년 외식업체 경영실태조사」(국가승인통계 제114054호, 2024년 실적)
   업종별 매출액 대비 비율(%). 수치는 조사 원표 그대로 옮긴 것 — 고치거나 지어내지 않는다(매년 3~4월 새 조사로 바꿈).
   diagnose() 는 순수 함수: 설정 · 장부 줄 · 오늘 날짜만 받아 진단 줄을 돌려준다(tools 에서 그대로 검증).
   피클이 users/{uid}/settings/briefing 에 쓴 진단이 있으면 그것을 먼저 보여 준다(ai-agent.txt 12번). */
(function (GC) {
  'use strict';
  const u = GC.u;
  // [키, 업종명, 식재료비, 고용인 인건비, 가족 인건비, 대표자 인건비, 임차료, 세금과공과, 기타비용, 영업이익률, 표본 수, 연평균 매출(만원)]
  const RAW = [
    ['all', '외식업 전체', 40.7, 14.3, 3.3, 13.3, 7.7, 5.9, 6.0, 8.7, 3138, 25526],
    ['korean', '한식', 41.2, 14.0, 3.6, 13.5, 6.9, 6.1, 5.8, 8.8, 1091, 29106],
    ['chinese', '중식', 38.6, 14.9, 5.2, 12.3, 6.5, 6.0, 6.0, 10.5, 158, 25824],
    ['japanese', '일식', 42.6, 14.0, 3.6, 11.5, 9.1, 5.6, 5.5, 8.1, 117, 33925],
    ['western', '서양식', 38.0, 16.3, 3.0, 11.9, 9.0, 7.0, 7.2, 7.6, 118, 27110],
    ['foreign', '기타 외국식', 37.2, 16.7, 3.3, 12.6, 10.7, 6.4, 7.0, 6.1, 72, 24000],
    ['bakery', '제과(베이커리)', 39.7, 17.1, 4.1, 11.4, 7.1, 5.5, 6.6, 8.4, 166, 25843],
    ['pizza', '피자·햄버거·샌드위치', 44.6, 13.3, 3.6, 12.7, 7.7, 4.4, 6.4, 7.3, 143, 30267],
    ['chicken', '치킨 전문점', 42.3, 10.8, 3.8, 13.9, 8.1, 5.5, 6.3, 9.2, 172, 25473],
    ['gimbap', '김밥·기타 간이음식', 41.5, 11.9, 3.7, 13.9, 8.0, 5.5, 6.2, 9.3, 203, 19017],
    ['takeout', '간이음식 포장판매', 37.0, 11.5, 4.0, 15.0, 9.4, 4.7, 5.6, 12.8, 72, 22183],
    ['pub', '일반 유흥주점', 37.2, 16.7, 0.4, 15.1, 11.6, 6.4, 8.9, 3.7, 41, 19990],
    ['dance', '무도 유흥주점', 37.5, 17.7, 0.6, 17.3, 11.5, 4.9, 4.9, 5.8, 35, 19674],
    ['beer', '생맥주 전문점', 40.1, 16.4, 2.1, 12.4, 9.0, 6.4, 5.3, 8.3, 76, 24484],
    ['bar', '기타 주점', 39.3, 13.8, 2.2, 14.3, 9.5, 5.7, 6.2, 9.0, 166, 19596],
    ['coffee', '커피 전문점', 39.1, 16.4, 2.6, 12.9, 8.4, 6.0, 5.8, 8.9, 261, 19694],
    ['drink', '기타 비알코올(음료)', 37.8, 11.1, 2.0, 17.2, 9.8, 5.5, 6.1, 10.5, 91, 14971]
  ];
  // 배달앱 사용료(연매출 대비 %) · 배달 매출 비중(%) — 같은 조사 KOSIS DT_114054_016. 원표에 없는 값은 비워 둔다(지어내지 않음)
  const DELIV = { all: [1.47], korean: [1.20], chinese: [2.06], japanese: [1.02], western: [1.24], foreign: [1.81], bakery: [1.04], pizza: [2.20, 41.5], chicken: [2.51, 40.4], gimbap: [1.25, 16.8],
    takeout: [1.72], pub: [0.82], beer: [1.02], bar: [1.89], coffee: [0.84, 8.8], drink: [1.30] };
  const ROWS = RAW.map((r) => ({ key: r[0], name: r[1], food: r[2], emp: r[3], family: r[4], owner: r[5], rent: r[6], tax: r[7], etc: r[8], op: r[9], n: r[10], avg: r[11],
    dc: DELIV[r[0]] ? DELIV[r[0]][0] : null, ds: DELIV[r[0]] && DELIV[r[0]][1] != null ? DELIV[r[0]][1] : null }));
  const BY = {}; ROWS.forEach((r) => { BY[r.key] = r; });
  // 앱 업종 → 조사 업종(가까운 업종은 [판단 기준] 창 안내). 미용 · 일반 가게 · 가계부는 항목별 기준 없음
  const MAP = { western: 'pizza', korean: 'korean', meat: 'korean', cafe: 'coffee', bunsik: 'gimbap', japanese: 'japanese', hof: 'beer' };
  const NEAR = { cafe: '카페 · 디저트는 커피 전문점 기준을 써요. 디저트 · 빵 위주라면 가까운 업종인 제과(베이커리)도 함께 보세요.', hof: '호프 · 주점은 생맥주 전문점 기준을 써요. 가까운 업종은 기타 주점이에요.', meat: '고깃집은 조사에서 한식에 들어가요.' };
  // 음식점이 아닌 업종 참고치(항목별 공식 기준은 없음)
  const NONFOOD = ['중소벤처기업부 「소상공인 실태조사」 2023년 기준 영업이익률(대표자 인건비 빼기 전): 소매업 9.8% · 기타 개인서비스업 32.7% · 소상공인 전체 12.6%',
    '한국은행 「기업경영분석」 2025년 결산(법인) 영업이익률: 도매 · 소매 2.9% · 비제조업 4.3%',
    '2024년 기준 조사부터 소상공인 실태조사에서 재무 항목이 빠졌어요.'];
  const rowFor = (k) => BY[MAP[k]] || null;
  const SRC = {
    title: '2025년 외식업체 경영실태조사',
    org: '농림축산식품부 · 한국농촌경제연구원',
    stat: '국가승인통계 제114054호',
    year: '2024년 실적 (2025년 8~10월 방문 면접, 전국 3,138개 업체)',
    pub: '보고서 2026년 2월 28일 · 보도자료 2026년 3월 29일 · 국가통계포털 2026년 4월 14일 갱신',
    kosis: 'https://kosis.kr/statHtml/statHtml.do?orgId=114&tblId=DT_114054_028',
    mafra: 'https://www.mafra.go.kr/bbs/home/798/577154/artclView.do',
    krei: 'https://www.krei.re.kr/foodInfo/page/352',
    region: '지역 참고도 같은 표(KOSIS DT_114054_028 지역별 · 외식업 전체 · 6개 권역)예요'
  };
  // v64.17 권역별 외식업 전체 — 같은 조사 · 같은 표(DT_114054_028 지역별). 공표는 6개 권역뿐이고 권역×업종 수치는 없다(업종별 기준은 전국 값 그대로)
  // [키, 권역, 지역, 식재료비, 고용인 인건비, 가족 인건비, 대표자 인건비, 임차료, 세금과공과, 기타, 영업이익률, 표본 수, 연평균 매출(만원)]
  const RRAW = [
    ['seoul', '서울권', '서울', 39.3, 14.7, 3.8, 13.7, 8.5, 6.6, 6.5, 7.0, 491, 31063],
    ['metro', '수도권', '인천 · 경기', 37.8, 13.3, 4.0, 13.5, 9.3, 6.5, 7.1, 8.4, 595, 24420],
    ['chungcheong', '충청권', '대전 · 세종 · 충북 · 충남', 36.0, 16.9, 1.7, 15.2, 8.2, 7.3, 6.7, 8.0, 581, 23307],
    ['honam', '호남권', '광주 · 전북 · 전남 · 제주', 45.8, 16.1, 1.7, 9.8, 6.9, 5.7, 2.6, 11.3, 467, 21710],
    ['gyeongnam', '경남권', '부산 · 울산 · 경남', 45.3, 13.0, 3.0, 12.7, 7.2, 4.8, 6.0, 8.0, 611, 26990],
    ['gyeongbuk', '경북권', '대구 · 강원 · 경북', 39.2, 12.0, 6.3, 14.8, 5.2, 4.4, 7.1, 11.0, 393, 26444]
  ];
  const REGIONS = RRAW.map((r) => ({ key: r[0], name: r[1], sub: r[2], food: r[3], emp: r[4], family: r[5], owner: r[6], rent: r[7], tax: r[8], etc: r[9], op: r[10], n: r[11], avg: r[12] }));
  const regionOf = (k) => REGIONS.find((r) => r.key === k) || null;
  const regionLabel = (k) => { const r = regionOf(k); return r ? r.name + '(' + r.sub + ')' : ''; };
  // v64.17 사장님(대표자) 인건비: 장부에 사장님 급여를 지출로 적는지(include) 안 적는지(exclude). 정하지 않았으면 장부 항목 이름으로 감지
  const OWNER_RE = /대표자\s*(급여|인건비)|사장님\s*(급여|인건비)|사장\s*(급여|월급)|점주\s*급여|오너\s*급여|내\s*(급여|월급)/;
  function ownerPayInfo(cfg, rows) {
    cfg = cfg || {};
    const cats = Array.from(new Set((rows || []).filter((e) => e.type !== 'sales' && e.scope !== 'personal' && OWNER_RE.test(String(e.category || ''))).map((e) => e.category)));
    const set = cfg.ownerPay === 'include' || cfg.ownerPay === 'exclude';
    return { mode: set ? cfg.ownerPay : cats.length ? 'include' : 'exclude', how: set ? 'set' : 'auto', detected: cats.length > 0, cats };
  }
  const OWN_EX = '사장님 인건비 빼기 전 기준(사장님 몫 포함)', OWN_IN = '사장님 인건비 뺀 뒤 순수 영업이익률 기준';
  // 견줄 평균: 빼기 전이면 영업이익률 + 대표자 + 가족, 뺀 뒤면 영업이익률
  const ownerAvg = (ind, mode) => ind ? r1(mode === 'include' ? ind.op : ind.op + ind.owner + ind.family) : null;
  // 홈 이익률 아래 한 줄
  function ownerLine(cfg, rows) {
    const o = ownerPayInfo(cfg, rows), a = ownerAvg(rowFor((cfg || {}).industryKey), o.mode);
    return '이익률은 ' + (o.mode === 'include' ? OWN_IN : OWN_EX) + '이에요' + (a == null ? '' : ' · 평균 ' + p1(a));
  }

  // 지출 대분류 (지금 앱 soloCal v62.6 과 같은 규칙 — 지출 분석 「크게 나눠 보면」과 함께 씀)
  const GROUPS = [['인건비', /인건비|급여|월급|알바|아르바이트|4대\s*보험|퇴직|상여|주휴/], ['배달·광고', /배달|배민|쿠팡\s*이츠|요기요|땡겨요|라이더|광고|마케팅|홍보/],
    ['임대·관리·공과', /임대|월세|임차|관리비|공과|전기|가스|수도|광열|통신|인터넷|전화|정수기|렌탈|해충|방역|방제|세스코/],
    ['수수료·세금', /수수료|세금|세무|회계|부가세|종소세|원천세|가맹|로열티|보험|이자|티오더|포스/],
    ['식자재·소모품', /식자재|재료|소모품|비품|포장|용기|음료|주류|맥주|소주|정육|육류|고기|채소|야채|쌀|잡곡|원두|우유|시럽|베이커리|디저트|튀김|식용유|빵|치즈|유제품|소스|조미료|횟감|떡|어묵|순대|패티|버거번|파스타|컵|빨대|숯|마트|시장|장보기|코스트코|노브랜드|이마트|트레이더스|홈플러스|롯데마트|다이소|쿠팡|네이버|베스트코|생필품|생활용품|청소용품|주방용품|사무용품/]];
  const groupOf = (cat) => { for (const [n, re] of GROUPS) if (re.test(String(cat || ''))) return n; return '기타'; };
  // 가게 임대료만(포스기 · 정수기 같은 기기 임대는 뺌)
  const isRent = (cat) => /임대료|월세|임차료|가게세|점포|상가/.test(String(cat || '')) && !/포스|기기|장비|티오더|정수기|렌탈|리스/.test(String(cat || ''));
  const DELIV_E = /배달|배민|쿠팡\s*이츠|요기요|땡겨요/;
  const DELIV_S = /배민|배달|쿠팡|요기요|땡겨요/;
  const FIXED_RE = /임대|월세|임차|관리비|공과|수수료|세금|세무|회계|부가세|가맹|로열티|통신|인터넷|보험|인건비|급여|월급|이자|렌탈/; // store.js 와 같은 규칙
  const CHECK = '아직 빠진 식자재·월말 결제 거래처 내역이 있는지 확인해 보세요';

  const r1 = (x) => Math.round(x * 10) / 10;
  const p1 = (x) => { const v = r1(x); return (Number.isInteger(v) ? String(v) : v.toFixed(1)) + '%'; };
  // 비용: 기준보다 +2%p 이내면 적정, +2~5%p 조금 높음, +5%p 넘으면 높음 (낮으면 좋음)
  const band = (v, b) => (v - b <= 2 ? 0 : v - b <= 5 ? 1 : 2);

  function sums(rows, a, b) {
    const s = { sales: 0, deliv: 0, store: 0, fixed: 0, variable: 0, byE: {} };
    rows.forEach((e) => {
      if (e.date < a || e.date > b) return;
      if (e.type === 'sales') { s.sales += e.amount; if (DELIV_S.test(e.category)) s.deliv += e.amount; }
      else if (e.scope !== 'personal') { s.store += e.amount; s.byE[e.category] = (s.byE[e.category] || 0) + e.amount;
        if (e.type === 'fixed' || (fixedCats || []).includes(e.category) || FIXED_RE.test(e.category)) s.fixed += e.amount; else s.variable += e.amount; }
    });
    return s;
  }
  let fixedCats = [];
  const gone = () => Object.keys((GC.store && GC.store.S && GC.store.S.auto && GC.store.S.auto.stopped) || {}).filter((x) => /\|store$/.test(x)).map((x) => x.slice(0, -6)); // v64.47 종료한 고정비도 지난 기록은 고정비로
  // 지난달 원가율 기준 예상 실질 이익률(추정): 이번 달 매출 × (1 − 지난달 변동비율) − 지난달 고정비를 오늘까지 일할
  // 월말 거래처 대금 · 고정비가 아직 장부에 없어 이익률이 높게 보이는 것을 보정. 이번 달 · 지난달 매출이 둘 다 있어야 함
  function estMargin(cfg, rows, today) {
    fixedCats = ((cfg && cfg.fixed) || []).concat(gone()); rows = (rows || []).filter((e) => e.date <= today);
    const k = today.slice(0, 7), pk = u.prevYm(k); const [y, m] = k.split('-').map(Number); const [py, pm] = pk.split('-').map(Number);
    const cur = sums(rows, k + '-01', today), prev = sums(rows, pk + '-01', pk + '-' + u.pad(u.daysIn(py, pm)));
    if (!(cur.sales > 0 && prev.sales > 0)) return null;
    const fixedTo = (prev.fixed - (gone().length ? GC.store.stoppedSum(...GC.store.monthRange(pk)) : 0)) * (+today.slice(8)) / u.daysIn(y, m);
    return r1((cur.sales - cur.sales * prev.variable / prev.sales - fixedTo) / cur.sales * 100);
  }
  const sumBy = (byE, f) => Object.keys(byE).reduce((a, k) => a + (f(k) ? byE[k] : 0), 0);

  // 진단: { mode: 'ledger'|'setup'|'none', basis, lines:[{k,text,value,note,tone}], foot, needAmt }
  // sel(v64.52) = 홈에서 고른 달. 지난 달이면 그 달 말일을 오늘로 보고, 한 달 전체끼리 견주고 비율도 그 달 장부로
  function diagnose(cfg, rows, today, sel) {
    cfg = cfg || {}; fixedCats = (cfg.fixed || []).concat(gone()); rows = (rows || []).filter((e) => e.date <= today); const own = ownerPayInfo(cfg, rows).mode;
    const past = !!sel && sel < today.slice(0, 7);
    if (past) { today = sel + '-' + u.pad(u.daysIn(...sel.split('-').map(Number))); rows = rows.filter((e) => e.date <= today); }
    const ind = rowFor(cfg.industryKey); const iname = cfg.industryName || '';
    const k = today.slice(0, 7), pk = u.prevYm(k); const [y, m] = k.split('-').map(Number); const [py, pm] = pk.split('-').map(Number);
    const day = +today.slice(8), dim = u.daysIn(y, m);
    const cur = sums(rows, k + '-01', today), prevAll = sums(rows, pk + '-01', pk + '-' + u.pad(u.daysIn(py, pm)));
    const prevTo = sums(rows, pk + '-01', pk + '-' + u.pad(Math.min(day, u.daysIn(py, pm))));
    const goal = Math.round(+cfg.goal || 0);
    const fa = cfg.fixedAmt || {}; const faSum = Object.values(fa).reduce((a, v) => a + (+v > 0 ? +v : 0), 0);
    const lines = []; let hint = '';
    if (past && !rows.some((e) => e.date.slice(0, 7) === k)) return { mode: 'none', basis: '', lines: [], hint: '', foot: '', needAmt: false, ownerPay: own };
    if (past || cur.sales > 0 || prevAll.sales > 0) {
      // 1) 매출
      const M = m + '월', PM = pm + '월';
      const d = prevTo.sales > 0 ? Math.round((cur.sales - prevTo.sales) / prevTo.sales * 100) : null;
      const dTxt = d == null ? '' : past && !d ? PM + '과 비슷해요' : (past ? PM + '보다 ' : '지난달 같은 날보다 ') + Math.abs(d) + '% ' + (d >= 0 ? '많아요' : '적어요');
      if (!(cur.sales > 0)) lines.push({ k: 'sales', text: '아직 매출이 없어요', value: goal > 0 ? '0%' : '', note: goal > 0 ? '목표 ' + u.man(goal) : '', tone: '' });
      else if (past && goal > 0) lines.push({ k: 'sales', text: M + ' 매출은 목표의 ' + Math.round(cur.sales / goal * 100) + '%였어요', value: '', note: '목표 ' + u.man(goal) + (dTxt ? ' · ' + dTxt : ''), tone: '' });
      else if (past) { if (d != null) lines.push({ k: 'sales', text: M + ' 매출은 ' + (d >= 5 ? PM + '보다 많았어요' : d > -5 ? PM + '과 비슷했어요' : PM + '보다 적었어요'), value: (d > 0 ? '+' : '') + d + '%', note: PM + ' 한 달과 견줘서', tone: d >= 5 ? 'good' : d > -5 ? '' : 'warn' }); }
      else if (goal > 0) {
        const pace = cur.sales / goal, exp = day / dim;
        const t = pace >= exp ? ['이번 달은 매출이 잘 나오고 있어요', 'good'] : exp - pace <= 0.05 ? ['이번 달 매출은 목표 페이스예요', ''] : ['이번 달 매출은 목표보다 조금 느려요', 'warn'];
        lines.push({ k: 'sales', text: t[0], value: Math.round(pace * 100) + '%', note: '목표 ' + u.man(goal) + (dTxt ? ' · ' + dTxt : ''), tone: t[1] });
      } else if (d != null) {
        const t = d >= 5 ? ['지난달보다 잘 나오고 있어요', 'good'] : d > -5 ? ['지난달과 비슷해요', ''] : ['지난달보다 조금 적어요', 'warn'];
        lines.push({ k: 'sales', text: '이번 달 매출은 ' + t[0], value: (d > 0 ? '+' : '') + d + '%', note: '지난달 같은 날까지와 견줘서', tone: t[1] });
      }
      // 비율은 완결된 지난달 우선, 없으면 이번 달 오늘까지. 지난 달을 골랐으면 그 달 장부
      const B = !past && prevAll.sales > 0 ? prevAll : cur; const bs = B.sales; const basis = past ? (bs > 0 ? '비율은 ' + u.monthFull(k) + ' 장부 기준' : u.monthFull(k)) : prevAll.sales > 0 ? '비율은 ' + u.monthLabel(pk) + ' 장부 기준' : '비율은 이번 달 오늘까지 장부 기준';
      if (ind && bs > 0) {
        const food = sumBy(B.byE, (c) => groupOf(c) === '식자재·소모품');
        // 지난달 장부가 없는 새 사장님: 식자재비가 기준의 절반도 안 되면 빠진 내역부터 확인
        if (!past && !(prevAll.sales > 0) && food / bs * 100 < ind.food / 2) hint = CHECK;
        if (food > 0 && hint) lines.push({ k: 'food', text: '식자재비가 기준보다 많이 낮아요', value: p1(food / bs * 100), note: '기준 ' + p1(ind.food) + ' · 빠진 내역이 있을 수 있어요', tone: '' });
        else if (food > 0) { const v = food / bs * 100, b = band(v, ind.food);
          lines.push({ k: 'food', text: ['식자재비 비율은 적정 수준이에요', '식자재비 비율이 조금 높아요', '식자재비 비율이 높아요'][b], value: p1(v), note: v < ind.food ? '기준 ' + p1(ind.food) + '보다 낮아요' : '기준 ' + p1(ind.food), tone: b ? 'warn' : 'good' }); }
        const grpR = sumBy(B.byE, (c) => groupOf(c) === '임대·관리·공과'); const rentOnly = sumBy(B.byE, (c) => groupOf(c) === '임대·관리·공과' && isRent(c));
        const rent = rentOnly || grpR;
        if (rent > 0) { const v = rent / bs * 100, b = band(v, ind.rent); const fair = Math.round(bs * ind.rent / 100);
          const W = rentOnly ? '월세' : '임대·관리·공과';
          const text = rentOnly ? ['월세 비율은 적정 수준이에요', '월세가 매출에 비해 높아요', '월세가 매출에 비해 많이 높아요'][b] : ['임대·관리·공과 비율은 적정 수준이에요', '임대·관리·공과가 매출에 비해 높아요', '임대·관리·공과가 매출에 비해 많이 높아요'][b];
          lines.push({ k: 'rent', text, value: p1(v), note: (b ? '적정 ' + p1(ind.rent) + ' · 월 ' + u.man(fair) : '적정 ' + p1(ind.rent) + ' 이하 · 월 ' + u.man(fair) + '까지') + (rentOnly && grpR > rentOnly ? ' · 관리비·공과 포함 ' + p1(grpR / bs * 100) : ''), tone: b ? 'warn' : 'good', label: W }); }
        const lab = sumBy(B.byE, (c) => groupOf(c) === '인건비' && !OWNER_RE.test(c)); // 공식 '고용인 인건비'는 사장님 · 가족 제외
        if (lab > 0) { const v = lab / bs * 100, b = band(v, ind.emp);
          lines.push({ k: 'labor', text: ['직원 인건비 비율은 적정 수준이에요', '직원 인건비 비율이 조금 높아요', '직원 인건비 비율이 높아요'][b], value: p1(v), note: v < ind.emp ? '기준 ' + p1(ind.emp) + '보다 낮아요' : '기준 ' + p1(ind.emp), tone: b ? 'warn' : 'good' }); }
      }
      if (bs > 0) {
        const dv = sumBy(B.byE, (c) => DELIV_E.test(c));
        if (dv > 0) { const cr = dv / bs * 100, sh = B.deliv / bs * 100;
          const hi = ind && ((ind.ds != null && sh > ind.ds) || (ind.dc != null && cr > ind.dc));
          const avg = ind && ind.dc != null ? '평균 ' + p1(ind.dc) + (ind.ds != null ? '(배달 비중 ' + p1(ind.ds) + ' 기준)' : '') : '배달 매출 비중 ' + p1(sh);
          lines.push({ k: 'delivery', text: hi ? '배달 수수료·배달비 비중이 높아요' : '배달 수수료·배달비는 매출의 ' + p1(cr) + '예요', value: hi ? p1(cr) : '',
            note: (B.deliv > 0 ? '배달 매출의 ' + p1(dv / B.deliv * 100) + ' · ' : '') + avg, tone: hi ? 'warn' : '' }); }
        if (ind) { const mg = (bs - B.store) / bs * 100, adj = ownerAvg(ind, own);
          const t = hint ? ['지금 장부로는 남은 돈이 많아 보여요', ''] : mg - adj > 2 ? ['내 손에 남은 돈은 평균보다 많아요', 'good'] : mg - adj >= -2 ? ['내 손에 남은 돈은 평균과 비슷해요', ''] : ['내 손에 남은 돈은 평균보다 적어요', 'warn'];
          lines.push({ k: 'profit', text: t[0], value: p1(mg), note: own === 'include' ? OWN_IN + ' · 평균 ' + p1(adj) : '사장님 인건비 빼기 전 기준 · 평균 ' + p1(adj) + '(사장님 몫 포함)', tone: t[1] }); }
      }
      return { mode: 'ledger', basis, lines: lines.slice(0, 6), hint, foot: ind ? '' : (iname || '이 업종') + '은 공식 업종 기준이 없어 매출 흐름만 진단해요', needAmt: false, ownerPay: own };
    }
    if (goal > 0 || faSum > 0) {
      const rentAmt = Object.keys(fa).reduce((a, n) => a + (isRent(n) && +fa[n] > 0 ? +fa[n] : 0), 0);
      if (ind && goal > 0 && rentAmt > 0) { const v = rentAmt / goal * 100, b = band(v, ind.rent); const fair = Math.round(goal * ind.rent / 100);
        lines.push({ k: 'rent', text: ['월세는 평소 매출에 비해 적정 수준이에요', '월세가 평소 매출에 비해 높아요', '월세가 평소 매출에 비해 많이 높아요'][b], value: p1(v), note: b ? '적정 ' + p1(ind.rent) + ' · 월 ' + u.man(fair) : '적정 ' + p1(ind.rent) + ' 이하 · 월 ' + u.man(fair) + '까지', tone: b ? 'warn' : 'good' }); }
      if (faSum > 0) lines.push(goal > 0 ? { k: 'fixed', text: '매달 나가는 고정비는 평소 매출의 ' + p1(faSum / goal * 100) + '예요', value: '', note: '월 ' + u.man(faSum), tone: '' }
        : { k: 'fixed', text: '매달 나가는 고정비는 월 ' + u.man(faSum) + '이에요', value: '', note: '평소 매출(목표)을 넣으면 비율로 알려 드려요', tone: '' });
      if (ind) lines.push({ k: 'food', text: (iname ? iname.replace(/\s*·\s*/g, '·') + ' ' : '') + '평균 식자재비는 매출의 ' + p1(ind.food) + '예요', value: '',
        note: goal > 0 ? '평소 매출 기준 월 ' + u.man(goal * ind.food / 100) + ' · 직원 인건비 ' + p1(ind.emp) + '(월 ' + u.man(goal * ind.emp / 100) + ')' : '직원 인건비 ' + p1(ind.emp) + ' · 임차료 ' + p1(ind.rent), tone: '' });
      // 장부에 지출만 적혀 있고 식자재비가 목표 매출 기준 평균의 절반(오늘까지 일할)도 안 되면 빠진 내역 확인
      const foodNow = sumBy(cur.byE, (c) => groupOf(c) === '식자재·소모품');
      if (ind && goal > 0 && foodNow > 0 && foodNow < goal * ind.food / 100 * day / dim / 2) hint = CHECK;
      return { mode: 'setup', basis: '처음 입력한 값 기준', lines, hint, foot: '아직 장부가 없어 목표 매출과 처음 입력한 고정비로 진단했어요', needAmt: faSum <= 0, ownerPay: own };
    }
    return { mode: 'none', basis: '', lines: [], hint: '', foot: '', needAmt: false, ownerPay: own };
  }

  // ── 피클이 쓴 진단(users/{uid}/settings/briefing) ──
  let docVal = null; let loaded = false;
  async function load() {
    const B = GC.bridge; const c = B && B.live && B.live();
    if (loaded || !c || /[?&]testgate=1(&|$)/.test(location.search)) return;
    loaded = true;
    try {
      const F = c.M.F; const sn = await F.getDoc(F.doc(c.db, 'users', c.user.uid, 'settings', 'briefing'));
      docVal = sn.exists() ? sn.data() : null;
      if (docVal && GC.ui.current().name === 'home') GC.ui.refresh();
    } catch (e) { docVal = null; console.warn('[경영 진단] 피클 진단 읽기 실패 — 앱이 계산해요', e && e.code); }
  }
  // forDate 가 오늘 ~ 3일 전, forMonth 가 이번 달이나 지난달일 때만
  function fromDoc(doc, t) {
    if (!doc || !Array.isArray(doc.lines) || !doc.lines.length || typeof doc.forDate !== 'string') return null;
    if (doc.forDate > t || doc.forDate < u.addDays(t, -3)) return null;
    if (doc.forMonth !== u.ym(t) && doc.forMonth !== u.prevYm(u.ym(t))) return null;
    const lines = doc.lines.slice(0, 6).filter((x) => x && x.text).map((x) => ({ k: String(x.k || ''), text: String(x.text).slice(0, 60), value: String(x.value || '').slice(0, 16), note: String(x.note || '').slice(0, 80), tone: '' }));
    return lines.length ? { mode: 'pickle', basis: '', lines, date: doc.forDate, foot: '', needAmt: false } : null;
  }
  // v64.52 피클 진단은 고른 달을 진단한 것일 때만. 지난 달은 그 달이 끝난 뒤에 쓴 것만(달 중간에 쓴 것은 「이번 달」 · 「같은 날」 이야기라 맞지 않음)
  function docFor(t, k) {
    if (!docVal || docVal.basis === 'pocket' || docVal.forMonth !== k) return null;
    const r = fromDoc(docVal, t);
    return r && k < u.ym(t) && (u.ym(r.date) <= k || r.lines.some((x) => /이번 달|같은 날/.test(x.text + x.note))) ? null : r;
  }
  function get(t, sel) {
    const S = GC.store.S; const useDoc = S && !S.demo && !/[?&]testgate=1(&|$)/.test(location.search);
    return (useDoc && docFor(t, sel || u.ym(t))) || diagnose(S.config, GC.store.actual(S.ledger), t, sel);
  }
  // ── v64.21 효자 메뉴: 피클이 briefing.menuInsights 에 쓴 추정치를 그리기만 한다 (새 입력 없음) ──
  const num = (x) => (typeof x === 'number' && isFinite(x) ? x : null);
  const str = (x, n) => (typeof x === 'string' ? x.trim().slice(0, n) : '');
  function menuItems(a, n) {
    return (Array.isArray(a) ? a : []).filter((x) => x && typeof x === 'object' && str(x.name, 30)).slice(0, n)
      .map((x) => ({ name: str(x.name, 30), qty: num(x.qty), revenue: num(x.revenue), estCost: num(x.estCost), fee: num(x.fee), estProfit: num(x.estProfit), sharePct: num(x.sharePct), marginPct: num(x.marginPct), note: str(x.note, 120) }));
  }
  function menuIns() {
    const S = GC.store.S; const c = (S && S.config) || {};
    if (!S || S.demo || /[?&]testgate=1(&|$)/.test(location.search) || c.mode === 'pocket' || !docVal || docVal.basis === 'pocket') return null;
    const m = docVal.menuInsights; if (!m || typeof m !== 'object') return null;
    const hero = menuItems(m.hero, 3), watch = menuItems(m.watch, 2);
    if (!hero.length && !watch.length) return null;
    return { hero, watch, forMonth: /^\d{4}-\d{2}$/.test(m.forMonth) ? m.forMonth : '', coverageNote: str(m.coverageNote, 200) };
  }
  function menuStrip(mi) {
    const row = (cls, icon, lb, list) => (list.length ? '<span class="mi-r ' + cls + '"><i aria-hidden="true">' + icon + '</i><b>' + lb + '</b><span>' + u.esc(list.map((x) => x.name).join(' · ')) + '</span></span>' : '');
    return '<button type="button" class="mi" data-act="menu-ins" aria-label="효자 메뉴 자세히 보기">' + row('h', '👑', '효자 메뉴', mi.hero) + row('w', '⚠️', '남는 게 적은 메뉴', mi.watch) + '</button>';
  }
  function menuSheet() {
    const mi = menuIns(); if (!mi) return null; const esc = u.esc;
    const card = (x, hero) => {
      const rows = [['판매 수량', x.qty != null ? x.qty.toLocaleString('ko-KR') + '개' : ''], ['매출', x.revenue != null ? u.won(x.revenue) : ''], ['추정 원가', x.estCost != null ? u.won(x.estCost) : ''],
        ['배달 수수료', x.fee != null ? u.won(x.fee) : ''], ['월 순이익 기여', x.estProfit != null ? u.won(x.estProfit) : ''],
        hero ? ['전체 이익 중', x.sharePct != null ? x.sharePct + '%' : ''] : ['남는 비율', x.marginPct != null ? x.marginPct + '%' : '']].filter((r) => r[1]);
      return '<div class="mi-c"><b class="mi-n">' + esc(x.name) + '</b>' + (rows.length ? '<div class="receipt">' + rows.map(([k, v]) => '<div class="r"><span>' + k + '</span><b>' + esc(v) + '</b></div>').join('') + '</div>' : '') +
        (x.note ? '<p class="muted small">' + esc(x.note) + '</p>' : '') + '</div>';
    };
    const html = (mi.forMonth ? '<p class="muted small" style="margin-top:0">' + esc(u.monthLabel(mi.forMonth)) + ' 기준 · 판매 수량 × (판매가 − 원가 − 수수료)로 셈했어요</p>' : '<p class="muted small" style="margin-top:0">판매 수량 × (판매가 − 원가 − 수수료)로 셈했어요</p>') +
      (mi.hero.length ? '<h3 class="mi-h">👑 효자 메뉴</h3>' + mi.hero.map((x) => card(x, true)).join('') : '') +
      (mi.watch.length ? '<h3 class="mi-h">⚠️ 남는 게 적은 메뉴</h3><p class="muted small">많이 팔려도 원가 · 수수료를 빼면 남는 게 적어요.</p>' + mi.watch.map((x) => card(x, false)).join('') : '') +
      '<p class="mi-est"><b>추정치</b> 포스 상품별 매출과 장부·메일 매입 내역으로 피클이 추정한 값이에요. 실제와 다를 수 있어요.</p>' +
      (mi.coverageNote ? '<p class="muted small">' + esc(mi.coverageNote) + '</p>' : '') +
      '<button class="btn soft block" data-mi="add" style="margin-top:12px">빠진 고기·주류 매입 더 넣기</button>' +
      '<button class="btn ghost block" data-mi="menus" style="margin-top:8px">직접 원가 수정하기</button>';
    const el = GC.ui.sheet(html, { title: '효자 메뉴' });
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-mi]'); if (!b) return; GC.ui.closeSheet();
      if (b.dataset.mi === 'add') GC.flows.write({ type: 'variable' }); else GC.ui.go('menus'); });
    return el;
  }
  // 장부가 한 달치(20일) 안 될 때만 효자 메뉴 힌트
  const thin = () => new Set(GC.store.actual(GC.store.S.ledger || []).map((e) => e.date)).size < 20;

  function html(t, sel) {
    const past = !!sel && sel < u.ym(t); let mi = menuIns(); if (past && mi && mi.forMonth !== sel) mi = null;
    return diagHtml(t, mi, sel, past) + (mi ? menuStrip(mi) : '');
  }
  function diagHtml(t, mi, sel, past) {
    let r = get(t, sel); const esc = u.esc;
    if (GC.slip && !GC.slip.ready(t, sel)) r = Object.assign({}, r, { lines: r.lines.filter((x) => x.k !== 'profit') }); // v64.28 한 달치가 안 쌓였으면 남는 돈 비율은 말하지 않음
    if (r.mode === 'none' || (!r.lines.length && !r.needAmt)) return '';
    const head = r.mode === 'pickle' ? '피클 진단 · ' + (+r.date.slice(5, 7)) + '월 ' + (+r.date.slice(8)) + '일' : r.basis;
    return '<div class="diag" data-mode="' + r.mode + '"><div class="diag-h"><b>경영 진단</b>' + (head ? '<span>' + esc(head) + '</span>' : '') + '</div>' +
      (r.lines.length ? '<ul class="diag-l">' + r.lines.map((x) => '<li data-k="' + esc(x.k) + '"><p>' + esc(x.text) + (x.value ? ' <b class="' + (x.tone === 'good' ? 'up' : x.tone === 'warn' ? 'down' : '') + '">(' + esc(x.value) + ')</b>' : '') + '</p>' + (x.note ? '<small>' + esc(x.note) + '</small>' : '') + '</li>').join('') + '</ul>' : '') +
      (r.hint ? '<p class="diag-w">' + esc(r.hint) + '</p>' : '') +
      (r.needAmt ? '<p class="diag-n">월세 금액을 넣으면 적정한지 바로 알려 드려요</p><button class="btn sm soft diag-a" data-act="fixed-amt">월세·고정비 금액 넣기</button>' : '') +
      (r.foot ? '<p class="diag-n">' + esc(r.foot) + '</p>' : '') +
      (!mi && !past && GC.store.S.config.mode !== 'pocket' && thin() ? '<p class="diag-n mi-hint">한 달치 매출·매입이 쌓이거나 지난 1~2달 내역을 불러오면 우리 가게 진짜 효자 메뉴도 짚어 드려요</p>' : '') +
      '<button class="btn sm ghost diag-b" data-act="bench">[판단 기준]</button></div>';
  }

  // ── [판단 기준] 창 ──
  function sheet() {
    const esc = u.esc; const c = GC.store.S.config || {}; const ind = rowFor(c.industryKey);
    const tr = (r) => '<div class="bn-tr' + (ind && r.key === ind.key ? ' me' : '') + '"' + (ind && r.key === ind.key ? ' aria-current="true"' : '') + '><span>' + esc(r.name) + '</span><b>' + f1(r.food) + '</b><b>' + f1(r.emp) + '</b><b>' + f1(r.rent) + '</b><b>' + f1(r.op) + '</b></div>';
    const f1 = (x) => x.toFixed(1);
    const kv = (n, v, s) => '<div class="bn-kv"><span>' + esc(n) + '</span><b>' + esc(v) + '</b><small>' + esc(s) + '</small></div>';
    const mine = ind ? '<section class="bn-me"><div class="eyebrow">' + esc(c.industryName || '') + ' → ' + esc(ind.name) + ' 기준</div>' +
      kv('식재료비', f1(ind.food) + '%', '식자재 · 재료 사는 데 쓰는 돈') + kv('직원(고용인) 인건비', f1(ind.emp) + '%', '사장님 · 가족을 뺀 직원 급여') + kv('임차료', f1(ind.rent) + '%', '가게 월세(관리비 · 공과 제외)') +
      kv('세금과공과', f1(ind.tax) + '%', '세금 · 각종 공과금') + kv('대표자 + 가족 인건비', f1(r1(ind.owner + ind.family)) + '%', '사장님 · 가족 몫으로 친 돈') + kv('영업이익률', f1(ind.op) + '%', '모든 비용 뒤 남는 돈') +
      (ind.dc != null ? kv('배달앱 사용료' + (ind.ds != null ? '(배달 비중)' : ''), ind.dc.toFixed(2) + '%' + (ind.ds != null ? ' (' + f1(ind.ds) + '%)' : ''), '연 매출 대비 배달앱에 내는 돈' + (ind.ds != null ? ' · 괄호는 배달 매출 비중' : '')) : '') +
      kv('연평균 매출 · 표본', u.man(ind.avg * 10000) + ' · ' + ind.n.toLocaleString('ko-KR') + '곳', '조사에 참여한 가게 평균') +
      (NEAR[c.industryKey] ? '<p class="muted small">' + esc(NEAR[c.industryKey]) + '</p>' : '') + '</section>'
      : '<section class="bn-me"><div class="eyebrow">' + esc(c.industryName || '이 업종') + '</div><p>미용 · 일반 가게처럼 음식점이 아닌 업종은 공식적인 비용 항목별 기준이 없어요. 아래 참고치는 방향만 보는 데 써 주세요.</p>' +
        '<ul class="bn-ul small">' + NONFOOD.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul></section>';
    // v64.17 지금 우리 가게 이익률 기준(사장님 인건비 빼기 전 / 뺀 뒤)
    const o = ownerPayInfo(c, GC.store.actual(GC.store.S.ledger || [])), ex = ind || BY.all, avg = ownerAvg(ind, o.mode);
    const own = '<section class="bn-s bn-own"><h3>지금 우리 가게 기준</h3><p>' + (o.mode === 'include'
      ? '지금은 <b>' + OWN_IN + '</b>이에요. 장부에 사장님 급여를 지출로 적고 있어요.' + (ind ? ' 평균 ' + p1(avg) + '와 견줘요.' : '')
      : '지금은 <b>' + OWN_EX + '</b>이에요. 장부에 사장님 급여가 없어 남은 돈에 사장님 몫이 들어 있어요.' + (ind ? ' 평균 ' + p1(avg) + '(영업이익률 ' + p1(ind.op) + ' + 대표자 ' + p1(ind.owner) + ' + 가족 ' + p1(ind.family) + ')와 견줘요.' : '')) + '</p>' +
      (!ind ? '<p class="muted small">이 업종은 공식 이익률 평균이 없어 기준만 알려 드려요.</p>' : '') +
      (o.detected && o.how === 'set' && o.mode === 'exclude' ? '<p class="bn-warn">장부에 \'' + esc(o.cats[0]) + '\' 항목이 있는데 지금은 빼기 전 기준으로 되어 있어요. 기준을 바꿀까요?</p>' : '') +
      (o.how === 'auto' ? '<p class="muted small">' + (o.detected ? '장부에 \'' + esc(o.cats[0]) + '\' 항목이 있어 자동으로 골랐어요.' : '아직 정하지 않아 장부에 사장님 급여 항목이 없는 것으로 봤어요.') + '</p>' : '') +
      '<button class="btn sm soft" data-act="owner-pay">기준 바꾸기</button></section>';
    // v64.17 지역 참고 — 고른 권역(없으면 전국) 외식업 전체 값. 업종별 판정 기준과 섞지 않는다
    const rg = regionOf(c.region), R = rg || BY.all;
    const region = '<section class="bn-s bn-rg"><h3>' + esc('지역 참고 — ' + (rg ? regionLabel(rg.key) + ' 외식업 전체' : '전국 평균(외식업 전체)')) + '</h3><div class="bn-rk">' +
      [['식재료비', R.food], ['직원 인건비', R.emp], ['임차료', R.rent], ['영업이익률', R.op]].map(([n, v]) => '<div><span>' + n + '</span><b>' + f1(v) + '%</b></div>').join('') + '</div>' +
      '<p class="muted small">대표자·가족 인건비 ' + f1(r1(R.owner + R.family)) + '%(대표자 ' + f1(R.owner) + ' · 가족 ' + f1(R.family) + ') · 세금과공과 ' + f1(R.tax) + '% · 기타 ' + f1(R.etc) + '% · ' + R.n.toLocaleString('ko-KR') + '곳 · 연평균 매출 ' + u.man(R.avg * 10000) + '</p>' +
      (rg ? '' : '<p class="small">설정 → 가게 정보에서 지역을 고르면 그 권역 기준을 보여 드려요</p>') +
      '<p class="muted small">업종별 기준은 전국 업종 평균이에요. 지역 참고는 같은 조사의 권역별 외식업 전체 값이에요(권역×업종 수치는 공표되지 않아요).</p>' +
      '<button class="btn sm soft" data-act="region-pick">' + (rg ? '지역 바꾸기' : '지역 고르기') + '</button></section>';
    return mine + own +
      '<section class="bn-s"><h3>어떻게 판단하나요</h3><ul class="bn-ul">' +
      '<li>기준과 견줘 <b>±2%p 안</b>이면 적정, <b>2~5%p 높으면</b> 조금 높음, <b>5%p 넘게 높으면</b> 높음이에요.</li>' +
      '<li>비용은 낮을수록 좋고, 남는 돈(이익률)은 높을수록 좋아요.</li>' +
      '<li><b>사장님 인건비 빼기 전 기준(사장님 몫 포함)</b>: 장부에 사장님 급여를 안 적은 경우. 남는 돈에 사장님 · 가족 몫이 들어 있어서 [영업이익률 + 대표자 인건비 + 가족 인건비](' + esc(ex.name) + '면 ' + f1(ex.op) + ' + ' + f1(ex.owner) + ' + ' + f1(ex.family) + ' = ' + p1(ex.op + ex.owner + ex.family) + ')와 견줘요.</li>' +
      '<li><b>사장님 인건비 뺀 뒤 순수 영업이익률 기준</b>: 장부에 사장님 급여를 지출로 적은 경우. 공식 영업이익률(' + esc(ex.name) + '면 ' + p1(ex.op) + ')과 견줘요.</li>' +
      '<li>식자재 · 소모품에는 포장재 · 소모품이 섞여 있어 조금 높게 나올 수 있어요. 월세에 관리비 · 공과가 섞이면 괄호로 따로 적어요.</li>' +
      '<li>배달은 우리 가게 배달 매출 비중이 업종 평균보다 높거나, 배달 수수료 · 배달비가 업종 배달앱 사용료 평균보다 높으면 「비중이 높아요」라고 해요.</li>' +
      '<li>비율은 지난달 장부로 셈하고, 지난달 장부가 없으면 이번 달 오늘까지, 장부가 아예 없으면 목표 매출로 셈해요.</li></ul></section>' +
      '<section class="bn-s"><h3>업종별 기준 (매출 대비 %)</h3><div class="bn-t"><div class="bn-tr bn-th"><span>업종</span><b>식재료</b><b>직원</b><b>임차료</b><b>이익률</b></div>' + ROWS.map(tr).join('') + '</div></section>' + region +
      '<section class="bn-s"><h3>음식점이 아닌 업종</h3><p class="muted small">미용실 · 공방 · 소매 같은 업종은 나라에서 낸 비용 항목별 기준이 없어요. 매출 흐름과 남는 돈만 보시고, 아래 참고치와 견줘 보세요.</p><ul class="bn-ul small">' + NONFOOD.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul></section>' +
      '<section class="bn-s"><h3>출처와 한계</h3><p class="small">' + esc(SRC.org) + ' 「' + esc(SRC.title) + '」 · ' + esc(SRC.stat) + ' · ' + esc(SRC.year) + '. ' + esc(SRC.pub) + '.</p>' + '<p class="small">' + esc(SRC.region) + '.</p>' +
      '<p class="bn-links"><a href="' + SRC.kosis + '" target="_blank" rel="noopener">국가통계포털 원표</a><a href="' + SRC.mafra + '" target="_blank" rel="noopener">농림축산식품부 보도자료</a><a href="' + SRC.krei + '" target="_blank" rel="noopener">한국농촌경제연구원 조사</a></p>' +
      '<ul class="bn-ul small"><li>공정거래위원회 가맹사업 현황 통계(정보공개서, 2026년 4월 13일 발표)는 가맹점 평균 매출 · 차액가맹금만 있고 식자재비 · 인건비 · 임차료 같은 항목별 비율은 없어요.</li>' +
      '<li>통계청 국가통계포털 · 서비스업조사는 업종 매출과 영업비용 합계만 있어요.</li>' +
      '<li>중소벤처기업부 소상공인 실태조사(소상공인시장진흥공단 계열)도 항목별 비율은 없어요.</li>' +
      '<li>그래서 항목별 업종 기준은 농림축산식품부 · 한국농촌경제연구원 조사를 써요.</li>' +
      '<li>설문에 답한 가게들의 평균과 견준 참고값이에요. 가게마다 사정이 다르니 방향을 보는 데 써 주세요.</li>' +
      '<li>이 조사는 해마다 3~4월에 새로 나와요. 새 조사가 나오면 기준도 바꿔요.</li></ul></section>';
  }
  function openSheet() { return GC.ui.sheet(sheet(), { title: '판단 기준' }); }

  GC.bench = { ROWS, MAP, NEAR, NONFOOD, SRC, rowFor, REGIONS, regionOf, regionLabel, OWNER_RE, ownerPayInfo, ownerLine, ownerAvg, GROUPS, groupOf, isRent, diagnose, estMargin, CHECK, fromDoc, get, html, sheet, openSheet, load, menuIns, menuSheet,
    set _doc(v) { docVal = v; }, get _doc() { return docVal; } };
})(window.GC = window.GC || {});
