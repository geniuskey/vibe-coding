// 덱이 공용 템플릿을 같은 방식으로 쓰는지 확인한다.
// 덱마다 막대나 스타일을 따로 복사해 두면 모양과 위치가 다시 제각각이 된다.
const { test } = require('node:test');
const assert = require('node:assert');
const { DECKS, ARCHIVED, read, sectionsOf } = require('./site.js');

const OLD = ['use-cases'];                         // 내레이션 덱은 예전 템플릿 그대로다
const NEW = DECKS.filter((id) => id !== 'film' && !OLD.includes(id)); // film 은 WebGL 화면이라 템플릿을 쓰지 않는다

test('새 덱은 slides.css 와 slides.js 만 쓴다', () => {
  for (const id of NEW) {
    const html = read(`${id}/index.html`);
    const [head, body] = html.split('</head>');
    const at = (s) => head.indexOf(s);
    assert.ok(at('href="../assets/slides.css"') > 0, `${id}: slides.css 가 없다`);
    assert.ok(at('src="../assets/theme.js"') > head.lastIndexOf('</style>'), `${id}: theme.js 는 마지막 <style> 다음이어야 밝은 색을 만든다`);
    assert.ok(at('src="../assets/slides.js"') > at('src="../assets/theme.js"'), `${id}: slides.js 는 theme.js 다음이다`);
    assert.ok(body.indexOf('src="../vendor/reveal/reveal.js"') > 0, `${id}: 본문 끝에서 reveal.js 를 불러야 한다`);
    assert.doesNotMatch(html, /assets\/(?:deck|core)\.(?:js|css)/, `${id}: 예전 템플릿이 섞였다`);
    assert.doesNotMatch(body, /Reveal\.initialize\(/, `${id}: 시작은 slides.js 가 한다`);
  }
});

test('장마다 겹치지 않는 id, 제목, 해설이 있다', () => {
  for (const id of [...NEW.map((d) => `${d}/index.html`), 'docs/slides.html']) {
    const seen = new Set();
    for (const s of sectionsOf(read(id))) {
      assert.ok(s.id, `${id}: id 없는 장이 있다 (${s.html.slice(0, 80)})`);
      assert.ok(!seen.has(s.id), `${id}: id "${s.id}" 가 겹친다`);
      seen.add(s.id);
      assert.match(s.html, /<h[12][\s>]|data-title="/, `${id}#${s.id}: 제목이 없다`);
      assert.match(s.html, /<aside class="notes">\s*<p>/, `${id}#${s.id}: 해설이 없다. 폰에서는 해설이 본문이다`);
    }
    assert.ok(seen.size > 4, `${id}: 장을 읽지 못했다`);
  }
});

test('표지에는 장난감이, 끝에는 색 바탕이 있다', () => {
  const ctx = { window: {} };
  require('node:vm').runInNewContext(read('assets/decks.js'), ctx);
  for (const id of NEW) {
    const all = sectionsOf(read(`${id}/index.html`)), cover = all[0].html;
    assert.match(cover, new RegExp(`class="toy" data-toy="${id}"`), `${id}: 표지에 이 덱의 장난감이 없다`);
    assert.match(cover, /<p class="hint">/, `${id}: 만져 볼 수 있다는 말이 없다`);
    const min = cover.match(/· (\d+)분/);
    if (min) assert.strictEqual(Number(min[1]), ctx.window.SEMINAR_DECKS.find((d) => d.id === id).min, `${id}: 표지의 시간이 decks.js 와 다르다`);
    assert.ok(all.some((s) => /^<section[^>]*class="[^"]*\bflood\b[^>]*id="(?:end|done)"/.test(s.html)), `${id}: 마지막 장이 색 바탕이 아니다`);
  }
});

test('퀴즈에는 정답 하나와 답 털어놓는 말이 있다', () => {
  for (const file of [...NEW.map((d) => `${d}/index.html`), 'docs/slides.html']) {
    for (const s of sectionsOf(read(file)).filter((x) => /^<section[^>]*class="[^"]*\bask\b/.test(x.html))) {
      const opts = s.html.match(/class="opt[ "]|data-opt\b/g) || [];
      assert.ok(opts.length > 1, `${file}#${s.id}: 고를 것이 없다`);
      assert.strictEqual((s.html.match(/<[^>]*\bdata-yes\b/g) || []).length, 1, `${file}#${s.id}: 정답은 하나여야 한다`);
      assert.match(s.html, /<p class="tell" data-lead="[^"]+">\s*\S/, `${file}#${s.id}: 고르기 전과 후에 할 말이 있어야 한다`);
    }
  }
});

test('예전 템플릿 덱은 deck.js 를 Reveal 시작 전에 부른다', () => {
  for (const id of [...OLD, ...ARCHIVED]) {
    const html = read(`${id}/index.html`);
    const at = (s) => html.indexOf(s);
    assert.ok(at('href="../assets/deck.css"') > 0, `${id}: deck.css 가 없다`);
    const deck = at('src="../assets/deck.js"');
    assert.ok(deck > at('vendor/reveal/reveal.js"'), `${id}: deck.js 는 reveal.js 다음이어야 한다`);
    assert.ok(deck < html.indexOf('Reveal.initialize(', at('vendor/reveal/reveal.js"')), `${id}: deck.js 는 Reveal.initialize 앞이어야 한다`);
    const core = at('src="../assets/core.js"');
    if (core > 0) assert.ok(deck > core, `${id}: 접힌 장을 뺀 뒤 목차를 만들도록 deck.js 는 core.js 다음이어야 한다`);
    const head = html.split('</head>')[0];
    assert.ok(head.indexOf('src="../assets/theme.js"') > head.lastIndexOf('</style>'), `${id}: theme.js 가 마지막 <style> 보다 앞에 있다`);
  }
});

test('덱 안에서 공용 막대를 다시 만들지 않는다', () => {
  for (const id of [...NEW, ...OLD, ...ARCHIVED]) {
    const html = read(`${id}/index.html`);
    for (const own of [/id="(?:tocSelect|fullscreenBtn|homeBtn|themeBtn)"/, /class="(?:dl|book)-toolbar"/, /^\s*\.dl-(?:toolbar|btn)\b[^{]*\{/m]) {
      assert.doesNotMatch(html, own, `${id}: 공용 툴바를 덱 안에서 다시 정의했다 (${own})`);
    }
    if (NEW.includes(id)) assert.doesNotMatch(html, /class="dock(?:-bar|-note)?"/, `${id}: 아래 막대는 slides.js 가 만든다`);
  }
});

test('@keep-colors 주석의 짝이 맞는다', () => {
  for (const file of ['index.html', '404.html', 'docs/slides.html', ...[...NEW, ...OLD, ...ARCHIVED].map((d) => `${d}/index.html`)]) {
    const marks = read(file).match(/@keep-colors|@end-keep/g) || [];
    marks.forEach((m, i) => assert.strictEqual(m, i % 2 ? '@end-keep' : '@keep-colors', `${file}: 색 보호 주석의 짝이 안 맞는다`));
    assert.strictEqual(marks.length % 2, 0, `${file}: @end-keep 이 빠졌다`);
  }
});
