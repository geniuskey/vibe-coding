/* 2막 — 말로 만든 기계 · 보기 좋게 · 말하고, 보고 */
(function () {
  'use strict';
  var F = window.F, D = window.FILM.data, P = F.pal, INK = F.INK, PAPER = F.PAPER, HOT = F.HOT, ME = F.ME, E = F.E, PI = Math.PI;
  var seg = F.seg, K = F.K, wob = F.wob, lerp = F.lerp, at = F.at, box = F.box, dot = F.dot, text = F.text, say = F.say, arc = F.arc;

  /* ───────── 말로 만든 기계 ───────── 말한 낱말이 떨어져 그대로 부품이 된다 */
  var MX = { wide: { x: 1010, y: 985, s: 1 }, tall: { x: 440, y: 1480, s: .86 } };
  F.scene('machine', function (c, b, V, S) {
    var A = S.at, L = S.lines, tall = V.tall, M = tall ? MX.tall : MX.wide, G = M.y, un = seg(b, A.unroll, A.unroll + 1.3, 'io3'), fl = seg(b, A.flood, A.flood + .9, 'io2');
    var hit = F.shake(b, A.part, 20), ham = F.shake(b, A.hammer, 9), kick = F.shake(b, [A.on], 14), slam = F.shake(b, A.slam, 14);
    // 앞부분: 연두 바탕에서 앞날을 걱정한다
    var MK = tall ? { x: 560, y: 560, size: 88, cx: 60, cy: 760 } : { x: 1130, y: 400, size: 96, cx: 430, cy: 330 };
    if (!L.make.rows3 || L.make.rowsFor !== V.tall) { L.make.rowsFor = V.tall; var fw = F.width(L.make.text, MK.size, 750, -.035) + MK.size * (1.5 + 1.24); L.make.rows3 = L.make.text.split('\n').map(function (r, i) { return { x: MK.x - fw / 2 + MK.size * .62 + F.width(i === 2 ? '기계' : r, MK.size, 750, -.035) / 2, y: MK.y + (i - 1) * MK.size * 1.34, y2: MK.y + (i - 1) * MK.size * 2.05 }; }); }
    var G0 = tall ? K(b, [[0, 1710], [.9, 1500, 'io3']]) : 920, cz = tall ? 2 : 2.1, bs = tall ? 2.1 : 2.2, bx = K(b, [[0, tall ? 540 : 1430], [.9, tall ? 760 : 1420, 'io3']]), cx = K(b, [[0, tall ? 110 : 1010], [.9, tall ? 150 : 500, 'io3']]);
    F.fill(c, V, P.acid.bg); F.floor(c, V, G0 - 34, P.acid.floor);
    if (un < 1) {
      var sag = K(b, [[.4, 0], [1.6, .8, 'io3'], [7.4, .8], [7.9, -.15, 'back'], [8.6, 0]]), y0 = G0 - 100 * cz, tw = wob(b, L.next.send, 1.8, 4);
      F.shadow(c, cx + 64, G0, 170, P.acid.deep, .4); F.cur(c, { x: cx, y: y0 - (arc(b, 0, .45) + arc(b, .45, .9)) * 60, s: cz, r: K(b, [[0, 0], [1.6, .2], [7.4, .2], [8, .4, 'back']]), bend: sag, press: tw > .3 ? 1 : 0 });
      F.shadow(c, bx, G0, bs * 150, P.acid.deep, .4);
      var hold = seg(b, .2, .9, 'inback'); if (hold < 1) F.merged(c, (tall ? 830 : 1695) + (bx - (tall ? 540 : 1430)), G0 - 116, (tall ? 1.02 : 1.1) * (1 - hold), .05, P.acid.deep);
      var up = arc(b, 7.2, 7.7) * 60, nod = wob(b, [L.idea.at], 1.8, 3) * .08;
      F.bot(c, { x: bx, y: G0 - up, s: bs, sx: 1 + nod, sy: 1 - nod, blink: F.blink(b, 3), look: K(b, [[0, [-.9, 0]], [3, [-.7, -.3]], [6, [-.9, 0]], [7, [0, -1], 'out3'], [7.6, [-.9, 0], 'out3'], [10.8, [-.9, 0]], [11.4, [0, 1]]]), mood: b > 7 && b < 7.6 ? 'star' : 'look', spin: b, mouth: b > 7 ? 'big' : b > 2 ? 'flat' : 'smile', talk: F.talk(L.idea, b), arm: b > 7 && b < 11 ? [[-92, 52], [84 + Math.sin(b * PI) * 5, -76]] : [[-92, 52], [92, 52]] });
      if (b > 7 && b < 8) F.dash(c, bx, G0 - bs * 190, (b - 7) / .8, { n: 5, a0: -PI * .9, arc: PI, r0: 60, r: 170, col: INK, w: 16 });
      say(c, L.next, b, { x: cx + (tall ? 60 : 70), y: y0 - 40, size: tall ? 68 : 80, keep: true, off: tall ? 330 : 90, tail: tall ? 160 : 90 });
      say(c, L.idea, b, { x: bx - (tall ? 0 : 0), y: G0 - bs * 200, size: tall ? 80 : 84, off: tall ? -200 : 0 });
    }
    // 청사진이 위에서 아래로 펼쳐진다
    if (un > 0) {
      var h = V.y1 - V.y0, edge = V.y0 + un * (h + 90);
      c.save(); c.beginPath(); c.rect(V.x0 - 9, V.y0 - 9, V.x1 - V.x0 + 18, edge - V.y0 + 9); c.clip();
      var night = fl > 0 && fl < 1;
      F.fill(c, V, P.sky.bg);
      c.save(); c.strokeStyle = P.sky.floor; c.lineWidth = 4; c.beginPath(); for (var g = Math.floor(V.x0 / 90) * 90; g < V.x1; g += 90) { c.moveTo(g, V.y0); c.lineTo(g, V.y1); } for (g = Math.floor(V.y0 / 90) * 90; g < V.y1; g += 90) { c.moveTo(V.x0, g); c.lineTo(V.x1, g); } c.stroke(); c.restore();
      F.floor(c, V, G - 34, P.sky.floor);
      if (fl > 0) { var fx = M.x + 215 * M.s, fy = M.y - 456 * M.s; F.flood(c, V, fx, fy, seg(b, A.flood, A.flood + .7, 'io2'), PAPER); F.flood(c, V, fx, fy, fl, P.violet.bg); if (fl >= 1) F.floor(c, V, G - 34, P.violet.floor); }
      c.save(); c.translate(hit[0] + ham[0] + kick[0], hit[1] + ham[1] + kick[1]); build(); c.restore();
      c.restore();
      if (un < 1) { box(c, V.x0 - 60, edge - 60, V.x1 - V.x0 + 120, 84, 42, P.sky.floor); box(c, V.x0 - 60, edge - 60, V.x1 - V.x0 + 120, 40, 20, '#8ADAFF'); }
    }
    function build() {
      // 세 줄이 떨어져 부품이 된다: 깔때기, 배출구, 몸통
      var part = [0, 0, 0], off = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], sq = [0, 0, 0], order = [1, 2, 0];
      var push = fl > 0 ? seg(b, A.flood, A.flood + 1.4, 'io3') : 0, s = M.s * lerp(1, tall ? .78 : .6, push), mx = lerp(M.x, tall ? 460 : 1200, push), my = lerp(M.y, tall ? 1650 : 985, push);
      // 아직 몸통이 없을 때 깔때기와 배출구는 바닥에서 기다린다
      var join = seg(b, A.part[2] - .1, A.part[2] + .25, 'back'), wait = 1 - join, rest = [[0, 0, 0], [0, wait * 430, wait * -.06], [wait * (tall ? -60 : 40), wait * 155, wait * .05]];
      A.part.forEach(function (t, i) {
        var k = order[i], p = seg(b, t - .42, t, 'in2'), row = L.make.rows3[i]; if (b < L.make.out + .2) return;
        var mid = [[0, -215], [-150, -486], [540, -215]][k], z = MK.size / ([230, 62, 60][k] * s), hx = (row.x - (mx + mid[0] * s)) / s, pop = seg(b, L.make.out + .2, L.make.out + .6, 'back2'), hy = (lerp(row.y, row.y2, pop) - (my + mid[1] * s)) / s;
        // 매달린 자리에서는 덩어리의 가운데가 글줄의 가운데에 온다
        var piv = [[0, -215], [0, -56], [220, 0]][k]; hx += piv[0] * (1 - z * pop); hy += piv[1] * (1 - z * pop);
        part[k] = b >= A.hammer[i] ? 2 : 1;
        off[k] = [lerp(hx, rest[k][0], E.io2(p)), lerp(hy, rest[k][1], p) - arc(b, t - .42, t) * 60, lerp(0, rest[k][2], p) + arc(b, t - .42, t) * (i % 2 ? .16 : -.16), lerp(z * pop, 1, p)];
        if (b >= t) sq[k] = wob(b, t, 1.8, 3.4) * .16; if (b >= A.hammer[i]) sq[k] += wob(b, A.hammer[i], 2, 4) * .1;
      });
      var n = F.last(b, A.feed), run = b >= A.on ? b : undefined, on = b >= A.on, ate = n < 0 ? 0 : n + 1 - (n >= 6 ? 1 : 0), fin = b >= A.out;
      var deep = fl > .5 ? P.violet.deep : P.sky.deep; if (join > 0) F.shadow(c, mx, my + 4, 860 * s * join, deep, .28);
      // 7호기는 입구에서 튕겨 기계 뒤로 넘어간다. 아무도 모른다
      var fz = .78, mouth = [mx + (-150) * s, my - 640 * s], q = b - A.feed[6];
      var stray = function () { if (q < 0) return; var u = seg(b, A.feed[6], A.feed[6] + 1.25), X = lerp(mouth[0], mx + 250 * s, u), Y = mouth[1] - 40 - arc(b, A.feed[6], A.feed[6] + 1) * 190 + E.in2(u) * 640 * s; if (u < 1) F.file(c, { x: X, y: Y, s: fz * s, r: u * 3.6, n: 7, name: D.NAME, col: P.sky.deep }); };
      stray();
      // 나머지는 위에서 하나씩 들어간다
      var queue = []; A.feed.forEach(function (t, i) { var p = seg(b, t - 1, t, 'in2'); if (b < t - 1 || b >= t) return; queue.push([i, p]); });
      queue.forEach(function (o) { var i = o[0], p = o[1]; F.file(c, { x: mouth[0] + (F.rnd(i) - .5) * 40, y: lerp(V.y0 - 160, mouth[1] + (i === 6 ? -60 : 60), p), s: fz * s, r: (F.rnd(i + 4) - .5) * .5 * (1 - p), n: i + 1, name: i === 6 ? D.NAME : null, col: P.sky.deep }); });
      var chew = wob(b, A.feed, 2.2, 6), gear = on ? (b - A.on) * 1.7 : 0, pop = wob(b, A.out, 2, 4) * .05;
      // 나오는 보고서
      if (b > A.out - .1) { var o = seg(b, A.out, A.out + .9, 'out3'); c.save(); c.beginPath(); c.rect(mx + 380 * s, -4000, 9999, 9999); c.clip(); at(c, mx + lerp(380, 700, o) * s, my - 215 * s + seg(b, A.out + .5, A.out + 1.1, 'in2') * 95 * s, { r: seg(b, A.out + .5, A.out + 1.1) * .06 }, function () { box(c, -240 * s, -52 * s, 330 * s, 104 * s, 12, PAPER, INK, 9 * s); text(c, '보고서', 0, 0, { size: 62 * s, w: 900, al: 'c' }); }); c.restore(); }
      F.machine(c, { x: mx, y: my, s: s, part: part, off: off, sq: sq, run: on && !fin ? b : undefined, gear: gear, deep: fl > .5 ? P.violet.deep : P.sky.deep, lamp: on ? '#5FDCA8' : '#8A7F72', glow: on ? Math.max(0, wob(b, [A.on, A.out], .5, 2)) : 0,
        screen: on ? (n < 0 ? '준비' : fin ? '완료!' : (n === 6 ? 8 : n + 1) + '호기') : '', bar: on ? Math.min(1, Math.max(0, n + 1) / 12) : undefined, sx: 1 + chew * .02 + pop, sy: 1 - chew * .02 - pop });
      A.part.forEach(function (t, i) { F.puff(c, mx + [-150, 480, 0][i] * s, my - 6, b - t, { col: PAPER, n: 8, d: 260 * s, r: 34 }); });
      F.ring(c, mx + 215 * s, my - 456 * s, (b - A.on) / 1, 420, PAPER, 26);
      // 안전모를 쓰고 망치질
      var ax = lerp(tall ? 830 : 330, tall ? 850 : 470, push), ay = tall ? lerp(1830, 1870, push) - seg(b, 24.2, 24.7, 'io3') * (1 - seg(b, 26.5, 27, 'io3')) * 150 : my, az = (tall ? 1.5 : 1.9) * lerp(1, .84, push), jump = arc(b, A.on + .1, A.on + .6) * 70 + arc(b, A.out + .2, A.out + .7) * 70 + (fl > .9 ? Math.abs(Math.sin((b - 44) * PI)) * 34 : 0);
      if (b > A.unroll + .9) {
        var near = 0; A.hammer.forEach(function (t) { near = Math.max(near, seg(b, t - .32, t, 'in3') * (1 - seg(b, t, t + .3))); });
        var work = seg(b, 24.4, 24.7) * (1 - seg(b, 26.4, 26.7)), near0 = tall ? ax - 10 : mx - 330 * s - 175, hx = b < 27.3 ? K(b, [[24.2, ax], [24.7, near0, 'io3'], [26.5, near0], [27.3, ax, 'io3']]) : ax;
        var press = b > 26.7 && b < 27.1, hand = work > 0 ? [96 + near * 26, lerp(-104, 30, near)] : press ? [118, -20] : [92, 52], arm2 = tall && (work > 0 || press) ? [[-hand[0], hand[1]], [92, 52]] : [[-92, 52], hand];
        var gaze = b < 21 ? [.6, -.8] : b < 24.4 ? [.7, lerp(-.8, .5, seg(b % 1, .2, .6))] : b < 27.3 ? [.9, .1] : b < A.out ? [.8, -.5 + wob(b, A.feed, 1, 3) * .4] : b < A.flood ? [.9, .3] : [.2, -.8]; if (tall) gaze = [-gaze[0], b > 24.4 && b < A.flood ? gaze[1] - .5 : gaze[1]];
        F.shadow(c, hx, ay + 2, az * 150, deep, .3);
        F.bot(c, { x: hx, y: ay - jump, s: az, hat: b > 21.3 ? 'hard' : null, hy: -240 * (1 - seg(b, 21.3, 21.8, 'bounce')), blink: F.blink(b, 4), look: gaze, mouth: on ? 'big' : 'smile', mood: b > A.on + .1 && b < A.on + 1.1 || b > A.out + .3 && b < A.out + 2 ? 'joy' : 'look', sx: 1 + wob(b, A.part, 2, 4) * .05, sy: 1 - wob(b, A.part, 2, 4) * .05 + (fl > .9 ? Math.sin(b * PI * 2) * .02 : 0),
          arm: fl > .9 ? [[-104, -60 + Math.sin(b * PI * 2) * 20], [104, -60 - Math.sin(b * PI * 2) * 20]] : arm2, talk: 0,
          front: work > 0 ? function () { at(c, tall ? -hand[0] : hand[0], hand[1], { r: lerp(-.9, .75, near) * (tall ? -1 : 1) }, function () { box(c, -7, -92, 14, 110, 7, '#8B5A2B'); box(c, -34, -118, 74, 44, 10, INK, PAPER, 6); }); } : null });
      }
      A.hammer.forEach(function (t, i) { F.dash(c, mx + (tall ? 330 : -330) * s, my - [200, 260, 220][i] * s, (b - t) / .6, { n: 9, r0: 50, r: 190, col: PAPER, w: 16 }); });
    }
    if (b > 12.8) {
      say(c, L.make, b, { x: MK.x, y: MK.y, size: MK.size, dir: 'n', keep: true });
      if (b < 21.6) { var gx = K(b, [[13, V.x0 - 200], [13.6, MK.cx, 'out3'], [20.8, MK.cx], [21.6, V.x0 - 260, 'in3']]); F.cur(c, { x: gx, y: MK.cy, s: tall ? 1.8 : 2.1, press: b > L.make.send && b < L.make.send + .25 ? 1 : 0 }); }
    }
    // 이름
    F.cap(c, L.prog, b, tall ? 80 : 110, tall ? 300 : 70, { size: tall ? 90 : 96, va: 'top', hi: { 1: '#003A66' } });
    F.cap(c, L.vibe, b, tall ? 80 : 128, tall ? 300 : 96, { size: tall ? 84 : 92, va: 'top', col: P.violet.deep });
    if (b >= A.slam[0] - .3) {
      var rows = tall ? ['바이브', '코딩'] : ['바이브 코딩'], size = tall ? 356 : 352, n = 0, tx = tall ? 540 : 960, ty = tall ? 740 : 412, out = 0;
      text(c, rows, tx + slam[0], ty, { size: size, w: 930, al: 'c', tr: -.055, lh: 1.06, fx: function (i, r, j, ch) { var k = '바이브코딩'.indexOf(ch), t = A.slam[k], p = seg(b, t - .22, t), w = b >= t ? wob(b, t, 1.9, 3.4) * .2 : 0, dance = b > 47.5 ? Math.max(0, Math.sin((b - 47.5 - k * .12) * PI * 2)) * .05 : 0; if (b < t - .22) return false; return { y: (1 - E.in2(p)) * -1.7 - dance, sx: 1 + w * .7, sy: 1 - w }; } });
    }
  });

  /* ───────── 보기 좋게 ───────── 막연한 부탁은 막연하게 이뤄진다 */
  F.PG = { wide: { x: 1376, y: 540, s: 1 }, tall: { x: 540, y: 880, s: .98 } };
  // 두 사람이 서는 자리와 말풍선 자리 (보고서가 있는 장면에서 함께 쓴다)
  F.ST = { wide: { G: 985, cx: 130, cz: 1.8, bx: 560, bz: 1.62, tx: 176, ty: 768, tail: 112, off: 290, size: 66 }, tall: { G: 1740, cx: 110, cz: 1.7, bx: 850, bz: 1.5, tx: 160, ty: 1548, tail: 86, off: 380, size: 64 } };
  var ELEVEN = [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12]; F.ELEVEN = ELEVEN;
  F.scene('pretty', function (c, b, V, S) {
    var A = S.at, L = S.lines, tall = V.tall, pg = tall ? F.PG.tall : F.PG.wide, Q = tall ? F.ST.tall : F.ST.wide, G = Q.G, gone = b >= A.gone, still = b >= A.freeze && b < A.gone, t = still ? A.freeze : b;
    var shut = seg(b, A.shut - .5, A.shut, 'in2'), open = seg(b, A.open, A.open + .7, 'out4'), cur = shut * (1 - open), sh = F.shake(b, [A.shut], 16), bang = F.shake(b, [A.open], 24), thud = F.shake(b, [A.gone + .7], 14);
    F.fill(c, V, P.coral.bg); F.floor(c, V, G - 34, P.coral.floor);
    var show = b >= A.shut && b < A.gone + 1.2, fall = seg(b, A.gone, A.gone + 1.05, 'in2');
    if (show && b >= A.open) { // 요란한 무대
      c.save(); c.translate(0, fall * (V.y1 - V.y0 + 300)); c.rotate(fall * .05); c.beginPath(); c.rect(V.x0 - 60, V.y0 - 60, V.x1 - V.x0 + 120, V.y1 - V.y0 + 120); c.clip();
      c.save(); c.translate(V.cx, V.cy); c.rotate((t - A.open) * .09); c.fillStyle = '#FFDC3C'; c.fillRect(-2600, -2600, 5200, 5200); c.fillStyle = '#FF9BC8'; for (var i = 0; i < 14; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 2800, i / 14 * PI * 2, (i + .5) / 14 * PI * 2); c.closePath(); c.fill(); } c.restore();
      gaudy(c, t, V, tall, A); c.restore();
    }
    if (b < A.shut || gone) { // 휑한 보고서 → 말끔한 보고서
      var back = gone ? seg(b, A.gone + .35, A.gone + 1.1, 'back') : 1, fly = seg(b, 0, .9, 'io3'), far = tall ? [890, 1580] : [1620, 913];
      if (back > 0) F.page(c, { x: lerp(far[0], pg.x, fly), y: lerp(V.y1 + 500, lerp(far[1], pg.y, fly) - arc(b, 0, .9) * 120, back) + thud[1], s: pg.s * lerp(.22, 1, fly), r: (1 - back) * .1 + (1 - fly) * .9, drop: P.coral.deep, ids: gone ? ELEVEN : [], val: D.TEMP, body: gone ? null : function () { plain(c); },
        grow: function (i) { return seg(b, A.bars[i], A.bars[i] + .5, 'back'); }, red: seg(b, A.limit, A.limit + .4), limit: seg(b, A.limit - .3, A.limit + .5, 'out3') });
    }
    // 사람
    var sad = K(b, [[A.freeze + .3, 0], [A.freeze + 1.2, .8, 'io3'], [L.boss.at - .5, .8], [L.boss.at, 0, 'back']]), tap = function (l) { return b > l.send && b < l.send + .25; };
    var human = function () { F.shadow(c, Q.cx + 60, G + 2, 150, P.coral.deep, .35); F.cur(c, { x: Q.cx, y: G - 100 * Q.cz + (b > A.open && b < A.freeze ? wob(b, A.open, 2, 3) * 26 : 0), s: Q.cz, bend: sad, r: K(b, [[A.open, 0], [A.open + .4, -.25, 'out3'], [A.freeze, -.25], [A.freeze + 1, .12], [L.boss.at, .1]]), press: tap(L.nice) || tap(L.boss) ? 1 : 0 }); };
    // AI
    var hide = b >= A.shut && b < A.open, fancy = b >= A.open && b < A.gone, going = seg(b, A.gone, A.gone + .75, 'io2'), px = Q.bx, py = G, pz = Q.bz, SX = tall ? 560 : 960, SY = tall ? 1235 : 1000, SZ = tall ? 1.8 : 2.2;
    if (fancy) { px = SX; py = SY; pz = SZ; } else if (gone) { px = lerp(SX, Q.bx, going); py = lerp(SY, G, going) - arc(b, A.gone, A.gone + .75) * 260; pz = lerp(SZ, Q.bz, going); }
    var bop = fancy && !still ? Math.sin(b * PI * 2) * .04 : 0;
    human();
    if (!hide) {
      F.shadow(c, px, lerp(SY, G, gone ? going : 1) + 2, pz * 150, fancy ? '#C93A17' : P.coral.deep, .35);
      F.bot(c, { x: px, y: py - arc(b, 5.4, 5.9) * 60, s: pz, sx: 1 + bop, sy: 1 - bop + (gone ? wob(b, A.gone + .75, 1.8, 3.4) * -.1 : 0), r: fancy && !still ? Math.sin(b * PI) * .05 : 0, hat: fancy ? 'party' : null, glass: fancy ? 1 : 0, mouth: fancy ? (b > 24 ? 'flat' : 'big') : gone && b < A.limit ? 'smile' : gone ? 'big' : 'smile', blink: F.blink(b, 6), mood: !fancy && b > 5.4 && b < A.shut ? 'star' : gone && b < A.gone + .75 ? 'shock' : 'look', spin: b,
        look: gone ? (tall ? K(b, [[A.gone, [0, -.5]], [34.5, [-.4, -.9], 'out3']]) : K(b, [[A.gone, [0, -.5]], [34.5, [.8, -.4], 'out3'], [36.6, [.9, -.4]], [38, [.7, -.6]]])) : tall ? K(b, [[1.5, [-.4, -.9]], [2.4, [-.9, 0], 'out3']]) : K(b, [[1.5, [.8, -.5]], [2.4, [-.9, -.1], 'out3']]), talk: Math.max(F.talk(L.sure, b), F.talk(L.how, b), F.talk(L.ah, b)),
        arm: fancy ? (b > 24 ? [[-92, 52], [92, 52]] : [[-112, -58], [112, -58]]) : b > 5.4 && b < A.shut ? [[-96, -66], [96, -66]] : gone && b > A.limit ? (tall ? [[-100, -74], [92, 52]] : [[-92, 52], [104, -70]]) : undefined });
      if (gone && b < A.gone + 1.4) { var u = b - A.gone; at(c, SX - 160 * u - 40, SY - SZ * 170 - 190 * u + 620 * u * u, { r: -5 * u, s: SZ }, function () { F.path(c, 'M-46 30 L0 -64 L46 30 z', HOT); dot(c, 0, -66, 14, PAPER); }); at(c, SX + 170 * u + 30, SY - SZ * 130 - 220 * u + 640 * u * u, { r: 6 * u, s: SZ }, function () { box(c, -56, -18, 50, 36, 9, HOT, PAPER, 5); box(c, 6, -18, 50, 36, 9, HOT, PAPER, 5); }); }
    }
    if (cur > 0) curtain(c, V, cur, b, A, sh);
    // 막 뒤에서는 소리만 들린다
    A.saw.forEach(function (u, i) { var p = seg(b, u, u + .5); if (p <= 0 || p >= 1) return; var q = [[.27, .34], [.7, .62], [.34, .7], [.74, .3], [.3, .4], [.66, .58]][i]; text(c, i % 2 ? '뚝딱' : '쓱싹', lerp(V.x0, V.x1, tall ? .5 + (q[0] - .5) * .6 : q[0]), lerp(V.y0, V.y1, q[1]), { size: tall ? 250 : 300, al: 'c', col: PAPER, fx: function () { return { s: .72 + E.out4(p) * .34, a: 1 - E.in4(p), r: (i % 2 ? .1 : -.1) }; } }); });
    // 말풍선
    var by = py - pz * 128;
    say(c, L.nice, b, { x: Q.tx, y: Q.ty, size: tall ? 84 : 88, keep: true, off: tall ? 330 : 270, tail: Q.tail });
    say(c, L.sure, b, { x: px, y: G - Q.bz * 192, size: tall ? 84 : 88, off: tall ? -120 : 60 });
    say(c, L.how, b, tall ? { x: SX, y: SY + 30, size: 104, dir: 'u' } : { x: px + pz * 80, y: by - 10, size: 108, dir: 'l' });
    say(c, L.ah, b, { x: px, y: py - pz * 192, size: 96 });
    say(c, L.dots, b, { x: Q.tx, y: Q.ty, size: 104, keep: true, off: 100, tail: Q.tail });
    say(c, L.boss, b, { x: Q.tx, y: Q.ty, size: Q.size, keep: true, off: Q.off, tail: Q.tail });
    F.cap(c, L.who, b, tall ? 80 : 70, tall ? 220 : 196, { size: tall ? 118 : 88, va: 'top' });
  }, { enter: { dur: .7, clip: function (c, p, V) { c.beginPath(); c.arc(V.tall ? 890 : 1620, V.tall ? 1580 : 913, E.in2(p) * Math.hypot(V.x1 - V.x0, V.y1 - V.y0), 0, PI * 2); } } });
  function plain(c) { text(c, '61 64 72 58 66 63 60 69 57 65 62', -442, -130, { size: 54, w: 750, tr: -.01, col: '#8A7F72' }); for (var i = 0; i < 5; i++) box(c, -442, -60 + i * 58, i === 4 ? 420 : 880, 20, 10, '#EDE7DC'); }
  function curtain(c, V, p, b, A, sh) {
    var w = (V.x1 - V.x0) / 2 + 30, n = V.tall ? 4 : 7, sway = Math.sin(b * 5) * 6;
    [-1, 1].forEach(function (s) { c.save(); c.translate(s < 0 ? V.x0 - 20 : V.x1 + 20, V.y0 + sh[1] * .4); c.scale(-s, 1); var W = w * p; for (var i = 0; i < n; i++) { c.beginPath(); var x0 = W * i / n, x1 = W * (i + 1) / n + 2; c.moveTo(x0, -20); c.lineTo(x1, -20); c.lineTo(x1 + (p < 1 ? sway : 0), V.y1 - V.y0 + 20); c.lineTo(x0 + (p < 1 ? sway : 0), V.y1 - V.y0 + 20); c.closePath(); c.fillStyle = i % 2 ? '#241D17' : INK; c.fill(); } c.restore(); });
  }
  function gaudy(c, t, V, tall, A) {
    var T = t - A.open, pop = function (d) { return seg(T, d, d + .6, 'elastic'); };
    // 무지개
    var rx = tall ? 540 : 960, ry = tall ? 1150 : 880, R = tall ? 520 : 850; ['#E8371F', '#FF9F52', '#FFFDF8', '#5FDCA8', '#5CC8FF', '#6B3FE4'].forEach(function (col, i) { c.beginPath(); c.arc(rx, ry, R - i * 34, PI, PI + PI * seg(T, .05 * i, .7 + .05 * i, 'io3')); c.strokeStyle = col; c.lineWidth = 36; c.lineCap = 'butt'; c.stroke(); });
    // 옛날 문서의 입체 글씨
    var word = '주간온도보고', cols = ['#5CC8FF', '#FFDC3C', '#5FDCA8', '#FF9F52', '#C4A6FF', '#E8371F'], sz = tall ? 210 : 236;
    var rows = tall ? ['주간온', '도보고'] : ['주간 온도 보고'];
    for (var d = 9; d >= 0; d--) text(c, rows, (tall ? 540 : 960) + d * 5, (tall ? 420 : 236) + d * 5, { size: sz, w: 930, al: 'c', tr: .01, col: d ? '#6B3FE4' : PAPER, fx: function (i, r, j, ch) { var k = word.indexOf(ch), hop = Math.sin(T * PI * 2 - k * .9); return { y: hop * .05, r: Math.sin(T * PI * 2 - k) * .07, s: pop(k * .06), col: d ? '#6B3FE4' : cols[(k + 6) % 6] }; } });
    // 알 수 없는 원그래프, 별, 트로피
    var pie = function (x, y, r, s) { at(c, x, y, { r: T * .8 * s, s: pop(.3), sy: 1 }, function () { dot(c, 14, 16, r, INK); var a = 0; [.31, .22, .18, .12, .1, .07].forEach(function (p, i) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, a, a += p * PI * 2); c.closePath(); c.fillStyle = cols[i]; c.fill(); }); dot(c, 0, 0, r, null, INK, 10); }); };
    pie(tall ? 190 : 420, tall ? 1010 : 600, tall ? 140 : 180, 1); pie(tall ? 905 : 1560, tall ? 1010 : 600, tall ? 140 : 180, -1);
    [[.14, .2], [.86, .16], [.06, .52], [.94, .5], [.3, .5], [.7, .52]].forEach(function (p, i) { var x = lerp(V.x0, V.x1, p[0]), y = lerp(tall ? 240 : 60, tall ? 1360 : 940, p[1]); F.star(c, x, y, (tall ? 58 : 66) * pop(.2 + i * .07) * (1 + Math.sin(T * PI * 2 + i) * .12), 5, .48, T * (i % 2 ? .8 : -.8), i % 2 ? HOT : PAPER, INK, 12); });
    // 반짝이는 딱지
    at(c, tall ? 880 : 1690, tall ? 1330 : 880, { s: pop(.5), r: .14 + Math.sin(T * PI) * .05 }, function () { F.star(c, 0, 0, 150, 14, .78, 0, HOT, INK, 12); text(c, '최신!', 0, 0, { size: 88, al: 'c', col: PAPER }); });
    at(c, tall ? 860 : 1360, tall ? 740 : 880, { s: pop(.6), r: -.14 + Math.cos(T * PI) * .05 }, function () { F.star(c, 0, 0, 150, 14, .78, 0, '#6B3FE4', INK, 12); text(c, '대박', 0, 0, { size: 92, al: 'c', col: '#FFDC3C' }); });
    F.confetti(c, V, T, { rain: true, n: tall ? 70 : 100, spread: 1.2 });
  }

  /* ───────── 말하고, 보고 ───────── */
  F.scene('again', function (c, b, V, S) {
    var A = S.at, L = S.lines, tall = V.tall, Q = tall ? F.ST.tall : F.ST.wide, pg = tall ? F.PG.tall : F.PG.wide, G = Q.G, n = Math.min(3, Math.floor(b / 4)), u = b - n * 4, cols = [P.orange, P.pink, P.sun, P.teal], from = [P.coral, P.orange, P.pink, P.sun][n], to = cols[n];
    var fl = seg(u, 0, .55, 'io2'), ox = Q.cx + 60, oy = G - 90, bump = wob(b, A.see, 2.2, 4) * .035, see = u >= 2 && n < 3;
    F.fill(c, V, from.bg); F.floor(c, V, G - 34, from.floor); F.flood(c, V, ox, oy, fl, to.bg); if (fl >= 1) F.floor(c, V, G - 34, to.floor);
    if (n < 3) F.dash(c, pg.x, pg.y, (u - 2) / .7, { n: 18, r0: 600 * pg.s, r: 760 * pg.s, col: to.deep, w: 18 });
    F.page(c, { x: pg.x, y: pg.y, s: pg.s * (1 + bump), r: wob(b, A.see, 1.5, 3) * .012, drop: to.deep, ids: F.ELEVEN, val: D.TEMP, red: 1, limit: 1, nums: seg(b, 2, 2.4, 'back'), ghost: seg(b, 6, 6.6, 'out3'), big: seg(b, 10, 10.4, 'back') });
    // 구호: 말하고 → 보고
    if (n < 3) { var sz = tall ? 270 : 236, x = tall ? 72 : 66, y = tall ? 350 : 268, p = see ? seg(u, 2, 2.3, 'back2') * (1 - seg(u, 3.7, 4, 'in3')) : seg(u, 0, .3, 'back2'); at(c, x, y, { s: p }, function () { text(c, see ? '보고,' : '말하고,', 0, 0, { size: sz, w: 930, col: see ? to.deep : INK }); }); }
    F.shadow(c, Q.cx + 60, G + 2, 150, to.deep, .35);
    F.cur(c, { x: Q.cx, y: G - 100 * Q.cz - A.see.reduce(function (h, t) { return h + arc(b, t, t + .45) * 60; }, 0) - arc(b, 12.4, 12.9) * 60 - arc(b, 12.9, 13.4) * 40, s: Q.cz, r: see ? .12 : 0, press: [L.a, L.b, L.c].some(function (l) { return b > l.send && b < l.send + .22; }) ? 1 : 0 });
    var busy = u > 1.5 && u < 2 && n < 3;
    F.shadow(c, Q.bx, G + 2, Q.bz * 150, to.deep, .35);
    F.bot(c, { x: Q.bx, y: G - (n < 3 ? arc(u, 1.5, 2) * 80 : arc(b, 12.2, 12.7) * 70), s: Q.bz, look: see || n > 2 ? (tall ? [-.4, -.9] : [.8, -.5]) : [-.8, -.4], mouth: 'big', mood: see && u < 3.2 ? 'joy' : 'look', blink: F.blink(b, 5), sx: 1 + bump, sy: 1 - bump, arm: busy ? [[-104, -70], [104, -70]] : see ? (tall ? [[-104, -66], [92, 52]] : [[-92, 52], [106, -66]]) : undefined });
    [L.a, L.b, L.c].forEach(function (l) { say(c, l, b, { x: Q.tx, y: Q.ty, size: tall ? 80 : 78, keep: true, off: tall ? 340 : 270, tail: Q.tail }); });
    F.cap(c, L.till, b, tall ? 80 : 70, tall ? 350 : 268, { size: tall ? 134 : 98 });
  });
})();
