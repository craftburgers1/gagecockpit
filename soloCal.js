/* soloCal.js — 가게콕핏 v60: 달력 공용 모듈 (2d.html · 3d.html 이 같은 파일을 쓴다)
 *  - gridHtml: 한 달 달력 칸(공휴일 빨강·토요일 파랑·그날 +만/-만) — 2D 내역 달력(renderCalendarView)과 풀화면 달력이 같이 쓴다
 *  - month: 풀화면 달력 한 장(제목·월 합계·날짜 스티커까지) — 2D v59 풀화면 · 3D 벽걸이 달력
 *  - create: v59 풀화면 달력 껍데기(연·월 고르기·‹›·월 합계·오늘 살구 링·주 수 4~6 맞춤·화면 높이 채움 + 위에서 끌어내리는 ▾다른 기능 서랍)
 *  - MENU: 서랍·전체 메뉴 버튼(이름·순서) · dayRowsHtml / mountDay: 날짜 상세 창
 *  - v61 day / dayAttach / diaryMarks: 날짜 창의 🤖 피클 자동입력 · ✍️ 직접 입력 · 📔 다이어리(달력 ✎)
 *  - v62 hook / safeLink: 날짜 창 줄 옆 🧾 영수증 썸네일 · 🛒 산 내용 바로가기(link) · ⋯ 붙이기(2D)
 * 데이터는 읽기만 한다. 어떤 장부를 보여 줄지·버튼을 누르면 어디로 갈지는 페이지가 넘겨 준다(2D 와 3D 의 차이는 그것뿐). */
(function () {
  'use strict';
  if (window.soloCal) return;
  const EASE = 'cubic-bezier(.2,.8,.2,1)';
  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  const css = document.createElement('style'); css.id = 'v59Style';
  css.textContent = '.calendar-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:2px}' +
    '.v625cellplan>p:not(:first-child){opacity:.45}.v625fut{opacity:.62}.v625fut .v625b{opacity:1}' + /* v62.5: 예정(오늘 이후) 흐리게 */
    '.calendar-grid>div.v61has{position:relative}.v61pen{position:absolute;left:4px;top:16px;font-style:normal;font-size:13px;line-height:1;color:#C2410C;font-weight:800;pointer-events:none}' + /* v61.1: 다이어리 있는 날 ✎ — 날짜 숫자 아래 왼쪽, 진한 주황 */
    '#v61Diary>summary{list-style:none}#v61Diary>summary::-webkit-details-marker{display:none}#v61Diary>summary::after{content:" ▾";color:#94a3b8}#v61Diary[open]>summary::after{content:" ▴"}' + /* 2D 기본 칸 배치(2d.html 과 같은 값) */
    /* v38: 달력 제목·월 합계 */ ('.v38m{margin-top:18px}.v38m:first-child{margin-top:0}.v38h{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:2px 2px 8px}' +
    '.v38h b{font-size:16px;font-weight:800;color:#191F28;letter-spacing:-.02em}.v38h span{font-size:13px;font-weight:700;white-space:nowrap}.v38h .p{color:#059669}.v38h .n{color:#E11D48}.v38tip{font-size:13px;color:#8B95A1;text-align:center;padding:0 0 8px}') +
    /* v59: 풀화면 달력 + 서랍 */ (
    'main[data-v30-view="cal"]>[data-v30-part="always"]:not(#v30Bar){display:none!important}' + // 위쪽 기간 고르기 줄은 달력 안의 연·월로 대신
    '#v59Cal{touch-action:pan-y pinch-zoom;position:relative;display:flex;flex-direction:column;gap:8px;min-height:240px;overflow:hidden;border-radius:22px;background:#fff;border:1px solid #E5E8EB;padding:8px 10px 10px;box-sizing:border-box}' +
    '#v59Cal .v59hd{display:flex;align-items:center;gap:6px;min-width:0;flex:none}' +
    '#v59Cal .v59hd select{font:inherit;font-size:14px;font-weight:800;border-radius:999px;padding:7px 8px;min-height:40px;background:#fff;border:1px solid #E5E8EB;color:#191F28}' +
    '#v59Cal .v59nav{flex:none;width:36px;height:40px;border-radius:999px;border:1px solid #E5E8EB;background:#fff;color:#4E5968;font-size:18px;line-height:1;cursor:pointer}' +
    '#v59Cal .v59sum{flex:1;min-width:0;text-align:right;font-size:13px;font-weight:800;line-height:1.3;white-space:nowrap;overflow:hidden}#v59Cal .v59sum span{display:block;overflow:hidden;text-overflow:ellipsis}#v59Cal .v59sum .p{color:#059669}#v59Cal .v59sum .n{color:#E11D48}' +
    '.v59Hdl{flex:none;align-self:center;display:inline-flex;align-items:center;gap:4px;min-height:32px;padding:0 14px;border-radius:999px;border:1px solid #E5E8EB;background:#F7F8FA;color:#4E5968;font:inherit;font-size:13px;font-weight:800;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.v59Hdl i{font-style:normal;display:inline-block;transition:transform .3s ' + EASE + '}.v59Hdl[aria-expanded="true"] i{transform:rotate(180deg)}' +
    // 달력이 남는 높이를 다 쓴다: 요일 줄은 그대로, 날짜 6주는 같은 높이로 늘어난다
    '#v59Body{flex:1;min-height:0;display:flex;flex-direction:column}#v59Body .v38tip,#v59Body .v38h{display:none}' +
    '#v59Body .v38m{flex:1;min-height:0;display:flex;flex-direction:column;margin:0}#v59Body .v38m>.space-y-3{flex:1;min-height:0;display:flex;flex-direction:column}#v59Body .v38m>.space-y-3>*+*{margin-top:4px!important}' +
    '#v59Body .calendar-grid:last-child{flex:1;min-height:0;grid-template-rows:repeat(var(--v59wk,5),minmax(0,1fr));gap:3px}' +
    '#v59Body .calendar-grid:last-child>div{height:auto!important;min-height:0;overflow:hidden}#v59Body .calendar-grid:last-child>div[onclick]{padding:3px 4px}' +
    '#v59Body .calendar-grid:last-child>div[onclick]>span:first-child,#v59Body .calendar-grid:last-child>div[onclick]>div:first-child>span:first-child{font-size:13px}' +
    '#v59Body .calendar-grid:last-child p{font-size:11.5px!important;letter-spacing:-.04em;line-height:1.25}' +
    '#v59Body .calendar-grid>div.v59today{outline:2px solid #3182F6!important;outline-offset:-2px}' +
    '@media (min-width:640px){#v59Body .calendar-grid:last-child>div[onclick]>span:first-child{font-size:14px}#v59Body .calendar-grid:last-child p{font-size:13px!important}}' +
    // 서랍: 위에서 내려온다. 뒤는 달력이 비치게 살짝 어둡게
    '#v59Dim{position:fixed;inset:0;background:rgba(30,28,24,.32);opacity:0;pointer-events:none;transition:opacity .3s ' + EASE + ';z-index:70}#v59Cal.v59open #v59Dim,#v59Layer.v59open #v59Dim{opacity:1;pointer-events:auto}' +
    '#v59Drawer{position:fixed;left:0;right:0;top:0;margin:0 auto;width:100%;max-width:896px;max-height:92vh;max-height:92svh;display:flex;flex-direction:column;background:#fff;border-radius:0 0 22px 22px;box-shadow:0 18px 40px -18px rgba(15,23,42,.45);transform:translateY(-102%);transition:transform .3s ' + EASE + ';z-index:71;visibility:hidden;padding-top:env(safe-area-inset-top)}' +
    '#v59Cal.v59open #v59Drawer,#v59Cal.v59drag #v59Drawer,#v59Layer.v59open #v59Drawer,#v59Layer.v59drag #v59Drawer{visibility:visible}#v59Cal.v59open #v59Drawer,#v59Layer.v59open #v59Drawer{transform:none}#v59Cal.v59drag #v59Drawer,#v59Cal.v59drag #v59Dim,#v59Layer.v59drag #v59Drawer,#v59Layer.v59drag #v59Dim{transition:none}' +
    '#v59Drawer .v59dw{overflow-y:auto;overscroll-behavior:contain;padding:12px 12px 6px;display:grid;gap:7px;min-height:0}' +
    // v59.1: 넘칠 때는 아래가 흐려져 '더 있음'이 보이게(카드가 뚝 잘려 보이지 않게)
    '#v59Drawer .v59dw.v59more{-webkit-mask-image:linear-gradient(#000 calc(100% - 44px),transparent);mask-image:linear-gradient(#000 calc(100% - 44px),transparent)}' +
    '#v59Drawer .v59q{display:grid;gap:8px}#v59Drawer .v59g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#v59Drawer .v59s{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}' +
    '#v59Drawer button{min-width:0}#v59Drawer .v59q button{min-height:48px!important;border-radius:999px!important;padding:0 8px!important;font-size:13px!important;display:flex;align-items:center;justify-content:center;gap:4px}#v59Drawer .v59q button span{display:inline!important;font-size:16px!important;margin:0!important}' +
    // 기능 카드: 아이콘 왼쪽 + 제목/설명 두 줄(작게)
    '#v59Drawer .v59g button{display:grid!important;grid-template-columns:30px minmax(0,1fr);column-gap:8px;row-gap:0;align-items:center;min-height:54px!important;padding:7px 10px!important;border-radius:18px!important}' +
    '#v59Drawer .v59g button>span:first-child{grid-row:1/3;font-size:20px!important;text-align:center}#v59Drawer .v59g button>span:nth-child(2){font-size:13.5px!important;line-height:1.25}#v59Drawer .v59g button>span:nth-child(3){font-size:13px!important;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#v59Drawer .v59g button>span:nth-child(3):empty{display:none}' +
    '#v59Drawer .v59s button{min-height:44px!important;border-radius:999px!important}' +
    '#v59Close{flex:none;align-self:center;margin:0 0 6px;min-height:34px;padding:0 16px;border:0;background:transparent;color:#6B7684;font:inherit;font-size:13px;font-weight:800;cursor:pointer}' +
    '#v59Close::before{content:"";display:block;width:40px;height:4px;border-radius:9px;background:#D1D6DB;margin:0 auto 6px}' +
    '@media (min-width:640px){#v59Drawer .v59g{grid-template-columns:repeat(3,minmax(0,1fr))}#v59Drawer{border-radius:0 0 24px 24px}}' +
    '@media (prefers-reduced-motion:reduce){#v59Drawer,#v59Dim,.v59Hdl i{transition:none}}' +
    // 페이퍼 테마
    'body[data-theme="paper"] #v59Cal{background:var(--card);border-color:var(--cream)}' +
    'body[data-theme="paper"] #v59Cal .v59hd select,body[data-theme="paper"] #v59Cal .v59nav{background:var(--card)!important;border:1px solid var(--cream)!important;color:var(--ink)!important}' +
    'body[data-theme="paper"] #v59Cal .v59hd select{font-family:var(--serif)}' +
    'body[data-theme="paper"] .v59Hdl{background:var(--butter);border-color:var(--brass);color:var(--brass-ink)}' +
    'body[data-theme="paper"] #v59Body .calendar-grid>div.v59today{outline-color:var(--apricot)!important}' +
    'body[data-theme="paper"] #v59Drawer{background:var(--paper);border-bottom:1px solid var(--cream)}body[data-theme="paper"] #v59Close{color:var(--muted-ink)}body[data-theme="paper"] #v59Close::before{background:var(--brass);opacity:.6}' +
    // v59.1: 서랍 버튼도 페이퍼 톤 — 주 입력 3개 = 에스프레소 / 살구 / 버터+황동, 기능 카드 = 카드색+크림 테두리+세리프 제목
    'body[data-theme="paper"] #v59Drawer .v59q button{border:1px solid transparent!important;box-shadow:none!important}' +
    'body[data-theme="paper"] #v59Drawer .v59q button:nth-child(1){background:var(--espresso)!important;color:var(--on-dark)!important}' +
    'body[data-theme="paper"] #v59Drawer .v59q button:nth-child(2){background:var(--apricot)!important;color:var(--espresso)!important}' +
    'body[data-theme="paper"] #v59Drawer .v59q button:nth-child(n+3){background:var(--butter)!important;color:var(--brass-ink)!important;border-color:var(--brass)!important}' +
    'body[data-theme="paper"] #v59Drawer .v59q button *{color:inherit!important}' +
    'body[data-theme="paper"] #v59Drawer .v59g button,body[data-theme="paper"] #v59Drawer .v59s button{background:var(--card)!important;border:1px solid var(--cream)!important;box-shadow:0 1px 2px rgba(30,28,24,.04)!important;color:var(--ink)!important}' +
    'body[data-theme="paper"] #v59Drawer .v59g button>span:nth-child(2){font-family:var(--serif)!important;font-weight:600!important;color:var(--ink)!important}' +
    'body[data-theme="paper"] #v59Drawer .v59g button>span:nth-child(3){color:var(--muted-ink)!important}body[data-theme="paper"] #v59Drawer .v59g button>span:first-child,body[data-theme="paper"] #v59Drawer .v59g button i{color:var(--brass-ink)!important}' +
    'body[data-theme="paper"] #v59Drawer .v59s button{color:var(--muted-ink)!important}' +
    'body[data-theme="paper"] #v59Cal .v59sum .p{color:#5d7a52}body[data-theme="paper"] #v59Cal .v59sum .n{color:#b5603a}');
  // v62.3: 📱 폰에서 날짜 창 = 아래에서 올라오는 시트. 키보드가 올라오면(visualViewport) 시트 바닥을 키보드 위로 올려 저장·닫기가 늘 보이게
  css.textContent += '#dayDetailList{-webkit-overflow-scrolling:touch;overscroll-behavior:contain}#dayDetailModal #dayDetailList{font-size:15px}' +
    '#dayDetailModal #dayDetailTitle{font-size:15px}#dayDetailModal button{min-height:44px;font-size:14px}#dayDetailModal #v61Diary>summary{min-height:44px;display:flex;align-items:center;gap:4px;flex-wrap:wrap}' +
    '#dayDetailModal>.ios-card{max-height:85vh;max-height:min(85dvh,calc(var(--vvh,100dvh) - 24px))}' +
    '@media (max-width:639.98px){#dayDetailModal{align-items:flex-end!important;padding:0!important;bottom:var(--vvb,0px)!important}' +
    'html:not(#v623) body #dayDetailModal>.ios-card{max-width:none!important;border-radius:22px 22px 0 0!important;max-height:86vh;max-height:min(86dvh,calc(var(--vvh,100dvh) - 12px))!important;' +
    'padding-bottom:calc(12px + env(safe-area-inset-bottom))!important;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}}';
  (document.head || document.documentElement).appendChild(css);
  if (window.visualViewport) { // --vvh: 지금 보이는 높이 · --vvb: 키보드 등에 가려진 아래쪽 높이(확대 중에는 건드리지 않음)
    const vv = window.visualViewport, root = document.documentElement;
    const fit = () => { if (vv.scale > 1.01) return; root.style.setProperty('--vvh', Math.round(vv.height) + 'px'); root.style.setProperty('--vvb', Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) + 'px'); };
    vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit();
  }

  // v62.11: 옆으로 넘기기(2D 첫 화면 ↔ 전체 메뉴 · 3D 달력 닫기). go(dir) → 그 방향으로 넘길 때 할 일(없으면 null). dir: -1 = 왼쪽으로 밀기, +1 = 오른쪽으로 밀기
  // 할 일이 Promise 를 돌려주면 화면이 실제로 바뀐 뒤 들어오는 화면을 민다(2D 뒤로가기는 popstate 라 한 박자 늦다).
  // 첫 10px 로 가로/세로를 가른다(세로 = 네이티브 스크롤) → 가로면 화면이 손가락을 1:1 로 따라온다(갈 곳 없는 쪽은 0.35배 저항).
  // 놓을 때 폭의 35% 또는 0.5px/ms(튕기기, 16px 이상)를 넘으면 그 자리에서 끝까지 미끄러지고(300ms), 못 넘기면 같은 곡선으로 제자리(240ms). touchcancel(iOS 스크롤 판정)도 제자리.
  // opt.pages(2D): 나가는 화면을 복제한 층이 밀려 나가며 살짝 어두워지고, 실제 전환은 그 아래에서 끝난 뒤 들어오는 화면이 반대쪽에서 붙어 들어온다.
  // opt 없음(3D): el 이 끝까지 밀려 나간 뒤 할 일을 한다. touchmove 에서는 transform 만(rAF 로 한 프레임 한 번).
  // 화면 양끝 24px(아이폰 '뒤로' 동작) · 입력칸 · 옆으로 굴러가는 칸에서 시작한 동작은 받지 않는다.
  const SW_EASE = 'cubic-bezier(.22,.61,.36,1)';
  css.textContent += 'html.v6211clip,html.v6211clip body{overflow-x:clip}'; // 끌려 나간 화면이 가로 스크롤을 만들지 않게(드래그 중에만)
  function swipe(el, go, skip, opt) {
    const pages = !!(opt && opt.pages), root = document.documentElement;
    let s = null, busy = false, raf = 0;
    const hScroll = t => { for (let n = t; n && n !== el && n.nodeType === 1; n = n.parentElement) { if (/^(INPUT|SELECT|TEXTAREA)$/.test(n.tagName)) return true; const c = getComputedStyle(n); if (/(auto|scroll)/.test(c.overflowX) && n.scrollWidth > n.clientWidth + 1) return true; } return false; };
    const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const tx = x => 'translate3d(' + x.toFixed(1) + 'px,0,0)';
    const shown = st => st.dx * (st.can[st.dx < 0 ? -1 : 1] ? 1 : 0.35);
    // Web Animations: 합성 단계에서만 돈다. fill:forwards 는 정리할 때 cancel() 로 푼다
    const anim = (n, k0, k1, ms) => { if (!n.animate || still()) return null; return n.animate([k0, k1], { duration: ms, easing: SW_EASE, fill: 'forwards' }); };
    const fin = a => a ? a.finished.catch(() => {}) : Promise.resolve();
    const reset = () => { el.style.transform = el.style.opacity = el.style.willChange = ''; root.classList.remove('v6211clip'); };
    function frame() { raf = 0; if (s && s.mode) el.style.transform = tx(shown(s)); }
    function back(st) { if (raf) { cancelAnimationFrame(raf); raf = 0; } if (!st || !st.mode) return; busy = true;
      const a = anim(el, { transform: tx(shown(st)) }, { transform: tx(0) }, 240); fin(a).then(() => { reset(); if (a) a.cancel(); busy = false; }); }
    function commit(st, run) { const x = shown(st), dir = st.dx < 0 ? -1 : 1, W = st.W; busy = true;
      if (!pages) { // 3D: 끝까지 밀어 낸 뒤 닫는다(닫히면 숨으므로 원위치는 보이지 않음)
        const a = anim(el, { transform: tx(x) }, { transform: tx(dir * W) }, 300); el.style.transform = tx(dir * W);
        fin(a).then(() => { try { run(); } catch (e) {} requestAnimationFrame(() => { reset(); if (a) a.cancel(); busy = false; }); }); return; }
      // 2D: 지금 보이는 화면을 그대로 복제해 그 자리에 덮는다 → 실제 전환은 그 아래에서
      el.style.transform = tx(x); const r = el.getBoundingClientRect(), copy = el.cloneNode(true), shade = document.createElement('div');
      copy.removeAttribute('id'); copy.setAttribute('aria-hidden', 'true');
      copy.style.cssText = 'position:fixed;left:' + (r.left - x) + 'px;top:' + r.top + 'px;width:' + r.width + 'px;margin:0;z-index:25;pointer-events:none;transform:' + tx(x) + ';will-change:transform';
      const src = el.querySelectorAll('select,input,textarea'), dst = copy.querySelectorAll('select,input,textarea'); src.forEach((n, i) => { try { if (dst[i] && n.type !== 'file') dst[i].value = n.value; } catch (e) {} });
      shade.style.cssText = 'position:absolute;inset:0;margin:0;background:rgba(30,28,24,.22);opacity:0;pointer-events:none'; copy.appendChild(shade); // 종이 톤 그늘(≈ brightness .78)
      document.body.appendChild(copy); el.style.opacity = '0'; el.style.transform = '';
      const aOut = anim(copy, { transform: tx(x) }, { transform: tx(dir * W) }, 300); anim(shade, { opacity: 0 }, { opacity: 1 }, 300);
      let aIn = null;
      // 실제 전환(달력 그리기 등)은 나가는 애니메이션이 합성 단계에서 시작된 뒤(ready · 늦어도 120ms)에 한다 → 그리는 동안 메인 스레드가 막혀도 나가는 화면은 계속 미끄러진다
      const inbound = Promise.race([aOut ? aOut.ready.catch(() => {}) : null, new Promise(r => setTimeout(r, 120))]).then(() => new Promise(r => setTimeout(r, 0))).then(run).catch(() => {}).then(() => { // 화면이 바뀐 뒤: 나가는 화면 바로 옆(반대쪽)에서 붙어 들어온다
        aIn = anim(el, { transform: tx(x - dir * W), opacity: 0 }, { transform: tx(0), opacity: 1 }, 300);
        if (aIn && aOut && aOut.startTime != null) { try { aIn.startTime = aOut.startTime; } catch (e) {} } // 같은 시작 시각 → 늦게 바뀐 만큼 따라잡아 두 화면이 붙어 움직인다(막힌 동안 timeline 시계는 멈춰 있으므로 currentTime 이 아니라 startTime 으로)
        el.style.opacity = ''; return fin(aIn); });
      Promise.all([fin(aOut), inbound]).then(() => { copy.remove(); reset(); if (aIn) aIn.cancel(); busy = false; });
    }
    el.addEventListener('touchstart', e => { const t = e.touches[0]; s = null;
      if (busy || e.touches.length !== 1 || t.clientX <= 24 || t.clientX >= window.innerWidth - 24 || hScroll(e.target) || (skip && skip(e))) return;
      s = { x: t.clientX, y: t.clientY, mode: '', dx: 0, ox: 0, lx: t.clientX, lt: e.timeStamp, v: 0, W: window.innerWidth }; }, { passive: true });
    el.addEventListener('touchmove', e => { if (!s) return; if (e.touches.length !== 1) { const st = s; s = null; back(st); return; }
      const t = e.touches[0], dx = t.clientX - s.x, dy = t.clientY - s.y;
      if (!s.mode) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        const can = { '-1': !!go(-1), '1': !!go(1) };
        if (Math.abs(dx) <= Math.abs(dy) || !(can[-1] || can[1])) { s = null; return; } // 세로 = 스크롤에 맡김 · 넘길 곳이 없는 화면은 무시
        s.mode = 'h'; s.can = can; s.ox = dx < 0 ? -10 : 10; el.style.willChange = 'transform'; root.classList.add('v6211clip'); } // ox: 가르는 데 쓴 10px 만큼 빼서 처음에 튀지 않게(그 뒤로는 1:1)
      if (e.cancelable) e.preventDefault(); // 가로로 정해진 뒤에는 화면이 위아래로 흔들리지 않게
      const dt = e.timeStamp - s.lt; if (dt > 0) { s.v = 0.7 * (t.clientX - s.lx) / dt + 0.3 * s.v; s.lx = t.clientX; s.lt = e.timeStamp; }
      s.dx = dx - s.ox; if (!raf) raf = requestAnimationFrame(frame); }, { passive: false });
    el.addEventListener('touchend', e => { const st = s; s = null; if (!st || !st.mode) return; if (raf) { cancelAnimationFrame(raf); raf = 0; }
      const dir = st.dx < 0 ? -1 : 1, a = Math.abs(st.dx), v = (e.timeStamp - st.lt > 100 ? 0 : st.v) * dir;
      const run = st.can[dir] && v > -0.2 && (a >= st.W * 0.35 || (v >= 0.5 && a >= 16)) && go(dir); // 되돌리는 쪽으로 튕기면 넘기지 않는다
      if (run) commit(st, run); else back(st); }, { passive: true });
    el.addEventListener('touchcancel', () => { const st = s; s = null; back(st); }, { passive: true }); // iOS 는 스크롤로 판단하면 touchend 대신 이것을 보낸다 → 넘기지 않고 제자리로
  }

  // ---- 전체 메뉴·서랍 버튼(2D v30 에서 옮김). [키, 아이콘, 이름, 설명] ----
  const MENU = {
    items: [['cal', '📅', '달력 보기', '날짜별로 한눈에'], ['list', '📋', '내역 목록', ''], ['chart', '📊', '지출 분석', '어디에 많이 썼나'], ['goal', '🐷', '모으기 목표', '얼마나 모았나'], ['alba', '💼', '내 알바비', ''],
      ['receipt', '🧾', '영수증함', ''], ['pickle', '🤖', 'AI 자동 입력', '영수증 사진으로 적기'], ['ledger', '📒', '복식장부', '세무용 장부 보기'], ['hometax', '📥', '홈택스 업로드', '홈택스 자료 넣기']],
    small: [['deco', '🎨 꾸미기'], ['install', '📲 홈 화면 추가'], ['manual', '📖 사용설명서']],
    // v32 모던 디자인이 카드 아이콘·작은 버튼 이름을 이것으로 바꾼다
    icons: { cal: 'fa-calendar-days', list: 'fa-list-ul', chart: 'fa-chart-pie', goal: 'fa-piggy-bank', alba: 'fa-briefcase', receipt: 'fa-receipt', pickle: 'fa-wand-magic-sparkles', ledger: 'fa-book', hometax: 'fa-file-arrow-up' },
    smallText: { deco: '꾸미기', install: '홈 화면에 추가', manual: '사용설명서' },
    BIG: 'min-h-[84px] rounded-2xl bg-white border border-slate-200 shadow-sm px-3.5 py-3 text-left flex flex-col justify-center gap-0.5 min-w-0',
    SMALL: 'min-h-[52px] rounded-2xl bg-white border border-slate-200 text-slate-700 text-xs font-bold px-1 break-keep'
  };

  // ---- v62.25: 서랍 「알바관리」 카드 → 근태관리 앱(2D #v30Grid·3D 서랍 공용, 스티커 샵 다음 칸). 용돈기입장(POCKET)에는 부르는 쪽에서 넣지 않는다 ----
  const ALBA_URL = 'https://staff.gagecockpit.com/';
  const albaCard = () => '<button type="button" data-v30-go="albamgr" class="' + MENU.BIG + '"><span class="sk-ic"><i class="fa-solid fa-user-tie"></i></span><span class="text-sm font-bold text-slate-900 break-keep">알바관리</span><span class="text-[11px] text-slate-500 break-keep">직원·근태·계약서 연결</span></button>';
  // 웹은 새 탭. 안드로이드 앱(TWA)은 새 탭이 막혀 null → 같은 창으로. ('noopener' 를 넘기면 늘 null 이라 opener 는 열린 뒤 직접 끊는다)
  function openAlba() { let w = null; try { w = window.open(ALBA_URL, '_blank'); } catch (e) {} if (w) { try { w.opener = null; } catch (e) {} } else location.href = ALBA_URL; }

  // ---- v62.5: 오늘(한국시간) 이후 = 「예정」 · 같은 날 채널 매출이 있으면 '일일 총매출'은 합계에서 뺀다(이중 계산 방지) ----
  function todayStr() { let y, m, d; try { const p = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date()), g = t => +p.find(x => x.type === t).value; y = g('year'); m = g('month'); d = g('day'); }
    catch (e) { const n = new Date(); y = n.getFullYear(); m = n.getMonth() + 1; d = n.getDate(); }
    return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'); }
  const isFuture = x => !!x && String(x.date || '') > todayStr();
  // 규칙: 같은 날짜에 채널별 매출(홀·배민·쿠팡이츠·요기요·땡겨요 등)이 하나라도 있으면 그날 '일일 총매출'은 합계에 넣지 않는다(채널 합계만 반영)
  const isTotalSale = x => !!x && x.type === 'sales' && /총\s*매출/.test(String(x.category || ''));
  const isChannelSale = x => !!x && x.type === 'sales' && !isTotalSale(x) && /홀|매장|배민|배달|쿠팡|요기요|땡겨요|포장/.test(String(x.category || ''));
  function shadowTotals(entries) { const ch = new Set(), out = new Set(); (entries || []).forEach(x => { if (isChannelSale(x)) ch.add(String(x.date)); });
    (entries || []).forEach(x => { if (isTotalSale(x) && ch.has(String(x.date))) out.add(String(x.id)); }); return out; }
  // ---- v62.6: 지출 대분류(롤업) — 분류(category) 이름만 보고 위에서부터 처음 맞는 줄로. 어디에도 안 맞으면 '기타'(합계는 전체와 항상 같다) ----
  //  인건비      : 인건비·급여·월급·알바·4대보험·퇴직·상여·주휴
  //  배달·광고   : 배달(배달앱 수수료·배달비 포함)·배민·쿠팡이츠·요기요·땡겨요·라이더·광고·마케팅·홍보   ← '수수료'보다 먼저 봐서 배달앱 수수료는 여기로
  //  임대·관리·공과: 임대·월세·임차·관리비·공과금·전기·가스·수도·광열·통신·인터넷·전화·정수기·렌탈·해충·방역·세스코
  //  수수료·세금 : 수수료(카드·세무사 등)·세금·세무·회계·부가세·종소세·원천세·가맹·로열티·보험·이자·티오더·포스
  //  식자재·소모품: 식자재·재료·소모품·비품·포장·용기·음료·주류·정육·채소·쌀·원두 등 품목, 그리고 구매처 이름 분류(코스트코·노브랜드·쿠팡·이마트·다이소·마트·장보기…)
  //  기타        : 위 어디에도 안 맞는 분류(예: '기타 지출', 사람이 지은 애매한 이름)
  const GROUPS = [['인건비', /인건비|급여|월급|알바|아르바이트|4대\s*보험|퇴직|상여|주휴/], ['배달·광고', /배달|배민|쿠팡\s*이츠|요기요|땡겨요|라이더|광고|마케팅|홍보/],
    ['임대·관리·공과', /임대|월세|임차|관리비|공과|전기|가스|수도|광열|통신|인터넷|전화|정수기|렌탈|해충|방역|방제|세스코/],
    ['수수료·세금', /수수료|세금|세무|회계|부가세|종소세|원천세|가맹|로열티|보험|이자|티오더|포스/],
    ['식자재·소모품', /식자재|재료|소모품|비품|포장|용기|음료|주류|맥주|소주|정육|육류|고기|채소|야채|쌀|잡곡|원두|우유|시럽|베이커리|디저트|튀김|식용유|빵|치즈|유제품|소스|조미료|횟감|떡|어묵|순대|패티|버거번|파스타|컵|빨대|숯|마트|시장|장보기|코스트코|노브랜드|이마트|트레이더스|홈플러스|롯데마트|다이소|쿠팡|네이버|베스트코|생필품|생활용품|청소용품|주방용품|사무용품/]];
  const GROUP_ORDER = GROUPS.map(g => g[0]).concat('기타');
  function groupOf(cat) { const c = String(cat || ''); for (const [n, re] of GROUPS) if (re.test(c)) return n; return '기타'; }
  // items: 이미 고른 지출 목록 → [{ name, a(금액), n(건수), cats: { 분류: { a, n } } }] (대분류 순서 고정, 빈 줄 제외)
  function rollup(items) { const o = {}; (items || []).forEach(x => { const g = groupOf(x.category), r = o[g] || (o[g] = { name: g, a: 0, n: 0, cats: {} }), a = Number(x.amount) || 0, c = r.cats[x.category] || (r.cats[x.category] = { a: 0, n: 0 }); r.a += a; const k = Number(x.n) || 1; r.n += k; c.a += a; c.n += k; /* x.n: 카테고리별로 이미 묶인 행이면 그 건수 */ });
    return GROUP_ORDER.filter(g => o[g]).map(g => o[g]); }
  [['월세', '임대·관리·공과'], ['배달앱 수수료', '배달·광고'], ['카드 수수료', '수수료·세금'], ['인건비', '인건비'], ['코스트코', '식자재·소모품'], ['쿠팡 식자재/소모품', '식자재·소모품'], ['쿠팡이츠 광고', '배달·광고'],
    ['통신비/인터넷', '임대·관리·공과'], ['보험료', '수수료·세금'], ['기타 지출', '기타'], ['비품/소모품', '식자재·소모품'], ['빵/번', '식자재·소모품'], ['치즈/유제품', '식자재·소모품'], ['소스/조미료', '식자재·소모품'], ['세무사 수수료', '수수료·세금'], ['전기/가스 공과금', '임대·관리·공과']]
    .forEach(t => { if (groupOf(t[0]) !== t[1]) console.warn('[soloCal] 대분류 규칙 확인 필요', t[0], '→', groupOf(t[0]), '(기대: ' + t[1] + ')'); });
  const isCopied = x => !!x && (!!x.copiedFromMonth || /^\s*[(（]\s*지난\s*달\s*복사/.test(String(x.memo || '')));
  const memoOf = x => window.soloSearch && soloSearch.cleanMemo ? soloSearch.cleanMemo(x && x.memo) : String((x && x.memo) || '');
  const BADGE = 'inline-block px-1.5 py-0.5 rounded text-[9px] font-bold whitespace-nowrap align-middle';
  function badges(x, shadow) { // 날짜 상세·2D 내역 목록이 같이 쓴다
    return (isFuture(x) ? '<span class="v625b v625plan ' + BADGE + ' bg-amber-100 text-amber-800 border border-amber-300" title="오늘 이후 날짜 — 오늘까지 실적에서 빠지고 예정으로 따로 셉니다">예정</span>' : '') +
      (isCopied(x) ? '<span class="v625b ' + BADGE + ' bg-slate-100 text-slate-500 border border-slate-200" title="지난달 고정비에서 복사한 내역">전월 복사</span>' : '') +
      (shadow && shadow.has(String(x.id)) ? '<span class="v625b ' + BADGE + ' bg-slate-100 text-slate-500 border border-slate-200" title="같은 날 채널별 매출이 있어 합계에는 채널 매출만 반영해요">합계 제외(채널과 중복)</span>' : ''); }

  function gridHtml(Y, M, entries) {
    let yearOptionsHtml = '';
    for (let y = 2020; y <= 2040; y++) {
        yearOptionsHtml += `<option value="${y}" ${y === Y ? 'selected' : ''}>${y}년</option>`;
    }

    let monthOptionsHtml = '';
    for (let m = 1; m <= 12; m++) {
        monthOptionsHtml += `<option value="${m}" ${m === M ? 'selected' : ''}>${m}월</option>`;
    }

    const firstDayIndex = new Date(Y, M - 1, 1).getDay();
    const lastDate = new Date(Y, M, 0).getDate();

    const dayMap = {}, shadow = shadowTotals(entries), today = todayStr();
    (entries || []).forEach(item => {
        if (!item.date || shadow.has(String(item.id))) return;
        const p = item.date.split('-');
        if (parseInt(p[0]) === Y && parseInt(p[1]) === M) {
            const day = parseInt(p[2]);
            if (!dayMap[day]) dayMap[day] = { sales: 0, expense: 0, entries: [] };
            if (item.type === 'sales') dayMap[day].sales += item.amount;
            else dayMap[day].expense += item.amount;
            dayMap[day].entries.push(item);
        }
    });

    let html = `
        <div class="space-y-3">
            <div class="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <div class="flex items-center gap-1.5">
                    <select id="calYearSelect" onchange="onCalendarDateSelectChange()" class="text-xs font-bold rounded-lg px-2.5 py-1.5 bg-white border border-slate-300">
                        ${yearOptionsHtml}
                    </select>
                    <select id="calMonthSelect" onchange="onCalendarDateSelectChange()" class="text-xs font-bold rounded-lg px-2.5 py-1.5 bg-white border border-slate-300">
                        ${monthOptionsHtml}
                    </select>
                </div>
                <span class="text-[11px] font-semibold text-slate-500">날짜를 클릭하면 상세내역 확인 및 삭제 가능</span>
            </div>

            <div class="calendar-grid text-center text-[11px] font-bold text-slate-400 py-1 border-b border-slate-100">
                <span class="text-rose-500">일</span>
                <span>월</span><span>화</span><span>수</span><span>목</span><span>금</span>
                <span class="text-blue-500">토</span>
            </div>

            <div class="calendar-grid">
    `;

    for (let i = 0; i < firstDayIndex; i++) {
        html += `<div class="h-16 bg-slate-50/50 rounded-lg"></div>`;
    }

    for (let d = 1; d <= lastDate; d++) {
        const dayData = dayMap[d];
        const dayOfWeek = (firstDayIndex + d - 1) % 7;
        let textColor = 'text-slate-700';
        // v43: 일요일·공휴일(대체공휴일 포함)은 빨강, 토요일은 파랑 (soloHolidays.js)
        const holidayName = window.soloHolidays ? soloHolidays.name(`${Y}-${M.toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}`) : '';
        const holidayShort = holidayName.split(',')[0].replace(/\(.*\)/, '');
        if (dayOfWeek === 0 || holidayName) textColor = 'text-rose-500 font-bold';
        else if (dayOfWeek === 6) textColor = 'text-blue-500 font-bold';

        const hasData = dayData && (dayData.sales > 0 || dayData.expense > 0);
        const ds = `${Y}-${M.toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}`, plan = hasData && ds > today; // v62.5: 오늘 이후 칸 = 예정(흐리게)

        html += `
            <div onclick="openDayDetailModal('${Y}-${M.toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}')" 
                 class="h-16 p-1 border border-slate-100 rounded-lg hover:bg-blue-50/60 cursor-pointer transition flex flex-col justify-between ${hasData ? 'bg-white shadow-2xs' : 'bg-slate-50/30'}">
                <span class="text-[10px] ${textColor} block truncate min-w-0"${holidayName ? ` title="${holidayName}"` : ''}>${d}${holidayName ? `<span class="ml-0.5 text-[8px] font-semibold tracking-tight">${holidayShort}</span>` : ''}</span>
                <div class="space-y-0.5 text-right${plan ? ' v625cellplan' : ''}"${plan ? ' title="예정 — 아직 오지 않은 날짜"' : ''}>
                    ${plan ? '<p class="text-[8px] font-bold text-amber-700 leading-none">예정</p>' : ''}${dayData && dayData.sales > 0 ? `<p class="text-[9px] font-bold text-emerald-600 truncate">+${(dayData.sales/10000).toFixed(0)}만</p>` : ''}
                    ${dayData && dayData.expense > 0 ? `<p class="text-[9px] font-bold text-rose-500 truncate">-${(dayData.expense/10000).toFixed(0)}만</p>` : ''}
                </div>
            </div>
        `;
    }

    html += `</div></div>`;
    return html;
  }

  // 풀화면 달력 한 장: v38 제목(연·월 + 월 합계) + 칸 + 날짜 스티커(v18 자리 · v52/v58 그림)
  function monthSum(entries, y, m) { let a = 0, b = 0; const sh = shadowTotals(entries); (Array.isArray(entries) ? entries : []).forEach(x => { if (!x || !x.date) return; const p = x.date.split('-'); if (+p[0] !== y || +p[1] !== m || sh.has(String(x.id))) return; if (x.type === 'sales') a += Number(x.amount) || 0; else b += Number(x.amount) || 0; }); return { a, b }; }
  const man = n => n >= 10000 ? Math.round(n / 10000).toLocaleString() + '만' : (Math.round(n) || 0).toLocaleString() + '원';
  function stickerDecorate(container, map) { // 2D v18DecorateCalendar 와 같은 자리
    if (!container || !map || !Object.keys(map).length) return;
    container.querySelectorAll('.calendar-grid > div[onclick^="openDayDetailModal("]').forEach(cell => {
      const mm = /openDayDetailModal\('([0-9-]+)'\)/.exec(cell.getAttribute('onclick') || ''); const v = mm && map[mm[1]]; const num = cell.firstElementChild;
      if (!v || !num || num.tagName !== 'SPAN') return;
      const row = document.createElement('div'); row.className = 'flex items-start justify-between gap-0.5'; cell.insertBefore(row, num); row.appendChild(num);
      const st = document.createElement('span'); st.className = 'day-sticker text-[11px] leading-none';
      if (window.soloStickers) st.appendChild(soloStickers.pic(v, 16)); else st.textContent = v;
      row.appendChild(st);
    });
  }
  function month(container, y, m, entries, stickers) {
    const tmp = document.createElement('div'); tmp.innerHTML = gridHtml(y, m, entries);
    const head = tmp.querySelector('#calYearSelect'), row = head && head.closest('div.flex.items-center.justify-between'); if (row) row.remove();
    const t = monthSum(entries, y, m), h = document.createElement('div'); h.className = 'v38h';
    h.innerHTML = '<b>' + y + '년 ' + m + '월</b><span>' + (t.a ? '<span class="p">+' + man(t.a) + '</span> ' : '') + (t.b ? '<span class="n">-' + man(t.b) + '</span>' : '') + '</span>';
    const wrap = document.createElement('div'); wrap.className = 'v38m'; wrap.appendChild(h); while (tmp.firstChild) wrap.appendChild(tmp.firstChild);
    stickerDecorate(wrap, stickers); diaryMarks(wrap);
    const tip = document.createElement('p'); tip.className = 'v38tip'; tip.textContent = '날짜를 누르면 그날 내역·삭제·기분 스티커를 볼 수 있어요 · 날짜는 맨 위에서 골라요';
    container.innerHTML = ''; container.appendChild(tip); container.appendChild(wrap);
  }

  // ---- 날짜 상세 창(2D 그대로) ----
  // v62: 내역 줄 옆 🧾 영수증 썸네일 · 🛒 산 내용 바로가기(ledger 문서 link/linkLabel)
  // 페이지가 hook({ receipt(id) 크게 보기, edit(id) 영수증·링크 붙이기 }) 로 연결. edit 이 없으면(3D) 붙이기 버튼도 없다.
  const HOOK = {};
  function hook(o) { Object.assign(HOOK, o || {}); }
  function safeLink(u) { // http/https 만. 스킴 없이 적으면 https:// 를 붙인다(javascript:·data: 등은 빈 값)
    u = String(u == null ? '' : u).trim(); if (!u) return '';
    if (!/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(u)) u = 'https://' + u.replace(/^\/+/, '');
    if (!/^https?:\/\//i.test(u)) return '';
    try { const x = new URL(u); if (!/^https?:$/.test(x.protocol) || !(x.hostname.indexOf('.') > 0 || x.hostname === 'localhost')) return ''; return x.href.length <= 2000 ? x.href : ''; } catch (e) { return ''; }
  }
  const THUMB_OK = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
  function receiptCell(item, idj) {
    const rs = Array.isArray(item.receipts) ? item.receipts.filter(r => r && (r.thumb || r.fileId)) : [];
    if (!rs.length) return '';
    const t = rs[0].thumb && THUMB_OK.test(rs[0].thumb) ? rs[0].thumb : '';
    return `<button type="button" onclick="soloCal.openReceipt(${idj})" class="v62rc relative shrink-0 mr-2 w-11 h-11 border border-slate-200 overflow-hidden flex items-center justify-center" style="border-radius:8px;background:#fff;padding:0" title="영수증 크게 보기" aria-label="영수증 크게 보기${rs.length > 1 ? ' (' + rs.length + '장)' : ''}">` +
      (t ? `<img src="${escapeHtml(t)}" alt="" class="w-full h-full object-cover">` : '<span class="text-lg" aria-hidden="true">🧾</span>') +
      (rs.length > 1 ? `<span class="absolute bottom-0 right-0 px-1 rounded-tl bg-slate-900/70 text-white text-[9px] font-bold leading-tight">+${rs.length - 1}</span>` : '') + '</button>';
  }
  function linkPill(item) {
    const href = safeLink(item.link); if (!href) return '';
    const label = String(item.linkLabel || '').trim().slice(0, 30) || '산 내용 바로가기';
    return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" class="v62link inline-flex items-center max-w-full mt-1 px-2 py-0.5 rounded-full bg-sky-50 border border-sky-300 text-sky-700 text-[10px] font-bold no-underline"><span class="truncate">🛒 ${escapeHtml(label)}</span></a>`;
  }
  function dayRowsHtml(dayEntries) {
    let html = '<div class="space-y-1.5">';
    const shadow = shadowTotals(dayEntries);
    dayEntries.forEach(item => {
        const isSales = item.type === 'sales', idj = escapeHtml(JSON.stringify(String(item.id))), memo = memoOf(item), fut = isFuture(item);
        html += `
            <div class="flex justify-between items-center p-2.5 rounded-xl${fut ? ' v625fut' : ''} ${isSales ? 'bg-emerald-50 text-emerald-900 border border-emerald-100' : 'bg-rose-50 text-rose-900 border border-rose-100'}">
                ${receiptCell(item, idj)}<div class="flex-1 pr-2 min-w-0">
                    <div class="flex flex-wrap items-center gap-1">
                        <span class="px-1.5 py-0.5 rounded text-[9px] font-bold whitespace-nowrap ${isSales ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">${isSales ? '수입' : '지출'}</span>
                        <span class="font-bold text-slate-800 break-keep">${escapeHtml(item.category)}</span>${badges(item, shadow)}
                    </div>
                    ${memo ? `<p class="text-[10px] text-slate-500 mt-0.5">${escapeHtml(memo)}</p>` : ''}${linkPill(item)}
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    <span class="font-bold text-xs ${isSales ? 'text-emerald-600' : 'text-rose-600'}">
                        ${isSales ? '+' : '-'}${escapeHtml(item.amount.toLocaleString())}원
                    </span>${HOOK.modify ? `
                    <button type="button" onclick="soloCal.modifyEntry(${idj})" class="v625mod text-slate-400 hover:text-blue-600 px-0.5 py-1 text-sm leading-none" title="이 내역 수정" aria-label="이 내역 수정">✏️</button>` : ''}${HOOK.edit ? `
                    <button type="button" onclick="soloCal.editEntry(${idj})" class="v62edit text-slate-400 hover:text-blue-600 px-0.5 py-1 text-base font-bold leading-none" title="영수증·구매 링크 붙이기" aria-label="영수증·구매 링크 붙이기">⋯</button>` : ''}
                    <button onclick="deleteEntry(${idj})" class="text-slate-400 hover:text-rose-600 p-1 transition" title="삭제">
                        <i class="fa-solid fa-trash-can text-sm"></i>
                    </button>
                </div>
            </div>
        `;
    });
    html += '</div>';
    return html;
  }

  const DAY = "    <div id=\"dayDetailModal\" class=\"fixed inset-0 bg-slate-900/50 backdrop-blur-md z-50 hidden flex items-center justify-center p-4\">\n        <div class=\"ios-card bg-white w-full max-w-sm p-5 space-y-3 shadow-2xl max-h-[80vh] flex flex-col\">\n            <div class=\"flex justify-between items-center border-b border-slate-100 pb-2\">\n                <h3 id=\"dayDetailTitle\" class=\"text-xs font-bold text-slate-900\">📅 날짜 상세 내역</h3>\n                <button onclick=\"closeDayDetailModal()\" class=\"text-slate-400 hover:text-slate-600\"><i class=\"fa-solid fa-xmark text-lg\"></i></button>\n            </div>\n            <!-- v18: 🏷️ 그날 기분 스티커 -->\n            <div id=\"dayStickerRow\" class=\"space-y-1.5\">\n                <p class=\"text-[11px] font-bold text-slate-500\">그날 기분</p>\n                <div id=\"dayStickerButtons\" class=\"flex flex-wrap gap-1\"></div>\n            </div>\n            <div id=\"dayDetailList\" class=\"overflow-y-auto flex-1 space-y-2 text-xs\"></div>\n            <!-- v61: 🤖 피클 자동입력 · ✍️ 직접 입력(그 날짜로) · 📔 다이어리 -->\n            <div id=\"v61DayActs\" class=\"grid grid-cols-2 gap-2\">\n                <button type=\"button\" id=\"v61Pickle\" class=\"py-2 bg-blue-50 text-blue-700 border border-blue-200 font-bold rounded-xl text-xs\">🤖 피클 자동입력</button>\n                <button type=\"button\" id=\"v61Direct\" class=\"py-2 bg-blue-600 text-white font-bold rounded-xl text-xs\">✍️ 직접 입력</button>\n            </div>\n            <details id=\"v61Diary\" class=\"rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs\">\n                <summary class=\"cursor-pointer font-bold text-slate-700\">📔 다이어리 <span id=\"v61DiaryPeek\" class=\"font-normal text-slate-400\">그날 일기·메모를 남겨요</span></summary>\n                <textarea id=\"v61DiaryText\" maxlength=\"300\" rows=\"3\" placeholder=\"오늘 있었던 일, 손님 이야기, 메모…\" class=\"mt-2 w-full text-xs rounded-xl p-2.5 border border-slate-200 bg-white resize-none\"></textarea>\n                <p id=\"v61DiaryState\" class=\"mt-1 text-[10px] text-slate-400 break-keep\" aria-live=\"polite\"></p>\n                <div class=\"mt-1 flex items-center justify-between gap-2 whitespace-nowrap\">\n                    <span id=\"v61DiaryCount\" class=\"text-[10px] text-slate-400\" data-i18n-skip>0/300</span>\n                    <span class=\"flex items-center gap-1\">\n                    <button type=\"button\" id=\"v61DiaryDel\" class=\"px-2.5 py-1 bg-slate-100 text-slate-600 font-bold rounded-lg text-[11px]\">지우기</button>\n                    <button type=\"button\" id=\"v61DiarySave\" class=\"px-2.5 py-1 bg-blue-600 text-white font-bold rounded-lg text-[11px]\">저장</button></span>\n                </div>\n            </details>\n            <button onclick=\"closeDayDetailModal()\" class=\"w-full py-2 bg-slate-100 text-slate-700 font-bold rounded-xl text-xs\">닫기</button>\n        </div>\n    </div>\n";
  function mountDay() { if (!document.getElementById('dayDetailModal')) { const s = document.currentScript; if (s && s.parentNode) s.insertAdjacentHTML('beforebegin', DAY); } }
  function ensureDay(root) { if (!document.getElementById('dayDetailModal')) (root || document.body).insertAdjacentHTML('beforeend', DAY); return document.getElementById('dayDetailModal'); }

  // ---- 풀화면 달력 + 서랍(2D v59 에서 옮김) ----
  // o: { mount(sec), active() → 지금 이 화면인가, ym() → {y,m}, setYM(y, m), render(body, y, m), drawer() → 서랍 버튼 HTML, today() → 'YYYY-MM-DD', watch: [머리글 등 높이가 바뀌는 요소 선택자], onPick(button) }
  // v62.12 o.layer(2D): 서랍·어둠을 달력 밖 공통 층(#v59Layer, body 바로 아래)에 둔다 → 어느 화면에서든 끌어내리기. layer.pull(touch, target) → 지금 끌어내려도 되나. 핸들은 .v59Hdl 아무거나(여러 화면에 하나씩)
  function create(o) {
    const $ = id => document.getElementById(id);
    const sec = document.createElement('section'); sec.id = 'v59Cal'; sec.dataset.v30Part = 'cal';
    let yo = '', mo = ''; for (let y = 2020; y <= 2040; y++) yo += '<option value="' + y + '">' + y + '년</option>'; for (let m = 1; m <= 12; m++) mo += '<option value="' + m + '">' + m + '월</option>';
    const L = o.layer, host = L ? document.createElement('div') : sec, tgt = L ? document : sec; // host: 열림·끌기 표시(v59open·v59drag)가 붙는 곳 · tgt: 끌어내리기를 듣는 곳
    const DW = '<div id="v59Dim"></div><div id="v59Drawer" role="region" aria-label="다른 기능" inert><div class="v59dw" id="v59Dw"></div><button type="button" id="v59Close">위로 밀거나 눌러서 닫기</button></div>';
    if (L) { host.id = 'v59Layer'; host.innerHTML = DW; document.body.appendChild(host); }
    sec.innerHTML = '<button type="button" id="v59Handle" class="v59Hdl" aria-expanded="false" aria-controls="v59Drawer"><i aria-hidden="true">▾</i> 다른 기능</button>' +
      '<div class="v59hd"><button type="button" class="v59nav" data-v59="prev" aria-label="이전 달">‹</button><select id="v59Y" aria-label="연도">' + yo + '</select><select id="v59M" aria-label="월">' + mo + '</select>' +
      '<button type="button" class="v59nav" data-v59="next" aria-label="다음 달">›</button><span class="v59sum" id="v59Sum"></span></div>' +
      '<div id="v59Body"></div>' + (L ? '' : DW);
    o.mount(sec);
    const body = $('v59Body'), drawer = $('v59Drawer'), handle = $('v59Handle'), dim = $('v59Dim');
    $('v59Dw').addEventListener('scroll', () => more(), { passive: true });
    const isCal = () => !!o.active();

    function draw() {
      const t = o.ym();
      o.render(body, t.y, t.m);
      $('v59Y').value = String(t.y); $('v59M').value = String(t.m);
      const h = body.querySelector('.v38h span'); $('v59Sum').innerHTML = h ? h.innerHTML : '';
      const grid = body.querySelector('.calendar-grid:last-child');
      if (grid) { let n = grid.children.length; const wk = Math.ceil(n / 7); while (n < wk * 7) { const f = document.createElement('div'); f.className = 'bg-slate-50/50 rounded-lg'; f.setAttribute('aria-hidden', 'true'); grid.appendChild(f); n++; } // v59.1: 그 달에 필요한 주 수(4·5·6)만, 마지막 주의 빈칸만 채운다
        grid.style.setProperty('--v59wk', String(wk));
        const c = grid.querySelector('div[onclick="openDayDetailModal(\'' + o.today() + '\')"]'); if (c) c.classList.add('v59today'); }
    }
    function step(y, m) { if (y >= 2020 && y <= 2040) o.setYM(y, m); }
    $('v59Y').addEventListener('change', () => o.setYM($('v59Y').value, $('v59M').value));
    $('v59M').addEventListener('change', () => o.setYM($('v59Y').value, $('v59M').value));
    sec.querySelectorAll('.v59nav').forEach(b => b.addEventListener('click', () => { const t = o.ym(); let y = +t.y, m = +t.m + (b.dataset.v59 === 'next' ? 1 : -1); if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } step(y, m); }));
    // 높이: 화면에서 위쪽(머리글 등) 아래 남는 만큼(svh = 주소창이 펴진 높이 → 주소창이 접혀도 바뀌지 않아 떨리지 않음). 폭이 바뀌거나 이 화면을 열 때만 잰다
    let sizedW = 0;
    // v59.1: px 로 정확히 맞춘다(카드 아래 모서리까지 화면 안). 글꼴이 늦게 들어와 머리글 높이가 바뀌어도 다시 맞춘다
    const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none;box-sizing:content-box;padding-bottom:env(safe-area-inset-bottom,0px)'; document.body.appendChild(probe);
    function size() { if (!isCal()) return; sizedW = window.innerWidth; const top = Math.round(sec.getBoundingClientRect().top + window.scrollY);
      const sab = parseFloat(getComputedStyle(probe).paddingBottom) || 0, vh = Math.min((probe.offsetHeight - sab) || window.innerHeight, window.innerHeight + 200); sec.style.height = Math.max(240, vh - top - 12 - sab) + 'px'; }
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => size()); } catch (e) {}
    try { const ro = new ResizeObserver(() => { if (isCal()) size(); }); (o.watch || []).forEach(q => { const el = document.querySelector(q); if (el) ro.observe(el); }); } catch (e) {}
    window.addEventListener('resize', () => { if (isCal() && window.innerWidth !== sizedW) size(); });
    // 기록이 바뀌면(추가·삭제·스티커·로그인) 페이지가 redraw() 를 부른다
    let q = false; const redraw = () => { if (q || !isCal()) return; q = true; (window.requestAnimationFrame || setTimeout)(() => { q = false; if (isCal()) draw(); }); };

    // ---- 서랍 ----
    function fillDrawer() { $('v59Dw').innerHTML = o.drawer();
      const qq = $('v59Dw').querySelector('.v59q'), n = qq ? qq.children.length : 0; if (qq) qq.style.gridTemplateColumns = 'repeat(' + Math.max(1, Math.min(n, 3)) + ',minmax(0,1fr))'; (window.requestAnimationFrame || setTimeout)(more); }
    function more() { const d = $('v59Dw'); d.classList.toggle('v59more', d.scrollHeight > d.clientHeight + 1 && d.scrollTop + d.clientHeight < d.scrollHeight - 4); }
    let isOpen = false;
    const hdls = () => (L ? document : sec).querySelectorAll('.v59Hdl');
    function setDrawer(on, focus) { isOpen = on; host.classList.remove('v59drag'); drawer.style.transform = ''; dim.style.opacity = '';
      if (on) fillDrawer(); host.classList.toggle('v59open', on); hdls().forEach(h => h.setAttribute('aria-expanded', on ? 'true' : 'false'));
      if (on) drawer.removeAttribute('inert'); else drawer.setAttribute('inert', '');
      if (focus) try { (on ? drawer.querySelector('button') : Array.prototype.find.call(hdls(), h => h.offsetParent) || handle).focus({ preventScroll: true }); } catch (e) {} }
    if (L) document.addEventListener('click', e => { const h = e.target.closest && e.target.closest('.v59Hdl'); if (h && (isOpen || L.pull())) setDrawer(!isOpen, true); });
    else handle.addEventListener('click', () => setDrawer(!isOpen, true));
    $('v59Close').addEventListener('click', () => setDrawer(false, true));
    dim.addEventListener('click', () => setDrawer(false));
    drawer.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#v59Dw button'); if (!b) return; setDrawer(false); if (o.onPick) o.onPick(b, e); }); // 2D 는 버튼의 일을 main 의 V30 이 처리(onPick 없음)
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen && (L || isCal())) setDrawer(false, true); });
    // 끌어내리기: 달력 위에서 아래로 끌면 서랍이 손가락을 따라(감쇠) 내려온다. 약 70px 또는 서랍 높이 18% 를 넘기면 열리고, 못 넘기면 돌아간다. 열린 서랍은 위로 밀면 닫힌다
    let g = null, swallow = false;
    tgt.addEventListener('touchstart', e => { swallow = false; g = null; if (e.touches.length !== 1) return; const t = e.touches[0];
      const inDw = isOpen, dw = $('v59Dw'); // v59.1: 열린 동안에는 서랍 위든 바깥(어두운 곳)이든 위로 밀면 닫힘, 바깥을 누르면 닫힘
      if (L && !inDw && !L.pull(t, e.target)) return; // v62.12: 공통 층 — 페이지가 정한 조건(맨 위·화면 위쪽·창 없음)일 때만
      g = { x: t.clientX, y: t.clientY, mode: '', h: drawer.offsetHeight || 300, inDw, top: inDw && drawer.contains(e.target) ? dw.scrollTop : 0, sy: window.scrollY }; }, { passive: true });
    tgt.addEventListener('touchmove', e => { if (!g || e.touches.length !== 1) return; const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
      // v62.13: 닫힌 서랍을 끌 수 있는 상태에서 아래로 움직이기 시작하면 8px 판정 전부터 막는다 — 첫 touchmove 를 놓치면 브라우저가 스크롤로 가져가 그 뒤 touchmove 는 못 막는다(cancelable=false)
      if (!g.mode && !g.inDw && dy > 0 && dy >= Math.abs(dx) && e.cancelable) e.preventDefault();
      if (!g.mode) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dx) > Math.abs(dy)) { g = null; return; } // 옆으로 = 첫 화면으로 넘기기(2D V44)
        if (!g.inDw && dy > 0 && g.sy <= 0) g.mode = 'open'; else if (g.inDw && dy < 0 && (g.top <= 0 || $('v59Dw').scrollHeight <= $('v59Dw').clientHeight + 1)) g.mode = 'close'; else { g = null; return; }
        if (g.mode === 'open') { fillDrawer(); g.h = drawer.offsetHeight || 300; } // 서랍 높이를 재려면 버튼이 들어 있어야 한다(끌기로 정해졌을 때만 채운다)
        host.classList.add('v59drag'); }
      if (e.cancelable) e.preventDefault(); swallow = true;
      const h = g.h, off = g.mode === 'open' ? h * (1 - Math.exp(-Math.max(0, dy) / h)) : Math.max(0, h + Math.min(0, dy) * .9);
      g.off = off; drawer.style.transform = 'translateY(' + (off - h).toFixed(1) + 'px)'; dim.style.opacity = Math.min(1, off / h).toFixed(3); }, { passive: false });
    const end = () => { if (!g) return; const m = g.mode, off = g.off || 0, h = g.h; g = null; if (!m) return;
      const pass = off >= Math.min(70, h * .18); setDrawer(m === 'open' ? pass : h - off < Math.min(70, h * .18)); };
    tgt.addEventListener('touchend', end, { passive: true }); tgt.addEventListener('touchcancel', end, { passive: true });
    tgt.addEventListener('click', e => { if (swallow) { swallow = false; e.stopPropagation(); e.preventDefault(); } }, true); // 끌기 뒤 손을 뗀 자리의 날짜가 눌리지 않게

    function show() { setDrawer(false); draw(); (window.requestAnimationFrame || setTimeout)(size); }
    return { sec, body, show, draw, redraw, size, setDrawer, isOpen: () => isOpen };
  }

  // 서랍 버튼(3D 처럼 #v30Menu 가 없는 화면용): 2D 전체 메뉴와 같은 모양·이름·순서. quick = [[키, 이름, 색]] · show = { 키: 보이기 }
  function drawerHtml(quick, show, extra) {
    const q = (quick || []).map(t => '<button type="button" data-v30-tab="' + t[0] + '" class="min-h-[72px] rounded-2xl text-white font-bold px-2 shadow-md break-keep ' + (quick.length > 2 ? 'text-xs ' : 'text-sm ') + (t[0] === 'sales' ? 'bg-blue-600' : t[0] === 'fixed' ? 'bg-slate-700' : 'bg-rose-500') + '"><span class="block text-xl leading-none mb-1">' + (t[0] === 'sales' ? '＋' : '－') + '</span>' + escapeHtml(t[1]) + '</button>').join('');
    const g = MENU.items.filter(x => x[0] !== 'cal' && show[x[0]]).map(x => '<button type="button" data-v30-go="' + x[0] + '" class="' + MENU.BIG + '"><span class="sk-ic"><i class="fa-solid ' + (MENU.icons[x[0]] || 'fa-circle') + '"></i></span><span class="text-sm font-bold text-slate-900 break-keep">' + x[2] + '</span><span data-v30-sub class="text-[11px] text-slate-500 truncate w-full">' + escapeHtml((show[x[0]] && show[x[0]].sub) || x[3]) + '</span></button>').join('') + (extra || '');
    const s = MENU.small.filter(x => show[x[0]]).map(x => '<button type="button" data-v30-go="' + x[0] + '" class="' + MENU.SMALL + '">' + (MENU.smallText[x[0]] || x[1]) + '</button>').join('');
    return (q ? '<div class="v59q">' + q + '</div>' : '') + (g ? '<div class="v59g">' + g + '</div>' : '') + (s ? '<div class="v59s">' + s + '</div>' : '');
  }

  // ---- v61: 📔 다이어리 · 🤖 피클 자동입력 · ✍️ 직접 입력 (날짜 창 안) ----
  // 저장: 로그인 → users/{uid}/diaries/{YYYY-MM-DD} = { text, date, updatedAt } · 체험 → 이 기기 localStorage 만.
  // 달력 ✎: 날짜마다 읽지 않고 그 달 것을 date 범위 쿼리 한 번으로(문서가 날짜별이라 맵 한 문서가 커지지 않고, 단일 필드 범위라 색인도 필요 없음).
  const DIARY_MAX = 300;
  let DA = { user: () => null, fb: () => null, demo: () => true, pickle: () => {}, direct: () => {}, toast: () => {} };
  let CUR = '', BLOCKED = false, WARNED = false;
  const MON = {}; // 'uid|YYYY-MM' → { 'YYYY-MM-DD': text } (불러오는 중이면 'loading')
  const uidOf = () => { const u = DA.user && DA.user(); return u && u.uid ? u.uid : ''; };
  const cloud = () => !!uidOf() && !(DA.demo && DA.demo()) && !!(DA.fb && DA.fb());
  const lkey = () => 'soloDiary:' + (uidOf() || 'demo');
  function lmap() { try { return JSON.parse(localStorage.getItem(lkey()) || '{}') || {}; } catch (e) { return {}; } }
  function lset(d, text) { const m = lmap(); if (text) m[d] = { text: text, date: d, updatedAt: Date.now() }; else delete m[d]; try { localStorage.setItem(lkey(), JSON.stringify(m)); } catch (e) {} }
  const ltext = d => { const v = lmap()[d]; return v && typeof v.text === 'string' ? v.text : ''; };
  function blocked(e) {
    if (!e || !/permission/i.test(String(e.code || e.message || ''))) return false;
    BLOCKED = true; if (!WARNED) { WARNED = true; console.warn('[soloCal] 다이어리: Firestore 규칙이 users/{uid}/diaries 를 막고 있어요 — 규칙 게시 필요. 이 기기에만 저장합니다.'); }
    return true;
  }
  function monthMap(ym) { // 그 달 다이어리 { 날짜: 글 } — 없으면 한 번만 불러오고 다 오면 달력 ✎ 를 다시 단다
    const k = uidOf() + '|' + ym, loc = {}; Object.keys(lmap()).forEach(d => { if (d.slice(0, 7) === ym) loc[d] = ltext(d); });
    if (!cloud() || BLOCKED) return loc;
    if (MON[k] === 'loading') return loc; if (MON[k]) return Object.assign({}, loc, MON[k]);
    MON[k] = 'loading'; const F = DA.fb();
    F.getDocs(F.query(F.collection(F.db, 'users', uidOf(), 'diaries'), F.where('date', '>=', ym + '-01'), F.where('date', '<=', ym + '-31')))
      .then(snap => { const o = {}; snap.forEach(x => { const v = x.data() || {}; if (v.text) o[x.id] = String(v.text); }); MON[k] = o; diaryMarks(document); })
      .catch(e => { blocked(e); MON[k] = {}; diaryMarks(document); });
    return loc;
  }
  function diaryMarks(root) { // 날짜 숫자 바로 옆에 작은 ✎ (스티커는 같은 줄 오른쪽 끝이라 겹치지 않음)
    if (!root) return; const cache = {};
    root.querySelectorAll('.calendar-grid > div[onclick^="openDayDetailModal("]').forEach(cell => {
      const mm = /openDayDetailModal\('([0-9-]+)'\)/.exec(cell.getAttribute('onclick') || ''); if (!mm) return; const d = mm[1], ym = d.slice(0, 7);
      const map = cache[ym] || (cache[ym] = monthMap(ym)), has = !!map[d];
      const num = cell.querySelector('span'), pen = cell.querySelector('.v61pen');
      if (has && !pen && num) { // v61.1: 날짜 숫자(truncate) 안이 아니라 숫자 바로 아래 왼쪽 빈자리에 — 스티커(오른쪽 위)·금액(오른쪽 아래)과 안 겹침
        const i = document.createElement('i'); i.className = 'v61pen'; i.textContent = '✎'; i.setAttribute('aria-label', '다이어리 있음'); i.title = '다이어리';
        cell.classList.add('v61has'); const t = num.offsetTop + num.offsetHeight; if (t > 0) i.style.top = (t + 1) + 'px'; cell.appendChild(i);
      }
      else if (!has && pen) { pen.remove(); cell.classList.remove('v61has'); }
    });
  }
  function setMonth(d, text) { const k = uidOf() + '|' + d.slice(0, 7); if (MON[k] && MON[k] !== 'loading') { if (text) MON[k][d] = text; else delete MON[k][d]; } }
  const $ = id => document.getElementById(id);
  function state(t) { const s = $('v61DiaryState'); if (s) s.textContent = t || ''; }
  function count() { const t = $('v61DiaryText'), c = $('v61DiaryCount'); if (t && c) c.textContent = t.value.length + '/' + DIARY_MAX; }
  function fill(text, note) {
    const t = $('v61DiaryText'), dt = $('v61Diary'), pk = $('v61DiaryPeek'); if (!t) return;
    t.value = text || ''; count(); if (dt) dt.open = !!text; if (pk) pk.textContent = text ? (text.length > 18 ? text.slice(0, 18) + '…' : text) : '그날 일기·메모를 남겨요';
    state(note != null ? note : (text ? '저장됨' : (DA.demo && DA.demo() ? '체험판 · 이 기기에만 저장돼요(계정엔 저장 안 됨)' : '')));
  }
  function day(ds) { // 날짜 창을 열 때마다 페이지가 부른다
    CUR = ds; fill(ltext(ds)); if (!cloud() || BLOCKED) { if (BLOCKED) state('규칙 게시 필요 — 이 기기에만 저장돼요'); return; }
    const F = DA.fb(), want = ds; state('불러오는 중…');
    F.getDoc(F.doc(F.db, 'users', uidOf(), 'diaries', ds)).then(s => { if (CUR !== want) return; const v = s.exists() ? s.data() : null; fill(v && v.text ? String(v.text) : ltext(ds)); })
      .catch(e => { if (CUR !== want) return; fill(ltext(ds), blocked(e) ? '규칙 게시 필요 — 이 기기에만 저장돼요' : '불러오지 못했어요 — 이 기기 것만 보여요'); });
  }
  async function save(del) {
    const d = CUR, t = $('v61DiaryText'); if (!d || !t) return;
    const text = del ? '' : t.value.trim().slice(0, DIARY_MAX);
    if (del) fill('', ''); 
    if (!cloud() || BLOCKED) { lset(d, text); setMonth(d, text); diaryMarks(document); state(BLOCKED ? '규칙 게시 필요 — 이 기기에만 저장했어요' : (DA.demo && DA.demo() ? (text ? '체험판 · 이 기기에만 저장했어요(계정엔 저장 안 됨)' : '지웠어요') : (text ? '저장됨' : '지웠어요'))); return; }
    const F = DA.fb(), ref = F.doc(F.db, 'users', uidOf(), 'diaries', d); state('저장 중…');
    try { if (text) await F.setDoc(ref, { text: text, date: d, updatedAt: new Date() }); else await F.deleteDoc(ref); lset(d, ''); setMonth(d, text); if (CUR === d) state(text ? '저장됨' : '지웠어요'); }
    catch (e) { if (blocked(e)) { lset(d, text); state('규칙 게시 필요 — 이 기기에만 저장했어요'); } else { state('저장하지 못했어요 — 다시 눌러 주세요'); return; } }
    diaryMarks(document);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#v61Pickle,#v61Direct,#v61DiarySave,#v61DiaryDel'); if (!b) return;
    if (b.id === 'v61Pickle') DA.pickle(CUR); else if (b.id === 'v61Direct') DA.direct(CUR); else save(b.id === 'v61DiaryDel');
  });
  document.addEventListener('input', e => { if (e.target && e.target.id === 'v61DiaryText') { count(); state(''); } });
  function dayAttach(a) { DA = Object.assign(DA, a || {}); }
  function diaryReset() { Object.keys(MON).forEach(k => delete MON[k]); BLOCKED = false; diaryMarks(document); } // 로그인·로그아웃 뒤

  window.soloCal = { swipe, MENU, gridHtml, month, monthSum, dayRowsHtml, hook, safeLink, openReceipt: id => HOOK.receipt && HOOK.receipt(String(id)), editEntry: id => HOOK.edit && HOOK.edit(String(id)), modifyEntry: id => HOOK.modify && HOOK.modify(String(id)),
    todayStr, isFuture, groupOf, rollup, GROUP_ORDER, isTotalSale, isChannelSale, shadowTotals, isCopied, badges, mountDay, ensureDay, create, drawerHtml, ALBA_URL, albaCard, openAlba, escapeHtml, day, dayAttach, diaryMarks, diaryReset, DIARY_MAX };
})();
