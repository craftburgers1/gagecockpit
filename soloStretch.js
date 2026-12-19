/* soloStretch.js (v59) — 📜 화면 끝 처리. 2D·3D 공용.
   v59: v47~v58 의 '끝까지 밀면 살짝 늘어나는 효과'(main 에 transform:scaleY)를 뺐다. 사장님 폰에서 첫 화면 맨 아래를 더 밀면
   화면 전체가 위아래로 떨렸다("드드드"). 손가락이 조금만 오르내려도 늘림이 켜졌다 꺼졌다 하며 화면 전체를 다시 그렸고,
   늘어난 만큼 화면 길이가 바뀌어 주소창이 접혔다 펴지는 일과 겹쳤다. 이제 모양은 건드리지 않는다.
   남긴 것: '당겨서 새로고침' 막기(쓰던 내용이 날아가지 않게). 아이폰은 원래 튕기는 효과만 있고 새로고침이 없어 그대로 둔다. */
(function () {
  var ua = navigator.userAgent || '';
  if (!('ontouchstart' in window) || /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return;
  var css = document.createElement('style'); css.textContent = 'html,body{overscroll-behavior-y:none}'; document.head.appendChild(css);
})();
