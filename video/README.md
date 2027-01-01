# 세미나 영상

덱마다 영상 하나. 덱을 그대로 화면에 띄우고, 보라색 화살표가 누르고 가리키며, 내레이션이 설명한다.

| 파일 | 하는 일 |
| --- | --- |
| `<덱>.txt` | **대본.** 읽는 말과 화면의 동작. 영상의 모든 것이 여기서 나온다 |
| `make/voice.py` | 대본을 Gemini TTS 로 읽히고 문장마다 시각을 잰다 → `.cache/video/<덱>/plan.json`, `mix.wav` |
| `make/clock.js` | 덱의 시계를 손으로 돌린다. 화살표와 둘러 그리는 선도 여기서 그린다 |
| `make/render.mjs` | 한 장씩 그려 영상으로 만든다 → `.cache/video/<덱>/out/` 에 영상, 자막, 섬네일, 올릴 때 쓸 글 |
| `make/upload.py` | 유튜브에 올리고, 하루에 하나씩 공개되도록 예약한다 |

```bash
alias voice='uv run --no-project --python 3.12 --with numpy --with soundfile --with mlx-whisper python video/make/voice.py'
voice intro --dry                         # 목소리 없이 길이만 어림한다
node video/make/render.mjs intro --look   # 장마다 중요한 순간을 모은 그림 → .cache/video/intro/look-1.jpg …
voice intro                               # 목소리. 고친 장만 다시 읽힌다
node video/make/render.mjs intro          # 영상. 바뀐 장만 다시 찍는다
```

`use-cases` 는 대본이 없다. 덱에 이미 내레이션이 있어서 `voice use-cases` 가 그것을 그대로 쓴다.

## 대본 쓰는 법

```text
제목: 유튜브 제목 (100자까지, < > 금지)
설명: 두세 문장
태그: 쉼표로

# 장의 id | 챕터 이름 (챕터가 새로 시작하는 장에만)
한 줄이 한 문장이다. 자막도 이 단위로 나온다.
{십이 퍼센트|12%}처럼 쓰면 앞의 것을 읽고 뒤의 것을 자막에 적는다.
AI: 이 줄은 덱에 나오는 AI 캐릭터의 목소리로 읽는다.
> pause 2.4                        다음 문장 전에 2.4초 쉰다
> -0.3 click .opt[data-yes]        다음 문장이 시작되기 0.3초 전에 누른다
> @고리 click .ring                다음 문장에서 "고리"를 말하는 순간 누른다
> point .term .a::한글             그 글이 든 요소를 둘러 그린다
> drag input[data-axis="x"] => 9   막대를 9까지 끈다
> type textarea => 안녕하세요       한 글자씩 친다
> next                             다음 조각(fragment)을 연다
> hide                             화살표와 둘러 그린 선을 치운다
> js root.querySelector('…')…      그 밖의 것. root 는 지금 장이다
```

- 동작은 **바로 다음 문장**에 붙는다. 다음 문장이 없으면 마지막 문장이 끝난 때부터 센다.
- 선택자는 지금 장 안에서 찾는다. 보이지 않는 요소는 못 찾고, 못 찾으면 `--look` 이 알려 준다. 화살표가 가는 데 0.6초가 걸린다.
- 빼고 싶은 장은 쓰지 않으면 된다. 차례는 덱과 같아야 한다.
- 슬라이드 글을 그대로 읽지 않는다. 화면이 보여 주는 것과 말이 하는 일을 나눈다.
- 덱에 없는 사실이나 숫자를 새로 만들지 않는다.
- 고르는 문제(`ask`)는 물은 뒤 2.5초쯤 쉬고, 화살표가 정답을 누르고, AI 목소리가 말풍선을 읽는다.
- 숫자, 단위, 영어 약어, 기호는 읽는 말을 한글로 적는다: `{클로드 엠디|CLAUDE.md}`, `{구십사 퍼센트|94%}`.
- “눌러 보세요”, “아래 링크” 같은 말은 영상에서 통하지 않는다.
- 챕터는 셋 이상, 하나가 10초를 넘어야 한다.
