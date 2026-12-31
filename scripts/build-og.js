#!/usr/bin/env node
/*
 * 공유 카드 생성기 — `npm run og` (일부만: `npm run og -- home intro ui-ux`).
 *
 *   home   assets/og-image.html          → og-image.png
 *   덱     assets/og-deck.html?id=<덱>    → og/<덱>.png
 *
 * 저장소를 로컬 주소로 잠깐 띄우고, Chrome 을 DevTools 프로토콜로 몰아 1200×630 을 2배 밀도로 찍은 뒤
 * sips(macOS)로 줄인다. (--screenshot 플래그는 새 헤드리스에서 뷰포트가 창보다 작아 쓰지 않는다)
 * 카드가 달라졌으면 scripts/build-heads.js 의 OG_VERSION 에서 그 덱의 번호를 올리고 npm run heads — 메신저가 옛 그림을 기억한다.
 */
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'og');
const PORT = 9339;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };

// 카드가 덱 표지를 읽어야 해서 file:// 이 아니라 http 로 연다
function serve() {
  return new Promise((ok) => {
    const server = http.createServer((req, res) => {
      const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/\/$/, '/index.html'));
      if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file)) return res.writeHead(404).end();
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    }).listen(0, '127.0.0.1', () => ok(server));
  });
}

function loadDecks() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/decks.js'), 'utf8'), ctx);
  return ctx.window.SEMINAR_DECKS;
}

const CHROME = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find(f => f && fs.existsSync(f));
if (!CHROME) throw new Error('Chrome 을 찾을 수 없습니다 — CHROME=<경로> 로 지정하세요.');

const sleep = ms => new Promise(r => setTimeout(r, ms));

// 최소한의 CDP 클라이언트 — send(method, params) → result
async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
  let seq = 0;
  const pending = new Map();
  ws.onmessage = e => {
    const msg = JSON.parse(e.data);
    const p = pending.get(msg.id);
    if (!p) return;
    pending.delete(msg.id);
    msg.error ? p.fail(new Error(msg.error.message)) : p.ok(msg.result);
  };
  const send = (method, params = {}) => new Promise((ok, fail) => {
    const id = ++seq;
    pending.set(id, { ok, fail });
    ws.send(JSON.stringify({ id, method, params }));
  });
  return { send, close: () => ws.close() };
}

async function main() {
  const all = ['home', ...loadDecks().map(d => d.id)];
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : all;
  fs.mkdirSync(OUT, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'og-'));
  const server = await serve();

  const chrome = spawn(CHROME, [
    '--headless', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${path.join(tmp, 'profile')}`, 'about:blank',
  ], { stdio: 'ignore' });

  try {
    let target;
    for (let i = 0; i < 50 && !target; i++) {
      await sleep(100);
      target = await fetch(`http://127.0.0.1:${PORT}/json/list`).then(r => r.json())
        .then(list => list.find(t => t.type === 'page')).catch(() => null);
    }
    if (!target) throw new Error('Chrome DevTools 에 연결하지 못했습니다.');
    const { send, close } = await connect(target.webSocketDebuggerUrl);
    await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 2, mobile: false });

    for (const id of ids) {
      if (!all.includes(id)) { console.warn(`건너뜀: 알 수 없는 덱 ${id}`); continue; }
      const page = id === 'home' ? 'og-image.html' : `og-deck.html?id=${id}`;
      const url = `http://127.0.0.1:${server.address().port}/assets/${page}`;
      await send('Page.navigate', { url });
      // 글꼴까지 다 그리면 카드가 스스로 body 에 data-ready 를 단다
      const ready = `location.href === ${JSON.stringify(url)} && !!document.body && document.body.dataset.ready === '1'`;
      for (let n = 0; ; n++) {
        const { result } = await send('Runtime.evaluate', { expression: ready }).catch(() => ({ result: {} }));
        if (result.value === true) break;
        if (n > 200) throw new Error(`${id}: 카드가 그려지지 않았습니다.`);
        await sleep(50);
      }
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      const big = path.join(tmp, `${id}@2x.png`);
      fs.writeFileSync(big, Buffer.from(data, 'base64'));
      const out = id === 'home' ? path.join(ROOT, 'og-image.png') : path.join(OUT, `${id}.png`);
      execFileSync('sips', ['-z', '630', '1200', big, '--out', out], { stdio: 'ignore' });
      console.log(`→ ${path.relative(ROOT, out)}  ${Math.round(fs.statSync(out).size / 1024)}KB`);
    }
    close();
  } finally {
    server.close();
    const exited = new Promise(r => chrome.once('exit', r));
    chrome.kill();
    await exited;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

main().catch(e => { console.error(e.message); process.exit(1); });
