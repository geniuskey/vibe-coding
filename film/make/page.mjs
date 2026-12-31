// 화면 아래의 장면 목록을 대본(script.js)에서 만들어 film/index.html 의 <!-- cuts:start --> 와 <!-- cuts:end --> 사이에 써 넣는다.
//   node film/make/page.mjs            (확인만: --check)
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
import '../script.js';
const { FILM } = globalThis, file = new URL('../index.html', import.meta.url), ctx = { window: {} };
vm.runInNewContext(readFileSync(new URL('../../assets/decks.js', import.meta.url), 'utf8'), ctx);
const deck = (id) => ctx.window.SEMINAR_DECKS.find((d) => d.id === id);
export const clock = (beat) => { const t = Math.floor(beat * FILM.BEAT + 1e-6); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const spoken = (beat) => { const t = Math.floor(beat * FILM.BEAT + 1e-6), m = Math.floor(t / 60); return `${m ? m + '분 ' : ''}${t % 60}초`; };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const WHO = { me: '사람', ai: 'AI', cap: '자막' };

const cut = (s) => {
  const lines = Object.values(s.lines).sort((a, b) => a.at - b.at).map((l) => `<div class="${l.who}"><dt>${WHO[l.who]}</dt><dd>${esc(l.text).replace(/\n/g, ' ')}</dd></div>`).join('\n          ');
  const d = s.more && deck(s.more[0]); if (s.more && !d) throw new Error(`${s.id}: 덱 ${s.more[0]} 이 decks.js 에 없습니다`);
  return `      <li class="cut" id="cut-${s.id}">
        <button type="button" data-scene="${s.id}" aria-label="${esc(s.title)}, ${spoken(s.start)}부터 보기"><canvas width="640" height="360" data-beat="${s.start + s.pic}" aria-hidden="true"></canvas><span>${clock(s.start)}</span></button>
        <h3>${esc(s.title)}</h3>
        <p class="see">${esc(s.see)}</p>
        <dl>
          ${lines}
        </dl>${d ? `
        <p class="more"><a href="../${d.id}/">${esc(s.more[1])}</a> <span>${esc(d.title)}, ${d.min}분</span></p>` : ''}
      </li>`;
};
export const html = `<!-- cuts:start — film/script.js 로 만든 부분. 고치려면 그 파일을 고치고 node film/make/page.mjs -->
    <ol class="cuts">
${FILM.scenes.map(cut).join('\n')}
    </ol>
    <!-- cuts:end -->`;

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const now = readFileSync(file, 'utf8'), next = now.replace(/<!-- cuts:start[\s\S]*?<!-- cuts:end -->/, () => html);
  if (next === now) console.log('장면 목록이 최신입니다.');
  else if (process.argv.includes('--check')) { console.log('장면 목록을 다시 만들어야 합니다: node film/make/page.mjs'); process.exit(1); }
  else { writeFileSync(file, next); console.log('→ film/index.html'); }
}
