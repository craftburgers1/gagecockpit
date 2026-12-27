// v64.33 확인: 근로계약서 기준 예상 인건비 셈(js/staff.js) + 손입력 우선 · 지난달 카드(js/slip.js). 브라우저 없이 node 만
// 실행: node tools/labor-check.js — 실패가 하나라도 있으면 exit 1
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const mem = {}, ledger = [];
const win = { GC: {
  cloud: { who: () => ({ uid: win.who }), signedIn: () => true }, bench: { groupOf: (c) => ({ 인건비: '인건비', 재료: '식자재·소모품' }[c] || '기타') },
  store: { S: { ledger, demo: false }, actual: (l) => l } }, who: 'boss' };
const ctx = vm.createContext({ window: win, document: {}, navigator: {}, console, localStorage: { getItem: (k) => mem[k] || null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } } });
['js/util.js', 'js/staff.js', 'js/slip.js'].forEach((f) => vm.runInContext(src(f), ctx));
const { staff, slip } = win.GC, K = '2026-12'; // 31일
const one = (s, c, slips, k) => staff.sum([Object.assign({ id: 'a' }, s)], c ? [].concat(c).map((x) => Object.assign({ staffId: 'a', isStaffSigned: true, createdAt: '2026-01-01', startDate: '2026-01-01' }, x)) : [], slips || [], k || K).won;
let n = 0; const eq = (name, got, want) => { assert.deepStrictEqual(JSON.parse(JSON.stringify(got)), want, name); n++; console.log('✅ ' + name); };

const M = { wageType: 'monthly', monthlyBasePay: 2800000, monthlyMealAllowance: 200000, monthlyTransportAllowance: 50000, monthlyPositionAllowance: 30000, monthlyFixedOvertimePay: 20000 }; // 310만
const H = { wageType: 'hourly', wage: 10000, scheduleDays: ['월', '화', '수', '목', '금'], startTime: '10:00', endTime: '19:00', breakMinutes: 60, dailyHours: '1일 8시간' }; // 주 40시간 · 주휴 8만
const P = { ...H, scheduleDays: ['토', '일'], startTime: '10:00', endTime: '17:00', breakMinutes: 0 }; // 주 14시간
eq('월급제 한 달', one({}, M), 3100000);
eq('시급제 40시간 + 주휴', one({}, H), Math.round(480000 * 31 / 7));
eq('주 14시간은 주휴 없음', one({}, P), Math.round(140000 * 31 / 7));
eq('주 15시간부터 주휴', one({}, { ...P, scheduleDays: ['금', '토', '일'], endTime: '15:00' }), Math.round((150000 + 30000) * 31 / 7));
eq('40시간 넘어도 주휴는 8시간까지', one({}, { ...H, scheduleDays: ['월', '화', '수', '목', '금', '토'] }), Math.round(560000 * 31 / 7));
eq('자정 넘는 근무 · 요일 글자(월~금)', one({}, { ...H, scheduleDays: [], workDays: '월~금', startTime: '18:00', endTime: '02:00', breakMinutes: 0 }), Math.round(480000 * 31 / 7));
eq('중간 입사(22일부터 10일)', one({}, { ...M, startDate: '2026-12-22' }), 1000000);
eq('시작일이 없으면 계약일 → 등록일(한국 날짜)', [one({}, { ...M, startDate: '', contractDate: '2026-12-22' }), one({ createdAt: '2026-12-21T15:30:00.000Z' }, { ...M, startDate: '' })], [1000000, 1000000]);
eq('중간 퇴사(10일까지)', one({ status: 'resigned', resignedAt: '2026-12-10' }, M), 1000000);
eq('시급제 중간 퇴사(7일까지 = 한 주)', one({ status: 'resigned', resignedAt: '2026-12-07' }, H), 480000);
eq('퇴사 다음 달부터 0 · 퇴사 전달은 온전히', [one({ resignedAt: '2026-11-30' }, M), one({ resignedAt: '2026-12-10' }, M, [], '2026-11')], [0, 3100000]);
eq('계약 끝나는 날 · 「기간의 정함 없음」', [one({}, { ...M, endDate: '2026-12-10' }), one({}, { ...M, endDate: '기간의 정함 없음' })], [1000000, 3100000]);
eq('다음 달 시작이면 0', one({}, { ...M, startDate: '2027-01-01' }), 0);
eq('서명한 최신 계약 우선 · 없으면 서명 전 계약', [one({}, [{ ...M, createdAt: '2026-05-01' }, { ...H, createdAt: '2026-06-01', isStaffSigned: false }]), one({}, { ...M, isStaffSigned: false })], [3100000, 3100000]);
eq('근무조건 변경 계약: 바뀐 날이 아니라 처음 시작일부터', one({}, [M, { ...H, isAmendment: true, startDate: '2026-12-15', createdAt: '2026-12-15' }]), Math.round(480000 * 31 / 7));
eq('계약서 없으면 직원 등록값 · 그마저 없으면 0', [one({ wage: 10000, scheduleDays: ['토', '일'], workStartTime: '10:00', workEndTime: '17:00', createdAt: '2026-01-01' }), one({ wage: 10000 })], [Math.round(140000 * 31 / 7), 0]);
const slipOf = (o, pay) => Object.assign({ staffId: 'a', periodStart: '2026-12-01', payload: pay }, o);
eq('명세서를 보내면 그 금액으로 교체(더하지 않음)', one({}, M, [slipOf({}, { totalPay: 2500000, grossPay: 1 })]), 2500000);
eq('totalPay 없으면 grossPay · 둘 다 없으면 계약서', [one({}, M, [slipOf({}, { grossPay: 2400000 })]), one({}, M, [slipOf({}, {})])], [2400000, 3100000]);
eq('같은 달 여럿이면 최근에 보낸 것', one({}, M, [slipOf({ sentAt: { toMillis: () => 2 } }, { totalPay: 22 }), slipOf({ sentAt: { toMillis: () => 9 } }, { totalPay: 99 }), slipOf({ sentAt: { toMillis: () => 5 } }, { totalPay: 55 })]), 99);
eq('중간 퇴사 정산 명세서 · 다른 달 명세서는 안 씀', [one({ resignedAt: '2026-12-10' }, M, [slipOf({ periodEnd: '2026-12-10' }, { totalPay: 1100000 })]), one({}, M, [slipOf({ periodStart: '2026-11-01' }, { totalPay: 7 })])], [1100000, 3100000]);
eq('여러 명: 명세서 있는 사람만 교체 · 0원인 사람은 안 셈', staff.sum([{ id: 'a' }, { id: 'b' }, { id: 'c' }], [{ staffId: 'a', ...M, startDate: '2026-01-01' }, { staffId: 'b', ...M, startDate: '2026-01-01' }], [slipOf({}, { totalPay: 2000000 })], K), { won: 5100000, n: 2 });

// 카드: 이번 달이 모자라면 지난달 카드에 지난달 인건비 · 손으로 적은 달은 그 금액만 · 다른 계정이면 안 씀
const add = (k, days, hand) => { for (let d = 1; d <= days; d++) ledger.push({ type: 'sales', date: k + '-' + String(d).padStart(2, '0'), amount: 1000000 }); for (let i = 0; i < 3; i++) ledger.push({ type: 'variable', scope: 'store', date: k + '-02', category: '재료', amount: 100000 }); if (hand) ledger.push({ type: 'fixed', scope: 'store', date: k + '-03', category: '인건비', amount: hand }); };
mem['gcc.staffLink'] = JSON.stringify({ uid: 'boss', m: { '2026-12': { won: 5000000, n: 2 }, '2026-11': { won: 4000000, n: 1 } } });
const seen = (t) => { const m = slip.pick(t); return [m.k, m.clock || 0, m.groups.people || 0]; };
add('2026-11', 30); add('2026-12', 3);
eq('지난달 카드에는 지난달 인건비', seen('2026-12-04'), ['2026-11', 4000000, 4000000]);
ledger.length = 0; add('2026-11', 30, 1); eq('지난달에 손으로 적었으면 그 금액만', seen('2026-12-04'), ['2026-11', 0, 1]);
ledger.length = 0; add('2026-11', 30); add('2026-12', 12); eq('이번 달 카드에는 이번 달 인건비', seen('2026-12-20'), ['2026-12', 5000000, 5000000]);
ledger.push({ type: 'fixed', scope: 'store', date: '2026-12-10', category: '인건비', amount: 700000 }); eq('이번 달에 손으로 적었으면 그 금액만', seen('2026-12-20'), ['2026-12', 0, 700000]); ledger.pop();
win.who = 'other'; eq('다른 계정이면 안 씀', seen('2026-12-20'), ['2026-12', 0, 0]);
console.log('\n' + n + '개 통과');
