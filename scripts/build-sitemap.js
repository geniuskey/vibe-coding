#!/usr/bin/env node
/*
 * sitemap.xml 생성기 — `npm run sitemap`.
 * 목록은 assets/decks.js(단일 목록)에서 읽고, lastmod는 각 페이지 파일의 마지막 git 커밋 날짜
 * (커밋 안 된 변경이 있으면 오늘 날짜)로 채운다. 덱을 추가·수정한 뒤 다시 돌리면 된다.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://vibe-coding.euiyun.com';

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/decks.js'), 'utf8'), ctx);
const decks = ctx.window.SEMINAR_DECKS;

// [URL 경로, 원본 파일, priority]
const PRIORITY = { intro: '0.9', forChildren: '0.7', 'ai-map': '0.7', herdr: '0.7' };
const pages = [['/', 'index.html', '1.0']];
for (const d of decks) {
  pages.push([`/${d.id}/`, `${d.id}/index.html`, PRIORITY[d.id] || '0.8']);
  if (d.id === 'ui-ux') pages.push(['/ui-ux/cheatsheet.html', 'ui-ux/cheatsheet.html', '0.7']);
}

const now = new Date();
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
function lastmod(file) {
  const dirty = execFileSync('git', ['status', '--porcelain', '--', file], { cwd: ROOT, encoding: 'utf8' }).trim();
  if (dirty) return today;
  const d = execFileSync('git', ['log', '-1', '--format=%cs', '--', file], { cwd: ROOT, encoding: 'utf8' }).trim();
  return d || today;
}

const body = pages.map(([loc, file, priority]) => {
  if (!fs.existsSync(path.join(ROOT, file))) throw new Error(`sitemap: ${file} 이(가) 없습니다`);
  return `  <url>
    <loc>${ORIGIN}${loc}</loc>
    <lastmod>${lastmod(file)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${priority}</priority>
  </url>`;
}).join('\n');

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), xml);
console.log(`sitemap.xml — ${pages.length} URLs`);
