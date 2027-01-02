# 가게콕핏 안드로이드 앱의 홈 화면 팝업 카드 (1.0.5)

피클이 매출·지출을 자동으로 등록하면 홈 화면이나 다른 앱 위에 큰 카드를 띄웁니다. TWA 프로젝트(`com.craftburgers.storecockpit`)에 복사해 넣는 소스이며, 여기서 바로 빌드되지는 않습니다.
문자 도우미(`android/`)와는 다른 앱입니다.

## 넣는 법

1. `app/src/main/java`, `app/src/main/res`를 TWA 프로젝트의 같은 자리에 복사합니다. `Application.java`는 기존 파일을 바꿉니다.
2. `AndroidManifest.native.xml`의 ①은 기존 `<application>` 앞에, ②는 `<application>` 안에 넣습니다. 이 파일 자체는 복사하지 않습니다.
3. `app/build.gradle`의 `dependencies`에 `implementation 'com.google.firebase:firebase-messaging:25.1.3'`을 더합니다. google-services 플러그인과 `google-services.json`은 쓰지 않습니다(`firebase_native.xml`이 대신함).
4. `compileOptions`가 Java 8 이상인지 봅니다(람다를 씁니다).
5. `versionCode 6`, `versionName "1.0.5"`로 올립니다.

`auto_card_bg.jpg`는 `assets/push-auto-card.jpg`의 복사본이고, `tools/build_push_art.py`가 둘을 함께 만듭니다. `ic_launcher`와 `ic_notification_icon`은 TWA 프로젝트에 이미 있는 것을 씁니다.

## 흐름

1. 웹 설정의 [홈 화면 팝업 카드 켜기]가 `users/{uid}/pushLink/{code}`를 적고 `gagecockpit://overlay?uid={uid}&code={code}`를 엽니다. 끄기는 `gagecockpit://overlay?uid={uid}&off=1`입니다.
2. `AutoBridgeActivity`가 권한을 묻고, FCM 토큰을 받아 함수 `registerNativePush`에 맡깁니다. 등록에 성공해야 켜집니다.
3. 피클이 장부에 적으면 함수 `autoLedgerPush`가 FCM data 메시지를 보내고, `AutoPushService`가 카드를 띄웁니다.

## 파일

| 파일 | 하는 일 |
|---|---|
| `AutoBridgeActivity` | 웹의 켜기·끄기가 여는 화면. 권한 안내와 등록·해제 |
| `AutoConfig` | 켬·끔과 연결 번호(SharedPreferences `auto_card_v1`), 주소로 들어온 값의 모양 확인 |
| `AutoNet` | 토큰 등록·해제 요청 |
| `AutoPushService` | FCM을 받아 카드 또는 일반 알림으로. 토큰이 바뀌면 다시 등록 |
| `AutoOverlayActivity` | 팝업 카드 |
| `AutoNotify`, `AutoDismissReceiver` | 알림 채널과 일반 알림, 알림의 [닫기] |
| `Application` | 알림 채널 만들기 |
| `res/values/firebase_native.xml` | Firebase 설정값(공개되는 값) |
| `res/values/auto_styles.xml`, `res/layout/auto_*.xml`, `res/drawable*/auto_*` | 카드와 안내 화면의 모양 |

## 알아 둘 것

- **권한이 없을 때**: 안내 화면에서 [일반 알림으로 받기]를 고르면 카드 대신 알림으로 켜집니다. [나중에]나 뒤로가기는 꺼진 채로 둡니다. 켠 뒤에 권한을 거두어도 알림으로 보냅니다.
- **카드가 막혔을 때**: 시스템이 배경 실행을 막아도 앱에는 오류가 오지 않습니다. 그래서 2초 뒤에 카드가 정말 떴는지 보고, 아니면 알림을 보냅니다.
- 카드는 60초 뒤에 닫히고, 그때는 소리 없는 알림을 남깁니다.
- 잠금 화면 위에도 카드가 떠서 금액이 보입니다. 싫으면 `AutoOverlayActivity`의 `setShowWhenLocked`를 뺍니다.
- FCM은 우선순위 높음(high)으로 보내지만, 강제 종료한 앱이나 제조사 절전 기능에 묶인 앱에는 늦거나 오지 않을 수 있습니다.
- 연결 번호는 180일 뒤에 만료됩니다. 그 뒤에 FCM 토큰이 바뀌면 다시 등록되지 않으므로, 설정에서 한 번 더 켜야 합니다.
- 웹에서 로그아웃해도 이 카드는 꺼지지 않습니다. 끄려면 설정의 [홈 화면 팝업 카드 끄기]를 누릅니다. 같은 기기에서 다른 계정으로 켜면 앞 계정의 등록은 거둡니다.
- 같은 폰에서 웹 알림(「자동 등록 알림 받기」)도 켜 두면 소식이 두 번 옵니다.
- FCM 토큰은 켠 사람의 기기에서만 만듭니다(`firebase_messaging_auto_init_enabled=false`).
- `gagecockpit://overlay`는 다른 앱이나 웹도 열 수 있어, 모양이 맞는 값만 받고 서버가 연결 번호를 확인합니다.
- 분석, 광고, 웹뷰가 없고 토큰과 연결 번호를 로그에 남기지 않습니다.
- 실제 기기에서는 아직 확인하지 않았습니다.
