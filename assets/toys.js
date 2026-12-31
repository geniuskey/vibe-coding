/*
 * 표지 장난감 — 덱마다 하나. 그 덱의 핵심 생각을 말로 읽기 전에 손으로 먼저 겪게 한다.
 *
 *   <div class="toy" data-toy="trust"></div>     slides.js 가 화면에 나올 때 켜고, 벗어나면 끈다
 *   Toys.mount(el, { mini: true })               홈 카드와 공유 그림. 눈만 움직이고 눌리지는 않는다
 *
 * 등장인물은 하나다. 터미널 커서(█)에 눈을 단 친구로, AI 를 맡는다. bot() 이 그린다.
 *   기분(data-mood)  look 쳐다봄 · shy 눈을 피함 · sleep 잠 · joy 웃음 · dizzy 어지러움
 * 색은 먹(--k), 종이(--w), 덱 색(--c)과 그 짙은 색(--c2)·옅은 색(--c3), 빨강(--hot)만 쓴다. 덱 색은 decks.js 의 color 와 deep.
 * 그림판은 모두 680×720 이고, 표지의 오른쪽 절반에 놓인다. 밖으로 넘치게 그려도 된다.
 */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var off = false;
  try { off = localStorage.getItem('vibe-motion') === 'off'; } catch (_) {}

  /* ───────── 등장인물 ───────── */
  function bot(o) {
    o = o || {};
    var arms = o.arms === undefined ? '' :
      '<path class="b-arm" d="M-54 6 q-34 ' + (o.arms === 'up' ? '-20 -40 -66' : '18 -38 46') + '"/><path class="b-arm" d="M54 6 q34 ' + (o.arms === 'up' ? '-20 40 -66' : '18 38 46') + '"/>';
    return '<g class="bot ' + (o.cls || '') + '" data-mood="' + (o.mood || 'look') + '" transform="translate(' + (o.x || 0) + ' ' + (o.y || 0) + ') scale(' + (o.s || 1) + ')"' +
      (o.act ? ' role="button" tabindex="0" aria-label="' + o.act + '"' : '') + '><g class="b-in">' +
      '<rect class="b-body" x="-38" y="62" width="26" height="34" rx="12"/><rect class="b-body" x="12" y="62" width="26" height="34" rx="12"/>' + arms +
      '<rect class="b-body b-box" x="-60" y="-84" width="120" height="162" rx="' + (o.rx || 36) + '"/>' +
      '<g class="b-open"><g class="b-lid"><circle class="b-w" cx="-25" cy="-30" r="22"/><circle class="b-w" cx="25" cy="-30" r="22"/>' +
      '<g class="b-p"><circle cx="-25" cy="-30" r="11"/><circle cx="25" cy="-30" r="11"/></g></g></g>' +
      '<path class="b-shut" d="M-42 -28 q17 14 34 0 M8 -28 q17 14 34 0"/>' +
      '<path class="b-joy" d="M-43 -22 q18 -24 36 0 M7 -22 q18 -24 36 0"/>' +
      '<path class="b-x" d="M-37 -42 l24 24 m0 -24 l-24 24 M13 -42 l24 24 m0 -24 l-24 24"/>' +
      (o.mouth === false ? '' : '<path class="b-mouth" d="' + (o.mouth || 'M-9 12 q9 7 18 0') + '"/>') + (o.extra || '') + '</g></g>';
  }
  /* 눈길 — 모두 포인터를 따라 보고, shy 만 반대쪽을 본다. 포인터가 없으면 가끔 딴 데를 본다 */
  function aim(b, x, y) {
    var dx = x - b.cx, dy = y - (b.cy - 30 * b.s), d = Math.hypot(dx, dy) || 1, r = Math.min(10, d / (12 * b.s));
    if (b.el.dataset.mood === 'shy') { dx = -dx; r = 10; dy = Math.min(-Math.abs(dy) * .4, dy * -.3); d = Math.hypot(dx, dy) || 1; }
    b.p.setAttribute('transform', 'translate(' + (dx / d * r).toFixed(1) + ' ' + (dy / d * r).toFixed(1) + ')');
  }

  /* ───────── 그림판 ───────── */
  function Board(el, mini) {
    var b = this;
    b.el = el; b.mini = mini; b.on = false; b.timers = []; b.bots = []; b.px = -200; b.py = 420;
    var svg = b.svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 680 720');
    svg.setAttribute('aria-hidden', String(!!mini));
    if (off) svg.setAttribute('class', 'still');
    el.appendChild(svg);
  }
  Board.prototype = {
    draw: function (html) { this.svg.innerHTML = html; this.scan(); return this; },
    add: function (html, into) {
      var g = document.createElementNS(NS, 'g');
      g.innerHTML = html;
      var n = g.firstElementChild;
      (into || this.svg).appendChild(n);
      return n;
    },
    $: function (s) { return this.svg.querySelector(s); },
    $$: function (s) { return Array.prototype.slice.call(this.svg.querySelectorAll(s)); },
    scan: function () {
      this.bots = this.$$('.bot').map(function (el) {
        var m = /translate\(([-\d.]+) ([-\d.]+)\) scale\(([-\d.]+)\)/.exec(el.getAttribute('transform'));
        if (!el.style.getPropertyValue('--d')) el.style.setProperty('--d', (-Math.random() * 6).toFixed(2) + 's');
        return { el: el, p: el.querySelector('.b-p'), cx: +m[1], cy: +m[2], s: +m[3] };
      });
      this.look();
    },
    look: function () { var b = this; b.bots.forEach(function (o) { aim(o, b.px, b.py); }); },
    at: function (e) {
      var r = this.svg.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width * (this.vw || 680), y: (e.clientY - r.top) / r.height * (this.vh || 720) };
    },
    tap: function (sel, fn) {
      if (this.mini) return;
      var b = this;
      var hit = function (e) { var t = e.target.closest(sel); if (t && b.svg.contains(t)) { e.stopPropagation(); fn(t, e); return true; } };
      b.svg.addEventListener('click', hit);
      b.svg.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && hit(e)) e.preventDefault(); });
    },
    later: function (ms, fn) { var b = this, t = setTimeout(function () { b.timers.splice(b.timers.indexOf(t), 1); fn(); }, ms); b.timers.push(t); return t; },
    start: function () { if (this.on) return; this.on = true; this.svg.classList.add('run'); if (this.wake) this.wake(); this.idle(); },
    stop: function () { this.on = false; this.svg.classList.remove('run'); this.timers.forEach(clearTimeout); this.timers = []; if (this.rest) this.rest(); },
    idle: function () { // 폰처럼 포인터가 없을 때
      var b = this;
      if (off) return;
      b.later(1400 + Math.random() * 1800, function () {
        if (Date.now() - seen > 3500) { b.px = Math.random() * 900 - 260; b.py = 120 + Math.random() * 560; b.look(); }
        b.idle();
      });
    },
  };
  function mood(el, m) { el.dataset.mood = m; }
  function again(el, cls) { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function label(x, y, text, cls) {
    var w = 0;
    for (var i = 0; i < text.length; i++) w += /[ -~]/.test(text[i]) ? 13.5 : 22.5;
    w += 40;
    return '<g class="t-tag ' + (cls || '') + '" transform="translate(' + x + ' ' + y + ')"><g><rect x="' + -w / 2 + '" y="-25" width="' + w + '" height="50" rx="25"/><text y="9" text-anchor="middle">' + text + '</text></g></g>';
  }

  var TOYS = {};

  /* 어디까지 맡길까 — 틀린 답은 맞는 답과 똑같이 생겼다. 한 명만 눈을 피한다 */
  TOYS.trust = function (b) {
    var html = '', n = 0;
    for (var r = 0; r < 3; r++) for (var c = 0; c < 4; c++) html += bot({ x: 104 + c * 158, y: 142 + r * 224, s: 1.02, act: (++n) + '번째', cls: 't-suspect' });
    b.draw(html + '<g class="t-top"></g>');
    var all = b.$$('.t-suspect'), liar = 6, lock = false;
    var deal = function (first) {
      liar = first ? 6 : (liar + 1 + Math.random() * 11 | 0) % 12;
      all.forEach(function (el, i) { mood(el, i === liar ? 'shy' : 'look'); el.classList.remove('hop', 'no'); });
      b.look(); lock = false;
    };
    deal(true);
    b.tap('.t-suspect', function (el) {
      if (lock) return;
      var i = all.indexOf(el), top = b.$('.t-top'), o = b.bots[i];
      top.innerHTML = '';
      if (i !== liar) { again(el, 'no'); b.add(label(o.cx, o.cy - 118, '저는 진짜예요'), top); b.later(1100, function () { top.innerHTML = ''; }); return; }
      lock = true;
      b.add(label(o.cx, o.cy - 118, '들켰다', 'hot'), top);
      all.forEach(function (x, k) { if (k !== liar) mood(x, 'joy'); });
      again(el, 'hop');
      b.later(1900, function () { top.innerHTML = ''; deal(); });
    });
  };

  /* 일 시키는 법 — 빠진 말은 짐작으로 채워진다. 네 가지를 켤수록 화살이 모인다 */
  TOYS.prompt = function (b) {
    var names = ['목적', '자료', '조건', '완료 기준'], rings = [[282, 'k'], [222, 'w'], [162, 'k'], [102, 'w'], [44, 'hot']];
    b.draw('<g transform="translate(362 318)"><g class="t-target">' + rings.map(function (r) { return '<circle r="' + r[0] + '" class="' + r[1] + '"/>'; }).join('') + '</g><g class="t-shots"></g></g>' +
      bot({ x: 92, y: 560, s: 1.05, arms: 'down' }) +
      names.map(function (t, i) {
        var w = [96, 96, 96, 150][i], x = [178, 286, 394, 502][i];
        return '<g class="t-chip" role="button" tabindex="0" aria-pressed="false" aria-label="' + t + '" transform="translate(' + x + ' 636)"><rect width="' + w + '" height="56" rx="28"/><text x="' + w / 2 + '" y="37" text-anchor="middle">' + t + '</text></g>';
      }).join(''));
    var chips = b.$$('.t-chip'), shots = b.$('.t-shots'), me = b.$('.bot'), seed = 7;
    var rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var fire = function (n) {
      var spread = [268, 178, 108, 56, 12][n];
      shots.innerHTML = '';
      for (var i = 0; i < 7; i++) {
        var a = i / 7 * 6.283 + rnd() * .9, d = spread * (n === 4 ? rnd() : .45 + rnd() * .55);
        b.add('<g transform="translate(' + (Math.cos(a) * d).toFixed(0) + ' ' + (Math.sin(a) * d).toFixed(0) + ')"><g class="t-arrow" style="--i:' + i + '"><path class="o" d="M0 0 L-76 76 M-52 52 h-28 M-52 52 v28 M-68 68 h-28 M-68 68 v28"/><path class="i" d="M0 0 L-76 76 M-52 52 h-28 M-52 52 v28 M-68 68 h-28 M-68 68 v28"/></g></g>', shots);
      }
      mood(me, n === 4 ? 'joy' : 'look');
      if (n === 4) again(me, 'hop');
    };
    fire(b.mini ? 3 : 0);
    if (b.mini) return;
    b.tap('.t-chip', function (el) {
      el.setAttribute('aria-pressed', String(el.getAttribute('aria-pressed') !== 'true'));
      fire(chips.filter(function (c) { return c.getAttribute('aria-pressed') === 'true'; }).length);
    });
  };

  /* 바이브 코딩이란 — 말 한마디에 모양이 바뀐다 */
  TOYS.intro = function (b) {
    var words = [['big', '더 크게', 96, 70], ['round', '동그랗게', 566, 118], ['hat', '모자 씌워 줘', 128, 210], ['red', '빨갛게', 588, 262], ['three', '셋으로 늘려 줘', 128, 640], ['dance', '춤춰 봐', 560, 640]];
    b.draw('<g class="t-star" transform="translate(340 400)">' +
      '<g class="t-side" transform="translate(-196 60)">' + bot({ s: 1.15 }) + '</g><g class="t-side" transform="translate(196 60)">' + bot({ s: 1.15 }) + '</g>' +
      '<g class="t-size"><g class="t-dance">' + bot({ s: 2.1, arms: 'down', extra: '<g class="t-hat"><path class="c2" d="M-46 -78 L0 -168 L46 -78 z"/><circle class="w" cx="0" cy="-170" r="13"/><path class="t-hatline" d="M-29 -108 q29 12 58 0"/></g>' }) + '</g></g></g>' +
      words.map(function (w) { return '<g class="t-word" role="button" tabindex="0" aria-pressed="false" data-w="' + w[0] + '" aria-label="' + w[1] + '">' + label(w[2], w[3], w[1]) + '</g>'; }).join(''));
    // 양옆의 둘은 감싼 g 에서 옮기므로 눈길 계산에 쓸 자리를 따로 적는다
    b.bots[0].cx = 144; b.bots[1].cx = 536; b.bots[0].cy = b.bots[1].cy = 460; b.bots[2].cx = 340; b.bots[2].cy = 400;
    b.look();
    var star = b.$('.t-star');
    if (b.mini) star.classList.add('hat');
    b.tap('.t-word', function (el) {
      var on = el.getAttribute('aria-pressed') !== 'true';
      el.setAttribute('aria-pressed', String(on));
      star.classList.toggle(el.dataset.w, on);
      again(b.$('.t-size'), 'pop');
    });
  };

  /* 설치 — 엔터를 누르면 잠에서 깨어 파일을 만든다 */
  TOYS.setup = function (b) {
    var files = ['hello.html', 'timer.html', '회의록.md', 'report.html', 'unit.html'], spots = [[138, 330, -13], [560, 250, 11], [196, 146, -7], [430, 96, 6], [330, 236, -2]], n = 0;
    b.draw('<g class="t-files"></g><g class="t-key" role="button" tabindex="0" aria-label="엔터 키"><rect class="k" x="140" y="470" width="440" height="222" rx="40"/><g class="t-cap"><rect class="w" x="164" y="452" width="392" height="190" rx="30"/><path class="t-enter" d="M448 500 v52 h-150 m34 -34 l-36 34 l36 34"/></g></g>' +
      '<g class="t-rider">' + bot({ x: 250, y: 372, s: 1.12, mood: b.mini ? 'look' : 'sleep' }) + '</g><g class="t-zzz"><text x="332" y="270">z</text><text x="366" y="232">z</text><text x="406" y="184">z</text></g>');
    var me = b.$('.bot'), key = b.$('.t-key'), out = b.$('.t-files'), rider = b.$('.t-rider');
    var file = function (i) {
      var s = spots[i], w = 176;
      return b.add('<g transform="translate(' + s[0] + ' ' + s[1] + ') rotate(' + s[2] + ')"><g class="t-file"><path class="w" d="M' + -w / 2 + ' -62 h' + (w - 34) + ' l34 34 v90 h' + -w + ' z"/><path class="c2" d="M' + (w / 2 - 34) + ' -62 v34 h34 z"/><text y="22" text-anchor="middle">' + files[i] + '</text></g></g>', out);
    };
    if (b.mini) { file(0); file(1); file(3); b.$('.t-zzz').remove(); return; }
    b.tap('.t-key, .bot', function () {
      again(key, 'down');
      again(rider, 'hop');
      mood(me, 'look');
      if (b.$('.t-zzz')) b.$('.t-zzz').remove();
      if (n === files.length) { out.innerHTML = ''; n = 0; mood(me, 'joy'); return; }
      file(n++);
    });
  };

  /* 워크숍 — 웨이퍼를 누르면 불량 무늬가 물결처럼 바뀐다 */
  TOYS.workshop = function (b) {
    var S = 40, R = 292, cx = 366, cy = 330, dies = [], html = '';
    for (var y = -7; y <= 7; y++) for (var x = -7; x <= 7; x++) {
      if (Math.hypot(Math.abs(x) * S + 19, Math.abs(y) * S + 19) > R - 8) continue;
      dies.push([x, y]);
      html += '<rect class="t-die" x="' + (x * S - 18) + '" y="' + (y * S - 18) + '" width="36" height="36" rx="6"/>';
    }
    var kinds = [
      ['가장자리', function (x, y) { return Math.hypot(x, y) > 5.5 && h(x, y) > .12; }],
      ['긁힘', function (x, y) { return Math.abs(y - (x * .55 + Math.sin(x * .6) * 1.1 - .6)) < .75 && x > -6; }],
      ['가운데', function (x, y) { return Math.hypot(x - .4, y + .3) < 2.7 && h(x, y) > .08; }],
      ['도넛', function (x, y) { var d = Math.hypot(x, y); return d > 2.6 && d < 4.3 && h(x, y) > .14; }],
      ['여기저기', function (x, y) { return h(x, y) > .84; }],
    ], k = 0;
    function h(x, y) { var v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); }
    b.draw('<g transform="translate(' + cx + ' ' + cy + ')"><g class="t-wafer" role="button" tabindex="0" aria-label="웨이퍼"><circle r="' + (R + 14) + '" class="k"/><path class="c" d="M-17 ' + (R + 16) + ' a17 17 0 0 1 34 0 z"/>' + html + '</g></g>' + bot({ x: 96, y: 596, s: 1.06, arms: 'down' }) + '<g class="t-top"></g>');
    var els = b.$$('.t-die');
    var paint = function (ox, oy, tell) {
      els.forEach(function (el, i) { var d = dies[i]; el.style.transitionDelay = (Math.hypot(d[0] - ox, d[1] - oy) * 42).toFixed(0) + 'ms'; el.classList.toggle('bad', kinds[k][1](d[0], d[1])); });
      if (tell) { b.$('.t-top').innerHTML = ''; b.add(label(540, 664, kinds[k][0], 'hot'), b.$('.t-top')); }
    };
    paint(0, 0, !b.mini);
    b.tap('.t-wafer', function (el, e) {
      var p = e.clientX ? b.at(e) : { x: cx, y: cy };
      k = (k + 1) % kinds.length;
      paint((p.x - cx) / S, (p.y - cy) / S, true);
      again(b.$('.bot'), 'hop');
    });
  };

  /* UI/UX — 얼굴이 화면 부품으로 되어 있다. 누르면 이름을 말한다 */
  TOYS['ui-ux'] = function (b) {
    b.draw('<g transform="translate(348 366)"><g class="t-face">' +
      '<rect class="k" x="-236" y="-262" width="472" height="560" rx="52"/><rect class="w" x="-222" y="-248" width="444" height="532" rx="40"/>' +
      part('탭', 0, -248, '<path class="c3" d="M-222 40 a40 40 0 0 1 40 -40 h364 a40 40 0 0 1 40 40 v46 h-444 z"/><rect class="k" x="-190" y="24" width="112" height="46" rx="12"/><rect class="c2" x="-62" y="40" width="82" height="14" rx="7"/><rect class="c2" x="44" y="40" width="82" height="14" rx="7"/>') +
      part('라디오 버튼', -96, -70, '<circle class="t-ring" r="58"/><circle class="k t-dot" r="27"/>') +
      part('라디오 버튼', 96, -70, '<circle class="t-ring" r="58"/><circle class="k t-dot" r="27"/>') +
      part('배지', 176, -160, '<circle class="hot" r="34"/><text y="12" text-anchor="middle" class="t-badge">3</text>') +
      part('스위치', 0, 36, '<rect class="t-sw" x="-54" y="-29" width="108" height="58" rx="29"/><circle class="w t-knob" cx="-25" r="22"/>') +
      part('슬라이더', 0, 138, '<path class="t-track" d="M-130 0 q130 0 260 0"/><path class="t-fill" d="M-130 0 q130 0 260 0"/><circle class="k t-grip" cx="-40" r="25"/>') +
      part('주 버튼', 0, 236, '<rect class="c2" x="-116" y="-30" width="232" height="62" rx="16"/><text y="12" text-anchor="middle" class="t-btn">확인</text>') +
      '</g></g><g class="t-top"></g>');
    function part(name, x, y, html) { return '<g class="t-part" role="button" tabindex="0" data-n="' + name + '" aria-label="' + name + '" transform="translate(' + x + ' ' + y + ')"><g>' + html + '</g></g>'; }
    var dots = b.$$('.t-dot'), at = [[252, 296], [444, 296]], smile = 0, top = b.$('.t-top');
    b.look = function () {
      dots.forEach(function (d, i) { var dx = b.px - at[i][0], dy = b.py - at[i][1], l = Math.hypot(dx, dy) || 1, r = Math.min(24, l / 9); d.setAttribute('transform', 'translate(' + (dx / l * r).toFixed(1) + ' ' + (dy / l * r).toFixed(1) + ')'); });
    };
    b.look();
    var bend = function () { ['.t-track', '.t-fill'].forEach(function (s) { b.$(s).setAttribute('d', 'M-130 ' + -smile / 2 + ' q130 ' + smile * 2 + ' 260 0'); }); var t = [.35, .55, .72][smile / 28] || .35; b.$('.t-grip').setAttribute('cx', (-130 + 260 * t).toFixed(0)); b.$('.t-grip').setAttribute('cy', (-smile / 2 + 4 * smile * t * (1 - t)).toFixed(0)); };
    if (b.mini) { smile = 28; bend(); b.$('.t-part[data-n="스위치"]').classList.add('on'); return; }
    bend();
    var spot = { '탭': [348, 66], '라디오 버튼': [348, 226], '배지': [560, 140], '스위치': [348, 462], '슬라이더': [348, 576], '주 버튼': [348, 678] };
    b.tap('.t-part', function (el) {
      var n = el.dataset.n, s = spot[n];
      again(el.firstElementChild, 'pop');
      if (n === '스위치') el.classList.toggle('on');
      if (n === '슬라이더') { smile = (smile + 28) % 84; bend(); }
      if (n === '배지') el.querySelector('text').textContent = (+el.querySelector('text').textContent % 9) + 1;
      top.innerHTML = '';
      b.add(label(s[0], s[1], n, 'hot'), top);
    });
  };

  /* 슬라이드 — 잔뜩 욱여넣은 장에서 하나씩 걷어 낸다 */
  TOYS['making-slides'] = function (b) {
    function junk(x, y, r, html) { return '<g class="t-junk" role="button" tabindex="0" aria-label="지우기" transform="translate(' + x + ' ' + y + ') rotate(' + r + ')"><g>' + html + '</g></g>'; }
    var line = function (w) { return '<rect class="k" x="0" y="-9" width="' + w + '" height="18" rx="4"/>'; };
    b.draw(bot({ x: 344, y: 172, s: 1.5 }) + '<g transform="translate(344 418) rotate(-4)"><rect class="k" x="-296" y="-190" width="592" height="394" rx="18"/><rect class="w" x="-280" y="-174" width="560" height="362" rx="8"/>' +
      '<g class="t-one"><text y="-18" text-anchor="middle">한 장에</text><text y="58" text-anchor="middle">한 문장</text></g><g class="t-mess">' +
      junk(-256, -140, 0, line(300)) + junk(-256, -106, 0, line(248)) + junk(-256, -72, 0, line(282)) + junk(-256, -38, 0, line(196)) +
      junk(168, -88, 9, '<path class="hot" d="M0 -84 l20 34 38 -12 -8 39 37 16 -34 21 14 37 -40 -4 -14 38 -26 -30 -34 22 1 -40 -39 -8 28 -28 -22 -34 39 5 z"/><text y="2" text-anchor="middle" class="t-wow">매우</text><text y="30" text-anchor="middle" class="t-wow">중요!!</text>') +
      junk(-186, 72, -5, '<circle class="c2" r="66"/><path class="k" d="M0 0 V-66 A66 66 0 0 1 57 33 z"/><path class="c3" d="M0 0 L57 33 A66 66 0 0 1 -10 65 z"/>') +
      junk(-6, 66, 3, '<rect class="c2" x="-66" y="6" width="28" height="56"/><rect class="k" x="-30" y="-30" width="28" height="92"/><rect class="c2" x="6" y="-12" width="28" height="74"/><rect class="k" x="42" y="-54" width="28" height="116"/>') +
      junk(176, 104, -4, '<g class="t-tbl"><rect class="k" x="-78" y="-50" width="156" height="100" rx="6"/><path d="M-78 -17 h156 M-78 16 h156 M-26 -50 v100 M26 -50 v100"/></g>') +
      '</g></g><g class="t-hands"><rect class="k" x="196" y="206" width="50" height="58" rx="22" transform="rotate(-4 221 235)"/><rect class="k" x="442" y="190" width="50" height="58" rx="22" transform="rotate(-4 467 219)"/></g>');
    var me = b.$('.bot'), left = b.$$('.t-junk'), one = b.$('.t-one');
    if (b.mini) return;
    mood(me, 'dizzy');
    b.tap('.t-junk', function (el) {
      if (el.classList.contains('gone')) return;
      el.classList.add('gone');
      var n = left.filter(function (x) { return !x.classList.contains('gone'); }).length;
      mood(me, n > 4 ? 'dizzy' : n ? 'look' : 'joy');
      again(me, 'nod');
      if (!n) { one.classList.add('on'); b.later(3600, function () { one.classList.remove('on'); left.forEach(function (x) { x.classList.remove('gone'); }); mood(me, 'dizzy'); }); }
    });
  };

  /* Git — 무너진 탑을 잘 되던 때로 되돌린다 */
  TOYS.github = function (b) {
    // 조각마다 [처음 나오는 시점, 자리, 무너진 자리]
    var P = [
      [0, 'M-120 0 h240 v-86 h-240 z', 'k', 'translate(24 0) rotate(0)'],
      [1, 'M-96 -86 h192 v-86 h-192 z', 'w', 'translate(-150 70) rotate(-22)'],
      [2, 'M-72 -172 h144 v-86 h-144 z', 'k', 'translate(196 176) rotate(38)'],
      [3, 'M-104 -258 L0 -356 L104 -258 z', 'c2', 'translate(20 172) rotate(172)'],
      [4, 'M-6 -350 h12 v-92 h-12 z M6 -442 l74 26 l-74 26 z', 'c2', 'translate(-206 396) rotate(-96)'],
    ], T = 6, X = function (i) { return 118 + i * 96; };
    b.draw('<path class="t-ground" d="M-900 540 H1500"/><g transform="translate(400 536)">' + P.map(function (p) { return '<g class="t-blk"><path class="' + p[2] + '" d="' + p[1] + '"/></g>'; }).join('') + '</g>' + bot({ x: 100, y: 436, s: 1.06 }) +
      '<g class="t-time"><path class="t-rail" d="M' + X(0) + ' 612 H' + X(5) + '"/>' + [0, 1, 2, 3, 4, 5].map(function (i) { return '<circle class="t-stop" cx="' + X(i) + '" cy="612" r="13"/>'; }).join('') +
      '<g class="t-grab" role="slider" tabindex="0" aria-label="시점" aria-valuemin="1" aria-valuemax="6" aria-valuenow="6"><circle class="k" r="34"/><path d="M-6 -11 l-11 11 l11 11 M6 -11 l11 11 l-11 11"/></g></g><g class="t-top"></g>');
    var blk = b.$$('.t-blk'), grab = b.$('.t-grab'), me = b.$('.bot'), now = -1, names = ['첫 버전', '표 추가', '그래프 추가', '지붕 완성', '깃발까지', '여기서 무너짐'];
    var go = function (i) {
      i = Math.max(0, Math.min(5, i));
      grab.setAttribute('transform', 'translate(' + X(i) + ' 612)');
      if (i === now) return;
      now = i;
      grab.setAttribute('aria-valuenow', i + 1);
      grab.setAttribute('aria-valuetext', names[i]);
      blk.forEach(function (el, k) { el.setAttribute('class', 't-blk' + (P[k][0] > i ? ' no' : '')); el.style.transform = i === 5 ? P[k][3].replace(/translate\((-?\d+) (-?\d+)\) rotate\((-?\d+)\)/, 'translate($1px,$2px) rotate($3deg)') : ''; });
      mood(me, i === 5 ? 'dizzy' : i === 4 ? 'joy' : 'look');
      if (!b.mini) { b.$('.t-top').innerHTML = ''; b.add(label(Math.min(572, Math.max(150, X(i))), 684, names[i], i === 5 ? 'hot' : ''), b.$('.t-top')); }
    };
    go(b.mini ? 4 : 5);
    if (b.mini) return;
    var drag = false, to = function (e) { go(Math.round((b.at(e).x - X(0)) / 96)); };
    b.$('.t-time').addEventListener('pointerdown', function (e) { drag = true; b.$('.t-time').setPointerCapture(e.pointerId); to(e); e.preventDefault(); });
    b.$('.t-time').addEventListener('pointermove', function (e) { if (drag) to(e); });
    ['pointerup', 'pointercancel'].forEach(function (t) { b.$('.t-time').addEventListener(t, function () { drag = false; }); });
    grab.addEventListener('keydown', function (e) { var d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (d) { go(now + d); e.preventDefault(); e.stopPropagation(); } });
  };

  /* 긴 작업 — 말이 쌓일수록 처음 한 말이 묻힌다 */
  TOYS.context = function (b) {
    var said = ['엑셀 말고 웹페이지로', '표도 넣어 줘', '아니, 그거 말고', '색은 파랑으로', '7월 것만', '다시 전체로', '제목 바꿔 줘', '그래프 하나 더', '아까 그 파일', '왜 안 되지?', '한 번만 더'], n = 0;
    b.draw(bot({ x: 344, y: 446, s: 2.2 }) + '<path class="c2" d="M-2 640 h692 v400 h-692 z"/><path class="k" d="M-30 624 h748 a13 13 0 0 1 0 26 h-748 a13 13 0 0 1 0 -26 z"/><g class="t-pile" role="button" tabindex="0" aria-label="말 하나 더 쌓기"><rect x="60" y="120" width="560" height="520" fill="transparent"/></g><g class="t-top"></g>');
    var pile = b.$('.t-pile'), me = b.$('.bot');
    var put = function () {
      var i = n++, first = i === 0, y = 604 - i * 43, x = 344 + (i % 2 ? 1 : -1) * (12 + (i * 37) % 34), r = ((i * 53) % 9) - 4;
      b.add('<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ')"><g class="t-note' + (first ? ' first' : '') + '"><rect x="-196" y="-24" width="392" height="46" rx="8"/><text y="9" text-anchor="middle">' + said[i] + '</text></g></g>', pile);
      if (n > 7) mood(me, 'dizzy');
    };
    var clear = function () { b.$$('.t-note').forEach(function (el, i) { if (!i) return; el.style.setProperty('--x', (i % 2 ? 1 : -1) * 900 + 'px'); el.classList.add('fly'); }); b.later(520, function () { b.$$('.t-pile > g').slice(1).forEach(function (g) { g.remove(); }); n = 1; mood(me, 'joy'); }); };
    for (var i = 0; i < (b.mini ? 6 : 3); i++) put();
    if (b.mini) return;
    b.tap('.t-pile', function () { if (n < said.length) put(); else clear(); });
  };

  /* 노하우 — 설명서 한 장을 주면 제각각이던 동작이 맞는다 */
  TOYS['agent-skills'] = function (b) {
    b.draw('<g class="t-crew">' + [0, 1, 2].map(function (i) { return '<g class="t-m" style="--i:' + i + '">' + bot({ x: 132 + i * 212, y: 508, s: 1.36, arms: 'up', cls: 'm' + i }) + '</g>'; }).join('') + '</g>' +
      '<g class="t-sheet" role="button" tabindex="0" aria-label="설명서 주기"><g><rect class="k" x="226" y="46" width="232" height="246" rx="14"/><rect class="w" x="238" y="58" width="208" height="222" rx="6"/><rect class="c2" x="318" y="30" width="48" height="50" rx="10"/><text x="342" y="128" text-anchor="middle">SKILL.md</text>' +
      '<path class="t-steps" d="M264 164 h12 M292 164 h126 M264 200 h12 M292 200 h98 M264 236 h12 M292 236 h112"/></g></g>');
    var crew = b.$('.t-crew'), sheet = b.$('.t-sheet');
    var set = function (on) { crew.classList.toggle('sync', on); sheet.classList.toggle('on', on); b.$$('.bot').forEach(function (el) { mood(el, on ? 'joy' : 'look'); }); };
    if (b.mini) { set(true); return; }
    b.tap('.t-sheet', function () { set(!crew.classList.contains('sync')); });
  };

  /* herdr — 무리 속에서 손 든 한 마리를 찾아간다 */
  TOYS.herdr = function (b) {
    var at = [[84, 262, .78], [296, 214, .72], [596, 236, .78], [196, 420, .98], [442, 400, 1], [66, 590, 1.12], [322, 610, 1.18], [580, 584, 1.14]], who = 4;
    var wool = '<path class="w" d="M-66 -34 a34 34 0 0 1 22 -48 a38 38 0 0 1 60 -18 a36 36 0 0 1 50 28 a34 34 0 0 1 10 54 a34 34 0 0 1 -14 52 a36 36 0 0 1 -52 26 a38 38 0 0 1 -56 -8 a34 34 0 0 1 -32 -42 a34 34 0 0 1 12 -44 z"/>';
    b.draw('<path class="t-hill" d="M-900 330 q560 -170 1180 -110 t1300 60 v1100 h-2480 z"/>' + at.map(function (p, i) {
      return '<g class="t-sheep" role="button" tabindex="0" aria-label="' + (i + 1) + '번째" style="--i:' + i + '"><g class="t-walk"><g transform="translate(' + p[0] + ' ' + p[1] + ') scale(' + p[2] + ')"><g class="t-jump"><rect class="k" x="-34" y="52" width="20" height="40" rx="9"/><rect class="k" x="16" y="52" width="20" height="40" rx="9"/>' + wool + '</g></g>' + bot({ x: p[0] + 6 * p[2], y: p[1] + 2 * p[2], s: p[2] * .62, cls: 'nolegs' }) + '</g></g>';
    }).join('') + '<g class="t-top"></g>');
    var all = b.$$('.t-sheep'), top = b.$('.t-top');
    var call = function (i) { who = i; top.innerHTML = ''; b.add('<g transform="translate(' + (at[i][0] + 66 * at[i][2]) + ' ' + (at[i][1] - 116 * at[i][2]) + ')"><g class="t-ask"><path class="k" d="M-38 -40 h76 a18 18 0 0 1 18 18 v44 a18 18 0 0 1 -18 18 h-44 l-26 26 v-26 h-6 a18 18 0 0 1 -18 -18 v-44 a18 18 0 0 1 18 -18 z"/><text y="18" text-anchor="middle">?</text></g></g>', top); };
    call(4);
    b.tap('.t-sheep', function (el) {
      var i = all.indexOf(el);
      again(el, 'hop');
      if (i !== who) return;
      top.innerHTML = '';
      mood(b.bots[i].el, 'joy');
      b.later(1100, function () { mood(b.bots[i].el, 'look'); call((who + 1 + Math.random() * 7 | 0) % 8); });
    });
  };

  /* 맛보기 — 이것저것 다 해 본다 */
  TOYS['use-cases'] = function (b) {
    var things = ['<rect class="w" x="-40" y="-52" width="80" height="104" rx="8"/><path class="t-l" d="M-22 -24 h44 M-22 0 h44 M-22 24 h26"/>', '<rect class="k" x="-48" y="-40" width="96" height="84" rx="10"/><path class="t-lw" d="M-26 22 v-20 M0 22 v-40 M26 22 v-30"/>', '<circle class="w" r="50"/><path class="t-l" d="M0 -26 V0 L20 14"/>', '<rect class="k" x="-46" y="-24" width="92" height="72" rx="8"/><rect class="w" x="-54" y="-44" width="108" height="30" rx="8"/><path class="t-lw" d="M0 -14 v62"/>', '<rect class="w" x="-50" y="-38" width="100" height="76" rx="8"/><path class="t-l" d="M-50 -10 h100 M-16 -38 v76 M18 -38 v76"/>'];
    b.draw(things.map(function (t, i) { return '<g class="t-orbit" style="--i:' + i + '"><g>' + t + '</g></g>'; }).join('') + bot({ x: 344, y: 510, s: 2, arms: 'up' }));
  };
  /* 필름 — 화면 속에서 연기한다 */
  TOYS.film = function (b) {
    b.draw('<rect class="k" x="24" y="120" width="640" height="440" rx="34"/><rect class="c2" x="48" y="144" width="592" height="392" rx="16"/><g class="t-act">' + bot({ x: 344, y: 352, s: 1.6, arms: 'up' }) + '</g><path class="t-lw" d="M84 502 h520"/><path class="t-l" d="M84 502 h210"/><circle class="w" cx="294" cy="502" r="17"/><path class="k" d="M230 560 h228 l40 80 h-308 z"/>');
  };

  /* 본문에서 표정으로 거드는 친구 하나 — <div class="toy" data-toy="bot" data-mood="joy" data-arms="up"> */
  TOYS.bot = function (b) {
    b.svg.setAttribute('viewBox', '0 0 260 260');
    b.vw = b.vh = 260;
    b.draw(bot({ x: 130, y: 128, s: 1.12, mood: b.el.dataset.mood, arms: b.el.dataset.arms, act: '친구' }));
    b.tap('.bot', function (el) { again(el, 'hop'); });
  };

  /* ───────── 켜고 끄기 ───────── */
  var boards = [], seen = 0;
  document.addEventListener('pointermove', function (e) {
    seen = Date.now();
    boards.forEach(function (b) { if (!b.on) return; var p = b.at(e); b.px = p.x; b.py = p.y; if (!b.wait) { b.wait = true; requestAnimationFrame(function () { b.wait = false; b.look(); }); } });
  }, { passive: true });
  window.Toys = {
    names: Object.keys(TOYS),
    mount: function (el, opt) {
      var name = el.dataset.toy;
      if (!TOYS[name]) return null;
      var b = new Board(el, opt && opt.mini);
      b.svg.classList.add('toy-' + name);
      TOYS[name](b);
      boards.push(b);
      return b;
    },
  };
})();
