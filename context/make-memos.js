/*
 * context 덱의 연습 자료: 설비 점검 메모 150개를 만든다. 모두 지어낸 내용이다.
 *   node context/make-memos.js          정답과 크기를 보여 준다
 *   npm run zips                        context/memos.zip 으로 묶는다
 *
 * 흔들림을 적은 메모는 11개다. 넷은 "진동"이라고 썼고, 일곱은 다른 말로 썼다.
 * "진동"이라는 글자만 있고 이상은 없는 메모도 셋 있다. 글자만 찾으면 7개가 나오고 그중 4개만 맞는다.
 */
const FOUND = [ // [날짜, 장비, 시각, 원문]
  ['07-03', 'EQ-07', '03:05', '펌프 쪽에서 덜덜거리는 소리. 손을 대 보니 떨림이 느껴짐.'],
  ['07-15', 'EQ-03', '14:20', '배기 펌프 진동이 평소보다 큼. 고정 볼트 두 개를 다시 조임.'],
  ['07-22', 'EQ-07', '02:40', '가동 중 바닥까지 울림. 옆 설비 작업자도 느꼈다고 함.'],
  ['08-05', 'EQ-11', '21:10', '로봇 팔이 이송할 때 덜컹거림. 속도를 낮추니 줄어듦.'],
  ['08-11', 'EQ-07', '04:15', '진동 알람 2회. 재가동 후 사라짐.'],
  ['08-19', 'EQ-03', '10:30', '펌프 위에 둔 컵의 물이 찰랑거릴 정도로 흔들림.'],
  ['08-27', 'EQ-02', '16:45', '커버가 떨려서 눈금 읽기가 어려움. 완충재를 덧댐.'],
  ['09-02', 'EQ-07', '01:55', '진동이 다시 커짐. 베어링 교체를 요청함.'],
  ['09-09', 'EQ-11', '09:35', '이송 축이 잘게 떨면서 멈춤. 원점 복귀 후 재개.'],
  ['09-16', 'EQ-03', '22:20', '배기 쪽 진동 알람 1회. 값은 기준 바로 아래.'],
  ['09-18', 'EQ-07', '03:30', '펌프가 웅웅거리며 몸체가 흔들림. 가동을 멈추고 주간조에 넘김.'],
];
const DECOY = [
  ['07-29', 'EQ-05', '11:00', '진동 센서 정기 교체. 이상이 있어서는 아님.'],
  ['08-14', 'EQ-09', '15:10', '진동 알람 시험 완료. 정상.'],
  ['09-10', 'EQ-01', '13:25', '점검 결과 진동 없음. 소음도 기준 이내.'],
];
const PART = ['식각', '증착', '노광', '이온주입', '세정', '계측'];
const NORMAL = [
  (n) => `챔버 압력 ${n(40, 55)}mTorr. 기준 이내.`,
  (n) => `온도 ${n(58, 66)}도에서 안정. 조정하지 않음.`,
  (n) => `필터 차압 ${n(80, 140)}Pa. 다음 주에 다시 확인.`,
  (n) => `가스 유량 ${n(180, 220)}sccm. 설정값과 같음.`,
  (n) => `누설 시험 ${n(2, 9)}회 반복. 모두 통과.`,
  () => '정기 청소. 부산물이 조금 있어 닦아 냄.',
  () => '도어 센서가 한 번 늦게 반응함. 닦은 뒤 정상.',
  (n) => `웨이퍼 ${n(18, 25)}장 처리. 깨진 것 없음.`,
  () => '냉각수 수위가 낮아 보충함.',
  () => '통신이 잠깐 끊겼다가 스스로 복구됨.',
  (n) => `소모품 수명 ${n(20, 95)}퍼센트 남음.`,
  () => '레시피 이름을 잘못 골라 시작 전에 고침.',
  (n) => `대기 시간이 ${n(12, 48)}분 있었음. 앞 공정이 늦어짐.`,
  () => '작업등 하나가 나가서 교체를 요청함.',
  (n) => `두께 측정 ${n(5, 9)}점. 모두 기준 안쪽.`,
  () => '알람 없음.',
];
const LAST = ['특이 사항 없음.', '다음 조에 전달함.', '내일 오전에 한 번 더 볼 것.', '부품 재고를 확인할 것.', '담당자에게 메일로 알림.'];

function files() {
  let s = 20260701; // 늘 같은 결과가 나오게 씨앗을 고정한다
  const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const n = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = (list) => list[n(0, list.length - 1)];
  const clock = (h, m) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

  const special = new Map([...FOUND, ...DECOY].map(([d, eq, at, text]) => [`${d} ${eq}`, [at, text]]));
  const names = new Set(special.keys());
  while (names.size < 150) {
    const day = new Date(Date.UTC(2026, 6, 1 + n(0, 91))).toISOString().slice(5, 10);
    names.add(`${day} EQ-${String(n(1, 12)).padStart(2, '0')}`);
  }
  return [...names].sort().map((name) => {
    const [d, eq] = name.split(' '), hit = special.get(name);
    const lines = new Map();
    const start = hit ? Number(hit[0].slice(0, 2)) : n(0, 23), first = Math.max(0, start - n(0, 1));
    const pool = [...NORMAL];
    for (let i = n(5, 8); i > 0; i--) lines.set(clock((first + n(0, 3)) % 24, n(0, 11) * 5 + 2), pool.splice(n(0, pool.length - 1), 1)[0](n));
    if (hit) lines.set(hit[0], hit[1]);
    const order = (t) => (Number(t.slice(0, 2)) - first + 24) % 24 * 60 + Number(t.slice(3));
    const body = [...lines].sort((a, b) => order(a[0]) - order(b[0])).map(([t, x]) => `${t} ${x}`);
    const shift = start < 7 || start > 21 ? '야간조' : start < 15 ? '주간조' : '오후조';
    const text = [`날짜: 2026-${d}`, `장비: ${eq} (${PART[(Number(eq.slice(3)) - 1) % PART.length]})`, `작성: ${shift}`, '', ...body, '', pick(LAST), ''].join('\n');
    return { name: `2026-${d}_${eq}.txt`, data: Buffer.from(text) };
  });
}

module.exports = { files, FOUND, DECOY };
if (require.main === module) {
  const all = files(), chars = all.reduce((a, f) => a + f.data.toString().length, 0);
  const word = all.filter((f) => f.data.includes('진동'));
  const by = {};
  for (const [, eq] of FOUND) by[eq] = (by[eq] || 0) + 1;
  console.log(`메모 ${all.length}개, 모두 ${chars.toLocaleString()}자`);
  console.log(`흔들림을 적은 메모 ${FOUND.length}개`, by);
  console.log(`“진동”이라는 글자가 있는 메모 ${word.length}개, 그중 맞는 것 ${FOUND.filter((f) => f[3].includes('진동')).length}개`);
  console.log(`\n${all[4].name}\n${all[4].data}`);
}
