// 필름을 쇼츠(세로 1080×1920, 60프레임)로 줄인다. 잘라 낸 영상이 아니라 세로 구도로 다시 그린다.
//   node video/make/film-short.mjs        → .cache/video/shorts/film/out/   (먼저 film/make/score.py 로 .cache/film/video.wav 를 만들어 둔다)
// 자르는 곳은 모두 마디의 처음(네 박)이라 음악이 끊기지 않는다.
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chrome, ROOT, serve } from '../../film/make/chrome.mjs';
await import('../../film/script.js');

const { FILM } = globalThis, FPS = 60, W = 1080, H = 1920, JOBS = 5;
const CUTS = [['friday', 0, 24], ['copy', 0, 28], ['ask', 0, 36], ['seven', 0, 60]];   // 장면, 시작 박, 끝 박
const DIR = join(ROOT, '.cache/video/shorts/film'), OUT = join(DIR, 'out'), TMP = join(DIR, 'parts'); mkdirSync(OUT, { recursive: true }); 
const redo = !process.argv.includes('--mix'); if (redo) { rmSync(TMP, { recursive: true, force: true }); mkdirSync(TMP); }   // --mix: 그려 둔 그림에 소리만 다시 붙인다
const spans = CUTS.map(([id, a, z]) => [FILM.scene(id).start + a, FILM.scene(id).start + z]), runs = [];   // 이어지는 장면은 하나로
for (const [a, z] of spans) if (runs.at(-1)?.[1] === a) runs.at(-1)[1] = z; else runs.push([a, z]);
const HOLD = 1.5, frames = runs.flatMap(([a, z]) => Array.from({ length: Math.round((z - a) * FILM.BEAT * FPS) }, (_, i) => a + i / FPS / FILM.BEAT)), sec = frames.length / FPS;
const ffmpeg = (args, piped) => { const p = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: [piped ? 'pipe' : 'ignore', 'ignore', 'inherit'] }); p.done = new Promise((ok, no) => p.on('exit', (c) => (c ? no(new Error('ffmpeg ' + c)) : ok()))); return p; };

if (redo) {
const pipes = Array.from({ length: JOBS }, (_, k) => ffmpeg(['-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-tune', 'animation', '-g', '120', '-threads', '3', '-video_track_timescale', '60000', join(TMP, k + '.mp4')], true));
const site = await serve(async (png, url) => { const p = pipes[+url.split('?')[1]].stdin; if (!p.write(png)) await new Promise((r) => p.once('drain', r)); });
await Promise.all(pipes.map(async (p, k) => {
  const mine = frames.slice(Math.round(frames.length * k / JOBS), Math.round(frames.length * (k + 1) / JOBS)), b = await chrome({ width: 540, height: 960 });
  await b.open(`${site.url}/film/?lab`);
  await b.run(`(async () => { await F.ready(); const c = document.createElement('canvas'); c.width = ${W}; c.height = ${H}; const g = c.getContext('2d'); let sent = Promise.resolve();
    for (const at of ${JSON.stringify(mine)}) { F.frame(g, ${W}, ${H}, at); const png = await new Promise((r) => c.toBlob(r, 'image/png')); await sent; sent = fetch('/frame?${k}', { method: 'POST', body: png }); } await sent; })()`);
  p.stdin.end(); await b.close(); await p.done;
}));
site.close();
writeFileSync(join(TMP, 'list.txt'), pipes.map((_, k) => `file '${k}.mp4'\n`).join(''));
await ffmpeg(['-f', 'concat', '-safe', '0', '-i', join(TMP, 'list.txt'), '-c', 'copy', join(TMP, 'all.mp4')]).done;
}
// 소리: 잇는 자리마다 12밀리초씩 겹쳐 딱 소리를 막고, 끝은 마지막 화음으로 맺는다
const cut = runs.map(([a, z], i) => `[1:a]atrim=${a * FILM.BEAT}:${z * FILM.BEAT},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st=${(z - a) * FILM.BEAT - .012}:d=0.012[a${i}]`).join(';');
await ffmpeg(['-i', join(TMP, 'all.mp4'), '-i', join(ROOT, '.cache/film/video.wav'), '-i', join(ROOT, '.cache/film/end.wav'), '-filter_complex',
  `${cut};${runs.map((_, i) => `[a${i}]`).join('')}concat=n=${runs.length}:v=0:a=1,apad=pad_dur=${HOLD}[m];[2:a]adelay=${Math.round((sec - .3) * 1000)}:all=1,volume=0.7[e];[m][e]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-15:TP=-1.5:LRA=11,afade=t=out:st=${sec + HOLD - .5}:d=0.5[a];[0:v]tpad=stop_mode=clone:stop_duration=${HOLD}[v]`,
  '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-ar', '48000', '-c:a', process.platform === 'darwin' ? 'aac_at' : 'aac', '-b:a', '192k', '-metadata', 'artist=EUIYUN', '-movflags', '+faststart', join(OUT, 'video.mp4')]).done;

const two = (v, n = 2) => String(v).padStart(n, '0'), srt = (t) => { const ms = Math.round(t * 1000); return `00:${two(Math.floor(ms / 6e4))}:${two(Math.floor(ms / 1000) % 60)},${two(ms % 1000, 3)}`; };
const lines = []; let at = 0;
for (const [a, z] of spans) { for (const s of FILM.scenes) for (const l of Object.values(s.lines)) { const b = s.start + l.at, e = Math.min(s.start + l.out, z); if (b >= a && b < z) lines.push([at + (b - a) * FILM.BEAT, at + (e - a) * FILM.BEAT, ({ me: '사람: ', ai: 'AI: ' }[l.who] || '') + l.text]); } at += (z - a) * FILM.BEAT; }
lines.sort((p, q) => p[0] - q[0]); lines.forEach((l, i) => { if (lines[i + 1]) l[1] = Math.min(l[1], lines[i + 1][0] - .03); });
writeFileSync(join(OUT, 'captions.ko.srt'), lines.map(([a, z, t], i) => `${i + 1}\n${srt(a)} --> ${srt(z)}\n${t}\n`).join('\n'));
writeFileSync(join(OUT, 'upload.json'), JSON.stringify({ deck: 'shorts/film', title: '“다 됐습니다! 모두 정상이에요!” …7호기는? #shorts', seconds: Math.round(sec + HOLD),
  description: '매주 두 시간씩 복사하고 붙여 넣던 사람이 AI에게 말을 걸었습니다. 두 시간이 10초가 됐는데, 하나가 빠졌습니다.\n\n4분짜리 전체 이야기 〈금요일 다섯 시〉: https://vibe-coding.euiyun.com/film/\n\n이야기와 숫자는 지어낸 것입니다. 악기 소리: VSCO 2 Community Edition (CC0)\n\n#Shorts #바이브코딩 #AI\n\n© 2027 EUIYUN.', tags: ['바이브 코딩', '바이브코딩', 'AI', '업무자동화', '엑셀', '직장인', '애니메이션', 'shorts'] }, null, 1));
console.log(`→ .cache/video/shorts/film/out/video.mp4  ${(sec + HOLD).toFixed(1)}초`); process.exit(0);
