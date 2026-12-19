/* soloChannel.js — 가게콕핏 v62.27: 📡 채널 연결 상태 3색 신호등 판정(순수 함수 · 화면 없음)
 * v62.32: 수집 방식(MODE) — coupang·naver = email(이메일 연동, 정상은 🔵 b '이메일로 가져옴') · 나머지·사용자 추가 = direct(아래 3색 그대로). 판정 규칙은 같고 라벨·색·sub만 나뉜다.
 * 🟢 연결됨   : 장부(dbData)에 그 채널 내역이 주기 안에 들어왔거나, 주기 안에 확인 기록(channelStatus ok)이 있음
 * 🟡 확인 불가 : 기록 없음 / 주기보다 오래됨
 * 🔴 연결 안 됨 : channelStatus ok:false 이고 그 날짜가 장부 최근 반영일보다 같거나 최신(그 뒤에 데이터가 들어왔으면 빨강 아님)
 * 주기: 일일(toss·coupang·naver) 2일 이내 · 월간(나머지·사용자 추가 채널) 35일 이내.
 * 장부는 category + memo 를 키워드로 훑고 type 은 가리지 않는다(베스트코는 지출). scope==='personal' 은 반영으로 치지 않는다.
 * 브라우저: window.SoloChannel · node: require('./soloChannel.js') */
(function (root) {
  'use strict';
  var MATCH = {
    toss: /토스포스|홀\s*매출/, baemin: /배민|배달의\s*민족/, coupangeats: /쿠팡\s*이츠/, yogiyo: /요기요/,
    ddangyo: /땡겨요/, coupang: /쿠팡(?!\s*이츠)/, naver: /네이버/, bestco: /베스트코|대상/
  };
  var DAILY = { toss: 1, coupang: 1, naver: 1 }, DAILY_DAYS = 2, MONTHLY_DAYS = 35;
  var DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
  var MODE = { coupang: 'email', naver: 'email', toss: 'direct', baemin: 'direct', coupangeats: 'direct', yogiyo: 'direct', ddangyo: 'direct', bestco: 'direct' }; // 사용자 추가(c…) = direct
  var LABEL = { g: '연결됨', y: '확인 불가', r: '연결 안 됨', b: '이메일로 가져옴' };
  var LABEL_EMAIL = { b: LABEL.b, y: '이메일 내역 없음', r: '이메일 연결 확인 필요' };
  function isDay(d) { return typeof d === 'string' && DAY_RE.test(d) && !isNaN(Date.parse(d)); }
  function days(a, b) { return Math.round((Date.parse(a) - Date.parse(b)) / 864e5); }
  function md(d) { return d.slice(5, 7) + '/' + d.slice(8, 10); } // 스펙 표기 12/01

  // 채널별 장부 최근 반영일(오늘 이후 날짜·개인 지출은 빼고)
  function ledgerLast(keys, entries, today) {
    var out = {};
    (entries || []).forEach(function (e) {
      if (!e || e.scope === 'personal' || !isDay(e.date) || e.date > today) return;
      var txt = String(e.category || '') + ' ' + String(e.memo || '');
      keys.forEach(function (k) { if (MATCH[k] && MATCH[k].test(txt) && (!out[k] || e.date > out[k])) out[k] = e.date; });
    });
    return out;
  }

  function evalChannels(o) {
    o = o || {};
    var today = o.today, chans = (o.channels || []).filter(function (c) { return c && c.k; }), status = o.status || {};
    var led = ledgerLast(chans.map(function (c) { return c.k; }), o.entries, today);
    var cnt = { g: 0, y: 0, r: 0, b: 0 };
    var list = chans.map(function (c) {
      var s = status[c.k], L = led[c.k] || null, sd = s && isDay(s.last) ? s.last : null;
      var st, last = null, memo = '';
      if (sd && s.ok === false && (!L || sd >= L)) { st = 'r'; last = sd; memo = s.memo ? String(s.memo) : ''; }
      else {
        last = L; if (sd && s.ok !== false && (!last || sd > last)) last = sd;
        var lim = DAILY[c.k] ? DAILY_DAYS : MONTHLY_DAYS;
        st = last && days(today, last) <= lim ? 'g' : 'y';
      }
      var mode = MODE[c.k] || 'direct';
      if (mode === 'email' && st === 'g') st = 'b';
      cnt[st]++;
      var sub = st === 'y' ? (last ? '· 최근 ' + md(last) : '· 기록 없음') : '· ' + md(last);
      return { k: c.k, mode: mode, state: st, label: (mode === 'email' ? LABEL_EMAIL : LABEL)[st], sub: sub, last: last, ledger: L, memo: memo };
    });
    var n = list.length, sum = null;
    if (n) {
      var okN = cnt.g + cnt.b; // 파랑(이메일로 가져옴)도 정상
      if (okN === n) sum = { cls: 'ok', text: '모든 채널 정상 ✅ (' + n + '/' + n + ')' };
      else if (cnt.r) sum = { cls: 'bad', text: '⚠️ 연결 확인 필요 ' + cnt.r + '곳 · 정상 ' + okN + '곳 · 확인불가 ' + cnt.y + '곳' };
      else sum = { cls: 'warn', text: '정상 ' + okN + '곳 · 확인불가 ' + cnt.y + '곳' };
    }
    return { list: list, counts: cnt, summary: sum };
  }

  var api = { evalChannels: evalChannels, MATCH: MATCH, DAILY: DAILY, LABEL: LABEL, LABEL_EMAIL: LABEL_EMAIL, MODE: MODE };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.SoloChannel = api;
})(typeof window !== 'undefined' ? window : null);
