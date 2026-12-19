// v62.27 채널 연결 상태 3색 판정 확인 · v62.32 쿠팡·네이버 = 이메일 연동(🔵 b)(무의존). 실행: 저장소 폴더에서 node tools/channel-check.js — 실패가 하나라도 있으면 exit 1
const { evalChannels, MODE } = require('../soloChannel.js');
const TODAY = '2026-12-16';
const CH = ['toss', 'baemin', 'coupangeats', 'yogiyo', 'ddangyo', 'coupang', 'naver', 'bestco'].map(k => ({ k }));
let fail = 0;
const ok = (name, pass, info) => { if (!pass) fail++; console.log((pass ? 'PASS ' : 'FAIL ') + name + (pass ? '' : '  — ' + JSON.stringify(info))); };
const one = (k, entries, status) => evalChannels({ channels: CH, entries, status: status || {}, today: TODAY }).list.find(x => x.k === k);

let r = one('toss', [{ date: '2026-12-15', type: 'sales', category: '홀 매출', memo: '토스포스 홀 12건' }]);
ok('토스 12-15 장부 → 🟢 연결됨 · 12/15', r.state === 'g' && r.label === '연결됨' && r.sub === '· 12/15', r);
r = one('coupangeats', [{ date: '2026-12-10', type: 'sales', category: '쿠팡이츠 매출' }]);
ok('쿠팡이츠 12-10(월간) → 🟢', r.state === 'g', r);
r = one('coupang', [{ date: '2026-12-15', type: 'sales', category: '쿠팡이츠 매출' }]);
ok('쿠팡이츠 매출이 쿠팡(쇼핑)을 켜지 않음', r.state === 'y', r);
r = one('baemin', [{ date: '2026-10-01', category: '배민 매출' }]);
ok('배민 10-01 → 🟡 확인 불가 · 최근 10/01', r.state === 'y' && r.label === '확인 불가' && r.sub === '· 최근 10/01', r);
r = one('bestco', []);
ok('베스트코 항목 없음 → 🟡 · 기록 없음', r.state === 'y' && r.sub === '· 기록 없음', r);
r = one('bestco', [{ date: '2026-11-20', type: 'expense', category: '원육/정육/패티', memo: '베스트코 전표 3건' }]);
ok('베스트코 지출 memo 11-20 → 🟢', r.state === 'g', r);
r = one('coupang', [{ type: 'expense', scope: 'personal', category: '쿠팡', date: '2026-12-15' }]);
ok('개인 쿠팡 구매 → 🔵 아님(🟡 이메일 내역 없음)', r.state === 'y' && r.label === '이메일 내역 없음' && r.sub === '· 기록 없음', r);
r = one('coupang', [{ type: 'expense', category: '쿠팡', date: '2026-12-15' }]);
ok('가게 쿠팡 구매 12-15 → 🔵 이메일로 가져옴 · 12/15', r.state === 'b' && r.mode === 'email' && r.label === '이메일로 가져옴' && r.sub === '· 12/15', r);
r = one('naver', [{ type: 'expense', category: '네이버', date: '2026-12-13' }]);
ok('네이버(일일) 3일 전 → 🟡 이메일 내역 없음 · 최근 12/13', r.state === 'y' && r.label === '이메일 내역 없음' && r.sub === '· 최근 12/13', r);
const LED = [{ date: '2026-12-15', type: 'sales', category: '홀 매출' }];
r = one('toss', LED, { toss: { last: '2026-12-16', ok: false, memo: '로그인 풀림' } });
ok('toss 실패 12-16 + 장부 12-15 → 🔴 연결 안 됨 + memo', r.state === 'r' && r.label === '연결 안 됨' && r.memo === '로그인 풀림', r);
r = one('toss', LED, { toss: { last: '2026-12-10', ok: false } });
ok('toss 실패 12-10 + 장부 12-15 → 🔴 아님', r.state === 'g', r);
r = one('yogiyo', [], { yogiyo: { last: '2026-12-01', ok: true } });
ok('기록만 있음(월간 15일 전) → 🟢', r.state === 'g', r);
// v62.32 이메일 연동: 모드 맵 · b·y·r 문구 · 직접 연결 채널은 그대로
ok('MODE: coupang·naver = email, 나머지 6곳 = direct', CH.every(c => MODE[c.k] === (/^(coupang|naver)$/.test(c.k) ? 'email' : 'direct')), MODE);
r = one('naver', [{ type: 'expense', category: '네이버', memo: '네이버페이 영수증 메일', date: '2026-12-15' }]);
ok('네이버 영수증 12-15 → 🔵 이메일로 가져옴', r.state === 'b' && r.mode === 'email' && r.label === '이메일로 가져옴' && r.sub === '· 12/15', r);
r = one('coupang', [], { coupang: { last: '2026-12-16', ok: true } });
ok('쿠팡 확인 기록만 12-16 → 🔵', r.state === 'b', r);
r = one('coupang', [{ type: 'expense', category: '쿠팡', date: '2026-12-10' }], { coupang: { last: '2026-12-16', ok: false, memo: '이메일 연결 확인 필요' } });
ok('쿠팡 실패 12-16 → 🔴 이메일 연결 확인 필요 + memo', r.state === 'r' && r.label === '이메일 연결 확인 필요' && r.memo === '이메일 연결 확인 필요' && r.sub === '· 12/16', r);
r = one('coupang', [{ type: 'expense', category: '쿠팡', date: '2026-12-16' }], { coupang: { last: '2026-12-15', ok: false } });
ok('쿠팡 실패 12-15 뒤 장부 12-16 → 🔵(빨강 풀림)', r.state === 'b', r);
r = one('toss', LED);
ok('toss는 direct 그대로 → 🟢 연결됨', r.state === 'g' && r.mode === 'direct' && r.label === '연결됨', r);
r = one('baemin', []);
ok('배민 기록 없음 → 🟡 확인 불가(direct 문구)', r.state === 'y' && r.mode === 'direct' && r.label === '확인 불가', r);
r = evalChannels({ channels: [{ k: 'cabc' }], entries: [{ date: '2026-12-15', category: 'cabc 네이버 배민' }], status: {}, today: TODAY }).list[0];
ok('사용자 추가 채널은 장부를 안 봄 → 🟡 · direct', r.state === 'y' && r.mode === 'direct', r);

// 요약 문구 3종 + 채널 0곳
const s = (entries, status) => evalChannels({ channels: [{ k: 'toss' }, { k: 'baemin' }], entries, status: status || {}, today: TODAY }).summary;
const ALL = [{ date: '2026-12-15', category: '홀 매출' }, { date: '2026-12-01', category: '배민 매출' }];
let t = s(ALL); ok('요약 전부 🟢', t.cls === 'ok' && t.text === '모든 채널 정상 ✅ (2/2)', t);
t = s([ALL[0]], { toss: { last: '2026-12-16', ok: false } }); ok('요약 🔴 포함', t.cls === 'bad' && t.text === '⚠️ 연결 확인 필요 1곳 · 정상 0곳 · 확인불가 1곳', t);
t = s([ALL[0]]); ok('요약 🟡 포함', t.cls === 'warn' && t.text === '정상 1곳 · 확인불가 1곳', t);
// 파랑(b)도 정상으로 합산
const s3 = (entries, status) => evalChannels({ channels: [{ k: 'toss' }, { k: 'coupang' }, { k: 'naver' }], entries, status: status || {}, today: TODAY }).summary;
const MIX = [{ date: '2026-12-15', category: '홀 매출' }, { date: '2026-12-15', category: '쿠팡' }, { date: '2026-12-16', category: '네이버' }];
t = s3(MIX); ok('요약 🟢1+🔵2 → 모든 채널 정상 (3/3)', t.cls === 'ok' && t.text === '모든 채널 정상 ✅ (3/3)', t);
t = s3(MIX.slice(0, 2)); ok('요약 🟢1+🔵1+🟡1 → 정상 2곳', t.cls === 'warn' && t.text === '정상 2곳 · 확인불가 1곳', t);
t = s3(MIX, { naver: { last: '2026-12-16', ok: false } }); ok('요약 🔴(이메일) 포함 → 정상 2곳', t.cls === 'bad' && t.text === '⚠️ 연결 확인 필요 1곳 · 정상 2곳 · 확인불가 0곳', t);
const all8 = evalChannels({ channels: CH, entries: [], status: Object.fromEntries(CH.map(c => [c.k, { last: TODAY, ok: true }])), today: TODAY });
ok('8곳 전부 정상(🟢6+🔵2) → (8/8)', all8.summary.text === '모든 채널 정상 ✅ (8/8)' && all8.counts.b === 2 && all8.counts.g === 6, all8.counts);
ok('채널 0곳 → 요약 없음', evalChannels({ channels: [], entries: [], status: {}, today: TODAY }).summary === null);

console.log(fail ? fail + '개 실패' : '모두 통과');
process.exit(fail ? 1 : 0);
