/* 3막 — 7호기 · 되돌려 줘 */
(function () {
  'use strict';
  var F = window.F, D = window.FILM.data, P = F.pal, INK = F.INK, PAPER = F.PAPER, HOT = F.HOT, ME = F.ME, E = F.E, PI = Math.PI;
  var seg = F.seg, K = F.K, wob = F.wob, lerp = F.lerp, at = F.at, box = F.box, dot = F.dot, text = F.text, say = F.say, arc = F.arc;
  var ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  /** 보고서 옆에 기계를 세워 두는 자리 */
  F.MM = { wide: { x: 1290, y: 985, s: .88 }, tall: { x: 430, y: 1330, s: .84 } };

  /* ───────── 7호기 ───────── 다 됐다는 말과 실제로 맞는 것은 다르다 */
  F.scene('seven', function (c, b, V, S) {
    var A = S.at, L = S.lines, tall = V.tall, Q = tall ? F.ST.tall : F.ST.wide, pg = tall ? F.PG.tall : F.PG.wide, G = Q.G;
    if (b < A.dark) return proud(); if (b < A.eyes) return dark(); if (b < A.behind) return eyes(); if (b < A.rise[0]) return behind(); if (b < A.twin) return heat(); if (b < A.meet) return twin(); return counts();

    // 도장까지 찍힌 보고서. 보내기를 누르려던 손이 멈춘다
    function proud() {
      var dim = seg(b, A.press + .5, A.dark, 'in2') * .72, bg = F.mix(P.teal.bg, INK, dim), j = F.shake(b, [A.stamp], 20), stop = b >= A.press, t = stop ? A.press : b;
      F.fill(c, V, bg); F.floor(c, V, G - 34, F.mix(P.teal.floor, INK, dim));
      F.page(c, { x: pg.x + j[0], y: pg.y + j[1], s: pg.s, r: wob(b, A.stamp, 1.5, 3) * .015, drop: F.mix(P.teal.deep, INK, dim), ids: F.ELEVEN, val: D.TEMP, red: 1, limit: 1, nums: 1, big: 1, ghost: 1, legend: 0, after: function () { F.stamp(c, 262, -232, b - A.stamp, '모두 정상', P.mint.deep, -.08); } });
      var bs = tall ? .92 : .74, bx = tall ? 540 : 1376, by = lerp(V.y1 + 160, tall ? 1345 : 962, seg(b, A.button, A.button + .7, 'back'));
      F.button(c, { x: bx, y: by, s: bs, deep: F.mix(P.teal.deep, INK, dim) });
      F.shadow(c, Q.bx, G + 2, Q.bz * 150, F.mix(P.teal.deep, INK, dim), .35);
      F.bot(c, { x: Q.bx, y: G - arc(t, 1.1, 1.6) * 90 - arc(t, 2, 2.4) * 40, s: Q.bz, mouth: stop ? 'smile' : 'big', mood: t > 1 && t < 7 ? 'joy' : 'look', look: stop ? (tall ? [-.3, -.9] : [.9, -.1]) : tall ? [-.4, -.8] : [.8, .1], blink: stop ? 0 : F.blink(b, 7), talk: F.talk(L.done, b), arm: t > 1 && t < 7 ? [[-104, -62 + Math.sin(b * PI * 2) * 8], [104, -62 - Math.sin(b * PI * 2) * 8]] : tall ? [[-104, -60], [92, 52]] : [[-92, 52], [106, -50]] });
      var from = [Q.cx, G - 100 * Q.cz], to = [bx + (tall ? 120 : 90), by - 6], go = seg(t, 7.8, 9.4, 'io3'), wind = seg(t, 9.7, A.press, 'out3');
      F.shadow(c, from[0] + 60, G + 2, 150 * (1 - go), F.mix(P.teal.deep, INK, dim), .35);
      F.cur(c, { x: lerp(from[0], to[0], go), y: lerp(from[1], to[1], go) - arc(t, 7.8, 9.4) * (tall ? 60 : 190) - wind * 96 + (stop ? Math.sin(b * 9) * 2.4 : 0) - arc(t, 1.1, 1.5) * 50 - arc(t, 1.6, 2) * 40, s: lerp(Q.cz, 1.9, go), r: K(b, [[7.8, 0], [8.6, .3], [9.4, 0], [A.press, -.24], [A.turn, -.24], [A.turn + .45, .34, 'back']]), sy: 1 + wind * .12, sx: 1 - wind * .06, lw: 15 });
      say(c, L.done, b, tall ? { x: Q.bx, y: G - Q.bz * 192, size: 68, off: -200 } : { x: Q.bx, y: G - Q.bz * 192, size: 80, off: -70 });
    }

    // 불이 꺼지고 막대를 하나씩 센다. 도 레 미 파 솔 라, … 도
    function dark() {
      F.fill(c, V, INK);
      var n = F.last(b, A.bar), bx = function (i) { return pg.x + F.barX(i, 11) * pg.s; }, open = seg(b, A.gap, A.gap + 1.6, 'io3'), z = K(b, [[A.dark, 1], [A.bar[0], tall ? 2.7 : 2.5, 'io3'], [A.back, tall ? 2.7 : 2.5], [A.back + 1.3, tall ? 2.9 : 2.7, 'io3'], [A.gap + 1.6, tall ? 2.35 : 2.5, 'io3']]);
      var keys = [[A.dark, pg.x]].concat(A.bar.map(function (t, i) { return [t, bx(i), i ? 'io3' : 'io3']; }), [[A.back, bx(6)], [A.back + 1.2, (bx(5) + bx(6)) / 2, 'io3']]);
      var y = K(b, [[A.dark, pg.y], [A.bar[0], pg.y + 104 * pg.s, 'io3']]);
      F.cam(c, V, { x: K(b, keys), y: y, z: z, cy: K(b, [[A.dark, V.cy], [A.bar[0], V.cy + (tall ? 0 : 22)]]) }, function () {
        F.page(c, { x: pg.x, y: pg.y, s: pg.s, dark: 1, ids: F.ELEVEN, val: D.TEMP, nums: 1, big: 1, shift: function (i) { return (i < 6 ? -1 : 1) * open * 42; }, lit: function (i) { if (i > n) return 0; var u = b - A.bar[i]; return (n === i && b < A.back ? 1 : .34) + wob(b, A.bar[i], .01, 3) * .3; }, after: function () {
          if (open > .1) { var X = (F.barX(5, 11) + F.barX(6, 11)) / 2, h = 300, k = .72 + Math.sin(b * PI) * .28; c.save(); c.globalAlpha *= open * k; c.setLineDash([13, 11]); F.rr(c, X - 26, 224 - h, 52, h, 9); c.strokeStyle = ME; c.lineWidth = 5; c.stroke(); c.restore(); text(c, '?', X, 224 + 44, { size: 48 * open, w: 930, al: 'c', col: ME }); }
        } });
      });
      // 사람이 빈자리를 들여다본다
      if (b > A.back + .4) { var gx = V.cx + (tall ? 0 : 0), px = K(b, [[A.back + .4, V.x1 + 60], [A.gap - .1, V.cx + (tall ? 120 : 130), 'out3'], [A.gap + 1.6, V.cx + (tall ? 44 : 40), 'io3']]), py = tall ? 1030 : 640; F.cur(c, { x: px, y: py + Math.sin(b * PI * .5) * 5, s: tall ? 2.2 : 2.2, r: K(b, [[A.gap, -.12], [A.gap + 1.6, -.3, 'io3']]) }); }
      say(c, L.where, b, tall ? { x: 640, y: 1400, size: 140, dir: 'u', off: -60, tail: 90, keep: true } : { x: V.cx + 226, y: 770, size: 104, dir: 'l', tail: 56 });
    }

    // 눈만 보인다
    function eyes() {
      F.fill(c, V, INK); var s = tall ? 7.6 : 7.4, ey = tall ? 930 : 610, bk = b < A.eyes + .16 || (b > 30.55 && b < 30.7) || (b > 30.85 && b < 31) || (b > 38 && b < 38.2) ? 1 : F.blink(b - 2, 9) * (b > 33 ? 1 : 0);
      var look = K(b, [[31, [0, 0]], [31.3, [-1, .1], 'out3'], [31.8, [-1, .1]], [32.1, [1, .1], 'out3'], [32.6, [1, .1]], [32.9, [0, 0], 'out3'], [36.6, [0, 0]], [36.9, [0, .5], 'out3'], [38, [0, .5]], [38.4, [.95, -.35], 'out3'], [41.4, [.95, -.35]], [41.7, [.1, 0], 'out3'], [42.3, [.1, 0]], [42.6, [.95, -.35], 'out3']]);
      F.bot(c, { x: V.cx, y: ey + 126 * s, s: s, look: look, blink: bk, mood: b < 32.7 ? 'shock' : 'look', lid: K(b, [[36.4, 0], [37, .2], [38.2, .2], [38.6, .34, 'out3']]), mouth: b < 32.8 ? 'flat' : b > 38 ? 'wave' : 'flat', talk: Math.max(F.talk(L.skip, b), F.talk(L.hush, b)) * .7, sweat: b > 33 ? seg((b - 33) % 3.4, .4, 2.6) : 0, arm: null, legs: false });
      var B = { x: V.cx, y: ey - 27 * s, size: tall ? 74 : 92 }; say(c, L.um, b, B); say(c, L.skip, b, B); say(c, L.hush, b, B);
    }

    // 손전등을 들고 기계 뒤로 간다
    function behind() {
      F.fill(c, V, INK); var find = seg(b, A.find + .15, A.find + .7, 'io3'), fx = tall ? 760 : 1330, fy = tall ? 1430 : 850, tip = K(b, [[A.behind, [V.x0 - 100, tall ? 700 : 300]], [A.behind + .55, [tall ? 330 : 620, tall ? 900 : 400], 'io3'], [A.find, [fx + 10, fy - 20], 'io3']]);
      c.save(); c.beginPath(); c.arc(tip[0], tip[1], lerp(tall ? 270 : 300, 2600, find), 0, PI * 2); c.clip();
      F.fill(c, V, P.teal.bg); var GG = tall ? 1590 : 985; F.floor(c, V, GG - 34, P.teal.floor);
      var ms = tall ? 1.05 : 1.3, mx = tall ? 340 : 700; F.shadow(c, mx, GG + 4, 900 * ms, P.teal.deep, .35);
      at(c, mx, GG, { s: ms }, function () { // 기계의 등
        F.path(c, 'M-90 -640 h480 a14 14 0 0 1 12 20 l-120 176 a30 30 0 0 1 -26 14 h-212 a30 30 0 0 1 -26 -14 l-120 -176 a14 14 0 0 1 12 -20 z', PAPER, INK, 13); box(c, -250, -60, 90, 62, 22, INK); box(c, 160, -60, 90, 62, 22, INK); box(c, -330, -430, 660, 395, 60, INK);
        for (var i = 0; i < 5; i++) box(c, -210, -340 + i * 40, 250, 16, 8, '#4A4139'); [[-280, -385], [280, -385], [-280, -85], [280, -85]].forEach(function (p) { dot(c, p[0], p[1], 14, '#4A4139'); F.line(c, [[p[0] - 7, p[1] - 7], [p[0] + 7, p[1] + 7]], INK, 5); }); text(c, '뒷면', 170, -250, { size: 74, al: 'c', col: '#4A4139' });
      });
      var up = seg(b, A.pick, A.pick + .5, 'io3'), w = wob(b, A.find, 2.4, 3) * .1; F.shadow(c, fx, GG + 2, 230 * (1 - up), P.teal.deep, .35);
      for (var i = 0; i < 5; i++) dot(c, fx - 150 + i * 74, GG - 12 - F.rnd(i) * 10, 18 + F.rnd(i + 2) * 16, '#8EE6E9');
      F.file(c, { x: fx, y: lerp(GG - 122, tall ? 900 : 500, up), s: lerp(1.1, tall ? 2.6 : 2.4, up), r: lerp(.38, 0, up) + w, n: 7, name: D.NAME, col: P.teal.deep });
      if (find > 0) F.dash(c, fx, GG - 130, (b - A.find - .15) / .7, { n: 12, r0: 170, r: 330, col: INK, w: 18 });
      c.restore();
      F.cur(c, { x: tip[0] + up * 90, y: tip[1] + 30 - up * (tall ? 380 : 240), s: 2.2, r: K(b, [[A.behind, .3], [A.find, -.1]]) });
    }

    // 화면 전체가 온도계가 된다
    function heat() {
      var T = K(b, [[A.rise[0], 58], [A.rise[1], D.TEMP[6], 'io2']]) + (b > A.rise[1] ? wob(b, A.rise[1], 1.4, 2.4) * 1.1 : 0), Y = function (v) { return lerp(V.y1, V.y0, (v - 50) / 46); }, y = Y(T), lim = Y(D.LIMIT), over = seg(T, 79.5, 81), j = F.shake(b, [A.rise[1]], 26), hum = over && b < A.rise[1] ? Math.sin(b * 40) * 3 : 0;
      F.fill(c, V, F.mix(P.teal.bg, INK, over)); c.save(); c.translate(j[0] + hum, j[1]);
      var liquid = function () { c.beginPath(); c.moveTo(V.x0 - 60, V.y1 + 60); for (var x = V.x0 - 60; x <= V.x1 + 60; x += 40) c.lineTo(x, y + Math.sin(x * .006 + b * 3.4) * 13 + Math.sin(x * .013 - b * 2.2) * 7); c.lineTo(V.x1 + 60, V.y1 + 60); c.closePath(); };
      liquid(); c.fillStyle = HOT; c.fill();
      for (var i = 0; i < 9; i++) { var u = (b * .5 + F.rnd(i)) % 1, bx = lerp(V.x0, V.x1, F.rnd(i * 3 + 1)), by = lerp(V.y1, y, u); if (by > y + 40) dot(c, bx, by, 9 + F.rnd(i + 4) * 16, '#F2604A'); }
      for (var v = 52; v < 96; v += 2) { var big = v % 10 === 0, yy = Y(v), wet = yy > y; box(c, V.x1 - (big ? 150 : 84), yy - (big ? 6 : 4), big ? 150 : 84, big ? 12 : 8, 4, wet ? PAPER : over ? PAPER : INK); if (big && v !== 80 && !(tall && v === 70)) text(c, String(v), V.x1 - 176, yy, { size: 60, w: 850, al: 'r', col: wet || over ? PAPER : INK }); }
      var LC = T > D.LIMIT || over ? PAPER : INK; c.save(); c.setLineDash([36, 26]); F.line(c, [[V.x0 - 60, lim], [V.x1 - 170, lim]], LC, 10); c.restore(); box(c, V.x1 - 380, lim - 47, 250, 94, 18, LC); text(c, '80℃', V.x1 - 255, lim, { size: 68, w: 900, al: 'c', col: LC === INK ? PAPER : INK });
      // 숫자는 잠긴 곳과 뜬 곳의 색이 다르다
      var hit = b >= L.hot.at, sz = hit ? (tall ? 440 : 620) * (1 + wob(b, L.hot.at, 1.8, 3) * .1) * lerp(1, .8, seg(b, 51.6, 52, 'in3')) : tall ? 320 : 400, str = Math.round(T) + '℃', ny = tall ? 1060 : 600;
      var num = function (col) { text(c, hit ? '86℃' : str, tall ? 500 : 850, ny, { size: sz, w: 930, al: 'c', tr: -.055, col: col }); };
      num(over ? PAPER : INK); c.save(); liquid(); c.clip(); num(PAPER); c.restore(); c.restore();
    }

    // 틀린 답과 맞는 답
    function twin() {
      F.fill(c, V, P.yellow.bg); var one = seg(b, 52, 52.5, 'back'), two = seg(b, 53, 53.5, 'back'), same = seg(b, 54, 54.5, 'io3'), dance = b > 55 ? Math.sin((b - 55) * PI) * .035 * (1 - seg(b, 59, 60)) : 0, hop = b > 55 ? Math.abs(Math.sin((b - 55) * PI)) * 14 * (1 - seg(b, 59, 60)) : 0, away = seg(b, 60, 60.5, 'in3');
      var put = function (x, y, p, r, ids, val, side) { F.page(c, { x: x + (1 - p) * (tall ? side * 900 : 900), y: y - hop + away * 1500, s: tall ? .64 : .68, r: lerp(r, 0, same) + dance, drop: P.yellow.deep, ids: ids, val: val, red: 1, limit: 1, nums: 1, big: 1, after: function () { F.stamp(c, 262, -232, 1, '모두 정상', P.mint.deep, -.08); } }); };
      if (tall) { put(400, 1130, one, -.06, F.ELEVEN, D.TEMP, -1); put(680, 1580, two, .07, ALL, D.NEXT, 1); } else { put(1430, 300, one, -.06, F.ELEVEN, D.TEMP, 1); put(1430, 790, two, .07, ALL, D.NEXT, 1); }
      F.cap(c, L.twin, b, tall ? 80 : 100, tall ? 300 : 540, { size: tall ? 134 : 128, va: tall ? 'top' : 'mid', hi: { 0: HOT, 1: P.mint.deep }, lh: 1.24 });
    }

    // 세는 장치를 단다
    function counts() {
      var m = tall ? F.MM.tall : F.MM.wide, come = seg(b, A.meet, A.meet + .8, 'back'), j = F.shake(b, A.bolt, 14), j2 = F.shake(b, [A.stamp2], 20), cp = seg(b, A.bolt[0] - .4, A.bolt[0], 'in2'), fed = b >= A.feed, buzz = b > A.bolt[2] + .2 && !fed, page = seg(b, A.bar7 - .4, A.bar7 + .2, 'back'), gone = seg(b, A.bar7 - .3, A.bar7 + .5, 'in2') * (tall ? 1100 : 1000); m = { x: m.x + gone, y: m.y, s: m.s };
      F.fill(c, V, P.yellow.bg); F.floor(c, V, G - 34, P.yellow.floor);
      c.save(); c.translate(j[0] + j2[0], j[1] + j2[1]);
      F.shadow(c, m.x, m.y + 4, 860 * m.s * F.clamp(come), P.yellow.deep, .3);
      if (tall && come > 0) box(c, V.x0 - 400, m.y - 6, 1900, 34, 0, P.yellow.floor); // 세로 화면에서는 선반 위에 올려 둔다
      var fly = seg(b, A.feed - .9, A.feed, 'in2'); if (b > A.feed - .9 && !fed) F.file(c, { x: m.x - 150 * m.s, y: lerp(V.y0 - 200, m.y - 600 * m.s, fly), s: .8 * m.s + .1, r: (1 - fly) * .4, n: 7, name: D.NAME, col: P.yellow.deep });
      F.machine(c, { x: m.x, y: m.y, s: m.s * Math.max(.001, come), deep: P.yellow.deep, gear: b < A.meet + 1.4 ? b * 1.4 : fed ? (b - A.feed) * 1.8 : 0, screen: buzz ? '멈춤' : fed ? '완료!' : '대기', cp: cp, cy: 0, cr: wob(b, A.bolt[0], 1.4, 3) * .1 + (b < A.bolt[1] ? .05 : 0), count: [cp < 1 ? 0 : fed ? 12 : b > A.bolt[2] ? 11 : 0, 12], cc: buzz ? HOT : fed ? P.mint.deep : INK, lamp: buzz ? HOT : fed ? '#5FDCA8' : '#8A7F72', glow: buzz ? .5 + .5 * Math.sin((b - A.bolt[2]) * PI * 2) : fed ? wob(b, A.feed, .5, 2) : 0, sx: 1 + (buzz ? Math.sin(b * 50) * .004 : 0) + wob(b, A.feed, 2, 4) * .05, sy: 1 - wob(b, A.feed, 2, 4) * .05 });
      A.bolt.forEach(function (t, i) { F.dash(c, m.x + [205, 109, 311][i] * m.s, m.y - [500, 554, 554][i] * m.s, (b - t) / .6, { n: 8, r0: 40, r: 150, col: INK, w: 14 }); });
      if (page > 0) F.page(c, { x: lerp(m.x - gone + 560 * m.s, pg.x, F.clamp(page)), y: lerp(m.y - 215 * m.s, pg.y, page), s: pg.s * lerp(.2, 1, page), r: (1 - page) * .5 + wob(b, A.stamp2, 1.5, 3) * .015, drop: P.yellow.deep, ids: ALL, val: D.TEMP, red: 1, limit: 1, nums: 1, big: 1, ghost: 1, legend: 0, grow: function (i) { return i === 6 ? seg(b, A.bar7, A.bar7 + .8, 'back2') : 1; }, after: function () { F.stamp(c, 262, -232, b - A.stamp2, '7호기 점검', HOT, -.08); } });
      // 두 사람
      var bub = b > A.meet && b < L.count.out + .4, down = seg(b, L.count.out, L.count.out + .8, 'io3'), hx = lerp(tall ? 60 : 74, Q.cx, down), hy = lerp(tall ? 560 : 130, G - 100 * Q.cz, down), inn = seg(b, A.meet, A.meet + .6, 'out3');
      F.shadow(c, Q.bx, G + 2, Q.bz * 150 * F.clamp(come), P.yellow.deep, .35); F.shadow(c, Q.cx + 60, G + 2, 150 * down, P.yellow.deep, .35);
      var salute = b > L.ok.at - .3;
      F.bot(c, { x: Q.bx, y: lerp(V.y1 + 420, G, come) - arc(b, A.stamp2 + .1, A.stamp2 + .5) * 40, s: Q.bz, blink: F.blink(b, 3), look: K(b, [[61, tall ? [-.5, -1] : [-.3, -1]], [69.5, tall ? [-.5, -1] : [-.3, -1]], [70, tall ? [-.8, -.8] : [.8, -.7], 'out3'], [73.4, tall ? [-.6, -.9] : [.9, -.5]], [74.4, tall ? [-.9, 0] : [-.9, 0], 'out3']]), mouth: b < 70 ? 'flat' : salute ? 'smile' : 'flat', talk: F.talk(L.ok, b), arm: salute ? [[-92, 52], [50, -60, 118]] : [[-92, 52], [92, 52]], sx: 1 + wob(b, A.bolt, 2, 5) * .03, sy: 1 - wob(b, A.bolt, 2, 5) * .03, r: b > 66 && b < 69.6 ? Math.sin((b - 66) * PI) * .04 : 0 });
      F.cur(c, { x: hx - (1 - inn) * 260, y: hy - arc(b, L.count.out, L.count.out + .8) * 60 - arc(b, A.stamp2 + .1, A.stamp2 + .5) * 50, s: Q.cz, r: K(b, [[70, 0], [71, .3, 'io3'], [74.5, .3], [75, .1]]), press: b > L.count.send && b < L.count.send + .25 ? 1 : 0 });
      c.restore();
      say(c, L.count, b, tall ? { x: 540, y: 540, size: 64, dir: 'd', tail: 0, keep: true } : { x: 206, y: 210, size: 74, dir: 'l', tail: 46, keep: true });
      say(c, L.ok, b, { x: Q.bx, y: G - Q.bz * 192, size: tall ? 78 : 76, off: tall ? -230 : -60 });
    }
  });

  /* ───────── 되돌려 줘 ───────── 저장, 욕심, 폭발, 되감기 */
  F.scene('undo', function (c, b, V, S) {
    var A = S.at, L = S.lines, tall = V.tall, Q = tall ? F.ST.tall : F.ST.wide, G = Q.G, m = tall ? { x: 400, y: 1330, s: .86 } : { x: 1210, y: 985, s: .92 }, W = V.x1 - V.x0, H = V.y1 - V.y0;
    var back = b >= A.rewind && b < A.play, t = b < A.rewind ? b : back ? lerp(A.rewind - .1, A.snap + .4, seg(b, A.rewind, A.play - .1, 'io2')) : A.snap + .4 + seg(b, A.play, A.play + 1) * .8;
    var boom = t >= A.boom, u = t - A.boom, pops = A.pop.filter(function (x) { return t >= x; }).length, j = F.shake(t, A.pop, 9), j2 = F.shake(t, [A.boom], 60), j3 = F.shake(t, [A.flag], 14);
    F.fill(c, V, P.lime.bg); F.floor(c, V, G - 34, P.lime.floor);
    c.save(); c.translate(j[0] + j2[0] + j3[0], j[1] + j2[1] + j3[1]);
    if (tall) box(c, V.x0 - 400, m.y - 6, 1900, 34, 0, P.lime.floor);
    // 기계
    var mouth = [m.x - 150 * m.s, m.y - 640 * m.s], swell = seg(t, 13, A.boom, 'in2'), off = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], sm = wob(t, A.pop, 2.4, 6);
    if (boom) { var land = function (k, x, y, r, T) { var p = F.clamp(u / T), q = Math.min(u, T); return [x * E.out2(p), y * p - 4 * (900 - k * 160) * p * (1 - p), r * p + (u > T ? wob(u, T, 2, 4) * .06 : 0)]; }; off = tall ? [land(2, 40, -20, .2, 1), land(0, 60, 420, 2.75, 1.7), land(1, 60, 190, -.6, 1.35)] : [land(2, -40, -14, -.16, 1), land(0, -330, 390, 2.75, 1.8), land(1, 60, 168, .32, 1.4)]; }
    F.shadow(c, m.x, m.y + 4, 860 * m.s, P.lime.deep, .3);
    F.machine(c, { x: m.x, y: m.y, s: m.s, off: off, run: t > 10.5 && !boom ? t : undefined, gear: t > 10.5 && !boom ? t * 3 : boom ? 9 : 2, deep: P.lime.deep, screen: boom ? 'ㅠㅠ' : t > 10.5 ? '폭죽!' : '완료!', cp: 1, count: [12, 12], cc: P.mint.deep, cx: boom ? Math.min(u, 1.5) * (tall ? 120 : 190) : 0, cy: boom ? -4 * 520 * F.clamp(u / 1.5) * (1 - F.clamp(u / 1.5)) + F.clamp(u / 1.5) * 395 : 0, cr: boom ? F.clamp(u / 1.5) * 2 : 0, lamp: boom ? '#8A7F72' : swell > 0 ? HOT : '#5FDCA8', sx: 1 + sm * .05 + swell * .13, sy: 1 - sm * .06 + swell * .1 });
    // 폭죽
    var cols = [HOT, '#FFDC3C', '#5CC8FF', PAPER, '#FF9BC8', '#6B3FE4'];
    A.pop.forEach(function (x, i) { var p = t - x; if (p < 0 || p > 2.4) return; var X = lerp(V.x0 + W * .1, V.x1 - W * .08, [.62, .3, .82, .46, .7, .16, .9, .38, .56, .76][i]), Y = V.y0 + H * [.16, .22, .26, .12, .34, .3, .12, .3, .2, .14][i] * (tall ? .9 : 1), k = seg(p, 0, .3, 'out2'), q = (p - .3) / 1.5; if (p < .3) { F.line(c, [[lerp(mouth[0], X, k), lerp(mouth[1], Y, k)], [lerp(mouth[0], X, Math.max(0, k - .22)), lerp(mouth[1], Y, Math.max(0, k - .22))]], INK, 14); return; } if (q > 1) return; for (var r = 0; r < 3; r++) for (var a = 0; a < 14; a++) { var th = a / 14 * PI * 2 + r * .22, d = E.out4(F.clamp(q)) * [250, 165, 80][r]; dot(c, X + Math.cos(th) * d, Y + Math.sin(th) * d + q * q * 90, [24, 18, 13][r] * (1 - E.in2(q)), cols[(i + r * 2) % 6]); } });
    F.puff(c, mouth[0], mouth[1], t - A.pop[Math.max(0, pops - 1)], { col: PAPER, n: 7, d: 180, r: 34, up: true, dur: .7 });
    if (boom) { for (var i = 0; i < 16; i++) { var an = i / 16 * PI * 2 + F.rnd(i), p = F.clamp(u / 2.6), d = E.out4(p) * (260 + F.rnd(i + 5) * 420); dot(c, m.x + Math.cos(an) * d, m.y - 330 * m.s + Math.sin(an) * d * .7 - p * 130, (90 + F.rnd(i + 3) * 80) * (1 - E.in2(p)) * F.clamp(u * 6), i % 3 ? PAPER : '#E4F7C4'); } for (i = 0; i < 3; i++) { var v = (b * .34 + i / 3) % 1; if (u > 1.4) dot(c, m.x + 20 + Math.sin(v * 7 + i) * 26, m.y - 420 * m.s - v * 260, 20 + v * 44, F.mix(PAPER, P.lime.bg, v)); } }
    // 저장 깃발
    if (t >= A.flag - .35) { var fx = tall ? 455 : 700, fy = tall ? 1740 : 985, d0 = 1 - seg(t, A.flag - .35, A.flag, 'in3'); at(c, fx, fy - d0 * 900, { r: wob(t, A.flag, 1.8, 2.6) * .1, s: tall ? .8 : 1 }, function () { F.line(c, [[0, 0], [0, -330]], INK, 18); c.beginPath(); c.moveTo(4, -330); for (var q = 0; q <= 10; q++) c.lineTo(4 + q * 21, -330 + Math.sin(q * .7 - t * 3) * 7 * q / 10); for (q = 10; q >= 0; q--) c.lineTo(4 + q * 21, -205 + Math.sin(q * .7 - t * 3) * 7 * q / 10); c.closePath(); c.fillStyle = HOT; c.fill(); text(c, '저장', 110, -268, { size: 78, al: 'c', col: PAPER }); }); F.puff(c, fx, fy - 8, t - A.flag, { col: PAPER, n: 6, d: 150 }); }
    // 두 사람
    var thrown = boom ? F.clamp(u / 1.1) : 0, sit = boom && u > 1.1, bx = Q.bx - 0 + (boom ? (tall ? 0 : -70) * thrown : 0), dz = boom && u < 3.4, tap = function (l) { return t > l.send && t < l.send + .25; };
    if (!tall) bx = 500 + (boom ? -40 * thrown : 0);
    F.shadow(c, Q.cx + 60, G + 2, 150, P.lime.deep, .35); F.shadow(c, bx, G + 2, Q.bz * 150, P.lime.deep, .35);
    F.cur(c, { x: Q.cx - (boom ? arc(u, 0, .9) * 20 : 0), y: G - 100 * Q.cz - arc(t, 10.2, 10.7) * 60 - (boom ? arc(u, 0, .9) * 230 : 0), s: Q.cz, r: boom ? Math.min(1, u / .9) * -PI * 2 + (u > .9 ? .05 : 0) : K(t, [[10.8, 0], [11.2, .34, 'out3']]), bend: boom ? K(u, [[1.4, 0], [2.2, .55, 'io3'], [5, .55], [5.5, 0]]) : 0, press: tap(L.save) || tap(L.fire) || tap(L.back) ? 1 : 0 });
    F.bot(c, { x: bx, y: G - (boom ? arc(u, 0, 1.1) * 330 : 0) - arc(t, 10.1, 10.6) * 80, s: Q.bz, r: boom && u < 1.1 ? thrown * PI * 2 : 0, blink: F.blink(b, 8), mood: dz ? 'dizzy' : t > 9.7 && !boom ? 'star' : 'look', spin: t, mouth: boom ? (u > 3.4 ? 'sad' : 'wave') : t > 9.7 ? 'open' : 'smile', talk: F.talk(L.oops, t), sweat: u > 2.6 ? seg((u - 2.6) % 3, .2, 2.2) : 0,
      look: boom ? K(u, [[3.4, [.8, .2]], [4.4, [.8, .2]], [4.7, [-.9, .1], 'out3'], [5.4, [0, .7]]]) : K(t, [[1, [-.9, -.1]], [3.6, [-.9, -.1]], [4, [.9, .1], 'out3'], [6.4, [.9, 0]], [6.9, [-.9, -.1], 'out3']]), arm: t > 9.7 && !boom ? [[-104, -66 + Math.sin(t * PI * 4) * 12], [104, -66 - Math.sin(t * PI * 4) * 12]] : undefined,
      front: sit ? function () { for (var i = 0; i < 3; i++) { var v = (b * .5 + i / 3) % 1; dot(c, -20 + i * 20 + Math.sin(v * 6 + i) * 8, -92 - v * 70, 5 + v * 9, F.mix(PAPER, P.lime.bg, v)); } } : null });
    c.restore();
    var B = { x: Q.tx, y: Q.ty, size: tall ? 76 : 72, keep: true, off: tall ? 330 : 262, tail: Q.tail };
    say(c, L.save, t, B); say(c, L.fire, t, B); say(c, L.back, t, { x: Q.tx, y: Q.ty, size: B.size, keep: true, off: 210, tail: Q.tail }); say(c, L.oops, t, { x: bx, y: G - Q.bz * 192, size: tall ? 78 : 80, off: tall ? -260 : 60 });
    // 찰칵
    var snap = t - A.snap; if (!back && b < 8 && snap > 0 && snap < .5) { c.save(); c.globalAlpha *= 1 - E.out2(snap / .5); F.fill(c, V, PAPER); c.restore(); }
    if (!back && boom && u < .3) { c.save(); c.globalAlpha *= 1 - E.in2(u / .3); F.fill(c, V, PAPER); c.restore(); }
    // 되감기
    if (back) {
      var q = b * 7; c.save(); c.globalAlpha = .16; F.fill(c, V, INK); c.globalAlpha = .5; for (i = 0; i < 6; i++) { var yy = V.y0 + ((i / 6 + b * .9 + F.rnd(i + Math.floor(q)) * .05) % 1) * H; box(c, V.x0 - 10, yy, W + 20, 5 + F.rnd(i * 3 + Math.floor(q)) * 20, 0, i % 2 ? PAPER : INK); } c.restore();
      var rx = V.cx, ry = tall ? 470 : 250, rz = tall ? 1.5 : 1.7; at(c, rx, ry, { s: rz }, function () { [-1, 0].forEach(function (k) { F.poly(c, [[k * 110 + 104 - Math.sin(b * PI * 4) * 6, -70], [k * 110 + 104 - Math.sin(b * PI * 4) * 6, 70], [k * 110, 0]], PAPER, INK, 16); }); });
    }
    F.cap(c, L.free, b, tall ? 80 : 76, tall ? 250 : 76, { size: tall ? 116 : 116, va: 'top' });
  }, { enter: { dur: .8, clip: function (c, p, V) { c.beginPath(); c.arc(V.tall ? 170 : 190, V.tall ? 1640 : 890, E.in2(p) * Math.hypot(V.x1 - V.x0, V.y1 - V.y0), 0, PI * 2); } } });
})();
