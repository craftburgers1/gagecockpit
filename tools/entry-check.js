// v63 통합판: 소개(index.html) → 안쪽(app.html = 컨시어지) 진입 회귀 확인. 원래 v62.14 확인(2d.html → app.html 로 옮김) + 예전 화면(2d.html) 진입 규칙.
// v62.14 진입 회귀 확인(Playwright). 실행: 저장소 폴더에서 node tools/entry-check.js [스크린샷 폴더]
// 저장소를 http://localhost:8766/gagecockpit/ 로 직접 띄워(GitHub Pages 와 같은 경로) 아래를 확인한다. 실패가 하나라도 있으면 exit 1.
// ① 새 컨텍스트 / ② /app.html 직접 ③ 재방문(로그인 표시) ④ ?start=1 ⑤ ?by=pickle ⑥ #id_token= ⑦ 입장 뒤 새로고침 ⑧ index↔2d 루프 없음
// + TWA(standalone·android-app 리퍼러) · 3D→2D · ?guide=1 · #features · 로그인 진행 중 · 피클 설치 확인 화면(?intro=1)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8766, BASE = `http://localhost:${PORT}/gagecockpit/`;
const SHOTS = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.css': 'text/css' };
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, BASE).pathname);
  if (!u.startsWith('/gagecockpit/')) { r.writeHead(404); return r.end(); }
  let f = path.join(ROOT, u.slice('/gagecockpit/'.length) || 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const results = [];
const ok = (name, pass, info) => { results.push({ name, pass: !!pass, info }); console.log((pass ? 'PASS ' : 'FAIL ') + name + (info ? '  — ' + info : '')); };
const page = s => s.replace(BASE, '/');

(async () => {
  await new Promise(r => server.listen(PORT, r));
  const b = await chromium.launch();
  async function ctx(opts = {}) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: opts.dpr || 1, locale: 'ko-KR', reducedMotion: opts.reduce ? 'reduce' : 'no-preference' });
    await c.route(opts.cdn ? /^https?:\/\/(?!localhost|cdnjs\.cloudflare\.com|cdn\.tailwindcss\.com|cdn\.jsdelivr\.net)/ : /^https?:\/\/(?!localhost|cdnjs\.cloudflare\.com)/, r => r.abort()); // 바깥 CDN·Firebase 는 끊는다(진입 판단은 첫 인라인 스크립트에서 끝남). 아이콘 글꼴(cdnjs)만 허용
    await c.addInitScript(o => {
      try { localStorage.setItem('soloTourDoneV1', '1'); localStorage.setItem('soloInstallTipSeen', '1'); } catch (e) {}
      if (o.signed) try { localStorage.setItem('soloSignedIn', '1'); localStorage.setItem('firebase:authUser:x:[DEFAULT]', '{}'); } catch (e) {}
      if (o.twa) { // TWA: display-mode standalone + android-app 리퍼러
        const mm = window.matchMedia.bind(window); window.matchMedia = q => /display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} } : mm(q);
        if (!sessionStorage.getItem('__twaRef')) { sessionStorage.setItem('__twaRef', '1'); Object.defineProperty(Document.prototype, 'referrer', { get: () => 'android-app://com.craftburgers.gagecockpit/' }); }
      }
    }, opts);
    return c;
  }
  // 이동 기록(메인 프레임 문서 이동)을 남기며 연다
  async function open(c, url, wait = 1200) {
    const p = await c.newPage(), navs = [];
    p.on('framenavigated', f => { if (f === p.mainFrame()) navs.push(page(f.url())); });
    await p.goto(BASE + url, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await p.waitForTimeout(wait);
    return { p, navs };
  }
  const is2d = u => /\/app\.html/.test(u), isIndex = u => !is2d(u) && /\/(index\.html)?([?#].*)?$/.test(u); // 전체 주소·줄인 주소(/…) 모두
  // 같은 화면 안 주소 정리(replaceState·해시)는 한 번으로 친다 → 화면 순서가 최대 두 칸(예: 2d → index)이면 루프 아님
  const seq = navs => navs.map(u => isIndex(u) ? 'index' : is2d(u) ? '2d' : u).filter((x, i, a) => x !== a[i - 1]);
  const noLoop = navs => seq(navs).length <= 2;

  try {
    // ① 새 컨텍스트로 /
    let c = await ctx(), { p, navs } = await open(c, '');
    ok('① 새 방문 / → 소개에 머묾', isIndex(p.url()) && noLoop(navs), navs.join(' → '));
    const btns = await p.$$eval('a', as => as.filter(a => /무료로 가게콕핏 시작하기/.test(a.textContent)).map(a => a.getAttribute('href')));
    ok('버튼 문구 「무료로 가게콕핏 시작하기」 2곳', btns.length === 2 && btns.every(h => /start=1/.test(h) && /intro=1/.test(h)), btns.join(' , '));
    // v62.17 히어로: h1 두 줄(줄마다 한 줄 그대로) · 리드는 「물가.」 뒤에서만 줄바꿈 · 가로 넘침 0 (390·320)
    // + 로크업·노란 알약 없음 · 본문 390px 3줄 이하 · 첫 화면 안 「가게콕핏」은 워드마크·h1·주 버튼 3곳
    for (const w of [390, 360, 320]) { // v62.26: 360 추가
      await p.setViewportSize({ width: w, height: 844 }); await p.waitForTimeout(150);
      const h = await p.evaluate(() => {
        const n = el => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].map(x => Math.round(x.top))).size; };
        const h1 = [...document.querySelectorAll('.hero h1 > span')], ld = [...document.querySelectorAll('.hero-lead > span')];
        const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t, brand = 0;
        while ((t = tw.nextNode())) if (t.nodeValue.includes('가게콕핏')) { const r = document.createRange(); r.selectNodeContents(t); const b = r.getBoundingClientRect(); if (b.height && b.bottom > 0 && b.top < innerHeight) brand++; }
        return { h1: h1.map(s => s.textContent + ':' + n(s)), lead: ld.map(s => s.textContent + ':' + n(s)), split: ld.length === 2 && ld[1].offsetTop > ld[0].offsetTop, over: document.documentElement.scrollWidth - innerWidth,
          lockup: document.querySelectorAll('.brand-lockup').length, sum: document.querySelectorAll('.hero-sum').length, sub: n(document.querySelector('.hero-sub')), brand };
      });
      ok(`v62.17 히어로 문구·줄 (${w}px)`, h.h1.join('|') === '완전자동 딸깍:1|가계부, 근태앱:1|가게콕핏:1' /* v62.26: 3줄 */ && h.lead.join('|') === '실시간으로 변하는 물가.:1|가계부 작성을 미루면 안 됩니다:1' && h.split && h.over === 0, JSON.stringify(h));
      if (w === 320) { const g = await p.evaluate(() => ({ mark: document.querySelector('.wordmark').getBoundingClientRect().right, cta: document.querySelector('.nav-cta').getBoundingClientRect().left }));
        ok('v62.18 상단 바 겹침 없음 (320px)', g.mark < g.cta, `워드마크 오른쪽 ${g.mark.toFixed(1)} < 알약 왼쪽 ${g.cta.toFixed(1)}`); }
      ok(`v62.17 히어로 중복 제거 (${w}px)`, h.lockup === 0 && h.sum === 0 && h.brand <= 4 /* v62.19: 기존 3곳 + 카드 마무리 1곳까지 */ && (w !== 390 || h.sub <= 3), `lockup ${h.lockup} · sum ${h.sum} · 본문 ${h.sub}줄 · 가게콕핏 ${h.brand}곳`);
    }
    // v62.26: 히어로 3번째 버튼 「근태앱 바로가기」 — 두 버튼 아래 줄 · 보조 버튼과 같은 높이·글자 크기 · 겹침·가로 넘침 0 · 데스크톱도 h1 3줄
    for (const w of [390, 360, 320, 1280]) {
      await p.setViewportSize({ width: w, height: 844 }); await p.waitForTimeout(150);
      const a = await p.evaluate(() => {
        const bs = [...document.querySelectorAll('.hero-actions a.btn')], R = e => e.getBoundingClientRect(), [p1, s1, k] = bs;
        const n = el => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].map(x => Math.round(x.top))).size; };
        return { cnt: bs.length, txt: k && k.textContent.trim(), href: k && k.getAttribute('href'), cls: k && k.className, svg: !!(k && k.querySelector('svg polyline')),
          below: k && R(k).top >= Math.max(R(p1).bottom, R(s1).bottom), same: k && ['minHeight', 'paddingTop', 'fontSize'].every(x => getComputedStyle(k)[x] === getComputedStyle(s1)[x]), // 320px 에선 용돈기입장 문구가 두 줄이라 실제 높이 대신 높이 규칙을 비교
          h1: [...document.querySelectorAll('.hero h1 > span')].map(s => n(s)).join(''), fs: getComputedStyle(document.querySelector('.hero h1')).fontSize, over: document.documentElement.scrollWidth - innerWidth };
      });
      ok(`v62.26 근태앱 버튼·h1 3줄 (${w}px)`, a.cnt === 3 && a.txt === '근태앱 바로가기' && a.href === 'https://craftburgers1.github.io/craftburger/' && a.cls === 'btn btn-secondary' && a.svg && a.below && a.same && a.h1 === '111' && a.over === 0, JSON.stringify(a));
    }
    await p.setViewportSize({ width: 390, height: 844 });
    // ② /app.html 직접
    ({ p, navs } = await open(c, 'app.html'));
    ok('② /app.html 직접 → 소개로', isIndex(p.url()) && noLoop(navs), navs.join(' → '));
    // v63: 예전 화면(2d.html)도 원래 규칙 그대로 — 직접 열면 소개로, ?by=pickle · ?start=1(더 많은 기능에서 옴)은 머묾
    ({ p, navs } = await open(c, '2d.html'));
    ok('v63 /2d.html 직접 → 소개로', isIndex(p.url()) && noLoop(navs), navs.join(' → '));
    ({ p, navs } = await open(c, '2d.html?start=1&open=deco'));
    ok('v63 2d.html?start=1&open=deco → 예전 화면 머묾 · open 지움', /\/2d\.html/.test(p.url()) && !/open=/.test(p.url()), navs.join(' → '));
    ({ p, navs } = await open(c, '2d.html?by=pickle'));
    ok('v63 2d.html?by=pickle → 예전 화면 머묾', /\/2d\.html\?by=pickle/.test(p.url()), navs.join(' → '));
    // #features 쪽 안 이동은 소개에 그대로
    ({ p, navs } = await open(c, '#features'));
    ok('/#features → 소개에 머묾', isIndex(p.url()), navs.join(' → '));
    // ?guide=1 → 소개, 주소에서 guide 지움
    ({ p, navs } = await open(c, 'index.html?guide=1'));
    ok('index.html?guide=1 → 소개 · guide 지움', isIndex(p.url()) && !/guide/.test(p.url()), navs.join(' → '));
    await c.close();

    // ③ 재방문(로그인 표시가 있는 기기) — 웹·홈 화면 앱 모두 소개부터
    c = await ctx({ signed: true });
    ({ p, navs } = await open(c, ''));
    ok('③ 재방문(로그인 표시) / → 소개', isIndex(p.url()) && noLoop(navs), navs.join(' → '));
    ({ p, navs } = await open(c, 'app.html'));
    ok('③ 재방문(로그인 표시) /app.html → 소개', isIndex(p.url()) && noLoop(navs), navs.join(' → '));
    await c.close();

    // ④ ?start=1 (pro·pocket·바로 열기) 통과
    c = await ctx();
    for (const u of ['app.html?mode=pro&start=1', 'app.html?mode=pocket&start=1', 'app.html?start=1']) {
      ({ p, navs } = await open(c, u));
      ok('④ ' + u + ' → 2D 머묾', is2d(p.url()) && noLoop(navs), navs.join(' → '));
    }
    // ⑦ 입장 뒤 새로고침 · 같은 탭에서 ?start 없는 app.html 로 이동해도 머묾
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(800);
    ok('⑦ 입장 뒤 새로고침 → 2D 머묾', is2d(p.url()), page(p.url()));
    await p.goto(BASE + 'app.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(800);
    ok('⑦ 같은 탭 app.html(시작 표시 기억) → 2D 머묾', is2d(p.url()), page(p.url()));
    await c.close();

    // ⑤ ?by=pickle — / 와 /app.html 모두 2D, 피클 확인 화면 없음
    c = await ctx({ signed: true });
    ({ p, navs } = await open(c, '?by=pickle'));
    ok('⑤ /?by=pickle → 2D', is2d(p.url()) && /by=pickle/.test(p.url()) && noLoop(navs), navs.join(' → '));
    ({ p, navs } = await open(c, 'app.html?by=pickle&intro=1', 2500));
    ok('⑤ app.html?by=pickle(&intro=1) → 2D · 확인 화면 없음', is2d(p.url()) && await p.$eval('#v6214Ask', e => e.hidden), navs.join(' → '));
    await c.close();

    // ⑥ # 로그인 복귀(id_token) — / 와 /app.html
    c = await ctx();
    ({ p, navs } = await open(c, 'app.html#id_token=x.y.z&state=abc'));
    ok('⑥ app.html#id_token= → 2D 머묾', is2d(p.url()) && noLoop(navs), navs.join(' → '));
    ({ p, navs } = await open(c, '#id_token=x.y.z&state=abc'));
    ok('⑥ /#id_token= → 2D', is2d(p.url()) && noLoop(navs), navs.join(' → '));
    await c.close();
    // 로그인 진행 중(soloAuthRedirectAt:*) → 2D 머묾
    c = await ctx(); await c.addInitScript(() => localStorage.setItem('soloAuthRedirectAt:[DEFAULT]', JSON.stringify({ at: Date.now() })));
    ({ p, navs } = await open(c, 'app.html'));
    ok('로그인 진행 중 app.html → 2D 머묾', is2d(p.url()), navs.join(' → '));
    await c.close();

    // 3D → 2D 이동(새 탭에서 3D 를 바로 연 경우도)은 소개로 튕기지 않음
    c = await ctx();
    ({ p, navs } = await open(c, '3d.html', 600));
    await p.evaluate(() => { location.href = 'app.html?mode=pro'; }); await p.waitForTimeout(1200);
    ok('3D → app.html?mode=pro → 2D 머묾', is2d(p.url()), page(p.url()));
    await c.close();

    // TWA(standalone + android-app 리퍼러) — 로그인된 기기도 소개부터, soloTwa 유지, 시작 → 2D
    c = await ctx({ twa: true, signed: true });
    ({ p, navs } = await open(c, 'app.html'));
    const twa1 = await p.evaluate(() => sessionStorage.getItem('soloTwa'));
    ok('TWA app.html → 소개 · soloTwa 유지', isIndex(p.url()) && twa1 === '1' && noLoop(navs), navs.join(' → ') + ' soloTwa=' + twa1);
    await p.click('a.btn-primary'); await p.waitForTimeout(1200);
    ok('TWA 시작 버튼 → 2D · soloTwa 유지', is2d(p.url()) && await p.evaluate(() => sessionStorage.getItem('soloTwa')) === '1', page(p.url()));
    await c.close();

    // ⑧ 루프: 위의 모든 이동이 index·2d 를 한 번씩만 거쳤는지(noLoop) + 5초 지켜보기
    c = await ctx({ signed: true });
    ({ p, navs } = await open(c, 'app.html', 5000));
    ok('⑧ index↔2d 루프 없음(5초)', seq(navs).join() === '2d,index', navs.join(' → '));
    await c.close();

    // v62.20 히어로 순서: hero-sub → hero-actions → note → hero-know(카드) · 카드 문구·4항목·보조 1줄, 390/320 가로 넘침 0, 항목 1~2줄
    // + 화면 위→아래 순서도 같고, 첫 화면(844px)에서 h1·주 버튼이 스크롤 없이 보이며, 버튼~카드 간격이 과하지 않음
    c = await ctx();
    ({ p } = await open(c, 'index.html', 300));
    const know = await p.evaluate(() => {
      const k = document.querySelector('.hero .hero-know'); if (!k) return null;
      const seq = [...k.parentElement.children].map(e => e.className).filter(x => /^(hero-lead|hero-sub|hero-actions|note|hero-know)$/.test(x) || !x);
      return { seq: seq.filter(Boolean).join('>'), prev: k.previousElementSibling && k.previousElementSibling.className, next: k.nextElementSibling && k.nextElementSibling.className,
        eyebrow: k.querySelector('.eyebrow').textContent, items: [...k.querySelectorAll('li')].map(li => li.textContent), close: k.querySelector('.close').textContent,
        past: k.querySelector('.close + .past') && k.querySelector('.close + .past').textContent };
    });
    ok('v62.20 DOM 순서(본문→버튼→안내문→v64.25 3D 무대→카드)', know && know.seq === 'hero-lead>hero-sub>hero-actions>note>hero-know' && /^k3\b/.test(know.prev) && know.next === 'strip', JSON.stringify(know && [know.seq, know.prev, know.next]));
    ok('v62.19 카드 문구·4항목 순서 + v62.20 보조 1줄', know && know.eyebrow === '이 시대 자영업자가 꼭 알아야 하는 것,' && know.items.join('|') === '첫째,우리 가게의 영업이익|둘째,식자재비 비율, 적정 가겟세, 인건비 비율|셋째,다른 가게 통계|넷째,해결 방법.' && know.close === '"가게콕핏" 이 모든 것을 AI와 자동으로 작성해서 보여줍니다.' && know.past === '현재뿐 아니라 지나간 기간의 내역도 불러오기가 가능합니다.', JSON.stringify(know));
    for (const w of [390, 320]) {
      await p.setViewportSize({ width: w, height: 844 }); await p.waitForTimeout(150);
      const m = await p.evaluate(() => {
        const q = s => document.querySelector(s), R = s => q(s).getBoundingClientRect();
        const k = q('.hero-know'), r = k.getBoundingClientRect(), ps = q('.hero-know .past'), pc = getComputedStyle(ps);
        const lines = [...k.querySelectorAll('li span')].map(s => Math.round(s.getBoundingClientRect().height / parseFloat(getComputedStyle(s).lineHeight)));
        const out = [...k.querySelectorAll('*')].some(e => { const q = e.getBoundingClientRect(); return q.left < r.left - 0.5 || q.right > r.right + 0.5; });
        const tops = ['.hero-sub', '.hero-actions', '.hero .note', '.hero .k3' /* v64.25 */, '.hero-know'].map(s => Math.round(R(s).top));
        return { sw: document.documentElement.scrollWidth, iw: innerWidth, ih: innerHeight, sy: scrollY, left: r.left, right: r.right, h: Math.round(r.height), lines, out, tops,
          pastLines: Math.round(ps.getBoundingClientRect().height / parseFloat(pc.lineHeight)), pastStyle: [pc.fontWeight, pc.fontSize, pc.marginTop, pc.borderTopStyle, pc.color === getComputedStyle(q('.hero-sub')).color],
          h1Bottom: Math.round(R('.hero h1').bottom), btnBottom: Math.round(R('.hero-actions .btn-primary').bottom), gap: Math.round(R('.hero .k3').top - R('.hero-actions').bottom) };
      });
      ok(`v62.19 카드 ${w}px 가로 넘침 0 · 항목 1~2줄`, m.sw <= m.iw && m.left >= 0 && m.right <= m.iw && !m.out && m.lines.every(n => n >= 1 && n <= 2), JSON.stringify(m));
      ok(`v62.20 ${w}px 화면 순서 · 보조 문구 1~2줄·조용한 스타일`, m.tops.every((t, i) => !i || t > m.tops[i - 1]) && m.pastLines >= 1 && m.pastLines <= 2 && m.pastStyle.join() === '400,14px,8px,none,true', JSON.stringify([m.tops, m.pastLines, m.pastStyle]));
      ok(`v62.20 ${w}px 첫 화면에 h1·주 버튼 · 버튼~v64.25 3D 무대 간격 ≤ 120px`, m.sy === 0 && m.h1Bottom <= m.ih && m.btnBottom <= m.ih && m.gap > 0 && m.gap <= 120, `h1 아래 ${m.h1Bottom} · 주 버튼 아래 ${m.btnBottom} / 화면 ${m.ih} · 버튼 묶음~무대 ${m.gap}px`);
    }
    // v64.15 카드 제목 「이 시대 자영업자가 꼭 알아야 하는 것,」 강조: 18px 이상 · 700 이상 · 에스프레소 · 자간 0 이하 · 1~2줄 · 카드 안 · 항목(li)보다 큼
    for (const w of [360, 390]) {
      await p.setViewportSize({ width: w, height: 844 }); await p.waitForTimeout(150);
      const t = await p.evaluate(() => {
        const e = document.querySelector('.hero-know .eyebrow'), cs = getComputedStyle(e), r = e.getBoundingClientRect(), k = document.querySelector('.hero-know').getBoundingClientRect();
        const li = getComputedStyle(document.querySelector('.hero-know li span'));
        return { fs: parseFloat(cs.fontSize), fw: +cs.fontWeight, color: cs.color, ls: cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing), lines: Math.round(r.height / parseFloat(cs.lineHeight)),
          inCard: r.left >= k.left - 0.5 && r.right <= k.right + 0.5 && e.scrollWidth <= e.clientWidth, sw: document.documentElement.scrollWidth, iw: innerWidth, li: parseFloat(li.fontSize) };
      });
      ok(`v64.15 카드 제목 강조 ${w}px (≥18px · ≥700 · rgb(30, 28, 24) · 자간 ≤ 0 · 1~2줄 · 넘침 0 · 항목보다 큼)`, t.fs >= 18 && t.fw >= 700 && t.color === 'rgb(30, 28, 24)' && t.ls <= 0 && t.lines >= 1 && t.lines <= 2 && t.inCard && t.sw <= t.iw && t.fs > t.li, JSON.stringify(t));
    }
    await c.close();

    // v64.15 보완: ?mode=pocket(대소문자 무시) → 같은 index.html 안에서 용돈기입장 인트로만 · 가게 이야기 0건 · 기본 주소는 그대로
    c = await ctx(); ({ p } = await open(c, 'index.html', 300)); const pkErr = [];
    p.on('pageerror', e => pkErr.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) pkErr.push(m.text()); });
    await p.goto(BASE + 'index.html?mode=pocket', { waitUntil: 'load' }); await p.waitForTimeout(400);
    const BAN = /자영업자|가게|사장님|식자재비|가겟세|근태|알바|직원|POS|배민|쿠팡이츠|요기요|매출|거래처|영업이익|경영진단|3D 일터/;
    for (const w of [360, 390, 320]) {
      await p.setViewportSize({ width: w, height: 844 }); await p.waitForTimeout(150);
      const t = await p.evaluate(re => {
        const vis = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden', P = document.getElementById('pocketIntro'), q = s => P.querySelector(s);
        const e = q('.hero-know .eyebrow'), cs = getComputedStyle(e), btns = [...P.querySelectorAll('.pk-actions a.btn')];
        return { ban: (document.body.innerText.match(new RegExp(re, 'g')) || []), url: location.search, title: document.title, desc: document.querySelector('meta[name="description"]').content,
          hidden: ['body > header.nav', 'body > main', 'body > footer'].every(s => !vis(document.querySelector(s))), h1: vis(q('h1')) && q('h1').textContent, eyebrow: vis(e) && e.textContent,
          items: [...P.querySelectorAll('.hero-know li')].filter(vis).map(li => li.textContent), btns: btns.filter(vis).map(a => a.textContent.trim() + '→' + a.getAttribute('href')),
          appLinks: [...P.querySelectorAll('a[href^="app.html"]')].every(a => /mode=pocket/.test(a.getAttribute('href'))), cta: q('.nav-cta').getAttribute('href'), mark: q('.wordmark').textContent,
          fs: parseFloat(cs.fontSize), fw: +cs.fontWeight, color: cs.color, lines: Math.round(e.getBoundingClientRect().height / parseFloat(cs.lineHeight)), over: document.documentElement.scrollWidth - innerWidth,
          markR: q('.wordmark').getBoundingClientRect().right, ctaL: q('.nav-cta').getBoundingClientRect().left };
      }, BAN.source);
      ok(`v64.15 보완 ?mode=pocket ${w}px: 화면 글자에 가게·자영업 이야기 0건 · 가게 헤더·본문·푸터 숨김 · 주소 유지`, t.ban.length === 0 && t.hidden && t.url === '?mode=pocket', t.ban.join(',') || t.url);
      ok(`v64.15 보완 ?mode=pocket ${w}px: 가로 넘침 0 · 워드마크·알약 안 겹침`, t.over <= 0 && t.markR < t.ctaL, `넘침 ${t.over} · ${t.markR.toFixed(1)} < ${t.ctaL.toFixed(1)}`);
      if (w === 320) continue;
      ok(`v64.15 보완 ?mode=pocket ${w}px: 워드마크·히어로·카드 제목·4항목·버튼 2개(mode=pocket)`, t.mark.startsWith('내 용돈기입장') && t.h1 === '내 용돈기입장말로 찍고,영수증만 보내면 끝' && t.eyebrow === '이 시대 용돈 관리, 이것만 보면 돼요' &&
        t.items.join('|') === '첫째,이번 달 남은 돈과 목표 예산 페이스|둘째,내가 제일 많이 쓰는 곳(카페·식비·쇼핑)|셋째,매달 나가는 고정 지출(구독·통신비)|넷째,AI 비서 피클의 한 줄 소비 솔루션' &&
        t.btns.join(' , ') === '용돈기입장 시작하기→app.html?mode=pocket&start=1 , 샘플 용돈기입장 둘러보기→app.html?mode=pocket&start=1' && t.appLinks && t.cta === 'app.html?mode=pocket&start=1', JSON.stringify({ h1: t.h1, items: t.items.length, btns: t.btns }));
      ok(`v64.15 보완 ?mode=pocket ${w}px: 카드 제목 18~20px · ≥700 · rgb(30, 28, 24) · 1~2줄`, t.fs >= 18 && t.fs <= 20 && t.fw >= 700 && t.color === 'rgb(30, 28, 24)' && t.lines >= 1 && t.lines <= 2, `${t.fs}px · ${t.fw} · ${t.color} · ${t.lines}줄`);
      if (w === 360) ok('v64.15 보완 ?mode=pocket: 탭 제목·설명 용돈기입장용', /용돈기입장/.test(t.title) && !BAN.test(t.title) && /용돈기입장/.test(t.desc) && !/가게|사장님|자영업/.test(t.desc), t.title);
    }
    const pkFaq = await p.evaluate(() => { const it = document.querySelector('#pocketIntro .faq-item'); it.querySelector('.faq-q').click(); return it.classList.contains('open'); });
    ok('v64.15 보완 ?mode=pocket: 자주 묻는 것 펼치기 · 콘솔 에러 0', pkFaq && pkErr.length === 0, pkErr.join(' | '));
    await p.goto(BASE + 'index.html?mode=POCKET', { waitUntil: 'load' });
    ok('v64.15 보완 ?mode=POCKET(대문자)도 용돈기입장 인트로', await p.evaluate(() => document.documentElement.classList.contains('pocket-mode') && getComputedStyle(document.getElementById('pocketIntro')).display === 'block'));
    for (const u of ['index.html', 'index.html?mode=pro', './']) {
      await p.goto(BASE + (u === './' ? '' : u), { waitUntil: 'load' });
      const d = await p.evaluate(() => ({ pk: getComputedStyle(document.getElementById('pocketIntro')).display, main: getComputedStyle(document.querySelector('body > main')).display, title: document.title,
        eyebrow: document.querySelector('.hero-know .eyebrow').textContent, cls: document.documentElement.classList.contains('pocket-mode') }));
      ok(`v64.15 보완 기본 주소(${u}) → 가게 인트로 그대로 · 용돈기입장 인트로 숨김`, d.pk === 'none' && d.main !== 'none' && !d.cls && d.title === '가게콕핏 — 스마트 가계부' && d.eyebrow === '이 시대 자영업자가 꼭 알아야 하는 것,', JSON.stringify(d));
    }
    await c.close();

    // 피클 설치 확인 화면(?intro=1): 로고 → 글자 하나씩 → 두 버튼 → 바로 입장 / 스토어 선택
    c = await ctx({ dpr: SHOTS ? 2 : 1, cdn: !!SHOTS }); // 스크린샷은 화면 CSS(Tailwind)까지 불러 실제처럼
    const shot = async (pp, n) => { if (SHOTS) await pp.screenshot({ path: path.join(SHOTS, n + '.png') }); };
    ({ p } = await open(c, 'index.html', 600));
    await shot(p, '0-index');
    await p.click('a.btn-primary'); await p.waitForTimeout(500); await shot(p, '1-logo');
    await p.waitForSelector('#v6214Ask:not([hidden])', { timeout: 5000 });
    let mid = []; // 중간 프레임(앞 글자는 보이고 뒤 글자는 아직)을 기다려 잡는다
    for (let i = 0; i < 60; i++) { mid = await p.$$eval('#v6214T1 .c', cs => cs.map(c => +getComputedStyle(c).opacity)); if (mid.length && mid[0] > 0.5 && mid[mid.length - 1] < 0.3) break; await p.waitForTimeout(30); }
    await shot(p, '2-letters-mid');
    ok('글자가 하나씩(중간 프레임: 앞 글자부터 차례로 진해짐)', mid[0] > 0.5 && mid[0] - mid[mid.length - 1] > 0.4 && mid.every((o, i) => !i || o <= mid[i - 1] + 0.01), mid.map(o => o.toFixed(1)).join(''));
    await p.waitForTimeout(1600); await shot(p, '3-question-buttons');
    const st = await p.evaluate(() => ({ url: location.search, label: document.getElementById('v6214T1').getAttribute('aria-label'), words: [...document.querySelectorAll('#v6214T1 .w')].map(w => w.textContent),
      focus: document.activeElement && document.activeElement.id, role: document.getElementById('v6214Ask').getAttribute('role'), acts: getComputedStyle(document.querySelector('#v6214Ask .acts')).opacity,
      btns: [...document.querySelectorAll('#v6214Ask .p1 .bt')].map(b => b.textContent) }));
    ok('확인 화면: 문구·어절·dialog·포커스·두 버튼', st.label === '피클 AI 설치하셨나요?' && st.words.join('|') === '피클|AI|설치하셨나요?' && st.role === 'dialog' && st.focus === 'v6214T1' && st.acts === '1' && st.btns.join('|') === '네, 설치했어요 (바로 입장)|설치하러 갈게요' && !/intro/.test(st.url), JSON.stringify(st));
    const ring = () => p.evaluate(() => { const h = document.activeElement; return h && /^v6214T/.test(h.id) ? { id: h.id, fv: h.matches(':focus-visible'), outline: getComputedStyle(h).outlineStyle, theme: document.body.dataset.theme } : null; });
    let r1 = await ring(); ok('v62.15 제목 포커스 테두리 없음(질문)', r1 && r1.outline === 'none', JSON.stringify(r1));
    await p.waitForTimeout(4000);
    ok('확인 화면은 저절로 사라지지 않음(+4초)', await p.$eval('#v6214Ask', e => !e.hidden && getComputedStyle(e).opacity === '1'));
    await p.click('#v6214Ask [data-a="store"]'); await p.waitForTimeout(300); await shot(p, '5-store-choice');
    const links = await p.evaluate(() => ['v6214And', 'v6214Ios', 'v6214Web'].map(i => { const a = document.getElementById(i); return [a.href, a.target]; }));
    ok('스토어 선택: Play·App Store·pickle.com(새 탭)', links[0][0] === 'https://play.google.com/store/apps/details?id=com.pickle.client' && links[1][0] === 'https://apps.apple.com/kr/app/id6795790129' && links[2][0] === 'https://pickle.com/' && links.every(l => l[1] === '_blank'), JSON.stringify(links));
    r1 = await ring(); ok('v62.15 제목 포커스 테두리 없음(스토어)', r1 && r1.id === 'v6214T2' && r1.outline === 'none', JSON.stringify(r1));
    await p.click('#v6214Ask [data-a="back"]'); await p.waitForTimeout(200);
    ok('「돌아가기」 → 질문 화면', await p.$eval('#v6214Ask .p1', e => !e.hidden));
    await p.click('#v6214Ask .p1 [data-a="go"]'); await p.waitForTimeout(700); await shot(p, '4-entered');
    ok('「바로 입장」 → 확인 화면 닫힘 · 2D', !(await p.$('#v6214Ask')) && is2d(p.url()), page(p.url()));
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2200);
    ok('입장 뒤 새로고침엔 확인 화면 안 뜸', await p.$eval('#v6214Ask', e => e.hidden));
    // 스토어 화면의 「바로 입장」
    await p.goto(BASE + 'index.html'); await p.click('a.btn-primary'); await p.waitForSelector('#v6214Ask:not([hidden])', { timeout: 5000 });
    ok('시작 버튼을 누를 때마다 다시 뜸', true);
    await p.waitForTimeout(1500); await p.click('#v6214Ask [data-a="store"]'); await p.click('#v6214Ask .p2 [data-a="go"]'); await p.waitForTimeout(700);
    ok('스토어 화면 「바로 입장」 → 닫힘', !(await p.$('#v6214Ask')));
    await c.close();
    // 움직임 줄이기: 바로 다 보임
    c = await ctx({ reduce: true });
    ({ p } = await open(c, 'app.html?mode=pro&start=1&intro=1', 1700));
    ok('prefers-reduced-motion → 글자·버튼 즉시', await p.evaluate(() => [...document.querySelectorAll('#v6214T1 .c')].every(c => getComputedStyle(c).opacity === '1') && getComputedStyle(document.querySelector('#v6214Ask .acts')).opacity === '1'));
    await c.close();
  } catch (e) { ok('예외 없음', false, e.stack); }
  await b.close(); server.close();
  const bad = results.filter(r => !r.pass);
  console.log(`\n${results.length - bad.length}/${results.length} 통과`);
  process.exit(bad.length ? 1 : 0);
})();
