// npm start 로 열어도 공개 사이트와 똑같이 보이는지. 서버가 모르는 확장자는 404 가 되어 글꼴과 실습 묶음이 조용히 빠진다.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const server = require('../server.js');
const { ROOT, DECKS, ARCHIVED, read } = require('./site.js');

let base;
before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise((resolve) => server.close(resolve)));

test('쪽과 스타일이 부르는 파일을 모두 내준다', async () => {
  const from = ['index.html', '404.html', 'docs/slides.html', 'workshop/data/boss/boss.html', ...[...DECKS, ...ARCHIVED].map((d) => `${d}/index.html`), 'assets/slides.css', 'assets/deck.css', 'assets/qa.css', 'assets/home-fonts.css', 'vendor/fonts/pretendard.css'];
  const want = new Map();
  for (const file of from) {
    const found = file.endsWith('.css') ? read(file).matchAll(/url\(["']?([^"')]+)/g) : read(file).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, (s) => s.slice(0, s.indexOf('>') + 1)).matchAll(/\s(?:href|src)="([^"#?]+)/g);
    for (const [, href] of found) {
      const url = new URL(href, `${base}/${file}`);
      if (url.origin === base) want.set(url.href, file);
    }
  }
  assert.ok([...want.keys()].some((u) => u.endsWith('.woff2')) && [...want.keys()].some((u) => u.endsWith('.zip')), '글꼴이나 실습 묶음을 찾지 못했다');
  const bad = await Promise.all([...want].map(async ([url, file]) => {
    const res = await fetch(url);
    await res.arrayBuffer();
    return res.status === 200 ? '' : `${res.status} ${url.slice(base.length)} (${file})`;
  }));
  assert.deepEqual(bad.filter(Boolean), []);
});

test('깨진 주소를 받아도 꺼지지 않는다', async () => {
  for (const path of ['/%E0%A4%A', '/a%00.html', '/..%2f..%2fetc/passwd.txt', '/.git/config', '/%2egit/config.txt']) {
    assert.equal((await fetch(base + path)).status, 404, path);
  }
  assert.equal((await fetch(base + '/')).status, 200);
});

test('HOST=127.0.0.1 이면 청중 링크에 쓸 수 없는 주소를 알려 주지 않는다', () => {
  const run = "const s = require('./server.js'); s.listen(0, '127.0.0.1', async () => { const r = await (await fetch('http://127.0.0.1:' + s.address().port + '/qa/health')).json(); console.log(JSON.stringify(r.lan)); s.close(); s.closeAllConnections(); });";
  const out = execFileSync('node', ['-e', run], { cwd: ROOT, env: { ...process.env, HOST: '127.0.0.1' }, encoding: 'utf8' });
  assert.equal(out.trim(), 'null');
});
