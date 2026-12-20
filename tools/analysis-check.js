// v62.36 📊 지출 분석 페이지 확인(Playwright). 실행: 저장소 폴더에서 node tools/analysis-check.js [스크린샷 폴더] — 실패가 하나라도 있으면 exit 1
// 체험판 샘플 장부로: 페이지 순서(첫 화면 → 달력 → 지출 분석 → 채널) · 탭 2개 · 큰 것부터·% 합 100 · 식자재 드릴다운(감자튀김·음료·주류) · 월 이동 · 팁 문구 · 390/320 넘침·금액 잘림
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8767, BASE = `http://localhost:${PORT}/gagecockpit/`, SHOTS = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, BASE).pathname); let f = path.join(ROOT, u.replace(/^\/gagecockpit\//, '') || 'index.html');
  if (!u.startsWith('/gagecockpit/') || !f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let fail = 0, n = 0; const ok = (name, pass, info) => { n++; if (!pass) fail++; console.log((pass ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  — ' + (typeof info === 'string' ? info : JSON.stringify(info)) : '')); };
const TIP = '🤖 "이번 달 커피에 얼마 썼어?"처럼 피클에게 물어보면 바로 알려드려요';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const src = fs.readFileSync(path.join(ROOT, '2d.html'), 'utf8');
  ok('PAGES = home·cal·chart·channels·menu', src.includes("const PAGES = ['home', 'cal', 'chart', 'channels', 'menu'];"));
  ok('넘김 막대 P4 = home·cal·chart·channels', src.includes("const P4 = ['home', 'cal', 'chart', 'channels']"));
  ok('ai-agent.txt·내장 지침 「세 번 넘기면」', ['ai-agent.txt', '2d.html'].every(f => fs.readFileSync(path.join(ROOT, f), 'utf8').includes('옆으로 세 번 넘기면(첫 화면 → 달력 → 지출 분석 → 채널 연결 상태)')) && !src.includes('두 번 넘기면'));
  const vers = [src.match(/window\.APP_VERSION = '([^']+)'/)[1], fs.readFileSync(path.join(ROOT, '3d.html'), 'utf8').match(/const APP_VERSION = '([^']+)'/)[1], fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/const VERSION = '([^']+)'/)[1]];
  ok('버전 3곳 같음', vers.every(v => v === vers[0]), vers.join(' · '));

  await new Promise(r => server.listen(PORT, r));
  const b = await chromium.launch(), errs = [];
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, locale: 'ko-KR' });
  await c.route(/^https?:\/\/(?!localhost|cdnjs\.cloudflare\.com|cdn\.tailwindcss\.com|cdn\.jsdelivr\.net)/, r => { // v63: FIREBASE_DIR(npm firebase@10.7.1)가 있으면 gstatic SDK 를 그 파일로(CDN 이 막힌 환경용)
    const m = /^https:\/\/www\.gstatic\.com\/firebasejs\/10\.7\.1\/(firebase-[a-z]+\.js)$/.exec(r.request().url()), F = process.env.FIREBASE_DIR;
    if (m && F && fs.existsSync(path.join(F, m[1]))) return r.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(F, m[1])) });
    return r.abort(); });
  await c.addInitScript(() => { try { localStorage.setItem('soloTourDoneV1', '1'); localStorage.setItem('soloInstallTipSeen', '1'); } catch (e) {} });
  const p = await c.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + '2d.html?mode=pro&start=1', { waitUntil: 'load' }); await sleep(1500);
  await p.evaluate(() => { startDemoMode(); }); await sleep(1500);
  await p.evaluate(() => { document.querySelectorAll('[id$="Modal"]').forEach(m => m.classList.add('hidden')); });
  const view = () => p.evaluate(() => document.querySelector('main').dataset.v30View);

  // ---------- 페이지 순서: 오른쪽 막대 ----------
  const hdl = await p.evaluate(() => { const h = document.getElementById('v6212Hdl'); return { dots: h.querySelectorAll('i').length, h: h.getBoundingClientRect().height, sh: h.querySelector('span').getBoundingClientRect().height }; });
  ok('넘김 막대 점 4개 · 88px 안', hdl.dots === 4 && hdl.h <= 88 && hdl.sh <= 88, hdl);
  const seq = [await view()];
  for (let i = 0; i < 4; i++) { await p.click('#v6212Hdl'); await sleep(900); seq.push(await view()); if (seq[seq.length - 1] === 'chart') ok('지출 분석에서 막대 aria-label (3/4)', /\(3\/4\)/.test(await p.getAttribute('#v6212Hdl', 'aria-label'))); }
  ok('막대: 첫 화면 → 달력 → 지출 분석 → 채널 → 첫 화면', seq.join('>') === 'home>cal>chart>channels>home', seq.join(' > '));
  const handleB = await p.evaluate(() => document.querySelector('#v6212Hdl b').getBoundingClientRect().bottom - document.querySelector('#v6212Hdl span').getBoundingClientRect().bottom);
  ok('손잡이가 막대 밖으로 안 나감(첫 화면)', handleB <= 0.5, handleB);

  // ---------- 페이지 순서: 손가락으로 넘기기 ----------
  const cdp = await c.newCDPSession(p);
  const T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  async function swipeLeft() { await T('touchStart', 320, 520); for (let i = 1; i <= 8; i++) { await sleep(25); await T('touchMove', 320 - 220 * i / 8, 522); } await sleep(25); await T('touchEnd'); await sleep(1000); }
  await p.evaluate(() => window.v30Go('cal')); await sleep(900);
  await swipeLeft(); const s1 = await view(); await swipeLeft(); const s2 = await view();
  ok('밀기: 달력 → 지출 분석 → 채널', s1 === 'chart' && s2 === 'channels', s1 + ' > ' + s2);

  // ---------- 지출 분석 화면 ----------
  await p.evaluate(() => window.v30Go('chart')); await sleep(900);
  const ui = await p.evaluate(() => { const s = document.getElementById('v6236An'); return { vis: s.offsetHeight > 0, hdl: !!s.querySelector(':scope > .v59Hdl'), tabs: [...s.querySelectorAll('.tabs button')].map(b => [b.textContent, b.getAttribute('aria-selected'), b.getBoundingClientRect().height]),
    ym: document.getElementById('v6236Ym').textContent, now: s.querySelector('.now').hidden, more: document.getElementById('v6236More').open, canvasIn: !!document.querySelector('#v6236More #expenseChart'),
    tip: (s.querySelector('.aitip') || {}).textContent, last: s.lastElementChild.className }; });
  ok('지출 분석 화면 보임 · 「▾ 다른 기능」 핸들', ui.vis && ui.hdl);
  ok('탭 2개 = 👤 개인 생활비 · 🏪 가게 지출(기본 가게)', ui.tabs.length === 2 && ui.tabs[0][0] === '👤 개인 생활비' && ui.tabs[1][0] === '🏪 가게 지출' && ui.tabs[1][1] === 'true' && ui.tabs[0][1] === 'false', ui.tabs);
  ok('탭 누르는 칸 44px 이상', ui.tabs.every(t => t[2] >= 44));
  ok('도넛은 접힌 「📈 원그래프·전월 비교로 보기」 안', ui.canvasIn && !ui.more);
  ok('팁 문구 정확 · 맨 아래', ui.tip === TIP && ui.last === 'aitip', ui.tip);

  const chk = await p.evaluate(() => { const out = {}; ['store', 'personal'].forEach(t => { const S = v6236An.stats(t, getFilteredData());
    out[t] = { tot: S.tot, n: S.cats.length, desc: S.cats.every((c, i, a) => !i || a[i - 1].a >= c.a), sum: Math.round(S.cats.reduce((s, c) => s + c.p, 0) * 10) / 10,
      items: S.cats.every(c => c.items.every((x, i, a) => !i || a[i - 1].a >= x.a) && Math.abs(c.items.reduce((s, x) => s + x.p, 0) - 100) <= 0.6 && c.items.reduce((s, x) => s + x.a, 0) === c.a) }; });
    out.dash = parseInt(document.getElementById('totalExpense').textContent.replace(/\D/g, ''), 10); return out; });
  ['store', 'personal'].forEach(t => ok(t + ': 항목 있음 · 큰 것부터 · % 합 100(±0.6) · 품목 합 = 항목 금액', chk[t].n > 1 && chk[t].desc && Math.abs(chk[t].sum - 100) <= 0.6 && chk[t].items, chk[t]));
  ok('가게 합계 = 첫 화면 「가게 지출」', chk.store.tot === chk.dash, chk.store.tot + ' / ' + chk.dash);
  const rows = await p.evaluate(() => [...document.querySelectorAll('#v6236An .rows > li > .r')].map(r => ({ k: r.dataset.k, v: r.querySelector('.v').textContent, h: r.getBoundingClientRect().height })));
  ok('화면 줄 = 큰 것부터 · 「금액 · %」 · 줄 높이 44px 이상', rows.length === chk.store.n && rows.every(r => /^[\d,]+원 · [\d.]+%\d+건$/.test(r.v) && r.h >= 44), rows.slice(0, 3));

  // ---------- 드릴다운 ----------
  await p.click('#v6236An .r[data-k="식자재"]'); await sleep(300);
  const dd = await p.evaluate(() => { const r = document.querySelector('#v6236An .r[data-k="식자재"]'), s = document.getElementById(r.getAttribute('aria-controls'));
    return { exp: r.getAttribute('aria-expanded'), vis: s.offsetHeight > 0, after: r.nextElementSibling === s, items: [...s.querySelectorAll('.it .nm')].map(x => x.textContent), modal: !!document.querySelector('[id$="Modal"]:not(.hidden)') }; });
  ok('식자재 누르면 바로 아래 펼침(모달 아님)', dd.exp === 'true' && dd.vis && dd.after && !dd.modal);
  ok('식자재 품목에 감자튀김·콜라·음료·주류', ['감자튀김', '콜라·음료', '주류'].every(k => dd.items.includes(k)) && dd.items.length <= 8, dd.items.join(', '));
  await p.click('#v6236An .r[data-k="식자재"]'); await sleep(200);
  ok('다시 누르면 접힘', await p.evaluate(() => document.querySelector('#v6236An .r[data-k="식자재"]').getAttribute('aria-expanded') === 'false'));
  await p.click('#v6236An .r[data-k="식자재"]'); await sleep(300);
  if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, 'analysis-390-store.png'), fullPage: true }); }

  // ---------- 개인 생활비 탭 ----------
  await p.click('#v6236An .tabs button[data-t="personal"]'); await sleep(300);
  const pe = await p.evaluate(() => { const r = document.querySelector('#v6236An .r[data-k="외식"]'); if (!r) return null; r.click(); return [...document.getElementById(r.getAttribute('aria-controls')).querySelectorAll('.it .nm')].map(x => x.textContent); });
  ok('개인 외식 → 가족 외식 · 하이네켄 논알콜 · 커피', !!pe && ['가족 외식', '커피'].every(k => pe.includes(k)) && pe.some(k => /하이네켄 논알콜/.test(k)), pe);
  if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'analysis-390-personal.png'), fullPage: true });

  // ---------- 넘침·잘림 (390 · 320) ----------
  for (const w of [390, 320]) { await p.setViewportSize({ width: w, height: 844 }); await sleep(300);
    const o = await p.evaluate(() => { const vw = document.documentElement.clientWidth, bad = [];
      document.querySelectorAll('#v6236An .v, #v6236An .tot strong, #v6236An .mon, #v6236An .tabs button').forEach(e => { const r = e.getBoundingClientRect(); if (e.offsetParent && (r.right > vw + 0.5 || r.left < -0.5 || e.scrollWidth > e.clientWidth + 1)) bad.push(e.textContent.slice(0, 30)); });
      const tip = document.querySelector('#v6236An .aitip'), cs = getComputedStyle(tip);
      return { sw: document.documentElement.scrollWidth, vw, bad, tipLines: Math.round((tip.getBoundingClientRect().height - parseFloat(cs.paddingTop) - parseFloat(cs.borderTopWidth)) / parseFloat(cs.lineHeight)), tipFs: parseFloat(cs.fontSize) }; });
    ok(w + 'px: 가로 넘침 0 · 금액 잘림 0', o.sw <= o.vw && !o.bad.length, o);
    ok(w + 'px: 팁 1~2줄 · 11~12px', o.tipLines <= 2 && o.tipFs >= 11 && o.tipFs <= 12, o.tipLines + '줄 ' + o.tipFs + 'px');
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'analysis-' + w + '.png'), fullPage: true }); }
  await p.setViewportSize({ width: 390, height: 844 });

  // ---------- 월 이동 ----------
  const m0 = await p.evaluate(() => [document.getElementById('yearSelect').value, document.getElementById('monthSelect').value]);
  await p.click('#v6236An .mon [data-m="-1"]'); await sleep(400);
  const m1 = await p.evaluate(() => ({ ys: document.getElementById('yearSelect').value, ms: document.getElementById('monthSelect').value, ym: document.getElementById('v6236Ym').textContent, now: document.querySelector('#v6236An .now').hidden,
    view: document.querySelector('main').dataset.v30View, tab: document.querySelector('#v6236An .tabs [aria-selected="true"]').dataset.t, tot: document.querySelector('#v6236An .tot strong').textContent }));
  await p.evaluate(() => window.v30Go('cal')); await sleep(900); m1.cal = await p.evaluate(() => (document.getElementById('v59M') || {}).value); // 달력은 열릴 때 그린다
  await p.evaluate(() => window.v30Go('chart')); await sleep(900);
  const pm = m0[1] === '01' ? '12' : String(+m0[1] - 1).padStart(2, '0');
  ok('‹ 이전 달: 위쪽 기간·제목·달력 함께 · 화면·탭 그대로', m1.ms === pm && m1.ym === (pm === '12' && m0[1] === '01' ? +m0[0] - 1 : m0[0]) + '년 ' + (+pm) + '월' && !m1.now && +m1.cal === +pm && m1.view === 'chart' && m1.tab === 'personal', m1);
  await p.click('#v6236An .now'); await sleep(400);
  const m2 = await p.evaluate(() => [document.getElementById('yearSelect').value, document.getElementById('monthSelect').value, document.querySelector('#v6236An .now').hidden]);
  ok('「이번 달」로 돌아옴 · 버튼 숨김', m2[0] === m0[0] && m2[1] === m0[1] && m2[2], m2);
  await p.evaluate(() => { const ms = document.getElementById('monthSelect'); ms.value = 'ALL'; ms.dispatchEvent(new Event('change')); }); await sleep(300);
  ok('연간 전체 → 「YYYY년 전체」 · 연 합계', await p.evaluate(() => /^\d{4}년 전체$/.test(document.getElementById('v6236Ym').textContent) && /년 지출 합계/.test(document.querySelector('#v6236An .tot small').textContent)));
  await p.evaluate(() => { const ms = document.getElementById('monthSelect'); ms.value = String(getKstParts().month).padStart(2, '0'); ms.dispatchEvent(new Event('change')); });
  // 다시 열면 가게 탭 기본
  await p.evaluate(() => window.v30Go('channels')); await sleep(800); await p.evaluate(() => window.v30Go('chart')); await sleep(800);
  ok('다시 열면 「🏪 가게 지출」', await p.evaluate(() => document.querySelector('#v6236An .tabs [aria-selected="true"]').dataset.t === 'store'));
  // 원그래프 펼치면 도넛이 그려짐
  await p.click('#v6236More > summary'); await sleep(800);
  ok('원그래프 펼치면 도넛·카테고리 상세 보임', await p.evaluate(() => { const cv = document.getElementById('expenseChart'); return cv.getBoundingClientRect().width > 50 && !!document.querySelector('#v6236More #v625Cats .r'); }));
  ok('페이지 오류 없음', !errs.length, errs.slice(0, 3));

  await b.close(); server.close();
  console.log('\n' + (n - fail) + '/' + n + ' 통과'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
