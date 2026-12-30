/* soloStretch.js (v64.50) — 📜 화면 끝에서 더 당기면 쫀득하게 늘어났다가 부드럽게 돌아오는 효과. app.html · 2D · 3D 공용.
   v47~v58 의 늘림(main 에 scaleY)은 v59 에 뺐다: 첫 화면 맨 아래를 더 밀면 화면 전체가 떨렸다("드드드"). 까닭은 셋이었다 —
   ① 늘어난 만큼 문서 길이가 바뀌어 주소창이 접혔다 펴짐 ② 손가락이 조금만 오르내려도 켜졌다 꺼짐 ③ 그때마다 화면 전체를 다시 그림. 그래서 이번에는
   ① 문서 길이를 바꾸지 않는다: 아래 끝은 위로만 옮기고, 위 끝은 #app(overflow-y:clip)·본문 아래 여백 안에서만 옮긴다
   ② 경계를 8px 넘긴 뒤 0 에서 이어서 시작하고, 손가락이 되돌아온 만큼 0 까지 줄어든 뒤에만 꺼진다(중간에 켜짐/꺼짐 없음)
   ③ translate · scale(합성 단계)만 한 프레임에 한 번 쓰고, 크기는 시작할 때 한 번만 잰다.
   다른 동작이 먼저다: 이 파일은 window 에서 맨 나중에 듣고, 서랍 · 시트 끌어 닫기 · 옆으로 넘기기가 막은(preventDefault) 손짓에서는 물러난다. 마우스 · 키보드는 듣지 않는다.
   아이폰 · 아이패드: 기기에 같은 효과가 원래 있어(겹치면 두 배로 늘어남) 손대지 않는다. */
(function () {
  var C = 0.55, PAGE = 76, INNER = 36, SCALE = 0.015, SLOP = 8, W = 14; // 저항 · 최대 변위(화면/안쪽 칸, px) · 최대 늘림 1.5% · 경계 여유 · 스프링 세기
  // 당긴 거리 d → 보이는 변위(아이폰 스크롤과 같은 꼴: 처음엔 0.55배로 따라오다 max 에 다가갈수록 무거워진다)
  function offset(d, max) { return d <= 0 ? 0 : max * (1 - 1 / (1 + d * C / max)); }
  // 손을 뗀 뒤 t초의 변위: 임계 감쇠 스프링(한 번에 돌아오고 반대쪽으로 넘어가지 않는다, 약 0.5초). v 는 놓는 순간의 빠르기
  function spring(x, v, t) { return Math.max(0, (x + (Math.max(v, -W * x) + W * x) * t) * Math.exp(-W * t)); }
  var api = window.soloStretch = { offset: offset, spring: spring, max: { page: PAGE, inner: INNER }, scale: SCALE, bind: function () {} };

  var ua = navigator.userAgent || '';
  if (!('ontouchstart' in window) || /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return;
  // 당겨서 새로고침과 안드로이드 기본 늘어남 · 빛 번짐 끄기(효과를 꺼도 새로고침은 막는다: 쓰던 내용이 날아가지 않게)
  var css = document.createElement('style'); css.textContent = 'html,body{overscroll-behavior-y:none}'; document.head.appendChild(css);
  var root = document.documentElement;
  if (!('translate' in root.style)) return;

  var RM = window.matchMedia('(prefers-reduced-motion: reduce)'), saved = false;
  try { saved = /"motion":false/.test(localStorage.getItem('gcc.v1') || ''); } catch (e) { /* 무시 */ } // 2D · 3D 에는 설정 칸이 없어 app.html 에서 고른 값을 따른다
  function still() { return RM.matches || (root.dataset.motion ? root.dataset.motion === 'off' : saved); }

  var g = null, cur = null, raf = 0; // g: 지금 손짓 · cur: 늘어나 있는 것

  // ---- 무엇을 옮길까(시작할 때 한 번만 잰다) ----
  function layersOf(sc, top) {
    var L = [], kids, i, k, r, box;
    if (!sc.el) {
      var v = document.getElementById('view'), page = v || document.querySelector('main'); if (!page) return L;
      L.push({ el: page, s: v || !top ? SCALE : 0 }); // 2D 위 끝: 늘리지 않고 옮기기만(본문 아래 여백 90px 안이라 문서 길이가 그대로)
      if (top) { if (!v) ['header', '#demoBanner'].forEach(function (q) { k = document.querySelector(q); if (k) L.push({ el: k, s: 0 }); }); }
      else { k = page.querySelector(v ? '.bar' : '#v30Bar'); // 아래 끝: 위에 붙은 막대는 제자리에 있게 같은 만큼 되민다
        if (k && k.offsetHeight) { r = k.getBoundingClientRect(); L.push({ el: k, s: 0, pin: page.getBoundingClientRect().bottom - r.top - r.height / 2 }); } }
      return L;
    }
    for (i = 0; i < sc.el.childNodes.length; i++) if (sc.el.childNodes[i].nodeType === 3 && sc.el.childNodes[i].data.trim()) return L; // 글만 든 칸은 옮길 것이 없다
    kids = sc.el.children; box = sc.el.getBoundingClientRect();
    for (i = 0; i < kids.length && L.length < 60; i++) { k = kids[top ? i : kids.length - 1 - i]; r = k.getBoundingClientRect();
      if (!r.height) continue; if (top ? r.top > box.bottom : r.bottom < box.top) break; // 보이는 것만
      if (getComputedStyle(k).position !== 'sticky') L.push({ el: k, s: 0 }); }
    return L;
  }
  function begin(sc, top) {
    var from = 0;
    if (cur && cur.sc === sc.el && cur.top === top) from = cur.x; // 돌아가는 중에 다시 잡으면 그 자리에서 잇는다
    clear();
    var L = layersOf(sc, top); if (!L.length) return false;
    var max = sc.el ? Math.min(INNER, sc.el.clientHeight * .12) : PAGE;
    if (from >= max) from = max * .98;
    cur = { sc: sc.el, top: top, L: L, max: max, x: from, y: -1, v: 0, pull: from ? max / C * (1 / (1 - from / max) - 1) : 0, ret: 0 };
    L.forEach(function (o) { var s = o.el.style; o.was = [s.transition, s.willChange, s.transformOrigin]; s.transition = 'none'; if (L.length <= 8) s.willChange = 'transform,translate,scale'; if (o.s) s.transformOrigin = top ? '50% 0' : '50% 100%'; });
    return true;
  }
  function clear() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; } if (!cur) return;
    cur.L.forEach(function (o) { var s = o.el.style; s.translate = s.scale = ''; s.transition = o.was[0]; s.willChange = o.was[1]; s.transformOrigin = o.was[2]; });
    cur = null;
  }
  function frame(now) {
    raf = 0; var c = cur; if (!c) return;
    if (c.ret) { c.x = Math.min(c.max, spring(c.x0, c.v0, Math.max(0, now - c.ret) / 1000)); if (now - c.ret > 100 && c.x < .3) return clear(); }
    if (c.x !== c.y) { c.y = c.x;
      var k = c.x / c.max, t = (c.top ? c.x : -c.x).toFixed(2), z = 1 + SCALE * k;
      c.L.forEach(function (o) {
        if (o.pin) { o.el.style.translate = '0 ' + ((c.x + (z - 1) * o.pin) / z).toFixed(2) + 'px'; return; }
        o.el.style.translate = '0 ' + t + 'px'; if (o.s) o.el.style.scale = '1 ' + z.toFixed(5); }); }
    if (c.ret) raf = requestAnimationFrame(frame);
  }
  function release(t) {
    var c = cur; if (!c || c.ret) return;
    c.v0 = t && t - c.t < 80 ? c.v : 0; c.x0 = c.x; c.ret = performance.now();
    if (!raf) raf = requestAnimationFrame(frame);
  }

  // ---- 어느 스크롤 칸일까(가장 안쪽부터) ----
  function chainOf(n) {
    var out = [], noTop = !!n.closest('.sh,.stk-sheet,#v44Sheet'), cs; // 시트 맨 위에서 아래로 당기기 = 끌어 닫기
    for (; n && n !== document.body && n.nodeType === 1; n = n.parentElement) {
      cs = getComputedStyle(n);
      if (/auto|scroll/.test(cs.overflowY) && (n.scrollHeight - n.clientHeight > 1 || n.id === 'ivScroll')) {
        var shut = cs.overscrollBehaviorY !== 'auto';
        if (cs.overscrollBehaviorY === 'contain') n.style.overscrollBehaviorY = 'none'; // 안드로이드 기본 늘어남이 겹치지 않게(밖으로 넘기지 않는 것은 같다)
        out.push({ el: n, h: n.scrollHeight - n.clientHeight, noTop: noTop }); if (shut) return out;
      }
      if (cs.position === 'fixed') return out; // 떠 있는 창 위의 손짓은 뒤쪽 화면으로 넘기지 않는다
    }
    if (n === document.body && getComputedStyle(n).overflowY !== 'hidden' && getComputedStyle(root).overflowY !== 'hidden') out.push({ el: null, h: root.scrollHeight });
    return out;
  }
  function edge(sc, top) { // 화면(문서)은 주소창이 접히면 보이는 높이가 달라지므로 innerHeight 를 그때그때 읽는다
    var y = sc.el ? sc.el.scrollTop : window.scrollY;
    return top ? y <= 0 : y >= (sc.el ? sc.h : sc.h - window.innerHeight) - 1;
  }

  function start(e) {
    if (e.touches.length !== 1) { g = null; release(); return; }
    g = null; var t = e.touches[0], n = e.target, a = document.activeElement;
    if (still() || !n.closest || n.closest('canvas,input,textarea,select,[contenteditable="true"],#v59Drawer')) return;
    if (a && a !== n && a.matches('input:not([type=checkbox]):not([type=radio]):not([type=button]),textarea,[contenteditable="true"]')) return; // 글자판이 떠 있는 동안
    g = { ch: chainOf(n), x: t.clientX, y: t.clientY, ly: t.clientY, axis: false, sc: null, on: false, acc: 0 };
  }
  function move(e) {
    if (!g) return;
    if (e.touches.length !== 1 || e.defaultPrevented) { g = null; release(); return; }
    var t = e.touches[0], dy = t.clientY - g.ly, top;
    if (!g.axis) {
      var tx = Math.abs(t.clientX - g.x), ty = Math.abs(t.clientY - g.y); if (tx < SLOP && ty < SLOP) return;
      if (tx >= ty) { g = null; return; } // 옆으로 = 끝까지 받지 않는다
      g.axis = true; g.ly = t.clientY; top = dy > 0;
      g.sc = g.ch.find(function (s) { return !edge(s, top); }); // 더 굴러갈 칸이 있으면 그 칸이 먼저
      if (!g.sc) { g.sc = g.ch[0]; g.acc = SLOP; }
      if (!g.sc) { g = null; return; }
      dy = 0;
    } else { g.ly = t.clientY; top = dy ? dy > 0 : g.top; }
    if (!g.on) {
      if (dy && top !== g.top) g.acc = 0;
      if (top === undefined) return;
      g.top = top;
      if (!edge(g.sc, top) || (top && g.sc.noTop)) { g.acc = 0; return; }
      g.acc += Math.abs(dy); if (g.acc < SLOP || !begin(g.sc, top)) return;
      g.on = true; dy = 0; // 여기서부터 0 에서 이어진다
    }
    var c = cur; if (!c || c.ret) { g.on = false; g.acc = 0; return; }
    c.pull += g.top ? dy : -dy;
    if (c.pull <= 0 && dy) { g.on = false; g.acc = 0; clear(); return; } // 경계 안으로 돌아옴 → 이 움직임부터 평소 스크롤
    if (e.cancelable) e.preventDefault();
    else if (!edge(g.sc, g.top)) { g.on = false; g.acc = 0; release(); return; } // 브라우저가 이미 스크롤을 쥐고 있으면 겹쳐 움직이지 않게 놓아 준다
    var x = offset(c.pull, c.max), dt = e.timeStamp - c.t; if (dt > 0) c.v = .6 * (x - c.x) / dt * 1000 + .4 * c.v;
    c.x = x; c.t = e.timeStamp; if (!raf) raf = requestAnimationFrame(frame);
  }
  function end(e) { g = null; release(e.timeStamp); }
  api.bind = function (n) { n.addEventListener('touchstart', start, { passive: true }); n.addEventListener('touchmove', move, { passive: false }); n.addEventListener('touchend', end, { passive: true }); n.addEventListener('touchcancel', end, { passive: true }); };
  api.bind(window); // touch 를 밖으로 내보내지 않는 창(커뮤니티 · 3D 의 시트)은 그 창이 bind 를 따로 부른다
})();
