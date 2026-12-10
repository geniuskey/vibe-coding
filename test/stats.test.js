// GA4 응답을 홈에 쓸 숫자로 바꾸는 부분 — 사용자 수를 차원별로 더해 중복 집계하지 않는지 본다.
const { test } = require('node:test');
const assert = require('node:assert');
const { parse, requests } = require('../scripts/build-stats.js');

const row = (dims, vals) => ({ dimensionValues: dims.map((value) => ({ value })), metricValues: vals.map((value) => ({ value: String(value) })) });

test('총 사용자·조회수는 첫 보고서, 재방문자는 returning 행에서 읽는다', () => {
  const stats = parse([
    { rows: [row([], [2015, 20295])] },
    { rows: [row(['new'], [1500]), row(['returning'], [557])] },
  ]);
  assert.deepStrictEqual(stats, { visitors: 2015, pageviews: 20295, returning: 557 });
});

test('데이터가 없으면 0', () => {
  assert.deepStrictEqual(parse([{}, {}]), { visitors: 0, pageviews: 0, returning: 0 });
});

test('두 보고서 모두 시작일부터 오늘까지', () => {
  for (const r of requests('2026-10-30')) assert.deepStrictEqual(r.dateRanges, [{ startDate: '2026-10-30', endDate: 'today' }]);
});
