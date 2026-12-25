# -*- coding: utf-8 -*-
"""サイトのフォント（public/assets/fonts/）を作り直す。
サイトで使っている字だけの小さいファイル（core）と、それ以外の漢字（rest。JIS 第一水準）に分ける。
core は最初に読む。rest は、core に無い字がページに出たときだけ、ブラウザが自分で読む。
だから、新しい文章を足しても字が欠けることはない。core に無い字が増えて重くなってきたら、これを流す
（python tools/check_html.py が、core に無い字の数を教える）。

使い方:
  python -m pip install fonttools brotli
  元の TTF 3 つを、リポジトリの外の好きなフォルダに置く（https://github.com/google/fonts の ofl/ の下）
    ofl/lineseedjp/LINESeedJP-Regular.ttf・LINESeedJP-ExtraBold.ttf、ofl/dotgothic16/DotGothic16-Regular.ttf
  python tools/build_fonts.py <そのフォルダ>
  python tools/check_html.py --fix"""
import hashlib
import re
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

sys.stdout.reconfigure(encoding="utf-8")
PUBLIC = Path(__file__).resolve().parent.parent / "public"
OUT = PUBLIC / "assets" / "fonts"
FACES = [("seed-400", "Seed", 400, "LINESeedJP-Regular.ttf"),
         ("seed-800", "Seed", 800, "LINESeedJP-ExtraBold.ttf"),
         ("dot", "Dot", 400, "DotGothic16-Regular.ttf")]


def site_chars():
    text = set()
    for p in PUBLIC.rglob("*"):
        if p.suffix in (".html", ".js", ".css") and "play" not in p.parts:
            text |= set(p.read_text(encoding="utf-8"))
    return {ord(c) for c in text if ord(c) >= 32}


def level1():
    out = set()
    for row in range(16, 48):
        for col in range(1, 95):
            try:
                out.add(ord(bytes([0xA0 + row, 0xA0 + col]).decode("euc_jp")))
            except UnicodeDecodeError:
                pass
    return out


def ranges(cps):
    out, cps = [], sorted(cps)
    a = b = cps[0]
    for c in cps[1:] + [None]:
        if c is not None and c == b + 1:
            b = c
            continue
        out.append("U+%X" % a if a == b else "U+%X-%X" % (a, b))
        a = b = c
    return ",".join(out)


def cut(src, cps, dest):
    font = TTFont(src)
    cps = cps & set(font.getBestCmap())
    opt = subset.Options()
    opt.flavor = "woff2"
    opt.hinting = False
    opt.layout_features = ["palt", "vert", "vrt2", "kern", "ccmp", "locl", "mark"]
    opt.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]      # 著作権とライセンスの表示を残す
    s = subset.Subsetter(opt)
    s.populate(unicodes=cps)
    s.subset(font)
    subset.save_font(font, str(dest), opt)
    data = dest.read_bytes()
    print("%-22s %5d 字 %7.1f KB" % (dest.name, len(cps), len(data) / 1024))
    return cps, hashlib.md5(data).hexdigest()[:8]


def main(folder):
    OUT.mkdir(parents=True, exist_ok=True)
    core = site_chars() | set(range(0x20, 0x7F)) | set(range(0x3000, 0x3100)) | set(range(0xFF01, 0xFF5F))
    css = []
    for name, family, weight, src in FACES:
        # 範囲が重なる所は、後に書いた core が使われる。だから rest の範囲は大まかでよい（CSS が小さくなる）
        for part, cps in (("rest", level1() - core), ("core", core)):
            dest = OUT / ("%s-%s.woff2" % (name, part))
            got, ver = cut(Path(folder) / src, cps, dest)
            css.append('@font-face { font-family: "%s"; font-weight: %d; font-display: swap; '
                       'src: url("/assets/fonts/%s?v=%s") format("woff2"); unicode-range: %s; }'
                       % (family, weight, dest.name, ver, ranges(got) if part == "core" else "U+4E00-9FFF"))
    path = PUBLIC / "assets" / "style.css"
    old = path.read_text(encoding="utf-8")
    new = re.sub(r"(/\* fonts:begin[^\n]*\n).*?(/\* fonts:end)", lambda m: m[1] + "\n".join(css) + "\n" + m[2], old, flags=re.S)
    if new == old and css[0] not in old:
        sys.exit("style.css に fonts:begin と fonts:end の印が無い")
    path.write_text(new, encoding="utf-8", newline="\n")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
