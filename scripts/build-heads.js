#!/usr/bin/env node
/*
 * 홈과 덱의 <head> 공통 부분 생성기 — `npm run heads` (확인만: `npm run heads -- --check`).
 *
 * 제목·설명·공유 카드·구조화 데이터·공용 스타일 링크를 assets/decks.js 에서 읽어
 * 각 index.html 의 <!-- head:start --> 와 <!-- head:end --> 사이에 써 넣는다.
 * 그 페이지에만 쓰는 <style> 과 스크립트는 head:end 다음에 둔다. 이 스크립트는 그 밖의 곳을 건드리지 않는다.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { links: icons } = require('./build-icons.js');

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://vibe-coding.euiyun.com';
const SITE = '바이브 코딩 세미나';
const HOME = {
  title: `${SITE} — 말로 시켜 내 업무 도구를 만드는 법`,
  desc: '코드를 몰라도 AI에게 말로 시켜 내 업무 도구를 만들 수 있습니다. 설치부터 실습까지 세 단계와, 막혔을 때 그대로 복사해 쓰는 문장을 모았습니다.',
};
// 공유 카드의 판 번호 — 메신저가 옛 그림을 기억하므로, 카드를 다시 만들면 올린다. 하나만 다시 만들었으면 그 덱만 적는다
const OG_VERSION = { all: 6, film: 7 };
const card = (id) => OG_VERSION[id] || OG_VERSION.all;
const REGION = /<!-- head:start[\s\S]*?<!-- head:end -->/;

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/decks.js'), 'utf8'), ctx);

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const DECKS = ctx.window.SEMINAR_DECKS;
const LICENSE = 'https://creativecommons.org/licenses/by-nc/4.0/';
const AUTHOR = { '@type': 'Person', name: 'geniuskey', url: 'https://github.com/geniuskey' };
const PUBLISHER = { '@type': 'Organization', name: 'Euiyun Lab', url: 'https://euiyun.com' };

/* 홈과 덱이 함께 쓰는 부분. up 은 저장소 맨 위까지의 상대 경로, tab 은 탭 아이콘에 입힐 색 */
function meta({ title, desc, url, image, data, up, tab, color = '#0C0D11' }) {
  return `<!-- head:start — assets/decks.js 로 만든 부분. 고치려면 그 파일을 고치고 npm run heads -->
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <meta name="author" content="geniuskey">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${SITE}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="ko_KR">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="${color}"${color === '#0C0D11' ? '' : ' data-fixed'}>
  ${icons(up, tab)}
  <script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

function deckHead(d, html) {
  const stage = html.includes('assets/slides.css'); // 새 템플릿을 쓰는 덱만 덱 색과 표지 장난감을 받는다
  const film = d.id === 'film'; // 필름은 reveal 을 쓰지 않는다
  const url = `${ORIGIN}/${d.id}/`;
  const image = `${ORIGIN}/og/${d.id}.png?v=${card(d.id)}`;
  const title = `${d.title} — ${d.line}`;
  const data = {
    '@context': 'https://schema.org',
    '@type': 'PresentationDigitalDocument',
    name: d.title,
    headline: title,
    description: d.desc,
    url,
    image,
    inLanguage: 'ko',
    timeRequired: `PT${d.min}M`,
    author: AUTHOR,
    publisher: PUBLISHER,
    license: LICENSE,
    isBasedOn: d.basedOn, // 없으면 JSON 에서 빠진다
    isPartOf: { '@type': 'WebSite', name: SITE, url: `${ORIGIN}/` },
  };
  return `${meta({ title, desc: d.desc, url, image, data, up: '../', tab: d.color, color: film ? '#17130F' : stage ? d.color : undefined })}
  <script>
    window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', 'G-DXE9T8VSVP');
    if (location.hostname === 'vibe-coding.euiyun.com') { // 로컬과 미리보기에서 연 것은 방문으로 세지 않는다
      const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=G-DXE9T8VSVP'; document.head.append(s);
    }
  </script>
${film ? '' : `  <link rel="stylesheet" href="../vendor/reveal/reveal.css">
`}  <link rel="stylesheet" href="../vendor/fonts/pretendard.css">
  <link rel="stylesheet" href="../assets/qa.css">${stage ? `
  <link rel="stylesheet" href="../assets/toys.css">
  <style data-theme-skip>html:root { --c: ${d.color}; --c2: ${d.deep}; }</style>
  <script src="../assets/toys.js" defer></script>` : ''}
  <!-- head:end -->`;
}

// 홈은 방문 통계 스크립트를 따로 갖고 있다(index.html 맨 위)
function homeHead() {
  const url = `${ORIGIN}/`;
  const image = `${ORIGIN}/og-image.png?v=${card('home')}`;
  const data = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE,
    headline: HOME.title,
    description: HOME.desc,
    url,
    image,
    inLanguage: 'ko',
    author: AUTHOR,
    publisher: PUBLISHER,
    license: LICENSE,
    hasPart: DECKS.map((d) => ({ '@type': 'PresentationDigitalDocument', name: d.title, url: `${ORIGIN}/${d.id}/` })),
  };
  return `${meta({ ...HOME, url, image, data, up: '' })}
  <link rel="stylesheet" href="vendor/fonts/pretendard.css">
  <link rel="stylesheet" href="assets/home-fonts.css">
  <!-- head:end -->`;
}

const check = process.argv.includes('--check');
const pages = [['index.html', homeHead], ...DECKS.map((d) => [`${d.id}/index.html`, (html) => deckHead(d, html)])];
let stale = 0;
for (const [name, make] of pages) {
  const file = path.join(ROOT, name);
  if (!fs.existsSync(file)) { console.warn(`아직 없음: ${name}`); continue; }
  const html = fs.readFileSync(file, 'utf8');
  if (!REGION.test(html)) continue;
  const next = html.replace(REGION, () => make(html));
  if (next === html) continue;
  stale++;
  if (check) console.log(`다시 만들어야 함: ${name}`);
  else { fs.writeFileSync(file, next); console.log(`→ ${name}`); }
}
if (check && stale) process.exit(1);
if (!stale) console.log('모든 <head> 가 최신입니다.');
