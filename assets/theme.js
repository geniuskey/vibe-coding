/*
 * 라이트/다크 테마 — 모든 페이지가 공유한다.
 *
 * 덱의 CSS는 "다크 한 벌"만 쓴다. 라이트는 이 파일이 그 CSS를 읽어 자동으로 만든다.
 *   - 다크일 때는 아무것도 바꾸지 않는다(원본 그대로).
 *   - 라이트일 때만 <style> · style="" · SVG fill/stroke 의 색을 "쓰임새"에 따라 옮긴다.
 *       글자  밝은 글자 → 짙은 잉크, 강조색은 같은 색상(hue)의 진한 색으로
 *       배경  어두운 면 → 흰 면, 옅은 강조 배경은 그대로 옅게
 *       그림자 검은 그림자는 연하게, 글자 그림자는 없앤다
 *   - 원래부터 밝은 면(예시 UI 화면)과 그 위의 짙은 글자는 건드리지 않는다.
 *
 * 붙이는 법 — <head> 의 마지막 <style> 다음에 동기로 (깜빡임 방지):
 *   <script src="../assets/theme.js"></script>
 *
 * 덱에서 조절하는 법
 *   - 색을 절대 바꾸면 안 되는 CSS 는 주석으로 감싼다:  / * @keep-colors * / … / * @end-keep * /
 *   - 요소(와 자손)의 style="" · SVG 색을 지키려면  data-keep-colors
 *     여럿이면 <html data-keep-in=".mock, .demo"> 처럼 선택자로
 *   - 이미 밝은 덱이라 변환이 필요 없으면  <style data-theme-skip>
 *   - 라이트에서만 다르게 하려면  html[data-theme="light"] .foo { … }  — 이 규칙은 변환하지 않는다.
 *   - 배경이 투명한 <canvas> 는  class="theme-invert"  — 라이트에서 명암만 뒤집는다.
 *   - JS 에서:  VibeTheme.get() / .set('light') / .toggle() ,  window 의 'vibe:theme' 이벤트
 *
 * 고르는 순서: ?theme=light|dark (저장 안 함) → 인쇄(?print-pdf)면 라이트 → 사용자가 고른 값(localStorage) → 다크
 */
(function () {
  'use strict';
  var KEY = 'vibe-theme';
  var root = document.documentElement;

  /* ───────── 색 계산 (OKLCH) ───────── */
  function lin(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function gam(v) { return v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; }
  function toLch(r, g, b) {
    r = lin(r); g = lin(g); b = lin(b);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    var m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    var s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    var L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    var A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    var B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return { L: L, C: Math.hypot(A, B), h: Math.atan2(B, A) };
  }
  function toRgb(L, C, h) {
    for (var k = 0; k < 24; k++, C *= 0.9) { // 화면이 못 내는 색이면 채도를 낮춘다
      var a = C * Math.cos(h), b = C * Math.sin(h);
      var l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
      var m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
      var s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
      var rgb = [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
      ];
      if (rgb.every(function (v) { return v >= -0.002 && v <= 1.002; })) break;
    }
    return rgb.map(function (v) { return Math.round(255 * Math.min(1, Math.max(0, gam(Math.min(1, Math.max(0, v)))))); });
  }
  function parse(str) {
    var s = str.trim().toLowerCase(), m;
    if (s === 'white') return [255, 255, 255, 1];
    if (s === 'black') return [0, 0, 0, 1];
    if (s[0] === '#') {
      var x = s.slice(1);
      if (x.length === 3 || x.length === 4) x = x.replace(/./g, '$&$&');
      if (x.length !== 6 && x.length !== 8) return null;
      return [0, 2, 4].map(function (i) { return parseInt(x.substr(i, 2), 16); })
        .concat(x.length === 8 ? parseInt(x.substr(6, 2), 16) / 255 : 1);
    }
    if ((m = s.match(/^rgba?\(([^)]*)\)$/))) {
      var p = m[1].split(/[\s,\/]+/).filter(Boolean);
      if (p.length < 3) return null;
      var v = p.map(function (t, i) { return parseFloat(t) * (/%$/.test(t) ? (i < 3 ? 2.55 : 0.01) : 1); });
      return v.slice(0, 4).some(isNaN) ? null : [v[0], v[1], v[2], v.length > 3 ? v[3] : 1];
    }
    return null;
  }

  var INK = 4.85; // 잉크·그림자의 색상각(남보라) — 순수한 검정보다 화면과 어울린다
  var clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };

  // 노랑은 어둡게 하면 올리브색이 된다 — 짙은 쪽은 호박색으로 돌린다
  var amber = function (h) { return h > 1.2 && h < 1.95 ? 1.05 + (h - 1.2) * 0.2 : h; };

  // 역할별 변환: (밝기 L, 채도 C, 색상 h, 투명도 a) → [L, C, h, a] · null 이면 원본 유지
  var ROLE = {
    text: function (L, C, h, a) {
      if (L <= 0.5) return null; // 이미 짙은 글자
      if (C < 0.03) return [Math.min(0.48, 0.21 + (1 - L) * 0.85), 0.025, INK, a];
      return [Math.min(0.49, 0.21 + (1 - L) * 0.85 + C * 1.25), C * 1.25, amber(h), a];
    },
    // 그라데이션 글자 — 크게 쓰므로 조금 더 밝고 선명하게
    display: function (L, C, h, a) {
      if (L <= 0.5) return null;
      return C < 0.03 ? ROLE.text(L, C, h, a) : [0.55, Math.max(C * 1.5, 0.17), amber(h), a];
    },
    bg: function (L, C, h, a) {
      if (L < 0.08 && a < 0.8) return [0.35, 0.06, INK, a * 0.14]; // 검은 반투명 = 움푹한 면
      if (L < 0.42) {
        var lit = L <= 0.15 ? 0.972 : L <= 0.22 ? 0.972 + (L - 0.15) * 0.4 : 1 - (L - 0.22) * 0.3;
        if (C < 0.045) return [lit, 0.006, INK, a];
        return [lit - (C - 0.03) * 0.55, Math.min(0.05, (C - 0.015) * 0.7), h, a];
      }
      if (C < 0.045) {
        if (a >= 0.85) return L >= 0.75 ? null : [0.5 + L * 0.45, C, h, a]; // 원래 밝은 면은 유지
        return [0.35, 0.06, INK, a * 0.7];
      }
      if (a < 0.45) return [Math.min(L, 0.64), C, h, a * 0.95];
      return L > 0.86 ? null : [clamp(L, 0.77, 0.86), Math.min(C, 0.16), h, a];
    },
    border: function (L, C, h, a) {
      if (L < 0.45) return [0.87, Math.min(C, 0.03), h, a];
      if (C < 0.045) return a >= 0.85 ? (L > 0.8 ? null : [0.8, C, h, a]) : [0.35, 0.06, INK, a * 0.95];
      return [Math.min(L, 0.62), C, h, Math.min(1, a * 1.05)];
    },
    fill: function (L, C, h, a) {
      if (L < 0.42) return ROLE.bg(Math.max(L, 0.09), C, h, a);
      if (C < 0.045) return ROLE.text(L, C, h, a);
      return [Math.min(L, 0.55), C * 1.1, amber(h), a];
    },
    shadow: function (L, C, h, a) {
      if (L > 0.9 && C < 0.045) return null; // inset 하이라이트
      if (C < 0.06 || L < 0.35) return [0.35, 0.07, INK, a * 0.26];
      return [Math.min(L, 0.72), C, h, a * 0.6];
    },
    tshadow: function (L, C, h, a) {
      return C < 0.06 || L < 0.35 ? [1, 0, 0, 0] : [Math.min(L, 0.75), C, h, a * 0.3];
    },
    keep: function () { return null; },
  };

  var memo = {};
  function convert(str, role) {
    var key = role + '|' + str;
    if (key in memo) return memo[key];
    var c = parse(str), out = str;
    if (c && c[3] > 0) {
      var o = toLch(c[0], c[1], c[2]);
      var r = ROLE[role](o.L, o.C, o.h, c[3]);
      if (r) {
        var rgb = toRgb(r[0], r[1], r[2]);
        out = r[3] >= 0.995 ? 'rgb(' + rgb.join(',') + ')' : 'rgba(' + rgb.join(',') + ',' + (+r[3].toFixed(3)) + ')';
      }
    }
    return (memo[key] = out);
  }

  /* ───────── CSS 값 변환 ───────── */
  // 문자열·url() 은 통째로 건너뛰고 색만 잡는다
  var TOKEN = /"[^"]*"|'[^']*'|url\((?:"[^"]*"|'[^']*'|[^)]*)\)|#[0-9a-f]{3,8}\b|rgba?\([^()]*\)|(?:^|[\s,(])(?:white|black)(?=$|[\s,)!])/gi;
  var HAS_COLOR = /#[0-9a-f]{3,8}\b|rgba?\(|\b(?:white|black)\b|var\(--/i;
  var LITERAL = /#[0-9a-f]{3,8}\b|rgba?\(|\b(?:white|black)\b/i;

  function roleOf(prop) {
    if (/mask|^content$|^font|^transition|^animation|^will-change/.test(prop)) return null;
    if (prop === 'text-shadow') return 'tshadow';
    if (/shadow|filter/.test(prop)) return 'shadow';
    if (/^(fill|stroke|stop-color|flood-color|accent-color|scrollbar-color)$/.test(prop)) return 'fill';
    if (/^background/.test(prop)) return 'bg';
    if (/^(border|outline|column-rule)/.test(prop)) return 'border';
    if (/color$|^text-decoration|^text-emphasis|text-stroke/.test(prop)) return 'text';
    return null;
  }

  // 색을 담은 변수(--accent 등)는 글자·배경·테두리에 두루 쓰이므로 역할별 사본을 만든다:
  //   --accent(글자) · --accent--bg · --accent--border · --accent--fill
  // (display 는 사본이 없어 --accent 를 그대로 쓴다)
  var SUFFIX = { bg: '--bg', border: '--border', fill: '--fill', shadow: '--border', tshadow: '--border' };
  var colorVars = {};
  function value(v, role) {
    v = v.replace(TOKEN, function (t) {
      if (/^["']|^url/i.test(t)) return t;
      var lead = /^[\s,(]/.test(t) ? t[0] : '';
      return lead + convert(t.slice(lead.length), role);
    });
    var suf = SUFFIX[role];
    return suf ? v.replace(/var\(\s*(--[\w-]+)/g, function (m, n) { return colorVars[n] ? 'var(' + n + suf : m; }) : v;
  }
  function defineVar(name, v, keep) {
    var out = name + ':' + (keep ? v : value(v, 'text'));
    ['bg', 'border', 'fill'].forEach(function (r) {
      out += ';' + name + SUFFIX[r] + ':' + (keep ? v : value(v, r));
    });
    return out;
  }

  var KEEP = /\/\*\s*@keep-colors[\s\S]*?\/\*\s*@end-keep\s*\*\//g;
  var DECL = /([-\w]+)\s*:\s*((?:"[^"]*"|'[^']*'|\([^()]*(?:\([^()]*(?:\([^()]*\)[^()]*)*\)[^()]*)*\)|[^;"'()])+)/g;
  var strip = function (css) { return css.replace(/\/\*[\s\S]*?\*\//g, ''); };

  function collectVars(css) {
    var found = true, re = /(--[\w-]+)\s*:\s*([^;{}]+)/g, pairs = [], m;
    css = strip(css);
    while ((m = re.exec(css))) pairs.push([m[1], m[2]]);
    while (found) { // --a: var(--b) 처럼 이어진 변수까지
      found = false;
      pairs.forEach(function (p) {
        if (colorVars[p[0]]) return;
        var ref = (p[1].match(/var\(\s*(--[\w-]+)/) || [])[1];
        if ((LITERAL.test(p[1]) && !/url\(/.test(p[1])) || (ref && colorVars[ref])) { colorVars[p[0]] = true; found = true; }
      });
    }
  }

  function block(body, keep) {
    var clipped = /background-clip\s*:\s*text/.test(body);
    // "색 버튼 + 흰 글자"는 라이트에서도 그대로가 맞다. hsl() 로 칠한 면은 변환하지 않으니 글자도 둔다
    var solid = false, m;
    if (!keep && /background[^;]*hsla?\(/.test(body)) solid = true;
    else if (!keep && (m = body.match(/(?:^|[;\s])color\s*:\s*(#[0-9a-f]{3,8}\b|white)/i))) {
      var fg = parse(m[1]), bm = body.match(/background(?:-color)?\s*:\s*(#[0-9a-f]{3,8})\b\s*(?:!important)?\s*(?:;|$)/i), bg = bm && parse(bm[1]);
      if (fg && bg) {
        var f = toLch(fg[0], fg[1], fg[2]), b = toLch(bg[0], bg[1], bg[2]);
        solid = f.L > 0.9 && b.L > 0.36 && b.L < 0.68 && b.C > 0.07;
      }
    }
    return body.replace(DECL, function (all, prop, v) {
      if (!HAS_COLOR.test(v)) return all;
      if (prop.indexOf('--') === 0) return colorVars[prop] ? defineVar(prop, v, keep) : all;
      var role = roleOf(prop);
      if (!role || keep) return all;
      if (clipped && role === 'bg') role = 'display';
      if (solid && (prop === 'color' || role === 'bg')) return all;
      return prop + ':' + value(v, role);
    });
  }

  function sheet(css) {
    var kept = [];
    css = css.replace(KEEP, function (m) { kept.push(strip(m)); return '@kept' + (kept.length - 1) + ';'; });
    css = strip(css).replace(/([^{}]*)\{([^{}]*)\}/g, function (all, sel, body) {
      return /\[data-theme=/.test(sel) && /html|:root/.test(sel) ? all : sel + '{' + block(body, false) + '}';
    });
    return css.replace(/@kept(\d+);/g, function (m, i) {
      return kept[i].replace(/\{([^{}]*)\}/g, function (all, body) { return '{' + block(body, true) + '}'; });
    });
  }

  /* ───────── 적용 / 되돌리기 ───────── */
  var styles = [];   // { el, dark, light }
  var inline = [];   // { el, prop|attr, dark, pri, light }
  var seen = new WeakSet();
  var observer = null;
  var keepIn = '[data-keep-colors],#qa-root' + (root.dataset.keepIn ? ',' + root.dataset.keepIn : '');
  var SVG_ATTR = ['fill', 'stroke', 'stop-color'];

  function convertStyles() {
    var fresh = Array.prototype.filter.call(document.querySelectorAll('style'), function (el) {
      return !seen.has(el) && !el.hasAttribute('data-theme-skip');
    });
    fresh.forEach(function (el) { seen.add(el); collectVars(el.textContent); });
    fresh.forEach(function (el) {
      var rec = { el: el, dark: el.textContent, light: sheet(el.textContent) };
      styles.push(rec);
      rec.el.textContent = rec.light;
    });
  }

  function convertInline(scope) {
    if (!scope || scope.nodeType !== 1) return;
    var nodes = [scope].concat(Array.prototype.slice.call(
      scope.querySelectorAll('[style],[fill],[stroke],[stop-color]')));
    nodes.forEach(function (el) {
      if (seen.has(el) || el === root || !el.style) return;
      var css = el.getAttribute('style');
      var attrs = SVG_ATTR.filter(function (a) { var v = el.getAttribute(a); return v && LITERAL.test(v) && !/url\(/.test(v); });
      if (!(css && HAS_COLOR.test(css)) && !attrs.length) return;
      if (el.closest(keepIn)) return;
      seen.add(el);
      if (css) {
        var m, re = new RegExp(DECL.source, 'g'), clipped = /background-clip\s*:\s*text/.test(css);
        while ((m = re.exec(css))) {
          if (!HAS_COLOR.test(m[2])) continue;
          var prop = m[1], raw = m[2].replace(/\s*!important\s*$/, '').trim();
          var pri = /!important\s*$/.test(m[2]) ? 'important' : '';
          if (prop.indexOf('--') === 0) {
            if (!LITERAL.test(raw) && !/var\(/.test(raw)) continue;
            setInline(el, prop, raw, pri, value(raw, 'text'));
            // CSS 쪽이 var(--c--bg) 를 찾을 때 이 요소의 값을 쓰도록 사본도 심는다
            ['bg', 'border', 'fill'].forEach(function (r) { setInline(el, prop + SUFFIX[r], '', pri, value(raw, r)); });
            continue;
          }
          var role = roleOf(prop);
          if (!role) continue;
          if (clipped && role === 'bg') role = 'display';
          setInline(el, prop, raw, pri, value(raw, role));
        }
      }
      attrs.forEach(function (a) {
        var v = el.getAttribute(a), light = value(v, 'fill');
        if (light === v) return;
        inline.push({ el: el, attr: a, dark: v, light: light });
        el.setAttribute(a, light);
      });
    });
  }
  function setInline(el, prop, dark, pri, light) {
    if (dark === light) return;
    inline.push({ el: el, prop: prop, dark: dark, pri: pri, light: light });
    el.style.setProperty(prop, light, pri);
  }

  // style="--c: …" 처럼 인라인에서만 정의되는 변수도 <style> 변환 전에 알아야 한다
  function collectInlineVars(scope) {
    if (!scope) return;
    Array.prototype.forEach.call(scope.querySelectorAll('[style*="--"]'), function (el) { collectVars(el.getAttribute('style')); });
  }

  function restyle() { // 새로 알게 된 변수를 반영해 다시 만든다
    styles.forEach(function (r) {
      var next = sheet(r.dark);
      if (next !== r.light) { r.light = next; r.el.textContent = next; }
    });
  }

  function refresh() {
    if (current !== 'light') return;
    var before = Object.keys(colorVars).length;
    collectInlineVars(document.body);
    convertStyles();
    if (Object.keys(colorVars).length !== before) restyle();
    convertInline(document.body);
    if (!observer && document.body && window.MutationObserver) {
      // 차트처럼 나중에 그려지는 내용 — 새로 붙은 요소만 본다(애니메이션에는 영향 없음)
      observer = new MutationObserver(function (list) {
        list.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, convertInline); });
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  function restore() {
    if (observer) { observer.disconnect(); observer = null; }
    styles.forEach(function (r) { r.el.textContent = r.dark; seen.delete(r.el); });
    inline.reverse().forEach(function (r) {
      if (r.attr) { if (r.el.getAttribute(r.attr) === r.light) r.el.setAttribute(r.attr, r.dark); }
      else if (r.dark) r.el.style.setProperty(r.prop, r.dark, r.pri);
      else r.el.style.removeProperty(r.prop);
      seen.delete(r.el);
    });
    styles = []; inline = [];
  }

  /* ───────── 상태 ───────── */
  var valid = function (t) { return t === 'light' || t === 'dark' ? t : null; };
  function saved() { try { return valid(localStorage.getItem(KEY)); } catch (_) { return null; } }
  var current = null;

  function apply(next) {
    if (next === current) return;
    var first = current === null;
    current = next;
    root.setAttribute('data-theme', next);
    root.style.colorScheme = next === 'light' ? 'light' : ''; // 스크롤바·select 같은 네이티브 UI
    if (next === 'light') refresh();
    else if (!first) restore();
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta && !('fixed' in meta.dataset)) { // 덱 색을 쓰는 덱은 두 테마의 표지가 같다
      if (!meta.dataset.dark) meta.dataset.dark = meta.content;
      meta.content = next === 'light' ? '#F6F7FC' : meta.dataset.dark;
    }
    if (!first) window.dispatchEvent(new CustomEvent('vibe:theme', { detail: { theme: next } }));
  }

  window.VibeTheme = {
    get: function () { return current; },
    set: function (t) {
      if (!valid(t)) return;
      try { localStorage.setItem(KEY, t); } catch (_) {}
      apply(t);
    },
    toggle: function () { this.set(current === 'light' ? 'dark' : 'light'); },
    refresh: refresh,
  };

  var query = new URLSearchParams(location.search);
  apply(valid(query.get('theme')) || (query.has('print-pdf') && 'light') || saved() || 'dark');
  document.addEventListener('DOMContentLoaded', refresh);
  // 다른 탭에서 바꾸면 같이 바뀐다
  window.addEventListener('storage', function (e) { if (e.key === KEY && valid(e.newValue)) apply(e.newValue); });
})();
