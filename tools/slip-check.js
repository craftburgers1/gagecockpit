// v64.28 확인: 만 원 지폐(셈 · 30일 안전장치) · 여러 건 말하듯 적기 · 카드 문자 취소/부분취소 · 되돌리기 · 지난주 같은 요일 · 석 달 고정비 자동 규칙 · 메뉴 33% 맞는 값 · 출퇴근 기록 사람값(가짜 Firestore) · 용돈기입장 회귀
// 실행: 저장소 폴더에서 node tools/slip-check.js [스크린샷 폴더] — 실패가 하나라도 있으면 exit 1
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8791, BASE = `http://localhost:${PORT}/gagecockpit/`, SHOTS = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(q.url, BASE).pathname).slice('/gagecockpit/'.length) || 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const results = [];
const ok = (name, pass, info) => { results.push(!!pass); console.log((pass ? 'PASS ' : 'FAIL ') + name + (info !== undefined && !pass ? '  — ' + JSON.stringify(info) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const NOW = new Date(2026, 11, 20, 10, 0, 0); // 2026-12-20 일요일

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const b = await chromium.launch(); const errors = [];
  async function open(q) {
    const c = await b.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOTS ? 2 : 1, locale: 'ko-KR', timezoneId: 'Asia/Seoul', serviceWorkers: 'block' });
    await c.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await c.addInitScript(() => { try { localStorage.setItem('soloInstallTipSeen', '1'); localStorage.setItem('soloTourDoneV1', '1'); } catch (e) {} });
    const p = await c.newPage(); await p.clock.setFixedTime(NOW);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text()); });
    await p.goto(BASE + 'app.html?' + q, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('[data-act="demo"]', { timeout: 15000 });
    await p.click('[data-act="demo"]'); await p.waitForSelector('h1.hello'); await sleep(900);
    return p;
  }
  const shot = async (p, n) => { if (!SHOTS) return; await sleep(1500); await p.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: !(await p.$('.sh-wrap')) }); };
  const over = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  // 장부를 통째로 바꿔 끼우고 홈을 다시 그림. mk 는 페이지 안에서 도는 함수(u 를 받음)
  const seed = (p, mk) => p.evaluate((src) => { const S = GC.store.S; let i = 0; S.auto = { last: '2026-12-19', batches: [] }; S.seen = {}; S.config = Object.assign(GC.store.templateFor('western', ['배민', '쿠팡이츠']), { name: '행복버거', apps: ['배민', '쿠팡이츠'] });
    S.ledger = eval('(' + src + ')')(GC.u).map((e) => Object.assign({ id: String(1700000000000 + i++), by: 'owner', memo: '', createdAt: 1 }, e.type === 'sales' ? {} : { scope: 'store' }, e)); GC.store.save(); GC.ui.home(); }, mk.toString());
  const box = (p) => p.evaluate(() => { const x = document.querySelector('.brief .slip-box'), br = document.querySelector('.brief'); return x && { ready: x.dataset.ready, k: x.dataset.k, t: x.textContent, h: (x.querySelector('h3') || {}).textContent, pct: /이익률/.test(br.textContent) || /\d%\s*(남|이익)/.test(br.textContent), prof: !!br.querySelector('[data-k="profit"]') }; });
  const NEED = '아직 데이터가 부족해요 — 한 달 이상 매출·지출이 쌓여야 정확한 계산이 가능해요';
  const NOTE = '※ 고정비(월세·관리비), 인건비, 배달앱 수수료·광고비, 세금 등이 빠졌거나 월중 진행 중인 경우 실제 남는 돈과 다를 수 있어요.';
  try {
    const p = await open('mode=pro&start=1');
    // ── 1) 만 원 지폐 ──
    let x = await box(p);
    ok('견본(석 달치): 「만 원 팔면 ○원 남아요」 + ※ 안내', x.ready === '1' && /만 원 팔(면|때마다)/.test(x.h.replace('팔 때', '팔때')) && x.t.includes(NOTE), x);
    ok('홈 이익률 숫자는 지폐 카드 한 곳(위 숫자 칸은 매출 · 가게 지출 둘)', (await p.$$('.home-n > div')).length === 2 && (await over(p)) === 0);
    await shot(p, 'slip-home');
    await p.evaluate(() => { GC.store.S.prefs.theme = 'dark'; GC.app.applyPrefs(); }); await shot(p, 'slip-home-dark'); await p.evaluate(() => { GC.store.S.prefs.theme = 'light'; GC.app.applyPrefs(); });
    const cut = await p.evaluate(() => { const c = GC.slip.cut(3000000, { food: 1000000, people: 600000, fee: 300000, keep: 500000 }); return [c.parts.map((x) => x.k + x.won).join(), c.left, GC.slip.cut(100, { food: 150 }).left, GC.slip.cut(0, {})]; });
    ok('셈: 10원 단위 반올림 · 남은 돈 = 10000 − 합계 · 모자라면 음수 · 매출 0 이면 없음', cut[0] === 'food3330,people2000,fee1000,keep1670' && cut[1] === 2000 && cut[2] === -5000 && cut[3] === null, cut);
    ok('묶음: 식자재→재료 · 인건비→사람 · 수수료 · 광고→배달·광고 · 월세 · 공과금 · 세금→가게 유지 · 모르는 것→그 밖', (await p.evaluate(() => ['식자재', '포장재', '인건비', '배달앱 수수료', '광고비', '월세', '관리비', '공과금', '세무 기장료', '미분류'].map(GC.slip.partOf).join())) === 'food,food,people,fee,fee,keep,keep,keep,keep,etc');
    await p.click('.slip-key [data-g="food"]'); await sleep(400);
    ok('묶음을 누르면 구성이 보임', /식자재/.test(await p.textContent('.sh-wrap .panel'))); await p.evaluate(() => GC.ui.closeSheet()); await sleep(350);
    const days = (from, n, extra) => new Function('u', `const o=[];for(let i=0;i<${n};i++){const d=u.addDays('${from}',i);if(d>'2026-12-20')break;o.push({type:'sales',date:d,category:'홀 매출',amount:1000000});if(i%5===0)o.push({type:'variable',date:d,category:'식자재',amount:1500000});}return o.concat(${extra || '[]'})`);
    for (const [n, f] of [['29일치', days('2026-11-21', 40)], ['지출이 없는 석 달', new Function('u', "return Array.from({length:80},(_,i)=>({type:'sales',date:u.addDays('2026-10-01',i),category:'홀 매출',amount:1000000}))")], ['달 중간에 시작(완결된 달 없음)', days('2026-11-15', 40)], ['매출 0인 두 달', new Function('u', "return Array.from({length:60},(_,i)=>({type:'variable',date:u.addDays('2026-10-20',i),category:'식자재',amount:10000}))")], ['빈 장부', new Function('u', 'return []')]]) {
      await seed(p, f); x = await box(p);
      ok('안전장치 — ' + n + ': 숫자 없이 안내만(이익률도 숨김)', x.ready === '0' && x.t === NEED && !x.pct && !x.prof, x);
    }
    await shot(p, 'slip-need');
    await seed(p, days('2026-11-01', 60)); x = await box(p);
    ok('완결된 한 달 + 이번 달 20일 → 이번 달로 계산(지출 30% → 7,000원 남아요)', x.ready === '1' && x.k === '2026-12' && x.h === '만 원 팔면 7,000원 남아요', x);
    await seed(p, days('2026-11-01', 33)); x = await box(p);
    ok('이번 달이 얇으면(3일) 완결된 지난달로', x.k === '2026-11' && /지난달 기준/.test(x.t), x);

    // ── 2) 여러 건 말하듯 ──
    const many = (t) => p.evaluate((t) => GC.quick.many(t).map((r) => [r.date.slice(5), r.type, r.category, r.amount, r.memo].join('|')), t);
    const eq = async (t, w) => { const g = await many(t); ok('「' + t + '」', JSON.stringify(g) === JSON.stringify(w), g); };
    await eq('어제 홀 85만 배민 32만, 마트에서 양파 3만 5천원', ['12-19|sales|홀 매출|850000|', '12-19|sales|배민 매출|320000|', '12-19|variable|식자재|35000|마트 양파']);
    await eq('양파 3만 샀고 배민 32만 들어왔어 그리고 15일 월세 150만', ['12-20|variable|식자재|30000|양파', '12-20|sales|배민 매출|320000|', '12-15|fixed|월세|1500000|']);
    await eq('12월 3일 박스 3개 45,000원\n지난주 토요일 홀 매출 1억 2천만', ['12-03|variable|포장재|45000|박스 3개', '12-12|sales|홀 매출|120000000|']);
    await eq('2026.12.01 관리비 18만, 정체불명 9900원', ['12-01|fixed|관리비|180000|', '12-01|variable|미분류|9900|정체불명']);
    ok('금액: 325,000 · 3만 5000원 · 1.5만 · 개수/전화번호/시각 제외', JSON.stringify(await p.evaluate(() => ['325,000', '3만 5000원', '1.5만', '콜라 12개', '02-123-4567', '10시 30분', '1500원,2000원', '4500,3000'].map((s) => GC.quick.amounts(s).map((a) => a.n)))) === '[[325000],[35000],[15000],[],[],[],[1500,2000],[4500,3000]]', await p.evaluate(() => ['325,000', '3만 5000원', '1.5만', '콜라 12개', '02-123-4567', '10시 30분', '1500원,2000원', '4500,3000'].map((s) => GC.quick.amounts(s).map((a) => a.n))));
    const n0 = await p.evaluate(() => GC.store.S.ledger.length); const L0 = await p.evaluate(() => JSON.stringify(GC.store.S.ledger));
    await p.fill('#qIn', '어제 홀 85만 배민 32만, 마트에서 양파 3만 5천원, 정체불명 9900원'); await p.click('.qgo'); await sleep(400);
    ok('미리보기: 4건 · 모르는 항목은 골라 달라고 함 · 지난주 같은 요일 매출', (await p.$$('.many')).length === 4 && !!(await p.$('.many select.unsure')) && /지난주 /.test(await p.textContent('.many')) === false && (await over(p)) === 0, await p.textContent('[data-mb]'));
    await shot(p, 'many');
    await p.selectOption('[data-mi="3"]', 'variable|store|소모품'); await p.click('[data-mx="1"]');
    ok('한 건 빼기 → 「3건 모두 적기」', (await p.textContent('[data-mgo]')) === '3건 모두 적기');
    await p.click('[data-mgo]'); await sleep(500);
    ok('3건 적힘 · 고친 항목 반영 · 칸 비움', await p.evaluate((n) => GC.store.S.ledger.length === n + 3 && GC.store.S.ledger.slice(-1)[0].category === '소모품' && document.querySelector('#qIn').value === '', n0));
    await p.click('#toast [data-act="toast"]'); await sleep(200);
    ok('일괄 등록을 한 번에 되돌리기', (await p.evaluate(() => JSON.stringify(GC.store.S.ledger))) === L0);
    // 수정 · 삭제 되돌리기
    const id = await p.evaluate(() => GC.store.S.ledger[0].id);
    ok('수정 · 삭제 · 추가가 섞여도 줄 단위로 되돌림 · 그 사이 다른 기기가 넣은 줄은 남음', await p.evaluate((id) => { const st = GC.store, before = JSON.stringify(st.get(id)), S = st.S; const second = S.ledger[1].id;
      const k = st.track(() => { st.update(id, { amount: 1 }); st.remove(second); st.add({ type: 'variable', date: '2026-12-01', category: '식자재', amount: 5 }); }); S.ledger.push({ id: 'other', type: 'sales', date: '2026-12-01', category: '홀 매출', amount: 7 }); k.undo();
      const r = JSON.stringify(st.get(id)) === before && !!st.get(second) && !S.ledger.some((e) => e.amount === 5) && !!st.get('other'); st.remove('other'); return r; }, id));
    await p.evaluate((id) => GC.tools.detail(id), id); await sleep(400); await p.click('[data-d="del"]'); await sleep(300); await p.click('#toast [data-act="toast"]'); await sleep(200);
    ok('한 건 지우기 → 되돌리기', await p.evaluate((id) => !!GC.store.get(id), id));

    // ── 3) 카드 문자 ──
    await seed(p, days('2026-11-01', 60));
    const A1 = '[Web발신]\n신한카드(1234)승인 홍*동\n45,000원 일시불\n12/18 13:45 행복마트\n누적1,234,000원', A2 = A1.replace('13:45', '15:10'), B1 = 'KB국민카드 1234 승인\n홍*동님\n12,000원 일시불\n12/18 10:00\n민수문구';
    const C1 = '신한카드(1234)승인취소 홍*동\n45,000원 일시불\n12/19 09:00 행복마트', P1 = 'KB국민카드 1234 부분취소\n홍*동님\n5,000원\n12/19 11:00\n민수문구';
    const paste = async (t) => { await p.evaluate(() => { document.querySelector('#toast').classList.remove('on'); }); await p.evaluate((t) => { const i = document.querySelector('#qIn'); i.value = ''; i.dispatchEvent(new Event('paste')); i.value = t; }, t); await sleep(500); return p.evaluate(() => ({ t: document.querySelector('#toast span').textContent, r: GC.store.S.ledger.filter((e) => e.by === 'sms').map((e) => e.memo + e.amount).sort().join() })); };
    let r = await paste([A1, A2, B1].join('\n'));
    ok('이어 붙인 승인 문자 3통 → 붙이자마자 등록(같은 가게 같은 금액도 시각이 다르면 둘 다)', r.r === '민수문구12000,행복마트45000,행복마트45000', r);
    r = await paste([C1, P1].join('\n'));
    ok('취소 문자 = 결제 하나 빼기 · 부분취소 = 그만큼 줄이기', r.r === '민수문구7000,행복마트45000' && /부분취소 1건/.test(r.t), r);
    const r2 = await paste([A1, A2, C1, P1].join('\n'));
    ok('같은 문자를 또 붙여도 그대로(취소한 결제가 되살아나거나 두 번 줄지 않음)', r2.r === r.r, r2);
    r = await paste(A1.replace('12/18 13:45', '12/20 08:00') + '\n\n' + C1.replace('12/19 09:00', '12/20 08:30').replace('행복마트', '모르는가게'));
    ok('짝을 못 찾은 취소는 그대로 두고 알려 줌', /못 찾은 취소 1건/.test(r.t) && r.r.split(',').length === 3, r);
    await p.click('#toast [data-act="toast"]'); await sleep(200);
    ok('문자로 들어온 것도 한 번에 되돌리기', (await p.evaluate(() => GC.store.S.ledger.filter((e) => e.by === 'sms').length)) === 2);
    r = await paste([C1.replace('12/19 09:00', '12/20 07:30'), A1.replace('12/18 13:45', '12/20 07:00')].join('\n\n'));
    ok('취소가 승인보다 먼저 붙어 있어도 짝을 맞춤', r.r === r2.r, r);
    ok('안내문 속 「취소 시」는 취소가 아님 · 거절/입금/해외 제외', await p.evaluate(() => { const R = GC.sms.read; return !R('신한카드 승인 5,000원 12/18 10:00 행복마트 취소 시 연락').cancel && !R('신한카드 승인거절 5,000원 한도초과').ok && !R('신한은행 입금 5,000원').ok && !R('신한카드 승인 USD 12.50 12/18').ok; }));
    ok('자동 판별: 문장 · 카드 문자 · 표 · 피클 글', (await p.evaluate(() => ['홀 85만', '홀 85만 배민 3만', '신한카드(1234)승인\n5,000원\n12/18 10:00 행복마트', '승인일자\t가맹점명\t합계금액\n2026-12-01\t행복마트\t5000', '2026-12-01 | 매출 | 홀 매출 | 5000'].map(GC.quick.kindOf).join())) === 'one,many,sms,table,auto');

    // ── 3b) 자동 연결: 카드 문자 칸 접기(v64.31) ──
    await p.evaluate(() => GC.ui.closeSheet()); await p.setViewportSize({ width: 390, height: 844 });
    await seed(p, days('2026-11-01', 60)); await p.evaluate(() => GC.ui.go('inlet')); await sleep(600); await p.addStyleTag({ content: '#toast{display:none!important}' });
    const fold = () => p.evaluate(() => { const b = document.querySelector('.sms-t'), f = document.getElementById('smsFold'), P = b.closest('.panel'); return { ex: b.getAttribute('aria-expanded'), vis: f.checkVisibility(), h: Math.round(b.getBoundingClientRect().height), ph: Math.round(P.getBoundingClientRect().height), arrow: getComputedStyle(b, '::after').content, txt: f.innerText.trim(), ol: P.querySelectorAll('ol').length, one: [b.querySelector('span'), f.querySelector('p')].every((e) => { const r = document.createRange(); r.selectNodeContents(e); const t = [...r.getClientRects()].map((x) => x.bottom); return !t.length || Math.max(...t) - Math.min(...t) < 8; }), old: /도우미|승인 취소 문자가/.test(document.querySelector('main').textContent) }; });
    let fo = await fold(); await shot(p, 'inlet-shut');
    ok('카드 문자 없음: 얇은 한 줄로 접힘 · 1·2·3 설명과 도우미 말 없음', fo.ex === 'false' && !fo.vis && fo.h >= 44 && fo.ph <= 60 && fo.arrow === '"▸"' && fo.one && !fo.ol && !fo.old, fo);
    await p.click('.sms-t'); fo = await fold(); await shot(p, 'inlet-open');
    ok('누르면 붙여 넣기 버튼 + 짧은 한 줄만', fo.ex === 'true' && fo.vis && fo.arrow === '"▾"' && fo.one && fo.txt.replace(/\n+/g, '|') === '복사한 문자 붙여 넣기|문자를 길게 눌러 가게콕핏에 공유해도 돼요', fo);
    await p.evaluate(() => GC.ui.refresh()); await sleep(200); const f1 = await fold(); await p.click('.sms-t'); await p.evaluate(() => GC.ui.refresh()); await sleep(200); const f2 = await fold();
    ok('다시 그려도 펼침/접힘 그대로 · 다시 누르면 접힘 · 390px 넘침 0', f1.vis && !f2.vis && f2.ex === 'false' && (await over(p)) === 0, [f1, f2]);
    await p.click('.sms-t'); await p.click('[data-act="inlet-paste"]'); await sleep(500); ok('「복사한 문자 붙여 넣기」가 붙여 넣기 화면을 엶', await p.evaluate(() => !!document.querySelector('#iv.on textarea'))); await p.click('#ivClose'); await sleep(500);
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.GC && GC.store.S.setup && document.querySelector('h1.hello'), null, { timeout: 15000 }).catch(() => {}); await sleep(600);
    await p.evaluate(() => { GC.sms.ingest('[Web발신]\n신한카드(1234)승인 민*수 12,000원 일시불 12/19 12:30 행복마트 누적100,000원', 'sms'); GC.ui.go('inlet'); }); await sleep(500); fo = await fold();
    ok('들어온 카드 문자가 있으면 저절로 펼쳐지고 카드별 칸도 보임', fo.vis && /들어왔어요/.test(fo.txt) && /개인 카드/.test(fo.txt), fo);
    await p.setViewportSize({ width: 360, height: 780 }); await p.evaluate(() => GC.ui.home()); await sleep(300);

    // ── 4) 지난주 같은 요일 · 석 달 고정비 ──
    await seed(p, days('2026-11-01', 48)); // 12-18 까지
    await p.evaluate(() => { GC.store.S.ledger.find((e) => e.type === 'sales' && e.date === '2026-12-12').amount = 520000; });
    ok('지난주 같은 요일(토) 52만 · 비면 2주 전', await p.evaluate(() => { const st = GC.store, a = st.lastSay('홀 매출', '2026-12-19'); st.S.ledger = st.S.ledger.filter((e) => e.date !== '2026-12-12'); const c = st.lastSay('홀 매출', '2026-12-19'); return a.label + a.wd + a.man === '지난주토52만' && c.label === '2주 전' && st.lastSay('배민 매출', '2026-12-19') === null; }));
    await p.evaluate(() => GC.flows.fillYesterday()); await sleep(500);
    ok('어제 매출 채우기 금액 칸에 표시', /주 전 토요일 100만|지난주 토요일/.test(await p.textContent('#ivStep')), await p.textContent('#ivStep')); await shot(p, 'lastweek');
    await p.click('#ivClose'); await sleep(400); await p.click('.sh-wrap [data-cf="1"]'); await sleep(600);
    const fx = "[['2026-09-15',1500000],['2026-10-15',1500000],['2026-11-15',1550000]].map(([date,amount])=>({type:'fixed',date,category:'월세',amount})).concat([['2026-09-10',100000],['2026-10-10',100000],['2026-11-10',120000]].map(([date,amount])=>({type:'fixed',date,category:'관리비',amount})),['09','10','11'].map((m)=>({type:'fixed',date:'2026-'+m+'-10',category:'인건비',amount:3000000})))";
    await seed(p, days('2026-11-01', 60, fx));
    const nd = await p.evaluate(() => { const n = document.querySelector('[data-act="rec-on"]'); return n && n.closest('.nudge').textContent; });
    ok('석 달 내리 · 5% 안쪽만 제안(월세) — 20% 다른 관리비 · 인건비는 아님', /월세가 석 달 내리 15일쯤 155만 원 나갔어요\. 매달 저절로 적을까요\?/.test(nd || '') && await p.evaluate(() => GC.store.recHint().category === '월세'), nd);
    await shot(p, 'rec');
    await p.click('[data-act="rec-on"]'); await sleep(300);
    const rec = () => p.evaluate(() => GC.store.S.ledger.filter((e) => e.rec).map((e) => [e.id, e.date, e.amount, e.type].join('|')));
    const r1 = await rec();
    ok('[그렇게 하기] → 이번 달 한 건 · 다시 제안 안 함 · 「지난달처럼」에서도 빠짐', r1.length === 1 && /^\d+\|2026-12-15\|1550000\|fixed$/.test(r1[0]) && !(await p.$('[data-act="rec-on"]')), r1);
    ok('다시 열어도 · 두 기기에서 돌려도 한 줄(줄 번호가 같음) · 지운 달은 다시 안 넣음', await p.evaluate(() => { const st = GC.store, S = st.S, r = S.auto.rules[0]; st.runRules(); const a = S.ledger.filter((e) => e.rec); const id = a[0].id; r.last = '2026-11'; S.ledger = S.ledger.filter((e) => !e.rec); st.runRules(); const c = S.ledger.filter((e) => e.rec); const same = a.length === 1 && c.length === 1 && c[0].id === id; st.remove(id); st.runRules(); return same && !S.ledger.some((e) => e.rec); }));
    ok('다음 달 · 다다음 달: 달마다 한 건, 고친 금액을 이어 감', await p.evaluate(() => { const st = GC.store, S = st.S; S.auto.rules[0].last = '2026-09'; S.ledger = S.ledger.filter((e) => !(e.category === '월세')); st.runRules(); const a = S.ledger.filter((e) => e.rec); return a.map((e) => e.date).join() === '2026-10-15,2026-11-15,2026-12-15' && new Set(a.map((e) => e.id)).size === 3; }));
    await p.evaluate(() => GC.ui.go('inlet')); await sleep(400); await p.click('[data-act="rule-off"]'); await sleep(200);
    ok('자동 연결 화면에서 그만두기', await p.evaluate(() => GC.store.rules().length === 0));

    // ── 5) 메뉴 33% ──
    const mc = await p.evaluate(() => { const S = GC.store.S; S.menus = [{ id: 'm1', name: '클래식 버거', price: 9000, items: [{ n: '재료', c: 3200 }], ch: 'hall' }, { id: 'm2', name: '감자튀김', price: 4000, items: [{ n: '재료', c: 1000 }], ch: 'both' }]; S.ledger = S.ledger.filter((e) => e.type === 'sales'); GC.ui.go('menus'); const c = GC.extras.calc(S.menus[0]); return [c.suggest, c.dSuggest, c.dMargin, c.fee.from]; });
    await sleep(400); const ml = await p.$$eval('.item .m-want', (l) => l.map((x) => x.textContent));
    ok('3,200원 → 홀 9,700원 · 배달앱 13,900원(수수료 30% 가정) · 배달앱에서 3,100원', mc.join() === '9700,13900,3100,guess', mc);
    ok('목록 줄마다 「33% 맞추려면 홀 ○원 · 배달앱 ○원」 · 33% 안쪽이면 「원가율 알맞아요」', ml[0] === '33% 맞추려면 홀 9,700원 · 배달앱 13,900원' && ml[1].startsWith('원가율 알맞아요 · 33%') && (await over(p)) === 0, ml);
    await shot(p, 'menus'); await p.click('[data-act="menu-open"]'); await sleep(400); const mt = await p.textContent('.sh-wrap');
    ok('결과: 가게에서/배달앱에서 남는 돈 · 두 값 · 수수료가 어림값이라는 말', ['가게에서 팔면5,800원 남아요', '배달앱에서 팔면3,100원 남아요', '33% 맞는 값 · 홀9,700원', '33% 맞는 값 · 배달앱13,900원', '30%로 어림한 값'].every((w) => mt.includes(w)), mt);
    await shot(p, 'menu-open');

    // ── 5b) 출퇴근 기록 사람값(읽기 전용 · 가짜 Firebase) ──
    const pay = await p.evaluate(() => GC.staff.sum([{ id: 'a', wage: 10000 }, { id: 'b', wage: 0 }, { id: 'c', wage: 9000 }], [
      { staffId: 'a', startTime: '2026-12-01T10:00', endTime: '2026-12-01T15:00', pay: 60000 }, // 저장된 일급 그대로
      { staffId: 'a', startTime: '2026-12-02T10:00', endTime: '2026-12-02T18:00' }, // 8시간 − 60분 = 7시간
      { staffId: 'a', startTime: '2026-12-20T08:00' }, // 근무 중 2시간
      { staffId: 'a', startTime: '2026-12-18T08:00' }, // 퇴근 안 찍힌 지난 날은 0
      { staffId: 'a', startTime: '2026-11-30T10:00', endTime: '2026-11-30T15:00', pay: 99999 },
      { staffId: 'b', startTime: '2026-12-03T10:00', endTime: '2026-12-03T15:00', pay: 1 }],
      [{ staffId: 'b', wageType: 'monthly', monthlyBasePay: 3100000, isStaffSigned: true, createdAt: '2026-01-01' }], '2026-12-20T10:00'));
    ok('사람값 셈: 일급 · 휴게 · 근무 중 · 지난달 제외 · 월급제는 날수만큼 · 이번 달 안 나온 사람 제외', pay.won === 60000 + 70000 + 20000 + 2000000 && pay.n === 2, pay);
    await p.evaluate(() => GC.ui.closeSheet()); await sleep(400); await seed(p, days('2026-11-01', 60));
    const link = await p.evaluate(async () => {
      const C = GC.cloud._C, keep = { M: C.M, user: C.user }, st = GC.store, wait = (n) => new Promise((r) => setTimeout(r, n)), wrote = [], subs = {}, out = {};
      const D = { staffs: [['a', { name: '민수', wage: 10000, bank: 'x' }]], attendance: [['r', { staffId: 'a', startTime: '2026-12-05T10:00', endTime: '2026-12-05T15:00', pay: 2000000 }]], contracts: null };
      const snap = (n) => ({ docs: D[n].map(([id, v]) => ({ id, data: () => v })) }); const auth = { currentUser: null }; let onUser;
      C.user = { uid: 'boss', email: 'boss@example.com' };
      C.M = { A: { getApps: () => [], initializeApp: (c, n) => ({ c, n }) }, U: { getAuth: () => auth, setPersistence: async () => {}, onAuthStateChanged: (a, f) => { onUser = f; f(null); }, GoogleAuthProvider: function () { this.setCustomParameters = () => {}; }, signInWithPopup: async () => { auth.currentUser = { uid: 's1' }; onUser(auth.currentUser); }, signOut: async () => { auth.currentUser = null; onUser(null); } },
        F: new Proxy({ getFirestore: () => ({}), collection: (d, ...a) => a.join('/'), where: (...a) => a, query: (c) => c, onSnapshot: (c, f, e) => { const n = c.split('/').pop(); subs[n] = f; setTimeout(() => D[n] ? f(snap(n)) : e(new Error('denied')), 0); return () => { delete subs[n]; }; } }, { get: (o, k) => o[k] || (() => { wrote.push(k); }) }) };
      st.S.demo = false; const rows = JSON.stringify(st.S.ledger); const card = () => document.querySelector('.slip-box').textContent; const left = () => document.querySelector('.slip-h h3').textContent;
      GC.ui.home(); await wait(500); out.before = [left(), /직원관리 앱과 잇기/.test(card())];
      document.querySelector('.slip-c').click(); await wait(400); await GC.staff.connect(); await wait(800); out.sheet = document.querySelector('[data-staff-link]').textContent; GC.ui.closeSheet(); await wait(400); out.after = [left(), /쌓인 사람값 200만/.test(card())]; out.store = localStorage.getItem('gcc.staffLink'); out.same = JSON.stringify(st.S.ledger) === rows;
      D.attendance.push(['r2', { staffId: 'a', startTime: '2026-12-06T10:00', endTime: '2026-12-06T15:00', pay: 1000000 }]); subs.attendance(snap('attendance')); await wait(800); out.live = left();
      st.S.ledger.push({ id: '99', type: 'fixed', scope: 'store', date: '2026-12-10', category: '인건비', amount: 4000000, by: 'owner' }); GC.ui.home(); await wait(500); out.hand = [left(), /쌓인 사람값/.test(card())]; st.S.ledger.pop();
      C.user = { uid: 'other' }; GC.ui.home(); await wait(500); out.other = left(); C.user = { uid: 'boss' };
      await GC.staff.leave(); GC.ui.home(); await wait(500); out.off = [left(), localStorage.getItem('gcc.staffLink'), Object.keys(subs).length, auth.currentUser]; out.wrote = wrote; 
      Object.assign(C, keep); st.S.demo = true; return out; });
    ok('잇기 전: 7,000원 남음 + 「직원관리 앱과 잇기」', link.before[0] === '만 원 팔면 7,000원 남아요' && link.before[1], link);
    ok('이은 뒤: 사람값이 지폐에 바로(6,000원) · 새 출퇴근이 찍히면 저절로(5,500원)', link.after[0] === '만 원 팔면 6,000원 남아요' && link.after[1] && /이번 달 1명.*2,000,000원.*그만 잇기/.test(link.sheet) && link.live === '만 원 팔면 5,500원 남아요', link);
    ok('인건비를 적은 달은 그 금액만(5,000원, 이중 계산 없음)', link.hand[0] === '만 원 팔면 5,000원 남아요' && !link.hand[1], link);
    ok('읽기만: 근태 쪽 쓰기 0 · 장부 줄 그대로 · 기기에는 합계만(이름 없음)', !link.wrote.length && link.same && !/민수/.test(link.store) && JSON.parse(link.store).won === 2000000, link);
    ok('다른 계정이면 안 씀 · 로그아웃하면 연결과 합계가 모두 지워짐', link.other === '만 원 팔면 7,000원 남아요' && link.off[0] === link.other && link.off[1] === null && link.off[2] === 0 && link.off[3] === null, link);

    // ── 6) 용돈기입장 ──
    const q = await open('mode=pocket&start=1');
    ok('용돈기입장: 지폐 카드 없음 · 브리핑과 예산 막대 그대로', await q.evaluate(() => !document.querySelector('.slip-box') && !!document.querySelector('section.pkb .meter')) && !/원가율|만 원 팔/.test(await q.textContent('#view')));
    ok('「어제 편의점 4500원, 버스 1500원」 → 카페·간식 / 교통·주유', JSON.stringify(await q.evaluate(() => GC.quick.many('어제 편의점 4500원, 버스 1500원').map((r) => r.category + r.amount + r.type + r.date))) === '["카페·간식4500variable2026-12-19","교통·주유1500variable2026-12-19"]');
    await q.fill('#qIn', '어제 편의점 4500원, 버스 1500원'); await q.press('#qIn', 'Enter'); await sleep(400);
    ok('용돈기입장 미리보기에 가게 말 없음', !/매출|가게|개인/.test(await q.textContent('[data-mb]')), await q.textContent('[data-mb]')); await shot(q, 'pocket-many');
    ok('360px 가로 넘침 0', (await over(q)) === 0);
    ok('콘솔 오류 0', !errors.length, errors);
  } catch (e) { ok('끝까지 실행', false, String(e && e.stack || e)); }
  await b.close(); server.close();
  const n = results.filter(Boolean).length; console.log('\n' + n + '/' + results.length + ' 통과'); process.exit(n === results.length ? 0 : 1);
})();
