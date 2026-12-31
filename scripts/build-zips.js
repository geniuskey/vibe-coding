#!/usr/bin/env node
/*
 * 실습용 묶음(zip)을 원본 폴더에서 다시 만든다.
 *   npm run zips             모두 다시 만들기
 *   npm run zips -- --check  묶음과 폴더의 내용이 같은지만 확인 (다르면 1로 끝남)
 * 날짜와 순서를 고정해 두어서, 내용이 같으면 결과도 같다.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.join(__dirname, '..');
// parts: [원본 폴더, 묶음 안의 위치, 뺄 파일]   make: [파일을 만들어 주는 스크립트, 묶음 안의 위치]
const ZIPS = [
  { out: 'workshop/data.zip', parts: [['workshop/data', 'data', /^boss\//]] },
  { out: 'prompt/lab.zip', parts: [['prompt/lab', 'lab']] },
  { out: 'agent-skills/skills.zip', parts: [
    ['agent-skills/skills', 'skills-lab/.claude/skills', /^(sample_data\/|README\.md$)/],
    ['agent-skills/skills/sample_data', 'skills-lab/sample_data'],
  ] },
  { out: 'context/memos.zip', make: ['context/make-memos.js', 'memos-lab/memos'] },
];

function filesOf(zip) {
  const list = [];
  if (zip.make) for (const f of require(path.join(ROOT, zip.make[0])).files()) list.push({ name: `${zip.make[1]}/${f.name}`, data: f.data });
  for (const [from, to, skip] of zip.parts || []) {
    const base = path.join(ROOT, from);
    for (const f of fs.readdirSync(base, { recursive: true, withFileTypes: true })) {
      if (!f.isFile() || f.name === '.DS_Store') continue;
      const file = path.join(f.parentPath, f.name);
      const rel = path.relative(base, file).split(path.sep).join('/');
      if (!skip || !skip.test(rel)) list.push({ name: `${to}/${rel}`, data: fs.readFileSync(file) });
    }
  }
  return list.sort((a, b) => (a.name < b.name ? -1 : 1));
}

function build(files) {
  const DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;
  const head = [], tail = [];
  let at = 0;
  for (const { name, data } of files) {
    const n = Buffer.from(name), z = zlib.deflateRawSync(data, { level: 9 }), crc = zlib.crc32(data);
    const same = Buffer.alloc(26); // 두 머리말에 똑같이 들어가는 부분
    same.writeUInt16LE(20, 0); same.writeUInt16LE(0x0800, 2); same.writeUInt16LE(8, 4);
    same.writeUInt16LE(0, 6); same.writeUInt16LE(DATE, 8); same.writeUInt32LE(crc, 10);
    same.writeUInt32LE(z.length, 14); same.writeUInt32LE(data.length, 18); same.writeUInt16LE(n.length, 22);
    head.push(Buffer.from('504b0304', 'hex'), same, n, z);
    const more = Buffer.alloc(14); // 목차에만 있는 것: 파일 권한(6)과 본문이 시작하는 자리(10)
    more.writeUInt32LE((0o100644 << 16) >>> 0, 6); more.writeUInt32LE(at, 10);
    tail.push(Buffer.from('504b01021403', 'hex'), same, more, n);
    at += 4 + 26 + n.length + z.length;
  }
  const dir = Buffer.concat(tail), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...head, dir, end]);
}

// 묶음 안의 파일 이름과 내용 지문(crc). 폴더 항목은 뺀다
function read(buf) {
  const end = buf.lastIndexOf(Buffer.from('504b0506', 'hex'));
  const map = new Map();
  let p = buf.readUInt32LE(end + 16);
  for (let i = buf.readUInt16LE(end + 10); i > 0; i--) {
    const len = buf.readUInt16LE(p + 28), name = buf.toString('utf8', p + 46, p + 46 + len);
    if (!name.endsWith('/')) map.set(name, buf.readUInt32LE(p + 16));
    p += 46 + len + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
  }
  return map;
}

function stale(zip) {
  const file = path.join(ROOT, zip.out);
  if (!fs.existsSync(file)) return '없음';
  const have = read(fs.readFileSync(file)), want = filesOf(zip);
  for (const { name, data } of want) if (have.get(name) !== zlib.crc32(data)) return name;
  const extra = [...have.keys()].find((n) => !want.some((w) => w.name === n));
  return extra ? `${extra} (폴더에 없음)` : '';
}

module.exports = { ZIPS, stale };
if (require.main === module) {
  let bad = 0;
  for (const zip of ZIPS) {
    if (process.argv.includes('--check')) {
      const why = stale(zip);
      if (why) { bad = 1; console.error(`✗ ${zip.out}: ${why}`); } else console.log(`✓ ${zip.out}`);
    } else {
      const files = filesOf(zip), buf = build(files);
      fs.writeFileSync(path.join(ROOT, zip.out), buf);
      console.log(`→ ${zip.out} · 파일 ${files.length}개, ${(buf.length / 1024).toFixed(0)}KB`);
    }
  }
  process.exitCode = bad;
}
