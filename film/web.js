/* 영화 밖 — 웹에서만 보는 두 화면. 시작하기 전의 잠든 얼굴과, 보는 사람이 말을 보낸 뒤 불이 켜진 방 */
(function () {
  'use strict';
  var F = window.F, FILM = window.FILM, P = F.pal, INK = F.INK, PAPER = F.PAPER, E = F.E, PI = Math.PI;
  var seg = F.seg, K = F.K, wob = F.wob, lerp = F.lerp, at = F.at, box = F.box, dot = F.dot, text = F.text;
  F.START = 3.9; // 말풍선을 누르는 것이 곧 '보내기'다. 영화는 이 박에서 이어진다

  function home(c, W, H) { var V = F.view(W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.setTransform(V.k, 0, 0, V.k, -V.x0 * V.k, -V.y0 * V.k); return V; }

  /** 시작 화면. t 는 흐른 박, o.near 0~1 말풍선 위에 손이 올라온 정도, o.look 실눈이 보는 쪽. 말풍선의 자리를 돌려준다 */
  F.poster = function (c, W, H, t, o) {
    var V = home(c, W, H), S = FILM.scene('open'), G = V.tall ? 1590 : 940, s = V.tall ? 3 : 2.5, cx = V.cx, br = Math.sin(t * PI * .5) * .012, near = o.near || 0, ty = G - s * 214, r;
    F.fill(c, V, INK);
    F.bot(c, { x: cx, y: G, s: s, sx: 1 - br, sy: 1 + br, mood: 'shut', mouth: near > .5 ? 'smile' : 'none', front: near < .05 ? null : function (c) { // 한쪽 눈만 슬쩍 뜬다
      box(c, 0, -56, 52, 54, 0, INK); c.save(); c.translate(25, -24); c.scale(1, E.out2(near) * .62); dot(c, 0, 0, 22, PAPER); dot(c, o.look[0] * 9, o.look[1] * 7, 11, INK); c.restore();
      box(c, 0, -56, 52, 26 - near * 6, 0, INK); F.line(c, [[4, -31 - near * 4], [46, -31 - near * 4]], PAPER, 7);
    } });
    for (var z = 0; z < 3; z++) { var u = (t * .16 + z / 3) % 1; text(c, 'z', cx + s * 66 + u * 90 + Math.sin(u * 7) * 12, G - s * 150 - u * 190, { size: 46 + u * 54, w: 900, al: 'c', col: F.mix(INK, PAPER, Math.sin(u * PI) * .85 * (1 - near)) }); }
    if (o.quiet) return { x: 0, y: 0, w: 0, h: 0 }; // 발표를 따라가는 화면에서는 말을 거는 사람이 따로 있다
    at(c, cx, ty, { s: 1 + Math.sin(t * PI) * .008 + near * .045 }, function () { r = F.say(c, S.lines.ask, F.START, { x: 0, y: 0, size: V.tall ? 88 : 78, keep: true }); });
    return { x: (cx + r.bx - V.x0) * V.k, y: (ty + r.by - V.y0) * V.k, w: r.bw * V.k, h: r.bh * V.k };
  };

  /** 보낸 뒤. b 는 보낸 때부터 센 박. 놀란 눈 → 줄을 당겨 불을 켜고 → 옆으로 비켜서서 답을 가리킨다 */
  F.LIGHT = 1.2; F.HAND = 304; // 세로 화면에서 친구가 든 손끝의 높이(바닥에서). 답장 카드가 이 위에 놓인다
  F.lit = function (c, W, H, b) {
    var V = home(c, W, H), tall = V.tall, L = F.LIGHT, on = b >= L, G = tall ? V.y1 + (F.web && F.web.crowded ? 640 : 70) : 960, t = b - L, sun = P.sun;
    if (on) { F.fill(c, V, F.mix(PAPER, sun.bg, seg(t, 0, .6))); F.floor(c, V, tall ? V.y1 - 210 : G - 40, F.mix(PAPER, sun.floor, seg(t, 0, .6))); } else F.fill(c, V, INK);
    // 어둠 속에서 눈이 있던 자리에서 시작해 왼쪽(세로 화면은 아래 가운데)으로 뛰어 비켜선다
    var face = F.askFace(V), y0 = face.from, s0 = face.s, go = seg(t, .7, 1.7, 'io3'), x = lerp(V.cx, tall ? 300 : V.x0 + (V.x1 - V.x0) * .205, go), y = lerp(y0, G, go) - F.arc(t, .7, 1.7) * (tall ? 160 : 230), s = lerp(s0, tall ? 2 : 2.7, go);
    var rx = V.cx + s0 * 84, hy = y0 - s0 * 190, ry = K(b, [[.25, V.y0 - 80], [.8, hy, 'out3'], [L - .15, hy], [L, hy + 50, 'out3'], [L + .3, hy, 'back'], [L + .7, hy], [L + 1.3, V.y0 - 120, 'in2']]);
    if (b > .25 && b < L + 1.4) { F.line(c, [[rx, V.y0 - 60], [rx, ry - 20]], on ? INK : PAPER, 6); dot(c, rx, ry, 20, null, on ? INK : PAPER, 9); }
    if (on) F.shadow(c, x, G + 4, s * 150 * (.5 + go * .5), sun.deep, .35);
    var hold = b > .8 && t < .55, joy = t > .2 && t < 3.4, land = wob(t, [1.7], 1.9, 3) * .12 + wob(b, [0, L], 2, 3.4) * .1, idle = Math.sin(b * PI * .5) * .012, up = joy ? Math.abs(Math.sin((t - 1.7) * PI)) * (t > 1.7 ? 26 : 0) : 0;
    var point = seg(t, 3.4, 4, 'back'), card = tall ? [.35, -.94] : [.95, -.25];
    F.bot(c, { x: x, y: y - up, s: s, sx: 1 + land - idle, sy: 1 - land + idle, mood: b < .7 ? 'shock' : joy ? 'joy' : 'look', blink: !joy && b > .7 ? F.blink(b, 2) : 0, mouth: joy ? 'big' : 'smile', legs: on,
      look: b < L ? K(b, [[.5, [0, -.6]], [.8, [.7, -.8], 'out3']]) : (t % 14 > 12.6 ? [0, 0] : card),
      arm: !on ? null : hold ? [[-92, 52], [(rx - x) / s, (ry - y) / s + 96 + 12]] : joy ? [[-88, -84 + Math.sin(t * PI * 2) * 12], [88, -84 - Math.sin(t * PI * 2) * 12]] : [[-92, 52], tall ? [lerp(92, 96, point), lerp(52, -96 + Math.sin(b * PI) * 6, point)] : [lerp(92, 124 + Math.sin(b * PI) * 5, point), lerp(52, -30, point)]] });
    if (on) F.confetti(c, V, t * .62, { x: V.cx, y: y0 - s0 * 200, n: 110, fan: 2.7, spread: .35 });
  };
})();
