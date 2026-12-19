/* tools/build-legal.js — soloLegal.js(개인정보 처리방침) → 정적 privacy.html (한국어·English·日本語)
 * soloLegal.js 나 사전(soloI18n.en.js·ja.js)의 처리방침 문구를 고치면 다시 실행하세요. 번역은 앱과 같은 soloI18n.t() 를 쓴다.
 *   cd BUSINESS && python3 -m http.server 8765 &   (다른 창에서)   node tools/build-legal.js
 * 필요: playwright(크로미움). 번역이 안 된 줄이 있으면 실패하고 파일을 쓰지 않는다. */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765/';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
(async () => {
  const b = await chromium.launch(), out = {};
  for (const lang of ['ko', 'en', 'ja']) {
    const p = await (await b.newContext()).newPage();
    await p.route(/^(?!http:\/\/localhost)/, r => r.abort());
    await p.goto(BASE + 'manifest.json'); await p.evaluate(l => localStorage.setItem('soloLang', l), lang);
    await p.setContent('<html><head></head><body></body></html>');
    for (const s of ['soloLegal.js', 'soloI18n.js'].concat(lang === 'ko' ? [] : ['soloI18n.' + lang + '.js'])) await p.addScriptTag({ url: BASE + s });
    out[lang] = await p.evaluate(() => { const el = document.createElement('div'); el.innerHTML = SoloLegal.html('privacy');
      return { blocks: [...el.querySelectorAll('h3,h4,ul,p')].filter(e => e.parentNode.classList.contains('solo-legal')).map(e => e.tagName === 'UL' ? { ul: [...e.children].map(li => soloI18n.t(li.textContent)) } : { tag: e.tagName.toLowerCase(), text: soloI18n.t(e.textContent) }),
        version: SoloLegal.version, mail: SoloLegal.mail }; });
    // 운영자 표기는 원래 이름 그대로(번역 이름은 괄호로)
    const OPN = { en: [/Solo Self-Employed/g, '자영업자 홀로서기 (Solo Self-Employed)'], ja: [/自営業者ひとり立ち/g, '자영업자 홀로서기（自営業者ひとり立ち）'] }[lang];
    if (OPN) out[lang].blocks.forEach(x => { if (x.ul) x.ul = x.ul.map(t => t.replace(OPN[0], OPN[1])); else x.text = x.text.replace(OPN[0], OPN[1]); });
    if (lang !== 'ko') { const bad = JSON.stringify(out[lang].blocks).match(/"[^"]*[가-힣][^"]*"/g); if (bad && bad.some(t => !/자영업자 홀로서기/.test(t))) { console.error('번역 안 된 줄:', bad.slice(0, 5)); process.exit(1); } }
  }
  await b.close();
  const UI = { ko: { op: '운영자', label: '한국어', del: '계정·데이터 삭제 요청 방법', home: '가게콕핏 홈', ver: '문서 버전', brand: '가게콕핏', sub: '스마트 가계부' }, en: { op: 'Operator', label: 'English', del: 'How to delete your account and data', home: 'StoreCockpit home', ver: 'Version', brand: 'StoreCockpit', sub: 'Smart Ledger' }, ja: { op: '運営者', label: '日本語', del: 'アカウント・データ削除の依頼方法', home: 'お店コックピット ホーム', ver: '版', brand: 'お店コックピット', sub: 'スマート家計簿' } };
  const sec = l => `<section lang="${l}" data-lang="${l}">\n` + out[l].blocks.map(x => x.ul ? '<ul>' + x.ul.map(t => `<li>${esc(t)}</li>`).join('') + '</ul>' : x.tag === 'h3' ? `<h1>${esc(x.text).replace(UI[l].brand + ' ', UI[l].brand + ' <small class="sub">' + UI[l].sub + '</small> ')}</h1>\n<p class="ver">${UI[l].ver} ${esc(out.ko.version)} · ${UI[l].op}: 자영업자 홀로서기 · <a href="mailto:${out.ko.mail}">${out.ko.mail}</a></p>` : `<${x.tag}>${esc(x.text)}</${x.tag}>`).join('\n') +
    `\n<p class="more"><a href="account-delete.html?lang=${l}">${UI[l].del}</a> · <a href="./">${UI[l].home}</a></p>\n</section>`;
  const html = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<!-- 자동 생성: tools/build-legal.js (원본 soloLegal.js). 직접 고치지 말고 원본을 고친 뒤 다시 만드세요. -->
<title>가게콕핏 — 스마트 가계부 개인정보 처리방침 · StoreCockpit — Smart Ledger Privacy Policy · お店コックピット — スマート家計簿 プライバシーポリシー</title>
<meta name="description" content="가게콕핏(StoreCockpit) 개인정보 처리방침 — 운영자 자영업자 홀로서기, 문의 ${out.ko.mail}">
<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">
<style>
  body { margin:0; background:#faf7f2; color:#1f2328; font:16px/1.7 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Hiragino Sans","Malgun Gothic",system-ui,sans-serif; word-break:keep-all; padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); -webkit-text-size-adjust:100%; }
  .sub { font-size:13px; font-weight:600; letter-spacing:.1em; color:#8a8f98; vertical-align:middle; margin:0 4px 0 2px; white-space:nowrap; }
  .wrap { max-width:720px; margin:0 auto; padding:20px 20px 48px; }
  nav { display:flex; gap:6px; position:sticky; top:0; background:#faf7f2; padding:10px 0; }
  nav button { flex:1; border:1px solid #e9e3d8; background:#fff; border-radius:10px; padding:8px; font:inherit; font-size:14px; font-weight:700; cursor:pointer; color:#1f2328; }
  nav button[aria-pressed="true"] { background:#1f2328; color:#fff; border-color:#1f2328; }
  section { background:#fff; border:1px solid #e9e3d8; border-radius:18px; padding:4px 22px 18px; margin-top:14px; }
  h1 { font-size:22px; margin:18px 0 2px; } h4 { font-size:16px; margin:22px 0 6px; }
  p, li { font-size:15px; color:#3b414a; } ul { padding-left:20px; margin:0; } .ver { font-size:13px; color:#5f6672; margin:0 0 6px; }
  .more { margin-top:22px; font-size:14px; } a { color:#2f6fed; }
  :focus-visible { outline:3px solid #2f6fed; outline-offset:2px; }
</style>
</head>
<body>
<div class="wrap">
<nav aria-label="Language">${['ko', 'en', 'ja'].map(l => `<button type="button" data-l="${l}" aria-pressed="false">${UI[l].label}</button>`).join('')}</nav>
${['ko', 'en', 'ja'].map(sec).join('\n')}
</div>
<script>
// 자바스크립트가 없으면 세 언어가 모두 보인다(병기). 있으면 ?lang= → 앱에서 고른 언어 → 브라우저 언어 순으로 하나만
(function () { var L = ['ko', 'en', 'ja'], q = (location.search.match(/[?&]lang=(ko|en|ja)/) || [])[1], s = null;
  try { s = localStorage.getItem('soloLang'); } catch (e) {}
  var n = String(navigator.language || ''), l = q || (L.indexOf(s) >= 0 ? s : /^ko/i.test(n) ? 'ko' : /^ja/i.test(n) ? 'ja' : 'en');
  function show(x) { document.documentElement.lang = x; L.forEach(function (k) { document.querySelector('section[data-lang="' + k + '"]').hidden = k !== x; document.querySelector('nav [data-l="' + k + '"]').setAttribute('aria-pressed', String(k === x)); }); }
  document.querySelector('nav').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) show(b.dataset.l); }); show(l); })();
</script>
</body>
</html>
`;
  fs.writeFileSync(path.join(__dirname, '..', 'privacy.html'), html); console.log('privacy.html 만들었어요', Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.blocks.length])));
})().catch(e => { console.error(e); process.exit(1); });
