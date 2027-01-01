#!/usr/bin/env python3
"""대본(video/<덱>.txt)을 Gemini TTS 로 읽히고, 문장마다 시각을 재서 render.mjs 가 쓸 계획(plan.json)과 소리(mix.wav)를 만든다.

    uv run --no-project --python 3.12 --with numpy --with soundfile --with mlx-whisper python video/make/voice.py intro
      --dry      목소리 없이 글자 수로 길이를 어림한다 (요청 0번). 화면을 먼저 볼 때
      --check    이미 만든 목소리를 받아쓴 글과 대본을 견주어 다른 문장을 보여 준다

대본 쓰는 법은 video/README.md. 결과는 .cache/video/<덱>/ 에 놓인다.
한 번에 여러 장을 읽혀 요청 수를 아끼고, whisper(로컬)로 낱말의 시각을 얻어 문장 사이의 조용한 곳에서 자른다.
장마다 따로 저장하므로 고친 장만 다시 읽는다.
"""
import difflib
import hashlib
import importlib.util
import json
import pathlib
import re
import sys

import numpy as np
import soundfile as sf

ROOT = pathlib.Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('narration', ROOT / 'scripts' / 'build-narration.py')
narration = importlib.util.module_from_spec(spec)
spec.loader.exec_module(narration)

SR = 24000
VOICES = {
    '': ('Kore', '한국어 표준어. 사내 세미나에서 동료들에게 이야기를 들려주는 30대 여성 강사의 목소리. 또렷하고 따뜻하며 자신감 있다. '
                 '옆 사람에게 말하듯 자연스럽게 높낮이를 주고, 질문은 정말 궁금한 듯 묻고, 핵심 낱말에 살짝 힘을 준다. '
                 '낭독 투나 광고 투는 피한다. 보통보다 아주 조금 빠르게 읽는다. 단락 사이에서는 1초 넘게 쉰다.'),
    'AI': ('Puck', '한국어 표준어. 일은 열심히 하지만 눈치가 조금 없는 작은 AI 캐릭터의 목소리. 밝고 솔직하고 살짝 엉뚱하다. '
                   '틀린 것을 털어놓을 때는 멋쩍어한다. 과장된 만화 목소리는 피한다. 단락 사이에서는 1초 넘게 쉰다.'),
}
SPEED = 1.08
CHUNK = 620      # 한 요청에 담는 글자 수. 더 길면 목소리가 뒤로 갈수록 흔들린다
LEAD = {'cover': 1.3, 'flood': .8, '': .9}   # 장이 나타나고 첫 문장까지
TAIL = .75       # 마지막 문장이 끝나고 다음 장까지
GAP = .42        # 문장 사이


# ───────── 대본 읽기 ─────────

def parse(name):
    """대본 → {meta, slides: [{id, chapter, lines: [{who, say, sub, pause, acts: [...]}], after: [...]}]}"""
    meta, slides, cur, acts, pause = {}, [], None, [], 0.0
    for no, raw in enumerate((ROOT / 'video' / f'{name}.txt').read_text().splitlines(), 1):
        t = raw.strip()
        if not t or t.startswith('//'):
            continue
        if t.startswith('# '):
            if cur:
                cur['after'], cur['hold'] = acts, pause
            sid, _, chapter = t[2:].partition('|')
            cur = dict(id=sid.strip(), chapter=chapter.strip(), lines=[], prep=[])
            slides.append(cur)
            acts, pause = [], 0.0
        elif cur is None:
            k, _, v = t.partition(':')
            meta[k.strip()] = (meta[k.strip()] + '\n' if k.strip() in meta else '') + v.strip()
        elif t.startswith('>'):
            m = re.match(r'>\s*(?:([+-]\d+(?:\.\d+)?)|@(\S+))?\s*(\w+)\s*(.*)$', t)
            if not m:
                raise SystemExit(f'{name}.txt:{no} 알 수 없는 줄: {t}')
            off, word, verb, arg = m.groups()
            if verb == 'pause':
                pause += float(arg)
            elif verb in ('title', 'set'):   # 쇼츠: 장이 나오기 전에 제목을 바꾸거나 화면을 손본다
                cur['prep'].append([verb, arg.strip()])
            elif verb in ('next', 'click', 'point', 'drag', 'type', 'hide', 'js'):
                acts.append(dict(off=float(off or 0), word=word, do=verb, arg=arg.strip(), no=no))
            else:
                raise SystemExit(f'{name}.txt:{no} 모르는 동작: {verb}')
        else:
            who = 'AI' if t.startswith('AI:') else ''
            t = t[3:].strip() if who else t
            say = re.sub(r'\{([^|{}]*)\|([^{}]*)\}', r'\1', t)   # {읽는 말|적는 글}
            sub = re.sub(r'\{([^|{}]*)\|([^{}]*)\}', r'\2', t)
            cur['lines'].append(dict(who=who, say=say, sub=sub, pause=pause, acts=acts))
            acts, pause = [], 0.0
    if cur:
        cur['after'], cur['hold'] = acts, pause
    return meta, slides


# ───────── 목소리 ─────────

def key(who, lines):
    return hashlib.sha1(json.dumps([VOICES[who], SPEED, narration.MODEL, [l['say'] for l in lines]], ensure_ascii=False).encode()).hexdigest()[:12]


def squash(t):
    return re.sub(r'[^0-9A-Za-z가-힣]', '', t).lower()


def hear(pcm):
    import mlx_whisper
    audio = np.interp(np.arange(0, len(pcm), SR / 16000), np.arange(len(pcm)), pcm).astype(np.float32)

    def read(a, z):
        r = mlx_whisper.transcribe(audio[int(a * 16000):int(z * 16000)], path_or_hf_repo='mlx-community/whisper-large-v3-turbo', language='ko',
                                   word_timestamps=True, condition_on_previous_text=False)
        return [(w['word'], a + w['start'], a + min(w['end'], w['start'] + 1.5)) for s in r['segments'] for w in s.get('words', [])]
    total = len(pcm) / SR
    words, runs, more = read(0, total), quiet_runs(pcm), []
    # 가끔 몇 초를 통째로 건너뛴다. 말소리가 있는데 받아쓴 글이 없는 곳은 그곳만 다시 듣는다
    for a, z in zip([0.0] + [w[2] for w in words], [w[1] for w in words] + [total]):
        if z - a - sum(max(0, min(z, q[1]) - max(a, q[0])) for q in runs) > 1:
            more += [w for w in read(a, z) if w[1] < z]
    return sorted(words + more, key=lambda w: w[1])


def quiet_runs(pcm, least=.1):
    n = SR // 100
    f = pcm[:len(pcm) // n * n].reshape(-1, n)
    db = 20 * np.log10(np.sqrt((f ** 2).mean(1)) + 1e-9)
    q = db < np.percentile(db, 95) - 38
    runs, a = [], None
    for i, v in enumerate(np.append(q, False)):
        if v and a is None:
            a = i
        elif not v and a is not None:
            if (i - a) / 100 >= least:
                runs.append((a / 100, i / 100))
            a = None
    return runs


def cut(pcm, lines):
    """한 번에 읽은 소리를 문장마다 자른다. [(소리, 받아쓴 글, 믿을 만한가)]"""
    words = hear(pcm)
    heard, at = '', []
    for w, a, z in words:
        s = squash(w)
        for i in range(len(s)):
            at.append((a + (z - a) * i / max(1, len(s)), a + (z - a) * (i + 1) / max(1, len(s))))
        heard += s
    want = [squash(l['sub']) for l in lines]
    whole = ''.join(want)
    pairs = [(0, 0)]
    for b in difflib.SequenceMatcher(None, whole, heard, autojunk=False).get_matching_blocks():
        pairs += [(b.a, b.b), (b.a + b.size, b.b + b.size)]
    pairs.append((len(whole), len(heard)))
    xs, ys = zip(*pairs)
    total, runs = len(pcm) / SR, quiet_runs(pcm)
    edges, marks, sure, pos = [0.0], [0], [True], 0
    for w in want[:-1]:
        pos += len(w)
        h = int(round(np.interp(pos, xs, ys)))
        a = at[h - 1][1] if 0 < h <= len(at) else 0
        z = at[h][0] if h < len(at) else total
        near = [(min(r[1], z + .5) - max(r[0], a - .5), r) for r in runs if r[1] > a - .5 and r[0] < z + .5 and r[0] > edges[-1]]
        best = max(near, default=None)
        edges.append(sum(best[1]) / 2 if best else (a + z) / 2)
        sure.append(bool(best) and best[1][1] - best[1][0] >= .16)
        marks.append(h)
    edges.append(total)
    marks.append(len(heard))
    sure.append(True)
    out = []
    for i in range(len(lines)):
        p = pcm[int(edges[i] * SR):int(edges[i + 1] * SR)]
        loud = np.nonzero(np.abs(p) > .012)[0]
        if len(loud):
            p = p[max(0, loud[0] - int(.04 * SR)):loud[-1] + int(.12 * SR)]
        p = p.copy()
        n = min(len(p) // 2, int(.01 * SR))
        p[:n] *= np.linspace(0, 1, n)
        p[-n:] *= np.linspace(1, 0, n)
        out.append((p, heard[marks[i]:marks[i + 1]], sure[i] and sure[i + 1]))
    return out


def level(pcm):
    """말소리가 나는 부분의 크기를 맞춘다"""
    n = SR // 50
    r = np.sqrt((pcm[:len(pcm) // n * n].reshape(-1, n) ** 2).mean(1))
    return np.clip(pcm * (.11 / np.sqrt((r[r > r.max() * .08] ** 2).mean())), -.97, .97)


def faster(pcm, rate):
    import subprocess
    p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-af', f'atempo={SPEED}', '-ar', str(SR), '-f', 'f32le', '-'],
                       input=pcm.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32)


def voices(slides, folder):
    """장과 목소리마다 한 묶음. 없는 묶음만 모아서 읽힌다"""
    folder.mkdir(parents=True, exist_ok=True)
    todo = {}
    for s in slides:
        for who in VOICES:
            ls = [l for l in s['lines'] if l['who'] == who]
            if ls and not (folder / f'{key(who, ls)}.json').exists():
                todo.setdefault(who, []).append((s['id'], ls))
    asks = []
    for who, items in todo.items():
        size = 0
        for it in items:
            n = sum(len(l['say']) for l in it[1])
            if not asks or asks[-1][0] != who or size + n > CHUNK:
                asks.append((who, []))
                size = 0
            asks[-1][1].append(it)
            size += n
    print(f'읽힐 묶음 {len(asks)}개 (요청 {len(asks)}번)', flush=True)
    for k, (who, items) in enumerate(asks, 1):
        text = '\n\n'.join(' '.join(l['say'] for l in ls) if not who else '\n\n'.join(l['say'] for l in ls) for _, ls in items)
        print(f'[{k}/{len(asks)}] {who or "내레이션"} {items[0][0]}…{items[-1][0]} {len(text)}자', flush=True)
        raw, rate = narration.tts(text, *VOICES[who])
        pcm = level(faster(np.frombuffer(raw, np.int16).astype(np.float32) / 32768, rate))
        every = [l for _, ls in items for l in ls]
        parts = cut(pcm, every)
        lost = [l['sub'] for (p, h, _), l in zip(parts, every) if len(p) < SR * .2 or not h]
        if lost:
            raise SystemExit('소리를 문장대로 자르지 못했습니다. 다시 돌리면 이 묶음만 새로 읽힙니다:\n  ' + '\n  '.join(lost))
        i = 0
        for sid, ls in items:
            mine = parts[i:i + len(ls)]
            i += len(ls)
            kk = key(who, ls)
            sf.write(folder / f'{kk}.wav', np.concatenate([p for p, _, _ in mine]), SR, subtype='PCM_16')
            (folder / f'{kk}.json').write_text(json.dumps([dict(n=len(p), heard=h, sure=ok, sub=l['sub']) for (p, h, ok), l in zip(mine, ls)], ensure_ascii=False))


# ───────── 시각 정하기 ─────────

def guess(line):
    return .35 + len(re.sub(r'\s', '', line['say'])) / 6.6


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    dry = '--dry' in sys.argv
    if len(args) != 1:
        raise SystemExit(__doc__)
    name = args[0]
    out = ROOT / '.cache' / 'video' / name
    meta, slides = parse(name)
    if name == 'use-cases':
        return recorded(name, meta, slides, out)
    short = name.startswith('shorts/')
    if short:
        global GAP, TAIL
        LEAD.update({'cover': .12, 'flood': .2, '': .2})
        GAP, TAIL = .26, .3
    own = ROOT / 'video' / f'{name}.html'   # 쇼츠만의 화면이 따로 있으면 그것을 쓴다
    html = (own if own.exists() else ROOT / name.split('/')[-1] / 'index.html').read_text()
    kinds = {}
    for m in re.finditer(r'<section([^>]*)>', html):
        i = re.search(r'\bid="([^"]+)"', m[1])
        c = re.search(r'class="([^"]*)"', m[1])
        if i:
            kinds[i[1]] = (c[1] if c else '').split()
    order = list(kinds)
    for s in slides:
        if s['id'] not in kinds:
            raise SystemExit(f'{name}/ 에 없는 장: {s["id"]}')
    if not short and [order.index(s['id']) for s in slides] != sorted(order.index(s['id']) for s in slides):
        raise SystemExit('장의 차례가 덱과 다릅니다')
    skipped = [i for i in order if i not in {s['id'] for s in slides}]
    if skipped and not short:
        print('영상에서 뺀 장:', ', '.join(skipped))
    if not dry:
        voices(slides, out / 'voice')
    t, plan, pieces, odd = 0.0, [], [], []
    for s in slides:
        kind = next((k for k in ('cover', 'flood') if k in kinds[s['id']]), '')
        clips = {}
        if not dry:
            for who in VOICES:
                ls = [l for l in s['lines'] if l['who'] == who]
                if ls:
                    kk = key(who, ls)
                    pcm, _ = sf.read(out / 'voice' / f'{kk}.wav', dtype='float32')
                    i = 0
                    for l, c in zip(ls, json.loads((out / 'voice' / f'{kk}.json').read_text())):
                        clips[id(l)] = pcm[i:i + c['n']]
                        i += c['n']
                        a, b = squash(l['sub']), c['heard']
                        r = max(difflib.SequenceMatcher(None, x, b, autojunk=False).ratio() for x in (a, squash(l['say'])))  # 받아쓴 글은 1,120 일 수도, 천백이십 일 수도 있다
                        rate = len(squash(l['say'])) / (c['n'] / SR)
                        if r < .82 or not c['sure'] or not 3.6 < rate < 10:
                            odd.append(f'  {s["id"]}: 닮음 {r:.2f}, 1초에 {rate:.1f}자{"" if c["sure"] else ", 자른 곳이 불확실"}\n     대본 {l["sub"]}\n     들림 {b}')
        u, lines, acts = LEAD[kind], [], []

        def place(a, start, dur, say):
            at = start + a['off']
            if a['word']:
                k = say.find(a['word'])
                if k < 0:
                    raise SystemExit(f'{name}.txt:{a["no"]} 다음 문장에 "{a["word"]}" 이 없습니다')
                at = start + dur * k / max(1, len(say))
            acts.append(dict(t=round(max(.05, at), 3), do=a['do'], arg=a['arg'], no=a['no']))
        for n, l in enumerate(s['lines']):
            if n:
                u += GAP
            u += l['pause']
            d = len(clips[id(l)]) / SR if not dry else guess(l)
            for a in l['acts']:
                place(a, u, d, l['say'])
            if not dry:
                pieces.append((t + u, clips[id(l)]))
            lines.append(dict(a=round(u, 3), z=round(u + d, 3), text=l['sub'], who=l['who']))
            u += d
        for a in s['after']:
            place(a, u, 0, '')
        u += s['hold'] + TAIL + ((.5 if short else 2.6) if s is slides[-1] else 0)
        u = round(u * 30) / 30
        plan.append(dict(id=s['id'], n=order.index(s['id']), chapter=s['chapter'], start=round(t, 4), dur=u, lines=lines, prep=s['prep'], acts=sorted(acts, key=lambda a: a['t'])))
        t += u
    out.mkdir(parents=True, exist_ok=True)
    (out / 'plan.json').write_text(json.dumps(dict(deck=name, meta=meta, dry=dry, total=t, slides=plan), ensure_ascii=False, indent=1))
    said = sum(len(l['say']) for s in slides for l in s['lines'])
    print(f'{name}: {len(slides)}장, {said}자, {int(t // 60)}분 {t % 60:.0f}초{" (어림)" if dry else ""}')
    if odd:
        print(f'들어 볼 문장 {len(odd)}개:\n' + '\n'.join(odd))
    if not dry:
        mix(pieces, plan, t, out, short)


def recorded(name, meta, slides, out):
    """이미 내레이션이 있는 덱. 덱이 스스로 박자를 넘기므로(문장 길이 + 0.35초) 같은 시각에 그 mp3 를 놓는다"""
    import subprocess
    js = (ROOT / name / 'audio' / 'manifest.js').read_text()
    manifest = json.loads(js[js.index('window.NARRATION = ') + 19:].rstrip().rstrip(';'))
    chapter = {s['id']: s['chapter'] for s in slides}
    t, plan, pieces = 0.0, [], []
    for n, (nid, ls) in enumerate(manifest.items()):
        u, lines = 0.0, []
        for l in ls:
            raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(ROOT / name / 'audio' / l['f']), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
            pieces.append((t + u, np.frombuffer(raw, np.float32)))
            lines.append(dict(a=round(u, 3), z=round(u + l['d'], 3), text=l['t'], who=''))
            u += l['d'] + .35
        u = round((u + 1.1 + (2.6 if n == len(manifest) - 1 else 0)) * 30) / 30
        plan.append(dict(id=nid, n=n, chapter=chapter.get(nid, ''), start=round(t, 4), dur=u, lines=lines, acts=[]))
        t += u
    out.mkdir(parents=True, exist_ok=True)
    (out / 'plan.json').write_text(json.dumps(dict(deck=name, meta=meta, dry=False, total=t, slides=plan), ensure_ascii=False, indent=1))
    print(f'{name}: {len(plan)}장, {int(t // 60)}분 {t % 60:.0f}초')
    mix(pieces, plan, t, out)


def mix(pieces, plan, total, out, short=False):
    """말소리에 단추 누르는 소리와 처음·끝의 화음(필름의 마지막 화음)을 얹는다"""
    rate = 48000
    track = np.zeros((int((total + .5) * rate), 2), np.float32)

    def add(at, x, g=1.0):
        i = int(at * rate)
        x = (x if x.ndim == 2 else np.repeat(x[:, None], 2, 1))[:max(0, len(track) - i)]
        track[i:i + len(x)] += x * g
    for at, pcm in pieces:
        add(at, np.interp(np.arange(len(pcm) * 2) / 2, np.arange(len(pcm)), pcm).astype(np.float32))
    tt = np.arange(int(.05 * rate)) / rate
    tick = (np.sin(2 * np.pi * 1900 * tt) * np.exp(-tt * 190) + .6 * np.sin(2 * np.pi * 620 * tt) * np.exp(-tt * 110)).astype(np.float32)
    for s in plan:
        for a in s['acts']:
            if a['do'] == 'click':
                add(s['start'] + a['t'], tick, .09)
    chord = ROOT / '.cache' / 'film' / 'end.wav'
    if chord.exists():
        x, r = sf.read(chord, dtype='float32', always_2d=True)
        x = np.stack([np.interp(np.arange(0, len(x), r / rate), np.arange(len(x)), x[:, c]) for c in range(x.shape[1])], 1).astype(np.float32)
        x = x if x.shape[1] == 2 else np.repeat(x, 2, 1)
        add(.0, x, .16 if short else .28)
        add(max(0, total - (1.6 if short else 3.4)), x, .22 if short else .4)
    sf.write(out / 'mix.wav', np.clip(track, -1, 1), rate, subtype='PCM_16')


if __name__ == '__main__':
    main()
