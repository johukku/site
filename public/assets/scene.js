/* 動く背景。<canvas data-scene="wordmark | market | searchlight | light"> に描く。
   軽くするための決まり：画面に見えているあいだだけ動く。描く回数は 1 秒 30 回まで（題字は 60 回まで）。
   題字は、点が落ち着いたら止まる。入口（.door）の絵は、マウスが乗っているあいだだけ動く。
   「動きを減らす」設定では、止まった絵を 1 枚だけ描く。
   通信も保存もしない。 */
(function () {
  "use strict";
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var TAU = Math.PI * 2;

  // 毎回同じ絵になるように、種から作る乱数
  function rng(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---- 題字：点でできた johukku。指やマウスが近づくと散り、離れると戻る。
     時刻で空が、季節で降ってくる物が変わる（when.js）。降り終わって、点が落ち着いたら描くのをやめる ---- */
  function wordmark(canvas) {
    var when = window.JKWhen || { time: "day", season: "", event: "", moon: 0.5 };
    var pts = [], step = 6, ink, hot, sky, cols = [], bits = [], spawn = 0, W = 0, H = 0, born = 0, r = rng(7), lamps = [], gold = false, base = null, seen = { x: 0, y: 0, on: false };
    try { gold = localStorage.getItem("johukku.gold") === "1"; } catch (e) { /* 使えなくても困らない */ }
    var LEAF = ["#c8452a", "#d9822b", "#e0ad35", "#9c3b25"], PETAL = ["#f7c3d0", "#f3a9bd", "#fbdde4"], FIRE = ["#ffd166", "#ff6b5e", "#7ad7ff", "#c6a2ff", "#8dffb0"];
    var kind = { winter: "snow", spring: "petal", summer: when.time === "night" ? "fire" : "bubble", autumn: "leaf" }[when.season] || "";

    function plot(g, q) {
      var rr = step * (0.4 + 0.08 * Math.sin(q.hx * 0.011 + q.hy * 0.006));
      g.drawImage(Math.abs(q.x - q.hx) + Math.abs(q.y - q.hy) > step * 1.6 ? hot : ink, q.x - rr, q.y - rr, rr * 2, rr * 2);
    }
    function css(name, fallback) { return getComputedStyle(canvas).getPropertyValue(name).trim() || fallback; }
    function dot(color, size) {
      var c = document.createElement("canvas"), g = c.getContext("2d");
      c.width = c.height = size;
      g.fillStyle = color; g.beginPath(); g.arc(size / 2, size / 2, size / 2 - 0.5, 0, TAU); g.fill();
      return c;
    }
    // 網点（大きさの違う点）で描く円。沈む日、初日の出
    function halftone(g, cx, cy, R, color) {
      var k = Math.max(7, step * 1.7);
      g.fillStyle = color;
      for (var y = -R; y <= R; y += k) for (var x = -R; x <= R; x += k) {
        var d = Math.sqrt(x * x + y * y) / R;
        if (d > 1) continue;
        g.beginPath(); g.arc(cx + x, cy + y, k * 0.5 * (1.02 - 0.62 * d), 0, TAU); g.fill();
      }
    }
    function paintSky(w, h, dpr) {
      sky = document.createElement("canvas"); sky.width = w * dpr; sky.height = h * dpr;
      var g = sky.getContext("2d"), q = rng(31), i, small = w < 700;
      g.scale(dpr, dpr);
      if (when.time === "night") {
        for (i = 0; i < w * h / 5200; i++) {
          g.globalAlpha = 0.25 + q() * 0.6; g.fillStyle = "#ffffff";
          var z = q() < 0.12 ? 2.2 : 1.3; g.fillRect(q() * w, q() * h * 0.86, z, z);
        }
        // 月：いまの本当の満ち欠けを、点で描く
        var R = small ? 24 : 38, mx = w - (small ? 52 : 110), my = small ? 130 : 142, k = small ? 4 : 5, lit = Math.cos(when.moon * TAU);
        for (var y = -R; y <= R; y += k) for (var x = -R; x <= R; x += k) {
          if (x * x + y * y > R * R) continue;
          var edge = Math.sqrt(R * R - y * y) * lit, on = when.moon < 0.5 ? x > edge : x < -edge;
          g.globalAlpha = on ? 0.95 : 0.13; g.fillStyle = "#f6efd8";
          g.beginPath(); g.arc(mx + x, my + y, k * 0.42, 0, TAU); g.fill();
        }
      } else if (when.event === "newyear") halftone(g, w * 0.5, h * 0.52, Math.min(h * 0.44, w * 0.4), "#e0341c");
      else if (when.time === "dusk") halftone(g, w * 0.74, h * 0.82, Math.min(h * 0.42, w * 0.3), "rgba(255,150,70,0.55)");
      else if (when.time === "dawn") halftone(g, w * 0.24, h * 0.94, Math.min(h * 0.4, w * 0.3), "rgba(255,190,150,0.8)");
      g.globalAlpha = 1;
    }
    // その列で、上から降ってきた物が乗る面
    function land(b, x, y) {
      var c = cols[x / step | 0];
      if (!c) return null;
      for (var i = 0; i < c.length; i++) { var t = c[i].y - c[i].n; if (b.y <= t + 2 && y >= t) return c[i]; }
      return null;
    }
    function drop(x, y, vx, vy) {
      var b = { x: x, y: y, vx: vx || 0, vy: vy || 0, f: r() * TAU, z: r(), thru: r() < 0.3, a: 1, c: 0 };
      if (kind === "leaf") b.c = LEAF[r() * 4 | 0];
      if (kind === "petal") b.c = PETAL[r() * 3 | 0];
      bits.push(b);
    }
    function firework(w, h) {
      var cx = w * (0.12 + r() * 0.76), cy = h * (0.12 + r() * 0.42), n = 54, c = FIRE[r() * 5 | 0], v = 1.6 + r() * 1.5;
      for (var i = 0; i < n; i++) { var a = i / n * TAU, u = v * (i % 3 ? 1 : 0.55); bits.push({ x: cx, y: cy, vx: Math.cos(a) * u, vy: Math.sin(a) * u, a: 1, c: c, z: 0.5 }); }
    }
    function leafShape(g, b, x, y) {
      var z = (kind === "leaf" ? 4.2 : 3) + b.z * 2.4;
      g.save(); g.translate(x, y); g.rotate(b.f); g.fillStyle = b.c;
      g.beginPath(); g.ellipse(0, 0, z, z * (0.35 + 0.3 * Math.abs(Math.cos(b.f * 1.7))), 0, 0, TAU); g.fill(); g.restore();
    }
    return {
      fps: 60,
      resize: function (w, h, dpr) {
        var c = document.createElement("canvas"), g, x, y;
        W = w; H = h;
        c.width = Math.ceil(w); c.height = Math.ceil(h);
        g = c.getContext("2d", { willReadFrequently: true });
        g.font = '800 100px "Seed", sans-serif';
        var box = g.measureText("johukku");
        var size = Math.min(100 * (w - (w < 700 ? 32 : 64)) / (box.actualBoundingBoxLeft + box.actualBoundingBoxRight), h * 0.72);
        g.font = "800 " + size + 'px "Seed", sans-serif';
        g.textBaseline = "middle";
        var m = g.measureText("johukku");
        // 字の実際の上下で中央にそろえる
        g.fillText("johukku", (w + m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, h * 0.47 + (w < 700 ? 40 : 34) + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
        var px = g.getImageData(0, 0, c.width, c.height).data;
        step = Math.max(3.4, Math.min(7.5, size / 46));
        ink = dot(gold ? "#d9a520" : css("--ink", "#0d0f12"), Math.ceil(step * dpr)); hot = dot(css("--mark", "#f03a12"), Math.ceil(step * dpr));
        paintSky(w, h, dpr); base = null;
        var on = function (x, y) { return y >= 0 && px[((y | 0) * c.width + (x | 0)) * 4 + 3] > 120; };
        r = rng(7); pts = []; cols = []; bits = []; lamps = []; born = 0;
        for (y = step / 2; y < h; y += step) for (x = step / 2; x < w; x += step) if (on(x, y)) {
          var top = !on(x, y - step), i = x / step | 0;
          pts.push({ hx: x, hy: y, x: still ? x : x + (r() - 0.5) * w * 0.7, y: still ? y : y + (r() - 0.5) * h * 1.6, vx: 0, vy: 0 });
          if (top) (cols[i] = cols[i] || []).push({ x: x, y: y - step / 2, n: 0 });
          if (when.event === "xmas" && r() < (w < 700 ? 0.03 : 0.05)) lamps.push(pts.length - 1);
        }
        for (x = 0; x * step < w; x++) (cols[x] = cols[x] || []).push({ x: (x + 0.5) * step, y: h, n: 0 });      // いちばん下の地面
        // 雪は、開いたときにもう少し積もっている
        if (kind === "snow") cols.forEach(function (c, i) { c.forEach(function (s) { s.n = 2.2 + 1.5 * Math.sin(i * 0.33) + r() * 1.2; }); });
        spawn = still ? 0 : kind === "fire" ? 9 : kind === "bubble" ? 46 : Math.round(Math.min(330, w / (kind === "snow" ? 4 : 13)));
      },
      draw: function (g, w, h, t, p) {
        var reach = Math.max(70, w * 0.085), moving = false, i, k, b;
        // 点が落ち着いていて、手も動いていなければ、前に描いた 1 枚を使い回す（点は数千個ある）
        var calm = base && p.on === seen.on && p.x === seen.x && p.y === seen.y;
        g.clearRect(0, 0, w, h);
        g.drawImage(calm ? base : sky, 0, 0, w, h);
        for (i = calm ? pts.length : 0; i < pts.length; i++) {
          var q = pts[i];
          if (!still) {
            if (p.on) {
              var dx = q.x - p.x, dy = q.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
              if (d < reach) { var f = (1 - d / reach) * 3.4; q.vx += dx / d * f; q.vy += dy / d * f; }
            }
            q.vx = (q.vx + (q.hx - q.x) * 0.026) * 0.84;
            q.vy = (q.vy + (q.hy - q.y) * 0.026) * 0.84;
            q.x += q.vx; q.y += q.vy;
          }
          if (Math.abs(q.vx) + Math.abs(q.vy) > 0.02) moving = true;
          plot(g, q);
        }
        seen.on = p.on; seen.x = p.x; seen.y = p.y;
        if (!calm) {
          base = null;
          if (!moving) { base = document.createElement("canvas"); base.width = canvas.width; base.height = canvas.height;
            var bg = base.getContext("2d");
            bg.drawImage(sky, 0, 0, base.width, base.height); bg.scale(base.width / w, base.height / h);
            pts.forEach(function (o) { if (!p.on) { o.x = o.hx; o.y = o.hy; o.vx = o.vy = 0; } plot(bg, o); });
          }
        }
        var busy = moving;                       // 点が動いている間だけ 1 秒 60 回。あとは 30 回にして、1 回で 2 歩進める
        for (i = 0; i < lamps.length; i++) {
          q = pts[lamps[i]];
          var lit = still || Math.sin(t * 2.2 + i * 1.7) > -0.35;
          g.fillStyle = ["#ff4433", "#ffc93c", "#3ddc84", "#4db5ff"][i % 4];
          if (lit) { g.globalAlpha = 0.28; g.beginPath(); g.arc(q.x, q.y, step * 1.5, 0, TAU); g.fill(); }
          g.globalAlpha = lit ? 1 : 0.35; g.beginPath(); g.arc(q.x, q.y, step * 0.62, 0, TAU); g.fill();
        }
        g.globalAlpha = 1;

        // 降らせる
        if (spawn > 0 && t > born) {
          moving = true;
          if (kind === "fire") { firework(w, h); spawn--; born = t + 0.9 + r() * 0.8; }
          else {
            var y0 = kind === "bubble" ? h + 8 : -8;
            for (k = Math.max(1, w / 900 | 0) * (busy ? 1 : 2); k-- && spawn > 0; spawn--) drop(r() * w, y0);
            born = t + (kind === "snow" ? 0.03 : 0.14) * (busy ? 1 : 2);
          }
        } else if (spawn > 0) moving = true;
        // 触ると、積もった物が落ちる
        if (p.on && !still && kind && kind !== "fire" && kind !== "bubble") {
          for (i = Math.max(0, (p.x - reach) / step | 0); i < Math.min(cols.length, (p.x + reach) / step); i++) (cols[i] || []).forEach(function (s) {
            if (s.n > 0.4 && s.y < h && Math.abs(s.y - p.y) < reach * 0.8 && bits.length < 420) { s.n = Math.max(0, s.n - 1.1); if (s.items) s.items.pop(); drop(s.x, s.y - 3, (s.x - p.x) * 0.012, -0.8 - r()); }
          });
        }
        for (var pass = busy ? 1 : 0; pass < 2; pass++) for (i = bits.length; i--;) {
          b = bits[i]; moving = true;
          if (kind === "fire") {
            b.vx *= 0.972; b.vy = b.vy * 0.972 + 0.018; b.x += b.vx; b.y += b.vy; b.a -= 0.0105;
            if (b.a <= 0) { bits.splice(i, 1); continue; }
            if (!pass) continue;
            g.globalAlpha = Math.min(1, b.a * 1.4); g.fillStyle = b.c; g.fillRect(b.x - 1.5, b.y - 1.5, 3, 3);
            continue;
          }
          if (kind === "bubble") {
            b.y -= 0.7 + b.z * 0.9; b.x += Math.sin(t * 1.4 + b.f) * 0.5;
            if (b.y < h * (0.05 + b.z * 0.6)) { bits.splice(i, 1); continue; }
            if (!pass) continue;
            g.globalAlpha = 0.8; g.strokeStyle = "#ffffff"; g.lineWidth = 1.5; g.beginPath(); g.arc(b.x, b.y, 4 + b.z * 11, 0, TAU); g.stroke();
            continue;
          }
          var fall = kind === "snow" ? 0.9 + b.z * 1.3 : 0.7 + b.z * 0.7;
          b.vx *= 0.97; b.vy += (fall - b.vy) * 0.06;
          var ny = b.y + b.vy, nx = b.x + b.vx + Math.sin(t * 1.3 + b.f) * (kind === "snow" ? 0.35 : 0.9);
          var s = b.vy > 0 && land(b, nx, ny);
          if (s && (!b.thru || s.y >= h)) {
            // となりの低いほうへ転がして、なめらかに積もらせる
            var ci = nx / step | 0;
            [ci - 1, ci + 1].forEach(function (j) { (cols[j] || []).forEach(function (o) { if (Math.abs(o.y - s.y) < step * 1.5 && o.n < s.n - 0.6) s = o; }); });
            if (kind === "snow") s.n = Math.min(s.n + 1.5, s.y >= h ? 26 : 15);
            else { s.items = s.items || []; if (s.items.length < 2) { s.items.push({ x: nx, y: s.y - 2 - s.items.length * 2, f: b.f, z: b.z, c: b.c }); s.n = s.items.length * 1.5; } }
            bits.splice(i, 1); continue;
          }
          b.x = nx; b.y = ny;
          if (b.y > h + 10) { bits.splice(i, 1); continue; }
          b.f += kind === "snow" ? 0 : 0.03;
          if (!pass) continue;
          if (kind === "snow") { g.fillStyle = "#ffffff"; g.beginPath(); g.arc(b.x, b.y, 1.2 + b.z * 1.6, 0, TAU); g.fill(); }
          else leafShape(g, b, b.x, b.y);
        }
        g.globalAlpha = 1;
        // 積もった物
        if (kind === "snow") {
          g.fillStyle = "#ffffff";
          for (i = 0; i < cols.length; i++) for (k = 0; k < cols[i].length; k++) { s = cols[i][k]; if (s.n > 0.2) g.fillRect(s.x - step / 2 - 0.3, s.y - s.n, step + 0.6, s.n + 1.2); }
        } else for (i = 0; i < cols.length; i++) for (k = 0; k < cols[i].length; k++) if (cols[i][k].items) cols[i][k].items.forEach(function (o) { leafShape(g, o, o.x, o.y); });
        if (busy) return true;
        if (moving) return 26;
        return lamps.length ? 1000 : false;      // 灯りだけのときは 1 秒に 1 枚。何も無ければ、次に触られるまで描かない
      }
    };
  }

  /* ---- 身銭：値動き。1 秒に 6 回だけ進む ---- */
  function market() {
    var bars = [], price = 0, r = rng(77), acc = 0, trend = 0, hold = 0, ticks = 0;
    function tick() {
      var b = bars[bars.length - 1];
      if (!b || b.k >= 6) { b = { o: price, c: price, h: price, l: price, k: 0 }; bars.push(b); if (bars.length > 260) bars.shift(); }
      if (hold-- <= 0) { trend = (r() - 0.5) * 0.9; hold = 10 + r() * 40; if (r() < 0.12) trend *= 4; }
      price += trend * 0.5 + (r() - 0.5) * 2.4 - price * 0.004;
      b.c = price; b.h = Math.max(b.h, price); b.l = Math.min(b.l, price); b.k++; ticks++;
    }
    for (var i = 0; i < 1300; i++) tick();
    return {
      fps: 8,
      resize: function () {},
      draw: function (g, w, h, t) {
        if (!still && t - acc > 0.16) { acc = t; tick(); }
        var bw = w < 700 ? 7 : 11, n = Math.min(bars.length, Math.ceil(w * 0.93 / bw)), list = bars.slice(-n), hi = -1e9, lo = 1e9, i, b;
        for (i = 0; i < n; i++) { hi = Math.max(hi, list[i].h); lo = Math.min(lo, list[i].l); }
        var top = h * 0.12, H = h * 0.66, Y = function (v) { return top + (hi - v) / (hi - lo || 1) * H; };
        g.fillStyle = "#060807"; g.fillRect(0, 0, w, h);
        g.strokeStyle = "#14201d"; g.lineWidth = 1; g.beginPath();
        for (i = 1; i < 8; i++) { g.moveTo(0, h * i / 8 + 0.5); g.lineTo(w, h * i / 8 + 0.5); }
        for (i = w % 96; i < w; i += 96) { g.moveTo(i + 0.5, 0); g.lineTo(i + 0.5, h); }
        g.stroke();
        for (i = 0; i < n; i++) {
          b = list[i]; var x = w * 0.93 - (n - i) * bw, up = b.c >= b.o;
          g.fillStyle = up ? "#e0654e" : "#4f92e0";
          g.fillRect(x + bw / 2 - 0.5, Y(b.h), 1, Math.max(1, Y(b.l) - Y(b.h)));
          g.fillRect(x + 1, Math.min(Y(b.o), Y(b.c)), bw - 2, Math.max(1.5, Math.abs(Y(b.o) - Y(b.c))));
        }
        var y = Y(price);
        g.strokeStyle = "#9fe3b9"; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); g.setLineDash([]);
        g.fillStyle = "#9fe3b9"; g.font = '16px "Dot", monospace'; g.textAlign = "right"; g.textBaseline = "bottom";
        g.fillText((152.4 + price * 0.012).toFixed(3), w - 8, y - 4);
      }
    };
  }

  /* ---- 〇五〇〇：夜の等高線。探照灯が当たった所だけ見える ---- */
  function searchlight() {
    var dim, lit, posts, ang = -Math.PI / 2;
    function height(w, h) {
      var r = rng(500), hills = [], i;
      for (i = 0; i < 15; i++) hills.push([r() * w, r() * h, (0.12 + r() * 0.22) * Math.max(w, h * 1.3), 0.35 + r() * 0.8]);
      return function (x, y) {
        var v = 0;
        for (var k = 0; k < hills.length; k++) {
          var a = hills[k], dx = (x - a[0]) / a[2], dy = (y - a[1]) / a[2];
          v += a[3] * Math.exp(-(dx * dx + dy * dy));
        }
        return v + 0.03 * Math.sin(x * 0.03 + y * 0.017) + 0.03 * Math.sin(y * 0.041 - x * 0.012);
      };
    }
    function contours(w, h) {
      var cell = 7, nx = Math.ceil(w / cell) + 1, ny = Math.ceil(h / cell) + 1, f = height(w, h);
      var v = new Float32Array(nx * ny), thin = new Path2D(), thick = new Path2D(), x, y;
      for (y = 0; y < ny; y++) for (x = 0; x < nx; x++) v[y * nx + x] = f(x * cell, y * cell) / 0.075;
      for (y = 0; y < ny - 1; y++) for (x = 0; x < nx - 1; x++) {
        var a = v[y * nx + x], b = v[y * nx + x + 1], c = v[(y + 1) * nx + x + 1], d = v[(y + 1) * nx + x];
        var lo = Math.ceil(Math.min(a, b, c, d)), hi = Math.floor(Math.max(a, b, c, d));
        for (var L = lo; L <= hi; L++) {
          var s = [];
          if ((a < L) !== (b < L)) s.push([x + (L - a) / (b - a), y]);
          if ((b < L) !== (c < L)) s.push([x + 1, y + (L - b) / (c - b)]);
          if ((d < L) !== (c < L)) s.push([x + (L - d) / (c - d), y + 1]);
          if ((a < L) !== (d < L)) s.push([x, y + (L - a) / (d - a)]);
          var path = L % 5 === 0 ? thick : thin;
          for (var k = 0; k + 1 < s.length; k += 2) {
            path.moveTo(s[k][0] * cell, s[k][1] * cell);
            path.lineTo(s[k + 1][0] * cell, s[k + 1][1] * cell);
          }
        }
      }
      return { thin: thin, thick: thick };
    }
    function sheet(w, h, dpr, lines, thinColor, thickColor) {
      var c = document.createElement("canvas"), g = c.getContext("2d");
      c.width = w * dpr; c.height = h * dpr;
      g.scale(dpr, dpr);
      g.lineWidth = 1; g.strokeStyle = thinColor; g.stroke(lines.thin);
      g.lineWidth = 1.8; g.strokeStyle = thickColor; g.stroke(lines.thick);
      return c;
    }
    return {
      resize: function (w, h, dpr) {
        var lines = contours(w, h);
        dim = sheet(w, h, dpr, lines, "#18211b", "#222d25");
        lit = sheet(w, h, dpr, lines, "#a8935a", "#ffdf9a");
        posts = [[0.5, 0.95], [0.2, 0.68], [0.8, 0.68], [0.36, 0.4], [0.66, 0.36]];
      },
      draw: function (g, w, h, t, p) {
        var ox = w * 0.5, oy = h * 1.02, len = Math.hypot(w, h), half = 0.17;
        var want = p.on ? Math.atan2(p.y - oy, p.x - ox) : -Math.PI / 2 + Math.sin(t * 0.33) * 0.95;
        ang += (want - ang) * (still ? 1 : 0.07);
        if (still) ang = -Math.PI / 2 + 0.45;
        g.fillStyle = "#0a0e0c"; g.fillRect(0, 0, w, h);
        g.drawImage(dim, 0, 0, w, h);
        for (var i = 0; i < posts.length; i++) {
          var px = posts[i][0] * w, py = posts[i][1] * h, gl = g.createRadialGradient(px, py, 0, px, py, 46);
          gl.addColorStop(0, "rgba(255,170,80,0.42)"); gl.addColorStop(1, "rgba(255,170,80,0)");
          g.fillStyle = gl; g.fillRect(px - 46, py - 46, 92, 92);
          g.fillStyle = "#ffd9a0"; g.fillRect(px - 2, py - 2, 4, 4);
        }
        g.save();
        g.beginPath();
        g.moveTo(ox, oy);
        g.arc(ox, oy, len, ang - half, ang + half);
        g.closePath();
        g.clip();
        var b = g.createRadialGradient(ox, oy, 0, ox, oy, len * 0.95);
        b.addColorStop(0, "rgba(255,222,150,0.5)"); b.addColorStop(0.35, "rgba(255,222,150,0.2)"); b.addColorStop(1, "rgba(255,222,150,0.03)");
        g.fillStyle = b; g.fillRect(0, 0, w, h);
        g.drawImage(lit, 0, 0, w, h);
        g.restore();
        return { ox: ox, oy: oy, ang: ang, half: half };
      }
    };
  }

  /* ---- フラクトライト：大きな光と、かすかな光。大きいほうが分けると自分は少し縮み、相手が明るくなる ---- */
  function light() {
    var big = [], small = [], gift = [], dots = [];
    function sprite(color) {
      var c = document.createElement("canvas"), g, gr;
      c.width = c.height = 32;
      g = c.getContext("2d");
      gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(0.18, "rgba(" + color + ",0.9)");
      gr.addColorStop(0.5, "rgba(" + color + ",0.16)");
      gr.addColorStop(1, "rgba(" + color + ",0)");
      g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
      return c;
    }
    function cloud(n, r) {
      var out = [];
      for (var i = 0; i < n; i++) {
        var z = r() * 2 - 1, a = r() * TAU, shell = r();
        out.push({ a: a, y: z, s: Math.sqrt(1 - z * z), d: shell < 0.6 ? 0.82 + r() * 0.22 : Math.pow(r(), 0.7) * 0.85, v: 0.1 + r() * 0.16, f: r() * TAU, k: 0.6 + r() * 1.5, c: 0 });
      }
      return out;
    }
    dots = [sprite("138,107,240"), sprite("255,140,74"), sprite("70,214,190")];
    function paint(g, list, cx, cy, R, t, alpha, size) {
      for (var i = 0; i < list.length; i++) {
        var q = list[i], a = q.a + t * q.v;
        var wob = 1 + 0.07 * Math.sin(t * 0.9 * q.k + q.f + q.y * 4);
        var x = Math.cos(a) * q.s * q.d * wob, z = Math.sin(a) * q.s * q.d * wob, y = q.y * q.d * wob;
        var yy = y * 0.93 - z * 0.36, zz = z * 0.93 + y * 0.36;         // 少し傾けて見る
        var depth = (zz + 1.3) / 2.3, tw = 0.62 + 0.38 * Math.sin(t * 1.7 * q.k + q.f);
        var mix = Math.sin(a * 1.0 + y * 2.6 + t * 0.12);
        var img = mix > 0.35 ? dots[1] : mix < -0.55 ? dots[2] : dots[0];
        var s = size * (0.45 + depth * 0.95);
        g.globalAlpha = Math.min(1, alpha * depth * tw);
        g.drawImage(img, cx + x * R - s, cy + yy * R - s, s * 2, s * 2);
      }
    }
    function halo(g, x, y, r, color, a) {
      var gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, "rgba(" + color + "," + a + ")");
      gr.addColorStop(1, "rgba(" + color + ",0)");
      g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return {
      sharp: 1.25,          // ぼやけた光なので、細かく描かなくてよい
      resize: function (w) {
        var r = rng(21), k = w < 700 ? 0.55 : 1;
        big = cloud(Math.round(900 * k), r);
        small = cloud(Math.round(200 * k), r);
        gift = [];
        for (var i = 0; i < 70 * k; i++) gift.push({ p: r(), v: 0.07 + r() * 0.08, o: (r() - 0.5) * 2, f: r() * TAU });
      },
      draw: function (g, w, h, t, p) {
        if (still) t = 9;
        var narrow = w < 700;
        var R = narrow ? Math.min(w * 0.33, h * 0.24) : Math.min(h * 0.36, w * 0.22);
        var ax = narrow ? w * 0.42 : w * 0.67, ay = narrow ? h * 0.3 : h * 0.46;
        var bx = narrow ? w * 0.86 : w * 0.915, by = narrow ? h * 0.47 : h * 0.72;
        if (p.on && !still) { ax += (p.x - w / 2) * 0.02; ay += (p.y - h / 2) * 0.02; bx += (p.x - w / 2) * 0.045; by += (p.y - h / 2) * 0.045; }
        var give = Math.max(p.gift || 0, 0.5 + 0.5 * Math.sin(t * 0.42));                       // 0 = 分けない、1 = 分ける
        g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
        g.fillStyle = "#0e0b26"; g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = "lighter";
        halo(g, ax, ay, R * 1.75, "96,70,200", 0.42);
        halo(g, ax, ay, R * 0.75, "255,190,140", 0.34 - give * 0.12);
        halo(g, bx, by, R * 0.8, "110,90,220", 0.12 + give * 0.3);
        paint(g, big, ax, ay, R * (1.04 - give * 0.09), t, 1.25, narrow ? 3.6 : 5);
        paint(g, small, bx, by, R * (0.25 + give * 0.06), t * 1.2, 0.35 + give * 0.85, narrow ? 2.8 : 3.8);
        for (var i = 0; i < gift.length; i++) {
          var q = gift[i], u = (q.p + t * q.v) % 1, e = u * u * (3 - 2 * u);
          var x = ax + (bx - ax) * e, y = ay + (by - ay) * e - Math.sin(u * Math.PI) * R * (0.22 + q.o * 0.16);
          var s = narrow ? 3 : 4;
          g.globalAlpha = Math.sin(u * Math.PI) * give * 0.9;
          g.drawImage(dots[1], x - s, y + Math.sin(t + q.f) * 3 - s, s * 2, s * 2);
        }
        g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
        return { x: bx, y: by, r: R * 0.34 };
      }
    };
  }

  var scenes = { wordmark: wordmark, market: market, searchlight: searchlight, light: light };

  function start(canvas) {
    var make = scenes[canvas.dataset.scene], g = canvas.getContext("2d");
    if (!make || !g) return;
    var scene = make(canvas), w = 0, h = 0, dpr = 1, seen = false, raf = 0, timer = 0, clock = 0, last = 0;
    var p = { on: false, x: 0, y: 0 }, host = canvas.parentElement, gap = 1000 / (scene.fps || 30);
    var door = canvas.closest(".door"), hover = false, lazy = false;

    function frame(now) {
      raf = 0;
      clock += Math.min(1, (now - last) / 1000 || 0);
      last = now;
      var more = scene.draw(g, w, h, clock, p);       // false = もう動かない。数 = 次の 1 枚までの間（ミリ秒）
      lazy = typeof more === "number";
      if (canvas.extra) canvas.extra(g, w, h, clock, more, p);       // 隠し要素（secret.js）が、上に描き足す
      if (more !== false && seen && !still && (!door || hover)) timer = setTimeout(next, lazy ? more : gap - 7);
    }
    function next() { timer = 0; raf = requestAnimationFrame(frame); }
    function hurry() { clearTimeout(timer); timer = 0; wake(); }
    function wake() { if (!raf && !timer && w) { last = performance.now(); next(); } }
    function resize() {
      var nw = canvas.clientWidth, nh = canvas.clientHeight;
      if (!nw || !nh || (nw === w && nh === h)) return;
      w = nw; h = nh;
      dpr = Math.min(scene.sharp || 2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      scene.resize(w, h, dpr);
      wake();
    }
    function move(e) {
      var b = canvas.getBoundingClientRect();
      p.x = e.clientX - b.left; p.y = e.clientY - b.top; p.on = true;
      if (seen && !still) { if (lazy) hurry(); else wake(); }
    }
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerdown", move);
    ["pointerleave", "pointercancel"].forEach(function (n) { host.addEventListener(n, function () { p.on = false; }); });
    host.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") p.on = false; });

    if (door) {
      door.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse" && !still) { hover = true; wake(); } });
      door.addEventListener("pointerleave", function () { hover = false; });
    }

    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(function (es) {
      seen = es[es.length - 1].isIntersecting;
      if (seen) wake();
    }).observe(canvas);
    resize();
    host.classList.add("ready");
  }

  function startAll(name) {
    document.querySelectorAll("canvas[data-scene]").forEach(function (c) {
      if ((c.dataset.scene === "wordmark") === name) start(c);
    });
  }
  startAll(false);
  // いまの時刻と季節のひとこと（when.js）と、アドレスバーの色
  var now = document.querySelector("[data-when]"), when = window.JKWhen;
  if (now && when) {
    var two = function (n) { return String(n).padStart(2, "0"); };
    now.textContent = (when.date.getMonth() + 1) + "月" + when.date.getDate() + "日 " + when.date.getHours() + ":" + two(when.date.getMinutes()) + "　" + (now.dataset.when === "map" ? { winter: "冬", spring: "春", summer: "夏", autumn: "秋" }[when.season] + "の" + { dawn: "夜明け", day: "昼", dusk: "夕方", night: "夜" }[when.time] : when.line);
    var bar = document.querySelector('meta[name="theme-color"]');
    if (bar) bar.content = getComputedStyle(document.body).getPropertyValue("--bg").trim() || bar.content;
  }
  // 題字は、フォントが届いてから点に変える（届かなくても 3 秒で始める）
  if (document.querySelector('canvas[data-scene="wordmark"]')) {
    Promise.race([
      document.fonts.load('800 100px "Seed"', "johukku"),
      new Promise(function (ok) { setTimeout(ok, 3000); })
    ]).then(function () { startAll(true); }, function () { startAll(true); });
  }
})();
