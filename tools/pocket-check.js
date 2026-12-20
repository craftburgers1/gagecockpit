// v64.14 용돈기입장 확인: 시작 화면 · 첫 인터뷰(호칭 → 예산 → 매달 나가는 돈 → 금액 → 확인) · 호칭(사장님 0 · 회원님) · 「이번 달 용돈 브리핑」과 한 줄 솔루션 ·
// 쓰던 사람 배너 · 설정 「내 용돈기입장」 · 피클 안내 · 견본 · 가게 모드 회귀 · 360px 넘침 0 · 콘솔 오류 0
// 실행: 저장소 폴더에서 node tools/pocket-check.js [스크린샷 폴더]  (FIREBASE_DIR 은 app-check 와 같음)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), PORT = 8779, BASE = `http://localhost:${PORT}/gagecockpit/`, SHOTS = process.argv[2];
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


(async () => {
  // ── 0) 파일: 버전 · 셸 · 스크립트 · 피클 지침 v62 ──
  const src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const SW = src('sw.js'), AG = src('ai-agent.txt'), D2 = src('2d.html');
  const emb = (/<script type="text\/plain" id="ai-agent-instructions">([\s\S]*?)<\/script>/.exec(D2) || [])[1] || '';
  ok('버전 v64.17 (sw.js · 2d.html · 3d.html) · 셸 · app.html 에 js/pocket.js', SW.includes("const VERSION = 'v64.17'") && D2.includes("window.APP_VERSION = 'v64.17'") && src('3d.html').includes("const APP_VERSION = 'v64.17'") &&
    SW.includes("'js/bench.js', 'js/pocket.js'") && src('app.html').includes('<script src="js/pocket.js"></script>'));
  ok('ai-agent.txt v62: 개인(용돈기입장) 브리핑 · 12번 용돈기입장 단락(basis pocket · k budget/top/fixed/tip · 호칭 nick · 사장님 금지) · 2d.html 사본과 똑같음',
    AG.includes('(v62 · 2026-12-20 ·') && /\[용돈기입장일 때 — 가게 진단 대신 개인 브리핑\]/.test(AG) && AG.includes("basis:'pocket'") && ["k:'budget'", "k:'top'", "k:'fixed'", "k:'tip'"].every((x) => AG.includes(x)) && /호칭은 config\.nick \+ 님\(없으면 「회원님」\)/.test(AG) && emb.trim() === AG.trim());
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
    ok('인터뷰 ① 호칭: 「어떻게 불러드릴까요?」 · 닉네임 한 칸(12자) · 「나중에」', s1.n === '호칭' && s1.q.replace(/\s+/g, '') === '어떻게불러드릴까요?' && s1.inp && s1.sk === '나중에' && s1.no === '1 / 4', s1);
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
    ok('인터뷰 ⑤ 확인: 호칭 민수님 · 한 달 예산 50만 원 · 매달 나가는 돈 2가지 · 합계 7만 원 · 「시작하기」 (6단계)', /민수님/.test(s5.r) && /50만 원/.test(s5.r) && /2가지 · 합계 7만 원/.test(s5.r) && s5.nx === '시작하기' && s5.no === '6 / 6', s5);
    await next(p); await sleep(900);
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
    await p.evaluate(() => { const t = GC.u.today(); GC.store.add({ type: 'variable', scope: 'store', date: t, category: '간식', amount: 100000 }); GC.ui.refresh(); }); await sleep(500);
    const k1 = await card(p);
    ok('지출 10만 원 · 수입 0원: 「20% 썼어요」 · 「간식에 제일 많이 나갔어요 · 10만 원 (100%)」 · 「받은 용돈·수입도 적어 두면…」', k1 && /50만 원 중 20% 썼어요/.test(k1.budget) && /간식에 제일 많이 나갔어요 · 10만 원/.test(k1.top) && /\(100%\)/.test(k1.top) &&
      k1.tip.some((x) => /받은 용돈·수입도 적어 두면 남은 돈이 더 정확해져요/.test(x)) && k1.tip.length === 2, k1);
    // 예산 초과
    await p.evaluate(() => { GC.store.add({ type: 'variable', scope: 'store', date: GC.u.today(), category: '식비', amount: 450000 }); GC.store.add({ type: 'sales', date: GC.u.today(), category: '용돈', amount: 300000 }); GC.ui.refresh(); }); await sleep(500);
    const k2 = await card(p);
    ok('예산 초과: 「예산을 5만 원 넘었어요」 · 솔루션 「…꼭 나가는 돈만…」 · 수입 있으면 수입 안내 없음 · 식비가 제일 많이', k2 && /예산을 5만 원 넘었어요/.test(k2.budget) && /식비에 제일 많이 나갔어요/.test(k2.top) && k2.tip.length === 1 && /남은 기간은 꼭 나가는 돈만 쓰는 게 좋아요/.test(k2.tip[0]), k2);
    for (const f of ['m', 'xl']) { await p.evaluate((f) => { document.documentElement.dataset.font = f; }, f); await sleep(200); ok('용돈기입장 홈 360px 넘침 0 (' + f + ')', (await over(p)) <= 0); }
    await p.evaluate(() => { document.documentElement.dataset.font = 'm'; }); await shot(p, 'pocket-home');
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
    ok('설정 「내 용돈기입장」: 호칭(민수님) · 한 달 예산(50만 원) · 매달 나가는 돈(2가지 · 70,000원) · 인터뷰 다시 하기 · 「가게 정보 바꾸기」 없음 · 사장님 0', sp.panel === '내 용돈기입장' && sp.items.slice(0, 4).join() === '호칭,한 달 예산,매달 나가는 돈,용돈기입장 인터뷰 다시 하기' &&
      sp.sub[0] === '민수님' && sp.sub[1] === '50만 원' && sp.sub[2] === '2가지 · 70,000원' && !sp.shop && await noBoss(p), sp);
    ok('설정 360px 넘침 0', (await over(p)) <= 0); await shot(p, 'pocket-settings');
    await p.click('.pk-set [data-act="pk-nick"]'); await sleep(400); await p.fill('#ivStep input[data-k="nick"]', '민지님'); await next(p); await sleep(400);
    await p.click('.pk-set [data-act="pk-budget"]'); await sleep(400); await p.evaluate(() => GC.ui.ivSet('budget', 300000)); await next(p); await sleep(400);
    const sp2 = await p.evaluate(() => ({ nick: GC.store.S.config.nick, b: GC.store.S.config.budget, sub: Array.from(document.querySelectorAll('.pk-set .item span')).map((b) => b.textContent) }));
    ok('호칭 바꾸기(「민지님」 → 그대로 민지님) · 예산 30만 원으로', sp2.nick === '민지님' && sp2.b === 300000 && sp2.sub[0] === '민지님' && sp2.sub[1] === '30만 원', sp2);
    await p.click('.pk-set [data-act="pk-fixed"]'); await sleep(400);
    const fx = await p.evaluate(() => ({ n: document.getElementById('ivName').textContent, no: document.getElementById('ivNo').textContent }));
    await closeIv(p);
    await p.click('.pk-set [data-act="pk-redo"]'); await sleep(400);
    const rd = await p.evaluate(() => ({ n: document.getElementById('ivName').textContent, v: document.querySelector('#ivStep input[data-k="nick"]').value }));
    await closeIv(p);
    ok('매달 나가는 돈 금액(용돈기입장 목록: 통신비 · 저축 · 템플릿) · 인터뷰 다시 하기(미리 채움)', fx.n === '통신비' && fx.no === '1 / 3' && rd.n === '호칭' && rd.v === '민지님', { fx, rd });
    await p.evaluate(() => GC.ui.home()); await sleep(500);
    ok('홈 인사말 「민지님.」(님 두 번 안 붙음)', /,\s*민지님\.$/.test((await hello(p)).replace(/\s+/g, ' ').trim()), await hello(p));
    // 피클 안내 · 더보기 게시판
    const gd = await p.evaluate(() => ({ g: GC.auto.guideHtml(), more: GC.bridge.items().find((x) => x[0] === 'board') }));
    ok('용돈기입장 「피클이 읽을 안내」: 사장님 0 · 호칭 · 이번 달 예산 · 매달 나가는 돈 · basis pocket · budget/top/fixed/tip · 들어온 돈/나간 돈 적는 법 · 가게 할 일(포스 · 배달앱 · 입금) 없음',
      !/사장님/.test(gd.g) && /호칭/.test(gd.g) && /이번 달 예산/.test(gd.g) && /매달 나가는 돈/.test(gd.g) && gd.g.includes("basis:\\'pocket\\'") === false && gd.g.includes("basis:'pocket'") && ["k:'budget'", "k:'top'", "k:'fixed'", "k:'tip'"].every((x) => gd.g.includes(x)) && /들어온 돈 또는 나간 돈/.test(gd.g) && !/포스 먼저|배달앱|입금 예정/.test(gd.g), gd.g.slice(0, 300));
    ok('더보기: 「커뮤니티 게시판 · 다른 사람들과 이야기 나누기」', gd.more[2] === '커뮤니티 게시판' && gd.more[3] === '다른 사람들과 이야기 나누기', gd.more);
    const pin = await p.evaluate(() => { const r = GC.auto.ingestText('[가게콕핏 장부 입력]\n' + GC.u.today() + ' | 나간 돈 | 간식 | 3000 | 편의점\n' + GC.u.today() + ' | 들어온 돈 | 용돈 | 5000 | 심부름', 'pickle'); return { ok: r.ok, n: GC.store.S.ledger.filter((e) => e.memo === '편의점' || e.memo === '심부름').map((e) => e.type).sort().join() }; });
    ok('피클 입력 창: 「나간 돈」 · 「들어온 돈」 줄이 들어감', pin.ok && pin.n === 'sales,variable', pin);
    // ── 2) 이미 쓰던 용돈기입장(이 기기): 호칭 · 예산 없음 → 회원님 · 배너 · 카드 ──
    await p.evaluate(() => { const t = GC.u.today(); GC.store.replace({ setup: true, demo: false, setupAt: t, config: Object.assign(GC.store.templateFor('pocket'), { name: '내 용돈기입장' }), ledger: [{ id: '1', type: 'variable', scope: 'store', date: t, category: '간식', amount: 4500, by: 'owner' }] }); GC.ui.home(); }); await sleep(700);
    const ex = await p.evaluate(() => ({ n: document.querySelector('.nudge [data-act="pk-setup"]') ? document.querySelector('.nudge p').textContent : '', later: !!document.querySelector('.nudge [data-act="nudge-later"][data-n="pocket"]') }));
    const k4 = await card(p);
    ok('쓰던 용돈기입장(호칭 · 예산 없음): 「…, 회원님.」 · 사장님 0 · 배너 「호칭과 한 달 예산을 넣으면 이번 달 페이스를 알려 드려요.」[넣기][나중에] · 인터뷰가 저절로 안 뜸',
      /,\s*회원님\.$/.test((await hello(p)).replace(/\s+/g, ' ').trim()) && await noBoss(p) && ex.n === '호칭과 한 달 예산을 넣으면 이번 달 페이스를 알려 드려요.' && ex.later && !(await ivName(p)), ex);
    ok('카드가 바로 보임: 예산 없음 안내 + [예산 정하기] · 간식 4,500원 · [넣기] · 솔루션', k4 && /한 달 예산을 정하면 페이스를 알려 드려요/.test(k4.budget) && k4.acts.includes('pk-budget') && /간식에 제일 많이 나갔어요 · 4,500원/.test(k4.top) && k4.acts.includes('pk-fixed') && k4.tip.length >= 1, k4);
    await shot(p, 'pocket-existing');
    await p.click('.nudge [data-act="pk-setup"]'); await sleep(500);
    ok('배너 [넣기] → 용돈기입장 인터뷰(호칭부터)', (await ivName(p)) === '호칭' && (await qOf(p)) === '어떻게불러드릴까요?');
    await closeIv(p);
    await p.click('.nudge [data-act="nudge-later"][data-n="pocket"]'); await sleep(400);
    ok('배너 [나중에] → 오늘은 숨김', !(await p.evaluate(() => document.querySelector('.nudge [data-act="pk-setup"]'))));
    // ── 3) 가게 장부에서 설정 「용돈기입장」을 처음 고름 → 인터뷰 ──
    await p.evaluate(() => { GC.store.replace({ setup: true, demo: false, setupAt: GC.u.today(), config: Object.assign(GC.store.templateFor('western', []), { name: '시험 가게', fixedAmt: { 월세: 2000000 } }), ledger: [] }); GC.ui.go('settings'); }); await sleep(500);
    await p.click('[data-act="mode"][data-v="pocket"]'); await sleep(600);
    ok('장부 방식 「용돈기입장」 처음 고름 → 용돈기입장 인터뷰', (await ivName(p)) === '호칭' && (await qOf(p)) === '어떻게불러드릴까요?');
    await p.fill('#ivStep input[data-k="nick"]', '민수'); await next(p); await p.evaluate(() => GC.ui.ivSet('budget', 200000)); await next(p);
    await p.click('#ivStep [data-multi="fixedPick"][data-val="구독료"]'); await next(p); await p.evaluate(() => GC.ui.ivSet('fa0', 9900)); await next(p); await next(p); await sleep(600);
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
    ok('견본 용돈기입장 360px 넘침 0', (await over(p2)) <= 0); await shot(p2, 'pocket-demo');
    await c2.close();
    // ── 4b) 피클(?by=pickle)로 연 용돈기입장: 시작 화면 · 견본 모두 용돈기입장용 안내 · 사장님 0 ──
    const c4 = await ctx(); const p4 = await c4.newPage(); watch(p4, 'pocket-pickle');
    await p4.goto(BASE + 'app.html?mode=pocket&by=pickle&start=1', { waitUntil: 'domcontentloaded' });
    await p4.waitForSelector('.splash', { timeout: 8000 }); await sleep(1800);
    const pg = (p) => p.evaluate(() => { const g = document.getElementById('pickleGuide'); return { g: !!g, t: g ? g.innerText : '', body: document.body.innerText }; });
    const w4 = await pg(p4);
    ok('?by=pickle 용돈기입장 시작 화면: 「이 용돈기입장 기본 정보」 · 로그인 후 보여요 · 회원님 · basis pocket · 가게 문구(이 가게 · 포스 · 배달앱 · 경영진단) 없음 · 사장님 0',
      w4.g && /이 용돈기입장 기본 정보/.test(w4.t) && /로그인 후 보여요\. 주인과 함께 구글 계정으로 로그인해 주세요\./.test(w4.t) && /「회원님」으로/.test(w4.t) && w4.t.includes("basis:'pocket'") && !/이 가게|포스 먼저|배달앱|경영진단/.test(w4.t) && !/사장님/.test(w4.body), w4.t.slice(0, 400));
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
    ok('가게 모드(견본): 시작 화면 「사장님, 어서 오세요.」 · 홈 「사장님.」 · 경영 진단 · 이번 주 7칸 · 용돈 카드 없음 · 사장님 게시판', /사장님, 어서 오세요\./.test(sw) && /,\s*사장님\.$/.test((await hello(p3)).replace(/\s+/g, ' ').trim()) && sh.diag && sh.week === 7 && !sh.pkb && sh.board === '사장님 게시판', sh);
    await p3.evaluate(() => { GC.store.S.demo = false; const t = GC.u.today(); GC.bench._doc = { forDate: t, forMonth: GC.u.ym(t), basis: 'pocket', lines: [{ k: 'budget', text: '용돈 줄' }] }; GC.ui.refresh(); }); await sleep(300);
    ok('가게 경영 진단은 용돈 브리핑 문서(basis pocket)를 쓰지 않음', await p3.evaluate(() => { const d = document.querySelector('.brief .diag'); return !!d && d.dataset.mode !== 'pickle' && !/용돈 줄/.test(d.textContent); }));
    ok('콘솔 오류 0 (견본 · 가게)', !errors.length, errors.slice(0, 5));
    await c3.close();
  } catch (e) { ok('실행 중 오류 없음', false, e.stack); }
  await b.close(); server.close();
  console.log('\n' + results.filter(Boolean).length + '/' + results.length + ' 통과');
  process.exit(results.every(Boolean) ? 0 : 1);
})();
