/* 가게콕핏 컨시어지 — 작은 도구 모음 */
window.GC = window.GC || {};
(function (GC) {
  'use strict';

  const pad = (n) => String(n).padStart(2, '0');

  // 날짜는 늘 기기 시각(한국 시각) 기준. toISOString 은 쓰지 않는다.
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function today() { return ymd(new Date()); }
  function addDays(s, n) { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); }
  function parse(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
  function ym(s) { return s.slice(0, 7); }
  function daysIn(y, m) { return new Date(y, m, 0).getDate(); }
  function prevYm(k) { if (k.length === 4) return String(+k - 1); let [y, m] = k.split('-').map(Number); m--; if (!m) { m = 12; y--; } return y + '-' + pad(m); }
  function nextYm(k) { if (k.length === 4) return String(+k + 1); let [y, m] = k.split('-').map(Number); m++; if (m > 12) { m = 1; y++; } return y + '-' + pad(m); }
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  function wd(s) { return WD[parse(s).getDay()]; }
  function dateLabel(s) {
    const t = today();
    if (s === t) return '오늘';
    if (s === addDays(t, -1)) return '어제';
    if (s === addDays(t, -2)) return '그저께';
    const d = parse(s);
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD[d.getDay()] + ')';
  }
  function longDate(s) { const d = parse(s); return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WD[d.getDay()] + '요일'; }
  function monthLabel(k) { if (k.length === 4) return k + '년 전체'; const [y, m] = k.split('-').map(Number); return (y === new Date().getFullYear() ? '' : y + '년 ') + m + '월'; }

  const monthFull = (k) => +k.slice(0, 4) + '년 ' + +k.slice(5, 7) + '월'; // 올해도 해를 붙임

  // 돈
  const comma = (n) => Math.round(n).toLocaleString('ko-KR');
  function won(n) { return (n < 0 ? '-' : '') + comma(Math.abs(n)) + '원'; }
  // 128만 원 / 3,820만 원 / 1억 2,300만 원 — 제목용 (만 원 아래는 반올림)
  function man(n) {
    const neg = n < 0; n = Math.abs(n);
    if (n < 10000) return (neg ? '-' : '') + comma(n) + '원';
    const eok = Math.floor(n / 1e8);
    const rest = Math.round((n - eok * 1e8) / 1e4);
    let s = '';
    if (eok) s += comma(eok) + '억' + (rest ? ' ' : '');
    if (rest) s += comma(rest) + '만';
    return (neg ? '-' : '') + s + ' 원';
  }
  // 12만 8천 원 처럼 읽기 쉬운 금액
  function readWon(n) {
    n = Math.round(Math.abs(n));
    if (!n) return '0원';
    const parts = [];
    const eok = Math.floor(n / 1e8); n -= eok * 1e8;
    const m = Math.floor(n / 1e4); n -= m * 1e4;
    const ch = Math.floor(n / 1e3); n -= ch * 1e3;
    if (eok) parts.push(comma(eok) + '억');
    if (m) parts.push(comma(m) + '만');
    if (ch) parts.push(ch + '천');
    if (n) parts.push(comma(n));
    return parts.join(' ') + ' 원';
  }
  function pct(a, b) { return b ? Math.round((a / b) * 1000) / 10 : 0; }

  // 화면에 넣는 글은 늘 이스케이프
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  // v64.49 요약 칸(.sum3) 금액: 글자 수로 어림한 폭(--w, em)을 넘겨 CSS 가 칸에 맞게 한 줄로 줄인다
  function fitB(t) { let w = 0; for (const c of String(t)) w += /[가-힣]/.test(c) ? 1 : /\d/.test(c) ? .62 : .34; return '<b style="--w:' + w.toFixed(2) + '">' + esc(t) + '</b>'; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function greet() {
    const h = new Date().getHours();
    if (h < 5) return '늦은 밤이에요';
    if (h < 11) return '좋은 아침이에요';
    if (h < 17) return '좋은 오후예요';
    if (h < 21) return '좋은 저녁이에요';
    return '편안한 밤이에요';
  }
  // 말이 한 덩어리씩 떠오르는 효과용
  function reveal(text, base) {
    base = base || 0;
    return String(text).split(/(\s+)/).map((w, i) => /^\s+$/.test(w) ? w : '<span class="rv" style="--i:' + (base + i / 2) + '">' + esc(w) + '</span>').join('');
  }
  // 이미 안전하게 만든 글(<b>, <br> 만 들어 있음)을 한 덩어리씩 떠오르게
  function revealHtml(html, base) {
    let i = base || 0; let bold = false;
    return String(html).split(/(<b>|<\/b>|<br>|\s+)/).map((w) => {
      if (!w) return '';
      if (w === '<b>') { bold = true; return ''; }
      if (w === '</b>') { bold = false; return ''; }
      if (w === '<br>' || /^\s+$/.test(w)) return w;
      const out = '<span class="rv" style="--i:' + i + '">' + (bold ? '<b>' + w + '</b>' : w) + '</span>'; i++; return out;
    }).join('');
  }
  // 받침에 맞는 조사: josa('행복 버거', '은', '는') → '행복 버거는'
  function josa(w, a, b) {
    const s = String(w || ''); const c = s.charCodeAt(s.length - 1);
    if (c >= 0xac00 && c <= 0xd7a3) { const jong = (c - 0xac00) % 28; const has = a === '으로' ? jong && jong !== 8 : !!jong; return s + (has ? a : b); }
    if (/[0-9]$/.test(s)) return s + ('013678'.includes(s.slice(-1)) ? a : b);
    return s + a + '(' + b + ')';
  }
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  function loadScript(src) {
    return new Promise((ok, no) => {
      if (document.querySelector('script[src="' + src + '"]')) return ok();
      const s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = () => no(new Error('load ' + src));
      document.head.appendChild(s);
    });
  }

  GC.u = { pad, ymd, today, addDays, parse, ym, daysIn, prevYm, nextYm, wd, WD, dateLabel, longDate, monthLabel, monthFull, comma, won, man, readWon, pct, esc, fitB, uid, greet, reveal, revealHtml, josa, $, $$, loadScript };
})(window.GC);
