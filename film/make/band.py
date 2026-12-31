"""악기와 효과음 — score.py 가 쓰는 도구.

악기 소리는 VSCO 2 Community Edition(CC0)의 녹음을 쓴다. 목록은 samples.tsv, 받아 두는 곳은 .cache/film/inst (git 에 넣지 않는다).
휘파람, 캐릭터의 말소리, 글쇠, 바람 소리 같은 것은 여기서 만든다.
"""
import json, os, re, subprocess, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import soundfile as sf
from scipy import fft, signal

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
INST = os.path.join(ROOT, '.cache', 'film', 'inst')
FILM = json.loads(subprocess.run(['node', '-e', 'require(process.argv[1]); console.log(JSON.stringify(globalThis.FILM))', os.path.join(HERE, '..', 'script.js')], capture_output=True, text=True, check=True).stdout)
BEAT = FILM['BEAT']
SEC = FILM['seconds'] + 1.5
N = int(SEC * SR)
rng = np.random.default_rng(7)

PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(n):
    if not isinstance(n, str): return n
    m = re.fullmatch(r'([A-G])([#b]*)(-?\d)', n)
    return PC[m[1]] + m[2].count('#') - m[2].count('b') + 12 * (int(m[3]) + 1)


def hz(m): return 440 * 2 ** ((midi(m) - 69) / 12)


# ───────── 섞는 자리: 음악, 효과음, 말소리를 따로 쌓는다 ─────────
BUS = {k: np.zeros((N, 2), np.float32) for k in ('mus', 'fx', 'vox', 'dry', 'end', 'web')}


def put(bus, x, beat, g=1.0, pan=0.0, at=0.0):
    """소리 x 를 beat 박에(at 초만큼 비켜서) 놓는다. pan -1(왼쪽)~1"""
    i = int(round(beat * BEAT * SR + at * SR))
    if x.ndim == 1: x = np.stack([x, x], 1)
    a = (pan + 1) * np.pi / 4
    p = np.array([np.cos(a), np.sin(a)], np.float32) * np.sqrt(2) * g
    if i < 0: x = x[-i:]; i = 0
    n = min(len(x), N - i)
    if n > 0: BUS[bus][i:i + n] += (x[:n] * p).astype(np.float32)


# ───────── 녹음된 악기 ─────────
STEP = {'C': 0, 'Cs': 1, 'D': 2, 'Ds': 3, 'E': 4, 'F': 5, 'Fs': 6, 'G': 7, 'Gs': 8, 'A': 9, 'As': 10, 'B': 11}
KIT = {}  # 폴더 → [(midi, 층, 파일)]
RAW, CUT = {}, {}


def folder(k):
    if k not in KIT:
        L = []
        for f in sorted(os.listdir(os.path.join(INST, k))):
            m = re.search(r'_([A-G]s?)(\d)(?=[_.])', f)
            if not m or not f.endswith('.wav'): continue
            v = re.search(r'_v(\d)', f)
            # 하프와 피아노만 이름과 음높이가 같고, 나머지는 이름보다 한 옥타브 높다 (재어서 확인)
            L.append((STEP[m[1]] + 12 * (int(m[2]) + 1) + (0 if k in ('harp', 'pno') else 12), int(v[1]) if v else 1, f'{k}/{f}'))
        KIT[k] = L
    return KIT[k]


USED = set()
TONE = set('vnpz vapz vcpz cbpz vnsus vasus vcsus vntr vnsp vcsp clst clsus bnst bnsus flst flsus pcst tpst tpmute tnst tbst hnsus mar xyl glk harp pno timproll'.split())


def raw(path):
    if path not in RAW:
        USED.add(path)
        x, sr = sf.read(os.path.join(INST, path), dtype='float32', always_2d=True)
        if x.shape[1] == 1: x = np.repeat(x, 2, 1)
        m = np.abs(x).max(1); w = max(1, int(sr * .002)); env = np.convolve(m, np.ones(w, np.float32) / w, 'same')
        on = max(0, int(np.argmax(env > env.max() * .07)) - int(sr * .002)); x = x[on:]
        x[:int(sr * .001)] *= np.linspace(0, 1, int(sr * .001))[:, None]
        # 음이 있는 악기는 크기(rms)를, 타악기는 꼭대기를 맞춘다
        k = path.split('/')[0]; lev = .1 / (np.sqrt((x[:int(sr * .35)] ** 2).mean()) + 1e-6) if k in TONE else .5 / (np.abs(x).max() + 1e-6)
        RAW[path] = (x * lev, tune(path, x, sr))
    return RAW[path]


def tune(path, x, sr):
    """이름표가 말하는 음에서 몇 반음 비켜 있는지 잰다. 크게 어긋나면 잰 값을 믿지 않는다"""
    m = re.search(r'_([A-G]s?)(\d)(?=[_.])', path)
    if not m or path.split('/')[0] in ('glk', 'xyl', 'mar', 'timp', 'timproll'): return {'glk': .14, 'xyl': .15}.get(path.split('/')[0], 0.)
    n = STEP[m[1]] + 12 * (int(m[2]) + 1) + (0 if path.split('/')[0] in ('harp', 'pno') else 12); f = 440 * 2 ** ((n - 69) / 12)
    y = x.mean(1)[int(sr * .04):]; T = sr / f; lo, hi = max(4, int(T * 2 ** (-.7 / 12))), int(np.ceil(T * 2 ** (.7 / 12))) + 1; k = min(len(y) - hi - 1, int(sr * .3))
    if k < T * 4: return 0.
    a = y[:k]; r = np.array([np.dot(a, y[j:j + k]) / np.sqrt(np.dot(a, a) * np.dot(y[j:j + k], y[j:j + k]) + 1e-12) for j in range(lo, hi + 1)]); i = int(r.argmax())
    if r[i] < .9 or i in (0, len(r) - 1): return 0.
    d = (r[i - 1] - r[i + 1]) / (2 * (r[i - 1] - 2 * r[i] + r[i + 1]) - 1e-12); return float(np.clip(12 * np.log2(sr / (lo + i + d) / f), -.5, .5))


def shift(path, semis):
    key = (path, round(semis, 2))
    if key not in CUT:
        x, off = raw(path); r = 2 ** ((semis - off) / 12)
        if abs(r - 1) < 1e-4: CUT[key] = x
        else:
            x = x[:int(SR * 9)]; n = fft.next_fast_len(len(x)); m = max(8, int(round(n / r)))
            CUT[key] = signal.resample(np.pad(x, ((0, n - len(x)), (0, 0))), m, axis=0)[:int(len(x) / r)].astype(np.float32)
    return CUT[key]


# 이름: (폴더, 크기, 좌우, 끝나는 데 걸리는 초)
BAND = {
    'pzV': ('vnpz', .95, -.28, .3), 'pzA': ('vapz', .85, .1, .3), 'pzC': ('vcpz', .9, .22, .35), 'pzB': ('cbpz', 1.05, .12, .4),
    'vn': ('vnsus', .5, -.3, .35), 'va': ('vasus', .48, .12, .4), 'vc': ('vcsus', .55, .25, .45), 'vnT': ('vntr', .5, -.2, .25), 'vnK': ('vnsp', .7, -.28, .2), 'vcK': ('vcsp', .75, .22, .2),
    'cl': ('clst', .75, .16, .12), 'clS': ('clsus', .5, .16, .12), 'bn': ('bnst', .85, .24, .12), 'bnS': ('bnsus', .6, .24, .12), 'fl': ('flst', .62, -.12, .12), 'flS': ('flsus', .45, -.12, .12), 'pc': ('pcst', .4, -.16, .1),
    'tp': ('tpst', .55, .3, .12), 'tpM': ('tpmute', .5, .3, .1), 'tn': ('tnst', .6, .36, .15), 'tb': ('tbst', .8, .05, .15), 'hn': ('hnsus', .5, -.35, .3),
    'mar': ('mar', .8, -.05, .5), 'xyl': ('xyl', .42, .1, .4), 'glk': ('glk', .3, -.1, 1.2), 'harp': ('harp', .7, -.4, 1.2), 'pno': ('pno', .75, .0, .5),
}
TURN = {}
EVENTS = []  # 확인용: (박, 길이, 음, 악기, 세기)


def play(name, note, beat, dur=.5, vel=.7, pan=None, g=1.0, bus='mus'):
    k, gain, pn, rel = BAND[name]; m = midi(note); L = folder(k)
    near = min(L, key=lambda t: (abs(t[0] - m), t[0]))[0]; same = [t for t in L if t[0] == near]; top = max(t[1] for t in same); low = min(t[1] for t in same)
    lay = [t for t in same if t[1] == (top if vel >= .72 else low)]; i = TURN[k, near] = TURN.get((k, near), -1) + 1
    EVENTS.append((beat, dur, m, name, vel, lay[i % len(lay)][2], pn if pan is None else pan, gain * g * vel ** 1.35, rel, bus))


def flush():
    """모아 둔 음표를 한꺼번에 소리로 바꾼다"""
    todo = {(e[5], round(e[2] - next(t[0] for t in KIT[e[5].split('/')[0]] if t[2] == e[5]), 2)) for e in EVENTS}
    with ThreadPoolExecutor(12) as ex:
        list(ex.map(raw, {p for p, _ in todo})); list(ex.map(lambda t: shift(*t), todo))
    for beat, dur, m, name, vel, path, pan, g, rel, bus in EVENTS:
        base = next(t[0] for t in KIT[path.split('/')[0]] if t[2] == path); x = shift(path, round(m - base, 2)); hold, r = int(dur * BEAT * SR), int(rel * SR); n = min(len(x), hold + r); y = x[:n].copy()
        if n > hold: y[hold:] *= (np.linspace(1, 0, r)[:n - hold] ** 2)[:, None]
        put(bus, y, beat, g, pan, (rng.random() - .5) * .006)


def one(path, beat, g=1.0, pan=0.0, semis=0.0, dur=None, bus='fx', at=0.0):
    """타악기나 소품 소리 하나. dur 은 초"""
    x = shift(path, semis) if semis else raw(path)[0]
    if dur: n = min(len(x), int(dur * SR)); x = x[:n].copy(); f = min(n, int(.04 * SR)); x[-f:] *= np.linspace(1, 0, f)[:, None]
    put(bus, x, beat, g, pan, at)


def sus(name, note, beat, dur, vel=.5, swell=None, **kw):
    """줄이나 관으로 길게. swell (시작, 끝) 크기"""
    k, gain, pan, rel = BAND[name]; m = midi(note); L = folder(k); t = min(L, key=lambda t: abs(t[0] - m)); x = shift(t[2], m - t[0]); n = min(len(x), int((dur * BEAT + rel) * SR)); y = x[:n].copy(); e = np.ones(n, np.float32)
    if swell: e *= np.interp(np.arange(n), [0, dur * BEAT * SR], swell)
    a = min(n, int(kw.get('att', .12) * SR)); e[:a] *= np.linspace(0, 1, a) ** .8; r = min(n, int(rel * SR)); e[-r:] *= np.linspace(1, 0, r) ** 1.5
    EVENTS_LONG.append((beat, dur, m, name, vel)); put(kw.get('bus', 'mus'), y * e[:, None], beat, gain * vel * kw.get('g', 1), pan)


EVENTS_LONG = []


def bend(name, a, z, beat, dur, vel=.6, curve=1.0, bus='mus', pan=None, wah=0):
    """한 음에서 다른 음으로 미끄러진다 (한숨, 쓰러짐)"""
    k, gain, pn, rel = BAND[name]; A, Z = midi(a), midi(z); L = folder(k); t = min(L, key=lambda t: abs(t[0] - (A + Z) / 2)); x, off = raw(t[2]); n = int(dur * BEAT * SR); u = np.linspace(0, 1, n) ** curve
    r = 2 ** ((A + (Z - A) * u - t[0] - off) / 12); pos = np.cumsum(r); pos = pos[pos < len(x) - 2]; i = pos.astype(int); f = (pos - i)[:, None]; y = x[i] * (1 - f) + x[i + 1] * f; n = len(y); e = np.ones(n); s = int(.03 * SR); e[:s] = np.linspace(0, 1, s); q = int(n * .3); e[-q:] *= np.linspace(1, 0, q) ** 1.4
    if wah: e *= .55 + .45 * np.cos(np.linspace(0, wah * 2 * np.pi, n))
    put(bus, y * e[:, None], beat, gain * vel, pn if pan is None else pan)


# ───────── 만들어 쓰는 소리 ─────────
def t_(sec): return np.arange(int(sec * SR)) / SR
def noise(sec): return rng.standard_normal(int(sec * SR)).astype(np.float32)
def env(n, a, d): x = np.exp(-np.arange(n) / (d * SR)); k = max(1, int(a * SR)); x[:k] *= np.linspace(0, 1, k); return x
def sweep(f0, f1, sec, curve=1.0): u = np.linspace(0, 1, int(sec * SR)) ** curve; return np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** u) / SR)
def band(x, lo, hi, order=2): return signal.sosfilt(signal.butter(order, [lo, min(hi, SR * .47)], 'band', fs=SR, output='sos'), x)
def low(x, f, order=2): return signal.sosfilt(signal.butter(order, f, 'low', fs=SR, output='sos'), x)
def high(x, f, order=2): return signal.sosfilt(signal.butter(order, f, 'high', fs=SR, output='sos'), x)


def whistle(notes, beat, g=.2, pan=0.0, glide=.055, vib=.22, stop=None, bus='mus', dist=None):
    """휘파람. notes [(음, 길이)], 음이 None 이면 쉰다. dist (가까움, 멂) 이면 걸어가며 멀어진다"""
    total = sum(d for _, d in notes) * BEAT + .3; n = int(total * SR); f, a = np.zeros(n), np.zeros(n); i, last = 0, None
    for note, d in notes:
        k = int(d * BEAT * SR); m = None if note is None else midi(note)
        if m is not None: f[i:i + k] = m; q = int(min(k * .92, k - .02 * SR)); a[i:i + q] = 1
        i += k
    good = np.nonzero(f)[0]; f = np.interp(np.arange(n), good, f[good]); w = int(glide * SR); f = np.convolve(np.pad(f, (w, w), 'edge'), np.hanning(w) / np.hanning(w).sum(), 'same')[w:-w]; w = int(.03 * SR); a = np.convolve(a, np.hanning(w) / np.hanning(w).sum(), 'same')
    T = np.arange(n) / SR; v = np.convolve(a, np.ones(int(.22 * SR)) / (.22 * SR), 'same'); fr = 440 * 2 ** ((f + vib * v * np.sin(2 * np.pi * 5.4 * T) - 69) / 12); ph = 2 * np.pi * np.cumsum(fr) / SR
    x = np.sin(ph) + .05 * np.sin(2 * ph) + .015 * np.sin(3 * ph); br = band(noise(total)[:n], 900, 5200) * .035; y = (x + br) * a * (.86 + .14 * np.sin(2 * np.pi * 5.4 * T + 1))
    if dist: u = np.linspace(0, 1, n); y = y * (dist[0] + (dist[1] - dist[0]) * u)
    if stop: k = int(stop * BEAT * SR); y = y[:k]; y[-int(.012 * SR):] *= np.linspace(1, 0, int(.012 * SR))
    for (note, d), s in zip(notes, np.cumsum([0] + [d for _, d in notes])): note and EVENTS_LONG.append((beat + float(s), d, midi(note), 'whistle', .6))
    put(bus, y.astype(np.float32), beat, g, pan)


def slide(a, z, beat, dur, g=.12, pan=0.0, curve=1.0, wob=0.0):
    """미끄럼 피리"""
    n = int(dur * BEAT * SR); u = np.linspace(0, 1, n) ** curve; T = np.arange(n) / SR; f = 440 * 2 ** ((midi(a) + (midi(z) - midi(a)) * u + wob * np.sin(2 * np.pi * 7 * T) - 69) / 12); ph = 2 * np.pi * np.cumsum(f) / SR; x = np.sin(ph) + .12 * np.sin(2 * ph) + .1 * np.sin(3 * ph) + band(noise(n / SR + .01)[:n], 1500, 6000) * .05; k = int(.02 * SR); x[:k] *= np.linspace(0, 1, k); x[-k * 2:] *= np.linspace(1, 0, k * 2); put('fx', x.astype(np.float32), beat, g, pan)


def key(beat, g=1.0, pan=-.12, big=False):
    """글쇠 하나"""
    p = rng.random(); x = noise(.05) * env(int(.05 * SR), .0005, .006); x = band(x, 900 + 900 * p, 5200) * .5; b = sweep(190 + 170 * p, 120, .045) * env(int(.045 * SR), .001, .009) * .34; y = np.zeros(int(.07 * SR)); y[:len(x)] += x; y[:len(b)] += b[:len(y)]; r = band(noise(.02), 2500, 8000) * env(int(.02 * SR), .0005, .004) * .22; k = int(.028 * SR); y[k:k + len(r)] += r[:len(y) - k]
    put('fx', y.astype(np.float32), beat, .36 * g * (.62 + .6 * rng.random()), pan + (p - .5) * .2, (rng.random() - .5) * .014)


def enter(beat, g=1.0, note='G5', bus='fx'):
    """보내기"""
    x = noise(.09) * env(int(.09 * SR), .0005, .012); y = band(x, 500, 3800) * .7 + (sweep(170, 70, .09) * env(int(.09 * SR), .001, .03)); put(bus, y.astype(np.float32), beat, .5 * g, -.1)
    f = hz(note); T = t_(.35); z = (np.sin(2 * np.pi * f * T) + .3 * np.sin(4 * np.pi * f * T)) * env(len(T), .004, .07); z2 = (np.sin(2 * np.pi * f * 4 / 3 * T) + .3 * np.sin(8 / 3 * 2 * np.pi * f * T)) * env(len(T), .004, .1); put(bus, z.astype(np.float32), beat, .1 * g, -.1, .012); put(bus, z2.astype(np.float32), beat, .12 * g, -.1, .075)


def pop(beat, g=.25, f=420, pan=0.0, up=2.1): T = .075; put('fx', (sweep(f, f * up, T, 1.6) * env(int(T * SR), .003, .03)).astype(np.float32), beat, g, pan)
def boing(beat, g=.22, f=150, pan=0.0, dur=.55, rise=1.7): T = t_(dur); fr = f * (1 + (rise - 1) * T / dur) * (1 + .16 * np.exp(-T * 5) * np.sin(2 * np.pi * 17 * T)); ph = 2 * np.pi * np.cumsum(fr) / SR; x = sum(np.sin(k * ph) / k ** .8 for k in range(1, 9)) * env(len(T), .004, dur * .35); put('fx', low(x, 2600).astype(np.float32), beat, g, pan)
def thud(beat, g=.8, f=92, pan=0.0, dur=.32): n = int(dur * SR); x = sweep(f, f * .42, dur, .5) * env(n, .002, dur * .32); y = low(noise(dur), 900) * env(n, .001, .03) * 1.1; put('fx', (x + y).astype(np.float32), beat, g, pan)
def paper(beat, g=.3, pan=0.0, f=1.0): n = int(.11 * SR); x = band(noise(.11), 500 * f, 4200 * f) * env(n, .001, .018) + sweep(190 * f, 90 * f, .11) * env(n, .001, .03) * .9; put('fx', x.astype(np.float32), beat, g, pan)


def rustle(beat, dur, g=.14, pan=0.0, n=9):
    for i in range(n): L = .03 + .06 * rng.random(); x = band(noise(L), 1800, 9000) * np.hanning(int(L * SR)); put('fx', x.astype(np.float32), beat + dur * (i + rng.random() * .7) / n, g * (.4 + .6 * rng.random()), pan + (rng.random() - .5) * .3)


def whoosh(beat, dur, g=.35, a=300, z=2400, pan=(0, 0), peak=.5):
    n = int(dur * BEAT * SR); x = noise(dur * BEAT + .02)[:n]; out = np.zeros(n); c = 14; e = np.hanning(n // c * 2)
    for i in range(c + 1):
        s = max(0, (i - 1) * n // c); k = min(n, (i + 1) * n // c); u = i / c; f = a * (z / a) ** u; y = band(x[s:k], f * .6, f * 1.7); out[s:k] += y * np.hanning(k - s)
    u = np.linspace(0, 1, n); e = np.where(u < peak, (u / peak) ** 1.6, ((1 - u) / (1 - peak)) ** 1.4); y = out * e; p = np.linspace(pan[0], pan[1], n); L = np.stack([y * np.cos((p + 1) * np.pi / 4), y * np.sin((p + 1) * np.pi / 4)], 1) * 1.4; put('fx', L.astype(np.float32), beat, g)


def tick(beat, g=.3, hi=True, pan=0.0): f = 2300 if hi else 1720; n = int(.05 * SR); x = np.sin(2 * np.pi * f * t_(.05)) * env(n, .0005, .006) + .5 * np.sin(2 * np.pi * f * 2.76 * t_(.05)) * env(n, .0005, .003) + .3 * band(noise(.05), 2000, 7000) * env(n, .0004, .002); put('fx', x.astype(np.float32), beat, g, pan)
def buzz(beat, dur, g=.16, f=116): n = int(dur * BEAT * SR); T = np.arange(n) / SR; x = signal.sawtooth(2 * np.pi * f * T) + signal.sawtooth(2 * np.pi * f * 1.031 * T); x = low(x, 1500) * (.7 + .3 * np.sign(np.sin(2 * np.pi * 31 * T))); k = int(.008 * SR); x[:k] *= np.linspace(0, 1, k); x[-k:] *= np.linspace(1, 0, k); put('fx', x.astype(np.float32), beat, g, .2)


def motor(beat, dur, g=.1, f=58, pan=.25):
    n = int(dur * BEAT * SR); T = np.arange(n) / SR; am = .6 + .4 * np.sin(2 * np.pi * 8 * T); x = low(signal.sawtooth(2 * np.pi * f * T, .5) + .5 * signal.sawtooth(2 * np.pi * f * 2.01 * T, .5) + noise(n / SR + .01)[:n] * .25, 620) * am; k = int(.09 * SR); e = np.ones(n); e[:k] = np.linspace(0, 1, k); e[-k:] = np.linspace(1, 0, k); put('fx', (x * e).astype(np.float32), beat, g, pan)


def cricket(beat, g=.05, pan=.5):
    for r in range(3): T = t_(.05); x = np.sin(2 * np.pi * 4300 * T) * np.hanning(len(T)) * (.6 + .4 * np.sin(2 * np.pi * 60 * T)); put('fx', x.astype(np.float32), beat, g, pan, r * .075)


def snore(beat, g=.1):
    n = int(.62 * SR); T = np.arange(n) / SR; x = band(noise(.64)[:n], 140, 900) * (.55 + .45 * signal.sawtooth(2 * np.pi * 27 * T)) * np.hanning(n); put('fx', x.astype(np.float32), beat, g * 1.6); n = int(.6 * SR); y = sweep(1250, 620, .6, .8) * np.hanning(n) * .22 + band(noise(.61)[:n], 700, 2600) * np.hanning(n) * .3; put('fx', y.astype(np.float32), beat + 1.45, g)


def shutter(beat, g=.5):
    for d, a in ((0, 1), (.052, .7), (.085, .45)): x = band(noise(.03), 1400, 8200) * env(int(.03 * SR), .0004, .005); put('fx', x.astype(np.float32), beat, g * a, .05, d)


def crt(beat, g=.25): x = sweep(5200, 70, .34, .55) * env(int(.34 * SR), .002, .12) + band(noise(.34), 2500, 9000) * env(int(.34 * SR), .001, .05) * .4; put('fx', x.astype(np.float32), beat, g, .1)
def scratch(beat, g=.4): n = int(.24 * SR); u = np.linspace(0, 1, n); f = 700 + 1900 * np.abs(np.sin(u * np.pi * 1.5)); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * .4 + band(noise(.25)[:n], 700, 5200) * (.3 + .7 * np.abs(np.sin(u * np.pi * 1.5))); put('fx', (x * (1 - u) ** .4).astype(np.float32), beat, g)


def burst(beat, g=.5, pan=0.0, f=1.0):
    """폭죽: 올라가는 소리와 터지는 소리"""
    put('fx', (sweep(700 * f, 2300 * f, .14, 1.3) * np.hanning(int(.14 * SR))).astype(np.float32), beat, g * .16, pan); n = int(.5 * SR); x = low(noise(.5), 2400) * env(n, .001, .07) + sweep(150, 55, .5, .4) * env(n, .002, .06); put('fx', x.astype(np.float32), beat + .3, g, pan)
    for i in range(16): put('fx', (band(noise(.012), 2500, 9500) * env(int(.012 * SR), .0003, .002)).astype(np.float32), beat + .45 + rng.random() * 1.1, g * .28 * rng.random(), pan + (rng.random() - .5) * .7)


def boom(beat, g=1.0): n = int(2.4 * SR); x = low(noise(2.4), 1500) * env(n, .002, .3) + low(noise(2.4), 260) * env(n, .004, .75) * 1.8 + sweep(120, 30, 2.4, .35) * env(n, .002, .5) * 1.5; put('fx', np.tanh(x * 1.3).astype(np.float32), beat, g)


def saw(beat, back, g=.2, pan=0.0): n = int(.2 * SR); x = band(noise(.2), 900 if back else 1300, 3600 if back else 5200) * (.6 + .4 * signal.square(2 * np.pi * 62 * np.arange(n) / SR)) * np.hanning(n) ** .6; put('fx', x.astype(np.float32), beat, g, pan)


# ───────── 캐릭터의 말소리 ─────────
VOW = {'ㅏ': (850, 1300), 'ㅑ': (850, 1500), 'ㅐ': (620, 1950), 'ㅒ': (620, 2000), 'ㅔ': (540, 2050), 'ㅖ': (540, 2100), 'ㅓ': (640, 1050), 'ㅕ': (600, 1250), 'ㅗ': (460, 820), 'ㅛ': (450, 950), 'ㅜ': (380, 800), 'ㅠ': (380, 1000), 'ㅡ': (420, 1400), 'ㅣ': (330, 2500), 'ㅘ': (760, 1200), 'ㅙ': (600, 1800), 'ㅚ': (520, 1850), 'ㅝ': (560, 950), 'ㅞ': (540, 1800), 'ㅟ': (350, 2200), 'ㅢ': (380, 2100)}
CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'; JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'
FIVE = [m for m in range(36, 97) if m % 12 in (0, 2, 4, 7, 9)]  # 다섯 음 안에서만 말하므로 음악과 부딪치지 않는다


def babble(line, start, base=64, g=.3, pan=.18, slow=False, mood=0):
    text, rate = line['text'], line['rate']; syl = [i for i, ch in enumerate(text) if 0xAC00 <= ord(ch) <= 0xD7A3]; ask = text.rstrip().endswith('?'); shout = text.rstrip().endswith('!')
    for n, i in enumerate(syl):
        ch = ord(text[i]) - 0xAC00; c, v = CHO[ch // 588], JUNG[ch % 588 // 28]; end = n >= len(syl) - 1 or text[i + 1:i + 2] in ('\n', '.', '!', '?'); left = len(syl) - 1 - n
        step = [2, 3, 1, 2, 4, 2, 3, 1][(ord(text[i]) + n) % 8] + (2 if shout and left == 0 else 0) + (3 if ask and left == 0 else 1 if ask and left == 1 else 0) - (2 if not ask and not shout and left == 0 else 0) + mood; m = FIVE[min(range(len(FIVE)), key=lambda q: abs(FIVE[q] - base)) + step - 1]
        sec = rate * BEAT * (1.5 if end else 1.08); N_ = int((sec + .05) * SR); T = np.arange(N_) / SR; f0 = hz(m) * (1 + (.09 if ask and left == 0 else -.03) * T / sec) * (1 + .012 * np.sin(2 * np.pi * 6 * T)); ph = 2 * np.pi * np.cumsum(f0) / SR; F1, F2 = VOW[v]; F1, F2 = F1 * 1.18, F2 * 1.18; x = np.zeros(N_); fm = f0.mean()
        for k in range(1, 15):
            f = k * fm
            if f > 7500: break
            a = 1 / (1 + ((f - F1) / 150) ** 2) + .55 / (1 + ((f - F2) / 210) ** 2) + .16 / (1 + ((f - 3500) / 420) ** 2) + .035; x += a * np.sin(k * ph + k * .6)
        e = np.interp(T, [0, .008 if c != 'ㅇ' else .02, sec * .55, sec, sec + .05], [0, 1, .82, .22, 0]); y = x * e; h = int(.03 * SR)
        if c in 'ㅅㅆㅈㅉㅊ': y[:h] += band(noise(.04)[:h], 4200, 9800) * np.hanning(h) * .55; y[:h // 2] *= np.linspace(.1, 1, h // 2)
        elif c in 'ㄱㄲㅋㄷㄸㅌㅂㅃㅍ': q = int(.009 * SR); y[:q] += band(noise(.02)[:q], 900, 5200) * env(q, .0003, .003) * .8
        elif c == 'ㅎ': y[:h] += band(noise(.04)[:h], 900, 5000) * np.hanning(h) * .4
        elif c in 'ㄴㅁㄹ': y[:h] = low(y[:h], 800) * 1.1
        put('vox', low(y, 7000).astype(np.float32), start + line['at'] + i * rate, g * .42, pan)


# ───────── 마무리 ─────────
def room(sec=1.5, seed=3):
    """작은 공연장의 울림"""
    r = np.random.default_rng(seed); n = int(sec * SR); T = np.arange(n) / SR; ir = np.zeros((n, 2), np.float32)
    for ch in range(2):
        x = r.standard_normal(n); b = low(x, 5200) * np.exp(-T / .32) + low(x, 1400) * np.exp(-T / .5) * .5; b[:int(.012 * SR)] = 0; e = np.zeros(n)
        for d, a in ((.013, .7), (.021, .55), (.034, .42), (.047, .33), (.061, .25)): e[int((d + ch * .0023) * SR)] = a * (1 if r.random() > .5 else -1)
        ir[:, ch] = b * .05 + e * .35
    return ir / np.sqrt((ir ** 2).sum(0))


def verb(x, ir): return signal.oaconvolve(x, ir, axes=0)[:len(x)].astype(np.float32)


def gate(x, spans, fade=.012):
    """음악을 뚝 끊었다가 되살린다. spans [(끊는 박, 살리는 박)]"""
    e = np.ones(len(x), np.float32)
    for a, z in spans: i, j, k = int(a * BEAT * SR), int(z * BEAT * SR), int(fade * SR); e[i:i + k] *= np.linspace(1, 0, k); e[i + k:j] = 0; e[j:j + k] *= np.linspace(0, 1, k)
    return x * e[:, None]


def limit(x, ceil=.84, look=.004, rel=.09):
    p = np.abs(x).max(1); k = int(look * SR); g = np.minimum(1, ceil / np.maximum(p, 1e-9)); g = -max_filter(-g, k * 2 + 1); a = np.exp(-1 / (rel * SR)); out = np.empty_like(g); s = 1.0
    B = 64; m = len(g) // B * B; blk = g[:m].reshape(-1, B).min(1); lv = np.empty(len(blk)); aB = a ** B
    for i, v in enumerate(blk): s = v if v < s else 1 - (1 - s) * aB if 1 - (1 - s) * aB < v else v; lv[i] = s
    c = np.interp(np.arange(len(g)), np.arange(len(blk)) * B + B / 2, lv); w = np.hanning(k) / np.hanning(k).sum(); c = np.convolve(c, w, 'same'); return x * np.minimum(c, g)[:, None]


def max_filter(x, n):
    from scipy.ndimage import maximum_filter1d
    return maximum_filter1d(x, n)


def fetch():
    """samples.tsv 에 있는데 아직 없는 음원만 받는다"""
    p = os.path.join(HERE, 'samples.tsv')
    if not os.path.exists(p): return
    base = 'https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/'; todo = [l.rstrip('\n').split('\t') for l in open(p) if l.strip() and not l.startswith('#')]; todo = [(u, f) for f, u in todo if not os.path.exists(os.path.join(INST, f))]
    def get(t): d = os.path.join(INST, t[1]); os.makedirs(os.path.dirname(d), exist_ok=True); urllib.request.urlretrieve(base + t[0], d + '.part'); os.replace(d + '.part', d)  # 받다가 끊긴 파일을 온전한 것으로 여기지 않게
    with ThreadPoolExecutor(8) as ex: list(ex.map(get, todo))
