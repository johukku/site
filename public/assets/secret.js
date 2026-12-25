/* 隠し要素。全ページで読む小さな部品（中身のネタばれは docs/HIDDEN.md）。
   見つけた印は、ブラウザの中（localStorage の johukku.found）にだけ残す。サーバーには何も送らない。 */
(function () {
  "use strict";
  var me = document.currentScript, body = document.body, KEY = "johukku.found";
  var MARKS = [
    ["console", "命令", "決まった言葉を打つか、題字を何度も押す"],
    ["castle", "影の正体", "地図の上には、いつも大きな影がある"],
    ["blank", "空欄", "城のメニューに、あるはずの項目が無い"],
    ["floor75", "七十五層", "城を登る"],
    ["b1", "壁の向こう", "アパートの壁に、少しだけ色の違う所がある"],
    ["near", "よそ見", "無いページを開いたまま、別のタブを見る"],
    ["sixth", "六人目", "探照灯を、長く見る"],
    ["five", "定刻", "〇五〇〇のページを、その時刻に開く"],
    ["last", "終電のあと", "夜中の 0 時から 4 時の駅"],
    ["paper", "続きを書く人", "白紙の前で、しばらく待つ"],
    ["thanks", "ありがとう", "小さいほうの光に、長く触れる"],
    ["seal", "判子", "同意書に、押せるものがある"]
  ];
  function read() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } }
  function toast(text) {
    var t = document.createElement("p");
    t.className = "found"; t.setAttribute("role", "status"); t.textContent = text;
    body.appendChild(t);
    setTimeout(function () { t.remove(); }, 6000);
  }
  function found(id) {
    var list = read();
    if (list.indexOf(id) >= 0) return false;
    list.push(id);
    var n = MARKS.filter(function (m) { return list.indexOf(m[0]) >= 0; }).length;
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
      if (n === MARKS.length) localStorage.setItem("johukku.gold", "1");
    } catch (e) { /* 残せなくても、見つけたことは伝える */ }
    toast("しるし「" + MARKS.filter(function (m) { return m[0] === id; })[0][1] + "」を見つけました（" + n + " / " + MARKS.length + "）" + (n === MARKS.length ? "　全部です。トップの題字が金色になります。" : ""));
    return true;
  }
  var q = /[?&]at=([\dT:-]+)/.exec(location.search), now = q && !isNaN(new Date(q[1])) ? new Date(q[1]) : new Date(), hour = now.getHours();
  window.JKSecret = { marks: MARKS, read: read, found: found, toast: toast, now: now };

  /* ---- 命令の画面 ---- */
  var opened = false;
  function open() {
    if (window.JKConsole) return window.JKConsole();
    if (opened) return;
    opened = true;
    var s = document.createElement("script");
    s.src = me.dataset.console;
    s.onload = function () { window.JKConsole(); };
    s.onerror = function () { opened = false; };
    document.head.appendChild(s);
  }
  var typed = "";
  addEventListener("keydown", function (e) {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return;
    // 日本語入力がオンでも拾えるように、文字が取れないときは、押したキーの場所で見る
    var c = e.key.length === 1 && e.key.charCodeAt(0) < 128 ? e.key : /^Key[A-Z]$/.test(e.code) ? e.code.slice(3) : e.code === "Space" ? " " : "";
    if (!c) return;
    typed = (typed + c.toLowerCase()).slice(-11);
    if (typed === "system call" || /syscall$/.test(typed)) { typed = ""; e.preventDefault(); open(); }
  });
  var brand = document.querySelector(".brand"), taps = [];
  if (brand) brand.addEventListener("click", function (e) {
    var t = Date.now();
    try { taps = JSON.parse(sessionStorage.getItem("johukku.taps") || "[]"); } catch (x) { /* このページの中だけで数える */ }
    taps = taps.filter(function (a) { return t - a < 5000; }); taps.push(t);
    if (taps.length >= 5) { taps = []; e.preventDefault(); open(); }
    else if (location.pathname === "/" && !e.ctrlKey && !e.metaKey) { e.preventDefault(); scrollTo({ top: 0, behavior: "smooth" }); }
    try { sessionStorage.setItem("johukku.taps", JSON.stringify(taps)); } catch (x) { /* 残せなくてよい */ }
  });

  function is(name) { return body.classList.contains(name); }
  function on(sel) { return document.querySelector(sel); }

  /* ---- 〇五〇〇 ---- */
  if (is("t-0500")) {
    var beam = on('canvas[data-scene="searchlight"]'), since = performance.now(), sixth = null;
    if (beam) {
      beam.extra = function (g, w, h, t, s) {
        var age = (performance.now() - since) / 1000;
        if (!s || age < 40 || sixth === "gone") return;
        if (!sixth) sixth = { x: w * 0.5 + (Math.sin(now.getTime()) * 0.14) * w, y: h * 0.56 };
        var a = Math.atan2(sixth.y - s.oy, sixth.x - s.ox), hit = Math.abs(a - s.ang) < s.half;
        sixth.seen = hit;
        if (!hit) return;
        g.fillStyle = "#050706";
        g.fillRect(sixth.x - 3, sixth.y - 21, 6, 6); g.fillRect(sixth.x - 5, sixth.y - 15, 10, 13); g.fillRect(sixth.x - 4, sixth.y - 2, 3, 9); g.fillRect(sixth.x + 1, sixth.y - 2, 3, 9);
        g.globalAlpha = 0.5; g.fillRect(sixth.x - 4, sixth.y + 7, 8, 26); g.globalAlpha = 1;
      };
      beam.parentElement.addEventListener("click", function (e) {
        if (!sixth || !sixth.seen || sixth === "gone") return;
        var b = beam.getBoundingClientRect();
        if (Math.hypot(e.clientX - b.left - sixth.x, e.clientY - b.top - sixth.y + 8) > 44) return;
        sixth = "gone"; toast("名簿は五人です。"); setTimeout(function () { found("sixth"); }, 2600);
      });
    }
    if (hour === 5 && now.getMinutes() < 10) {
      var h1 = on("h1"), p = document.createElement("p");
      if (h1) { p.className = "dawn-note"; p.textContent = "五時です。今朝は、全員います。"; h1.after(p); setTimeout(function () { found("five"); }, 4000); }
    }
  }

  /* ---- 掲示板：夜中だけ、電光掲示板の文が変わる（書き込みには何もしない） ---- */
  if (is("t-bbs") && hour < 4) {
    var run = on(".led-run p");
    if (run) {
      run.textContent = "本日の運転は終了しました。　ホームにいる方は、線路のほうを見ないでください。　次の電車は、5時00分です。　乗る方が先に並んでいます。";
      setTimeout(function () { found("last"); }, 15000);
    }
  }

  /* ---- 小説：しばらく触らないと、原稿の続きが書かれる ---- */
  if (is("t-novels")) {
    var lines = document.querySelectorAll(".genko .line"), idle = 0, writing = false;
    // 1 行の字数は画面の高さで変わるので、書き始めるときに、入る字数で折り返す
    var STORY = ["夜中に、机の音がする", "行ってみると、誰もいない。原稿だけが、一行増えている。字は、私の字だった。", "", "それから毎晩、一行ずつ増えた。話は面白かった。だから、止めなかった。", "", "昨日の一行は、こうだった。", "「いま、うしろで読んでいる」"], TEXT = [];
    var fold = function () {
      var el = lines[1], size = parseFloat(getComputedStyle(el).lineHeight) || 40, range = document.createRange(), n;
      range.selectNodeContents(el); n = Math.max(6, Math.floor(el.clientHeight / (range.getBoundingClientRect().height / el.textContent.length || size)));
      STORY.forEach(function (p) {
        if (p.charAt(0) !== "「" && p) p = "　" + p;
        do { var k = n; if (/[、。」]/.test(p.charAt(k))) k--; TEXT.push(p.slice(0, k)); p = p.slice(k); } while (p);
      });
    };
    var reset = function () { clearTimeout(idle); if (!writing) idle = setTimeout(write, 25000); };
    var write = function () {
      if (document.hidden) return reset();
      writing = true; fold();
      var row = 0, col = 0, cursor = on(".genko .cursor");
      if (cursor) cursor.classList.remove("cursor");
      (function next() {
        if (row >= TEXT.length) { setTimeout(function () { found("paper"); }, 2500); return; }
        var el = lines[row + 4], s = TEXT[row];
        if (!el) return;
        if (!col) el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
        el.classList.add("cursor"); col++;
        el.textContent = s.slice(0, col) || "　";
        if (col >= s.length) { el.classList.remove("cursor"); row++; col = 0; setTimeout(next, 700); } else setTimeout(next, 130 + Math.random() * 120);
      })();
    };
    ["pointermove", "pointerdown", "keydown", "scroll"].forEach(function (n) { addEventListener(n, reset, { passive: true }); });
    reset();
  }

  /* ---- フラクトライト：小さい光に触れ続ける ---- */
  if (is("t-lab")) {
    var lab = on('canvas[data-scene="light"]'), held = 0, prev = 0, done = false;
    if (lab) lab.extra = function (g, w, h, t, s, p) {
      if (!s) return;
      var dt = Math.min(0.1, t - prev); prev = t;
      var touch = p.on && Math.hypot(p.x - s.x, p.y - s.y) < Math.max(56, s.r * 1.3);
      held = Math.max(0, Math.min(6, held + (touch ? dt : -dt * 2)));
      p.gift = held > 0 ? 0.5 + held / 6 * 1.1 : 0;
      if (held > 5.5 || done) {
        done = true;
        g.globalAlpha = 1; g.fillStyle = "#ffe9d0"; g.font = '400 20px "Dot", monospace'; g.textAlign = "center";
        g.fillText("ありがとう", Math.min(w - 70, s.x), s.y - s.r - 18);
        found("thanks");
      }
    };
  }

  /* ---- 身銭：判子 ---- */
  if (is("t-mizeni")) {
    var seal = on(".hanko"), rows = on(".consent tbody") || on(".consent table"), pressed = 0;
    if (seal && rows) seal.addEventListener("click", function () {
      if (pressed++) return;
      seal.classList.add("pressed");
      setTimeout(function () {
        var tr = document.createElement("tr"), th = document.createElement("th"), td = document.createElement("td");
        th.textContent = "この判子を押した方の名前"; td.className = "num"; td.textContent = "済";
        tr.append(th, td); rows.append(tr);
        setTimeout(function () { found("seal"); }, 2200);
      }, 900);
    });
  }

  /* ---- 404：見ていないあいだに、近づいてくる ---- */
  if (is("t-404")) {
    var main = on("main"), title = document.title, step = 0, fig = document.createElement("canvas"), away = 0;
    fig.width = 24; fig.height = 64; fig.className = "watcher"; fig.setAttribute("aria-hidden", "true");
    var k = fig.getContext("2d"), box = function (c, x, y, a, b) { k.fillStyle = c; k.fillRect(x, y, a, b); };
    box("#08080a", 8, 0, 8, 10); box("#08080a", 7, 10, 10, 24); box("#08080a", 4, 12, 3, 32); box("#08080a", 17, 12, 3, 32); box("#08080a", 8, 34, 3, 30); box("#08080a", 13, 34, 3, 30); box("#ffffff", 9, 4, 1, 1); box("#ffffff", 13, 4, 1, 1);
    main.appendChild(fig);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { away = Date.now(); setTimeout(function () { if (document.hidden && step < 5) document.title = "見ていますか｜johukku"; }, 3000); return; }
      document.title = title;
      if (Date.now() - away < 1500 || step >= 5) return;
      step++; main.dataset.near = step;
      if (step === 5) { on(".t-404 h1").textContent = "見つかりました"; setTimeout(function () { found("near"); }, 1800); }
    });
  }
})();
