# -*- coding: utf-8 -*-
"""push のあと、本番（https://johukku.com）がリポジトリと同じになったかを見る。
- public/ の配信ファイルを全部取ってきて、リポジトリの中身と比べる
  （HTML は Cloudflare が配信時に 2 つ手を入れるので、戻してから比べる：
    Web Analytics の計測の script の差し込みと、メールアドレスの難読化）
- sitemap の URL、_redirects の転送、管理画面のヘッダ、404、API
カウンターは ?peek=1 でしか呼ばないので、訪問者数は増えない。
使い方: python tools/verify_live.py [ベース URL]
デプロイ直後は古い応答が返ることがある。NG が出たら 30 秒ほど待ってもう一度。"""
import json
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

REPO = Path(__file__).resolve().parent.parent
PUBLIC = REPO / "public"
BASE = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else "https://johukku.com"
TS = int(time.time())
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) johukku-site-verify"
MARK = b"<!-- Cloudflare Pages Analytics -->"
NOT_SERVED = {"_headers", "_redirects"}


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


OPENER = urllib.request.build_opener(NoRedirect)


def get(path, bust=True):
    url = BASE + path
    if bust:
        url += ("&" if "?" in path else "?") + "v=%d" % TS
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        r = OPENER.open(req, timeout=25)
        status, headers, body = r.status, r.headers, r.read()
    except urllib.error.HTTPError as e:
        status, headers, body = e.code, e.headers, e.read()
    merged = {}
    for k, v in headers.items():
        k = k.lower()
        merged[k] = merged[k] + ", " + v if k in merged else v
    return status, merged, body


def strip_analytics(b):
    if b.count(MARK) == 2:
        a0 = b.index(MARK)
        a1 = b.index(MARK, a0 + 1) + len(MARK)
        return b[:a0] + b[a1:]
    return b


CF_EMAIL = re.compile(rb'<a href="/cdn-cgi/l/email-protection" class="__cf_email__" data-cfemail="([0-9a-f]+)">\[email&#160;protected\]</a>')


def unobfuscate_email(b):
    """Cloudflare の「メールアドレスの難読化」が、配信時にメールアドレスを書き換える（about ページ）。元の文字に戻す。"""
    def dec(m):
        h = m.group(1).decode()
        key = int(h[:2], 16)
        return bytes(int(h[i:i + 2], 16) ^ key for i in range(2, len(h), 2))
    return CF_EMAIL.sub(dec, b)


results = []


def check(name, ok, detail=""):
    results.append(ok)
    if not ok or "-v" in sys.argv:
        print("{} {}{}".format("OK " if ok else "NG★", name, "  (" + detail + ")" if detail else ""))


# ---- 配信ファイルがリポジトリと同じか
files = [p for p in sorted(PUBLIC.rglob("*")) if p.is_file() and p.name not in NOT_SERVED]
for p in files:
    rel = p.relative_to(PUBLIC).as_posix()
    if rel == "404.html":
        continue                      # 無い URL を開いたときに出るページ。下で別に見る
    url = "/" + rel
    if rel.endswith("index.html"):
        url = url[: -len("index.html")]
    elif rel.endswith(".html"):
        url = url[: -len(".html")]
    s, h, b = get(url)
    local = p.read_bytes()
    if rel.endswith(".html"):
        b = unobfuscate_email(strip_analytics(b))
    if rel.endswith((".html", ".css", ".xml", ".txt")):      # 手元が CRLF で取り出されていても比べられるように
        local = local.replace(b"\r\n", b"\n")
        b = b.replace(b"\r\n", b"\n")
    check("同じ " + url, s == 200 and b == local, "HTTP %s / 本番 %d B / 手元 %d B" % (s, len(b), len(local)))
print("配信ファイル {} 本を比べた".format(len(files) - 1))

# ---- sitemap の URL がどれも開ける
s, h, b = get("/sitemap.xml")
locs = [x.split("</loc>")[0] for x in b.decode("utf-8", "replace").split("<loc>")[1:]]
for loc in locs:
    path = loc.replace("https://johukku.com", "")
    s, h, _ = get(path)
    check("sitemap " + path, s == 200, "HTTP %s" % s)
print("sitemap の URL {} 本".format(len(locs)))

# ---- _redirects のとおりに転送される
n = 0
for line in (PUBLIC / "_redirects").read_text(encoding="utf-8").splitlines():
    parts = line.split()
    if len(parts) != 3 or line.lstrip().startswith("#"):
        continue
    src, to, code = parts
    path = src.replace("*", "x-check") if src.endswith("*") else src
    s, h, _ = get(path, bust=False)
    loc = (h.get("location") or "").split("?")[0]
    check("転送 " + path, s == int(code) and loc == to.replace(":splat", "x-check"), "HTTP %s → %s" % (s, loc))
    n += 1
print("転送 {} 本".format(n))

# ---- 管理画面のヘッダ・404・API
s, h, b = get("/admin/")
check("/admin/ は枠禁止・noindex・no-store",
      h.get("x-frame-options") == "DENY" and "noindex" in (h.get("x-robots-tag") or "")
      and "no-store" in (h.get("cache-control") or ""), "HTTP %s" % s)
s, h, b = get("/no-such-page-%d/" % TS, bust=False)
check("無い URL は 404", s == 404 and b"404" in b, "HTTP %s" % s)
s, h, b = get("/api/counter?peek=1", bust=False)
try:
    d = json.loads(b)
    check("カウンター API（覗くだけ）", s == 200 and isinstance(d.get("total"), int), "total %s" % d.get("total"))
except ValueError:
    check("カウンター API", False, "HTTP %s" % s)
s, h, b = get("/api/comments", bust=False)
try:
    d = json.loads(b)
    check("掲示板 API", s == 200 and isinstance(d.get("comments"), list), "公開中 %d 件" % len(d["comments"]))
except ValueError:
    check("掲示板 API", False, "HTTP %s" % s)

print("\n{} / {} 項目が OK".format(sum(results), len(results)))
sys.exit(0 if all(results) else 1)
