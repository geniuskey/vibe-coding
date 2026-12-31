/*
 * 무대 — 장면을 골라 그리는 곳과, 여러 장면에 나오는 큰 소품(보고서, 기계).
 *   F.scene(이름, 그리는 함수(c, b, V, S), { enter: { dur, clip } })   b 는 장면이 시작한 때부터 센 박, S 는 대본(script.js)의 그 장면
 *   F.frame(c, W, H, b)                                              영화의 b 박째 화면을 W×H 화소로 그린다
 */
(function () {
  'use strict';
  var F = window.F, FILM = window.FILM, D = FILM.data, INK = F.INK, PAPER = F.PAPER, HOT = F.HOT, E = F.E, SC = {};
  var at = F.at, box = F.box, dot = F.dot, text = F.text, path = F.path, seg = F.seg, lerp = F.lerp;

  F.scene = function (id, draw, o) { SC[id] = { draw: draw, enter: o && o.enter }; };
  F.ready = function () {
    var t = JSON.stringify(FILM.scenes) + '0123456789abcdefghijklmnopqrstuvwxyz:/%호기합본저장점검모두정상주간온도보고';
    return Promise.all([document.fonts.load('930 40px Pretendard', t), document.fonts.load('750 40px Pretendard', t), document.fonts.load('700 40px "JetBrains Mono"', 'abc0123')]).then(function () { F.fontsReady(); });
  };
  function put(c, i, b, V) { var s = FILM.scenes[i], d = SC[s.id]; if (!d) return; c.save(); d.draw(c, b, V, s); c.restore(); }
  F.frame = function (c, W, H, b) {
    var V = F.view(W, H), list = FILM.scenes, i = 0;
    while (i < list.length - 1 && b >= list[i + 1].start) i++;
    var s = list[i], d = SC[s.id], n = b - s.start, home = function () { c.setTransform(V.k, 0, 0, V.k, -V.x0 * V.k, -V.y0 * V.k); };
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; home(); F.fill(c, V, INK);
    if (d && d.enter && n < d.enter.dur && i) { // 앞 장면의 마지막 모습 위로 새 장면이 들어온다
      put(c, i - 1, list[i - 1].beats + n, V); home();
      c.save(); d.enter.clip(c, n / d.enter.dur, V); c.clip(); put(c, i, n, V); c.restore();
      if (d.enter.over) { home(); d.enter.over(c, n / d.enter.dur, V); }
    } else put(c, i, n, V);
  };

  /* ───────── 보고서 ─────────
   * 가운데가 (x, y), 크기 1000×660. ids 설비 번호, val 온도, grow(i) 막대가 자란 정도, red 80도를 넘으면 빨갛게(0~1),
   * nums 값 적기, ghost 지난주, big 큰 글씨, limit 점검 기준선, dark 불 끄기, gap 7호기 자리 벌리기, lit(i) 불이 들어온 막대
   */
  F.CH = { x: -440, w: 880, base: 224, h: 400 };
  F.barX = function (i, n) { return F.CH.x + F.CH.w / n * (i + .5); };
  F.page = function (c, o) {
    var C = F.CH, ids = o.ids || [], n = o.slots || ids.length, dk = o.dark || 0, ink = F.mix(INK, PAPER, dk), slot = C.w / n;
    at(c, o.x, o.y, { s: o.s, r: o.r, sx: o.sx, sy: o.sy, a: o.a }, function () {
      if (o.drop) { c.save(); c.globalAlpha *= .9; box(c, -500 + 16, -330 + 18, 1000, 660, 30, o.drop); c.restore(); }
      if (dk < 1) { c.save(); c.globalAlpha *= 1 - dk; box(c, -500, -330, 1000, 660, 30, PAPER); text(c, o.title || '주간 온도 보고', -442, -254, { size: 62, col: INK }); c.restore(); }
      if (o.body) return o.body(c);
      var big = o.big || 0;
      ids.forEach(function (id, i) {
        var g = o.grow ? o.grow(i) : 1, v = o.val[id - 1], x = C.x + slot * (i + .5) + (o.shift ? o.shift(i) : 0), w = slot * .64, h = v / 100 * C.h * g, hot = v > D.LIMIT && o.red ? o.red : 0, lit = o.lit ? o.lit(i) : 0;
        if (o.ghost) { var q = D.LAST[id - 1] / 100 * C.h * o.ghost; box(c, x - slot * .47, C.base - q, slot * .94, q, 7, '#EAE2D4'); box(c, x - slot * .47, C.base - q, slot * .94, 7, 3, '#A89B88'); }
        var col = F.mix(F.mix(F.mix('#BDB4A7', HOT, hot), '#4A4139', dk), PAPER, lit);
        if (h > 1) { F.rr(c, x - w / 2, C.base - h, w, h + 8, 8); c.save(); c.clip(); c.fillStyle = col; c.fillRect(x - w / 2, C.base - h, w, h); c.restore(); }
        text(c, String(id), x, C.base + 44, { size: lerp(34, 46, big), w: 850, al: 'c', tr: -.03, col: hot ? F.mix(INK, HOT, hot) : F.mix(ink, F.mix('#8A7F72', PAPER, lit), dk) });
        if (o.nums && h > 60) text(c, String(Math.round(v * Math.min(1, g))), x, C.base - h + 30 + big * 4, { size: Math.min(lerp(29, 40, big), w * .74) * F.clamp(o.nums, 0, 1.2), w: 900, al: 'c', tr: -.05, col: hot > .5 ? PAPER : ink });
      });
      if (o.limit) { var y = C.base - D.LIMIT / 100 * C.h; c.save(); c.setLineDash([14, 11]); F.line(c, [[C.x, y], [C.x + (C.w + 12) * o.limit, y]], ink, 4); c.restore(); if (o.limit > .95) { box(c, C.x + C.w - 62, y - 56, 88, 42, 9, INK); text(c, '80℃', C.x + C.w - 18, y - 35, { size: 27, w: 800, al: 'c', col: PAPER, tr: -.02 }); } }
      if (o.ghost && o.legend !== 0) { c.save(); c.globalAlpha *= F.clamp(o.ghost); box(c, 214, -270, 44, 26, 5, '#EAE2D4'); box(c, 214, -270, 44, 7, 3, '#A89B88'); text(c, '지난주', 272, -256, { size: 34, w: 800, col: '#6B6156', tr: -.03 }); c.restore(); }
      if (o.after) o.after(c);
    });
  };
  /** 보고서에 찍는 도장. p 는 찍힌 뒤 흐른 박 */
  F.stamp = function (c, x, y, p, str, col, r) {
    if (p < -.28) return; var s = p < 0 ? lerp(1, 2.6, E.in2(-p / .28)) : 1 + F.wob(p, 0, 2, 5) * .05, w = F.width(str, 58, 930) + 56;
    at(c, x, y, { r: r === undefined ? -.1 : r, s: s, a: p < 0 ? 1 + p / .28 * .7 : 1 }, function () { box(c, -w / 2, -48, w, 96, 16, PAPER, col, 9); text(c, str, 0, 0, { size: 58, w: 930, al: 'c', col: col }); });
  };

  /* ───────── 기계 — 말한 그대로 생겼다 ─────────
   * 바닥 가운데가 (x, y). part [몸통, 깔때기, 배출구] 마다 0 없음 · 1 낱말 덩어리 · 2 부품
   * run 돌아가는 동안의 시각(없으면 멈춤), lamp 불 색, screen 화면 글, bar 읽은 정도 0~1, count [n, 12], cp 계수기가 붙은 정도, sq 부품별 눌림
   */
  F.M = { funnel: [-150, -640], chute: [690, -215], body: [0, -235] };
  F.machine = function (c, o) {
    var part = o.part || [2, 2, 2], sq = o.sq || [0, 0, 0], deep = o.deep || '#0B78CC', run = o.run, jig = run === undefined ? 0 : Math.sin(run * F.E.lin(1) * Math.PI * 4) * 5, of = o.off || [[0, 0, 0], [0, 0, 0], [0, 0, 0]], os = function (k) { return of[k][3] === undefined ? 1 : of[k][3]; };
    at(c, o.x, o.y, { s: o.s || 1, r: o.r, sx: o.sx, sy: o.sy, a: o.a }, function () {
      c.translate(0, -Math.abs(jig) * .5);
      if (o.behind) o.behind(c);
      // 깔때기
      if (part[1]) at(c, -150 + of[1][0], -430 + of[1][1], { s: os(1), r: of[1][2] + jig * .002, sx: 1 + sq[1] * .5, sy: 1 - sq[1] }, function () {
        if (part[1] < 2) { box(c, -215, -112, 430, 112, 26, INK); text(c, '파일을 넣으면', 0, -56, { size: 62, w: 850, al: 'c', col: PAPER }); return; }
        path(c, 'M-240 -210 h480 a14 14 0 0 1 12 20 l-120 176 a30 30 0 0 1 -26 14 h-212 a30 30 0 0 1 -26 -14 l-120 -176 a14 14 0 0 1 12 -20 z', PAPER, INK, 13);
        path(c, 'M-240 -210 h480 a14 14 0 0 1 12 20 l-120 176 a30 30 0 0 1 -26 14 h-212 a30 30 0 0 1 -26 -14 l-120 -176 a14 14 0 0 1 12 -20 z', PAPER);
        text(c, '파일을 넣으면', 0, -138, { size: 52, w: 850, al: 'c' });
        path(c, 'M0 -92 v44 m-19 -19 l19 19 l19 -19', null, INK, 9);
      });
      // 배출구
      if (part[2]) at(c, 320 + of[2][0], -215 + of[2][1], { s: os(2), r: of[2][2], sx: 1 - sq[2], sy: 1 + sq[2] * .6 }, function () {
        if (part[2] < 2) { box(c, 0, -58, 440, 116, 26, INK); text(c, '보고서가 나오는', 220, 0, { size: 60, w: 850, al: 'c', col: PAPER }); return; }
        box(c, -20, -62, 400, 124, 22, PAPER, INK, 13); box(c, 356, -76, 34, 152, 14, INK); text(c, '보고서가 나오는', 168, 0, { size: 47, w: 850, al: 'c' });
      });
      // 몸통
      if (part[0]) at(c, of[0][0], of[0][1], { s: os(0), r: of[0][2], sx: 1 + sq[0] * .5, sy: 1 - sq[0] }, function () {
        if (part[0] < 2) { box(c, -330, -430, 660, 430, 60, INK); text(c, '기계', 0, -215, { size: 230, al: 'c', col: PAPER }); return; }
        box(c, -250, -60, 90, 62, 22, INK); box(c, 160, -60, 90, 62, 22, INK); box(c, -330, -430, 660, 395, 60, INK);
        text(c, '기계', -196, -104, { size: 84, al: 'c', col: PAPER });
        // 톱니바퀴가 보이는 창
        dot(c, -196, -276, 94, PAPER); at(c, -196, -276, { r: (o.gear || 0) }, function () { F.star(c, 0, 0, 74, 9, .74, 0, deep, deep, 10); dot(c, 0, 0, 24, PAPER); });
        // 화면
        box(c, -66, -374, 338, 206, 26, PAPER);
        if (o.screen) text(c, o.screen, 103, o.bar === undefined ? -271 : -300, { size: o.ss || 66, w: 900, al: 'c', col: o.sc || INK });
        if (o.bar !== undefined) { box(c, -30, -236, 266, 34, 17, '#E4DCCF'); if (o.bar > 0) box(c, -30, -236, Math.max(34, 266 * o.bar), 34, 17, deep); }
        for (var i = 0; i < 3; i++) box(c, 60 + i * 74, -120, 48, 16, 8, '#4A4139');
      });
      // 신호등과 계수기
      var cp = o.cp || 0, lp = part[0] === 2 ? 1 : 0;
      if (cp > 0) at(c, 205 + (o.cx || 0), -430 + (1 - cp) * -900 + (o.cy || 0), { r: o.cr || 0 }, function () { box(c, -118, -146, 246, 152, 20, PAPER, INK, 13); box(c, -118, -146, 246, 152, 20, PAPER); dot(c, -96, -124, 8, INK); dot(c, 106, -124, 8, INK); var q = o.count || [0, 12]; text(c, q[0] + '/' + q[1], 5, -66, { size: 84, w: 900, al: 'c', tr: -.04, col: o.cc || INK }); });
      if (lp && o.lamp !== false) at(c, cp > 0 ? 270 + (o.cx || 0) : 215, cp > 0 ? -578 + (1 - cp) * -900 + (o.cy || 0) : -430, { r: o.cr || 0 }, function () { path(c, 'M-34 0 v-22 a34 34 0 0 1 68 0 v22 z', o.lamp || '#8A7F72', INK, 12); path(c, 'M-34 0 v-22 a34 34 0 0 1 68 0 v22 z', o.lamp || '#8A7F72'); if (o.glow) F.dash(c, 0, -26, .45, { n: 7, r0: 62, r: 62 + 44 * o.glow, a0: -Math.PI, arc: Math.PI * 7 / 6, col: o.lamp, w: 14 }); });
      if (o.note) F.memo(c, 152, -104, .335 * o.note, .03);
      if (o.front) o.front(c);
    });
  };
  /** 보내기 단추. (x, y) 가운데 */
  F.button = function (c, o) { at(c, o.x, o.y, { s: o.s || 1, a: o.a }, function () { var p = o.press || 0; box(c, -340, -66 + 22, 680, 132, 66, o.deep || '#000'); at(c, 0, p * 20, {}, function () { box(c, -340, -66, 680, 132, 66, o.col || INK); text(c, o.label || '팀장님께 보내기', -34, 0, { size: 62, w: 850, al: 'c', col: PAPER }); path(c, 'M232 0 h52 m-22 -22 l22 22 l-22 22', null, PAPER, 11); }); }); };
  /** 사람이 적은 메모. rows 를 주지 않으면 다 적힌 모습 */
  F.memo = function (c, x, y, s, r, rows) {
    var all = window.FILM.scene('hello').lines.note.rows; rows = rows || all;
    at(c, x, y, { s: s, r: r }, function () { box(c, -390 + 12, -190 + 14, 780, 380, 26, 'rgba(23,19,15,.22)'); box(c, -390, -190, 780, 380, 26, F.ME); box(c, -60, -214, 120, 46, 8, 'rgba(255,253,248,.72)'); rows.forEach(function (t, i) { if (t === null) return; dot(c, -330, -98 + i * 104, 11, INK); text(c, t, -296, -98 + i * 104, { size: 66, w: 850 }); }); });
  };
  /** 세워 둔 파일 더미에서 i 번째 자리 */
  F.pile = function (i) { return { x: (F.rnd(i * 3 + 5) - .5) * 26, y: -i * 21, r: (F.rnd(i * 5 + 2) - .5) * .13 }; };
  /** 종이비행기. 코가 오른쪽을 본다 */
  F.plane = function (c, x, y, s, r) { at(c, x, y, { s: s, r: r }, function () { F.poly(c, [[100, 0], [-84, -62], [-44, 4]], PAPER, INK, 12); F.poly(c, [[100, 0], [-44, 4], [-66, 58]], '#D9D0C2', INK, 12); F.poly(c, [[100, 0], [-84, -62], [-44, 4]], PAPER); F.poly(c, [[100, 0], [-44, 4], [-66, 58]], '#D9D0C2'); }); };
  /** 보고서가 접혀 비행기로 날아간다. p 는 접기 시작한 뒤 흐른 박 */
  F.flyPage = function (c, V, p, pg, draw) {
    if (p < .45) return draw(1 - E.in2(Math.max(0, p) / .45));
    var q = Math.min(1, (p - .45) / 1.5), dir = V.tall ? -1 : 1, pos = function (u) { var a = u * Math.PI * 2; return [pg.x + dir * (u * u * 900) - Math.sin(a) * 150 * (1 - u * .4), pg.y - u * 260 - E.in3(u) * 700 + (1 - Math.cos(a)) * 80]; };
    if (q >= 1) return; for (var i = 1; i < 12; i++) { var u = q - i * .03; if (u > 0) { var t = pos(u); dot(c, t[0], t[1], 6 * (1 - i / 12) + 2, INK); } }
    var P0 = pos(q), P1 = pos(Math.min(1, q + .02)); F.plane(c, P0[0], P0[1], lerp(1.5, .8, q), Math.atan2(P1[1] - P0[1], P1[0] - P0[0]));
  };
  F.note = function (c, x, y, b, seed) { // 휘파람 음표
    var t = b % 2.4 / 2.4; at(c, x + Math.sin(t * 6 + seed) * 16 + t * 40, y - t * 110, { s: .7 + t * .3, a: 1 - E.in2(t), r: Math.sin(t * 5) * .2 }, function () { F.oval(c, 0, 0, 15, 12, INK); F.line(c, [[13, -2], [13, -46], [30, -36]], INK, 6); });
  };
})();
