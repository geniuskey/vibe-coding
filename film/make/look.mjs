// 정지 화면을 한 장으로 모아 본다.
//   node film/make/look.mjs <그림.jpg> open:0-16/1 ask:12,12.5,13   [--tall] [--w 480] [--cols 5]
//   장면:처음-끝/간격(박), 또는 장면:박,박,박.  장면 이름만 적으면 2박마다 전부
import { writeFileSync } from 'node:fs';
import { chrome, serve } from './chrome.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const has = (k) => process.argv.includes('--' + k), tall = has('tall');
const out = process.argv[2], picks = process.argv.slice(3).filter((a, i, l) => !a.startsWith('--') && !['--w', '--cols', '--ratio'].includes(l[i - 1]));
const w = +arg('w', tall ? 250 : 470), cols = +arg('cols', tall ? 8 : 5), [rw, rh] = arg('ratio', tall ? '9:19' : '16:9').split(':').map(Number);
const site = await serve(), b = await chrome({ width: 800, height: 600 });
try {
  await b.open(`${site.url}/film/?lab`);
  await b.run('F.ready()');
  const url = await b.run(`(${function (picks, w, h, cols) {
    const list = picks.flatMap((p) => {
      const [id, spec] = p.split(':'), s = FILM.scene(id); if (!s) throw new Error('모르는 장면 ' + id);
      if (!spec) return Array.from({ length: Math.ceil(s.beats / 2) }, (_, i) => [s, i * 2]);
      if (spec.includes('-')) { const [r, st] = spec.split('/'), [a, z] = r.split('-').map(Number), o = []; for (let t = a; t <= z + 1e-6; t += +(st || 1)) o.push([s, +t.toFixed(3)]); return o; }
      return spec.split(',').map((t) => [s, +t]);
    });
    const n = list.length, sheet = document.createElement('canvas'), one = document.createElement('canvas'); one.width = w; one.height = h;
    sheet.width = Math.min(n, cols) * (w + 6); sheet.height = Math.ceil(n / cols) * (h + 24); const c = sheet.getContext('2d'), o = one.getContext('2d'); c.fillStyle = '#777'; c.fillRect(0, 0, sheet.width, sheet.height);
    list.forEach(([s, t], i) => { F.frame(o, w, h, s.start + t); const x = (i % cols) * (w + 6), y = Math.floor(i / cols) * (h + 24); c.drawImage(one, x, y); c.fillStyle = '#fff'; c.font = '14px monospace'; c.fillText(`${s.id} ${t}`, x + 4, y + h + 16); });
    return sheet.toDataURL('image/jpeg', .9);
  }})(${JSON.stringify(picks)}, ${w}, ${Math.round(w * rh / rw)}, ${cols})`);
  writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
} finally { const logs = b.logs.filter((l) => !/favicon/.test(l)); if (logs.length) console.log(logs.slice(0, 12).join('\n')); await b.close(); site.close(); }
