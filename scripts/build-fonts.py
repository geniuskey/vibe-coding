#!/usr/bin/env python3
"""
웹폰트 생성기 — 덱과 홈이 함께 쓰는 vendor/fonts/ 와 홈 제목용 assets/home-fonts.css 를 만든다.

    pip install fonttools brotli
    python3 scripts/build-fonts.py

  pretendard-a.woff2     지금 페이지들에 실제로 나오는 글자 (굵기 400–930)
  pretendard-b.woff2     KS X 1001 한글 2,350자 중 나머지. unicode-range 로 나눠 두어,
                         새 글에 a 에 없는 글자가 나올 때만 내려받는다. 그래서 다시 만들지 않아도 글꼴이 섞이지 않는다.
  jetbrains-mono.woff2   코드용 (굵기 100–800, ASCII 와 자주 쓰는 기호)
  home-fonts.css         홈 첫 화면 제목·부제(data-display 요소) 전용 서브셋. 이 문구를 바꾸면 꼭 다시 돌린다.

원본은 처음 한 번 내려받아 .cache/fonts/ 에 둔다 (git 에는 올리지 않는다). 둘 다 SIL Open Font License 1.1.
"""
import base64
import html
import io
import re
import subprocess
import sys
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

try:
    from fontTools import subset
    from fontTools.ttLib import TTFont
    from fontTools.varLib import instancer
except ImportError:
    sys.exit("fontTools 가 필요합니다: pip install fonttools brotli")

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / ".cache/fonts"
OUT = ROOT / "vendor/fonts"
SOURCES = {
    "PretendardVariable.ttf": "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/packages/pretendard/dist/public/variable/PretendardVariable.ttf",
    "JetBrainsMono.ttf": "https://cdn.jsdelivr.net/gh/JetBrains/JetBrainsMono@v2.304/fonts/variable/JetBrainsMono%5Bwght%5D.ttf",
}
FEATURES = ["kern", "liga", "calt", "tnum", "case", "ccmp", "locl", "mark", "mkmk"]
# ❯ 는 넣지 않는다 — JetBrains Mono 의 것은 뭉툭해서, 시스템 글꼴이 실제 터미널과 더 닮았다
SYMBOLS = set("·—–…“”‘’→←↑↓↔×÷±≈≤≥≠°µ₩①②③④⑤⑥⑦⑧⑨⑩●○■□▲▼▶◀✓✗•«»")


def source(name):
    path = CACHE / name
    if not path.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        print(f"↓ {name}")
        urllib.request.urlretrieve(SOURCES[name], path)
    return path


def ks_x_1001():
    out = set()
    for lead in range(0xB0, 0xC9):
        for trail in range(0xA1, 0xFF):
            try:
                out.add(bytes([lead, trail]).decode("euc-kr"))
            except UnicodeDecodeError:
                pass
    return out


def used_chars():
    chars = set()
    decks = [p for p in ROOT.glob("*/index.html") if not (p.parent / ".git").exists()]  # 안에 받아 둔 다른 저장소는 뺀다
    pages = [ROOT / "index.html", ROOT / "404.html", *decks, *(ROOT / "assets").glob("*.js"), *(ROOT / "assets").glob("*.html"), *(ROOT / "film").glob("*.js")]
    for page in pages:
        chars |= set(html.unescape(page.read_text(encoding="utf-8")))
    # 필름은 글쇠를 누르는 중간 글자(ㅍ, 핆 …)도 화면에 그린다
    keys = "require(process.argv[1]); for (const s of FILM.scenes) for (const l of Object.values(s.lines)) console.log((l.keys || []).join(''))"
    chars |= set(subprocess.run(["node", "-e", keys, str(ROOT / "film/script.js")], capture_output=True, text=True, check=True).stdout)
    return chars


def woff2(path, chars, weights=None):
    font = TTFont(path)
    opts = subset.Options()
    opts.layout_features = FEATURES
    opts.notdef_outline = True
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=sorted(ord(c) for c in chars))
    sub.subset(font)
    if weights:
        buf = io.BytesIO()
        font.save(buf)
        font = instancer.instantiateVariableFont(TTFont(io.BytesIO(buf.getvalue())), {"wght": weights})
    font.flavor = "woff2"
    buf = io.BytesIO()
    font.save(buf)
    return buf.getvalue(), set(font.getBestCmap())


def unicode_range(codes):
    codes, runs = sorted(codes), []
    for c in codes:
        if runs and c == runs[-1][1] + 1:
            runs[-1][1] = c
        else:
            runs.append([c, c])
    return ",".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in runs)


class DisplayText(HTMLParser):
    """data-display 요소(와 그 자손) 안의 글자만 모은다."""

    VOID = {"br", "img", "input", "meta", "link", "hr", "wbr", "source"}

    def __init__(self):
        super().__init__()
        self.depth, self.text = 0, []

    def handle_starttag(self, tag, attrs):
        if tag not in self.VOID and (self.depth or any(k == "data-display" for k, _ in attrs)):
            self.depth += 1

    def handle_endtag(self, tag):
        if self.depth and tag not in self.VOID:
            self.depth -= 1

    def handle_data(self, data):
        if self.depth:
            self.text.append(data)


def face(family, weight, src, extra="", display="swap"):
    return (f"@font-face{{font-family:'{family}';font-style:normal;font-weight:{weight};font-display:{display};"
            f"src:url({src}) format('woff2'){extra}}}")


def main():
    pretendard, mono = source("PretendardVariable.ttf"), source("JetBrainsMono.ttf")
    known = set(TTFont(pretendard).getBestCmap())
    ascii_chars = {chr(c) for c in range(0x20, 0x7F)} | SYMBOLS

    first = {c for c in used_chars() | ascii_chars if ord(c) in known}
    rest = {c for c in ks_x_1001() - first if ord(c) in known}
    OUT.mkdir(parents=True, exist_ok=True)
    css = ["/* 웹폰트 — scripts/build-fonts.py 가 만든 파일 (직접 고치지 말 것). Pretendard · JetBrains Mono, SIL OFL 1.1 */"]
    for name, chars in (("a", first), ("b", rest)):
        data, codes = woff2(pretendard, chars, (400, 930))
        (OUT / f"pretendard-{name}.woff2").write_bytes(data)
        css.append(face("Pretendard", "400 930", f"pretendard-{name}.woff2", f";unicode-range:{unicode_range(codes)}"))
        print(f"→ vendor/fonts/pretendard-{name}.woff2  {len(data):,} B · {len(codes):,}자")
    data, codes = woff2(mono, ascii_chars | set("─│└├┌┐┘┤█▌"))
    (OUT / "jetbrains-mono.woff2").write_bytes(data)
    css.append(face("JetBrains Mono", "100 800", "jetbrains-mono.woff2", f";unicode-range:{unicode_range(codes)}"))
    print(f"→ vendor/fonts/jetbrains-mono.woff2  {len(data):,} B · {len(codes):,}자")
    (OUT / "pretendard.css").write_text("\n".join(css) + "\n", encoding="utf-8")

    parser = DisplayText()
    parser.feed((ROOT / "index.html").read_text(encoding="utf-8"))
    title = "".join(sorted(set("".join(parser.text)) - set("\n\t")))
    if not title.strip():
        sys.exit("index.html 에서 data-display 글자를 찾지 못했습니다.")
    data, _ = woff2(pretendard, set(title))
    b64 = base64.b64encode(data).decode("ascii")
    (ROOT / "assets/home-fonts.css").write_text("\n".join([
        "/* 홈 첫 화면 제목·부제 전용 — scripts/build-fonts.py 가 만든 파일 (직접 고치지 말 것)",
        f" * VibeDisplay: Pretendard Variable 서브셋 {len(data):,} B — 글자: {title.strip()}",
        " * 라이선스: SIL Open Font License 1.1 */",
        face("VibeDisplay", "45 930", f"data:font/woff2;base64,{b64}", display="block"),
    ]) + "\n", encoding="utf-8")
    print(f"→ assets/home-fonts.css  {len(data):,} B · 글자 {len(title.strip())}자")


if __name__ == "__main__":
    main()
