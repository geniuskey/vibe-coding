// 끊긴 링크, 옛 목록, 서로 어긋난 생성물을 찾는다.
const { test } = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, LIST, DECKS, ARCHIVED, read, exists } = require('./site.js');
const icons = require('../scripts/build-icons.js');

const ORIGIN = 'https://vibe-coding.euiyun.com';
const PAGES = ['index.html', '404.html', 'present/index.html', 'docs/slides.html', ...[...DECKS, ...ARCHIVED].map((d) => `${d}/index.html`)];
const cache = new Map();
const page = (f) => cache.get(f) || cache.set(f, read(f)).get(f);

/** 예제 코드와 스크립트 안의 주소는 링크가 아니다 */
const visible = (html) => html.replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, '');

/** 주소를 [파일, #뒤] 로. 저장소 밖이면 null */
function resolve(from, href) {
  const url = new URL(href.replace(/&amp;/g, '&'), `${ORIGIN}/${from}`);
  if (url.origin !== ORIGIN) return null;
  let file = decodeURIComponent(url.pathname).slice(1);
  if (file === '' || file.endsWith('/')) file += 'index.html';
  return [file, decodeURIComponent(url.hash.slice(1))];
}

/** 끊겼으면 이유를, 멀쩡하면 '' 을 돌려준다. 주소의 #/id 는 그 덱에 있는 장이어야 한다 */
function broken(from, href) {
  if (/^(?:data|mailto|javascript|blob):/.test(href)) return '';
  const hit = resolve(from, href);
  if (!hit) return '';
  const [file, hash] = hit;
  if (!exists(file)) return `${from} → ${href} (파일 없음)`;
  const slide = hash.replace(/^\//, '');
  if (!slide || (hash.startsWith('/') && /^\d+$/.test(slide))) return ''; // 장 번호 링크
  return page(file).includes(`id="${slide}"`) ? '' : `${from} → ${href} (${file} 에 #${slide} 가 없음)`;
}

test('저장소 안을 가리키는 링크와 그림이 모두 있다', () => {
  const bad = PAGES.flatMap((from) => [...visible(page(from)).matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => broken(from, m[1])));
  assert.deepStrictEqual(bad.filter(Boolean), []);
});

test('문서의 링크가 살아 있고 README 의 덱 표가 지금 목록과 같다', () => {
  const docs = ['README.md', 'workshop/README.md', 'github/README.md', 'film/README.md', 'agent-skills/skills/README.md'];
  const bad = docs.flatMap((from) => [...read(from).matchAll(/\]\(([^)\s]+)\)/g)].map((m) => broken(from, m[1].replace(/\/$/, '/index.html'))));
  assert.deepStrictEqual(bad.filter(Boolean), []);
  const md = read('README.md');
  for (const id of DECKS) assert.ok(md.includes(`[\`${id}/\`](${id}/)`), `README 의 덱 표에 ${id} 가 없다`);
  assert.ok(!/forChildren/.test(md), 'README 에 내린 덱이 남아 있다');
});

test('<head>, 실습 묶음, 사이트맵이 원본과 같다', () => {
  execFileSync('node', ['scripts/build-heads.js', '--check'], { cwd: ROOT, stdio: 'pipe' });
  execFileSync('node', ['scripts/build-zips.js', '--check'], { cwd: ROOT, stdio: 'pipe' });
  const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepStrictEqual(locs, [`${ORIGIN}/`, ...DECKS.map((d) => `${ORIGIN}/${d}/`)]);
  assert.match(read('robots.txt'), /^Sitemap: https:\/\/vibe-coding\.euiyun\.com\/sitemap\.xml$/m);
});

test('웹 아이콘이 원본과 같고, 손으로 쓴 페이지에도 걸려 있다', () => {
  assert.strictEqual(read('favicon.svg').trim(), icons.small(), 'npm run icons');
  const ico = fs.readFileSync(path.join(ROOT, 'favicon.ico')), touch = fs.readFileSync(path.join(ROOT, 'apple-touch-icon.png'));
  assert.deepStrictEqual(Array.from({ length: ico.readUInt16LE(4) }, (_, i) => ico[6 + 16 * i]), [16, 32, 48]);
  assert.deepStrictEqual([touch.readUInt32BE(16), touch.readUInt32BE(20)], [180, 180]);
  // 홈과 덱의 <head> 는 바로 위의 테스트가 본다
  for (const [f, up] of [['404.html', '/'], ['docs/slides.html', '../'], ['present/index.html', '../'], ['live/index.html', '../']])
    for (const line of icons.links(up).split('\n')) assert.ok(read(f).includes(line.trim()), `${f} 에 ${line.trim()} 이 없다`);
});

test('방문 기록은 공개 주소에서 열었을 때만 보낸다', () => {
  for (const f of ['index.html', ...DECKS.map((d) => `${d}/index.html`)]) {
    const html = page(f);
    assert.doesNotMatch(html, /<script[^>]+src="https:\/\/www\.googletagmanager/, `${f}: 어디서 열든 태그를 불러온다`);
    assert.match(html, /location\.hostname [!=]== ["']vibe-coding\.euiyun\.com["']/, `${f}: 주소를 확인하지 않는다`);
  }
});

test('덱마다 찾기 낱말, 걸리는 시간, 공유 카드가 있다', () => {
  for (const d of LIST) {
    for (const k of ['track', 'id', 'title', 'line', 'desc', 'find']) assert.ok(d[k], `${d.id}: ${k} 가 비었다`);
    assert.ok(d.min > 0, `${d.id}: min 이 없다`);
    assert.ok(exists(`og/${d.id}.png`), `${d.id}: 공유 카드가 없다. npm run og -- ${d.id}`);
  }
});

test('홈은 목록을 따로 적지 않고, 고른 덱으로만 보낸다', () => {
  const html = page('index.html');
  assert.match(html, /<script src="assets\/decks\.js"><\/script>/);
  for (const id of ARCHIVED) assert.doesNotMatch(visible(html), new RegExp(`href="${id}/`), `홈이 목록에서 뺀 ${id} 로 보낸다`);
  for (const id of ['film', 'use-cases', 'setup', 'intro', 'workshop', 'prompt', 'trust']) assert.match(visible(html), new RegExp(`href="${id}/`), `홈에 ${id} 로 가는 길이 없다`);
});

test('목록에서 뺀 덱의 주소는 합친 덱으로 넘어간다', () => {
  for (const id of ARCHIVED) {
    const html = page(`${id}/index.html`);
    assert.ok(!DECKS.includes(id));
    const [, to] = /<a href="\.\.\/([^"]*)"/.exec(html) || assert.fail(`${id}: 링크가 없다`);
    assert.ok(html.includes(`content="0; url=../${to}"`), `${id}: 자바스크립트가 꺼져 있어도 넘어가야 한다`);
    assert.ok(html.includes(`location.replace('../${to}')`), `${id}: 뒤로 가기에 걸리지 않게 넘어가야 한다`);
    const deck = to.split('/')[0];
    assert.ok(deck === '' || DECKS.includes(deck), `${id}: 지금 덱(${deck})으로 가야 한다`);
    assert.ok(html.includes(`<link rel="canonical" href="${ORIGIN}/${deck && `${deck}/`}">`), `${id}: 대표 주소가 새 덱이어야 한다`);
  }
  // 살아 있는 덱이 옛 덱으로 되돌려 보내면 안 된다
  for (const id of DECKS) {
    const back = [...visible(page(`${id}/index.html`)).matchAll(/href="\.\.\/([a-zA-Z-]+)\//g)].map((m) => m[1]).filter((x) => ARCHIVED.includes(x));
    assert.deepStrictEqual(back, [], `${id} 가 옛 덱으로 링크한다`);
  }
});

test('치트시트의 옛 주소는 새 사이트로 넘긴다', () => {
  const html = read('ui-ux/cheatsheet.html');
  const to = 'https://cheatsheets.euiyun.com/ui-ux/';
  assert.ok(html.includes(`<link rel="canonical" href="${to}">`));
  assert.ok(html.includes(`content="0; url=${to}"`), '자바스크립트가 꺼져 있어도 넘어가야 한다');
  assert.ok(html.includes(`<a href="${to}">`));
});

test('홈에 적은 "몇 쪽부터"가 실제 쪽수와 같다', () => {
  const { sectionsOf } = require('./site.js');
  const found = [...read('index.html').matchAll(/href="([\w-]+)\/#\/([\w-]+)">[^<]*<small>(\d+)쪽부터/g)];
  assert.ok(found.length > 0);
  for (const [, deck, id, n] of found) assert.strictEqual(sectionsOf(read(`${deck}/index.html`)).findIndex((s) => s.id === id) + 1, Number(n), `${deck}/#/${id}`);
});
