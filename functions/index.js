/* 간편 로그인(SNS) 서버 — 지금은 카카오만. 같은 소스를 두 Firebase 프로젝트에 배포한다(.firebaserc: gage · staff).
   화면이 보낸 카카오 인가 코드를 회원번호로 바꾸고, authLinks/{provider}_{회원번호} 연결표의 uid 로 Firebase 커스텀 토큰을 만든다.
   - authLinks 는 Firestore 규칙에 열지 않는다(서버만 읽고 씀).
   - 카카오 이메일은 받지도 넣지도 않는다: 게시판 운영자 판정이 이메일만 보기 때문.
   - 코드 · 토큰 · 닉네임 · 시크릿은 로그에 남기지 않는다.
   프로젝트마다 다른 값은 .env.<projectId>(비밀 아님), 시크릿은 Secret Manager 의 KAKAO_CLIENT_SECRET. */
'use strict';
const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const logger = require('firebase-functions/logger');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

initializeApp();
const KAKAO_CLIENT_SECRET = defineSecret('KAKAO_CLIENT_SECRET');

class Fail extends Error { constructor(status, error, reason) { super(error); this.status = status; this.error = error; this.reason = reason; } }

async function call(url, opt) {
  let res, body;
  try { res = await fetch(url, { ...opt, signal: AbortSignal.timeout(5000) }); body = await res.json(); }
  catch (e) { throw new Fail(502, 'provider-unavailable'); }
  return { status: res.status, ok: res.ok, body: body || {} };
}

// 제공자마다: 인가 코드 → { id: 변하지 않는 회원번호, nickname }. 네이버는 여기에 한 칸 더하면 된다
const PROVIDERS = {
  async kakao(code, redirectUri) {
    const t = await call('https://kauth.kakao.com/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
      body: new URLSearchParams({ grant_type: 'authorization_code', client_id: process.env.KAKAO_REST_KEY, redirect_uri: redirectUri, code, client_secret: KAKAO_CLIENT_SECRET.value() })
    });
    if (!t.ok || !t.body.access_token) {
      const koe = /^KOE\d+$/.test(t.body.error_code) ? t.body.error_code : undefined;
      if (t.status >= 500) throw new Fail(502, 'provider-unavailable', koe);
      if (t.status === 429 || koe === 'KOE237') throw new Fail(429, 'too-many-requests', koe);
      if (t.body.error === 'invalid_grant') throw new Fail(400, 'invalid-code', koe); // 만료 · 재사용 · 가짜 코드(KOE320), 주소 불일치(KOE303)
      throw new Fail(500, 'provider-config', koe); // 키 · 시크릿 · Redirect URI 설정(KOE010 · KOE101 · KOE006 등)
    }
    const me = await call('https://kapi.kakao.com/v2/user/me', { headers: { Authorization: 'Bearer ' + t.body.access_token } });
    if (!me.ok || !/^\d+$/.test(String(me.body.id))) throw new Fail(502, 'provider-unavailable');
    const p = (me.body.kakao_account || {}).profile || {};
    return { id: String(me.body.id), nickname: String(p.nickname || '').trim().slice(0, 30) };
  }
};

const linkRef = (provider, pid) => getFirestore().doc('authLinks/' + provider + '_' + pid);

// 처음이면 무작위 uid 를 잡고, 아니면 묶어 둔 uid. 동시에 두 번 눌러도 트랜잭션이라 uid 는 하나
function uidFor(provider, pid) {
  const db = getFirestore(), ref = linkRef(provider, pid);
  return db.runTransaction(async (tx) => {
    const cur = await tx.get(ref);
    if (cur.exists) return cur.data().uid;
    const uid = db.collection('authLinks').doc().id; // 20자 영문·숫자 (근태앱 매장 코드 규칙 20~128자)
    tx.create(ref, { uid, provider, createdAt: FieldValue.serverTimestamp() });
    return uid;
  });
}

async function userExists(uid) {
  try { await getAuth().getUser(uid); return true; }
  catch (e) { if (e.code === 'auth/user-not-found') return false; throw e; }
}

// 다른 계정에 묶인 카카오를 옮겨도 잃을 것이 없는지: 설정 · 가입 선물 말고 아무 기록도 없을 때만
async function isEmptyAccount(uid) {
  const doc = getFirestore().doc('users/' + uid);
  if ((await doc.get()).exists) return false; // 스티커 팩 등
  const cols = (await doc.listCollections()).map((c) => c.id);
  if (cols.some((id) => id !== 'settings' && id !== 'membership')) return false;
  const m = (await doc.collection('membership').doc('main').get()).data() || {};
  return !(m.lifetime || m.lifetimeFree || m.isMaster);
}

async function link(provider, pid, uid) {
  const db = getFirestore(), ref = linkRef(provider, pid);
  const before = await ref.get(), old = before.exists ? before.data().uid : null;
  if (old && old !== uid && await userExists(old) && !(await isEmptyAccount(old))) throw new Fail(409, 'already-linked');
  await db.runTransaction(async (tx) => {
    const cur = await tx.get(ref), now = cur.exists ? cur.data().uid : null;
    if (now === uid) return;
    if (now !== old) throw new Fail(409, 'already-linked'); // 확인하는 사이 다른 계정에 묶임
    tx.set(ref, { uid, provider, createdAt: FieldValue.serverTimestamp() });
  });
}

// 구글 계정으로 로그인한 사람만 연결할 수 있다. 근태앱 알바(이메일/비밀번호)가 연결로 owner 클레임을 얻지 못하게
async function googleUser(req) {
  const m = /^Bearer (.+)$/.exec(req.get('Authorization') || '');
  if (!m) throw new Fail(401, 'auth-required');
  let t; try { t = await getAuth().verifyIdToken(m[1]); } catch (e) { throw new Fail(401, 'auth-required'); }
  if (!((t.firebase && t.firebase.identities) || {})['google.com']) throw new Fail(403, 'link-not-allowed');
  return t.uid;
}

async function handle(req) {
  const b = req.body && typeof req.body === 'object' ? req.body : {};
  const own = (o, k) => (typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null);
  const exchange = own(PROVIDERS, b.provider), redirectUri = own(JSON.parse(process.env.SNS_REDIRECTS), b.redirectKey);
  if (!exchange) throw new Fail(400, 'bad-request', 'provider');
  if (b.intent !== 'login' && b.intent !== 'link') throw new Fail(400, 'bad-request', 'intent');
  if (!redirectUri) throw new Fail(400, 'bad-request', 'redirectKey');
  if (typeof b.code !== 'string' || !b.code || b.code.length > 2048) throw new Fail(400, 'bad-request', 'code');

  const me = b.intent === 'link' ? await googleUser(req) : null; // 코드는 한 번만 쓸 수 있어 로그인 확인을 먼저
  const { id: pid, nickname } = await exchange(b.code, redirectUri);
  if (me) { await link(b.provider, pid, me); return { ok: true, linked: true }; }

  const uid = await uidFor(b.provider, pid);
  const isNew = !(await userExists(uid)); // 한 번도 로그인을 마친 적 없음 → 화면이 「구글로 쓰던 장부가 있나요?」를 먼저 묻는다
  const claims = { sns: b.provider, pid: b.provider + ':' + pid };
  if (process.env.SNS_OWNER_CLAIM === 'true') claims.owner = true;
  return { ok: true, token: await getAuth().createCustomToken(uid, claims), isNew, nickname }; // nickname 은 화면이 본인 내정보에만 쓴다
}

exports.snsAuth = onRequest({
  region: 'asia-northeast3', memory: '256MiB', maxInstances: 3, timeoutSeconds: 15, invoker: 'public', secrets: [KAKAO_CLIENT_SECRET]
}, async (req, res) => {
  const origin = req.get('Origin');
  res.set('Cache-Control', 'no-store').set('Vary', 'Origin');
  if (origin && !(process.env.SNS_ORIGINS || '').split(',').includes(origin)) return void res.status(403).json({ ok: false, error: 'origin-not-allowed' });
  if (origin) res.set('Access-Control-Allow-Origin', origin);
  if (req.method === 'OPTIONS') return void res.set({ 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Max-Age': '3600' }).status(204).end();
  if (req.method !== 'POST') return void res.set('Allow', 'POST').status(405).json({ ok: false, error: 'method-not-allowed' });
  try { res.json(await handle(req)); }
  catch (e) {
    if (!(e instanceof Fail)) { logger.error('snsAuth internal', { code: e.code || e.name, message: e.message }); e = new Fail(500, 'internal'); }
    else if (e.status >= 500) logger.error('snsAuth ' + e.error, { reason: e.reason || null });
    res.status(e.status).json({ ok: false, error: e.error, ...(e.reason && { reason: e.reason }) });
  }
});

// 자동 등록 알림은 가게콕핏에만. 근태앱 프로젝트에는 VAPID_PRIVATE_KEY 가 없어, 불러오기만 해도 배포가 시크릿을 묻는다
if (process.env.GCLOUD_PROJECT === 'alluser-77808') {
  const push = require('./push');
  exports.autoLedgerPush = push.autoLedgerPush;
  exports.testAutoPush = push.testAutoPush;
  exports.registerNativePush = push.registerNativePush;
  exports.unregisterNativePush = push.unregisterNativePush;
}
