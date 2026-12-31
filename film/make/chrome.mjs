// 저장소를 로컬 주소로 잠깐 띄우고, 화면 없는 Chrome 을 DevTools 프로토콜로 몬다. 정지 화면(look.mjs)과 영상(render.mjs)이 함께 쓴다.
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.m4a': 'audio/mp4', '.png': 'image/png' };
const CHROME = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((f) => f && existsSync(f));

/** onPost: 페이지가 POST 로 보내는 것(영상의 한 장)을 받는다. range: false 면 부분 요청을 모르는 서버 흉내를 낸다 */
export function serve(onPost, { range = true } = {}) {
  return new Promise((ok) => {
    const server = createServer((req, res) => {
      if (req.method === 'POST') { const b = []; req.on('data', (x) => b.push(x)); req.on('end', async () => { await onPost?.(Buffer.concat(b), req.url); res.writeHead(204).end(); }); return; }
      const file = join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
      if (!file.startsWith(ROOT + sep) || !existsSync(file) || !statSync(file).isFile()) return res.writeHead(404).end();
      const type = TYPES[extname(file)] || 'application/octet-stream', part = range && /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
      if (part) { const all = readFileSync(file), a = +part[1], z = Math.min(all.length - 1, part[2] ? +part[2] : all.length - 1); res.writeHead(206, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${a}-${z}/${all.length}`, 'Content-Length': z - a + 1 }); return res.end(all.subarray(a, z + 1)); }
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
      createReadStream(file).pipe(res);
    }).listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${server.address().port}`, close: () => { server.closeAllConnections(); server.close(); } }));
  });
}

export async function chrome({ width = 1920, height = 1080, dpr = 1, mobile = false } = {}) {
  if (!CHROME) throw new Error('Chrome 을 찾을 수 없습니다. CHROME=<경로> 로 알려 주세요.');
  const dir = mkdtempSync(join(tmpdir(), 'film-'));
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, `--window-size=${width},${height}`, '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--force-color-profile=srgb', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const port = await new Promise((ok, no) => { let s = ''; proc.stderr.on('data', (d) => { s += d; const m = /ws:\/\/127\.0\.0\.1:(\d+)/.exec(s); if (m) ok(m[1]); }); proc.on('exit', () => no(new Error('Chrome 이 뜨지 않았습니다\n' + s))); });
  let page; for (let i = 0; i < 50 && !page; i++) { page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'); if (!page) await new Promise((r) => setTimeout(r, 60)); }
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0; const wait = new Map(), logs = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (wait.has(m.id)) { const [ok, no] = wait.get(m.id); wait.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') logs.push('오류: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    else if (m.method === 'Runtime.consoleAPICalled') logs.push(m.params.type + ': ' + m.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
    else if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) logs.push(`${m.params.response.status} ${m.params.response.url}`);
  };
  const send = (method, params = {}) => new Promise((ok, no) => { wait.set(++id, [ok, no]); ws.send(JSON.stringify({ id, method, params })); });
  await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile });
  if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  return {
    send, run, logs,
    async open(url) { await send('Page.navigate', { url }); for (let i = 0; i < 200; i++) { await new Promise((r) => setTimeout(r, 40)); if (await run('document.readyState === "complete"').catch(() => false)) return; } },
    async shot(type = 'jpeg') { return Buffer.from((await send('Page.captureScreenshot', { format: type, quality: type === 'png' ? undefined : 86 })).data, 'base64'); },
    async close() { try { ws.close(); } catch {} proc.kill('SIGKILL'); await new Promise((r) => setTimeout(r, 150)); try { rmSync(dir, { recursive: true, force: true }); } catch {} },
  };
}
