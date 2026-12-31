/* 가게콕핏 컨시어지 — 지출을 품목군 · 거래처로 묶어 보기 (v64.51)
   장부 줄(category · memo · amount)은 그대로 두고, 화면에 보여 줄 묶음만 그때그때 셈한다. 저장값은 하나도 바꾸지 않는다.
   itemGroupOf(e) 품목군. 보는 순서:
     ① 항목 이름이 표준 품목군(STD)이면 그것
     ② 항목 이름이 월세 · 인건비 · 수수료처럼 물건이 아니면 그 묶음 (메모에 「치즈버거 사진」이 있어도 광고비는 광고비)
     ③ 항목 이름이 「식자재」 · 구매처 이름처럼 여러 품목이 섞일 수 있으면 메모의 품목, 메모로 모르면 항목 이름의 낱말
     ④ 아무것도 아니면 항목 이름 그대로 — 사장님이 직접 만든 품목군. 메모 낱말 때문에 흩어지지 않게 둔다
   vendorOf(e) 거래처: vendor 칸 → 메모 맨 앞 [거래처] → 널리 알려진 구매처 낱말 → 「거래처 미기록」. 특정 가게의 거래처 이름은 여기에 넣지 않는다.
   split(e) 한 줄에 섞인 품목을 메모에 적힌 금액대로 나눔(똑같이 나누지 않음). 합은 언제나 그 줄 금액과 같다. */
(function (GC) {
  'use strict';
  const NONE = '거래처 미기록', REST = '그 밖의 것';
  // 낱말 규칙은 한 조각 안에서 「가장 뒤에 나온 낱말」이 이긴다(감자튀김 봉투 → 봉투). 끝이 같으면 긴 낱말(버거번 > 번)
  const GOODS = [
    ['육류/패티', /정육|육류|고기|패티|다짐육|베이컨|소시지|소세지|햄(?!버거)|닭|치킨|텐더|전각|삼겹|목살|갈비|등심|안심(?!결제|번호)|차돌|양지|돼지|한우|돈[까가]스/],
    ['빵/번', /빵(?!가루)|(?<![\d가-힣]\s*)번(?![가-힣])|(?:버거|참깨|브리오슈|감자|모닝|핫도그|버터)\s*번(?![가-힣])|번스|베이커리|베이글|또띠아|토르티야|도넛|도너츠|케이크|케[익잌]|크루아상|바게트/],
    ['치즈/유제품', /치즈|모[짜차]렐라|체다|우유|버터|생크림|휘핑|요거트|요구르트|연유|유제품/],
    ['야채/과일', /야채|채소|상추|양배추|배추|토마토|양파|대파|쪽파|마늘|버섯|오이|할라피뇨|피클(?=\s*(?:슬라이스|\d|$))|고추|당근|파프리카|피망|시금치|콩나물|숙주|깻잎|로메인|샐러드|호박|고구마|(?:햇|수미|흙|알|깐)감자|과일|레몬|라임|사과|바나나|딸기|오렌지|망고|아보카도|블루베리|청경채|브로콜리/],
    ['소스/조미료', /소스|케[찹첩]|마요(?:네즈)?|머스[타터]드|식용유|튀김유|대두유|카놀라유?|올리브(?:유|오일)|참기름|들기름|소금|설탕|시럽|식초|향신료|후추|고춧가루|고추장|간장|된장|쌈장|조미료|물엿|올리고당|드레싱|양념|시즈닝|와사비|겨자/],
    ['냉동/튀김', /감자(?!탕)|해쉬\s*브라운(?:\s*감자)?|해시\s*브라운|치즈\s*스틱|치즈\s*볼|너[겟깃]|만두|튀김(?!유|용|가루|기)|양파링|어니언링|오징어링|냉동/],
    ['기타 식자재', /식자재|(?:^|원|식|부|음식\s*|안주\s*)재료|쌀|(?:라|냉|쫄|당|소|중|생|건|칼국수|파스타)면|국수|우동|파스타|스파게티|떡|어묵|(?<![가-힣])김(?![가-힣])|(?:조미|구운|김밥)김|원두|계란|달걀|대란|특란|두부|밀가루|튀김가루|부침가루|빵가루|전분|김치|단무지|수산|횟감|새우|오징어|연어|참치|잡곡|양곡|순대|초콜릿|초코/],
    ['탄산음료', /(?<!초)콜라|펩시|사이다|스프라이트|환타|탄산(?!수소|소다|칼슘)(?:음료|수)?|트레비|토닉(?:\s*워터)?|밀키스|웰치스|닥터페퍼|진저에일|제로(?!\s*페이)/],
    ['주스/음료', /주스|쥬스|넥타|생수|커피|에이드|두유|음료수?|아이스티|녹차|홍차|(?:보리|옥수수|유자|허브|둥굴레)차|(?<![가-힣])차(?![가-힣])|티백|식혜/],
    ['주류', /주류|맥주|소주|와인|하이볼|사케|청주(?=\s*\d|\s*$)|위스키|칵테일|막걸리|보드카|참이슬|처음처럼/],
    ['소모품/포장재', /포장(?!육)|용기|봉투|(?<!\d\s*)봉지|비닐|(?<!\d\s*)컵(?!라면|케|밥|떡)|(?:소주|맥주|와인|유리)잔|빨대|스트로(?!베리)|냅킨|장갑|세제|위생|소모품|비품|사무용품|물티슈|휴지|화장지|키친\s*타[월올]|호일|(?<![가-힣])랩(?![가-힣])|크린랩|캐리어|뚜껑|수저|젓가락|수세미|행주|걸레|세정제|세척제|종량제|쓰레기|앞치마|마스크|영수증\s*용지|감열지|롤지|테이프|스티커|건전지|전구|집게|트레이(?!더)|유산지|필터|숯|부탄\s*가스/]
  ];
  const SERVICE = [
    ['배달수수료', /(?:배달\s*앱?|배달의\s*민족|배민|쿠팡\s*이츠|요기요|땡겨요)\s*(?:중개|결제|이용)?\s*수수료|배달의\s*민족|배민(?!\s*상회)|쿠팡\s*이츠|요기요|땡겨요|배달\s*(?:비|료|팁|대행료?)|라이더|중개\s*(?:이용료|수수료)/],
    ['관리비/공과금', /관리비|공과금?|전기(?!포트|그릴|밥솥)|수도(?!권)|가스(?!레인지|버너)|광열|통신|인터넷|전화|휴대폰|정수기(?:\s*(?:렌탈|임대료?))?|렌탈|방역|해충|방제|세스코/],
    ['인건비', /급여|월급|인건비|알바|아르바이트|4대\s*보험|퇴직|상여|주휴|일당|시급/],
    ['임대료', /월세|임대료?|임차료?|가게세/],
    ['기타', /세무|회계|기장|세금|부가세|종소세|원천세|수수료|보험|광고|홍보|마케팅|잡비|(?:포스기?|기기|단말기|장비|키오스크)\s*임대료?|티오더|포스(?!터)|키오스크|가맹|로열티/]
  ];
  GOODS.concat(SERVICE).forEach((g) => { g[1] = new RegExp(g[1].source, 'g'); });
  const STD = GOODS.concat(SERVICE).map((g) => g[0]);
  const FOOD = STD.slice(0, 10); // 재료비 패널: 식자재 7 + 탄산음료 · 주스/음료 · 주류
  const SVC = SERVICE.map((g) => g[0]);
  // 다른 품목 이름에 곁들여 붙는 낱말: 더 또렷한 낱말이 하나도 없을 때만 쓴다
  const WEAK = [['냉동/튀김', /^냉동$/], ['탄산음료', /^제로$/], ['주스/음료', /^음료수?$/]];
  // 여러 품목이 섞이는 항목 이름(구매처 · 뭉뚱그린 이름) → 메모를 본다
  const MIXED = /^기타|미분류|잡화|구매|구입|매입|장보기|쇼핑|마트|시장|마켓|도매|유통|상회|상사|총판|대리점|업체|식품|푸드|미트|축산|농산|청과|쿠팡|네이버|코스트코|베스트코|트레이더스|홈플러스|노브랜드|다이소/;
  // 널리 알려진 구매처만. 쿠팡이츠 · 네이버 광고처럼 산 곳이 아닌 것은 뺀다
  const SHOPS = [['쿠팡', /쿠팡(?!\s*이츠)/], ['네이버페이', /네이버(?!\s*(?:광고|플레이스|예약))/], ['코스트코', /코스트코/], ['베스트코', /베스트코/], ['트레이더스', /트레이더스/], ['이마트', /이마트(?!\s*(?:24|트레이더스))/],
    ['홈플러스', /홈플러스/], ['롯데마트', /롯데마트/], ['노브랜드', /노브랜드(?!\s*버거)/], ['다이소', /다이소/]];
  const TAG = /^\s*[[［]\s*(?!Web발신)([^[\]［］]{1,20}?)\s*[\]］]\s*/i;

  const clean = (m) => window.soloSearch.cleanMemo(m); // 「(지난달 복사)」 접두를 뗌
  const body = (m) => clean(m).replace(TAG, '');
  const cut = (t) => t.split(/\s*[,，、;·+/]\s*/).filter(Boolean);

  // 글 한 조각 → 품목군('' = 모름)
  function word(t, sets) {
    let best = null, weak = '', drink = null;
    sets.forEach(([n, re]) => {
      for (const m of String(t).matchAll(re)) {
        if (!m[0]) continue;
        const w = WEAK.find((x) => x[0] === n && x[1].test(m[0])); if (w) { weak = weak || n; continue; }
        const h = { n, end: m.index + m[0].length, len: m[0].length };
        if (/^(탄산음료|주스\/음료|주류)$/.test(n) && (!drink || h.end > drink.end)) drink = h;
        if (!best || h.end > best.end || (h.end === best.end && h.len > best.len)) best = h;
      }
    });
    if (best && drink && best.n === '야채/과일') best = drink; // 콜라 제로 레몬라임 = 레몬이 아니라 콜라
    return best ? best.n : weak;
  }
  const ALL = GOODS.concat(SERVICE);
  const first = (t, sets) => { for (const s of cut(t)) { const g = word(s, sets); if (g) return g; } return ''; };
  const sq = (t) => String(t || '').replace(/\s+/g, '');
  const std = (c) => STD.find((n) => sq(n) === sq(c)) || '';
  const ofCat = (c) => std(c) || first(c, ALL);

  function itemGroupOf(e) {
    const c = String(e.category || '').trim(); const s = std(c); if (s) return s;
    const g = first(c, ALL); if (SVC.includes(g)) return g;
    if (c && !g && !MIXED.test(c)) return c;
    const m = parts(e.memo); const sum = {}; m.list.forEach((x) => { if (x.g) sum[x.g] = (sum[x.g] || 0) + (x.v || 0); });
    const top = Object.keys(sum).reduce((a, n) => (m.priced && a && sum[n] > sum[a] ? n : a || n), ''); // 금액이 다 적혀 있으면 가장 큰 품목, 아니면 첫 품목
    return top || g || first(body(e.memo), SERVICE) || (/^기타|^$/.test(c) ? '기타' : c);
  }

  function vendorOf(e) {
    const v = String(e.vendor || '').trim(); if (v) return v;
    const m = TAG.exec(clean(e.memo)); if (m) return m[1].replace(/\s+/g, ' ');
    for (const t of [clean(e.memo), String(e.category || '')]) {
      const hit = SHOPS.map(([n, re]) => [n, t.search(re)]).filter((x) => x[1] >= 0).sort((a, b) => a[1] - b[1])[0];
      if (hit) return hit[0];
    }
    return NONE;
  }

  // ── 메모에 적힌 품목별 금액 ──
  const num = (s) => +s.replace(/,/g, '');
  const PRICE = /(\d[\d,]*)\s*(만)?\s*원(?:\s*[×xX*]\s*(\d+))?/g;
  const EXTRA = /배송비|배달비|할인|쿠폰|적립|포인트|합계|총액|결제|카드|현금/;
  const prices = (t) => Array.from(t.matchAll(PRICE), (m) => num(m[1]) * (m[2] ? 10000 : 1) * (+m[3] || 1));
  // 괄호 속은 단가(3,580원×8)만 남기고 결제수단 · 주문번호 · 설명은 버린다
  const paren = (x) => ' ' + x.split(/,(?!\d{3}(?!\d))/).filter((s) => prices(s).length && !EXTRA.test(s)).map((s) => s.match(PRICE)[0]).join(' ') + ' ';
  function parts(memo) {
    let t = body(memo);
    for (let i = 0; i < 3; i++) t = t.replace(/[(（]([^()（）]*)[)）]/g, (_, x) => paren(x));
    t = t.replace(/[(（]([^()（）]*)$/, (_, x) => paren(x));
    const list = [];
    const put = (s) => { const p = prices(s), g = word(s.replace(PRICE, ' '), GOODS); if (!g && (!p.length || EXTRA.test(s))) return; list.push({ g, v: p.length ? Math.max(...p) : null }); };
    t.split(/[，、;\n]|,(?!\d{3}(?!\d))/).forEach((s) => {
      // 한 조각에 금액이 둘 이상일 때만 「·」 「+」 「/」 로 더 나눈다(「고기·패티 50,000원」은 한 품목)
      if (prices(s).length > 1) s.split(/\s*[·+/]\s*(?!\d)|(?<=원)\s+(?=[가-힣A-Za-z])(?!x\s*\d)/i).forEach(put); else put(s);
    });
    return { list, priced: list.some((x) => x.v) && list.every((x) => x.v != null) };
  }
  // 한 줄 → { parts: [[품목군, 금액]], mixed: 금액 없이 여러 품목군이 섞여 첫 품목으로 넣었는지 }
  function split(e) {
    const A = e.amount; const own = ofCat(String(e.category || '').trim()); const base = own && !SVC.includes(own) ? own : REST;
    const m = parts(e.memo); const gs = new Set(m.list.filter((x) => x.g).map((x) => x.g));
    const one = (g, mixed) => ({ parts: [[g, A]], mixed: !!mixed });
    if (std(e.category)) return one(own); // 이미 품목군으로 나눠 적은 줄
    if (!m.priced) return one(gs.size ? m.list.find((x) => x.g).g : base, gs.size > 1);
    const o = {}; m.list.forEach((x) => { const g = x.g || base; o[g] = (o[g] || 0) + x.v; });
    const S = m.list.reduce((a, x) => a + x.v, 0); const out = Object.entries(o).map(([g, v]) => [g, Math.round(v * A / S)]).sort((a, b) => b[1] - a[1]);
    out[0][1] += A - out.reduce((a, x) => a + x[1], 0);
    return { parts: out, mixed: false };
  }
  // 재료비 패널에 넣을 줄: 먹고 마시는 품목이 하나라도 있거나, 무엇을 샀는지 모르는 구매처 줄
  function isFood(e) {
    const g = itemGroupOf(e); if (FOOD.includes(g)) return true;
    if (STD.includes(g) && g !== '소모품/포장재') return false;
    return split(e).parts.some(([n]) => FOOD.includes(n)) || (g === e.category && SHOPS.some(([, re]) => re.test(g)));
  }

  GC.items = { STD, FOOD, NONE, REST, itemGroupOf, vendorOf, split, isFood, isStd: (c) => !!std(c), body };
})(window.GC);
