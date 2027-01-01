// 본편의 유튜브 섬네일. 제목을 되풀이하지 않는 짧은 말 하나와 그림 하나만 둔다. 말은 대본의 "섬네일:" 줄.
//   node video/make/thumb.mjs              모두 다시 그리고, 대본의 제목을 upload.json 에도 옮긴다 (영상과 목소리는 그대로)
//   node video/make/thumb.mjs trust intro  고른 것만
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chrome, ROOT, serve } from '../../film/make/chrome.mjs';

const DECKS = ['film', 'use-cases', 'setup', 'intro', 'workshop', 'prompt', 'ui-ux', 'making-slides', 'github', 'context', 'agent-skills', 'trust', 'herdr'];
const line = (deck, key) => new RegExp(`^${key}: (.+)$`, 'm').exec(readFileSync(join(ROOT, 'video', deck + '.txt'), 'utf8'))?.[1].trim();

export async function thumb(deck, file) {
  const site = await serve(), b = await chrome({ width: 1280, height: 720, dpr: 1.5 }), png = file.endsWith('.png');
  try {
    await b.open(`${site.url}/video/make/thumb.html?deck=${deck}&text=${encodeURIComponent(deck === 'film' ? '7호기는?' : line(deck, '섬네일'))}`);
    await b.run('new Promise((ok) => { const t = setInterval(() => { if (window.ready) { clearInterval(t); setTimeout(ok, 2600); } }, 50); })');
    if (b.logs.length) throw new Error(b.logs.join('\n'));
    const r = await b.send('Page.captureScreenshot', png ? { format: 'png' } : { format: 'jpeg', quality: 92 });
    writeFileSync(file, Buffer.from(r.data, 'base64'));
  } finally { await b.close(); site.close(); }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const names = process.argv.slice(2).length ? process.argv.slice(2) : DECKS;
  await Promise.all(names.map(async (d) => {
    const out = join(ROOT, d === 'film' ? '.cache/film/out' : `.cache/video/${d}/out`), up = join(out, 'upload.json'), plan = join(out, '../plan.json');
    await thumb(d, join(out, d === 'film' ? 'thumbnail.png' : 'thumbnail.jpg'));
    if (d === 'film') return;
    for (const [f, put] of [[up, (j) => { j.title = line(d, '제목'); }], [plan, (j) => { j.meta['제목'] = line(d, '제목'); j.meta['섬네일'] = line(d, '섬네일'); }]]) if (existsSync(f)) { const j = JSON.parse(readFileSync(f, 'utf8')); put(j); writeFileSync(f, JSON.stringify(j, null, 1)); }
  }));
  console.log('→ 섬네일 ' + names.length + '장'); process.exit(0);
}
