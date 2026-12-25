/* 地図に無い廊下（隠しページ）。下へスクロールすると前へ進む。
   止まっていると、奥の灯りから順に消えてくる。動くと、また点く。非常口は、しばらく歩くと左に出てくる。
   絵は小さく描いて引き伸ばす。通信はしない。印のほかは保存しない。 */
(function () {
  "use strict";
  var cv = document.getElementById("b1"), g = cv.getContext("2d"), note = document.getElementById("b1-note"), exit = document.getElementById("b1-exit"), S = window.JKSecret;
  var W = 320, H = 180, pos = 0, max = 0, still = 0, last = 0, raf = 0, dark = 99, gone = false, wallpaper;
  var STEP = 3, FAR = 15, EXIT = 118;                 // 1 区切り 3 m、15 区切り先まで描く
  function hash(n) { var t = Math.imul(n ^ 0x5bd1e995, 0x2545f491); t ^= t >>> 13; t = Math.imul(t, 0x1b873593); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; }
  var NOTES = [[12, "ここは、地図に載っていません。"], [34, "下へ動かすと、前へ進みます。"], [52, "止まらないほうがいいです。"], [74, "うしろは、さっきと同じ壁です。"], [96, "灯りは、奥から消えます。"], [112, "左に、非常口があります。"]];

  function resize() {
    var w = innerWidth, h = innerHeight, z = Math.max(w, h) / 340; W = Math.round(w / z); H = Math.round(h / z);
    cv.width = W; cv.height = H; g.imageSmoothingEnabled = false; kick();
  }
  function mix(a, b, t) { return a + (b - a) * t; }
  function quad(color, x1, y1a, y1b, x2, y2a, y2b) { g.fillStyle = color; g.beginPath(); g.moveTo(x1, y1a); g.lineTo(x2, y2a); g.lineTo(x2, y2b); g.lineTo(x1, y1b); g.closePath(); g.fill(); }
  function tone(r, gg, b, k) { return "rgb(" + (r * k | 0) + "," + (gg * k | 0) + "," + (b * k | 0) + ")"; }

  function draw(now) {
    var F = Math.max(W, H) * 0.52, cx = W / 2 + Math.sin(pos * 1.9) * 1.6, cy = H * 0.5 + Math.abs(Math.sin(pos * 1.9)) * 1.4, first = Math.floor(pos / STEP);
    g.fillStyle = "#050402"; g.fillRect(0, 0, W, H);
    for (var i = FAR; i >= 0; i--) {
      var n = first + i, z1 = Math.max(0.35, n * STEP - pos), z2 = (n + 1) * STEP - pos;
      if (z2 <= 0.36) continue;
      var lit = i < dark ? 1 : 0, fl = hash(n * 7 + 1) < 0.16 ? (Math.sin(now * 0.02 + n * 9) > -0.3 ? 1 : 0.35) : 1;
      var k = (lit ? 1.02 * fl : 0.05) * Math.max(0.08, 1 - i / (FAR + 1.5));
      var a = F / z1, b = F / z2, x1 = 1.45 * a, x2 = 1.45 * b, t1 = 1.25 * a, t2 = 1.25 * b, d1 = 1.35 * a, d2 = 1.35 * b;
      quad(tone(122, 104, 60, k), 0 + cx - x1, cy + d1, cy + d1, cx - x2, cy + d2, cy + d2);
      g.fillStyle = tone(118, 100, 56, k); g.beginPath(); g.moveTo(cx - x1, cy + d1); g.lineTo(cx + x1, cy + d1); g.lineTo(cx + x2, cy + d2); g.lineTo(cx - x2, cy + d2); g.fill();
      g.fillStyle = tone(196, 186, 142, k); g.beginPath(); g.moveTo(cx - x1, cy - t1); g.lineTo(cx + x1, cy - t1); g.lineTo(cx + x2, cy - t2); g.lineTo(cx - x2, cy - t2); g.fill();
      [-1, 1].forEach(function (s) {
        var open = hash(n * 13 + (s > 0 ? 5 : 2)) < 0.2 && n > 4 && Math.abs(n * STEP - EXIT) > 8;
        if (open) { quad(tone(70, 58, 26, k * 0.5), cx + s * x1, cy - t1, cy + d1, cx + s * x2, cy - t2, cy + d2); quad(tone(150, 128, 58, k * 0.55), cx + s * x2, cy - t2, cy + d2, cx + s * x2 * 1.5, cy - t2, cy + d2); return; }
        var c = s < 0 ? 1 : 0.9;
        quad(tone(206, 178, 78, k * c), cx + s * x1, cy - t1, cy + d1, cx + s * x2, cy - t2, cy + d2);
        for (var j = 1; j < 6; j++) { var zz = z1 + (z2 - z1) * j / 6, q = F / zz; if (zz < 9) quad(tone(178, 150, 58, k * c), cx + s * 1.45 * q, cy - 1.25 * q, cy + 1.35 * q, cx + s * 1.45 * F / (zz + 0.12), cy - 1.25 * F / (zz + 0.12), cy + 1.35 * F / (zz + 0.12)); }
        quad(tone(96, 80, 40, k * c), cx + s * x1, cy + 1.2 * a, cy + d1, cx + s * x2, cy + 1.2 * b, cy + d2);
        if (s < 0 && Math.abs(n * STEP + 1.5 - EXIT) < 1.6) {
          var e1 = F / (z1 + 0.7), e2 = F / (z1 + 2.1);
          quad(tone(60, 74, 66, k), cx - 1.45 * e1, cy - 0.8 * e1, cy + 1.35 * e1, cx - 1.45 * e2, cy - 0.8 * e2, cy + 1.35 * e2); quad("#4fe08a", cx - 1.45 * e1, cy - 1.12 * e1, cy - 0.86 * e1, cx - 1.45 * e2, cy - 1.12 * e2, cy - 0.86 * e2);
        }
      });
      if (n % 2 === 0) { var m1 = F / (z1 + 0.6), m2 = F / (z1 + 2.2); g.fillStyle = lit ? "rgba(255,252,226," + Math.min(1, 0.3 + k) + ")" : "#14110a"; g.beginPath(); g.moveTo(cx - 0.5 * m1, cy - 1.25 * m1); g.lineTo(cx + 0.5 * m1, cy - 1.25 * m1); g.lineTo(cx + 0.5 * m2, cy - 1.25 * m2); g.lineTo(cx - 0.5 * m2, cy - 1.25 * m2); g.fill(); }
      // 最後に点いている灯りの下に立っている
      if (i === dark - 1 && dark < FAR - 1) figure(cx, cy, F / Math.max(1.1, z1 + 1.6));
    }
    if (dark <= 1) { g.fillStyle = "rgba(0,0,0," + Math.min(1, (still - 11) * 0.5) + ")"; g.fillRect(0, 0, W, H); }
  }
  function figure(cx, cy, q) {
    g.fillStyle = "#241d10"; var y = cy + 1.35 * q, r = function (x, t, w, h) { g.fillRect(cx + x * q | 0, y - t * q | 0, Math.max(1, w * q) | 0, Math.max(1, h * q) | 0); };
    g.fillStyle = "#5c4d2c"; r(-0.13, 2.5, 0.26, 0.34); g.fillStyle = "#241d10"; r(-0.2, 2.16, 0.4, 1.0); r(-0.36, 2.1, 0.12, 1.5); r(0.24, 2.1, 0.12, 1.5); r(-0.17, 1.2, 0.12, 1.2); r(0.06, 1.2, 0.12, 1.2);
  }

  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function loop(now) {
    raf = 0; var dt = Math.min(0.2, (now - last) / 1000); last = now;
    var want = scrollY / 60, moved = Math.abs(want - pos) > 0.02;
    pos += (want - pos) * Math.min(1, dt * 9); max = Math.max(max, pos);
    if (moved) { still = Math.max(0, still - dt * 14); } else still += dt;
    dark = still < 4 ? 99 : Math.max(1, FAR - 2 - Math.floor((still - 4) * 1.7));
    var line = ""; NOTES.forEach(function (n) { if (pos > n[0] && pos < n[0] + 14) line = n[1]; });
    if (dark < 9 && dark > 1) line = "動いてください。";
    if (note.textContent !== line) note.textContent = line;
    exit.hidden = !(pos > EXIT - 12 && pos < EXIT + 1);
    draw(now);
    if (still > 13.5 && !gone) { gone = true; note.textContent = ""; leave(); return; }
    if (!document.hidden) setTimeout(function () { if (!raf) raf = requestAnimationFrame(loop); }, moved ? 12 : 55);
  }
  function leave() { if (S) S.found("b1"); setTimeout(function () { location.href = "/map/"; }, 3200); }
  exit.addEventListener("click", function (e) { e.preventDefault(); if (gone) return; gone = true; if (S) S.found("b1"); setTimeout(function () { location.href = "/map/"; }, 1800); });
  addEventListener("scroll", function () { if (!gone) { if (document.documentElement.scrollHeight - scrollY - innerHeight < 400) scrollTo(0, 60 * 20); kick(); } }, { passive: true });
  addEventListener("keydown", function (e) { if (e.key === "ArrowUp" || e.key === "w") scrollBy(0, 60); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { still = 0; kick(); } });
  addEventListener("resize", resize);
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  scrollTo(0, 0); resize();
  window.JKB1 = { state: function () { return { pos: pos, still: still, dark: dark }; } };
})();
