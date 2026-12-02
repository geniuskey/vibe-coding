// 모든 덱이 공용 템플릿(툴바 · 테마)을 같은 방식으로 쓰는지 확인한다.
// 덱마다 메뉴를 따로 복사해 두면 라벨과 위치가 다시 제각각이 된다.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/decks.js'), 'utf8'), sandbox);
// film 은 WebGL 영상이라 reveal 템플릿을 쓰지 않는다
const DECKS = sandbox.window.SEMINAR_DECKS.map((d) => d.id).filter((id) => id !== 'film');
const read = (id) => fs.readFileSync(path.join(ROOT, id, 'index.html'), 'utf8');

test('every deck loads the shared toolbar before Reveal starts', () => {
  for (const id of DECKS) {
    const html = read(id);
    const at = (s) => html.indexOf(s);
    assert.ok(at('href="../assets/deck.css"') > 0, `${id}: assets/deck.css 가 없다`);
    const deck = at('src="../assets/deck.js"');
    assert.ok(deck > at('vendor/reveal/reveal.js"'), `${id}: deck.js 는 reveal.js 다음이어야 한다`);
    // 본문 예제 코드에도 Reveal.initialize() 가 나오므로 실제 스크립트 다음의 호출만 본다
    assert.ok(deck < html.indexOf('Reveal.initialize(', at('vendor/reveal/reveal.js"')), `${id}: deck.js 는 Reveal.initialize 앞이어야 한다`);
    const core = at('src="../assets/core.js"');
    if (core > 0) assert.ok(deck > core, `${id}: 접힌 장을 뺀 뒤 목차를 만들도록 deck.js 는 core.js 다음이어야 한다`);
  }
});

test('theme.js comes after the last <style> in <head>', () => {
  for (const id of DECKS) {
    const head = read(id).split('</head>')[0];
    const theme = head.indexOf('src="../assets/theme.js"');
    assert.ok(theme > 0, `${id}: <head> 에 theme.js 가 없다`);
    assert.ok(theme > head.lastIndexOf('</style>'), `${id}: theme.js 가 마지막 <style> 보다 앞에 있다`);
  }
});

test('no deck brings back its own toolbar', () => {
  for (const id of DECKS) {
    const html = read(id);
    for (const own of [/id="(?:tocSelect|fullscreenBtn|homeBtn|themeBtn)"/, /class="(?:dl|book)-toolbar"/, /^\s*\.dl-(?:toolbar|btn)\b[^{]*\{/m]) {
      assert.doesNotMatch(html, own, `${id}: 공용 툴바를 덱 안에서 다시 정의했다 (${own})`);
    }
  }
});

test('@keep-colors blocks are closed', () => {
  const pages = DECKS.map((id) => [id, read(id)]);
  pages.push(['cheatsheet', fs.readFileSync(path.join(ROOT, 'ui-ux/cheatsheet.html'), 'utf8')]);
  for (const [id, html] of pages) {
    const marks = html.match(/@keep-colors|@end-keep/g) || [];
    marks.forEach((m, i) => assert.strictEqual(m, i % 2 ? '@end-keep' : '@keep-colors', `${id}: 색 보호 주석의 짝이 안 맞는다`));
    assert.strictEqual(marks.length % 2, 0, `${id}: @end-keep 이 빠졌다`);
  }
});
