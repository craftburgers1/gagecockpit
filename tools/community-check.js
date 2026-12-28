// v64.38 「자영업 커뮤니티」 확인(Playwright · 390 · 360px): 홈 인사말 옆 버튼 · 누르면 커뮤니티 · 용돈기입장에는 없음 · 옛 이름 「게시판」이 안 보임 · 콘솔 오류 0
// 실행: 저장소 폴더에서 node tools/community-check.js [스크린샷 폴더]
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8774, BASE = `http://localhost:${PORT}/`, SHOTS = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(q.url, BASE).pathname));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let bad = 0;
const ok = (n, pass, info) => { if (!pass) bad++; console.log((pass ? 'PASS ' : 'FAIL ') + n + (pass ? '' : ' — ' + JSON.stringify(info))); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const b = await chromium.launch(), errors = [], fonts = {};
  // 글꼴은 실제 것으로 재야 폭이 맞다(막혀 있으면 기본 글꼴로 잰다)
  const font = (r) => { const u = r.request().url();
    try { fonts[u] = fonts[u] || execFileSync('curl', ['-sfL', '-m', '20', '-A', 'Mozilla/5.0 Chrome/120', u], { maxBuffer: 3e7 }); return r.fulfill({ status: 200, body: fonts[u], headers: { 'access-control-allow-origin': '*', 'content-type': /\/css/.test(u) ? 'text/css' : 'font/woff2' } }); } catch (e) { return r.abort(); } };
  const open = async (width, hour, q) => {
    const c = await b.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
    await c.route(/^https?:\/\/(?!localhost)/, (r) => /fonts\.(googleapis|gstatic)\.com/.test(r.request().url()) ? font(r) : r.abort());
    await c.addInitScript((hour) => { localStorage.setItem('soloInstallTipSeen', '1'); localStorage.setItem('soloTourDoneV1', '1');
      const R = Date, off = R.parse('2026-12-28T' + hour + ':00:00+09:00') - R.now();
      window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }; }, hour);
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_FAILED/.test(m.text())) errors.push(m.text()); });
    await p.goto(BASE + 'app.html?start=1' + (q || ''), { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('.splash [data-act="demo"]'); await p.$eval('.splash [data-act="demo"]', (x) => x.click());
    await p.waitForSelector('h1.hello'); await sleep(4000); await p.evaluate(() => document.fonts.ready); return p;
  };
  const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png') }); };
  const look = (p) => p.evaluate(() => { const B = document.querySelector('.hello-cm'), H = document.querySelector('h1.hello'); if (!B) return null; const b = B.getBoundingClientRect(), h = H.getBoundingClientRect();
    return { t: B.textContent.replace(/\s+/g, ' ').trim(), hello: H.innerText.replace(/\s*\n\s*/g, '|'), side: b.left >= h.right && b.top < h.bottom && b.bottom > h.top, right: b.right <= innerWidth - 20, cut: H.scrollWidth > H.clientWidth + 1 || B.scrollWidth > B.clientWidth + 1, h: b.height, gap: Math.round(b.left - h.right), over: document.documentElement.scrollWidth - innerWidth, serif: document.fonts.check('300 20px "Noto Serif KR"', '좋') }; });
  for (const [w, hour, hi] of [[390, '14', '좋은 오후예요,'], [360, '14', '좋은 오후예요,'], [390, '22', '편안한 밤이에요,'], [360, '09', '좋은 아침이에요,']]) {
    const p = await open(w, hour); const r = await look(p); await shot(p, 'home-' + w + '-' + hour);
    ok(`홈 ${w}px ${hour}시: 인사말 두 줄 오른쪽에 버튼 · 잘림 0 · 가로 넘침 0`, r && r.t === '💬 자영업 커뮤니티 말 못 할 서로의 이야기를 해봐요' && r.hello === hi + '|사장님.' && r.side && r.right && !r.cut && r.h >= 44 && r.over <= 0, r);
    if (w === 390 && hour === '14') {
      await p.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await sleep(300); await shot(p, 'home-390-dark'); await p.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
      for (const f of ['l', 'xl']) { await p.evaluate((f) => { document.documentElement.dataset.font = f; }, f); await sleep(200); const x = await look(p); await shot(p, 'home-390-font-' + f); ok(`큰 글씨 ${f}: 잘림 0 · 가로 넘침 0`, !x.cut && x.right && x.over <= 0, x); }
      await p.evaluate(() => { delete document.documentElement.dataset.font; });
      await p.click('.hello-cm'); await sleep(300);
      ok('견본에서 누르면 로그인 안내', /커뮤니티는 로그인 뒤에 쓸 수 있어요/.test(await p.evaluate(() => document.body.innerText)));
      const seen = await p.evaluate(async () => { const o = {}; o.chip = Array.from(document.querySelectorAll('.chip[data-act="board"]')).map((x) => x.textContent).join(); o.home = /게시판/.test(document.body.innerText); GC.ui.go('origin'); await new Promise((r) => setTimeout(r, 600)); o.more = document.querySelector('.mrow[data-act="board"] b').textContent; o.org = /게시판/.test(document.body.innerText); GC.ui.go('settings'); await new Promise((r) => setTimeout(r, 600)); o.set = /게시판/.test(document.body.innerText); GC.ui.home(); return o; });
      ok('홈 칩 「커뮤니티」 · 더 많은 기능 「자영업 커뮤니티」 · 설정까지 「게시판」 0', seen.chip === '커뮤니티' && seen.more === '자영업 커뮤니티' && !seen.home && !seen.org && !seen.set, seen);
      // 로그인한 상태(가짜 Firestore)에서 누르면 바로 커뮤니티 화면
      await p.evaluate(() => { const C = GC.cloud._C; C.M = { F: { doc: (d, ...a) => a.join('/'), collection: (d, ...a) => a.join('/'), query: (c) => c, where: () => 0, getDocs: async () => ({ forEach() {}, docs: [], size: 0 }), getDoc: async () => ({ exists: () => false, data: () => null }), setDoc: async () => {}, deleteDoc: async () => {} } }; C.db = {}; C.user = { uid: 'u', email: '' }; GC.store.S.demo = false; GC.store.S.setup = true; });
      await sleep(3500); await p.click('.hello-cm'); await sleep(900); await shot(p, 'community');
      const bd = await p.evaluate(() => ({ h: (document.getElementById('sbH') || {}).textContent, old: /게시판/.test(document.getElementById('soloBoard').innerHTML) }));
      ok('로그인 뒤 누르면 커뮤니티 화면 · 제목 「자영업 커뮤니티」', bd.h === '자영업 커뮤니티' && !bd.old, bd);
      await p.click('#soloBoard [data-act="rules"]'); await sleep(300); ok('「커뮤니티 운영규칙」', await p.evaluate(() => { const t = document.getElementById('soloBoard').innerText; return /커뮤니티 운영규칙/.test(t) && !/게시판/.test(t); }));
    }
    await p.context().close();
  }
  const p = await open(390, '14', '&mode=pocket'); await shot(p, 'pocket-390');
  const pk = await p.evaluate(() => ({ btn: !!document.querySelector('.hello-cm'), chip: document.querySelector('.chip[data-act="board"]').textContent, hello: document.querySelector('h1.hello').innerText }));
  ok('용돈기입장: 인사말 옆 버튼 없음 · 칩 「커뮤니티」', !pk.btn && pk.chip === '커뮤니티', pk);
  ok('콘솔 오류 0', !errors.length, errors);
  await b.close(); server.close(); console.log(bad ? bad + '건 실패' : '모두 통과'); process.exit(bad ? 1 : 0);
})();
