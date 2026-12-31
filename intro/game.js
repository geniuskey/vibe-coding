/*
 * 마지막 장의 게임 — 부탁 한 줄이 게임 규칙 하나를 바꾼다.
 * 단추를 누르면 부탁이 타자로 찍히고, 잠시 뒤 규칙이 그 자리에서 바뀐다. 장이 화면에 보일 때만 돈다.
 */
(function () {
  'use strict';
  var root = document.getElementById('game');
  var canvas = root.querySelector('canvas');
  var log = root.querySelector('.game-log');
  var buttons = Array.prototype.slice.call(root.querySelectorAll('[data-mod]'));
  var ctx = canvas.getContext('2d');
  var still = Slides.still; // 움직임을 끈 사람에게만 멈춘 채로
  var ME = '#B3A2FF', AI = '#4ADEC4', BAD = '#FF93A3', WARN = '#FFD37C', INK = '#F4F5F7';
  var W = 720, H = 400;
  var mods = { bugs: false, spread: false, rainbow: false, slow: false, boom: false };
  var ship = { x: W / 2, tx: W / 2 }, shots = [], foes = [], sparks = [], pops = [], stars = [], boss = null;
  var score = 0, edits = 0, fireAt = 0, spawnAt = 0, shake = 0, t = 0, steered = -1e9, busy = false, raf = 0, last = 0;
  var INVADER = ['00100100', '00011000', '00111100', '01011010', '11111111', '10111101', '10100101', '00011000'];
  var BUG = ['01000010', '00100100', '00111100', '11011011', '00111100', '11111111', '00111100', '01000010'];
  var WORDS = ['NaN', 'null', '404', 'TODO', 'typo'];
  for (var i = 0; i < 60; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random() * 1.6 + 0.4 });

  function size() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w) return;
    var k = Math.min(2, (window.devicePixelRatio || 1) * 1.5);
    canvas.width = w * k; canvas.height = h * k;
    [ship].concat(stars, foes, shots).forEach(function (o) { o.x *= w / W; if ('y' in o) o.y *= h / H; });
    ship.tx *= w / W; W = w; H = h;
    ctx.setTransform(k, 0, 0, k, 0, 0);
  }
  function tint(h, base) { return mods.rainbow ? 'hsl(' + ((h + t * 120) % 360) + ' 90% 68%)' : base; }
  function sprite(map, x, y, px, wiggle) {
    map.forEach(function (row, r) {
      for (var c = 0; c < 8; c++) if (row[c] === '1') ctx.fillRect(x - 4 * px + c * px + (wiggle && r > 5 ? (c < 4 ? -px : px) : 0), y - 4 * px + r * px, px + 0.3, px + 0.3);
    });
  }
  function burst(x, y, n, color) {
    for (var i = 0; i < (mods.boom ? n * 4 : n); i++) {
      var a = Math.random() * 6.3, v = 40 + Math.random() * (mods.boom ? 280 : 130);
      sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.4 + Math.random() * 0.5, c: color });
    }
    if (mods.boom) shake = Math.min(shake + 5, 11);
  }
  function step(dt) {
    dt *= mods.slow ? 0.35 : 1; t += dt;
    if (performance.now() - steered > 2500) { // 가만히 두면 AI가 조종한다
      var pool = boss ? [boss] : foes, aim = null;
      pool.forEach(function (e) { if (!aim || Math.abs(e.x - ship.x) - e.y * 0.3 < Math.abs(aim.x - ship.x) - aim.y * 0.3) aim = e; });
      ship.tx = aim ? aim.x : W / 2 + Math.sin(t) * W / 4;
    }
    ship.x += (ship.tx - ship.x) * Math.min(1, dt * 7);
    if ((fireAt -= dt) <= 0) { fireAt = 0.2; (mods.spread ? [-0.24, 0, 0.24] : [0]).forEach(function (a) { shots.push({ x: ship.x, y: H - 44, vx: Math.sin(a) * 420, vy: -Math.cos(a) * 420 }); }); }
    if ((spawnAt -= dt) <= 0 && !boss) { spawnAt = 0.55 + Math.random() * 0.5; foes.push({ x: 30 + Math.random() * (W - 60), y: -16, v: 28 + Math.random() * 22, p: Math.random() * 6, w: WORDS[Math.random() * 5 | 0] }); }
    stars.forEach(function (s) { s.y += s.s * 26 * dt; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } });
    shots.forEach(function (b) { b.x += b.vx * dt; b.y += b.vy * dt; });
    foes.forEach(function (e) { e.y += e.v * dt; e.x += Math.sin(t * 2 + e.p) * 30 * dt; });
    if (boss) { boss.y += (104 - boss.y) * Math.min(1, dt * 2); boss.x = W / 2 + Math.sin(t * 1.1) * (W / 2 - 90); boss.hit -= dt; }
    shots.forEach(function (b) {
      if (boss && Math.abs(b.x - boss.x) < 50 && Math.abs(b.y - boss.y) < 34) {
        b.dead = true; boss.hit = 0.08; burst(b.x, b.y, 2, BAD);
        if (--boss.hp <= 0) { burst(boss.x, boss.y, 90, WARN); score += 500; pops.push({ x: boss.x, y: boss.y, s: '+500', life: 1 }); boss = null; mark('boss', false); say('보스를 잡았습니다'); }
        return;
      }
      foes.forEach(function (e) {
        if (b.dead || e.dead || Math.abs(b.x - e.x) > 15 || Math.abs(b.y - e.y) > 13) return;
        b.dead = e.dead = true; score += 10; burst(e.x, e.y, 12, tint(e.x, mods.bugs ? BAD : ME)); pops.push({ x: e.x, y: e.y, s: mods.bugs ? 'fixed' : '+10', life: 1 });
      });
    });
    shots = shots.filter(function (b) { return !b.dead && b.y > -10; });
    foes = foes.filter(function (e) { return !e.dead && e.y < H + 20; });
    sparks = sparks.filter(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; return (p.life -= dt) > 0; });
    pops = pops.filter(function (p) { p.y -= 28 * dt; return (p.life -= dt) > 0; });
    shake = Math.max(0, shake - dt * 30);
  }
  function draw() {
    ctx.save();
    ctx.fillStyle = mods.rainbow ? 'rgba(12,13,17,.3)' : '#0C0D11';
    ctx.fillRect(0, 0, W, H);
    if (shake) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    ctx.fillStyle = 'rgba(200,205,220,.45)';
    stars.forEach(function (s) { ctx.fillRect(s.x, s.y, s.s, s.s); });
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    foes.forEach(function (e, i) {
      ctx.fillStyle = tint(i * 40, mods.bugs ? BAD : ME);
      sprite(mods.bugs ? BUG : INVADER, e.x, e.y, 2.8, (t * 3 | 0) % 2);
      if (mods.bugs) { ctx.font = '600 12px JetBrains Mono, monospace'; ctx.fillText(e.w, e.x, e.y + 21); }
    });
    if (boss) {
      ctx.fillStyle = boss.hit > 0 ? '#fff' : tint(0, BAD); sprite(INVADER, boss.x, boss.y, 8);
      ctx.fillStyle = WARN; ctx.font = '700 14px JetBrains Mono, monospace'; ctx.fillText('오래된_코드.js', boss.x, boss.y - 46);
      ctx.fillStyle = '#2A2E38'; ctx.fillRect(boss.x - 60, boss.y + 40, 120, 5); ctx.fillStyle = BAD; ctx.fillRect(boss.x - 60, boss.y + 40, 2 * boss.hp, 5);
    }
    shots.forEach(function (b) { ctx.fillStyle = tint(b.x, AI); ctx.fillRect(b.x - 1.5, b.y - 6, 3, 11); });
    sparks.forEach(function (p) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = mods.rainbow ? tint(p.x, p.c) : p.c; ctx.fillRect(p.x, p.y, 2.6, 2.6); });
    ctx.globalAlpha = 1;
    ctx.fillStyle = tint(180, INK); ctx.beginPath(); ctx.moveTo(ship.x, H - 48); ctx.lineTo(ship.x + 13, H - 22); ctx.lineTo(ship.x, H - 28); ctx.lineTo(ship.x - 13, H - 22); ctx.fill();
    ctx.font = '700 14px Pretendard, sans-serif';
    pops.forEach(function (p) { ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = INK; ctx.fillText(p.s, p.x, p.y); });
    ctx.restore();
    ctx.textBaseline = 'top'; ctx.font = '600 16px JetBrains Mono, Pretendard, monospace';
    ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.fillText(String(score).padStart(5, '0'), 16, 14);
    ctx.textAlign = 'right'; ctx.fillStyle = AI; ctx.fillText('부탁 ' + edits + '번 · 내가 쓴 코드 0줄', W - 16, 14);
  }
  function frame(now) { step(Math.min(0.05, (now - last) / 1000)); last = now; draw(); raf = requestAnimationFrame(frame); }
  function start() { if (raf) return; size(); last = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { cancelAnimationFrame(raf); raf = 0; }

  function say(text, mine) {
    var p = document.createElement('p');
    p.className = mine ? 'u' : 'a'; p.textContent = text; log.appendChild(p);
    while (log.children.length > 2) log.removeChild(log.firstChild);
    return p;
  }
  function mark(mod, on) { buttons.forEach(function (b) { if (b.dataset.mod === mod) b.setAttribute('aria-pressed', String(on)); }); }
  var DONE = { bugs: '적 그림을 벌레로 바꿨습니다', spread: '총알이 세 갈래로 나갑니다', rainbow: '무지개색과 잔상을 넣었습니다', slow: '시간을 세 배 느리게 했습니다', boom: '폭발을 네 배로 키웠습니다', boss: '보스를 불렀습니다' };
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      if (busy) return;
      busy = true;
      var text = b.textContent.trim(), line = say('', true), n = 0;
      var typing = setInterval(function () {
        line.textContent = text.slice(0, ++n);
        if (n < text.length) return;
        clearInterval(typing);
        setTimeout(function () {
          var mod = b.dataset.mod; edits++; busy = false; start();
          if (mod === 'undo') { Object.keys(mods).forEach(function (k) { mods[k] = false; mark(k, false); }); boss = null; mark('boss', false); say('처음 상태로 되돌렸습니다'); }
          else if (mod === 'boss') { if (!boss) boss = { x: W / 2, y: -50, hp: 60, hit: 0 }; foes = []; mark('boss', true); say(DONE.boss); }
          else { mods[mod] = !mods[mod]; mark(mod, mods[mod]); say(mods[mod] ? DONE[mod] : '방금 것을 껐습니다'); }
        }, still ? 0 : 420);
      }, still ? 0 : 26);
    });
  });
  function steer(e) { var r = canvas.getBoundingClientRect(); ship.tx = Math.max(14, Math.min(W - 14, (e.clientX - r.left) / r.width * W)); steered = performance.now(); }
  canvas.addEventListener('pointermove', steer);
  canvas.addEventListener('pointerdown', function (e) { steer(e); start(); });

  for (i = 0; i < 6; i++) foes.push({ x: W * (i + 1) / 7, y: 90 + (i % 2) * 50, v: 26, p: i, w: WORDS[i % 5] });
  addEventListener('resize', function () { size(); if (!raf) draw(); });
  document.fonts.ready.then(function () { size(); draw(); });
  Slides.enter('game', function () { size(); still ? draw() : start(); }, stop);
})();
