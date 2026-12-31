// 필름의 대본(film/script.js)이 앞뒤가 맞는지, 거기서 나온 것들(장면 목록, 소리, 글꼴)이 대본과 같은지 확인한다.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const { ROOT, LIST, read } = require('./site.js');

require('../film/script.js');
const { FILM } = globalThis;
const lines = FILM.scenes.flatMap((s) => Object.values(s.lines).map((l) => ({ ...l, name: `${s.id}.${l.key}`, beats: s.beats })));
const DRAWN = ['act1.js', 'act2.js', 'act3.js', 'act4.js', 'draw.js', 'stage.js', 'web.js'];

/** m4a 의 길이(초). moov 안의 mvhd 에 적혀 있다 */
function seconds(file) {
  const b = fs.readFileSync(path.join(ROOT, file)), at = b.indexOf('mvhd') + 4;
  assert.ok(at > 4, `${file}: 소리 파일이 아니다`);
  return b.readUInt32BE(at + 16) / b.readUInt32BE(at + 12);
}

test('장면이 빈틈없이 이어지고, 적은 시각은 모두 그 장면 안에 있다', () => {
  let now = 0;
  for (const s of FILM.scenes) {
    assert.strictEqual(s.start, now, `${s.id}: 시작이 앞 장면의 끝이 아니다`);
    now += s.beats;
    for (const [k, v] of Object.entries(s.at)) for (const t of [].concat(v)) assert.ok(t >= 0 && t <= s.beats, `${s.id}.at.${k}: ${t} 박은 장면 밖이다`);
    for (const l of Object.values(s.lines)) assert.ok(l.at >= 0 && l.at < s.beats, `${s.id}.${l.key}: ${l.at} 박은 장면 밖이다`);
    assert.ok(s.see && s.pic > 0 && s.pic < s.beats, `${s.id}: 목록에 쓸 지문과 그림이 없다`);
  }
  assert.strictEqual(now, FILM.beats);
  const min = LIST.find((d) => d.id === 'film').min;
  assert.strictEqual(Math.round(FILM.seconds / 60), min, `decks.js 에 ${min}분이라고 적었는데 ${FILM.seconds}초다`);
});

test('다 치고, 다 말하고, 다 읽은 다음에 사라진다', () => {
  for (const l of lines) {
    if (l.who === 'me') {
      assert.ok(l.send >= l.full - 1e-9, `${l.name}: 다 치기(${l.full}) 전에 보낸다(${l.send})`);
      assert.ok(l.out > l.send, `${l.name}: 보내기 전에 사라진다`);
    }
    assert.ok(l.out > l.full, `${l.name}: 다 나오기(${l.full}) 전에 사라진다(${l.out})`);
    // 처음 나온 때부터 1초에 열두 글자보다 빨리 읽게 하지 않는다
    const letters = l.text.replace(/[\s….,!?]/g, '').length, shown = (l.out - l.at) * FILM.BEAT;
    assert.ok(letters / shown <= 12, `${l.name}: ${letters}글자를 ${shown.toFixed(1)}초 만에 읽어야 한다`);
  }
});

test('이야기 속 숫자가 서로 맞는다', () => {
  const { LIMIT, LOST, TEMP, LAST, NEXT } = FILM.data;
  assert.deepStrictEqual([TEMP.length, LAST.length, NEXT.length], [12, 12, 12]);
  assert.deepStrictEqual(TEMP.map((t, i) => (t > LIMIT ? i + 1 : 0)).filter(Boolean), [LOST], '뜨거운 것은 빠졌던 그 설비 하나여야 한다');
  assert.ok([...LAST, ...NEXT].every((t) => t <= LIMIT), '지난주와 마지막 금요일은 모두 정상이다');
  const all = lines.map((l) => l.text).join('\n');
  assert.ok(all.includes(`${TEMP[LOST - 1]}℃`), '자막의 온도가 자료와 다르다');
  assert.ok(all.includes(`${LIMIT}도 넘는 설비만 빨갛게`) && all.includes(`${LIMIT}도 넘으면 빨갛게`));
});

test('한글은 자판을 누르는 차례대로 완성된다', () => {
  assert.deepStrictEqual(FILM.typed('하나'), ['ㅎ', '하', '한', '하나']);
  assert.deepStrictEqual(FILM.typed('줘'), ['ㅈ', '주', '줘']);
  assert.deepStrictEqual(FILM.typed('넣어'), ['ㄴ', '너', '넣', '넣ㅇ', '넣어']);
  for (const l of lines) if (l.keys) assert.strictEqual(l.keys.at(-1), l.text, `${l.name}: 마지막 글쇠 뒤에 글이 다르다`);
});

test('장면 목록과 소리가 대본에서 나온 그대로다', () => {
  execFileSync('node', ['film/make/page.mjs', '--check'], { cwd: ROOT, stdio: 'pipe' });
  const rest = seconds('film/film.m4a') - FILM.seconds; // 마지막 울림이 잦아들 만큼 조금 더 길다
  assert.ok(rest >= 0 && rest < 3, `소리가 대본보다 ${rest.toFixed(1)}초 길다. film/make/score.py 를 다시 돌린다`);
  assert.ok(seconds('film/end.m4a') > 3);
});

test('화면에 그리는 글자가 웹폰트에 모두 있다', () => {
  // 하나라도 없으면 그 글자만 다른 글꼴로 나온다 (누르는 중간의 ㅍ, 봬, ℃ 처럼)
  const has = new Set();
  for (const [, range] of read('vendor/fonts/pretendard.css').matchAll(/font-family:'Pretendard'[^}]*unicode-range:([^;}]+)/g)) {
    for (const part of range.split(',')) { const [a, b = a] = part.trim().slice(2).split('-').map((x) => parseInt(x, 16)); for (let c = a; c <= b; c++) has.add(c); }
  }
  const strings = DRAWN.flatMap((f) => [...read(`film/${f}`).replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '').matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map((m) => m[1]));
  const need = [...lines.flatMap((l) => [l.text, ...(l.keys || [])]), ...FILM.scenes.map((s) => s.title + s.see), FILM.data.NAME, FILM.data.NAME2, ...strings].join('');
  const missing = [...new Set(need)].filter((c) => c > ' ' && !has.has(c.codePointAt(0)));
  assert.deepStrictEqual(missing, [], 'python3 scripts/build-fonts.py 로 글꼴을 다시 만든다');
});

test('발표자가 보낸 박을 청중이 그대로 받는다', () => {
  // live.js 는 장 번호 자리에 박과 재생 여부를 실어 보낸다
  const player = { mode: 'poster', beat: 0, sync() {}, follow() {} };
  const page = { window: { PLAYER: player, FILM }, setInterval() {}, setTimeout() {}, clearTimeout() {} };
  vm.runInNewContext(read('film/live.js'), page);
  const { Reveal } = page.window, sent = () => JSON.parse(JSON.stringify(player.read(Reveal.getIndices().h)));
  assert.strictEqual(sent(), null, '시작 전');
  for (const [mode, beat] of [['pause', 0], ['play', 3.9], ['play', 217.125], ['pause', 300.06], ['end', 480]]) {
    Object.assign(player, { mode, beat });
    const got = sent();
    assert.strictEqual(got.go, mode === 'play', mode);
    assert.ok(Math.abs(got.b - Math.min(beat, FILM.beats)) <= 1 / 16, `${mode} ${beat} → ${got.b}`);
  }
});
