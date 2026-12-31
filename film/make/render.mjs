// 영상 한 벌을 만든다: 4K와 1080p mp4, 섬네일, 자막, 올릴 때 쓸 글. 모두 .cache/film/out/ 에 놓인다.
//   node film/make/render.mjs                      먼저 score.py 로 .cache/film/video.wav 를 만들어 둔다
//   node film/make/render.mjs --words              영상은 두고 섬네일, 자막, 글만
//   node film/make/render.mjs --from 100 --to 116  그 박 사이만 (시험용, 파일 이름에 박을 붙인다)
//   --jobs 6                                       한꺼번에 띄울 Chrome 수
//
// 화면을 녹화하지 않는다. 한 장씩 그려 PNG 로 받으니 빠지는 장이 없고, 구간을 나눠 동시에 그린 뒤 이어 붙인다.
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chrome, ROOT, serve } from './chrome.mjs';
import { clock } from './page.mjs';

const { FILM } = globalThis, FPS = 60, W = 3840, H = 2160;
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : Number(process.argv[i + 1]); };
const OUT = join(ROOT, '.cache/film/out'), TMP = join(ROOT, '.cache/film/parts'), WAV = join(ROOT, '.cache/film/video.wav');
const NAME = 'friday-five', TITLE = '금요일 다섯 시 — 4분 만에 보는 바이브 코딩 이야기';
const from = arg('from', 0), to = arg('to', FILM.beats + 3), part = from > 0 || to < FILM.beats; // 끝의 3박은 마지막 화음이 잦아드는 동안
mkdirSync(OUT, { recursive: true });

function ffmpeg(args, input) {
  const p = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: [input ? 'pipe' : 'ignore', 'ignore', 'inherit'] });
  p.done = new Promise((ok, no) => p.on('exit', (code) => (code ? no(new Error(`ffmpeg 가 ${code} 로 끝났습니다`)) : ok())));
  return p;
}

/* ───────── 영상 ───────── */
async function video() {
  const a = Math.round(from * FILM.BEAT * FPS), z = Math.round(to * FILM.BEAT * FPS), jobs = Math.max(1, Math.min(arg('jobs', 6), Math.ceil((z - a) / 120))), t0 = Date.now();
  rmSync(TMP, { recursive: true, force: true }); mkdirSync(TMP, { recursive: true });
  const x264 = (crf, preset) => ['-c:v', 'libx264', '-preset', preset, '-crf', String(crf), '-tune', 'animation', '-refs', '4', '-profile:v', 'high', '-g', '120', '-threads', '4', '-video_track_timescale', '60000'];
  const bt709 = 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709';
  const pipes = Array.from({ length: jobs }, (_, k) => ffmpeg(['-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
    '-filter_complex', `[0:v]split[u][h];[u]${bt709}[u1];[h]scale=1920:1080:flags=area,${bt709}[h1]`,
    '-map', '[u1]', ...x264(13, 'medium'), join(TMP, `${k}-2160.mp4`), '-map', '[h1]', ...x264(11, 'slow'), join(TMP, `${k}-1080.mp4`)], true));
  let n = 0, told = 0;
  const site = await serve(async (png, url) => {
    const p = pipes[+url.split('?')[1]].stdin; if (!p.write(png)) await new Promise((r) => p.once('drain', r)); // 부호화가 밀리면 그리기도 기다린다
    n++; const pct = Math.floor(n / (z - a) * 10); if (pct > told) { told = pct; console.log(`${pct * 10}%  ${n}장  ${((Date.now() - t0) / 1000).toFixed(0)}초`); }
  });
  await Promise.all(pipes.map(async (p, k) => {
    const i = a + Math.round((z - a) * k / jobs), j = a + Math.round((z - a) * (k + 1) / jobs), b = await chrome({ width: 1280, height: 720 });
    await b.open(`${site.url}/film/?lab`);
    await b.run(`(async () => {
      await F.ready(); const c = document.createElement('canvas'); c.width = ${W}; c.height = ${H}; const g = c.getContext('2d'); let sent = Promise.resolve();
      for (let i = ${i}; i < ${j}; i++) { F.frame(g, ${W}, ${H}, i / ${FPS} / FILM.BEAT); const png = await new Promise((r) => c.toBlob(r, 'image/png')); await sent; sent = fetch('/frame?${k}', { method: 'POST', body: png }); }
      await sent;
    })()`);
    p.stdin.end(); await b.close(); await p.done;
  }));
  site.close();
  const tag = part ? `-${from}-${to}` : '';
  await Promise.all([2160, 1080].map(async (h) => {
    const list = join(TMP, `${h}.txt`), file = join(OUT, `${NAME}${tag}-${h === 2160 ? '4k' : '1080p'}.mp4`);
    writeFileSync(list, pipes.map((_, k) => `file '${k}-${h}.mp4'\n`).join(''));
    await ffmpeg(['-f', 'concat', '-safe', '0', '-i', list, '-ss', String(from * FILM.BEAT), '-t', String((z - a) / FPS), '-i', WAV, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', process.platform === 'darwin' ? 'aac_at' : 'aac', '-b:a', '256k',
      '-metadata', `title=${TITLE}`, '-metadata', 'artist=EUIYUN', '-metadata', 'copyright=© 2026 EUIYUN.', '-metadata:s:a:0', 'language=kor', '-movflags', '+faststart', file]).done;
    console.log('→', file.slice(ROOT.length + 1));
  }));
  rmSync(TMP, { recursive: true, force: true });
  console.log(`${n}장, ${((Date.now() - t0) / 1000).toFixed(0)}초`);
}

/* ───────── 자막, 섬네일, 올릴 때 쓸 글 ───────── */
const stamp = (b) => { const ms = Math.round(b * FILM.BEAT * 1000), p = (v, n = 2) => String(v).padStart(n, '0'); return `${p(Math.floor(ms / 36e5))}:${p(Math.floor(ms / 6e4) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
function captions() {
  const all = FILM.scenes.flatMap((s) => Object.values(s.lines).map((l) => ({ a: s.start + l.at, z: Math.min(s.start + l.out, FILM.beats + 3), t: ({ me: '사람: ', ai: 'AI: ' }[l.who] || '') + l.text }))).sort((p, q) => p.a - q.a);
  all.forEach((l, i) => { if (all[i + 1]) l.z = Math.min(l.z, all[i + 1].a - .05); }); // 겹치면 앞 자막을 먼저 내린다
  return all.map((l, i) => `${i + 1}\n${stamp(l.a)} --> ${stamp(l.z)}\n${l.t}\n`).join('\n');
}
/** 유튜브의 챕터는 하나가 10초를 넘어야 한다. 짧은 장면은 앞의 것에 붙인다 */
function chapters() {
  const out = []; for (const s of FILM.scenes) { const last = out.at(-1); if (last && (s.beats * FILM.BEAT < 10 || (last.end - last.start) * FILM.BEAT < 10)) { last.end = s.start + s.beats; if ((s.start - last.start) * FILM.BEAT < 10) last.title = s.title; } else out.push({ start: s.start, end: s.start + s.beats, title: s.title }); }
  return out.map((c) => `${clock(c.start)} ${c.title}`).join('\n');
}
const notes = () => `# 올릴 때 쓰는 글

공개 범위는 비공개로 올린 뒤 직접 확인하고 바꾼다.

## 제목

${TITLE}

## 설명

매주 두 시간씩 복사하고 붙여 넣던 사람이 AI에게 말을 걸었습니다.
말 몇 마디가 기계가 되고, 그 기계가 틀리고, 고쳐지는 이야기입니다. 바이브 코딩이 무엇인지 4분 안에 볼 수 있습니다.

끝나면 직접 해 보세요. 웹에서 보면 마지막 빈칸에 내 일을 적고, AI에게 건넬 첫 문장을 받을 수 있습니다.
https://vibe-coding.euiyun.com/film/

${chapters()}

이야기와 숫자는 지어낸 것입니다.
이 필름도 말로 시켜 만들었습니다. 그림은 코드로 그렸고, 음악은 VSCO 2 Community Edition(CC0)의 악기 소리를 악보대로 이어 붙였습니다.
소스: https://github.com/geniuskey/vibe-coding/tree/main/film
글꼴: Pretendard (SIL OFL 1.1)

© 2026 EUIYUN.

## 태그

바이브코딩, 바이브 코딩, AI, 업무자동화, 엑셀, 보고서, Claude Code, 프로그래밍 입문, 애니메이션

## 파일

- ${NAME}-4k.mp4: 올릴 때 (3840×2160, 60프레임)
- ${NAME}-1080p.mp4: 파워포인트에 넣거나 메신저로 보낼 때
- thumbnail.png: 섬네일
- captions.ko.srt: 한국어 자막 (화면에도 모든 대사가 나온다. 자동 번역과 검색에 쓰인다)
`;
async function words() {
  writeFileSync(join(OUT, 'captions.ko.srt'), captions()); writeFileSync(join(OUT, 'upload.md'), notes());
  const site = await serve(), b = await chrome({ width: 1920, height: 1080 }); await b.open(`${site.url}/film/?lab`);
  const png = await b.run(`(async () => { await F.ready(); const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; F.frame(c.getContext('2d'), 1920, 1080, FILM.scene('open').pic); return c.toDataURL('image/png').split(',')[1]; })()`);
  writeFileSync(join(OUT, 'thumbnail.png'), Buffer.from(png, 'base64')); await b.close(); site.close();
  console.log('→ .cache/film/out/ captions.ko.srt, upload.md, thumbnail.png');
}

if (!part) await words();
if (!process.argv.includes('--words')) await video();
process.exit(0);
