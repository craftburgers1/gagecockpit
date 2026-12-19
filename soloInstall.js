// 📲 첫 방문 홈 화면 설치 안내(한 번만). 안드로이드는 설치 창 바로 열기, 아이폰 Safari는 '공유 → 홈 화면에 추가' 안내.
// index.html · 2d.html · 3d.html 공용. 이미 앱으로 열었거나 피클(AI) 자동 작업(?by=pickle)일 때는 띄우지 않는다.
(function () {
  var ua = navigator.userAgent || '';
  // 카카오톡·인스타그램·네이버·라인·페이스북·스레드(Barcelona) 앱 안 브라우저: 설치 창이 막혀 있어 다른 브라우저로 열도록 안내
  var inApp = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|FB_IAB|FBIOS|\bLine\/|Barcelona/i.test(ua);
  // 앱 안 브라우저 안내는 따로 기억 → 거기서 닫아도 Chrome/Safari로 열면 설치 배너가 한 번 뜬다
  var KEY = inApp ? 'soloInstallTipSeenInApp' : 'soloInstallTipSeen';
  try { if (localStorage.getItem(KEY)) return; } catch (e) { return; }
  var standalone = false; try { standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) {}
  if (standalone || /[?&]by=pickle/.test(location.search)) return;
  try { if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(function () {}); } catch (e) {}

  var T = {
    ko: { title: '가게콕핏을 홈 화면에 추가할까요?', sub: '스마트 가계부', install: '설치', ios: '아래 공유 버튼(⬆️) → ‘홈 화면에 추가’를 누르면 앱처럼 열려요', android: '주소창 없이 아이콘 한 번으로 바로 열려요', inapp: '지금은 카카오톡 같은 앱 안 브라우저예요 — 오른쪽 위 ⋯ → ‘다른 브라우저로 열기’ → Chrome/Safari에서 홈 화면에 추가', close: '닫기' },
    en: { title: 'Add StoreCockpit to your home screen?', sub: 'Smart Ledger', install: 'Install', ios: 'Tap Share (⬆️) → “Add to Home Screen” to open it like an app', android: 'Opens in one tap from your home screen, no address bar', inapp: 'You’re in an in-app browser (e.g. KakaoTalk) — tap ⋯ at top right → “Open in another browser” → Add to Home Screen in Chrome/Safari', close: 'Close' },
    ja: { title: 'お店コックピットをホーム画面に追加しますか？', sub: 'スマート家計簿', install: 'インストール', ios: '共有ボタン(⬆️) →「ホーム画面に追加」でアプリのように使えます', android: 'ホーム画面のアイコンからワンタップで開けます', inapp: '今はカカオトークなどのアプリ内ブラウザです — 右上の ⋯ →「他のブラウザで開く」→ Chrome/Safariでホーム画面に追加', close: '閉じる' }
  };
  var ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  var iosSafari = ios && !inApp && !/CriOS|FxiOS|EdgiOS|Whale/i.test(ua);
  var ev = null, shown = false;

  function show(kind) {
    if (shown || !document.body) return; shown = true;
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
    var t = T[(document.documentElement.lang || 'ko').slice(0, 2)] || T.ko;
    var box = document.createElement('div');
    box.id = 'soloInstallTip'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', t.title); box.setAttribute('data-i18n-skip', '');
    box.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483001;max-width:440px;margin:0 auto;display:flex;align-items:center;gap:10px;padding:12px;border-radius:16px;background:#fff;color:#0f172a;box-shadow:0 12px 36px rgba(15,23,42,.25);font:13px/1.45 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",Pretendard,sans-serif;word-break:keep-all';
    box.innerHTML = '<img src="icons/icon-192.png" alt="" width="40" height="40" style="border-radius:10px;flex:none">' +
      '<div style="flex:1;min-width:0"><b style="display:block;font-size:13.5px"></b><i style="display:block;font-style:normal;font-size:13px;font-weight:600;letter-spacing:.1em;color:#94a3b8;margin:1px 0 2px"></i><span style="color:#64748b;font-size:13px"></span></div>' +
      (kind === 'android' ? '<button type="button" data-act="install" style="flex:none;border:0;border-radius:10px;padding:9px 12px;background:#2f6fed;color:#fff;font:inherit;font-weight:700;cursor:pointer"></button>' : '') +
      '<button type="button" data-act="close" style="flex:none;border:0;background:none;color:#94a3b8;font-size:20px;line-height:1;padding:6px;cursor:pointer">✕</button>';
    box.querySelector('b').textContent = t.title;
    box.querySelector('i').textContent = t.sub; // 부제(작게)
    box.querySelector('span').textContent = t[kind];
    box.querySelector('[data-act="close"]').setAttribute('aria-label', t.close);
    var ib = box.querySelector('[data-act="install"]'); if (ib) ib.textContent = t.install;
    box.addEventListener('click', function (e) {
      var act = e.target.closest && e.target.closest('[data-act]'); if (!act) return;
      if (act.dataset.act === 'install' && ev) { try { var p = ev.prompt(); if (p && p.catch) p.catch(function () {}); } catch (x) {} ev = null; }
      box.remove();
    });
    document.body.appendChild(box);
  }

  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ev = e; setTimeout(function () { show('android'); }, 1500); });
  window.addEventListener('appinstalled', function () { var b = document.getElementById('soloInstallTip'); if (b) b.remove(); });
  if (inApp) setTimeout(function () { show('inapp'); }, 2500);
  else if (iosSafari) setTimeout(function () { show('ios'); }, 2500);
})();
