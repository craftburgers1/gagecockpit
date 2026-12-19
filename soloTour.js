/* soloTour.js — v62.22 첫 방문 코치마크 튜토리얼(2D). 대상 요소를 밝혀(주변 어둡게 + 구멍 + 부드러운 펄스) 화살표와 말풍선으로 단계 안내.
 * - 자동 표시: 실제 로그인 · 체험판 아님 · 로그인 창/다른 창이 떠 있지 않음 · 첫 화면(home)이 그려진 뒤 · 기기당 1회.
 * - 끝까지 보기 또는 「다시 보지 않기」 → localStorage soloTourDoneV1(다시 자동 표시 안 함). 건너뛰기·ESC → 이번만 닫기(이 탭 동안 다시 안 뜸).
 * - 설정(⚙) 「튜토리얼 다시 보기」 → soloTour.start() 로 1단계부터. 화면 글자는 한국어 원문을 soloI18n.t 로 번역(en/ja 사전).
 * - 밝힌 곳을 눌러도 '다음'과 같다(1단계: ＋ 입력하기 창을 열고 그 안의 단계로). 이미지 파일 없이 CSS·SVG 만 쓴다.
 * - v62.22: v62.21 의 ＋ 입력하기(🤖 AI 시키기 = 지침 .txt 공유 / ✍️ 내가 직접 입력하기) · 🔗 앱 URL 복사 · 달력·채널 연결 상태 · 전체 서랍까지 현재 화면 구조에 맞춤 */
(function () {
  'use strict';
  if (window.soloTour) return;
  var KEY = 'soloTourDoneV1', SKIP = 'soloTourSkip';
  function T(s) { try { return window.soloI18n ? window.soloI18n.t(s) : s; } catch (e) { return s; } }
  function st(store, k, v) { try { var s = window[store]; if (v === undefined) return s.getItem(k); s.setItem(k, v); } catch (e) {} return null; }
  function $(s, r) { return (r || document).querySelector(s); }
  function sheetOpen() { var s = $('#v44Sheet'); return !!s && !s.classList.contains('hidden'); }
  function closeSheet() { var b = $('#v44Sheet .v44bd'); if (sheetOpen() && b) b.click(); }
  // v62.22: 지금 화면 구조 그대로 — 계기판 → ＋ 입력하기 → (창 안) 🤖 AI 시키기 · 🔗 앱 URL 복사 · ✍️ 직접 입력 → 전체 메뉴·달력 → 전체 서랍
  var STEPS = [
    { sel: '#v44Dash .v44wide, #v44Dash', title: '계기판', text: '이번 달 매출·이익률·지출을 한눈에 봐요. 바로 아래 「예정 · 월말 예상 · 🧾 어제 매출 확인」까지 모여 있어요' },
    { sel: '#v44Add', title: '＋ 입력하기', text: '매출·지출을 넣는 곳이에요. 눌러서 안을 보여 드릴게요', next: function () { var b = $('#v44Add'); if (!sheetOpen() && b) b.click(); } },
    { sel: '#v6221Ai', title: '🤖 AI 시키기', text: '누르면 AI 지침이 가게콕핏-AI지침.txt 파일로 만들어져 공유하기에 떠요. 안드로이드에서 피클을 고르면 대화창에 파일이 첨부돼요', sheet: true },
    { sel: '#v6222Url', title: '🔗 앱 URL 복사', text: '앱 주소를 복사해 다른 AI 채팅창이나 지인에게 그대로 붙여넣어요', sheet: true },
    { sel: '#v44Manual', title: '✍️ 내가 직접 입력하기', text: '수입/매출·고정비·변동비를 직접 적고 싶을 때 여기로 들어가요', sheet: true },
    { sel: '#v44More', title: '전체 메뉴 · 달력', text: '달력·내역·영수증함·장부가 여기 있어요. 옆으로 밀면 📡 채널 연결 상태(AI가 오늘 어디를 봤는지)까지 이어져요' },
    { sel: '#v44Dash .v59Hdl', title: '▾ 다른 기능', text: '위에서 끌어내리거나 이 버튼을 누르면 어느 화면에서든 모든 기능 서랍이 열려요' }
  ];
  var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var css = document.createElement('style');
  css.textContent =
    '#soloTour{position:fixed;inset:0;z-index:10040;font-family:inherit}' +
    '#soloTour .stb{position:fixed;background:transparent}' + // 구멍 바깥을 누르는 것을 막는 판 4장(어둡게는 고리의 그림자가 한다)
    '#soloTour .str{position:fixed;border-radius:16px;box-shadow:0 0 0 2px rgba(247,243,234,.95),0 0 0 9999px rgba(33,24,18,.58);pointer-events:none;transition:top .25s ease,left .25s ease,width .25s ease,height .25s ease}' +
    '#soloTour .str::after{content:"";position:absolute;inset:-4px;border-radius:20px;border:2px solid rgba(247,243,234,.9);animation:stPulse 1.8s ease-out infinite}' +
    '@keyframes stPulse{0%{transform:scale(1);opacity:.9}70%{transform:scale(1.08);opacity:0}100%{opacity:0}}' +
    '#soloTour .sta{position:fixed;width:28px;height:34px;color:#F7F3EA;pointer-events:none;animation:stBob 1.4s ease-in-out infinite;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}' +
    '#soloTour .sta.up{transform:rotate(180deg)}#soloTour .sta.up{animation-name:stBobUp}' +
    '@keyframes stBob{0%,100%{translate:0 0}50%{translate:0 5px}}@keyframes stBobUp{0%,100%{translate:0 0}50%{translate:0 -5px}}' +
    '#soloTour .stm{position:fixed;box-sizing:border-box;width:min(320px,calc(100vw - 24px));background:#F7F3EA;color:#3B2A20;border:1px solid rgba(59,42,32,.14);border-radius:20px;padding:16px 16px 12px;box-shadow:0 18px 40px rgba(33,24,18,.28),0 2px 6px rgba(33,24,18,.12);transition:top .25s ease,left .25s ease,opacity .2s ease}' +
    '#soloTour .stm::before{content:"";position:absolute;left:var(--tx,50%);width:14px;height:14px;margin-left:-7px;background:#F7F3EA;border:1px solid rgba(59,42,32,.14);transform:rotate(45deg)}' +
    '#soloTour .stm.below::before{top:-8px;border-right:0;border-bottom:0}#soloTour .stm.above::before{bottom:-8px;border-left:0;border-top:0}' +
    '#soloTour .stk{display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:700;letter-spacing:.04em;color:#8A7461;margin-bottom:6px}' +
    '#soloTour .stk button{background:none;border:0;color:#8A7461;font:inherit;font-size:12px;padding:4px 2px;cursor:pointer}' +
    '#soloTour h4{margin:0 0 4px;font-size:15px;font-weight:800;color:#2B1D14;letter-spacing:-.02em}' +
    '#soloTour p{margin:0;font-size:14px;line-height:1.55;word-break:keep-all}' +
    '#soloTour .stf{display:flex;align-items:center;gap:8px;margin-top:12px}' +
    '#soloTour .stf .sp{flex:1}' +
    '#soloTour .stf button{font:inherit;font-size:13px;font-weight:700;border-radius:12px;padding:9px 14px;cursor:pointer;min-height:40px}' +
    '#soloTour .stprev{background:transparent;border:1px solid rgba(59,42,32,.22);color:#3B2A20}' +
    '#soloTour .stnext{background:#3B2A20;border:1px solid #3B2A20;color:#F7F3EA}' +
    '#soloTour .stnever{background:none;border:0;color:#8A7461;text-decoration:underline;text-underline-offset:3px;padding:9px 2px!important;font-weight:600!important}' +
    '#soloTour button:focus-visible{outline:2px solid #B5835A;outline-offset:2px}' +
    '@media (prefers-reduced-motion:reduce){#soloTour *,#soloTour *::after{animation:none!important;transition:none!important}}';
  var root = null, ring, arrow, box, blocks = [], i = 0, steps = [], lastFocus = null, onMove = null, mo = null, raf = 0;

  function visible(el) { if (!el) return false; var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function find(s) { var all = document.querySelectorAll(s.sel); for (var k = 0; k < all.length; k++) if (visible(all[k])) return all[k]; return null; }
  function build() {
    root = document.createElement('div'); root.id = 'soloTour'; root.setAttribute('data-i18n-skip', '');
    for (var k = 0; k < 4; k++) { var b = document.createElement('div'); b.className = 'stb'; root.appendChild(b); blocks.push(b); }
    ring = document.createElement('div'); ring.className = 'str'; ring.addEventListener('click', function () {}); root.appendChild(ring);
    arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); arrow.setAttribute('class', 'sta'); arrow.setAttribute('viewBox', '0 0 28 34'); arrow.setAttribute('aria-hidden', 'true');
    arrow.innerHTML = '<path d="M14 2v24M5 18l9 10 9-10" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>';
    root.appendChild(arrow);
    box = document.createElement('div'); box.className = 'stm'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'soloTourT'); box.setAttribute('aria-describedby', 'soloTourP');
    root.appendChild(box);
    // 구멍(밝힌 곳)을 누르면 '다음'. 구멍 밖(어두운 곳)은 누르지 못하게 판이 막는다
    root.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-st]') : null;
      if (t) { var a = t.getAttribute('data-st'); if (a === 'next') go(1); else if (a === 'prev') go(-1); else if (a === 'skip') close(false); else if (a === 'never') close(true); return; }
      if (e.target === root) go(1); // 판 4장 사이 = 구멍
    });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(false); return; } // ESC = 이번만 닫기
      if (e.key === 'Tab') { var f = box.querySelectorAll('button'); if (!f.length) return; var a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    });
    document.body.appendChild(root);
  }
  function paint() {
    var s = steps[i], last = i === steps.length - 1;
    box.innerHTML = '<div class="stk"><span></span><button type="button" data-st="skip"></button></div><h4 id="soloTourT"></h4><p id="soloTourP"></p>' +
      '<div class="stf">' + (i ? '<button type="button" class="stprev" data-st="prev"></button>' : '') + '<button type="button" class="stnever" data-st="never"></button><span class="sp"></span><button type="button" class="stnext" data-st="next"></button></div>';
    box.querySelector('.stk span').textContent = (i + 1) + ' / ' + steps.length;
    box.querySelector('[data-st="skip"]').textContent = T('건너뛰기');
    box.querySelector('h4').textContent = T(s.title);
    box.querySelector('p').textContent = T(s.text);
    if (i) box.querySelector('.stprev').textContent = T('이전');
    box.querySelector('.stnever').textContent = T('다시 보지 않기');
    box.querySelector('.stnext').textContent = T(last ? '완료' : '다음');
    place(true);
    box.querySelector('.stnext').focus({ preventScroll: true });
  }
  // 좌표 계산: 말풍선은 아래 공간이 모자라면 위로 뒤집고, 화면 양옆 12px 안으로 붙잡는다. 꼬리·화살표는 대상 가운데를 가리킨다
  function place(scroll) {
    if (!root) return;
    var s = steps[i], el = find(s);
    if (!el) { if (s.sheet && !sheetOpen()) { var b = $('#v44Add'); if (b) { b.click(); setTimeout(function () { place(true); }, 420); return; } } close(false); return; }
    var r = el.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight;
    if (scroll && (r.top < 70 || r.bottom > vh - 200)) { el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); setTimeout(function () { place(false); }, reduce ? 30 : 380); }
    var pad = 6, x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad), w = Math.min(vw - 8, r.right + pad) - x, h = Math.min(vh - 8, r.bottom + pad) - y;
    ring.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px';
    var B = [[0, 0, vw, y], [0, y + h, vw, Math.max(0, vh - y - h)], [0, y, x, h], [x + w, y, Math.max(0, vw - x - w), h]];
    blocks.forEach(function (b, k) { b.style.cssText = 'left:' + B[k][0] + 'px;top:' + B[k][1] + 'px;width:' + B[k][2] + 'px;height:' + B[k][3] + 'px'; });
    var bw = box.offsetWidth, bh = box.offsetHeight, gap = 46, below = y + h + gap + bh <= vh - 8 || y - gap - bh < 8;
    var top = below ? Math.min(vh - bh - 8, y + h + gap) : Math.max(8, y - gap - bh);
    var cx = x + w / 2, left = Math.min(vw - bw - 12, Math.max(12, cx - bw / 2));
    box.className = 'stm ' + (below ? 'below' : 'above');
    box.style.top = top + 'px'; box.style.left = left + 'px';
    box.style.setProperty('--tx', Math.min(bw - 22, Math.max(22, cx - left)) + 'px');
    arrow.setAttribute('class', 'sta' + (below ? ' up' : ''));
    arrow.style.left = (cx - 14) + 'px';
    arrow.style.top = (below ? y + h + 6 : y - 40) + 'px';
  }
  function schedule() { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; place(false); }); }
  function go(d) {
    var s = steps[i];
    if (d > 0 && i === steps.length - 1) { close(true); return; } // 끝까지 봤으면 다시 자동 표시 안 함
    if (d > 0 && s.next) s.next();
    i = Math.max(0, Math.min(steps.length - 1, i + d));
    var n = steps[i];
    if (!n.sheet && sheetOpen()) closeSheet();
    if (n.sheet && !sheetOpen()) { var b = $('#v44Add'); if (b) b.click(); }
    setTimeout(paint, (n.sheet || s.sheet) ? 400 : 0); // 아래 창이 열리고 닫히는 효과(0.35초)가 끝난 뒤에 잰다
  }
  function close(never) {
    if (!root) return;
    if (never) st('localStorage', KEY, '1'); else st('sessionStorage', SKIP, '1');
    window.removeEventListener('resize', onMove); window.removeEventListener('scroll', onMove, true);
    if (mo) mo.disconnect();
    if (steps[i] && steps[i].sheet) closeSheet();
    root.remove(); root = null; blocks = [];
    if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }
  function home() { var m = $('main'); return !m || !m.dataset.v30View || m.dataset.v30View === 'home'; }
  function start() {
    if (root) return;
    if (!home()) { var h = $('#v30Bar [data-v30-go="home"]'); if (h) h.click(); setTimeout(start2, 450); return; }
    start2();
  }
  function start2() {
    if (root) return;
    if (!css.parentNode) document.head.appendChild(css);
    if (sheetOpen()) closeSheet();
    steps = STEPS.filter(function (s) { return s.sheet || !!find(s); }); // 용돈기입장처럼 대상이 없는 단계는 뺀다
    if (!steps.length || !find(steps[0])) return;
    i = 0; lastFocus = document.activeElement; build();
    onMove = schedule; window.addEventListener('resize', onMove); window.addEventListener('scroll', onMove, true);
    var m = $('main'); if (m && window.MutationObserver) { mo = new MutationObserver(function () { if (!home()) close(false); else schedule(); }); mo.observe(m, { attributes: true, attributeFilter: ['data-v30-view'] }); }
    paint();
  }
  function blocked() {
    if (!home() || !visible($('#v44Add'))) return true;
    return ['#loginModal', '#wizardModal', '#privacyModal', '#manualModal', '#pickleGuideModal', '#dayDetailModal', '#userInfoModal', '#boardModal'].some(function (s) { var e = $(s); return e && !e.classList.contains('hidden') && visible(e); }) || sheetOpen() || !!$('#v48Splash');
  }
  // 로그인 뒤 첫 화면이 그려지면 한 번(조건이 맞을 때까지 최대 30초 기다림)
  function auto() {
    if (st('localStorage', KEY) === '1' || st('sessionStorage', SKIP) === '1') return;
    var n = 0;
    (function tick() {
      if (root || st('localStorage', KEY) === '1') return;
      var demo = false; try { demo = typeof isDemoMode !== 'undefined' && !!isDemoMode; } catch (e) {} // 2d.html 의 체험판 상태
      var user = window.firebaseAuth && window.firebaseAuth.currentUser;
      if (user && !demo && !blocked()) return start2();
      if (++n < 60) setTimeout(tick, 500);
    })();
  }
  window.soloTour = { start: start, auto: auto, close: close };
})();
