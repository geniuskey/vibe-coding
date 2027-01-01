// 덱을 한 장씩 그려 영상으로 만든다. 먼저 voice.py 로 plan.json 과 mix.wav 를 만들어 둔다.
//   node video/make/render.mjs intro                   영상, 자막, 섬네일, 올릴 때 쓸 글 → .cache/video/intro/out/
//   node video/make/render.mjs intro --look            영상 대신 장마다 두세 순간을 모은 그림 (look-N.jpg)
//   node video/make/render.mjs intro --only loop,next  그 장만 다시 찍고 나머지는 전에 찍은 것을 쓴다
//   node video/make/render.mjs shorts/intro            세로 쇼츠. 대본은 video/shorts/intro.txt
//   --jobs 6  한꺼번에 띄울 Chrome 수
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { chrome, ROOT, serve } from '../../film/make/chrome.mjs';
import { thumb } from './thumb.mjs';

const deck = process.argv[2], has = (k) => process.argv.includes('--' + k), arg = (k, d) => (has(k) ? process.argv[process.argv.indexOf('--' + k) + 1] : d);
if (!deck || deck.startsWith('--')) { console.log('node video/make/render.mjs <덱>'); process.exit(1); }
const tall = deck.startsWith('shorts/'), id = deck.split('/').pop(), own = tall && existsSync(join(ROOT, 'video', deck + '.html')), [W, H, DPR] = tall ? [480, 853.34, 2.25] : [1280, 720, 2];
const DIR = join(ROOT, '.cache/video', deck), OUT = join(DIR, 'out'), PARTS = join(DIR, 'parts'), FPS = 30, JOBS = +arg('jobs', 6);
const plan = JSON.parse(readFileSync(join(DIR, 'plan.json'))), CLOCK = ['clock.js', ...(tall ? ['tall.js'] : [])].map((f) => readFileSync(new URL('./' + f, import.meta.url), 'utf8')).join('\n'), old = deck === 'use-cases';
globalThis.window = {}; await import('../../assets/decks.js'); const info = window.SEMINAR_DECKS.find((d) => d.id === id);
mkdirSync(OUT, { recursive: true }); mkdirSync(PARTS, { recursive: true });
const HIDE = '.dock,.copy,.redo,#gate,#cc,#narr-bar,[class*="toolbar"],.dl-bar,.qa-dock{display:none!important} *{cursor:none!important;caret-color:transparent!important} ::-webkit-scrollbar{display:none}' + (old ? '.reveal .controls,.reveal .progress,.reveal .slide-number{display:none!important}' : '');
const ffmpeg = (args, piped) => { const p = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: [piped ? 'pipe' : 'ignore', 'ignore', 'inherit'] }); p.done = new Promise((ok, no) => p.on('exit', (c) => (c ? no(new Error('ffmpeg ' + c)) : ok()))); return p; };
const site = await serve(), notes = new Set();

/** 그 장의 바로 앞까지 데려다 놓는다. 그래야 장이 바뀌는 순간부터 찍힌다 */
async function stand(b, s) {
  await b.open('about:blank');
  if (tall) return standTall(b, s);
  await b.open(`${site.url}/${deck}/?view=slides&theme=dark#/${Math.max(1, s.n)}`);
  await b.run(`document.fonts.ready.then(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(HIDE)}; document.head.append(s); })`);
  for (let i = 0; i < 150; i++) { await b.run('__V.tick(33)'); await new Promise((r) => setTimeout(r, 12)); if (i > 40 && await b.run('!!(window.Reveal && Reveal.isReady && Reveal.isReady())')) break; }
  if (old) await b.run('document.querySelector("#gateQuiet").click(), __V.tick(33)');
  for (const [verb, js] of s.prep || []) if (verb === 'set') await b.run(`(() => { const root = document.querySelectorAll('.reveal .slides > section')[${s.n}]; ${js} })()`);
  if (s.n > 0) await b.run(`for (let i = 0; i < 40; i++) __V.tick(33); __V.begin(${JSON.stringify(s.acts)}); Reveal.slide(${s.n})`);
  else if (old) await b.run(`__V.begin([]); document.querySelector('#replayBtn').click()`);
  else await b.run(`__V.begin(${JSON.stringify(s.acts)}); { const r = document.querySelector('.reveal .slides'); r.style.display = 'none'; r.offsetWidth; r.style.display = ''; }`);
}
async function standTall(b, s) {
  await b.open(`${site.url}/${own ? `video/${deck}.html` : `${id}/`}?view=read&theme=dark`);
  await b.run(`document.fonts.ready.then(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(HIDE)}; document.head.append(s); })`);
  for (let i = 0; i < 40; i++) { await b.run('__V.tick(33)'); await new Promise((r) => setTimeout(r, 12)); }
  const caps = s.lines.flatMap((l) => pieces(l.text, 25).map((t, i, all) => { const n = (k) => all.slice(0, k).join('').length / all.join('').length; return [l.a + (l.z - l.a) * n(i), l.a + (l.z - l.a) * n(i + 1) + .2, t, l.who]; }));
  await b.run(`__V.tall(${JSON.stringify({ n: s.n, prep: s.prep || [], caps, first: s.start === 0 })}); __V.begin(${JSON.stringify(s.acts)}); document.fonts.ready.then(() => 1)`);
}
/** 긴 문장은 쉼표나 띄어쓰기에서 나눈다 */
function pieces(text, max) {
  const bits = []; let rest = text;
  while (rest.length > max) { const half = rest.length > max * 1.83 ? max * .91 : rest.length / 2; let at = -1, best = 1e9; for (const m of rest.matchAll(/[,.?!]? /g)) { const d = Math.abs(m.index - half) - (m[0].length > 1 ? (tall ? 6 : 9) : 0); if (d < best) { best = d; at = m.index + m[0].length; } } if (at < 0) break; bits.push(rest.slice(0, at).trim()); rest = rest.slice(at); }
  return [...bits, rest.trim()];
}
const shot = async (b, q = 95) => Buffer.from((await b.send('Page.captureScreenshot', { format: 'jpeg', quality: q, optimizeForSpeed: true })).data, 'base64');
async function fresh(dpr) { const b = await chrome({ width: W, height: Math.round(H), dpr }); await b.send('Network.setBlockedURLs', { urls: ['*googletagmanager*', '*google-analytics*'] }); await b.send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK }); return b; }
const gather = async (b, s) => { for (const l of await b.run('__V.log.splice(0)')) notes.add(`${s.id}: ${l}`); for (const l of b.logs.splice(0)) if (/^오류/.test(l)) notes.add(`${s.id}: ${l}`); };
async function pool(items, work) { const todo = [...items]; await Promise.all(Array.from({ length: Math.min(JOBS, todo.length) }, async () => { const b = await fresh(has('look') ? 1 : DPR); while (todo.length) await work(b, todo.shift()); await b.close(); })); }

const src = createHash('sha1').update(CLOCK + HIDE + ['slides.css', 'slides.js', 'toys.js', 'toys.css'].map((f) => readFileSync(join(ROOT, 'assets', f))).join('') + readFileSync(own ? join(ROOT, 'video', deck + '.html') : join(ROOT, id, 'index.html'))).digest('hex');
const stamp = (s) => createHash('sha1').update(src + JSON.stringify([s.n, s.dur, s.acts, ...(tall ? [s.prep, s.lines, s.start === 0] : s.prep?.length ? [s.prep] : [])])).digest('hex').slice(0, 12);

if (has('look')) {
  const only = arg('only', '').split(',').filter(Boolean), pick = plan.slides.filter((s) => !only.length || only.includes(s.id)), cells = [];
  await pool(pick.map((s, i) => [s, i]), async (b, [s, i]) => {
    await stand(b, s);
    const ends = s.acts.map((a) => a.t + 1.3).filter((t) => t < s.dur - .4), times = [...new Set([...(ends.length > 5 ? ends.filter((_, k) => k % 2) : ends), s.dur - .15].map((t) => t.toFixed(1)))].map(Number).sort((a, z) => a - z); let t = 0;
    for (const u of times) { while (t < u) { await b.run('__V.tick(1000/30)'); t += 1 / FPS; } cells.push([i, u, s.id, await shot(b, 88)]); }
    await gather(b, s);
  });
  cells.sort((a, z) => a[0] - z[0] || a[1] - z[1]);
  const b = await chrome({ width: tall ? 2000 : 1920, height: tall ? 1400 : 1500 }), per = tall ? 24 : 12, pages = Math.ceil(cells.length / per);
  for (let p = 0; p < pages; p++) {
    await b.open('about:blank');
    await b.run(`document.body.style.cssText='margin:0;background:#333;display:grid;grid-template-columns:repeat(${tall ? 12 : 3},1fr);gap:6px;font:600 17px sans-serif;color:#fff;align-content:start'; document.body.innerHTML=${JSON.stringify(cells.slice(p * per, p * per + per).map(([, u, id, j]) => `<div>${id} ${u}s<br><img style="width:100%" src="data:image/jpeg;base64,${j.toString('base64')}"></div>`).join(''))}; Promise.all([...document.images].map((i) => i.decode()))`);
    writeFileSync(join(DIR, `look-${p + 1}.jpg`), await b.shot());
  }
  await b.close(); console.log(`→ .cache/video/${deck}/look-1…${pages}.jpg  ${cells.length}칸`);
} else {
  if (plan.dry) { console.log('plan.json 이 어림입니다. voice.py 를 --dry 없이 먼저 돌리세요.'); process.exit(1); }
  const t0 = Date.now(), only = arg('only', '').split(',').filter(Boolean); let drawn = 0, frames = 0;
  const todo = plan.slides.filter((s) => only.includes(s.id) || !existsSync(join(PARTS, `${s.id}-${stamp(s)}.mp4`))).sort((a, z) => z.dur - a.dur);
  console.log(`${deck}: ${plan.slides.length}장 가운데 ${todo.length}장을 찍습니다`);
  await pool(todo, async (b, s) => {
    const file = join(PARTS, `${s.id}-${stamp(s)}.mp4`), n = Math.round((s.start + s.dur) * FPS) - Math.round(s.start * FPS);
    const p = ffmpeg(['-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', (tall ? 'scale=1080:1920:flags=lanczos,' : '') + 'scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709', '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-tune', 'animation', '-g', '60', '-threads', '3', '-video_track_timescale', '30000', file + '.part.mp4'], true);
    await stand(b, s); let last = null;
    for (let i = 0; i < n; i++) { if (await b.run('__V.tick(1000/30)') || !last) { last = await shot(b); drawn++; } frames++; if (!p.stdin.write(last)) await new Promise((r) => p.stdin.once('drain', r)); }
    p.stdin.end(); await p.done; renameSync(file + '.part.mp4', file); await gather(b, s);
  });
  writeFileSync(join(PARTS, 'list.txt'), plan.slides.map((s) => `file '${s.id}-${stamp(s)}.mp4'\n`).join(''));
  const video = join(OUT, 'video.mp4');
  await ffmpeg(['-f', 'concat', '-safe', '0', '-i', join(PARTS, 'list.txt'), '-i', join(DIR, 'mix.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', process.platform === 'darwin' ? 'aac_at' : 'aac', '-b:a', '192k', '-metadata', `title=${info.title}`, '-metadata', 'artist=EUIYUN', '-metadata:s:a:0', 'language=kor', '-shortest', '-movflags', '+faststart', video]).done;
  console.log(`→ .cache/video/${deck}/out/video.mp4  ${frames}장(새로 그림 ${drawn}), ${((Date.now() - t0) / 1000).toFixed(0)}초`);
  await words();
}
site.close(); if (notes.size) console.log('살펴볼 것:\n  ' + [...notes].join('\n  '));
process.exit(0);

function shortWords() {
  const m = plan.meta, title = m['제목'], desc = [m['설명'], `전체 영상과 슬라이드: https://vibe-coding.euiyun.com/${id}/`, [m['출처'], '내레이션은 AI 음성(Gemini TTS)입니다.'].filter(Boolean).join('\n'), '#Shorts #바이브코딩 #AI', '© 2027 EUIYUN.'].join('\n\n');
  writeFileSync(join(OUT, 'upload.json'), JSON.stringify({ deck, title, description: desc, tags: [...new Set(['바이브 코딩', '바이브코딩', 'AI', 'Claude Code', 'shorts', ...(m['태그'] || '').split(',').map((t) => t.trim()).filter(Boolean)])], seconds: Math.round(plan.total) }, null, 1));
  if (!title || title.length > 100 || /[<>]/.test(title + desc)) notes.add('제목이 없거나, 100자를 넘거나, < > 가 있습니다');
  if (plan.total > 60) notes.add(`1분을 넘습니다: ${plan.total.toFixed(0)}초`);
}
/* ───────── 자막, 섬네일, 올릴 때 쓸 글 ───────── */
async function words() {
  const two = (v, n = 2) => String(v).padStart(n, '0'), srt = (t) => { const ms = Math.round(t * 1000); return `${two(Math.floor(ms / 36e5))}:${two(Math.floor(ms / 6e4) % 60)}:${two(Math.floor(ms / 1000) % 60)},${two(ms % 1000, 3)}`; }, clock = (t) => `${Math.floor(t / 60)}:${two(Math.floor(t) % 60)}`;
  const caps = [];
  for (const s of plan.slides) for (const l of s.lines) {
    const bits = pieces(l.text, 46); let a = s.start + l.a; const len = bits.join('').length;
    for (const t of bits) { const z = a + (l.z - l.a) * t.length / len; caps.push([a, z, (l.who ? 'AI: ' : '') + t]); a = z; }
  }
  writeFileSync(join(OUT, 'captions.ko.srt'), caps.map(([a, z, t], i) => `${i + 1}\n${srt(a)} --> ${srt(Math.min(z + .25, caps[i + 1]?.[0] ?? 1e9))}\n${t}\n`).join('\n'));
  if (tall) return shortWords();
  const ch = []; for (const s of plan.slides) if (s.chapter) ch.push([s.start, s.chapter]); if (ch.length) ch[0][0] = 0;
  const near = ch.filter(([t], i) => (ch[i + 1]?.[0] ?? plan.total) - t < 10); if (near.length) notes.add('10초보다 짧은 챕터: ' + near.map((c) => c[1]).join(', '));
  const m = plan.meta, title = m['제목'] || `${info.title} — ${info.line}`;
  const desc = [m['설명'] || info.desc, `직접 눌러 보고 복사해 쓰는 슬라이드\nhttps://vibe-coding.euiyun.com/${deck}/`, ch.map(([t, c]) => `${clock(t)} ${c}`).join('\n'), `바이브 코딩 세미나 전체 보기\nhttps://vibe-coding.euiyun.com/`, [m['출처'], '내레이션은 AI 음성(Gemini TTS)입니다.', '슬라이드: CC BY-NC 4.0, 글꼴: Pretendard · JetBrains Mono (SIL OFL 1.1)'].filter(Boolean).join('\n'), '© 2027 EUIYUN.'].join('\n\n');
  const tags = [...new Set(['바이브 코딩', '바이브코딩', 'AI', 'Claude Code', '업무자동화', ...(m['태그'] || '').split(',').map((t) => t.trim()).filter(Boolean)])];
  writeFileSync(join(OUT, 'upload.json'), JSON.stringify({ deck, title, description: desc, tags, seconds: Math.round(plan.total) }, null, 1));
  if (title.length > 100 || /[<>]/.test(title + desc)) notes.add('제목이 100자를 넘거나 < > 가 있습니다');
  await thumb(deck, join(OUT, 'thumbnail.jpg'));
}
