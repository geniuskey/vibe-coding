/*
 * 그리기 도구 — 색, 움직임 곡선, 글자, 말풍선, 등장인물, 소품.
 * 모든 그림은 시각 하나만 받아서 그린다. 같은 시각이면 언제나 같은 그림이 나오므로 되감기, 건너뛰기, 영상 뽑기가 저절로 맞는다.
 * 화면 좌표는 가로 화면 1920×1080, 세로 화면 1080×1920 이고, 남는 자리(V.x0~V.x1, V.y0~V.y1)까지 바탕을 채운다.
 */
(function () {
  'use strict';
  var F = window.F = {}, PI = Math.PI, TAU = PI * 2;
  var INK = F.INK = '#17130F', PAPER = F.PAPER = '#FFFDF8', HOT = F.HOT = '#E8371F', ME = F.ME = '#B9A9FF', ME2 = F.ME2 = '#6B3FE4';
  // 바탕색은 덱 색 그대로 (assets/decks.js). floor 는 바닥, deep 은 짙은 글씨와 그림자
  F.pal = {
    sun: { bg: '#FFB83A', floor: '#F7A822', deep: '#C26A00' }, orange: { bg: '#FF9F52', floor: '#F68D3C', deep: '#C95506' },
    coral: { bg: '#FF8A6B', floor: '#F67858', deep: '#C93A17' }, pink: { bg: '#FF9BC8', floor: '#F688BA', deep: '#D32A7E' },
    violet: { bg: '#C4A6FF', floor: '#B593F7', deep: '#6B3FE4' }, sky: { bg: '#5CC8FF', floor: '#45B7F2', deep: '#0B78CC' },
    teal: { bg: '#3FD3D8', floor: '#2BC2C8', deep: '#007C89' }, mint: { bg: '#5FDCA8', floor: '#4ACC96', deep: '#0A8654' },
    lime: { bg: '#A8E05A', floor: '#98D148', deep: '#3C8A10' }, acid: { bg: '#D8F24A', floor: '#C9E338', deep: '#7A9400' },
    yellow: { bg: '#FFDC3C', floor: '#F7CF22', deep: '#946B00' }, ink: { bg: INK, floor: '#211B16', deep: '#3A322A' },
  };

  /* ───────── 수와 곡선 ───────── */
  var clamp = F.clamp = function (x, a, b) { return x < (a || 0) ? (a || 0) : x > (b === undefined ? 1 : b) ? (b === undefined ? 1 : b) : x; };
  var lerp = F.lerp = function (a, b, t) { return a + (b - a) * t; };
  var E = F.E = {
    lin: function (p) { return p; },
    in2: function (p) { return p * p; }, in3: function (p) { return p * p * p; }, in4: function (p) { return p * p * p * p; },
    out2: function (p) { return 1 - (1 - p) * (1 - p); }, out3: function (p) { return 1 - Math.pow(1 - p, 3); }, out4: function (p) { return 1 - Math.pow(1 - p, 4); }, out5: function (p) { return 1 - Math.pow(1 - p, 5); },
    io2: function (p) { return p < .5 ? 2 * p * p : 1 - Math.pow(2 - 2 * p, 2) / 2; }, io3: function (p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(2 - 2 * p, 3) / 2; }, io4: function (p) { return p < .5 ? 8 * p * p * p * p : 1 - Math.pow(2 - 2 * p, 4) / 2; },
    sin: function (p) { return .5 - .5 * Math.cos(PI * p); },
    back: function (p) { var s = 1.9; p -= 1; return p * p * ((s + 1) * p + s) + 1; },
    back2: function (p) { var s = 3.2; p -= 1; return p * p * ((s + 1) * p + s) + 1; },
    inback: function (p) { return p * p * (2.7 * p - 1.7); },
    elastic: function (p) { return p <= 0 ? 0 : p >= 1 ? 1 : Math.pow(2, -9 * p) * Math.sin((p * 10 - .75) * TAU / 3) + 1; },
    bounce: function (p) { var n = 7.5625, d = 2.75; return p < 1 / d ? n * p * p : p < 2 / d ? n * (p -= 1.5 / d) * p + .75 : p < 2.5 / d ? n * (p -= 2.25 / d) * p + .9375 : n * (p -= 2.625 / d) * p + .984375; },
    step: function (p) { return p >= 1 ? 1 : 0; },
  };
  /** b 가 a 에서 z 로 가는 동안 0→1 */
  var seg = F.seg = function (b, a, z, e) { var p = clamp((b - a) / (z - a)); return e ? E[e](p) : p; };
  /** 정해 둔 때의 값 사이를 잇는다: K(b, [[0, 100], [2, 300, 'out3'], …]) — 곡선 이름은 도착하는 쪽에 적는다. 값은 수나 배열 */
  F.K = function (b, k) {
    if (b <= k[0][0]) return k[0][1];
    for (var i = 1; i < k.length; i++) if (b < k[i][0]) {
      var p = E[k[i][2] || 'io3']((b - k[i - 1][0]) / (k[i][0] - k[i - 1][0])), u = k[i - 1][1], v = k[i][1];
      return typeof u === 'number' ? lerp(u, v, p) : u.map(function (x, j) { return lerp(x, v[j], p); });
    }
    return k[k.length - 1][1];
  };
  /** 부딪힌 뒤 출렁임. times 가운데 지난 것들이 겹친다. 바로 그때 1 */
  F.wob = function (b, times, f, d) {
    var s = 0; times = [].concat(times); f = f || 1.6; d = d || 2.6;
    for (var i = 0; i < times.length; i++) { var t = b - times[i]; if (t >= 0 && t < 5) s += Math.cos(t * f * TAU) * Math.exp(-t * d); }
    return s;
  };
  /** 뛰어오르는 높이 0→1→0 */
  F.arc = function (b, a, z) { var p = (b - a) / (z - a); return p <= 0 || p >= 1 ? 0 : 4 * p * (1 - p); };
  F.last = function (b, times) { var n = -1; for (var i = 0; i < times.length; i++) if (b >= times[i]) n = i; return n; };
  F.rnd = function (n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  var hex = function (h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; };
  F.mix = function (a, b, t) { t = clamp(t); if (!t) return a; if (t === 1) return b; var A = hex(a), B = hex(b), r = '#'; for (var i = 0; i < 3; i++) { var v = Math.round(lerp(A[i], B[i], t)).toString(16); r += v.length < 2 ? '0' + v : v; } return r; };
  /** 화면 비율에 맞춘 자리. k 는 화소 배율 */
  F.view = function (W, H) {
    var tall = W < H, w = tall ? 1080 : 1920, h = tall ? 1920 : 1080, k = Math.min(W / w, H / h);
    return { tall: tall, k: k, w: w, h: h, cx: w / 2, cy: h / 2, W: W, H: H, x0: (w - W / k) / 2, y0: (h - H / k) / 2, x1: (w + W / k) / 2, y1: (h + H / k) / 2 };
  };

  /* ───────── 모양 ───────── */
  var rr = F.rr = function (c, x, y, w, h, r) { r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  var box = F.box = function (c, x, y, w, h, r, col, line, lw) { if (w <= 0 || h <= 0) return; rr(c, x, y, w, h, r); if (col) { c.fillStyle = col; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw || 8; c.stroke(); } };
  var dot = F.dot = function (c, x, y, r, col, line, lw) { if (r <= 0) return; c.beginPath(); c.arc(x, y, r, 0, TAU); if (col) { c.fillStyle = col; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw || 8; c.stroke(); } };
  F.oval = function (c, x, y, rx, ry, col) { if (rx <= 0 || ry <= 0) return; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = col; c.fill(); };
  var path = F.path = function (c, d, col, line, lw) { var p = PATHS.get(d); if (!p) PATHS.set(d, p = new Path2D(d)); if (col) { c.fillStyle = col; c.fill(p); } if (line) { c.strokeStyle = line; c.lineWidth = lw || 8; c.lineCap = c.lineJoin = 'round'; c.stroke(p); } };
  var PATHS = new Map();
  F.line = function (c, pts, col, lw, close) { c.beginPath(); pts.forEach(function (p, i) { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); if (close) c.closePath(); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
  F.poly = function (c, pts, col, line, lw) { c.beginPath(); pts.forEach(function (p, i) { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); if (line) { c.strokeStyle = line; c.lineWidth = lw || 8; c.lineJoin = 'round'; c.stroke(); } if (col) { c.fillStyle = col; c.fill(); } };
  F.fill = function (c, V, col) { c.fillStyle = col; c.fillRect(V.x0 - 2, V.y0 - 2, V.x1 - V.x0 + 4, V.y1 - V.y0 + 4); };
  F.floor = function (c, V, y, col) { c.fillStyle = col; c.fillRect(V.x0 - 400, y, V.x1 - V.x0 + 800, V.y1 - y + 900); };
  F.star = function (c, x, y, r, n, k, rot, col, line, lw) { var p = []; for (var i = 0; i < n * 2; i++) { var a = (rot || 0) + i / n * PI - PI / 2, q = i % 2 ? r * k : r; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } F.poly(c, p, col, line, lw); };
  /** 옮기고 돌리고 키운 자리에서 그리기 */
  var at = F.at = function (c, x, y, o, fn) { c.save(); c.translate(x, y); if (o.r) c.rotate(o.r); var s = o.s === undefined ? 1 : o.s; if (o.k) c.transform(1, 0, o.k, 1, 0, 0); c.scale(s * (o.sx || 1), s * (o.sy || 1)); if (o.a !== undefined) c.globalAlpha *= o.a; fn(c); c.restore(); };
  /** 카메라: 세계의 (x, y) 가 화면 가운데에 온다. 흔들림은 px */
  F.cam = function (c, V, o, fn) { c.save(); c.translate((o.cx === undefined ? V.cx : o.cx) + (o.jx || 0), (o.cy === undefined ? V.cy : o.cy) + (o.jy || 0)); if (o.r) c.rotate(o.r); c.scale(o.z || 1, o.z || 1); c.translate(-o.x, -o.y); fn(c); c.restore(); };
  /** 지금 카메라로 보이는 세계의 네 모서리에 색을 채운다 */
  F.sky = function (c, col) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = col; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); };
  /** (x, y) 에서 번지는 색. p 0→1 이면 화면을 다 덮는다 */
  F.flood = function (c, V, x, y, p, col) { if (p <= 0) return; if (p >= 1) return F.fill(c, V, col); dot(c, x, y, p * Math.hypot(Math.max(x - V.x0, V.x1 - x), Math.max(y - V.y0, V.y1 - y)) + 2, col); };
  F.shake = function (b, times, amp) { var k = F.wob(b, times, 3.1, 4.5) * amp; return [k * .35, k]; };

  /* ───────── 글자 ───────── */
  var FAM = { sans: 'Pretendard, sans-serif', mono: '"JetBrains Mono", Pretendard, monospace' };
  var ruler = document.createElement('canvas').getContext('2d'), LAY = new Map();
  F.fontsReady = function () { LAY.clear(); };
  var lay = F.lay = function (str, w, tr, fam) {
    var key = w + '|' + tr + '|' + fam + '|' + str, L = LAY.get(key);
    if (L) return L;
    ruler.font = w + ' 200px ' + FAM[fam];
    var ch = Array.from(str), pre = '', xs = [], ws = [];
    ch.forEach(function (g, i) { var x = ruler.measureText(pre).width; pre += g; xs.push(x / 200 + i * tr); ws.push((ruler.measureText(pre).width - x) / 200); });
    L = { ch: ch, xs: xs, ws: ws, w: ch.length ? xs[ch.length - 1] + ws[ch.length - 1] : 0 };
    if (LAY.size > 4000) LAY.clear();
    LAY.set(key, L); return L;
  };
  F.width = function (str, size, w, tr, fam) { return Math.max.apply(null, String(str).split('\n').map(function (r) { return lay(r, w || 900, tr === undefined ? -.045 : tr, fam || 'sans').w * size; })); };
  /**
   * 글자. o: size, w(굵기), col, al(l c r), tr(자간 em), lh(줄 간격), va(mid 가운데 · top 위 · base 밑선), fam(sans mono)
   *   fx(글자 번호, 줄, 줄 안의 번호, 글자) → { x, y, r, s, sx, sy, a, col } 또는 false(그리지 않음). 글자의 아래 가운데가 기준
   */
  F.text = function (c, str, x, y, o) {
    var rows = Array.isArray(str) ? str : String(str).split('\n'), size = o.size, w = o.w || 900, tr = o.tr === undefined ? -.045 : o.tr, lh = (o.lh || 1.2) * size, fam = o.fam || 'sans', n = 0;
    var y0 = o.va === 'top' ? y + size * .86 : o.va === 'base' ? y : y + size * .36 - (rows.length - 1) * lh / 2;
    c.font = w + ' ' + size + 'px ' + FAM[fam]; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillStyle = o.col || INK;
    rows.forEach(function (row, r) {
      var L = lay(row, w, tr, fam), X = x - (o.al === 'c' ? L.w * size / 2 : o.al === 'r' ? L.w * size : 0), Y = y0 + r * lh;
      if (!o.fx) { if (!tr) c.fillText(row, X, Y); else for (var j = 0; j < L.ch.length; j++) if (L.ch[j] !== ' ') c.fillText(L.ch[j], X + L.xs[j] * size, Y); return; }
      for (var i = 0; i < L.ch.length; i++, n++) {
        var f = o.fx(n, r, i, L.ch[i], L.ch.length); if (!f || L.ch[i] === ' ') continue;
        var gw = L.ws[i] * size;
        c.save(); c.translate(X + L.xs[i] * size + gw / 2 + (f.x || 0) * size, Y + (f.y || 0) * size); if (f.r) c.rotate(f.r);
        c.scale((f.s === undefined ? 1 : f.s) * (f.sx || 1), (f.s === undefined ? 1 : f.s) * (f.sy || 1)); if (f.a !== undefined) c.globalAlpha *= f.a; if (f.col) c.fillStyle = f.col;
        c.fillText(L.ch[i], -gw / 2, 0); c.restore();
      }
    });
    return { h: rows.length * lh };
  };
  /** 큰 글(cap). 줄마다 정해진 때에 아래에서 한 글자씩 올라오고, 나갈 때는 위로 빠진다. hi: { 줄: 색 } */
  F.cap = function (c, l, b, x, y, o) {
    if (b < l.at - .01 || b > l.out + .7) return;
    var lh = o.lh || 1.2, size = o.size, top = y - (o.va === 'top' ? 0 : l.rows.length * lh * size / 2);
    l.rows.forEach(function (row, r) {
      var t0 = l.ats[r]; if (b < t0) return;
      c.save(); c.beginPath(); c.rect(x - 4000, top + r * lh * size - size * .1, 8000, size * 1.24); c.clip();
      F.text(c, row, x, top + r * lh * size, { size: o.sizes ? o.sizes[r] : size, w: o.w || 930, col: (o.hi && o.hi[r]) || o.col, al: o.al, va: 'top', tr: o.tr, fx: function (i) {
        return { y: 1.2 * (1 - seg(b, t0 + i * .035, t0 + .55 + i * .035, 'out4')) - 1.25 * seg(b, l.out + i * .012, l.out + .4 + i * .012, 'in3') };
      } });
      c.restore();
    });
  };

  /* ───────── 말풍선 ─────────
   * o: x, y  꼬리 끝이 있는 자리   size  글자 크기   dir  꼬리가 나가는 쪽(d 아래, u 위, l 왼쪽, r 오른쪽)   off  꼬리에서 상자 가운데까지 옆으로 민 거리(px)
   */
  F.say = function (c, l, b, o) {
    var open = l.at - .3; if (b < open || b > l.out + .35) return null;
    var me = l.who === 'me', size = o.size || 58, dir = o.dir || 'd', off = o.off || 0, full = l.text.split('\n'), k, text, rows, w, h, caret = me;
    var W = 750, TR = -.035, LH = 1.34;
    var wid = function (s) { return Math.max.apply(null, s.split('\n').map(function (r) { return lay(r, W, TR, 'sans').w * size; })); };
    if (me) {
      var f = (b - l.at) / l.rate; k = Math.floor(f); text = k < 0 ? '' : l.keys[Math.min(k, l.keys.length - 1)];
      var a = k < 1 ? '' : l.keys[Math.min(k - 1, l.keys.length - 1)], p = clamp(f - k);
      w = k < 0 ? 0 : k >= l.keys.length ? wid(text) : lerp(wid(a), wid(text), E.out3(p));
      var n1 = text.split('\n').length, n0 = a.split('\n').length; h = (k >= l.keys.length || k < 0 ? n1 : lerp(n0, n1, E.out3(p))) * size * LH;
      w = Math.max(w, size * .3) + size * (l.send ? 1.5 : .3);
    } else {
      k = Math.floor((b - l.at) / l.rate); text = l.text; w = wid(l.text); h = full.length * size * LH;
    }
    var px = size * .62, py = size * .3, bw = w + px * 2, bh = h + py * 2, tail = o.tail === undefined ? size * .6 : o.tail;
    // 꼬리 끝(0, 0)을 기준으로 상자의 자리
    var bx = dir === 'l' ? tail : dir === 'r' ? -tail - bw : -bw / 2 + off, by = dir === 'd' ? -tail - bh : dir === 'u' ? tail : -bh / 2 + off;
    if (o.keep && me && (dir === 'd' || dir === 'u')) { var fw = Math.max(wid(l.text), size * .3) + size * (l.send ? 1.5 : .3) + px * 2; bx = -fw / 2 + off; } // 왼쪽 끝을 붙잡고 오른쪽으로 자란다
    var s = seg(b, open, open + .42, 'back') * (1 - seg(b, l.out, l.out + .3, 'inback')), press = l.send ? F.wob(b, l.send, 1.5, 4) : 0;
    if (s <= 0) return null;
    var out = { bx: o.x + bx, by: o.y + by, bw: bw, bh: bh };
    at(c, o.x, o.y, { s: s, sx: 1 + press * .035, sy: 1 - press * .07 }, function () {
      var col = o.fill || (me ? ME : PAPER), ink = o.ink || INK, R = Math.min(bh / 2, size * .82), q = size * .34, m;
      c.fillStyle = col; rr(c, bx, by, bw, bh, R); c.fill();
      if (dir !== 'n') {
        c.beginPath();
        if (dir === 'd' || dir === 'u') { m = clamp(0, bx + R + q, bx + bw - R - q); var ey = dir === 'd' ? by + bh - 1 : by + 1, tip = clamp(0, m - q * .5, m + q * 1.1); c.moveTo(m - q, ey); c.quadraticCurveTo(m - q * .2, ey, tip, 0); c.quadraticCurveTo(m + q * .8, ey, m + q, ey); }
        else { m = clamp(0, by + R + q * .2, by + bh - R - q * .2); var ex = dir === 'l' ? bx + 1 : bx + bw - 1; c.moveTo(ex, m - q); c.quadraticCurveTo(ex, m - q * .2, 0, 0); c.quadraticCurveTo(ex, m + q * .8, ex, m + q); }
        c.closePath(); c.fill();
      }
      var tx = bx + px, ty = by + py + size * (LH / 2 + .36);
      c.font = W + ' ' + size + 'px ' + FAM.sans; c.fillStyle = ink; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
      var n = 0; rows = text.split('\n');
      rows.forEach(function (row, r) {
        var L = lay(row, W, TR, 'sans');
        for (var i = 0; i < L.ch.length; i++, n++) {
          if (!me && n > k) return;
          if (L.ch[i] === ' ') continue;
          var pop = me ? 1 : seg(b, l.at + n * l.rate, l.at + n * l.rate + .3, 'back2');
          if (pop === 1) c.fillText(L.ch[i], tx + L.xs[i] * size, ty + r * size * LH);
          else { c.save(); c.translate(tx + (L.xs[i] + L.ws[i] / 2) * size, ty + r * size * LH); c.scale(pop, pop); c.fillText(L.ch[i], -L.ws[i] * size / 2, 0); c.restore(); }
        }
        n++;
      });
      if (caret && b < (l.send || l.out)) {
        var last = rows[rows.length - 1], cw = lay(last, W, TR, 'sans').w * size, on = b < l.full ? 1 : (b * 1 % 1) < .55;
        if (on) box(c, tx + cw + size * .06, ty + (rows.length - 1) * size * LH - size * .82, size * .085, size, 2, ink);
      }
      if (me && l.send) { // 보내기 단추
        var r0 = size * .5, X = bx + bw - px * .5 - r0, Y = by + bh - py - size * LH / 2, ready = seg(b, l.full - .5, l.full, 'back'), hit = b >= l.send ? 1 : 0;
        if (ready > 0) at(c, X, Y, { s: ready * (1 - press * .25) }, function () { dot(c, 0, 0, r0, hit ? PAPER : ink); c.strokeStyle = hit ? ink : col; c.lineWidth = size * .1; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(r0 * .42, -r0 * .4); c.lineTo(r0 * .42, r0 * .12); c.lineTo(-r0 * .42, r0 * .12); c.moveTo(-r0 * .12, -r0 * .18); c.lineTo(-r0 * .42, r0 * .12); c.lineTo(-r0 * .12, r0 * .42); c.stroke(); });
        out.kx = o.x + X; out.ky = o.y + Y;
      }
    });
    return out;
  };
  /** 말하는 동안 입을 벌리는 정도 */
  F.talk = function (l, b) { if (b < l.at || b > l.full) return 0; var i = (b - l.at) / l.rate, ch = l.text[Math.floor(i)]; return ch && /[가-힣]/.test(ch) ? Math.sin(clamp(i % 1) * PI) : 0; };

  /* ───────── 등장인물 1 — AI ─────────
   * 덱 표지의 친구(assets/toys.js 의 bot)와 같은 몸이다. (x, y) 는 발바닥 가운데
   * o: s 크기, sx sy 눌림, r 기울기, k 밀림, look [가로, 세로] -1~1, mood(look shut joy dizzy star shock), lid 0~1 눈꺼풀, blink 0~1,
   *    mouth(smile flat open o wave none), talk 0~1, arm [[x, y], [x, y]] 손의 자리(몸 좌표), walk 걸음, hat(party hard), glass, sweat 0~1, soot
   */
  function arms(c, arm, col, w) {
    if (arm) arm.forEach(function (h, i) {
      if (!h) return; var sx = i ? 54 : -54, dx = h[0] - sx, dy = h[1] - 6, d = Math.hypot(dx, dy) || 1, side = i ? 1 : -1;
      var bend = Math.max(0, 92 - d) * .55 + 10, nx = -dy / d, ny = dx / d, q = (nx * side > 0 ? 1 : -1) * bend; if (Math.abs(nx) < .2) q = (ny > 0 ? 1 : -1) * bend; if (h[2]) q = (nx * side > 0 ? 1 : -1) * h[2]; // 팔꿈치는 바깥으로 굽는다. 세 번째 값은 굽힘
      c.beginPath(); c.moveTo(sx, 6); c.quadraticCurveTo(sx + dx / 2 + nx * q, 6 + dy / 2 + ny * q, h[0], h[1]); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
    });
  }
  F.bot = function (c, o) {
    var body = o.body || INK, eye = o.eye || PAPER, look = o.look || [0, 0], mood = o.mood || 'look', wk = o.walk;
    at(c, o.x, o.y, { s: o.s || 1, sx: o.sx, sy: o.sy, r: o.r, k: o.k, a: o.a }, function () {
      c.translate(0, -96);
      var l1 = wk === undefined ? 0 : Math.max(0, Math.sin(wk * TAU)) * 16, l2 = wk === undefined ? 0 : Math.max(0, -Math.sin(wk * TAU)) * 16;
      var arm = o.arm === undefined ? [[-92, 52], [92, 52]] : o.arm;
      if (o.halo) { box(c, -60, -84, 120, 162, o.rx || 36, null, o.halo, 22); if (o.legs !== false) { box(c, -38, 58 - l1, 26, 38, 12, null, o.halo, 22); box(c, 12, 58 - l2, 26, 38, 12, null, o.halo, 22); } arms(c, arm, o.halo, 42); }
      if (o.legs !== false) { box(c, -38, 58 - l1, 26, 38, 12, body); box(c, 12, 58 - l2, 26, 38, 12, body); }
      arms(c, arm, body, 20);
      if (o.behind) o.behind(c);
      box(c, -60, -84, 120, 162, o.rx || 36, body);
      var bl = clamp(o.blink || 0), white = function (r) { dot(c, -25, -30, r, eye); dot(c, 25, -30, r, eye); };
      if (bl > .9 && (mood === 'look' || mood === 'shock')) mood = 'line';
      c.lineCap = c.lineJoin = 'round';
      if (mood === 'look' || mood === 'shock' || mood === 'star') {
        var R = mood === 'shock' ? 24.4 : 22, pr = mood === 'shock' ? 7 : 11;
        c.save(); c.translate(0, -30); c.scale(1, 1 - bl * .94); c.translate(0, 30); white(R);
        if (mood === 'star') { F.star(c, -25, -30, 17, 5, .48, o.spin || 0, body); F.star(c, 25, -30, 17, 5, .48, o.spin || 0, body); }
        else { var d2 = Math.hypot(look[0], look[1]), m = d2 > 1 ? 1 / d2 : 1; dot(c, -25 + look[0] * m * (R - pr - 1), -30 + look[1] * m * (R - pr - 1), pr, body); dot(c, 25 + look[0] * m * (R - pr - 1), -30 + look[1] * m * (R - pr - 1), pr, body); }
        if (o.lid) { var y = -30 - R - 2 + o.lid * (R * 2 + 2), t = o.tilt || 0; [-1, 1].forEach(function (s) { c.save(); c.beginPath(); c.rect(s < 0 ? -56 : 0, -62, 56, 64); c.clip(); c.beginPath(); c.moveTo(s * 25 - 34, -64); c.lineTo(s * 25 + 34, -64); c.lineTo(s * 25 + 34, y - s * t); c.lineTo(s * 25 - 34, y + s * t); c.closePath(); c.fillStyle = body; c.fill(); c.restore(); }); }
        c.restore();
      } else path(c, { shut: 'M-42 -28 q17 14 34 0 M8 -28 q17 14 34 0', joy: 'M-43 -22 q18 -24 36 0 M7 -22 q18 -24 36 0', dizzy: 'M-37 -42 l24 24 m0 -24 l-24 24 M13 -42 l24 24 m0 -24 l-24 24', line: 'M-43 -29 h36 M7 -29 h36' }[mood], null, eye, 7.5);
      var talk = o.talk || 0, mouth = o.mouth || 'smile';
      if (talk > .05) { F.oval(c, 0, 16, 10 + talk * 2, 3 + talk * 11, eye); }
      else if (mouth === 'open') { c.beginPath(); c.moveTo(-15, 8); c.lineTo(15, 8); c.arc(0, 8, 15, 0, PI); c.closePath(); c.fillStyle = eye; c.fill(); }
      else if (mouth === 'o') F.oval(c, 0, 17, 8, 10, eye);
      else if (mouth !== 'none') path(c, { smile: 'M-9 12 q9 7 18 0', big: 'M-17 9 q17 17 34 0', flat: 'M-10 15 h20', sad: 'M-10 19 q10 -9 20 0', wave: 'M-17 16 q4.3 -8 8.5 0 t8.5 0 t8.5 0 t8.5 0' }[mouth], null, eye, 6);
      if (o.glass) { var g = o.glass === true ? 1 : o.glass; c.save(); c.translate(0, (1 - g) * -130); path(c, 'M-60 -46 h120 v10 h-120 z', INK); box(c, -56, -48, 50, 36, 9, o.gcol || HOT, PAPER, 5); box(c, 6, -48, 50, 36, 9, o.gcol || HOT, PAPER, 5); F.line(c, [[-6, -38], [6, -38]], PAPER, 5); c.restore(); }
      if (o.hat) { c.save(); c.translate(o.hx || 0, o.hy || 0); if (o.hr) c.rotate(o.hr);
        if (o.hat === 'party') { path(c, 'M-46 -76 L0 -170 L46 -76 z', o.hcol || HOT); dot(c, 0, -172, 14, PAPER); path(c, 'M-31 -107 q31 13 62 0 M-19 -132 q19 8 38 0', null, PAPER, 8); }
        else { path(c, 'M-50 -72 a50 48 0 0 1 100 0 z', '#FFDC3C'); box(c, -66, -80, 132, 16, 8, '#FFDC3C'); box(c, -9, -126, 18, 40, 8, '#F2B900'); }
        c.restore(); }
      if (o.sweat > 0) { var w = o.sweat, dy = w * 58; c.save(); c.globalAlpha *= clamp(4 * (1 - w)); c.translate(66, -62 + dy); path(c, 'M0 -20 C10 -4 13 2 13 9 a13 13 0 0 1 -26 0 C-13 2 -10 -4 0 -20 z', '#5CC8FF'); c.restore(); }
      if (o.front) o.front(c);
    });
  };
  /** 저절로 깜박이는 눈 */
  F.blink = function (b, seed) { var t = (b + (seed || 0) * 3.7) % 7.3, u = (b + (seed || 0) * 2.1) % 11.9; var f = function (x) { return x > 0 && x < .28 ? Math.sin(x / .28 * PI) : 0; }; return Math.max(f(t - 5), f(u - 8)); };

  /* ───────── 등장인물 2 — 사람 (마우스 커서) ─────────
   * (x, y) 는 화살표 끝. o: s, r, sx sy, bend(고개 숙임 -1~1), press 0~1, col
   */
  var ARROW = [[0, 0], [0, 86], [20, 68], [34, 100], [51, 93], [37, 62], [63, 60]];
  F.cur = function (c, o) {
    var bd = o.bend || 0, pts = [];
    ARROW.forEach(function (p, i) { var q = ARROW[(i + 1) % ARROW.length]; for (var j = 0; j < 6; j++) { var x = lerp(p[0], q[0], j / 6), y = lerp(p[1], q[1], j / 6), u = (100 - y) / 100; pts.push([x + bd * u * u * 46, y + Math.abs(bd) * u * u * 40]); } });
    at(c, o.x, o.y, { s: (o.s || 1), r: o.r, a: o.a }, function () {
      if (o.pivot) c.translate(0, 0);
      c.translate(30, 96); c.scale((o.sx || 1) * (1 + (o.press || 0) * .12), (o.sy || 1) * (1 - (o.press || 0) * .16)); c.translate(-30, -96);
      F.poly(c, pts, o.col || ME, o.line || INK, o.lw || 15); F.poly(c, pts, o.col || ME);
    });
  };

  /* ───────── 소품 ───────── */
  F.shadow = function (c, x, y, w, col, a) { c.save(); c.globalAlpha *= a === undefined ? 1 : a; F.oval(c, x, y, w / 2, w * .07, col); c.restore(); };
  /** 온도 기록 파일. (x, y) 는 가운데. o: n 번호, s, r, name(긴 이름표), col 접힌 귀의 색 */
  F.file = function (c, o) {
    at(c, o.x, o.y, { s: o.s || 1, r: o.r, sx: o.sx, sy: o.sy, a: o.a }, function () {
      path(c, 'M-86 -116 h122 l50 50 v170 a12 12 0 0 1 -12 12 h-160 a12 12 0 0 1 -12 -12 v-208 a12 12 0 0 1 12 -12 z', o.paper || PAPER, o.line, o.lw);
      path(c, 'M36 -116 v38 a12 12 0 0 0 12 12 h38 z', o.col || '#C26A00');
      F.text(c, String(o.n), 0, 6, { size: 118, w: 930, al: 'c', tr: -.06, col: o.ink || INK });
      F.text(c, '호기', 0, 84, { size: 34, w: 800, al: 'c', tr: -.03, col: o.ink || INK });
      if (o.name) tag(c, o.name);
    });
  };
  function tag(c, name) { var w = F.width(name, 40, 750, -.03) + 44; at(c, 24, -88, { r: .05 }, function () { box(c, -w * .5, -32, w, 64, 12, HOT); F.text(c, name, 0, 0, { size: 40, w: 750, al: 'c', tr: -.03, col: PAPER }); }); }
  /** 이름표만. 파일 더미에서 이름표가 다른 파일에 가리지 않게 나중에 그린다 */
  F.tag = function (c, o, name) { at(c, o.x, o.y, { s: o.s || 1, r: o.r, sx: o.sx, sy: o.sy }, function () { tag(c, name); }); };
  /** 시계. min 은 0시부터의 분 */
  F.clock = function (c, o) {
    var h = o.min / 60, m = o.min % 60, R = o.r;
    dot(c, o.x, o.y, R, o.face || PAPER, o.line || INK, o.lw || R * .085);
    for (var i = 0; i < 12; i++) { var a = i / 12 * TAU, q = i % 3 ? .06 : .13; F.line(c, [[o.x + Math.sin(a) * R * .84, o.y - Math.cos(a) * R * .84], [o.x + Math.sin(a) * R * (.84 - q), o.y - Math.cos(a) * R * (.84 - q)]], o.ink || INK, R * .035); }
    var hand = function (a, len, w, col) { F.line(c, [[o.x - Math.sin(a) * R * .1, o.y + Math.cos(a) * R * .1], [o.x + Math.sin(a) * R * len, o.y - Math.cos(a) * R * len]], col, w); };
    hand(h / 12 * TAU, .46, R * .095, o.ink || INK); hand(m / 60 * TAU, .7, R * .062, o.ink || INK);
    if (o.sec !== undefined) hand(o.sec / 60 * TAU, .76, R * .026, HOT);
    dot(c, o.x, o.y, R * .075, o.sec !== undefined ? HOT : (o.ink || INK));
  };
  /** 먼지 뭉치 */
  F.puff = function (c, x, y, t, o) {
    o = o || {}; var dur = o.dur || 1, n = o.n || 7; if (t <= 0 || t >= dur) return;
    var p = t / dur;
    for (var i = 0; i < n; i++) { var a = o.up ? -PI * (.1 + .8 * i / (n - 1)) : (i % 2 ? -.12 : PI + .12) + (F.rnd(i + (o.seed || 0)) - .5) * .5, d = E.out3(p) * (o.d || 130) * (.5 + F.rnd(i * 3 + (o.seed || 0)) * .7); dot(c, x + Math.cos(a) * d, y + Math.sin(a) * d - p * 16, (o.r || 26) * (.5 + F.rnd(i * 7 + 1) * .7) * (1 - E.in2(p)), o.col || PAPER); }
  };
  /** 번지는 고리 */
  F.ring = function (c, x, y, t, r, col, w) { if (t <= 0 || t >= 1) return; dot(c, x, y, r * E.out4(t), null, col, (w || 22) * (1 - t)); };
  /** 사방으로 튀는 짧은 선 */
  F.dash = function (c, x, y, t, o) { if (t <= 0 || t >= 1) return; o = o || {}; var n = o.n || 10, r0 = o.r0 || 60, r1 = o.r || 180; for (var i = 0; i < n; i++) { var a = (o.a0 || 0) + i / n * (o.arc || TAU), u = lerp(r0, r1, E.out4(t)), v = lerp(r0, r1, E.out4(clamp(t * 1.5))); F.line(c, [[x + Math.cos(a) * u * .86, y + Math.sin(a) * u * .86], [x + Math.cos(a) * v, y + Math.sin(a) * v]], o.col || INK, (o.w || 12) * (1 - t * .7)); } };
  F.confetti = function (c, V, t, o) {
    var cols = o.cols || [HOT, '#FFDC3C', '#5CC8FF', '#5FDCA8', '#FF9BC8', PAPER];
    for (var i = 0; i < (o.n || 90); i++) {
      var s = i * 11 + (o.seed || 0), a = F.rnd(s), T = t - F.rnd(s + 1) * (o.spread || .6); if (T < 0) continue;
      var x, y;
      if (o.rain) { x = lerp(V.x0, V.x1, a) + Math.sin(T * 2 + i) * 30; y = V.y0 - 80 + ((T * (170 + F.rnd(s + 2) * 190) + F.rnd(s + 3) * 1600) % (V.y1 - V.y0 + 160)); }
      else { var v = 380 + F.rnd(s + 2) * 800, an = -PI / 2 + (a - .5) * (o.fan || 2.4); x = o.x + Math.cos(an) * v * T * Math.exp(-T * .5); y = o.y + Math.sin(an) * v * T * Math.exp(-T * .5) + 330 * T * T; }
      at(c, x, y, { r: T * (3 + F.rnd(s + 4) * 6) * (i % 2 ? 1 : -1), sy: Math.cos(T * (5 + F.rnd(s + 5) * 6)) || .01 }, function () { if (i % 4) box(c, -14, -9, 28, 18, 2, cols[i % cols.length]); else dot(c, 0, 0, 12, cols[i % cols.length]); });
    }
  };
})();
