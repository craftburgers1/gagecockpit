/* 에뮬레이터 안에서 실행: cd functions && npm test (firebase-tools 필요). 카카오 서버만 가짜, 인증 · Firestore 는 에뮬레이터 */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const express = require('express');
const P = process.env.GCLOUD_PROJECT;
const env = (id) => Object.fromEntries(fs.readFileSync(path.join(__dirname, '.env.' + id), 'utf8').split('\n').filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
Object.assign(process.env, env('alluser-77808'), { KAKAO_CLIENT_SECRET: 'test-secret' });

// 가짜 카카오: 코드 'u<번호>-…' 는 한 번만 회원번호로 바뀐다
const used = new Set(), real = fetch; let sent = null, down = false;
global.fetch = async (url, opt) => {
  const j = (status, body) => new Response(JSON.stringify(body), { status });
  if (url === 'https://kauth.kakao.com/oauth/token') {
    if (down) throw new Error('down');
    sent = Object.fromEntries(opt.body); const m = /^u(\d+)-/.exec(sent.code);
    if (sent.code === 'badsecret') return j(401, { error: 'invalid_client', error_code: 'KOE010', error_description: 'x' });
    if (!m || used.has(sent.code)) return j(400, { error: 'invalid_grant', error_code: 'KOE320', error_description: 'x' });
    used.add(sent.code); return j(200, { access_token: 'at' + m[1] });
  }
  if (url === 'https://kapi.kakao.com/v2/user/me') return j(200, { id: +opt.headers.Authorization.slice(9), kakao_account: { email: 'x@example.com', profile: { nickname: '민수' } } });
  return real(url, opt);
};
const { snsAuth } = require('./index.js');
const { getFirestore } = require('firebase-admin/firestore'), { getAuth } = require('firebase-admin/auth');
const app = express(); app.use(express.json()); app.all('/', snsAuth);
let base, n = 0; const code = (id) => 'u' + id + '-' + (++n);
const O = 'https://gagecockpit.com';
const req = async (body, h = {}, method = 'POST') => { const r = await real(base, { method, headers: { 'Content-Type': 'application/json', Origin: O, ...h }, body: method === 'POST' ? JSON.stringify(body) : undefined }); const t = await r.text(); return { s: r.status, h: r.headers, b: t ? JSON.parse(t) : null }; };
const login = (id, x) => req({ provider: 'kakao', intent: 'login', code: code(id), redirectKey: 'gage', ...x });
const AE = () => 'http://' + process.env.FIREBASE_AUTH_EMULATOR_HOST + '/identitytoolkit.googleapis.com/v1/accounts:';
const idp = async (fn, body) => (await (await real(AE() + fn + '?key=x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true, ...body }) })).json());
const claims = (t) => JSON.parse(Buffer.from(t.split('.')[1], 'base64url'));
const google = async (sub) => (await idp('signInWithIdp', { requestUri: 'http://localhost', postBody: 'providerId=google.com&id_token=' + encodeURIComponent(JSON.stringify({ sub, email: sub + '@example.com', email_verified: true })) }));
const linkAs = (idToken, id) => req({ provider: 'kakao', intent: 'link', code: code(id), redirectKey: 'gage' }, idToken ? { Authorization: 'Bearer ' + idToken } : {});

let srv;
test.before(async () => { assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST, 'npm test 로 실행하세요'); srv = app.listen(0); base = 'http://localhost:' + srv.address().port + '/'; });
test.after(() => srv.close());

test('첫 로그인 · 다시 로그인 · 클레임', async () => {
  const a = await login(101); assert.equal(a.s, 200); assert.equal(a.b.isNew, true); assert.equal(a.b.nickname, '민수');
  assert.deepEqual([sent.redirect_uri, sent.client_secret], ['https://gagecockpit.com/auth-kakao.html', 'test-secret']);
  assert.equal((await login(101)).b.isNew, true, '아직 로그인을 마치지 않았으면 다시 물어봄');
  const c = claims((await idp('signInWithCustomToken', { token: a.b.token })).idToken);
  assert.match(c.user_id, /^[A-Za-z0-9]{20}$/); assert.equal(c.sns, 'kakao'); assert.equal(c.pid, 'kakao:101'); assert.equal(c.owner, undefined);
  assert.equal((await getAuth().getUser(c.user_id)).email, undefined);
  const again = await login(101); assert.equal(again.b.isNew, false); assert.equal(claims(again.b.token).uid, c.user_id);
  assert.deepEqual(Object.keys((await getFirestore().doc('authLinks/kakao_101').get()).data()).sort(), ['createdAt', 'provider', 'uid']);
});
test('동시에 여러 번 눌러도 uid 하나', async () => {
  const r = await Promise.all([1, 2, 3, 4].map(() => login(102)));
  assert.equal(new Set(r.map((x) => claims(x.b.token).uid)).size, 1);
});
test('근태앱 배포에서만 owner 클레임', async () => {
  process.env.SNS_OWNER_CLAIM = env('craftburgers-database').SNS_OWNER_CLAIM;
  assert.equal(claims((await login(103)).b.token).claims.owner, true); process.env.SNS_OWNER_CLAIM = 'false';
});
test('잘못된 요청 · 카카오 오류', async () => {
  const e = async (x, s, err, reason) => { const r = await login(1, x); assert.deepEqual([r.s, r.b.error, r.b.reason], [s, err, reason]); };
  await e({ code: 'dummy' }, 400, 'invalid-code', 'KOE320');
  await e({ code: 'badsecret' }, 500, 'provider-config', 'KOE010');
  await e({ provider: 'naver' }, 400, 'bad-request', 'provider'); await e({ provider: 'constructor' }, 400, 'bad-request', 'provider');
  await e({ intent: 'delete' }, 400, 'bad-request', 'intent'); await e({ code: '' }, 400, 'bad-request', 'code'); await e({ code: { a: 1 } }, 400, 'bad-request', 'code');
  await e({ redirectKey: 'staff' }, 400, 'bad-request', 'redirectKey'); await e({ redirectKey: 'https://evil.example/' }, 400, 'bad-request', 'redirectKey');
  const c = code(104); await login(1, { code: c }); await e({ code: c }, 400, 'invalid-code', 'KOE320');
  down = true; await e({}, 502, 'provider-unavailable', undefined); down = false;
});
test('CORS', async () => {
  const p = await req(null, {}, 'OPTIONS'); assert.equal(p.s, 204); assert.equal(p.h.get('access-control-allow-origin'), O); assert.match(p.h.get('access-control-allow-headers'), /Authorization/);
  const x = await req({}, { Origin: 'https://evil.example' }); assert.equal(x.s, 403); assert.equal(x.h.get('access-control-allow-origin'), null);
  assert.equal((await req(null, {}, 'GET')).s, 405);
});
test('구글 계정에 연결', async () => {
  assert.equal((await linkAs(null, 201)).s, 401); assert.equal((await linkAs('x.y.z', 201)).s, 401);
  const staff = await idp('signUp', { email: 'staff1@example.com', password: 'password1' });
  assert.deepEqual((await linkAs(staff.idToken, 201)).b, { ok: false, error: 'link-not-allowed' });
  const g = await google('g1'), uid = g.localId;
  assert.deepEqual((await linkAs(g.idToken, 201)).b, { ok: true, linked: true });
  assert.equal((await linkAs(g.idToken, 201)).s, 200, '다시 눌러도 그대로');
  const k = await login(201); assert.equal(k.b.isNew, false); assert.equal(claims(k.b.token).uid, uid);
  const back = await idp('signInWithCustomToken', { token: k.b.token });
  assert.equal((await linkAs(back.idToken, 202)).s, 200, '카카오로 들어온 구글 계정도 구글이 붙어 있음');
  const u = await getAuth().getUser(uid); assert.equal(u.email, 'g1@example.com'); assert.equal(u.providerData[0].providerId, 'google.com');
});
test('다른 계정에 묶인 카카오: 비었으면 옮기고, 기록이 있으면 409', async () => {
  const g = await google('g2'), db = getFirestore();
  const use = async (id) => (await idp('signInWithCustomToken', { token: (await login(id)).b.token })) && (await db.doc('authLinks/kakao_' + id).get()).data().uid;
  const a = await use(301); await db.doc('users/' + a + '/settings/config').set({ name: '행복버거' }); await db.doc('users/' + a + '/membership/main').set({ freeUntil: 1 });
  assert.equal((await linkAs(g.idToken, 301)).s, 200); assert.equal((await db.doc('authLinks/kakao_301').get()).data().uid, g.localId);
  const b = await use(302); await db.doc('users/' + b + '/ledger/1').set({ amount: 1 });
  const c = await use(303); await db.doc('users/' + c + '/membership/main').set({ lifetime: true });
  for (const [id, uid] of [[302, b], [303, c]]) { const r = await linkAs(g.idToken, id); assert.deepEqual([r.s, r.b.error], [409, 'already-linked']); assert.equal((await db.doc('authLinks/kakao_' + id).get()).data().uid, uid); }
});
