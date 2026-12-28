// 용돈기입장 확인: 시작 화면 · 첫 인터뷰(호칭 → 예산 → 매달 나가는 돈 → 금액 → 확인 → 피클 연결) · 기본 항목 8개와 옛 항목 옮기기 · 「이번 달 어디에 얼마나 썼나」 · 호칭(사장님 0 · 회원님) · 「이번 달 용돈 브리핑」과 한 줄 솔루션 ·
// 쓰던 사람 배너 · 설정 「내 용돈기입장」 · 피클 안내 · 견본 · 가게 모드 회귀 · 360px 넘침 0 · 콘솔 오류 0
// 실행: 저장소 폴더에서 node tools/pocket-check.js [스크린샷 폴더]  (FIREBASE_DIR 은 app-check 와 같음)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), PORT = 8779, BASE = `http://localhost:${PORT}/`, SHOTS = process.argv[2];
const FB = process.env.FIREBASE_DIR || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.css': 'text/css' };
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, BASE).pathname);
  if (!u.startsWith('/')) { r.writeHead(404); return r.end(); }
  const f = path.join(ROOT, u.slice('/'.length) || 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const results = [];
const ok = (name, pass, info) => { results.push(!!pass); console.log((pass ? 'PASS ' : 'FAIL ') + name + (info !== undefined && !pass ? '  — ' + (typeof info === 'string' ? info : JSON.stringify(info)) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));


(async () => {
  // ── 0) 파일: 버전 · 셸 · 스크립트 · 피클 지침 v62 ──
  const src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const SW = src('sw.js'), AG = src('ai-agent.txt'), D2 = src('2d.html');
  const emb = (/<script type="text\/plain" id="ai-agent-instructions">([\s\S]*?)<\/script>/.exec(D2) || [])[1] || '';
  ok('버전 v64.47 (sw.js · 2d.html · 3d.html) · 셸 · app.html 에 js/pocket.js', SW.includes("const VERSION = 'v64.47'") && D2.includes("window.APP_VERSION = 'v64.47'") && src('3d.html').includes("const APP_VERSION = 'v64.47'") &&
    SW.includes("'js/bench.js', 'js/pocket.js'") && src('app.html').includes('<script src="js/pocket.js"></script>'));
  ok('ai-agent.txt v62: 개인(용돈기입장) 브리핑 · 12번 용돈기입장 단락(basis pocket · k budget/top/fixed/tip · 호칭 nick · 사장님 금지) · 2d.html 사본과 똑같음',
    AG.includes('(v63 · 2026-12-22 ·') && /\[용돈기입장일 때 — 가게 진단 대신 개인 브리핑\]/.test(AG) && AG.includes("basis:'pocket'") && ["k:'budget'", "k:'top'", "k:'fixed'", "k:'tip'"].every((x) => AG.includes(x)) && /호칭은 config\.nick \+ 님\(없으면 「회원님」\)/.test(AG) && emb.trim() === AG.trim());
  const PA = src('ai-agent-pocket.txt'); const CATS = ['식비', '카페·간식', '생활·공과금', '쇼핑·의류', '여가·취미', '교통·주유', '건강·병원', '경조사·기타'];
  const SHOPW = /배달의민족|배민|쿠팡이츠|요기요|토스|포스기|\bPOS\b|알바|근태|식자재|발주|매출|이익률|원가|경영|사장님|가게 장부/;
  ok('ai-agent-pocket.txt: 장사 말 0 · 입력 형식 · 8개 항목 · mode=pocket&by=pickle 주소만 · basis pocket(budget/top/fixed/tip) · 중복 1건 · 취소 · 셸에 있음',
    !SHOPW.test(PA) && PA.includes('가게콕핏 자동입력') && CATS.every((x) => PA.includes(x)) && (PA.match(/gagecockpit\/\S*/g) || []).every((x) => x.startsWith('gagecockpit/?mode=pocket&by=pickle')) &&
    ["basis: 'pocket'", "k: 'budget'", "k: 'top'", "k: 'fixed'", "k: 'tip'", '1건만 남기고', '취소'].every((x) => PA.includes(x)) && SW.includes("'ai-agent-pocket.txt'"), (PA.match(SHOPW) || [])[0]);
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

  const noBoss = (p) => p.evaluate(() => !/사장님/.test(document.body.innerText));
  const hello = (p) => p.evaluate(() => (document.querySelector('h1.hello') || {}).textContent || '');
  const card = (p) => p.evaluate(() => { const c = document.querySelector('section.pkb'); if (!c) return null; const li = (k) => { const e = c.querySelector('li[data-k="' + k + '"]'); return e ? e.textContent : ''; };
    return { mode: c.dataset.mode, eb: c.querySelector('.eyebrow').textContent, budget: li('budget'), top: li('top'), fixed: li('fixed'), tip: Array.from(c.querySelectorAll('.pkb-tip p')).map((x) => x.textContent), meter: !!c.querySelector('li[data-k="budget"] .meter'),
      acts: Array.from(c.querySelectorAll('[data-act]')).map((b) => b.dataset.act), after: c.previousElementSibling && c.previousElementSibling.classList.contains('brief') }; });
  const ivName = (p) => p.evaluate(() => { const iv = document.getElementById('iv'); return iv && !iv.hidden ? document.getElementById('ivName').textContent : ''; }); // 지금 단계 이름
  const qOf = (p) => p.evaluate(() => document.querySelector('#ivStep .iv-q').textContent.replace(/\s+/g, ''));
  const next = async (p) => { await p.click('#ivNext'); await sleep(350); };
  const closeIv = async (p) => { await p.evaluate(() => { document.getElementById('ivClose').click(); }); await sleep(300); await p.evaluate(() => { const b = Array.from(document.querySelectorAll('.sh-wrap.on button')).find((x) => x.textContent.trim() === '그만 적기'); if (b) b.click(); }); await sleep(600); };
  try {
    // ── 1) 용돈기입장으로 처음: 시작 화면 → 인터뷰 → 홈 ──
    const c = await ctx(); const p = await c.newPage(); watch(p, 'pocket');
    await p.goto(BASE + 'app.html?mode=pocket&start=1', { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('.splash', { timeout: 8000 }); await sleep(1800);
    const wl = await p.evaluate(() => ({ t: document.querySelector('.splash').innerText, b: Array.from(document.querySelectorAll('.splash .btn')).map((x) => x.textContent) }));
    ok('용돈기입장 시작 화면: 사장님 0 · 「용돈기입장, 가볍게 시작해요.」 · 시작 단추 · 「견본 용돈기입장으로 먼저 둘러보기」', !/사장님/.test(wl.t) && /용돈기입장,\s*가볍게 시작해요\./.test(wl.t.replace(/\n/g, ' ')) && /구글 계정으로 시작하기|용돈기입장 시작하기/.test(wl.b[0]) && wl.b[1] === '견본 용돈기입장으로 먼저 둘러보기', wl);
    await shot(p, 'pocket-welcome');
    // 로그인 뒤 계정에 장부가 없을 때와 같은 길: 용돈기입장 인터뷰
    await p.evaluate(() => GC.flows.pocketSetup()); await sleep(500);
    const s1 = await p.evaluate(() => ({ n: document.getElementById('ivName').textContent, q: document.querySelector('#ivStep .iv-q').textContent, inp: !!document.querySelector('#ivStep input[data-k="nick"][maxlength="12"]'), sk: document.getElementById('ivSkip').textContent, no: document.getElementById('ivNo').textContent }));
    ok('인터뷰 ① 호칭: 「어떻게 불러드릴까요?」 · 닉네임 한 칸(12자) · 「나중에」', s1.n === '호칭' && s1.q.replace(/\s+/g, '') === '어떻게불러드릴까요?' && s1.inp && s1.sk === '나중에' && s1.no === '1 / 5', s1);
    await p.fill('#ivStep input[data-k="nick"]', '민수'); await sleep(200);
    ok('호칭 미리보기 「민수님」', /민수님/.test(await p.evaluate(() => document.getElementById('hNick').textContent)));
    await next(p);
    const s2 = await p.evaluate(() => ({ q: document.querySelector('#ivStep .iv-q').textContent.replace(/\s+/g, ' ').trim(), pad: !!document.getElementById('kpN'), sk: document.getElementById('ivSkip').textContent }));
    ok('인터뷰 ② 한 달 예산: 금액 패드 · 「나중에」', s2.q.replace(/\s+/g, '') === '한달에쓸수있는돈은얼마예요?' && s2.pad && s2.sk === '나중에', s2);
    await p.evaluate(() => GC.ui.ivSet('budget', 500000)); await next(p);
    const s3 = await p.evaluate(() => ({ q: document.querySelector('#ivStep .iv-q').textContent.replace(/\s+/g, ' ').trim(), pills: Array.from(document.querySelectorAll('#ivStep [data-multi="fixedPick"]')).map((b) => b.dataset.val), sk: document.getElementById('ivSkip').textContent }));
    ok('인터뷰 ③ 매달 나가는 돈: 구독료 · 통신비 · 교통비 · 저축 · 보험료 · 학원비 · 할부금 · 「없어요」', s3.q.replace(/\s+/g, '') === '매달꼭나가는돈이있나요?' && s3.pills.join() === '구독료,통신비,교통비,저축,보험료,학원비,할부금' && s3.sk === '없어요', s3);
    await p.click('#ivStep [data-multi="fixedPick"][data-val="통신비"]'); await p.click('#ivStep [data-multi="fixedPick"][data-val="저축"]'); await next(p);
    const s4 = await p.evaluate(() => document.querySelector('#ivStep .iv-q').textContent.replace(/\s+/g, ' ').trim());
    ok("인터뷰 ④ 고른 것만 금액: 「'통신비'는 한 달에 얼마예요?」", s4.replace(/\s+/g, '') === "'통신비'는한달에얼마예요?", s4);
    await p.evaluate(() => GC.ui.ivSet('fa1', 25000)); await next(p);
    await p.evaluate(() => GC.ui.ivSet('fa3', 45000)); await next(p);
    const s5 = await p.evaluate(() => ({ r: document.querySelector('#ivStep .receipt').innerText, nx: document.getElementById('ivNext').textContent, no: document.getElementById('ivNo').textContent }));
    ok('인터뷰 ⑤ 확인: 호칭 민수님 · 한 달 예산 50만 원 · 매달 나가는 돈 2가지 · 합계 7만 원 · 「맞아요, 다음」 (6 / 7)', /민수님/.test(s5.r) && /50만 원/.test(s5.r) && /2가지 · 합계 7만 원/.test(s5.r) && s5.nx === '맞아요, 다음' && s5.no === '6 / 7', s5);
    await next(p); await sleep(900);
    const s6 = await p.evaluate(() => ({ n: document.getElementById('ivName').textContent, q: document.querySelector('#ivStep .iv-q').textContent.replace(/\s+/g, ''), t: document.getElementById('pkPrompt').textContent, nx: document.getElementById('ivNext').textContent, sk: document.getElementById('ivSkip').textContent, no: document.getElementById('ivNo').textContent }));
    ok('인터뷰 마지막 「내 비서(피클)한테 연결하기」: 전용 글(내 주소 · 사용법 · 호칭 · 예산) · 장사 말 0 · 「복사하고 피클로 공유하기」 · 「나중에」 · 7 / 7', s6.n === '피클 연결' && s6.q === '내비서(피클)한테연결하기' && s6.no === '7 / 7' && s6.nx === '복사하고 피클로 공유하기' && s6.sk === '나중에' &&
      s6.t.includes('https://gagecockpit.com/?mode=pocket&by=pickle') && s6.t.includes('https://gagecockpit.com/ai-agent-pocket.txt') && s6.t.includes('내 호칭: 민수님') && s6.t.includes('한 달 예산: 500,000원') && !s6.t.includes('모을 돈 목표') && !SHOPW.test(s6.t) && !/\n\n\n/.test(s6.t), s6);
    ok('피클 연결 단계 360px 넘침 0', (await over(p)) <= 0); await shot(p, 'pocket-connect');
    // 공유: 되면 홈으로 + 보냄 표시, 닫으면 복사 여부를 사실대로, 둘 다 안 되면 손으로 복사할 글
    const shareAs = async (mode, clip) => { await p.evaluate(([mode, clip]) => { window.__sent = null; document.querySelectorAll('.sh-wrap').forEach((x) => x.remove());
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => (clip ? (window.__clip = t, Promise.resolve()) : Promise.reject(new Error('x'))) } });
      Object.defineProperty(navigator, 'share', { configurable: true, value: mode === 'none' ? undefined : (d) => { window.__sent = d; return mode === 'ok' ? new Promise((r) => setTimeout(r, 30)) : new Promise((r, j) => setTimeout(() => j(Object.assign(new Error('a'), { name: 'AbortError' })), 30)); } }); }, [mode, clip]); };
    const seen = () => p.evaluate(() => ({ home: !!document.querySelector('h1.hello'), iv: !document.getElementById('iv').hidden, sent: window.__sent && window.__sent.text, clip: window.__clip, at: !!GC.store.S.seen.pickleAt, toast: (document.getElementById('toast') || {}).textContent || '', ta: (document.querySelector('.sh-wrap textarea') || {}).value || '' }));
    await shareAs('ok', true); await next(p); await sleep(500); const sh1 = await seen();
    ok('[복사하고 피클로 공유하기] → 복사 + 공유 창 → 홈', sh1.home && !sh1.iv && sh1.sent === s6.t && sh1.clip === s6.t && sh1.at && /피클로 보냈어요/.test(sh1.toast), sh1);
    await shareAs('abort', true); await p.evaluate(() => GC.auto.act('pickle-share')); await sleep(400); const sh2 = await seen();
    await shareAs('abort', false); await p.evaluate(() => GC.auto.act('pickle-share')); await sleep(500); const sh3 = await seen();
    await shareAs('none', false); await p.evaluate(() => GC.auto.act('pickle-share')); await sleep(700); const sh4 = await seen();
    ok('공유를 닫음(복사됨 → 복사해 두었다고 안내 · 복사 막힘 → 손으로 복사할 글) · 공유 없는 기기에서 복사도 막힘 → 손으로 복사할 글', /복사해 두었으니/.test(sh2.toast) && !sh2.ta && sh3.ta === s6.t && sh4.ta === s6.t, { sh2, sh3: sh3.toast, sh4: sh4.toast });
    await p.evaluate(() => { document.querySelectorAll('.sh-wrap').forEach((x) => x.remove()); document.body.classList.remove('locked'); GC.ui.home(); }); await sleep(400);
    const w0 = await p.evaluate(() => { const e = document.querySelector('.pkw'); return e && { t: e.innerText, b: !!e.querySelector('[data-act="pk-out"]'), r: e.querySelectorAll('.pkw-r').length }; });
    ok('「이번 달 어디에 얼마나 썼나」 빈 상태: 안내 + [쓴 돈 적기]', w0 && /아직 쓴 돈이 없어요/.test(w0.t) && w0.b && w0.r === 0, w0);
    const cf = await p.evaluate(() => { const c = GC.store.S.config; return { nick: c.nick, budget: c.budget, fa: c.fixedAmt, pf: c.pocketFixed, on: c.pocketOnboarded, at: c.pocketAt, ik: c.industryKey, mode: c.mode, name: c.name, setup: GC.store.S.setup, demo: GC.store.S.demo, n: GC.store.S.ledger.length, t: GC.u.today() }; });
    ok('저장: nick 민수 · budget 500000 · fixedAmt {통신비 25000, 저축 45000} · pocketFixed · pocketOnboarded · pocketAt 오늘 · 업종 pocket · 이름 내 용돈기입장', cf.nick === '민수' && cf.budget === 500000 && cf.fa['통신비'] === 25000 && cf.fa['저축'] === 45000 && Object.keys(cf.fa).length === 2 &&
      cf.pf.join() === '통신비,저축' && cf.on === true && cf.at === cf.t && cf.ik === 'pocket' && cf.mode === 'pocket' && cf.name === '내 용돈기입장' && cf.setup && !cf.demo && cf.n === 0, cf);
    const h1 = await hello(p);
    ok('홈 인사말 「…, 민수님.」 · 화면에 사장님 0', /,\s*민수님\.$/.test(h1.replace(/\s+/g, ' ').trim()) && await noBoss(p), h1);
    const k0 = await card(p);
    ok('장부 0건 + 예산만: 카드(현황 바로 아래) · 「목표 예산 50만 원 중 0% 썼어요」 · 하루 한도 · 막대 · 「아직 나간 돈이 없어요」 · 고정비 70,000원(통신비 · 저축) · 한 줄 솔루션',
      k0 && k0.after && k0.eb === '이번 달 용돈 브리핑' && /목표 예산 50만 원 중 0% 썼어요/.test(k0.budget) && /남은 기간\(오늘 포함\) \d+일 동안 하루 약 [\d,]+원 쓸 수 있어요/.test(k0.budget) && k0.meter &&
      /아직 나간 돈이 없어요/.test(k0.top) && /매달 나가는 고정비 70,000원/.test(k0.fixed) && /통신비 · 저축/.test(k0.fixed) && k0.tip.length >= 1, k0);
    // 지출 10만 원(수입 0원)
    await p.evaluate(() => { const t = GC.u.today(); GC.store.add({ type: 'variable', scope: 'store', date: t, category: '카페·간식', amount: 100000 }); GC.ui.refresh(); }); await sleep(500);
    const k1 = await card(p);
    ok('지출 10만 원 · 수입 0원: 「20% 썼어요」 · 「카페·간식에 제일 많이 나갔어요 · 10만 원 (100%)」 · 「받은 용돈·수입도 적어 두면…」', k1 && /50만 원 중 20% 썼어요/.test(k1.budget) && /카페·간식에 제일 많이 나갔어요 · 10만 원/.test(k1.top) && /\(100%\)/.test(k1.top) &&
      k1.tip.some((x) => /받은 용돈·수입도 적어 두면 남은 돈이 더 정확해져요/.test(x)) && k1.tip.length === 2, k1);
    // 예산 초과
    await p.evaluate(() => { GC.store.add({ type: 'variable', scope: 'store', date: GC.u.today(), category: '식비', amount: 450000 }); GC.store.add({ type: 'sales', date: GC.u.today(), category: '용돈', amount: 300000 }); GC.ui.refresh(); }); await sleep(500);
    const k2 = await card(p);
    ok('예산 초과: 「예산을 5만 원 넘었어요」 · 솔루션 「…꼭 나가는 돈만…」 · 수입 있으면 수입 안내 없음 · 식비가 제일 많이', k2 && /예산을 5만 원 넘었어요/.test(k2.budget) && /식비에 제일 많이 나갔어요/.test(k2.top) && k2.tip.length === 1 && /남은 기간은 꼭 나가는 돈만 쓰는 게 좋아요/.test(k2.tip[0]), k2);
    for (const f of ['m', 'xl']) { await p.evaluate((f) => { document.documentElement.dataset.font = f; }, f); await sleep(200); ok('용돈기입장 홈 360px 넘침 0 (' + f + ')', (await over(p)) <= 0); }
    await p.evaluate(() => { document.documentElement.dataset.font = 'm'; }); await shot(p, 'pocket-home');
    // 「이번 달 어디에 얼마나 썼나」 · 항목을 누르면 그 항목 내역만
    const wr = () => p.evaluate(() => { const e = document.querySelector('.pkw'); return { big: e.querySelector('.big').textContent, rows: Array.from(e.querySelectorAll('.pkw-r')).map((r) => [r.dataset.c, r.querySelector('b').textContent, r.querySelector('em').textContent, Math.round(parseFloat(r.querySelector('.pkw-bar i').style.width)), r.querySelector('.pkw-bar i').style.background, !!r.querySelector('.pc-i svg'), Math.round(r.getBoundingClientRect().height)]) }; });
    const w1 = await wr();
    ok('항목별 금액 · % · 막대(비율 = 폭) · 항목 색 · 아이콘 · 큰 합계', w1.big === '550,000원' && JSON.stringify(w1.rows.map((r) => r.slice(0, 6))) === JSON.stringify([['식비', '450,000원', '82%', 82, 'var(--pc1)', true], ['카페·간식', '100,000원', '18%', 18, 'var(--pc2)', true]]) && w1.rows.every((r) => r[6] >= 44), w1);
    await p.evaluate(() => { const S = GC.store; S.add({ type: 'variable', scope: 'store', date: S.S.ledger[0].date, category: '식비', amount: 1000, memo: '김밥' }); const [y, m] = GC.u.today().split('-').map(Number); S.add({ type: 'variable', scope: 'store', date: m === 1 ? (y - 1) + '-12-28' : y + '-' + String(m - 1).padStart(2, '0') + '-28', category: '식비', amount: 7777, memo: '지난달' }); GC.ui.refresh(); }); await sleep(300);
    await p.click('.pkw-r[data-c="식비"]'); await sleep(500);
    const lf = () => p.evaluate(() => ({ name: GC.ui.current().name, chip: (document.querySelector('.lcat') || {}).innerText || '', rows: Array.from(document.querySelectorAll('#lr .item .it b')).map((b) => b.textContent.trim()), sum: Array.from(document.querySelectorAll('#lr .sum3 b')).map((b) => b.textContent), ic: document.querySelectorAll('#lr .item .pc-i').length }));
    const l1 = await lf(); await shot(p, 'pocket-cat-list');
    ok('항목 누름 → 이번 달 그 항목 내역만(지난달 · 다른 항목 · 들어온 돈 없음) · 「식비만 보는 중 · 모두 보기」', l1.name === 'list' && /식비/.test(l1.chip) && l1.rows.length === 2 && l1.rows.every((x) => x === '식비') && l1.ic === 2, l1);
    ok('항목 내역 360px 넘침 0', (await over(p)) <= 0);
    await p.click('[data-act="list-cat-off"]'); await sleep(300); const l2 = await lf();
    ok('「모두 보기」 → 이번 달 나간 돈 모두', !l2.chip && l2.rows.length === 3, l2);
    await p.evaluate(() => { const S = GC.store.S; S.ledger = S.ledger.filter((e) => e.memo !== '김밥' && e.memo !== '지난달'); GC.store.save(); GC.ui.home(); }); await sleep(300);
    // 계산 규칙(앱 계산): 예산 없음 · 여유 · 빠름
    const rules = await p.evaluate(() => { const P = GC.pocket, t = GC.u.today(), S = GC.store.S, keep = S.ledger, kc = Object.assign({}, S.config);
      const run = (cfg, rows) => { S.ledger = rows; S.config = Object.assign({}, kc, cfg); const r = P.compute(S.config, t); return r; };
      const day = +t.slice(8), dim = GC.u.daysIn(+t.slice(0, 4), +t.slice(5, 7));
      const none = run({ budget: 0 }, []); const slow = run({ budget: 1000000 }, [{ id: 'a', type: 'variable', scope: 'store', date: t, category: '간식', amount: 10000 }, { id: 'b', type: 'sales', date: t, category: '용돈', amount: 10000 }]);
      const fastAmt = Math.round(1000000 * Math.min(1, day / dim + 0.1));
      const fast = run({ budget: 1000000 }, [{ id: 'a', type: 'variable', scope: 'store', date: t, category: '간식', amount: fastAmt }, { id: 'b', type: 'sales', date: t, category: '용돈', amount: 10000 }]);
      S.ledger = keep; S.config = kc;
      return { none: none.lines[0].text + '|' + none.lines[0].act + '|' + none.tips[0], slow: slow.tips.join('|'), fast: fast.tips.join('|'), fastAmt, day, dim }; });
    ok('솔루션 규칙: 예산 없음 → 예산 정하기 · 여유 → 「페이스 아주 좋아요!…저축이나 비상금」 · 빠름 → 「조금 아껴 쓰면 이번 달 목표 안에 들어와요」', /^한 달 예산을 정하면 페이스를 알려 드려요\|pk-budget,예산 정하기\|한 달 예산을 정하면 이번 달 쓸 수 있는 돈을 알려 드려요\.$/.test(rules.none) &&
      /^페이스 아주 좋아요! 남은 돈은 저축이나 비상금으로 빼 둬도 좋겠어요\.$/.test(rules.slow) && (rules.fastAmt >= 1000000 ? /예산을|딱 맞아요|조금 아껴/.test(rules.fast) : /^조금 아껴 쓰면 이번 달 목표 안에 들어와요/.test(rules.fast)), rules);
    // 피클이 쓴 용돈 브리핑(basis pocket)
    await p.evaluate(() => { const t = GC.u.today(); GC.store.S.cloud = 'x'; GC.bench._doc = { forDate: t, forMonth: GC.u.ym(t), basis: 'pocket', by: 'pickle', lines: [{ k: 'budget', text: '피클이 쓴 예산 줄', value: '42%', note: '하루 약 14,500원' }, { k: 'top', text: '간식이 제일 많아요', value: '34%' }, { k: 'tip', text: '피클 솔루션 한 줄' }] }; GC.ui.refresh(); }); await sleep(400);
    const k3 = await card(p);
    ok('피클 용돈 브리핑(오늘 · basis pocket)이 있으면 「피클 브리핑 · ○월 ○일」과 그 줄', k3 && k3.mode === 'pickle' && /피클이 쓴 예산 줄/.test(k3.budget) && k3.tip[0] === '피클 솔루션 한 줄' && await p.evaluate(() => /^피클 브리핑 · \d+월 \d+일$/.test(document.querySelector('.pkb-h span').textContent)), k3);
    await p.evaluate(() => { GC.bench._doc = null; delete GC.store.S.cloud; GC.ui.refresh(); }); await sleep(300);
    // 설정: 내 용돈기입장
    await p.evaluate(() => GC.ui.go('settings')); await sleep(500);
    const sp = await p.evaluate(() => ({ panel: (document.querySelector('.pk-set h3') || {}).textContent, items: Array.from(document.querySelectorAll('.pk-set .item b')).map((b) => b.textContent), sub: Array.from(document.querySelectorAll('.pk-set .item span')).map((b) => b.textContent), shop: !!document.querySelector('[data-act="setup-edit"]') }));
    ok('설정 「내 용돈기입장」: 호칭(민수님) · 한 달 예산(50만 원) · 매달 나가는 돈(2가지 · 70,000원) · 인터뷰 다시 하기 · 「가게 정보 바꾸기」 없음 · 사장님 0', sp.panel === '내 용돈기입장' && sp.items.slice(0, 5).join() === '호칭,한 달 예산,매달 나가는 돈,용돈기입장 인터뷰 다시 하기,내 비서(피클)한테 연결하기' &&
      sp.sub[0] === '민수님' && sp.sub[1] === '50만 원' && sp.sub[2] === '2가지 · 70,000원' && !sp.shop && await noBoss(p), sp);
    ok('설정 360px 넘침 0', (await over(p)) <= 0); await shot(p, 'pocket-settings');
    await p.click('.pk-set [data-act="pk-connect"]'); await sleep(400);
    const cn = await p.evaluate(() => ({ n: document.getElementById('ivName').textContent, t: document.getElementById('pkPrompt').textContent, no: document.getElementById('ivNo').textContent })); await closeIv(p);
    ok('설정 「내 비서(피클)한테 연결하기」 → 같은 화면을 다시', cn.n === '피클 연결' && cn.no === '1 / 1' && cn.t === s6.t, cn);
    await p.click('.pk-set [data-act="pk-nick"]'); await sleep(400); await p.fill('#ivStep input[data-k="nick"]', '민지님'); await next(p); await sleep(400);
    await p.click('.pk-set [data-act="pk-budget"]'); await sleep(400); await p.evaluate(() => GC.ui.ivSet('budget', 300000)); await next(p); await sleep(400);
    const sp2 = await p.evaluate(() => ({ nick: GC.store.S.config.nick, b: GC.store.S.config.budget, sub: Array.from(document.querySelectorAll('.pk-set .item span')).map((b) => b.textContent) }));
    ok('호칭 바꾸기(「민지님」 → 그대로 민지님) · 예산 30만 원으로', sp2.nick === '민지님' && sp2.b === 300000 && sp2.sub[0] === '민지님' && sp2.sub[1] === '30만 원', sp2);
    await p.click('.pk-set [data-act="fx-manage"]'); await sleep(400); // v64.47 관리 창 → 금액 고치기
    const fm = await p.$$eval('.fxm .item', (l) => l.map((x) => x.querySelector('b').textContent + x.querySelector('button').textContent)); await p.click('[data-act="fx-amt"]'); await sleep(500);
    ok('설정 「매달 나가는 돈」 → 관리 창(이름 · 금액 · [종료])', fm.every((x) => /원종료$/.test(x)) && fm.length === 2, fm);
    const fx = await p.evaluate(() => ({ n: document.getElementById('ivName').textContent, no: document.getElementById('ivNo').textContent }));
    await closeIv(p);
    await p.click('.pk-set [data-act="pk-redo"]'); await sleep(400);
    const rd = await p.evaluate(() => ({ n: document.getElementById('ivName').textContent, v: document.querySelector('#ivStep input[data-k="nick"]').value }));
    await closeIv(p);
    ok('매달 나가는 돈 금액(용돈기입장 목록: 통신비 · 저축 · 템플릿) · 인터뷰 다시 하기(미리 채움)', fx.n === '통신비' && fx.no === '1 / 3' && rd.n === '호칭' && rd.v === '민지님', { fx, rd });
    await p.evaluate(() => GC.ui.home()); await sleep(500);
    ok('홈 인사말 「민지님.」(님 두 번 안 붙음)', /,\s*민지님\.$/.test((await hello(p)).replace(/\s+/g, ' ').trim()), await hello(p));
    // 피클 안내 · 더보기 커뮤니티
    const gd = await p.evaluate(() => ({ g: GC.auto.guideHtml(), more: GC.bridge.items().find((x) => x[0] === 'board') }));
    ok('용돈기입장 「피클이 읽을 안내」: 사장님 0 · 호칭 · 이번 달 예산 · 매달 나가는 돈 · basis pocket · budget/top/fixed/tip · 들어온 돈/나간 돈 적는 법 · 가게 할 일(포스 · 배달앱 · 입금) 없음',
      !/사장님/.test(gd.g) && /호칭/.test(gd.g) && /이번 달 예산/.test(gd.g) && /매달 나가는 돈/.test(gd.g) && gd.g.includes("basis:\\'pocket\\'") === false && gd.g.includes("basis:'pocket'") && ["k:'budget'", "k:'top'", "k:'fixed'", "k:'tip'"].every((x) => gd.g.includes(x)) && /들어온 돈 또는 나간 돈/.test(gd.g) && !/포스 먼저|배달앱|입금 예정/.test(gd.g) && gd.g.includes('ai-agent-pocket.txt') && !gd.g.includes('ai-agent.txt') && gd.g.includes('?mode=pocket&amp;by=pickle') && /1건만 남기/.test(gd.g) && CATS.every((x) => gd.g.includes(x)), gd.g.slice(0, 300));
    ok('더보기: 「커뮤니티 · 다른 사람들과 이야기 나누기」', gd.more[2] === '커뮤니티' && gd.more[3] === '다른 사람들과 이야기 나누기', gd.more);
    const pin = await p.evaluate(() => { const r = GC.auto.ingestText('[가게콕핏 장부 입력]\n' + GC.u.today() + ' | 나간 돈 | 간식 | 3000 | 편의점\n' + GC.u.today() + ' | 들어온 돈 | 용돈 | 5000 | 심부름', 'pickle'); return { ok: r.ok, msg: r.msg, cat: (GC.store.S.ledger.find((e) => e.memo === '편의점') || {}).category, n: GC.store.S.ledger.filter((e) => e.memo === '편의점' || e.memo === '심부름').map((e) => e.type).sort().join() }; });
    ok('피클 입력 창: 「나간 돈」 · 「들어온 돈」 줄이 들어감 · 옛 이름 「간식」은 카페·간식으로 · 결과도 나간 돈', pin.ok && pin.n === 'sales,variable' && pin.cat === '카페·간식' && /나간 돈 3,000원/.test(pin.msg) && !/매출/.test(pin.msg), pin);
    // 말로 적기 · 카드 문자 항목 짐작 · 「생활·공과금」은 고정비가 아님
    const qk = await p.evaluate(() => { const q = (t) => GC.quick.parse(t).category; return { q: ['간식 3000원', '커피 4500원', '마트 장보기 3만원', '스마트폰 케이스 9000원 쇼핑', '운동화 5만원', '약국 4800원', '택시 12000원', '전기요금 2만원', '영화 14000원', '친구 생일 선물 15000원'].map(q).join(), c: GC.tools.guessCat('스타벅스 중앙점'), fx: GC.store.isFixedRow({ type: 'variable', category: '생활·공과금' }) }; });
    ok('말로 적기 · 가게 이름 → 새 항목 · 「생활·공과금」은 고정비로 안 셈', qk.q === '카페·간식,카페·간식,식비,쇼핑·의류,쇼핑·의류,건강·병원,교통·주유,생활·공과금,여가·취미,경조사·기타' && qk.c === '카페·간식' && qk.fx === false, qk);
    // ── 2) 이미 쓰던 용돈기입장(이 기기): 호칭 · 예산 없음 → 회원님 · 배너 · 카드 ──
    await p.evaluate(() => { const t = GC.u.today(); GC.store.replace({ setup: true, demo: false, setupAt: t, config: Object.assign(GC.store.templateFor('pocket'), { name: '내 용돈기입장', variable: ['간식', '식비', '학용품', '교통', '생활용품', '반려동물'] }), ledger: [{ id: '1', type: 'variable', scope: 'store', date: t, category: '간식', amount: 4000, by: 'owner' }, { id: '2', type: 'variable', scope: 'store', date: t, category: '카페·간식', amount: 500, by: 'owner' }, { id: '3', type: 'variable', scope: 'store', date: t, category: '반려동물', amount: 300, by: 'owner' }] }); GC.ui.home(); }); await sleep(700);
    const mg = await p.evaluate(() => { const S = GC.store; const c = S.S.config; const a = { v: c.variable.join(), n: c.pocketCats, l: S.S.ledger.map((e) => e.category + (e.was ? '<' + e.was : '')).join(), rows: Array.from(document.querySelectorAll('.pkw-r')).map((r) => r.dataset.c + ' ' + r.querySelector('b').textContent).join(), find: S.search('간식', {}).length };
      c.variable = c.variable.filter((x) => x !== '여가·취미').concat('교통'); S.add({ type: 'variable', scope: 'store', date: S.S.ledger[0].date, category: '교통', amount: 100 }); S.save(); S.replace(JSON.parse(JSON.stringify(S.S))); a.v2 = S.S.config.variable.join(); a.own = S.S.ledger.some((e) => e.category === '교통'); S.S.ledger = S.S.ledger.filter((e) => e.category !== '교통' && e.category !== '반려동물'); c.variable = null; S.S.config.variable = S.templateFor('pocket').variable.slice(); S.save(); GC.ui.home(); return a; }); await sleep(400);
    ok('옛 기본 항목 → 새 8개로 한 번 옮김 · 직접 만든 「반려동물」 그대로 · 간식 내역은 카페·간식으로 합쳐 보임(4,500원)', mg.v === CATS.join() + ',반려동물' && mg.n === 8 && mg.l === '카페·간식<간식,카페·간식,반려동물' && mg.rows === '카페·간식 4,500원,반려동물 300원' && mg.find === 2, mg);
    ok('한 번 옮긴 뒤엔 고친 목록 그대로(지운 항목이 안 살아남 · 다시 만든 「교통」 유지)', mg.v2 === CATS.filter((x) => x !== '여가·취미').join() + ',반려동물,교통' && mg.own, mg);
    const pro = await p.evaluate(() => { const S = GC.store; const keep = JSON.parse(JSON.stringify(S.S)); S.replace({ setup: true, demo: false, config: Object.assign(S.templateFor('western', []), { mode: 'pocket', variable: ['식자재', '간식', '교통'] }), ledger: [{ id: 'a', type: 'variable', scope: 'store', date: GC.u.today(), category: '간식', amount: 1 }] }); const r = S.S.config.variable.join() + '|' + S.S.ledger[0].category + '|' + S.S.config.pocketCats; S.replace(keep); GC.ui.home(); return r; }); await sleep(300);
    ok('가게 설정(용돈기입장 모양만)의 항목은 그대로', pro === '식자재,간식,교통|간식|undefined', pro);
    const ex = await p.evaluate(() => ({ n: document.querySelector('.nudge [data-act="pk-setup"]') ? document.querySelector('.nudge p').textContent : '', later: !!document.querySelector('.nudge [data-act="nudge-later"][data-n="pocket"]') }));
    const k4 = await card(p);
    ok('쓰던 용돈기입장(호칭 · 예산 없음): 「…, 회원님.」 · 사장님 0 · 배너 「호칭과 한 달 예산을 넣으면 이번 달 페이스를 알려 드려요.」[넣기][나중에] · 인터뷰가 저절로 안 뜸',
      /,\s*회원님\.$/.test((await hello(p)).replace(/\s+/g, ' ').trim()) && await noBoss(p) && ex.n === '호칭과 한 달 예산을 넣으면 이번 달 페이스를 알려 드려요.' && ex.later && !(await ivName(p)), ex);
    ok('카드가 바로 보임: 예산 없음 안내 + [예산 정하기] · 카페·간식 4,500원 · [넣기] · 솔루션', k4 && /한 달 예산을 정하면 페이스를 알려 드려요/.test(k4.budget) && k4.acts.includes('pk-budget') && /카페·간식에 제일 많이 나갔어요 · 4,500원/.test(k4.top) && k4.acts.includes('pk-fixed') && k4.tip.length >= 1, k4);
    await shot(p, 'pocket-existing');
    await p.click('.nudge [data-act="pk-setup"]'); await sleep(500);
    ok('배너 [넣기] → 용돈기입장 인터뷰(호칭부터)', (await ivName(p)) === '호칭' && (await qOf(p)) === '어떻게불러드릴까요?');
    await closeIv(p);
    await p.click('.nudge [data-act="nudge-later"][data-n="pocket"]'); await sleep(400);
    ok('배너 [나중에] → 오늘은 숨김', !(await p.evaluate(() => document.querySelector('.nudge [data-act="pk-setup"]'))));
    // ── 2b) 계정(가짜 Firestore): ?mode=pocket 으로 쓰던 사람 — 항목 목록은 concierge_pocket 에만 한 번 올림 · 장부 줄과 가게 설정은 안 건드림 · 직접 만든 항목이 다시 열어도 남음 ──
    const cl = await p.evaluate(async () => {
      const C = GC.cloud._C, st = GC.store, t = GC.u.today(); const keepS = JSON.parse(JSON.stringify(st.S)), keep = { M: C.M, db: C.db, user: C.user };
      const shop = { name: '행복버거', industryKey: 'western', sales: ['홀 매출'], fixed: ['월세'], variable: ['식자재', '간식'] };
      const D = { 'users/u/settings/config': shop, 'users/u/settings/concierge_pocket': { config: { nick: '민수', mode: 'pocket' } }, 'users/u/pocket_ledger/1': { id: '1', type: 'variable', date: t, category: '간식', amount: 4000 } };
      const log = []; let onSnap = null; const snap = (k) => ({ id: k.split('/').pop(), exists: () => !!D[k], data: () => JSON.parse(JSON.stringify(D[k])) });
      C.M = { F: { doc: (db, ...a) => a.join('/'), collection: (db, ...a) => a.join('/'), getDoc: async (k) => snap(k), getDocs: async (c) => Object.keys(D).filter((k) => k.startsWith(c + '/')).map(snap), serverTimestamp: () => 0, onSnapshot: (c, f) => { onSnap = f; return () => {}; },
        writeBatch: () => ({ set: (k, v) => { log.push(k); D[k] = JSON.parse(JSON.stringify(v)); }, delete: (k) => { log.push('-' + k); delete D[k]; }, commit: async () => {} }) } }; C.db = {}; C.user = { uid: 'u' };
      const wait = (n) => new Promise((r) => setTimeout(r, n)); const out = {};
      await GC.cloud.afterLogin(); await wait(500); out.first = log.splice(0).join(); out.cat = st.S.ledger[0].category; out.v = D['users/u/settings/concierge_pocket'].config.variable.length;
      onSnap({ docChanges: () => [{ type: 'added', doc: { id: '2', data: () => ({ id: '2', type: 'variable', date: t, category: '교통', amount: 1500 }) } }] }); out.live = st.S.ledger.find((e) => e.id === '2').category; await wait(500); out.live2 = log.splice(0).join();
      st.S.config.variable.push('반려동물'); st.save(); await wait(500); out.add = log.splice(0).join();
      D['users/u/pocket_ledger/2'] = { id: '2', type: 'variable', date: t, category: '교통', amount: 1500 }; await GC.cloud.afterLogin(); await wait(500); out.again = log.splice(0).join(); out.kept = st.S.config.variable.includes('반려동물') && st.S.config.variable.length === 9; out.shop = JSON.stringify(D['users/u/settings/config']) === JSON.stringify(shop) && D['users/u/pocket_ledger/1'].category === '간식';
      Object.assign(C, keep); st.replace(keepS); GC.ui.home(); return out; });
    ok('계정: 새 8개는 concierge_pocket 에 한 번만 올림 · 옛 줄은 새 항목으로 보임(원본 그대로) · 직접 만든 항목 유지 · 가게 설정 그대로', cl.first === 'users/u/settings/concierge_pocket' && cl.cat === '카페·간식' && cl.v === 8 && cl.live === '교통·주유' && !cl.live2 && cl.add === 'users/u/settings/concierge_pocket' && !cl.again && cl.kept && cl.shop, cl);
    // ── 3) 가게 장부에서 설정 「용돈기입장」을 처음 고름 → 인터뷰 ──
    await p.evaluate(() => { GC.store.replace({ setup: true, demo: false, setupAt: GC.u.today(), config: Object.assign(GC.store.templateFor('western', []), { name: '시험 가게', fixedAmt: { 월세: 2000000 } }), ledger: [] }); GC.ui.go('settings'); }); await sleep(500);
    await p.click('[data-act="mode"][data-v="pocket"]'); await sleep(600);
    ok('장부 방식 「용돈기입장」 처음 고름 → 용돈기입장 인터뷰', (await ivName(p)) === '호칭' && (await qOf(p)) === '어떻게불러드릴까요?');
    await p.fill('#ivStep input[data-k="nick"]', '민수'); await next(p); await p.evaluate(() => GC.ui.ivSet('budget', 200000)); await next(p);
    await p.click('#ivStep [data-multi="fixedPick"][data-val="구독료"]'); await next(p); await p.evaluate(() => GC.ui.ivSet('fa0', 9900)); await next(p); await next(p); await sleep(400);
    ok('확인에서 이미 저장됨 → 피클 연결 [나중에]', (await ivName(p)) === '피클 연결' && await p.evaluate(() => GC.store.S.config.nick === '민수')); await p.click('#ivSkip'); await sleep(600);
    const mix = await p.evaluate(() => GC.store.S.config.fixedAmt);
    ok('가게 설정을 함께 쓰는 「용돈기입장 모양」: 가게 고정비 금액(월세)은 그대로 + 구독료 9,900원', mix['월세'] === 2000000 && mix['구독료'] === 9900, mix);
    await p.evaluate(() => { GC.store.S.config.mode = 'pro'; GC.store.save(); }); await p.click('[data-act="mode"][data-v="pocket"]').catch(() => {}); await sleep(500);
    ok('두 번째부터는 저절로 안 뜸', !(await ivName(p)));
    ok('콘솔 오류 0 (용돈기입장)', !errors.length, errors.slice(0, 5));
    await c.close();
    // ── 4) 견본 용돈기입장 ──
    const c2 = await ctx(); const p2 = await c2.newPage(); watch(p2, 'pocket-demo');
    await p2.goto(BASE + 'app.html?mode=pocket&start=1', { waitUntil: 'domcontentloaded' });
    await p2.waitForSelector('.splash [data-act="demo"]', { timeout: 8000 }); await p2.$eval('.splash [data-act="demo"]', (x) => x.click());
    await p2.waitForSelector('h1.hello', { timeout: 6000 }); await sleep(900);
    const kd = await card(p2);
    ok('견본 용돈기입장: 「콕냥님.」 · 카드(예산 30만 원 · % · 하루 한도 · 제일 많이 · 고정비 · 솔루션) · 배너 없음 · 사장님 0', /,\s*콕냥님\.$/.test((await hello(p2)).replace(/\s+/g, ' ').trim()) && kd && /목표 예산 30만 원 중 \d+% 썼어요|예산을 .+ 넘었어요/.test(kd.budget) &&
      /제일 많이 나갔어요/.test(kd.top) && /매달 나가는 고정비/.test(kd.fixed) && kd.tip.length >= 1 && !(await p2.evaluate(() => document.querySelector('.nudge [data-act="pk-setup"]'))) && await noBoss(p2), kd);
    const wd = await p2.evaluate(() => ({ n: document.querySelectorAll('.pkw .pkw-r').length, sum: document.querySelector('.pkw .big').textContent, m: GC.store.month(GC.u.ym(GC.u.today())).store, spent: GC.u.won(GC.store.month(GC.u.ym(GC.u.today())).store), un: GC.store.S.config.variable.join(), grp: (GC.ui.go('analysis'), /크게 나눠 보면/.test(document.querySelector('main').innerText)) })); await sleep(900); await shot(p2, 'pocket-analysis'); ok('지출 분석 360px 넘침 0', (await over(p2)) <= 0); await p2.evaluate(() => GC.ui.home()); await sleep(500);
    ok('견본: 새 항목 8개 · 「어디에 썼나」 합계 = 이번 달 나간 돈 · 분석에 가게용 큰 분류 없음', wd.un === CATS.join() && wd.sum === wd.spent && wd.n >= 1 && !wd.grp, wd);
    await p2.evaluate(() => { document.documentElement.dataset.font = 'xl'; document.documentElement.dataset.theme = 'dark'; }); await sleep(200); ok('견본 용돈기입장 어둡게 · 아주 큰 글씨 360px 넘침 0', (await over(p2)) <= 0); await shot(p2, 'pocket-demo-dark-xl'); await p2.evaluate(() => { document.documentElement.dataset.font = 'm'; document.documentElement.dataset.theme = 'light'; }); await sleep(200);
    ok('견본 용돈기입장 360px 넘침 0', (await over(p2)) <= 0); await shot(p2, 'pocket-demo');
    await c2.close();
    // ── 4b) 피클(?by=pickle)로 연 용돈기입장: 시작 화면 · 견본 모두 용돈기입장용 안내 · 사장님 0 ──
    const c4 = await ctx(); const p4 = await c4.newPage(); watch(p4, 'pocket-pickle');
    await p4.goto(BASE + 'app.html?mode=pocket&by=pickle&start=1', { waitUntil: 'domcontentloaded' });
    await p4.waitForSelector('.splash', { timeout: 8000 }); await sleep(1800);
    const pg = (p) => p.evaluate(() => { const g = document.getElementById('pickleGuide'); return { g: !!g, t: g ? g.innerText : '', body: document.body.innerText }; });
    const w4 = await pg(p4);
    ok('?by=pickle 용돈기입장 시작 화면: 「이 용돈기입장 기본 정보」 · 로그인 후 보여요 · 회원님 · basis pocket · 가게 문구(이 가게 · 포스 · 배달앱 · 경영진단) 없음 · 사장님 0',
      w4.g && /이 용돈기입장 기본 정보/.test(w4.t) && /로그인 후 보여요\. 주인과 함께 구글 계정으로 로그인해 주세요\./.test(w4.t) && /「회원님」으로/.test(w4.t) && w4.t.includes("basis:'pocket'") && !/이 가게|포스 먼저|배달앱|경영진단/.test(w4.t) && !/사장님/.test(w4.body) && await p4.evaluate(() => !document.querySelector('#view a[href="ai-agent.txt"]') && document.querySelector('link[title="AI agent instructions"]').getAttribute('href') === 'ai-agent-pocket.txt'), w4.t.slice(0, 400));
    await p4.$eval('.splash [data-act="demo"]', (x) => x.click()); await p4.waitForSelector('h1.hello', { timeout: 6000 }); await sleep(900);
    const d4 = await pg(p4);
    ok('?by=pickle 견본 용돈기입장: 화면 전체 사장님 0 · 피클 입력 창 아래 용돈기입장용 안내(로그인 후 보여요)', !/사장님/.test(d4.body) && d4.g && /이 용돈기입장 기본 정보/.test(d4.t) && /로그인 후 보여요/.test(d4.t) && !/이 가게|포스 먼저|배달앱|경영진단/.test(d4.t), { g: d4.g, t: d4.t.slice(0, 300) });
    ok('콘솔 오류 0 (피클 · 용돈기입장)', !errors.length, errors.slice(0, 5));
    await c4.close();
    // ── 5) 가게 모드(견본) 회귀 ──
    const c3 = await ctx(); const p3 = await c3.newPage(); watch(p3, 'store');
    await p3.goto(BASE + 'app.html?start=1', { waitUntil: 'domcontentloaded' });
    await p3.waitForSelector('.splash [data-act="demo"]', { timeout: 8000 });
    const sw = await p3.evaluate(() => document.querySelector('.splash').innerText);
    await p3.$eval('.splash [data-act="demo"]', (x) => x.click()); await p3.waitForSelector('h1.hello', { timeout: 6000 }); await sleep(900);
    const sh = await p3.evaluate(() => ({ diag: !!document.querySelector('.brief .diag'), week: document.querySelectorAll('section.week .wk-d').length, pkb: !!document.querySelector('.pkb'), board: GC.bridge.items().find((x) => x[0] === 'board')[2], g: GC.auto.guideHtml() }));
    ok('가게 모드(견본): 시작 화면 「사장님, 어서 오세요.」 · 홈 「사장님.」 · 경영 진단 · 이번 주 7칸 · 용돈 카드 없음 · 자영업 커뮤니티', /사장님, 어서 오세요\./.test(sw) && /,\s*사장님\.$/.test((await hello(p3)).replace(/\s+/g, ' ').trim()) && sh.diag && sh.week === 7 && !sh.pkb && sh.board === '자영업 커뮤니티' && sh.g.includes('ai-agent.txt') && !sh.g.includes('ai-agent-pocket') && await p3.evaluate(() => !document.querySelector('.pkw, .pc-i') && !GC.auto.prompt().includes('mode=pocket') && document.querySelector('link[title="AI agent instructions"]').getAttribute('href') === 'ai-agent.txt'), sh);
    await p3.evaluate(() => { GC.store.S.demo = false; const t = GC.u.today(); GC.bench._doc = { forDate: t, forMonth: GC.u.ym(t), basis: 'pocket', lines: [{ k: 'budget', text: '용돈 줄' }] }; GC.ui.refresh(); }); await sleep(300);
    ok('가게 경영 진단은 용돈 브리핑 문서(basis pocket)를 쓰지 않음', await p3.evaluate(() => { const d = document.querySelector('.brief .diag'); return !!d && d.dataset.mode !== 'pickle' && !/용돈 줄/.test(d.textContent); }));
    ok('콘솔 오류 0 (견본 · 가게)', !errors.length, errors.slice(0, 5));
    await c3.close();
  } catch (e) { ok('실행 중 오류 없음', false, e.stack); }
  await b.close(); server.close();
  console.log('\n' + results.filter(Boolean).length + '/' + results.length + ' 통과');
  process.exit(results.every(Boolean) ? 0 : 1);
})();
