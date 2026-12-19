/* soloTheme.js — 가게콕핏 v60: 화면 테마·글꼴 공용 모듈 (2d.html · 3d.html 이 같은 파일을 쓴다)
 * 저장: 이 기기 localStorage soloGagebuTheme / soloGagebuFont (Firebase 쓰기 0). 한쪽에서 바꾸면 다른 쪽도 같은 값.
 * 적용: body[data-theme] (paper 기본 · white · peach · mint · butter) · body[data-font] (cute 기본 · hand · gothic)
 * 글꼴: Jua(둥근 귀여운체) · Gaegu(손글씨체) · Noto Serif KR(페이퍼 제목) — 화면을 막지 않게 늦게 적용
 * 2d.html 의 v18(테마·글꼴)·v57(페이퍼) 규칙과 꾸미기 창을 그대로 옮겨 왔다. 규칙·문구를 고치면 2D·3D 가 같이 바뀐다.
 * 3D 방 테마(solo3d_theme: 파스텔·크리스마스·사이버)는 3D 전용이라 여기와 무관. */
(function () {
  'use strict';
  if (window.soloTheme) return;
  var THEMES = ['white', 'peach', 'mint', 'butter', 'paper'], FONTS = ['gothic', 'hand', 'cute'];
  var TK = 'soloGagebuTheme', FK = 'soloGagebuFont', mem = {};
  function get(k) { try { var v = localStorage.getItem(k); if (v !== null) return v; } catch (e) { /* 사생활 보호 모드 등 */ } return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; }
  function set(k, v) { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) { /* 메모리 값만 사용 */ } }
  function head() { return document.head || document.documentElement; }
  function link(href, rel) { if (document.querySelector('link[href="' + href + '"]')) return; var l = document.createElement('link'); l.rel = rel || 'stylesheet'; l.href = href;
    if (!rel) { l.media = 'print'; l.onload = function () { this.media = 'all'; }; } head().appendChild(l); }
  function style(id, text) { if (document.getElementById(id)) return; var s = document.createElement('style'); s.id = id; s.textContent = text; head().appendChild(s); }

  // ---- 글꼴 (v18 · v57) ----
  link('https://fonts.googleapis.com', 'preconnect');
  link('https://fonts.googleapis.com/css2?family=Gaegu:wght@400;700&family=Jua&display=swap');
  link('https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400;600&display=swap');

  // ---- v18: 테마·폰트 규칙. 기본값(white·gothic)에는 규칙이 없어서 예전 화면 그대로 ----
  style('v18DecoStyle', "        body[data-theme=\"peach\"] { background-color: #fdf2f5; }\n        body[data-theme=\"peach\"] .ios-header { background: rgba(255, 245, 248, 0.92); border-bottom-color: #f9d3de; }\n        body[data-theme=\"peach\"] .ios-card:not(.bg-white):not(.bg-gradient-to-br) { background-color: rgba(255, 249, 251, 0.97); }\n        body[data-theme=\"peach\"] .ios-card:not(.bg-white):not(.bg-gradient-to-br):not(.border-l-4) { border-color: #f9d3de; }\n        body[data-theme=\"peach\"] .ios-card.border-l-4 { border-top-color: #f9d3de; border-right-color: #f9d3de; border-bottom-color: #f9d3de; } /* KPI 왼쪽 4색 보더는 그대로 */\n        body[data-theme=\"peach\"] input, body[data-theme=\"peach\"] select, body[data-theme=\"peach\"] textarea { background-color: #fff6f9 !important; border-color: #f2c4d2 !important; }\n        body[data-theme=\"peach\"] .tab-btn.active { background-color: #db2777; border-color: #db2777; box-shadow: 0 4px 12px rgba(219, 39, 119, 0.22); }\n        body[data-theme=\"peach\"] .sub-tab-btn.active { background-color: #9d174d; }\n        body[data-theme=\"peach\"] #decoRow button:hover { background-color: #fff1f5; }\n\n        body[data-theme=\"mint\"] { background-color: #ecf8f3; }\n        body[data-theme=\"mint\"] .ios-header { background: rgba(243, 252, 248, 0.92); border-bottom-color: #c5ebdb; }\n        body[data-theme=\"mint\"] .ios-card:not(.bg-white):not(.bg-gradient-to-br) { background-color: rgba(247, 253, 250, 0.97); }\n        body[data-theme=\"mint\"] .ios-card:not(.bg-white):not(.bg-gradient-to-br):not(.border-l-4) { border-color: #c5ebdb; }\n        body[data-theme=\"mint\"] .ios-card.border-l-4 { border-top-color: #c5ebdb; border-right-color: #c5ebdb; border-bottom-color: #c5ebdb; } /* KPI 왼쪽 4색 보더는 그대로 */\n        body[data-theme=\"mint\"] input, body[data-theme=\"mint\"] select, body[data-theme=\"mint\"] textarea { background-color: #f3fbf7 !important; border-color: #b9e3d1 !important; }\n        body[data-theme=\"mint\"] .tab-btn.active { background-color: #0f766e; border-color: #0f766e; box-shadow: 0 4px 12px rgba(15, 118, 110, 0.22); }\n        body[data-theme=\"mint\"] .sub-tab-btn.active { background-color: #115e59; }\n        body[data-theme=\"mint\"] #decoRow button:hover { background-color: #effaf5; }\n\n        body[data-theme=\"butter\"] { background-color: #fdf8e7; }\n        body[data-theme=\"butter\"] .ios-header { background: rgba(255, 252, 240, 0.92); border-bottom-color: #f3e3a8; }\n        body[data-theme=\"butter\"] .ios-card:not(.bg-white):not(.bg-gradient-to-br) { background-color: rgba(255, 253, 245, 0.97); }\n        body[data-theme=\"butter\"] .ios-card:not(.bg-white):not(.bg-gradient-to-br):not(.border-l-4) { border-color: #f3e3a8; }\n        body[data-theme=\"butter\"] .ios-card.border-l-4 { border-top-color: #f3e3a8; border-right-color: #f3e3a8; border-bottom-color: #f3e3a8; } /* KPI 왼쪽 4색 보더는 그대로 */\n        body[data-theme=\"butter\"] input, body[data-theme=\"butter\"] select, body[data-theme=\"butter\"] textarea { background-color: #fffbeb !important; border-color: #eedc96 !important; }\n        body[data-theme=\"butter\"] .tab-btn.active { background-color: #a16207; border-color: #a16207; box-shadow: 0 4px 12px rgba(161, 98, 7, 0.22); }\n        body[data-theme=\"butter\"] .sub-tab-btn.active { background-color: #854d0e; }\n        body[data-theme=\"butter\"] #decoRow button:hover { background-color: #fffbeb; }\n\n        body[data-font=\"hand\"] { font-family: 'Gaegu', 'Pretendard', -apple-system, BlinkMacSystemFont, \"SF Pro Display\", sans-serif; }\n        body[data-font=\"cute\"] { font-family: 'Jua', 'Pretendard', -apple-system, BlinkMacSystemFont, \"SF Pro Display\", sans-serif; }\n        body[data-font=\"hand\"] input, body[data-font=\"hand\"] select, body[data-font=\"hand\"] textarea, body[data-font=\"hand\"] button,\n        body[data-font=\"cute\"] input, body[data-font=\"cute\"] select, body[data-font=\"cute\"] textarea, body[data-font=\"cute\"] button { font-family: inherit; }\n        body[data-font=\"hand\"] .font-medium, body[data-font=\"hand\"] .font-semibold { font-weight: 700; } /* 손글씨체는 굵게 써야 숫자가 잘 읽힘 */\n        body[data-font=\"cute\"] .font-semibold, body[data-font=\"cute\"] .font-bold, body[data-font=\"cute\"] .font-extrabold, body[data-font=\"cute\"] .font-black, body[data-font=\"cute\"] b, body[data-font=\"cute\"] strong, body[data-font=\"cute\"] h1, body[data-font=\"cute\"] h2, body[data-font=\"cute\"] h3, body[data-font=\"cute\"] th { font-weight: 400; } /* v59.2: Jua는 한 굵기(이미 굵은 글꼴)뿐 — 가짜 굵게가 글자를 번지고 넓혀 390px에서 숫자·버튼·탭이 넘치지 않게 */\n");
  // ---- v62.3: 아이폰(iOS Safari) 맞춤 — 2D·3D 공용. 폰 폭에서만 글씨·입력칸·버튼을 키운다(PC 화면은 그대로) ----
  var SMALL = ['7px', '8px', '9px', '10px', '10\\.5px', '11px', '11\\.5px', '12px', '12\\.5px'].map(function (s) { return '.text-\\[' + s + '\\]'; }).concat('.text-xs').join(',');
  style('v623Ios', 'html{-webkit-text-size-adjust:100%;text-size-adjust:100%}' +
    'button,a,label,summary,select,[onclick],[role=button]{touch-action:manipulation}' + // 두 번 눌러 확대 대기(300ms) 없이 바로 눌린다
    '@media (max-width:639.98px){' +
    // iOS Safari 는 16px 보다 작은 입력칸을 누르면 화면을 저절로 확대해 화면이 흔들린다
    'html:not(#v623) :is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),select,textarea){font-size:16px!important}' +
    'input[type=date],input[type=number],input[type=text],input[type=email],input[type=search],input[type=url],input[type=tel],input[type=password],select{min-height:44px}' +
    SMALL + '{font-size:13px!important;line-height:1.4}.text-sm{font-size:15px!important}' +
    'button:is(' + SMALL + ',.text-sm){font-size:14px!important}' +
    // 손가락으로 누르는 곳은 44px 이상(3D 화면의 둥근 3D 단추는 제외 — 2D 와 같은 공용 창·달력 안에서만)
    ':is(main,header,.fixed,.solo-tw,#soloCalLayer) button:not(.v623free),:is(main,header,.fixed,.solo-tw,#soloCalLayer) summary{min-height:44px}' +
    '.calendar-grid>div>span:first-child,.calendar-grid>div>div:first-child>span:first-child{font-size:13px!important}.calendar-grid p{font-size:11.5px!important;letter-spacing:-.04em}.calendar-grid span span{font-size:11px!important}' +
    '}');
  // ---- v57: 페이퍼 토큰 + 여는 화면 ----
  style('v57Base', "        :root{--paper:#f4f1ec;--cream:#eae6df;--espresso:#1e1c18;--well:#2c2a25;--brass:#b89a6a;--ink:#1e1c18;--muted:#8a857c;--on-dark:#f4f1ec;--closing:#c9c6bf;--apricot:#e7a17a;--sage:#93a98b;--butter:#f7e9d2;--serif:'Noto Serif KR',Georgia,serif;\n            --rule:#ddd9d1;--rule-dark:#3a3731;--brass-ink:#7d6136;--muted-ink:#6b665d;--card:#fffdf9}\n        /* 여는 화면: 파란 그라데이션 → 종이 바탕 + 에스프레소 워드마크 + 콕냥 */\n        #v48Splash{background:var(--paper)!important}\n        #v48Splash img{display:none!important}\n        #v48Splash .v57kok{width:96px;height:90px;color:var(--ink);animation:v48Pop .6s cubic-bezier(.2,.9,.3,1.2) both}\n        #v48Splash b{font-family:'Jua',var(--serif)!important;font-weight:400!important;color:var(--espresso)!important;letter-spacing:-.02em!important}\n        body[data-font=\"gothic\"] #v48Splash b{font-family:var(--serif)!important}body[data-font=\"hand\"] #v48Splash b{font-family:'Gaegu',var(--serif)!important;font-weight:700!important} /* v59.2: 기본 글꼴(둥근 귀여운체)이면 Jua */\n        #v48Splash span{color:var(--muted-ink)!important}\n        #v48Splash small{color:var(--muted)!important}\n        #v48Splash .v59sub{color:var(--muted)}\n        .v57kok{display:block;color:var(--ink);overflow:visible}\n");
  // ---- v57: 페이퍼 테마 규칙. § = 'body[data-theme="paper"]:not(#v57)' — 뒤에서 덧붙는 화면 규칙보다 항상 먼저 걸리게 우선순위를 올린다 ----
    (function () {
        var KOK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 112"><g fill="none" stroke="#b89a6a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M84 98c14 4 24-4 20-14-2-5-7-6-10-3"/><path d="M42 80c-5 8-6 18 0 24h40c6-6 5-16 0-24"/><path d="M50 104v-6m24 6v-6"/><path d="M33 60c0-17 12-28 29-28s29 11 29 28c0 15-13 24-29 24S33 75 33 60z" fill="#f4f1ec"/><path d="M38 46l-3-18 15 9m35 9l3-18-15 9"/><path d="M34 50c18-7 38-7 56 0"/><circle cx="51" cy="47" r="7.5" fill="#f7e9d2"/><circle cx="73" cy="47" r="7.5" fill="#f7e9d2"/><path d="M58.5 47h7"/><path d="M59 69q3 2.5 6 0"/><path d="M27 64l12 1m-12 5l12-2m58-4l-12 1m12 5l-12-2"/></g><circle cx="53" cy="62" r="2" fill="#b89a6a"/><circle cx="71" cy="62" r="2" fill="#b89a6a"/><path d="M43 82c12 6 26 6 38 0l-1 5c-12 5-24 5-36 0z" fill="#e7a17a"/></svg>';
        var KOKURL = 'url("data:image/svg+xml,' + encodeURIComponent(KOK) + '")';
        var TEX = 'radial-gradient(rgba(30,28,24,.035) .8px,transparent 1px),radial-gradient(rgba(184,154,106,.05) .8px,transparent 1px)';
        var c = [
        // 바탕: 종이 + 아주 옅은 결(이미지 파일 없이 CSS 점무늬)
        '§{background-color:var(--paper)!important;background-image:' + TEX + '!important;background-size:7px 7px,11px 11px!important;background-position:0 0,3px 5px!important;color:var(--ink)}',
        '§ :focus-visible{outline:2px solid var(--brass)!important;outline-offset:2px}',
        // 머리글: 에스프레소 다크
        '§ header.ios-header{background:var(--espresso)!important;border-bottom:1px solid var(--rule-dark)!important;color:var(--on-dark)}',
        '§ header #v48Brand img{display:none}§ header #v48Brand .v57kok{display:block!important;width:34px;height:32px;flex:none;color:var(--brass)}',
        '§ header #v48Brand b{color:var(--on-dark)!important}',
        '§ header #v48Brand .v59sub{color:var(--closing)!important;opacity:.8}',
        '§[data-font="gothic"] header #v48Brand b{font-family:var(--serif)!important;font-weight:400!important;letter-spacing:-.02em!important;font-size:20px!important}',
        '§[data-font="cute"] header #v48Brand b{font-weight:400!important;letter-spacing:-.02em!important;font-size:20px!important}', // v59.2: Jua는 한 굵기뿐 — 가짜 굵게를 빼야 넓어지지 않는다
        '§ header #v48Gear{color:var(--closing)!important}§ header #v48Gear:active{background:var(--well)!important}',
        '§ header #displayStoreName,§ header .text-slate-900,§ header .text-slate-800{color:var(--on-dark)!important}',
        '§ header #displayIndustry,§ header .text-slate-500,§ header .text-slate-400,§ header i{color:var(--closing)!important}',
        '§ header #v25Tier{background:var(--brass)!important;color:var(--espresso)!important;border:0!important}',
        '§ header [data-v31="right"]>*,§ header #v28Chip{background:var(--well)!important;color:var(--on-dark)!important;border:1px solid var(--rule-dark)!important;box-shadow:none!important}',
        '§ header [data-v31="right"] i{color:var(--brass)!important}',
        '§ header .bg-blue-600,§ header #solo3dLink{background:var(--apricot)!important;color:var(--espresso)!important;border:0!important;box-shadow:none!important}',
        '§ header .bg-blue-600 *,§ header #solo3dLink *{color:var(--espresso)!important}',
        // 체험판 띠
        '§ #demoBanner{background:var(--butter)!important;border:0!important;border-bottom:1px solid #eadcc2!important}§ #demoBanner,§ #demoBanner *{color:var(--ink)!important}',
        '§ #demoBanner button{background:var(--card)!important;border:1px solid var(--cream)!important;border-radius:999px!important;color:var(--ink)!important;box-shadow:none!important}',
        '§ #demoBanner #btnDemoLogin{background:var(--espresso)!important;color:var(--on-dark)!important;border-color:var(--espresso)!important}',
        // 카드: 20~24px 라운드 + 1px 크림 테두리 + 부드러운 그림자
        '§ .ios-card,§.sk main>[data-v30-part].ios-card,§.sk main>[data-v30-part] .ios-card{background:var(--card)!important;border:1px solid var(--cream)!important;border-radius:22px!important;box-shadow:0 1px 2px rgba(30,28,24,.04),0 10px 28px -16px rgba(30,28,24,.18)!important}',
        '§.sk main>.ios-card[data-v30-part="always"]{background:transparent!important;border:0!important;box-shadow:none!important}',
        '§ main select,§ main input,§ main textarea,§ [id$="Modal"] input,§ [id$="Modal"] select,§ [id$="Modal"] textarea{background-color:var(--card)!important;border:1px solid var(--rule)!important;color:var(--ink)!important}',
        '§.sk main>.ios-card[data-v30-part="always"] select{border:1px solid var(--cream)!important;border-radius:999px!important;color:var(--ink)!important}',
        '§ input:focus,§ select:focus,§ textarea:focus{border-color:var(--brass)!important;box-shadow:0 0 0 3px rgba(184,154,106,.22)!important}',
        // 계기판(첫 화면 카드): 에스프레소 다크 + 밝은 숫자 + 황동 눈금
        '§ #v44Dash .v44c{position:relative;overflow:hidden;background:radial-gradient(120% 90% at 100% 0,#2f2c27 0,var(--espresso) 60%)!important;color:var(--on-dark)!important;border:1px solid var(--rule-dark)!important;border-radius:24px!important;box-shadow:0 14px 32px -18px rgba(30,28,24,.55)!important}',
        '§ #v44Dash .v44c::after{content:"";position:absolute;left:18px;right:18px;bottom:8px;height:5px;background:repeating-linear-gradient(90deg,var(--brass) 0 1px,transparent 1px 9px);opacity:.45;pointer-events:none}',
        '§ #v44Dash .v44l{color:var(--closing)!important}§ #v44Dash .v44p{background:var(--well)!important;color:var(--brass)!important;border:1px solid var(--rule-dark)}',
        '§ #v44Dash .v44n,§ #v44Dash .v44m{color:var(--on-dark)!important}',
        '§[data-font="gothic"] #v44Dash .v44n,§[data-font="gothic"] #v44Dash .v44m{font-family:var(--serif)!important;font-weight:600!important;letter-spacing:-.03em!important}',
        '§[data-font="cute"] #v44Dash .v44n,§[data-font="cute"] #v44Dash .v44m{font-weight:400!important;letter-spacing:-.03em!important}',
        '§ #v44Dash .v44chip{background:var(--well)!important;color:var(--closing)!important;border:1px solid var(--rule-dark)}§ #v44Dash .v44chip b{color:var(--on-dark)!important}',
        '§ #v44Dash .v44s{color:var(--closing)!important}§ #v44Dash .v44s b{color:var(--on-dark)!important}',
        '§ #v44Dash .v44up{color:#b5cca9!important}§ #v44Dash .v44dn{color:var(--apricot)!important}',
        '§ #v44Dash .v57kok{position:absolute;top:12px;right:14px;width:46px;height:43px;color:var(--brass);opacity:.95;pointer-events:none}',
        '§ #v44Dash #v44Add{background:var(--apricot)!important;color:var(--espresso)!important;border-radius:999px!important;box-shadow:0 10px 22px -10px rgba(231,161,122,.8)!important}',
        '§ #v44Dash #v44More{background:var(--card)!important;color:var(--ink)!important;border:1px solid var(--cream)!important;border-radius:999px!important}',
        '§ #v48Ver{color:var(--muted-ink)!important}',
        // 위쪽 막대·전체 메뉴
        '§ #v30Bar{background:rgba(244,241,236,.94)!important}',
        '§ #v30Bar button{background:var(--espresso)!important;color:var(--on-dark)!important;border-radius:999px!important}',
        '§ #v30BarTitle{color:var(--ink)!important}§[data-font="gothic"] #v30BarTitle{font-family:var(--serif)!important;font-weight:600!important}§[data-font="cute"] #v30BarTitle{font-weight:400!important}',
        '§ #v30Grid{background:var(--card)!important;border:1px solid var(--cream);border-radius:24px!important}',
        '§ #v30Grid .sk-ic{background:var(--butter)!important;color:var(--brass-ink)!important}',
        '§ #v30Grid button+button{border-top:1px solid #f1ede6!important}',
        '§ #v30Quick button:not([data-v30-tab="sales"]),§ #v30Small button{background:var(--card)!important;color:var(--ink)!important;border:1px solid var(--cream)!important;border-radius:999px!important}',
        '§ #v30Quick [data-v30-tab="sales"]{background:var(--espresso)!important;color:var(--on-dark)!important;border-radius:999px!important}',
        '§ #personalSpendLine,§ #personalSpendLine b{color:var(--muted-ink)!important}',
        '§ #profitMargin{color:var(--brass-ink)!important}',
        // 탭·알약 버튼
        '§ .tab-btn{background:var(--cream)!important;color:#4a463f!important;border-radius:999px!important}',
        '§ .tab-btn.active{background:var(--espresso)!important;color:var(--on-dark)!important;box-shadow:0 6px 14px -8px rgba(30,28,24,.6)!important}',
        '§ .sub-tab-btn{border-radius:999px!important}§ .sub-tab-btn.active{background:var(--card)!important;color:var(--ink)!important}',
        // 색 다시 칠하기(파랑 → 에스프레소·황동, 회색 → 따뜻한 회색, 글자 대비 4.5:1 이상)
        '§ .bg-blue-600,§ .bg-indigo-600,§.sk .bg-blue-600{background-color:var(--espresso)!important;color:var(--on-dark)!important}',
        '§ .hover\\:bg-blue-500:hover,§ .hover\\:bg-indigo-500:hover{background-color:var(--well)!important}',
        '§ .text-blue-500,§ .text-blue-600,§ .text-blue-700,§ .text-indigo-600,§.sk .text-blue-600{color:var(--brass-ink)!important}',
        '§ .bg-blue-50,§ .bg-blue-100,§.sk .bg-blue-50{background-color:var(--butter)!important}§ .border-blue-200,§ .border-blue-300{border-color:#e6d3b3!important}',
        '§ .ring-blue-500{--tw-ring-color:var(--brass)!important}',
        '§ .bg-white{background-color:var(--card)!important}§ .bg-slate-50{background-color:#f8f5f0!important}§ .bg-slate-100{background-color:var(--cream)!important}',
        '§ .hover\\:bg-slate-50:hover,§ .hover\\:bg-slate-200:hover{background-color:#efebe4!important}',
        '§ .border-slate-100,§ .border-slate-200,§ .border-slate-300{border-color:var(--cream)!important}',
        '§ .text-slate-400{color:#6f6a62!important}§ .text-slate-500{color:var(--muted-ink)!important}§ .text-slate-600,§ .text-slate-700{color:#4a463f!important}§ .text-slate-800,§ .text-slate-900{color:var(--ink)!important}',
        '§ .text-emerald-600{color:#4f7a48!important}§ .text-rose-500,§ .text-rose-600{color:#bb5634!important}',
        // 창(모달)·시트
        '§ [id$="Modal"].fixed,§ #v44Sheet .v44bd,§ #v52Stk .bg{background-color:rgba(30,28,24,.5)!important}',
        '§ [id$="Modal"]>div,§.sk [id$="Modal"]>div{background:var(--card)!important;border:1px solid var(--cream)!important;border-radius:24px!important;box-shadow:0 24px 60px -20px rgba(30,28,24,.45)!important}',
        '§[data-font="gothic"] [id$="Modal"] h2,§[data-font="gothic"] [id$="Modal"] h3,§[data-font="gothic"] #v44Sheet h3,§[data-font="gothic"] #v52Stk h3{font-family:var(--serif)!important;font-weight:600!important;letter-spacing:-.02em}',
        '§[data-font="cute"] [id$="Modal"] h2,§[data-font="cute"] [id$="Modal"] h3,§[data-font="cute"] #v44Sheet h3,§[data-font="cute"] #v52Stk h3{font-weight:400!important;letter-spacing:-.02em}',
        '§.sk [id$="Modal"] button.bg-white,§.sk [id$="Modal"] button.bg-slate-50,§.sk [id$="Modal"] button.bg-slate-100,§.sk [id$="Modal"] button.bg-amber-50,§.sk [id$="Modal"] button.bg-blue-50{background-color:var(--cream)!important;color:var(--ink)!important;border-radius:999px!important}',
        '§.sk [id$="Modal"] div.border,§.sk [id$="Modal"] label.border,§.sk [id$="Modal"] p.border{background-color:#f8f5f0!important}',
        '§ #v44Sheet .v44sh{background:var(--paper)!important}§ #v44Sheet .v44o,§ #v44Sheet .v48row{background:var(--card)!important;border:1px solid var(--cream)!important;color:var(--ink)!important}',
        '§ #v44Sheet .v48row em{color:var(--brass-ink)!important}§ #v44Sheet #v44Copy{background:var(--espresso)!important;color:var(--on-dark)!important}',
        '§ #v52Stk .box{background:var(--paper)!important}§ #v52Stk .tabs button{background:var(--cream)!important;color:#4a463f!important}§ #v52Stk .tabs button[aria-selected="true"]{background:var(--espresso)!important;color:var(--on-dark)!important}',
        '§ #v52Stk .grid button[aria-pressed="true"]{background:var(--butter)!important;box-shadow:inset 0 0 0 2px var(--brass)!important}',
        '§ .v52open{background:var(--cream)!important;color:var(--ink)!important}§ .v52open .v52plus{background:var(--card)!important;color:var(--brass-ink)!important}',
        // 달력
        '§ .calendar-grid>div[onclick]{border-color:#efeae2!important;border-radius:12px!important}§ .calendar-grid>div.bg-white{background:var(--card)!important;box-shadow:0 1px 0 rgba(30,28,24,.04)!important}',
        '§ .calendar-grid>div[onclick]:hover{background:var(--butter)!important}§ .calendar-grid>div[class*="ring-"]{--tw-ring-color:var(--apricot)!important}',
        // 빈 상태: 콕냥이 조용히
        '§ #history-container>p.text-center:only-child::before,§ #dayDetailList>p.text-center:only-child::before{content:"";display:block;width:64px;height:60px;margin:0 auto 10px;background:' + KOKURL + ' center/contain no-repeat}',
        // 토스트
        '§ #demoToast{background:var(--espresso)!important;color:var(--on-dark)!important;border:1px solid var(--rule-dark);border-radius:999px!important}'
        ].join('\n');
        var s = document.createElement('style'); s.id = 'v57Paper'; s.textContent = c.replace(/§/g, 'body[data-theme="paper"]:not(#v57)'); document.head.appendChild(s);
    })();

  // ---- 적용 ----
  var last = '';
  function apply() {
    var b = document.body; if (!b) return;
    var t = get(TK), f = get(FK);
    b.dataset.theme = THEMES.indexOf(t) >= 0 ? t : 'paper'; // v57: 아직 테마를 고른 적 없으면 페이퍼(고른 테마는 그대로)
    b.dataset.font = FONTS.indexOf(f) >= 0 ? f : 'cute'; // v59.2: 아직 글꼴을 고른 적 없으면 둥근 귀여운체(고른 글꼴은 그대로)
    Array.prototype.forEach.call(document.querySelectorAll('#decoModal [data-theme-pick]'), function (x) {
      var on = x.dataset.themePick === b.dataset.theme;
      x.classList.toggle('ring-2', on); x.classList.toggle('ring-blue-500', on); x.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    Array.prototype.forEach.call(document.querySelectorAll('#decoModal [data-font-pick]'), function (x) {
      var on = x.dataset.fontPick === b.dataset.font;
      x.classList.toggle('ring-2', on); x.classList.toggle('ring-blue-500', on); x.classList.toggle('bg-blue-50', on); x.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var now = b.dataset.theme + '/' + b.dataset.font;
    if (now !== last) { var was = last; last = now; if (was) try { window.dispatchEvent(new CustomEvent('soloThemeChange', { detail: { theme: b.dataset.theme, font: b.dataset.font } })); } catch (e) {} }
  }
  function setTheme(t) { set(TK, THEMES.indexOf(t) >= 0 ? t : 'white'); apply(); }
  function setFont(f) { set(FK, FONTS.indexOf(f) >= 0 ? f : 'cute'); apply(); }
  function reset() { set(TK, 'paper'); /* v57: 기본 = 페이퍼 */ set(FK, 'cute'); /* v59.2: 기본 = 둥근 귀여운체 */ apply(); }
  // 다른 탭·다른 화면(2D↔3D)에서 바꾸면 여기도 바로
  window.addEventListener('storage', function (e) { if (e.key === TK || e.key === FK) apply(); });

  // ---- 🎨 꾸미기 창(2D v18 그대로). 2D 는 원래 자리에 mountDeco() 로 심고, 다른 화면은 처음 열 때 만든다 ----
  var DECO = "    <div id=\"decoModal\" onclick=\"if (event.target === this) closeDecoModal()\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"decoTitle\" class=\"fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 hidden flex items-center justify-center p-4\">\n        <div class=\"ios-card bg-white w-full max-w-sm p-5 space-y-4 shadow-2xl max-h-[85vh] flex flex-col\">\n            <div class=\"flex justify-between items-center border-b border-slate-100 pb-2.5\">\n                <h3 id=\"decoTitle\" class=\"text-sm font-bold text-slate-900\">🎨 꾸미기</h3>\n                <button type=\"button\" onclick=\"closeDecoModal()\" aria-label=\"닫기\" class=\"text-slate-400 hover:text-slate-600\"><i class=\"fa-solid fa-xmark text-lg\"></i></button>\n            </div>\n            <div class=\"overflow-y-auto space-y-4 flex-1 p-0.5\">\n                <div class=\"space-y-2\">\n                    <p class=\"text-[11px] font-bold text-slate-500\">테마 · 누르면 바로 바뀌어요</p>\n                    <div class=\"grid grid-cols-2 gap-2\">\n                        <button type=\"button\" data-theme-pick=\"paper\" onclick=\"setDecoTheme('paper')\" class=\"col-span-2 flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-white text-left min-w-0 transition\"><span class=\"w-7 h-7 rounded-lg flex-shrink-0\" style=\"background:linear-gradient(135deg,#f4f1ec 0 50%,#1e1c18 50% 100%);border:1px solid #b89a6a\"></span><span class=\"min-w-0 text-xs font-bold text-slate-800 leading-tight break-keep\">페이퍼 <span class=\"block text-[10px] font-semibold text-slate-500\">에스프레소·살구 · 기본</span></span></button>\n                        <button type=\"button\" data-theme-pick=\"white\" onclick=\"setDecoTheme('white')\" class=\"flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-white text-left min-w-0 transition\"><span class=\"w-7 h-7 rounded-lg flex-shrink-0\" style=\"background:#f1f5f9;border:1px solid #cbd5e1\"></span><span class=\"min-w-0 text-xs font-bold text-slate-800 leading-tight break-keep\">심플 화이트<span class=\"block text-[10px] font-medium text-slate-500\">예전 기본</span></span></button>\n                        <button type=\"button\" data-theme-pick=\"peach\" onclick=\"setDecoTheme('peach')\" class=\"flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-white text-left min-w-0 transition\"><span class=\"w-7 h-7 rounded-lg flex-shrink-0\" style=\"background:#fdf2f5;border:1px solid #f2c4d2\"></span><span class=\"min-w-0 text-xs font-bold text-slate-800 leading-tight break-keep\">피치 블라썸<span class=\"block text-[10px] font-medium text-slate-500\">파스텔 핑크</span></span></button>\n                        <button type=\"button\" data-theme-pick=\"mint\" onclick=\"setDecoTheme('mint')\" class=\"flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-white text-left min-w-0 transition\"><span class=\"w-7 h-7 rounded-lg flex-shrink-0\" style=\"background:#ecf8f3;border:1px solid #b9e3d1\"></span><span class=\"min-w-0 text-xs font-bold text-slate-800 leading-tight break-keep\">민트 라떼<span class=\"block text-[10px] font-medium text-slate-500\">파스텔 민트</span></span></button>\n                        <button type=\"button\" data-theme-pick=\"butter\" onclick=\"setDecoTheme('butter')\" class=\"flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-white text-left min-w-0 transition\"><span class=\"w-7 h-7 rounded-lg flex-shrink-0\" style=\"background:#fdf8e7;border:1px solid #eedc96\"></span><span class=\"min-w-0 text-xs font-bold text-slate-800 leading-tight break-keep\">버터 크림<span class=\"block text-[10px] font-medium text-slate-500\">파스텔 옐로우</span></span></button>\n                    </div>\n                </div>\n                <div class=\"space-y-2\">\n                    <p class=\"text-[11px] font-bold text-slate-500\">폰트</p>\n                    <div class=\"grid grid-cols-3 gap-2\">\n                        <button type=\"button\" data-font-pick=\"gothic\" onclick=\"setDecoFont('gothic')\" class=\"px-1.5 py-2 rounded-xl border border-slate-200 bg-white text-center min-w-0 transition\"><span class=\"block text-[10px] font-bold text-slate-500 break-keep\">기본 고딕</span><span class=\"block text-sm text-slate-900 truncate\" style=\"font-family:'Pretendard', sans-serif\">가나다 123</span></button>\n                        <button type=\"button\" data-font-pick=\"hand\" onclick=\"setDecoFont('hand')\" class=\"px-1.5 py-2 rounded-xl border border-slate-200 bg-white text-center min-w-0 transition\"><span class=\"block text-[10px] font-bold text-slate-500 break-keep\">손글씨체</span><span class=\"block text-sm text-slate-900 truncate\" style=\"font-family:'Gaegu', 'Pretendard', sans-serif\">가나다 123</span></button>\n                        <button type=\"button\" data-font-pick=\"cute\" onclick=\"setDecoFont('cute')\" class=\"px-1.5 py-2 rounded-xl border border-slate-200 bg-white text-center min-w-0 transition\"><span class=\"block text-[10px] font-bold text-slate-500 break-keep\" style=\"letter-spacing:-.02em\">둥근 귀여운체<span class=\"block text-[8.5px] leading-tight font-semibold text-slate-400\">기본</span></span><span class=\"block text-sm text-slate-900 truncate\" style=\"font-family:'Jua', 'Pretendard', sans-serif\">가나다 123</span></button>\n                    </div>\n                </div>\n            </div>\n            <button type=\"button\" onclick=\"resetDeco()\" class=\"self-center text-[11px] font-bold text-slate-500 underline underline-offset-2\">기본으로 되돌리기</button>\n            <button type=\"button\" onclick=\"closeDecoModal()\" class=\"w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs\">닫기</button>\n        </div>\n    </div>\n";
  // 꾸미기 창·날짜 창처럼 Tailwind 로 그린 공용 창을 담는 곳. 3D 는 이 안에서만 Tailwind 규칙이 걸린다(.solo-tw)
  function twRoot() { var r = document.getElementById('soloTw'); if (!r) { r = document.createElement('div'); r.id = 'soloTw'; r.className = 'solo-tw'; document.body.appendChild(r); } return r; }
  function here(html) { var s = document.currentScript; if (s && s.parentNode) s.insertAdjacentHTML('beforebegin', html); else twRoot().insertAdjacentHTML('beforeend', html); }
  function mountDeco() { if (!document.getElementById('decoModal')) here(DECO); }
  function ensureDeco() { if (!document.getElementById('decoModal')) { twRoot().insertAdjacentHTML('beforeend', DECO); try { window.dispatchEvent(new Event('soloDecoReady')); } catch (e) {} } return document.getElementById('decoModal'); } // soloStickers 가 ✦ 스티커 샵 버튼을 단다
  function openDeco() { var m = ensureDeco(); apply(); m.classList.remove('hidden'); }
  function closeDeco() { var m = document.getElementById('decoModal'); if (m) m.classList.add('hidden'); }
  document.addEventListener('keydown', function (e) { var m = document.getElementById('decoModal'); if (e.key === 'Escape' && m && !m.classList.contains('hidden')) closeDeco(); });

  // ---- 콕냥 그림(<svg><use href="#kok"/></svg> 로 재사용). 2D 는 <body> 바로 뒤에 sprite() 로 심고, 없으면 처음 필요할 때 넣는다 ----
  var KOK_SVG = "<svg width=\"0\" height=\"0\" style=\"position:absolute\" aria-hidden=\"true\">\n  <defs>\n    <symbol id=\"kok\" viewBox=\"0 0 120 112\">\n      <g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n        <path d=\"M84 98c14 4 24-4 20-14-2-5-7-6-10-3\"/>\n        <path d=\"M42 80c-5 8-6 18 0 24h40c6-6 5-16 0-24\"/>\n        <path d=\"M50 104v-6m24 6v-6\"/>\n        <path d=\"M33 60c0-17 12-28 29-28s29 11 29 28c0 15-13 24-29 24S33 75 33 60z\" style=\"fill:var(--kok-face,#f4f1ec)\"/>\n        <path d=\"M38 46l-3-18 15 9m35 9l3-18-15 9\"/>\n        <path d=\"M34 50c18-7 38-7 56 0\"/>\n        <circle cx=\"51\" cy=\"47\" r=\"7.5\" style=\"fill:#f7e9d2\"/>\n        <circle cx=\"73\" cy=\"47\" r=\"7.5\" style=\"fill:#f7e9d2\"/>\n        <path d=\"M58.5 47h7\"/>\n        <path d=\"M59 69q3 2.5 6 0\"/>\n        <path d=\"M27 64l12 1m-12 5l12-2m58-4l-12 1m12 5l-12-2\"/>\n        <path d=\"M43 82c12 6 26 6 38 0\"/>\n        <path d=\"M76 84l10 9 3-11\"/>\n      </g>\n      <circle cx=\"53\" cy=\"62\" r=\"2\" fill=\"currentColor\"/>\n      <circle cx=\"71\" cy=\"62\" r=\"2\" fill=\"currentColor\"/>\n      <path d=\"M43 82c12 6 26 6 38 0l-1 5c-12 5-24 5-36 0z\" fill=\"#e7a17a\" opacity=\".85\"/>\n    </symbol>\n  </defs>\n</svg>";
  function sprite() { if (!document.getElementById('kok')) here(KOK_SVG); }

  // 페이지가 같은 이름의 함수를 따로 두지 않았으면(3D) 꾸미기 창의 onclick 이 이걸 부른다
  [['setDecoTheme', setTheme], ['setDecoFont', setFont], ['resetDeco', reset], ['openDecoModal', openDeco], ['closeDecoModal', closeDeco]].forEach(function (p) { if (typeof window[p[0]] !== 'function') window[p[0]] = p[1]; });

  function ready() { if (!document.getElementById('kok') && document.body) document.body.insertAdjacentHTML('afterbegin', KOK_SVG); apply(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();

  window.soloTheme = { THEMES: THEMES, FONTS: FONTS, get: function () { return { theme: (document.body && document.body.dataset.theme) || 'paper', font: (document.body && document.body.dataset.font) || 'cute' }; },
    apply: apply, setTheme: setTheme, setFont: setFont, reset: reset, openDeco: openDeco, closeDeco: closeDeco, mountDeco: mountDeco, sprite: sprite, twRoot: twRoot, here: here };
})();
