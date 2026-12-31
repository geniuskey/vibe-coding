// 테스트가 함께 쓰는 도우미 — 덱 목록과 파일 읽기
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/decks.js'), 'utf8'), sandbox);

const LIST = JSON.parse(JSON.stringify(sandbox.window.SEMINAR_DECKS));
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

/** 덱의 장을 [{ id, html }] 로. 새 템플릿은 장을 겹쳐 쓰지 않는다 */
function sectionsOf(html) {
  const body = html.slice(html.indexOf('<div class="slides">'));
  return [...body.matchAll(/<section\b([^>]*)>([\s\S]*?)<\/section>/g)].map((m) => ({ id: (/\bid="([^"]+)"/.exec(m[1]) || [])[1], html: m[0] }));
}

module.exports = {
  ROOT, LIST, read, sectionsOf,
  DECKS: LIST.map((d) => d.id),
  ARCHIVED: ['debugging', 'orchestration', 'knowledge', 'verification', 'security', 'automation', 'ai-map'],
  exists: (file) => fs.existsSync(path.join(ROOT, file)),
};
