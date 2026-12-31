/*
 * 덱 목록 — 이 파일 하나가 원본이다.
 *   홈(index.html)과 발표자 콘솔(/present/)의 목록, 각 덱의 <head>(npm run heads),
 *   공유 카드(npm run og), 사이트맵(npm run sitemap)이 모두 여기서 읽는다.
 *
 *   title  덱 이름          line  이름 옆에 붙는 한 줄 (제목 표시줄·공유 카드는 "title — line")
 *   desc   검색 결과와 공유 카드에 나오는 설명          min  혼자 읽을 때 걸리는 시간(분)
 *   color  덱 색 — 표지와 큰 장면을 채운다. 검은 글자가 잘 읽히는 밝기로 고른다     deep  같은 색의 짙은 쪽
 *   find   홈의 "세미나 찾기"에서 걸리게 할 다른 이름     basedOn  다른 사람의 자료를 바탕으로 만든 덱이면 그 주소
 */
window.SEMINAR_DECKS = [
  { track: '맛보기', id: 'film', color: '#FFB83A', deep: '#C26A00', title: '금요일 다섯 시', line: '4분 만에 보는 바이브 코딩 이야기', min: 4,
    desc: '매주 두 시간씩 복사하고 붙여 넣던 사람이 AI에게 말을 걸어 기계를 만듭니다. 잘되는 줄 알았는데 7호기가 없습니다. 소리와 함께 보는 4분짜리 그림 이야기입니다.',
    find: '필름 영상 비디오 애니메이션 동영상 소개 이야기' },
  { track: '맛보기', id: 'use-cases', color: '#A9B6FF', deep: '#4A58E0', title: '이것도 바이브 코딩으로 됩니다', line: '5분 만에 보는 활용 장면', min: 5,
    desc: '보고서, 엑셀 정리, 사내 도구, 자동화까지. 어떤 일을 AI에게 말로 시킬 수 있는지 내레이션과 함께 5분 동안 보여 줍니다.',
    find: '활용 사례 예시 업무 경품 추첨' },

  { track: '핵심 경로', id: 'setup', color: '#5CC8FF', deep: '#0B78CC', title: '설치와 기본 조작', line: '40분 만에 첫 파일까지', min: 40,
    desc: 'Claude Code를 설치하고 로그인해서 첫 파일을 만드는 데까지 따라 합니다. 멈추기, 되돌리기, 권한 모드처럼 마음 놓고 맡기는 데 필요한 조작만 골랐습니다.',
    find: '설치 로그인 시작 명령어 권한 터미널 Claude Code' },
  { track: '핵심 경로', id: 'intro', color: '#C4A6FF', deep: '#6B3FE4', title: '바이브 코딩이란 무엇인가', line: '코드는 AI가, 방향은 내가', min: 20, basedOn: 'https://syngha.com/vibe-coding-2605/',
    desc: 'AI가 다음 단어를 고르는 원리에서 출발해, 말로 시키고 눈으로 확인하는 일의 방식과 사람이 맡아야 할 몫을 설명합니다.',
    find: '입문 원리 LLM 에이전트 챗봇' },
  { track: '핵심 경로', id: 'workshop', color: '#FFB83A', deep: '#C26A00', title: '바이브 코딩 실습 워크숍', line: '내 업무 도구를 직접 만드는 하루', min: 90,
    desc: '연습 데이터로 단위 변환기, 회의록 정리, 웨이퍼 맵 분석을 만들어 본 뒤 내 업무 도구에 도전합니다. 프롬프트와 완료 기준이 모두 들어 있어 혼자서도 할 수 있습니다.',
    find: '실습 엑셀 CSV 웨이퍼 회의록 관리도 코스 강의' },

  { track: '골라 보기', id: 'prompt', color: '#FF8A6B', deep: '#C93A17', title: 'AI에게 일 시키는 법', line: '지금도 통하는 프롬프트와 막혔을 때 빠져나오는 법', min: 15,
    desc: '역할 놀이와 주문은 잊어도 됩니다. 목적, 자료, 완료 기준을 말하는 법과 AI가 같은 곳에서 맴돌 때 원인을 찾게 하는 법을 전후 비교로 보여 줍니다.',
    find: '프롬프트 디버깅 에러 오류 버그' },
  { track: '골라 보기', id: 'ui-ux', color: '#FF9BC8', deep: '#D32A7E', title: 'UI/UX 용어 사전', line: '원하는 화면을 이름으로 말하기', min: 20,
    desc: '사이드바, 토스트, 빈 상태, 디자인 토큰. AI에게 화면을 시킬 때 쓰는 이름을 그림과 함께 익힙니다.',
    find: '디자인 화면 치트시트 버튼 레이아웃 cheatsheet' },
  { track: '골라 보기', id: 'making-slides', color: '#FF9F52', deep: '#C95506', title: 'AI로 슬라이드 만들기', line: '제목부터 쓰고, 본보기를 주고, 찍어서 확인하기', min: 15,
    desc: '제목만 먼저 이어 써서 이야기를 세우고, 본보기 파일로 모양을 정하고, AI가 모든 장을 찍어 보며 고치게 합니다. 숫자가 어디서 나왔는지 확인하는 법까지 담았습니다.',
    find: 'PPT 발표 장표 보고서 프레젠테이션' },
  { track: '골라 보기', id: 'github', color: '#A8E05A', deep: '#3C8A10', title: '최소한의 Git & GitHub', line: '저장하고, 되돌리고, 주소로 공유하기', min: 15,
    desc: '커밋을 게임의 세이브 포인트로 이해하고, AI에게 말로 시켜 저장과 되돌리기, GitHub Pages 공개까지 해 봅니다.',
    find: '깃 커밋 배포 Pages 되돌리기 저장 공유 링크' },
  { track: '골라 보기', id: 'context', color: '#3FD3D8', deep: '#007C89', title: '긴 작업을 맡기는 법', line: '컨텍스트와 서브에이전트', min: 20,
    desc: '대화가 길어지면 AI가 왜 흐려지는지 설명하고, 책상을 비우고 파일에 남기고 일을 나눠 맡기는 방법을 정리합니다.',
    find: '컨텍스트 토큰 서브에이전트 오케스트레이션 멀티 clear compact' },
  { track: '골라 보기', id: 'agent-skills', color: '#5FDCA8', deep: '#0A8654', title: '내 노하우를 AI에게 물려주는 법', line: 'CLAUDE.md와 Agent Skills', min: 20,
    desc: '매번 되풀이하던 설명을 파일 하나로 남깁니다. 반도체 실무 예제로 규칙 파일, 스킬, 팀 지식 폴더를 만드는 과정을 보여 줍니다.',
    find: '스킬 규칙 RAG 지식 위키 문서 온톨로지 AGENTS.md SKILL.md DRM' },
  { track: '골라 보기', id: 'trust', color: '#FFDC3C', deep: '#946B00', title: 'AI에게 어디까지 맡길까', line: '결과 확인, 데이터 보호, 자동 실행', min: 20,
    desc: '그럴듯한 숫자를 확인하는 법, 회사 데이터를 지키는 법, 혼자 돌게 해도 되는 일의 기준을 실무 예시로 다룹니다.',
    find: '보안 검증 테스트 자동화 예약 MCP 커넥터 개인정보 기밀 리뷰' },

  { track: '번외', id: 'herdr', color: '#EAE4D6', deep: '#4C7A20', title: 'herdr', line: '여러 에이전트를 한 화면에서 돌보기', min: 5,
    desc: '터미널에서 여러 AI 에이전트를 함께 돌릴 때, 내 답을 기다리는 쪽을 먼저 보여 주는 도구 herdr를 소개합니다.',
    find: '터미널 여러 에이전트 tmux' },
];
