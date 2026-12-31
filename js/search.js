/* 지금 가게콕핏의 soloSearch.js를 그대로 가져옴 (검색어 만들기만, 제휴 코드 없음) */
/* soloSearch.js — 가게콕핏 v60: 🛒 최저가 검색어 공용 헬퍼 (2d.html · 3d.html · 공용 모듈이 같은 함수를 쓴다)
 * 검색어 = 적요(memo)의 '실제 산 품목'. 괄호 안(단가·수량·구매처·카드·주문번호)과 끝의 수량(8개·1팩)·금액·결제수단만 걷어낸다.
 * 가운뎃점(·)·영문·숫자·무게/부피 단위(g·kg·ml·L)는 품목 이름의 일부라 그대로 둔다.
 * 남은 글자가 1글자 이하이거나 숫자뿐이면 예전처럼 항목 이름(category)으로. 화면에서만 계산하고 저장값은 건드리지 않는다.
 *   "해쉬브라운감자 640g 8개 (3,580원×8, 노브랜드 중앙점, 신한카드 일시불)" → "해쉬브라운감자 640g"
 *   "베이컨(네이버) …" → "베이컨"
 * v60.1: 쉼표로 이은 품목은 첫 품목만, 배송비·쿠폰·할인 조각과 중간 수량도 버리고, 구매처 이름으로 시작하면 그 접두(지점·개인/식자재/가게 표지 포함)를 뗀다.
 *   "코카콜라 오리지널 1개 , 코카콜라 제로 레몬라임" → "코카콜라 오리지널" · "코스트코 중앙점 샌드위치식빵4PK" → "샌드위치식빵4PK" */
(function () {
  'use strict';
  if (window.soloSearch) return;
  var COUNT = '(?:개|팩|박스|묶음|세트|봉|병|캔|통|포|입|ea|EA)';
  var PAY = /(?:신한|국민|KB|삼성|현대|롯데|하나|우리|농협|NH|BC|비씨|씨티|카카오뱅크|토스뱅크)?\s*(?:체크)?카드(?:\s*(?:일시불|할부\S*))?|현금(?:영수증)?|계좌이체|네이버\s*페이|카카오\s*페이|토스\s*페이|삼성\s*페이|애플\s*페이|페이코|일시불|결제/g;
  // v62.5: 메모 앞 '(지난달 복사)' 반복 접두는 화면에서만 뗀다(저장값은 그대로) — 목록·날짜 상세·검색 칩·복사 확인창이 모두 이것을 쓴다
  function cleanMemo(m) { return String(m == null ? '' : m).replace(/^(?:\s*[(（]\s*지난\s*달\s*복사\s*[)）])+\s*/, '').trim(); }
  // v62.5: 검색 칩 단어 = 정리한 메모의 첫 낱말. 괄호가 섞인 조각('(지난달' 등)은 칩으로 쓰지 않는다
  // v64.51: 메모 맨 앞 [거래처] 는 건너뛰고 그다음 낱말
  function chipWord(m) { var w = cleanMemo(m).replace(/^[\[［][^\[\]［］]*[\]］]\s*/, '').split(/\s+/)[0] || ''; return /[()（）\[\]［］]/.test(w) ? '' : w; }
  // v62.5: 🛒 최저가 검색 버튼은 쇼핑성 지출에만. 분류가 물품이거나(쿠팡·코스트코 같은 구매처 분류 포함) 적요에 물품 단어·수량·용량이 있을 때.
  //        임대료·관리비·세무·수수료·보험·통신·공과금·인건비·렌탈 같은 서비스성 지출은 숨긴다
  var SHOP_CAT = /식자재|원재료|재료|소모품|비품|포장|용기|음료|주류|주방|청소|사무|생필품|생활용품|장보기|마트|시장|쿠팡|코스트코|노브랜드|이마트|트레이더스|홈플러스|롯데마트|다이소|네이버|베스트코|식자재몰|정육|육류|채소|야채|원두|우유|시럽|베이커리|튀김유|식용유|빵|치즈|유제품|소스|조미료|냉동|횟감|생고기|떡|어묵|순대|쌀|잡곡|패티|버거번|파스타|컵|빨대|숯/;
  var NOT_SHOP = /임대|월세|관리비|세무|회계|부가세|세금|공과|수수료|보험|가맹|통신|인터넷|수도|광열|전기|가스|인건비|급여|월급|알바|4대|티오더|포스|정수기|해충|방역|방제|세스코|렌탈|리스|대출|이자|광고|마케팅|구독|OTT|교통|유류|외식|배달비/;
  var SHOP_WORD = /세제|장갑|휴지|화장지|키친\s*타[월올]|물티슈|봉투|비닐|용기|컵|빨대|냅킨|랩|호일|수세미|행주|고무장갑|위생|마스크|앞치마|소스|치즈|감자|베이컨|식용유|콜라|사이다|생수|우유|버터|설탕|소금|밀가루|양파|양배추|양상추|토마토|번|패티|소시지|햄|계란|달걀|볼펜|테이프|건전지|전구|LED|배터리|쓰레기|청소|세척|소독|스펀지|주걱|집게|칼|도마|냄비|팬|트레이|박스|포장/i;
  var QTY = /\d+(?:\.\d+)?\s*(?:g|kg|ml|l|L|개|팩|박스|봉|병|캔|입|ea|EA|매|롤|켤레)(?![가-힣a-z])/;
  function isShopping(item) {
    if (!item || item.type === 'sales') return false;
    var cat = String(item.category || ''), memo = cleanMemo(item.memo);
    if (NOT_SHOP.test(cat)) return false;
    if (SHOP_CAT.test(cat)) return true;
    if (NOT_SHOP.test(memo)) return false;
    return SHOP_WORD.test(memo) || QTY.test(memo);
  }
  function itemKeyword(item) {
    var cat = String((item && item.category) || '').trim(), m = String((item && item.memo) || '');
    var k = cleanMemo(m);
    // 괄호 안(닫는 괄호가 없으면 끝까지)
    for (var i = 0; i < 3; i++) k = k.replace(/[(（\[［][^()（）\[\]［］]*[)）\]］]/g, ' ');
    k = k.replace(/[(（\[［].*$/, ' ');
    // 금액·곱하기(3,580원 ×8 ₩1,000), 결제수단
    k = k.replace(/₩\s*[\d,]+|[\d,]+(?:\.\d+)?\s*원/g, ' ').replace(/(?:×|\*|\s[xX]\s)\s*\d+/g, ' ').replace(PAY, ' ');
    // v60.1: 쉼표로 이어진 여러 품목은 첫 품목만 · 배송비/무료배송/쿠폰/할인 조각은 버림
    k = k.split(/[,，;]/).map(function (p) { return p.replace(/(?:무료\s*배송|배송비|쿠폰|할인).*$/, '').trim(); }).filter(Boolean)[0] || '';
    // v60.1: 중간에 남은 수량(… 5개 …)도 버림
    k = k.replace(new RegExp('\\s\\d+\\s*' + COUNT + '(?=\\s)', 'g'), ' ');
    // v60.1: 구매처(=항목 이름) 접두 · 지점(…점) · 개인/식자재/가게 표지
    if (cat && k.indexOf(cat) === 0) k = k.slice(cat.length).replace(/^\s*\S*점(?=\s|$)/, '').replace(/^\s*(?:개인|식자재|가게)(?=\s|$)/, '');
    // 끝의 수량(8개 · 2팩 · 1박스) — 몇 번이든
    var tail = new RegExp('\\s*\\d+\\s*' + COUNT + '\\s*$');
    k = k.replace(/[\s,;:·…~\-–—|/]+$/g, '');
    for (var j = 0; j < 3 && tail.test(k); j++) k = k.replace(tail, '').replace(/[\s,;:·…~\-–—|/]+$/g, '');
    k = k.replace(/\s+/g, ' ').replace(/^[\s,;:·…~\-–—|/]+|[\s,;:·…~\-–—|/]+$/g, '').trim();
    if (k.length <= 1 || /^[\d\s.,]+$/.test(k)) return cat;
    return k.slice(0, 50);
  }
  // v64.18 최저가 비교 주소는 여기 한 곳에서. 지금은 일반 검색 주소 그대로(제휴 파라미터 없음)
  // shortcut: 쿠팡 파트너스 미연결 — 사장님 파트너스 링크·API 를 받으면 COUPANG_PARTNER 에 넣고 buildCoupangUrl 에서 감싸고, partnerNote 문구를 쿠팡 버튼 곁에 띄운다
  var COUPANG_PARTNER = null;
  function buildCoupangUrl(q) { return 'https://www.coupang.com/np/search?q=' + encodeURIComponent(q); }
  function buildNaverUrl(q) { return 'https://search.shopping.naver.com/search/all?query=' + encodeURIComponent(q); }
  function partnerNote() { return COUPANG_PARTNER ? '이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.' : ''; }
  window.soloSearch = { itemKeyword: itemKeyword, cleanMemo: cleanMemo, chipWord: chipWord, isShopping: isShopping, buildCoupangUrl: buildCoupangUrl, buildNaverUrl: buildNaverUrl, partnerNote: partnerNote };
  // 스스로 확인(적요 견본)
  [['해쉬브라운감자 640g 8개 (3,580원×8, 노브랜드 중앙점, 신한카드 일시불)', '노브랜드', '해쉬브라운감자 640g'],
    ['칠리새우 400g 1개 (노브랜드 중앙점, 신한카드 일시불)', '개인 생활비', '칠리새우 400g'],
    ['DJI 오즈모 액션6 에센셜 콤보·삼각대·케이스 (쿠팡 주문번호 10000000000000)', '개인 생활비', 'DJI 오즈모 액션6 에센셜 콤보·삼각대·케이스'],
    ['베이컨(네이버) …', '식자재', '베이컨'], ['', '코스트코', '코스트코'], ['(12,000원, 현금)', '쿠팡', '쿠팡'], ['3개', '개인 생활비', '개인 생활비'],
    ['사조오양 요리베이컨 1kg 5개 , 배송비', '쿠팡', '사조오양 요리베이컨 1kg'], ['인원콩식용유 대용량 대두유 1개 , 배송비', '쿠팡', '인원콩식용유 대용량 대두유'],
    ['코지라벨 남성용 더블코튼 양말 5켤레 세트 1개 , 배송비', '쿠팡', '코지라벨 남성용 더블코튼 양말 5켤레 세트'],
    ['비셰프 치즈스틱 1개 , 맥케인 3/8 스트레이트컷 감자튀김 1개 , 청정원 마요네즈 스파', '쿠팡', '비셰프 치즈스틱'],
    ['코카콜라 오리지널 1개 , 코카콜라 제로 레몬라임', '쿠팡', '코카콜라 오리지널'], ['코스트코 중앙점 샌드위치식빵4PK', '코스트코', '샌드위치식빵4PK'],
    ['코스트코 중앙점', '코스트코', '코스트코'], ['코스트코 중앙점 개인', '코스트코', '코스트코'], ['코스트코 중앙점 식자재', '코스트코', '코스트코'],
    ['[쿠팡] 코카콜라 제로 레몬라임 48개 36,670원', '탄산음료', '코카콜라 제로 레몬라임'], ['[A주류도매] 생맥주 20L 1통 154,000원', '주류', '생맥주 20L']
  ].concat([['(지난달 복사) (지난달 복사) 사조오양 요리베이컨 1kg 5개', '쿠팡', '사조오양 요리베이컨 1kg']]).forEach(function (t) { var got = itemKeyword({ memo: t[0], category: t[1] }); if (got !== t[2]) console.warn('[soloSearch] 검색어 규칙 확인 필요', t[0], '→', got, '(기대: ' + t[2] + ')'); });
  // v62.5 스스로 확인: 메모 정리 · 칩 단어 · 쇼핑성 판정
  [[cleanMemo('(지난달 복사) (지난달 복사)(지난달 복사) 12월 매장 월세'), '12월 매장 월세'], [chipWord('(지난달 복사) 월세'), '월세'], [chipWord('(지난달'), ''],
    [isShopping({ type: 'variable', category: '식자재', memo: '닥터룩스 LED' }), true], [isShopping({ type: 'variable', category: '소모품', memo: '세제·위생장갑' }), true],
    [isShopping({ type: 'fixed', category: '월세', memo: '12월 매장 월세' }), false], [isShopping({ type: 'fixed', category: '관리비', memo: '' }), false],
    [isShopping({ type: 'variable', category: '배달앱 수수료', memo: '배민·쿠팡이츠 중개·결제 수수료' }), false], [isShopping({ type: 'fixed', category: '통신비', memo: '인터넷·포스 회선' }), false],
    [isShopping({ type: 'variable', category: '개인 생활비', memo: '칠리새우 400g 1개' }), true], [isShopping({ type: 'fixed', category: '기타', memo: '포스기임대료' }), false],
    [isShopping({ type: 'variable', category: '광고비', memo: 'SNS 광고' }), false], [isShopping({ type: 'variable', category: '쿠팡', memo: '정수기 필터' }), true],
    [isShopping({ type: 'variable', category: '기타 지출', memo: '정수기 렌탈' }), false], [isShopping({ type: 'sales', category: '홀 매출' }), false]
  ].forEach(function (t, i) { if (t[0] !== t[1]) console.warn('[soloSearch] v62.5 규칙 확인 필요 #' + i, t[0], '(기대: ' + t[1] + ')'); });
})();
