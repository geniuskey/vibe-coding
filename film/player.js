/* 재생기 — 소리를 시계 삼아 그림을 그리고, 단추와 글쇠를 받는다 */
(function () {
  'use strict';
  if (/[?&]lab\b/.test(location.search)) return; // 정지 화면과 영상을 뽑을 때는 그림만 쓴다 (make/look.mjs, make/render.mjs)
  var F = window.F, FILM = window.FILM, BEAT = FILM.BEAT, END = FILM.beats, LIST = FILM.scenes, YOU = FILM.scene('you');
  var $ = function (q, el) { return (el || document).querySelector(q); }, on = function (el, ev, fn, o) { el.addEventListener(ev, fn, o); };
  var stage = $('#stage'), cv = $('#screen'), c = cv.getContext('2d'), sound = $('#sound'), ending = $('#ending'); // alpha: false 를 주면 글자 가장자리에 파랑과 주황이 번진다
  var startBtn = $('#start'), ask = $('#ask'), chore = $('#chore'), reply = $('#reply'), bar = $('#bar'), track = $('.track'), range = $('input', track), tip = $('.tip'), time = $('.time'), live = $('#live'), flash = $('.flash');
  var TINT = { open: '#FFB83A', friday: '#FFB83A', copy: '#FF9F52', ask: '#D8F24A', machine: '#5CC8FF', pretty: '#FF8A6B', again: '#FF9BC8', seven: '#3FD3D8', undo: '#A8E05A', hello: '#C4A6FF', five03: '#FFDC3C', you: '#B9A9FF' };
  var still = false; try { still = localStorage.getItem('vibe-motion') === 'off'; } catch (_) {}
  var count = function (name) { if (window.gtag) window.gtag('event', name); }; // 틀었는지, 끝까지 봤는지만 센다
  F.web = { typing: false };
  var API = window.PLAYER = { get beat() { return pos; }, get mode() { return mode; }, get sharp() { return sharp; }, seek: function (b) { seek(b); }, play: function () { play(); }, pause: function () { pause(); }, follow: function (yes) { follow(yes); }, sync: function (at) { sync(at); }, live: false, moved: null };

  /* ───────── 상태 ───────── poster 시작 전 · play · pause · end 끝나고 멈춰 선 마지막 장면 · lit 말을 보낸 뒤 */
  var mode = 'poster', pos = 0, from = 0, prev = 0, seen = true, dirty = true, scale = 1, sharp = 1, slow = 0, said = -1, idleT = 0, near = 0, hover = false, eye = [0, 0], litB = 0, silent = false, stall = 0, begun = false;
  var led = false; // 발표자를 따라가는 화면. 스스로 틀지 않고 소리도 내지 않는다 (live.js)
  var hash = FILM.scene(location.hash.slice(1)); from = hash ? hash.start : F.START;
  function set(m) {
    mode = m; stage.dataset.state = m; dirty = true;
    var b = $('.play'); b.setAttribute('aria-label', m === 'play' ? '멈춤' : m === 'end' || m === 'lit' ? '처음부터 다시 보기' : '재생');
    if (m !== 'lit') reply.hidden = true;
    awake(m === 'play'); wake(); if (API.moved) API.moved();
  }

  /* ───────── 시계 ───────── */
  function seek(b) {
    pos = F.clamp(b, 0, END - .01); said = -1; dirty = true; stall = 0;
    if (sound.readyState > 0) { try { sound.currentTime = pos * BEAT; } catch (_) {} }
    if (mode === 'end' || mode === 'lit') set('pause'); else if (API.moved) API.moved();
  }
  on(sound, 'loadedmetadata', function () { if (Math.abs(sound.currentTime - pos * BEAT) > .2 && mode !== 'poster') sound.currentTime = pos * BEAT; });
  var whole = false; // 건너뛰었는데 처음으로 돌아가는 서버(부분 요청을 못 받는 곳)에서는 파일을 통째로 받아 두고 다시 건너뛴다
  on(sound, 'seeked', function () {
    if (whole || Math.abs(sound.currentTime - pos * BEAT) < 1 || mode === 'poster' || pos * BEAT > sound.duration) return; whole = true; sound.pause();
    fetch('film.m4a').then(function (r) { return r.blob(); }).then(function (b) { sound.src = URL.createObjectURL(b); if (mode === 'play') sound.play().catch(function () {}); }, function () { silent = true; });
  });
  on(sound, 'error', function () { silent = true; });
  on(sound, 'playing', function () { silent = false; begun = true; });
  on(sound, 'canplay', function () { if (silent && !led && mode === 'play') { sound.currentTime = pos * BEAT; sound.play().catch(function () {}); } });
  function play() {
    if (!begun) count('film_play');
    set('play'); stall = 0;
    if (sound.error) { silent = true; return; }
    var p = sound.play(); if (p) p.catch(function () { if (mode === 'play') silent = true; }); // 소리를 못 내면 그림만이라도 간다
  }
  function pause() { sound.pause(); if (mode === 'play') set('pause'); }
  function begin(b) { ending.pause(); set('pause'); seek(b); play(); }
  function toggle(show) {
    if (mode === 'poster') return begin(from);
    if (mode === 'end' || mode === 'lit') return begin(0);
    var go = mode !== 'play'; go ? play() : pause();
    if (show) { flash.className = 'flash ' + (go ? 'play' : 'pause'); void flash.offsetWidth; flash.classList.add('go'); }
  }
  function run(dt) {
    if (silent) { pos += dt / BEAT; return; }
    if (sound.paused || sound.seeking || sound.readyState < 3) { stall += dt; if (stall > 4) silent = true; return; } // 받는 동안은 그림도 기다린다
    stall = 0; pos += dt / BEAT; var d = sound.currentTime / BEAT - pos; pos += Math.abs(d) > .25 ? d : d * .08; // 소리의 시계는 띄엄띄엄 가므로 부드럽게 따라간다
  }

  /* ───────── 그리기 ───────── */
  function size() {
    var w = stage.clientWidth, h = stage.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2.5); scale = d * Math.min(1, Math.sqrt(5e6 / (w * h * d * d))) * sharp;
    cv.width = Math.max(2, Math.round(w * scale)); cv.height = Math.max(2, Math.round(h * scale)); dirty = true;
    var V = F.view(w, h), B = F.askBox(V), px = function (el, k, v) { el.style.setProperty('--' + k, v.toFixed(1) + 'px'); };
    px(ask, 'x', (B.x - B.w / 2 - V.x0) * V.k); px(ask, 'y', (B.y - B.h / 2 - V.y0) * V.k); px(ask, 'w', B.w * V.k); px(ask, 'h', B.h * V.k); px(ask, 'fs', B.size * (V.tall ? .7 : .8) * V.k); px(ask, 'hy', (B.hint - B.y + B.h / 2) * V.k);
    F.web.floor = V.y0 + bar.offsetTop / V.k; F.web.roof = V.tall ? 0 : B.hint + 44 / V.k; if (mode === 'lit') place(V, h);
  }
  // 세로 화면에서는 답장 카드를 친구가 든 손 위에 놓는다. 화면이 작아 다 들어가지 않으면 친구가 자리를 비켜 준다
  function place(V, h) {
    var was = reply.hidden, low = F.HAND * V.k + 22; reply.hidden = false; reply.style.setProperty('--low', '14px');
    F.web.crowded = V.tall && reply.offsetHeight > h - 70 - low; if (V.tall && !F.web.crowded) reply.style.setProperty('--low', low.toFixed(1) + 'px'); reply.hidden = was;
  }
  function frame(ms) {
    requestAnimationFrame(frame);
    var gap = (ms - prev) / 1000, dt = Math.min(.1, gap); prev = ms;
    if (!seen && !full()) return;
    var W = cv.width, H = cv.height;
    if (mode === 'poster') {
      idleT += still ? 0 : dt / BEAT; near += ((hover ? 1 : 0) - near) * Math.min(1, dt * 13); if (still && !dirty && near < .001) return; dirty = false;
      var r = F.poster(c, W, H, idleT, { near: near < .002 || led ? 0 : near, look: eye, quiet: led }); ['x', 'y', 'w', 'h'].forEach(function (k) { startBtn.style.setProperty('--' + k, (r[k] / scale).toFixed(1) + 'px'); }); return;
    }
    if (mode === 'lit') {
      litB += dt / BEAT; if (still && litB > 9 && !dirty) return; dirty = false; F.lit(c, W, H, litB);
      if (litB > F.LIGHT + 2.1 && reply.hidden) { reply.hidden = false; reply.scrollTop = 0; reply.focus({ preventScroll: true }); }
      return;
    }
    if (mode === 'play') {
      run(dt); if (pos >= END) { pos = END; sound.pause(); set('end'); count('film_end'); }
      slow = slow * .96 + (gap < .25 ? gap : .016) * .04; if (slow > .027 && sharp > .5) { sharp *= .8; slow = .016; size(); W = cv.width; H = cv.height; } // 느린 기기에서는 화소를 줄인다
    } else if (mode === 'end' && !still) pos += dt / BEAT; // 마지막 장면은 눈을 깜박이며 기다린다
    else if (!dirty) return;
    dirty = false; F.frame(c, W, H, pos); show();
  }
  function show() {
    var b = Math.min(pos, END), s = Math.floor(b * BEAT), i = LIST.length - 1; while (i && b < LIST[i].start) i--;
    var t = stall > .7 && mode === 'play' ? '받는 중' : Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); if (time.textContent !== t) time.textContent = t;
    segs.forEach(function (el, k) { var p = F.clamp((b - LIST[k].start) / LIST[k].beats); if (el._p !== p) { el._p = p; el.style.setProperty('--p', p.toFixed(4)); } });
    if (!track.classList.contains('drag')) range.value = b * BEAT;
    var label = Math.floor(s / 60) + '분 ' + s % 60 + '초, ' + LIST[i].title; if (range._l !== label) { range._l = label; range.setAttribute('aria-valuetext', label); }
    var open = pos >= YOU.start + YOU.at.box + .5; if (ask.hidden === open) { ask.hidden = !open; if (!open && document.activeElement === chore) chore.blur(); }
    if (open && !ask._f && pos >= YOU.start + 33 && matchMedia('(hover: hover)').matches && (document.activeElement === document.body || !document.activeElement || stage.contains(document.activeElement))) { ask._f = true; chore.focus({ preventScroll: true }); }
    if (!open) ask._f = false;
    F.web.typing = document.activeElement === chore || !!chore.value || open;
    if (mode === 'play') for (var k = said + 1; k < LINES.length && LINES[k].b <= pos; k++) { if (pos - LINES[k].b < 1.5) live.textContent = LINES[k].t; said = k; }
  }
  var LINES = []; LIST.forEach(function (s) { Object.keys(s.lines).forEach(function (k) { var l = s.lines[k]; LINES.push({ b: s.start + l.at, t: ({ me: '사람: ', ai: 'AI: ' }[l.who] || '') + l.text.replace(/\n/g, ' ') }); }); }); LINES.sort(function (a, b) { return a.b - b.b; });

  /* ───────── 단추 ───────── */
  var segs = LIST.map(function (s) { var i = document.createElement('i'); i.style.setProperty('--n', s.beats); i.style.setProperty('--c', TINT[s.id]); $('.segs').appendChild(i); return i; });
  range.max = FILM.seconds; on(startBtn, 'click', function () { begin(from); });
  on(startBtn, 'pointerenter', function (e) { hover = e.pointerType === 'mouse'; }); on(startBtn, 'pointerleave', function () { hover = false; }); on(startBtn, 'focus', function () { hover = startBtn.matches(':focus-visible'); }); on(startBtn, 'blur', function () { hover = false; });
  on($('.play'), 'click', function () { toggle(); });
  on(range, 'input', function () { track.classList.add('drag'); seek(range.value / BEAT); point(range.value / FILM.seconds); if (mode === 'play') sound.play().catch(function () {}); });
  ['change', 'pointerup', 'blur'].forEach(function (e) { on(range, e, function () { track.classList.remove('drag'); if (e === 'pointerup') range.blur(); }); });
  function point(u) { u = F.clamp(u); var b = u * END, i = LIST.length - 1; while (i && b < LIST[i].start) i--; tip.textContent = LIST[i].title; var w = track.clientWidth, half = tip.offsetWidth / 2 - 20; tip.style.setProperty('--at', F.clamp(u * w, half, w - half) + 'px'); }
  on(track, 'pointermove', function (e) { var r = track.getBoundingClientRect(); point((e.clientX - r.left) / r.width); });
  function mute() { var m = sound.muted = ending.muted = !sound.muted, b = $('.mute'); b.setAttribute('aria-pressed', m); b.setAttribute('aria-label', m ? '소리 켜기' : '소리 끄기'); }
  on($('.mute'), 'click', mute);
  function full() { return document.fullscreenElement || document.webkitFullscreenElement; } // 발표 중에는 질문 쪽지도 보여야 하므로 무대가 아니라 페이지를 채운다
  function fill() { if (full()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { var el = API.live ? document.documentElement : stage, f = el.requestFullscreen || el.webkitRequestFullscreen; if (f) { if (API.live) stage.scrollIntoView(); var p = f.call(el); if (p && p.catch) p.catch(function () {}); } } }
  if (!(stage.requestFullscreen || stage.webkitRequestFullscreen)) $('.full').hidden = true;
  on($('.full'), 'click', fill); on(document, 'fullscreenchange', function () { $('.full').setAttribute('aria-label', full() ? '전체 화면 끝내기' : '전체 화면'); });

  // 화면을 누르면 멈추거나 이어 간다. 손가락으로는 처음에 단추만 보인다
  on(cv, 'pointerup', function (e) {
    if (led || mode === 'poster' || mode === 'lit' || e.button) return; if (e.pointerType !== 'mouse' && stage.classList.contains('idle')) return wake();
    if (mode === 'end' || (!ask.hidden && mode === 'play')) return; toggle(true); wake();
  });
  on(stage, 'pointermove', function (e) { var r = stage.getBoundingClientRect(); eye = [F.clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1), F.clamp((e.clientY - r.top) / r.height * 2 - 1.3, -1, 1)]; if (e.pointerType === 'mouse') wake(); });
  var timer = 0;
  function wake() { stage.classList.remove('idle'); clearTimeout(timer); timer = setTimeout(function () { if (mode === 'play' && !bar.contains(document.activeElement === range ? null : document.activeElement) && !track.classList.contains('drag') && !bar.matches(':hover')) stage.classList.add('idle'); }, 2200); }
  on(stage, 'focusin', wake);

  function jump(d) { var i = LIST.length - 1, b = Math.min(pos, END); while (i && b < LIST[i].start) i--; if (d < 0 && b - LIST[i].start > 3) d = 0; i = F.clamp(i + d, 0, LIST.length - 1); var go = mode === 'play'; seek(LIST[i].start); if (go) play(); wake(); point(LIST[i].start / END); }
  on(document, 'keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || (!seen && !full())) return;
    var el = document.activeElement, k = e.code; if (el && el !== range && el.matches('input, textarea')) return;
    if (k === 'Space' && el && el.matches('button, a') && el !== startBtn) return;
    if (led) { if (k === 'KeyF') fill(); if (/^(Key[FKM]|Space|Arrow|Page|Home)/.test(k)) e.preventDefault(); return; } // 따라가는 동안 잘못 누른 글쇠로 소리가 나거나 무대가 밀려나면 안 된다
    if (mode === 'poster') { if (k === 'Space' || k === 'KeyK') { e.preventDefault(); begin(from); } else if (k === 'KeyF') fill(); return; }
    var go = mode === 'play', done = true;
    if (k === 'Space' || k === 'KeyK') toggle(true);
    else if (k === 'PageDown' || (k === 'ArrowRight' && e.shiftKey)) jump(1);
    else if (k === 'PageUp' || (k === 'ArrowLeft' && e.shiftKey)) jump(-1);
    else if (k === 'ArrowRight' || k === 'ArrowLeft') { seek(Math.min(pos, END) + (k === 'ArrowRight' ? 10 : -10)); if (go) play(); }
    else if (k === 'Home') { seek(0); if (go) play(); }
    else if (k === 'KeyM') mute(); else if (k === 'KeyF') fill(); else done = false;
    if (done) { e.preventDefault(); wake(); }
  });

  /* ───────── 보는 사람 차례 ───────── */
  var prompt = function (t) { return '매번 손으로 하는 일이 있어: ' + t + '\n이 일을 대신할 도구를 만들고 싶어.\n\n만들기 전에 먼저 물어봐 줘.\n· 무엇을 받아서 무엇을 내놓는지\n· 누가 보고, 무엇을 봐야 하는지\n· 제대로 됐는지 무엇으로 확인하는지\n\n가장 작은 것부터 만들어서 보여 줘.\n빠진 자료가 있으면 건너뛰지 말고, 멈추고 알려 줘.'; };
  on(ask, 'submit', function (e) {
    e.preventDefault(); var t = chore.value.trim().replace(/\s+/g, ' ').replace(/[.。]+$/, '');
    if (!t) { ask.classList.remove('no'); void ask.offsetWidth; ask.classList.add('no'); chore.focus({ preventScroll: true }); return; }
    count('film_ask'); $('.mine', reply).textContent = t; $('#prompt').textContent = prompt(t); $('.copy', reply).textContent = '복사하기';
    sound.pause(); chore.blur(); ask.hidden = true; litB = 0; set('lit'); place(F.view(stage.clientWidth, stage.clientHeight), stage.clientHeight); if (led) return; ending.currentTime = 0; ending.play().catch(function () {});
  });
  on($('.hints'), 'click', function (e) { var b = e.target.closest('button'); if (b) { chore.value = b.textContent; if (matchMedia('(hover: hover)').matches) chore.focus({ preventScroll: true }); } });
  reply.tabIndex = -1;
  on($('.copy', reply), 'click', function () {
    var b = this, ok = function () { b.textContent = '복사했습니다'; setTimeout(function () { b.textContent = '복사하기'; }, 2200); }, old = function () { var r = document.createRange(), s = getSelection(); r.selectNodeContents($('#prompt')); s.removeAllRanges(); s.addRange(r); try { if (document.execCommand('copy')) ok(); } catch (_) {} };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText($('#prompt').textContent).then(ok, old); else old();
  });
  on($('.redo', reply), 'click', function () { ending.pause(); chore.value = ''; ask._f = true; set('end'); pos = END; show(); chore.focus({ preventScroll: true }); });
  on($('.rerun', reply), 'click', function () { begin(0); });

  /* ───────── 발표 ───────── 청중의 화면은 발표자가 알려 주는 박을 따라간다 */
  var intro = $('.intro p'), said0 = intro.textContent;
  function follow(yes) {
    if (yes === led) return; led = yes; stage.classList.toggle('led', yes); intro.textContent = yes ? '곧 시작합니다. 소리는 발표 화면에서 나옵니다.' : said0; dirty = true;
    sound.pause(); silent = yes; if (mode === 'play') set('pause'); if (!yes && mode === 'pause') seek(pos);
  }
  function sync(at) {
    if (!led) return;
    if (!at) { if (mode !== 'poster') { pos = 0; set('poster'); } return; }
    if (at.b >= END - .2) { if (mode !== 'end' && mode !== 'lit') { pos = END; set('end'); } return; } // 끝난 뒤에는 저마다 자기 일을 적는다
    silent = true; if (!at.go || mode !== 'play' || Math.abs(pos - at.b) > .7) { pos = at.b; said = -1; stall = 0; dirty = true; }
    if (mode !== (at.go ? 'play' : 'pause')) set(at.go ? 'play' : 'pause');
  }

  /* ───────── 장면 목록 ───────── */
  on($('.cuts'), 'click', function (e) { var b = e.target.closest('button[data-scene]'); if (!b) return; stage.scrollIntoView(); begin(FILM.scene(b.dataset.scene).start); try { history.replaceState(null, '', '#' + b.dataset.scene); } catch (_) {} });
  function thumbs() {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target); var k = e.target, w = F.web; F.web = null; F.frame(k.getContext('2d'), k.width, k.height, +k.dataset.beat); F.web = w; }); }, { rootMargin: '400px' });
    document.querySelectorAll('.cut canvas').forEach(function (k) { io.observe(k); });
  }

  /* ───────── 기기 ───────── */
  new IntersectionObserver(function (es) { var v = es[es.length - 1].intersectionRatio > .2; if (seen && !v && mode === 'play' && !full()) pause(); seen = v; dirty = true; }, { threshold: [0, .2, .5] }).observe(stage);
  on(document, 'visibilitychange', function () { if (document.hidden) pause(); });
  on(window, 'hashchange', function () { var s = FILM.scene(location.hash.slice(1)); if (s) { from = s.start; if (mode !== 'poster') { seek(from); stage.scrollIntoView(); } } });
  var lock = null; function awake(yes) { // 보는 동안 화면이 꺼지지 않게
    if (yes && !lock && navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { lock = l; on(l, 'release', function () { lock = null; }); if (mode !== 'play') l.release(); }, function () {});
    else if (!yes && lock) lock.release();
  }
  if ('mediaSession' in navigator && window.MediaMetadata) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: '금요일 다섯 시', artist: '바이브 코딩 세미나', artwork: [{ src: '../og/film.png', sizes: '1200x630', type: 'image/png' }] });
    [['play', play], ['pause', pause], ['previoustrack', function () { jump(-1); }], ['nexttrack', function () { jump(1); }], ['seekto', function (d) { seek(d.seekTime / BEAT); }]].forEach(function (h) { try { navigator.mediaSession.setActionHandler(h[0], h[1]); } catch (_) {} });
  }
  new ResizeObserver(size).observe(stage);
  var back = /^#\/(\d+)$/.exec(location.hash); // 발표자 콘솔에서 돌아올 때는 보던 데서 잇는다 (#/ 뒤는 live.js 의 번호 + 1)
  var go = function () { if (back && API.read && API.read(back[1] - 1)) from = API.read(back[1] - 1).b; size(); thumbs(); requestAnimationFrame(function (t) { prev = t; frame(t); }); };
  F.ready().then(go, function () { F.fontsReady(); go(); });
})();
