// 가게콕핏(통합판 · https://gagecockpit.com/) 서비스 워커 — 오프라인 앱 셸 캐시.
// v64.54 — 설정 「홈 화면 팝업 카드」 켜기 · 끄기(안드로이드 앱 android-native/ 와 연결) · 셸 파일 목록 변화 없음
// v64.53 — 자동 등록 알림(Web Push): push · notificationclick 처리, 설정 「자동 등록 알림 받기」 · 셸에 js/push.js · assets/push-auto-card.jpg 추가
// v64.52 — 홈(app.html) 달 고르기(남은 돈 · 만 원 팔면 · 경영 진단 · 목표가 고른 달 기준) · 매출 0원 문구 · 셸 파일 목록 변화 없음
// v64.51 — 지출 분석 「품목군별 · 거래처별 · 항목별」 보기(js/items.js 추가) · 재료비를 메모 금액대로 나눔 · ai-agent.txt v64(5-1 지출 정리) · 피클 프롬프트 한 문장 · 셸에 js/items.js 추가
// v64.50 — 맨 위 · 맨 아래 끝에서 더 당기면 늘어났다가 돌아오는 효과(soloStretch.js 새로 씀 · app · 2D · 3D 시트) · 셸 파일 목록 변화 없음
// v64.49 — 달력(app.html) 요약 칸 매출 · 지출 · 남은 돈 → 보고 있는 달 상세(매출 시트 · 지출 분석 · 남은 돈 시트), .sum3 금액 한 줄(칸 폭에 맞춤) · 셸 파일 목록 변화 없음
// v64.48 — 약관 제6조의2 · 처리방침 16번: 익명·가명 통계 활용 조항(문서 버전 2026-12-30 · 영/일 번역) · 셸 파일 목록 변화 없음
// v64.47 — 고정비 항목 추가 · 빼기(지난 장부 채우기 · 가게 준비 · 용돈기입장 준비)와 고정비 관리 [종료](지난 기록 그대로, 앞으로만 멈춤 · 되돌리기) · 셸 파일 목록 변화 없음
// v64.46 — 랜딩 p.free 두 문단 바로잡음(꾸미기 = 스티커 안내 원문 · 3D 일터 = 이용료 안내 새 문구) · 셸 파일 목록 변화 없음
// v64.45 — 「평생 이용」 = 서비스가 정상 운영되는 기간 동안 기간 제한 없이 이용(약관 제12조 · 부칙 2026-12-28 · 결제 고지 · 랜딩 · 내 계급 · 영/일 번역) · 셸 파일 목록 변화 없음
// v64.44 — Google Play 결제 「처리됨」 신호(consume): 평생이용 · 스티커 팩이 몇 분~3일 뒤 자동 취소·환불되던 문제 · 셸 파일 목록 변화 없음
// v64.43 — 피클 프롬프트 · 안내 · AI 지침에 메일 연결(구매 · 결제 · 취소 영수증 메일이 실제로 오는 메일 계정으로) · 셸 파일 목록 변화 없음
// v64.42 — 코드 칸을 「🎟️ 무료이용 코드 넣기」 하나로 통합(처음부터 펼침 · 예시 코드 제거) · 셸 파일 목록 변화 없음
// v64.41 — 코드 연속 오입력 차단: 5회 틀리면 10분, 반복되면 20 · 40 · 60분(무료코드 · 평생코드 칸 · ?code= 자동 적용이 한 횟수) · 셸 파일 목록 변화 없음
// v64.40 — 가게 모드 첫 로그인 7일 무료 · 무료코드 +14일(상시) · ?code=/?promo= 자동 적용 · 평생코드 칸 · 안내 문구 통일 · 셸 파일 목록 변화 없음
// v64.39 — 구글 로그인 버튼(app · 2d · 3d · 초대 카드)에 공식 4색 G 로고(그림은 soloSns.js 한 곳) · 셸 파일 목록 변화 없음
// v64.38 — 「게시판」 이름을 「커뮤니티」로(보이는 글자만) · 홈 인사말 옆 「자영업 커뮤니티」 버튼(가게 모드) · 셸 파일 목록 변화 없음
// v64.37 — 「어제 매출」: 묶음 항목 「배달 매출」은 금액이 있을 때만 · 다른 매출이 있는 날 비어 있는 배달앱은 재촉하지 않음 · 「매출 더 적기」 · 셸 파일 목록 변화 없음
// v64.36 — 카카오 로그인(2d · 3d · app)과 구글 계정에 카카오 연결 · auth-kakao.html · soloSns.js 는 보관하지 않음 · 셸 파일 목록 변화 없음
// v64.35 — 친구 초대 글의 「Android 전용」 · 앱 안 옛 무료 문구 정리, 바뀐 문구의 영어 · 일본어 번역 맞춤 · 셸 파일 목록 변화 없음
// v64.34 — 소개 화면 자주 묻는 것 · 무료 안내 문구를 지금 이용 방식(가게 모드 14일 무료 + 초대 7일 · 9,900원 한 번 평생이용 · 용돈기입장 계속 무료)에 맞춤 · 셸 파일 목록 변화 없음
// v64.33 — 만 원 지폐의 인건비를 근로계약서 기준 월 예상 급여로(이번 달 · 지난달, 중간 입 · 퇴사는 날수만큼) · 급여명세서를 보낸 직원은 그 금액으로 교체 · 3D 직원 화면에서 퇴사자 제외 · 셸 파일 목록 변화 없음
// v64.32 — 새 주소 gagecockpit.com(맨 위 경로 /). 근태앱은 staff.gagecockpit.com · 셸 파일 목록 변화 없음
// v64.31 — 자동 연결 화면의 카드 문자 칸을 한 줄로 접어 둠(들어온 문자가 있을 때만 펼침)
// v64.30 — 소개 첫 화면 버튼 3개를 같은 크기 · 테두리로 맞춤(첫 버튼만 튀던 것)
// v64.29 — 직원관리 앱 출퇴근 기록을 읽어(읽기 전용) 급여 적기 전에도 만 원 지폐에 사람값을 미리 반영
// v64.28 — 만 원 팔면 얼마 남나(지폐 쪼개기 · 한 달치 안 쌓이면 숨김) · 여러 건 말하듯 적기 · 카드 문자 취소/부분취소 · 되돌리기 · 지난주 같은 요일 · 매달 저절로 고정비 · 메뉴 33% 맞는 값 · 셸에 js/slip.js 추가
// v64.27 — 용돈기입장: 기본 지출 항목 8개(아이콘 · 색) · 홈 「이번 달 어디에 얼마나 썼나」 · 인터뷰 끝 「내 비서(피클)한테 연결하기」 · 셸에 용돈기입장 전용 지침 ai-agent-pocket.txt 추가
// v64.26 — 예시·견본·문서에 있던 개인 이름과 지역명을 일반 예시로 교체(개인정보 정리) · 셸 파일 목록 변화 없음
// v64.25 — 소개 화면 히어로에 3D 무대 「콕냥의 마감 청소」(사용 전 ↔ 사용 후) · 셸에 landing/hero3d.js 와 폰용 정지 이미지 2장 추가. three.js(vendor/three-r160.min.js 약 660KB)와 큰 화면용 이미지는 미리 받지 않고 처음 쓸 때만 보관
// v64.24 — 소개 화면(index.html)의 3D 가게·오락실 사진을 새 단장한 가게로 교체
// v64.23 — 3D 가게 새 단장: 실사풍 방·가구·사람(구운 조명), 공간 확대 · 모델은 models/room-*.glb·r-*.glb (만드는 코드 tools/shop3d)
// v64.22 — 2d.html 증분 동기화 누락 수정: 변경 문서 ch 를 rows 에 합침 · 스킴 v2 로 전체 재동기화 · 기기 사본이 뒤처지면 서버 전체 보정
// v64.21 — 효자 메뉴 자동 분석: 경영 진단 아래 2줄 요약 띠 + 자세히 시트(briefing.menuInsights) · ai-agent.txt v63
// v64.20 — 장부 내역: 검색 중에도 「<」「>」·달 고르기가 먹고 검색어 유지 · 「모든 기간 보기」 · 검색창 360px 넘침 고침
// v64.19 — 「어제 매출 비어 있어요」 배너 06:00 이후만 · 부드러운 톤 · 🤖 피클에게 채워달라고 하기 우선
// v64.18 — 한 건 보기 「최저가 비교하기」 3갈래(피클 추천 · 쿠팡 · 네이버 쇼핑) · 「메모」 라벨 한 줄
// v64.17 — 지역(6개 권역) 인터뷰 · 설정 → [판단 기준] 지역 참고 · 사장님 인건비 빼기 전/뺀 뒤 기준 · 홈 「📷 영수증 사진으로 넣기」
// v64.16 — 영수증 사진: 지금 바로 찍기(후면 카메라 capture=environment) / 앨범에서 고르기 두 갈래 · 영수증 붙이기도 같은 선택
// v64.15 보완 — ?mode=pocket 랜딩 분기: index.html 이 용돈기입장 전용 인트로(#pocketIntro)를 보여 줌(셸 index.html 다시 받게)
// v64.15 — 랜딩(index.html) 첫 카드 「이 시대 자영업자가 꼭 알아야 하는 것,」 제목을 크게 · 진하게(굵은 명조 19px)
// v64.14 — 용돈기입장: 호칭(사장님 대신 닉네임 · 회원님) · 첫 인터뷰(호칭 · 한 달 예산 · 매달 나가는 돈) · 홈 「이번 달 용돈 브리핑」과 한 줄 솔루션 · 셸에 js/pocket.js 추가
// v64.14 보완 — ?by=pickle 로 연 용돈기입장(로그인 전 시작 화면 · 견본)도 용돈기입장용 「피클이 읽을 안내」 (VERSION 그대로, 셸 파일만 다시 받게)
// v64.13 — 무료 스티커 팩 「장사 공감」 24종(stickers/premium/feel-*.svg) 추가 · 프리미엄 스티커 64개 캐시
// v64.12 — 홈 경영 진단 · [판단 기준](2025년 외식업체 경영실태조사 17행 · 배달앱 사용료 · 비외식업 참고치) · 피클 브리핑 지침 v61 · 이번 주 달력 맨 위 · 이익률 추정 · 셸에 js/bench.js 추가
// v64.11 — 글씨체 고르기: 설정 「화면 · 글씨」 · 상업용 무료 한글 글씨체 17종(기본 포함) · 고를 때만 불러옴 · 계정에 함께 저장 · 셸에 js/typeface.js 추가
// v64.10 — v64.9 회귀 2곳: 계급 띠 문구 말줄임 대신 줄바꿈(띠 간격 8px) · 지출 분석 막대 비교 문구와 금액 사이 8px · 셸 파일 목록 변화 없음
// v64.9 — Unslop 다듬기(Light slop): 여백 4px 단위 · 흐린 글씨 대비 4.5:1 · 한글 본문 자간 0 · 숫자 자리 맞춤 · 제목 균형 줄바꿈 · 장식 이모지/✦ 정리 · 셸 파일 목록 변화 없음
// v64.8 — 메모 안내 · 예시를 들어온 돈/나간 돈 · 가게/용돈에 맞게 · 인터뷰 「다음」 버튼 글자를 입력마다 다시 계산 · 셸 파일 목록 변화 없음
// v64.7 — 스티커 고르기 · 스티커 샵 창(soloStickers.js)도 손잡이 · 맨 위에서 아래로 끌어 닫기 · 셸 파일 목록 변화 없음
// v64.6 — 모든 시트(ui.sheet) 우측 상단 × 기본 · 자동 내역 시트 줄 점검 · 셸 파일 목록 변화 없음
// v64.5 — 매출 줄 클래스 충돌(.in) 수정 · AI 배지 inline · 홈 「직원관리」 칩 · 시트 아래로 끌어 닫기 · 「다른 일 보기」 × · 기본 테마 밝게 고정 · 셸 파일 목록 변화 없음
// v64.4 — 피클 공유 글 2~3줄로 짧게 · 상세 할 일은 앱 안 「피클이 읽을 안내」(?by=pickle) + ai-agent.txt 링크 · 셸 파일 목록 변화 없음
// v64.3 — 피클 지침 v60: POS 대시보드 우선 · 막히면 단계별 대안 · 여신금융협회 사이트 제외(영업일 주기 추정) · 주문 메일 자동 등록 · 완전 중복 자동 정리 · 추정치 표시 · 일할 이익률 · expectedDeposits 문서 모양 · 셸 파일 목록 변화 없음
// v64.2 — 홈 「내일 예정 입금액」(피클 저장값 · 없으면 장부 매출로 영업일 역산, 추정치 표시) · 이익률 맥락 안내 + 고정비·예정 지출 넣기 · 고정비 일할 반영 예상 이익률 · 9,900원 평생 이용권 고지 · 약관 제12조(2026-12-20) · 셸 파일: js/deposit.js 추가
// v64.1 — 용돈기입장 견본(?mode=pocket) · 새로고침 때 클라우드 읽기 실패를 '장부 없음'으로 오인하지 않게(재시도 · 다시 시도 안내) · Play 안내 문구 · 셸 파일 목록 변화 없음
// v64.0 — 계급 띠(홈 맨 위)·「내 계급」 화면·초대 조용한 실패 막기·구매 복원·연결 점검 · 홈(이번 주 띠·타일·자주 찾는 곳) · 새 달력 스티커(2D 와 같은 칸) · 셸 파일: js/kok.js, js/rank.js 추가
// v63.1 — 📸 영수증 사진: 고르면 금액 인터뷰 대신 사진 + 피클 지시문을 공유 시트로 바로 피클에게(실패하면 다시 보내기 시트) · 셸 파일 목록 변화 없음
// v63.0 — 통합: 소개(index.html) = 원래 가게콕핏 · 안쪽(app.html) = 컨시어지 · 예전 화면(2d.html)·3D(3d.html)는 더보기 안쪽.
//   캐시 이름 앞머리를 'gcpit-' 로 바꿨다: 옛 주소(craftburgers1.github.io)에서 같은 출처였던 원래 앱(/BUSINESS/, 'gagecockpit-')과 서로 캐시를 지우지 않게.
// 아래는 원래 가게콕핏 서비스 워커의 설명 그대로:
// v62.35 — 🏷️ 머리글 이용권 배지(planBadge) · 💳 Play 결제가 실제로 열리는 앱(v3 내부 테스트)에서는 잠금이 꺼져 있어도 9,900원 버튼 · 셸 파일 목록 변화 없음
// v62.34 — 📤 원탭 친구 초대(공유 시트·링크만으로 둘 다 7일 · 환영 카드) · 💳 Google Play 결제(cockpit_lifetime_9900, TWA 안에서만) · 셸 파일 목록 변화 없음
// 가게콕핏 가계부 서비스 워커 (v59.5) — 오프라인 앱 셸 캐시.
// · 이 사이트의 화면·코드·아이콘(같은 출처 GET): 캐시에 있으면 바로 보여 주고, 뒤에서 서버에 "바뀌었나요?"를 물어 캐시를 새로 채운다(다음에 열 때 최신).
// · 화면 라이브러리(CDN의 버전 고정 파일)도 같은 방식 — 없으면 오프라인에서 화면이 안 그려진다.
// · Firestore·로그인·구글 API·광고 등 그 밖의 요청은 손대지 않는다(항상 네트워크, 절대 캐시 안 함).
// 배포할 때 VERSION 을 올리면 새 워커가 셸을 다시 받고 옛 캐시는 지운다.
const VERSION = 'v64.54';
const SHELL = 'gcpit-shell-' + VERSION, LIB = 'gcpit-lib-' + VERSION;
const PRECACHE = ['./', 'index.html', 'app.html', '2d.html', '3d.html', 'privacy.html', 'account-delete.html', 'manifest.webmanifest',
  'css/app.css', 'js/config.js', 'js/holidays.js', 'js/search.js', 'js/util.js', 'js/items.js', 'js/store.js', 'js/ui.js', 'js/cloud.js', 'js/flows.js', 'js/quick.js',
  'js/backfill.js', 'js/push.js', 'js/screens.js', 'js/tools.js', 'js/sms.js', 'js/auto.js', 'js/extras.js', 'js/bridge.js', 'js/kok.js', 'js/rank.js', 'js/deposit.js', 'js/bench.js', 'js/pocket.js', 'js/staff.js', 'js/slip.js', 'js/typeface.js', 'js/app.js',
  'soloAuth.js', 'soloBoard.js', 'soloBook.js', 'soloHolidays.js', 'soloI18n.js', 'soloI18n.en.js', 'soloI18n.ja.js',
  'soloInstall.js', 'soloLegal.js', 'soloTour.js', 'soloPickle.js', 'soloStretch.js', 'soloStickers.js', 'soloTheme.js', 'soloCal.js', 'soloSearch.js', 'soloChannel.js', 'soloInvite.js', 'ai-agent.txt', 'ai-agent-pocket.txt',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-192.png', 'icons/icon-maskable-512.png',
  'landing/hero3d.js', 'landing/hero-before.webp', 'landing/hero-after.webp', 'icons/kok-icon.svg',
  'icons/favicon-32.png', 'icons/apple-touch-icon-180.png', 'icons/mark-64.png', 'assets/push-auto-card.jpg'].concat(
  // 프리미엄 스티커(직접 그린 SVG, 64개 · 모두 3KB 이하) — 오프라인에서도 붙인 스티커가 보이게
  ['cafe-cake', 'cafe-cherry', 'cafe-cookie', 'cafe-croissant', 'cafe-donut', 'cafe-flower', 'cafe-icecream', 'cafe-latte', 'cafe-macaron', 'cafe-pudding', 'cafe-strawberry', 'cafe-teapot', 'feel-boiling', 'feel-clean', 'feel-closed', 'feel-coffee', 'feel-delivery', 'feel-feast', 'feel-firepos', 'feel-goal', 'feel-group', 'feel-melting', 'feel-moneypile', 'feel-punk', 'feel-quiet', 'feel-rain', 'feel-regular', 'feel-rest', 'feel-runaway', 'feel-savior', 'feel-soldout', 'feel-solo', 'feel-stars', 'feel-superman', 'feel-tax', 'feel-zombie', 'free-checkribbon', 'free-coffee', 'free-heart', 'free-sprout', 'gold-best', 'gold-coin', 'gold-crown', 'gold-gem', 'gold-laurel', 'gold-medal', 'gold-off', 'gold-open', 'gold-ribbon', 'gold-seal', 'gold-soldout', 'gold-wax', 'koknyang-coffee', 'koknyang-compass', 'koknyang-gauge', 'koknyang-love', 'koknyang-pilot', 'koknyang-plane', 'koknyang-sleepy', 'koknyang-smile', 'koknyang-star', 'koknyang-wings', 'koknyang-wink', 'koknyang-wow'].map((n) => 'stickers/premium/' + n + '.svg'));
const LIBS = ['https://cdn.tailwindcss.com', 'https://cdn.jsdelivr.net/', 'https://cdnjs.cloudflare.com/', 'https://unpkg.com/three@',
  'https://unpkg.com/xlsx@', 'https://cdn.sheetjs.com/', 'https://www.gstatic.com/firebasejs/', 'https://fonts.gstatic.com/'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  // 하나가 실패해도 설치는 계속(그 파일은 처음 열 때 채워진다)
  event.waitUntil(caches.open(SHELL).then((c) => Promise.all(PRECACHE.map((u) =>
    fetch(u, { cache: 'reload' }).then((r) => (r.ok && !r.redirected ? c.put(u, r) : null)).catch(() => null)))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('gcpit-') && k !== SHELL && k !== LIB).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  let url; try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin === self.location.origin) {
    if (/\/(sw\.js|auth-kakao\.html|soloSns\.js)$/.test(url.pathname)) return; // 로그인 마무리 화면은 늘 최신으로
    // ?by=pickle·?mode=pro·?v=53 같은 꼬리표는 같은 파일이라 꼬리표 없는 주소로 보관
    const key = url.origin + url.pathname;
    const net = () => fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
      .then((res) => (res.redirected ? fetch(req) : res)); // 옮겨진 응답은 페이지 이동에 못 써서 원래 방식으로(보관 안 함)
    event.respondWith(swr(event, SHELL, key, net, (res) => res.ok && !res.redirected && res.type === 'basic'));
    return;
  }
  if (LIBS.some((p) => req.url.startsWith(p))) {
    event.respondWith(swr(event, LIB, req, () => fetch(req), (res) => res.ok || res.type === 'opaque'));
  }
  // 그 밖(Firestore·googleapis·accounts.google.com·광고 등): respondWith 하지 않음 = 네트워크 그대로
});

// ── 자동 등록 알림 (보내는 쪽: functions/push.js) ──
const HOME = 'https://gagecockpit.com/';
self.addEventListener('push', (event) => {
  let d = null; try { d = event.data.json(); } catch (e) { /* 데이터가 없거나 깨짐 → 기본 문구 */ }
  d = d && typeof d === 'object' ? d : {};
  const o = { body: d.body || '자동으로 등록된 내역이 있어요', icon: d.icon || '/icons/icon-192.png', badge: d.badge || '/icons/favicon-32.png', tag: d.tag || 'auto-ledger', renotify: d.renotify !== false,
    vibrate: d.vibrate || [200, 100, 200], actions: d.actions || [{ action: 'open', title: '장부 확인하기' }, { action: 'close', title: '닫기' }], data: { url: (d.data && d.data.url) || HOME } };
  if (d.image) o.image = d.image;
  event.waitUntil(self.registration.showNotification(d.title || '하루를 돌아볼 시간이에요', o));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'close') return;
  const url = (event.notification.data && event.notification.data.url) || HOME;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const w = list.find((c) => new URL(c.url).origin === self.location.origin);
    return w ? w.focus() : self.clients.openWindow(url);
  }));
});

// 캐시 먼저 + 뒤에서 새로 고침. 캐시에 없으면 네트워크를 기다린다.
function swr(event, name, key, net, keep) {
  return caches.open(name).then((c) => c.match(key).then((hit) => {
    const fresh = net().then((res) => { if (keep(res)) return c.put(key, res.clone()).then(() => res, () => res); return res; });
    if (hit) { event.waitUntil(fresh.catch(() => null)); return hit; }
    return fresh;
  }));
}
