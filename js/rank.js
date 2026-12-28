/* 가게콕핏 v64 — 계급 띠(홈 맨 위) · 「내 계급」 화면
   계산 · 저장 · 공유 · 결제는 모두 soloInvite.js 그대로 (2D · 3D 와 같은 membership/main). 여기는 그리기만.
   계급장: 훈련병 발바닥 → 이병~병장 막대 → 하사~상사 꺾쇠 → 소위~대위 다이아 → 소령~대령 무궁화 → 준장~대장 별 → 대통령 왕관·월계관 */
(function (GC) {
  'use strict';
  const ui = GC.ui; const u = GC.u; const { esc } = u; const ic = ui.ic;
  const I = () => window.soloInvite;
  const B = () => GC.bridge;
  const DAY = 864e5;
  let preview = null; // ?testgate=1 미리보기 상태 { m, pocket, key } — 화면만, 저장 0

  // ── 계급장 그림 ──
  const tier = (i) => i === 0 ? 'paw' : i <= 4 ? 'bar' : i <= 7 ? 'chev' : i <= 10 ? 'dia' : i <= 13 ? 'flow' : i <= 17 ? 'star' : 'pres';
  const f1 = (n) => n.toFixed(1);
  function starP(cx, cy, r) { let d = ''; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.45 : r; d += (k ? 'L' : 'M') + f1(cx + q * Math.cos(a)) + ' ' + f1(cy + q * Math.sin(a)); } return d + 'Z'; }
  function row(k, gap, draw) { let s = ''; const w = (k - 1) * gap; for (let j = 0; j < k; j++) s += draw(24 - w / 2 + j * gap, 24); return s; }
  function stack(k, gap, draw) { let s = ''; const top = 24 - (k - 1) * gap / 2; for (let j = 0; j < k; j++) s += draw(top + j * gap); return s; }
  function ins(i, px) {
    const t = tier(i); let bg = '#efe7d8', ring = '#b89a6a', body = '';
    if (t === 'paw') { bg = '#f6f2ea'; body = '<ellipse cx="24" cy="29.5" rx="7.6" ry="6.2" fill="#a5824f"/>' + [[14.6, 20.5], [19.8, 14.6], [28.2, 14.6], [33.4, 20.5]].map(([x, y]) => '<ellipse cx="' + x + '" cy="' + y + '" rx="3.3" ry="4.1" fill="#a5824f"/>').join(''); }
    else if (t === 'bar') body = stack(i, 6.2, (y) => '<rect x="13" y="' + f1(y - 1.8) + '" width="22" height="3.6" rx="1.8" fill="#8a6b3c"/>');
    else if (t === 'chev') { bg = '#f6e3d3'; body = stack(i - 4, 6.4, (y) => '<path d="M14 ' + f1(y - 3) + 'L24 ' + f1(y + 3) + 'L34 ' + f1(y - 3) + '" fill="none" stroke="#8a6b3c" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'); }
    else if (t === 'dia') { bg = '#efe3c9'; body = row(i - 7, 11, (x, y) => '<path d="M' + x + ' ' + (y - 6.5) + 'L' + (x + 5) + ' ' + y + 'L' + x + ' ' + (y + 6.5) + 'L' + (x - 5) + ' ' + y + 'Z" fill="#c4a66f" stroke="#7d6136" stroke-width="1.2"/>'); }
    else if (t === 'flow') { bg = '#e9dcc0'; body = row(i - 10, 12, (x, y) => { let s = ''; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 5; s += '<circle cx="' + f1(x + 3.1 * Math.cos(a)) + '" cy="' + f1(y + 3.1 * Math.sin(a)) + '" r="2.6" fill="#a5824f"/>'; } return s + '<circle cx="' + x + '" cy="' + y + '" r="1.5" fill="#f6f2ea"/>'; }); }
    else if (t === 'star') { bg = '#1e1c18'; ring = '#caa45a'; const n = i - 13; body = n === 4 ? [[18, 18], [30, 18], [18, 30], [30, 30]].map(([x, y]) => '<path d="' + starP(x, y, 5.2) + '" fill="#e3c27a"/>').join('') : row(n, n === 3 ? 11 : 12, (x, y) => '<path d="' + starP(x, y, n === 1 ? 8 : 5.6) + '" fill="#e3c27a"/>'); }
    else {
      bg = '#1e1c18'; ring = '#e3c27a';
      const leaf = (a, cx) => { const r = a * Math.PI / 180, x = 24 + 15.5 * Math.cos(r), y = 25 + 15.5 * Math.sin(r); return '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="1.9" ry="3.7" fill="#caa45a" transform="rotate(' + (a + (cx < 24 ? 0 : 180)) + ' ' + f1(x) + ' ' + f1(y) + ')"/>'; };
      body = [130, 152, 174, 196, 218].map((a) => leaf(a, 0)).join('') + [50, 28, 6, -16, -38].map((a) => leaf(a, 48)).join('') +
        '<path d="M16.5 29L18 19.5L21.8 24.5L24 16.5L26.2 24.5L30 19.5L31.5 29Z" fill="#e3c27a"/><rect x="16.5" y="30" width="15" height="2.8" rx="1" fill="#e3c27a"/><circle cx="24" cy="15.6" r="1.4" fill="#f6e7bf"/>';
    }
    return '<svg class="rk-svg" viewBox="0 0 48 48" width="' + px + '" height="' + px + '" aria-hidden="true" focusable="false"><circle cx="24" cy="24" r="22.5" fill="' + bg + '" stroke="' + ring + '" stroke-width="1.5"/>' +
      (t === 'star' || t === 'pres' ? '<circle cx="24" cy="24" r="19.6" fill="none" stroke="' + ring + '" stroke-opacity=".45" stroke-width=".8"/>' : '') + body + '</svg>';
  }

  // ── 지금 상태 ──
  function state() {
    if (preview) return { kind: 'live', m: preview.m, pocket: preview.pocket };
    if (GC.store.S && GC.store.S.demo) return { kind: 'demo' };
    if (!B() || !B().live()) return { kind: 'local' };
    const m = I() && I().membership; if (!m) return { kind: 'loading' };
    return { kind: 'live', m, pocket: B().pocketMode() };
  }
  function info(m, pocket) {
    const inv = I(); const n = (m && m.inviteCount) || 0; const r = inv.rankOf(n, m && m.paidRank);
    const idx = inv.RANKS.findIndex((x) => x[0] === r.name);
    const pb = m ? inv.planBadge(m, Date.now(), pocket) : { kind: 'none', text: '' };
    const kind = pb.kind === 'days' && parseInt(pb.text, 10) <= 3 ? 'soon' : pb.kind;
    return { r, idx, n, pb, kind };
  }
  const ro = (w) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; const j = c >= 0 && c < 11172 ? c % 28 : 0; return w + (j === 0 || j === 8 ? '로' : '으로'); };

  // ── 계급 띠 ──
  function stripParts() {
    const s = state(); const inv = I(); if (!inv) return { html: '', label: '' };
    const mid = (name, pct, next) => '<span class="rk-mid"><b class="rk-name">' + esc(name) + '</b><span class="rk-bar"><i style="--w:' + pct + '%"></i></span><span class="rk-next">' + esc(next) + '</span></span>';
    const plan = (t, k) => t ? '<span class="rk-plan" data-kind="' + k + '">' + esc(t) + '</span>' : '';
    if (s.kind === 'demo') return { tier: 'paw', html: '<span class="rk-ins">' + ins(0, 44) + '</span>' + mid('훈련병 체험', 0, '로그인하면 내 계급이 생겨요') + (B() && B().pocketMode() ? plan(I().planBadge({}, Date.now(), true).text, 'free') : plan('견본', 'demo')), label: '계급 훈련병 체험, 견본 가게 — 내 계급 열기' };
    if (s.kind === 'local') return { tier: 'paw', html: '<span class="rk-ins">' + ins(0, 44) + '</span>' + mid('훈련병', 0, '로그인하면 계급이 생겨요'), label: '로그인하면 계급이 생겨요 — 내 계급 열기' };
    if (s.kind === 'loading') return { tier: 'paw', html: '<span class="rk-ins sk"></span><span class="rk-mid"><b class="rk-name">계급 불러오는 중</b><span class="rk-bar"><i></i></span></span>', label: '계급을 불러오는 중 — 내 계급 열기' };
    const x = info(s.m, s.pocket);
    return { tier: tier(x.idx), html: '<span class="rk-ins">' + ins(x.idx, 44) + '</span>' + mid(x.r.name, x.r.pct, x.r.next ? x.r.next + '까지 ' + x.r.left + '명' : '가장 높은 계급이에요') + plan(x.pb.text, x.kind),
      label: '계급 ' + x.r.name + (x.pb.text ? ', 이용권 ' + x.pb.text : '') + ' — 내 계급 열기' };
  }
  function topHtml(name, demo) {
    const p = stripParts();
    return '<section class="rk-top"><div class="rk-row"><b class="rk-store">' + esc(name) + '</b>' + (demo ? '<span class="demo-badge">견본</span>' : '') +
      '<button class="bar-b" data-act="go" data-to="settings" aria-label="설정">' + ic('gear') + '</button></div>' +
      '<button class="rk-strip" data-act="rank" data-rk-strip data-tier="' + p.tier + '" aria-label="' + esc(p.label) + '">' + p.html + ic('chev') + '</button></section>';
  }
  function paintStrip() {
    const p = stripParts();
    document.querySelectorAll('[data-rk-strip]').forEach((b) => { b.innerHTML = p.html + ic('chev'); b.dataset.tier = p.tier; b.setAttribute('aria-label', p.label); });
  }

  // ── 진급 · 새 친구 알림 (이 기기에서 마지막으로 본 계급과 견줌) ──
  function promo() {
    const s = state(); if (s.kind !== 'live' || preview) return;
    const c = B().live(); if (!c) return;
    const x = info(s.m, s.pocket); const k = 'gcc.rankSeen:' + c.user.uid;
    let old = null; try { old = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { /* 무시 */ }
    if (old && old.i === x.idx && old.n === x.n) return;
    try { localStorage.setItem(k, JSON.stringify({ i: x.idx, n: x.n })); } catch (e) { /* 무시 */ }
    if (!old) return;
    const more = x.n - old.n;
    if (x.idx > old.i) celebrate(x.idx, x.r.name, more > 0 ? '친구 ' + x.n + '명이 함께해요 · 무료 기간이 7일씩 늘었어요' : '평생이용 고맙습니다 · 이제 계속 무료예요');
    else if (more > 0) ui.toast('친구 ' + more + '명이 들어왔어요 · 무료 기간 +' + (7 * more) + '일');
  }
  function celebrate(idx, name, msg) {
    ui.sheet('<div class="rk-cele">' + ins(idx, 112) + '<p><span class="rk-stamp">진급</span></p><h2>' + esc(ro(name)) + ' 진급했어요</h2><p class="muted">' + esc(msg) + '</p>' +
      '<button class="btn pri block" data-act="sheet-close" style="margin-top:20px">고마워요</button></div>');
  }

  // ── 「내 계급」 화면 ──
  const TESTS = [['훈련병', { inviteCount: 0, freeUntil: 20 }], ['일병 · 2일', { inviteCount: 2, freeUntil: 2 }], ['준장', { inviteCount: 50, freeUntil: 40 }], ['대통령', { inviteCount: 150, lifetimeFree: true, presidentGranted: true }],
    ['평생', { inviteCount: 3, isMaster: true, lifetimeFree: true }], ['용돈', { inviteCount: 1, freeUntil: 5 }, true], ['오늘 만료', { inviteCount: 1, freeUntil: 0.1 }], ['만료', { inviteCount: 1, freeUntil: -1 }]];
  // 코드 칸 둘(무료코드 · 가족·친지 평생코드). 로그인 전에도 보여 주고, 넣으면 로그인 안내가 나온다. ?code= 로 온 코드는 미리 채움
  const codeBox = (id, label, ph, aria, val) => '<details class="rk-have"' + (val ? ' open' : '') + '><summary>' + label + '</summary><div class="rk-in"><input id="' + id + '" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="' + ph + '" aria-label="' + aria + '" value="' + esc(val) + '"><button class="btn sm pri" data-rk="reg">등록</button></div></details>';
  const codeForms = () => codeBox('rkCode', '코드가 있어요', '예: COCKPIT2027', '코드 입력', I().preCode || '') + codeBox('rkFamily', '💛 가족·친지 평생코드가 있어요', '평생코드를 입력해 주세요', '평생코드 입력', '') +
    (I().lockMsg ? '<p class="muted small" role="status">' + esc(I().lockMsg) + '</p>' : ''); // v64.41 연속 오입력 잠금 안내
  GC.screens.rank = {
    title: '내 계급',
    render() {
      const inv = I(); if (!inv) return '<p class="empty">잠시 뒤 다시 열어 주세요.</p>';
      const s = state(); const m = s.m || null; const x = info(m, s.pocket);
      const life = m && (m.lifetime || m.lifetimeFree || m.isMaster);
      const sub = !m ? (s.kind === 'demo' ? '견본에서는 계급이 오르지 않아요. 로그인하면 내 계급이 생겨요.' : s.kind === 'loading' ? '계급을 불러오는 중이에요…' : '로그인하면 내 계급이 생기고, 친구를 초대할 때마다 올라가요.')
        : '친구 ' + x.n + '명 초대 · ' + (x.r.next ? x.r.next + '까지 ' + x.r.left + '명 남았어요' : '가장 높은 계급이에요. 고맙습니다, 대통령님 🏆');
      let h = '<div class="rk-hero"><div class="rk-ring" style="--p:' + (m ? x.r.pct : 0) + '"><div class="rk-hole">' + ins(x.idx, 96) + '</div></div><h2 class="rk-h">' + esc(x.r.name) + '</h2><p class="rk-sub">' + esc(sub) + '</p></div>' +
        '<div class="rk-ladder" role="list" aria-label="계급 순서">' + inv.RANKS.map((r, i) => '<div role="listitem" class="rk-step ' + (i < x.idx ? 'past' : i === x.idx ? 'cur' : '') + '"' + (i === x.idx ? ' aria-current="true"' : '') + '>' + ins(i, 34) + '<span>' + r[0] + '</span><small>' + (i ? r[1] + '명' : '시작') + '</small></div>').join('') + '</div>';
      if (m) {
        const fu = m.freeUntil || 0;
        const line = life ? '평생 무료로 쓰고 계세요' : s.pocket ? '용돈기입장은 계속 무료예요' : fu > Date.now() ? inv.fmtDate(fu) + '까지 무료예요' : '무료 기간이 끝났어요 · 무료코드를 넣으면 14일, 친구 1명을 초대하면 7일이 더 붙어요';
        const code = preview ? 'KOK-TEST' : inv.myCode;
        h += '<div class="rk-plancard"><span class="rk-plan" data-kind="' + x.kind + '">' + esc(x.pb.text) + '</span><p>' + esc(line) + '</p></div>' +
          '<button class="btn apr block" data-rk="share"' + (code ? '' : ' disabled') + '>' + ic('people') + ' 카톡·문자로 친구 초대하기</button>' +
          '<p class="muted small" style="text-align:center;margin:8px 0 0">친구가 링크로 들어와 시작하면 둘 다 7일씩 더 받아요</p>' +
          '<div class="rk-code"><span>내 초대 코드</span>' + (code ? '<b>' + esc(code) + '</b><button class="btn sm ghost" data-rk="copy">복사</button>' : '<b class="rk-wait">코드 준비 중이에요</b>') + '</div>' +
          codeForms() +
          '<div class="rk-life">' + (life ? '<p><b>👑 평생 이용 중이에요</b></p>' : '<p><b>👑 평생이용 9,900원</b> · 바로 대통령 진급</p>' + '<p class="rk-terms">' + esc(inv.LIFETIME_TERMS || '') + '</p>' +
            (inv.canBuy() ? '<button class="btn pri block" data-rk="buy">9,900원 결제하기</button>' : '<p class="muted small">Play 스토어 앱에서 열면 결제할 수 있어요</p>')) +
          '<p class="small" style="margin:12px 0 0"><button class="link" data-rk="restore">구매 복원</button> <span class="muted">· 근태앱 이용권은 따로예요</span></p></div>';
      } else if (s.kind === 'local') h += '<button class="btn pri block" data-rk="login" style="margin:20px 0 8px">' + GC.ui.google() + '구글로 로그인하기</button>' + (window.soloSns ? soloSns.button('data-act="login-kakao"') : '');
      if (!m && s.kind !== 'loading') h += codeForms();
      if (inv.test) h += '<div class="rk-test"><div class="sec-label">미리보기 · 저장 안 해요</div><div class="rk-tests">' + TESTS.map((t, i) => '<button data-rk="t" data-i="' + i + '" aria-pressed="' + (preview && preview.key === i ? 'true' : 'false') + '">' + t[0] + '</button>').join('') +
        '<button data-rk="t" data-i="-1">실제 상태</button></div><button class="btn sm ghost" data-rk="gate">잠금 화면 미리보기</button></div>';
      return h;
    },
    mount(el, p) {
      const inv = I(); if (!inv) return;
      if (!p.loaded && !preview && B() && B().live()) { p.loaded = 1; inv.refresh(); inv.probe(); } // 다시 그릴 때마다 부르면 paint → 다시 그리기가 돌고 돎
      const cur = el.querySelector('.rk-step.cur'); if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
      el.querySelectorAll('.rk-in input').forEach((x) => x.addEventListener('keydown', (e) => { if (e.key === 'Enter') x.parentElement.querySelector('[data-rk="reg"]').click(); }));
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-rk]'); if (!b) return; const k = b.dataset.rk;
        if (preview && /^(share|copy|reg|buy|restore)$/.test(k)) { ui.toast('미리보기에서는 저장하지 않아요'); return; }
        if (k === 'share') inv.share();
        else if (k === 'copy') ui.copy(inv.myCode, '초대 코드를 복사했어요');
        else if (k === 'reg') { const out = { textContent: '', dataset: {} }; b.disabled = true; inv.register(b.parentElement.querySelector('input').value, out).finally(() => { b.disabled = false; if (out.textContent) ui.toast(out.textContent); }); }
        else if (k === 'buy') inv.onLifetimePurchase();
        else if (k === 'restore') inv.restoreLifetime();
        else if (k === 'gate') inv.openGate(true);
        else if (k === 'login') GC.app.login();
        else if (k === 't') { const i = +b.dataset.i; const t = TESTS[i];
          preview = t ? { key: i, pocket: !!t[2], m: Object.assign({}, t[1], typeof t[1].freeUntil === 'number' ? { freeUntil: Date.now() + t[1].freeUntil * DAY } : {}) } : null;
          paintStrip(); ui.refresh(); }
      });
    }
  };

  // soloInvite 가 다시 그릴 때마다(읽기 · 코드 · 초대 · 결제 · 복원 뒤) 띠와 화면을 맞춤
  window.addEventListener('kiv:change', () => {
    paintStrip(); promo();
    const c = ui.current(); const a = document.activeElement;
    if (c && c.name === 'rank' && !(a && /^rk(Code|Family)$/.test(a.id))) ui.refresh();
  });

  GC.rank = { ins, topHtml, paintStrip, state, _promo: promo, get preview() { return preview; } };
})(window.GC);
