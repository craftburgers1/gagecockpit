/* 에뮬레이터 안에서 실행: cd functions && npm test. 푸시 서버만 가짜, Firestore 는 에뮬레이터 */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const webpush = require('web-push');
process.env.VAPID_PRIVATE_KEY = webpush.generateVAPIDKeys().privateKey; // 시험용. 진짜 비공개키는 Secret Manager 에만
const { initializeApp, getApps } = require('firebase-admin/app'); if (!getApps().length) initializeApp();
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging'), express = require('express');
const { _test: P, testAutoPush, registerNativePush, unregisterNativePush } = require('./push.js');
Object.assign(P.T, { quiet: 500, max: 4000 });
const db = getFirestore();
let sent = [], fail = {};
webpush.sendNotification = async (sub, body, opt) => { if (fail[sub.endpoint]) throw Object.assign(new Error('x'), { statusCode: fail[sub.endpoint] }); sent.push({ to: sub.endpoint, card: JSON.parse(body), opt }); };
const FCM = 'https://fcm.googleapis.com/fcm/send/';
const sub = (uid, id, endpoint = FCM + id) => db.doc(`users/${uid}/pushSubs/${id}`).set({ endpoint, keys: { p256dh: 'p', auth: 'a' } });
const yday = new Date(Date.now() + 9 * 3600e3 - 864e5).toISOString().slice(0, 10);
const sale = (amount, x) => ({ type: 'sales', date: yday, category: '홀 매출', amount, memo: '비밀 메모', by: 'pickle', createdAt: Date.now(), ...x });
// 줄을 쓰고, 트리거가 부르는 것처럼 줄마다 onLedger 를 부른다
async function add(uid, rows, stamp = true) {
  const b = db.batch(), refs = rows.map(() => db.collection(`users/${uid}/ledger`).doc());
  rows.forEach((r, i) => b.set(refs[i], stamp ? { ...r, updatedAt: FieldValue.serverTimestamp() } : r)); await b.commit();
  return Promise.all(refs.map(async (r) => { const s = await r.get(); return P.onLedger(uid, s.data(), s.createTime); }));
}
test.before(() => assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'npm test 로 실행하세요'));
test.beforeEach(() => { sent = []; fail = {}; fcm = []; dead = {}; down = false; });
// 가짜 FCM: dead[토큰] = 오류 코드
let fcm = [], dead = {}, down = false;
getMessaging().sendEachForMulticast = async (m) => { if (down) throw Object.assign(new Error('x'), { code: 'messaging/internal-error' }); fcm.push(m); const responses = m.tokens.map((t) => (dead[t] ? { success: false, error: { code: dead[t] } } : { success: true })); return { responses, successCount: responses.filter((r) => r.success).length }; };
const phone = (uid, token) => db.doc(`users/${uid}/nativePush/${token}`).set({ token, platform: 'android' });

test('한꺼번에 여러 줄 → 한 장, 합계', async () => {
  await sub('a', 's1'); await add('a', [sale(1000000), sale(200000), sale(34000), { ...sale(50000), type: 'variable', category: '식자재' }]);
  assert.equal(sent.length, 1); assert.equal(sent[0].card.body, '어제 매출 1,234,000원 · 지출 50,000원이 자동으로 등록되었어요');
  assert.deepEqual([sent[0].opt.TTL, sent[0].opt.urgency], [3600, 'high']); assert.ok(!JSON.stringify(sent[0].card).includes('비밀'));
});
test('이어서 한 줄씩 들어와도 한 장, 그 뒤에 온 것은 새 한 장', async () => {
  await sub('b', 's1'); const jobs = [];
  for (let i = 0; i < 4; i++) { jobs.push(add('b', [sale(1000)])); await new Promise((r) => setTimeout(r, 250)); }
  await Promise.all(jobs); assert.deepEqual(sent.map((x) => x.card.body), ['어제 매출 4,000원이 자동으로 등록되었어요']);
  await add('b', [sale(7000)]); assert.equal(sent.length, 2); assert.equal(sent[1].card.body, '어제 매출 7,000원이 자동으로 등록되었어요', '앞 묶음을 다시 세지 않음');
});
test('같은 이벤트가 두 번 와도 한 장', async () => {
  await sub('c', 's1'); await add('c', [sale(1000)]); const s = (await db.collection('users/c/ledger').get()).docs[0];
  await P.onLedger('c', s.data(), s.createTime); assert.equal(sent.length, 1);
});
test('피클이 아닌 줄 · 예전 줄은 보내지도 합치지도 않음', async () => {
  await sub('d', 's1'); await add('d', [sale(1, { by: 'owner' }), sale(1, { by: 'sms' }), sale(1, { by: 'auto' }), sale(1, { by: undefined }), sale(1, { createdAt: Date.now() - 864e5 })].map((r) => JSON.parse(JSON.stringify(r))));
  assert.equal(sent.length, 0);
  await add('d', [sale(1000), sale(5, { by: 'owner' }), sale(5, { createdAt: 1 })]); assert.equal(sent[0].card.body, '어제 매출 1,000원이 자동으로 등록되었어요');
});
test('updatedAt 없이 쓴 줄도 알림', async () => { await sub('e', 's1'); await add('e', [sale(3000)], false); assert.equal(sent[0].card.body, '어제 매출 3,000원이 자동으로 등록되었어요'); });
test('고친 예전 줄은 새 등록으로 세지 않음', async () => {
  await sub('f', 's1'); const r = db.doc('users/f/ledger/old'); await r.set(sale(900000)); await db.doc('users/f/pushMeta/auto').set({ coveredTo: (await r.get()).createTime });
  await r.update({ amount: 900001, updatedAt: FieldValue.serverTimestamp() }); await add('f', [sale(1000)]); assert.equal(sent[0].card.body, '어제 매출 1,000원이 자동으로 등록되었어요');
});
test('구독이 없으면 조용히 끝, 기록도 안 남김', async () => { await add('g', [sale(1)]); assert.equal(sent.length, 0); assert.equal((await db.doc('users/g/pushMeta/auto').get()).exists, false); });
test('404 · 410 구독은 지우고, 다른 오류는 남기고, 나머지 기기에는 보냄', async () => {
  for (const s of ['ok', 'gone', 'nf', 'busy']) await sub('h', s); await sub('h', 'evil', 'https://example.com/x'); await sub('h', 'evil2', 'https://fcm.googleapis.com.example.com/x');
  fail = { [FCM + 'gone']: 410, [FCM + 'nf']: 404, [FCM + 'busy']: 503 }; await add('h', [sale(1)]);
  assert.deepEqual(sent.map((x) => x.to), [FCM + 'ok']); assert.deepEqual((await db.collection('users/h/pushSubs').get()).docs.map((d) => d.id).sort(), ['busy', 'evil', 'evil2', 'ok']);
});
test('시험 알림: 로그인 · 구독 확인, 본인 기기로만', async () => {
  await assert.rejects(testAutoPush.run({ data: {} }), { code: 'unauthenticated' });
  await assert.rejects(testAutoPush.run({ data: {}, auth: { uid: 'nobody' } }), { code: 'failed-precondition' });
  await sub('i', 'mine'); assert.deepEqual(await testAutoPush.run({ data: {}, auth: { uid: 'i' } }), { sent: 1 });
  assert.equal(sent[0].to, FCM + 'mine'); assert.equal(sent[0].card.body, '어제 매출 1,234,000원이 자동으로 등록되었어요');
});
test('안드로이드 앱만 켠 사람: data 전용 FCM 한 번', async () => {
  await phone('k', 't1'); await add('k', [sale(1000), sale(2000)]); assert.equal(sent.length, 0);
  assert.deepEqual(fcm, [{ tokens: ['t1'], data: { title: '하루를 돌아볼 시간이에요', body: '어제 매출 3,000원이 자동으로 등록되었어요', kind: 'auto', url: 'https://gagecockpit.com/' }, android: { priority: 'high', ttl: 3600000 } }]);
});
test('웹 + 앱 합산, 못 쓰는 토큰만 지움', async () => {
  await sub('l', 's1'); for (const t of ['ok', 'gone', 'bad', 'arg', 'busy']) await phone('l', t);
  dead = { gone: 'messaging/registration-token-not-registered', bad: 'messaging/invalid-registration-token', arg: 'messaging/invalid-argument', busy: 'messaging/server-unavailable' };
  assert.deepEqual(await P.send('l', P.cardOf('x')), { subs: 6, sent: 2 }); assert.deepEqual((await db.collection('users/l/nativePush').get()).docs.map((d) => d.id).sort(), ['busy', 'ok']);
  down = true; assert.deepEqual(await P.send('l', P.cardOf('x')), { subs: 3, sent: 1 }, 'FCM 이 통째로 실패해도 웹 알림은 그대로');
});
test('시험 알림: 앱만 켜도 보냄', async () => { await phone('m', 't1'); assert.deepEqual(await testAutoPush.run({ data: {}, auth: { uid: 'm' } }), { sent: 1 }); });
test('앱 등록 · 해제: 형식 · 만료 · 성공', async () => {
  const srv = express().use(express.json()).all('/reg', registerNativePush).all('/off', unregisterNativePush).listen(0), base = 'http://localhost:' + srv.address().port;
  const call = async (path, body, method = 'POST') => { const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: method === 'POST' ? JSON.stringify(body) : undefined }); const t = await r.text(); return [r.status, t ? JSON.parse(t) : null, r.headers.get('cache-control')]; };
  try {
    const uid = 'abcDEF1234567890', code = 'a'.repeat(32), old = 'b'.repeat(32), token = 'tok:' + 'x'.repeat(60), { Timestamp } = require('firebase-admin/firestore');
    await db.doc(`users/${uid}/pushLink/${code}`).set({ uid, exp: Timestamp.fromMillis(Date.now() + 60000) }); await db.doc(`users/${uid}/pushLink/${old}`).set({ uid, exp: Timestamp.fromMillis(Date.now() - 1) });
    for (const b of [{}, { uid: 'a/b/c/d/e/f/g', code, token }, { uid, code: 'A'.repeat(32), token }, { uid, code: [code], token }, { uid, code, token: 'short' }, { uid, code, token: 'x'.repeat(4097) }, { uid, code, token: { length: 50 } }]) assert.equal((await call('/reg', b))[0], 400, JSON.stringify(b).slice(0, 80));
    for (const b of [{ uid, code: 'c'.repeat(32), token }, { uid, code: old, token }, { uid: 'otherPerson123', code, token }]) assert.deepEqual((await call('/reg', b)).slice(0, 2), [403, { ok: false, error: 'bad-link' }]);
    assert.equal((await db.collection(`users/${uid}/nativePush`).get()).size, 0);
    assert.deepEqual(await call('/reg', { uid, code, token }), [200, { ok: true }, 'no-store']); await call('/reg', { uid, code, token });
    const d = (await db.collection(`users/${uid}/nativePush`).get()).docs; assert.equal(d.length, 1, '같은 기기는 문서 하나'); assert.match(d[0].id, /^[0-9a-f]{40}$/); assert.deepEqual(Object.keys(d[0].data()).sort(), ['createdAt', 'platform', 'token', 'updatedAt']);
    assert.deepEqual((await call('/reg', null, 'GET')).slice(0, 2), [405, { ok: false, error: 'method-not-allowed' }]); assert.equal((await call('/reg', null, 'OPTIONS'))[0], 204);
    assert.equal((await call('/off', { uid, token: 'x' }))[0], 400); assert.deepEqual((await call('/off', { uid, token })).slice(0, 2), [200, { ok: true }]); assert.equal((await db.collection(`users/${uid}/nativePush`).get()).size, 0);
  } finally { srv.close(); }
});
