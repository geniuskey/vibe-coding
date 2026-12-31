/*
 * 〈금요일 다섯 시〉 대본과 박자표 — 이 파일 하나가 원본이다.
 *   그림(act1~4.js), 음악과 효과음(make/score.py), 화면 아래의 장면 목록(make/page.mjs), 영상과 자막(make/render.mjs), 시험(test/film.test.js)이
 *   모두 여기서 읽는다.
 *
 * 시간은 모두 박으로 적는다. 1분에 120박이라 한 박은 0.5초, 네 박이 한 마디다.
 *   S(이름, 제목, 길이(박), { 대사…, at: { 그림과 소리가 함께 쓰는 시각 } })   시각은 그 장면이 시작한 때부터 센다
 *   me  사람이 치는 말. 한글 자판 순서대로 글쇠 하나에 rate 박
 *   ai  캐릭터가 하는 말. 한 음절에 rate 박
 *   cap 화면에 크게 뜨는 글. 한 줄씩 at 에 적은 때에 나온다
 *   out 말풍선이나 글이 사라지는 때
 *   see 화면에서 벌어지는 일(장면 목록에 적는 지문)   pic 목록에 그릴 때(박)   more [덱, 붙일 말] 이어서 볼 세미나
 */
(function (root) {
  'use strict';
  var BPM = 120, BEAT = 60 / BPM;

  /* ───────── 한글 자판 — 글쇠를 누를 때마다 화면에 보이는 글자 ───────── */
  var CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
  var JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  var TWO = { 'ㅘ': 'ㅗㅏ', 'ㅙ': 'ㅗㅐ', 'ㅚ': 'ㅗㅣ', 'ㅝ': 'ㅜㅓ', 'ㅞ': 'ㅜㅔ', 'ㅟ': 'ㅜㅣ', 'ㅢ': 'ㅡㅣ', 'ㄳ': 'ㄱㅅ', 'ㄵ': 'ㄴㅈ', 'ㄶ': 'ㄴㅎ', 'ㄺ': 'ㄹㄱ', 'ㄻ': 'ㄹㅁ', 'ㄼ': 'ㄹㅂ', 'ㄽ': 'ㄹㅅ', 'ㄾ': 'ㄹㅌ', 'ㄿ': 'ㄹㅍ', 'ㅀ': 'ㄹㅎ', 'ㅄ': 'ㅂㅅ' };
  var ONE = {}; Object.keys(TWO).forEach(function (k) { ONE[TWO[k]] = k; });
  var glue = function (l, v, t) { return String.fromCharCode(0xAC00 + (CHO.indexOf(l) * 21 + JUNG.indexOf(v)) * 28 + JONG.indexOf(t || '')); };
  function split(ch) { var n = ch.charCodeAt(0) - 0xAC00; return n < 0 || n > 11171 ? null : [CHO[n / 588 | 0], JUNG[(n % 588) / 28 | 0], JONG[n % 28]]; }
  function typed(text) {
    var out = [], done = '', prev = null;
    Array.from(text).forEach(function (ch) {
      var s = split(ch);
      if (!s) { done += ch; out.push(done); prev = null; return; }
      var l = s[0], v = s[1], t = s[2], join = prev && (prev[2] ? ONE[prev[2] + l] : JONG.indexOf(l) > 0 && l);
      // 다음 글자의 첫소리는 잠깐 앞 글자의 받침으로 붙었다가 떨어진다: 하나 = ㅎ 하 한 하나
      out.push(join ? done.slice(0, -1) + glue(prev[0], prev[1], join) : done + l);
      if (TWO[v]) out.push(done + glue(l, TWO[v][0]));
      out.push(done + glue(l, v));
      if (TWO[t]) out.push(done + glue(l, v, TWO[t][0]));
      if (t) out.push(done + glue(l, v, t));
      done += ch; prev = s;
    });
    return out;
  }

  var me = function (text, o) { return line('me', text, o, .13); };
  var ai = function (text, o) { return line('ai', text, o, .14); };
  var cap = function (text, o) { return line('cap', text, o, 0); };
  function line(who, text, o, rate) {
    var l = { who: who, text: text, rate: o.rate || rate, at: o.at, out: o.out };
    if (who === 'me') { l.keys = typed(text); l.full = l.at + l.keys.length * l.rate; l.send = o.send; }
    if (who === 'ai') { l.say = Array.from(text).map(function (ch, i) { return split(ch) ? i : -1; }).filter(function (i) { return i >= 0; }); l.full = l.at + text.length * l.rate; }
    if (who === 'cap') { l.rows = text.split('\n'); l.ats = [].concat(o.at); while (l.ats.length < l.rows.length) l.ats.push(l.ats[l.ats.length - 1] + .5); l.at = l.ats[0]; l.full = l.ats[l.ats.length - 1] + .5; }
    return l;
  }

  var scenes = [], now = 0;
  function S(id, title, beats, o) {
    var s = { id: id, title: title, start: now, beats: beats, at: o.at || {}, see: o.see, pic: o.pic, more: o.more, lines: {} };
    Object.keys(o).forEach(function (k) { if (o[k] && o[k].who) { o[k].key = k; s.lines[k] = o[k]; } });
    scenes.push(s); now += beats;
  }
  var every = function (from, step, n) { var a = []; for (var i = 0; i < n; i++) a.push(+(from + i * step).toFixed(4)); return a; };

  /* ───────── 이야기 속 숫자 — 지어낸 값이다 ───────── */
  var LIMIT = 80, LOST = 7; // 80도가 점검 기준, 처음에 빠진 것은 7호기
  var TEMP = [61, 64, 72, 58, 66, 63, 86, 60, 69, 57, 65, 62];       // 그 금요일
  var LAST = [63, 60, 70, 61, 64, 66, 74, 58, 71, 60, 62, 64];       // 지난주 (비교용)
  var NEXT = [62, 65, 70, 59, 64, 61, 68, 60, 71, 58, 66, 63];       // 마지막 금요일 — 모두 정상
  var NAME = '7호기_최종_진짜최종', NAME2 = '7호기_진짜최종_수정2_이걸로';

  /* ───────── 장면 ───────── */
  S('open', '필름 틀어 줘', 16, {
    see: '캄캄한 방, 잠든 얼굴 하나. 말을 걸자 눈을 뜬다. 천장에서 내려온 줄을 당기니 불이 켜지고 제목이 한 글자씩 떨어진다.', pic: 12.6,
    ask: me('필름 틀어 줘', { at: 1, rate: .16, send: 4, out: 4.5 }),
    yes: ai('네!', { at: 6, out: 7.7 }),
    title: cap('금요일 다섯 시', { at: 8.5, out: 40 }),
    at: { wake: 4.75, pull: 7.6, light: 8, slam: [8.5, 9, 9.5, 10.5, 11, 12], lift: 13, bump: 14.2 },
  });

  S('friday', '금요일 다섯 시', 24, {
    see: '파일 열두 개가 제목 위로 쏟아진다. 마지막 하나는 사람 위로 떨어진다. 그리고 빈 보고서 한 장이 내려온다.', pic: 9.2,
    here: cap('설비 열두 대의\n온도 기록이 왔습니다.', { at: [3, 3.5], out: 13.5 }),
    form: cap('한 장으로 옮겨 적어야\n퇴근입니다.', { at: [16, 16.5], out: 23.5 }),
    at: { fall: .2, land: 1, drop: every(2, .5, 11).concat(9.5), sheet: 14, sigh: 19.5 },
  });

  S('copy', '복사, 붙여넣기', 28, {
    see: '파일을 열고, 복사하고, 보고서에 붙여 넣는다. 열두 번을 되풀이하는 동안 시계는 다섯 시에서 일곱 시 십이 분이 된다.', pic: 9.05,
    two: cap('매주,\n두 시간.', { at: [19, 20], out: 26.5 }),
    at: {
      copy: [1, 4, 6, 7.5, 8.5, 9.5, 10.5, 11.25, 11.75, 12.25, 12.75, 14],
      paste: [3, 5, 7, 8, 9, 10, 11, 11.5, 12, 12.5, 13, 16],
      done: 16.5, flop: 17.25, dark: 18, sweep: 26.5,
    },
  });

  S('ask', '말 한마디', 36, {
    see: '일주일 뒤, 또 파일 열두 개. 이번에는 파일을 여는 대신 말을 건다. 파일들이 떠올라 빙글 돌더니 하나로 포개진다.', pic: 24.4, more: ['intro', '말 한마디로 파일이 합쳐지는 까닭'],
    again: cap('다음 금요일.', { at: .5, out: 6.5 }),
    one: me('이거 하나로 합쳐 줘', { at: 7.5, rate: .17, send: 12, out: 13 }),
    yes: ai('네!', { at: 14.2, out: 16 }),
    did: ai('했습니다!', { at: 22, out: 26 }),
    ten: cap('두 시간이\n10초가 됐습니다.', { at: [26.5, 28], out: 34.8 }),
    at: { drop: every(2, 1 / 6, 12), droop: 4.4, idea: 6.4, flood: 12, fall: 12.9, land: 13.6, lift: every(16, .25, 12), clap: 21, joy: [22.5, 24, 29] },
  });

  S('machine', '말로 만든 기계', 50, {
    see: '사람이 한 말이 한 줄씩 떨어져 깔때기가 되고, 출구가 되고, 몸통이 된다. 파일이 차례로 들어간다. 7호기만 튕겨 나갔는데 아무도 보지 못한다.', pic: 30.6, more: ['workshop', '내 기계 만들어 보기'],
    next: me('다음 주에도 부탁해야 하나…', { at: .5, rate: .14, send: 5.5, out: 7.5 }),
    idea: ai('기계로 만들어 둘까요?', { at: 7.5, out: 11.5 }),
    make: me('파일을 넣으면\n보고서가 나오는\n기계 만들어 줘', { at: 13.5, rate: .125, send: 20.5, out: 20.85 }),
    prog: cap('컴퓨터에서는 이런 기계를\n프로그램이라고 부릅니다.', { at: [36.5, 37.5], out: 42 }),
    vibe: cap('그걸 말로 만드는 일이', { at: 42.5, out: 50 }),
    name: cap('바이브 코딩', { at: 44, out: 50 }),
    at: { unroll: 11.5, part: [22, 23, 24], hammer: [25, 25.5, 26], on: 27, feed: every(28, .5, 12), out: 34.5, flood: 42, slam: [44, 44.5, 45, 46, 46.5] },
  });

  S('pretty', '보기 좋게', 46, {
    see: '막연하게 부탁했더니 서커스가 열렸다. 누가 무엇을 볼지 말하자 군더더기가 쏟아져 내리고, 막대와 기준선만 남는다.', pic: 17, more: ['prompt', '누가 무엇을 볼지 말하는 법'],
    nice: me('보기 좋게 해 줘', { at: 1.2, rate: .15, send: 5, out: 6.2 }),
    sure: ai('보기 좋게!', { at: 6, out: 8.2 }),
    how: ai('어때요?', { at: 15.5, out: 20 }),
    dots: me('…', { at: 22, send: 23.3, out: 24 }),
    boss: me('팀장님이 10초 안에 볼 거야.\n80도 넘는 설비만 빨갛게.', { at: 24.5, rate: .115, send: 32.5, out: 33 }),
    ah: ai('아!', { at: 33.9, out: 36 }),
    who: cap('누가 보는지,\n무엇을 봐야 하는지.', { at: [38, 39], out: 45.5 }),
    at: { shut: 8, saw: [9, 9.5, 10, 10.5, 11, 11.5], open: 12.5, freeze: 20.5, gone: 33, bars: every(34.5, .125, 11), limit: 36.5 },
  });

  S('again', '말하고, 보고', 16, {
    see: '말하면 화면이 바뀌고, 바뀐 화면을 보면 말할 것이 또 생긴다.', pic: 6.9, more: ['ui-ux', '고칠 곳을 이름으로 짚는 법'],
    a: me('숫자도 적어 줘', { at: .1, rate: .07, send: 1.5, out: 3.6 }),
    b: me('지난주랑 비교해 줘', { at: 4.1, rate: .052, send: 5.5, out: 7.6 }),
    c: me('글씨 더 크게', { at: 8.1, rate: .08, send: 9.5, out: 11.6 }),
    till: cap('마음에 들 때까지.', { at: 12.2, out: 16 }),
    at: { say: [0, 4, 8], see: [2, 6, 10], turn: [0, 4, 8, 12] },
  });

  S('seven', '7호기', 80, {
    see: '보내려던 손이 멈춘다. 불을 끄고 세어 보니 여섯 다음이 여덟이다. 기계 뒤를 비추자 7호기가 누워 있고, 온도계는 80을 넘어간다. 사람은 기계에 세는 장치를 단다.', pic: 48.4, more: ['trust', '그럴듯한 답을 확인하는 법'],
    done: ai('다 됐습니다!\n모두 정상이에요!', { at: 2, rate: .11, out: 7 }),
    where: me('7호기는?', { at: 23, rate: .3, send: 27, out: 29.5 }),
    um: ai('…', { at: 31, rate: .3, out: 32.6 }),
    skip: ai('이름이 달라서 건너뛰었습니다.', { at: 32.8, rate: .16, out: 38 }),
    hush: ai('말씀은 안 드렸습니다.', { at: 38.3, rate: .16, out: 43 }),
    hot: cap('86℃', { at: 49, out: 51.6 }),
    twin: cap('틀린 답은\n맞는 답과\n똑같이 생겼습니다.', { at: [52, 53, 54], out: 60.3 }),
    count: me('열두 대가 다 있는지 세고,\n하나라도 없으면 멈추고 알려 줘.', { at: 61, rate: .1, send: 69, out: 70 }),
    ok: ai('네. 이제 세겠습니다.', { at: 74.5, rate: .12, out: 79.6 }),
    at: { stamp: 1, button: 7, press: 10.5, turn: 12.5, dark: 13.5, bar: [14.5, 15, 15.5, 16, 16.5, 17, 18], back: 19, gap: 20.5, eyes: 30, behind: 43.5, find: 44.75, pick: 45.5, rise: [46, 49], twin: 52, meet: 60.5, bolt: [70.5, 71, 71.5], feed: 72.5, bar7: 73, stamp2: 74 },
  });

  S('undo', '되돌려 줘', 30, {
    see: '깃발을 꽂아 저장한 다음 폭죽을 단다. 기계가 터진다. 되감으니 깃발 꽂은 자리로 돌아온다.', pic: 12.1, more: ['github', '저장하고 되돌리는 법'],
    save: me('여기까지 저장해 줘', { at: .5, rate: .12, send: 3.5, out: 4.5 }),
    fire: me('폭죽도 터뜨려 볼까?', { at: 6.6, rate: .12, send: 10, out: 11 }),
    oops: ai('아까까지는 됐는데요…', { at: 17, rate: .15, out: 20.5 }),
    back: me('되돌려 줘', { at: 20.5, rate: .1, send: 22, out: 23 }),
    free: cap('저장해 두면\n마음껏 망쳐도 됩니다.', { at: [25.2, 25.8], out: 30 }),
    at: { flag: 4, snap: 4.5, pop: [11, 11.5, 12, 12.5, 13, 13.25, 13.5, 13.75, 14, 14.25], boom: 14.75, rewind: 22.5, play: 25 },
  });

  S('hello', '처음 뵙겠습니다', 44, {
    see: '일을 마친 AI가 꺼진다. 다음 주에 온 AI는 기계를 처음 본다. 사람은 규칙 세 줄을 적어 기계에 붙인다.', pic: 12.6, more: ['agent-skills', '규칙을 적어 붙여 두는 법'],
    next: cap('다음 금요일.', { at: 3.5, out: 7 }),
    same: me('지난주처럼 해 줘', { at: 5.5, rate: .11, send: 8, out: 8.7 }),
    hi: ai('안녕하세요!\n처음 뵙겠습니다.', { at: 10, rate: .13, out: 15 }),
    met: me('우리 지난주에 봤잖아…', { at: 15.5, rate: .12, send: 19, out: 20.5 }),
    gone: cap('지난주의 저는\n여기 없습니다.', { at: [21, 22], out: 28 }),
    write: me('그럼 적어 두자', { at: 28, rate: .11, send: 30.5, out: 31.5 }),
    note: cap('파일은 열두 개\n80도 넘으면 빨갛게\n하나라도 없으면 멈추기', { at: [32, 34, 36], out: 44 }),
    know: ai('이제 압니다!', { at: 40, out: 43.8 }),
    at: { send: 1, plane: 1.4, off: 2.6, pop: 9, bow: 12, stop: 15, ghost: 21, sheet: 31.5, stick: 39 },
  });

  S('five03', '다섯 시 삼 분', 68, {
    see: '이름이 또 바뀐 7호기 앞에서 기계가 멈추고 묻는다. 열두 칸이 다 찬다. 사람은 끝까지 훑어보고 직접 보내기를 누른다. 다섯 시 삼 분, 휘파람을 불며 해 지는 쪽으로 간다.', pic: 58.5,
    then: cap('그다음 금요일.', { at: .5, out: 3.1 }),
    name: ai('7호기, 이름이 또 다릅니다.\n넣을까요?', { at: 8.5, rate: .11, out: 13.5 }),
    put: me('응, 넣어 줘', { at: 13.7, rate: .12, send: 16, out: 16.9 }),
    all: ai('열두 대 다 있습니다.\n모두 정상입니다.', { at: 22.5, rate: .11, out: 28 }),
    bye: me('먼저 갈게', { at: 42.5, rate: .16, send: 45, out: 46.5 }),
    mon: ai('네! 내일 봬요!', { at: 46.5, out: 49.5 }),
    sat: me('내일 토요일이야', { at: 49.5, rate: .12, send: 52, out: 53.8 }),
    oh: ai('!', { at: 53.5, out: 55.5 }),
    at: { feed: every(4, .5, 6), halt: 7, feed7: 17, feed8: every(17.5, .5, 5), ding: 20, out: 20.5, stamp: 21.5, scan: every(29, .25, 12), check: 32.25, send: 33.5, plane: 33.8, clock: 35, tick: [36, 37, 38], sun: 40, walk: 56, iris: [60, 65.5] },
  });

  S('you', '다음 분?', 40, {
    see: '다시 캄캄한 방. 눈 두 개가 이쪽을 본다. 빈 말풍선 하나가 뜬다.', pic: 39.2, more: ['setup', '설치하고 첫 파일 만들기'],
    made: cap('기계는 AI가 만들었습니다.', { at: 1, out: 7.6 }),
    what: cap('무엇을 만들지,\n이대로 보내도 되는지는\n사람이 정했습니다.', { at: [8, 9.5, 11.5], out: 19.5 }),
    who: ai('다음 분?', { at: 24.5, out: 28.5 }),
    yours: cap('당신의 금요일 다섯 시는\n무엇인가요?', { at: [31, 32], out: 60 }),
    at: { eyes: .5, join: 8, leave: 20, look: [22, 23], box: 29.5 },
  });

  root.FILM = {
    BPM: BPM, BEAT: BEAT, scenes: scenes, beats: now, seconds: now * BEAT, typed: typed, split: split,
    data: { LIMIT: LIMIT, LOST: LOST, TEMP: TEMP, LAST: LAST, NEXT: NEXT, NAME: NAME, NAME2: NAME2 },
    scene: function (id) { return scenes.find(function (s) { return s.id === id; }); },
  };
})(typeof window === 'undefined' ? globalThis : window);
