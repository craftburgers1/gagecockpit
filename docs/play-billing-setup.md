# 가게콕핏 스티커 팩 · Google Play 결제 준비 (v58)

기본 가계부·AI 자동 기입은 무료예요. 스티커 팩 같은 꾸미기 아이템만 **선택 구매**예요.
결제는 안드로이드 앱(TWA)의 Google Play 결제로만 받아요. 일반 브라우저에서는 미리보기와 "Google Play 앱에서 구매할 수 있어요" 안내만 나오고, 결제를 흉내 내지 않아요.

코드는 `soloStickers.js` 한 파일, 그림은 `stickers/premium/*.svg`(직접 그린 벡터 40개, `tools/make_premium_stickers.py`로 다시 만들 수 있음)예요.

## 1. 상품(SKU) 표 — Play Console 에 사장님이 직접 입력

| 상품 ID(SKU) | 이름 | 가격(제안) | 설명 | 종류 |
|---|---|---|---|---|
| `sticker_pack_koknyang` | 콕냥 파일럿 스티커 | 1,900원 | 고글 쓴 콕냥 표정 6종 + 나침반·비행기·별·커피·계기판·날개 (12종) | 일회성 상품(소비 안 됨) |
| `sticker_pack_cafe` | 파스텔 카페·디저트 스티커 | 2,900원 | 라떼아트·크루아상·케이크·마카롱·체리·꽃 등 12종 | 일회성 상품(소비 안 됨) |
| `sticker_pack_gold` | 골드 스탬프 스티커 | 3,900원 | 황동 인장·SOLD OUT/OPEN/OFF 스탬프·리본·왕관·왁스 씰 등 12종 | 일회성 상품(소비 안 됨) |
| (없음) | 새 스타일 맛보기 | 무료 | 새싹·하트·커피잔·체크 리본 4종 | 앱에 기본 포함 |

- 상품 ID는 코드와 **글자 하나까지 같아야** 해요(`soloStickers.js` 의 `PACKS`).
- 앱 안에서는 Play 안이면 Play 가 알려 주는 가격(getDetails)을 보여 주고, 웹에서는 위 제안 가격을 보여 줘요.
- 예전 무료 스티커 144개(v52 · Fluent 이모지 8팩)는 그대로 무료예요.

## 2. Play Console 등록 순서

1. **판매자 계정(결제 프로필)** 만들기: Play Console → 설정 → 결제 프로필. 사업자 정보·정산 계좌 입력.
2. **통신판매업 신고**: 유료 판매 전 필요(이용약관 제12조에 적어 둔 내용). 신고번호를 앱 안 사업자 정보에 넣어야 해요.
3. 앱 만들기(이미 있으면 생략) → **TWA 앱 번들(.aab)** 을 내부 테스트 트랙에 한 번 올리기. (인앱 상품은 결제 권한이 있는 빌드가 한 번 올라가야 만들 수 있어요.)
4. 수익 창출 → 제품 → **인앱 상품** → 위 표의 3개를 같은 ID로 만들고 "활성"으로.
5. 앱 콘텐츠 → 데이터 보안 양식에 "구매 기록(상품 ID·구매 시각·구매 토큰)"을 추가.
6. 출시되면 `soloStickers.js` 의 `PLAY_APP_ID` 에 패키지 이름을 넣기 → 웹의 "Play 스토어에서 열기" 버튼이 켜져요.

## 3. TWA(bubblewrap) 설정과 assetlinks

```bash
npm i -g @bubblewrap/cli
bubblewrap init --manifest https://gagecockpit.com/manifest.webmanifest
```

`twa-manifest.json` 에 Play 결제를 켜요.

```json
"features": { "playBilling": { "enabled": true } }
```

그다음 `bubblewrap update` → `bubblewrap build` → 새 .aab 를 업로드해요.

**Digital Asset Links(assetlinks.json)**: TWA 가 주소창 없이 열리려면 사이트 쪽에 `/.well-known/assetlinks.json` 이 있어야 해요.
새 주소에는 이 저장소의 `.well-known/assetlinks.json` 이 `https://gagecockpit.com/.well-known/assetlinks.json` 으로, 근태앱은 craftburger 저장소의 같은 파일이 `https://staff.gagecockpit.com/` 쪽으로 나가요(`.nojekyll` 이 있어야 올라가요).
새 .aab 는 `twa-manifest.json` 에서 `host: gagecockpit.com`, `startUrl: /`, `webManifestUrl`·`iconUrl`·`fullScopeUrl` 을 새 주소로 바꾸고, `additionalTrustedOrigins: ["staff.gagecockpit.com"]` 을 넣고, `appVersionCode` 를 올려서 만들어요. 패키지 이름과 서명 키는 그대로 써요.
옛 .aab 를 쓰는 사람을 위해 `craftburgers1.github.io/.well-known/assetlinks.json` 도 지우지 않아요.
내용은 `bubblewrap fingerprint generateAssetLinks` 로 만들고, Play 앱 서명 키의 SHA-256(Play Console → 앱 무결성)을 꼭 넣어요.

## 4. Digital Goods API 요구 조건

- **TWA 안 + Play 결제**에서만 동작해요. 일반 크롬·사파리·홈 화면 PWA 에서는 `window.getDigitalGoodsService` 가 없어서 앱이 자동으로 "Play 앱에서 구매" 안내로 바뀌어요.
- 안드로이드 크롬 101 이상, HTTPS, Play 스토어에서 설치한 앱(테스트 때는 아래 플래그).
- 흐름(코드 그대로): `getDigitalGoodsService('https://play.google.com/billing')` → `getDetails([sku])` → `PaymentRequest`(`supportedMethods: 'https://play.google.com/billing'`, `data: { sku }`, total 은 KRW·제안 가격) → `response.details.purchaseToken` → `response.complete('success')` → `users/{uid}` 의 `unlockedPacks` + `users/{uid}/sticker_purchases/{tokenHash}` 기록.
- 구매 복원: Play 안이면 `listPurchases()`, 웹이면 Firestore 의 `unlockedPacks` 를 다시 읽어요. 로그인할 때도 조용히 한 번 맞춰요.

## 5. ⚠️ 다음 단계: 서버 검증 + 구매 승인(acknowledge) — Cloud Function 필요

지금은 백엔드가 없어서 **구매 토큰을 기록만 하고 `verified: false`** 로 둬요. 검증된 구매처럼 다루지 않아요.

- **구매 승인(acknowledge)이 3일 안에 없으면 Google Play 가 자동 환불하고 구매를 취소해요.**
  옛 Digital Goods API(v1)에는 앱에서 부르는 `acknowledge()` 가 있었고, 코드는 그게 있으면 부르도록 해 두었어요. 하지만 지금 크롬(v2)에는 없어서, **실제 판매 전에 서버 승인이 꼭 있어야 해요.**
- 할 일(Firebase Cloud Functions, 같은 프로젝트 alluser-77808):
  1. `users/{uid}/sticker_purchases/{tokenHash}` 가 생기면 실행되는 함수.
  2. Google Play Developer API `purchases.products.get(packageName, productId, purchaseToken)` 로 상태 확인(서비스 계정 권한 필요).
  3. 정상이면 `purchases.products.acknowledge` 호출 → 문서에 `verified: true`, `acknowledged: true` 기록 → `users/{uid}.unlockedPacks` 에 추가.
  4. 환불·취소(Real-time developer notifications 또는 Voided Purchases API)면 `unlockedPacks` 에서 빼기.
- 서버 검증이 생기면 Firestore 규칙에서 **앱이 `unlockedPacks` 를 직접 쓰지 못하게** 막아요(지금은 앱이 써야 해서 열려 있고, 그래서 마음먹으면 스스로 팩을 열 수 있어요).

## 6. Firestore 규칙 — 게시가 필요한지 확인

앱이 새로 쓰는 곳은 세 군데예요.

| 경로 | 무엇 | 지금 규칙으로 되는지 |
|---|---|---|
| `users/{uid}/ledger/{id}`, `pocket_ledger/{id}` 의 `sticker` 필드 | 내역 항목 스티커(merge) | 영수증 연결과 같은 방식이라 **그대로 됨** |
| `users/{uid}` 문서의 `unlockedPacks` | 가진 팩 | 규칙이 `match /users/{uid}/{document=**}`(rules_version 2)이면 됨. **`users/{uid}` 문서 자체를 허용하지 않는 규칙이면 게시 필요** |
| `users/{uid}/sticker_purchases/{tokenHash}` | 구매 기록 | 위 와일드카드 규칙이면 됨 |

저장소에는 사용자 장부 규칙 원문이 없어서 확인하지 못했어요. Firebase 콘솔 → Firestore → 규칙에서 `match /users/{userId}/{document=**}` 가 있는지 봐 주세요. 없다면 아래 블록을 `match /databases/{database}/documents { ... }` 안에 추가하고 [게시]를 눌러요.
규칙이 막혀도 앱은 멈추지 않아요(이 기기에는 팩이 열리고, 콘솔에 경고만 남아요).

```
    // 가게콕핏 v58 스티커 팩 — 본인 문서·구매 기록만
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      match /sticker_purchases/{purchaseId} {
        allow read, create: if request.auth != null && request.auth.uid == userId
          && request.resource.data.verified == false;   // 앱은 검증된 척 못 하게
        allow update, delete: if false;                  // 바꾸는 건 서버(관리자 권한)만
      }
    }
```

## 7. 테스트 방법

1. Play Console → 설정 → **라이선스 테스트** 에 테스트할 구글 계정 추가(실제 청구 없이 "테스트 카드"로 결제).
2. 테스트 → **내부 테스트** 트랙에 .aab 올리고 같은 계정을 테스터로 추가 → 참여 링크로 설치.
3. 앱에서 로그인 → 전체 메뉴 → 스티커 샵 → 팩 구매 → "팩이 열렸어요" 확인 → Firestore 에 `sticker_purchases` 문서(`verified:false`)와 `unlockedPacks` 확인.
4. 앱 삭제·재설치 후 **구매 복원** → 팩이 돌아오는지 확인. 웹(PC)에서 같은 계정으로 로그인 → 구매 복원 → 팩이 보이는지 확인.
5. 취소(결제 창 닫기) → "구매를 취소했어요" 안내, 팩 그대로 잠김 확인.
6. Play 스토어 설치 전 개발 기기 테스트: 안드로이드 9 이상, 크롬 `chrome://flags/#enable-debug-for-store-billing` 켜기, HTTPS.
7. ⚠️ 서버 승인이 없는 동안에는 테스트 구매도 3일 뒤 자동 환불돼요(정상).

## 8. 남은 일 요약

- [ ] Play Console: 결제 프로필, 통신판매업 신고, 인앱 상품 3개 등록
- [ ] TWA: bubblewrap `playBilling` 켜고 빌드, 새 주소(gagecockpit.com)로 다시 만든 .aab 올리기
- [ ] `PLAY_APP_ID` 채우기
- [ ] Cloud Function: 서버 검증 + acknowledge(3일 안) + 환불 반영
- [ ] Firestore 규칙 확인(위 6번), 서버 생기면 `unlockedPacks` 쓰기 잠그기
