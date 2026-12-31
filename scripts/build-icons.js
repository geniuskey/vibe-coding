#!/usr/bin/env node
/*
 * 웹 아이콘 생성기 — `npm run icons`. 덱에 나오는 그 친구가 아래에서 고개를 내민다.
 *
 *   favicon.svg            브라우저 탭 (홈). 덱의 탭에는 build-heads.js 가 같은 얼굴에 덱 색을 입혀 <head> 에 바로 넣는다
 *   favicon.ico            SVG 아이콘을 모르는 브라우저, 검색 결과, <head> 에 아이콘을 적지 않은 페이지 (16, 32, 48픽셀)
 *   apple-touch-icon.png   아이폰과 아이패드의 홈 화면 (180픽셀)
 *
 * 탭에서는 겨우 16픽셀이라 두 눈이 뭉개지기 쉽다. 그래서 작은 얼굴은 눈과 몸을 픽셀 칸에 맞춰 벌려 두고,
 * 큰 얼굴만 toys.js 의 bot() 과 같은 비율로 그린다.
 * 모양을 고치면 VERSION 을 올리고 npm run icons → npm run heads. 브라우저가 옛 아이콘을 오래 기억하기 때문이다.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const VERSION = 2;
const HOME = '#D8F24A'; // 홈 첫 화면과 공유 카드의 색
const K = '#17130F', W = '#FFFDF8';

const eyes = (left, right, y, r, look) => [left, right].map((x) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${W}"/><circle cx="${x + look}" cy="${y - look}" r="${r / 2}" fill="${K}"/>`).join('');

/** 탭에서 보는 작은 얼굴. 16칸짜리 모눈에 맞췄다 */
const small = (color = HOME) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">'
  + '<clipPath id="a"><rect width="16" height="16" rx="3.5"/></clipPath><g clip-path="url(#a)">'
  + `<path fill="${color}" d="M0 0h16v16H0z"/><rect x="1" y="4" width="14" height="16" rx="4.3" fill="${K}"/>${eyes(4.5, 11.5, 9.5, 2.5, .5)}</g></svg>`;

/** 홈 화면에서 보는 큰 얼굴. 모서리는 기기가 깎으므로 round 는 .ico 에만 쓴다 */
const large = (round = 0) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180">'
  + `<clipPath id="a"><rect width="180" height="180" rx="${round}"/></clipPath><g clip-path="url(#a)"><path fill="${HOME}" d="M0 0h180v180H0z"/>`
  + `<g transform="translate(90 134) scale(1.18)"><rect x="-60" y="-84" width="120" height="162" rx="36" fill="${K}"/>${eyes(-25, 25, -30, 22, 5)}`
  + `<path d="M-9 12q9 7 18 0" fill="none" stroke="${W}" stroke-width="7" stroke-linecap="round"/></g></g></svg>`;

const uri = (svg) => 'data:image/svg+xml,' + svg.replace(/"/g, "'").replace(/[#<>%]/g, encodeURIComponent);

/** <head> 에 넣을 세 줄. color 를 주면 그 색을 입힌다 */
const links = (up, color) => `<link rel="icon" href="${up}favicon.ico" sizes="32x32">
  <link rel="icon" href="${color ? uri(small(color)) : `${up}favicon.svg?v=${VERSION}`}" type="image/svg+xml">
  <link rel="apple-touch-icon" href="${up}apple-touch-icon.png">`;

/** [크기, PNG] 여럿을 .ico 하나로 묶는다 */
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(images.length, 4);
  let at = head.length;
  images.forEach(([size, png], i) => {
    const o = 6 + 16 * i;
    head[o] = head[o + 1] = size; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(png.length, o + 8); head.writeUInt32LE(at, o + 12); at += png.length;
  });
  return Buffer.concat([head, ...images.map(([, png]) => png)]);
}

async function main() {
  const { chrome } = await import('../film/make/chrome.mjs'); // 보는 사람과 같은 브라우저로 점을 찍는다
  const b = await chrome({ width: 400, height: 400 });
  try {
    const png = async (svg, size) => Buffer.from(await b.run(`new Promise((ok, no) => {
      const i = new Image(); i.onerror = no; i.src = ${JSON.stringify(uri(svg))};
      i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = ${size}; c.getContext('2d').drawImage(i, 0, 0, ${size}, ${size}); ok(c.toDataURL('image/png').split(',')[1]); };
    })`), 'base64');
    const out = {
      'favicon.svg': small() + '\n',
      'favicon.ico': ico([[16, await png(small(), 16)], [32, await png(small(), 32)], [48, await png(large(40), 48)]]),
      'apple-touch-icon.png': await png(large(), 180),
    };
    for (const [name, data] of Object.entries(out)) { fs.writeFileSync(path.join(ROOT, name), data); console.log(`→ ${name}  ${(Buffer.byteLength(data) / 1024).toFixed(1)}KB`); }
  } finally { await b.close(); }
}

module.exports = { small, links };
if (require.main === module) main().then(() => process.exit(0), (e) => { console.error(e.message); process.exit(1); });
