/*
 * 덱 공용 동작 — assets/slides.css 와 짝. 부품 견본은 docs/slides.html.
 *
 * 붙이는 법: <head> 에서 theme.js 다음에 이 파일을 부르고, 본문 끝에서 reveal.js 를 부른다. 시작 코드는 쓰지 않는다.
 *   <script src="../assets/theme.js"></script>
 *   <script src="../assets/slides.js"></script>
 *   …
 *   <script src="../vendor/reveal/reveal.js"></script>
 *   <script src="../vendor/reveal/notes.js"></script>
 *
 * 화면 두 가지를 고른다. 폰이나 태블릿을 세로로 들면 읽기 화면, 나머지는 슬라이드. 버튼으로 바꾸면 그 선택을 기억한다.
 *   slides  reveal.js 가 1280×720 슬라이드로 보여 준다. 아래 해설 칸에 <aside class="notes"> 가 나온다.
 *   read    reveal.js 를 쓰지 않는다. 장을 세로로 잇고 해설을 본문으로 보여 준다.
 *           window.Reveal 자리에 같은 이름의 함수를 둬서 실시간 Q&A(qa.js)와 덱 스크립트가 그대로 돈다.
 *
 * 이 파일이 알아서 하는 것
 *   .toy        보이는 동안만 장난감을 움직인다 (assets/toys.js)
 *   .flood      덱 색이 화면 끝까지 번진다. .shout 의 문장은 한 낱말씩, .num 의 숫자는 세면서 나온다
 *   .ask        보기를 고르면 답이 열린다. 슬라이드에서는 → 로도 열린다. 발표 중이면 qa.js 가 표를 모아 준다
 *   움직임      처음에는 켜져 있다. 사내 VDI 가 '애니메이션 줄이기'를 강제해서 그 설정은 보지 않는다.
 *               아래 막대나 M 으로 끄면 홈과 모든 덱에서 꺼진다 (저장 이름 vibe-motion)
 *
 * 덱에서 쓰는 것
 *   Slides.enter('id', fn, leave)   그 장이 화면에 나올 때마다 fn(section), 벗어나면 leave(section) — 두 화면 모두에서 부른다
 *   Slides.view              'slides' | 'read'
 *   주소: ?view=read|slides · ?present(발표자, 항상 슬라이드) · #/3 또는 #/id
 *   Slides.still             움직임을 끈 사람이면 true
 * 단축키: ← → 넘기기 · N 해설 · R 읽기 화면 · T 테마 · M 움직임 · F 전체화면 · Esc 모든 장 보기
 */
(function () {
  'use strict';
  var root = document.documentElement;
  var query = new URLSearchParams(location.search);
  var HOME = document.currentScript.src.replace(/assets\/slides\.js.*$/, '');
  var PRESENT = query.has('present');
  var PRINT = query.has('print-pdf') || query.get('view') === 'print';
  var FRAME = query.has('receiver'); // reveal 발표자 창(S 키)이 미리 보기로 여는 iframe
  function load(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, v); } catch (_) {} }
  function pick(v) { return v === 'read' || v === 'slides' ? v : null; }

  var upright = window.matchMedia('(max-width: 900px) and (orientation: portrait)').matches; // 세로로 든 폰과 태블릿
  var view = PRESENT || PRINT || FRAME ? 'slides' : pick(query.get('view')) || pick(load('vibe-view')) || (upright ? 'read' : 'slides');
  root.setAttribute('data-view', view);
  // 혼자 읽는 사람이 대부분이라 해설은 켠 채로 시작한다. 발표자 화면에서는 끈다
  var notesOn = !PRESENT && !FRAME && load('vibe-notes') !== 'off';
  root.setAttribute('data-notes', notesOn ? 'on' : 'off');
  var still = PRINT || load('vibe-motion') === 'off';
  root.toggleAttribute('data-still', still);

  var sections = [];
  var current = -1;
  var ready = false;
  var entering = {};
  var $ = function (s, el) { return (el || document).querySelector(s); };

  /* ───────── 읽기 화면용 Reveal ───────── */
  var listeners = {};
  function emit(type, data) { (listeners[type] || []).slice().forEach(function (fn) { fn(data || {}); }); }
  function listen(type, fn) { (listeners[type] = listeners[type] || []).push(fn); }
  var reader = {
    on: listen, addEventListener: listen,
    off: function (type, fn) { listeners[type] = (listeners[type] || []).filter(function (f) { return f !== fn; }); },
    isReady: function () { return ready; },
    getIndices: function () { return { h: Math.max(0, current), v: 0 }; },
    getCurrentSlide: function () { return sections[current]; },
    getSlides: function () { return sections; },
    getTotalSlides: function () { return sections.length; },
    slide: function (h) {
      var s = sections[Math.max(0, Math.min(sections.length - 1, h | 0))];
      if (s) { s.scrollIntoView({ block: 'start' }); setCurrent(sections.indexOf(s)); }
    },
    next: function () { reader.slide(current + 1); },
    prev: function () { reader.slide(current - 1); },
    layout: function () {}, sync: function () {}, configure: function () {},
    getConfig: function () { return {}; }, getScale: function () { return 1; }, isOverview: function () { return false; },
  };
  if (view === 'read') {
    // reveal.js 가 나중에 window.Reveal 에 자기를 넣으려 해도 무시한다
    Object.defineProperty(window, 'Reveal', { configurable: true, get: function () { return reader; }, set: function () {} });
  }
  function setCurrent(i) {
    if (i === current || i < 0) return;
    var prev = sections[current];
    current = i;
    if (!ready) return;
    try { history.replaceState(null, '', '#/' + (i + 1)); } catch (_) {}
    emit('slidechanged', { indexh: i, indexv: 0, currentSlide: sections[i], previousSlide: prev });
  }
  function startReader() {
    var hash = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    var target = /^\d+$/.test(hash) ? sections[hash - 1] : hash && document.getElementById(hash);
    // 화면 위쪽 3분의 1 지점에 걸린 장이 지금 읽는 장이다
    var find = function () {
      var line = innerHeight / 3, hit = 0;
      sections.forEach(function (s, i) { if (s.getBoundingClientRect().top <= line) hit = i; });
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) hit = sections.length - 1;
      setCurrent(hit);
    };
    if (target) target.scrollIntoView({ block: 'start' });
    find();
    ready = true;
    emit('ready', { indexh: current, currentSlide: sections[current] });
    var queued = false;
    addEventListener('scroll', function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; find(); });
    }, { passive: true });
    addEventListener('hashchange', function () {
      var h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
      var t = /^\d+$/.test(h) ? sections[h - 1] : document.getElementById(h);
      if (t) t.scrollIntoView({ block: 'start' });
    });
    // 그 장이 실제로 보일 때 움직임을 시작한다
    var seen = new IntersectionObserver(function (list) {
      list.forEach(function (e) { visit(e.target, e.isIntersecting); });
    }, { rootMargin: '-20% 0px -20% 0px' });
    sections.forEach(function (s) { if (entering[s.id] || s.querySelector('.toy')) seen.observe(s); });
  }

  /* ───────── 슬라이드 화면 ───────── */
  function startSlides() {
    if (!PRINT) {
      var bg = document.createElement('div');
      bg.className = 'flood-bg';
      $('.reveal').prepend(bg);
    }
    var arrive = function (e) { current = e.indexh; root.toggleAttribute('data-flood', isFlood(e.currentSlide)); syncAsk(e.currentSlide); visit(e.currentSlide, true); };
    Reveal.on('ready', function (e) { ready = true; arrive(e); });
    Reveal.on('slidechanged', function (e) { visit(e.previousSlide, false); arrive(e); });
    Reveal.on('fragmentshown', function (e) { if (e.fragment.matches('.tell-step')) tell(asks[e.fragment.closest('section').id], true); });
    Reveal.on('fragmenthidden', function (e) { if (e.fragment.matches('.tell-step')) tell(asks[e.fragment.closest('section').id], false); });
    Reveal.initialize({
      plugins: window.RevealNotes ? [RevealNotes] : [],
      width: 1280, height: 720, margin: 0, minScale: 0.15, maxScale: 3, center: false, display: 'flex',
      hash: true, hashOneBasedIndex: true, controls: false, progress: false, slideNumber: false,
      overview: false,              // 아래 setGrid 를 대신 쓴다
      pdfSeparateFragments: false,  // 인쇄는 한 장에 한 쪽
      transition: 'none', backgroundTransition: 'none', // 앞 장은 바로 비키고, 새 장의 내용이 차례로 들어온다
      scrollActivationWidth: null,
      keyboard: { 77: null, 78: null, 82: null }, // M, N, R 은 아래에서 따로 쓴다
    });
    // 해설 글의 왼쪽 끝을 슬라이드 제목에 맞춘다
    var fit = function () { root.style.setProperty('--dock-w', Math.max(640, Math.round(Reveal.getScale() * 1136)) + 'px'); };
    new ResizeObserver(function () { Reveal.layout(); fit(); if (grid) sizeGrid(); }).observe($('.reveal'));
    $('.reveal .slides').addEventListener('click', function (e) {
      if (!grid) return;
      e.preventDefault();
      e.stopPropagation();
      var s = e.target.closest('.slides > section');
      if (s) { Reveal.slide(sections.indexOf(s)); setGrid(false); }
    }, true);
  }

  /* 모든 장 보기 — reveal.js 의 전체 보기는 장을 한 줄로 늘어놓아 스무 장이면 읽을 수 없다. 바둑판으로 놓는다 */
  var grid = false, cols = 4;
  function sizeGrid() {
    var w = $('.reveal').clientWidth;
    cols = Math.max(2, Math.min(6, Math.round(w / 330)));
    root.style.setProperty('--cols', cols);
    root.style.setProperty('--z', ((w - 48 - (cols - 1) * 18) / cols / 1280).toFixed(4));
  }
  function setGrid(on) {
    if (view !== 'slides' || PRINT || on === grid) return;
    grid = on;
    if (on) sizeGrid();
    root.toggleAttribute('data-grid', on);
    noBtn.setAttribute('aria-expanded', String(on));
    if (on) sections[current].scrollIntoView({ block: 'center' });
    else { $('.reveal').scrollTop = 0; Reveal.layout(); }
  }
  function moveGrid(by) {
    Reveal.slide(Math.max(0, Math.min(sections.length - 1, current + by)));
    sections[current].scrollIntoView({ block: 'nearest' });
  }

  function visit(section, on) {
    if (!section) return;
    if (section.toys) section.toys.forEach(function (t) { t[on ? 'start' : 'stop'](); });
    if (on && !still && view === 'slides') section.querySelectorAll('.n [data-to]').forEach(count);
    if (entering[section.id]) entering[section.id].forEach(function (pair) { if (pair[on ? 0 : 1]) pair[on ? 0 : 1](section); });
  }

  /* ───────── 큰 장면과 등장 ───────── */
  function isFlood(s) { return Boolean(s) && s.matches('.cover, .flood'); }
  function count(el) {
    var to = parseFloat(el.dataset.to), digits = (el.dataset.to.split('.')[1] || '').length, t0 = performance.now(), ms = 900;
    (function step(now) {
      var k = Math.min(1, Math.max(0, (now - t0) / ms));
      el.textContent = (to * (1 - Math.pow(1 - k, 4))).toLocaleString('ko-KR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  /* 한 장의 내용이 읽는 순서대로 들어오게 번호를 매긴다. 표와 목록은 줄마다, 나머지는 덩어리마다 */
  var UNIT = '.stage > *, .stack > *, .rows > div, .steps > li, .list > li, .check > li, .turns > *, .go > a, .t tr, .judge, section > .foot, section > .sub, .cover > :not(h1, aside)';
  function stagger(section) {
    var n = 0;
    section.querySelectorAll(UNIT).forEach(function (el) {
      if (el.closest('aside') || el.querySelector('.rows > div, .steps > li, .list > li, .check > li, .turns > *, .go > a, .t tr') || el.matches('.stack')) return; // 안쪽 줄이 따로 움직인다
      if (el.parentElement.closest('[data-in]')) return;
      el.setAttribute('data-in', '');
      el.style.setProperty('--i', Math.min(12, n++ + (el.matches('.res') ? 3 : 0))); // AI 의 답은 한 박자 늦게
    });
    if (section.matches('.shout')) {
      var i = 0;
      var walk = document.createTreeWalker(section.querySelector('h2'), NodeFilter.SHOW_TEXT), nodes = [];
      while (walk.nextNode()) nodes.push(walk.currentNode);
      nodes.forEach(function (t) {
        var f = document.createDocumentFragment();
        t.textContent.split(/(\s+)/).forEach(function (w) {
          if (!w.trim()) return void f.append(w);
          var span = document.createElement('span');
          span.className = 'wd';
          span.style.setProperty('--i', i++);
          span.textContent = w;
          f.append(span);
        });
        t.replaceWith(f);
      });
    }
  }

  /* ───────── 먼저 맞혀 보기 ─────────
   * 혼자 볼 때는 고르는 순간 답이 열린다. 발표 중에는(live) 고른 것만 표시하고, 발표자가 → 를 누르면 모두에게 열린다 */
  var asks = {}, live = null;
  function addAsk(section) {
    var a = asks[section.id] = { id: section.id, el: section, opts: Array.prototype.slice.call(section.querySelectorAll('.opt, [data-opt]')), mine: -1, told: false, votes: null };
    var says = section.querySelector('.tell');
    a.answer = says.innerHTML;
    a.lead = says.dataset.lead || '먼저 골라 보세요.';
    var judge = document.createElement('div');
    judge.className = 'judge';
    judge.innerHTML = '<div class="toy" data-toy="bot"></div><div class="bubble" role="status"></div>';
    says.after(judge);
    a.bubble = judge.lastChild;
    a.opts.forEach(function (o, i) {
      if (o.tagName === 'BUTTON') o.type = 'button';
      o.addEventListener('click', function () { choose(a, i); });
      if (o.tagName !== 'BUTTON') o.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); choose(a, i); } });
      var v = document.createElement('span'), bar = document.createElement('i');
      v.className = 'v'; bar.className = 'bar';
      if (o.classList.contains('opt')) o.append(v, bar);
      else if (o.lastElementChild) o.lastElementChild.append(v);
    });
    if (view === 'slides') {
      var step = document.createElement('i');
      step.className = 'fragment tell-step';
      step.setAttribute('aria-hidden', 'true');
      section.append(step);
      if (PRINT) tell(a, true);
    }
    paintAsk(a);
  }
  function inLive() { return live && live.on(); }
  function choose(a, i) {
    if (a.told) return;
    a.mine = i;
    if (inLive()) { live.pick(a.id, i); if (!live.presenter) return paintAsk(a); }
    if (inLive() && live.presenter) return paintAsk(a); // 발표자가 짚어 보는 것으로는 답이 열리지 않는다
    if (view === 'slides' && sections[current] === a.el) Reveal.nextFragment();
    else tell(a, true);
  }
  function tell(a, on, quiet) {
    if (!a || a.told === on) return;
    a.told = on;
    if (!on && !inLive()) a.mine = -1;
    var step = a.el.querySelector('.tell-step');
    if (step) step.classList.toggle('visible', on);
    if (!quiet && live && live.presenter) live.tell(a.id, on);
    paintAsk(a, true);
    if (paintNote && sections[current] === a.el) paintNote();
  }
  function syncAsk(section) {
    var a = section && asks[section.id];
    if (!a) return;
    if (inLive() && !live.presenter) tell(a, a.open === true, true); // 따라가는 청중의 답은 발표자가 연다
    else tell(a, section.querySelector('.tell-step').classList.contains('visible'));
  }
  function paintAsk(a, moved) {
    var sum = (a.votes || []).reduce(function (x, y) { return x + y; }, 0), right = 0;
    a.el.toggleAttribute('data-told', a.told);
    a.opts.forEach(function (o, i) {
      var n = (a.votes || [])[i] || 0;
      if (o.hasAttribute('data-yes')) right += n;
      o.toggleAttribute('data-mine', a.mine === i);
      o.setAttribute('aria-pressed', String(a.mine === i));
      var show = sum && (a.told || (live && live.presenter)); // 고르기 전의 폰에는 남의 답을 보이지 않는다
      o.style.setProperty('--v', show ? n / sum : 0);
      var v = o.querySelector('.v');
      if (v) v.textContent = show ? n + '명' : '';
    });
    var hit = a.mine >= 0 && a.opts[a.mine].hasAttribute('data-yes'), text;
    if (a.told) text = (sum ? '<b>' + sum + '명 중 ' + right + '명이 맞혔습니다.</b> ' : a.mine < 0 ? '' : hit ? '<b>맞습니다.</b> ' : '<b>아깝습니다.</b> ') + a.answer;
    else if (inLive()) text = live.presenter ? (sum ? '<b>' + sum + '명</b>이 골랐습니다. → 를 누르면 답이 열립니다.' : '폰에서 골라 주세요. → 를 누르면 답이 열립니다.') : a.mine >= 0 ? '골랐습니다. 답은 발표자가 곧 엽니다.' : a.lead;
    else text = a.lead;
    a.bubble.innerHTML = text;
    if (a.told && !live) {
      var redo = document.createElement('button');
      redo.type = 'button'; redo.className = 'redo'; redo.textContent = '다시';
      redo.addEventListener('click', function () { if (view === 'slides' && sections[current] === a.el) Reveal.prevFragment(); else tell(a, false); });
      a.bubble.append(' ', redo);
    }
    var bot = a.el.querySelector('.judge .bot');
    if (bot) {
      bot.dataset.mood = !a.told ? 'look' : a.mine < 0 || hit ? 'joy' : 'shy';
      if (moved && a.told) { bot.classList.remove('hop'); void bot.getBoundingClientRect(); bot.classList.add('hop'); }
    }
  }

  /* ───────── 아래 막대 ───────── */
  function svg(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var ICON = {
    home: svg('<path d="M4 10.5 12 4l8 6.5V20H4z"/>'),
    prev: svg('<path d="m14.5 6-6 6 6 6"/>'),
    next: svg('<path d="m9.5 6 6 6-6 6"/>'),
    notes: svg('<path d="M5 5h14v10H9l-4 4z"/>'),
    read: svg('<path d="M6 5h12M6 10h12M6 15h12M6 20h7"/>'),
    slides: svg('<rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="M9 21h6"/>'),
    sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1"/>'),
    moon: svg('<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z"/>'),
    full: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
    exit: svg('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'),
    moves: svg('<path d="M3 12c2.500-6 5-6 6 0s3.500 6 6 0 3.500-6 6-6"/>'),
    calm: svg('<path d="M3 12h18"/>'),
  };
  function button(icon, text, label, onClick, cls) {
    var b = document.createElement('button');
    b.type = 'button';
    if (cls) b.className = cls;
    face(b, icon, text, label);
    b.addEventListener('click', onClick);
    return b;
  }
  function face(b, icon, text, label) {
    b.innerHTML = icon + (text ? '<span>' + text + '</span>' : '');
    b.title = label;
    b.setAttribute('aria-label', label);
  }
  function plain(el) {
    var c = el.cloneNode(true);
    c.querySelectorAll('br').forEach(function (b) { b.replaceWith(' '); });
    return c.textContent.replace(/\s+/g, ' ').trim();
  }
  function setView(next) {
    save('vibe-view', next);
    query.delete('view');
    var q = query.toString();
    try { history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash); } catch (_) {}
    location.reload();
  }
  function setNotes(on) {
    notesOn = on;
    if (!PRESENT) save('vibe-notes', on ? 'on' : 'off');
    root.setAttribute('data-notes', on ? 'on' : 'off');
    notesBtn.setAttribute('aria-pressed', String(on));
  }
  function setMotion() { // 이미 돌고 있는 것까지 한 번에 맞추려고 새로 연다
    save('vibe-motion', still ? 'on' : 'off');
    location.reload();
  }
  function toggleFull() { document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen(); }

  var notesBtn, noBtn, paintNote;
  function buildDock() {
    var dock = document.createElement('div');
    dock.className = 'dock';
    var note = document.createElement('div');
    note.className = 'dock-note';
    note.setAttribute('role', 'note');
    note.setAttribute('aria-label', '이 장의 해설');
    note.tabIndex = 0;
    var text = document.createElement('div');
    note.appendChild(text);

    var bar = document.createElement('nav');
    bar.className = 'dock-bar';
    bar.setAttribute('aria-label', '덱 메뉴');
    var home = document.createElement('a');
    home.href = HOME + (location.protocol === 'file:' ? 'index.html' : '');
    face(home, ICON.home, '시리즈 홈', '시리즈 홈');
    var prev = button(ICON.prev, '', '이전 장 (←)', function () { Reveal.prev(); }, 'slides-only');
    var next = button(ICON.next, '', '다음 장 (→)', function () { Reveal.next(); }, 'slides-only');
    var no = noBtn = button('', '', '모든 장 보기 (Esc)', function () { setGrid(!grid); noBtn.blur(); }, 'no slides-only');
    no.setAttribute('aria-expanded', 'false');
    var toc = document.createElement('select');
    toc.title = '목차에서 골라 이동';
    toc.setAttribute('aria-label', '목차');
    var group = toc;
    sections.forEach(function (s, i) {
      if (s.dataset.part) { group = document.createElement('optgroup'); group.label = s.dataset.part; toc.appendChild(group); }
      var h = s.dataset.title || (s.querySelector('h1, h2') ? plain(s.querySelector('h1, h2')) : '');
      group.appendChild(new Option((i + 1) + '. ' + (h.length > 44 ? h.slice(0, 44) + '…' : h || '장 ' + (i + 1)), String(i)));
    });
    toc.addEventListener('change', function () { Reveal.slide(Number(toc.value)); toc.blur(); });
    var gap = document.createElement('span');
    gap.className = 'sp';
    notesBtn = button(ICON.notes, '해설', '해설 보기·숨기기 (N)', function () { setNotes(!notesOn); }, 'slides-only');
    notesBtn.setAttribute('aria-pressed', String(notesOn));
    var viewBtn = view === 'read'
      ? button(ICON.slides, '슬라이드', '슬라이드로 보기 (R)', function () { setView('slides'); })
      : button(ICON.read, '읽기', '글로 이어서 읽기 (R)', function () { setView('read'); });
    var themeBtn = button('', '', '', function () { VibeTheme.toggle(); });
    var paintTheme = function () {
      var light = VibeTheme.get() === 'light';
      face(themeBtn, light ? ICON.moon : ICON.sun, light ? '어둡게' : '밝게', (light ? '어두운' : '밝은') + ' 화면으로 (T)');
    };
    addEventListener('vibe:theme', paintTheme);
    paintTheme();
    var moveBtn = button(still ? ICON.calm : ICON.moves, '', still ? '움직임 켜기 (M)' : '움직임 끄기 (M)', setMotion, 'mv');
    bar.append(home, prev, no, next, toc, gap, notesBtn, viewBtn, themeBtn, moveBtn);
    if (document.fullscreenEnabled) {
      var full = button(ICON.full, '전체화면', '전체화면 (F)', toggleFull, 'slides-only');
      document.addEventListener('fullscreenchange', function () {
        var on = Boolean(document.fullscreenElement);
        root.toggleAttribute('data-full', on);
        face(full, on ? ICON.exit : ICON.full, on ? '나가기' : '전체화면', on ? '전체화면 나가기 (Esc)' : '전체화면 (F)');
      });
      bar.append(full);
    }
    dock.append(note, bar);
    document.body.appendChild(dock);

    var paint = function () {
      var i = Reveal.getIndices().h, n = sections.length, s = sections[i];
      no.textContent = (i + 1) + ' / ' + n;
      toc.value = String(i);
      prev.disabled = i === 0;
      next.disabled = i === n - 1;
      bar.style.setProperty('--p', n > 1 ? i / (n - 1) : 1);
      var aside = s && s.querySelector('aside.notes'), a = s && asks[s.id];
      text.innerHTML = a && !a.told ? '<p>답을 고르면 여기에 해설이 나옵니다.</p>' : aside ? aside.innerHTML : ''; // 해설이 답을 먼저 말하지 않게
      note.scrollTop = 0;
    };
    Reveal.on('ready', paint);
    Reveal.on('slidechanged', paint);
    paintNote = paint;

    // 전체화면에서는 마우스를 움직일 때만 막대를 보여 준다
    var timer;
    addEventListener('pointermove', function () {
      if (!root.hasAttribute('data-full')) return;
      root.setAttribute('data-awake', '');
      clearTimeout(timer);
      timer = setTimeout(function () { root.removeAttribute('data-awake'); }, 2200);
    }, { passive: true });
  }

  function typing(e) { return e.target.closest && e.target.closest('input, textarea, select, [contenteditable], [role="dialog"]'); }
  // 모든 장 보기에서는 방향키를 reveal.js 보다 먼저 받는다
  document.addEventListener('keydown', function (e) {
    var by = { ArrowUp: -cols, ArrowDown: cols, ArrowLeft: -1, ArrowRight: 1, Enter: 0, Space: 0 }[e.code];
    if (!grid || by === undefined || e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
    e.preventDefault();
    e.stopPropagation();
    if (by) moveGrid(by); else setGrid(false);
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.repeat || e.isComposing || e.defaultPrevented || typing(e)) return;
    if (e.code === 'KeyT' && window.VibeTheme) VibeTheme.toggle();
    else if (e.code === 'KeyR') setView(view === 'read' ? 'slides' : 'read');
    else if (e.code === 'KeyM') setMotion();
    else if (view !== 'slides') return;
    else if (e.code === 'KeyN') setNotes(!notesOn);
    else if (e.code === 'Escape' || e.code === 'KeyO') setGrid(!grid);
  });

  /* ───────── 복사 ───────── */
  function textOf(el) {
    var out = '';
    (function walk(node) {
      node.childNodes.forEach(function (n) {
        if (n.nodeType === 3) out += n.textContent.replace(/\s+/g, ' ');
        else if (n.nodeType !== 1 || n.classList.contains('copy') || n.hasAttribute('data-nocopy') || n.tagName === 'FIGCAPTION') return;
        else if (n.tagName === 'BR') out += '\n';
        else if (n.tagName === 'PRE') out += n.textContent;
        else {
          var block = /^(P|DIV|LI|UL|OL|H\d)$/.test(n.tagName);
          if (block && out && !/\n$/.test(out)) out += '\n';
          if (n.tagName === 'LI') out += '- ';
          walk(n);
          if (block && !/\n$/.test(out)) out += '\n';
        }
      });
    })(el);
    return out.split('\n').map(function (l) { return el.querySelector('pre') ? l.replace(/\s+$/, '') : l.trim(); }).join('\n').trim();
  }
  function addCopy(el) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'copy';
    b.textContent = '복사';
    b.addEventListener('click', function () {
      var text = textOf(el);
      var done = function (msg) { b.textContent = msg; b.classList.add('done'); setTimeout(function () { b.textContent = '복사'; b.classList.remove('done'); }, 1600); };
      var fallback = function () {
        // 보안 연결이 아닌 곳(사내 http 주소 등)에서는 예전 방식으로 복사한다
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (_) {}
        ta.remove();
        b.focus();
        done(ok ? '복사됨' : '직접 복사');
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done('복사됨'); }, fallback);
      else fallback();
    });
    if (el.matches('.say, .tui > .u')) el.prepend(b); else el.appendChild(b); // 문장에서는 글이 단추를 감싸고 흐른다
  }
  function addHunt(fig) {
    var b = fig.querySelector(':scope > button'), text = b.textContent;
    b.addEventListener('click', function () { b.textContent = fig.toggleAttribute('data-open') ? '가리기' : text; });
  }

  /* ───────── 눌러 보는 견본 ─────────
   * 같은 장의 [data-demo] 하나를 바꾼다. 모양은 덱의 CSS 가 정한다.
   *   <button class="turn" data-set="big">     누를 때마다 [data-demo] 에 data-big 이 붙었다 떨어진다
   *   <div class="seg"><button data-show="a">  [data-demo] 의 data-show 가 a 가 되고, [data-when="a"] 인 글만 남는다 */
  function addDemo(section) {
    var demo = section.querySelector('[data-demo]');
    if (!demo) return;
    var tell = function () { demo.dispatchEvent(new Event('demo')); };
    section.querySelectorAll('.turn[data-set]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(demo.hasAttribute('data-' + b.dataset.set)));
      b.addEventListener('click', function () { b.setAttribute('aria-pressed', String(demo.toggleAttribute('data-' + b.dataset.set))); tell(); });
    });
    var picks = section.querySelectorAll('.seg button[data-show]');
    var show = function (v) {
      demo.dataset.show = v;
      picks.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.show === v)); });
      section.querySelectorAll('[data-when]').forEach(function (el) { el.hidden = el.dataset.when !== v; });
      tell();
    };
    picks.forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.show); }); });
    if (picks.length) show(demo.dataset.show || picks[0].dataset.show);
  }

  window.Slides = {
    view: view,
    still: still,
    // 실시간 발표(qa.js)와 잇는 두 곳. api = { presenter, on(), pick(id, i), tell(id, on) }
    live: function (api) { live = api; Object.keys(asks).forEach(function (k) { paintAsk(asks[k]); }); },
    poll: function (id, data) { // id 가 없으면 모두 비운다
      if (!id) return Object.keys(asks).forEach(function (k) { var a = asks[k]; a.votes = null; a.open = false; a.mine = -1; if (inLive() && !live.presenter) tell(a, false, true); paintAsk(a); });
      var a = asks[id];
      if (!a) return;
      a.votes = data.votes;
      a.open = data.told;
      if (!live.presenter && inLive()) tell(a, data.told, true);
      paintAsk(a);
    },
    enter: function (id, fn, leave) { (entering[id] = entering[id] || []).push([fn, leave]); },
    text: textOf,
  };

  document.addEventListener('DOMContentLoaded', function () {
    var slides = $('.reveal .slides');
    sections = Array.prototype.filter.call(slides.children, function (s) { return s.tagName === 'SECTION'; });
    document.querySelectorAll('[data-copy]').forEach(addCopy);
    document.querySelectorAll('.hunt').forEach(addHunt);
    // 명령어처럼 짧은 코드는 두 줄로 갈라지지 않게 한다. 표 안은 폭이 좁아서 /rewind 같은 한 낱말만 묶는다
    slides.querySelectorAll(':not(pre) > code').forEach(function (c) {
      var t = c.textContent;
      if (c.closest('td, th') ? t.length < 12 && !/\s/.test(t) : t.length < 22) c.style.whiteSpace = 'nowrap';
    });
    sections.forEach(function (s) {
      if (s.matches('.ask')) addAsk(s);
      if (!PRINT) stagger(s);
      s.toys = window.Toys ? Array.prototype.map.call(s.querySelectorAll('.toy'), function (el) { return Toys.mount(el); }).filter(Boolean) : [];
      if (asks[s.id]) paintAsk(asks[s.id]);
    });
    sections.forEach(addDemo);
    if (PRINT) { // 종이에서는 누를 수 없으니 답을 펼쳐 둔다
      slides.querySelectorAll('details').forEach(function (d) { d.open = true; });
      slides.querySelectorAll('.hunt').forEach(function (f) { f.setAttribute('data-open', ''); });
    }
    if (!PRINT && !FRAME) buildDock();
    if (view === 'read') startReader();
    else startSlides();
  });
})();
