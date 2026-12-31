/* 가게콕핏 컨시어지 — 화면 이동, 아래 서랍, 알림, 인터뷰(한 번에 한 질문) 엔진 */
(function (GC) {
  'use strict';
  const u = GC.u; const { $, $$, esc } = u;

  // ── 선 아이콘 ──
  const P = {
    pen: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
    receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z"/><path d="M9 8h6M9 12h6"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    pie: '<path d="M12 3v9h9a9 9 0 1 1-9-9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',
    book: '<path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z"/><path d="M20 4h-4a3 3 0 0 0-3 3"/><path d="M20 4v14h-6"/>',
    plug: '<path d="M9 7V3M15 7V3M7 7h10v4a5 5 0 0 1-10 0V7zM12 16v5"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 17l.7 1.8L21.5 19.5l-1.8.7L19 22l-.7-1.8-1.8-.7 1.8-.7z"/>',
    tag: '<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.2"/>',
    goal: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    chev: '<path d="M9 5l7 7-7 7"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
    store: '<path d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10h18M9 20v-6h6v6"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/>',
    gift: '<rect x="3" y="9" width="18" height="12" rx="1"/><path d="M3 13h18M12 9v12M12 9c-2-4-6-4-6-1.5S10 9 12 9zm0 0c2-4 6-4 6-1.5S14 9 12 9z"/>',
    cube: '<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/>',
    brush: '<path d="M14 4l6 6-8 8H6v-6z"/><path d="M3 21c1-2 3-3 3-3"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    grid: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    bowl: '<path d="M3 11h18a9 9 0 0 1-5.5 8.3V21h-7v-1.7A9 9 0 0 1 3 11zM9 3v4M13 3v4"/>',
    cup: '<path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10.5h1.5a2.5 2.5 0 0 1 0 5H17M8.5 3v3M12.5 3v3"/>',
    bulb: '<path d="M9 18h6M10 21h4M8.5 15a6.5 6.5 0 1 1 7 0c-.6.5-.5 1-.5 3H9c0-2 .1-2.5-.5-3z"/>',
    bag: '<path d="M5 8h14l1 13H4zM8.5 8V6.5a3.5 3.5 0 0 1 7 0V8"/>',
    ticket: '<path d="M3 7h18v3.5a1.8 1.8 0 0 0 0 3.5V17H3v-3a1.8 1.8 0 0 0 0-3.5zM14.5 7v10"/>',
    car: '<path d="M3 17v-4l2-1 2-5h10l2 5 2 1v4zM5 12h14"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/>',
    cross: '<path d="M9 3.5h6V9h5.5v6H15v5.5H9V15H3.5V9H9z"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>'
  };
  const ic = (n, cls) => '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[n] || '') + '</svg>';

  // ── 화면 이동 ──
  const stack = [];
  let cur = null;
  let homeP = {}; // v64.52 첫 화면에서 고른 달은 다른 화면에 다녀와도 그대로(앱을 새로 열거나 로그아웃하면 이번 달)
  function go(name, p, opt) {
    if (cur && !(opt && opt.replace)) stack.push(cur);
    cur = { name, p: p || {} };
    render(opt && opt.back ? -1 : 1);
  }
  function back() {
    if (closeTop()) return;
    if (!stack.length) { if (cur && cur.name !== 'home') { cur = { name: 'home', p: homeP }; render(-1); } return; }
    cur = stack.pop(); render(-1);
  }
  function home() { stack.length = 0; cur = { name: 'home', p: homeP }; render(-1); }
  function refresh() { render(0); }
  function render(dir) {
    const sc = GC.screens[cur.name];
    if (cur.name === 'home') homeP = cur.p; else if (cur.name === 'welcome') homeP = {};
    const v = $('#view');
    const head = cur.name === 'home' ? '' :
      '<header class="bar"><button class="bar-b" data-act="back" aria-label="뒤로">' + ic('back') + '</button>' +
      '<h1 class="bar-t">' + esc(typeof sc.title === 'function' ? sc.title(cur.p) : sc.title) + '</h1>' +
      '<button class="bar-b" data-act="home" aria-label="처음 화면">' + ic('store') + '</button></header>';
    v.innerHTML = head + '<div class="scr scr-' + cur.name + '">' + sc.render(cur.p) + '</div>';
    v.className = dir > 0 ? 'in-r' : dir < 0 ? 'in-l' : '';
    requestAnimationFrame(() => requestAnimationFrame(() => { v.className = ''; }));
    if (dir) window.scrollTo(0, 0);
    if (sc.mount) sc.mount($('.scr', v), cur.p);
  }
  function current() { return cur; }

  // ── 아래 서랍 ──
  function sheet(html, opt) {
    opt = opt || {};
    const el = document.createElement('div');
    el.className = 'sh-wrap';
    el.innerHTML = '<div class="sh-dim" data-act="sheet-close"></div><section class="sh" role="dialog" aria-modal="true">' +
      '<div class="sh-grip"></div>' + (opt.title || opt.close !== false ? '<div class="sh-head' + (opt.title ? '' : ' x-only') + '"><h2>' + esc(opt.title || '') + '</h2><button class="bar-b" data-act="sheet-close" aria-label="닫기">' + ic('close') + '</button></div>' : '') +
      '<div class="sh-body">' + html + '</div></section>';
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('on'));
    el.addEventListener('click', (e) => { if (e.target.closest('[data-act="sheet-close"]')) closeSheet(el); });
    // 접근성: 열면 창 안으로 포커스, Tab 은 창 안에서만 돌고, Esc 로 닫고, 닫으면 연 버튼으로 돌아감
    el._opener = document.activeElement;
    const sh = el.querySelector('.sh'); sh.setAttribute('tabindex', '-1');
    const foc = () => Array.prototype.filter.call(sh.querySelectorAll('button,a[href],input,textarea,select,[tabindex="0"]'), (x) => !x.disabled && x.offsetParent !== null);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeSheet(el); return; }
      if (e.key !== 'Tab') return; const f = foc(); if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
    dragClose(el, sh);
    if (opt.mount) opt.mount(el.querySelector('.sh-body'), el);
    // 첫 포커스는 덧붙인 × 말고 본문 첫 칸부터(예전 그대로)
    setTimeout(() => { if (el.isConnected && !sh.contains(document.activeElement)) { const f = foc(); (f.find((x) => !x.closest('.sh-head.x-only')) || f[0] || sh).focus({ preventScroll: true }); } }, 30);
    return el;
  }
  // v64.6: 모든 시트에 우측 상단 × (제목 없으면 × 만, opt.close === false 일 때만 뺌)
  // v64.5 아래로 끌어 닫기: 손잡이에서, 또는 본문이 맨 위일 때 아래로 당기면 시트가 따라 내려오고
  // 시트 높이 22% 이상 또는 빠르게 튕기면 closeSheet()로 닫는다. 위로·옆으로 움직이면 평소처럼 스크롤.
  // 터치는 touch 이벤트(touchmove 를 막아야 브라우저 스크롤·당겨서 새로고침이 끼어들지 않음), 마우스는 pointer 이벤트.
  function dragClose(el, sh) {
    const dim = el.querySelector('.sh-dim');
    let on = false, mode = '', y0 = 0, x0 = 0, t0 = 0, dy = 0;
    const start = (y, x, t, target) => {
      on = false;
      if (!target.closest || target.closest('input,textarea,select,[contenteditable="true"]')) return false;
      if (!target.closest('.sh-grip')) for (let n = target; n && n !== el; n = n.parentElement) if (n.scrollTop > 0) return false; // 안쪽이 스크롤된 상태면 스크롤 우선
      on = true; mode = ''; y0 = y; x0 = x; t0 = t; dy = 0; return true;
    };
    const move = (y, x) => {
      if (!on) return false;
      const d = y - y0, dx = x - x0;
      if (!mode) { if (!d && !dx) return false; mode = d > 0 && d >= Math.abs(dx) ? 'drag' : 'skip'; if (mode === 'drag') sh.style.transition = 'none'; }
      if (mode !== 'drag') return false;
      dy = Math.max(0, d); sh.style.transform = 'translateY(' + dy + 'px)'; if (dim) dim.style.opacity = String(Math.max(0, 1 - dy / (sh.offsetHeight || 1)));
      return true;
    };
    const end = (t) => {
      if (!on) return; on = false; if (mode !== 'drag') return; mode = '';
      sh.style.transition = ''; sh.style.transform = ''; if (dim) dim.style.opacity = '';
      if (dy > 6) { const stop = (e) => { e.stopPropagation(); e.preventDefault(); }; el.addEventListener('click', stop, true); setTimeout(() => el.removeEventListener('click', stop, true), 60); } // 끈 뒤 손 뗀 자리의 버튼이 눌리지 않게
      if (dy > sh.offsetHeight * 0.22 || (dy > 40 && dy / Math.max(1, t - t0) > 0.6)) closeSheet(el);
    };
    sh.addEventListener('touchstart', (e) => { if (e.touches.length === 1) start(e.touches[0].clientY, e.touches[0].clientX, e.timeStamp, e.target); else on = false; }, { passive: true });
    sh.addEventListener('touchmove', (e) => { if (e.touches.length === 1 && move(e.touches[0].clientY, e.touches[0].clientX) && e.cancelable) e.preventDefault(); }, { passive: false });
    sh.addEventListener('touchend', (e) => end(e.timeStamp)); sh.addEventListener('touchcancel', (e) => end(e.timeStamp));
    sh.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0) start(e.clientY, e.clientX, e.timeStamp, e.target); });
    sh.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && move(e.clientY, e.clientX)) { try { sh.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ } e.preventDefault(); } });
    sh.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') end(e.timeStamp); });
    sh.addEventListener('pointercancel', (e) => { if (e.pointerType === 'mouse') end(e.timeStamp); });
  }
  function closeSheet(el) {
    el = el || $$('.sh-wrap:not(.closing)').pop(); if (!el) return false;
    el.classList.remove('on'); el.classList.add('closing'); const op = el._opener; setTimeout(() => { el.remove(); if (GC.cloud) GC.cloud.flushRefresh(); }, 260);
    if (op && op.focus && document.contains(op) && !document.querySelector('.sh-wrap:not(.closing)')) { try { op.focus({ preventScroll: true }); } catch (e) { /* 무시 */ } } return true;
  }
  function closeTop() {
    if (!$('#iv').hidden) { ivClose(); return true; }
    if ($$('.sh-wrap:not(.closing)').length) { closeSheet(); return true; }
    return false;
  }

  // ── 알림 ──
  let tt = 0;
  function toast(msg, action) {
    const t = $('#toast');
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (action ? '<button data-act="toast">' + esc(action.label) + '</button>' : '');
    t.classList.add('on');
    t.onclick = (e) => { if (e.target.closest('[data-act="toast"]')) { action.run(); t.classList.remove('on'); } };
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), Math.max(action ? 9000 : 4500, String(msg).length * 130));
  }

  // v64.28 방금 한 일을 한 번에 되돌리는 알림 (undo = st.track(...).undo)
  function undoToast(msg, undo) { toast(msg, undo && { label: '되돌리기', run: () => { undo(); refresh(); setTimeout(() => toast('되돌렸어요'), 0); } }); }

  // 브라우저 확인창 대신 쓰는 확인 서랍
  function confirmBox(msg, yes, no, cb, danger) {
    const el = sheet('<p class="cf-msg">' + esc(msg) + '</p><div class="row2"><button class="btn ghost" data-cf="0">' + esc(no || '아니요') + '</button><button class="btn ' + (danger ? 'danger' : 'pri') + '" data-cf="1">' + esc(yes || '네') + '</button></div>');
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-cf]'); if (!b) return; closeSheet(el); if (b.dataset.cf === '1') cb(); });
  }

  // ── 인터뷰 엔진 ──
  // flow = { name, form, steps:[{name, q(f), lead?(f), body(f), check?(f), skip?, auto?, when?(f), next?, click?(e,f), live?(el,f)}], finish(f), last? }
  let F = null;
  function steps() { return F.steps.filter((s) => !s.when || s.when(F.form)); }
  function ask(flow) {
    F = Object.assign({ i: 0 }, flow); F.form = F.form || {};
    const iv = $('#iv'); iv.hidden = false;
    requestAnimationFrame(() => iv.classList.add('on'));
    document.body.classList.add('locked');
    ivRender(1);
  }
  function ivRender(dir) {
    const list = steps(); const st = list[F.i]; const f = F.form;
    $('#ivName').textContent = st.name || F.name || '';
    $('#ivNo').textContent = (F.i + 1) + ' / ' + list.length;
    $('#ivBar').style.width = ((F.i + 1) / list.length * 100) + '%';
    $('#ivBack').style.visibility = F.i > 0 ? 'visible' : 'hidden';
    $('#ivSkip').hidden = !st.skip; $('#ivSkip').textContent = typeof st.skip === 'string' ? st.skip : '나중에';
    ivNav(true);
    $('#ivErr').textContent = '';
    const body = $('#ivStep');
    const q = typeof st.q === 'function' ? st.q(f) : st.q;
    const lead = st.lead ? (typeof st.lead === 'function' ? st.lead(f) : st.lead) : '';
    let wi = 0; const qh = String(q).split('<br>').map((part) => { const h = u.reveal(part, wi); wi += part.trim().split(/\s+/).length; return h; }).join('<br>');
    body.innerHTML = '<h2 class="iv-q">' + qh + '</h2>' + (lead ? '<p class="iv-lead">' + esc(lead) + '</p>' : '') + '<div class="iv-body">' + (st.body ? st.body(f) : '') + '</div>';
    body.className = 'iv-step ' + (dir < 0 ? 'from-l' : 'from-r');
    requestAnimationFrame(() => requestAnimationFrame(() => body.classList.remove('from-l', 'from-r')));
    if (st.live) st.live(body, f);
    const first = body.querySelector('input.iv-in:not([type=date]),textarea.iv-in');
    if (first && !('ontouchstart' in window)) setTimeout(() => first.focus({ preventScroll: true }), 120);
    $('#ivScroll').scrollTop = 0;
  }
  // 다음 버튼 글자 · 보이기 — 그릴 때뿐 아니라 입력 · 고르기마다 다시 계산(인터뷰 공통).
  // check() 는 새 항목을 저장하는 등 부작용이 있어 그릴 때만 부르고, 입력 중에는 next · showNext(함수)만 다시 본다.
  function ivNav(render) {
    if (!F) return; const list = steps(); const st = list[F.i]; if (!st) return; const f = F.form; const nx = $('#ivNext');
    nx.textContent = st.next ? st.next(f) : F.i === list.length - 1 ? (F.last || '마치기') : '다음';
    if (typeof st.showNext === 'function') nx.hidden = !st.showNext(f);
    else if (render) nx.hidden = (st.showNext === false || (st.auto === true && !st.showNext)) && !(st.check && !st.check(f));
  }
  function ivNext(skip) {
    const list = steps(); const st = list[F.i]; const f = F.form;
    if (skip && st.skipKeys) st.skipKeys.forEach((k) => { delete f[k]; });
    if (!skip && st.check) { const err = st.check(f); if (err) { $('#ivErr').textContent = err; $('#ivStep').classList.add('shake'); setTimeout(() => $('#ivStep').classList.remove('shake'), 400); return; } }
    if (F.i < list.length - 1) { F.i++; ivRender(1); return; }
    const flow = F; ivHide(); flow.finish(f);
  }
  function ivPrev() { if (F.i > 0) { F.i--; ivRender(-1); } }
  function ivHide() {
    const iv = $('#iv'); iv.classList.remove('on'); document.body.classList.remove('locked');
    setTimeout(() => { iv.hidden = true; if (GC.cloud) GC.cloud.flushRefresh(); }, 280); F = null;
  }
  function ivClose() {
    if (!F) return;
    const dirty = Object.keys(F.form).some((k) => !(F.keep || []).includes(k) && F.form[k] !== '' && F.form[k] != null);
    if (dirty && !F.noAsk && !(steps()[F.i] || {}).noAsk) confirmBox('적던 내용은 사라져요. 그만 적을까요?', '그만 적기', '계속 적기', ivHide);
    else ivHide();
  }
  function ivSet(k, v) { if (F) F.form[k] = v; }
  function ivGo(i) { if (F) { F.i = i; ivRender(1); } }
  function ivGoName(n) { if (!F) return; const i = steps().findIndex((x) => x.name === n); if (i >= 0) { F.i = i; ivRender(-1); } }

  function bindIv() {
    const iv = $('#iv');
    $('#ivBack').onclick = ivPrev;
    $('#ivClose').onclick = ivClose;
    $('#ivNext').onclick = () => ivNext(false);
    $('#ivSkip').onclick = () => ivNext(true);
    const onField = (e) => {
      if (!F) return; const k = e.target.dataset.k; if (!k) return;
      let v = e.target.value;
      if (e.target.dataset.num != null) { const n = +v.replace(/\D/g, '') || 0; e.target.value = n ? n.toLocaleString('ko-KR') : ''; v = n; }
      if (F.form[k] === v) { ivNav(false); return; }
      F.form[k] = v; $('#ivErr').textContent = '';
      const st = steps()[F.i]; if (st.live) st.live($('#ivStep'), F.form);
      ivNav(false);
    };
    // 한글 조합 중에도 버튼 글자가 바로 따라오게: input 말고 조합 · change 때도 같은 처리
    ['input', 'change', 'compositionstart', 'compositionupdate', 'compositionend'].forEach((t) => iv.addEventListener(t, onField));
    iv.addEventListener('click', (e) => {
      if (!F) return;
      const st = steps()[F.i];
      const p = e.target.closest('[data-pick]');
      if (p) {
        const r = p.dataset.val; const val = r === 'true' ? true : r === 'false' ? false : r;
        F.form[p.dataset.pick] = val;
        $$('[data-pick="' + p.dataset.pick + '"]', iv).forEach((b) => b.setAttribute('aria-pressed', String(b === p)));
        $('#ivErr').textContent = '';
        if (st.onPick) st.onPick(F.form, p.dataset.pick, val);
        if (st.live) st.live($('#ivStep'), F.form);
        ivNav(false);
        if (st.auto && (st.auto === true || st.auto(F.form, p.dataset.pick, val))) { const at = F.i; setTimeout(() => { if (F && F.i === at) ivNext(false); }, 260); }
        return;
      }
      const m = e.target.closest('[data-multi]');
      if (m) {
        const k = m.dataset.multi; const v = m.dataset.val; const arr = F.form[k] = (F.form[k] || []).slice();
        const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v);
        m.setAttribute('aria-pressed', String(i < 0));
        if (st.live) st.live($('#ivStep'), F.form);
        ivNav(false); return;
      }
      if (st.click) { st.click(e, F.form); ivNav(false); }
    });
    iv.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.matches('input.iv-in')) { e.preventDefault(); ivNext(false); }
    });
    // 금액 판: 실제 키보드 숫자도 받음
    document.addEventListener('keydown', (e) => {
      if (!F) { if (e.key === 'Escape') back(); return; }
      if (e.key === 'Escape') { ivClose(); return; }
      const pad = $('#ivStep .kp'); if (!pad || e.target.matches('input,textarea')) return;
      if (/^\d$/.test(e.key)) { kpPress(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { kpPress('del'); e.preventDefault(); }
      else if (e.key === 'Enter') { ivNext(false); e.preventDefault(); }
    });
  }

  // 금액 판
  function amountPad(f, key) {
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'del'];
    return '<div class="amt"><div class="amt-n"><span id="kpN">' + (f[key] ? u.comma(f[key]) : '0') + '</span><small>원</small></div>' +
      '<div class="amt-r" id="kpR">' + (f[key] ? esc(u.readWon(f[key])) : '금액을 눌러 주세요') + '</div></div>' +
      '<div class="quick">' + [[10000, '+1만'], [50000, '+5만'], [100000, '+10만'], [1000000, '+100만']].map(([v, l]) => '<button type="button" data-kp="+' + v + '">' + l + '</button>').join('') + '</div>' +
      '<div class="kp" data-key="' + key + '">' + keys.map((k) => '<button type="button" data-kp="' + k + '" aria-label="' + (k === 'del' ? '지우기' : k) + '">' + (k === 'del' ? ic('back') : k) + '</button>').join('') + '</div>';
  }
  function kpPress(k) {
    if (!F) return; const pad = $('#ivStep .kp'); if (!pad) return; const key = pad.dataset.key;
    let s = String(F.form[key] || '');
    if (k === 'del') s = s.slice(0, -1);
    else if (k[0] === '+') s = String((+s || 0) + +k.slice(1));
    else if ((s + k).length <= 11) s = (s === '0' ? '' : s) + k;
    const n = +s || 0; F.form[key] = n;
    $('#kpN').textContent = u.comma(n);
    $('#kpR').textContent = n ? u.readWon(n) : '금액을 눌러 주세요';
    $('#ivErr').textContent = '';
    const a = $('#ivStep .amt-n'); a.classList.remove('bump'); void a.offsetWidth; a.classList.add('bump');
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-kp]'); if (b && F) kpPress(b.dataset.kp); });

  const pill = (k, v, label, cur, sub) => '<button type="button" class="pill' + (sub ? ' has-sub' : '') + '" data-pick="' + esc(k) + '" data-val="' + esc(v) + '" aria-pressed="' + (String(cur) === String(v)) + '"><span>' + esc(label) + '</span>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</button>';
  const multi = (k, v, label, arr) => '<button type="button" class="pill" data-multi="' + esc(k) + '" data-val="' + esc(v) + '" aria-pressed="' + ((arr || []).includes(v)) + '"><span>' + esc(label) + '</span></button>';

  // 숫자가 차오르는 효과
  function countUp(el, to, fmt) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || (GC.store.S.prefs.motion === false);
    if (reduce) { el.textContent = fmt(to); return; }
    const t0 = performance.now(); const dur = 900;
    const step = (t) => { const k = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); toast(msg || '복사했어요'); }
    catch (e) { sheet('<p class="muted">자동 복사가 막혀 있어요. 아래 글을 길게 눌러 복사해 주세요.</p><textarea class="ta" readonly rows="8">' + esc(text) + '</textarea>', { title: '복사하기' }); }
  }

  // 휴대폰 뒤로 단추: 앱 밖으로 나가지 말고 한 단계씩 돌아오기 (홈에서 아무것도 안 열려 있을 때만 나감)
  const canBack = () => !$('#iv').hidden || !!document.querySelector('.sh-wrap:not(.closing)') || stack.length || (cur && cur.name !== 'home');
  function arm() { try { history.pushState({ gc: 1 }, ''); } catch (e) { /* 파일로 열었을 때 등 */ } }
  window.addEventListener('popstate', () => { if (canBack()) { back(); arm(); } });
  arm();

  const google = () => (window.soloSns && soloSns.google ? soloSns.google() : ''); // v64.39 구글 G 로고(그림은 soloSns.js 한 곳)
  GC.ui = { ic, google, go, back, home, refresh, current, sheet, closeSheet, toast, undoToast, confirmBox, ask, ivSet, ivGo, ivGoName, ivNext, bindIv, amountPad, pill, multi, countUp, copy };
})(window.GC);
