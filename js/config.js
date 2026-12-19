/* 가게콕핏 — 연결 설정
   firebase: 원래 가게콕핏(2d.html · 3d.html)과 같은 Firebase 프로젝트. 같은 구글 계정의 장부(users/{uid}/ledger …)를 그대로 함께 써요.
             (웹 설정 값은 공개되는 값이라 저장소에 둬도 돼요. 실제로 막는 건 Firestore 규칙과 승인된 도메인이에요.)
   appUrl:   피클 지시문과 안드로이드 문자 도우미가 여는 정식 주소. android/app/build.gradle 의 APP_URL 과 같아야 해요. */
window.GC_CONFIG = window.GC_CONFIG || {
  firebase: {
    apiKey: 'AIzaSyAemJzk3V5hKH0cb0jP_XxtVRaYOZzL848',
    authDomain: 'alluser-77808.firebaseapp.com',
    projectId: 'alluser-77808',
    storageBucket: 'alluser-77808.firebasestorage.app',
    messagingSenderId: '327718577440',
    appId: '1:327718577440:web:c1b4717066a8434d30a345',
    measurementId: 'G-VT2NKC3ZY2'
  },
  appUrl: 'https://craftburgers1.github.io/gagecockpit/'
};
