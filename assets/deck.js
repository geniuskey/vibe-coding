/*
 * 공용 툴바(우측 상단 메뉴) — 목차 · 시리즈 홈 · 테마 · 전체화면.
 * 메뉴는 여기 한 곳에서만 만든다. 덱 HTML에 버튼을 직접 쓰지 않는다.
 *
 * 붙이는 법 (theme.js 는 <head> 끝, 이 파일은 본문 다음·덱 스크립트 앞에 동기로)
 *   <link rel="stylesheet" href="../assets/deck.css">
 *   <script src="../assets/theme.js"></script>      ← </head> 바로 앞
 *   …
 *   <script src="../vendor/reveal/reveal.js"></script>
 *   <script src="../assets/core.js"></script>        ← 쓰는 덱만. 접힌 장을 뺀 다음에 목차를 만든다
 *   <script src="../assets/deck.js"></script>        ← Reveal.initialize() 보다 앞
 *
 * 덱에만 있는 버튼은 <template id="deckTools"> 안에 쓰면 목차 왼쪽에 붙는다.
 *   <template id="deckTools"><button id="ccBtn" class="dl-btn">…</button></template>
 *   <template id="deckTools" data-menu> 로 쓰면 "⋯" 메뉴로 접힌다.
 *
 * reveal 이 없는 페이지에서는 목차와 전체화면이 빠진다. <div data-toolbar> 가 있으면
 * 화면에 띄우지 않고 그 자리에 넣고, data-toolbar="theme" 이면 테마 버튼만 넣는다(홈).
 *
 * 단축키: T 테마 전환 (F 전체화면은 reveal 기본)
 */
(function () {
  'use strict';
  var base = document.currentScript.src.replace(/assets\/deck\.js.*$/, '');
  var root = document.documentElement;
  var $ = function (s) { return document.querySelector(s); };
  var slidesEl = $('.reveal .slides');

  var svg = function (d) {
    // 크기를 속성으로도 준다 — deck.css 를 못 불러와도 아이콘이 화면을 덮지 않게
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  };
  var ICON = {
    home: svg('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9v11h14V9"/><path d="M10 20v-6h4v6"/>'),
    sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    moon: svg('<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"/>'),
    expand: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
    shrink: svg('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'),
    more: svg('<path d="M5 12h.01M12 12h.01M19 12h.01"/>'),
  };
  function make(tag, id, cls) {
    var el = document.createElement(tag);
    if (id) el.id = id;
    if (cls) el.className = cls;
    if (tag === 'button') el.type = 'button';
    return el;
  }
  function face(btn, icon, text, label) {
    btn.innerHTML = icon + '<span>' + text + '</span>';
    btn.setAttribute('aria-label', label);
    btn.title = label;
  }

  var slot = $('[data-toolbar]');
  var themeOnly = slot && slot.getAttribute('data-toolbar') === 'theme';
  var bar = make('nav', '', 'dl-toolbar');
  bar.setAttribute('aria-label', slidesEl ? '덱 메뉴' : '페이지 메뉴');

  /* ── 덱 전용 도구 ── */
  var tpl = $('#deckTools');
  if (tpl) {
    bar.classList.add('has-tools');
    var tools = make('div', '', 'dl-tools');
    if (tpl.hasAttribute('data-menu')) {
      tools.classList.add('dl-more');
      var moreBtn = make('button', 'moreBtn', 'dl-btn');
      moreBtn.innerHTML = ICON.more;
      moreBtn.title = '도구 더 보기';
      moreBtn.setAttribute('aria-label', '도구 더 보기');
      moreBtn.setAttribute('aria-expanded', 'false');
      moreBtn.setAttribute('aria-controls', 'deckMenu');
      var menu = make('div', 'deckMenu', 'dl-menu');
      menu.appendChild(tpl.content.cloneNode(true));
      var setMore = function (open) {
        tools.classList.toggle('open', open);
        moreBtn.setAttribute('aria-expanded', String(open));
      };
      moreBtn.addEventListener('click', function () { setMore(!tools.classList.contains('open')); });
      document.addEventListener('pointerdown', function (e) { if (!tools.contains(e.target)) setMore(false); });
      tools.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape' || !tools.classList.contains('open')) return;
        e.stopPropagation(); // reveal 의 Esc(전체 보기)로 넘어가지 않게
        setMore(false);
        moreBtn.focus();
      });
      tools.append(moreBtn, menu);
    } else {
      tools.appendChild(tpl.content.cloneNode(true));
    }
    bar.appendChild(tools);
  }

  /* ── 목차 ── */
  if (slidesEl) {
    var toc = make('select', 'tocSelect', 'dl-select');
    toc.title = '목차 — 슬라이드로 바로 이동';
    toc.setAttribute('aria-label', toc.title);
    // <br> 은 textContent 에서 사라져 단어가 붙는다 — 공백으로 바꿔 읽는다
    var read = function (el) {
      var c = el.cloneNode(true);
      c.querySelectorAll('br').forEach(function (b) { b.replaceWith(' '); });
      return c.textContent.replace(/\s+/g, ' ').trim();
    };
    var title = function (s) {
      if (s.dataset.title) return s.dataset.title;
      var h1 = Array.prototype.map.call(s.querySelectorAll('h1'), read).filter(Boolean).join(' ');
      var h = h1 ? null : s.querySelector('h2, h3');
      return h1 || (h && read(h)) || '';
    };
    Array.prototype.filter.call(slidesEl.children, function (s) { return s.tagName === 'SECTION'; })
      .forEach(function (s, i) {
        var t = title(s) || '페이지 ' + (i + 1);
        toc.add(new Option((i + 1) + '. ' + (t.length > 34 ? t.slice(0, 34) + '…' : t), String(i)));
      });
    toc.addEventListener('change', function () {
      Reveal.slide(Number(toc.value), 0, 0);
      toc.blur(); // 방향키가 다시 슬라이드를 넘기도록
    });
    if (window.Reveal) {
      var sync = function () { toc.value = String(Reveal.getIndices().h); };
      Reveal.on('ready', sync);
      Reveal.on('slidechanged', sync);
    }
    bar.appendChild(toc);
  }

  /* ── 시리즈 홈 ── */
  if (!themeOnly) {
    var home = make('a', 'homeBtn', 'dl-btn');
    home.href = base + '#board';
    // 파일로 직접 열면 폴더 주소가 목록으로 뜨므로 index.html 을 명시한다
    if (location.protocol === 'file:') home.href = base + 'index.html#board';
    face(home, ICON.home, '시리즈 홈', '시리즈 홈 — 모든 세미나 보기');
    bar.appendChild(home);
  }

  /* ── 테마 ── */
  if (window.VibeTheme) {
    var themeBtn = make('button', 'themeBtn', 'dl-btn');
    var paintTheme = function () {
      var light = VibeTheme.get() === 'light';
      face(themeBtn, light ? ICON.moon : ICON.sun, light ? '다크' : '라이트',
        (light ? '다크' : '라이트') + ' 테마로 바꾸기 (T)');
    };
    themeBtn.addEventListener('click', function () { VibeTheme.toggle(); });
    window.addEventListener('vibe:theme', paintTheme);
    paintTheme();
    bar.appendChild(themeBtn);

    document.addEventListener('keydown', function (e) {
      if (e.code !== 'KeyT' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.repeat || e.isComposing) return;
      if (e.defaultPrevented || e.target.closest('input, textarea, select, [contenteditable], [role="dialog"]')) return;
      VibeTheme.toggle();
    });
  }

  /* ── 전체화면 ── */
  if (slidesEl) {
    // 전체화면을 못 쓰는 브라우저(iOS Safari 등)에서는 버튼을 숨긴다
    if (!document.fullscreenEnabled) root.classList.add('no-fullscreen');
    var fs = make('button', 'fullscreenBtn', 'dl-btn');
    var paintFs = function () {
      var on = Boolean(document.fullscreenElement);
      face(fs, on ? ICON.shrink : ICON.expand, on ? '나가기' : '전체화면', on ? '전체화면 나가기 (Esc)' : '전체화면 (F)');
    };
    fs.addEventListener('click', function () {
      if (document.fullscreenElement) document.exitFullscreen();
      else root.requestFullscreen();
    });
    document.addEventListener('fullscreenchange', paintFs);
    paintFs();
    bar.appendChild(fs);
  }

  if (slot) {
    bar.classList.add('in-flow');
    slot.appendChild(bar);
  } else {
    // 건너뛰기 링크가 있으면 그것이 항상 첫 번째 초점이어야 한다
    var skip = $('.skip-link');
    if (skip) skip.after(bar);
    else document.body.insertBefore(bar, document.body.firstChild);
  }

  // 여기까지 파싱된 본문의 style="" · SVG 색을 첫 화면이 그려지기 전에 옮긴다
  if (window.VibeTheme) VibeTheme.refresh();
})();
