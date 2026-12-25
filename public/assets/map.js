/* 地図。小さなドット絵の町を歩いて、サイトの各ページへ入る。
   絵は 1 枚 720x336 の世界を、画面の広さに合わせて 2〜4 倍に広げて出す。
   歩いているあいだは 1 秒 30 回、止まっているときは 8 回だけ描く。画面の外にあるときは描かない。
   色は時刻と季節（when.js）で変わる。通信と保存はしない。 */
(function () {
  "use strict";
  var cv = document.getElementById("map"), tag = document.getElementById("map-tag");
  if (!cv) return;
  var g = cv.getContext("2d"), when = window.JKWhen, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var W = 720, H = 336, TAU = Math.PI * 2, vw = 0, vh = 0, zoom = 3;
  var night = when.time === "night", dark = night || when.time === "dusk", snow = when.season === "winter";

  function rng(s) { return function () { s = (s + 0x6d2b79f5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function layer(w, h, draw) { var c = document.createElement("canvas"); c.width = w; c.height = h; var k = c.getContext("2d"); draw(k, function (color, x, y, a, b) { k.fillStyle = color; k.fillRect(x, y, a, b); }); return c; }

  var C = {
    winter: { grass: ["#dfe7ee", "#d2dce6", "#eaf0f5"], leaf: ["#5f7f74", "#e8eff4", "#4b685f"], path: "#b9b3a8", edge: "#a7a196" },
    spring: { grass: ["#8fbf6a", "#84b460", "#9bc977"], leaf: ["#f3b6c8", "#fbd9e2", "#df93ab"], path: "#d8c69a", edge: "#c4b083" },
    summer: { grass: ["#5fa650", "#559a47", "#6bb25b"], leaf: ["#2f7a3d", "#479a51", "#22602e"], path: "#dcc892", edge: "#c7b27c" },
    autumn: { grass: ["#b7a457", "#aa974b", "#c3b166"], leaf: ["#d2622a", "#e89a3a", "#a8431f"], path: "#cdb789", edge: "#b8a274" }
  }[when.season];

  /* ---- 場所。x・y は入口の前の地面 ---- */
  var PLACES = [
    { id: "top", x: 318, y: 168, name: "広場", sub: "トップ", href: "/" },
    { id: "bbs", x: 336, y: 232, name: "駅", sub: "掲示板", href: "/bbs/" },
    { id: "0500", x: 548, y: 92, name: "山の観測所", sub: "〇五〇〇", href: "/games/0500/" },
    { id: "genjo", x: 118, y: 284, name: "アパート", sub: "原状回復", href: "/games/genjo/" },
    { id: "mizeni", x: 452, y: 282, name: "地下への階段", sub: "身銭", href: "/games/mizeni/" },
    { id: "novels", x: 206, y: 116, name: "白紙の家", sub: "小説", href: "/novels/" },
    { id: "lab", x: 424, y: 134, name: "光の研究所", sub: "フラクトライト", href: "/fluctlight/" },
    { id: "about", x: 262, y: 288, name: "図面の小屋", sub: "このサイト", href: "/about/" }
  ];
  function coast(y) { return 632 + 14 * Math.sin(y * 0.031) + 8 * Math.sin(y * 0.087 + 1) - Math.max(0, y - 220) * 0.42; }

  /* ---- 地面 ---- */
  var PATHS = [[318, 172, 318, 236], [318, 172, 206, 172], [206, 172, 206, 118], [318, 172, 424, 172], [424, 172, 424, 136], [424, 172, 520, 172], [520, 172, 520, 128], [520, 128, 548, 128], [548, 128, 548, 94], [118, 252, 586, 252], [118, 252, 118, 286], [262, 252, 262, 290], [452, 252, 452, 284], [206, 172, 60, 172]];
  var ground = layer(W, H, function (k, r) {
    var q = rng(5), x, y, i;
    r(C.grass[0], 0, 0, W, H);
    for (i = 0; i < 5200; i++) r(C.grass[1 + (q() * 2 | 0)], q() * W | 0, q() * H | 0, 1 + (q() * 3 | 0), 1);
    // 山：等高線
    for (i = 0; i < 6; i++) {
      var rx = 118 - i * 17, ry = 70 - i * 10;
      k.fillStyle = snow ? ["#cfdae5", "#d8e1ea", "#e2e9f0", "#eaf0f5", "#f2f6f9", "#fbfdff"][i] : ["#7f9a5a", "#8b9f5e", "#98a565", "#a5ab6f", "#b2b17b", "#bdb88a"][i];
      for (y = -ry; y < ry; y++) { var half = rx * Math.sqrt(1 - y * y / ry / ry) | 0; k.fillRect(552 - half, 62 + y, half * 2, 1); r(snow ? "#b4c3d2" : "#66804a", 552 - half, 62 + y, 2, 1); r(snow ? "#b4c3d2" : "#66804a", 550 + half, 62 + y, 2, 1); k.fillStyle = snow ? ["#cfdae5", "#d8e1ea", "#e2e9f0", "#eaf0f5", "#f2f6f9", "#fbfdff"][i] : ["#7f9a5a", "#8b9f5e", "#98a565", "#a5ab6f", "#b2b17b", "#bdb88a"][i]; }
    }
    PATHS.forEach(function (p) {
      var x0 = Math.min(p[0], p[2]) - 5, y0 = Math.min(p[1], p[3]) - 4, a = Math.abs(p[0] - p[2]) + 10, b = Math.abs(p[1] - p[3]) + 8;
      r(C.edge, x0 - 1, y0 - 1, a + 2, b + 2); r(C.path, x0, y0, a, b);
    });
    // 広場の石畳
    for (y = 0; y < 34; y += 6) for (x = 0; x < 60; x += 8) r((x / 8 + y / 6) % 2 ? "#a9adb5" : "#b9bdc4", 288 + x, 155 + y, 7, 5);
    for (i = 0; i < 260; i++) { x = q() * W | 0; y = q() * H | 0; r(snow ? "#ffffff" : ["#f7f2d0", "#f3c6d4", "#cfe0ff"][q() * 3 | 0], x, y, 1, 1); }
    // 海
    for (y = 0; y < H; y++) { x = coast(y) | 0; r(snow ? "#d9d5cb" : "#e2d3a2", x - 7, y, 9, 1); r("#3f86b8", x, y, W - x, 1); r("#7fb7d8", x, y, 2, 1); }
    for (i = 0; i < 240; i++) { y = q() * H | 0; x = coast(y) + 10 + q() * 90 | 0; r(q() < 0.5 ? "#4a92c4" : "#3778a8", x, y, 4 + (q() * 5 | 0), 1); }
    // 線路（海の上まで続く）
    for (x = 0; x < W; x += 6) r("#6b5340", x, 201, 3, 13);
    r("#8f9aa6", 0, 203, W, 2); r("#8f9aa6", 0, 210, W, 2);
    // 踏切の板
    r("#8a7355", 312, 200, 14, 15); r("#8a7355", 520, 200, 10, 15);
    PATHS.push([525, 172, 525, 252]);
    r(C.edge, 519, 168, 12, 32); r(C.path, 520, 168, 10, 32); r(C.edge, 519, 215, 12, 36); r(C.path, 520, 215, 10, 37);
  });

  /* ---- 建物。base は足元の y ---- */
  var solid = [], things = [], lamps = [];
  function put(img, x, base, box) { things.push({ img: img, x: x, y: base - img.height, base: base }); if (box) solid.push(box); }
  function cap(r, x, y, w) { if (snow) { r("#ffffff", x, y, w, 3); r("#dfe8f0", x, y + 3, w, 1); } }

  // 駅
  put(layer(92, 46, function (k, r) {
    r("#5b6168", 0, 14, 92, 32); r("#4a4f55", 0, 38, 92, 8); r("#2c3034", 0, 6, 92, 9); cap(r, 0, 4, 92);
    r("#101112", 18, 8, 56, 12); k.fillStyle = "#ff9d2e"; "101110110111011101001110".split("").forEach(function (b, i) { if (b === "1") k.fillRect(21 + i * 2, 11 + (i % 3), 1, 5 - (i % 2) * 2); });
    r("#1d2124", 38, 26, 16, 20); r("#cfe6f5", 39, 27, 6, 19); r("#cfe6f5", 47, 27, 6, 19); r("#e9d9a0", 6, 24, 10, 9); r("#e9d9a0", 20, 24, 10, 9); r("#e9d9a0", 62, 24, 10, 9); r("#e9d9a0", 76, 24, 10, 9);
  }), 290, 230, [290, 206, 92, 23]);
  lamps.push([336, 214, 40, "255,170,80"], [301, 212, 18, "255,220,140"], [371, 212, 18, "255,220,140"]);
  // 観測所
  put(layer(44, 50, function (k, r) {
    r("#6f7568", 6, 22, 32, 28); r("#575d51", 6, 42, 32, 8); r("#7d8475", 12, 8, 20, 16); r("#23281f", 14, 11, 16, 6); r("#ffdf9a", 16, 12, 3, 4); r("#ffdf9a", 25, 12, 3, 4); r("#4a4f45", 10, 5, 24, 4); cap(r, 10, 2, 24);
    r("#23281f", 18, 34, 8, 16); r("#8d9484", 20, 0, 4, 6);
  }), 526, 90, [532, 66, 32, 23]);
  // アパート（1 部屋だけ黄色い）
  put(layer(86, 84, function (k, r) {
    r("#b9b2a4", 0, 8, 86, 76); r("#a49d8e", 0, 78, 86, 6); r("#6e675a", 0, 4, 86, 5); cap(r, 0, 2, 86); r("#c9a233", 0, 66, 2, 8);
    for (var f = 0; f < 3; f++) {
      r("#8c8577", 0, 30 + f * 24, 86, 3);
      for (var i = 0; i < 4; i++) { r("#5d574c", 6 + i * 20, 14 + f * 24, 7, 15); r(f === 1 && i === 2 ? "#ffd94a" : dark ? "#2b3040" : "#8fa9b8", 15 + i * 20, 16 + f * 24, 8, 8); }
    }
  }), 74, 280, [74, 240, 86, 39]);
  lamps.push([134, 240, 26, "255,214,60"]);
  // 地下への階段
  put(layer(42, 34, function (k, r) {
    r("#3a3f42", 0, 6, 42, 28); r("#0a0c0c", 6, 12, 30, 22); for (var i = 0; i < 5; i++) r(["#4d5356", "#3c4144", "#2c3033", "#1c2022", "#101314"][i], 8 + i * 2, 30 - i * 4, 26 - i * 4, 4);
    r("#0e1413", 4, 0, 34, 9); r("#e0654e", 7, 3, 3, 4); r("#e0654e", 12, 2, 3, 5); r("#4f92e0", 17, 4, 3, 3); r("#e0654e", 22, 2, 3, 5); r("#4f92e0", 27, 3, 3, 4); r("#e9b45a", 32, 2, 3, 5); cap(r, 4, -2, 34);
  }), 431, 280, [431, 254, 42, 25]);
  lamps.push([452, 268, 24, "224,80,60"]);
  // 白紙の家
  put(layer(60, 50, function (k, r) {
    r("#fcfcf8", 4, 20, 52, 30); for (var i = 0; i < 13; i++) r("#8fc09f", 6 + i * 4, 22, 1, 26); r("#8fc09f", 4, 31, 52, 1); r("#8fc09f", 4, 41, 52, 1);
    for (i = 0; i < 16; i++) r(i % 2 ? "#3f6b52" : "#355c46", 0 + i * 1.6, 20 - i, 60 - i * 3.2, 1); cap(r, 24, 3, 12);
    r("#2f4b3b", 26, 34, 8, 16); r("#ffe9a8", 10, 33, 9, 8); r("#ffe9a8", 41, 33, 9, 8);
  }), 176, 114, [180, 88, 52, 25]);
  lamps.push([191, 102, 18, "255,226,150"], [221, 102, 18, "255,226,150"]);
  // 光の研究所（大きなドームと、小さなドーム）
  put(layer(92, 56, function (k, r) {
    var i, y;
    for (y = 0; y < 34; y++) { i = 30 * Math.sqrt(1 - Math.pow((34 - y) / 34, 2)) | 0; r(y % 6 === 5 ? "#6b60b8" : "#4a4196", 34 - i, 6 + y, i * 2, 1); }
    r("#352d73", 4, 40, 60, 16); for (y = 0; y < 14; y++) { i = 12 * Math.sqrt(1 - Math.pow((14 - y) / 14, 2)) | 0; r("#4a4196", 78 - i, 28 + y, i * 2, 1); } r("#352d73", 66, 42, 24, 14);
    cap(r, 22, 5, 24); cap(r, 73, 27, 10); r("#17123c", 30, 44, 8, 12); r("#ffcf9e", 28, 22, 12, 8); r("#ffe9d0", 31, 20, 6, 12); r("#a896ff", 76, 35, 4, 4);
  }), 390, 132, [394, 100, 86, 31]);
  lamps.push([424, 102, 46, "255,150,90"], [468, 113, 20, "150,130,255"]);
  // 図面の小屋
  put(layer(48, 42, function (k, r) {
    r("#0b4a9e", 2, 12, 44, 30); for (var i = 0; i < 6; i++) r("#3b72ba", 2, 16 + i * 5, 44, 1); for (i = 0; i < 9; i++) r("#3b72ba", 6 + i * 5, 12, 1, 30); r("#ffffff", 2, 12, 44, 1); r("#ffffff", 2, 12, 1, 30); r("#ffffff", 45, 12, 1, 30);
    r("#083a7e", 0, 6, 48, 6); cap(r, 0, 3, 48); r("#ffffff", 19, 25, 10, 17); r("#0b4a9e", 20, 26, 8, 16); r("#ffe14d", 34, 20, 7, 7);
  }), 238, 286, [240, 264, 44, 21]);
  lamps.push([275, 270, 16, "255,225,90"]);
  // 灯台（海の岬）
  put(layer(18, 60, function (k, r) { r("#8b8479", 0, 52, 18, 8); for (var i = 0; i < 40; i++) r(i % 16 < 8 ? "#f2efe8" : "#c8452a", 5 - (i / 20 | 0), 13 + i, 8 + (i / 20 | 0) * 2, 1); r("#2c3034", 4, 4, 10, 9); r("#ffe9a8", 6, 6, 6, 5); r("#c8452a", 5, 1, 8, 3); cap(r, 5, 0, 8); }), 618, 158);
  solid.push([616, 148, 22, 12]);
  // 広場の題字の碑
  put(layer(40, 22, function (k, r) {
    r("#8b9099", 0, 2, 40, 20); r("#6e737c", 0, 18, 40, 4); r("#0d0f12", 3, 5, 34, 11); cap(r, 0, 0, 40);
    k.fillStyle = "#f1f4fa"; [".#.....#.......#...#......", ".......#.......#...#......", ".#.###.###.#.#.#.#.#.#.#.#", ".#.#.#.#.#.#.#.##..##..#.#", ".#.###.#.#.###.#.#.#.#.###", "#........................."].forEach(function (row, y) { for (var x = 0; x < row.length; x++) if (row[x] === "#") k.fillRect(7 + x, 7 + y, 1, 1); });
  }), 298, 160, [298, 148, 40, 11]);

  // 木
  var tree = [0, 1, 2].map(function (n) {
    return layer(18, 26, function (k, r) {
      var q = rng(90 + n), y, x;
      r("#6a4b35", 8, 18, 3, 8);
      if (snow && n < 2) { for (y = 0; y < 20; y++) { x = 1 + ((y % 7) * 0.8 + y * 0.26) | 0; r(C.leaf[0], 9 - x, y, x * 2, 1); if (y % 7 < 2) r("#ffffff", 9 - x, y, x * 2, 1); } return; }
      for (y = -9; y <= 9; y++) for (x = -9; x <= 9; x++) if (x * x + y * y < 74 + q() * 14) r(q() < 0.18 ? C.leaf[1] : x + y > 5 ? C.leaf[2] : C.leaf[0], 9 + x, 10 + y, 1, 1);
    });
  });
  (function () {
    var q = rng(17), n = 0, i = 0;
    while (n < 74 && i++ < 3000) {
      var x = 8 + q() * 610, y = 24 + q() * 306, bad = x > coast(y) - 18 || (y > 188 && y < 226);
      if (y < 60 && x > 460 && x < 640) bad = true;
      PATHS.forEach(function (p) { if (x > Math.min(p[0], p[2]) - 15 && x < Math.max(p[0], p[2]) + 15 && y > Math.min(p[1], p[3]) - 9 && y < Math.max(p[1], p[3]) + 22) bad = true; });
      solid.forEach(function (s) { if (x > s[0] - 14 && x < s[0] + s[2] + 14 && y > s[1] - 40 && y < s[1] + s[3] + 24) bad = true; });
      if (x > 276 && x < 360 && y > 140 && y < 200) bad = true;
      if (bad) continue;
      put(tree[q() * 3 | 0], x - 9 | 0, y | 0, [x - 3 | 0, y - 4 | 0, 5, 4]); n++;
    }
  })();

  /* ---- 歩く人 ---- */
  var me = { x: 318, y: 188, dir: 0, step: 0, path: null }, key = {}, near = null, clock = 0, seen = true, timer = 0, last = 0, stuck = 0;
  try { var back = JSON.parse(sessionStorage.getItem("johukku.map") || "null"); if (back) { me.x = back[0]; me.y = back[1]; } } catch (e) { /* 覚えられなくても歩ける */ }
  var HAIR = "#2b2431", SKIN = "#f0c9a4", COAT = "#c8452a", PANTS = "#2f3547";
  function person(x, y, dir, fr) {
    var r = function (c, a, b, w, h) { g.fillStyle = c; g.fillRect(x - 5 + a, y - 15 + b, w, h); };
    g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x - 4, y - 1, 9, 2);
    r(PANTS, 3, 11, 2, fr === 1 ? 2 : 4); r(PANTS, 6, 11, 2, fr === 3 ? 2 : 4);
    r(COAT, 2, 6, 7, 6); r(COAT, 1, 7, 1, 4); r(COAT, 9, 7, 1, 4);
    r(HAIR, 2, 0, 7, 6);
    if (dir === 0) { r(SKIN, 3, 3, 5, 3); r("#1b1a20", 4, 3, 1, 1); r("#1b1a20", 6, 3, 1, 1); }
    if (dir === 1) { r(SKIN, 2, 3, 4, 3); r("#1b1a20", 3, 3, 1, 1); }
    if (dir === 2) { r(SKIN, 5, 3, 4, 3); r("#1b1a20", 7, 3, 1, 1); }
    r("#e9b45a", 2, 6, 7, 1);
  }
  function free(x, y) {
    if (x < 6 || y < 16 || y > H - 4 || x > coast(y) - 6) return false;
    // 壁の抜けている所（アパートの左の壁、下から 2 つめの階）
    if (x > 70 && x < 92 && y > 262 && y < 271) return true;
    for (var i = 0; i < solid.length; i++) { var s = solid[i]; if (x > s[0] - 3 && x < s[0] + s[2] + 3 && y > s[1] - 1 && y < s[1] + s[3] + 2) return false; }
    return true;
  }
  // 押した所までの道を、6 px のます目で探す
  var CELL = 6, GX = W / CELL | 0, GY = H / CELL | 0, open = null;
  function route(tx, ty) {
    var i, c, n, x, y;
    if (!open) { open = new Uint8Array(GX * GY); for (i = 0; i < open.length; i++) open[i] = free((i % GX + 0.5) * CELL, ((i / GX | 0) + 0.5) * CELL) ? 1 : 0; }
    var from = (me.y / CELL | 0) * GX + (me.x / CELL | 0), prev = new Int32Array(open.length).fill(-1), q = [from], best = from, bd = 1e9;
    prev[from] = from;
    for (i = 0; i < q.length; i++) {
      c = q[i]; x = c % GX; y = c / GX | 0;
      var d = Math.hypot((x + 0.5) * CELL - tx, (y + 0.5) * CELL - ty);
      if (d < bd) { bd = d; best = c; if (d < CELL * 0.75) break; }
      for (var k = 0; k < 8; k++) {
        var ax = [1, -1, 0, 0, 1, 1, -1, -1][k], ay = [0, 0, 1, -1, 1, -1, 1, -1][k];
        if (x + ax < 0 || y + ay < 0 || x + ax >= GX || y + ay >= GY) continue;
        n = c + ax + ay * GX;
        if (!open[n] || prev[n] >= 0 || (k > 3 && (!open[c + ax] || !open[c + ay * GX]))) continue;
        prev[n] = c; q.push(n);
      }
    }
    var path = bd < CELL * 0.75 && free(tx, ty) ? [[tx, ty]] : [];
    for (c = best; c !== from; c = prev[c]) path.unshift([(c % GX + 0.5) * CELL, ((c / GX | 0) + 0.5) * CELL]);
    if (open[from]) path.unshift([(from % GX + 0.5) * CELL, ((from / GX | 0) + 0.5) * CELL]);
    return path.length ? path : null;
  }
  function shadowAt(t) { return { x: 196 + Math.cos(t * 0.045) * 130, y: 62 + Math.sin(t * 0.045) * 26 }; }
  function go(href) { try { sessionStorage.setItem("johukku.map", JSON.stringify([Math.round(me.x), Math.round(me.y)])); } catch (e) { /* 覚えられなくても進む */ } location.href = href; }

  function step(dt) {
    var dx = (key.right ? 1 : 0) - (key.left ? 1 : 0), dy = (key.down ? 1 : 0) - (key.up ? 1 : 0), v = 62 * dt;
    if (dx || dy) me.path = null;
    else if (me.path) {
      while (me.path.length && Math.hypot(me.path[0][0] - me.x, me.path[0][1] - me.y) <= v) { me.x = me.path[0][0]; me.y = me.path[0][1]; me.path.shift(); }
      if (me.path.length) { dx = me.path[0][0] - me.x; dy = me.path[0][1] - me.y; } else me.path = null;
    }
    if (!dx && !dy) { me.step = 0; return false; }
    var d = Math.hypot(dx, dy), ox = me.x, oy = me.y; dx = dx / d * v; dy = dy / d * v;
    if (free(me.x + dx, me.y)) me.x += dx;
    if (free(me.x, me.y + dy)) me.y += dy;
    me.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
    me.step += dt * 8;
    stuck = Math.hypot(me.x - ox, me.y - oy) < v * 0.2 ? stuck + 1 : 0;
    if (stuck > 8) { me.path = null; stuck = 0; }
    if (me.x > 78 && me.x < 92 && me.y > 262 && me.y < 271) { me.x = 60; go("/b1/"); }
    return true;
  }

  var tint = { night: "#4a5596", dusk: "#d58a86", dawn: "#d9c3d8", day: null }[when.time], flakes = [], fr = rng(3);
  if (snow || when.season === "spring" || when.season === "autumn") for (var i = 0; i < 46; i++) flakes.push([fr() * 600, fr() * 400, fr()]);

  function draw() {
    var cx = Math.max(0, Math.min(W - vw, Math.round(me.x - vw / 2))), cy = Math.max(0, Math.min(H - vh, Math.round(me.y - 10 - vh / 2)));
    if (vw > W) cx = (W - vw) / 2 | 0; if (vh > H) cy = (H - vh) / 2 | 0;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    g.fillStyle = "#3f86b8"; g.fillRect(0, 0, vw, vh);
    g.translate(-cx, -cy);
    g.drawImage(ground, 0, 0);
    // 波
    g.fillStyle = "#a9d3ea"; for (var y = 4; y < H; y += 9) { var a = Math.sin(clock * 0.9 + y) * 3; g.fillRect(coast(y) + 3 + a | 0, y, 5, 1); }
    // 電車
    var tr = (clock % 34) * 150 - 420, drawn = false;
    function train() { for (var c = 0; c < 4; c++) { var x = (when.hour % 2 ? tr - c * 62 : W + 200 - tr + c * 62) | 0; if (x < -70 || x > W + 10) continue; g.fillStyle = "#2a2f36"; g.fillRect(x, 188, 60, 23); g.fillStyle = "#d9dde2"; g.fillRect(x, 186, 60, 5); g.fillStyle = "#e0654e"; g.fillRect(x, 203, 60, 2); g.fillStyle = "#ffe9a8"; for (var i = 0; i < 6; i++) g.fillRect(x + 4 + i * 9, 193, 6, 7); g.fillStyle = "#14171b"; g.fillRect(x + 5, 211, 12, 3); g.fillRect(x + 43, 211, 12, 3); } drawn = true; }
    things.forEach(function (t) { if (t.base <= me.y) { if (t.base > 212 && !drawn) train(); g.drawImage(t.img, t.x, t.y); } });
    if (!drawn && me.y > 212) train();
    person(Math.round(me.x), Math.round(me.y), me.dir, me.step ? (me.step | 0) % 4 : 0);
    things.forEach(function (t) { if (t.base > me.y) { if (t.base > 212 && !drawn) train(); g.drawImage(t.img, t.x, t.y); } });
    if (!drawn) train();
    // 何か大きなものの影
    var s = shadowAt(clock); g.fillStyle = "rgba(10,14,40,0.3)";
    for (y = -24; y < 24; y++) { var w = 54 * Math.sqrt(1 - y * y / 576) + (y % 5 === 0 ? 3 : 0) | 0; g.fillRect(s.x - w | 0, s.y + y | 0, w * 2, 1); }
    if (tint) { g.globalCompositeOperation = "multiply"; g.fillStyle = tint; g.fillRect(cx, cy, vw, vh); }
    if (dark) {
      g.globalCompositeOperation = "lighter";
      lamps.forEach(function (l) { var gl = g.createRadialGradient(l[0], l[1], 0, l[0], l[1], l[2]); gl.addColorStop(0, "rgba(" + l[3] + ",0.62)"); gl.addColorStop(1, "rgba(" + l[3] + ",0)"); g.fillStyle = gl; g.fillRect(l[0] - l[2], l[1] - l[2], l[2] * 2, l[2] * 2); });
      // 探照灯と、10 秒に 1 度の灯台
      var an = Math.PI * 0.62 + Math.sin(clock * 0.35) * 0.75; beam(548, 44, an, 210, 0.13, "255,223,154", 0.34);
      var lh = (clock % 10) / 10; if (lh < 0.14) beam(627, 106, lh / 0.14 * Math.PI * 1.1 + Math.PI * 0.45, 260, 0.1, "255,244,214", 0.5 * Math.sin(lh / 0.14 * Math.PI));
      if (Math.sin(clock * 9) > -0.6 || Math.sin(clock * 0.7) > 0) { g.fillStyle = "rgba(255,217,74,0.9)"; g.fillRect(129, 236, 8, 8); }
    }
    g.globalCompositeOperation = "source-over";
    flakes.forEach(function (f) {
      var x = (f[0] + clock * (snow ? 4 : 11) * (0.5 + f[2]) + Math.sin(clock + f[2] * 9) * 5) % (vw + 10), y = (f[1] + clock * 22 * (0.5 + f[2])) % (vh + 10);
      g.fillStyle = snow ? "#ffffff" : C.leaf[f[2] * 3 | 0]; g.fillRect(cx + x | 0, cy + y | 0, f[2] > 0.6 ? 2 : 1, snow && f[2] > 0.6 ? 2 : 1);
    });
    // 近くの場所の名前
    var hit = null, best = 20; PLACES.forEach(function (p) { var d = Math.hypot(p.x - me.x, p.y - me.y); if (d < best) { best = d; hit = p; } });
    if (Math.abs(s.x - me.x) < 40 && Math.abs(s.y - me.y) < 18) hit = { id: "castle", name: "大きな影の中", sub: "見上げる", href: "/castle/" };
    if ((hit && hit.id) !== (near && near.id)) {
      near = hit; tag.hidden = !hit;
      if (hit) { tag.href = hit.href; tag.innerHTML = "<b></b><span></span>"; tag.firstChild.textContent = hit.name; tag.lastChild.textContent = hit.sub + " →"; }
    }
    if (hit) { g.fillStyle = "#ffffff"; var bob = Math.sin(clock * 4) > 0 ? 0 : 1; g.fillRect(me.x - 2 | 0, me.y - 23 + bob | 0, 5, 1); g.fillRect(me.x - 1 | 0, me.y - 22 + bob | 0, 3, 1); g.fillRect(me.x | 0, me.y - 21 + bob | 0, 1, 1); }
  }
  function beam(x, y, an, len, half, color, alpha) {
    var gr = g.createRadialGradient(x, y, 0, x, y, len); gr.addColorStop(0, "rgba(" + color + "," + alpha + ")"); gr.addColorStop(1, "rgba(" + color + ",0)");
    g.fillStyle = gr; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an - half) * len, y + Math.sin(an - half) * len); g.lineTo(x + Math.cos(an + half) * len, y + Math.sin(an + half) * len); g.closePath(); g.fill();
  }

  function loop() {
    timer = 0;
    var now = performance.now(), dt = Math.min(0.12, (now - last) / 1000); last = now; clock += dt;
    var moving = step(dt); draw();
    if (!seen || document.hidden) return;
    if (moving) timer = setTimeout(function () { requestAnimationFrame(loop); }, 26);
    else if (!still) timer = setTimeout(function () { requestAnimationFrame(loop); }, 118);
  }
  function wake() { if (timer) clearTimeout(timer); last = performance.now() - 16; timer = setTimeout(function () { requestAnimationFrame(loop); }, 0); }

  function resize() {
    var w = cv.clientWidth, h = cv.clientHeight;
    if (!w) return;
    zoom = Math.max(2, Math.min(4, Math.round(w / 460)));
    vw = Math.ceil(w / zoom); vh = Math.ceil(h / zoom);
    if (cv.width !== vw || cv.height !== vh) { cv.width = vw; cv.height = vh; }
    g.imageSmoothingEnabled = false; draw();
  }
  var KEYS = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" };
  addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    var k = KEYS[e.key] || KEYS[e.key.toLowerCase()];
    if (k) { if (!key[k]) { key[k] = 1; wake(); } if (e.key.indexOf("Arrow") === 0) e.preventDefault(); }
    else if ((e.key === "Enter" || e.key === " ") && near && e.target === document.body) { e.preventDefault(); go(near.href); }
  });
  addEventListener("keyup", function (e) { var k = KEYS[e.key] || KEYS[e.key.toLowerCase()]; if (k) key[k] = 0; });
  addEventListener("blur", function () { key = {}; });
  cv.addEventListener("pointerdown", aim);
  cv.addEventListener("pointermove", function (e) { if (e.buttons) aim(e); });
  function aim(e) {
    var b = cv.getBoundingClientRect(), cx = vw > W ? (W - vw) / 2 : Math.max(0, Math.min(W - vw, Math.round(me.x - vw / 2))), cy = vh > H ? (H - vh) / 2 : Math.max(0, Math.min(H - vh, Math.round(me.y - 10 - vh / 2)));
    var tx = (e.clientX - b.left) / b.width * vw + cx, ty = (e.clientY - b.top) / b.height * vh + cy + 4;
    // 建物を押したら、その入口へ向かう
    PLACES.forEach(function (p) { if (Math.abs(p.x - tx) < 34 && ty > p.y - 46 && ty < p.y + 8) { tx = p.x; ty = p.y; } });
    me.path = route(tx, ty); stuck = 0; wake();
  }
  tag.addEventListener("click", function (e) { if (near && !e.ctrlKey && !e.metaKey) { e.preventDefault(); go(near.href); } });
  new ResizeObserver(resize).observe(cv);
  new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; if (seen) wake(); }).observe(cv);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) wake(); });
  window.JKMap = { me: me, draw: draw, route: route, places: PLACES, shadowAt: function () { return shadowAt(clock); }, free: free };
  resize(); wake();
})();
