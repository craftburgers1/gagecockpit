// v62.33~v62.37 (v62.37 📒 용돈기입장 모드 무료 예외 포함) 초대코드·이용권 배지·결제 버튼 노출·계급·게이트·원탭 초대 링크 계산 확인(무의존). 실행: 저장소 폴더에서 node tools/invite-check.js — 실패가 하나라도 있으면 exit 1
// 사장님 코드 · 평생코드 확인은 원문을 저장소에 두지 않으므로 선택: MASTER=코드원문 FAMILY=코드원문 node tools/invite-check.js
const I = require('../soloInvite.js');
const DAY = 864e5, NOW = Date.parse('2026-12-17T03:00:00Z'); // 한국 2026-12-17 12:00
let fail = 0;
const ok = (name, pass, info) => { if (!pass) fail++; console.log((pass ? 'PASS ' : 'FAIL ') + name + (pass ? '' : '  — ' + JSON.stringify(info))); };

(async () => {
  ok('잠금 스위치 기본 꺼짐', I.PAYWALL_ENABLED === false);
  ok('스위치 꺼짐이면 무료 기간 없어도 게이트 없음', I.gateNeeded({}, NOW) === false && I.gateNeeded(null, NOW) === false);

  // 계급
  const r = n => I.rankOf(n);
  ok('0명 훈련병 · 이병까지 1명', r(0).name === '훈련병' && r(0).next === '이병' && r(0).left === 1);
  ok('4명 상병 · 병장까지 1명 · 50%', r(4).name === '상병' && r(4).left === 1 && r(4).pct === 50, r(4));
  ok('50명 준장 ⭐', r(50).name === '준장' && r(50).stars === '⭐');
  ok('100명 대장 ⭐⭐⭐⭐', r(100).name === '대장' && r(100).stars === '⭐⭐⭐⭐');
  ok('150명 대통령 🏆 · 다음 없음', r(150).name === '대통령' && r(150).stars === '🏆' && !r(150).next && r(150).pct === 100);
  ok('9,900원 paidRank → 0명이어도 대통령 표시', I.rankOf(0, '대통령').name === '대통령');
  ok('계급 경계 19개 순서', I.RANKS.length === 19 && I.RANKS.every((x, i) => !i || x[1] > I.RANKS[i - 1][1]));

  // 인스타 무료 코드: 14일 + 근태앱 평생(staffLifetime)
  let a = I.applyCode({}, ' cockpit 2612 ', NOW, false, 'KOK-AAAA');
  ok('COCKPIT2612 → 14일 · staffLifetime · usedCodes', a.ok && a.patch.freeUntil === NOW + 14 * DAY && a.patch.staffLifetime === true && a.patch.usedCodes[0] === 'COCKPIT2612' && !('staffUnlimited' in a.patch), a);
  ok('14일 = 2026년 12월 31일까지 문구', /2026년 12월 31일까지/.test(a.msg), a.msg);
  a = I.applyCode({ freeUntil: NOW + 10 * DAY }, 'COCKPIT2612', NOW, false);
  ok('남은 기간 위에 14일 더함', a.patch.freeUntil === NOW + 24 * DAY);
  a = I.applyCode({ usedCodes: ['COCKPIT2612'] }, 'COCKPIT2612', NOW, false);
  ok('같은 코드 두 번 → 실패', !a.ok && !a.patch);
  a = I.applyCode({}, 'COCKPIT2612', Date.parse('2027-01-02T00:00:00Z'), false);
  ok('다른 달에 → 실패', !a.ok);
  a = I.applyCode({}, 'NOPE', NOW, false);
  ok('모르는 코드 → 실패(부드러운 문구)', !a.ok && /확인/.test(a.msg));

  // v64.40 상시 무료코드 COCKPIT2027
  const F = 'COCKPIT2027';
  a = I.applyCode({}, ' cockpit 2027 ', NOW, false, 'KOK-AAAA');
  ok('COCKPIT2027 대소문자·띄어쓰기 무관 → 14일 · staffLifetime · usedCodes', a.ok && a.patch.freeUntil === NOW + 14 * DAY && a.patch.staffLifetime === true && a.patch.usedCodes.join() === F, a);
  const first = I.welcomePatch({}, NOW);
  a = I.applyCode(first, F, NOW, false);
  ok('첫 로그인 7일 위에 +14일 = 21일', a.patch.freeUntil === NOW + 21 * DAY, a);
  ok('1계정 1회 — 두 번째는 실패 · had', (x => !x.ok && x.had && !x.patch)(I.applyCode(Object.assign({}, first, a.patch), F, NOW, false)));
  ok('날짜 문구에 앞 0 없음(2027년 1월 4일)', I.fmtDate(Date.parse('2027-01-04T03:00:00Z')) === '2027년 1월 4일');
  ok('기간 제한 없음(2026 · 2027 · 2030)', ['2026-01-05', '2027-06-01', '2030-12-31'].every(d => I.applyCode({}, F, Date.parse(d + 'T00:00:00Z'), false).ok));
  ok('지난 무료 기간이면 오늘부터 14일', I.applyCode({ freeUntil: NOW - 30 * DAY }, F, NOW, false).patch.freeUntil === NOW + 14 * DAY);
  // v64.41 🔒 연속 오입력 차단
  const bad = I.applyCode({}, 'NOPE1', NOW, false), MIN = 6e4, hit = (g, n, t) => { for (let i = 0; i < n; i++) g = I.guardNext(g, bad, t); return g; };
  let g = hit(null, 4, NOW);
  ok('4회 실패까지는 안 잠김 · 1번 남음 알림', I.guardLeft(g, NOW) === 0 && g.fails === 4 && I.warnText(g) === ' · 1번 더 틀리면 10분 동안 잠겨요', g);
  ok('2회 실패에는 알림 없음 · 3회부터 알림', I.warnText(hit(null, 2, NOW)) === '' && /2번 더/.test(I.warnText(hit(null, 3, NOW))));
  g = hit(g, 1, NOW);
  ok('5회째 실패 → 10분 잠금 · 안내', I.guardLeft(g, NOW) === 10 * MIN && I.lockText(I.guardLeft(g, NOW)) === '입력이 너무 많아요. 10분 뒤에 다시 시도해 주세요 🐾', g);
  ok('잠금 중 = 남은 시간 있음 · 10분 지나면 0', I.guardLeft(g, NOW + 10 * MIN - 1) === 1 && I.guardLeft(g, NOW + 10 * MIN) === 0 && I.lockText(0) === '');
  let t = NOW; g = null; const mins = [0, 1, 2, 3, 4, 5].map(() => { g = hit(g, 5, t); const l = I.guardLeft(g, t); t += l; return l / MIN; });
  ok('반복하면 10 → 20 → 40 → 60분(최대 60)', mins.join() === '10,20,40,60,60,60', mins);
  g = hit(null, 4, NOW);
  ok('맞는 코드(무료 · 평생 · 사장님) → 처음으로', [I.applyCode({}, F, NOW, false), I.applyCode({}, 'x', NOW, false, '', true), I.applyCode({}, 'x', NOW, true)].every(r => r.ok && I.guardNext(g, r, NOW) === null));
  ok('빈 칸 · 이미 받은 코드 · 내 초대 코드 → 그대로', [I.applyCode({}, '  ', NOW, false), I.applyCode({ usedCodes: [F] }, F, NOW, false), I.applyCode({}, 'KOK-ZZZZ', NOW, false, 'KOK-ZZZZ')].every(r => !r.ok && I.guardNext(g, r, NOW).fails === 4));
  ok('확인 전 친구 코드는 횟수를 되돌리지 않음', I.guardNext(g, I.applyCode({}, 'KOK-ABCD', NOW, false, ''), NOW).fails === 4);
  ok('지난달 코드도 실패로 셈', I.guardNext(null, I.applyCode({}, 'COCKPIT2612', Date.parse('2027-01-02T00:00:00Z'), false), NOW).fails === 1);
  ok('기록이 깨졌거나 시계가 바뀌면 잠그지 않음', I.guardLeft(null, NOW) === 0 && I.guardLeft({ until: 'x' }, NOW) === 0 && I.guardLeft({ until: NOW + 400 * DAY }, NOW) === 0);

  // ?code= · ?promo=
  ok('?code= · ?promo= 파싱(대문자 · 공백 제거 · code 먼저)', I.urlCode('?code=cockpit%202027') === F && I.urlCode('?promo=COCKPIT2027&x=1') === F && I.urlCode('?code=COCKPIT2027&promo=OTHER1') === F);
  ok('모양이 아니면 무시', ['', '?code=', '?code=ab', '?code=%3Cimg%20src%3Dx%3E', '?ref=KOK-ABCD'].every(q => I.urlCode(q) === ''));

  // 평생코드: 해시 비교 · 가게콕핏만 평생
  a = I.applyCode({ freeUntil: NOW + DAY, usedCodes: [F] }, 'x', NOW, false, '', true);
  ok('평생코드 → lifetimeFree · usedCodes 만(근태앱 · 계급 · 사장님 권한 없음)', a.ok && a.patch.lifetimeFree === true && Object.keys(a.patch).sort().join() === 'lifetimeFree,usedCodes' && a.patch.usedCodes.join() === F + ',FAMILY', a);
  ok('평생코드 1계정 1회', (x => x.ok && x.had && !x.patch)(I.applyCode(a.patch, 'x', NOW, false, '', true)));
  ok('평생코드면 잠금 켜도 통과', I.gateNeeded(a.patch, NOW, false, true) === false);
  ok('평생 해시는 64자리 · 사장님 해시 · 무료코드 해시와 다름', /^[0-9a-f]{64}$/.test(I.FAMILY_HASH) && I.FAMILY_HASH !== I.MASTER_HASH && (await I.sha256(F)) !== I.FAMILY_HASH);
  if (process.env.FAMILY) {
    ok('FAMILY 원문 → 해시 일치(대소문자 · 띄어쓰기 무관)', (await I.sha256(I.norm(' ' + process.env.FAMILY.toLowerCase() + ' '))) === I.FAMILY_HASH);
    const { execFileSync } = require('child_process'), root = __dirname + '/..', raw = I.norm(process.env.FAMILY);
    const hit = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\n').filter(f => f && require('fs').existsSync(root + '/' + f) && require('fs').readFileSync(root + '/' + f).toString('latin1').toUpperCase().includes(raw));
    ok('FAMILY 원문이 저장소 파일에 없음', !hit.length, hit);
  }

  // 사장님 코드: 해시 비교 · 가게콕핏 평생 + 근태앱 평생
  if (process.env.MASTER) ok('MASTER 원문이 소스에 없음', !require('fs').readFileSync(__dirname + '/../soloInvite.js', 'utf8').includes(process.env.MASTER));
  ok('틀린 코드 해시 ≠ 사장님 해시', (await I.sha256(I.norm('COCKPIT2612'))) !== I.MASTER_HASH);
  if (process.env.MASTER) ok('MASTER 원문 → 해시 일치', (await I.sha256(I.norm(process.env.MASTER))) === I.MASTER_HASH);
  a = I.applyCode({}, 'x', NOW, true);
  ok('사장님 코드 → isMaster · lifetimeFree · staffLifetime', a.ok && a.patch.isMaster && a.patch.lifetimeFree && a.patch.staffLifetime);
  ok('사장님이면 스위치 켜도 통과', I.isFree({ isMaster: true }, NOW));

  // 9,900원 = 가게콕핏만. 근태앱 이용권은 별도 상품
  const L = I.LIFETIME_PATCH;
  ok('9,900원 패치 = lifetimeFree·lifetime·paidRank 대통령', L.lifetimeFree && L.lifetime && L.paidRank === '대통령');
  ok('9,900원 패치에 근태앱 권한 없음', !('staffLifetime' in L) && !('staffUnlimited' in L));
  ok('lifetime 이면 통과', I.isFree({ lifetime: true }, NOW));

  // 친구 코드
  a = I.applyCode({}, 'kok-abcd', NOW, false, 'KOK-ZZZZ');
  ok('친구 코드 입력 → ref 기억', a.ok && a.ref === 'KOK-ABCD' && !a.patch);
  ok('내 코드는 못 넣음', !I.applyCode({}, 'KOK-ZZZZ', NOW, false, 'KOK-ZZZZ').ok);
  ok('v62.34 초대받은 쪽: 링크만으로(무료 코드 없이) 보냄', I.canSendRef({}, 'KOK-ABCD', 'KOK-ZZZZ'));
  ok('초대받은 쪽: 무료 코드 뒤에도 보냄', I.canSendRef({ usedCodes: ['COCKPIT2612'] }, 'KOK-ABCD', 'KOK-ZZZZ'));
  ok('초대받은 쪽: 사장님 코드 뒤에도 보냄', I.canSendRef({ isMaster: true }, 'KOK-ABCD', ''));
  ok('초대받은 쪽: 두 번 안 보냄(refSent)', !I.canSendRef({ refSent: true }, 'KOK-ABCD', '') && !I.canSendRef({ usedCodes: ['X'], refSent: true }, 'KOK-ABCD', ''));
  ok('초대받은 쪽: 내 코드 안 보냄', !I.canSendRef({}, 'KOK-ZZZZ', 'KOK-ZZZZ'));
  ok('초대받은 쪽: 멤버십 못 읽었으면·코드 모양 틀리면 안 보냄', !I.canSendRef(null, 'KOK-ABCD', '') && !I.canSendRef({}, 'COCKPIT2612', '') && !I.canSendRef({}, '', ''));
  ok('친구 코드 문구에 「인스타 무료 코드」 조건 없음', !/인스타/.test(I.applyCode({}, 'KOK-ABCD', NOW, false, '').msg));
  ok('이미 받은 사람이 친구 코드 또 넣으면 실패', !I.applyCode({ refSent: true }, 'KOK-ABCD', NOW, false, '').ok);

  // v62.34 원탭 초대 링크·문구
  const u = I.inviteUrl('KOK-ABCD');
  ok('초대 링크 = app.html?ref=코드&start=1 (새 주소)', u === 'https://gagecockpit.com/app.html?ref=KOK-ABCD&start=1', u);
  ok('공유 문구 그대로', I.SHARE_TEXT === '사장님, 제가 쓰는 가게콕핏 초대할게요! 이 링크로 들어와서 시작하면 우리 둘 다 7일 무료로 연장돼요. (설치 없이 안드로이드·아이폰 어디서나 바로 열려요)');
  ok('Play 상품 ID', I.SKU === 'cockpit_lifetime_9900');
  // 2d.html 맨 위 스크립트: ?ref= 는 저장하고, &start=1 이 있으면 앱에 머문다(없으면 예전처럼 소개로 — 옛 ?ref= 링크도 코드는 남음)
  const head = /<script>(\/\* v62\.14[\s\S]*?)<\/script>/.exec(require('fs').readFileSync(__dirname + '/../2d.html', 'utf8'));
  const run = search => { const mk = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, key: i => Object.keys(m)[i] || null, get length() { return Object.keys(m).length; }, m }; };
    const env = { ls: mk(), ss: mk(), to: '' }; const loc = { search, hash: '', origin: 'https://x', pathname: '/2d.html', replace: t => { env.to = t; } };
    require('vm').runInNewContext(head[1], { URLSearchParams, location: loc, document: { referrer: '' }, sessionStorage: env.ss, localStorage: env.ls }); return env; };
  let e = run('?ref=kok-abcd&start=1');
  ok('?ref=…&start=1 → 코드 저장 · 앱에 머묾', head && e.ls.m.soloPendingRef === 'KOK-ABCD' && !e.to, e);
  e = run('?ref=KOK-ABCD');
  ok('옛 ?ref= 링크 → 코드 저장 · 소개로', e.ls.m.soloPendingRef === 'KOK-ABCD' && e.to === 'index.html', e);
  e = run('?ref=NOPE&start=1');
  ok('모양 틀린 ref 는 저장 안 함', !('soloPendingRef' in e.ls.m));
  e = run('?code=cockpit%202027');
  ok('2D: ?code= → 저장 먼저 · 소개로', e.ls.m.soloPendingCode === F && e.to === 'index.html', e);
  e = run('?promo=COCKPIT2027&ref=KOK-ABCD&start=1');
  ok('2D: ?promo= 와 ?ref= 둘 다 저장', e.ls.m.soloPendingCode === F && e.ls.m.soloPendingRef === 'KOK-ABCD' && !e.to, e);
  const j = I.joinPatch({ freeUntil: NOW + 14 * DAY }, 'KOK-ABCD', NOW);
  ok('초대받은 쪽 +7일', j.refSent && j.freeUntil === NOW + 21 * DAY);

  // 초대한 쪽
  const me = { inviteCode: 'KOK-ZZZZ', inviteCount: 0, creditedRefs: [] };
  const refs = [{ refCode: 'KOK-ZZZZ', newUid: 'b' }, { refCode: 'KOK-ZZZZ', newUid: 'b' }, { refCode: 'KOK-ZZZZ', newUid: 'me' }, { refCode: 'KOK-OTHER', newUid: 'c' }, { refCode: 'KOK-ZZZZ', newUid: 'd' }];
  let p = I.creditPatch(me, refs, 'me', NOW);
  ok('초대한 쪽: 중복·자기 자신·다른 코드 제외 → 2명 · +14일', p.inviteCount === 2 && p.freeUntil === NOW + 14 * DAY && p.creditedRefs.join() === 'b,d', p);
  ok('이미 센 사람만 있으면 변화 없음', I.creditPatch(Object.assign({}, me, p), refs, 'me', NOW) === null);
  p = I.creditPatch({ inviteCode: 'K', inviteCount: 149, creditedRefs: [] }, [{ refCode: 'K', newUid: 'z' }], 'me', NOW);
  ok('150명 → 대통령 · 평생 무료 1번', p.inviteCount === 150 && p.lifetimeFree && p.presidentGranted);
  p = I.creditPatch({ inviteCode: 'K', inviteCount: 150, creditedRefs: [], presidentGranted: true }, [{ refCode: 'K', newUid: 'y' }], 'me', NOW);
  ok('대통령 혜택은 다시 주지 않음', !('presidentGranted' in p));

  // 내 코드 모양
  const h = await I.sha256('some-uid');
  ok('UID 코드 4·5·6자리 · 헷갈리는 글자 없음', /^KOK-[A-HJ-NP-Z2-9]{4}$/.test(I.codeFromHex(h, 4)) && I.codeFromHex(h, 6).length === 10 && I.codeFromHex(h, 6).startsWith(I.codeFromHex(h, 4)));

  // v62.35 머리글 이용권 배지(한국 시간 날짜 기준). NOW = 한국 2026-12-17 12:00
  const pb = (m, now) => I.planBadge(m, now || NOW), KST = s => Date.parse(s + '+09:00');
  ok('배지: 로그인 전·체험판(m 없음) → 숨김', pb(null).kind === 'none' && pb(undefined).kind === 'none' && pb(null).text === '');
  ok('배지: 평생(lifetimeFree·isMaster·lifetime) → 👑 평생 무료', ['lifetimeFree', 'isMaster', 'lifetime'].every(k => { const r = pb({ [k]: true, freeUntil: NOW - DAY }); return r.kind === 'lifetime' && r.text === '👑 평생 무료'; }));
  let b = pb({ freeUntil: KST('2026-12-31T12:00:00') });
  ok('배지: 12월 31일까지 → 14일 남음(카드 날짜와 같은 날 수)', b.kind === 'days' && b.text === '14일 남음', b);
  ok('배지: 같은 날 밤 늦게 끝나도 날짜 차이로 셈', pb({ freeUntil: KST('2026-12-31T23:59:00') }).text === '14일 남음' && pb({ freeUntil: KST('2026-12-23T00:30:00') }).text === '6일 남음');
  ok('배지: 오늘 안에 끝남 → 오늘 만료', pb({ freeUntil: KST('2026-12-17T23:00:00') }).kind === 'today' && pb({ freeUntil: NOW + 1000 }).text === '오늘 만료');
  ok('배지: 24시간 미만(내일 아침) → 오늘 만료', pb({ freeUntil: KST('2026-12-18T09:00:00') }).kind === 'today');
  ok('배지: 24시간 넘게 남고 내일 → 1일 남음', pb({ freeUntil: KST('2026-12-18T13:00:00') }).text === '1일 남음');
  ok('배지: 자정 넘긴 한국 날짜(UTC로는 전날)', pb({ freeUntil: KST('2026-12-20T00:10:00') }, KST('2026-12-17T23:50:00')).text === '3일 남음');
  b = pb({ freeUntil: NOW - 1 });
  ok('배지: 지난 무료 기간 → 만료 · 연장', b.kind === 'expired' && b.text === '만료 · 연장', b);
  ok('배지: 무료 기간 없음({}) → 만료 · 연장', pb({}).kind === 'expired' && pb({ freeUntil: NOW }).kind === 'expired');
  ok('배지: 만료 여부는 isFree 와 같음', [{}, { freeUntil: NOW + 1 }, { freeUntil: NOW - 1 }, { lifetime: true }].every(m => (pb(m).kind === 'expired') === !I.isFree(m, NOW)));
  // v62.35 9,900원 버튼 노출
  ok('결제 버튼: 잠금 OFF·TEST OFF·Play 미지원 → 숨김', I.buyVisible(false, false, false) === false);
  ok('결제 버튼: Play 결제 되는 앱 → 보임', I.buyVisible(false, false, true) === true);
  ok('결제 버튼: ?testgate=1 → 보임', I.buyVisible(false, true, false) === true);
  ok('결제 버튼: 잠금 ON → 보임', I.buyVisible(true, false, false) === true);
  ok('잠금 스위치는 여전히 꺼짐', I.PAYWALL_ENABLED === false);
  // v62.36 🎁 첫 로그인 7일
  const w = I.welcomePatch({}, NOW);
  ok('첫 로그인: 기록 없음 → 7일 지급 · 배지 7일 남음', !!w && w.freeUntil === NOW + 7 * DAY && w.welcomeAt === NOW && pb(w).text === '7일 남음', w);
  ok('첫 로그인: inviteCode 만 있는 기록도 지급', !!I.welcomePatch({ inviteCode: 'KOK-ABCD' }, NOW));
  ok('첫 로그인: 기존 freeUntil(지난 것 포함) → 그대로', I.welcomePatch({ freeUntil: NOW + 3 * DAY }, NOW) === null && I.welcomePatch({ freeUntil: NOW - 30 * DAY }, NOW) === null);
  ok('첫 로그인: lifetime·lifetimeFree·isMaster → 그대로', ['lifetime', 'lifetimeFree', 'isMaster'].every(k => I.welcomePatch({ [k]: true }, NOW) === null));
  const w2 = I.welcomePatch(Object.assign({}, w), NOW + 3600e3);
  ok('첫 로그인: 같은 날 두 번 실행해도 연장 안 됨', w2 === null, w2);
  ok('첫 로그인: 읽기 실패·비로그인(m 없음) → 지급 안 함', I.welcomePatch(null, NOW) === null && I.welcomePatch(undefined, NOW) === null);

  // v62.37 📒 용돈기입장(pocket) 모드 = 무료(잠금·14일·기간 배지 제외)
  ok('잠금: 기존 호출 그대로 통과', I.gateNeeded({}, NOW) === false);
  ok('잠금: 용돈기입장이면 스위치 켜도 통과', I.gateNeeded({}, NOW, true, true) === false);
  ok('잠금: PRO 는 스위치 켜면 잠금', I.gateNeeded({}, NOW, false, true) === true);
  ok('잠금: PRO 라도 무료 기간 남으면 통과', I.gateNeeded({ freeUntil: NOW + DAY }, NOW, false, true) === false);
  ok('배지: 용돈기입장 로그인 → 무료(기간·평생 무관)', [{}, { freeUntil: NOW - DAY }, { freeUntil: NOW + 14 * DAY }, { lifetime: true }].every(m => { const r = I.planBadge(m, NOW, true); return r.kind === 'free' && r.text === '무료'; }));
  ok('배지: 용돈기입장 비로그인(m 없음) → 숨김', I.planBadge(null, NOW, true).kind === 'none');
  ok('배지: pocket=false → 기존 결과 그대로', I.planBadge({ freeUntil: KST('2026-12-31T12:00:00') }, NOW, false).text === '14일 남음' && I.planBadge({}, NOW, false).kind === 'expired' && I.planBadge({ lifetime: true }, NOW, false).kind === 'lifetime');
  ok('첫 로그인: 용돈기입장 → 7일 지급 안 함', I.welcomePatch({}, NOW, true) === null && I.welcomePatch({ inviteCode: 'KOK-ABCD' }, NOW, true) === null);
  const wp = I.welcomePatch({ inviteCode: 'KOK-ABCD' }, NOW, false);
  ok('첫 로그인: 나중에 PRO 로 → 7일 지급', !!wp && wp.freeUntil === NOW + 7 * DAY && wp.welcomeAt === NOW, wp);
  const fs = require('fs'), src = f => fs.readFileSync(__dirname + '/../' + f, 'utf8');
  const d2 = src('2d.html'), d3 = src('3d.html'), at2 = (/soloInvite\.attach\(\{[\s\S]*?\}\);/.exec(d2) || [''])[0], at3 = (/soloInvite\.attach\(\{[\s\S]*?\}\);/.exec(d3) || [''])[0];
  ok('2D attach 에 pocket 어댑터(v24IsPocket)', /pocket:/.test(at2) && /v24IsPocket/.test(at2));
  ok('3D attach 에 pocket 어댑터', /pocket:/.test(at3));
  ok('2D 무료 배지 CSS', d2.includes('#v48Plan[data-kind="free"]'));
  ok('버전 세 곳 v64.53', d2.includes("window.APP_VERSION = 'v64.53'") && d3.includes("const APP_VERSION = 'v64.53'") && src('sw.js').includes("const VERSION = 'v64.53'"));
  // v64.45 「평생 이용」 = 서비스 운영 기간 중: 결제 고지 · 약관 · 랜딩 · 내 계급에 단서가 있고, 영/일 사전에도 같은 문장이 있어야 한다
  { const TERM = /서비스가 정상적으로 운영되는 기간 동안 추가 기간 제한 없이 이용하는 것/, lt = (/const LIFETIME_TERMS = '([^']+)'/.exec(src('soloInvite.js')) || [])[1] || '', lg = src('soloLegal.js'), ix = src('index.html');
    const def = (/'("평생 이용"은 [^']+)'/.exec(lg) || [])[1] || '', frees = [...ix.matchAll(/class="free reveal"><i[^>]*><\/i>([^<]+)/g)].map(m => m[1]), free = frees.find(s => /처음 7일 무료/.test(s)) || '', faq = (/id="fa1"><div><p>([^<]+)/.exec(ix) || [])[1] || '';
    ok('결제 고지 · 약관 제12조: 평생 이용의 뜻 + 종료·중단 시 사전 공지·제3조·제13조·관련 법령', [lt, def].every(s => TERM.test(s) && /서비스 종료·운영 중단 시/.test(s) && /사전 공지/.test(s) && /제3조/.test(s) && /제13조/.test(s) && /관련 법령/.test(s)), [lt, def]);
    ok('랜딩 안내 · FAQ · 내 계급: 서비스가 운영되는 동안', [free, faq].every(s => /서비스가 운영되는 동안 기간 제한 없이/.test(s) && /관련 법령에 따라/.test(s) && !/평생/.test(s)) && src('js/rank.js').includes('서비스가 운영되는 동안 기간 제한 없이 이용할 수 있어요'), [free, faq]);
    ok('랜딩 p.free 두 문단: 꾸미기 = 스티커 안내 · 3D 일터 = 이용료 안내 · 「평생 쓰실」 0건', frees.length === 2 && /^테마·글꼴·기본 스티커/.test(frees[0]) && frees[1] === free && !/평생 쓰/.test(ix), frees);
    const key = s => { let i = 0; return s.replace(/\d+(?:[,.]\d+)*/g, () => '{' + i++ + '}'); }; // soloI18n.t() 와 같은 방식
    ok('위 문장의 영/일 번역 있음', ['en', 'ja'].every(l => [lt, def, free, faq].every(s => s && src('soloI18n.' + l + '.js').includes(JSON.stringify(key(s)) + ': ')))); }
  // v64.42 코드 칸 하나 · 접힘 없음 · 예시 없음
  const si = src('soloInvite.js'), rk = src('js/rank.js'), one = (s, x) => s.split(x).length === 2;
  ok('코드 칸 하나 — 같은 라벨 · placeholder · 접힘 없음(카드 · 잠금 화면 · 내 계급)', [si, rk].every(s => one(s, '>🎟️ 무료이용 코드 넣기</p>') && one(s, 'placeholder="코드를 입력해 주세요" aria-label="코드 입력"') && one(s, '>등록</button>') && !/<details|<summary/.test(s)));
  ok('화면 파일에 예시 코드 없음', ['index.html', 'app.html', '2d.html', '3d.html', 'js/rank.js', 'js/bridge.js', 'ai-agent.txt', 'ai-agent-pocket.txt'].every(f => !/COCKPIT\d{4}/i.test(src(f))) && !/예: ?COCKPIT/i.test(si));
  // v63 통합판: 안쪽 화면(app.html · js/bridge.js)도 같은 모듈을 붙인다 — 용돈기입장 무료 어댑터 · 로그인 · Firestore 함수
  const br = src('js/bridge.js'), ap = src('app.html');
  ok('app.html 이 soloInvite.js 를 bridge.js 보다 먼저 읽음', ap.indexOf('soloInvite.js') > 0 && ap.indexOf('soloInvite.js') < ap.indexOf('js/bridge.js'));
  ok('bridge attach: user·demo·pocket·login·fb(runTransaction 포함)', /soloInvite\.attach\(\{[\s\S]*user:[\s\S]*demo:[\s\S]*pocket: pocketMode[\s\S]*login:[\s\S]*fb \}\)/.test(br) && /runTransaction: F\.runTransaction/.test(br));
  ok('bridge 용돈기입장 = ?mode=pocket 또는 업종 pocket (보기 모양은 제외)', /gcc\.mode'\) === 'pocket'/.test(br) && /industryKey === 'pocket'/.test(br));

  console.log(fail ? fail + '개 실패' : '모두 통과'); process.exit(fail ? 1 : 0);
})();
