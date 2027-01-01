# -*- coding: utf-8 -*-
"""public/ の HTML を、push する前に見る。
- タグの閉じ忘れ・id の重複
- 日本語の文の途中の改行（ブラウザが空白として出すので、句点の後ろなどに空きができる）
- <head> の読み込み（共通の CSS・広告のタグ）が決まりどおりか
- サイトの中へのリンクと画像の行き先が、本当にあるか
- /assets/ の css・js の ?v= が、いまの中身と合っているか（合っていないと、前に来た人に最大 4 時間、古い版が出る）
使い方: python tools/check_html.py         見るだけ
        python tools/check_html.py --fix   日本語の途中の改行を詰め、?v= を合わせてから見る（<script> などの中は触らない）
リポジトリのどこから動かしてもよい。"""
import hashlib
import io
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

PUBLIC = Path(__file__).resolve().parent.parent / "public"
# ゲーム本体。別の場所（デスクトップの C:\自由）で作った物の写しなので見ない
GAMES = {"games/0500/play/index.html", "games/genjo/play/index.html", "games/mizeni/play/index.html"}
NO_ADS = {"admin/index.html"} | GAMES          # 広告のタグを入れないページ
ADS = "pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6960184588930344"
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}
# ?v= は中身から決まる。改行の違いでは変わらない
VER = {}
for p in sorted((PUBLIC / "assets").rglob("*")):
    if p.suffix in (".css", ".js"):
        VER[p.relative_to(PUBLIC / "assets").as_posix()] = hashlib.md5(p.read_bytes().replace(b"\r\n", b"\n")).hexdigest()[:8]
ASSET = re.compile(r'"/assets/([\w/-]+\.(?:css|js))(\?v=\w*)?"')
LINK = re.compile(r'(?:href|src)="(/[^"?#]*)')
JA = r"[^\x00-\x7F]"
JA_BREAK = re.compile(r"(?<=" + JA + r")\n[ \t]*(?=" + JA + r")")
PROTECT = re.compile(r"<(script|style|pre|textarea)\b.*?</\1>", re.S | re.I)
# --fix で詰める改行：日本語どうしの間、日本語と行内のタグの間
INLINE_OPEN = r"<(?:a|strong|code|span|time|em|ruby)\b"
INLINE_CLOSE = r"</(?:a|strong|code|span|time|em|ruby)>"
JOIN_RULES = [
    (JA_BREAK, ""),
    (re.compile(r"(?<=" + JA + r")\n[ \t]*(?=" + INLINE_OPEN + r")"), ""),
    (re.compile(r"(" + INLINE_CLOSE + r")\n[ \t]*(?=" + JA + r")"), r"\1"),
]


def join_ja_lines(src):
    """<script>・<style>・<pre>・<textarea> の外だけで、日本語の途中の改行を詰める。"""
    out, last = [], 0
    for m in PROTECT.finditer(src):
        chunk = src[last:m.start()]
        for rule, rep in JOIN_RULES:
            chunk = rule.sub(rep, chunk)
        out += [chunk, m.group(0)]
        last = m.end()
    chunk = src[last:]
    for rule, rep in JOIN_RULES:
        chunk = rule.sub(rep, chunk)
    out.append(chunk)
    return "".join(out)


if "--fix" in sys.argv:
    for path in sorted(PUBLIC.rglob("*.html")):
        if path.relative_to(PUBLIC).as_posix() in GAMES:
            continue
        src = io.open(path, encoding="utf-8", newline="").read()
        fixed = ASSET.sub(lambda m: '"/assets/{}?v={}"'.format(m[1], VER.get(m[1], "x")), join_ja_lines(src))
        if fixed != src:
            io.open(path, "w", encoding="utf-8", newline="").write(fixed)
            print("直した", path.relative_to(PUBLIC).as_posix())
    print()


class Tags(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.errs, self.ids = [], [], {}

    def handle_starttag(self, tag, attrs):
        i = dict(attrs).get("id")
        if i:
            self.ids[i] = self.ids.get(i, 0) + 1
        if tag not in VOID:
            self.stack.append(tag)

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        if not self.stack:
            self.errs.append("{} 行目: 余分な </{}>".format(self.getpos()[0], tag))
        elif self.stack[-1] != tag:
            self.errs.append("{} 行目: </{}> のはずが </{}>".format(self.getpos()[0], self.stack[-1], tag))
            self.stack.pop()
        else:
            self.stack.pop()


problems = 0
for path in sorted(PUBLIC.rglob("*.html")):
    rel = path.relative_to(PUBLIC).as_posix()
    if rel in GAMES:
        continue
    src = io.open(path, encoding="utf-8").read()
    errs = []

    t = Tags()
    t.feed(src)
    errs += t.errs
    if t.stack:
        errs.append("閉じていないタグ: " + ", ".join(t.stack))
    errs += ["id の重複: {} ({} 回)".format(k, v) for k, v in t.ids.items() if v > 1]

    body = PROTECT.sub("", src)
    for m in JA_BREAK.finditer(body):
        line = body.count("\n", 0, m.start()) + 1
        errs.append("日本語の途中で改行（{} 行目あたり）: …{}⏎{}…".format(
            line, body[max(0, m.start() - 8):m.start()], body[m.end():m.end() + 8]))

    head = src.split("</head>")[0]
    if head.count('href="/assets/style.css') != 1:
        errs.append("<head> に /assets/style.css が 1 回ではない")
    errs += ["{} の ?v= が古い（--fix で直る）".format(m[1]) for m in ASSET.finditer(src) if m[2] != "?v=" + VER.get(m[1], "?")]
    for to in sorted(set(LINK.findall(src))):
        if not (PUBLIC / to.lstrip("/") / ("index.html" if to.endswith("/") else "")).is_file():
            errs.append("行き先が無い: " + to)
    if "fonts.googleapis.com" in src or "fonts.gstatic.com" in src:
        errs.append("Google Fonts を読まない（字は端末にある物を使う。外へ読みに行くなら、プライバシーポリシーも直す）")
    if rel in NO_ADS:
        if ADS in src:
            errs.append("このページには広告のタグを入れない")
    elif ADS not in head:
        errs.append("<head> に広告のタグが無い（プライバシーポリシーは「管理画面とゲーム以外の全ページ」と書いている）")

    if errs:
        problems += 1
        print("NG", rel)
        for e in errs:
            print("   ", e)
    else:
        print("OK", rel)

for g_rel in sorted(GAMES):
    game = PUBLIC / g_rel
    if game.exists():
        g = io.open(game, encoding="utf-8").read()
        if "fonts.googleapis.com" in g or "/assets/style.css" in g or ADS in g:
            problems += 1
            print("NG", g_rel, "  ゲーム本体にサイトの CSS か外部のフォントか広告のタグが入っている")

print("\n問題のあるファイル: {} 件".format(problems))
sys.exit(1 if problems else 0)
