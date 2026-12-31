"""〈금요일 다섯 시〉 음악과 소리. 박자는 script.js 에서 읽는다.

    uv run --with numpy --with scipy --with soundfile python film/make/score.py            → film/film.m4a
    …/score.py --check 폴더                                                                 → 확인용 그림과 숫자도 남긴다

이야기에서 7호기가 빠져 있는 동안에는 가락에도 일곱째 음 '시'가 없다. 나올 자리에서 나무토막 소리만 난다.
마지막 금요일에 7호기가 들어가는 순간 '시'가 처음 울리고, 그 뒤로는 가락이 온전하다.
"""
import os, sys, time, subprocess
import numpy as np
import soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import band as B
from band import *

T0 = time.time()
S = {s['id']: s for s in FILM['scenes']}
fetch()

# ───────── 자주 쓰는 묶음 ─────────
CH = {  # 화음: (낮은 으뜸음, 낮은 다섯째 음, 가운데 화음)
    'C': ('C2', 'G1', ['E4', 'G4', 'C5']), 'F': ('F1', 'C2', ['F4', 'A4', 'C5']), 'G': ('G1', 'D2', ['F4', 'G4', 'D5']), 'Am': ('A1', 'E2', ['E4', 'A4', 'C5']), 'Dm': ('D2', 'A1', ['F4', 'A4', 'D5']),
    'Cm': ('C2', 'G1', ['Eb4', 'G4', 'C5']), 'Ab': ('Ab1', 'Eb2', ['Eb4', 'Ab4', 'C5']), 'D': ('D2', 'A1', ['F#4', 'A4', 'D5']), 'Eb': ('Eb2', 'Bb1', ['Eb4', 'G4', 'Bb4']), 'Bb': ('Bb1', 'F2', ['F4', 'Bb4', 'D5']),
    'G7': ('G1', 'D2', ['F4', 'B4', 'D5']),  # '시'가 든 화음. 7호기를 찾은 뒤에만 쓴다
}
THEME = {  # 가락 여덟 마디 (음, 박)
    1: [('C5', 1), ('E5', .5), ('C5', .5), ('G4', 1), (None, .5), ('G4', .5)], 2: [('A4', 1), ('C5', .5), ('A4', .5), ('F4', 1.5), (None, .5)],
    3: [('G4', .5), ('A4', .5), ('B4', 1), ('D5', 1), ('B4', 1)], 4: [('C5', 2), (None, 2)],
    5: [('C5', 1), ('E5', .5), ('C5', .5), ('G4', 1), (None, .5), ('G4', .5)], 6: [('A4', 1), ('C5', .5), ('A4', .5), ('F5', 1.5), ('E5', .5)],
    7: [('D5', .5), ('C5', .5), ('B4', 1), ('G4', .5), ('A4', .5), ('B4', 1)], 8: [('C5', 3), (None, 1)],
}
DEG = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5']  # 1호기~12호기의 음. 일곱째가 '시'


def tune_(bars, beat, who, up=0, vel=.8, whole=False, short=.8, upto=99):
    """가락. whole 이 아니면 '시' 자리에서 나무토막 소리만 난다"""
    b = beat
    for bar in bars:
        for note, d in THEME[bar]:
            if b - beat >= upto: return
            if note == 'B4' and not whole: tok(b, .16)
            elif note:
                for w in who: play(w, midi(note) + up + (12 if w in ('xyl', 'glk', 'pc') else 0), b, d * short, vel)
            b += d


def tok(b, g=.16, pan=.1): one('wood/wood_click_f.wav', b, g, pan, 3)
def bd(b, v=.6): one('perc/BDrumNewhit_v%d_rr1_Sum.wav' % (2 if v < .45 else 4 if v < .8 else 6), b, v, 0, bus='mus')
def sn(b, v=.4, pan=.12): one('perc/Snare2-HitSN_v%d_rr%d_Sum.wav' % (1 if v < .25 else 3 if v < .5 else 5 if v < .8 else 7, 1 + int(b * 2) % 2), b, v * .62, pan, bus='mus')
def shk(b, v=.2): one('shk/shake%d.wav' % (1 + int(b * 4) % 4), b, v * .55, -.35, bus='mus', dur=.16)
def tam(b, v=.3): one('perc/Tamb1-Hit_v1_rr%d_Sum.wav' % (1 + int(b) % 2), b, v * .5, .35, bus='mus', dur=.35)
def crash(b, v=.6, dur=2.6): one('cym/susp_hit_metal_2_%s.wav' % ('ff' if v > .5 else 'mf'), b, v * .62, -.2, bus='mus', dur=dur)
def swell(b, dur, v=.5):
    """부풀어 오르는 심벌. b+dur 에서 가장 크다"""
    x = raw('cym/susp_hit_softmall_roll2_cresc.wav')[0]; n = int(dur * BEAT * SR); pk = int(np.argmax(np.convolve(np.abs(x).max(1), np.ones(4000) / 4000, 'same'))); a = max(0, pk - n); y = x[a:pk].copy(); k = min(len(y), int(.25 * n)); y[:k] *= (np.linspace(0, 1, k) ** 2)[:, None]; put('mus', y, b + dur - len(y) / SR / BEAT, v, -.15)
def timp(note, b, v=.7, roll=0):
    k = TIMP[int(np.argmin([abs(t[0] - midi(note)) for t in TIMP]))]
    if roll: x = shift('timproll/Timpani%d_Roll_v%d_rr1_Sum.wav' % (k[1], 4 if k[1] == 5 else 5), midi(note) - k[0]); n = min(len(x), int(roll * BEAT * SR)); y = x[:n] * (np.linspace(.12, 1, n) ** 1.6)[:, None]; put('mus', y, b, v * 1.1, -.1)
    else: one('timp/Timpani%d_Hit_v%d_rr1_Sum.wav' % (k[1], 3 if v > .5 else 1), b, v, -.1, midi(note) - k[0], bus='mus', dur=1.6)
def stab(notes, b, d=.4, v=.85, who=('tp', 'tn', 'hn')):
    for i, n in enumerate(notes): play('tn' if midi(n) < 60 and 'tn' in who else 'tp' if 'tp' in who else who[0], n, b, d, v)
def chord(c, b, d=.3, v=.55, who=('pzV', 'pzA')):
    for i, n in enumerate(CH[c][2]): play(who[0] if i else who[-1], n, b + i * .012, d, v)
def oom(b, seq, v=.62, kit=True, fast=False, bass=('pzB',), ch=('pzV', 'pzA')):
    """쿵 짝. seq [(화음, 박)]. fast 면 두 배로 촘촘하다"""
    for c, d in seq:
        root, fifth, _ = CH[c]
        for i in range(int(d)):
            for w in bass:
                if fast or i % 2 == 0: play(w, midi(root if (i % 2 == 0 if fast else i % 4 == 0) else fifth) + (12 if w == 'pzC' else 0), b + i, .5, v * (1 if w != 'tb' else .85))
            if fast: chord(c, b + i + .5, .22, v * .72, ch); kit and sn(b + i + .5, v * .42)
            elif i % 2: chord(c, b + i, .3, v * .8, ch); kit and sn(b + i, v * .34)
            if kit: shk(b + i + .5, v * .5); (i % 4 == 0) and bd(b + i, v * .55)
        b += d
def arp(notes, b, step=.25, v=.45, who='harp', d=1.6):
    for i, n in enumerate(notes): play(who, n, b + i * step, d, v)
def gliss(a, z, b, dur, v=.5, who='harp', scale=(0, 2, 4, 7, 9)):
    A, Z = midi(a), midi(z); L = [m for m in range(min(A, Z), max(A, Z) + 1) if m % 12 in scale]; L = L if Z > A else L[::-1]
    for i, m in enumerate(L): play(who, m, b + dur * i / len(L), 1.4, v * (.6 + .4 * i / len(L)))
def pad(notes, b, d, v=.4, sw=(1, 1), who=None):
    for n in notes: m = midi(n); sus(who or ('vc' if m < 53 else 'va' if m < 65 else 'vn'), n, b, d, v, sw, att=.25)


# 팀파니는 이름에 음이 없어서 가장 센 배음을 재어 쓴다
def pitch(path): x = raw(path)[0].mean(1)[int(.05 * SR):int(.75 * SR)]; F_ = np.abs(np.fft.rfft(x * np.hanning(len(x)), 1 << 18)); fr = np.fft.rfftfreq(1 << 18, 1 / SR); m = (fr > 55) & (fr < 220); return 69 + 12 * np.log2(fr[np.argmax(F_ * m)] / 440)
TIMP = [(pitch('timp/Timpani%d_Hit_v3_rr1_Sum.wav' % i), i) for i in range(1, 6)]


def typing(scene, name, g=1.0, note='G5', pan=-.12):
    """대본에 적힌 대로 글쇠를 누르고 보낸다. 말풍선이 뜨고 지는 소리도 함께"""
    s = S[scene]; l = s['lines'][name]; o = s['start']; pop(o + l['at'] - .3, .13, 520, pan)
    last, n = -9, 0
    for i, now in enumerate(l['keys']):  # 화면은 빨라도 손은 초당 열 번쯤까지만 두드린다. 새 글자가 시작될 때가 더 크다
        t = l['at'] + i * l['rate']; new = len(now) != n; n = len(now)
        if (t - last) * BEAT >= (.082 if new else .1): key(o + t, g * (1 if new else .6), pan); last = t
    if l.get('send') is not None: enter(o + l['send'], g, note)
def speak(scene, name, base=64, **k):
    s = S[scene]; l = s['lines'][name]; pop(s['start'] + l['at'] - .3, .12, 380, .16); babble(l, s['start'], base, **k)


LIT = 1.2  # web.js 의 F.LIGHT


# ═════════ 1막 ═════════
def open_():
    o = S['open']['start']; A = S['open']['at']; arp(['C4', 'G4', 'E5'], o + .1, .5, .3); snore(o + 0, .085)
    typing('open', 'ask', 1.1); pop(o + A['wake'] - .22, .2, 900, 0, .45); boing(o + A['wake'], .13, 210, 0, .4); play('xyl', 'G5', o + A['wake'], .2, .6); play('xyl', 'C6', o + A['wake'] + .12, .3, .7)
    speak('open', 'yes', 67); one('perc/Ratchet1-Crank_v1_rr1_Sum.wav', o + A['pull'] - .1, .3, .3, 2, .22)
    b = o + A['light']; one('wood/slapstick2.wav', b, .3, .3); bd(b, .9); timp('C2', b, .9); crash(b, .7, 3.5); stab(['C4', 'E4', 'G4', 'C5'], b, .5, .9); play('tb', 'C2', b, .5, .9); play('pzB', 'C2', b, .6, .9); gliss('C4', 'C6', b, .9, .5)
    for t, top, c in zip(A['slam'], ['C5', 'E5', 'G5', 'A5', 'G5', 'C6'], ['C', 'C', 'C', 'F', 'G', 'C']):
        r = CH[c][0]; thud(o + t, .34, 105); bd(o + t, .75); timp(r, o + t, .6); play('tb', r, o + t, .4, .85); play('pzB', r, o + t, .5, .8); play('tp', top, o + t, .35, .9); play('xyl', midi(top), o + t, .3, .6)
        for n in CH[c][2][:2]: play('tn', midi(n), o + t, .35, .8)
    crash(o + 12, .55, 3); [play('pzV', n, o + 12.5 + i * .25, .3, .6) for i, n in enumerate(['G5', 'E5', 'C5'])]
    slide('C5', 'A5', o + A['lift'], 1.1, .05, 0, 1.2, .3); tok(o + A['bump'], .3); boing(o + A['bump'], .1, 260, 0, .35); [one('metal/chain.wav', o, 0) for _ in ()]; slide('C5', 'C7', o + 15.0, .75, .075, 0, .8); whoosh(o + 15.0, .9, .22, 500, 3500)


def friday():
    s = S['friday']; o, A = s['start'], s['at']; slide('G5', 'C4', o + A['fall'], .75, .06); b = o + A['land']
    thud(b, 1, 78, 0, .5); bd(b, 1); timp('C2', b, .9); play('tb', 'C2', b, .7, .9); play('pno', 'C2', b, 1.5, .9); crash(b, .35, 1.6); one('misc/metal_hit4.wav', b, .1, .3, -5)
    for i, t in enumerate(A['drop'][:11]):
        b = o + t; paper(b, .3, (i % 3 - 1) * .4, 1 + i * .03)
        if i == 6: tok(b, .3); boing(b, .1, 190, .3, .3)
        else: play('mar', DEG[i], b, .4, .62); play('pzV', DEG[i], b, .3, .6)
        if i % 2 == 0: play('pzB', 'C2' if i % 4 == 0 else 'G1', b, .5, .65); shk(b + .5, .3)
        else: sn(b, .2)
    b = o + A['drop'][11]; [play('pzB', n, o + 7.5 + i * .5, .3, .5) for i, n in enumerate(['G1', 'A1', 'C2'])]
    slide('E6', 'G4', b - .75, .72, .05, -.4); thud(b, .7, 120, -.4, .22); one('perc/LogDrumLo_MedM_v3_rr1_Sum.wav', b, .5, -.4); one('metal/flexatone_fast.wav', b + .1, .12, -.4, dur=.8)
    pop(b + 1.55, .2, 300, -.4); play('pzV', 'G4', b + 1.75, .2, .5); play('pzV', 'C5', b + 2.0, .2, .6); oom(o + 12, [('C', 2)], .5)
    b = o + A['sheet']; [play('fl', n, b + i * .25, .22, .45) for i, n in enumerate(['G5', 'E5', 'A5', 'F5', 'D5', 'G5', 'C5', 'E5'])]; rustle(b, 1, .05, .3); paper(b + 2, .34, .3, .7); thud(b + 2, .3, 95, .3, .2)
    # 한숨 섞인 단조
    oom(o + 16, [('Cm', 4), ('Ab', 2), ('G', 2)], .5, kit=False); [play('bn', n, o + 16 + t, d * .85, .6) for n, t, d in [('C4', 0, 1), ('Eb4', 1, .5), ('C4', 1.5, .5), ('G3', 2, 1), ('G3', 3.5, .5), ('Ab3', 4, 1), ('C4', 5, .5), ('Ab3', 5.5, .5), ('G3', 6, 1)]]
    bend('bnS', 'Eb3', 'A2', o + A['sigh'], 1.6, .55, 1.4); whoosh(o + 21.8, 2.1, .25, 260, 1900)


def copy():
    s = S['copy']; o, A = s['start'], s['at']; whoosh(o - .1, .8, .25, 1800, 500); thud(o + .7, .45, 100, 0, .2); one('wood/slapstick_quiet1.wav', o + .7, .25)
    key_ = [0, 0, 0, 2, 2, 2, 3, 3, 5, 5, 7, 7]
    for i in range(12):
        a, z = A['copy'][i], A['paste'][i]; m = 60 + key_[i]; v = .6 + i * .02
        play('mar', m + 7, o + a, .3, v); play('pzC', m - 5, o + a, .3, v); one('sn/snare1_click.wav', o + a, .28, -.4, 4); rustle(o + a, .12, .05, -.4, 3)
        play('mar', m + 12, o + z, .3, v + .08); play('pzV', m + 12, o + z, .3, v); play('pzC', m, o + z, .3, v); paper(o + z, .3, .4, 1.25); one('wood/wood_click_mp.wav', o + z, .3, .4)
    line = [(t, 48 + key_[max([i for i in range(12) if A['paste'][i] <= t] or [0])]) for t in range(3, 14)]  # 낮은 현이 붙여넣는 음을 따라 올라간다
    for t, n in line:
        for k in ((0, .5) if t >= 8 else (0,)): play('vcK', n, o + t + k, .35, .5 + t * .02); (t + k >= 10) and play('vnK', midi(n) + 12, o + t + k, .3, .5)
    for i in range(24): tick(o + 4 + i * .5, .05 + .003 * i, i % 2 == 0)
    pad(['G3', 'D4', 'Ab4'], o + 13.9, 2.1, .4, (.3, 1), 'vnT'); b = o + A['paste'][11]; bd(b, .7); play('tb', 'C2', b, .5, .8); chord('Cm', b, .4, .8); play('glk', 'C6', o + A['done'], 1, .5)
    bend('bnS', 'C4', 'C3', o + A['flop'], .75, .7, 1.6); thud(o + A['flop'] + .42, .4, 90, .3, .2); b = o + A['dark']; thud(b, .42, 62, 0, .6); one('sn/snare1_click.wav', b, .4, 0, -5)
    for t, d, L, v in [(19, 1.05, ['C2', 'C3', 'G3', 'Eb4'], .75), (20, 5, ['Ab1', 'Ab2', 'Eb3', 'C4'], .85)]: [play('pno', n, o + t, d, v) for n in L]; bd(o + t, .4)
    for i in range(8): tick(o + 18.5 + i, .13, i % 2 == 0, .3)
    for i in range(12): tick(o + 26.5 + 1.9 * (i / 12) ** .72, .1 + i * .008, i % 2 == 0, .3)
    whoosh(o + 27.3, 1.8, .4, 260, 3200, (.6, -.5), .75)


def ask():
    s = S['ask']; o, A = s['start'], s['at']; oom(o + 0, [('C', 2)], .48, kit=False)
    for i in range(12): b = o + A['drop'][i]; paper(b, .2, .4, 1.1 + i * .04); (i != 6) and play('mar', DEG[i], b, .2, .5)
    oom(o + 4, [('F', 2)], .42, kit=False); bend('bnS', 'C4', 'G3', o + A['droop'], .9, .5, 1.3); one('tri/Triangle3-Hit_v2_rr1_Sum.wav', o + A['idea'], .22, .1, dur=1.4); play('glk', 'E6', o + A['idea'], .8, .55); play('glk', 'G6', o + A['idea'] + .25, .9, .6)
    typing('ask', 'one', 1.05, 'C6'); play('pzB', 'C2', o + 8, .4, .5); play('pzB', 'G1', o + 10, .4, .5); play('pzB', 'A1', o + 11, .3, .5)
    b = o + A['flood']; bd(b, .8); gliss('C4', 'E6', b, 1.1, .62); crash(b, .5, 2.4); whoosh(b - .1, 1.2, .35, 350, 3800); pad(['C3', 'G3', 'E4', 'C5'], b, 1.6, .4, (1, .4))
    slide('C6', 'C4', o + A['fall'], .66, .055); b = o + A['land']; thud(b, .9, 88, 0, .4); bd(b, .85); timp('C2', b, .7); boing(b + .05, .07, 130, 0, .4); speak('ask', 'yes', 67)
    # 파일이 하나씩 떠올라 돈다
    for i, t in enumerate(A['lift']): b = o + t; (i != 5) and (play('mar', ['C4', 'D4', 'E4', 'F4', 'G4', '', 'A4', 'C5', 'D5', 'E5', 'F5', 'G5'][i], b, .3, .6), play('pzV', ['C4', 'D4', 'E4', 'F4', 'G4', '', 'A4', 'C5', 'D5', 'E5', 'F5', 'G5'][i], b, .25, .55)); (i == 5) and tok(b, .16); whoosh(b, .35, .07, 900, 2600, (.4, -.3))
    oom(o + 16, [('C', 2), ('F', 2)], .55, fast=True, kit=False); [pad(L, o + t, d, v, w, 'vnT') for L, t, d, v, w in [(['E4', 'G4', 'C5'], 17, 1, .3, (.3, .7)), (['F4', 'A4', 'C5'], 18, 2, .36, (.6, 1)), (['F4', 'G4', 'D5'], 20, .95, .4, (.9, 1))]]; timp('G2', o + 19, .5, 1.95); swell(o + 18.6, 2.4, .5)
    b = o + A['clap']; one('wood/slapstick1.wav', b, .55); bd(b, 1); crash(b, .75, 3); stab(['C4', 'E4', 'G4', 'C5'], b, .4, .95); play('tb', 'C2', b, .5, .9); play('glk', 'C6', b, 1.2, .8); play('xyl', 'C6', b, .4, .8); speak('ask', 'did', 67)
    # 온 악대가 가락을 켠다. 다만 '시'는 비어 있다
    tune_([1, 2, 3, 4], o + 22, ['cl', 'xyl', 'fl'], 0, .9, upto=13); oom(o + 22, [('C', 4), ('F', 4), ('G', 4), ('C', 1)], .66, bass=('pzB', 'tb'), fast=True)
    for t in (22.5, 24): whoosh(o + t, .7, .12, 500, 1700, (-.5, -.2)); [stab(['E4', 'G4', 'C5'], o + t, .25, .6) for t in (25.5,)]; [stab(['F4', 'A4', 'C5'], o + t, .25, .6) for t in (29.5,)]; stab(['F4', 'G4', 'D5'], o + 33.5, .25, .6)
    play('tb', 'C2', o + 34, .5, .85); stab(['E4', 'G4', 'C5'], o + 34, .35, .8); crash(o + 34, .4, 2); [play('pzB', n, o + 34.5 + i * .5, .3, .5) for i, n in enumerate(['C2', 'A1', 'G1'])]


# ═════════ 2막 ═════════
def machine():
    s = S['machine']; o, A = s['start'], s['at']; typing('machine', 'next'); oom(o + 1, [('Am', 2), ('Dm', 2)], .4, kit=False); [play('bn', n, o + t, .7, .5) for n, t in [('A3', 1), ('E3', 2), ('D3', 3), ('A2', 4)]]
    one('perc/BellTree_Stroke1_v1_Sum.wav', o + 7, .13, .3, dur=1.6); arp(['C6', 'E6', 'G6'], o + 7.05, .125, .6, 'glk', 1); speak('machine', 'idea', 65); oom(o + 8, [('F', 2), ('G', 1)], .45, kit=False)
    b = o + A['unroll']; one('perc/Ratchet1-Fast_v1_rr1_Sum.wav', b, .2, 0, dur=.65); whoosh(b, 1.4, .3, 300, 2400); gliss('G4', 'G5', b, 1.2, .4); thud(b + 1.3, .3, 100, 0, .2)
    # 공사장
    typing('machine', 'make', 1, 'C6')
    for i in range(14): play('vcK', ['C3', 'C3', 'G3', 'C3', 'C3', 'A3', 'G3'][i % 7], o + 13.5 + i * .5, .3, .5); shk(o + 13.5 + i * .5, .28); (i % 4 == 2) and one('sn/snare1_click2.wav', o + 13.5 + i * .5, .22, .2)
    for i, n in enumerate(['C5', 'E5', 'G5']): pop(o + 21.05 + i * .1, .18, 420 + i * 90, (i - 1) * .3); play('mar', n, o + 21.05 + i * .1, .3, .6)
    for t, n, p in zip(A['part'], ['C2', 'F2', 'G1'], [-.1, .35, .1]): b = o + t; whoosh(b - .45, .5, .2, 1800, 400); thud(b, 1, 84 if n != 'G1' else 66, p, .45); bd(b, .95); timp(n, b, .75); play('tb', n, b, .6, .9); play('tn', midi(n) + 12, b, .4, .8); one('misc/metal_hit7.wav', b, .13, p, -4, .5)
    for i, t in enumerate(A['hammer']): b = o + t; one('perc/Anvil_Hit1_v%d_Sum.wav' % (3 if i == 2 else 2), b, .34, .1, [0, 0, 3][i], 1.1); one('perc/BrakeDrum1_Hammer_v2_Sum.wav', b, .16, .1, dur=.4); chord('C' if i < 2 else 'F', b, .25, .7); play('pzB', 'C2' if i < 2 else 'F1', b, .4, .7)
    b = o + A['on']; one('sn/snare1_click4.wav', b, .4, .3); play('glk', 'G6', b + .05, 1, .7); motor(b, 7.45, .075); one('wood/ratchet1.wav', b + .1, .12, .3, 0, .35)
    for i, t in enumerate(A['feed']):
        b = o + t
        if i == 6: boing(b, .22, 170, .1, .5); one('metal/flexatone1.wav', b + .06, .1, .25, dur=.6); slide('G5', 'D4', b + .5, .8, .035, .4)
        else: play('mar', DEG[i], b, .35, .66); play('pzV', DEG[i], b, .3, .6); play('glk', midi(DEG[i]) + 12, b, .5, .42); paper(b, .16, .1, 1.3)
        one('perc/Guiro-Hit_v1_rr%d_Sum.wav' % (1 + i % 2), b + .25, .11, .3)
    oom(o + 28, [('C', 4), ('F', 2)], .52, bass=('pzB', 'bn')); b = o + A['out']; play('glk', 'C7', b, 1.2, .75); one('metal/Fing_Cymb.wav', b, .2, .3); play('mar', 'C5', b, .4, .7); chord('C', b, .4, .75); play('pzB', 'C2', b, .5, .75); whoosh(b, .8, .2, 700, 2600, (.2, .6)); paper(b + 1.1, .3, .5, .8)
    # 이런 기계를 프로그램이라고 부릅니다
    for t, d, L in [(36, 2, ['F2', 'C3', 'A3', 'F4', 'C5']), (38, 2, ['G2', 'D3', 'G3', 'F4', 'D5']), (40, 2.2, ['G2', 'D3', 'A3', 'F4', 'C5'])]: pad(L, o + t, d, .42, (.8, 1))
    for n, t, d in [('A4', 36.5, 1), ('C5', 37.5, .5), ('F5', 38, 1.5), ('E5', 39.5, .5), ('D5', 40, 1), ('G5', 41, 1)]: sus('clS', n, o + t, d, .5, att=.05)
    arp(['F3', 'C4', 'F4', 'A4'], o + 36, .5, .4); arp(['G3', 'D4', 'F4', 'G4'], o + 38, .5, .4); arp(['G3', 'C4', 'F4', 'A4'], o + 40, .5, .4); timp('G2', o + 40.5, .5, 1.5); swell(o + 40, 2, .45)
    b = o + A['flood']; crash(b, .6, 3); gliss('C4', 'G6', b, 1.4, .6); bd(b, .8); whoosh(b - .1, 1.3, .35, 350, 3800); pad(['C3', 'G3', 'E4', 'G4', 'C5'], b, 2, .4, (1, .5)); play('tb', 'C2', b, 1, .8)
    for t, top, c in zip(A['slam'], ['G5', 'C6', 'E6', 'A5', 'C6'], ['C', 'C', 'C', 'F', 'C']):
        r = CH[c][0]; b = o + t; thud(b, .34, 105); bd(b, .85); timp(r, b, .65); play('tb', r, b, .4, .9); play('tp', midi(top) - 12, b, .4, .95); play('xyl', midi(top), b, .3, .7)
        for n in CH[c][2]: play('tn', midi(n) - (12 if midi(n) > 70 else 0), b, .35, .8)
    crash(o + 46.5, .7, 3.5); oom(o + 47.5, [('C', 2)], .6, fast=True, bass=('pzB', 'tb')); [play('xyl', n, o + 47.5 + i * .25, .2, .55) for i, n in enumerate(['C5', 'E5', 'G5', 'C6', 'A5', 'G5', 'E5', 'G5'])]; stab(['E4', 'G4', 'C5'], o + 49.5, .25, .85); play('tb', 'C2', o + 49.5, .3, .9); bd(o + 49.5, .7)


def pretty():
    s = S['pretty']; o, A = s['start'], s['at']; whoosh(o, .9, .3, 500, 2600, (.6, .3)); paper(o + .9, .3, .4, .8); typing('pretty', 'nice'); oom(o + 1, [('C', 4)], .4, kit=False); [play('cl', n, o + t, .3, .5) for n, t in [('E4', 1.5), ('G4', 2.5), ('A4', 3.5), ('G4', 4.5)]]
    one('perc/BellTree_Stroke2_v1_Sum.wav', o + 5.4, .12, .2, dur=1.4); speak('pretty', 'sure', 67); b = o + A['shut']; whoosh(b - .6, .7, .4, 1600, 300); thud(b, 1, 70, 0, .5); bd(b, .9); one('wood/slapstick_quiet2.wav', b, .3)
    for i, t in enumerate(A['saw']):
        b = o + t
        if i % 2 == 0: saw(b, 0, .22, -.4); saw(b + .25, 1, .18, -.35)
        else: one('perc/Anvil_Hit1_v1_Sum.wav', b, .2, .4, -2, .5); one('wood/wood_click_ff_2.wav', b, .4, .4); one('wood/wood_click_f2.wav', b + .25, .4, .4, -2)
    for i in range(10): sn(o + 11.6 + i * .09, .12 + i * .035)
    # 서커스
    b = o + A['open']; crash(b, .8, 2.6); one('metal/windchimes_fastAsc1.wav', b - .2, .16, .2, dur=1.4); one('metal/cowbell_f.wav', b, 0) if False else one('metal/cowbell_ff_1.wav', b, .16, .4)
    run = [('G5', .5), ('Gb5', .25), ('G5', .25), ('Ab5', .5), ('G5', .5), ('E5', .5), ('Eb5', .25), ('E5', .25), ('F5', .5), ('E5', .5), ('C5', .25), ('D5', .25), ('Eb5', .25), ('E5', .25), ('F5', .5), ('A5', .5), ('G5', .5), ('E5', .5), ('C5', 1)]
    t = 0
    for n, d in run: [play(w, midi(n) + (12 if w == 'xyl' else 0), b + t, d * .8, .8) for w in ('cl', 'xyl', 'fl')]; play('pc', midi(n) + 12, b + t, .2, .6); t += d
    oom(b, [('C', 4), ('F', 2), ('C', 2)], .8, fast=True, bass=('tb', 'pzB'), ch=('tp', 'tn')); [tam(b + i * .5, .5) for i in range(16)]; [bd(b + i, .6) for i in range(8)]; [play('glk', n, b + t, .5, .5) for n, t in [('C6', 1), ('G6', 1.5), ('C6', 3), ('E6', 3.5), ('F6', 5), ('A6', 5.5), ('G6', 7), ('C7', 7.5)]]; [boing(b + t, .06, 240, .5, .3) for t in (2, 6)]
    speak('pretty', 'how', 69); b = o + A['freeze']; scratch(b, .42); cricket(b + 1.0); cricket(b + 2.5, .045, .55)
    typing('pretty', 'dots', .8); typing('pretty', 'boss', .95); [play('pzB', n, o + t, .4, .45) for n, t in [('C2', 25), ('G1', 27), ('A1', 29), ('F1', 31), ('G1', 32)]]
    b = o + A['gone']; slide('E6', 'C4', b, .95, .05); whoosh(b, 1.1, .45, 2600, 260); [one('misc/metal_hit%d.wav' % n, b + t, .22, p, k, .7) for n, t, p, k in [(2, .55, -.5, 2), (5, .7, .4, 4), (9, .85, 0, -2), (3, 1.05, .6, 5), (11, 1.2, -.3, 1)]]; one('metal/cowbell_mf_1.wav', b + .95, .2, .5); one('misc/glass_break3.wav', b + .8, .12, -.2, dur=.9); thud(b + .75, .7, 96, -.3, .3); bd(b + .8, .8); boing(b + 1.35, .07, 300, -.5, .3)
    speak('pretty', 'ah', 72); up = [n for i, n in enumerate(DEG) if i != 6]
    for i, t in enumerate(A['bars']): play('mar', up[i], o + t, .2, .6); play('pzV', up[i], o + t, .2, .5)
    one('perc/Guiro-Fast_v1_Sum.wav', o + A['limit'] - .3, .12, .4, 2, .3); one('tri/Triangle6-HitM_v2_rr1_Sum.wav', o + A['limit'] + .4, .15, .5, dur=1.3)
    for t, d, L in [(37.5, 2, ['F2', 'C3', 'A3', 'C4', 'F4']), (39.5, 2, ['G2', 'D3', 'G3', 'D4', 'F4']), (41.5, 4, ['C3', 'G3', 'E4', 'G4', 'C5'])]: pad(L, o + t, d, .4, (.7, 1) if t < 41 else (1, .5))
    arp(['F3', 'A3', 'C4', 'F4'], o + 37.5, .5, .42); arp(['G3', 'D4', 'F4', 'G4'], o + 39.5, .5, .42); arp(['C4', 'E4', 'G4', 'C5', 'E5', 'G5'], o + 41.5, .5, .42); [sus('clS', n, o + t, d, .5, att=.05) for n, t, d in [('A4', 38, 1), ('C5', 39, .5), ('D5', 39.5, 1), ('A4', 40.5, 1), ('G4', 41.5, 2.4)]]; [sn(o + 45 + i * .25, .2 + i * .08) for i in range(4)]


def again():
    s = S['again']; o, A = s['start'], s['at']
    for n, (c, k) in enumerate([('C', 0), ('D', 2), ('Eb', 3)]):
        b = o + n * 4; root, fifth, tri = CH[c]; whoosh(b - .1, .7, .2, 400, 2800); m = midi('C5') + k
        for t in (0, .5, 1): play('mar', m - 5, b + t, .3, .72); play('pzC', m - 17, b + t, .3, .7); play('pzB', root, b + t, .35, .75); bd(b + t, .6 if t == 0 else .35); play('bn', m - 12, b + t, .3, .6)
        for t in (2, 2.5): stab([midi(x) for x in tri], b + t, .22, .78); play('xyl', m + 12, b + t, .25, .72); play('cl', m + 4, b + t, .3, .75); play('fl', m + 7, b + t, .3, .7); one('wood/tambourine_Down.wav', b + t, .28, .3, dur=.3); sn(b + t, .5); play('tb', root, b + t, .3, .75)
        crash(b + 2, .32, 1.4); [shk(b + i * .5, .35) for i in range(8)]; sn(b + 3.5, .3); play('pzB', fifth, b + 3, .3, .6); play('pzB', midi(root) + 1, b + 3.5, .3, .6)
        typing('again', 'abc'[n], .8, ['C6', 'D6', 'Eb6'][n])
    b = o + 12; whoosh(b - .1, .7, .22, 400, 2800); oom(b, [('F', 2), ('G', 2)], .6, fast=True, bass=('pzB', 'tb')); tune_([2], b, ['cl', 'xyl'], 0, .7, upto=2); [play('cl', n, b + t, .3, .7) for n, t in [('G4', 2), ('A4', 2.5), ('D5', 3), ('F5', 3.5)]]; [play('xyl', midi(n) + 12, b + t, .3, .65) for n, t in [('G4', 2), ('A4', 2.5), ('D5', 3), ('F5', 3.5)]]


# ═════════ 3막 ═════════
def seven():
    s = S['seven']; o, A = s['start'], s['at']; [sn(o + .5 + i * .125, .2 + i * .1) for i in range(4)]; b = o + A['stamp']; thud(b, 1, 100, .4, .3); one('wood/slapstick3.wav', b, .3, .4); bd(b, .95); stab(['C4', 'E4', 'G4', 'C5'], b, .5, .95); play('tb', 'C2', b, .5, .9); crash(b, .6, 2.6); play('glk', 'C6', b, 1, .7)
    speak('seven', 'done', 67); tune_([1], o + 2, ['cl', 'fl'], 0, .82); oom(o + 2, [('C', 4), ('F', 2)], .55); tune_([2], o + 6, ['cl', 'fl'], 0, .78, upto=2); slide('C5', 'G5', o + A['button'], .4, .045, .4); play('glk', 'G6', o + A['button'] + .5, .8, .6)
    for i, n in enumerate(['C4', 'D4', 'E4', 'F4']): play('pzV', n, o + 7.9 + i * .4, .25, .55 + i * .04); play('pzC', midi(n) - 12, o + 7.9 + i * .4, .25, .55)
    whoosh(o + 9.6, .9, .16, 500, 1800, (.3, .4)); pad(['F4', 'A4', 'D5'], o + 9.5, 1, .35, (.2, 1), 'vnT'); b = o + A['press']; one('sn/snare1_click3.wav', b, .2, .4)
    for i in range(6): tick(o + 11 + i * .5, .3 if i % 2 == 0 else .16, i % 2 == 0, .1)
    b = o + A['dark']; thud(b, .5, 58, 0, .9); one('sn/snare1_click.wav', b, .45, 0, -5); [sus('vc', n, b, 9, .26, (.6, 1), att=1.2) for n in ('C2', 'G2')]
    for i, t in enumerate(A['bar']): n = (['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'C5'])[i]; play('mar', n, o + t, 1.4, .72); play('glk', midi(n) + 12, o + t, 1.6, .5); play('harp', n, o + t, 1.8, .6); play('pzC', midi(n) - 12, o + t, .6, .5)
    tick(o + 17.5, .1, False)
    b = o + A['gap']; bend('vcsus' if False else 'vc', 'B2', 'C3', b, 1.8, .5, .5); one('wood/guiro_long.wav', b, .14, 0, -7, .85); pad(['F4', 'B4'], b, 3.6, .3, (.1, .9), 'vnT'); typing('seven', 'where', .9, 'E5'); play('pzB', 'B1', o + 27.4, .8, .6); play('timp' if False else 'pno', 'B1', o + 27.4, 2.5, .5)
    # 눈치 보는 눈
    for t in (30.02, 30.6, 30.9): one('perc/Claves1_Hit_v1_rr1_Sum.wav', o + t, .22, 0, 5)
    for t, p in ((31.15, -.5), (31.95, .5), (32.75, 0)): one('metal/cabasa_2.wav', o + t, .1, p, dur=.16)
    speak('seven', 'skip', 62, mood=-1); speak('seven', 'hush', 60, mood=-1); [play('bn', n, o + t, .4, .5) for n, t in [('C3', 33), ('C3', 35), ('Db3', 36), ('C3', 36.6)]]; one('metal/cabasa_3.wav', o + 38.3, .12, .5, dur=.2); pop(o + 34.2, .04, 1400, .4, .4)
    for n, t, d in [('E4', 40.6, .5), ('Eb4', 41.1, .5), ('D4', 41.6, 1.3)]: play('tpM', n, o + t, d, .62)
    # 손전등을 들고 살금살금
    one('sn/snare1_click4.wav', o + A['behind'], .4, -.4)
    for n, t in [('C3', 43.75), ('Eb3', 44), ('F3', 44.25), ('F#3', 44.5)]: play('pzC', n, o + t, .22, .66); play('bn', midi(n) - 12, o + t, .2, .55)
    b = o + A['find'] + .15; one('wood/vibraslap2.wav', b, .22, .4, dur=1.2); play('xyl', 'F#5', b, .3, .8); play('xyl', 'C6', b, .3, .8); play('tn', 'F#3', b, .35, .85); play('tb', 'C2', b, .35, .85); bd(b, .7); gliss('C4', 'F#5', o + A['pick'], .55, .5, scale=(0, 1, 3, 4, 6, 7, 9, 10)); paper(o + A['pick'], .3, .4)
    # 온도계가 올라간다
    r0, r1 = A['rise']
    for i, n in enumerate(['E4', 'F4', 'F#4', 'G4', 'G#4', 'A4', 'Bb4']): b = o + r0 + i * (r1 - r0) / 7; [sus('vnT', midi(n) + k, b, .5, .3 + i * .07, att=.03) for k in (0, 6)]; play('vcK', midi(n) - 24, b, .2, .6 + i * .04); play('vcK', midi(n) - 24, b + .22, .2, .55 + i * .04)
    n_ = int((r1 - r0) * BEAT * SR); u = np.linspace(0, 1, n_); f = 180 * 4.2 ** (u ** 1.3); ph = 2 * np.pi * np.cumsum(f) / SR; put('fx', (low(np.sin(ph) + .4 * np.sin(2 * ph) + .25 * np.sin(3 * ph), 2600) * (.12 + .88 * u ** 1.5)).astype(np.float32), o + r0, .15); timp('F2', o + r0, .7, r1 - r0); swell(o + r0, r1 - r0, .55)
    for i in range(28): k = i / 28; tick(o + r0 + (r1 - r0) * (.5 - .5 * np.cos(np.pi * k) if False else (k / 2) ** .5 if k < .5 else 1 - ((1 - k) / 2) ** .5), .07 + k * .1, False, .5)
    b = o + r1; bd(b, 1); thud(b, 1, 62, 0, .8); timp('F2', b, .95); crash(b, .85, 3); [play('tn', n, b, .9, 1) for n in ('F3', 'B3')]; [play('tp', n, b, .8, 1) for n in ('F4', 'B4', 'D5')]; play('tb', 'F1', b, 1, 1); [sus('vnT', n, b, 2.6, .5, (1, .4), att=.02) for n in ('F5', 'B5')]; [buzz(b + .6 + i * .5, .25, .07, 330) for i in range(3)]
    # 틀린 답은 맞는 답과 똑같이 생겼습니다
    for t, L in [(52, ['A1', 'A2', 'E3', 'C4']), (53, ['F1', 'F2', 'C3', 'A3']), (54, ['D2', 'D3', 'A3', 'F4'])]: [play('pno', n, o + t, 1.02 if t < 54 else 5, .72) for n in L]; [play('harp', midi(n) + 12, o + t + i * .06, .9 if t < 54 else 2, .4) for i, n in enumerate(L[2:])]; paper(o + t, .22, .4)
    pad(['D3', 'A3', 'F4', 'C5'], o + 54, 4, .36, (.4, 1)); pad(['G2', 'D3', 'A3', 'F4', 'C5'], o + 58, 2.6, .34, (1, .5)); [play('pzV', n, o + 55 + i, .3, .42) for i, n in enumerate(['A4', 'F4', 'D5', 'A4', 'C5'])]
    whoosh(o + 60, .7, .3, 1600, 400); b = o + A['meet'] + .35; thud(b, .7, 84, .3, .35)
    # 다시 다짐하는 걸음
    for i, c in enumerate(['Am', 'F', 'C', 'G']): root, fifth, tri = CH[c]; b = o + 61 + i * 2; play('pzB', root, b, .5, .55); play('pzB', fifth, b + 1, .5, .5); play('pzC', midi(root) + 12, b + 1.5, .3, .45); chord(c, b + 1, .3, .4); [shk(b + k * .5, .22) for k in range(4)]
    typing('seven', 'count', .85, 'C6'); b = o + A['bolt'][0]; slide('C6', 'E4', b - .45, .45, .035, .5); one('misc/metal_hit8.wav', b, .34, .4, -3, .8); thud(b, .6, 110, .4, .2)
    for i, t in enumerate(A['bolt'][1:]): b = o + t; one('perc/Ratchet1-Crank_v1_rr%d_Sum.wav' % (i + 1), b - .22, .24, .4, 0, .2); one('perc/Anvil_Hit1_v2_Sum.wav', b, .3, .4, i * 2, .8); play('pzC', ['C3', 'D3'][i], b, .3, .7)
    buzz(o + 71.75, .22, .13); buzz(o + 72.05, .22, .13)
    b = o + A['feed']; whoosh(b - .8, .8, .16, 1500, 500); [play(w, k, b, 1.2, .75) for w, k in (('mar', 'B4'), ('glk', 'B5'), ('harp', 'B4'), ('pzV', 'B4'))]; slide('E5', 'E6', o + A['bar7'], .75, .05, .4, .7); [sus('vnT', n, b, 1.5, .34, (.4, 1), att=.05) for n in ('B4', 'F5')]; timp('G2', b, .45, 1.5)
    b = o + A['stamp2']; thud(b, 1, 100, .4, .3); one('wood/slapstick3.wav', b, .3, .4); bd(b, .9); timp('A1', b, .8); stab(['A3', 'E4', 'A4', 'C5'], b, .5, .92); play('tb', 'A1', b, .6, .9); crash(b, .5, 2.4)
    speak('seven', 'ok', 62); oom(o + 75, [('Am', 1), ('F', 2), ('G', 1)], .55, fast=True); chord('C', o + 79, .4, .7); play('pzB', 'C2', o + 79, .5, .75)


def undo():
    s = S['undo']; o, A = s['start'], s['at']; whoosh(o, .9, .22, 400, 3000); typing('undo', 'save', .9); oom(o + 1, [('F', 2), ('C', 1)], .48); b = o + A['flag']; whoosh(b - .4, .4, .14, 1900, 600); thud(b, .8, 96, -.1, .3); timp('C2', b, .6); shutter(o + A['snap'], .55)
    arp(['C6', 'E6', 'G6', 'C7'], o + A['snap'] + .12, .125, .6, 'glk', 1); typing('undo', 'fire', .95, 'C6'); [play('bn', n, o + 6.6 + i * .5, .3, .55) for i, n in enumerate(['C3', 'C#3', 'D3', 'Eb3', 'E3', 'F3', 'F#3'])]; [play('pzC', n, o + 6.85 + i * .5, .2, .45) for i, n in enumerate(['G3', 'G#3', 'A3', 'Bb3', 'C4', 'C#4'])]
    one('perc/BellTree_Stroke1_v1_Sum.wav', o + 10.1, .12, 0, dur=1.2); up = ['C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'Bb5', 'C6', 'C#6', 'D6']
    for i, t in enumerate(A['pop']): b = o + t; burst(b, .3 + i * .02, [.25, -.4, .6, 0, .4, -.6, .7, -.2, .1, .5][i], 1 + i * .05); play('xyl', up[i], b, .25, .7); play('tp', midi(up[i]) - 12, b, .25, .78); play('tb', ['C2', 'G1'][i % 2], b, .3, .75); sn(b, .5); bd(b, .5)
    for i in range(18): sn(o + 12.6 + i * .12, .12 + i * .03)
    timp('G2', o + 12.4, .7, 2.3); swell(o + 12.2, 2.5, .6); b = o + A['boom']; boom(b, .78); [one('misc/metal_hit%d.wav' % n, b + t, .3, p, k, .8) for n, t, p, k in [(6, .05, -.4, -5), (10, .22, .5, 0), (13, 1.05, .4, -2), (4, 1.4, .1, -6), (1, 1.65, .6, 3), (14, 1.82, -.5, 2)]]
    one('misc/glass_break5.wav', b + .1, .2, .2, dur=1.6); one('metal/brake_mf_1.wav', b + 1.7, .2, .1, -3, .9); thud(b + 1.7, .9, 70, .1, .5); thud(b + 1.35, .5, 110, .4, .25); slide('C6', 'E4', b + .2, .95, .045, -.5); one('perc/LogDrumLo_MedM_v2_rr1_Sum.wav', b + 1.1, .4, -.4)
    t, d = 2.0, .34  # 굴러가던 접시가 멎는다
    while d > .035: one('metal/Fing_Cymb.wav' if False else 'misc/metal_hit9.wav', b + t, .11 * (d / .34) ** .5 + .02, .55, 6, .12); t += d; d *= .84
    speak('undo', 'oops', 60, mood=-1); [play('tpM', n, o + t, .45, .5) for n, t in [('Eb4', 19.4), ('D4', 19.9)]]; typing('undo', 'back', 1, 'G5')
    b = o + A['play']; one('sn/snare1_click4.wav', b, .4); play('glk', 'C6', b, 1.4, .7); play('glk', 'G6', b + .12, 1.4, .6)
    for t, d, L in [(25, 2, ['F2', 'C3', 'A3', 'F4', 'C5']), (27, 1, ['G2', 'D3', 'F4', 'D5']), (28, 2, ['C3', 'G3', 'E4', 'G4', 'C5'])]: pad(L, o + t, d, .38, (.8, 1) if t < 28 else (1, .5))
    arp(['F3', 'A3', 'C4', 'F4'], o + 25, .5, .45); arp(['G3', 'F4'], o + 27, .5, .45, d=.5); arp(['C4', 'E4', 'G4', 'C5'], o + 28, .25, .45); [sus('clS', n, o + t, d, .5, att=.05) for n, t, d in [('A4', 25.2, .8), ('C5', 26, .5), ('F5', 26.5, .5), ('D5', 27, 1), ('E5', 28, 1.6)]]


def rewind():
    """되감기: 이미 섞인 소리를 빠르게 거꾸로 튼다"""
    s = S['undo']; o, A = s['start'], s['at']; i, j = int((o + 11) * BEAT * SR), int((o + 20.5) * BEAT * SR); x = (BUS['mus'][i:j] + BUS['fx'][i:j] + BUS['vox'][i:j])[::-1]; n = int((A['play'] - A['rewind'] - .1) * BEAT * SR); u = np.linspace(0, 1, n); p = (u * u * (3 - 2 * u)) * (len(x) - 2); k = p.astype(int); w = 6
    y = np.mean([x[np.clip(k + q * int(len(x) / n / w * 2), 0, len(x) - 1)] for q in range(w)], 0); e = np.minimum(1, np.minimum(np.arange(n), np.arange(n)[::-1]) / (.03 * SR)); y = high(y.T, 260).T * e[:, None]; y = y / (np.abs(y).max() + 1e-6) * .56; flut = 1 + .25 * np.sin(2 * np.pi * 9 * np.arange(n) / SR); put('dry', (y * flut[:, None]).astype(np.float32), o + A['rewind'])
    x = band(noise(n / SR + .01)[:n], 1500, 7000) * (.5 + .5 * np.sin(2 * np.pi * 13 * np.arange(n) / SR)) * e; put('dry', x.astype(np.float32), o + A['rewind'], .045)


# ═════════ 4막 ═════════
def hello():
    s = S['hello']; o, A = s['start'], s['at']; whoosh(o, .7, .22, 500, 2600, (.6, .1)); b = o + A['send']; one('wood/wood_click_ff_2.wav', b, .5, .4, -6); thud(b, .6, 130, .4, .16); enter(b, .9, 'C6'); chord('C', b, .4, .7); play('pzB', 'C2', b, .5, .75); rustle(b + .35, .35, .12, .4, 6)
    whoosh(o + A['plane'] + .4, 1.8, .22, 500, 2600, (.2, .7)); [play('fl', n, o + A['plane'] + .45 + i * .125, .11, .55) for i, n in enumerate(['G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6'])]; crt(o + A['off'], .24); one('sn/snare1_click4.wav', o + A['off'], .25, .1)
    oom(o + 3.5, [('C', 4)], .42, kit=False); tune_([1], o + 3.5, ['pzV'], 0, .55); typing('hello', 'same', .95, 'C6'); b = o + A['pop']; boing(b - .1, .14, 230, .1, .4); pop(b, .25, 420, .1); play('xyl', 'G5', b, .2, .7); play('xyl', 'C6', b + .125, .3, .75); one('metal/Fing_Cymb.wav', b, .14, .2)
    speak('hello', 'hi', 67); [play('bn', n, o + t, d, .6) for n, t, d in [('G3', 12, .24), ('F3', 12.25, .24), ('E3', 12.5, .24), ('C3', 12.75, .5), ('G2', 13.7, .28), ('C3', 14, .5)]]; one('wood/guiro_short2.wav', o + 12, .09, .1, -4); typing('hello', 'met', .85, 'E5'); play('pzB', 'C2', o + 19.4, .8, .5)
    # 지난주의 저는 여기 없습니다
    for t, L in [(21, ['A2', 'E3', 'A3', 'C4', 'E4', 'A4']), (23, ['F2', 'C3', 'A3', 'C4', 'F4', 'A4']), (25, ['C3', 'G3', 'C4', 'E4', 'G4', 'C5']), (27, ['G2', 'D3'])]: [play('harp', n, o + t + i / 3, 2 - i / 3, .46) for i, n in enumerate(L)]
    [sus('clS', n, o + t, d, .52, att=.06) for n, t, d in [('E4', 21, 1), ('A4', 22, 1), ('C5', 23, 1.5), ('A4', 24.5, .5), ('G4', 25, 2), ('D4', 27, .9)]]; pad(['A3', 'C4', 'E4'], o + 21, 2, .26); pad(['A3', 'C4', 'F4'], o + 23, 2, .26); pad(['G3', 'C4', 'E4'], o + 25, 2, .26); pad(['G3', 'D4', 'F4'], o + 27, 1, .26, (1, .3))
    typing('hello', 'write', .9, 'C6'); rustle(o + A['sheet'] - .1, .5, .14, .3, 8); pop(o + A['sheet'] + .2, .15, 260, .3)
    for i, (t, c) in enumerate(zip(s['lines']['note']['ats'], ['F', 'G', 'Am'])):
        play('harp', CH[c][0], o + t, 2, .5); [play('harp', n, o + t + .5 + k * .5, 1.5, .4) for k, n in enumerate(CH[c][2])]; [play('glk', midi(n) + 12, o + t + k * .5, .8, .34) for k, n in enumerate([['A4', 'C5', 'F5'], ['G4', 'D5', 'F5'], ['A4', 'C5', 'E5']][i])]
        for k in range(12): x = noise(.05) * np.hanning(int(.05 * SR)); put('fx', band(x, 2200, 7500).astype(np.float32), o + t + k * .128, .1 + .05 * rng.random(), .3)
    whoosh(o + A['stick'] - .5, .5, .25, 700, 2600, (.3, .4)); b = o + A['stick']; one('wood/slapstick2.wav', b, .45, .4); thud(b, .8, 100, .4, .25); bd(b, .8); play('tb', 'G1', b, .4, .8); stab(['F4', 'A4', 'D5'], b, .3, .75); play('glk', 'G6', b + .3, 1, .6)
    speak('hello', 'know', 69); b = o + 40; crash(b, .45, 2.4); oom(b, [('C', 4)], .64, fast=True, bass=('pzB', 'tb')); tune_([1], b, ['cl', 'xyl', 'fl'], 0, .88)


def five03():
    s = S['five03']; o, A = s['start'], s['at']; whoosh(o, .9, .2, 400, 2800); oom(o + 0, [('C', 4), ('C', 3)], .55); tune_([1], o, ['fl', 'pzV'], 0, .72)
    for i, t in enumerate(A['feed']): b = o + t; play('mar', DEG[i], b, .4, .7); play('glk', midi(DEG[i]) + 12, b, .6, .5); play('pzV', DEG[i], b, .3, .6); paper(b, .16, .2, 1.3)
    b = o + A['halt']; one('metal/brake_mp.wav', b, .22, .3, 2, .5); buzz(b, .25, .15); buzz(b + .4, .4, .15); whoosh(b - .5, .5, .12, 1700, 600)
    for i in range(5): tick(o + 9.4 + i * 1.0, .09, i % 2 == 0, .4)
    speak('five03', 'name', 63); typing('five03', 'put', 1.05, 'C6'); pad(['D4', 'F4', 'G4'], o + 16, 1, .3, (.1, 1), 'vnT')
    # 7호기. 처음으로 '시'가 울린다
    b = o + A['feed7']; [play(w, n, b, .5, v) for w, n, v in (('mar', 'B4', .9), ('glk', 'B5', .8), ('glk', 'B6', .5), ('harp', 'B4', .8), ('pzV', 'B4', .8), ('harp', 'B5', .6))]; one('tri/Triangle3-Hit_v2_rr2_Sum.wav', b, .2, .1, dur=1.6); one('metal/windchimes_asc1.wav', b, .12, .2, dur=1.7); [sus('vn', n, b, .5, .45, att=.03) for n in ('B4', 'D5')]; paper(b, .16, .2, 1.3)
    for i, t in enumerate(A['feed8']): b = o + t; n = DEG[7 + i]; [play(w, midi(n) + k, b, .4, .74 + i * .03) for w, k in (('mar', 0), ('glk', 12), ('pzV', 0), ('cl', 0), ('xyl', 12))]; play('pzB', ['C2', 'G1'][i % 2], b, .4, .7); sn(b, .3 + i * .08); paper(b, .14, .2, 1.3)
    timp('G2', o + 18, .6, 1.95); swell(o + 17.8, 2.2, .55); b = o + A['ding']; crash(b, .85, 4); bd(b, 1); timp('C2', b, .85); one('metal/Fing_Cymb.wav', b, .3, .3); gliss('C5', 'C7', b, .9, .6); play('glk', 'C7', b, 1.6, .9); stab(['C4', 'E4', 'G4', 'C5'], b, .5, 1); play('tb', 'C2', b, .6, 1)
    # 온전한 가락
    tune_([1, 2, 3], b, ['cl', 'fl', 'xyl'], 0, .95, whole=True); tune_([1, 2, 3], b, ['vnK'], 0, .85, whole=True); oom(b, [('C', 4), ('F', 4), ('G7', 4), ('C', 1)], .7, fast=True, bass=('pzB', 'tb')); [tam(b + i + .5, .3) for i in range(12)]; [stab(L, b + t, .22, .66) for t, L in [(3.5, ['E4', 'G4', 'C5']), (7.5, ['F4', 'A4', 'C5']), (11.5, ['F4', 'B4', 'D5'])]]
    b = o + 32; stab(['C4', 'E4', 'G4', 'C5'], b, .3, .9); play('xyl', 'C6', b, .3, .8); play('tb', 'C2', b, .4, .9); crash(b, .5, 2)
    thud(o + A['stamp'], .9, 100, .4, .3); one('wood/slapstick3.wav', o + A['stamp'], .3, .4); paper(o + A['out'] + .4, .3, .4, .8); speak('five03', 'all', 66)
    for i, t in enumerate(A['scan']): play('glk', ['G4', 'A4', 'B4', 'D5', 'F5', 'G5', 'A5', 'B5', 'D6', 'F6', 'G6', 'B6'][i], o + t, .3, .42); one('wood/wood_click2_mp.wav', o + t, .16, .4, 5)
    whoosh(o + A['check'], .18, .26, 900, 1500, (.3, .4)); whoosh(o + A['check'] + .16, .32, .36, 1100, 3400, (.4, .6)); [play('pzB', n, o + 32.5 + i * .5, .3, .55) for i, n in enumerate(['G1', 'A1'])]
    b = o + A['send']; one('wood/wood_click_ff_2.wav', b, .5, .4, -6); thud(b, .7, 130, .4, .16); enter(b, 1, 'C6'); chord('C', b, .4, .8); play('pzB', 'C2', b, .5, .8); stab(['E4', 'G4', 'C5'], b, .25, .8); whoosh(o + A['plane'] + .4, 1.6, .24, 500, 2600, (.2, .7)); [play('fl', n, o + A['plane'] + .4 + i * .1, .1, .5) for i, n in enumerate(['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'G5', 'A5', 'B5', 'C6'])]
    whoosh(o + A['clock'] - .4, .8, .2, 400, 1800)
    for i, t in enumerate(A['tick']): b = o + t; tick(b, .42, True, -.2); tick(b + .5, .16, False, -.2); play('pzB', 'C2', b, .4, .6); play('glk', ['C6', 'E6', 'G6'][i], b, 1.4, .55); play('pno', ['C4', 'E4', 'G4'][i], b, 1.6, .5)
    # 저녁 해
    seq = [(39.5, 4.5, ['F2', 'C3', 'A3', 'E4', 'G4'], ['F3', 'C4', 'E4', 'G4', 'A4', 'C5', 'A4', 'G4']), (44, 4, ['E2', 'C3', 'G3', 'D4', 'G4'], ['E3', 'C4', 'D4', 'G4', 'C5', 'G4', 'D4', 'C4']), (48, 4, ['D2', 'A2', 'F3', 'C4', 'E4'], ['D3', 'A3', 'C4', 'E4', 'F4', 'E4', 'C4', 'A3']), (52, 2, ['G2', 'D3', 'G3', 'C4', 'F4'], ['G3', 'C4', 'F4', 'G4']), (54, 2.1, ['G2', 'D3', 'G3', 'B3', 'F4'], ['B4', 'G4', 'F4', 'D4'])]
    for t, d, L, H in seq: pad(L, o + t, d, .34, (.6, 1) if t < 40 else (1, .9)); [play('harp', n, o + max(t, 40) + i * .5, 1.6, .38) for i, n in enumerate(H)]
    sus('hn', 'A4', o + 40, 2, .3, (.3, 1), att=.3) if False else None
    typing('five03', 'bye', .75, 'E5'); speak('five03', 'mon', 67); typing('five03', 'sat', .75, 'E5'); boing(o + 53.45, .1, 260, .4, .3); play('xyl', 'D6', o + 53.5, .3, .6); speak('five03', 'oh', 72)
    # 휘파람을 불며 간다. '시'에서 화면이 닫힌다
    b = o + A['walk']; whistle([(None if n is None else midi(n) + 12, d) for k in (1, 2, 3) for n, d in THEME[k]], b, .15, -.25, stop=9.12, dist=(1, .42)); oom(b, [('C', 4), ('F', 4), ('G7', 1)], .36, kit=False)
    for i in range(10): one('perc/LogDrumHi_MedM_v1_rr%d_Sum.wav' % (1 + i % 2), b + .5 + i * .5, .13 * (1 - i * .08), -.3 + i * .03, 4)
    pop(o + 65.12, .22, 700, 0, .3); thud(o + 65.15, .35, 80, 0, .2)


def you():
    s = S['you']; o, A = s['start'], s['at']; [play('pno', n, o + 1 + i * .02, 5, .55) for i, n in enumerate(['F2', 'C3', 'A3', 'C4'])]; [play('harp', n, o + 2.5 + i * .5, 2, .36) for i, n in enumerate(['F4', 'A4', 'C5', 'E5'])]; pop(o + A['eyes'], .06, 700, .3); [play('mar', n, o + 4 + i * .25, .3, .4) for i, n in enumerate(['C5', 'E5'])]
    for i in range(3): one('perc/LogDrumHi_MedM_v1_rr1_Sum.wav', o + A['join'] + .47 * (i + 1), .15, .5 - i * .1, 4); one('perc/LogDrumHi_MedM_v1_rr2_Sum.wav', o + A['leave'] + .47 * i, .13, .1 - i * .35, 4)
    for t, d, P, L in [(8, 1.6, ['A1', 'A2', 'E3'], ['E3', 'A3', 'C4']), (9.5, 2.1, ['D2', 'D3', 'A3'], ['F3', 'A3', 'D4']), (11.5, 4.45, ['E2', 'C3', 'G3'], ['G3', 'C4', 'E4', 'C5']), (16, 4, ['F2', 'C3', 'A3'], ['A3', 'C4', 'F4', 'A4'])]: [play('pno', n, o + t, d, .55) for n in P]; pad(L, o + t, d, .3, (.6, 1) if t < 16 else (1, .1))
    [play('harp', n, o + 12 + i * .5, 2, .38) for i, n in enumerate(['G4', 'C5', 'E5', 'G5'])]
    for i, t in enumerate(A['look']): one('perc/LogDrum%s_MedM_v2_rr1_Sum.wav' % ('Hi' if i == 0 else 'Lo'), o + t, .24, .5 - i, 3)
    speak('you', 'who', 67); [one('perc/Claves1_Hit_v1_rr1_Sum.wav', o + t, .13, .25, 5) for t in (26.6, 27.0, 28.4)]; pop(o + A['box'], .24, 300, 0); play('mar', 'C4', o + A['box'] + .02, .5, .6)
    # 마지막 두 마디. '시' 다음의 '도'로 끝난다
    b = o + 31
    for n, t, d in [('D5', 0, .5), ('C5', .5, .5), ('B4', 1, 1), ('G4', 2, .5), ('A4', 2.5, .5), ('B4', 3, 1)]: play('glk', midi(n) + 12, b + t, d, .5); play('harp', n, b + t, d, .55)
    pad(['G2', 'D3', 'G3', 'F4', 'B4'], b, 4, .28, (.3, 1)); play('pno', 'G2', b, 3.5, .4); b = o + 35
    # 마지막 '도'는 따로 둔다: 영상에는 넣고, 웹에서는 보는 사람이 보내기를 누를 때 울린다
    play('glk', 'C6', b, 3, .7, bus='end'); play('glk', 'C7', b + .04, 3, .4, bus='end'); [play('harp', n, b + i * .08, 4, .6, bus='end') for i, n in enumerate(['C3', 'G3', 'C4', 'E4', 'G4', 'C5'])]; [sus('vc' if midi(n) < 53 else 'va' if midi(n) < 65 else 'vn', n, b, 4.4, .36, (1, .2), att=.2, bus='end') for n in ('C3', 'G3', 'E4', 'C5')]; [play('pno', n, b, 4.5, .55, bus='end') for n in ('C2', 'C3')]
    # 웹에서만: 보내기 소리, 내려오는 줄, 불 켜는 소리 (LIT 박 뒤에 불이 켜지며 '도'가 울린다)
    enter(b - LIT, 1, 'C6', bus='web'); one('perc/Ratchet1-Crank_v1_rr1_Sum.wav', b - .35, .22, .1, 2, .18, bus='web'); one('wood/slapstick2.wav', b, .3, .1, bus='web'); one('perc/BDrumNewhit_v4_rr1_Sum.wav', b, .7, bus='web'); one('cym/susp_hit_metal_2_mf.wav', b, .22, -.2, dur=2.4, bus='web')


for f in (open_, friday, copy, ask, machine, pretty, again, seven, undo, hello, five03, you): f()
flush(); rewind(); print('악보', len(EVENTS) + len(EVENTS_LONG), '음', round(time.time() - T0, 1), '초')

# ───────── 섞기 ─────────
at = lambda scene, b: S[scene]['start'] + b
CUTS = [(at('pretty', 20.5), at('pretty', 24.4)), (at('seven', 10.5), at('seven', 13.49)), (at('undo', 22.42), at('undo', 24.98)), (at('five03', 7.02), at('five03', 8.4)), (at('five03', 65.12), at('you', .2))]
OUT = os.path.join(ROOT, '.cache', 'film'); smooth = lambda x, sec: np.convolve(x, np.hanning(int(sec * SR)) / np.hanning(int(sec * SR)).sum(), 'same')


def shelf(x, f, db):
    """f 아래를 db 만큼"""
    return x + (10 ** (db / 20) - 1) * low(x.T, f, 1).T


def lufs(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; r = r[r.rindex('Summary'):]; g = lambda k: float(re.search(k + r':\s+(-?[\d.]+)', r)[1]); return g('I'), g('Peak'), g('LRA')


room_ = room(); mus = gate(BUS['mus'], CUTS); mus = mus + .2 * gate(verb(BUS['mus'], room_), [(a + .5, z) for a, z in CUTS], .3)
fx = BUS['fx'] + .09 * verb(BUS['fx'], room_); fx = gate(fx, [(at('undo', 22.42), at('undo', 24.9))]); vox = BUS['vox'] + .07 * verb(BUS['vox'], room_)
talk = smooth(np.minimum(1, np.convolve(np.abs(BUS['vox']).max(1), np.ones(int(.05 * SR)) / (.05 * SR), 'same') / .02), .18)  # 말하는 동안 음악을 조금 낮춘다
mix = shelf(high((mus * (1 - .32 * talk)[:, None] + fx + vox + BUS['dry']).T, 34).T, 95, -3)
p = np.sqrt(np.convolve((mix ** 2).mean(1), np.ones(int(.12 * SR)) / (.12 * SR), 'same') + 1e-9); mix = mix * smooth(np.minimum(1, (.11 / np.maximum(p, .11)) ** .42), .08)[:, None]  # 큰 데만 살짝 누른다
end = shelf(BUS['end'] + .2 * verb(BUS['end'], room_), 95, -3)
wav = {k: os.path.join(OUT, k + '.wav') for k in ('film', 'video', 'end')}
sf.write(wav['video'], mix + end, SR, subtype='FLOAT'); g = 10 ** ((-15.5 - lufs(wav['video'])[0]) / 20); i = int(at('you', 35 - LIT) * BEAT * SR)
tail = np.ones(N); tail[-int(1.2 * SR):] = np.linspace(1, 0, int(1.2 * SR)) ** 1.5
for k, x in dict(film=mix, video=mix + end, end=(end + BUS['web'] + .09 * verb(BUS['web'], room_))[i:]).items(): sf.write(wav[k], limit(x * g * tail[-len(x):, None], .8), SR, subtype='PCM_24')
print('크기 %.1f LUFS, 꼭대기 %.1f dBTP, 폭 %.1f LU' % lufs(wav['film']), '| 곱한 값 %.2f' % g, '| %.1f초' % (time.time() - T0))
for k in ('film', 'end'): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav[k], '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', os.path.join(HERE, '..', k + '.m4a')], check=True)
print('묶은 파일 꼭대기 %.1f dBTP' % lufs(os.path.join(HERE, '..', 'film.m4a'))[1])
if '--check' in sys.argv:
    d = sys.argv[sys.argv.index('--check') + 1]; os.makedirs(d, exist_ok=True)
    np.savez(os.path.join(d, 'stems.npz'), mus=mus[::4].astype(np.float16), fx=fx[::4].astype(np.float16), vox=vox[::4].astype(np.float16))
    json.dump({'events': [(round(e[0], 3), round(e[1], 3), e[2], e[3], round(e[4], 2)) for e in EVENTS] + [(round(a, 3), round(z, 3), m, w, v) for a, z, m, w, v in EVENTS_LONG]}, open(os.path.join(d, 'events.json'), 'w'))
if '--samples' in sys.argv:  # 실제로 쓴 음원만 목록으로 남긴다
    src = dict(reversed(l.rstrip('\n').split('\t')) for l in open(os.path.join(OUT, 'samples.txt'))); base = 'https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/'
    open(os.path.join(HERE, 'samples.tsv'), 'w').write('# VSCO 2 Community Edition (CC0) https://github.com/sgossner/VSCO-2-CE — 쓴 음원만\n' + ''.join(f'{f}\t{src[f][len(base):]}\n' for f in sorted(B.USED)))
print('끝', round(time.time() - T0, 1), '초')
