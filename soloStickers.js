/* soloStickers.js — 가게콕핏 v58: 프리미엄 스티커 · 내역 항목 스티커 · 스티커 샵 · Google Play 결제(TWA · Digital Goods API) · 구매 복원
 *
 * 저장(기존 데이터와 충돌 없음 · 마이그레이션·일괄 수정 없음)
 *  - 날짜 스티커: 예전 그대로 soloGagebuStickers:{uid|demo} + users/{uid}/settings/stickers {map}. 값은 이모지 1개(예전) 또는 'p:koknyang/star' 같은 토큰(새로)
 *  - 항목 스티커: 장부 문서(users/{uid}/ledger|pocket_ledger/{id})에 sticker 필드 하나만 merge 로 덧붙인다. 붙인 적 없는 문서는 손대지 않는다. 떼면 ''(빈 글자)
 *  - 가진 팩: 이 기기 localStorage soloStickerPacks:{uid} + users/{uid} 문서의 unlockedPacks 배열(합쳐서 씀)
 *  - 구매 기록: users/{uid}/sticker_purchases/{tokenHash} { productId, purchaseTime, tokenHash, purchaseToken, verified:false, acknowledged }
 *    ⚠️ 서버 검증은 아직 없음(verified:false). Play Developer API 로 토큰을 확인·승인하는 Cloud Function 이 다음 단계 — docs/play-billing-setup.md
 *  - 체험판: 모든 팩을 잠금 없이 붙여 볼 수 있고, 메모리에만 남는다(저장 안 됨)
 * 결제는 Google Play 앱(TWA) 안에서만. 일반 브라우저에서는 미리보기 + "Google Play 앱에서 구매" 안내만 하고, 절대 성공한 척하지 않는다.
 * v60: 페이지 어댑터 방식 — 2d.html·3d.html 이 attach({ user, demo, toast, fb, items, dayGet, daySet, saveItem, refresh }) 로 자기 데이터를 넘겨 준다(eval·전역 직접 접근 없음).
 *      저장 위치·문구·결제 흐름은 v58 그대로. 무료 8팩(webp 144종 · Microsoft Fluent Emoji, MIT)도 여기로 옮겨 2D·3D 가 같은 목록을 쓴다. */
(function () {
  'use strict';
  if (window.soloStickers) return;
  var PLAY = 'https://play.google.com/billing';
  var PLAY_APP_ID = 'com.craftburgers.storecockpit'; // v64 가게콕핏 Play 스토어 앱 // Play 스토어 앱 패키지 이름(예: io.github.craftburgers1.gagecockpit). 출시 후 채우면 '앱 열기' 버튼이 바로 스토어로 간다
  var PACKS = [
    { id: 'feel', sku: '', name: '장사 공감', desc: '진상·멘탈부터 대박·재충전까지, 장사하는 하루의 속마음 24종', price: 0,
      items: [
        ['zombie', '진상 좀비', '진상 손님 맞고 영혼 털린 날'], ['runaway', '멘탈 가출', '주문 실수·연달아 꼬인 날'], ['melting', '녹아내림', '폭염 주방·홀에서 체력 방전'], ['boiling', '속으로 부글', '겉으론 웃고 속으론 열받은 날'],
        ['superman', '슈퍼맨 으쌰', '매출 대박·완벽하게 해낸 날'], ['firepos', '불난 포스기', '웨이팅·주문 폭주한 날'], ['moneypile', '돈다발 입금', '정산·매출 두둑한 날'], ['goal', '목표 달성', '일·월 목표 넘긴 날'],
        ['soldout', '재료 소진', '조기 완판·재료 다 떨어진 날'], ['delivery', '배달 전쟁', '포장·배달 호출 쉴 틈 없던 날'], ['savior', '알바 구세주', '에이스 알바가 살린 날'], ['punk', '알바 펑크', '갑자기 결근·대타 구하느라 진땀 뺀 날'],
        ['clean', '대청소', '주방·홀·냉장고 싹 뒤집어 청소한 날'], ['tax', '정산·세무', '월말 정산·부가세·장부 머리 싸맨 날'], ['rain', '비 오는 날', '날씨 영향 톡톡히 본 날'], ['rest', '기절 휴무', '정기휴무에 푹 쉬어 재충전한 날'],
        ['regular', '단골 등장', '단골 손님이 와서 반가운 날'], ['stars', '별점 다섯', '리뷰·별점 좋아 기분 좋은 날'], ['solo', '혼자 영업', '직원 없이 혼자 다 해낸 날'], ['quiet', '썰렁', '손님이 뚝 끊겨 쓸쓸한 날'],
        ['closed', '오늘 영업 끝', '마감·철수 끝, 문 닫고 뿌듯한 날'], ['coffee', '커피 한 모금', '잠깐 숨 돌리며 체력 충전한 날'], ['group', '단체 손님', '단체 주문·예약 들어온 날'], ['feast', '대목', '주말·연휴 대목 톡톡히 본 날']] },
    { id: 'free', sku: '', name: '새 스타일 맛보기', desc: '에스프레소·살구·황동 라인 맛보기', price: 0,
      items: [['sprout', '새싹'], ['heart', '하트'], ['coffee', '커피잔'], ['checkribbon', '체크 리본']] },
    { id: 'koknyang', sku: 'sticker_pack_koknyang', name: '콕냥 파일럿', desc: '고글 쓴 콕냥의 표정과 비행 소품', price: 1900,
      items: [['smile', '콕냥 미소'], ['wink', '콕냥 윙크'], ['love', '콕냥 하트'], ['sleepy', '졸린 콕냥'], ['wow', '놀란 콕냥'], ['pilot', '파일럿 콕냥'],
        ['compass', '나침반'], ['plane', '작은 비행기'], ['star', '별'], ['coffee', '콕냥 커피'], ['gauge', '계기판'], ['wings', '파일럿 날개']] },
    { id: 'cafe', sku: 'sticker_pack_cafe', name: '파스텔 카페·디저트', desc: '라떼아트부터 마카롱까지 달콤한 하루', price: 2900,
      items: [['latte', '라떼아트'], ['croissant', '크루아상'], ['cake', '케이크'], ['macaron', '마카롱'], ['cherry', '체리'], ['flower', '꽃'],
        ['donut', '도넛'], ['icecream', '아이스크림'], ['strawberry', '딸기'], ['cookie', '쿠키'], ['pudding', '푸딩'], ['teapot', '찻주전자']] },
    { id: 'gold', sku: 'sticker_pack_gold', name: '골드 스탬프', desc: '황동 인장과 스탬프로 마감을 멋지게', price: 3900,
      items: [['seal', '황동 인장'], ['soldout', 'SOLD OUT'], ['open', 'OPEN'], ['off', 'OFF'], ['ribbon', '리본'], ['crown', '왕관'],
        ['wax', '왁스 씰'], ['medal', '메달'], ['gem', '보석'], ['laurel', '월계관'], ['best', 'BEST'], ['coin', '금화']] }
  ];
  var BY_ID = {}, BY_SKU = {}, LABEL = {}, DESC = {};
  PACKS.forEach(function (p) { BY_ID[p.id] = p; if (p.sku) BY_SKU[p.sku] = p; p.items.forEach(function (it) { LABEL['p:' + p.id + '/' + it[0]] = it[1]; if (it[2]) DESC['p:' + p.id + '/' + it[0]] = it[2]; }); });
  var TOKEN = /^p:([a-z]+)\/([a-z]+)$/;
  // ---- 무료 테마팩(2D v52 에서 옮김) · 저장값은 예전 그대로 이모지 글자 1개 → 예전 기록·3D 와 그대로 호환. 팩을 잠그려면 lock: 1 ----
  var FREE = [
        { id: 'mood', name: '기분', lock: 0, items: '😊:smiling_face_with_smiling_eyes 😄:grinning_face_with_smiling_eyes 🥰:smiling_face_with_hearts 😍:smiling_face_with_heart_eyes 🤩:star_struck 🥳:partying_face 😎:smiling_face_with_sunglasses 😌:relieved_face 🤔:thinking_face 😴:sleeping_face 😢:crying_face 😭:loudly_crying_face 😡:pouting_face 🤯:exploding_head 🥵:hot_face 🥶:cold_face 😵‍💫:face_with_spiral_eyes 🫠:melting_face' },
        { id: 'money', name: '돈·가게', lock: 0, items: '💸:money_with_wings 💰:money_bag 🪙:coin 💵:dollar_banknote 💳:credit_card 🧾:receipt 📈:chart_increasing 📉:chart_decreasing 🛒:shopping_cart 🛍️:shopping_bags 🏪:convenience_store 🏦:bank 💎:gem_stone 📦:package 🚚:delivery_truck 🛵:motor_scooter 🧮:abacus 💼:briefcase' },
        { id: 'food', name: '음식·카페', lock: 0, items: '🍔:hamburger 🍟:french_fries 🍕:pizza 🍗:poultry_leg 🍜:steaming_bowl 🍣:sushi 🍙:rice_ball 🍱:bento_box 🥗:green_salad ☕:hot_beverage 🧋:bubble_tea 🍰:shortcake 🍩:doughnut 🍦:soft_ice_cream 🥐:croissant 🍺:beer_mug 🍻:clinking_beer_mugs 🥂:clinking_glasses' },
        { id: 'cat', name: '고양이·동물', lock: 0, items: '🐱:cat_face 😺:grinning_cat 😸:grinning_cat_with_smiling_eyes 😻:smiling_cat_with_heart_eyes 😹:cat_with_tears_of_joy 😿:crying_cat 😾:pouting_cat 🙀:weary_cat 🐈‍⬛:black_cat 🐾:paw_prints 🐶:dog_face 🐰:rabbit_face 🐻:bear 🐼:panda 🦊:fox 🐹:hamster 🐥:front_facing_baby_chick 🐧:penguin' },
        { id: 'weather', name: '날씨·계절', lock: 0, items: '☀️:sun ⛅:sun_behind_cloud 🌧️:cloud_with_rain ⛈️:cloud_with_lightning_and_rain ❄️:snowflake ⛄:snowman_without_snow 🌈:rainbow ☂️:umbrella 🌙:crescent_moon ⭐:star 🌸:cherry_blossom 🌷:tulip 🌻:sunflower 🍀:four_leaf_clover 🍁:maple_leaf 🎄:christmas_tree 🔥:fire ⚡:high_voltage' },
        { id: 'daily', name: '일상·할 일', lock: 0, items: '✅:check_mark_button ⏰:alarm_clock 📅:calendar 📌:pushpin 💡:light_bulb 📚:books 💻:laptop 📱:mobile_phone 🏠:house 🚗:automobile 🚌:bus ✈️:airplane 🏥:hospital 💊:pill ✂️:scissors 🧹:broom 🧺:basket 🔑:key' },
        { id: 'party', name: '축하·기념', lock: 0, items: '🎉:party_popper 🎊:confetti_ball 🎈:balloon 🎂:birthday_cake 🎁:wrapped_gift 🏆:trophy 🥇:1st_place_medal 👑:crown ✨:sparkles 🌟:glowing_star ❤️:red_heart 💖:sparkling_heart 💐:bouquet 🎀:ribbon 💯:hundred_points 🧨:firecracker 🎆:fireworks 🍾:bottle_with_popping_cork' },
        { id: 'hobby', name: '운동·취미', lock: 0, items: '💪:flexed_biceps 👟:running_shoe ⚽:soccer_ball ⚾:baseball 🏀:basketball 🎾:tennis ⛳:flag_in_hole 🚲:bicycle 🎣:fishing_pole ⛺:tent ⛰️:mountain 🎸:guitar 🎧:headphone 🎮:video_game 📷:camera 🎨:artist_palette 🎬:clapper_board 🧩:puzzle_piece' }
  ];
  function freePacks() { return FREE.map(function (p) { return { id: p.id, name: p.name, lock: p.lock, items: p.items }; }); } // 2D v52 가 자기 방식으로 나눠 쓴다(문자열 그대로)
  var FREE_SLUG = {}, FREE_PARSED = FREE.map(function (p) { return { id: p.id, name: p.name, lock: p.lock, items: p.items.split(' ').map(function (x) { var i = x.lastIndexOf(':'), e = x.slice(0, i); FREE_SLUG[e] = x.slice(i + 1); return e; }) }; });
  function slugOf(v) { return (window.v52StickerSlug || FREE_SLUG)[v]; }

  // ---- 페이지 어댑터(attach 전에는 아무것도 하지 않는 기본값) ----
  var A = { user: function () { return null; }, demo: function () { return false; }, toast: function () {}, fb: function () { return null; }, items: function () { return []; },
    dayGet: function () { return ''; }, daySet: function () {}, saveItem: null, itemSet: null, refresh: function () {} };

  // ---------- 그리기 ----------
  function demo() { return !!A.demo(); }
  function user() { return A.user() || null; }
  function isToken(v) { var m = TOKEN.exec(String(v || '')); return !!(m && LABEL[v]); }
  function src(v) { var m = TOKEN.exec(v); return 'stickers/premium/' + m[1] + '-' + m[2] + '.svg'; }
  function label(v) { return LABEL[v] || String(v || ''); }
  // 스티커 하나 → 그림(프리미엄 SVG · 예전 webp) 또는 글자. 모르는 토큰은 아무것도 안 보이게
  function pic(v, px) {
    v = String(v || '');
    if (isToken(v)) { var im = new Image(px, px); im.alt = label(v); im.decoding = 'async'; im.draggable = false; im.src = src(v); im.className = 'stk-img'; return im; }
    if (/^p:/.test(v)) return document.createTextNode('');
    var slug = slugOf(v);
    if (slug) { var w = new Image(px, px); w.alt = v; w.decoding = 'async'; w.draggable = false; w.className = 'stk-img'; w.onerror = function () { w.replaceWith(document.createTextNode(v)); }; w.src = 'stickers/' + slug + '.webp'; return w; }
    return document.createTextNode(v);
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function toast(msg) { try { return A.toast(msg); } catch (e) {} }
  function won(n) { return Number(n).toLocaleString('ko-KR') + '원'; }
  var KOK = '<svg class="v57kok" viewBox="0 0 120 112" aria-hidden="true" focusable="false"><use href="#kok"/></svg>';

  // ---------- 가진 팩(권한) ----------
  function who() { var u = user(); return demo() ? 'demo' : (u && u.uid ? u.uid : 'guest'); }
  var mem = {}; // localStorage 를 못 쓰는 브라우저
  function lsGet(k) { try { var v = localStorage.getItem(k); if (v !== null) return v; } catch (e) {} return mem[k] == null ? null : mem[k]; }
  function lsSet(k, v) { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) {} }
  var cloudPacks = [];
  function localPacks() { try { var a = JSON.parse(lsGet('soloStickerPacks:' + who()) || '[]'); return Array.isArray(a) ? a.filter(function (x) { return BY_ID[x]; }) : []; } catch (e) { return []; } }
  function owned() { var s = { free: 1 }; localPacks().concat(cloudPacks).forEach(function (x) { if (BY_ID[x]) s[x] = 1; }); return s; }
  function isFreePack(id) { var p = BY_ID[id]; return !!p && !p.sku; } // sku 없는 팩(free·feel)은 누구나 무료
  function has(id) { return isFreePack(id) || !!owned()[id]; }
  function canUse(id) { return demo() || has(id); } // 체험판: 모든 팩 미리 체험
  function addLocal(id) { if (isFreePack(id)) return; var a = localPacks(); if (a.indexOf(id) < 0) { a.push(id); lsSet('soloStickerPacks:' + who(), JSON.stringify(a)); } }

  function F() { var f = A.fb(); return f && f.db && f.doc && f.setDoc ? f : null; } // { db, doc, getDoc, setDoc } — 2D 는 window.firebaseDb·doc·setDoc(용돈기입장이면 doc 이 pocket_ledger 로), 3D 는 자기 Firestore
  function fb() { var f = F(); return f ? f.db : null; }
  async function loadCloud() {
    var u = user(), f = F(); if (demo() || !u || !f || !f.getDoc) return;
    try {
      var snap = await f.getDoc(f.doc(f.db, 'users', u.uid));
      var arr = snap && snap.exists() ? (snap.data() || {}).unlockedPacks : null;
      if (user() !== u) return;
      cloudPacks = Array.isArray(arr) ? arr.filter(function (x) { return BY_ID[x]; }) : [];
      // 이 기기에만 있던 팩(예: 인터넷이 끊겼을 때 산 것)은 클라우드에도
      var loc = localPacks().filter(function (x) { return !isFreePack(x) && cloudPacks.indexOf(x) < 0; });
      if (loc.length) await saveCloudPacks(cloudPacks.concat(loc));
    } catch (e) { console.warn('[스티커] 가진 팩 불러오기 실패(이 기기 기록만 사용)', e && (e.code || e.message)); }
  }
  async function saveCloudPacks(list) {
    var u = user(); if (demo() || !u || !fb()) return false;
    var uniq = list.filter(function (x, i) { return BY_ID[x] && !isFreePack(x) && list.indexOf(x) === i; });
    try { var f = F(); await f.setDoc(f.doc(f.db, 'users', u.uid), { unlockedPacks: uniq, stickerPacksUpdatedAt: Date.now() }, { merge: true }); cloudPacks = uniq; return true; }
    catch (e) { console.warn('[스티커] 가진 팩 클라우드 저장 실패(이 기기에는 저장됨)', e && (e.code || e.message)); return false; }
  }
  async function sha256(s) {
    try { var b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
    catch (e) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return 'h' + (h >>> 0).toString(16) + s.length; }
  }
  // 구매(또는 복원)된 팩을 이 기기 + 클라우드에 기록. verified 는 항상 false(서버 검증 전)
  async function grant(pack, purchase) {
    addLocal(pack.id);
    var u = user(); if (demo() || !u || !fb()) return;
    await saveCloudPacks(cloudPacks.concat(localPacks()));
    if (!purchase || !purchase.purchaseToken) return;
    try {
      var th = await sha256(purchase.purchaseToken);
      var f = F(); await f.setDoc(f.doc(f.db, 'users', u.uid, 'sticker_purchases', th), {
        productId: pack.sku, packId: pack.id, purchaseTime: purchase.purchaseTime || Date.now(), tokenHash: th,
        purchaseToken: purchase.purchaseToken, // 다음 단계 서버(Cloud Function)가 Play Developer API 로 확인할 때 필요
        verified: false, acknowledged: !!purchase.acknowledged, source: purchase.source || 'play', recordedAt: Date.now()
      }, { merge: true });
    } catch (e) { console.warn('[스티커] 구매 기록 저장 실패(팩은 이 기기에 열림)', e && (e.code || e.message)); }
  }

  // ---------- Google Play 결제(TWA · Digital Goods API) ----------
  var svcP = null;
  function service() {
    if (!svcP) svcP = (async function () {
      if (!('getDigitalGoodsService' in window) || !window.PaymentRequest) return null;
      try { return await window.getDigitalGoodsService(PLAY); } catch (e) { return null; } // Play 결제를 쓸 수 없는 곳(일반 브라우저 등)
    })();
    return svcP;
  }
  var playPrice = {}; // sku → Play 가 알려 준 가격 글자(Play 안에서는 이 값을 보여 준다)
  async function loadPlayPrices() {
    var s = await service(); if (!s) return;
    try { var d = await s.getDetails(PACKS.filter(function (p) { return p.sku; }).map(function (p) { return p.sku; }));
      (d || []).forEach(function (it) { try { playPrice[it.itemId] = new Intl.NumberFormat('ko-KR', { style: 'currency', currency: it.price.currency }).format(Number(it.price.value)); } catch (e) {} });
      drawShop();
    } catch (e) { console.warn('[스티커] Play 가격 불러오기 실패', e && e.message); }
  }
  // v64.44 Play 는 「처리됨」 신호가 없으면 3일(시험 결제는 몇 분) 뒤 자동 환불한다. Digital Goods API 2.0 에는 acknowledge() 가 없어 서버 없이 보낼 수 있는 건 consume() 뿐
  // → 팩을 기록(grant)한 뒤에만 consume. shortcut: consume 한 구매는 Play 구매 목록에서 빠져 복원은 클라우드 기록(unlockedPacks)으로 한다. 서버 승인을 붙이면 바꾼다
  async function settle(s, token) {
    if (!s || !token || typeof s.consume !== 'function') return false;
    try { await s.consume(token); return true; } catch (e) { console.warn('[스티커] 구매 처리(consume) 실패', e && (e.name || e.message)); return false; }
  }
  var buying = false;
  async function buy(pack, opener) {
    if (!pack || !pack.sku || buying) return;
    if (demo()) { toast('체험판에서는 모든 팩을 미리 붙여 볼 수 있어요 · 구매는 로그인 뒤 Play 앱에서 해요'); return; }
    if (has(pack.id)) { toast('이미 가지고 있는 팩이에요'); return; }
    if (!user()) { toast('구매하려면 먼저 구글로 로그인해 주세요'); return; }
    var s = await service();
    if (!s) { openPlayOnly(pack, opener); return; }
    buying = true; drawShop();
    try {
      var det = await s.getDetails([pack.sku]);
      if (!det || !det.length) { toast('지금은 결제를 준비 중이에요 · 곧 열려요'); return; } // v64 Play 콘솔에 상품이 아직 없을 때 — 성공한 척 없음
      var req = new PaymentRequest([{ supportedMethods: PLAY, data: { sku: pack.sku } }],
        { total: { label: pack.name, amount: { currency: 'KRW', value: String(pack.price) } } });
      var res;
      try { res = await req.show(); }
      catch (e) { toast(e && e.name === 'AbortError' ? '구매를 취소했어요' : '결제 창을 열지 못했어요. 잠시 뒤 다시 해 주세요'); return; }
      var token = res && res.details && res.details.purchaseToken;
      if (!token) { try { await res.complete('fail'); } catch (e) {} toast('결제가 끝나지 않았어요. 청구되지 않았다면 다시 시도해 주세요'); return; }
      try { await res.complete('success'); } catch (e) {}
      await grant(pack, { purchaseToken: token, purchaseTime: Date.now(), acknowledged: false, source: 'play' });
      await settle(s, token);
      toast('「' + pack.name + '」 팩이 열렸어요 🎉');
    } catch (e) {
      console.warn('[스티커] 구매 실패', e && (e.name + ' ' + e.message));
      toast('구매하지 못했어요. 청구되지 않았다면 다시 시도해 주세요');
    } finally { buying = false; drawShop(); refreshAll(); }
  }
  var restoring = false;
  async function restore() {
    if (restoring) return; restoring = true; refocus = '#stkRestore'; drawShop();
    try {
      if (demo()) { toast('체험판에서는 모든 팩이 이미 열려 있어요 · 로그인하면 구매를 복원할 수 있어요'); return; }
      if (!user()) { toast('구매를 복원하려면 먼저 구글로 로그인해 주세요'); return; }
      var s = await service(), n = 0;
      if (s && typeof s.listPurchases === 'function') {
        var list = await s.listPurchases();
        for (var i = 0; i < (list || []).length; i++) { var p = BY_SKU[list[i].itemId]; if (!p) continue; n++;
          await grant(p, { purchaseToken: list[i].purchaseToken, purchaseTime: Date.now(), acknowledged: false, source: 'restore' });
          await settle(s, list[i].purchaseToken); }
        await loadCloud();
        toast(n ? 'Google Play 구매 ' + n + '개를 복원했어요' : 'Google Play 에서 찾은 스티커 구매가 없어요');
      } else {
        await loadCloud();
        var k = Object.keys(owned()).length - 1;
        toast(k ? '내 계정에서 팩 ' + k + '개를 불러왔어요' : '이 계정에 구매한 팩이 없어요 · 구매는 Google Play 앱에서 할 수 있어요');
      }
    } catch (e) { console.warn('[스티커] 복원 실패', e && e.message); toast('복원하지 못했어요. 잠시 뒤 다시 해 주세요'); }
    finally { restoring = false; refocus = '#stkRestore'; drawShop(); refreshAll(); }
  }

  // ---------- 스타일 ----------
  var css = el('style'); css.id = 'stkStyle';
  css.textContent = [
    '.stk-sheet{position:fixed;inset:0;z-index:85;display:flex;align-items:flex-end;justify-content:center}.stk-sheet[hidden]{display:none}',
    '.stk-sheet .stk-bg{position:absolute;inset:0;background:rgba(30,28,24,.5);animation:stkF .2s}',
    '.stk-sheet .stk-box{position:relative;width:100%;max-width:520px;max-height:88vh;display:flex;flex-direction:column;background:var(--paper,#f4f1ec);color:var(--ink,#1e1c18);border-radius:28px 28px 0 0;padding:10px 0 calc(16px + env(safe-area-inset-bottom));box-shadow:0 -10px 40px rgba(30,28,24,.25);animation:stkU .28s cubic-bezier(.2,.8,.2,1)}',
    '@media (min-width:640px){.stk-sheet{align-items:center}.stk-sheet .stk-box{border-radius:28px;max-height:86vh}}',
    '.stk-sheet .stk-box{overscroll-behavior:contain}.stk-grab{width:40px;height:4px;border-radius:2px;background:#d9d3c8;margin:0 auto 10px;flex:none}',
    '.stk-hd{display:flex;align-items:center;gap:10px;padding:0 18px 10px;flex:none}.stk-hd h3{margin:0;flex:1;min-width:0;font-family:var(--serif,serif);font-weight:600;font-size:19px;letter-spacing:-.02em}',
    '.stk-hd .v57kok{width:44px;height:41px;flex:none;color:var(--ink,#1e1c18)}',
    '.stk-x{flex:none;width:44px;height:44px;border:0;border-radius:50%;background:var(--cream,#eae6df);color:var(--ink,#1e1c18);font-size:16px;cursor:pointer}',
    '.stk-lead{margin:0 18px 12px;font-size:13px;line-height:1.55;color:var(--muted-ink,#6b665d);word-break:keep-all}',
    '.stk-note{margin:0 18px 10px;padding:8px 12px;border-radius:14px;background:var(--butter,#f7e9d2);font-size:13px;font-weight:600;color:#5c4a2c;word-break:keep-all}',
    '.stk-body{overflow-y:auto;padding:0 14px 4px;flex:1;min-height:0}',
    '.stk-pack{background:var(--card,#fffdf9);border:1px solid var(--cream,#eae6df);border-radius:22px;padding:14px 14px 12px;margin-bottom:10px;box-shadow:0 8px 22px -16px rgba(30,28,24,.3)}',
    '.stk-pack .t{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.stk-pack b{font-family:var(--serif,serif);font-weight:600;font-size:16px}.stk-pack .n{font-size:13px;color:var(--muted-ink,#6b665d)}',
    '.stk-pack .d{margin:2px 0 8px;font-size:13px;color:var(--muted-ink,#6b665d);word-break:keep-all}',
    '.stk-prev{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;margin-bottom:10px}.stk-prev span{aspect-ratio:1;display:flex;align-items:center;justify-content:center;border-radius:14px;background:#f8f5f0}.stk-prev img{width:82%;height:82%}',
    '.stk-row{display:flex;align-items:center;justify-content:space-between;gap:8px}',
    '.stk-badge{font-size:13px;font-weight:700;border-radius:999px;padding:4px 10px;white-space:nowrap}.stk-badge.own{background:#e6eee2;color:#3f5f38}.stk-badge.lock{background:var(--cream,#eae6df);color:#4a463f}.stk-badge.try{background:var(--butter,#f7e9d2);color:#5c4a2c}',
    '.stk-btn{min-height:44px;border:0;border-radius:999px;padding:0 18px;font:inherit;font-size:14px;font-weight:800;cursor:pointer;white-space:nowrap}.stk-btn.pri{background:var(--espresso,#1e1c18);color:var(--on-dark,#f4f1ec)}.stk-btn.apr{background:var(--apricot,#e7a17a);color:var(--espresso,#1e1c18)}',
    '.stk-btn.sec{background:var(--card,#fffdf9);color:var(--ink,#1e1c18);border:1px solid var(--cream,#eae6df)}.stk-btn[disabled]{opacity:.55;cursor:default}',
    '.stk-more{border:0;background:none;color:var(--brass-ink,#7d6136);font:inherit;font-size:13px;font-weight:700;padding:6px 2px;cursor:pointer}',
    '.stk-foot{display:flex;gap:8px;padding:8px 18px 0;flex:none}.stk-foot .stk-btn{flex:1}',
    '.stk-tabs{display:flex;gap:6px;overflow-x:auto;padding:0 18px 10px;scrollbar-width:none;flex:none}.stk-tabs::-webkit-scrollbar{display:none}',
    '.stk-tabs button{flex:none;min-height:36px;padding:0 14px;border:0;border-radius:999px;background:var(--cream,#eae6df);color:#4a463f;font:inherit;font-size:13px;font-weight:700;white-space:nowrap;cursor:pointer}.stk-tabs button[aria-selected="true"]{background:var(--espresso,#1e1c18);color:var(--on-dark,#f4f1ec)}',
    '.stk-tabs .pr::before{content:"✦ ";color:var(--brass,#b89a6a)}',
    '.stk-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;padding:0 14px;max-height:228px;min-height:112px;overflow-y:auto;align-content:start}',
    '.stk-grid button{position:relative;aspect-ratio:1;border:0;border-radius:16px;background:none;display:flex;align-items:center;justify-content:center;font-size:30px;line-height:1;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .12s}.stk-grid button:active{transform:scale(.88)}',
    '.stk-grid img{width:78%;height:78%}.stk-grid button[aria-pressed="true"]{background:var(--butter,#f7e9d2);box-shadow:inset 0 0 0 2px var(--brass,#b89a6a)}',
    '.stk-grid button.locked img{opacity:.42}.stk-grid button.locked::after{content:"🔒";position:absolute;right:2px;bottom:0;font-size:13px}',
    '.stk-lockbar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:8px 18px 0;padding:10px 12px;border-radius:16px;background:var(--card,#fffdf9);border:1px solid var(--cream,#eae6df);font-size:13px;font-weight:600}',
    // 항목 줄·상세 창의 작은 스티커 자리
    '.stk-tag{flex:none;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;min-width:30px;border-radius:50%;border:0;background:none;padding:0;cursor:pointer;vertical-align:middle;-webkit-tap-highlight-color:transparent}',
    '.stk-tag img{width:24px;height:24px}' +
    // 빈 자리: 아주 옅은 1px 원 + 황동 ＋. 평소 0.35, 마우스 기기는 그 줄에 올리거나 키보드 포커스면 1, 터치 기기는 0.45 고정
    '.stk-tag.empty::before{content:"＋";width:18px;height:18px;border-radius:50%;border:1px solid #ddd6ca;box-sizing:border-box;display:flex;align-items:center;justify-content:center;font-size:13px;line-height:1;color:var(--brass,#b89a6a);opacity:.35;transition:opacity .15s}' +
    '.stk-tag.empty:focus-visible::before{opacity:1}@media (hover:hover){tr:hover .stk-tag.empty::before,#dayDetailList div.justify-between:hover .stk-tag.empty::before{opacity:1}}@media (hover:none){.stk-tag.empty::before{opacity:.45}}',
    '.stk-tag.has{font-size:18px;line-height:1}',
    'table.v39t td.v39i .stk-tag{margin-right:4px;width:26px;height:26px;min-width:26px}table.v39t td.v39i .stk-tag img{width:22px;height:22px}',
    '.day-sticker .stk-img{width:16px;height:16px;display:block}',
    '.stk-open{display:inline-flex;align-items:center;gap:6px;height:40px;padding:0 14px 0 8px;border:0;border-radius:999px;background:var(--cream,#eae6df);color:var(--ink,#1e1c18);font:inherit;font-size:13px;font-weight:700;cursor:pointer}.stk-open img{width:28px;height:28px}.stk-open .p{width:28px;height:28px;border-radius:50%;background:var(--card,#fffdf9);display:inline-flex;align-items:center;justify-content:center;color:var(--brass-ink,#7d6136)}',
    '.stk-del{border:0;background:none;color:var(--muted-ink,#6b665d);font:inherit;font-size:13px;font-weight:600;padding:8px 4px;cursor:pointer}',
    '#stkMenuBtn .sk-ic{color:var(--brass-ink,#7d6136)}',
    '@keyframes stkF{from{opacity:0}}@keyframes stkU{from{transform:translateY(40px);opacity:0}}@media (prefers-reduced-motion:reduce){.stk-sheet .stk-bg,.stk-sheet .stk-box{animation:none}}'
  ].join('');
  // (attach 때 넣는다: 2D 에서 예전처럼 화면 규칙들 뒤에 오도록)

  // ---------- 시트(창) 공통: 포커스 가두기 · Esc · 닫으면 연 버튼으로 포커스 ----------
  function sheet(id, title) {
    var s = el('div', 'stk-sheet'); s.id = id; s.hidden = true; s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); s.setAttribute('aria-labelledby', id + 'T');
    s.innerHTML = '<div class="stk-bg"></div><div class="stk-box"><div class="stk-grab"></div><div class="stk-hd">' + KOK + '<h3 id="' + id + 'T"></h3><button type="button" class="stk-x" aria-label="닫기">✕</button></div><div class="stk-in"></div></div>';
    s.querySelector('h3').textContent = title;
    s.querySelector('.stk-in').style.cssText = 'display:flex;flex-direction:column;min-height:0;flex:1';
    var opener = null;
    s.open = function (from) { opener = from || document.activeElement; document.body.appendChild(s); /* 가장 나중에 연 창이 맨 위 */ s.hidden = false; setTimeout(function () { var x = s.querySelector('.stk-x'); if (x) x.focus(); }, 30); };
    s.close = function () { if (s.hidden) return; s.hidden = true; if (opener && opener.focus && document.contains(opener)) try { opener.focus(); } catch (e) {} };
    s.querySelector('.stk-bg').onclick = s.close; s.querySelector('.stk-x').onclick = s.close;
    dragClose(s);
    s.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); s.close(); return; }
      if (e.key !== 'Tab') return;
      var f = Array.prototype.filter.call(s.querySelectorAll('button,a[href],[tabindex="0"]'), function (x) { return !x.disabled && x.offsetParent !== null; });
      if (!f.length) return; var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    });
    document.body.appendChild(s);
    return s;
  }
  // v64.7 아래로 끌어 닫기(가게콕핏 ui.sheet 와 같은 방식): 손잡이에서, 또는 안쪽이 맨 위일 때 아래로 당기면 창이 따라 내려오고
  // 창 높이 22% 이상 또는 빠르게 튕기면 s.close(). 위로·옆으로는 평소처럼 스크롤. 터치는 touchmove 를 막고, 마우스는 pointer 이벤트.
  function dragClose(s) {
    var box = s.querySelector('.stk-box'), bg = s.querySelector('.stk-bg'), on = false, mode = '', y0 = 0, x0 = 0, t0 = 0, dy = 0;
    function reset() { box.style.transition = ''; box.style.transform = ''; bg.style.transition = ''; bg.style.opacity = ''; }
    function start(y, x, t, target) {
      on = false; if (!target.closest || target.closest('input,textarea,select')) return;
      if (!target.closest('.stk-grab')) for (var n = target; n && n !== s; n = n.parentElement) if (n.scrollTop > 0) return; // 안쪽이 스크롤된 상태면 스크롤 우선
      on = true; mode = ''; y0 = y; x0 = x; t0 = t; dy = 0;
    }
    function move(y, x) {
      if (!on) return false; var d = y - y0, dx = x - x0;
      if (!mode) { if (!d && !dx) return false; mode = d > 0 && d >= Math.abs(dx) ? 'drag' : 'skip'; if (mode === 'drag') box.style.transition = 'none'; }
      if (mode !== 'drag') return false;
      dy = Math.max(0, d); box.style.transform = 'translateY(' + dy + 'px)'; bg.style.opacity = String(Math.max(0, 1 - dy / (box.offsetHeight || 1))); return true;
    }
    function end(t) {
      if (!on) return; on = false; if (mode !== 'drag') return; mode = '';
      if (dy > 6) { var stop = function (e) { e.stopPropagation(); e.preventDefault(); }; s.addEventListener('click', stop, true); setTimeout(function () { s.removeEventListener('click', stop, true); }, 60); } // 끈 뒤 손 뗀 자리의 버튼이 눌리지 않게
      var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (dy > box.offsetHeight * 0.22 || (dy > 40 && dy / Math.max(1, t - t0) > 0.6)) {
        if (still) { s.close(); reset(); return; }
        box.style.transition = 'transform .2s ease-in'; box.style.transform = 'translateY(100%)'; bg.style.transition = 'opacity .2s'; bg.style.opacity = '0';
        setTimeout(function () { s.close(); reset(); }, 200);
      } else { box.style.transition = still ? 'none' : 'transform .2s'; box.style.transform = ''; bg.style.opacity = ''; setTimeout(function () { if (!on) box.style.transition = ''; }, 220); }
    }
    box.addEventListener('touchstart', function (e) { if (e.touches.length === 1) start(e.touches[0].clientY, e.touches[0].clientX, e.timeStamp, e.target); else on = false; }, { passive: true });
    box.addEventListener('touchmove', function (e) { if (e.touches.length === 1 && move(e.touches[0].clientY, e.touches[0].clientX) && e.cancelable) e.preventDefault(); }, { passive: false });
    box.addEventListener('touchend', function (e) { end(e.timeStamp); }); box.addEventListener('touchcancel', function (e) { end(e.timeStamp); });
    box.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && e.button === 0) start(e.clientY, e.clientX, e.timeStamp, e.target); });
    box.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' && move(e.clientY, e.clientX)) { try { box.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ } e.preventDefault(); } });
    box.addEventListener('pointerup', function (e) { if (e.pointerType === 'mouse') end(e.timeStamp); });
    box.addEventListener('pointercancel', function (e) { if (e.pointerType === 'mouse') end(e.timeStamp); });
  }
  function isOpen(s) { return s && !s.hidden; }
  // 창 안의 버튼이 다시 그려져 포커스가 바깥으로 빠져도 Esc 로 맨 위 창이 닫히게
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; var open = Array.prototype.filter.call(document.querySelectorAll('.stk-sheet'), function (x) { return !x.hidden; }); if (open.length) { e.stopPropagation(); open[open.length - 1].close(); } }, true);

  // ---------- 스티커 샵 ----------
  var shop = null, shopFocus = '', expanded = {}, refocus = '';
  function openShop(focusPack, from) {
    if (!shop) shop = sheet('stkShop', '스티커 샵');
    shopFocus = focusPack || ''; drawShop(); shop.open(from);
    loadPlayPrices();
    if (focusPack) setTimeout(function () { var c = shop.querySelector('[data-pack="' + focusPack + '"]'); if (c) c.scrollIntoView({ block: 'nearest' }); }, 40);
  }
  function priceText(p) { return p.price ? (playPrice[p.sku] || won(p.price)) : '무료'; }
  function drawShop() {
    if (!shop) return;
    var box = shop.querySelector('.stk-in'), keep = shop.querySelector('.stk-body'), top = keep ? keep.scrollTop : 0;
    box.innerHTML = '';
    box.appendChild(el('p', 'stk-lead', '기본 스티커는 무료예요. 스티커 팩 같은 꾸미기 아이템은 마음에 들 때만 골라서 사요. 한 번 사면 계속 써요.'));
    if (demo()) box.appendChild(el('p', 'stk-note', '👀 체험판이에요. 모든 팩을 잠금 없이 붙여 볼 수 있어요 · 저장되지 않아요'));
    var body = el('div', 'stk-body'), own = owned();
    PACKS.forEach(function (p) {
      var c = el('section', 'stk-pack' + (canUse(p.id) ? '' : ' locked')); c.dataset.pack = p.id; c.setAttribute('aria-label', p.name + ' 스티커 팩');
      var t = el('div', 't'); t.appendChild(el('b', '', p.name)); t.appendChild(el('span', 'n', p.items.length + '종 · ' + priceText(p))); c.appendChild(t);
      c.appendChild(el('p', 'd', p.desc));
      var pv = el('div', 'stk-prev'), list = expanded[p.id] ? p.items : p.items.slice(0, 6);
      list.forEach(function (it) { var sp = el('span'); sp.appendChild(pic('p:' + p.id + '/' + it[0], 44)); pv.appendChild(sp); });
      c.appendChild(pv);
      var row = el('div', 'stk-row');
      if (p.items.length > 6) { var m = el('button', 'stk-more', expanded[p.id] ? '접기' : p.items.length + '종 전부 보기'); m.type = 'button'; m.setAttribute('aria-expanded', expanded[p.id] ? 'true' : 'false'); m.onclick = function () { expanded[p.id] = !expanded[p.id]; drawShop(); }; row.appendChild(m); }
      else row.appendChild(el('span'));
      if (!p.sku) row.appendChild(el('span', 'stk-badge own', '무료 · 누구나'));
      else if (own[p.id]) row.appendChild(el('span', 'stk-badge own', '✓ 보유 중'));
      else { var b = el('button', 'stk-btn ' + (shopFocus === p.id ? 'apr' : 'pri'), buying ? '결제 창 여는 중…' : '🔒 ' + priceText(p) + ' 구매'); b.type = 'button'; b.disabled = buying; b.setAttribute('aria-label', p.name + ' ' + priceText(p) + ' 구매'); b.onclick = function () { buy(p, b); }; row.appendChild(b); }
      c.appendChild(row); body.appendChild(c);
    });
    box.appendChild(body);
    var foot = el('div', 'stk-foot'), r = el('button', 'stk-btn sec', restoring ? '복원 중…' : '구매 복원'); r.type = 'button'; r.disabled = restoring; r.id = 'stkRestore'; r.onclick = restore; foot.appendChild(r);
    box.appendChild(foot);
    body.scrollTop = top;
    if (shop.contains(document.activeElement) === false && !shop.hidden && refocus) { var rf = shop.querySelector(refocus); if (rf) rf.focus(); }
    refocus = '';
  }

  // Play 밖(일반 브라우저): 미리보기만 + 구매 안내. 결제 흉내 금지
  var playOnly = null;
  function openPlayOnly(pack, from) {
    if (!playOnly) playOnly = sheet('stkPlay', 'Google Play 앱에서 구매할 수 있어요');
    var box = playOnly.querySelector('.stk-in'); box.innerHTML = '';
    box.appendChild(el('p', 'stk-lead', '「' + pack.name + '」 팩(' + won(pack.price) + ')은 Google Play 앱(Android)에서 구매할 수 있어요. 산 팩은 같은 구글 계정으로 로그인하면 웹·다른 기기에서도 그대로 써요.'));
    var ol = el('ol', 'stk-lead'); ol.style.paddingLeft = '18px';
    ['안드로이드 휴대폰에서 Play 스토어의 「가게콕핏」 앱을 설치하거나 열어요', '같은 구글 계정으로 로그인해요', '가게콕핏의 ✦ 스티커 샵(달력·자주 찾는 곳)에서 팩을 골라 구매해요', '다른 기기에서는 「구매 복원」을 누르면 불러와요'].forEach(function (x) { ol.appendChild(el('li', '', x)); });
    box.appendChild(ol);
    var foot = el('div', 'stk-foot');
    if (PLAY_APP_ID) { var a = el('a', 'stk-btn pri', 'Play 스토어에서 열기'); a.href = 'https://play.google.com/store/apps/details?id=' + encodeURIComponent(PLAY_APP_ID); a.target = '_blank'; a.rel = 'noopener'; a.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;text-decoration:none'; foot.appendChild(a); }
    else box.appendChild(el('p', 'stk-note', 'Play 스토어 앱은 출시 준비 중이에요. 출시되면 이 버튼에서 바로 열 수 있어요. 그동안은 미리보기만 할 수 있어요.'));
    var ok = el('button', 'stk-btn sec', '미리보기 계속하기'); ok.type = 'button'; ok.onclick = function () { playOnly.close(); }; foot.appendChild(ok);
    box.appendChild(foot);
    playOnly.open(from);
  }

  // ---------- 스티커 고르기(날짜·항목 공용) ----------
  var picker = null, pickTab = 0, pickCtx = null;
  function tabs() {
    var t = PACKS.map(function (p) { return { premium: true, pack: p, name: p.name, items: p.items.map(function (it) { return 'p:' + p.id + '/' + it[0]; }) }; });
    (window.v52StickerPacks || FREE_PARSED).forEach(function (p) { t.push({ premium: false, pack: null, name: p.name, items: p.items }); });
    return t;
  }
  function openPicker(ctx, from) {
    if (!picker) picker = sheet('stkPick', '스티커 고르기');
    pickCtx = ctx; picker.querySelector('h3').textContent = ctx.title || '스티커 고르기';
    var T = tabs(), at = T.findIndex(function (t) { return t.items.indexOf(ctx.current) >= 0; }); if (at >= 0) pickTab = at; else if (pickTab >= T.length) pickTab = 0;
    drawPicker(); picker.open(from);
  }
  function drawPicker() {
    var T = tabs(), tab = T[pickTab], box = picker.querySelector('.stk-in'), cur = pickCtx.current || '';
    box.innerHTML = '';
    if (demo()) box.appendChild(el('p', 'stk-note', '👀 체험판 · 모든 팩을 붙여 볼 수 있어요 (저장 안 됨)'));
    var tb = el('div', 'stk-tabs'); tb.setAttribute('role', 'tablist');
    T.forEach(function (t, i) { var b = el('button', t.premium ? 'pr' : '', t.name); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', i === pickTab ? 'true' : 'false'); b.onclick = function () { pickTab = i; drawPicker(); var n = picker.querySelector('.stk-tabs [aria-selected="true"]'); if (n) n.focus(); }; tb.appendChild(b); });
    box.appendChild(tb);
    var locked = tab.premium && !canUse(tab.pack.id), grid = el('div', 'stk-grid'); grid.setAttribute('role', 'tabpanel'); grid.setAttribute('aria-label', tab.name);
    tab.items.forEach(function (v) {
      var b = el('button', locked ? 'locked' : ''); b.type = 'button'; b.setAttribute('aria-label', label(v) + (locked ? ' (잠김)' : '')); if (DESC[v]) b.title = label(v) + ' — ' + DESC[v]; b.setAttribute('aria-pressed', v === cur ? 'true' : 'false');
      b.appendChild(pic(v, 44));
      b.onclick = function () { if (locked) { picker.close(); openShop(tab.pack.id); return; } picker.close(); if (v !== cur) pickCtx.onPick(v); };
      grid.appendChild(b);
    });
    box.appendChild(grid);
    if (locked) { var lb = el('div', 'stk-lockbar'); lb.appendChild(el('span', '', '🔒 ' + tab.pack.name + ' · ' + priceText(tab.pack))); var go = el('button', 'stk-btn apr', '샵에서 보기'); go.type = 'button'; go.onclick = function () { picker.close(); openShop(tab.pack.id); }; lb.appendChild(go); box.appendChild(lb); }
    var foot = el('div', 'stk-foot');
    if (cur) { var d = el('button', 'stk-btn sec', '스티커 떼기'); d.type = 'button'; d.onclick = function () { picker.close(); pickCtx.onPick(''); }; foot.appendChild(d); }
    var sh = el('button', 'stk-btn sec', '✦ 스티커 샵'); sh.type = 'button'; sh.onclick = function () { picker.close(); openShop(); }; foot.appendChild(sh);
    box.appendChild(foot);
  }

  // ---------- ① 달력 날짜(기존 저장 그대로 + 토큰) ----------
  function dayRow(dateStr) {
    var box = document.getElementById('dayStickerButtons'); if (!box || !dateStr) return;
    var cur = A.dayGet(dateStr) || ''; box.innerHTML = '';
    if (cur) { var d = el('button', 'stk-del v52del', '지우기'); d.type = 'button'; d.onclick = function () { A.daySet(dateStr, ''); }; box.appendChild(d); }
    var b = el('button', 'stk-open v52open'); b.type = 'button'; b.id = 'v52Open';
    if (cur) b.appendChild(pic(cur, 28)); else { var p = el('span', 'p v52plus', '+'); p.setAttribute('data-i18n-skip', ''); b.appendChild(p); }
    b.appendChild(el('span', '', cur ? '스티커 바꾸기' : '스티커 붙이기'));
    b.onclick = function () { openPicker({ title: '이 날의 스티커', current: cur, onPick: function (v) { A.daySet(dateStr, v); if (demo() && v) toast('체험판 · 붙여 보기만 되고 저장되지 않아요'); } }, b); };
    box.appendChild(b);
  }
  function decorateCalendar(container) {
    if (!container) return;
    container.querySelectorAll('.day-sticker').forEach(function (st) { var v = st.textContent; if (/^p:/.test(v)) { st.textContent = ''; st.appendChild(pic(v, 16)); } });
  }

  // ---------- ② 장부 내역 항목 ----------
  function rowId(btn) {
    var m = /deleteEntry\((.*)\)\s*$/.exec(btn.getAttribute('onclick') || ''); if (!m) return null;
    try { return String(JSON.parse(m[1])); } catch (e) { return null; }
  }
  function findItem(id) { var d = A.items() || []; for (var i = 0; i < d.length; i++) if (d[i] && String(d[i].id) === id) return d[i]; return null; }
  function tagFor(item) {
    var v = item.sticker || '', b = el('button', 'stk-tag ' + (v ? 'has' : 'empty')); b.type = 'button';
    b.setAttribute('aria-label', v ? '스티커 ' + label(v) + ' · 바꾸거나 떼기' : '이 항목에 스티커 붙이기');
    if (v) b.appendChild(pic(v, 24));
    b.onclick = function (e) { e.stopPropagation(); openPicker({ title: '이 내역의 스티커', current: v, onPick: function (nv) { setItemSticker(item, nv); } }, b); };
    return b;
  }
  function decorateRows(container, where) {
    if (!container) return;
    container.querySelectorAll('button[onclick^="deleteEntry("]').forEach(function (del) {
      var id = rowId(del), item = id && findItem(id); if (!item) return;
      var spot = where === 'list' ? (del.closest('tr') && del.closest('tr').querySelector('td.v39i, td:nth-child(3)')) : del.parentNode;
      if (!spot || spot.querySelector('.stk-tag')) return;
      if (where === 'list') spot.insertBefore(tagFor(item), spot.firstChild); else spot.insertBefore(tagFor(item), del);
    });
  }
  async function setItemSticker(item, v) {
    var prev = item.sticker; v = v || '';
    if (!v && !prev) return;
    item.sticker = v; if (A.itemSet) A.itemSet(item, v); refreshAll();
    if (demo()) { if (v) toast('체험판 · 붙여 보기만 되고 저장되지 않아요'); return; }
    var u = user(); if (!u || !fb()) return;
    try { if (A.saveItem) await A.saveItem(item, v); else { var f = F(); await f.setDoc(f.doc(f.db, 'users', u.uid, 'ledger', String(item.id)), { sticker: v }, { merge: true }); } } // 장부 문서에 sticker 한 칸만 merge. 2D 용돈기입장이면 doc 이 pocket_ledger 로 바꿔 준다(v27)
    catch (e) { item.sticker = prev; if (A.itemSet) A.itemSet(item, prev || ''); refreshAll(); console.warn('[스티커] 항목 스티커 저장 실패', e && (e.code || e.message)); toast('스티커를 저장하지 못했어요. 잠시 뒤 다시 해 주세요'); }
  }
  function refreshAll() { try { A.refresh(); } catch (e) {} }

  async function quietRestore() {
    if (demo() || !user()) return;
    var s = await service(); if (!s || typeof s.listPurchases !== 'function') return;
    try { var list = await s.listPurchases(); for (var i = 0; i < (list || []).length; i++) { var p = BY_SKU[list[i].itemId]; if (!p) continue; if (!has(p.id)) await grant(p, { purchaseToken: list[i].purchaseToken, purchaseTime: Date.now(), acknowledged: false, source: 'restore' }); await settle(s, list[i].purchaseToken); } }
    catch (e) { console.warn('[스티커] Play 구매 목록 확인 실패', e && e.message); }
  }

  // ---------- 샵 여는 곳: 전체 메뉴 · 꾸미기 창 · 설정 ----------
  function entryPoints() {
    var grid = document.getElementById('v30Grid');
    if (grid && !document.getElementById('stkMenuBtn')) {
      var b = el('button', 'min-h-[84px] rounded-2xl bg-white border border-slate-200 shadow-sm px-3.5 py-3 text-left flex flex-col justify-center gap-0.5 min-w-0'); b.type = 'button'; b.id = 'stkMenuBtn';
      b.innerHTML = '<span class="sk-ic"><i class="fa-solid fa-store"></i></span><span class="text-sm font-bold text-slate-900 break-keep">스티커 샵</span><span class="text-[11px] text-slate-500 break-keep">꾸미기 아이템 · 선택 구매</span>';
      b.onclick = function () { openShop('', b); }; grid.insertBefore(b, grid.querySelector('[data-v30-go="albamgr"]')); // v62.25: 알바관리 카드가 있으면 그 앞(없으면 맨 끝)
    }
    var deco = document.getElementById('decoModal');
    if (deco && !document.getElementById('stkDecoBtn')) {
      var reset = deco.querySelector('button[onclick="resetDeco()"]');
      if (reset) { var d = el('button', 'w-full py-2.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-800'); d.type = 'button'; d.id = 'stkDecoBtn'; d.textContent = '✦ 스티커 샵 · 프리미엄 스티커 보기'; d.onclick = function () { openShop('', d); }; reset.parentNode.insertBefore(d, reset); }
    }
    var setPane = document.querySelector('#v44Sheet [data-pane="set"] [data-v48-set="deco"]');
    if (setPane && !document.getElementById('stkSetBtn')) { var r = el('button', 'v48row'); r.type = 'button'; r.id = 'stkSetBtn'; r.innerHTML = '<span>✦ 스티커 샵 · 구매 복원</span><i aria-hidden="true">›</i>'; r.onclick = function () { openShop('', r); }; setPane.parentNode.insertBefore(r, setPane.nextSibling); }
  }

  // ---------- 페이지에 붙이기 ----------
  var attached = false;
  function attach(adapter) {
    Object.keys(adapter || {}).forEach(function (k) { if (adapter[k] != null) A[k] = adapter[k]; });
    if (attached) return; attached = true;
    if (!document.getElementById('stkStyle')) document.head.appendChild(css);
    entryPoints(); setTimeout(entryPoints, 1000); setTimeout(entryPoints, 3000);
    window.addEventListener('soloDecoReady', entryPoints); // 꾸미기 창을 나중에 만드는 화면(3D)
  }
  // 로그인 뒤: 가진 팩 불러오기 + (Play 안이면) 구매 목록으로 조용히 맞추기 — 페이지가 장부를 다 불러온 뒤 부른다
  async function afterLogin() { try { await loadCloud(); await quietRestore(); refreshAll(); } catch (e) {} }

  window.soloStickers = { PACKS: PACKS, FREE: FREE_PARSED, freePacks: freePacks, pic: pic, isToken: isToken, label: label, owned: owned, canUse: canUse, openShop: openShop, openPicker: openPicker, restore: restore, buy: buy, service: service,
    attach: attach, afterLogin: afterLogin, dayRow: dayRow, decorateCalendar: decorateCalendar, decorateRows: decorateRows, tagFor: tagFor, setItemSticker: setItemSticker };
})();
