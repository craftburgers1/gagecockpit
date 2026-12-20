/* 가게콕핏 컨시어지 — 글씨체 고르기 (v64.11)
   html[data-typeface] 로 앱 전체 글씨체를 바꾼다(글씨 크기 data-font 와 따로). 모양 · 배율은 css/app.css.
   첫 로딩은 기본(명조 + 프리텐다드)만. 다른 글씨체는 고른 것 하나만 부팅 때, 나머지는 고르기 창을 열 때 불러온다.
   SUIT · 마루 부리 · 카페24 는 app.css 의 @font-face(쓸 때만 받음), 나머지는 구글 글꼴 CSS 를 그때 붙인다. */
(function (GC) {
  'use strict';
  const G = (q) => 'https://fonts.googleapis.com/css2?family=' + q + '&display=swap';
  // [id, 이름, font-family(미리보기), 성격, 구글 글꼴 CSS(없으면 app.css @font-face 또는 이미 로드)]
  const LIST = [
    ['base', '기본 (명조 + 고딕)', "'Noto Serif KR', serif", '종이 장부처럼 차분한 기본 글씨', ''],
    ['pretendard', '프리텐다드', "'Pretendard', sans-serif", '어디에나 어울리는 깔끔한 고딕', ''],
    ['suit', 'SUIT', "'SUIT', sans-serif", '반듯하고 부드러운 모던 고딕', ''],
    ['gowun-dodum', '고운 돋움', "'Gowun Dodum', sans-serif", '동글동글 편안한 고딕', G('Gowun+Dodum')],
    ['gowun-batang', '고운 바탕', "'Gowun Batang', serif", '차분한 감성 명조', G('Gowun+Batang:wght@400;700')],
    ['maru-buri', '마루 부리', "'MaruBuri', serif", '네이버가 다듬은 단정한 명조', ''],
    ['ssurround-air', '카페24 써라운드 에어', "'Cafe24SsurroundAir', sans-serif", '말랑말랑 귀여운 둥근체', ''],
    ['ssurround', '카페24 써라운드', "'Cafe24Ssurround', sans-serif", '굵고 통통한 둥근체', ''],
    ['jua', '주아', "'Jua', sans-serif", '착하고 귀여운 둥근 고딕', G('Jua')],
    ['gaegu', '개구 손글씨', "'Gaegu', cursive", '연필로 쓴 듯 아기자기한 손글씨', G('Gaegu:wght@400;700')],
    ['hi-melody', '하이 멜로디', "'Hi Melody', cursive", '앙증맞은 메모 손글씨', G('Hi+Melody')],
    ['nanum-pen', '나눔손글씨 펜', "'Nanum Pen Script', cursive", '펜으로 또박또박 쓴 손글씨', G('Nanum+Pen+Script')],
    ['yeon-sung', '연성체', "'Yeon Sung', cursive", '동글동글 정겨운 손글씨', G('Yeon+Sung')],
    ['poor-story', '푸어 스토리', "'Poor Story', cursive", '그림책 같은 아기자기한 글씨', G('Poor+Story')],
    ['dongle', '동글', "'Dongle', sans-serif", '동글동글 가벼운 둥근 고딕', G('Dongle:wght@400;700')],
    ['hahmlet', '햄렛', "'Hahmlet', serif", '요즘 감성의 명조', G('Hahmlet:wght@400;600')],
    ['bagel-fat', '베이글 팻 원', "'Bagel Fat One', sans-serif", '통통 튀는 제목 글씨', G('Bagel+Fat+One')],
  ];
  const BY = {}; LIST.forEach((x) => { BY[x[0]] = x; });
  const valid = (id) => (BY[id] ? id : 'base');
  const name = (id) => BY[valid(id)][1];

  function load(id) {
    const x = BY[id]; if (!x || !x[4] || document.querySelector('link[data-tf="' + id + '"]')) return;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = x[4]; l.dataset.tf = id;
    document.head.appendChild(l);
  }
  const loadAll = () => LIST.forEach((x) => load(x[0]));

  function open() {
    const ui = GC.ui, st = GC.store, esc = GC.u.esc;
    loadAll();
    const cur = () => valid(st.S.prefs.typeface);
    const row = (x) => '<button class="tf-row" data-tf-pick="' + x[0] + '" aria-pressed="' + (x[0] === cur()) + '">' +
      '<span class="tf-top"><b>' + esc(x[1]) + '</b>' + ui.ic('check') + '</span>' +
      '<span class="tf-ex" style="font-family:' + esc(x[2]) + '">좋은 하루예요 · 12,500원</span>' +
      '<span class="tf-sub">' + esc(x[3]) + '</span></button>';
    const el = ui.sheet('<p class="muted small tf-lead">고르면 바로 앱 전체에 적용돼요. 여러 개 눌러 보고 마음에 드는 걸로 두세요.</p>' +
      '<div class="tf-list">' + LIST.map(row).join('') + '</div>', { title: '글씨체 고르기' });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-tf-pick]'); if (!b) return;
      st.S.prefs.typeface = b.dataset.tfPick; st.save(); GC.app.applyPrefs();
      el.querySelectorAll('[data-tf-pick]').forEach((r) => r.setAttribute('aria-pressed', String(r === b)));
      document.querySelectorAll('.tf-now b').forEach((n) => { n.textContent = name(b.dataset.tfPick); }); // 설정 화면 글씨체 이름
    });
    return el;
  }

  GC.typeface = { LIST, valid, name, load, loadAll, open };
})(window.GC = window.GC || {});
