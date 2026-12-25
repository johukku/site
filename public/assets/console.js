/* 命令の画面（隠し要素）。secret.js が、開くときにだけ読む。通信はしない。 */
(function () {
  "use strict";
  var S = window.JKSecret, box, out, input, glow = null, last = null;

  function say(text, kind) {
    var p = document.createElement("p");
    if (kind) p.className = kind;
    p.textContent = text; out.appendChild(p); out.scrollTop = out.scrollHeight;
  }
  function at(date) {
    var two = function (n) { return String(n).padStart(2, "0"); };
    var path = /^\/(map\/|bbs\/|games\/0500\/)?$/.test(location.pathname) ? location.pathname : "/";
    say("時計を動かします。");
    setTimeout(function () { location.href = path + "?nocount&at=" + date.getFullYear() + "-" + two(date.getMonth() + 1) + "-" + two(date.getDate()) + "T" + two(date.getHours()) + ":00"; }, 600);
  }
  function light() {
    if (glow) { glow.remove(); glow = null; return say("光を消しました。"); }
    glow = document.createElement("i"); glow.className = "element"; document.body.appendChild(glow);
    addEventListener("pointermove", function (e) { if (glow) glow.style.transform = "translate(" + e.clientX + "px," + e.clientY + "px)"; }, { passive: true });
    say("光の粒を一つ作りました。この画面を閉じると、あとを付いてきます。もう一度で消えます。");
  }
  // 中心から線が流れてくる
  function dive() {
    var c = document.createElement("canvas"), g = c.getContext("2d"), W = c.width = Math.ceil(innerWidth / 2), H = c.height = Math.ceil(innerHeight / 2), t0 = performance.now(), rays = [];
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { location.href = "/castle/"; return; }
    c.className = "dive"; document.body.appendChild(c); box.close();
    for (var i = 0; i < 130; i++) rays.push([Math.random() * 6.283, Math.random(), 0.5 + Math.random(), ["#ff5a30", "#ffb020", "#46d6be", "#4f92e0", "#a896ff", "#ffffff"][i % 6]]);
    (function frame(now) {
      var t = (now - t0) / 1000, R = Math.hypot(W, H) / 2;
      g.fillStyle = "rgba(6,8,16,0.35)"; g.fillRect(0, 0, W, H);
      rays.forEach(function (r) {
        var u = (r[1] + t * r[2] * (0.4 + t * 0.5)) % 1, a = u * u * R, b = Math.min(R, a + 8 + u * R * 0.4);
        g.strokeStyle = r[3]; g.lineWidth = 1 + u * 4; g.beginPath();
        g.moveTo(W / 2 + Math.cos(r[0]) * a, H / 2 + Math.sin(r[0]) * a); g.lineTo(W / 2 + Math.cos(r[0]) * b, H / 2 + Math.sin(r[0]) * b); g.stroke();
      });
      if (t > 1.7) { g.fillStyle = "rgba(255,255,255," + Math.min(1, (t - 1.7) * 2) + ")"; g.fillRect(0, 0, W, H); }
      if (t < 2.3) requestAnimationFrame(frame); else location.href = "/castle/";
    })(t0);
  }

  var SEASON = { "春": 4, "夏": 8, "秋": 10, "冬": 1 };
  var LIST = [
    [/^(help|ヘルプ|\?|？)$/, "ヘルプ", "この一覧", function () { LIST.forEach(function (c) { if (c[1]) say(c[1] + "　" + c[2]); }); }],
    [/^(marks?|しるし|印)$/, "しるし", "見つけた物と、残りの手がかり", function () {
      var have = S.read();
      S.marks.forEach(function (m) { var ok = have.indexOf(m[0]) >= 0; say((ok ? "● " + m[1] : "○ ？？？") + "　" + m[2], ok ? "ok" : "dim"); });
    }],
    [/^(時刻|time)\s*(\d{1,2})時?$/, "時刻 21", "その時刻のサイトを見る（0〜23）", function (m) { var d = new Date(S.now); if (+m[2] > 23) return say("0 から 23 で書いてください。"); d.setHours(+m[2], 0); at(d); }],
    [/^(季節|season)\s*([春夏秋冬])$/, "季節 夏", "その季節のサイトを見る", function (m) { var d = new Date(S.now); d.setDate(12); d.setMonth(SEASON[m[2]] - 1); at(d); }],
    [/^(光|generate luminous element|ジェネレート[・ ]?ルミナス[・ ]?エレメント)$/, "光", "光の粒を作る", light],
    [/^(地図|map)$/, "地図", "地図へ行く", function () { location.href = "/map/"; }],
    [/^(link\s*start|リンク[・ ]?スタート)!*$/, "", "", dive],
    [/^(log\s*out|ログアウト)$/, "", "", function () { say("ログアウト ボタンが見つかりません。"); setTimeout(function () { say("この画面を閉じることはできます。"); }, 1400); }],
    [/^(忘れる|reset)$/, "忘れる", "見つけたしるしを消す", function () { try { localStorage.removeItem("johukku.found"); localStorage.removeItem("johukku.gold"); } catch (e) { /* もともと残っていない */ } say("しるしを消しました。"); }],
    [/^(0500|〇五〇〇)$/, "", "", function () { say("前の夜のことを、五人は覚えていません。"); }],
    [/^(原状回復|genjo)$/, "", "", function () { say("壁に寄りかからないでください。"); }],
    [/^(身銭|mizeni)$/, "", "", function () { say("値段は付いています。"); }],
    [/^(フラクトライト|fluctlight)$/, "", "", function () { say("小さいほうにも、さわれます。"); }],
    [/^(閉じる|close|exit)$/, "閉じる", "この画面を閉じる", function () { box.close(); }]
  ];
  function run(text) {
    // 全角の英数字と空白は半角にそろえる。頭の「システム・コール」は、付けても付けなくてもよい
    var all = text.normalize("NFKC").trim().toLowerCase(), t = all.replace(/^(system\s*call|システム[・ ]?コール)[,、。.!\s]*/, "");
    if (!all) return;
    say("> " + text.trim(), "me");
    if (!t) return say("つながっています。続けて、命令を書いてください。");
    for (var i = 0; i < LIST.length; i++) { var m = LIST[i][0].exec(t); if (m) return LIST[i][3](m); }
    say("その命令はありません。「ヘルプ」で一覧が出ます。");
  }

  window.JKConsole = function () {
    if (!box) {
      box = document.createElement("dialog"); box.className = "console"; box.setAttribute("aria-label", "命令の画面");
      box.innerHTML = '<div class="console-out" role="log"></div><form><label for="console-in">＞</label><input id="console-in" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"></form><div class="console-keys"></div>';
      document.body.appendChild(box);
      out = box.querySelector(".console-out"); input = box.querySelector("input");
      box.querySelector("form").addEventListener("submit", function (e) { e.preventDefault(); last = input.value; input.value = ""; run(last); });
      input.addEventListener("keydown", function (e) { if (e.key === "ArrowUp" && last) { e.preventDefault(); input.value = last; } });
      ["ヘルプ", "しるし", "光", "閉じる"].forEach(function (n) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = n; b.addEventListener("click", function () { run(n); }); box.querySelector(".console-keys").appendChild(b);
      });
      box.addEventListener("click", function (e) { if (e.target === box) box.close(); });
      say("システムにつながりました。");
      say("命令を書いてください。「ヘルプ」で一覧が出ます。");
    }
    if (!box.open) box.showModal();
    input.focus();
    S.found("console");
  };
})();
