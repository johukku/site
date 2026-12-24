/* 動く背景。<canvas data-scene="wordmark | searchlight | light"> に描く。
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

  /* ---- 題字：点でできた johukku。指やマウスが近づくと散り、離れると戻る ---- */
  function wordmark() {
    var pts = [], step = 6, black, red;
    function dot(color, size) {
      var c = document.createElement("canvas"), g = c.getContext("2d");
      c.width = c.height = size;
      g.fillStyle = color; g.beginPath(); g.arc(size / 2, size / 2, size / 2 - 0.5, 0, TAU); g.fill();
      return c;
    }
    return {
      fps: 60,
      resize: function (w, h, dpr) {
        var c = document.createElement("canvas"), g;
        c.width = Math.ceil(w); c.height = Math.ceil(h);
        g = c.getContext("2d", { willReadFrequently: true });
        g.font = '800 100px "LINE Seed JP", sans-serif';
        var ink = g.measureText("johukku");
        var size = Math.min(100 * (w - (w < 700 ? 32 : 64)) / (ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight), h * 0.72);
        g.font = "800 " + size + 'px "LINE Seed JP", sans-serif';
        g.textBaseline = "middle";
        var m = g.measureText("johukku");
        // 字の実際の上下で中央にそろえる
        g.fillText("johukku", (w + m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, h * 0.47 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
        var px = g.getImageData(0, 0, c.width, c.height).data, r = rng(7);
        step = Math.max(3.4, Math.min(7.5, size / 46));
        black = dot("#0d0f12", Math.ceil(step * dpr)); red = dot("#f03a12", Math.ceil(step * dpr));
        pts = [];
        for (var y = step / 2; y < h; y += step) {
          for (var x = step / 2; x < w; x += step) {
            if (px[((y | 0) * c.width + (x | 0)) * 4 + 3] > 120) {
              pts.push({ hx: x, hy: y, x: still ? x : x + (r() - 0.5) * w * 0.7, y: still ? y : y + (r() - 0.5) * h * 1.6, vx: 0, vy: 0 });
            }
          }
        }
      },
      draw: function (g, w, h, t, p) {
        g.clearRect(0, 0, w, h);
        var reach = Math.max(70, w * 0.085), moving = false;
        for (var i = 0; i < pts.length; i++) {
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
          var off = Math.abs(q.x - q.hx) + Math.abs(q.y - q.hy);
          if (Math.abs(q.vx) + Math.abs(q.vy) > 0.02) moving = true;
          var r = step * (0.4 + 0.08 * Math.sin(q.hx * 0.011 + q.hy * 0.006));
          g.drawImage(off > step * 1.6 ? red : black, q.x - r, q.y - r, r * 2, r * 2);
        }
        return moving;      // false なら、次に触られるまで描くのをやめる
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
        var give = 0.5 + 0.5 * Math.sin(t * 0.42);                       // 0 = 分けない、1 = 分ける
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
      }
    };
  }

  var scenes = { wordmark: wordmark, searchlight: searchlight, light: light };

  function start(canvas) {
    var make = scenes[canvas.dataset.scene], g = canvas.getContext("2d");
    if (!make || !g) return;
    var scene = make(), w = 0, h = 0, dpr = 1, seen = false, raf = 0, timer = 0, clock = 0, last = 0;
    var p = { on: false, x: 0, y: 0 }, host = canvas.parentElement, gap = 1000 / (scene.fps || 30);
    var door = canvas.closest(".door"), hover = false;

    function frame(now) {
      raf = 0;
      clock += Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      var more = scene.draw(g, w, h, clock, p) !== false;
      if (more && seen && !still && (!door || hover)) timer = setTimeout(next, gap - 7);
    }
    function next() { timer = 0; raf = requestAnimationFrame(frame); }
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
      if (seen && !still) wake();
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
  // 題字は、フォントが届いてから点に変える（届かなくても 3 秒で始める）
  if (document.querySelector('canvas[data-scene="wordmark"]')) {
    Promise.race([
      document.fonts.load('800 100px "LINE Seed JP"', "johukku"),
      new Promise(function (ok) { setTimeout(ok, 3000); })
    ]).then(function () { startAll(true); }, function () { startAll(true); });
  }
})();
