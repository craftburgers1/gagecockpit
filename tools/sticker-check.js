// v64.13 무료 스티커 팩 「장사 공감」 확인: 24종 SVG · sw.js 목록 · PACKS 맨 앞 · 무료(미구매도 바로) · 고르기 창 첫 탭 · title 설명 · 샵 배지 · 유료 3팩 잠김 · 기존 탭 유지
// 실행: 저장소 폴더에서 node tools/sticker-check.js [스크린샷 폴더]  (FIREBASE_DIR 은 app-check 와 같음)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), PORT = 8777, BASE = `http://localhost:${PORT}/gagecockpit/`, SHOTS = process.argv[2];
const FB = process.env.FIREBASE_DIR || '';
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


const IDS = ['zombie', 'runaway', 'melting', 'boiling', 'superman', 'firepos', 'moneypile', 'goal', 'soldout', 'delivery', 'savior', 'punk',
  'clean', 'tax', 'rain', 'rest', 'regular', 'stars', 'solo', 'quiet', 'closed', 'coffee', 'group', 'feast'];
(async () => {
  // ── 0) 파일 · 서비스 워커 목록 · 생성기(브라우저 없이) ──
  const src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const SW = src('sw.js'), GEN = src('tools/make_premium_stickers.py');
  const svgs = IDS.map((id) => path.join(ROOT, 'stickers/premium/feel-' + id + '.svg'));
  const bad = svgs.filter((f) => { if (!fs.existsSync(f)) return true; const t = fs.readFileSync(f, 'utf8');
    return !t.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" fill="none" stroke="#1e1c18" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">') || Buffer.byteLength(t) > 3072 || /<image|<text|href=/.test(t); });
  ok('feel-*.svg 24개: 96 칸 · 선 2.5 에스프레소 · 3KB 이하 · 글자/외부 그림 없음', bad.length === 0 && fs.readdirSync(path.join(ROOT, 'stickers/premium')).filter((f) => /^feel-/.test(f)).length === 24, bad);
  const swList = (SW.match(/'feel-[a-z]+'/g) || []).map((x) => x.slice(6, -1));
  ok('sw.js 프리미엄 목록에 feel 24개 · 「64개」 · 전체 64개', swList.length === 24 && IDS.every((i) => swList.includes(i)) && /SVG, 64개/.test(SW) && fs.readdirSync(path.join(ROOT, 'stickers/premium')).length === 64, swList.length);
  ok('생성기에 24종 · 모두 FEEL → STK', IDS.every((i) => GEN.includes("'" + i + "': ")) && GEN.includes("STK['feel-' + k] = v"));
  ok('버전 v64.22 (sw.js · 2d.html · 3d.html)', SW.includes("const VERSION = 'v64.22'") && src('2d.html').includes("window.APP_VERSION = 'v64.22'") && src('3d.html').includes("const APP_VERSION = 'v64.22'"));
  await new Promise((r) => server.listen(PORT, r));
  const b = await chromium.launch();
  const errors = [];
  async function ctx() {
    const c = await b.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOTS ? 2 : 1, locale: 'ko-KR' });
    await c.route(/^https?:\/\/(?!localhost)/, (route) => {
      const m = /^https:\/\/www\.gstatic\.com\/firebasejs\/10\.7\.1\/(firebase-(?:app|auth|firestore)\.js)$/.exec(route.request().url());
      if (m && FB) return route.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(FB, m[1])) });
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
  const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: true }); };
  const over = (p) => p.evaluate(() => {
    const clip = (e) => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return true; } return false; };
    let r = 0; document.querySelectorAll('body *').forEach((e) => { const b = e.getBoundingClientRect(); if (b.width && b.right > r && !clip(e) && getComputedStyle(e).position !== 'fixed') r = Math.max(r, b.right); });
    return Math.max(document.documentElement.scrollWidth - innerWidth, Math.round(r - innerWidth)); });
  const diag = (p) => p.evaluate(() => { const d = document.querySelector('.brief .diag'); if (!d) return null; const bt = d.querySelector('[data-act="bench"]');
    return { mode: d.dataset.mode, head: (d.querySelector('.diag-h span') || {}).textContent || '', lines: Array.from(d.querySelectorAll('.diag-l li')).map((li) => li.textContent), btn: bt && bt.textContent, btnH: bt && Math.round(bt.getBoundingClientRect().height),
      amt: !!d.querySelector('[data-act="fixed-amt"]'), warn: (d.querySelector('.diag-w') || {}).textContent || '', foot: Array.from(d.querySelectorAll('.diag-n')).map((x) => x.textContent) }; });

  const pick = (p) => p.evaluate(() => { const box = document.getElementById('stkPick'); const tabs = Array.from(box.querySelectorAll('.stk-tabs button')).map((b) => b.textContent);
    const bt = Array.from(box.querySelectorAll('.stk-grid button')); return { tabs, sel: (box.querySelector('.stk-tabs [aria-selected="true"]') || {}).textContent, n: bt.length,
      locked: bt.filter((b) => b.classList.contains('locked')).length, aria: bt.map((b) => b.getAttribute('aria-label')), title: bt.map((b) => b.title),
      img: bt.map((b) => { const i = b.querySelector('img'); return i ? i.getAttribute('src') : ''; }), loaded: bt.every((b) => { const i = b.querySelector('img'); return i && i.complete && i.naturalWidth > 0; }) }; });
  try {
    const c = await ctx(); const p = await c.newPage(); watch(p, 'stk');
    await p.goto(BASE + 'app.html?start=1', { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('.splash [data-act="demo"]', { timeout: 8000 }); await p.$eval('.splash [data-act="demo"]', (x) => x.click());
    await p.waitForSelector('h1.hello', { timeout: 6000 });
    await p.evaluate(() => { GC.store.S.demo = false; GC.store.save(); });
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForSelector('h1.hello', { timeout: 6000 }); await sleep(600);
    // ── 1) 엔진: 무료 · 미구매(이 기기 모드) ──
    const en = await p.evaluate(() => { const S = soloStickers, f = S.PACKS[0];
      return { demo: GC.store.S.demo, first: f.id, sku: f.sku, name: f.name, price: f.price, n: f.items.length, toks: f.items.map((it) => 'p:feel/' + it[0]), three: f.items.every((it) => it.length === 3 && it[2]),
        tokOk: f.items.every((it) => S.isToken('p:feel/' + it[0])), lab: S.label('p:feel/zombie'), feel: S.canUse('feel'), free: S.canUse('free'),
        paid: ['koknyang', 'cafe', 'gold'].map((id) => S.canUse(id)), prices: S.PACKS.filter((x) => x.sku).map((x) => x.id + ':' + x.price).join(), owned: Object.keys(S.owned()).join(),
        order: S.PACKS.map((x) => x.id).join() }; });
    ok('PACKS 맨 앞 「장사 공감」(feel · sku 없음 · 0원 · 24종 · [id, 이름, 설명])', en.first === 'feel' && en.sku === '' && en.name === '장사 공감' && en.price === 0 && en.n === 24 && en.three && en.order === 'feel,free,koknyang,cafe,gold', en);
    ok('토큰 p:feel/<영문 소문자> 24개 모두 isToken · 라벨 「진상 좀비」', en.toks.every((t) => /^p:feel\/[a-z]+$/.test(t)) && en.tokOk && en.lab === '진상 좀비' && en.toks.join() === IDS.map((i) => 'p:feel/' + i).join(), en.toks);
    ok('무료 · 미구매(견본 아님): canUse(feel) · canUse(free) true · 유료 3팩 잠김(1,900 · 2,900 · 3,900) · owned 는 free 만', !en.demo && en.feel && en.free && en.paid.every((x) => !x) && en.prices === 'koknyang:1900,cafe:2900,gold:3900' && en.owned === 'free', en);
    // ── 2) 고르기 창: 첫 탭 장사 공감 24 · 잠금 없음 · 이름 / 이름 — 설명 ──
    const day = await p.evaluate(() => GC.u.today());
    await p.evaluate((d) => soloStickers.openPicker({ title: '스티커 고르기', current: '', onPick: (v) => GC.bridge.daySet(d, v) }), day);
    await p.waitForSelector('#stkPick:not([hidden])', { timeout: 3000 }); await sleep(900);
    const pk = await pick(p);
    ok('#stkPick 첫 탭 「장사 공감」 · 24 버튼 · 잠김 0 · 그림 24개 모두 불러옴', pk.tabs[0] === '장사 공감' && pk.sel === '장사 공감' && pk.n === 24 && pk.locked === 0 && pk.loaded && pk.img[0] === 'stickers/premium/feel-zombie.svg', pk);
    ok('버튼 aria-label 은 이름만 · title 은 「이름 — 한 줄 설명」', pk.aria[0] === '진상 좀비' && pk.title[0] === '진상 좀비 — 진상 손님 맞고 영혼 털린 날' && pk.aria.every((a, i) => pk.title[i].startsWith(a + ' — ')), { a: pk.aria.slice(0, 3), t: pk.title.slice(0, 3) });
    ok('탭: 무료 맛보기 · 유료 3팩 · 무료 이모지 8팩 그대로 (장사 공감 + 4 + 8 = 13)', pk.tabs.length === 13 && pk.tabs.slice(1, 5).join() === '새 스타일 맛보기,콕냥 파일럿,파스텔 카페·디저트,골드 스탬프', pk.tabs);
    await shot(p, 'stk-pick-feel');
    ok('고르기 창 360px 넘침 0', (await over(p)) <= 0);
    await p.click('#stkPick .stk-grid button[aria-label="슈퍼맨 으쌰"]'); await sleep(400);
    ok('장사 공감 스티커를 날짜에 붙임(미구매도 바로 · 이 기기 칸에 p:feel/superman)', JSON.parse(await p.evaluate(() => localStorage.getItem('soloGagebuStickers:guest') || '{}'))[day] === 'p:feel/superman');
    // 무료 맛보기 탭은 그대로 열림 · 유료 탭은 잠김
    await p.evaluate(() => soloStickers.openPicker({ title: 't', current: '', onPick: () => {} })); await sleep(300);
    await p.click('#stkPick .stk-tabs button:nth-child(2)'); await sleep(300); const fr = await pick(p);
    await p.click('#stkPick .stk-tabs button:nth-child(3)'); await sleep(300); const ko = await pick(p);
    await p.click('#stkPick .stk-tabs button:nth-child(6)'); await sleep(300); const em = await pick(p);
    ok('무료 맛보기 4종 잠금 없음 · 콕냥 12종 잠김 · 이모지 첫 팩 잠금 없음', fr.n === 4 && fr.locked === 0 && ko.n === 12 && ko.locked === 12 && em.n > 0 && em.locked === 0, { fr, ko: ko.locked, em: em.locked });
    await p.evaluate(() => { const b = document.querySelector('#stkPick .stk-foot .stk-btn:last-child'); b.click(); }); await sleep(500);
    // ── 3) 샵: 장사 공감 「무료 · 누구나」 · 미리보기 44px · 유료 3팩 구매 단추 ──
    await p.evaluate(() => soloStickers.openShop()); await p.waitForSelector('#stkShop:not([hidden])', { timeout: 3000 }); await sleep(300);
    const sh = await p.evaluate(() => Array.from(document.querySelectorAll('#stkShop .stk-pack')).map((c) => ({ id: c.dataset.pack, locked: c.classList.contains('locked'), badge: (c.querySelector('.stk-badge') || {}).textContent || '',
      buy: (c.querySelector('.stk-btn.pri, .stk-btn.apr') || {}).textContent || '', n: c.querySelector('.n').textContent, pv: Array.from(c.querySelectorAll('.stk-prev img')).map((i) => +i.getAttribute('width')) })));
    const f = sh[0] || {};
    ok('샵 맨 위 장사 공감: 「무료 · 누구나」 배지 · 잠금 없음 · 「24종 · 무료」 · 미리보기 44px', f.id === 'feel' && !f.locked && f.badge === '무료 · 누구나' && /^24종/.test(f.n) && f.pv.length === 6 && f.pv.every((w) => w === 44), f);
    await p.click('#stkShop .stk-pack[data-pack="feel"] .stk-more'); await sleep(300);
    const all = await p.evaluate(() => { const im = Array.from(document.querySelectorAll('#stkShop .stk-pack[data-pack="feel"] .stk-prev img')); return { n: im.length, ok: im.every((i) => i.getAttribute('width') === '44' && i.complete && i.naturalWidth > 0 && i.getBoundingClientRect().width >= 30) }; });
    ok('「24종 전부 보기」 → 24개 모두 44px로 불러옴', all.n === 24 && all.ok, all);
    ok('유료 3팩 잠김 · 「🔒 값 구매」 그대로 · 무료 맛보기 「무료 · 누구나」', sh.filter((x) => ['koknyang', 'cafe', 'gold'].includes(x.id)).every((x) => x.locked && /구매/.test(x.buy)) && (sh.find((x) => x.id === 'free') || {}).badge === '무료 · 누구나', sh);
    await shot(p, 'stk-shop-feel');
    ok('샵 360px 넘침 0', (await over(p)) <= 0);
    // ── 4) 저장 규칙: sku 없는 팩은 기기 · 계정 구매 목록에 넣지 않음 ──
    const ls = await p.evaluate(() => Object.keys(localStorage).filter((k) => /^soloStickerPacks:/.test(k)).map((k) => localStorage.getItem(k)).join());
    ok('soloStickerPacks:* 에 feel/free 저장 안 함', !/feel|free/.test(ls), ls);
    ok('콘솔 오류 0', !errors.length, errors.slice(0, 5));
    await c.close();
  } catch (e) { ok('실행 중 오류 없음', false, e.stack); }
  await b.close(); server.close();
  console.log('\n' + results.filter(Boolean).length + '/' + results.length + ' 통과');
  process.exit(results.every(Boolean) ? 0 : 1);
})();
