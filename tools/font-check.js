// v64.11 글씨체 확인(Playwright · 360px): 첫 로딩 추가 요청 0 · 설정 「화면 · 글씨」 · 고르기 창 17종 미리보기 · 바로 적용 · 저장 ·
// 부팅 때 고른 것 하나만 · 17종 × 글씨 크기 3단계 × 홈/설정/달력/장부 내역 가로 넘침 0 · 매출 줄 한 줄 · 콘솔 오류 0
// 실행: 저장소 폴더에서 node tools/font-check.js [스크린샷 폴더]
//   FIREBASE_DIR: app-check 와 같음.
//   FONT_DIR(선택): 실제 글꼴로 재고 싶을 때. FONT_DIR/files 에 SUIT-Variable.woff2 · MaruBuri-*.woff2 · Cafe24Ssurround(Air).woff,
//   구글 글꼴은 curl 로 받아 FONT_DIR/google 에 모아 둔다(인터넷이 되면). 없으면 대체 글꼴로 재고 「실글꼴 아님」으로 알린다.
//   글꼴 파일은 저장소에 넣지 않는다. FONT_IDS=jua,gaegu 를 주면 6번(넘침) 검사를 그 글씨체만 잰다.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..'), PORT = 8773, BASE = `http://localhost:${PORT}/gagecockpit/`, SHOTS = process.argv[2];
const FB = process.env.FIREBASE_DIR || '', FD = process.env.FONT_DIR || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.css': 'text/css' };
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, BASE).pathname);
  if (!u.startsWith('/gagecockpit/')) { r.writeHead(404); return r.end(); }
  const f = path.join(ROOT, u.slice('/gagecockpit/'.length) || 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const results = [];
const ok = (name, pass, info) => { results.push(!!pass); console.log((pass ? 'PASS ' : 'FAIL ') + name + (info !== undefined && !pass ? '  — ' + (typeof info === 'string' ? info : JSON.stringify(info)) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const IDS = ['base', 'pretendard', 'suit', 'gowun-dodum', 'gowun-batang', 'maru-buri', 'ssurround-air', 'ssurround', 'jua', 'gaegu', 'hi-melody', 'nanum-pen', 'yeon-sung', 'poor-story', 'dongle', 'hahmlet', 'bagel-fat'];
// 글씨체별 바깥 요청(기본 글꼴 Noto Serif KR · Pretendard 는 제외)
const TF_REQ = /fonts\.googleapis\.com\/css2\?family=(?!Noto\+Serif\+KR)|SUIT-Variable|Cafe24Ssurround|MaruBuri/;
const CT = { '.woff2': 'font/woff2', '.woff': 'font/woff' };

function google(url, ua) { // 구글 글꼴 CSS · 파일: FONT_DIR/google 에 모아 두고 꺼내 쓴다
  if (!FD) return null;
  const dir = path.join(FD, 'google'); fs.mkdirSync(dir, { recursive: true });
  const f = path.join(dir, crypto.createHash('sha1').update(url).digest('hex'));
  if (!fs.existsSync(f)) { try { fs.writeFileSync(f, execFileSync('curl', ['-s', '-f', '-A', ua, url], { maxBuffer: 64 << 20 })); } catch (e) { return null; } }
  return fs.readFileSync(f);
}

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const b = await chromium.launch();
  const errors = [], reqs = [];
  async function ctx() {
    const c = await b.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOTS ? 2 : 1, locale: 'ko-KR' });
    await c.route(/^https?:\/\/(?!localhost)/, async (route) => {
      const url = route.request().url(); reqs.push(url);
      const m = /^https:\/\/www\.gstatic\.com\/firebasejs\/10\.7\.1\/(firebase-(?:app|auth|firestore)\.js)$/.exec(url);
      if (m && FB) return route.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(FB, m[1])) });
      const local = FD && /(SUIT-Variable\.woff2|MaruBuri-\w+\.woff2|Cafe24Ssurround(?:Air)?\.woff)$/.exec(url);
      if (local && fs.existsSync(path.join(FD, 'files', local[1]))) return route.fulfill({ status: 200, contentType: CT[path.extname(local[1])], headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(FD, 'files', local[1])) });
      if (/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url)) {
        const body = google(url, route.request().headers()['user-agent'] || 'Mozilla/5.0 Chrome/120');
        if (body) return route.fulfill({ status: 200, contentType: /googleapis/.test(url) ? 'text/css' : 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body });
      }
      return route.abort();
    });
    await c.addInitScript(() => { try { localStorage.setItem('soloInstallTipSeen', '1'); localStorage.setItem('soloTourDoneV1', '1'); } catch (e) {} });
    return c;
  }
  const watch = (p, tag) => {
    p.on('pageerror', (e) => errors.push(tag + ' pageerror ' + e.message));
    p.on('console', (m) => { if (m.type() !== 'error') return; const t = m.text();
      if (/Failed to load resource|net::ERR_FAILED|ERR_BLOCKED|firestore\.googleapis|identitytoolkit|securetoken|googleapis\.com/.test(t)) return;
      errors.push(tag + ' console ' + t); });
  };
  const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png') }); };
  const demoPage = async (c) => {
    const p = await c.newPage(); watch(p, 'font');
    await p.goto(BASE + 'app.html?start=1', { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('.splash [data-act="demo"]', { timeout: 8000 }); await p.$eval('.splash [data-act="demo"]', (x) => x.click());
    await p.waitForSelector('h1.hello', { timeout: 5000 }); await sleep(1200); return p;
  };
  const over = (p) => p.evaluate(() => {
    const clip = (e) => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return true; } return false; };
    let r = 0; document.querySelectorAll('body *').forEach((e) => { const b = e.getBoundingClientRect(); if (b.width && b.right > r && !clip(e) && getComputedStyle(e).position !== 'fixed') r = Math.max(r, b.right); });
    return Math.max(document.documentElement.scrollWidth - innerWidth, Math.round(r - innerWidth)); });
  // 장부 내역 줄: 이름 칸 · 금액 칸이 한 줄에 나란히(매출 줄 포함)
  const rowsBad = (p) => p.evaluate(() => Array.from(document.querySelectorAll('.item')).filter((x) => x.offsetParent && x.querySelector(':scope > .ia')).map((x) => {
    const it = x.querySelector('.it'), b = it.querySelector('b'), ia = x.querySelector(':scope > .ia'), r = x.getBoundingClientRect(), ri = it.getBoundingClientRect(), ra = ia.getBoundingClientRect();
    const lh = parseFloat(getComputedStyle(b).lineHeight) || 24;
    return { name: b.textContent.slice(0, 16), gain: ia.classList.contains('gain'), itW: ri.width, iaW: ra.width, rowW: r.width, sameLine: Math.abs((ra.top + ra.bottom) / 2 - (r.top + r.bottom) / 2) < r.height / 2, iaH: ra.height, iaLh: parseFloat(getComputedStyle(ia).lineHeight) || 24, bH: b.getBoundingClientRect().height, lh };
  }).filter((x) => x.itW < x.rowW * 0.4 || x.iaW > x.rowW * 0.5 || !x.sameLine || x.iaH > x.iaLh * 1.6 || x.bH > x.lh * 2.6).map((x) => ({ name: x.name, gain: x.gain, it: Math.round(x.itW), ia: Math.round(x.iaW), row: Math.round(x.rowW), same: x.sameLine, iaH: Math.round(x.iaH), bH: Math.round(x.bH), lh: Math.round(x.lh) })));
  try {
    // ── 1) 첫 로딩: 기본이면 글씨체 추가 요청 0 ──
    let c = await ctx(); let p = await demoPage(c);
    ok('첫 로딩(기본): 글씨체 추가 요청 0 · data-typeface="base" · 붙인 글꼴 링크 0', !reqs.some((u) => TF_REQ.test(u)) && await p.evaluate(() => document.documentElement.dataset.typeface === 'base' && !document.querySelector('link[data-tf]') && document.documentElement.dataset.font === 'm'), reqs.filter((u) => TF_REQ.test(u)));
    // ── 2) 설정 「화면 · 글씨」 · 「글씨 크기」 바로 아래 「글씨체」 ──
    await p.evaluate(() => GC.ui.go('settings')); await sleep(400);
    const st = await p.evaluate(() => { const h = Array.from(document.querySelectorAll('.panel h3')).find((x) => /글씨/.test(x.textContent)); const pn = h && h.parentElement; const rows = pn ? Array.from(pn.querySelectorAll(':scope > .switch')) : [];
      const tf = pn && pn.querySelector('.tf-open'); return { h3: h && h.textContent, order: rows.map((x) => x.firstElementChild.textContent), now: tf && tf.querySelector('.tf-now b').textContent, chev: !!(tf && tf.querySelector('.tf-now svg')), h: tf && Math.round(tf.getBoundingClientRect().height) }; });
    ok('설정: 「화면 · 글씨」 · 글씨 크기 바로 아래 글씨체(기본 (명조 + 고딕) ›) · 44px 이상', st.h3 === '화면 · 글씨' && st.order[0] === '글씨 크기' && st.order[1] === '글씨체' && st.now === '기본 (명조 + 고딕)' && st.chev && st.h >= 44, st);
    // ── 3) 고르기 창: 17줄 · 각 줄 실제 그 글씨체 · 안내 · 44px ──
    await p.click('.tf-open'); await sleep(400);
    await p.evaluate(() => document.fonts.ready); await sleep(FD ? 2500 : 300);
    const sh = await p.evaluate(() => { const el = document.querySelector('.sh-wrap:not(.closing)'); const rows = Array.from(el.querySelectorAll('.tf-row'));
      return { title: el.querySelector('.sh-head h2').textContent, x: !!el.querySelector('.sh-head [data-act="sheet-close"]'), lead: el.querySelector('.tf-lead').textContent, links: document.querySelectorAll('link[data-tf]').length,
        rows: rows.map((r) => { const ex = r.querySelector('.tf-ex'); const fam = getComputedStyle(ex).fontFamily.split(',')[0].replace(/["']/g, '').trim();
          return { id: r.dataset.tfPick, name: r.querySelector('.tf-top b').textContent, ex: ex.textContent, sub: r.querySelector('.tf-sub').textContent, h: Math.round(r.getBoundingClientRect().height), pressed: r.getAttribute('aria-pressed'), fam, loaded: document.fonts.check('20px "' + fam + '"', '좋은 하루예요 12,500원') && Array.from(document.fonts).some((f) => f.family.replace(/["']/g, '') === fam && f.status === 'loaded') }; }) }; });
    ok('글씨체 고르기 창: 제목 · × · 안내 「고르면 바로 앱 전체에 적용돼요」 · 17줄(이름 · 예시 · 설명) · 44px 이상 · 기본에 표시', sh.title === '글씨체 고르기' && sh.x && /고르면 바로 앱 전체에 적용돼요/.test(sh.lead) && sh.rows.length === 17 && sh.rows.every((r, i) => r.id === IDS[i] && r.name && r.ex === '좋은 하루예요 · 12,500원' && r.sub && r.h >= 44) && sh.rows.filter((r) => r.pressed === 'true').map((r) => r.id).join() === 'base', sh.rows.map((r) => [r.id, r.h, r.pressed]));
    ok('창을 열면 구글 글꼴 11종 CSS 를 붙임(기본 · 프리텐다드 · @font-face 4종(SUIT · 마루 부리 · 카페24 둘) 제외)', sh.links === 11, sh.links);
    const notReal = sh.rows.filter((r) => !r.loaded && r.id !== 'base' && r.id !== 'pretendard').map((r) => r.id);
    console.log('INFO 실제 글꼴로 그린 미리보기: ' + (17 - 2 - notReal.length) + '/15' + (notReal.length ? ' · 실글꼴 아님(대체 글꼴로 측정): ' + notReal.join(', ') : ''));
    if (FD) ok('FONT_DIR 있음: 미리보기 15종 모두 실제 글꼴로 그림', !notReal.length, notReal);
    await shot(p, 'font-sheet');
    // ── 4) 줄을 누르면 바로 적용 · 창은 열린 채 · 표시만 옮김 · 저장 · 설정 이름 갱신 ──
    await p.click('.tf-row[data-tf-pick="gowun-batang"]'); await sleep(300);
    const pk = await p.evaluate(() => ({ tf: document.documentElement.dataset.typeface, font: document.documentElement.dataset.font, open: !!document.querySelector('.sh-wrap:not(.closing)'),
      pressed: Array.from(document.querySelectorAll('.tf-row[aria-pressed="true"]')).map((x) => x.dataset.tfPick), saved: JSON.parse(localStorage.getItem('gcc.v1')).prefs.typeface,
      serif: getComputedStyle(document.querySelector('.bar-t') || document.body).fontFamily, sans: getComputedStyle(document.body).fontFamily, now: document.querySelector('.tf-now b').textContent }));
    ok('고운 바탕을 누르면: data-typeface 바로 바뀜(글씨 크기 data-font 그대로) · 창 열린 채 표시만 옮김 · prefs.typeface 저장 · 설정에 새 이름', pk.tf === 'gowun-batang' && pk.font === 'm' && pk.open && pk.pressed.join() === 'gowun-batang' && pk.saved === 'gowun-batang' && /^"?Gowun Batang/.test(pk.sans) && pk.now === '고운 바탕', pk);
    await p.click('.tf-row[data-tf-pick="jua"]'); await sleep(200);
    await p.click('.sh-wrap:not(.closing) .sh-head [data-act="sheet-close"]'); await sleep(400);
    ok('연달아 주아로 바꾸고 × 로 닫으면 설정에 「주아」', await p.evaluate(() => !document.querySelector('.sh-wrap:not(.closing)') && document.querySelector('.tf-now b').textContent === '주아' && document.documentElement.dataset.typeface === 'jua'));
    await c.close();
    // ── 5) 부팅: 저장된 글씨체 하나만 불러옴 ──
    reqs.length = 0; c = await ctx(); p = await c.newPage(); watch(p, 'boot');
    await p.goto(BASE + 'app.html?start=1', { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('.splash [data-act="demo"]'); await p.$eval('.splash [data-act="demo"]', (x) => x.click()); await p.waitForSelector('h1.hello'); await sleep(500);
    await p.evaluate(() => { GC.store.S.prefs.typeface = 'gaegu'; GC.store.save(); }); reqs.length = 0;
    await p.goto(BASE + 'app.html', { waitUntil: 'domcontentloaded' }); await p.waitForSelector('h1.hello', { timeout: 8000 }).catch(() => {}); await sleep(800);
    const boot = await p.evaluate(() => ({ tf: document.documentElement.dataset.typeface, links: Array.from(document.querySelectorAll('link[data-tf]')).map((l) => l.dataset.tf), hello: !!document.querySelector('h1.hello'), fam: getComputedStyle(document.querySelector('h1.hello') || document.body).fontFamily, fs: getComputedStyle(document.documentElement).fontSize }));
    const bootReq = reqs.filter((u) => TF_REQ.test(u) && /googleapis/.test(u));
    ok('저장된 개구 손글씨로 다시 열면: 그 글씨체 CSS 하나만(창 열기 전) · 제목도 개구 · 배율 적용', boot.tf === 'gaegu' && boot.links.join() === 'gaegu' && boot.hello && /^"?Gaegu/.test(boot.fam) && parseFloat(boot.fs) > 17 && bootReq.length === 1 && /Gaegu/.test(bootReq[0]), { boot, bootReq });
    await c.close();
    // ── 6) 17종 × 글씨 크기 3단계: 홈 · 설정 · 달력 · 장부 내역 가로 넘침 0 · 매출 줄 한 줄 ──
    c = await ctx(); p = await demoPage(c);
    await p.evaluate(() => { GC.typeface.loadAll(); }); await sleep(FD ? 3000 : 200);
    const bad = [];
    for (const id of (process.env.FONT_IDS ? process.env.FONT_IDS.split(',') : IDS)) { // FONT_IDS=jua,gaegu 로 몇 개만 다시 재기
      for (const f of ['m', 'l', 'xl']) {
        await p.evaluate(([id, f]) => { GC.store.S.prefs.typeface = id; GC.store.S.prefs.font = f; GC.app.applyPrefs(); }, [id, f]);
        for (const scr of ['home', 'settings', 'calendar', 'list']) {
          await p.evaluate((s) => GC.ui.go(s), scr); await sleep(60);
          if (FD) await p.evaluate(() => document.fonts.ready);
          const o = await over(p); if (o > 0) bad.push({ id, f, scr, over: o });
          if (scr === 'list') { const rb = await rowsBad(p); if (rb.length) bad.push({ id, f, scr, rows: rb.slice(0, 2) }); }
          if (scr === 'home') { const hl = await p.evaluate(() => { const h = document.querySelector('h1.hello'); return h ? Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight)) : 0; }); if (hl > 3) bad.push({ id, f, scr, helloLines: hl }); }
          if (scr === 'home' && f === 'm') await shot(p, 'font-home-' + id);
        }
      }
    }
    ok('17종 × 보통 · 크게 · 아주 크게: 홈 · 설정 · 달력 · 장부 내역 가로 넘침 0 · 장부 줄(매출 포함) 이름 · 금액 한 줄 · 인사 3줄 이내', !bad.length, bad.slice(0, 8));
    await c.close();
    // ── 7) 계정 저장 자리(코드 확인) ──
    const cl = fs.readFileSync(path.join(ROOT, 'js/cloud.js'), 'utf8');
    ok('계정 저장: EXTRA_KEYS 에 prefs · 불러올 때 계정 prefs 우선으로 합침 · 없으면 base', /EXTRA_KEYS = \[[^\]]*'prefs'/.test(cl) && /S\.prefs = Object\.assign\(\{\}, \(st\.S && st\.S\.prefs\) \|\| \{\}, ext\.prefs \|\| \{\}\)/.test(cl) && /S\.prefs\.typeface = 'base'/.test(cl));
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), ap = fs.readFileSync(path.join(ROOT, 'app.html'), 'utf8');
    ok('셸: sw.js PRECACHE 에 js/typeface.js · app.html 에서 js/app.js 바로 앞', /'js\/typeface\.js', 'js\/app\.js'/.test(sw) && /<script src="js\/typeface\.js"><\/script>\n<script src="js\/app\.js"><\/script>/.test(ap));
    ok('콘솔 오류 0', !errors.length, errors.slice(0, 5));
  } catch (e) { ok('실행 중 오류 없음', false, e.stack); }
  await b.close(); server.close();
  console.log('\n' + results.filter(Boolean).length + '/' + results.length + ' 통과');
  process.exit(results.every(Boolean) ? 0 : 1);
})();
