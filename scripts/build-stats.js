#!/usr/bin/env node
/*
 * 방문 통계 생성기 — `npm run stats`. GitHub Actions(.github/workflows/stats.yml)가 매일 돌린다.
 * GA4 Data API에서 집계 기간의 숫자를 받아 assets/stats.json 에 쓴다. 홈은 이 파일만 읽는다
 * (GitHub Pages는 정적 호스팅이라 브라우저에서 GA4를 직접 부를 수 없고, 키를 노출할 수도 없다).
 *
 * 환경 변수
 *   GA4_PROPERTY_ID   숫자 속성 ID (측정 ID G-… 가 아님). GA4 관리 → 속성 설정에 있다.
 *   GA4_CREDENTIALS   인증 JSON 전체 내용. 둘 중 하나:
 *                     - authorized_user: 내 Google 계정으로 로그인해 받은 토큰 (`npm run stats:auth` 가 만든다)
 *                     - service_account: 서비스 계정 키 (그 계정을 속성에 "뷰어"로 추가해 둬야 한다)
 *   GA4_START_DATE    집계 시작일 YYYY-MM-DD (선택). 비우면 GA4 에 기록이 처음 남은 날부터 센다.
 *
 * 외부 패키지 없이 Node 내장 fetch · crypto 만 쓴다.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const OUT = path.join(__dirname, '..', 'assets', 'stats.json');
// 공개 주소에서 연 것만 센다. 로컬, 미리보기, 복제한 사이트에서 남은 기록은 뺀다. 두 번째는 도메인을 붙이기 전 주소다.
const HOSTS = ['vibe-coding.euiyun.com', 'geniuskey.github.io'];
const dimensionFilter = { filter: { fieldName: 'hostName', inListFilter: { values: HOSTS } } };
const SCOPE = 'https://www.googleapis.com/auth/analytics.readonly';

const b64url = (v) => Buffer.from(v).toString('base64url');

const TOKEN_URI = 'https://oauth2.googleapis.com/token';

async function token(params) {
  const res = await fetch(TOKEN_URI, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params),
  });
  if (!res.ok) throw new Error(`토큰 발급 실패 ${res.status}: ${await res.text()}`);
  return (await res.json()).access_token;
}

async function accessToken(cred) {
  if (cred.type === 'authorized_user') {
    return token({ grant_type: 'refresh_token', client_id: cred.client_id, client_secret: cred.client_secret, refresh_token: cred.refresh_token });
  }
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({
    iss: cred.client_email, scope: SCOPE, aud: TOKEN_URI, iat: now, exp: now + 3600,
  }));
  const sig = crypto.createSign('RSA-SHA256').update(`${head}.${body}`).sign(cred.private_key).toString('base64url');
  return token({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${body}.${sig}` });
}

// 다녀간 분 = totalUsers, 페이지 조회 = screenPageViews, 다시 찾은 분 = newVsReturning=returning 의 activeUsers.
// 사용자 수는 차원으로 쪼개 더하면 중복되므로 두 보고서로 나눠 받는다.
function requests(start) {
  const dateRanges = [{ startDate: start, endDate: 'today' }];
  return [
    { dateRanges, dimensionFilter, metrics: [{ name: 'totalUsers' }, { name: 'screenPageViews' }] },
    { dateRanges, dimensionFilter, dimensions: [{ name: 'newVsReturning' }], metrics: [{ name: 'activeUsers' }] },
  ];
}

function parse(reports) {
  const num = (row, i) => Number(row?.metricValues?.[i]?.value || 0);
  const total = reports[0].rows?.[0];
  const returning = (reports[1].rows || []).find((r) => r.dimensionValues?.[0]?.value === 'returning');
  return { visitors: num(total, 0), pageviews: num(total, 1), returning: num(returning, 0) };
}

// GA4 Data API 가 받는 가장 이른 날짜. 기록이 남기 전 날짜는 행이 없으므로 첫 행이 곧 최초 기록일이다.
const EARLIEST = '2015-08-14';
function firstDayRequest() {
  return {
    dateRanges: [{ startDate: EARLIEST, endDate: 'today' }],
    dimensions: [{ name: 'date' }],
    dimensionFilter,
    metrics: [{ name: 'screenPageViews' }],
    orderBys: [{ dimension: { dimensionName: 'date' } }],
    limit: 1,
  };
}
function parseFirstDay(report) {
  const d = report.rows?.[0]?.dimensionValues?.[0]?.value; // YYYYMMDD
  return d ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}` : null;
}

function todayKST() {
  return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
}

async function main() {
  const property = process.env.GA4_PROPERTY_ID;
  const raw = process.env.GA4_CREDENTIALS;
  if (!property || !raw) throw new Error('GA4_PROPERTY_ID 와 GA4_CREDENTIALS 를 설정하세요.');

  const access = await accessToken(JSON.parse(raw));
  const api = async (method, body) => {
    const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${property}:${method}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${access}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`GA4 요청 실패 ${res.status}: ${await res.text()}`);
    return res.json();
  };

  const start = process.env.GA4_START_DATE || parseFirstDay(await api('runReport', firstDayRequest()));
  if (!start) throw new Error('GA4 에 아직 기록이 없습니다.');
  const stats = { from: start, to: todayKST(), ...parse((await api('batchRunReports', { requests: requests(start) })).reports) };

  fs.writeFileSync(OUT, JSON.stringify(stats, null, 2) + '\n');
  console.log(`assets/stats.json 갱신: ${JSON.stringify(stats)}`);
}

if (require.main === module) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}

module.exports = { parse, requests, firstDayRequest, parseFirstDay, SCOPE };
