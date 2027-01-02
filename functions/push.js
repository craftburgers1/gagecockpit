/* 자동 등록 알림(표준 Web Push · 자체 VAPID) — 피클이 장부에 적으면 폰에 큰 카드 한 장.
   autoLedgerPush: users/{uid}/ledger/{id} 가 새로 생기고 by 가 'pickle' 일 때. 여러 줄이 이어서 들어오면 첫 줄이 담당을 맡고(users/{uid}/pushMeta/auto),
                   새 줄이 QUIET 동안 없을 때까지 기다렸다가 그동안의 줄을 한 장으로 합쳐 보낸다.
   testAutoPush:   로그인한 본인 기기로만 보내는 시험 카드(설정 「시험 알림 보내기」).
   registerNativePush · unregisterNativePush: 안드로이드 앱(android-native/)이 기기 토큰을 맡기고 거두는 곳. 앱에는 Firebase 로그인이 없어, 웹이 로그인한 채 적어 둔 pushLink 번호로 본인인지 본다.
   받는 기기는 users/{uid}/pushSubs/{id} (브라우저, js/push.js 가 저장)와 users/{uid}/nativePush/{id} (안드로이드 앱의 FCM 토큰). 메모 · 구독 주소 · 키 · 토큰은 알림에도 로그에도 남기지 않는다.
   시크릿: VAPID_PRIVATE_KEY (가게콕핏 프로젝트에만 있음 → index.js 가 그 프로젝트에서만 이 파일을 부른다) */
'use strict';
const { createHash } = require('crypto');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const logger = require('firebase-functions/logger');
const { getFirestore, Timestamp, FieldValue } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');
const webpush = require('web-push');

const VAPID_PUBLIC_KEY = 'BPXqgBBrVpPh-qOINtDpJLloeyFpwqIw21gJ3bAFgFhPKfUIhPClM_VTHB-qJldfo13TQrbn2Xgfzu8yJ-51ZdU'; // js/push.js 와 같은 값
const VAPID_PRIVATE_KEY = defineSecret('VAPID_PRIVATE_KEY');
const SITE = 'https://gagecockpit.com/';
const TITLE = '하루를 돌아볼 시간이에요';
const T = { quiet: 8000, max: 45000, lock: 90000, back: 120000 }; // 밀리초: 조용해질 때까지 · 가장 오래 · 담당 만료 · 첫 알림이 되돌아볼 시간

// ── 문구 (순수 함수: tools/push-check.js 가 검사) ──
const won = (n) => Math.round(n).toLocaleString('en-US') + '원';
const dayOf = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10); // 한국 날짜
function dayLabel(date, now) {
  if (date === dayOf(now)) return '오늘';
  if (date === dayOf(now - 864e5)) return '어제';
  const m = /^\d{4}-(\d\d)-(\d\d)$/.exec(date || '');
  return m ? +m[1] + '월 ' + +m[2] + '일' : '';
}
const sum = (rows) => rows.reduce((s, r) => s + (Number(r.amount) || 0), 0);
function bodyOf(rows, now) {
  const sales = rows.filter((r) => r.type === 'sales'), out = rows.filter((r) => r.type !== 'sales');
  const s = sum(sales), o = sum(out);
  const days = [...new Set(sales.map((r) => r.date))];
  const day = days.length === 1 ? dayLabel(days[0], now) : '';
  const sTxt = (day && day + ' ') + '매출 ' + won(s) + (days.length > 1 ? '(' + days.length + '일치)' : '');
  if (s > 0 && o > 0) return sTxt + ' · 지출 ' + won(o) + '이 자동으로 등록되었어요';
  if (s > 0) return sTxt + '이 자동으로 등록되었어요';
  if (o > 0) {
    const cats = new Set(out.map((r) => r.category)), top = out.reduce((a, b) => ((Number(b.amount) || 0) > (Number(a.amount) || 0) ? b : a));
    return '지출 ' + won(o) + '(' + (String(top.category || '').trim().slice(0, 20) || '미분류') + (cats.size > 1 ? ' 외' : '') + ')이 자동으로 등록되었어요';
  }
  return '자동으로 등록된 내역이 있어요'; // 0원 · 환불만 들어온 경우
}
const cardOf = (body) => ({
  title: TITLE, body, image: SITE + 'assets/push-auto-card.jpg', icon: '/icons/icon-192.png', badge: '/icons/favicon-32.png',
  tag: 'auto-ledger', renotify: true, vibrate: [200, 100, 200],
  actions: [{ action: 'open', title: '장부 확인하기' }, { action: 'close', title: '닫기' }], data: { url: SITE }
});

// ── 보내기 ──
// 구독 주소는 사용자가 쓸 수 있는 문서라, 브라우저 회사의 푸시 서버가 아니면 부르지 않는다
const PUSH_HOST = /(^|\.)(googleapis\.com|google\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
function pushable(d) {
  try { const x = new URL(d.endpoint); return x.protocol === 'https:' && PUSH_HOST.test(x.hostname) && !!d.keys.p256dh && !!d.keys.auth; } catch (e) { return false; }
}
async function sendWeb(uid, card) {
  const subs = (await getFirestore().collection('users/' + uid + '/pushSubs').limit(20).get()).docs.filter((d) => pushable(d.data()));
  if (!subs.length) return { subs: 0, sent: 0 };
  webpush.setVapidDetails(SITE, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY.value());
  let sent = 0;
  await Promise.all(subs.map(async (d) => {
    const { endpoint, keys } = d.data();
    try { await webpush.sendNotification({ endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } }, JSON.stringify(card), { TTL: 3600, urgency: 'high', timeout: 10000 }); sent++; }
    catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) await d.ref.delete(); // 앱을 지웠거나 알림을 끈 기기
      else logger.warn('push failed', { status: e.statusCode || e.code || e.name }); // e.message · e.endpoint 에는 구독 주소가 들어 있을 수 있음
    }
  }));
  return { subs: subs.length, sent };
}
// 안드로이드 앱: notification 없이 data 만 보내야 앱이 뒤에 있어도 앱 코드(AutoPushService)가 받아 카드를 띄운다
const DEAD_TOKEN = ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token', 'messaging/invalid-argument'];
async function sendNative(uid, card) {
  const docs = (await getFirestore().collection('users/' + uid + '/nativePush').limit(20).get()).docs.filter((d) => typeof d.data().token === 'string' && d.data().token);
  if (!docs.length) return { subs: 0, sent: 0 };
  let r;
  try { r = await getMessaging().sendEachForMulticast({ tokens: docs.map((d) => d.data().token), data: { title: card.title, body: card.body, kind: 'auto', url: SITE }, android: { priority: 'high', ttl: 3600000 } }); }
  catch (e) { logger.warn('fcm failed', { status: e.code || e.name }); return { subs: docs.length, sent: 0 }; } // 여기서 멈추면 웹 알림 결과까지 잃는다
  await Promise.all(r.responses.map((x, i) => {
    if (x.success) return null;
    const code = (x.error && x.error.code) || '';
    if (DEAD_TOKEN.includes(code)) return docs[i].ref.delete();
    logger.warn('fcm failed', { status: code }); return null;
  }));
  return { subs: docs.length, sent: r.successCount };
}
async function send(uid, card) {
  const [w, n] = await Promise.all([sendWeb(uid, card), sendNative(uid, card)]);
  return { subs: w.subs + n.subs, sent: w.sent + n.sent };
}

// ── 묶기 ──
const ms = (t) => (t instanceof Timestamp ? t.toMillis() : 0);
const later = (a, b) => (b && (!a || a.valueOf() < b.valueOf()) ? b : a);
const metaRef = (uid) => getFirestore().doc('users/' + uid + '/pushMeta/auto');

// 이 줄이 담당이 되면 어디부터 셀지(Timestamp), 이미 보냈거나 다른 줄이 맡고 있으면 null
function claim(uid, at) {
  const ref = metaRef(uid);
  return getFirestore().runTransaction(async (tx) => {
    const m = (await tx.get(ref)).data() || {}, done = m.coveredTo instanceof Timestamp ? m.coveredTo : null;
    if (done && at.valueOf() <= done.valueOf()) return null;
    if (ms(m.busyUntil) > Date.now()) return null;
    const from = later(Timestamp.fromMillis(at.toMillis() - T.back), done);
    tx.set(ref, { busyUntil: Timestamp.fromMillis(Date.now() + T.lock), coveredTo: from });
    return from;
  });
}
async function collect(uid, first, at, from) {
  const db = getFirestore(), ref = metaRef(uid), start = Date.now();
  for (;;) {
    await new Promise((r) => setTimeout(r, T.quiet));
    const rows = await db.runTransaction(async (tx) => {
      await tx.get(ref); // 먼저 잡아 둬야, 담당이 있다고 보고 물러난 줄이 아래 읽기에 빠지지 않는다
      const docs = (await tx.get(db.collection('users/' + uid + '/ledger').where('updatedAt', '>', from))).docs.filter((d) => d.createTime.valueOf() > from.valueOf());
      const last = docs.reduce((t, d) => later(t, d.createTime), at);
      if (Date.now() - last.toMillis() < T.quiet && Date.now() - start < T.max) return null;
      tx.set(ref, { busyUntil: null, coveredTo: last });
      const list = docs.map((d) => ({ data: d.data(), made: d.createTime }));
      if (!first.updatedAt) list.push({ data: first, made: at }); // 다른 도구가 직접 쓴 줄은 updatedAt 이 없어 위에서 안 잡힌다
      return list.filter((x) => isFresh(x.data, x.made.toMillis())).map((x) => x.data);
    });
    if (rows) return rows;
  }
}
// 피클이 지금 적은 줄만. 예전 줄이 다시 올라온 것(이 기기 장부를 계정에 올리기 · 지운 줄 되돌리기)은 createdAt 이 오래됐다
const isFresh = (d, made) => d.by === 'pickle' && !(Number(d.createdAt) > 0 && made - Number(d.createdAt) > 3600e3);

async function onLedger(uid, data, at) {
  if (!isFresh(data, at.toMillis())) return null;
  const has = await Promise.all(['pushSubs', 'nativePush'].map((c) => getFirestore().collection('users/' + uid + '/' + c).limit(1).get()));
  if (has.every((s) => s.empty)) return null; // 알림을 켠 기기가 없음
  const from = await claim(uid, at); if (!from) return null;
  const rows = await collect(uid, data, at, from); if (!rows.length) return null; // 기다리는 사이 지움
  return send(uid, cardOf(bodyOf(rows, Date.now())));
}

exports.autoLedgerPush = onDocumentCreated({
  document: 'users/{uid}/ledger/{docId}', region: 'asia-northeast3', memory: '256MiB', maxInstances: 5, timeoutSeconds: 120, secrets: [VAPID_PRIVATE_KEY]
}, async (event) => {
  const snap = event.data; if (!snap) return;
  await onLedger(event.params.uid, snap.data(), snap.createTime || Timestamp.fromDate(new Date(event.time)));
});

exports.testAutoPush = onCall({ region: 'asia-northeast3', memory: '256MiB', maxInstances: 3, timeoutSeconds: 30, secrets: [VAPID_PRIVATE_KEY] }, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', '로그인하면 알림을 받을 수 있어요');
  const r = await send(req.auth.uid, cardOf(bodyOf([{ type: 'sales', amount: 1234000, date: dayOf(Date.now() - 864e5) }], Date.now())));
  if (!r.subs) throw new HttpsError('failed-precondition', '알림을 켠 기기가 없어요');
  return { sent: r.sent };
});

// ── 안드로이드 앱의 기기 등록 · 해제 ──
const isUid = (v) => typeof v === 'string' && /^[A-Za-z0-9]{10,40}$/.test(v);
const isToken = (v) => typeof v === 'string' && v.length >= 40 && v.length <= 4096;
const nativeRef = (uid, token) => getFirestore().doc('users/' + uid + '/nativePush/' + createHash('sha256').update(token).digest('hex').slice(0, 40));
const endpoint = (work) => onRequest({ region: 'asia-northeast3', memory: '256MiB', maxInstances: 3, timeoutSeconds: 15, invoker: 'public' }, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return void res.status(204).end();
  if (req.method !== 'POST') return void res.set('Allow', 'POST').status(405).json({ ok: false, error: 'method-not-allowed' });
  try { const [status, error] = await work(req.body && typeof req.body === 'object' ? req.body : {}); res.status(status).json(error ? { ok: false, error } : { ok: true }); }
  catch (e) { logger.error('native push internal', { code: e.code || e.name }); res.status(500).json({ ok: false, error: 'internal' }); }
});
exports.registerNativePush = endpoint(async ({ uid, code, token }) => {
  if (!isUid(uid) || !isToken(token) || typeof code !== 'string' || !/^[0-9a-f]{32}$/.test(code)) return [400, 'bad-request'];
  const link = (await getFirestore().doc('users/' + uid + '/pushLink/' + code).get()).data();
  if (!link || ms(link.exp) <= Date.now()) return [403, 'bad-link'];
  const ref = nativeRef(uid, token), now = FieldValue.serverTimestamp();
  await ref.set({ token, platform: 'android', updatedAt: now, ...((await ref.get()).exists ? {} : { createdAt: now }) }, { merge: true });
  return [200];
});
exports.unregisterNativePush = endpoint(async ({ uid, token }) => { // 토큰을 아는 것이 곧 그 기기라는 증거
  if (!isUid(uid) || !isToken(token)) return [400, 'bad-request'];
  await nativeRef(uid, token).delete();
  return [200];
});

exports._test = { T, VAPID_PUBLIC_KEY, TITLE, bodyOf, cardOf, isFresh, pushable, onLedger, send };
