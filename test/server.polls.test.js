const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const server = require('../server.js');

let base;
before(async () => { await new Promise((r) => server.listen(0, r)); base = `http://localhost:${server.address().port}`; });
after(async () => { await new Promise((r) => server.close(r)); });
beforeEach(() => server.resetSession());

async function post(path, body) {
  const res = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return { status: res.status, body: await res.json() };
}
const pick = (voter, choice, more) => post('/qa/pick', { deck: 'trust', id: 'avg', voter, choice, ...more });

test('한 사람은 한 표이고, 마음을 바꾸면 마지막 것만 센다', async () => {
  await pick('a', 0);
  await pick('b', 2);
  const r = await pick('a', 2);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { votes: [0, 0, 2], told: false });
});

test('답을 열면 더 고를 수 없고, 다시 닫으면 고를 수 있다', async () => {
  await pick('a', 1);
  const open = await post('/qa/tell', { deck: 'trust', id: 'avg', on: true });
  assert.deepEqual(open.body, { votes: [0, 1], told: true });
  assert.equal((await pick('b', 1)).status, 409);
  await post('/qa/tell', { deck: 'trust', id: 'avg', on: false });
  assert.deepEqual((await pick('b', 1)).body, { votes: [0, 2], told: false });
});

test('늦게 들어온 사람도 지금까지의 표를 받고, 누가 골랐는지는 나가지 않는다', async () => {
  await pick('secret-voter', 3);
  const text = await (await fetch(base + '/qa/session')).text();
  assert.deepEqual(JSON.parse(text).polls, { 'trust/avg': { votes: [0, 0, 0, 1], told: false } });
  assert.ok(!text.includes('secret-voter'));
});

test('엉뚱한 요청은 받지 않는다', async () => {
  for (const bad of [{ deck: '없는덱' }, { id: '../x' }, { id: '' }, { choice: -1 }, { choice: 12 }, { choice: 1.5 }, { choice: '1' }, { voter: '' }]) {
    assert.equal((await pick('a', 1, bad)).status, 400, JSON.stringify(bad));
  }
  assert.equal((await post('/qa/tell', { deck: 'x', id: 'avg', on: true })).status, 400);
  assert.deepEqual((await (await fetch(base + '/qa/session')).json()).polls, {});
});

test('질문을 모두 지우면 퀴즈 표도 함께 비운다', async () => {
  await pick('a', 1);
  await post('/qa/clear', {});
  assert.deepEqual((await (await fetch(base + '/qa/session')).json()).polls, {});
});
