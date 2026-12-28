// v64.44 Google Play 결제 「처리됨」(consume) 확인 — 평생이용(soloInvite.js) · 스티커 팩(soloStickers.js). jsdom 필요(브라우저·서버·네트워크 없음).
// 실행: 저장소 폴더에서 node tools/play-billing-check.js (jsdom 이 다른 폴더에 있으면 JSDOM=그 폴더/node_modules/jsdom) — 실패가 하나라도 있으면 exit 1
// 확인하는 것: ① 계정에 먼저 저장한 뒤에만 consume ② 저장이 실패하면 consume 하지 않고, 다음에 열 때 저장 → consume
// ③ 이미 평생이용이면 다시 결제 안 됨 ④ 평생이용이어도 Play 에 남은(처리 못 한) 구매는 consume ⑤ 스티커도 기록 뒤 consume
const fs = require('fs'), path = require('path'), { JSDOM } = require(process.env.JSDOM || 'jsdom');
const ROOT = path.join(__dirname, '..'), src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
let fail = 0;
const ok = (name, pass, info) => { if (!pass) fail++; console.log((pass ? 'PASS ' : 'FAIL ') + name + (pass ? '' : '  — ' + JSON.stringify(info))); };

// 브라우저 안: 가짜 Play(Digital Goods API 2.0 — acknowledge 없음) · 가짜 결제창 · 메모리 Firestore. 모든 저장·consume 을 순서대로 LOG 에
function fakes(opt) {
  const LOG = window.LOG = [], DB = window.DB = opt.db || {}, SHOWN = window.SHOWN = [];
  let owned = (opt.owned || []).slice();
  window.getDigitalGoodsService = async () => ({
    getDetails: async (ids) => ids.map((itemId) => ({ itemId, price: { currency: 'KRW', value: '9900' } })),
    listPurchases: async () => owned.slice(),
    consume: async (t) => { LOG.push('consume:' + t); owned = owned.filter((p) => p.purchaseToken !== t); }
  });
  window.PaymentRequest = function (m) { this.sku = m[0].data.sku; };
  window.PaymentRequest.prototype.show = async function () { SHOWN.push(this.sku); const t = 'tok-' + SHOWN.length; owned.push({ itemId: this.sku, purchaseToken: t }); return { details: { purchaseToken: t }, complete: async () => {} }; };
  const doc = (db, ...p) => p.join('/');
  const set = (k, v) => { if (opt.failMembership && /membership/.test(k) && v.lifetime) throw Object.assign(new Error('x'), { code: 'unavailable' }); LOG.push('set:' + k + ':' + Object.keys(v).sort().join(',')); DB[k] = Object.assign({}, DB[k], v); };
  window.FAKE_F = { db: {}, doc, collection: doc, where: () => 0, query: () => 0, getDocs: async () => ({ empty: true, docs: [], forEach() {} }),
    getDoc: async (k) => ({ exists: () => !!DB[k], data: () => DB[k] }), setDoc: async (k, v) => set(k, v),
    runTransaction: async (db, fn) => fn({ get: async (k) => ({ exists: () => !!DB[k], data: () => DB[k] }), set: (k, v) => set(k, v), update: (k, v) => set(k, v) }) };
}
const AD = "({ user: () => ({ uid: 'u1' }), demo: () => false, fb: () => window.FAKE_F, toast: (t) => window.LOG.push('toast:' + t) })";
const MEM = 'users/u1/membership/main';

(async () => {
  // Playwright 와 비슷한 모양의 작은 페이지(addScriptTag · evaluate · waitForTimeout · context().close())
  const page = async (opt) => {
    const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { runScripts: 'outside-only', url: 'https://gagecockpit.com/app.html' }), w = dom.window;
    if (!w.crypto || !w.crypto.subtle) Object.defineProperty(w, 'crypto', { value: require('crypto').webcrypto });
    w.TextEncoder = TextEncoder; w.console = console;
    w.addEventListener('error', (e) => ok('페이지 오류 없음', false, e.message));
    w.eval('(' + fakes + ')(' + JSON.stringify(opt) + ')');
    const run = (f, a) => w.eval(typeof f === 'string' ? f : '(' + f + ')(' + JSON.stringify(a) + ')');
    return { addScriptTag: async ({ content }) => w.eval(content), evaluate: async (f, a) => run(f, a), waitForTimeout: (ms) => new Promise((r) => setTimeout(r, ms)), context: () => ({ close: async () => w.close() }) };
  };
  try {
    // ① 새 계정 결제
    let p = await page({});
    await p.addScriptTag({ content: src('soloInvite.js') });
    await p.evaluate(`soloInvite.attach(${AD}); soloInvite.refresh()`); await p.waitForTimeout(300);
    await p.evaluate(() => soloInvite.onLifetimePurchase()); await p.waitForTimeout(200);
    let L = await p.evaluate(() => window.LOG);
    const iSave = L.findIndex((x) => x.startsWith('set:' + MEM) && x.includes('lifetime')), iUse = L.indexOf('consume:tok-1');
    ok('결제 → 평생이용 저장 뒤 consume(처리됨 신호)', iSave >= 0 && iUse > iSave, L);
    ok('계정에 lifetime · 대통령', await p.evaluate((k) => DB[k].lifetime === true && DB[k].paidRank === '대통령', MEM));
    // ③ 다시 누르면 결제창 안 열림
    await p.evaluate(() => soloInvite.onLifetimePurchase()); await p.waitForTimeout(200);
    L = await p.evaluate(() => window.LOG);
    ok('평생이용이면 두 번째 결제창 안 열림', (await p.evaluate(() => SHOWN.length)) === 1 && L.some((x) => /이미 평생이용/.test(x)), L);
    await p.context().close();

    // ② 저장 실패 → consume 안 함
    p = await page({ failMembership: true });
    await p.addScriptTag({ content: src('soloInvite.js') });
    await p.evaluate(`soloInvite.attach(${AD}); soloInvite.refresh()`); await p.waitForTimeout(300);
    await p.evaluate(() => soloInvite.onLifetimePurchase()); await p.waitForTimeout(200);
    L = await p.evaluate(() => window.LOG);
    ok('저장 실패면 consume 안 함(Play 목록에 남겨 둠)', !L.some((x) => x.startsWith('consume:')), L);
    await p.context().close();
    // … 다음에 앱을 열면 저장 → consume
    p = await page({ owned: [{ itemId: 'cockpit_lifetime_9900', purchaseToken: 'tok-left' }] });
    await p.addScriptTag({ content: src('soloInvite.js') });
    await p.evaluate(`soloInvite.attach(${AD}); soloInvite.refresh()`); await p.waitForTimeout(400);
    L = await p.evaluate(() => window.LOG);
    ok('앱을 다시 열면 남은 구매 저장 → consume', L.findIndex((x) => x.startsWith('set:' + MEM) && x.includes('lifetime')) >= 0 && L.indexOf('consume:tok-left') > L.findIndex((x) => x.startsWith('set:' + MEM) && x.includes('lifetime')), L);
    await p.context().close();

    // ④ 이미 평생이용 + 남은 구매
    p = await page({ db: { [MEM]: { lifetime: true, lifetimeFree: true, paidRank: '대통령', inviteCode: 'KOK-AAAA', welcomeAt: 1 } }, owned: [{ itemId: 'cockpit_lifetime_9900', purchaseToken: 'tok-old' }] });
    await p.addScriptTag({ content: src('soloInvite.js') });
    await p.evaluate(`soloInvite.attach(${AD}); soloInvite.refresh()`); await p.waitForTimeout(400);
    L = await p.evaluate(() => window.LOG);
    ok('평생이용이어도 Play 에 남은 구매는 consume', L.includes('consume:tok-old'), L);
    await p.context().close();

    // ⑤ 스티커 팩
    p = await page({});
    await p.addScriptTag({ content: src('soloStickers.js') });
    await p.evaluate(`soloStickers.attach(${AD})`);
    await p.evaluate(() => soloStickers.buy(soloStickers.PACKS.find((x) => x.sku === 'sticker_pack_koknyang'))); await p.waitForTimeout(300);
    L = await p.evaluate(() => window.LOG);
    const sSave = L.findIndex((x) => x.startsWith('set:users/u1:')), sUse = L.indexOf('consume:tok-1');
    ok('스티커 구매 → 팩 기록 뒤 consume', sSave >= 0 && sUse > sSave, L);
    await p.context().close();
    p = await page({ owned: [{ itemId: 'sticker_pack_cafe', purchaseToken: 'tok-s' }] });
    await p.addScriptTag({ content: src('soloStickers.js') });
    await p.evaluate(`soloStickers.attach(${AD})`); await p.evaluate(() => soloStickers.afterLogin()); await p.waitForTimeout(300);
    L = await p.evaluate(() => window.LOG);
    ok('스티커: 앱을 열 때 남은 구매 기록 → consume', L.includes('consume:tok-s') && L.findIndex((x) => x.startsWith('set:users/u1:')) < L.indexOf('consume:tok-s'), L);
    await p.context().close();

    ok('코드에 acknowledge() 호출 없음(2.0 에 없는 함수)', !/\.acknowledge\(/.test(src('soloInvite.js') + src('soloStickers.js')));
  } catch (e) { ok('예외 없음', false, e.stack); }
  console.log(fail ? `\n${fail}개 실패` : '\n모두 통과'); process.exit(fail ? 1 : 0);
})();
