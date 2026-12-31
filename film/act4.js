/* 4막 — 처음 뵙겠습니다 · 다섯 시 삼 분 · 다음 분? */
(function () {
  'use strict';
  var F = window.F, FILM = window.FILM, D = FILM.data, P = F.pal, INK = F.INK, PAPER = F.PAPER, HOT = F.HOT, ME = F.ME, E = F.E, PI = Math.PI;
  var seg = F.seg, K = F.K, wob = F.wob, lerp = F.lerp, at = F.at, box = F.box, dot = F.dot, text = F.text, say = F.say, arc = F.arc;
  var ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  var out = function (x, y) { return function (c, p, V) { c.beginPath(); c.arc(V.tall ? x[1] : x[0], V.tall ? y[1] : y[0], E.in2(p) * Math.hypot(V.x1 - V.x0, V.y1 - V.y0), 0, PI * 2); }; };
  var tag = function (c) { box(c, -40, 34, 80, 34, 8, PAPER); text(c, '새 대화', 0, 51.5, { size: 23, w: 850, al: 'c', tr: -.03 }); };
  var hit = function (b, l) { return b > l.send && b < l.send + .25; };

  /* ───────── 처음 뵙겠습니다 ───────── 대화창을 닫으면 다음 주의 AI 는 아무것도 모른다. 그래서 적어 둔다 */
  F.scene('hello', function (c, b, V, S) {
    var A = S.at, L = S.lines, tall = V.tall, Q = tall ? F.ST.tall : F.ST.wide, pg = tall ? F.PG.tall : F.PG.wide, G = Q.G, m = tall ? F.MM.tall : F.MM.wide;
    var j = F.shake(b, [A.stick], 16), pal = P.mint;
    F.fill(c, V, pal.bg); F.floor(c, V, G - 34, pal.floor);
    c.save(); c.translate(j[0], j[1]);
    var come = seg(b, 2.4, 3.2, 'back'), mx = lerp(m.x + (tall ? 1100 : 1000), m.x, come), sq = wob(b, A.stick, 2, 4) * .05;
    if (tall) box(c, V.x0 - 400, m.y - 6, 1900, 34, 0, pal.floor);
    F.shadow(c, mx, m.y + 4, 860 * m.s, pal.deep, .3);
    F.machine(c, { x: mx, y: m.y, s: m.s, deep: pal.deep, gear: b * .15, screen: b > A.stick + .3 ? '준비!' : '대기', cp: 1, count: [0, 12], lamp: b > A.stick + .3 ? '#5FDCA8' : '#8A7F72', glow: wob(b, A.stick + .3, .5, 2), sx: 1 + sq, sy: 1 - sq, note: b >= A.stick ? 1 : 0 });
    // 보고서는 비행기가 되어 떠난다
    if (b < A.plane + 2) F.flyPage(c, V, b - A.plane, pg, function (k) { F.page(c, { x: pg.x, y: pg.y, s: pg.s * lerp(.2, 1, k), r: (1 - k) * .5, drop: pal.deep, ids: ALL, val: D.TEMP, red: 1, limit: 1, nums: 1, big: 1, ghost: 1, legend: 0, after: function () { F.stamp(c, 262, -232, 1, '7호기 점검', HOT, -.08); } }); });
    var bs = tall ? .92 : .74, bx = tall ? 540 : 1376, by = (tall ? 1345 : 962) + seg(b, A.plane, A.plane + .7, 'in3') * (V.y1 - (tall ? 1345 : 962) + 200), press = b > A.send && b < A.send + .3 ? 1 : 0;
    F.button(c, { x: bx, y: by, s: bs, deep: pal.deep, press: press }); F.ring(c, bx, by, (b - A.send) / .8, 420, PAPER, 26);

    // 지난주의 AI 는 대화창과 함께 꺼지고, 새 AI 가 온다
    F.shadow(c, Q.cx + 60, G + 2, 150 * seg(b, 1.6, 2.4), pal.deep, .35);
    var off = b - A.off, born = b - A.pop, X = Q.bx;
    if (off < .7) { var f = F.clamp(off / .3), g = F.clamp((off - .3) / .35); F.shadow(c, X, G + 2, Q.bz * 150 * (1 - g), pal.deep, .35); at(c, X, G - Q.bz * 96, { sx: lerp(1, 1.5, E.in3(f)) * (1 - E.in2(g)), sy: lerp(1, .03, E.in3(f)) }, function () { F.bot(c, { x: 0, y: Q.bz * 96, s: Q.bz, mood: b > A.send && b < A.off - .2 ? 'joy' : 'look', look: [.5, -.8], mouth: 'big', arm: [[-92, 52], [100, -70 + Math.sin(b * PI * 4) * 12]] }); }); }
    if (born > -.2) {
      var bow = K(b, [[A.bow, 0], [A.bow + .6, 1, 'io3'], [A.bow + 1.5, 1], [A.bow + 2.2, 0, 'io3']]), pop = seg(born, -.2, .25, 'back2'), read = b > A.stick + .1 && b < L.know.at - .2, sad = b > 19 && b < 28;
      F.shadow(c, X, G + 2, Q.bz * 150 * F.clamp(pop), pal.deep, .35);
      F.dash(c, X, G - Q.bz * 100, born / .7, { n: 12, r0: 170, r: 300, col: PAPER, w: 18 });
      F.bot(c, { x: X, y: G - arc(b, L.know.at, L.know.at + .5) * 90 - arc(b, L.know.at + .5, L.know.at + 1) * 60, s: Q.bz * pop, sx: 1 + bow * .05, sy: 1 - bow * .12, r: bow * -.72, blink: bow > .5 ? 1 : F.blink(b, 4), mood: b > L.know.at - .2 ? 'star' : 'look', spin: b, front: tag,
        look: K(b, [[A.pop, [-.8, 0]], [20.6, [-.9, 0]], [21, [.9, -.1], 'out3'], [24, [.9, -.3]], [27.4, [.7, -.9]], [28.4, [-.9, 0], 'out3'], [31.2, [-.9, 0]], [31.8, tall ? [-.6, -.9] : [.9, -.6], 'out3'], [A.stick - .5, tall ? [-.4, -1] : [.9, -.7]], [A.stick + .1, [.9, .1], 'out3']]), mouth: sad ? 'flat' : b > L.know.at ? 'big' : 'smile', talk: Math.max(F.talk(L.hi, b), F.talk(L.know, b)), arm: bow > .1 ? [[-92, 52 - bow * 20], [70, 66]] : b > L.know.at ? [[-104, -66], [104, -66]] : undefined });
    }
    // 지난주의 AI: 점선으로만 남았다가 떠오른다
    if (b > A.ghost) { var gx = tall ? 520 : 830, gp = seg(b, A.ghost, A.ghost + .6, 'back'), up = seg(b, 24.6, 28, 'in2'); at(c, gx + Math.sin(b * 1.3) * 10 * up, G - Q.bz * 96 - up * 380 + Math.sin(b * PI * .5) * 6, { s: Q.bz * gp, a: 1 - seg(b, 25, 27) }, function () { c.save(); c.setLineDash([12, 10]); F.rr(c, -60, -84, 120, 162, 36); c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round'; c.stroke(); F.path(c, 'M-38 80 v14 h26 v-14 M12 80 v14 h26 v-14', null, INK, 5); c.setLineDash([]); F.path(c, 'M-42 -28 q17 14 34 0 M8 -28 q17 14 34 0 M-9 12 q9 7 18 0', null, INK, 5); c.restore(); text(c, '지난주', 0, -118, { size: 34, w: 850, al: 'c' }); }); }

    // 사람
    var write = b > A.sheet - .3 && b < A.stick + .8, note = tall ? { x: 540, y: 640, s: 1.22 } : { x: 1260, y: 400, s: 1.16 }, row = Math.max(0, F.last(b, L.note.ats)), rows = L.note.rows.map(function (r, i) { var ks = r._k || FILM.typed(r), q = (b - L.note.ats[i]) / 1.55; return q < 0 ? null : ks[Math.min(ks.length - 1, Math.floor(q * ks.length))]; });
    var tip = function () { var r = rows[row], w = r ? F.width(r, 66, 850) : 0; return [note.x + (-296 + w + 16) * note.s, note.y + (-98 + row * 104 + 8) * note.s]; };
    var home = [Q.cx, G - 100 * Q.cz], btn = [bx + 90, by - 6], pos;
    if (b < 2.6) { var go = seg(b, 1.5, 2.5, 'io3'); pos = [lerp(bx + (tall ? 120 : 90), home[0], go), lerp((tall ? 1345 : 962) - 6 - (1 - seg(b, .8, A.send, 'in3')) * 90 - seg(b, A.send + .3, A.send + .7) * 50, home[1], go) - arc(b, 1.5, 2.5) * (tall ? 120 : 430)]; }
    else if (write) { var w0 = seg(b, A.sheet - .3, A.sheet + .4, 'io3'), w1 = seg(b, A.stick, A.stick + .8, 'io3'), tp = tip(), hand = seg(b, A.stick - .5, A.stick, 'in3'), dst = [lerp(tp[0], m.x + 230 * m.s, hand), lerp(tp[1], m.y - 60 * m.s, hand)]; pos = [lerp(lerp(home[0], dst[0], w0), home[0], w1), lerp(lerp(home[1], dst[1] + Math.sin(b * 23) * 5 * (b < 37.6 ? 1 : 0), w0), home[1], w1)]; }
    else pos = [home[0], home[1] - arc(b, L.know.at, L.know.at + .5) * 50];
    if (b > A.sheet - .1 && b < A.stick) { var np = seg(b, A.sheet - .1, A.sheet + .5, 'back'), fly = seg(b, A.stick - .5, A.stick, 'in3'); F.memo(c, lerp(note.x, m.x + 152 * m.s, fly), lerp(note.y, m.y - 104 * m.s, fly) - arc(b, A.stick - .5, A.stick) * 60, lerp(note.s * np, .335 * m.s, fly), lerp(-.02, .03, fly), rows); }
    F.dash(c, m.x + 152 * m.s, m.y - 104 * m.s, (b - A.stick) / .7, { n: 14, r0: 130, r: 270, col: PAPER, w: 18 });
    F.cur(c, { x: pos[0], y: pos[1], s: Q.cz, r: K(b, [[2.5, 0], [9, 0], [9.4, -.2, 'out3'], [15, -.2], [15.6, .1], [20.5, .1], [21, .3], [28, .1]]), bend: K(b, [[12, 0], [15, .3, 'io3'], [19.6, .3], [21, .7, 'io3'], [27, .7], [27.8, 0, 'back']]), press: press || [L.same, L.met, L.write].some(function (l) { return hit(b, l); }) ? 1 : 0 });
    c.restore();
    var U = { x: Q.tx, y: Q.ty, size: tall ? 76 : 72, keep: true, off: tall ? 320 : 262, tail: Q.tail };
    say(c, L.same, b, U); say(c, L.met, b, { x: U.x, y: U.y, size: U.size, keep: true, off: tall ? 360 : 330, tail: U.tail }); say(c, L.write, b, U);
    say(c, L.hi, b, { x: X, y: G - Q.bz * 192, size: tall ? 80 : 80, off: tall ? -200 : -40 }); say(c, L.know, b, { x: X, y: G - Q.bz * 192, size: tall ? 88 : 92, off: tall ? -150 : 0 });
    F.cap(c, L.next, b, tall ? 80 : 76, tall ? 250 : 76, { size: tall ? 140 : 140, va: 'top' });
    F.cap(c, L.gone, b, tall ? 80 : 76, tall ? 250 : 76, { size: tall ? 134 : 134, va: 'top', hi: { 0: '#04563A' } });
  }, { enter: { dur: .7, clip: out([1770, 760], [800, 1150]) } });

  /* ───────── 다섯 시 삼 분 ───────── 멈추고, 묻고, 사람이 정하고, 퇴근한다 */
  F.scene('five03', function (c, b, V, S) {
    var A = S.at, L = S.lines, tall = V.tall, Q = tall ? F.ST.tall : F.ST.wide, pg = tall ? F.PG.tall : F.PG.wide, G = Q.G, m0 = tall ? F.MM.tall : F.MM.wide, pal = P.acid;
    if (b < A.clock + .6) work(); if (b >= A.clock - .3) clock(); return;

    function work() {
      var all = A.feed.concat([A.feed7], A.feed8), n = all.filter(function (t) { return b >= t; }).length, halt = b >= A.halt && b < A.feed7, ding = b >= A.ding, page = seg(b, A.out, A.out + .7, 'back'), gone = seg(b, A.out + .1, A.out + .9, 'in2') * (tall ? 1100 : 1000), m = { x: m0.x + gone, y: m0.y, s: m0.s }, j = F.shake(b, [A.stamp], 18);
      F.fill(c, V, pal.bg); F.floor(c, V, G - 34, pal.floor); c.save(); c.translate(j[0], j[1]);
      if (tall) box(c, V.x0 - 400, m.y - 6, 1900, 34, 0, pal.floor);
      F.shadow(c, m.x, m.y + 4, 860 * m.s, pal.deep, .3);
      var mouth = [m0.x - 150 * m.s, m.y - 640 * m.s], fz = .8 * m.s + .06;
      all.forEach(function (t, i) { if (i === 6) return; var p = seg(b, t - .8, t, 'in2'); if (b < t - .8 || b >= t) return; F.file(c, { x: mouth[0] + (F.rnd(i) - .5) * 30, y: lerp(V.y0 - 160, mouth[1] + 60, p), s: fz, r: (F.rnd(i + 4) - .5) * .5 * (1 - p), n: i + 1, col: pal.deep }); });
      if (b > A.halt - .6 && b < A.feed7) { var p7 = seg(b, A.halt - .6, A.halt, 'out3'), dn = seg(b, A.feed7 - .3, A.feed7, 'in2'), big = seg(b, A.halt + .4, A.halt + 1, 'back') * (1 - seg(b, L.put.send, L.put.send + .5)); F.file(c, { x: mouth[0], y: lerp(lerp(V.y0 - 260, mouth[1] - 170 - big * 50, p7), mouth[1] + 60, dn) + Math.sin(b * PI) * 7 * (1 - dn), s: fz * (1 + big * .5), r: Math.sin(b * PI * .5) * .05 * (1 - dn), n: 7, name: D.NAME2, col: pal.deep }); }
      var chew = wob(b, all, 2.2, 6), run = (n > 0 && !halt && !ding) ? b : undefined, buzz = halt && b < L.put.send;
      if (gone < 990) F.machine(c, { x: m.x, y: m.y, s: m.s, deep: pal.deep, note: 1, cp: 1, count: [n, 12], cc: halt ? HOT : ding ? P.mint.deep : INK, run: run, gear: b < A.halt ? b * 1.7 : halt ? A.halt * 1.7 : b * 1.7, screen: halt ? '멈춤' : ding ? '완료!' : n ? n + '호기' : '준비!', bar: n && !halt && !ding ? n / 12 : undefined, lamp: buzz ? HOT : '#5FDCA8', glow: buzz ? .5 + .5 * Math.sin((b - A.halt) * PI * 2) : ding ? Math.max(0, wob(b, A.ding, .5, 1.4)) : 0, sx: 1 + chew * .02 + wob(b, A.ding, 2, 3) * .05, sy: 1 - chew * .02 - wob(b, A.ding, 2, 3) * .05 });
      F.ring(c, m0.x + 270 * m.s, m.y - 600 * m.s, (b - A.ding) / 1, 620, PAPER, 34);
      if (b > A.ding && b < A.ding + 3) F.confetti(c, V, (b - A.ding) * .5, { x: m0.x - 20, y: m.y - 560 * m.s, n: 60, spread: .1, fan: 2 });

      // 사람이 눈으로 한 번 더 보고 보낸다
      var scan = F.last(b, A.scan), bs = tall ? .92 : .74, bx = tall ? 540 : 1376, by = lerp(V.y1 + 160, tall ? 1345 : 962, seg(b, A.scan[0] - .8, A.scan[0] - .1, 'back')) + seg(b, A.plane, A.plane + .7, 'in3') * (V.y1 - (tall ? 1345 : 962) + 200), press = b > A.send && b < A.send + .3 ? 1 : 0;
      if (page > 0) F.flyPage(c, V, b - A.plane, pg, function (k) {
        F.page(c, { x: lerp(m0.x + 560 * m.s, pg.x, F.clamp(page)), y: lerp(m.y - 215 * m.s, pg.y, page), s: pg.s * lerp(.2, 1, page) * lerp(.2, 1, k), r: (1 - page) * .5 + (1 - k) * .5 + wob(b, A.stamp, 1.5, 3) * .015, drop: pal.deep, ids: ALL, val: D.NEXT, red: 1, limit: 1, nums: 1, big: 1,
          after: function () {
            for (var i = 0; i <= scan; i++) { var x = F.barX(i, 12), w = seg(b, A.scan[i], A.scan[i] + .2, 'back'); box(c, x - 30 * w, 224 + 16, 60 * w, 56 * w, 14, ME); text(c, String(i + 1), x, 224 + 44, { size: 46, w: 850, al: 'c', tr: -.03 }); }
            F.stamp(c, 232, -232, b - A.stamp, '12대 모두 정상', P.mint.deep, -.06);
            var ck = seg(b, A.check, A.check + .45, 'out3'); if (ck > 0) { c.save(); c.setLineDash([900 * ck, 2000]); F.path(c, 'M-190 -10 L-40 130 L270 -190', null, PAPER, 92); F.path(c, 'M-190 -10 L-40 130 L270 -190', null, F.ME2, 60); c.restore(); }
          } });
      });
      F.button(c, { x: bx, y: by, s: bs, deep: pal.deep, press: press }); F.ring(c, bx, tall ? 1345 : 962, (b - A.send) / .8, 460, PAPER, 26);

      var askk = b > A.halt + 1 && b < L.name.out, happy = (b > A.ding && b < A.ding + 2) || b > A.send, g0 = A.scan[0] - .8;
      F.shadow(c, Q.bx, G + 2, Q.bz * 150, pal.deep, .35);
      F.bot(c, { x: Q.bx, y: G - arc(b, A.ding, A.ding + .5) * 110 - arc(b, A.ding + .5, A.ding + 1) * 70 - arc(b, A.send + .2, A.send + .7) * 80, s: Q.bz, blink: F.blink(b, 2), mood: happy ? 'joy' : 'look', mouth: happy ? 'open' : askk ? 'flat' : 'smile', talk: Math.max(F.talk(L.name, b), F.talk(L.all, b)),
        look: tall ? K(b, [[2, [-.5, -.9]], [7.2, [-.5, -.9]], [8.2, [-.9, 0], 'out3'], [16.3, [-.9, 0]], [16.8, [-.5, -.9], 'out3'], [28, [-.6, -.8]]]) : K(b, [[2, [.8, -.6]], [7.2, [.8, -.7]], [8.2, [-.9, -.1], 'out3'], [16.3, [-.9, -.1]], [16.8, [.8, -.7], 'out3'], [22.2, [.8, -.4]], [22.6, [-.9, -.1], 'out3'], [27, [-.9, -.1]], [28, [.9, -.3], 'out3']]), arm: askk ? [[-92, 52], [84, -84 + Math.sin(b * PI * 2) * 4]] : happy ? [[-104, -66], [104, -66]] : b > L.all.at - .5 && b < L.all.out + .5 ? [[-92, 52], tall ? [92, 52] : [106, -56]] : undefined });
      var home = [Q.cx, G - 100 * Q.cz], pos = home.slice(), r = K(b, [[A.halt, 0], [A.halt + .6, .3, 'out3'], [L.put.at - .5, .1]]);
      if (b > g0) { var line = function (i) { return [pg.x + F.barX(i, 12) * pg.s + 6, pg.y + 286 * pg.s]; }, ks = [[g0, home]]; A.scan.forEach(function (t, i) { ks.push([t, line(i), i ? 'io2' : 'io3']); }); ks.push([A.check - .2, [pg.x + 40, pg.y + 40], 'io3'], [A.check + .5, [pg.x + 330 * pg.s, pg.y - 160 * pg.s], 'io3'], [A.send - .35, [bx + (tall ? 120 : 90), (tall ? 1345 : 962) - 110], 'io3'], [A.send, [bx + (tall ? 120 : 90), (tall ? 1345 : 962) - 6], 'in3'], [A.send + .4, [bx + (tall ? 120 : 90), (tall ? 1345 : 962) - 6]], [A.send + .95, tall ? [360, 1420] : [420, 370], 'io2'], [A.send + 1.4, home, 'io2']); pos = K(b, ks); r = 0; }
      F.shadow(c, Q.cx + 60, G + 2, 150 * (b > g0 ? 1 - seg(b, g0, g0 + .4) + seg(b, A.send + 1, A.send + 1.4) : 1), pal.deep, .35);
      F.cur(c, { x: pos[0], y: pos[1] - arc(b, A.ding, A.ding + .5) * 70 - arc(b, A.ding + .5, A.ding + 1) * 40, s: Q.cz, r: r, press: press || hit(b, L.put) ? 1 : 0 });
      c.restore();
      F.cap(c, L.then, b, tall ? 80 : 76, tall ? 250 : 76, { size: 140, va: 'top' });
      say(c, L.name, b, { x: Q.bx, y: G - Q.bz * 192, size: tall ? 72 : 72, off: tall ? -260 : -60 });
      say(c, L.put, b, { x: Q.tx, y: Q.ty, size: tall ? 84 : 84, keep: true, off: tall ? 270 : 230, tail: Q.tail });
      say(c, L.all, b, { x: Q.bx, y: G - Q.bz * 192, size: tall ? 80 : 78, off: tall ? -220 : -50 });
    }

    // 다섯 시 삼 분 → 시계가 그대로 저녁 해가 된다
    function clock() {
      var inn = seg(b, A.clock - .3, A.clock + .3, 'io3'), sun = seg(b, A.sun, A.sun + 1.2, 'io3'), t = F.last(b, A.tick) + 1, late = seg(b, A.tick[Math.max(0, t - 1)], A.tick[Math.max(0, t - 1)] + .25, 'back'), min = 300 + (t ? t - 1 + late : 0);
      var X = lerp(tall ? 540 : 600, V.cx, sun), Y = lerp(tall ? 700 : 540, tall ? 1010 : 600, sun), R = lerp(tall ? 380 : 370, tall ? 400 : 350, sun) * (1 + wob(b, A.tick, 2.2, 5) * .02), sky = F.mix(P.acid.bg, '#FF8A6B', sun), hill = seg(b, A.sun + .5, A.sun + 1.7, 'out4'), base = tall ? 1370 : 860;
      c.save(); if (inn < 1) { c.beginPath(); c.arc(X, Y, inn * Math.hypot(V.x1 - V.x0, V.y1 - V.y0), 0, PI * 2); c.clip(); }
      F.fill(c, V, sky);
      if (sun > 0) { var h2 = E.out3(sun); [[1.72, '#FF9778'], [1.36, '#FFA886']].forEach(function (g) { dot(c, X, Y, R * g[0] * h2 * (1 + Math.sin(b * .8 + g[0]) * .012), g[1]); }); }
      var face = F.mix(PAPER, '#FFDC3C', sun);
      if (sun < 1) { F.clock(c, { x: X, y: Y, r: R, min: min, face: face, line: F.mix(INK, '#FFDC3C', sun), ink: F.mix(INK, '#FFDC3C', sun), lw: R * .085 }); } else dot(c, X, Y, R * 1.04, face);
      var dg = 1 - seg(b, A.sun - .2, A.sun + .4, 'in3'); if (dg > 0) text(c, '5:0' + Math.min(3, t), (tall ? 540 : 1450) + (1 - dg) * (tall ? 0 : 800), (tall ? 1330 : 540) + (1 - dg) * (tall ? 700 : 0), { size: tall ? 380 : 370, w: 930, al: 'c', tr: -.05, fx: function (i) { var k = i === 3 ? wob(b, A.tick, 2.2, 5) * .12 : 0; return { sy: 1 - k, sx: 1 + k * .5 }; } });

      if (hill > 0) { // 언덕 위의 둘
        var off = (1 - hill) * 700, gy = function (x) { var u = (x - V.cx) / (tall ? 1250 : 1750); return base + off + (1 - Math.sqrt(Math.max(0, 1 - u * u))) * 640; }, C = '#4A2466';
        F.oval(c, V.cx, base + off + 640, tall ? 1250 : 1750, 640, C); c.fillStyle = C; c.fillRect(V.x0 - 50, base + off + 600, V.x1 - V.x0 + 100, 2400);
        var hx = tall ? 230 : 560, bx = tall ? 800 : 1330, hz = tall ? 1.7 : 1.7, bz = tall ? 1.6 : 1.6, walk = seg(b, A.walk, A.iris[0] + 1, 'lin'), T0 = A.sun, step = (b - A.walk) * 2 % 1, going = b > A.walk && walk < 1;
        var cx = lerp(hx, V.cx - 10, E.io2(walk)), cs = lerp(hz, .42, E.out2(walk)), foot = lerp(gy(hx) + 14, base + off + 4, E.out2(walk));
        F.bot(c, { x: bx, y: gy(bx) + 10 - arc(b, L.oh.at, L.oh.at + .45) * 90, s: bz, look: K(b, [[T0 + 1, [-.6, -.6]], [T0 + 2.5, [-.9, 0], 'out3'], [L.oh.at - .4, [-.9, 0]], [L.oh.at + .2, [0, -.4], 'out3'], [A.walk - .4, [-.9, -.1], 'out3'], [A.iris[0], [-.9, -.2]]]), blink: F.blink(b, 6), mood: b > L.oh.at && b < A.walk - .4 ? 'shock' : b > L.mon.at && b < L.mon.out ? 'joy' : 'look', mouth: b > L.oh.at && b < A.walk - .4 ? 'o' : 'big', talk: F.talk(L.mon, b), front: null, arm: (b > L.mon.at && b < L.mon.out) || b > A.walk ? [[-100, -74 + Math.sin(b * PI * 4) * 15], [92, 52]] : [[-92, 52], [92, 52]] });
        F.cur(c, { x: cx, y: foot - 100 * cs - (going ? 4 * step * (1 - step) * 60 * cs : 0) - arc(b, T0 + 1.6, T0 + 2.05) * 40, s: cs, r: going ? .1 : K(b, [[L.sat.at - .4, .05], [L.sat.at, .16, 'out3'], [L.sat.out - .5, .16], [A.walk, 0]]), press: hit(b, L.bye) || hit(b, L.sat) ? 1 : 0, lw: 15 });
        if (b > A.walk + .4 && b < A.iris[1] - 2) for (var i = 0; i < 2; i++) F.note(c, cx + 60 * cs, foot - 130 * cs, b + i * 1.2, i);
        say(c, L.bye, b, { x: hx + 50, y: gy(hx) - 100 * hz - 24, size: tall ? 84 : 88, keep: true, off: tall ? 160 : 60 }); say(c, L.sat, b, { x: hx + 50, y: gy(hx) - 100 * hz - 24, size: tall ? 78 : 84, keep: true, off: tall ? 230 : 60 });
        say(c, L.mon, b, { x: bx, y: gy(bx) - bz * 190, size: tall ? 80 : 88, off: tall ? -90 : 40 }); say(c, L.oh, b, { x: bx, y: gy(bx) - bz * 190, size: 110 });
      }
      c.restore();
      // 해만 남기고 닫힌다
      if (b > A.iris[0]) { var big = Math.hypot(V.x1 - V.x0, V.y1 - V.y0), r = K(b, [[A.iris[0], big * .62], [A.iris[0] + 1.8, R * 1.04, 'io3'], [A.iris[1] - 1.6, R * 1.04], [A.iris[1] - 1.2, R * 1.12, 'out2'], [A.iris[1] - .4, 0, 'in3']]); c.save(); c.beginPath(); c.rect(V.x0 - 9, V.y0 - 9, V.x1 - V.x0 + 18, V.y1 - V.y0 + 18); if (r > 0) c.arc(X, Y, r, 0, PI * 2, true); c.fillStyle = INK; c.fill('evenodd'); c.restore(); }
    }
  }, { enter: { dur: .8, clip: out([1528, 477], [655, 850]) } });

  /* ───────── 다음 분? ───────── */
  F.askBox = function (V) { return V.tall ? { x: 540, y: 960, w: 920, h: 190, r: 60, size: 76, hint: 1106 } : { x: 960, y: 640, w: 1280, h: 190, r: 64, size: 84, hint: 758 }; };
  /** 마지막에 얼굴이 놓이는 자리. 웹에서는 보기 단추(roof)와 조작 막대(floor) 사이에 두고, 틈이 없으면(눕힌 전화기) 화면 아래로 비킨다 */
  F.askFace = function (V) {
    var w = F.web, s = V.tall ? 2.1 : w ? 1.35 : 1.6, home = V.tall ? (w ? 1720 : 1790) : w ? 1066 : 1046, y = w && w.floor ? Math.min(home, w.floor - 14 + s * 76) : home, gone = !!(w && w.roof && y - s * 146 < w.roof);
    return { y: gone ? V.y1 + s * 160 : y, s: s, from: gone ? home : y };
  };
  F.scene('you', function (c, b, V, S) {
    var A = S.at, L = S.lines, tall = V.tall, G = tall ? 1700 : 1000, s = tall ? 2.6 : 2.5, bx = lerp(tall ? 540 : 1500, V.cx, seg(b, A.leave + .6, A.leave + 1.6, 'io3')), cz = tall ? 2 : 2.1;
    F.fill(c, V, INK);
    var down = seg(b, A.box - .5, A.box + .5, 'io3'), face = F.askFace(V), open = b >= A.eyes, joy = b > 4 && b < 6.4;
    var cx = K(b, [[A.join, V.x1 + 200], [A.join + 1.4, tall ? 170 : 1130, 'out3'], [A.leave, 1130], [A.leave + 1.5, V.x0 - 300, 'in2']]), hop = function (a, n) { var h = 0; for (var i = 0; i < n; i++) h += arc(b, a + i * .47, a + (i + 1) * .47); return h * 60; };
    if (tall) cx = K(b, [[A.join, V.x0 - 260], [A.join + 1.4, 130, 'out3'], [A.leave, 130], [A.leave + 1.5, V.x0 - 300, 'in2']]);
    // AI: 어둠 속이라 눈만 보인다
    F.bot(c, { x: bx + (tall && b < A.leave + 1.6 ? 170 * (1 - seg(b, A.leave + .6, A.leave + 1.6, 'io3')) : 0), y: lerp(G, face.y, down), s: lerp(s, face.s, down), mood: !open ? 'shut' : joy ? 'joy' : 'look', blink: b < A.eyes + .2 || (b > A.eyes + .35 && b < A.eyes + .5) ? 1 : F.blink(b, 3), mouth: b > L.who.at - .4 && b < A.box ? 'smile' : joy ? 'big' : 'smile', talk: F.talk(L.who, b),
      look: K(b, [[1, tall ? [0, -.9] : [-.9, -.4]], [7.6, tall ? [0, -.9] : [-.9, -.4]], [8.4, tall ? [-.9, 0] : [-.8, .1], 'out3'], [12, tall ? [-.9, 0] : [-.8, .1]], [A.leave, tall ? [-.9, 0] : [-.8, .1]], [A.leave + 1.4, [-1, 0], 'io3'], [A.look[0], [.9, 0], 'out3'], [A.look[0] + .6, [.9, 0]], [A.look[1], [-.9, 0], 'out3'], [A.look[1] + .7, [-.9, 0]], [L.who.at - .2, [0, 0], 'out3'], [A.box - .3, [0, 0]], [A.box + .2, [0, -1], 'out3'], [36, [0, -1]], [36.4, [0, 0], 'out3'], [39, [0, 0]], [39.4, [0, -1], 'out3']]), arm: null, legs: false });
    if (b > A.join && b < A.leave + 1.6) F.cur(c, { x: cx, y: G - 100 * cz - hop(A.join, 3) - hop(A.leave, 3), s: cz, r: K(b, [[A.join + 1.4, 0], [11.5, 0], [11.9, -.12, 'back']]), sy: 1 + wob(b, 11.6, 1.8, 3) * .1 });
    F.cap(c, L.made, b, tall ? 80 : 130, tall ? 640 : 440, { size: tall ? 88 : 122, col: PAPER });
    F.cap(c, L.what, b, tall ? 80 : 130, tall ? 640 : 440, { size: tall ? 104 : 122, col: PAPER, hi: { 2: ME } });
    say(c, L.who, b, { x: bx, y: G - s * 158, size: tall ? 110 : 112 });
    // 빈 말풍선 하나
    var p = seg(b, A.box, A.box + .5, 'back'); if (p > 0) { var B = F.askBox(V); at(c, B.x, B.y, { s: p }, function () { box(c, -B.w / 2, -B.h / 2, B.w, B.h, B.r, ME); if (!(F.web && F.web.typing) && (b - A.box) % 1 < .55) box(c, -B.w / 2 + 62, -B.size * .56, 9, B.size * 1.12, 3, INK); }); }
    F.cap(c, L.yours, b, V.cx, tall ? 640 : 300, { size: tall ? 100 : 116, col: PAPER, al: 'c' });
    var u = seg(b, 34, 35, 'out3'); if (u > 0) { c.save(); c.globalAlpha *= u; if (!F.web) text(c, 'vibe-coding.euiyun.com', V.cx, tall ? 1150 : 976, { size: tall ? 48 : 44, w: 750, al: 'c', col: '#B9AFA3', tr: -.01 }); if (!F.web || tall) text(c, '이야기와 숫자는 지어낸 것입니다.  © 2026 EUIYUN.', V.cx, tall ? (F.web ? 1672 : 1816) : 1036, { size: tall ? 34 : 28, w: 600, al: 'c', col: '#8A7F72', tr: -.01 }); c.restore(); }
  });
})();
