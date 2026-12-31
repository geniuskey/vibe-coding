// 덱과 강사용 문서에 적은 정답을 연습 파일에서 다시 계산해 맞춰 본다.
// 숫자를 확인하라고 가르치는 자료라서, 데이터나 글 한쪽만 고치면 여기서 걸려야 한다.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { ROOT, read } = require('./site.js');

const DATA = 'workshop/data/';
const csv = (file) => {
  const [head, ...rows] = read(file).replace(/^\uFEFF/, '').trim().split(/\r?\n/).map((l) => l.split(','));
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
};
const sum = (list) => list.reduce((a, b) => a + Number(b), 0);
const mean = (list) => sum(list) / list.length;
const group = (rows, key) => Object.groupBy ? Object.groupBy(rows, (r) => r[key]) : rows.reduce((o, r) => ((o[r[key]] = o[r[key]] || []).push(r), o), {});
/** 태그를 지운 글. 그림 안의 글자도 들어 있다 */
const text = (file) => read(file).replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const DECK = text('workshop/index.html'), GUIDE = read('workshop/README.md').replace(/\*\*/g, '');
const says = (where, name, ...parts) => parts.forEach((p) => assert.ok(where.includes(p), `${name}: "${p}" 가 글에 없다`));

test('대시보드: 런 수와 장비별 실패율', () => {
  const rows = csv(DATA + 'fab_runs.csv');
  const fail = rows.filter((r) => r.result === 'fail').length, abort = rows.filter((r) => r.result === 'abort').length;
  const pct = (n, all) => (100 * n / all).toFixed(1) + '%';
  const rate = Object.entries(group(rows, 'tool_id')).map(([id, list]) => [id, list.filter((r) => r.result === 'fail').length / list.length]).sort((a, b) => b[1] - a[1]);
  says(GUIDE, '강사용 문서', `${rows.length}런, 실패 ${fail}건(${pct(fail, rows.length)})`, `중단 ${abort}건까지 넣으면 ${pct(fail + abort, rows.length)}`, `${rate[0][0]}가 ${(rate[0][1] * 100).toFixed(1)}%`);
  says(DECK, '워크숍', `실패 ${fail}건에 중단(abort) ${abort}건을 넣으면 실패율은 ${pct(fail + abort, rows.length)}`);
  // 같은 화면을 홈과 워크숍이 저마다 그려 놓았다
  for (const [file, n] of [['index.html', 4], ['workshop/index.html', 6]]) {
    const t = file.startsWith('workshop') ? DECK : text(file);
    says(t, file, String(rows.length), pct(fail, rows.length));
    for (const [id, r] of rate.slice(0, n)) assert.match(t, new RegExp(`${id} (?:[A-Z]+-\\d+ )*[\\d.% ]*${(r * 100).toFixed(1).replace('.', '\\.')}%`), `${file}: ${id} 는 ${(r * 100).toFixed(1)}% 다`);
  }
});

test('측정 리포트, 관리도, 변하기 시작한 날', () => {
  const thick = csv(DATA + 'thickness.csv');
  const lots = Object.entries(group(thick, 'lot_id')).map(([id, l]) => [id, mean(l.map((r) => r.thickness_nm))]).sort((a, b) => b[1] - a[1]);
  const rest = lots.slice(1).map((l) => l[1]);
  says(GUIDE, '강사용 문서', `${thick.length}줄. ${lots[0][0]}이 ${lots[0][1].toFixed(1)}nm, 나머지는 ${Math.min(...rest).toFixed(1)}~${Math.max(...rest).toFixed(1)}nm`);
  says(DECK, '워크숍', `답은 ${lots[0][0]}입니다`, `평균 ${lots[0][1].toFixed(1)}nm`, `${Math.min(...rest).toFixed(1)}~${Math.max(...rest).toFixed(1)}nm`, String(thick.length));

  const spc = csv(DATA + 'spc.csv').map((r) => Number(r.value));
  const m = mean(spc), sd = Math.sqrt(sum(spc.map((v) => (v - m) ** 2)) / (spc.length - 1)), sdP = Math.sqrt(sum(spc.map((v) => (v - m) ** 2)) / spc.length);
  const upper = [sd, sdP].map((s) => (50 + 3 * s).toFixed(2)); // 표본과 모집단 표준편차 어느 쪽이든 같은 답이어야 실습이 된다
  const out = spc.map((v, i) => [i + 1, v]).filter(([, v]) => v > 50 + 3 * sdP || v < 50 - 3 * sdP);
  assert.deepStrictEqual(out.map((o) => o[0]), [24], '관리선을 넘는 점은 하나여야 한다');
  says(DECK, '워크숍', `24번째는 ${out[0][1].toFixed(2)}로`, `데이터 평균(${m.toFixed(2)})`);
  assert.ok(upper.some((u) => DECK.includes(u)) && upper.some((u) => GUIDE.includes(u)), `위 관리선은 ${upper.join(' 또는 ')} 이다`);
  assert.ok(spc.slice(34, 44).every((v) => v > 50), '35~44번째는 모두 중심선 위여야 한다');

  const days = Object.entries(group(csv(DATA + 'trend.csv'), 'date')).map(([d, l]) => [d, mean(l.map((r) => r.cd_nm)).toFixed(1)]);
  const from = days.findIndex(([d]) => d === '2026-07-08');
  says(DECK, '워크숍', `8일부터는 ${days.slice(from).map((d) => d[1]).join(', ')}입니다`);
  says(GUIDE, '강사용 문서', `7월 8일. 하루 평균 45.0 → ${days.slice(from).map((d) => d[1]).join(', ')}`);
  assert.ok(days.slice(0, from).every(([, v]) => Math.abs(v - 45) < 0.35), '7일까지는 45.0 안팎이어야 한다');
});

test('웨이퍼 맵: 채점기의 답과 전후 비교', () => {
  const boss = csv(DATA + 'boss/boss_wafermap.csv').map((r) => ({ x: +r.die_x, y: +r.die_y, bin: +r.bin }));
  const bad = boss.filter((d) => d.bin !== 1);
  const bins = Object.entries(group(bad, 'bin')).map(([b, l]) => [b, l.length]).sort((a, b) => b[1] - a[1]);
  const q = (d) => (d.x === 0 || d.y === 0 ? null : d.y > 0 ? (d.x > 0 ? 'Q1' : 'Q2') : d.x < 0 ? 'Q3' : 'Q4');
  const rate = Object.entries(group(boss.map((d) => ({ q: q(d), bad: d.bin !== 1 })).filter((d) => d.q), 'q')).map(([k, l]) => [k, 100 * l.filter((d) => d.bad).length / l.length]).sort((a, b) => b[1] - a[1]);
  says(GUIDE, '강사용 문서', `| 다이 수 | ${boss.length} |`, `| 수율 | ${(100 * (boss.length - bad.length) / boss.length).toFixed(1)}%`, `${bins[0][0]}번 (${bins[0][1]}개)`, `(7번 빈, ${bins.find((b) => b[0] === '7')[1]}개)`, `${rate[0][0]} (왼쪽 아래, ${rate[0][1].toFixed(1)}%)`);

  // 가장 많은 불량이 정말 가장자리에 몰려 있는지
  const far = (d) => Math.hypot(d.x, d.y), rim = Math.max(...boss.map(far)), most = bad.filter((d) => String(d.bin) === bins[0][0]);
  assert.ok(most.filter((d) => far(d) > rim * 0.8).length / most.length > 0.9, `${bins[0][0]}번 빈은 가장자리 띠여야 한다`);
  // 채점기는 정답을 해시로만 들고 있다
  const fnv = (v) => [...String(v)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0, 0x811c9dc5);
  const right = [boss.length, (100 * (boss.length - bad.length) / boss.length).toFixed(1), bins[0][0], 'edge', rate[0][0]];
  const held = [...read(DATA + 'boss/boss.html').matchAll(/data-a="(\d+)"/g)].map((m) => Number(m[1]));
  assert.deepStrictEqual(held, right.map(fnv), `채점기의 정답이 데이터와 다르다: ${right}`);

  const a = new Map(csv(DATA + 'wafermap_A.csv').map((r) => [`${r.die_x},${r.die_y}`, r.bin])), b = csv(DATA + 'wafermap_B.csv');
  const fresh = b.filter((r) => r.bin !== '1' && a.get(`${r.die_x},${r.die_y}`) === '1').length, back = b.filter((r) => r.bin === '1' && a.get(`${r.die_x},${r.die_y}`) !== '1').length;
  says(GUIDE, '강사용 문서', `새 불량 ${fresh}개`, `되살아난 다이 ${back}개`);
  says(DECK, '워크숍', `겹쳐 보면 ${fresh}개가`);
});

test('내 업무 도구의 연습 파일', () => {
  const y = csv(DATA + 'yield.csv'), b = y.filter((r) => r.product === 'B');
  const before = mean(b.filter((r) => r.date < '2026-06-22').map((r) => r.yield_pct)), after = mean(b.filter((r) => r.date >= '2026-06-22').map((r) => r.yield_pct));
  assert.deepStrictEqual([y.length, Math.round(before), Math.round(after)], [80, 92, 89]);
  says(DECK, '워크숍', '80줄이고, B 제품이 6월 22일 주부터 92% 안팎에서 89% 안팎으로');

  // 슬라이드 덱이 같은 파일로 보고서를 만든다
  const avg = (p, key, from, to) => mean(y.filter((r) => r.product === p && r.date >= from && r.date < to).map((r) => r[key]));
  const [cut, end] = ['2026-06-22', '2027'], of = (p, key) => [avg(p, key, '', cut), avg(p, key, cut, end)].map((v) => v.toFixed(1));
  const [B, A, bin] = [of('B', 'yield_pct'), of('A', 'yield_pct'), of('B', 'bin4')], deck = text('making-slides/index.html');
  says(deck, '슬라이드', `B제품 평균 ${B.join('% → ')}%, A제품 ${A.join('% → ')}%. 4번 빈은 로트마다 ${bin.join('개 → ')}개`, `로트 평균 ${B.join('에서 ')}`, `B제품 평균은 ${B[0]}%에서 ${B[1]}%가 됐고`);
  says(deck, '슬라이드', `수율이 ${(avg('B', 'yield_pct', '', cut) - avg('B', 'yield_pct', cut, end)).toFixed(1)}%p 떨어졌다`, `4번 빈이 ${(avg('B', 'bin4', cut, end) / avg('B', 'bin4', '', cut)).toFixed(1)}배가 됐다`);
  for (const other of ['bin2', 'bin3', 'bin5', 'bin6', 'bin7', 'bin8']) assert.ok(Math.abs(avg('B', other, cut, end) - avg('B', other, '', cut)) < 1.5, `"나머지 불량은 거의 그대로"인데 ${other} 가 달라졌다`);

  const late = csv(DATA + 'pm_assets.csv').map((r) => [r.asset_id, Math.round((Date.parse('2026-07-01') - Date.parse(r.last_pm)) / 864e5) - r.pm_interval_days]).filter((r) => r[1] >= 0).sort((p, n) => n[1] - p[1]);
  assert.strictEqual(late.at(-1).join(), 'ETCH-02,0', 'ETCH-02 는 기한이 딱 그날이어야 한다');
  says(DECK, '워크숍', late.slice(0, -1).map(([id, d]) => `${id}(${d}일)`).join(', ') + '가 기한을 넘겼습니다');

  const log = read(DATA + 'tool.log').trim().split('\n'), count = (lv) => log.filter((l) => l.includes(`[${lv}]`)).length;
  says(DECK, '워크숍', `${log.length.toLocaleString('en')}줄 가운데 ERROR ${count('ERROR')}줄, WARN ${count('WARN')}줄`);
  const pg = log.filter((l) => l.includes('[ERROR]') && l.includes('PG-2')).map((l) => l.slice(12, 17)).filter((t) => t >= '02:00' && t < '04:00');
  says(GUIDE, '강사용 문서', `PG-2 응답 없음 ${pg.join(', ')}`);

  const spec = read(DATA + 'specs/etch_spec.md');
  assert.match(spec, /공정 압력 \| 55 ± 5 mTorr/);
  assert.strictEqual((spec.split('## 3.')[0].match(/^\| (?!항목|-)/gm) || []).length, 6, '규격은 여섯 항목이어야 한다');
  assert.match(spec, /120 mTorr를 초과하면/);
  assert.match(read(DATA + 'specs/safety_spec.md'), /100 mTorr/);
  assert.strictEqual((read(DATA + 'manual.txt').match(/\[경고\]/g) || []).length, 4, '매뉴얼의 경고는 네 건이어야 한다');
});

test('실습 3: 고장 난 차트를 고친 모습', () => {
  const lots = [...read(DATA + 'buggy_yield.html').matchAll(/lot: 'LOT-(\d+)', yield: ([\d.]+)/g)].map((m) => [m[1], Number(m[2])]);
  says(DECK, '워크숍', lots.filter((l) => l[1] < 90).map((l) => l[0]).join(', ') + '번 막대만 빨갛다');
  const chart = read('workshop/index.html').match(/aria-label="로트별 수율 막대 차트[\s\S]*?<\/svg>/)[0];
  assert.deepStrictEqual([...chart.matchAll(/>(\d\d\.\d)</g)].map((m) => Number(m[1])), lots.map((l) => l[1]), '정답 그림의 값이 연습 파일과 다르다');
});

test('레시피: 엑셀 요약과 주간 가동률', () => {
  const days = ['mon', 'tue', 'wed', 'thu', 'fri'].map((d) => csv(`${DATA}weekly/${d}.csv`));
  for (const { equipment_id: id } of days[0]) says(DECK, '워크숍', `${id} ${days.map((d) => Number(d.find((r) => r.equipment_id === id).uptime_pct).toFixed(1)).join(' ')}`);
  const low = days.flatMap((d, i) => d.map((r) => ({ ...r, day: '월화수목금'[i] }))).sort((a, b) => a.uptime_pct - b.uptime_pct)[0];
  says(GUIDE, '강사용 문서', `${low.day}요일 ${low.equipment_id}. 가동률 ${low.uptime_pct}%, 에러 ${low.error_count}건`);

  const cells = [...sheet(DATA + 'lot_summary.xlsx', 'xl/worksheets/sheet1.xml').matchAll(/<row [^>]*>([\s\S]*?)<\/row>/g)].map((r) => [...r[1].matchAll(/<c [^>]*>(?:<is><t[^>]*>|<v>)([^<]*)/g)].map((c) => c[1]));
  const [head, ...rows] = cells, col = (re) => head.findIndex((h) => re.test(h));
  const [p, yl, df] = [col(/product|제품/i), col(/yield|수율/i), col(/defect|결함/i)];
  assert.ok(p >= 0 && yl >= 0 && df >= 0, `열 이름이 바뀌었다: ${head}`);
  for (const [name, list] of Object.entries(rows.reduce((o, r) => ((o[r[p]] = o[r[p]] || []).push(r), o), {}))) {
    const [n, avg, bad] = [list.length, mean(list.map((r) => r[yl])).toFixed(1), sum(list.map((r) => r[df]))];
    says(DECK, '워크숍', `${name} ${n} ${avg}% ${bad}`);
    says(GUIDE, '강사용 문서', `${name} ${n}로트 ${avg}%`);
  }
});

test('프롬프트 덱의 고장 난 수율 보고서', () => {
  // 실습의 고장이라 일부러 엑셀 방식(EUC-KR)으로 저장했고, 쉼표가 든 숫자는 따옴표로 묶여 있다
  const [head, ...rows] = new TextDecoder('euc-kr').decode(fs.readFileSync(path.join(ROOT, 'prompt/lab/lots.csv'))).trim().split(/\r?\n/).map((l) => [...l.matchAll(/"([^"]*)"|([^,]+)/g)].map((m) => m[1] ?? m[2]));
  const at = (re) => head.findIndex((h) => re.test(h)), num = (s) => Number(s.replace(/,/g, ''));
  const [id, inn, good] = [at(/랏|로트/), at(/투입/), at(/양품/)];
  assert.ok(id >= 0 && inn >= 0 && good >= 0, `열 이름이 바뀌었다: ${head}`);
  const deck = text('prompt/index.html');
  const total = (100 * sum(rows.map((r) => num(r[good]))) / sum(rows.map((r) => num(r[inn])))).toFixed(1);
  const low = rows.filter((r) => num(r[good]) / num(r[inn]) < 0.9).map((r) => r[id].slice(-2));
  says(deck, '프롬프트', `빨간 줄은 ${low.join(', ')}번 셋 이어야 합니다`, `다 고치면 ${total}% 입니다`, `${total}%가 나오게 해 줘`);
  assert.strictEqual(rows.length, 12);
  const y = rows.map((r) => ({ no: r[id].slice(-2), id: r[id], pct: 100 * num(r[good]) / num(r[inn]) })), least = [...y].sort((a, b) => a.pct - b.pct);
  for (const r of [...y.slice(0, 3), ...least.slice(0, 3)]) assert.match(deck, new RegExp(`${r.id} [가-힣 ]+ ${r.pct.toFixed(1)}%`), `표의 ${r.id} 는 ${r.pct.toFixed(1)}% 다`);
  says(deck, '프롬프트', `원본 12줄, 표 ${rows.filter((r) => !/,/.test(r[inn])).length}줄`);
  says(text('trust/index.html'), '검증', `가장 낮은 값 ${least[0].pct.toFixed(1)}% lots.csv ${y.indexOf(least[0]) + 2}번째 줄`);
  // "1,120" 을 1 로 읽는 상태. 그럴듯한 오답이라 덱에서 따로 짚는다
  const half = (100 * sum(rows.map((r) => parseInt(r[good], 10))) / sum(rows.map((r) => parseInt(r[inn], 10)))).toFixed(1);
  says(deck, '프롬프트', `전체 수율 ${half}%. 끝난 걸까요?`, `가장 위험한 숫자가 ${half}%입니다`);
  assert.strictEqual(rows.filter((r) => parseInt(r[good], 10) / parseInt(r[inn], 10) < 0.9).length, 2, '반만 고치면 빨간 줄은 둘이다');
  says(text('intro/index.html'), '입문', `${total}%입니다. 로트 12개`);
});

test('메모 150개에서 흔들림 찾기', () => {
  const { files, FOUND } = require('../context/make-memos.js'), all = files(), deck = text('context/index.html');
  const chars = all.reduce((n, f) => n + f.data.toString().length, 0), word = all.filter((f) => f.data.includes('진동')).length;
  const at = FOUND.map(([d, eq]) => all.findIndex((f) => f.name === `2026-${d}_${eq}.txt`)), part = [0, 1, 2].map((k) => at.filter((i) => Math.floor(i / 50) === k).length);
  const by = Object.entries(group(FOUND.map((f) => ({ eq: f[1] })), 'eq')).map(([eq, l]) => [eq, l.length]).sort((a, b) => b[1] - a[1]);
  assert.strictEqual(all.length, 150);
  assert.ok(at.every((i) => i >= 0), '정답 메모가 묶음에 있어야 한다');
  says(deck, '긴 작업', `메모 ${chars.toLocaleString('en')}자가`, `흔들림 ${FOUND.length}개: ${by.map((b) => b.join(' ')).join(', ')}`, `“진동”이 들어간 메모 ${word}개를 찾았습니다`);
  part.forEach((n, k) => says(deck, '긴 작업', `${k * 50 + 1}~${k * 50 + 50}번에서 ${n}줄`));
  for (const [d, eq] of FOUND) says(deck, '긴 작업', `${eq} ${d}`);
});

test('스킬 덱의 측정 리포트', () => {
  const dir = 'agent-skills/skills/', rows = ['CVD-03_0714', 'CVD-03_0715', 'ETCH-07_0715'].flatMap((f) => {
    const [head, ...l] = read(`${dir}sample_data/${f}.csv`).trim().split(/\r?\n/).slice(3).map((x) => x.split(','));
    return l.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
  });
  const spec = Object.fromEntries([...read(dir + 'csv-report/references/spec_table.md').matchAll(/^\| (\w+) \| THK_A \|[^|]+\| (\d+) ~ (\d+)/gm)].map((m) => [m[1], [Number(m[2]), Number(m[3])]]));
  const fails = (limit) => rows.filter((r) => Number(r.UNIF_PCT) > limit || r.THK_A < spec[r.STEP][0] || r.THK_A > spec[r.STEP][1]);
  const deck = text('agent-skills/index.html'), etch = rows.filter((r) => r.TOOL_ID === 'ETCH-07');
  says(deck, '스킬', `${rows.length}장 중 불합격 ${fails(3).length}장. 모두 ETCH-07입니다`, `${rows.length}장 중 불합격 ${fails(3.5).length}장. 기준 한 줄이`, `불합격 ${fails(3).length}장 알 수 없음`);
  assert.ok(fails(3).every((r) => r.TOOL_ID === 'ETCH-07'));
  says(deck, '스킬', `균일도, 웨이퍼 ${etch.length}장`, fails(3).map((r) => Number(r.UNIF_PCT).toFixed(2)).sort().join(' '), `평균 두께 ${mean(etch.map((r) => r.THK_A)).toLocaleString('en', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} Å`);
  const raw = new Set(rows.map((r) => r.DATE)), day = new Set(rows.map((r) => r.DATE.replace(/\//g, '-')));
  says(deck, '스킬', `측정한 날 ${day.size}일 ${raw.size}일`, `마지막 로트 ${rows.map((r) => r.LOT_ID).sort().at(-1).toUpperCase()}`);
});

/** xlsx 는 zip 이다. 안의 파일 하나를 꺼낸다 */
function sheet(file, name) {
  const b = fs.readFileSync(path.join(ROOT, file));
  let p = b.readUInt32LE(b.lastIndexOf(Buffer.from('PK\x05\x06')) + 16);
  while (b.readUInt32LE(p) === 0x02014b50) {
    const n = b.readUInt16LE(p + 28), here = b.toString('utf8', p + 46, p + 46 + n), at = b.readUInt32LE(p + 42);
    if (here === name) {
      const from = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28), raw = b.subarray(from, from + b.readUInt32LE(p + 20));
      return (b.readUInt16LE(p + 10) ? zlib.inflateRawSync(raw) : raw).toString('utf8');
    }
    p += 46 + n + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  throw new Error(`${file} 안에 ${name} 이 없다`);
}

test('줄인 장수', () => {
  // "530장을 이만큼으로" 라고 말하는 장. 덱을 고치면 여기 숫자와 네모도 고친다
  const { DECKS, sectionsOf } = require('./site.js');
  const n = DECKS.filter((id) => id !== 'film').reduce((k, id) => k + sectionsOf(read(`${id}/index.html`)).length, 0), html = read('making-slides/index.html');
  says(text('making-slides/index.html'), '슬라이드', `다시 쓴 지금, ${n}장`);
  assert.strictEqual(html.match(/aria-label="슬라이드 \d+장"><path class="f-me" d="([^"]*)"/)[1].match(/M/g).length, n, '네모 수가 장수와 다르다');
});
