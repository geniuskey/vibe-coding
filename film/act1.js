/* 1막 — 필름 틀어 줘 · 금요일 다섯 시 · 복사, 붙여넣기 · 말 한마디 */
(function () {
  'use strict';
  var F = window.F, D = window.FILM.data, P = F.pal, INK = F.INK, PAPER = F.PAPER, HOT = F.HOT, ME = F.ME, E = F.E, PI = Math.PI;
  var seg = F.seg, K = F.K, wob = F.wob, lerp = F.lerp, at = F.at, box = F.box, dot = F.dot, text = F.text, say = F.say;

  /* ───────── 필름 틀어 줘 ───────── 어둠 속에서 말을 걸면 눈을 뜨고, 줄을 당겨 불을 켠다 */
  F.titleAt = function (V) { return V.tall ? { x: 540, y: 520, size: 344, rows: ['금요일', '다섯 시'], lh: 1.04 } : { x: 960, y: 262, size: 268, rows: ['금요일 다섯 시'], lh: 1 }; };
  F.scene('open', function (c, b, V, S) {
    var A = S.at, G = V.tall ? 1590 : 940, s = V.tall ? 3 : 2.5, cx = V.cx, lit = b >= A.light;
    if (lit) { F.fill(c, V, F.mix(PAPER, P.sun.bg, seg(b, A.light, A.light + .5))); F.floor(c, V, G - 34, F.mix(PAPER, P.sun.floor, seg(b, A.light, A.light + .5))); }

    // 줄: 내려와서 당겨지고, 마지막에는 매달린 채로 끌려 올라간다
    var ph = s * 60, rx = cx + s * 84, y0 = G - s * 190, up = K(b, [[A.lift - .8, 0], [A.lift, -34, 'io2'], [A.lift + 1, -150, 'io3'], [A.bump, -190, 'io2'], [15.7, -G - 200, 'in3']]);
    var ry = K(b, [[6.6, V.y0 - 80], [7.3, y0, 'out3'], [7.45, y0, 'lin'], [A.pull, y0 + 58, 'out3'], [A.light + .25, y0, 'back']]) + up;
    var swing = seg(b, A.lift, A.lift + 1) * Math.sin((b - A.lift) * PI * .9) * .1, hold = b >= 7.3;
    if (b > 6.6) { F.line(c, [[rx, V.y0 - 60], [rx, ry - 26]], lit ? INK : PAPER, 7); dot(c, rx, ry, 25, null, lit ? INK : PAPER, 10); }

    // 제목: 한 글자씩 떨어진다
    if (b > A.slam[0] - .3) {
      var T = F.titleAt(V), n = 0, seat = [0, 1, 2, null, 3, null, 4], seatT = [0, 1, 2, 3, null, 4], bump = wob(b, A.bump, 1.7, 2.4);
      text(c, T.rows, T.x, T.y, { size: T.size, w: 930, al: 'c', lh: T.lh, tr: -.055, fx: function (i, r, j, ch) {
        var k = '금요일다섯시'.indexOf(ch), t = A.slam[k], p = seg(b, t - .22, t), q = b >= t ? wob(b, t, 1.9, 3.4) * .2 : 0;
        if (b < t - .22) return false;
        return { y: (1 - E.in2(p)) * -1.6 - Math.abs(bump) * (k === 2 || k === 3 ? .1 : .03) * (b > A.bump ? 1 : 0), sx: 1 + q * .7, sy: 1 - q, r: b > A.bump ? bump * (k < 3 ? -.05 : .05) * (k === 2 || k === 3 ? 1.4 : .5) : 0 };
      } });
    }

    // 등장인물
    var awake = b >= A.wake, bop = wob(b, [A.wake], 2, 3.4) * .13 + (lit ? wob(b, [A.light], 1.8, 3) * .06 : 0), breathe = Math.sin(b * PI * .5) * .012;
    var mood = !awake ? 'shut' : b < A.wake + .55 ? 'shock' : lit && b < A.light + .35 ? 'line' : b > A.lift + .2 && b < A.lift + 1.1 ? 'shock' : b > A.bump + .2 ? 'joy' : 'look';
    var look = K(b, [[5.2, [0, 0]], [5.5, [0, -.9], 'out3'], [6.6, [0, -.2]], [7, [.8, -.8], 'out3'], [7.9, [.6, -.5]], [8.6, [0, 0], 'out3'], [9.2, [-.5, -.8], 'out3'], [12.2, [.4, -.9]], [12.8, [0, .9], 'out3']]);
    var hand = [(rx - cx) / s, (ry - up - (G - 96 * s)) / s + 12], wave = b > A.bump - .2 ? [-104 + Math.sin(b * PI * 4) * 16, -74] : [-92, 52];
    if (lit && up > -4) F.shadow(c, cx, G + 2, s * 150, P.sun.deep, .35);
    F.bot(c, { x: cx, y: G + up, s: s, sx: 1 + bop - breathe, sy: 1 - bop + breathe, r: swing, mood: mood === 'line' ? 'look' : mood, blink: mood === 'line' ? 1 : (b > 5.3 && b < 5.45) || (b > 5.6 && b < 5.75) ? 1 : b > 8.6 ? F.blink(b, 1) : 0, look: look, halo: lit && b > A.lift + .6 ? P.sun.bg : null,
      mouth: awake ? (b > A.bump ? 'big' : 'smile') : 'none', talk: F.talk(S.lines.yes, b), arm: [wave, hold ? hand : [92, 52]], walk: up < -40 ? b * 1.6 : undefined });

    // 말 → 보라색 덩어리가 되어 머리에 톡
    var L = S.lines, ty = G - s * 214, drop = seg(b, 4.5, A.wake);
    say(c, L.ask, b, { x: cx, y: ty, size: V.tall ? 88 : 78, keep: true });
    if (drop > 0 && drop < 1) dot(c, cx, lerp(ty - 30, G - s * 178, E.in2(drop)), 20, ME);
    F.dash(c, cx, G - s * 178, (b - A.wake) / .7, { n: 7, a0: -PI, arc: PI * 7 / 6, r0: 60, r: 190, col: ME, w: 16 });
    F.ring(c, cx + (V.tall ? 0 : 0), ty - 90, (b - L.ask.send) / .8, 420, ME, 16);
    say(c, L.yes, b, { x: cx - s * 76, y: G - s * 128, size: V.tall ? 92 : 84, dir: 'r' });
    if (b < 1.4) for (var z = 0; z < 2; z++) { var u = ((b * .32 + z * .5) % 1); text(c, 'z', cx + s * 66 + u * 60, G - s * 170 - u * 120, { size: 50 + u * 40, w: 900, al: 'c', col: F.mix(INK, PAPER, Math.sin(u * PI) * .8 * (1 - seg(b, .8, 1.4))) }); }
  });

  /* ───────── 금요일 다섯 시 ───────── 제목 위로 파일 열두 개가 쏟아진다 */
  F.scene('friday', function (c, b, V, S) {
    var A = S.at, T = F.titleAt(V), tall = V.tall, G = tall ? 1590 : 940, L = S.lines, j = F.shake(b, A.drop, 13), j0 = F.shake(b, [A.land], 20);
    F.fill(c, V, P.sun.bg);
    var push = seg(b, 21.8, 24, 'in3'), zm = 1 + push * .5;
    F.cam(c, V, { x: V.cx + push * (tall ? 0 : 330), y: V.cy + push * 160, z: zm, jx: j[0] + j0[0], jy: j[1] + j0[1] }, function () {
      F.floor(c, V, G - 34, P.sun.floor);
      // 제목이 바닥으로 떨어져 땅에 선다
      var f = seg(b, A.fall, A.land, 'in2'), q = b >= A.land ? wob(b, A.land, 1.7, 3) * .16 : 0; A.drop.forEach(function (t) { q += wob(b, t, 2, 5) * .035; });
      var endY = G + 30 - T.size * .36 - (T.rows.length - 1) * T.size * T.lh / 2;
      text(c, T.rows, T.x, lerp(T.y, endY, f), { size: T.size, w: 930, al: 'c', lh: T.lh, tr: -.055, col: INK, fx: function (n, r, i) { return { sx: 1 + q * .5, sy: 1 - q, r: b > A.land ? wob(b, A.land, 1.2, 1.8) * .03 * (i % 2 ? 1 : -1) : 0 }; } });

      // 파일
      var B = tall ? 1590 : 960, rows = tall
        ? [[330, 0], [740, 0], [540, 0], [180, 0], [920, 0], [400, 1], [690, 1], [240, 1], [850, 1], [470, 2], [660, 2], [205, 0]]
        : [[770, 0], [1310, 0], [1000, 0], [560, 0], [1530, 0], [880, 1], [1290, 1], [660, 1], [1080, 1], [780, 2], [980, 2], [262, 0]];
      var fileAt = function (i) {
        var t = A.drop[i], p = seg(b, t - .34, t), R = rows[i], x = R[0], y = B - 116 - R[1] * 148 - (F.rnd(i) * 20), r = (F.rnd(i * 3 + 1) - .5) * .34, z = tall ? 1.02 : 1.02;
        if (b < t - .34) return null;
        var o = { x: x, y: lerp(V.y0 - 500, y, E.in2(p)), r: r + (1 - p) * .5 * (i % 2 ? 1 : -1), s: z, n: i + 1, col: P.sun.deep }, k = b >= t ? wob(b, t, 2, 5) * .14 : 0;
        o.sx = 1 + k; o.sy = 1 - k; return o;
      };
      for (var i = 0; i < 11; i++) { var o = fileAt(i); if (o) { F.file(c, o); if (i < 5) F.puff(c, o.x, B - 6, b - A.drop[i], { col: P.sun.bg, dur: .9, n: 6, d: 150 }); } }
      if (b > A.drop[6] - .34) F.tag(c, fileAt(6), D.NAME);

      // 커서: 파일을 올려다보다가 마지막 하나에 깔린다
      var last = A.drop[11], cx0 = tall ? 150 : 210, cy0 = (tall ? 1590 : 960) - 190, hit = b >= last, out = seg(b, last + 1.5, last + 2.1, 'back');
      var x = K(b, [[.8, V.x0 - 200], [1.7, cx0, 'out3']]), hop = F.arc(b, .8, 1.25) * 60 + F.arc(b, 1.25, 1.7) * 50;
      var flat = hit ? 1 - out : 0, jolt = wob(b, A.drop.slice(0, 11), 2, 5) * 14;
      var look = K(b, [[2, 0], [2.6, .22], [7.2, .3], [8.2, -.05], [9.2, -.1], [last - .3, -.1], [last - .1, .3, 'out3'], [last + 1.5, .1], [13.6, .1], [14.4, .5, 'out3'], [16, .32], [17, .1]]);
      var bend = K(b, [[8, 0], [8.5, -.25], [9.1, 0], [A.sigh - .4, 0], [A.sigh + .8, .85, 'io3']]), relief = F.arc(b, 8, 9) * .08;
      if (b > .8) { F.shadow(c, x + 60, cy0 + 192, 150, P.sun.deep, .35);
        F.cur(c, { x: x, y: cy0 - hop - jolt, s: tall ? 1.8 : 1.9, r: look * (1 - flat), sx: 1 + flat * 1 + relief, sy: 1 - flat * .86 - relief, bend: bend }); }
      var lf = fileAt(11);
      if (lf) { var sl = seg(b, last + 1.3, last + 1.9, 'out3'); lf.x += sl * (tall ? 175 : 205); lf.y -= F.arc(b, last + 1.3, last + 1.9) * 80 - (hit ? 0 : 0); lf.r = lerp(lf.r, .16, sl); if (hit && sl < 1) lf.y += Math.sin(b * PI * 5) * 4 * seg(b, last + .7, last + 1.2); F.file(c, lf); F.puff(c, lf.x, B - 6, b - last, { col: P.sun.bg, dur: .9, n: 7, d: 190, r: 34 }); }

      // 옮겨 적을 종이 한 장이 팔랑팔랑 내려온다
      if (b > A.sheet) { var p = seg(b, A.sheet, A.sheet + 2, 'out2'), sway = Math.sin(p * PI * 3) * (1 - p);
        F.page(c, { x: (tall ? 610 : 1290) + sway * 200, y: lerp(V.y0 - 420, tall ? 1330 : 610, p), s: tall ? .8 : .8, r: sway * .22 + .045, drop: P.sun.deep, body: function () { form(c, []); box(c, 262, -302, 200, 74, 16, HOT); text(c, '오늘까지', 362, -265, { size: 44, w: 850, al: 'c', col: PAPER }); } }); }
    });
    F.cap(c, L.here, b, tall ? 80 : 110, V.tall ? 250 : 92, { size: tall ? 104 : 98, va: 'top' });
    F.cap(c, L.form, b, tall ? 80 : 110, V.tall ? 250 : 92, { size: tall ? 104 : 98, va: 'top' });
  });
  /** 빈칸 열두 개. vals 에 있는 것만 적혀 있다 */
  function form(c, vals, k, pop) {
    for (var i = 0; i < 12; i++) { var x = -442 + (i % 4) * 224, y = -186 + Math.floor(i / 4) * 164, on = vals.length > i, z = i === k ? 1 + pop * .14 : 1;
      at(c, x + 105, y + 72, { s: z }, function () { box(c, -105, -72, 210, 144, 18, on ? '#F1EBDF' : null, on ? null : '#CFC6B8', 5); text(c, (i + 1) + '호기', -84, -42, { size: 34, w: 750, col: '#8A7F72', tr: -.02 }); if (on) text(c, String(vals[i]), 0, 22, { size: 74, w: 900, al: 'c' }); }); }
  }
  F.form = form;

  /* ───────── 복사, 붙여넣기 ───────── 화면을 둘로 갈라 두 시간을 오간다 */
  F.scene('copy', function (c, b, V, S) {
    var A = S.at, tall = V.tall, L = S.lines, n = F.last(b, A.copy), m = F.last(b, A.paste), T = K(b, [[.6, 1020], [4, 1025], [8, 1062], [12, 1112], [15, 1140], [16.5, 1152]]);
    var tone = K(T, [[1020, [255, 184, 58]], [1056, [255, 159, 82], 'lin'], [1080, [255, 122, 100], 'lin'], [1104, [214, 88, 124], 'lin'], [1128, [118, 74, 164], 'lin'], [1152, [54, 40, 92], 'lin']]);
    var rgb = function (k) { return 'rgb(' + tone.map(function (v) { return Math.round(v * k); }).join(',') + ')'; }, night = seg(T, 1108, 1140), ink = F.mix(INK, PAPER, night), dark = seg(b, A.dark, A.dark + .12);
    var open = seg(b, 0, .7, 'out4'), w = V.x1 - V.x0, h = V.y1 - V.y0;
    c.save(); // 두 칸이 양옆에서 들어와 앞 장면을 덮는다
    c.fillStyle = rgb(1); if (tall) c.fillRect(V.x0, V.y0 - h * (1 - open), w, h / 2); else c.fillRect(V.x0 - w * (1 - open), V.y0, w / 2, h);
    c.fillStyle = rgb(.9); if (tall) c.fillRect(V.x0, V.cy + h * (1 - open), w, h / 2 + 2); else c.fillRect(V.cx + w * (1 - open), V.y0, w / 2 + 2, h);
    var ca = n < 0 ? 0 : Math.max(0, 1 - (b - A.copy[n]) / .5), pa = m < 0 ? 0 : Math.max(0, 1 - (b - A.paste[m]) / .5), slide = (1 - open) * w * .6;
    var W1 = tall ? { x: 76, y: 300, z: 230, al: 'l' } : { x: 455, y: 262, z: 290, al: 'c' }, W2 = tall ? { x: 76, y: 1112, z: 210, al: 'l' } : { x: 1482, y: 262, z: 196, al: 'c' };
    var word = function (s, W, a, dx) { c.save(); c.translate(dx, 0); text(c, s, W.x, W.y, { size: W.z * (1 + a * .06), w: 930, al: W.al, tr: -.055, col: a > .02 ? ink : rgb(night > .4 ? 1.5 : .74), fx: function () { return { sy: 1 + a * .1, sx: 1 + a * .02 }; } }); c.restore(); };
    word('복사', W1, ca, -slide); word('붙여넣기', W2, pa, slide);

    // 파일 (다 옮긴 것은 아래로 빠지고 다음 것이 올라온다)
    var fx = tall ? 760 : 430, fy = tall ? 560 : 720, fz = tall ? 1.55 : 1.75, cur = Math.max(0, m + 1);
    for (var i = Math.min(11, cur + 1); i >= cur - 1; i--) { if (i < 0 || i > 11) continue;
      var gone = i <= m ? seg(b, A.paste[i], A.paste[i] + .3, 'in2') : 0; if (gone >= 1) continue;
      var come = i === 0 ? 1 : i > cur ? 0 : seg(b, A.paste[i - 1], A.paste[i - 1] + .3, 'out3'), k = n === i ? wob(b, A.copy[i], 2.2, 6) * .06 : 0;
      F.file(c, { x: fx - slide - gone * 760, y: fy + (1 - come) * 26, r: gone * -.5 + (i % 2 ? .03 : -.03) * come, s: fz * lerp(.94, 1, come), sx: 1 + k, sy: 1 - k, n: i + 1, col: '#8B5A2B', name: i === 6 ? D.NAME : null }); }
    // 보고서
    var gx = tall ? 540 : 1440, gy = tall ? 1530 : 720, gz = tall ? .86 : .82, vals = D.TEMP.slice(0, m + 1), cell = function (i) { return [gx + (-442 + (i % 4) * 224 + 105) * gz, gy + (-186 + Math.floor(i / 4) * 164 + 76) * gz]; };
    F.page(c, { x: gx + slide, y: gy, s: gz, r: wob(b, A.done, 1.6, 2.5) * .02, body: function () { form(c, vals, m, pa); } });

    // 커서: 두 칸을 오간다. 빨라지면 잔상이 남고, 다 옮기면 쓰러진다
    var home = [fx + 150 * (tall ? .6 : 1), fy + 40], keys = [[0, [home[0] - 260, home[1] + 200]]];
    for (i = 0; i < 12; i++) { keys.push([A.copy[i], [home[0], home[1]], 'io3']); if (A.paste[i] - A.copy[i] > .6) keys.push([A.copy[i] + .3, [home[0], home[1]], 'lin']); var q = cell(i); keys.push([A.paste[i], [q[0] - 14, q[1] - 6], i === 11 ? 'io2' : 'io3']); if (i < 11 && A.copy[i + 1] - A.paste[i] > .6) keys.push([A.paste[i] + .25, [q[0] - 14, q[1] - 6], 'lin']); }
    var where = function (t) { var p = K(t, keys), e = 0; for (var j = 0; j < 12; j++) e += F.arc(t, A.copy[j], A.paste[j]) * (A.paste[j] - A.copy[j] > .6 ? 90 : 46); return [p[0], p[1] - e]; };
    var pos = where(b), v = where(b - .06), sp = Math.hypot(pos[0] - v[0], pos[1] - v[1]), tired = seg(b, 10, 15.5), flop = seg(b, A.flop, A.flop + .7), cz = tall ? 1.9 : 2.1;
    var fallen = E.in2(flop), fxy = [pos[0] + fallen * 40, lerp(pos[1], (tall ? 1800 : 940), E.bounce(flop))];
    var carry = n >= 0 && m < n;
    if (b < 18) for (var g = 3; g > 0; g--) { if (sp < 34) break; var o = where(b - g * .055); F.cur(c, { x: o[0], y: o[1], s: cz, a: .34 - g * .08, line: ME, lw: 4 }); }
    if (carry) at(c, pos[0] + 104, pos[1] + 40, { r: (pos[0] - v[0]) * .0012 }, function () { box(c, -74, -50, 148, 100, 24, PAPER, INK, 9); text(c, String(D.TEMP[n]), 0, 0, { size: 66, w: 900, al: 'c' }); });
    if (!dark) F.cur(c, { x: fxy[0], y: fxy[1], s: cz, r: flop * 1.5 + (pos[0] - v[0]) * .0016, bend: tired * .75, press: Math.max(ca > .72 ? 1 : 0, pa > .72 ? 1 : 0) });
    // 시계
    var kx = tall ? 902 : 960, ky = tall ? 960 : 262, kr = tall ? 118 : 138;
    c.restore();
    if (dark) { F.fill(c, V, INK); }
    var big = seg(b, A.dark + .1, A.dark + 1.2, 'io3'), CX = lerp(kx, tall ? 540 : 1440, big), CY = lerp(ky, tall ? 1330 : 540, big), R = lerp(kr, tall ? 360 : 372, big);
    F.clock(c, { x: CX, y: CY + (1 - open) * -500, r: R * (1 + wob(b, A.done, 1.8, 3) * .06), min: T + seg(b, A.dark, 26.5) * 1.6, line: dark ? PAPER : INK, face: dark ? INK : PAPER, ink: dark ? PAPER : INK });
    if (dark) { var lie = { x: tall ? 330 : 620, y: tall ? 1760 : 930 }; F.cur(c, { x: lie.x + 40, y: lie.y - 10 + Math.sin(b * PI * .5) * 2, s: cz, r: 1.52, bend: .75, sy: 1 + Math.sin(b * PI * .5) * .03 }); }
    F.cap(c, L.two, b, tall ? 80 : 130, tall ? 560 : 470, { size: tall ? 290 : 280, col: PAPER, lh: 1.14, tr: -.055 });
  }, { enter: { dur: .7, clip: function (c, p, V) { c.beginPath(); c.rect(V.x0 - 9, V.y0 - 9, 9999, 9999); } } });

  /* ───────── 말 한마디 ───────── */
  F.scene('ask', function (c, b, V, S) {
    var A = S.at, L = S.lines, tall = V.tall, G = tall ? 1500 : 920, fl = seg(b, A.flood, A.flood + 1, 'io2'), acid = fl > 0;
    var j = F.shake(b, A.drop.filter(function (x, i) { return i % 3 === 2; }), 7), j2 = F.shake(b, [A.land], 26), j3 = F.shake(b, [A.clap], 18);
    var pan = seg(b, 25.8, 27.2, 'io3'), PX = tall ? 0 : pan * 470, PY = tall ? pan * 210 : 0; // 글이 들어올 자리를 낸다
    var cz = tall ? 2 : 2.1, hx = tall ? 190 : 430, hy = G - 100 * cz;
    var key = { x: 0, y: 0 };
    F.fill(c, V, P.sun.bg);
    // 사람의 말풍선 자리는 먼저 재 둔다 (색이 번지기 시작하는 곳이 보내기 단추다)
    var sx = tall ? 250 : 520, sy = tall ? 860 : 560, sz = tall ? 84 : 92, full = F.width(L.one.text, sz, 750, -.035) + sz * 1.5; key.x = (tall ? 540 : sx + 60) + full / 2 - sz * .1; key.y = sy - sz * 1.5;
    F.cam(c, V, { x: V.cx, y: V.cy, jx: j[0] + j2[0] + j3[0] + PX, jy: j[1] + j2[1] + j3[1] + PY }, function () {
      F.floor(c, V, G - 34, P.sun.floor);
      if (acid) { c.save(); c.translate(-PX, -PY); F.flood(c, V, key.x, key.y, seg(b, A.flood, A.flood + .8, 'io2'), PAPER); F.flood(c, V, key.x, key.y, fl, P.acid.bg); c.save(); c.beginPath(); c.arc(key.x, key.y, fl >= 1 ? 9999 : fl * Math.hypot(Math.max(key.x - V.x0, V.x1 - key.x), Math.max(key.y - V.y0, V.y1 - key.y)), 0, PI * 2); c.clip(); F.floor(c, V, G - 34, P.acid.floor); c.restore(); c.restore(); }
      var deep = acid ? P.acid.deep : P.sun.deep, stackX = tall ? 790 : 1420, BX = tall ? 540 : 960, BY = G, bs = tall ? 2.1 : 2.2;

      // 파일 더미와 고리: 하나씩 떠올라 캐릭터 둘레를 돈다
      var ring = function (i) { var t = b - 16, th = -1.2 + i / 12 * PI * 2 + (t * .5 + t * t * .085) * 1.2, k = 1 - seg(b, 20, A.clap, 'in3'), rx = (tall ? 400 : 560) * k, ry = (tall ? 160 : 150) * k; return { x: BX + Math.cos(th) * rx, y: BY - bs * lerp(96, 150, 1 - k) + Math.sin(th) * ry, z: Math.sin(th), s: lerp(.62, 1.02, .5 + .5 * Math.sin(th)) * lerp(.55, 1, k) }; };
      var list = []; for (var i = 0; i < 12; i++) {
        var t = A.drop[i], pl = F.pile(i), p = seg(b, t - .3, t, 'in2'); if (b < t - .3) continue;
        var o = { x: stackX + pl.x, y: lerp(V.y0 - 400, G - 108 + pl.y, p), r: pl.r, s: 1, n: i + 1, col: deep, z: -2 + i * .01, name: i === 6 && b > 15 ? D.NAME : null };
        var up = seg(b, A.lift[11 - i], A.lift[11 - i] + 1, 'io3'); if (up > 0) { var g = ring(i); o.x = lerp(o.x, g.x, up); o.y = lerp(o.y, g.y, up) - Math.sin(up * PI) * 190; o.r = lerp(pl.r, Math.cos(b * 2 + i) * .12, up); o.s = lerp(1, g.s, up); o.z = up > .5 ? g.z : 2; }
        if (b < A.clap) list.push(o);
      }
      list.sort(function (a, z) { return a.z - z.z; });
      var draw = function (o) { if (o.z <= -1 && o.n === 1) F.shadow(c, stackX, G, 230, deep, .4); F.file(c, o); };
      list.filter(function (o) { return o.z < 0; }).forEach(draw);

      // AI
      if (b > A.fall) {
        var y = lerp(V.y0 - 500, BY, seg(b, A.fall, A.land, 'in2')), q = b >= A.land ? wob(b, A.land, 1.6, 2.8) * .3 : -.12, beat = b > 15.5 && b < 20.8 ? Math.sin((b - .1) * PI * 2) * .035 : 0, cl = wob(b, A.clap, 1.8, 3.2) * .12, hopB = F.arc(b, 14.1, 14.6) * 60 + F.arc(b, 21.9, 22.45) * 110;
        var arms = b < 15.6 ? [[-96, 44], [96, 44]] : b < 20.6 ? [[-112 + Math.sin(b * PI * 2) * 12, -64 + Math.cos(b * PI * 2) * 18], [112 + Math.sin(b * PI * 2) * 12, -64 - Math.cos(b * PI * 2) * 18]] : b < 26.2 ? [K(b, [[20.6, [-112, -70]], [A.clap, [-40, -112], 'in3'], [21.5, [-62, -104]]]), K(b, [[20.6, [112, -70]], [A.clap, [40, -112], 'in3'], [21.5, [62, -104]]])] : [K(b, [[26.2, [-62, -104]], [27, [-92, 52], 'io3']]), K(b, [[26.2, [62, -104]], [27, [112, 20], 'io3']])];
        if (b >= A.land - .1) F.shadow(c, BX, BY, bs * 150, deep, .4);
        F.puff(c, BX, BY - 6, b - A.land, { col: PAPER, n: 8, d: 300, r: 40, dur: 1.1 });
        F.bot(c, { x: BX, y: y - hopB, s: bs, sx: 1 + q * .8 + beat - cl, sy: 1 - q - beat + cl, r: Math.sin(b * PI) * (beat ? .03 : 0), blink: F.blink(b, 2), mood: b < A.land + .35 && b >= A.land ? 'shock' : (b > A.clap && b < 25.8) ? 'joy' : 'look', arm: arms, mouth: b > A.clap && b < 25.8 ? 'open' : b > 15.5 && b < 20.8 ? 'big' : 'smile', talk: Math.max(F.talk(L.yes, b), F.talk(L.did, b)),
          look: K(b, [[14, [-.8, -.3]], [15.8, [-.8, 0]], [16.2, [.9, .2], 'out3'], [18, [Math.sin(b * 3), -.3]], [20.4, [0, -1]], [26.8, [0, -.6]], [27.4, [-.9, 0], 'out3']]) });
      }
      list.filter(function (o) { return o.z >= 0; }).forEach(draw);

      // 하나로 합친 파일
      if (b >= A.clap) { var my = BY - bs * 300, m = seg(b, A.clap, A.clap + .7, 'elastic'), low = seg(b, 26.2, 27.2, 'io3'), mx = lerp(BX, BX + (tall ? 290 : 265), low), mY = lerp(my + 8, BY - 116, low) - F.arc(b, 21.9, 22.45) * 110 * (1 - low);
        F.dash(c, BX, my, (b - A.clap) / .9, { n: 14, r0: 130, r: tall ? 420 : 520, col: INK, w: 18 });
        F.merged(c, mx, mY, (tall ? 1.02 : 1.1) * m, .05 * Math.sin(b * PI) * (1 - low) + low * .05, deep); F.mergedAt = [mx, mY]; }

      // 사람
      var joy = b > A.joy[0] - .4 && b < 27, x = K(b, [[.8, V.x0 - 260], [2.2, hx, 'out3']]), hop0 = [.8, 1.27, 1.74].reduce(function (s, t) { return s + F.arc(b, t, t + .47) * 60; }, 0);
      var bend = K(b, [[A.droop - .4, 0], [A.droop + .5, .85, 'io3'], [A.idea - .1, .85], [A.idea + .15, -.15, 'back'], [7, 0]]), jy = 0, r = K(b, [[2.4, .05], [2.8, .55, 'out3'], [4, .55], [4.9, .2], [A.idea, .2], [6.6, 0, 'back']]);
      A.joy.forEach(function (t, i) { jy += F.arc(b, t, t + (i > 1 ? .5 : .75)) * (i > 1 ? 60 : 190); if (i < 2) r += seg(b, t, t + .75, 'io2') * PI * 2; });
      var typing = b > L.one.at && b < L.one.full ? Math.abs(Math.sin((b - L.one.at) / L.one.rate * PI)) * 5 : 0, send = wob(b, L.one.send, 1.8, 4), px = x + pan * (tall ? -80 : 110) - (tall ? 0 : F.K(b, [[16, 0], [17, 150, 'io3'], [21, 150], [22, 0, 'io3']]));
      if (joy) px += Math.sin((b - A.joy[0]) * 1.4) * 40;
      F.shadow(c, px + 64, G, 170, deep, .4);
      F.cur(c, { x: px, y: hy - hop0 - jy - typing, s: cz, r: r % (PI * 2), bend: bend, press: send > .3 ? 1 : 0, sy: 1 + wob(b, A.idea, 1.8, 4) * .12, sx: 1 - wob(b, A.idea, 1.8, 4) * .08 });
      F.dash(c, px + 50, hy - 30, (b - A.idea) / .7, { n: 5, a0: -PI * .92, arc: PI * .84 * 1.25, r0: 80, r: 170, col: INK, w: 14 });
    });
    F.cap(c, L.again, b, tall ? 80 : 110, tall ? 270 : 100, { size: tall ? 168 : 170, va: 'top' });
    say(c, L.one, b, { x: tall ? 540 : sx + 60, y: sy, size: sz, keep: true, off: 0 });
    F.ring(c, key.x, key.y, (b - L.one.send) / .9, 520, INK, 26);
    var ax = (tall ? 540 : 960) + PX, ay = G - (tall ? 2.1 : 2.2) * 128;
    if (tall) { say(c, L.yes, b, { x: 540, y: G - 2.1 * 190, size: 104 }); say(c, L.did, b, { x: 540, y: G - 2.1 * 370, size: 96 }); }
    else { say(c, L.yes, b, { x: ax - 158, y: ay, size: 100, dir: 'r' }); say(c, L.did, b, { x: ax + 158, y: ay + 60, size: 96, dir: 'l', off: 10 }); }
    F.cap(c, L.ten, b, tall ? 80 : 110, tall ? 250 : 96, { size: tall ? 142 : 172, va: 'top', lh: 1.16 });
  }, { enter: { dur: 1.1, clip: function (c, p, V) { var x = V.tall ? 540 : 1440, y = V.tall ? 1330 : 540, a = -PI / 2, q = E.io2(p); c.beginPath(); c.moveTo(x, y); c.arc(x, y, 3000, a + 0, a + PI * 2 * q); c.closePath(); } } });
  /** 합본 파일 — 두꺼운 한 권 */
  F.merged = function (c, x, y, s, r, deep) {
    at(c, x, y, { s: s, r: r }, function () {
      for (var i = 3; i > 0; i--) { c.save(); c.translate(i * 7, i * 7); F.path(c, 'M-86 -116 h122 l50 50 v170 a12 12 0 0 1 -12 12 h-160 a12 12 0 0 1 -12 -12 v-208 a12 12 0 0 1 12 -12 z', i % 2 ? '#D9D0C2' : PAPER, INK, 5); c.restore(); }
      F.path(c, 'M-86 -116 h122 l50 50 v170 a12 12 0 0 1 -12 12 h-160 a12 12 0 0 1 -12 -12 v-208 a12 12 0 0 1 12 -12 z', PAPER, INK, 5); F.path(c, 'M36 -116 v38 a12 12 0 0 0 12 12 h38 z', deep);
      text(c, '합본', -4, 0, { size: 84, w: 930, al: 'c' }); text(c, '1–12호기', -4, 70, { size: 32, w: 800, al: 'c', tr: -.02 });
    });
  };
})();
