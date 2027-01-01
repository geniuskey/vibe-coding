# 바이브 코딩 세미나

코드를 몰라도 AI에게 말로 시켜 내 업무 도구를 만드는 법. 설치부터 실습까지 세 단계와, 막혔을 때 펼쳐 보는 덱을 모았다.

**https://vibe-coding.euiyun.com/** · by [Euiyun Lab](https://euiyun.com)

reveal.js 슬라이드이고, 덱마다 폴더 하나에 `index.html` 하나다. 빌드 없이 그대로 GitHub Pages 에 올라간다. 폰에서는 같은 파일이 이어 읽는 글로 바뀐다.

## 덱

| 구역 | 폴더 | 내용 |
| --- | --- | --- |
| 맛보기 | [`film/`](film/) | 금요일 다섯 시. 4분 만에 보는 바이브 코딩 이야기, 소리와 함께. 만드는 법은 [`film/README.md`](film/README.md) |
| 맛보기 | [`use-cases/`](use-cases/) | 이것도 바이브 코딩으로 됩니다. 5분, 내레이션과 함께 |
| 핵심 경로 1 | [`setup/`](setup/) | 설치와 기본 조작. 40분 만에 첫 파일까지 |
| 핵심 경로 2 | [`intro/`](intro/) | 바이브 코딩이란 무엇인가. AI가 답을 만드는 원리와 사람이 맡을 몫 |
| 핵심 경로 3 | [`workshop/`](workshop/) | 실습 워크숍. 90분·3시간·하루 코스, 강사용 진행표는 [`workshop/README.md`](workshop/README.md) |
| 골라 보기 | [`prompt/`](prompt/) | AI에게 일 시키는 법. 지금도 통하는 프롬프트와 막혔을 때 빠져나오는 법 |
| 골라 보기 | [`ui-ux/`](ui-ux/) | UI/UX 용어 사전. 원하는 화면을 이름으로 말하기 |
| 골라 보기 | [`making-slides/`](making-slides/) | AI로 슬라이드 만들기 |
| 골라 보기 | [`github/`](github/) | 최소한의 Git & GitHub |
| 골라 보기 | [`context/`](context/) | 긴 작업을 맡기는 법. 컨텍스트와 서브에이전트 |
| 골라 보기 | [`agent-skills/`](agent-skills/) | 내 노하우를 AI에게 물려주는 법. CLAUDE.md, 스킬, 팀 지식 폴더 |
| 골라 보기 | [`trust/`](trust/) | AI에게 어디까지 맡길까. 결과 확인, 데이터 보호, 자동 실행 |
| 번외 | [`herdr/`](herdr/) | 여러 에이전트를 한 화면에서 돌보는 터미널 |

처음이면 `setup/` → `intro/` → `workshop/` 순서로 본다. 나머지는 막혔을 때 홈의 “막혔을 때는 증상으로 고르세요”에서 골라 본다.

**한 이야기는 한 덱에만.** 같은 내용이 두 덱에 필요하면 한쪽에만 쓰고 다른 쪽에서는 링크한다.

| 이야기 | 있는 곳 |
| --- | --- |
| 명령어, 권한 모드, 모델 고르기 | `setup/` |
| 다듬기와 디버깅 | `prompt/#/loop` |
| 저장, 되돌리기, Pages 공개 | `github/` |
| 규칙 파일, 스킬, 팀 지식 | `agent-skills/` |
| 보안 약속 세 가지, 검산, 예약 실행 | `trust/` |

### 목록에서 뺀 덱

2026년 12월에 20개를 13개로 묶었다. 아래 일곱 개의 주소는 합친 덱으로 바로 넘어간다. 옛 내용은 git 기록에 있다.

`debugging/` → `prompt/` · `orchestration/` → `context/` · `knowledge/` → `agent-skills/` · `verification/`, `security/`, `automation/` → `trust/` · `ai-map/` → 홈

`ui-ux/cheatsheet.html` 은 [cheatsheets.euiyun.com/ui-ux](https://cheatsheets.euiyun.com/ui-ux/) 로 넘긴다.

## 고칠 때

| 고친 것 | 돌릴 것 |
| --- | --- |
| 덱 이름, 한 줄, 설명, 시간 (`assets/decks.js`) | `npm run heads` → `npm run sitemap`, 이 문서의 표 |
| 덱의 제목, 한 줄, 색(`decks.js`)이나 장난감(`toys.js`) | `npm run og -- <덱>`, `scripts/build-heads.js` 의 `OG_VERSION` 에서 그 덱의 번호를 올리고 `npm run heads` |
| 웹 아이콘의 모양 (`scripts/build-icons.js`) | 그 파일의 `VERSION` 을 올리고 `npm run icons` → `npm run heads` |
| 실습 파일 (`workshop/data`, `prompt/lab`, `agent-skills/skills`) | `npm run zips` |
| 홈 첫 화면의 큰 글씨 (`data-display`) | `python3 scripts/build-fonts.py` (`pip install fonttools brotli`) |
| `use-cases/` 의 발표자 노트 | `python3 scripts/build-narration.py use-cases` |
| 필름의 대사와 박자 (`film/script.js`) | `node film/make/page.mjs`, `film/make/score.py`, `python3 scripts/build-fonts.py` |
| 유튜브 세미나 영상의 대본 (`video/<덱>.txt`) | `video/make/voice.py`, `video/make/render.mjs`. 순서는 [`video/README.md`](video/README.md) |
| 무엇이든 | `npm test` |

`assets/decks.js` 가 목록의 원본이다. 홈의 찾기, 발표자 콘솔, 각 덱의 `<head>`, 공유 카드, 사이트맵이 모두 여기서 읽는다.
`<!-- head:start -->` 와 `<!-- head:end -->` 사이는 자동으로 쓰는 부분이라 손으로 고치지 않는다.

### 새 장 쓰기

**[`docs/slides.html`](docs/slides.html) 이 부품 견본이다.** 말과 결과, 표, 터미널, 눌러 보는 견본, 퀴즈, 그림을 여기서 베껴 간다. 모양은 `assets/slides.css`, 동작은 `assets/slides.js`, 표지 장난감과 등장인물은 `assets/toys.js` 에 있다.

```html
<section id="영어-이름">
  <h2>한 문장으로 된 주장</h2>
  <div class="stage c2">근거, 예시, 그림 중 하나</div>
  <p class="foot">출처</p>
  <aside class="notes"><p>해설 두세 문장. 폰에서는 이 글이 본문이 된다.</p></aside>
</section>
```

- 덱마다 색 하나, 표지에 만져 볼 장난감 하나. 홈의 포스터와 공유 카드도 같은 그림을 쓰고, 브라우저 탭의 아이콘도 그 색을 입는다.
- 답을 말하기 전에 먼저 고르게 한다(`ask`). 한 덱에 두 개에서 다섯 개. 발표 중에는 청중이 폰으로 고르고, 발표자가 다음으로 넘기면 답과 고른 수가 함께 열린다.
- 이야기가 바뀌는 곳은 색으로 가득 채운 한 문장(`flood shout`)으로 쉬어 간다. 마지막 장은 등장인물이 할 일 하나를 말한다.
- 등장인물은 AI 를 맡는다. 시킨 일은 열심히 하지만 눈치는 없고, 틀린 것을 솔직하게 털어놓는다.
- 색의 뜻은 하나씩이다. 보라는 내가 하는 말, 민트는 AI가 한 일, 분홍은 실패, 노랑은 확인할 곳. 장식으로 쓰지 않는다.
- 18px 보다 작은 글자를 쓰지 않는다. 넘치면 글자를 줄이지 말고 장을 나눈다.
- 폰에서는 위아래로 놓이므로 “왼쪽 그림”처럼 자리로 가리키지 않는다.
- `id` 는 다른 덱에서 거는 주소가 된다. 한 번 정하면 바꾸지 않는다.
- 밝은 테마는 `assets/theme.js` 가 덱 안의 `<style>` 색을 바꿔 만든다. 바꾸면 안 되는 색은 `/* @keep-colors */ … /* @end-keep */` 로 감싼다.
- 주소 뒤에 `?view=read` · `?view=slides` · `?theme=light` · `?theme=dark` · `?print-pdf` 를 붙이면 그 화면으로 열린다.

`use-cases/` 만 예전 템플릿(`assets/deck.css`, `deck.js`, `core.js`)을 쓴다. `film/` 은 템플릿 없이 캔버스에 그린다.

### 홈 첫 화면

첫 화면의 단추로 캐릭터에게 말을 시키면 제목, 배경색, 인원수가 말 그대로 바뀐다. 기준 없이 시키면 넘치고, 기준을 주면 맞는다.
“애니메이션 끄기”를 고르면 움직임만 멈추고 단추는 그대로 동작한다. 색과 문구는 `index.html` 의 `Hero` 에 있다.

### 내레이션 (`use-cases/`)

발표자 노트의 `<p>` 하나가 한 문장이고, N번째 문장이 시작될 때 `data-b="N"` 요소가 나타난다. 문장을 나누거나 합치면 번호도 맞춘다.
발음만 다르게 하려면 `<p data-say="피피티에">PPT에</p>` 처럼 쓴다.

```bash
python3 scripts/build-narration.py use-cases --dry   # 무엇을 만들지 목록만
python3 scripts/build-narration.py use-cases         # 바뀐 문장만 생성 → use-cases/audio/
```

Gemini TTS 를 쓴다. 키는 환경변수 `GEMINI_API_KEY`, 루트 `.env`, bookcast 저장소의 `.env` 순서로 찾고, 커밋하지 않는다.

## 발표하기

혼자 읽을 때는 공개 주소로 충분하다. 질문과 반응을 받으며 발표할 때만 서버를 켠다.

```bash
npm start            # http://localhost:8080   (포트 변경: PORT=9000 npm start)
```

| 역할 | 주소 | 하는 일 |
| --- | --- | --- |
| 발표자 | `http://localhost:8080/present/` | 덱 고르기, 질문 보기, 반응 수, 청중 링크 복사 |
| 청중 | `http://<발표자-IP>:8080/live` | 발표자가 연 덱으로 자동 연결. 시작 전이면 기다리는 화면 |

- 발표자가 장을 넘기거나 덱을 바꾸면 청중 화면도 따라간다. 질문과 반응은 덱을 바꿔도 이어진다.
- 발표자는 탭 하나만 쓴다. 콘솔과 발표 화면을 같은 탭에서 오간다. 탭이 둘이면 남은 탭에서 누른 방향키가 청중 전체를 옛 덱으로 끌고 간다.
- 필름을 틀면 청중 화면에서도 같은 장면이 소리 없이 나온다. 끝나면 저마다 자기 일을 적고 AI에게 건넬 첫 문장을 받아 간다.
- 시작 전에 링크를 미리 돌려도 된다. 기다리던 화면이 발표가 시작되면 저절로 넘어간다.
- 질문 줄은 발표를 시작한 뒤에 나타난다. 그 전에 덱을 열면 공개 사이트와 같은 화면이다.
- 비밀번호는 없다. 같은 망에 있는 사람이면 누구나 `?present` 로 열 수 있으니 사내망에서만 켠다.
- 서버를 끄면 질문과 반응 기록은 사라진다.

공개하기 전에 폰이나 다른 PC 에서 보려면 이 컴퓨터 안에만 열고 [Tailscale](https://tailscale.com/kb/1242/tailscale-serve) 로 넘긴다. 내 기기에서만 보이고, 방문 통계에도 잡히지 않는다.

```bash
HOST=127.0.0.1 npm start
tailscale serve --bg --https=8080 http://127.0.0.1:8080   # 끄기: tailscale serve --https=8080 off
```

구성은 `server.js`(세션 하나와 SSE), `assets/qa.js` · `qa.css`(모든 덱이 함께 쓰는 화면), `present/`(콘솔), `live/`(대기 화면)다.

## 방문 통계

홈 아래의 숫자는 GitHub Actions 가 매일 GA4 에서 받아 `assets/stats.json` 에 커밋한다. 공개 주소 두 곳(`vibe-coding.euiyun.com`, 옛 주소 `geniuskey.github.io`)에서 연 것만 센다. 설정은 `.github/workflows/` 와 `scripts/ga4-auth.js` 에 적혀 있다.

## 라이선스

이 저장소의 슬라이드·문서·예제 코드·이미지는
[**CC BY-NC 4.0**](https://creativecommons.org/licenses/by-nc/4.0/deed.ko)
(저작자표시-비영리 4.0 국제) 라이선스로 배포된다. 전문은 [`LICENSE`](LICENSE) 참고.

| | |
| --- | --- |
| 공유 가능 | 복제·배포·전시·공유. 매체나 형식에 상관없이 자유롭게 |
| 변경 가능 | 리믹스·수정·번안. 사내 세미나에 맞게 고쳐 쓰는 것도 자유 |
| 출처 표시 | 저작자·출처 URL·라이선스를 밝히고, 변경했다면 변경 사실을 표시 |
| 비영리 | 상업적 목적(유료 강의·유료 교육 상품·상업 출판 등)으로는 이용 불가 |

사내 스터디·부서 세미나처럼 **돈을 받지 않는 교육**에 쓰는 것은 허용된다.
영리 목적으로 쓰고 싶다면 [이슈](https://github.com/geniuskey/vibe-coding/issues)로 문의하면 된다.

출처 표기 예시:

> "바이브 코딩 세미나 슬라이드" by geniuskey (https://github.com/geniuskey/vibe-coding),
> [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) — 일부 수정함

### 제3자 구성요소

아래는 각자의 원 라이선스를 따르며 CC BY-NC 4.0의 적용을 받지 않는다.

| 경로 | 구성요소 | 라이선스 |
| --- | --- | --- |
| `vendor/reveal/` | reveal.js 5.1.0 | MIT |
| `vendor/fonts/` | Pretendard, JetBrains Mono | SIL Open Font License 1.1 |
| `assets/home-fonts.css` | 위 두 글꼴의 서브셋 (홈 전용) | SIL Open Font License 1.1 |
| `film/film.m4a`, `film/end.m4a` | 악기 녹음은 [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) | CC0 1.0 |
