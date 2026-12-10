#!/usr/bin/env node
/*
 * GA4 읽기용 로그인 — 한 번만 돌린다. 내 Google 계정으로 로그인해 받은 토큰을
 * authorized_user JSON 으로 stdout 에 내보낸다 (안내 문구는 stderr). 그대로 Secret 에 넣으면 된다:
 *
 *   node scripts/ga4-auth.js ~/Downloads/client_secret_….json | gh secret set GA4_CREDENTIALS
 *
 * 인자는 Cloud 콘솔에서 받은 OAuth 클라이언트(유형: 데스크톱 앱) JSON 파일.
 * 브라우저 로그인 → 이 PC의 임시 포트(127.0.0.1)로 돌아오는 루프백 방식이고, PKCE 를 쓴다.
 */
const fs = require('fs');
const http = require('http');
const crypto = require('crypto');
const { execFile } = require('child_process');
const { SCOPE } = require('./build-stats.js');

const log = (...a) => console.error(...a);

const file = process.argv[2];
if (!file) {
  log('사용법: node scripts/ga4-auth.js <OAuth 클라이언트 JSON> | gh secret set GA4_CREDENTIALS');
  process.exit(1);
}
const conf = JSON.parse(fs.readFileSync(file, 'utf8'));
const client = conf.installed || conf.web || conf;
if (!client.client_id || !client.client_secret) {
  log('OAuth 클라이언트 JSON 이 아닙니다 (client_id / client_secret 없음). 유형이 "데스크톱 앱"인지 확인하세요.');
  process.exit(1);
}

const verifier = crypto.randomBytes(32).toString('base64url');
const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
const state = crypto.randomBytes(16).toString('hex');

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (url.pathname !== '/') { res.writeHead(404).end(); return; }
  const code = url.searchParams.get('code');
  const fail = (msg) => {
    res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' }).end(msg);
    log(msg); server.close(); process.exitCode = 1;
  };
  if (url.searchParams.get('state') !== state) return fail('state 가 맞지 않습니다. 다시 실행하세요.');
  if (!code) return fail(`로그인이 취소되었습니다: ${url.searchParams.get('error') || '알 수 없음'}`);

  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code', code, code_verifier: verifier,
      client_id: client.client_id, client_secret: client.client_secret, redirect_uri: redirect,
    }),
  });
  const tok = await r.json();
  if (!r.ok || !tok.refresh_token) return fail(`토큰 교환 실패: ${JSON.stringify(tok)}`);

  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' }).end('완료되었습니다. 이 창은 닫아도 됩니다.');
  process.stdout.write(JSON.stringify({
    type: 'authorized_user', client_id: client.client_id, client_secret: client.client_secret, refresh_token: tok.refresh_token,
  }) + '\n');
  log('토큰을 받았습니다.');
  server.close();
});

let redirect;
server.listen(0, '127.0.0.1', () => {
  redirect = `http://127.0.0.1:${server.address().port}`;
  const auth = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
    client_id: client.client_id, redirect_uri: redirect, response_type: 'code', scope: SCOPE,
    access_type: 'offline', prompt: 'consent', state, code_challenge: challenge, code_challenge_method: 'S256',
  });
  log('브라우저에서 GA4 에 접근할 수 있는 Google 계정으로 로그인하세요.');
  log('창이 안 열리면 이 주소를 직접 여세요:\n' + auth);
  const opener = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
  execFile(opener, [auth], () => {});
});
