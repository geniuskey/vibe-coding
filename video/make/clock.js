/* 페이지보다 먼저 실행된다. 시계를 손으로 돌려서, 한 장을 찍는 데 얼마가 걸리든 영상에서는 늘 1/30초가 지나게 한다.
 * setTimeout, requestAnimationFrame, Date, CSS 애니메이션이 모두 이 시계를 따른다. 난수도 정해 둬서 다시 찍어도 같다. */
(() => {
  let now = 0, ids = 1, raf = [], busy = false;
  const timers = new Map(), RealDate = Date, base = RealDate.UTC(2027, 0, 4, 1, 0, 0);
  performance.now = () => now;
  window.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(base + now); } static now() { return base + now; } };
  const add = (every) => (f, ms = 0, ...a) => { const id = ids++; ms = Math.max(1, +ms || 0); timers.set(id, { at: now + ms, f, a, every: every ? ms : 0 }); return id; };
  window.setTimeout = add(false); window.setInterval = add(true);
  window.clearTimeout = window.clearInterval = (id) => timers.delete(id);
  window.requestAnimationFrame = (f) => { const id = ids++; raf.push([id, f]); return id; };
  window.cancelAnimationFrame = (id) => { raf = raf.filter((r) => r[0] !== id); };
  let seed = 7; Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  const born = new WeakMap();
  function animate() {
    let live = false;
    for (const a of document.getAnimations()) {
      const e = a.effect; if (!e || !e.target) continue;
      if (!born.has(a)) { a.pause(); born.set(a, now); }
      if (a instanceof CSSAnimation && getComputedStyle(e.target, e.pseudoElement || null).animationPlayState.startsWith('paused')) { born.set(a, now - (a.currentTime || 0)); continue; }
      const t = now - born.get(a), end = e.getComputedTiming().endTime;
      if (t >= end) { if (a.playState !== 'finished') { a.finish(); live = true; } } else { a.currentTime = t; live = true; }
    }
    return live;
  }
  /* ───────── 보라색 화살표와 둘러 그리기 ───────── */
  const V = window.__V = { acts: [], t0: 0, log: [] };
  let box, arrow, ring, wave, x = 900, y = 620, seen = 0, mark = null, drags = [];
  const ease = (k) => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2), clamp = (k) => Math.max(0, Math.min(1, k));
  function build() {
    box = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    box.setAttribute('style', 'position:fixed;inset:0;width:100vw;height:100vh;z-index:9999;pointer-events:none;overflow:visible');
    box.innerHTML = '<rect fill="none" stroke-width="5" stroke-linecap="round" pathLength="100"/><circle fill="none" stroke="#8B5CF6" stroke-width="4"/><g><path d="M0 0V86L20 68L34 100L51 93L37 62L63 60Z" fill="#8B5CF6" stroke="#FFFDF8" stroke-width="9" stroke-linejoin="round" paint-order="stroke"/></g>';
    [ring, wave, arrow] = box.children; document.body.append(box);
  }
  /** 고르는 법: CSS 선택자, 뒤에 "::글" 을 붙이면 그 글이 든 것만 */
  function find(sel) {
    const [css, text] = sel.split('::'), root = V.root() || document;
    const all = [...root.querySelectorAll(css.trim())].filter((e) => e.getClientRects().length && (!text || e.textContent.includes(text.trim())));
    if (!all.length) { V.log.push(`못 찾음: ${sel} (${root.id || ''})`); return null; }
    return text ? all.reduce((a, b) => (b.textContent.length <= a.textContent.length ? b : a)) : all[0];
  }
  const spot = (el, kind) => { const r = el.getBoundingClientRect(); return kind === 'point' ? [Math.min(r.right - 6, r.left + r.width * .93), Math.min(r.bottom - 4, r.top + r.height * .78)] : [r.left + Math.min(r.width * .62, r.width - 14), r.top + Math.min(r.height * .58, r.height - 10)]; };
  const MOVE = .6;
  function perform(s) {
    let moving = false;
    for (const a of V.acts) {
      if (!a.from && s >= a.t - (a.do === 'next' || a.do === 'js' || a.do === 'hide' ? 0 : MOVE) && !a.skip) {
        a.from = [x, y];
        if (a.do === 'click' || a.do === 'point' || a.do === 'drag' || a.do === 'type') {
          const m = a.do === 'drag' || a.do === 'type' ? /^(.*?)\s*=>\s*(.*)$/.exec(a.arg) : null; a.val = m && m[2]; a.el = find(m ? m[1] : a.arg);
          if (!a.el) { a.skip = a.done = true; continue; }
          if (a.do === 'drag') { const r = a.el.getBoundingClientRect(), lo = +a.el.min || 0, hi = +a.el.max || 100; a.r = r; a.v0 = +a.el.value; a.px = (v) => r.left + 11 + (r.width - 22) * (v - lo) / (hi - lo); }
          if (!seen) { const [tx, ty] = a.do === 'drag' ? [a.px(a.v0), a.r.top + a.r.height / 2] : spot(a.el, a.do); x = Math.min(innerWidth - 100, tx + 190); y = Math.min(innerHeight - 30, ty + 150); a.from = [x, y]; }
          mark = null;
        }
      }
      if (!a.from || a.over) continue;
      if (a.el) {
        seen = now; const to = a.do === 'drag' ? [a.px(a.v0), a.r.top + a.r.height / 2] : spot(a.el, a.do), k = ease(clamp((s - a.t + MOVE) / MOVE));
        if (!a.done) { x = a.from[0] + (to[0] - a.from[0]) * k; y = a.from[1] + (to[1] - a.from[1]) * k - Math.sin(k * Math.PI) * 18; moving = true; }
      }
      if (s >= a.t && !a.done) {
        a.done = true;
        try {
          if (a.do === 'next') Reveal.nextFragment();
          else if (a.do === 'hide') { mark = null; seen = now - 5000; }
          else if (a.do === 'js') new Function('root', a.arg)(V.root());
          else if (a.do === 'point') { mark = { el: a.el, t: now }; a.over = true; }
          else if (a.do === 'click') { V.press = now; for (const k of ['pointerover', 'pointerenter', 'pointermove', 'pointerdown', 'pointerup']) a.el.dispatchEvent(new PointerEvent(k, { bubbles: k !== 'pointerenter', clientX: x, clientY: y, pointerId: 1, isPrimary: true })); if (a.el.click) a.el.click(); else a.el.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y })); a.over = true; }
          else if (a.do === 'type') { a.el.focus?.(); }
        } catch (e) { V.log.push(`${a.no}줄: ${e.message}`); }
      }
      if (a.done && a.do === 'drag') {
        const k = ease(clamp((s - a.t) / 1.1)), v = a.v0 + (+a.val - a.v0) * k, st = +a.el.step || 1, put = Math.round(v / st) * st;
        x = a.px(v); moving = true; if (+a.el.value !== put) { a.el.value = put; a.el.dispatchEvent(new Event('input', { bubbles: true })); } if (k >= 1) { a.over = true; a.el.dispatchEvent(new Event('change', { bubbles: true })); }
      }
      if (a.done && a.do === 'type') { const n = Math.min(a.val.length, Math.floor((s - a.t) * 16)); moving = true; if (a.el.value !== a.val.slice(0, n)) { a.el.value = a.val.slice(0, n); a.el.dispatchEvent(new Event('input', { bubbles: true })); } if (n >= a.val.length) a.over = true; }
    }
    // 그리기
    const age = now - seen, on = seen ? 1 - clamp((age - 2600) / 400) : 0, press = clamp(1 - Math.abs(now - (V.press ?? -1e9) - 60) / 140), w = (now - (V.press ?? -1e9)) / 420;
    arrow.setAttribute('transform', `translate(${x} ${y}) scale(${.43 * (1 - press * .16)})`); arrow.style.opacity = on;
    wave.setAttribute('cx', x); wave.setAttribute('cy', y); wave.setAttribute('r', 8 + 34 * clamp(w)); wave.style.opacity = w < 1 ? (1 - w) * .9 : 0;
    let m = 0;
    if (mark && mark.el.isConnected && mark.el.getClientRects().length) {
      const r = mark.el.getBoundingClientRect(), p = 9, a = (now - mark.t) / 450, out = clamp((now - mark.t - 3600) / 350); m = out < 1 ? 1 : 0;
      for (const [k, v] of Object.entries({ x: r.left - p, y: r.top - p, width: r.width + p * 2, height: r.height + p * 2, rx: 14, 'stroke-dasharray': `${100 * ease(clamp(a))} 200`, stroke: document.documentElement.hasAttribute('data-flood') || mark.el.parentElement?.closest('.say, .turn') ? '#17130F' : mark.el.matches('.say, .turn') || mark.el.querySelector('.say, .turn') ? '#FFFDF8' : '#A78BFA' })) ring.setAttribute(k, v);
      ring.style.opacity = clamp(a * 4) * (1 - out); if (out >= 1) mark = null;
    } else ring.style.opacity = 0;
    return moving || m || (on > 0 && on < 1) || w < 1 || press > 0;
  }
  /** 시계를 ms 만큼 돌린다. 화면이 바뀌었을 수 있으면 true */
  V.tick = (ms) => {
    const end = now + ms; busy = false;
    for (let guard = 0; guard < 2000; guard++) {
      let next = null, id = 0; for (const [i, t] of timers) if (t.at <= end && (!next || t.at < next.at)) { next = t; id = i; }
      if (!next) break; now = Math.max(now, next.at); if (next.every) next.at += next.every; else timers.delete(id);
      busy = true; try { typeof next.f === 'function' ? next.f(...next.a) : 0; } catch (e) { V.log.push('타이머: ' + e.message); }
    }
    now = end; const q = raf; raf = []; for (const [, f] of q) { busy = true; try { f(now); } catch (e) { V.log.push('rAF: ' + e.message); } }
    if (V.rec) { if (!box) build(); if (perform((now - V.t0) / 1000)) busy = true; }
    return animate() || busy;
  };
  V.root = () => window.Reveal && Reveal.getCurrentSlide && Reveal.getCurrentSlide();
  V.begin = (acts) => { V.acts = acts; V.t0 = now; V.rec = true; };
})();
