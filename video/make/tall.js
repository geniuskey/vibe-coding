/* 쇼츠(세로 9:16)용. 덱의 읽기 화면(?view=read)에서 장 하나만 남기고, 안전한 자리에 맞춰 키우고 줄이며, 큰 자막을 얹는다.
 * clock.js 다음에 실행된다. 화면은 480×853. 위 8% 와 아래 20% 는 유튜브 단추와 제목이 덮으므로 비워 둔다. */
(() => {
  const V = window.__V, TOP = 74, CAP = 612;
  const CSS = `
    html, body { overflow: hidden !important; } body { padding: 0 !important; } aside.notes, .foot, .hint, .meta, .when, .qa-dock { display: none !important; }
    html[data-view="read"] .reveal .slides section { display: none !important; position: absolute; left: 0; top: 0; width: 480px; max-width: none; margin: 0; padding: 0 22px !important; border: 0 !important; transform-origin: 0 0; clip-path: none !important; box-shadow: none !important; background: none !important; }
    html[data-view="read"] .reveal .slides section.solo { display: block !important; }
    .solo :is(h1, h2) { font-size: 35px !important; line-height: 1.24 !important; letter-spacing: -.045em; word-break: keep-all; } .solo.shout h2 { font-size: 46px !important; } .solo.cover .sub { display: none; }
    .solo .stage { margin-top: 20px !important; } .solo.in :is(h1, h2) { animation: tallin .34s cubic-bezier(.2, .9, .25, 1) backwards; } .solo.in .stage > *, .solo.in > :not(h1, h2, .stage) { animation: tallin .4s .09s cubic-bezier(.2, .9, .25, 1) backwards; }
    @keyframes tallin { from { opacity: 0; translate: 0 26px; } }
    #cap { position: fixed; left: 24px; right: 24px; top: ${CAP}px; height: 84px; display: grid; place-items: center; z-index: 9000; pointer-events: none; }
    #cap b { max-width: 432px; padding: 7px 15px 9px; border-radius: 13px; font: 800 25px/1.34 Pretendard, sans-serif; letter-spacing: -.035em; text-align: center; word-break: keep-all; text-wrap: balance; background: #FFFDF8; color: #17130F; animation: pop .16s cubic-bezier(.2, 1.4, .4, 1); }
    #cap b.says { background: var(--c); } .flooded #cap b { background: #17130F; color: #FFFDF8; } .flooded #cap b.says { background: #FFFDF8; color: #17130F; }
    .solo.ask .judge { display: none !important; } #cap .face { position: absolute; left: 2px; top: -72px; width: 86px; height: 86px; --body: var(--c); } #cap .face .b-mouth { stroke: #17130F; } #cap .face svg { width: 100%; height: 100%; overflow: visible; }
    html[data-view="read"] .solo { --t-body: 19px; --t-sub: 17px; --t-lead: 20px; --t-note: 16px; --t-code: 15.5px; } .solo :is(.say, .res, .turn, .opt) { font-size: 19px !important; line-height: 1.5 !important; } .solo.ask .opt { padding-top: 13px; padding-bottom: 13px; }
    @keyframes pop { from { scale: .9; opacity: .3; } }`;
  /* 대본의 set·js 에서 쓴다: off('고를 것') 은 치우고, on('고를 것') 은 꺼내면서 밀어 올린다 */
  window.off = (q) => sec.querySelectorAll(q).forEach((e) => e.style.setProperty('display', 'none', 'important'));
  window.on = (q) => sec.querySelectorAll(q).forEach((e) => { e.style.removeProperty('display'); e.style.animation = 'tallin .36s cubic-bezier(.2, .9, .25, 1) backwards'; });
  let ROOM = 522, sec, cap, k = 1, y = TOP, snap = true;
  const head = (t) => t.replace(/\\n/g, '<br>').replace(/\*(.+?)\*/g, '<em>$1</em>');

  V.tall = ({ n, prep, caps, first }) => {
    const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
    const all = [...document.querySelectorAll('.reveal .slides > section')]; sec = all[n]; sec.classList.add('solo'); if (!first) sec.classList.add('in');
    const flood = sec.matches('.cover, .flood'), c = getComputedStyle(sec).getPropertyValue('--c'); document.documentElement.classList.toggle('flooded', flood);
    if (flood) document.body.style.cssText += `;background:${c}!important`, document.documentElement.style.background = c;
    for (const [verb, arg] of prep) try { if (verb === 'title') sec.querySelector('h1, h2').innerHTML = head(arg); else new Function('root', arg)(sec); } catch (e) { V.log.push('준비: ' + e.message); }
    if (sec.matches('.ask')) ROOM = 474;   // 답하는 얼굴이 자막 위에 설 자리
    scrollTo(0, 0); cap = document.createElement('div'); cap.id = 'cap'; cap.style.setProperty('--c', c); document.body.append(cap); V.root = () => sec;
    const face = sec.matches('.ask') && sec.querySelector('.judge svg');
    for (const [a, z, text, who] of caps) {
      setTimeout(() => { cap.innerHTML = ''; const b = document.createElement('b'); b.textContent = text; cap.append(b); if (who) { b.className = 'says'; if (face) { const f = document.createElement('div'); f.className = 'face'; f.classList.add('toy'); f.append(face.cloneNode(true)); f.querySelector('.bot')?.setAttribute('data-mood', 'look'); cap.prepend(f); } } }, a * 1000);
      setTimeout(() => { if (cap.textContent === text) cap.innerHTML = ''; }, z * 1000);
    }
    snap = true; frame();
  };
  /** 장의 높이가 바뀌면(정답이 열리면) 부드럽게 다시 맞춘다 */
  function frame() {
    const h = sec.offsetHeight, K = Math.max(.6, Math.min(1, ROOM / h)), Y = TOP + Math.max(0, ROOM - h * K) * .42, e = snap ? 1 : .2;
    if (h * K > ROOM + 30 && !V.tooTall) { V.tooTall = true; V.log.push(`장이 너무 깁니다: 높이 ${h}`); }
    const moving = Math.abs(K - k) > .0005 || Math.abs(Y - y) > .2; k += (K - k) * e; y += (Y - y) * e; snap = false;
    sec.style.transform = `translate(${(480 - 480 * k) / 2}px, ${y}px) scale(${k})`; return moving;
  }
  const tick = V.tick; V.tick = (ms) => { const a = sec ? frame() : false, b = tick(ms); return a || b; };
})();
