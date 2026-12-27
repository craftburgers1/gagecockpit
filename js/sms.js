/* 가게콕핏 컨시어지 — 카드 · 은행 문자 자동 연결
   휴대폰에 온 카드 승인 문자를 읽어 묻지 않고 바로 지출로 넣고, 첫 화면에서 알려 드려요.
   들어오는 길은 세 가지예요.
     1) 안드로이드 문자 도우미 앱(android/): 문자가 오면 모아 두었다가 앱을 열 때 #inbox= 로 넘겨줘요.
     2) 공유: 문자를 길게 눌러 공유 → 가게콕핏 (manifest share_target, ?text=)
     3) 붙여 넣기: 복사한 문자를 연결 화면에서 붙여 넣기
   승인 취소 문자가 오면 두 달 안 같은 가게 · 같은 금액의 줄을 지우고, 부분취소면 그만큼 줄여요. 짝을 못 찾으면 그대로 두고 알려요. 입금 · 해외 결제 · 거절 문자는 넣지 않아요. */
(function (GC) {
  'use strict';
  const u = GC.u; const st = GC.store;
  const S = () => st.S;
  const cfg = () => st.S.config;

  const CARDS = '신한|KB국민|KB|국민|삼성|현대|롯데|하나|우리|BC|비씨|NH농협|NH|농협|씨티|IBK기업|IBK|기업|카카오뱅크|카카오페이|카카오|토스뱅크|토스|케이뱅크|수협|광주|전북|제주|부산|대구|경남|SC제일|SC|새마을|신협|우체국|현대카드|삼성카드';
  const HEAD = new RegExp('^\\s*(?:\\[(' + CARDS + ')[^\\]]*\\]|(' + CARDS + ')(?:카드|체크카드|체크|은행|뱅크)?\\s*(?:[A-Z]{1,3}\\s)?\\s*(?:\\(([\\d*]{3,5})\\)|([\\d*]{4}))?\\s*(?:체크)?\\s*(승인취소|취소|승인|사용|결제|출금)?)');
  const NAME = /(?:^|\s)[가-힣A-Z]\*[가-힣A-Z]{0,2}님?(?=\s|$|\d)/g;

  // v64.28 빈 줄 · [Web발신] 없이 이어 붙인 문자도 카드 이름으로 시작하는 줄에서 나눈다 (「하나마트」 같은 가게 이름은 아님)
  const CUT = new RegExp('\\n(?=\\[?(?:' + CARDS + ')(?:카드|체크카드|체크|은행|뱅크)?\\]?\\s*(?:\\(?[\\d*]{3,5}\\)?\\s*)?(?:\\n|(?:체크)?(?:승인|부분|취소|출금|사용|결제|\\d{1,2}/\\d{1,2})))');
  // 카드 문자처럼 생겼나: 카드 이름 + 결제 말 + 날짜나 시각
  const looks = (x) => /\[(Web|국외|국제)발신\]/.test(x) || (new RegExp('(?:' + CARDS + ')').test(x) && /승인|일시불|체크카드|누적|취소|출금/.test(x) && /\d{1,2}\/\d{1,2}|\d{1,2}:\d{2}/.test(x) && /[\d,]{3,}\s*원/.test(x));
  function split(text) {
    return String(text || '').replace(/\r/g, '').split(/\n\s*\n|(?=\[Web발신\])|(?=\[국외발신\])|(?=\[국제발신\])/).flatMap((s) => s.split(CUT)).map((s) => s.trim()).filter((s) => s && !/^\[(Web|국외|국제)발신\]$/.test(s));
  }

  // 문자 한 통 읽기 → { ok, cancel, date, time, amount, merchant, card, last4 } 또는 { ok:false, why }
  function read(msg, today) {
    const t = today || u.today();
    const raw = String(msg || '');
    let m = raw.replace(/\[(Web|국외|국제)발신\]/g, '').replace(/\r/g, '').trim();
    if (!m) return { ok: false, why: '빈 문자' };
    if (/거절|한도초과|미성립|승인불가|잔액부족/.test(m)) return { ok: false, why: '거절된 결제' };
    const cancel = /취소(?!\s*(?:시|하|문의|는|가능|방법))/.test(m); const part = cancel && /(부분|일부)\s*취소/.test(m);
    const spend = /승인|출금|결제|사용|일시불|할부/.test(m);
    if (/입금/.test(m) && !/출금|승인/.test(m)) return { ok: false, why: '입금 문자' };
    if (!spend && !cancel) return { ok: false, why: '결제 문자가 아니에요' };
    if (/(USD|JPY|EUR|CNY|GBP|달러|\$)\s*[\d.,]+/.test(m) && !/[\d,]+\s*원/.test(m)) return { ok: false, why: '해외 결제' };
    // 누적 · 잔액 · 한도 숫자는 금액으로 읽지 않게 먼저 지움
    m = m.replace(/(총)?누적\s*[:：]?\s*[\d,]+\s*원?/g, '\n').replace(/잔액\s*[:：]?\s*[\d,]+\s*원?/g, '\n').replace(/(사용가능|잔여)한도\s*[\d,]+\s*원?/g, '\n');
    // 카드 이름 · 끝자리
    let card = '', last4 = '';
    const h = m.match(HEAD);
    if (h && (h[1] || h[2])) {
      card = (h[1] || h[2]).replace(/^KB$/, 'KB국민').replace(/^국민$/, 'KB국민').replace(/^비씨$/, 'BC').replace(/^농협$/, 'NH농협').replace(/^NH$/, 'NH농협').replace(/(카드)$/, '');
      last4 = (h[3] || h[4] || '').replace(/\D/g, '').slice(-4);
      m = m.slice(h[0].length);
    }
    if (!last4) { const l = m.match(/\(([\d*]{4,6})\)/); if (l) last4 = l[1].replace(/\D/g, '').slice(-4); }
    // 금액
    let amount = 0; let am = m.match(/([\d]{1,3}(?:,\d{3})+|\d{3,9})\s*원/);
    if (am) { amount = +am[1].replace(/,/g, ''); m = m.replace(am[0], '\n'); }
    else { am = m.match(/(?:출금|결제|사용|승인)\s*\n?\s*([\d]{1,3}(?:,\d{3})+|\d{3,9})(?!\s*[\/:\d])/); if (am) { amount = +am[1].replace(/,/g, ''); m = m.replace(am[1], '\n'); } }
    if (!amount) return { ok: false, why: '금액을 못 찾았어요' };
    // 날짜 · 시각
    let date = ''; let time = '';
    const dm = m.match(/(\d{1,2})[\/.-](\d{1,2})(?!\d)/) || m.match(/(\d{1,2})월\s*(\d{1,2})일/);
    if (dm) {
      const mo = +dm[1], da = +dm[2];
      if (mo >= 1 && mo <= 12 && da >= 1 && da <= 31) { const y = +t.slice(0, 4); date = y + '-' + u.pad(mo) + '-' + u.pad(da); if (date > t) date = (y - 1) + date.slice(4); }
      m = m.replace(dm[0], '\n');
    }
    const tm = m.match(/(\d{1,2}):(\d{2})(?::\d{2})?/); if (tm) { time = u.pad(+tm[1]) + ':' + tm[2]; m = m.replace(tm[0], '\n'); }
    if (!date) date = t;
    // 가게 이름: 남은 덩어리 중에서
    m = m.replace(NAME, '\n')
      .replace(/\(?\s*일시불\s*\)?|\(?\s*할부\s*\d*\s*(개월)?\s*\)?|\d+\s*개월/g, '\n')
      .replace(/체크카드\s*출금|체크카드|체크\s*승인|(부분|일부)\s*취소|승인\s*취소|취소\s*승인|매입\s*취소|승인|출금|결제|사용|취소/g, '\n')
      .replace(/\d+[*]+\d*|[*]{2,}\d*/g, '\n')
      .replace(/[\/|·]/g, '\n');
    const parts = m.split(/\n/).map((s) => s.replace(/\s+/g, ' ').trim()).filter((s) => s.length >= 2 && !/^[\d\s.,:()원-]+$/.test(s) && !/^님$/.test(s) && !new RegExp('^(' + CARDS + ')(카드)?$').test(s));
    let merchant = parts.length ? parts[parts.length - 1] : '';
    merchant = merchant.trim();
    const op = (merchant.match(/\(/g) || []).length; const cl = (merchant.match(/\)/g) || []).length;
    if (op > cl) merchant = merchant.replace(/^\(+\s*/, '').replace(/\((?![^()]*\))/g, '');
    if (cl > op) merchant = merchant.replace(/\s*\)+$/, '').replace(/(^|[^(]*?)\)/, '$1');
    merchant = merchant.trim().slice(0, 40);
    return { ok: true, cancel, part, date, time, amount, merchant, card, last4 };
  }

  const normMer = (x) => String(x || '').replace(/[㈜]|\(주\)|주식회사|\s+/g, '').toLowerCase();
  const keyOf = (r) => r.date + '|' + (r.time || '') + '|' + r.amount + '|' + normMer(r.merchant);

  // 항목 고르기: 같은 가게에 전에 적은 항목 → 가게 이름으로 짐작 → 미분류
  function catFor(merchant, scope) {
    const n = normMer(merchant); const c = cfg();
    if (n) {
      const prev = S().ledger.filter((e) => e.type !== 'sales' && normMer(e.memo).indexOf(n) === 0 && (e.scope || 'store') === scope).sort((a, b) => (b.date > a.date ? 1 : -1))[0];
      if (prev) return prev.category;
    }
    try {
      const p = GC.quick && GC.quick.parse(merchant + ' 결제 1000');
      const list = scope === 'personal' ? (c.personal || []) : c.variable;
      if (p && p.category && p.type !== 'sales' && list.includes(p.category)) return p.category;
    } catch (e) { /* 짐작 실패 */ }
    try { const g = GC.tools && GC.tools.guessCat && GC.tools.guessCat(merchant); if (g && scope !== 'personal') return g; } catch (e) { /* 무시 */ }
    return '미분류';
  }
  function scopeFor(r) {
    const map = cfg().cards || {};
    const k = (r.card || '') + (r.last4 ? ' ' + r.last4 : '');
    return map[k] || map[r.card] || 'store';
  }
  function cardKey(r) { return (r.card || '카드') + (r.last4 ? ' ' + r.last4 : ''); }

  // 받은 문자들을 장부에 넣기 (묻지 않음). 결과를 돌려줌
  function ingest(text, source) {
    const msgs = Array.isArray(text) ? text : split(text);
    const out = { n: 0, sum: 0, dup: 0, cancel: 0, part: 0, alone: 0, skip: [], rows: [], id: '', unknown: 0 };
    const A = GC.auto._A(); const gone = A.gone = A.gone || {}; // 취소로 뺀 결제 · 이미 반영한 취소 문자 → 같은 문자를 또 붙여도 되살아나거나 두 번 빠지지 않게
    Object.keys(gone).forEach((k) => { if (gone[k] < u.addDays(u.today(), -200)) delete gone[k]; });
    const have = new Set(S().ledger.filter((e) => e.smsKey).map((e) => e.smsKey).concat(Object.keys(gone)));
    // 피클이나 손으로 이미 적은 같은 결제(날짜 · 금액 · 가게가 같은 줄)
    const typed = new Set(S().ledger.filter((e) => !e.smsKey && e.type !== 'sales').map((e) => e.date + '|' + e.amount + '|' + normMer(e.memo)));
    const add = []; const cancels = [];
    msgs.forEach((msg) => {
      const at = msg && typeof msg === 'object' && +msg.at ? new Date(+msg.at) : null;
      const r = read(typeof msg === 'string' ? msg : msg.t, at && !isNaN(at) ? at.getFullYear() + '-' + u.pad(at.getMonth() + 1) + '-' + u.pad(at.getDate()) : undefined);
      if (!r.ok) { out.skip.push(r.why); return; }
      const k = keyOf(r);
      if (r.cancel) { cancels.push([r, '취소|' + k]); return; } // 취소는 승인을 다 읽은 뒤에 (한꺼번에 붙이면 취소가 먼저 올 수도 있음)
      if (!r.merchant || !typed.has(r.date + '|' + r.amount + '|' + normMer(r.merchant))) { /* 새 결제 */ } else { out.dup++; return; }
      if (have.has(k)) { out.dup++; return; }
      have.add(k);
      const scope = scopeFor(r);
      const category = catFor(r.merchant, scope);
      add.push({ date: r.date, type: 'variable', scope, category, known: category !== '미분류', amount: r.amount, memo: r.merchant || cardKey(r), extra: { card: cardKey(r), time: r.time, smsKey: k } });
    });
    cancels.forEach(([r, k]) => {
      if (have.has(k)) { out.dup++; return; }
      const near = (x) => x.type !== 'sales' && !x.dead && normMer(x.memo) === normMer(r.merchant || cardKey(r)) && x.date >= u.addDays(r.date, -60) && x.date <= r.date;
      const when = (x) => x.date + ((x.extra ? x.extra.time : x.time) || '');
      const find = (f) => S().ledger.concat(add).filter((x) => near(x) && f(x.amount)).sort((x, y) => when(y).localeCompare(when(x)))[0];
      const hit = (r.part && find((n) => n > r.amount)) || find((n) => n === r.amount);
      if (!hit) { out.alone++; out.skip.push('맞는 승인이 없는 취소 문자'); return; }
      have.add(k); gone[k] = r.date;
      if (hit.amount > r.amount) { hit.amount -= r.amount; out.part++; return; } // 부분취소
      const sk = hit.extra ? hit.extra.smsKey : hit.smsKey; if (sk) gone[sk] = r.date;
      hit.dead = 1; out.cancel++;
    });
    S().ledger = S().ledger.filter((e) => !e.dead); for (let i = add.length - 1; i >= 0; i--) if (add[i].dead) add.splice(i, 1);
    out.unknown = add.filter((x) => !x.known).length;
    if (add.length) {
      if (!cfg().variable.includes('미분류') && add.some((x) => x.category === '미분류')) { /* 미분류는 항목 목록에 넣지 않음: 고르면 사라지게 */ }
      const r = GC.auto.ingest(add, source || 'sms', Date.now());
      out.id = r.id; out.n = r.n; out.dup += r.dup;
      out.sum = add.reduce((a, x) => a + x.amount, 0);
      out.rows = S().ledger.filter((e) => e.batch === r.id);
    }
    if (out.n || out.cancel || out.part) { const a = GC.auto._A(); a.smsAt = Date.now(); st.save(); }
    return out;
  }
  function say(r) {
    if (!r.n && !r.cancel && !r.part) {
      if (r.dup) return '이미 넣은 문자예요';
      return r.skip.length ? '넣을 카드 결제 문자가 없었어요 (' + [...new Set(r.skip)].slice(0, 2).join(', ') + ')' : '읽을 문자가 없었어요';
    }
    const bits = [];
    if (r.n) bits.push('카드 문자 ' + r.n + '건, ' + u.won(r.sum) + '을 지출로 넣었어요');
    if (r.cancel) bits.push('승인 취소 ' + r.cancel + '건은 장부에서 뺐어요');
    if (r.part) bits.push('부분취소 ' + r.part + '건은 그만큼 줄였어요');
    if (r.alone) bits.push('짝이 되는 결제를 못 찾은 취소 ' + r.alone + '건은 그대로 두었어요');
    return bits.join('. ');
  }

  // 들어온 카드 목록 (연결 화면에서 가게 카드 · 개인 카드를 고를 때)
  function cards() {
    const m = new Map();
    S().ledger.filter((e) => e.by === 'sms' && e.card).forEach((e) => { const x = m.get(e.card) || { card: e.card, n: 0, last: '' }; x.n++; if (e.date > x.last) x.last = e.date; m.set(e.card, x); });
    return [...m.values()].sort((a, b) => b.n - a.n);
  }
  function setCardScope(card, scope) {
    const c = cfg(); c.cards = c.cards || {}; c.cards[card] = scope;
    // 이미 들어온 그 카드 줄도 함께 바꿈
    let n = 0;
    S().ledger.forEach((e) => { if (e.by === 'sms' && e.card === card && e.scope !== scope) { e.scope = scope; const cat = catFor(e.memo, scope); e.category = cat; n++; } });
    st.save(); return n;
  }

  // 안드로이드 도우미가 넘긴 #inbox= 읽기 (base64url JSON [{t, at}])
  function fromHash(hash) {
    const mm = String(hash || '').match(/inbox=([A-Za-z0-9_-]+)/); if (!mm) return null;
    try {
      const b = mm[1].replace(/-/g, '+').replace(/_/g, '/'); const bin = atob(b + '==='.slice((b.length + 3) % 4));
      const txt = typeof TextDecoder !== 'undefined' ? new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))) : decodeURIComponent(escape(bin));
      const j = JSON.parse(txt);
      return Array.isArray(j) ? j.map((x) => (typeof x === 'string' ? { t: x } : x && x.t ? { t: String(x.t), at: +x.at || 0 } : null)).filter(Boolean) : null;
    } catch (e) { return null; }
  }

  GC.sms = { read, split, looks, ingest, say, cards, setCardScope, fromHash, catFor, normMer };
})(window.GC);
