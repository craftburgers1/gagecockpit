/* 가게콕핏 컨시어지 — 도구들
   한 건 보기·고치기, 영수증 사진, 카드·홈택스 엑셀 넣기, 영수증함, 복식장부, 엑셀 받기, 매출 연결, AI 비서, 항목 정리 */
(function (GC) {
  'use strict';
  const u = GC.u; const ui = GC.ui; const st = GC.store; const { esc, $, $$ } = u; const ic = ui.ic;
  const S = () => st.S; const cfg = () => st.S.config;
  const pocket = () => cfg().mode === 'pocket';
  const XLSX_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';

  // ───────── 장부 파일로 보관 · 불러오기 ─────────
  function backupSave() {
    const data = JSON.stringify({ app: 'gagecockpit-concierge', v: 1, at: new Date().toISOString(), state: S() });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = (cfg().name || '가게콕핏') + '_장부보관_' + u.today() + '.json';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    S().seen.backupAt = u.today(); st.save();
    ui.toast('장부 파일을 받았어요. 휴대폰의 다운로드 폴더에 있어요');
  }
  function backupLoad() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        let d = null; try { d = JSON.parse(r.result); } catch (e) {}
        if (!d || d.app !== 'gagecockpit-concierge' || !d.state || !Array.isArray(d.state.ledger)) { ui.toast('가게콕핏에서 보관한 파일이 아니에요'); return; }
        ui.confirmBox(u.longDate(String(d.at).slice(0, 10)) + '에 보관한 장부 ' + d.state.ledger.length + '건으로 바꿀까요? 지금 이 기기에 적힌 것은 그 파일 내용으로 바뀌어요.', '이 파일로 바꾸기', '그대로 두기', () => {
          st.replace(d.state); GC.app.applyPrefs(); ui.home(); ui.toast('보관한 장부를 불러왔어요');
        }, true);
      };
      r.readAsText(f);
    };
    inp.click();
  }

  // ───────── 한 건 보기 ─────────
  function detail(id) {
    const e = st.get(id); if (!e) return;
    const inc = e.type === 'sales';
    const kind = inc ? (pocket() ? '들어온 돈' : '매출') : (e.type === 'fixed' ? '고정비' : pocket() ? '나간 돈' : '변동비') + (inc || pocket() ? '' : e.scope === 'personal' ? ' · 개인' : ' · 가게');
    const html = '<div style="text-align:center;padding:8px 0 20px"><div class="muted small">' + esc(kind) + '</div>' +
      '<div class="amt-n ' + (inc ? 'up' : '') + '" style="font-size:2.2rem">' + u.won(e.amount) + '</div><div class="muted">' + esc(e.category) + '</div></div>' +
      '<div class="receipt"><div class="r"><span>날짜</span><b>' + esc(u.longDate(e.date)) + '</b></div>' +
      (e.memo ? '<div class="r"><span>메모</span><b>' + esc(e.memo) + '</b></div>' : '') +
      (e.link ? '<div class="r"><span>연결한 주소</span><b><a href="' + esc(safeUrl(e.link)) + '" target="_blank" rel="noopener">' + esc(e.linkLabel || '열기') + '</a></b></div>' : '') +
      (e.by === 'pickle' ? '<div class="r"><span>적은 이</span><b>AI 비서</b></div>' : '') +
      (e.rec ? '<div class="r"><span>매달 저절로</span><b>' + (st.rules().some((r) => r.id === e.rec) ? '적고 있어요<button type="button" data-act="rule-off" data-id="' + esc(e.rec) + '">종료</button>' : '종료했어요') + '</b></div>' : '') +
      (e.copiedFromMonth ? '<div class="r"><span>가져온 곳</span><b>' + esc(u.monthLabel(e.copiedFromMonth)) + ' 고정비</b></div>' : '') + '</div>' +
      (e.receipts && e.receipts.length ? '<div class="sec-label" style="margin-top:20px">붙인 영수증</div><div class="thumbs">' + e.receipts.map((r, i) => '<button data-view="' + i + '"><img src="' + r.thumb + '" alt="영수증"></button>').join('') + '</div>' : '') +
      shopLink(e) +
      '<div style="display:grid;gap:12px;margin-top:24px"><button class="btn pri block" data-d="edit">' + ic('pen') + ' 고치기</button>' +
      '<div class="row2"><button class="btn ghost" data-d="photo">' + ic('camera') + ' 영수증 붙이기</button><button class="btn ghost" data-d="link">' + ic('copy') + ' 주소 연결</button></div>' +
      '<button class="btn ghost block" data-d="sticker">' + (e.sticker ? GC.bridge.stickerHtml(e.sticker, 22) + ' 스티커 바꾸기' : '이 내역에 스티커 붙이기') + '</button>' +
      '<div class="row2"><button class="btn ghost" data-d="dup">같은 것 또 적기</button><button class="btn ghost" data-d="del" style="color:var(--warn)">지우기</button></div></div>';
    const el = ui.sheet(html, { title: '한 건 보기' });
    el.addEventListener('click', (ev) => {
      const v = ev.target.closest('[data-view]'); if (v) { viewImg(e.receipts[+v.dataset.view].thumb); return; }
      const b = ev.target.closest('[data-d]'); if (!b) return;
      const d = b.dataset.d; ui.closeSheet(el);
      if (d === 'edit') editFlow(e);
      if (d === 'photo') attachPhoto(e.id);
      if (d === 'sticker' && window.soloStickers) soloStickers.openPicker({ title: '이 내역의 스티커', current: e.sticker || '', onPick: (v) => soloStickers.setItemSticker(e, v) });
      if (d === 'link') linkFlow(e);
      if (d === 'shop') priceSheet(e, shopQuery(e));
      if (d === 'dup') GC.flows.write({ type: e.type, category: e.category, scope: e.scope || 'store', amount: e.amount, memo: e.memo || '', date: u.today() });
      if (d === 'del') { const k = st.track(() => st.remove(e.id)); ui.refresh(); ui.undoToast('지웠어요', k.undo); }
    });
    return el;
  }
  // 장 본 것은 같은 물건 최저가를 바로 찾아볼 수 있게 (지금 앱의 장바구니 버튼, 검색어 규칙도 같음)
  function shopQuery(e) {
    const ss = window.soloSearch; if (!ss || e.type === 'sales' || !ss.isShopping(e)) return '';
    // 견본 · 자동 입력 메모는 '가게 · 품목' 꼴이라 가운뎃점 뒤만 검색어로 쓴다
    const memo = String(e.memo || ''); return ss.itemKeyword(memo.includes(' · ') ? Object.assign({}, e, { memo: memo.split(' · ').slice(1).join(' ') }) : e) || '';
  }
  function shopLink(e) {
    const q = shopQuery(e); if (!q) return '';
    return '<button type="button" class="btn soft block" style="margin-top:16px" data-d="shop">' + ic('search') + ' "' + esc(q) + '" 최저가 비교하기</button>';
  }
  // v64.18 최저가 비교 3갈래: 피클(추천 · 배송비까지 비교) / 쿠팡 / 네이버 쇼핑 — 주소는 soloSearch.build*Url 한 곳에서
  function priceSheet(e, q) {
    const ss = window.soloSearch, ch = GC.screensUtil.choice;
    const el = ui.sheet('<div class="choices bp">' + (ch('pickle', 'search', '🤖 피클에게 진짜 최저가 찾게 하기', '네이버 쇼핑 · 쿠팡 · 식자재몰을 배송비까지 비교해요', 'main').replace('</b>', ' <em class="bp-rec">추천</em></b>') +
      ch('coupang', 'store', '🛒 쿠팡에서 바로 보기', '쿠팡 검색 결과를 새 창에서 열어요') + ch('naver', 'store', '🟢 네이버 쇼핑에서 바로 보기', '네이버 쇼핑 검색 결과를 새 창에서 열어요')).replace(/data-act="/g, 'data-bp="') + '</div>',
      { title: '"' + q + '" 최저가 비교' });
    el.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-bp]'); if (!b) return;
      const k = b.dataset.bp; ui.closeSheet(el);
      if (k === 'pickle') askBestPrice(bestPricePrompt(e, q)); // 공유 창은 탭 안에서 바로(await 전에) 연다
      else window.open(k === 'coupang' ? ss.buildCoupangUrl(q) : ss.buildNaverUrl(q), '_blank', 'noopener');
    });
  }
  // 피클에게 보낼 최저가 부탁 글 (화면 없이 불러 쓸 수 있게 따로)
  function bestPricePrompt(e, q) {
    const memo = String(e.memo || '').trim();
    const n = /(?<![\d,.])(\d[\d,]*)\s*(개|팩|박스|봉지|봉|병|캔|통|포|입|묶음|세트)(?![가-힣a-zA-Z])/.exec(memo); // 640g 같은 무게는 수량이 아님
    return ['가게콕핏 장부에 적은 품목의 최저가를 찾아줘.', '· 품목: ' + q].concat(n ? ['· 수량: ' + n[1] + n[2]] : [], memo ? ['· 이번에 산 내용: ' + memo] : [],
      ['· 이번에 낸 금액: ' + u.won(e.amount), '· 산 날짜: ' + u.longDate(e.date), '· 항목: ' + e.category, '',
        '네이버 쇼핑·쿠팡·식자재몰 등에서 같은 규격·수량 기준으로, 배송비까지 포함한 실제 결제 최저가를 비교해서 알려줘.']).join('\n');
  }
  async function askBestPrice(text) {
    try { navigator.clipboard.writeText(text).catch(() => {}); } catch (er) { /* 조용히 무시 */ }
    if (!navigator.share) { copySheet(text, '피클 지시문을 클립보드에 복사했어요. 피클 앱에 붙여 넣어 주세요'); return; }
    try { await navigator.share({ title: '가게콕핏 최저가 비교', text }); ui.toast('피클에게 물어봤어요. 최저가를 찾으면 알려 줄게요'); }
    catch (er) {
      if (er && er.name === 'AbortError') ui.toast('공유를 닫았어요. 글은 복사해 두었으니 피클에 붙여 넣으셔도 돼요');
      else copySheet(text, '공유 창을 열지 못했어요. 글은 복사해 두었으니 피클 앱을 열고 붙여 넣어 주세요');
    }
  }
  // v64.19 어제 빠진 매출을 피클에게 부탁하는 글 — 첫 줄은 피클 연결 글과 같은 문장
  function yesterdayPicklePrompt() {
    const y = st.yesterday();
    return GC.auto.prompt() + '\n어제(' + u.longDate(y.date) + ') 매출 중 아직 비어 있는 항목: ' + y.missing.join(', ') +
      '\n어제 하루 매출을 피클이 채워 넣어 주세요. 포스·배달앱 정산·주문 내역을 확인해서 장부에 적어 주세요.';
  }
  async function shareYesterdayPickle() {
    const text = yesterdayPicklePrompt();
    const hide = () => { const k = 'nudge-' + u.today(); st.S.seen[k] = (st.S.seen[k] || []).concat('yday'); st.save(); ui.refresh(); };
    try { navigator.clipboard.writeText(text).catch(() => {}); } catch (er) { /* 조용히 무시 */ }
    if (!navigator.share) { hide(); copySheet(text, '피클 지시문을 클립보드에 복사했어요. 피클 앱에 붙여 넣어 주세요'); return; }
    try { await navigator.share({ title: '가게콕핏 어제 매출', text }); hide(); ui.toast('피클에게 부탁했어요. 어제 매출을 채우면 장부에 적어 둘게요'); }
    catch (er) {
      if (er && er.name === 'AbortError') ui.toast('공유를 닫았어요. 글은 복사해 두었으니 피클에 붙여 넣으셔도 돼요');
      else ui.copy(text, '복사했어요. 피클 앱을 열고 붙여 넣어 주세요');
    }
  }
  function copySheet(text, msg) {
    const el = ui.sheet('<p>' + esc(msg) + '</p><button class="btn soft block" data-cp="1" style="margin-top:12px">' + ic('copy') + ' 다시 복사</button>', { title: '피클에게 보낼 글' });
    el.addEventListener('click', (ev) => { if (ev.target.closest('[data-cp]')) ui.copy(text, '복사했어요. 피클 앱을 열고 붙여 넣어 주세요'); });
  }
  function safeUrl(x) { return /^https?:\/\//i.test(x) ? x : 'https://' + x; }
  function viewImg(src) { ui.sheet('<img src="' + src + '" alt="영수증" style="width:100%;border-radius:16px;display:block">', { title: '영수증' }); }

  // 고치기도 인터뷰로: 무엇을 고칠지 고르고 그것만 묻기
  function editFlow(e) {
    const f = { what: '', amount: e.amount, memo: e.memo || '', date: e.date, category: e.category, type: e.type, scope: e.scope || 'store' };
    const c = cfg();
    ui.ask({ name: '고치기', form: f, noAsk: true, last: '고치기', steps: [
      { name: '무엇을', q: '무엇을 고칠까요?', auto: true, body: (f) => '<div class="pills col">' +
          ui.pill('what', 'amount', '금액', f.what, u.won(e.amount)) + ui.pill('what', 'category', '항목', f.what, e.category) +
          ui.pill('what', 'date', '날짜', f.what, u.dateLabel(e.date)) + ui.pill('what', 'memo', '메모', f.what, e.memo || '없음') + ui.pill('what', 'all', '여러 군데 한 번에', f.what, '금액, 항목, 날짜, 메모를 차례로') + '</div>' },
      { name: '금액', when: (f) => f.what === 'amount' || f.what === 'all', q: '금액을 다시 눌러 주세요.', body: (f) => ui.amountPad(f, 'amount'), check: (f) => f.amount > 0 ? '' : '금액을 눌러 주세요.' },
      { name: '항목', when: (f) => f.what === 'category' || f.what === 'all', q: '어느 항목으로 바꿀까요?', auto: true,
        body: (f) => { const list = e.type === 'sales' ? c.sales.map((x) => ['sales', 'store', x]) : c.variable.map((x) => ['variable', 'store', x]).concat(c.fixed.map((x) => ['fixed', 'store', x]), pocket() ? [] : c.personal.map((x) => ['variable', 'personal', x]));
          return '<div class="pills">' + list.map(([t, sc, x]) => ui.pill('pc', t + '|' + sc + '|' + x, (sc === 'personal' ? '개인 · ' : '') + x, f.type + '|' + f.scope + '|' + f.category)).join('') + '</div>'; },
        onPick: (f, k, v) => { const [t, sc, x] = v.split('|'); f.type = t; f.scope = sc; f.category = x; } },
      { name: '날짜', when: (f) => f.what === 'date' || f.what === 'all', q: '언제로 바꿀까요?', body: (f) => '<input class="iv-in" type="date" data-k="date" value="' + esc(f.date) + '">', check: (f) => f.date ? '' : '날짜를 골라 주세요.' },
      { name: '메모', when: (f) => f.what === 'memo' || f.what === 'all', q: '메모를 고쳐 주세요.', body: (f) => '<input class="iv-in" data-k="memo" maxlength="60" value="' + esc(f.memo) + '">' }
    ], finish: (f) => {
      const A = f.what === 'all'; const patch = {}; if (A || f.what === 'amount') patch.amount = f.amount; if (A || f.what === 'date') patch.date = f.date; if (A || f.what === 'memo') patch.memo = f.memo.trim();
      if (A || f.what === 'category') { patch.category = f.category; patch.type = f.type; if (f.type !== 'sales') patch.scope = f.scope; }
      const k = st.track(() => st.update(e.id, patch)); ui.refresh();
      let sh; setTimeout(() => { sh = detail(e.id); }, 350);
      ui.undoToast('고쳤어요', () => { k.undo(); if (sh && sh.isConnected) ui.closeSheet(sh); });
    } });
  }
  function linkFlow(e) {
    const f = { link: e.link || '', linkLabel: e.linkLabel || '' };
    ui.ask({ name: '주소 연결', form: f, noAsk: true, last: '연결하기', steps: [
      { name: '주소', q: '연결해 둘 주소를 붙여 주세요.', lead: '주문 내역이나 세금계산서 화면 주소를 붙여 두면 나중에 바로 열어 볼 수 있어요.', body: (f) => '<input class="iv-in" data-k="link" inputmode="url" placeholder="https://" value="' + esc(f.link) + '">', check: (f) => /^(https?:\/\/)?[\w-]+(\.[\w-]+)+/.test(f.link.trim()) ? '' : '주소 모양이 아니에요.' },
      { name: '이름', q: '이 주소를 뭐라고 부를까요?', skip: true, body: (f) => '<input class="iv-in" data-k="linkLabel" maxlength="20" placeholder="예) 쿠팡 주문서" value="' + esc(f.linkLabel) + '">' }
    ], finish: (f) => { st.update(e.id, { link: f.link.trim(), linkLabel: (f.linkLabel || '').trim() }); ui.toast('주소를 연결했어요'); detail(e.id); } });
  }

  // ───────── 영수증 사진 ─────────
  function pickFile(accept, multiple, camera) {
    return new Promise((ok) => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = accept; if (multiple) inp.multiple = true;
      if (camera) inp.setAttribute('capture', 'environment'); // v64.16 후면 카메라 직행 — multiple 과 같이 두면 크롬이 무시해서 한 장
      inp.onchange = () => ok(Array.from(inp.files || [])); inp.addEventListener('cancel', () => ok([])); inp.click();
    });
  }
  // v64.16 영수증 사진 고르는 길: 지금 바로 찍기(카메라 한 장) / 앨범에서 고르기(여러 장). 고른 파일로 then(files)
  // input.click() 은 탭 핸들러 안에서 바로 — await·setTimeout 뒤면 제스처가 끊겨 카메라가 안 열림
  function photoSource(then) {
    const el = ui.sheet('<div class="choices">' + (GC.screensUtil.choice('cam', 'camera', '📷 지금 바로 찍기', '카메라가 바로 열려요') +
      GC.screensUtil.choice('album', 'upload', '🖼️ 앨범에서 고르기', '저장된 사진에서 골라요')).replace(/data-act="/g, 'data-ps="') + '</div>', { title: '영수증 사진' });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ps]'); if (!b) return;
      const cam = b.dataset.ps === 'cam', got = pickFile('image/*', !cam, cam);
      ui.closeSheet(el); got.then((files) => { if (files.length) then(files); });
    });
  }
  function shrink(file, max, q) {
    return new Promise((ok, no) => {
      const fr = new FileReader();
      fr.onload = () => { const img = new Image(); img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        ok(c.toDataURL('image/jpeg', q)); }; img.onerror = no; img.src = fr.result; };
      fr.onerror = no; fr.readAsDataURL(file);
    });
  }
  function attachPhoto(id) {
    const e = st.get(id); if (!e) return;
    const have = (e.receipts || []).length; if (have >= 5) { ui.toast('영수증은 한 건에 5장까지 붙일 수 있어요'); return; }
    photoSource((all) => attachFiles(id, all));
  }
  async function attachFiles(id, all) {
    const e = st.get(id); if (!e) return;
    const have = (e.receipts || []).length, files = all.slice(0, 5 - have); if (!files.length) return;
    const list = (e.receipts || []).slice();
    for (const f of files) { try { list.push({ id: u.uid(), name: f.name, thumb: await shrink(f, 900, 0.62) }); } catch (er) { /* 못 읽는 그림은 건너뜀 */ } }
    st.update(id, { receipts: list }); ui.refresh(); ui.toast('영수증 ' + (list.length - have) + '장을 붙였어요');
  }
  // 영수증 사진 → 지시문 복사 + 공유 시트로 피클에게 (피클이 읽고 장부에 적음)
  function photoFirst() { photoSource((all) => photoSend(all.slice(0, 5))); }
  async function photoSend(files) {
    const text = GC.auto.receiptPrompt(files.length);
    try { navigator.clipboard.writeText(text).catch(() => {}); } catch (e) { /* 조용히 무시 */ }
    const data = { files, title: '가게콕핏 영수증', text };
    let can = false; try { can = !!(navigator.share && navigator.canShare && navigator.canShare({ files })); } catch (e) { /* 미지원 */ }
    if (!can) { receiptSheet(files, text, null); return; }
    // 카메라에서 돌아오면 사용자 제스처가 끝나 NotAllowedError 가 날 수 있음 → 시트의 버튼(새 제스처)으로 다시
    try { await navigator.share(data); ui.toast('피클로 보냈어요. 피클이 영수증을 읽고 장부에 적어요'); }
    catch (er) { receiptSheet(files, text, data); }
  }
  function receiptSheet(files, text, data) {
    const urls = files.map((f) => URL.createObjectURL(f));
    const el = ui.sheet('<div class="thumbs" style="margin-bottom:16px">' + urls.map((s) => '<div><img src="' + s + '" alt="고른 영수증"></div>').join('') + '</div>' +
      (data
        ? '<button class="btn pri block" data-rp="share" style="font-size:1.05rem;padding:16px">🤖 피클에 바로 보내기</button><p class="muted small" style="margin-top:12px">피클을 고르면 사진과 지시문이 함께 가요. 지시문은 복사도 해 두었어요.</p>'
        : '<p>피클 지시문을 클립보드에 복사했어요. 피클 앱에 사진을 보내고 붙여 넣어 주세요.</p><button class="btn soft block" data-rp="copy" style="margin-top:12px">' + ic('copy') + ' 다시 복사</button>'),
      { title: '영수증 ' + files.length + '장' });
    const free = () => urls.forEach((s) => URL.revokeObjectURL(s));
    new MutationObserver((m, o) => { if (!el.isConnected) { free(); o.disconnect(); } }).observe(document.body, { childList: true });
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-rp]'); if (!b) return;
      if (b.dataset.rp === 'copy') { ui.copy(text, '피클 지시문을 다시 복사했어요'); return; }
      try { await navigator.share(data); ui.closeSheet(el); ui.toast('피클로 보냈어요. 피클이 영수증을 읽고 장부에 적어요'); }
      catch (er) { ui.toast(er && er.name === 'AbortError' ? '공유를 닫았어요. 다시 누르시면 돼요' : '공유 창을 열지 못했어요. 지시문은 복사해 두었으니 피클 앱에 사진을 보내고 붙여 넣어 주세요'); }
    });
  }

  // ───────── 넣기 고르기 ─────────
  function intake() {
    const el = ui.sheet('<p class="cf-msg serif" style="font-size:1.3rem;font-weight:300;margin-top:8px">' + u.reveal('무엇을 넣으실까요?') + '</p><div class="choices">' +
      GC.screensUtil.choice('in-photo', 'camera', '영수증 사진', '찍거나 고르면 피클에게 바로 보내 장부에 적어요') +
      GC.screensUtil.choice('in-excel', 'upload', '카드 · 홈택스 엑셀 파일', '여러 건을 한 번에 지출로 옮겨요') +
      GC.screensUtil.choice('go:receipts', 'receipt', '영수증함 보기', '붙여 둔 영수증을 모아 봐요') + '</div>');
    el.addEventListener('click', (e) => { if (e.target.closest('[data-act]')) ui.closeSheet(el); }, true);
  }

  // ───────── 카드·홈택스 엑셀 넣기 ─────────
  const DATE_H = ['승인일자', '사용일자', '거래일자', '이용일자', '일자', '날짜', '사용일', '승인일', '거래일시', '승인일시'];
  const MER_H = ['가맹점명', '가맹점', '사용처', '상호', '거래처', '이용하신곳', '이용가맹점'];
  const AMT_H = ['합계금액', '금액', '사용금액', '승인금액', '공급대가', '이용금액', '결제금액'];
  function findCol(head, keys) { for (const k of keys) { const i = head.findIndex((h) => String(h || '').replace(/\s/g, '').includes(k)); if (i >= 0) return i; } return -1; }
  function toDate(v) {
    if (v == null || v === '') return '';
    if (typeof v === 'number' && v > 20000 && v < 80000) { const d = new Date(Math.round((v - 25569) * 864e5)); return d.getUTCFullYear() + '-' + u.pad(d.getUTCMonth() + 1) + '-' + u.pad(d.getUTCDate()); }
    if (v instanceof Date) return u.ymd(v);
    const s = String(v).trim();
    let m = s.match(/(20\d{2})[.\-/년\s]*(\d{1,2})[.\-/월\s]*(\d{1,2})/); if (m) return m[1] + '-' + u.pad(+m[2]) + '-' + u.pad(+m[3]);
    m = s.match(/^(20\d{2})(\d{2})(\d{2})/); if (m) return m[1] + '-' + m[2] + '-' + m[3];
    m = s.match(/^(\d{1,2})[.\-/](\d{1,2})/); if (m) { const y = new Date().getFullYear(); const d = y + '-' + u.pad(+m[1]) + '-' + u.pad(+m[2]); return d > u.today() ? (y - 1) + d.slice(4) : d; } // 1월에 받은 12월 명세서는 지난해
    return '';
  }
  const toAmt = (v) => { const n = typeof v === 'number' ? v : +String(v || '').replace(/[^\d.-]/g, ''); return Math.round(n || 0); };
  // 카드사 CSV는 EUC-KR이 많아서, UTF-8로 안 읽히면 EUC-KR로 다시 읽는다 (지금 앱 v19DecodeText와 같은 순서)
  async function readBook(file) {
    const buf = await file.arrayBuffer();
    if (!/\.csv$/i.test(file.name || '')) return window.XLSX.read(buf, { type: 'array', cellDates: false });
    let text;
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { try { text = new TextDecoder('euc-kr').decode(buf); } catch (x) { text = new TextDecoder().decode(buf); } }
    return window.XLSX.read(text.replace(/^\uFEFF/, ''), { type: 'string', raw: true });
  }
  const normMer = (m) => String(m || '').replace(/[㈜]|\(주\)|주식회사|\s+/g, '').toLowerCase();
  const dupKey = (d, a, m) => d + '|' + a + '|' + normMer(m);
  // 가게 이름으로 항목 짐작 (계정과목 규칙 → 이 가게의 항목 이름)
  const ACC_TO_CAT = { '식자재비': [/식자재/, /재료/], '소모품비': [/소모품/, /비품/, /포장/], '광고선전비': [/광고|마케팅/], '지급수수료': [/수수료/], '통신비': [/통신/], '수도광열비': [/관리비|공과/], '차량유지비': [/차량|유류|주유/], '접대비': [/접대/] };
  function guessCat(memo) {
    if (cfg().industryKey === 'pocket') { const g = st.pocketGuess(memo); return g && cfg().variable.includes(g.n) ? g.n : ''; }
    if (!memo) return null;
    const a = /다이소|문구|오피스|철물/.test(memo) ? '소모품비' : account({ category: '', memo }); const re = ACC_TO_CAT[a]; if (!re) return null;
    for (const r of re) { const hit = cfg().variable.find((x) => r.test(x)); if (hit) return hit; }
    return null;
  }
  function guessSummary(f, all) {
    const g = {}; f.items.filter((x) => x.on && (f.scope !== 'mixed' || x.sc !== 'personal') && (x.guess || all)).forEach((x) => { const k = x.guess || f.cat; g[k] = (g[k] || 0) + 1; });
    return Object.entries(g).map(([k, n]) => k + ' ' + n + '건').join(', ');
  }
  async function importExcel() {
    const files = await pickFile('.xlsx,.xls,.csv', false); if (!files.length) return;
    ui.toast('파일을 읽고 있어요');
    try { await u.loadScript(XLSX_SRC); } catch (e) { ui.toast('엑셀 도구를 불러오지 못했어요. 인터넷을 확인해 주세요'); return; }
    let rows;
    try { const wb = await readBook(files[0]); rows = window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' }); }
    catch (e) { ui.toast('이 파일은 읽지 못했어요'); return; }
    importRows(rows);
  }
  // 표 한 장(엑셀 파일 · 홈 칸에 붙여 넣은 표) → 장부에 옮기기
  function importRows(rows) {
    let hi = -1, cD = -1, cM = -1, cA = -1;
    for (let i = 0; i < Math.min(20, rows.length); i++) { const d = findCol(rows[i], DATE_H), a = findCol(rows[i], AMT_H); if (d >= 0 && a >= 0) { hi = i; cD = d; cA = a; cM = findCol(rows[i], MER_H); break; } }
    if (hi < 0) { ui.sheet('<p class="cf-msg">날짜와 금액 칸을 찾지 못했어요.</p><p class="muted">첫 줄 근처에 "승인일자", "가맹점명", "합계금액" 같은 제목이 있는 파일이면 돼요. 카드사나 홈택스에서 받은 원래 파일을 그대로 넣어 주세요.</p>', { title: '파일을 읽지 못했어요' }); return; }
    const have = new Set(S().ledger.map((e) => dupKey(e.date, e.amount, e.memo)));
    const found = []; let dup = 0;
    // 승인 취소(마이너스 금액)는 같은 가맹점 · 같은 금액의 승인 한 건과 서로 지운다
    const cancels = [];
    rows.slice(hi + 1).forEach((r) => { const a = toAmt(r[cA]); if (a < 0) cancels.push({ amt: -a, mer: normMer(cM >= 0 ? r[cM] : '') }); });
    rows.slice(hi + 1).forEach((r) => {
      const date = toDate(r[cD]); const amount = toAmt(r[cA]); const memo = cM >= 0 ? String(r[cM] || '').trim().slice(0, 60) : '';
      if (!date || amount <= 0) return;
      const ci = cancels.findIndex((x) => x.amt === amount && x.mer === normMer(memo)); if (ci >= 0) { cancels.splice(ci, 1); return; }
      const key = dupKey(date, amount, memo);
      if (have.has(key)) { dup++; return; } have.add(key);
      found.push({ date, amount, memo, on: true, guess: guessCat(memo), sc: 'store' });
    });
    if (!found.length) { ui.toast(dup ? '모두 이미 적혀 있는 내역이에요' : '옮길 내역을 찾지 못했어요'); return; }
    const c = cfg();
    const f = { cat: c.variable[0], scope: 'store', items: found };
    ui.ask({ name: '엑셀 넣기', form: f, keep: ['cat', 'scope', 'items', 'pcat'], last: '장부에 옮기기', steps: [
      { name: '찾은 내역', q: found.length + '건을 찾았어요.', lead: (dup ? '이미 적혀 있는 ' + dup + '건은 뺐어요. ' : '') + '옮기지 않을 것은 눌러서 빼 주세요.',
        body: (f) => '<div class="panel">' + f.items.map((x, i) => '<label class="item" style="cursor:pointer"><input type="checkbox" class="chk" data-it="' + i + '"' + (x.on ? ' checked' : '') + '><div class="it"><b>' + esc(x.memo || '이름 없음') + '</b><span>' + esc(u.dateLabel(x.date) + (x.guess ? ' · ' + x.guess : '')) + '</span></div><span class="ia">' + u.won(x.amount) + '</span></label>').join('') + '</div>',
        live: (el) => { el.onchange = (ev) => { const i = ev.target.dataset.it; if (i != null) f.items[+i].on = ev.target.checked; }; },
        check: (f) => f.items.some((x) => x.on) ? '' : '하나 이상 남겨 주세요.' },
      { name: '어떤 돈', q: '가게 돈이에요, 개인 돈이에요?', auto: true, when: () => !pocket(),
        body: (f) => '<div class="pills col">' + ui.pill('scope', 'store', '가게에 쓴 돈', f.scope, '재료, 소모품 같은 것') + ui.pill('scope', 'personal', '개인적으로 쓴 돈', f.scope, '집 살림, 개인 쇼핑') + ui.pill('scope', 'mixed', '둘이 섞여 있어요', f.scope, '한 건씩 가게 · 개인을 골라요') + '</div>',
        onPick: (f, k, v) => { f.cat = v === 'personal' ? c.personal[0] : c.variable[0]; f.pcat = f.pcat || c.personal[0]; } },
      { name: '나누기', q: '개인 돈인 것만 "개인"으로 바꿔 주세요.', lead: '처음엔 모두 가게 돈으로 해 두었어요.', when: (f) => f.scope === 'mixed',
        body: (f) => '<div class="panel">' + f.items.map((x, i) => x.on ? '<div class="item"><div class="it"><b>' + esc(x.memo || '이름 없음') + '</b><span>' + esc(u.dateLabel(x.date)) + ' · ' + u.won(x.amount) + '</span></div><div class="seg" style="margin:0;flex:none;width:150px">' +
          [['store', '가게'], ['personal', '개인']].map(([v, l]) => '<button type="button" data-rsc="' + i + '|' + v + '" aria-pressed="' + (x.sc === v) + '">' + l + '</button>').join('') + '</div></div>' : '').join('') + '</div>',
        live: (el) => { el.onclick = (ev) => { const b = ev.target.closest('[data-rsc]'); if (!b) return; const [i, v] = b.dataset.rsc.split('|'); f.items[+i].sc = v;
          b.parentNode.querySelectorAll('[data-rsc]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }; } },
      { name: '개인 항목', q: '개인 지출은 어느 항목으로 넣을까요?', auto: true, when: (f) => f.scope === 'mixed' && f.items.some((x) => x.on && x.sc === 'personal'),
        body: (f) => '<div class="pills">' + c.personal.map((x) => ui.pill('pcat', x, x, f.pcat)).join('') + '</div>' },
      { name: '항목', q: (f) => (f.scope !== 'personal' && f.items.some((x) => x.on && x.guess)) ? '나머지는 어느 항목으로 넣을까요?' : '어느 항목으로 넣을까요?', auto: true,
        lead: (f) => { const g = guessSummary(f); return g ? g + '은 가게 이름을 보고 알아서 나눴어요. 이름만으로 모르는 ' + f.items.filter((x) => x.on && !x.guess).length + '건을 넣을 곳을 골라 주세요.' : '나중에 한 건씩 바꿀 수도 있어요.'; },
        when: (f) => f.scope === 'personal' || f.items.some((x) => x.on && !x.guess && (f.scope !== 'mixed' || x.sc !== 'personal')),
        body: (f) => '<div class="pills">' + (f.scope === 'personal' ? c.personal : c.variable).map((x) => ui.pill('cat', x, x, f.cat)).join('') + '</div>' },
      { name: '확인', q: '이렇게 옮길게요.', body: (f) => { const on = f.items.filter((x) => x.on); return '<div class="receipt"><div class="r"><span>건수</span><b>' + on.length + '건</b></div><div class="r"><span>항목</span><b>' + esc(f.scope === 'personal' ? '개인 · ' + f.cat : guessSummary(f, true)) + '</b></div>' + (f.scope === 'mixed' && on.some((x) => x.sc === 'personal') ? '<div class="r"><span>개인</span><b>' + esc(f.pcat) + ' ' + on.filter((x) => x.sc === 'personal').length + '건</b></div>' : '') + '<div class="r total"><span>합계</span><b>' + u.won(on.reduce((a, x) => a + x.amount, 0)) + '</b></div></div>'; } }
    ], finish: (f) => {
      const on = f.items.filter((x) => x.on);
      const k = st.track(() => on.forEach((x) => { const sc = f.scope === 'mixed' ? x.sc : f.scope;
        st.add({ type: 'variable', scope: sc, date: x.date, category: sc === 'personal' ? (f.scope === 'mixed' ? f.pcat : f.cat) : x.guess || f.cat, amount: x.amount, memo: x.memo }); }));
      ui.undoToast(on.length + '건을 장부에 옮겼어요', k.undo); ui.refresh();
    } });
  }

  // ───────── 어제 매출 보기 ─────────
  function yesterdaySheet() {
    const y = st.yesterday();
    const html = '<p class="muted" style="margin-top:0">' + esc(u.longDate(y.date)) + '</p>' +
      '<div class="panel">' + y.list.map((x) => x.quiet
        ? '<button type="button" class="item" data-d="one" data-c="' + esc(x.c) + '"><span class="status-dot none"></span><div class="it"><b>' + esc(x.c) + '</b><span>주문 없음 · 필요하면 적기</span></div>' + ic('chev') + '</button>'
        : '<div class="item"><span class="status-dot ' + (x.amt ? 'ok' : 'late') + '"></span><div class="it"><b>' + esc(x.c) + '</b><span>' + (x.amt ? '적혀 있어요' : '아직 비어 있어요') + '</span></div><span class="ia">' + (x.amt ? u.won(x.amt) : '-') + '</span></div>').join('') +
      '<div class="item"><div class="it"><b>어제 합계</b></div><span class="ia" style="font-weight:600">' + u.won(y.total) + '</span></div></div>' +
      (y.missing.length ? '<button class="btn pri block" data-d="fill">빠진 ' + y.missing.length + '곳 이어서 적기</button>' : y.quiet.length ? '<button class="btn soft block" data-d="more">매출 더 적기</button>' : y.total ? '<p class="muted" style="text-align:center">어제 매출을 다 적으셨어요.</p>' : '');
    const el = ui.sheet(html, { title: '어제 매출' });
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (!b) return; ui.closeSheet(el);
      if (b.dataset.d === 'fill') GC.flows.fillYesterday(); else GC.flows.addYesterday(b.dataset.c); });
  }

  // ───────── 영수증함 ─────────
  GC.screens.receipts = {
    title: '영수증함',
    render(p) {
      p.k = p.k || u.ym(u.today());
      const [a, b] = st.monthRange(p.k);
      const rows = S().ledger.filter((e) => e.receipts && e.receipts.length && e.date >= a && e.date <= b).sort((x, y) => y.date.localeCompare(x.date));
      const all = rows.flatMap((e) => e.receipts.map((r, i) => ({ e, i, r })));
      p.shots = all.map((x) => x.e.id + ':' + x.i);
      const top = '<button class="btn soft block" data-act="in-photo" style="margin:8px 0 16px">' + ic('camera') + ' 영수증 사진 피클에게 보내기</button>' +
        '<div class="mnav"><button data-act="rc-m" data-d="-1" aria-label="이전">' + ic('back') + '</button><b data-act="mpick" data-y="1" role="button" tabindex="0">' + esc(u.monthLabel(p.k)) + '</b><button data-act="rc-m" data-d="1" aria-label="다음">' + ic('back', 'flip') + '</button></div>';
      if (!all.length) return top + '<div class="empty">' + ic('receipt') + '<p>' + (S().ledger.some((e) => e.receipts && e.receipts.length) ? (p.k.length === 4 ? '이 해에' : '이 달에') + ' 붙인 영수증이 없어요.' : '아직 붙인 영수증이 없어요.<br>돈을 적은 뒤 "영수증 붙이기"를 누르시거나<br>위 버튼으로 사진을 피클에게 보내셔도 돼요.') + '</p></div>';
      const sum = rows.reduce((s2, e) => s2 + e.amount, 0);
      return top + '<p class="muted" style="margin:0 0 12px">' + all.length + '장 · ' + rows.length + '건 · ' + esc(u.won(sum)) + '</p>' +
        '<div class="thumbs">' + all.map((x, n) => '<button data-act="rc-view" data-n="' + n + '"><img src="' + x.r.thumb + '" alt=""><span>' + esc(u.dateLabel(x.e.date) + ' · ' + u.won(x.e.amount)) + '</span></button>').join('') + '</div>';
    }
  };
  // 영수증 크게 보기: 앞뒤로 넘기기, 이 내역 보기, 보내기 · 저장
  function shotAt(p, n) { const [id, i] = (p.shots[n] || '').split(':'); const e = st.get(id); return e && e.receipts[+i] ? { e, r: e.receipts[+i] } : null; }
  function viewShot(p, n) {
    const x = shotAt(p, n); if (!x) return;
    const tot = p.shots.length;
    const html = '<img src="' + x.r.thumb + '" alt="영수증" style="width:100%;border-radius:16px;display:block">' +
      '<p style="text-align:center;margin:12px 0 4px"><b>' + esc(x.e.category) + ' · ' + esc(u.won(x.e.amount)) + '</b><br><span class="muted small">' + esc(u.longDate(x.e.date)) + (x.e.memo ? ' · ' + esc(x.e.memo) : '') + '</span></p>' +
      '<div class="row2" style="margin-top:12px"><button class="btn ghost" data-v="prev"' + (n <= 0 ? ' disabled' : '') + '>' + ic('back') + ' 앞 장</button><button class="btn ghost" data-v="next"' + (n >= tot - 1 ? ' disabled' : '') + '>뒷 장 ' + ic('back', 'flip') + '</button></div>' +
      '<div class="row2" style="margin-top:12px"><button class="btn ghost" data-v="open">이 내역 보기</button><button class="btn ghost" data-v="share">' + ic('download') + ' 보내기 · 저장</button></div>' +
      '<p class="muted small" style="text-align:center;margin-top:12px">' + (n + 1) + ' / ' + tot + '</p>';
    const el = ui.sheet(html, { title: '영수증' });
    el.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-v]'); if (!b || b.disabled) return;
      const v = b.dataset.v;
      if (v === 'prev' || v === 'next') { ui.closeSheet(el); viewShot(p, n + (v === 'next' ? 1 : -1)); }
      if (v === 'open') { ui.closeSheet(el); detail(x.e.id); }
      if (v === 'share') shareShot(x);
    });
  }
  async function shareShot(x) {
    const name = '영수증_' + x.e.date + '_' + x.e.amount + '.jpg';
    try {
      const blob = await (await fetch(x.r.thumb)).blob();
      const file = new File([blob], name, { type: blob.type || 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = x.r.thumb; a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 500);
    ui.toast('사진을 받았어요');
  }

  // ───────── 복식장부 ─────────
  // 세무사님이 보는 계정과목 (지금 앱 v19와 같은 규칙: 항목 이름 먼저, 없으면 메모로)
  const V19_ACCOUNT_RULES = [
      ['식자재비', ['식자재', '재료', '도매', '마트', '정육', '야채', '채소', '과일', '번', '패티', '치즈', '소스', '베스트코', '코스트코', '이마트', '노브랜드', '감자튀김', '베이컨', '케찹', '마요네즈', '음료', '주류', '냉동', '튀김', '식재료']],
      ['임차료', ['월세', '임대', '임차', '렌트']],
      ['인건비', ['인건비', '급여', '알바', '직원', '시급', '4대보험', '퇴직', '아르바이트']],
      ['지급수수료', ['수수료', '배달', '배민', '쿠팡이츠', '요기요', '땡겨요', '정산', 'pg', '카드']],
      ['소모품비', ['포장', '용기', '소모품', '비품', '비닐', '봉투', '위생', '장갑', '세제', '키친타올', '화장지']],
      ['광고선전비', ['광고', '홍보', '마케팅', '전단', '현수막', '배너', 'sns']],
      ['통신비', ['통신', '인터넷', '핸드폰', '휴대폰', '전화', 'kt', 'skt', 'lgu', '알뜰폰', 'sk텔레콤', 'lg유플러스', 'lgu+', '전화요금']],
      ['수도광열비', ['관리비', '수도', '가스', '전기', '냉난방', '상하수도']],
      ['보험료', ['보험']],
      ['세금과공과', ['세금', '공과금', '재산세', '면허세', '인지세', '부가세', '부가가치세', '종합소득세', '지방세', '원천세']],
      ['차량유지비', ['차량', '주유', '기름', '주차', '톨게이트', '택시', '버스', '운반']],
      ['접대비', ['접대', '기프티콘', '선물']]
  ];
  const norm = (x) => String(x == null ? '' : x).toLowerCase().replace(/\s+/g, '');
  const jm = (e) => (e.est ? '[어림값, 실제 금액 아님] ' : '') + (e.memo && e.memo.includes(e.category) ? e.memo : e.category + (e.memo ? ' · ' + e.memo : ''));
  function account(e) {
    const c = norm(e.category), m = norm(e.memo);
    for (const [a, k] of V19_ACCOUNT_RULES) if (k.some((w) => c.includes(w))) return a;
    for (const [a, k] of V19_ACCOUNT_RULES) if (k.some((w) => m.includes(w))) return a;
    return '기타비용';
  }
  function journal(list) {
    // 매출: 현금·예금 / 매출(채널) — 배달은 배달앱 미수금으로
    // 가게 지출: 비용(항목) / 현금·예금,  개인 지출: 인출금 / 현금·예금
    const out = [];
    st.actual(list).sort((a, b) => a.date.localeCompare(b.date)).forEach((e) => {
      if (e.type === 'sales') out.push({ date: e.date, dr: /배민|쿠팡|요기요|땡겨요|배달/.test(e.category) ? '배달앱 미수금' : '현금 · 예금', cr: '매출 · ' + e.category.replace(/ 매출$/, ''), amt: e.amount, memo: jm(e), proof: (e.receipts || []).length });
      else if (e.scope === 'personal') out.push({ date: e.date, dr: '인출금 (개인)', cr: '현금 · 예금', amt: e.amount, memo: jm(e), proof: (e.receipts || []).length });
      else { const a = account(e); out.push({ date: e.date, dr: (a === '식자재비' ? '매출원가 · ' : '판관비 · ') + a, cr: '현금 · 예금', amt: e.amount, memo: jm(e), proof: (e.receipts || []).length }); }
    });
    return out;
  }
  function trial(j) {
    const acc = {};
    j.forEach((x) => { (acc[x.dr] = acc[x.dr] || { dr: 0, cr: 0 }).dr += x.amt; (acc[x.cr] = acc[x.cr] || { dr: 0, cr: 0 }).cr += x.amt; });
    return Object.entries(acc).sort((a, b) => a[0].localeCompare(b[0], 'ko'));
  }
  function pnl(j) {
    const g = { sales: {}, cogs: {}, sga: {} };
    j.forEach((x) => {
      if (x.cr.startsWith('매출 · ')) g.sales[x.cr.slice(5)] = (g.sales[x.cr.slice(5)] || 0) + x.amt;
      if (x.dr.startsWith('매출원가 · ')) g.cogs[x.dr.slice(7)] = (g.cogs[x.dr.slice(7)] || 0) + x.amt;
      if (x.dr.startsWith('판관비 · ')) g.sga[x.dr.slice(6)] = (g.sga[x.dr.slice(6)] || 0) + x.amt;
    });
    const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
    const S1 = sum(g.sales), C = sum(g.cogs), G = sum(g.sga);
    return { g, sales: S1, cogs: C, gross: S1 - C, sga: G, op: S1 - C - G };
  }
  GC.screens.ledger = {
    title: '복식장부',
    render(p) {
      p.k = p.k || u.ym(u.today()); p.tab = p.tab || 'pnl'; p.sc = p.sc || 'store'; p.n = p.n || 80;
      const [a, b] = st.monthRange(p.k); const all = journal(st.inRange(a, b));
      const j = p.sc === 'all' ? all : all.filter((x) => !x.dr.startsWith('인출금')); const P = pnl(j);
      const drawing = all.filter((x) => x.dr.startsWith('인출금')).reduce((s, x) => s + x.amt, 0);
      let body = '';
      if (p.tab === 'pnl') {
        const sec = (t, o, tot) => '<tr><td colspan="2" style="font-weight:600;padding-top:16px">' + t + '</td></tr>' + Object.entries(o).sort((x, y) => y[1] - x[1]).map(([k, v]) => '<tr><td style="padding-left:16px">' + esc(k) + '</td><td class="n">' + u.comma(v) + '</td></tr>').join('') + '<tr class="tot"><td>' + t + ' 합계</td><td class="n">' + u.comma(tot) + '</td></tr>';
        body = '<table class="tb">' + sec('매출', P.g.sales, P.sales) + sec('매출원가', P.g.cogs, P.cogs) +
          '<tr class="tot"><td>매출총이익</td><td class="n">' + u.comma(P.gross) + '</td></tr>' + sec('판매비와 관리비', P.g.sga, P.sga) +
          '<tr class="tot"><td>영업이익</td><td class="n" style="color:' + (P.op >= 0 ? 'var(--good)' : 'var(--warn)') + '">' + u.comma(P.op) + '</td></tr>' +
          (p.sc === 'all' ? '<tr><td style="padding-top:16px">개인으로 쓴 돈<br><span class="muted small">가게 통장에서 나간 개인 지출, 비용은 아니에요</span></td><td class="n" style="padding-top:16px">' + u.comma(drawing) + '</td></tr><tr class="tot"><td>실제로 남은 돈</td><td class="n">' + u.comma(P.op - drawing) + '</td></tr>' : '') + '</table>';
      } else if (p.tab === 'tb') {
        const t = trial(j); const td = t.reduce((s, [, v]) => s + v.dr, 0), tc = t.reduce((s, [, v]) => s + v.cr, 0);
        body = '<table class="tb"><tr><th>계정</th><th class="n">차변</th><th class="n">대변</th></tr>' + t.map(([k, v]) => '<tr><td>' + esc(k) + '</td><td class="n">' + (v.dr ? u.comma(v.dr) : '') + '</td><td class="n">' + (v.cr ? u.comma(v.cr) : '') + '</td></tr>').join('') +
          '<tr class="tot"><td>합계</td><td class="n">' + u.comma(td) + '</td><td class="n">' + u.comma(tc) + '</td></tr></table><p class="muted small">차변과 대변 합계가 같으면 장부가 맞게 적힌 거예요.</p>';
      } else {
        body = '<table class="tb"><tr><th>날짜</th><th>차변 / 대변</th><th class="n">금액</th></tr>' + j.slice(-p.n).reverse().map((x) => '<tr><td>' + (+x.date.slice(5, 7)) + '/' + (+x.date.slice(8)) + '</td><td>' + esc(x.dr) + '<br><span class="muted small">' + esc(x.cr) + '</span></td><td class="n">' + u.comma(x.amt) + '</td></tr>').join('') + '</table>' +
          (j.length > p.n ? '<button class="btn soft block" data-act="lg-more" style="margin-top:12px">앞의 ' + Math.min(80, j.length - p.n) + '건 더 보기 <span class="muted small">(모두 ' + j.length + '건)</span></button>' : '');
      }
      return '<div class="mnav"><button data-act="lg-m" data-d="-1" aria-label="이전">' + ic('back') + '</button><b data-act="mpick" data-y="1" role="button" tabindex="0">' + esc(u.monthLabel(p.k)) + '</b><button data-act="lg-m" data-d="1" aria-label="다음 달">' + ic('back', 'flip') + '</button></div>' +
        '<div class="seg">' + [['pnl', '손익계산서'], ['tb', '시산표'], ['jr', '분개장']].map(([v, l]) => '<button data-act="lg-tab" data-v="' + v + '" aria-pressed="' + (p.tab === v) + '">' + l + '</button>').join('') + '</div>' +
        (drawing ? '<div class="seg" style="margin-top:-4px">' + [['store', '가게 것만'], ['all', '개인 지출도 함께']].map(([v, l]) => '<button data-act="lg-sc" data-v="' + v + '" aria-pressed="' + (p.sc === v) + '">' + l + '</button>').join('') + '</div>' : '') +
        '<div class="panel" style="padding:8px 16px 16px">' + (j.length ? body : '<p class="empty">이 달에는 적은 것이 없어요.</p>') + '</div>' +
        '<button class="btn pri block" data-act="export-xlsx">' + ic('download') + ' 세무사님께 드릴 엑셀 받기</button>' +
        '<p class="muted small" style="text-align:center;margin-top:12px">따로 공부하지 않으셔도, 적으신 장부로 복식부기 표를 자동으로 만들어 드려요.</p>';
    }
  };

  // 어느 해를 받을지: 장부에 있는 해가 둘 이상이면 고르게 한다 (1~5월에는 지난해 종소세 장부가 필요해서)
  function exportPick() {
    if (!S().ledger.length) { ui.toast('아직 장부에 적은 것이 없어서 받을 파일이 없어요'); return; }
    const ys = [...new Set(S().ledger.map((e) => e.date.slice(0, 4)))].sort().reverse();
    const cur = u.today().slice(0, 4);
    if (ys.length <= 1) return exportXlsx(ys[0] || cur);
    ui.sheet('<p class="muted">몇 년 장부를 받으실까요?' + (+u.today().slice(5, 7) <= 5 ? ' 5월 종합소득세 신고에는 지난해 장부가 필요해요.' : '') + '</p><div class="pills col">' +
      ys.map((y) => '<button class="pill" data-act="export-y" data-y="' + y + '"><span>' + y + '년</span><small>' + st.inRange(y + '-01-01', y + '-12-31').length + '건</small></button>').join('') + '</div>', { title: '엑셀로 받기' });
  }
  async function exportXlsx(year) {
    ui.toast('엑셀 파일을 만들고 있어요');
    try { await u.loadScript(XLSX_SRC); } catch (e) { ui.toast('엑셀 도구를 불러오지 못했어요'); return; }
    const X = window.XLSX; const all = S().ledger; const yr = String(year || u.today().slice(0, 4));
    const j = journal(st.inRange(yr + '-01-01', yr + '-12-31')); const P = pnl(j); const T = trial(j);
    const s = st.year(yr);
    const wb = X.utils.book_new();
    const sheet = (name, aoa) => X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(aoa), name);
    sheet('요약', [[cfg().name + ' ' + yr + '년 장부 요약'], [], ['매출', s.sales], ['가게 지출', s.store], ['남은 돈', s.net], ['이익률(%)', s.margin], ['개인 지출', s.personal], ['실제 남은 돈', s.left], [], ['만든 날', u.today()], ['가게콕핏 새 버전 시험판에서 만든 파일 (견본 데이터일 수 있어요)']]);
    const pl = [['구분', '항목', '금액']];
    Object.entries(P.g.sales).forEach(([a, b]) => pl.push(['매출', a, b])); pl.push(['', '매출 합계', P.sales]);
    Object.entries(P.g.cogs).forEach(([a, b]) => pl.push(['매출원가', a, b])); pl.push(['', '매출총이익', P.gross]);
    Object.entries(P.g.sga).forEach(([a, b]) => pl.push(['판매비와 관리비', a, b])); pl.push(['', '영업이익', P.op]);
    sheet('손익계산서', pl);
    sheet('합계잔액시산표', [['계정', '차변', '대변', '잔액']].concat(T.map(([a, v]) => [a, v.dr, v.cr, v.dr - v.cr])));
    sheet('분개장', [['날짜', '차변 계정', '대변 계정', '금액', '적요', '증빙']].concat(j.map((x) => [x.date, x.dr, x.cr, x.amt, x.memo, x.proof ? '영수증 ' + x.proof + '장' : ''])));
    // 월별 손익 (지금 앱 soloBook처럼 열두 달을 나란히)
    const mons = Array.from({ length: 12 }, (_, i) => yr + '-' + u.pad(i + 1));
    const mp = mons.map((m) => pnl(j.filter((x) => x.date.startsWith(m))));
    const accs = (key) => [...new Set(mp.flatMap((x) => Object.keys(x.g[key])))];
    const mrow = (label, f) => [label].concat(mp.map(f)).concat([mp.reduce((a, x) => a + f(x), 0)]);
    sheet('월별 손익', [['계정'].concat(mons.map((m) => +m.slice(5) + '월')).concat(['합계'])]
      .concat(accs('sales').map((a) => mrow('매출 · ' + a, (x) => x.g.sales[a] || 0))).concat([mrow('매출 합계', (x) => x.sales)])
      .concat(accs('cogs').map((a) => mrow('매출원가 · ' + a, (x) => x.g.cogs[a] || 0))).concat([mrow('매출총이익', (x) => x.gross)])
      .concat(accs('sga').map((a) => mrow('판관비 · ' + a, (x) => x.g.sga[a] || 0))).concat([mrow('영업이익', (x) => x.op)]));
    const byAcc = {}; j.forEach((x) => { [[x.dr, x.amt, 0], [x.cr, 0, x.amt]].forEach(([a, d, c]) => (byAcc[a] = byAcc[a] || []).push([x.date, x.memo, d, c])); });
    const led = [['계정', '날짜', '적요', '차변', '대변']]; Object.keys(byAcc).sort().forEach((a) => byAcc[a].forEach((r) => led.push([a].concat(r)))); sheet('계정별원장', led);
    const ven = {}; st.actual(st.inRange(yr + '-01-01', yr + '-12-31')).filter((e) => e.type !== 'sales' && e.memo).forEach((e) => { const n = e.memo.split(/\s/)[0]; const o = ven[n] = ven[n] || [0, 0]; o[0]++; o[1] += e.amount; });
    sheet('거래처별 집계', [['거래처(메모 첫 낱말)', '건수', '금액']].concat(Object.entries(ven).sort((a, b) => b[1][1] - a[1][1]).map(([a, [n, v]]) => [a, n, v])));
    sheet('장부 전체', [['날짜', '종류', '가게/개인', '항목', '금액', '메모']].concat(all.slice().sort((a, b) => a.date.localeCompare(b.date)).map((e) => [e.date, e.type === 'sales' ? '매출' : e.type === 'fixed' ? '고정비' : '변동비', e.type === 'sales' ? '' : e.scope === 'personal' ? '개인' : '가게', e.category, e.amount, e.memo || ''])));
    try { X.writeFile(wb, cfg().name.replace(/[\\/:*?"<>|]/g, '') + '_' + yr + '_장부.xlsx'); ui.toast('엑셀 파일을 만들었어요. 받기가 안 되면 미리보기 화면이라 막힌 거예요'); }
    catch (e) { ui.toast('이 화면에서는 파일 받기가 막혀 있어요'); }
  }

  // ───────── 매출 연결 상태 ─────────
  GC.screens.channels = {
    title: '매출 연결',
    render() {
      const list = st.channelStatus();
      const word = { ok: '잘 들어오고 있어요', late: '한동안 기록이 없어요', none: '아직 기록이 없어요' };
      return '<p class="muted" style="margin:8px 4px 16px">어디서 번 돈이 장부에 잘 들어오는지 봐 드려요. 매일 쓰는 곳은 이틀, 나머지는 한 달 남짓 기록이 없으면 알려 드려요.</p>' +
        '<div class="panel">' + list.map((c) => '<div class="item"><span class="status-dot ' + c.st + '"></span><div class="it"><b>' + esc(c.n) + '</b><span>' + word[c.st] + (c.last ? ' · 마지막 ' + esc(u.dateLabel(c.last)) : '') + '</span></div>' +
          (c.st !== 'ok' ? '<button class="btn sm ghost" data-act="ch-ok" data-k="' + c.k + '">확인했어요</button>' : '') + '</div>').join('') + '</div>' +
        '<div class="nudge"><div class="dot">' + ic('spark') + '</div><div><p>매일 아침 포스와 배달앱 매출을 AI 비서가 대신 적게 할 수도 있어요.</p><div class="acts"><button class="btn sm pri" data-act="go" data-to="ai">AI 비서 알아보기</button></div></div></div>';
    }
  };

  // ───────── AI 비서 (피클) ─────────
  // v64.4 피클·AI 비서에게 가는 글은 짧은 글 하나(자세한 할 일은 앱 안 「피클이 읽을 안내」)
  function aiPrompt() { return GC.auto.prompt(); }
  GC.screens.ai = {
    title: 'AI 비서',
    render() {
      return '<div class="prose"><h3 style="margin-top:8px">AI 비서가 대신 적어 드려요</h3>' +
        '<p>지금 가게콕핏은 "피클"이라는 AI 비서와 이어져서, 새벽마다 포스와 배달앱 매출을 장부에 채워 넣을 수 있어요. AI가 적은 줄에는 <span class="tag ai">AI</span> 표시가 붙어요.</p>' +
        '<p>더보기 → 자동 입력에서 피클에게 보낼 글을 한 번에 복사하고 공유할 수 있어요.</p>' +
        '<h3>AI 비서에게 보낼 말</h3><div class="prompt">' + esc(aiPrompt()) + '</div></div>' +
        '<button class="btn pri block" data-act="ai-copy" style="margin-top:16px">' + ic('copy') + ' 이 말 복사하기</button>';
    }
  };

  // ───────── 항목 정리 ─────────
  const GROUPS = () => pocket()
    ? [['sales', '들어온 돈'], ['variable', '자주 쓰는 곳'], ['fixed', '매달 나가는 돈']]
    : [['sales', '매출 칸'], ['variable', '가게 · 그때그때 쓰는 돈'], ['fixed', '가게 · 매달 나가는 돈'], ['personal', '개인 · 집 살림']];
  GC.screens.cats = {
    title: '항목 정리',
    render() {
      const c = cfg();
      return '<p class="muted" style="margin:8px 4px 16px">돈을 적을 때 나오는 항목이에요. 누르면 이름을 바꾸거나 뺄 수 있어요.</p>' +
        GROUPS().map(([g, t]) => '<div class="panel" style="padding-bottom:16px"><h3>' + t + '</h3><div class="pills" style="margin-top:12px">' +
          c[g].map((x, i) => '<button class="pill" data-act="cat-edit" data-g="' + g + '" data-i="' + i + '"><span>' + esc(x) + '</span></button>').join('') +
          '<button class="pill" data-act="cat-add" data-g="' + g + '" style="border-style:dashed;color:var(--gold-ink)"><span>+ 더하기</span></button></div></div>').join('');
    }
  };
  function catAdd(g) {
    const f = { name: '' };
    ui.ask({ name: '항목 더하기', form: f, noAsk: true, last: '더하기', steps: [
      { name: '이름', q: '새 항목 이름을 알려주세요.', lead: '짧을수록 고르기 쉬워요.', body: () => '<input class="iv-in" data-k="name" maxlength="16" placeholder="예) 세탁비">',
        check: (f) => { const n = f.name.trim(); if (!n) return '이름을 적어 주세요.'; if (cfg()[g].includes(n) && !(g === 'fixed' && st.isStopped(n))) return '이미 있는 이름이에요.'; return ''; } }
    ], finish: (f) => { const n = f.name.trim(); if (!cfg()[g].includes(n)) cfg()[g].push(n); if (g === 'fixed') st.revive([n]); st.save(); ui.refresh(); ui.toast(u.josa(f.name.trim(), '을', '를') + ' 더했어요'); } });
  }
  function catEdit(g, i) {
    const name = cfg()[g][i]; const used = S().ledger.filter((e) => e.category === name).length;
    const el = ui.sheet('<p class="cf-msg"><b>' + esc(name) + '</b><br><span class="muted small">장부에 ' + used + '건 적혀 있어요.</span></p><div style="display:grid;gap:12px"><button class="btn pri block" data-d="ren">이름 바꾸기</button><button class="btn ghost block" data-d="del" style="color:var(--warn)">목록에서 빼기</button></div>');
    el.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-d]'); if (!b) return; ui.closeSheet(el);
      if (b.dataset.d === 'ren') {
        const f = { name };
        ui.ask({ name: '이름 바꾸기', form: f, noAsk: true, last: '바꾸기', steps: [{ name: '새 이름', q: '새 이름을 알려주세요.', lead: used ? '이미 적힌 ' + used + '건도 함께 바꿔 드려요.' : '', body: () => '<input class="iv-in" data-k="name" maxlength="16" value="' + esc(name) + '">', check: (f) => f.name.trim() ? '' : '이름을 적어 주세요.' }],
          finish: (f) => { const n = f.name.trim(); cfg()[g][i] = n; S().ledger.forEach((e) => { if (e.category === name) e.category = n; }); if (g === 'fixed') st.renameFixed(name, n); st.save(); ui.refresh(); ui.toast('이름을 바꿨어요'); } });
      } else {
        if (cfg()[g].length <= 1) { ui.toast('하나는 남겨 두어야 해요'); return; }
        cfg()[g].splice(i, 1); st.save(); ui.refresh();
        ui.toast('목록에서 뺐어요. 적힌 장부는 그대로 있어요', { label: '되돌리기', run: () => { cfg()[g].splice(i, 0, name); st.save(); ui.refresh(); } });
      }
    });
  }

  function act(a, b, p) {
    switch (a) {
      case 'in-photo': ui.closeSheet(); photoFirst(); return true;
      case 'in-excel': ui.closeSheet(); importExcel(); return true;
      case 'backup-save': backupSave(); return true;
      case 'alba': window.open('https://staff.gagecockpit.com/', '_blank', 'noopener'); return true;
      case 'backup-load': backupLoad(); return true;
      case 'rc-m': p.k = (+b.dataset.d > 0 ? u.nextYm : u.prevYm)(p.k); ui.refresh(); return true;
      case 'rc-view': viewShot(p, +b.dataset.n); return true;
      case 'export-y': ui.closeSheet(); exportXlsx(b.dataset.y); return true;
      case 'lg-m': p.k = (+b.dataset.d > 0 ? u.nextYm : u.prevYm)(p.k); p.n = 80; ui.refresh(); return true;
      case 'lg-tab': p.tab = b.dataset.v; ui.refresh(); return true;
      case 'lg-sc': p.sc = b.dataset.v; ui.refresh(); return true;
      case 'lg-more': p.n = (p.n || 80) + 80; ui.refresh(); return true;
      case 'ch-ok': S().visits[b.dataset.k] = u.today(); st.save(); ui.refresh(); ui.toast('확인했다고 적어 둘게요'); return true;
      case 'ai-copy': ui.copy(aiPrompt(), 'AI 비서에게 보낼 말을 복사했어요'); return true;
      case 'cat-add': catAdd(b.dataset.g); return true;
      case 'cat-edit': catEdit(b.dataset.g, +b.dataset.i); return true;
    }
    return false;
  }

  GC.tools = { guessCat, detail, attachPhoto, bestPricePrompt, yesterdayPicklePrompt, shareYesterdayPickle, intake, yesterdaySheet, importExcel, importRows, exportXlsx, exportPick, act, journal, pnl, trial };
})(window.GC);
