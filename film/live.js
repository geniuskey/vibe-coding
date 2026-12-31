/* 발표 — 발표자가 필름을 틀면 청중의 화면도 소리 없이 같은 곳을 간다.
   실시간 통로는 모든 세미나가 함께 쓰는 assets/qa.js 이고, 그쪽은 이 화면도 reveal 덱인 줄 안다. 그래서 장 번호 자리에
   '지금 박과 재생 여부'를 실어 보낸다: 0 은 시작 전, 그 밖에는 2 + (박의 8분의 1) × 2 + (가는 중이면 1) */
(function () {
  'use strict';
  var P = window.PLAYER, END = window.FILM.beats, tell = null, last = -1, timer = 0, soon = 0;
  if (!P) return;
  function code() { return P.mode === 'poster' ? 0 : 2 + Math.round(Math.min(P.beat, END) * 8) * 2 + (P.mode === 'play' ? 1 : 0); }
  function send() { var h = code(); if (tell && h !== last) { last = h; tell({ indexh: h }); } }
  P.read = function (h) { return h < 2 ? null : { b: (h - 2 >> 1) / 8, go: h % 2 === 1 }; };
  window.Reveal = {
    isReady: function () { return true; },
    getIndices: function () { return { h: code() }; },
    on: function (ev, fn) { if (ev === 'slidechanged') tell = fn; },
    slide: function (h) { P.sync(P.read(h)); },
  };
  window.Slides = {
    live: function (o) { // qa.js 가 연결될 때와 '따라가기'를 누를 때마다 부른다
      P.live = true;
      if (!o.presenter) { P.follow(o.on()); return; }
      P.moved = function () { clearTimeout(soon); soon = setTimeout(send, 60); };
      timer = timer || setInterval(function () { if (P.mode === 'play') send(); }, 4000); // 늦게 들어온 사람도 곧 따라붙는다
    },
  };
})();
