# gagecockpit
가게콕핏 — 오리지널 인트로·콕냥 + 새 컨시어지 화면 통합

주소: https://gagecockpit.com/ (`CNAME`. 옛 주소 craftburgers1.github.io/gagecockpit/ 는 GitHub 가 새 주소로 넘김) · 직원 근태앱: https://staff.gagecockpit.com/

`.well-known/assetlinks.json` 은 Play 앱(`com.craftburgers.storecockpit`)이 주소창 없이 열리게 하는 파일, `.nojekyll` 은 GitHub Pages 가 그 폴더를 빼지 않게 하는 파일이에요. 둘 다 지우지 마세요.

| 파일 | 하는 일 |
|---|---|
| `index.html` | 첫 화면(콕냥 인트로, PRO / 무료 용돈기입장 고르기). `?by=`·`#key=val` 이 있으면 바로 `app.html` 로 넘김, `?ref=KOK-…`(친구 초대)·`?code=`/`?promo=`(무료코드)는 저장했다가 로그인 뒤 자동 적용 |
| `landing/` | 소개 화면 그림. `hero3d.js` 는 히어로 3D 무대(three.js 는 `vendor/three-r160.min.js`), `hero-*.webp` 는 3D 를 못 띄울 때의 정지 이미지(`node tools/hero-poster.js` 로 다시 찍음) |
| `app.html` + `js/` + `css/` | 로그인 뒤 컨시어지 화면(인사 → 이번 달 남은 돈 → 먼저 챙길 일 → 큰 버튼 → 한 질문씩 묻기). 인트로를 거치지 않고 들어오면 `index.html` 로 돌려보냄 |
| `js/bridge.js` | 컨시어지 ↔ 기존 기능 연결(초대·플랜 배지, 게시판, 3D 가게, 예전 화면 딥링크, 홈 화면 추가, 약관) |
| `2d.html` | 예전 가계부 화면. 꾸미기·스티커 상점·구글 시트·설정은 여기서 열림(`2d.html?start=1&open=deco|shop|sheet|set`). `?by=pickle` 피클 입력도 그대로 |
| `3d.html` + `models/` | 3D 가게(방은 빛까지 구운 모델, `room-*` · 소품과 사람 `r-*`) |
| `tools/shop3d/` | 3D 가게 모델을 만드는 Blender 코드. `room.py`(방) · `things.py`(소품) · `people.py`(사람, MakeHuman CC0 기본 자산 사용) → `pack.sh` |
| `solo*.js` | 기존 모듈(로그인, 초대·멤버십, 게시판, 다국어, 피클 등) |
| `sw.js` | 오프라인 캐시(`gcpit-` 접두사) |

데이터 경로는 예전과 같음: `users/{uid}/ledger`, `ledger_deleted`, `settings/config`, `pocket_ledger`. 컨시어지 전용 설정은 `settings/concierge`(용돈기입장은 `settings/concierge_pocket`).

점검: `node tools/hero-check.js`, `node tools/entry-check.js`, `node tools/invite-check.js`, `node tools/channel-check.js`, `node tools/app-check.js` (Playwright 필요).
