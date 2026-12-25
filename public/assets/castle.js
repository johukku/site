/* 百層の城（隠しページのゲーム）。ボタンは 1 つ。
   輪が縮みきる瞬間に押すと受け流せる。相手がよろけたら、続けて押して攻める。
   絵はその場で描く。敵の姿は階の番号から決まる。進み具合は localStorage の johukku.castle にだけ残す。 */
(function () {
  "use strict";
  var cv = document.getElementById("castle"), g = cv.getContext("2d"), W = 320, H = 180, GY = 130, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var KEY = "johukku.castle", TOP = 75, S = window.JKSecret, save = { rest: 1, best: 1, clear: 0, sound: 1 };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { /* 残せないときは最初から */ }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 遊ぶのには困らない */ } }
  function rng(s) { return function () { s = (s + 0x6d2b79f5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---- 音 ---- */
  var ac = null;
  function tone(f, f2, len, type, vol, wait) {
    if (!save.sound || !ac) return;
    var t = ac.currentTime + (wait || 0), o = ac.createOscillator(), v = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + len);
    v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
  }
  var snd = {
    parry: function () { tone(1500, 2600, 0.28, "triangle", 0.2); tone(2230, 3100, 0.4, "sine", 0.09); },
    hit: function () { tone(420, 160, 0.09, "square", 0.05); }, heavy: function () { tone(620, 120, 0.16, "sawtooth", 0.07); },
    guard: function () { tone(500, 300, 0.12, "square", 0.05); }, hurt: function () { tone(170, 60, 0.25, "sawtooth", 0.1); },
    up: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, f, 0.12, "square", 0.04, i * 0.08); }); },
    crash: function () { for (var i = 0; i < 7; i++) tone(2600 - i * 210, 900, 0.3, "triangle", 0.04, i * 0.03); }
  };

  /* ---- 絵 ---- */
  var THEME = [
    ["#2a3040", "#3a4256", "#1b202c", "#50596e", "pillar"], ["#1d3a34", "#2c5547", "#132824", "#3f7560", "tree"], ["#1c3558", "#2a4d79", "#122540", "#4a7aa8", "arch"], ["#8d9bb4", "#b7c2d4", "#626f88", "#e4eaf2", "tree"],
    ["#4a2a20", "#6d3b27", "#2e1812", "#a35a35", "pillar"], ["#38284c", "#523a6b", "#231831", "#7d5ba0", "shelf"], ["#101426", "#1d2441", "#090b17", "#394673", "arch"], ["#1a0d12", "#38141d", "#0c0508", "#7a1f2c", "pillar"]
  ];
  var back = null, backKey = "";
  function backdrop(floor) {
    var n = Math.min(7, (floor - 1) / 10 | 0), key = n + "." + W + "." + H;
    if (key === backKey) return back;
    backKey = key; back = document.createElement("canvas"); back.width = W; back.height = H;
    var k = back.getContext("2d"), c = THEME[n], q = rng(n + 4), i, j, r = function (col, x, y, a, b) { k.fillStyle = col; k.fillRect(x | 0, y | 0, a | 0, b | 0); };
    r(c[0], 0, 0, W, H);
    for (i = 0; i < 900; i++) r(q() < 0.5 ? c[2] : c[1], q() * W, q() * GY * (0.3 + q() * 0.7), 2, 1);
    var step = 46;
    for (i = -1; i * step < W + 40; i++) {
      var x = i * step + 14 + (n * 13) % 20;
      if (c[4] === "pillar") { r(c[1], x, 0, 15, GY); r(c[3], x, 0, 2, GY); r(c[2], x + 12, 0, 3, GY); r(c[3], x - 3, GY - 9, 21, 9); r(c[2], x - 3, GY - 3, 21, 3); }
      if (c[4] === "tree") { r(c[2], x + 6, 42, 6, GY - 42); for (j = 0; j < 46; j++) { var a = q() * 6.3, d = q() * 24; r(q() < 0.4 ? c[3] : c[1], x + 8 + Math.cos(a) * d, 40 + Math.sin(a) * d * 0.8, 5, 4); } }
      if (c[4] === "arch") { r(c[1], x - 2, 24, 30, GY - 24); r(c[2], x + 3, 40, 20, GY - 40); r(c[2], x + 6, 33, 14, 8); r(c[3], x + 11, 60, 4, 4); }
      if (c[4] === "shelf") { r(c[2], x - 4, 10, 40, GY - 10); for (j = 0; j < 5; j++) { r(c[1], x - 4, 30 + j * 22, 40, 3); for (var b = 0; b < 8; b++) if (q() < 0.85) r([c[3], c[1], "#a35a35", "#3f7560"][q() * 4 | 0], x - 2 + b * 4.6, 16 + j * 22 + q() * 3, 3, 13); } }
    }
    r(c[2], 0, GY, W, H - GY); r(c[3], 0, GY, W, 1);
    for (j = 0; j < 6; j++) for (i = 0; i < W / 20 + 2; i++) r(j % 2 ? c[0] : c[1], i * 20 + (j % 2) * 10 - 8, GY + 3 + j * 9, 17, 7);
    return back;
  }
  // 左右対称の生き物を、階の番号から作る
  function creature(floor, boss) {
    var n = boss ? 17 : 12, q = rng(floor * 977 + (boss ? 13 : 5)), half = Math.ceil(n / 2), m = [], x, y, i;
    for (y = 0; y < n; y++) { m[y] = []; for (x = 0; x < half; x++) { var dx = (half - 1 - x) / half, dy = (y - n * 0.52) / (n * 0.52); m[y][x] = q() < 1.02 - dx * dx * 0.95 - dy * dy * 0.75 ? 1 : 0; } }
    for (i = 0; i < 2; i++) { var o = m.map(function (r) { return r.slice(); }); for (y = 0; y < n; y++) for (x = 0; x < half; x++) { var c = 0; for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) { var xx = x + b >= half ? half * 2 - 2 - x - b + (n % 2 ? 0 : 1) : x + b; if ((a || b) && o[y + a] && o[y + a][Math.max(0, Math.min(half - 1, xx))] && x + b >= 0) c++; } m[y][x] = c > 4 || (c > 2 && o[y][x]) ? 1 : 0; } }
    for (x = 1; x < half; x += 2) { m[n - 1][x] = m[n - 2][x] = q() < 0.7 ? 1 : 0; }                // 足
    if (boss) for (i = 0; i < 4; i++) { m[i][Math.max(0, 2 + (q() * 3 | 0) - (i / 2 | 0))] = 1; }     // 角
    var hue = floor === TOP ? [["#1a1416", "#4a3a3e", "#c8261c"]] : [["#3b1f2b", "#a3485e", "#ff9c86"], ["#1d2f3f", "#4a86a8", "#b7e6f0"], ["#2c3318", "#7f9a3c", "#e4ef9a"], ["#33234a", "#7d5ba0", "#d9b9ff"], ["#3b2a16", "#b3772f", "#ffd98a"], ["#22282b", "#7c8a90", "#e8f0f2"]];
    var col = hue[q() * hue.length | 0], c2 = document.createElement("canvas"); c2.width = c2.height = n + 2;
    var k = c2.getContext("2d"), at = function (yy, xx) { return m[yy] && m[yy][xx < half ? xx : n - 1 - xx]; };
    for (y = -1; y <= n; y++) for (x = -1; x <= n; x++) {
      if (at(y, x)) { k.fillStyle = y < n * 0.42 ? col[2] : col[1]; if (!at(y, x + 1) || !at(y + 1, x)) k.fillStyle = col[1]; if (y > n * 0.72) k.fillStyle = col[1]; k.fillRect(x + 1, y + 1, 1, 1); }
      else if (at(y - 1, x) || at(y + 1, x) || at(y, x - 1) || at(y, x + 1)) { k.fillStyle = col[0]; k.fillRect(x + 1, y + 1, 1, 1); }
    }
    var ey = Math.round(n * 0.4), ex = Math.round(n * 0.27) + (q() * 2 | 0), es = boss ? 2 : 1;
    [ex, n - es - ex].forEach(function (xx) { k.fillStyle = "#0b0b0f"; k.fillRect(xx, ey, es + 2, es + 2); k.fillStyle = boss ? "#ffe14d" : "#ffffff"; k.fillRect(xx + 1, ey + 1, es, es); });
    return c2;
  }
  var PRE = ["錆びた", "飢えた", "顔の無い", "七つ目の", "眠らない", "折れた", "笑う", "溶けた", "口をきく", "逆さの"], NOUN = ["牙", "騎士", "番人", "影", "殻", "獣", "祈り", "時計", "人形", "羽"];
  var BOSS = { 10: "門の獣", 20: "二つ首の番人", 30: "湖の底の目", 40: "雪を食べる者", 50: "数をかぞえる像", 60: "本棚の主", 70: "夜の翼", 75: "城の主" };

  function hero(x, y, pose) {
    var r = function (c, a, b, w, h) { g.fillStyle = c; g.fillRect(x + a | 0, y + b | 0, w, h); };
    g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(x - 9 | 0, y - 1 | 0, 20, 3);
    r("#2f3547", -6, -9, 5, 9); r("#2f3547", 2, -9, 5, 9); r("#1c2030", -7, -2, 6, 2); r("#1c2030", 2, -2, 6, 2);
    r("#c8452a", -7, -22, 14, 14); r("#a43520", -7, -12, 14, 4); r("#e9b45a", -7, -22, 14, 2);
    r("#2b2431", -7, -35, 14, 9); r("#f0c9a4", 0, -31, 7, 8); r("#2b2431", -7, -31, 7, 8); r("#1b1a20", 4, -29, 2, 2);
    if (pose === "swing") { r("#f0c9a4", 7, -19, 7, 4); r("#e8eef6", 14, -19, 22, 3); r("#ffffff", 14, -19, 22, 1); }
    else if (pose === "guard") { r("#f0c9a4", 6, -20, 5, 4); r("#e8eef6", 10, -38, 3, 24); r("#ffffff", 10, -38, 1, 24); }
    else { r("#f0c9a4", 5, -17, 5, 4); r("#e8eef6", 9, -34, 3, 18); r("#8b9099", 8, -17, 5, 2); }
  }

  /* ---- 進行 ---- */
  var mode = "title", floor = 1, me, foe, t = 0, shake = 0, shards = [], words = [], msg = [], paused = false, clean = true, wall = 0;
  function begin(n) { floor = n; me = { hp: 100, show: 100, cool: 0, pose: "", pt: 0, x: 0 }; arrive(); }
  function arrive() {
    var boss = !!BOSS[floor], q = rng(floor * 31 + 7);
    foe = { boss: boss, img: creature(floor, boss), name: BOSS[floor] || PRE[q() * PRE.length | 0] + NOUN[q() * NOUN.length | 0], max: boss ? 74 + floor * 0.3 : 18 + floor * 0.12, hp: 0, show: 0, st: "enter", tm: 0.7, combo: [], x: 60, dmg: (boss ? 18 : 12) + floor * 0.22, stun: 0, hits: 0 };
    foe.hp = foe.show = foe.max; clean = true; mode = "fight";
    if (floor > save.best) save.best = floor;
    if (floor % 10 === 1 && floor > save.rest) { save.rest = floor; store(); }
  }
  function plan() {
    var hard = floor / TOP, n = 1 + (floor > 24 && Math.random() < 0.25 + hard * 0.35 ? 1 : 0) + (floor > 48 && Math.random() < 0.3 ? 1 : 0) + (foe.boss && Math.random() < 0.4 ? 1 : 0), list = [], at = 0;
    for (var i = 0; i < n; i++) { at += i ? 0.42 + Math.random() * (floor > 40 ? 0.3 : 0.12) : 1.0 - hard * 0.36 + Math.random() * 0.3 + (floor > 18 && Math.random() < 0.35 ? 0.35 : 0); list.push({ at: at, state: 0 }); }
    foe.combo = list; foe.clock = 0; foe.st = "wind";
  }
  function word(s, x, y, c, big) { words.push({ s: s, x: x, y: y, c: c, t: 0, big: big }); }
  function burst(x, y, n, colors) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.3, v = 20 + Math.random() * 90; shards.push({ x: x + (Math.random() - 0.5) * 24, y: y - Math.random() * 34, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: 0, l: 0.6 + Math.random() * 0.8, s: 1 + Math.random() * 4 | 0, c: colors[i % colors.length] }); } }
  function hurtFoe(n, heavy) {
    foe.hp = Math.max(0, foe.hp - n); foe.flash = 0.08; foe.push = heavy ? 5 : 2; (heavy ? snd.heavy : snd.hit)();
    if (foe.hp <= 0) {
      foe.st = "dead"; foe.tm = floor === TOP ? 2.6 : 0.9; burst(px() + 84, GY - 4, foe.boss ? 90 : 42, ["#9fe8ff", "#ffffff", "#4f92e0", "#c9f3ff"]); snd.crash(); shake = foe.boss ? 0.5 : 0.2;
    }
  }
  function px() { return W / 2 - 44; }
  function press() {
    if (!ac && save.sound) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { save.sound = 0; } }
    if (ac && ac.state === "suspended") ac.resume();
    if (paused) return;
    if (mode === "title") { begin(save.clear ? 1 : save.rest); return; }
    if (mode === "dead" && t > 1.2) { begin(save.rest); return; }
    if (mode === "end") { if (t > msg.length * 1.6) { msg = []; mode = "title"; menu(true); } return; }
    if (mode !== "fight" || foe.st === "dead" || foe.st === "enter") return;
    if (foe.st === "stun") {
      if (me.cool > 0.02 || foe.hits > 4) return;
      foe.hits++; me.pose = "swing"; me.pt = 0.1; me.cool = 0.12; me.x = 16;
      if (foe.hits === 5) { word("スイッチ！", px() + 60, GY - 70, "#ffcf9e", 1); foe.ally = 0.3; } else hurtFoe(3, true);
      return;
    }
    var next = foe.st === "wind" ? foe.combo.filter(function (c) { return !c.state; })[0] : null, left = next ? next.at - foe.clock : 9;
    if (left < 0.23) {
      me.pose = "guard"; me.pt = 0.22;
      if (left < 0.115) { next.state = 2; snd.parry(); word("受け流し", px() + 8, GY - 52, "#ffffff"); burst(px() + 22, GY - 10, 9, ["#ffe14d", "#ffffff"]); shake = 0.08; wall = still ? 0 : 0.05; }
      else { next.state = 1; }
      return;
    }
    if (me.cool > 0) return;
    me.pose = "swing"; me.pt = 0.12; me.cool = 0.44; me.x = 10; hurtFoe(1.6, false);
  }
  function struck(c) {
    me.pose = me.pose || ""; foe.lunge = 0.16;
    if (c.state === 2) return;
    var d = foe.dmg * (c.state === 1 ? 0.35 : 1);
    me.hp = Math.max(0, me.hp - d); clean = false;
    if (c.state === 1) { snd.guard(); word("ガード", px() + 8, GY - 52, "#b8c4d8"); } else { snd.hurt(); shake = 0.25; me.hurt = 0.25; word("-" + Math.round(d * 13), px() + 4, GY - 48, "#ff6a50"); }
    if (me.hp <= 0) { mode = "dead"; t = 0; burst(px(), GY - 2, 70, ["#9fe8ff", "#ffffff", "#c8452a", "#4f92e0"]); snd.crash(); store(); }
  }
  function update(dt) {
    t += dt; shake = Math.max(0, shake - dt);
    shards = shards.filter(function (s) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 46 * dt; return s.t < s.l; });
    words = words.filter(function (w) { w.t += dt; w.y -= 14 * dt; return w.t < 0.9; });
    if (mode === "end" || mode === "title" || mode === "dead") return;
    if (wall > 0) { wall -= dt; return; }                                    // 受け流した瞬間、少しだけ止める
    me.cool -= dt; me.pt -= dt; if (me.pt <= 0) me.pose = ""; me.x *= Math.pow(0.002, dt); me.show += (me.hp - me.show) * Math.min(1, dt * 6); me.hurt = Math.max(0, (me.hurt || 0) - dt);
    foe.show += (foe.hp - foe.show) * Math.min(1, dt * 6); foe.flash = Math.max(0, (foe.flash || 0) - dt); foe.lunge = Math.max(0, (foe.lunge || 0) - dt); foe.push = (foe.push || 0) * Math.pow(0.003, dt);
    if (foe.ally > 0) { foe.ally -= dt; if (foe.ally <= 0 && foe.hp > 0) { hurtFoe(8, true); burst(px() + 84, GY - 8, 16, ["#ffcf9e", "#a896ff"]); } }
    if (foe.st === "enter") { foe.tm -= dt; foe.x *= Math.pow(0.001, dt); if (foe.tm <= 0) { foe.st = "idle"; foe.tm = 0.4 + Math.random() * 0.5; } }
    else if (foe.st === "idle") { foe.tm -= dt; if (foe.tm <= 0) plan(); }
    else if (foe.st === "stun") { foe.tm -= dt; if (foe.tm <= 0) { foe.st = "idle"; foe.tm = 0.35 + Math.random() * 0.6; } }
    else if (foe.st === "wind") {
      foe.clock += dt;
      for (var i = 0; i < foe.combo.length; i++) { var c = foe.combo[i]; if (!c.done && foe.clock >= c.at) { c.done = true; struck(c); if (mode !== "fight") return; } }
      if (foe.combo[foe.combo.length - 1].done) {
        var all = foe.combo.every(function (c) { return c.state === 2; });
        foe.st = all ? "stun" : "idle"; foe.tm = all ? 1.15 : 0.5 + Math.random() * 0.7; foe.hits = 0;
      }
    } else if (foe.st === "dead") {
      foe.tm -= dt;
      if (foe.tm <= 0) {
        if (floor === TOP) { finish(); return; }
        var up = clean && !foe.boss ? 3 : 1, next = Math.min(floor + up, TOP);
        for (var b = floor + 1; b < next; b++) if (BOSS[b]) { next = b; break; }
        me.hp = Math.min(100, me.hp + (foe.boss ? 100 : clean ? 20 : 12));
        if (next - floor > 1) word("無傷。" + (next - floor) + "層ぶん登った", W / 2 - 50, 60, "#ffe14d");
        snd.up(); floor = next; arrive();
      }
    }
  }
  function finish() {
    mode = "end"; t = 0; save.clear = 1; save.best = TOP; save.rest = 1; store();
    msg = ["七十五層の主が消えました。", "残りの二十五層は、まだ作られていません。", "前にも、登った人がいます。", "ログアウトできるようになりました。"];
    if (S) setTimeout(function () { S.found("floor75"); }, 6500);
  }

  /* ---- 描く ---- */
  function text(s, x, y, c, size, align) { g.font = (size || 8) + 'px "Dot", monospace'; g.textAlign = align || "left"; x = Math.round(x * 2) / 2; y = Math.round(y); g.fillStyle = "rgba(0,0,0,0.8)"; g.fillText(s, x + 1, y + 1); g.fillStyle = c; g.fillText(s, x, y); }
  function bar(x, y, w, v, name, right) {
    g.fillStyle = "rgba(8,10,16,0.72)"; g.fillRect(x - 4, y - 15, w + 8, 25);
    text(name, right ? x + w : x, y - 4, "#ffffff", 8, right ? "right" : "left");
    g.fillStyle = "#2b3040"; g.fillRect(x, y, w, 6);
    g.fillStyle = v > 0.5 ? "#7ed957" : v > 0.22 ? "#ffd23e" : "#ff4b3a"; var n = Math.ceil(w * v); g.fillRect(right ? x + w - n : x, y, n, 6);
    g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(right ? x + w - n : x, y, n, 1);
  }
  function draw() {
    g.setTransform(2, 0, 0, 2, 0, 0);            // 字だけ 2 倍の細かさで出す（8px の字が、16 ドットの形ちょうどになる）
    if (shake > 0 && !still) g.translate((Math.random() - 0.5) * 5 | 0, (Math.random() - 0.5) * 4 | 0);
    var x = px();
    if (mode === "title") {
      g.drawImage(backdrop(61), 0, 0); g.fillStyle = "rgba(6,8,16,0.55)"; g.fillRect(0, 0, W, H);
      for (var i = 0; i < 10; i++) { var w = 120 - i * 11; g.fillStyle = i % 2 ? "#aab4cc" : "#8f9ab6"; g.fillRect(W / 2 - w / 2 | 0, 88 - i * 6, w, 6); g.fillStyle = "#ffe9a8"; for (var j = 0; j < w / 14; j++) if ((i * 7 + j * 5) % 4 === 0) g.fillRect(W / 2 - w / 2 + 5 + j * 14 | 0, 90 - i * 6, 2, 2); }
      g.fillStyle = "#6d7894"; for (i = 0; i < 6; i++) g.fillRect(W / 2 - 52 + i * 9 | 0, 94 + i * 3, 104 - i * 18, 3);
      text("百層の城", W / 2, 136, "#ffffff", 24, "center"); text(save.clear ? "押すと、また一層から" : save.rest > 1 ? "押すと、" + save.rest + "層から" : "押すと始まります", W / 2, 152, "#ffd23e", 8, "center");
      text("輪が縮みきる瞬間に押す", W / 2, 166, "#c4cde0", 8, "center"); return;
    }
    if (mode === "end") {
      g.fillStyle = "#05060a"; g.fillRect(0, 0, W, H);
      msg.forEach(function (s, n) { var a = Math.min(1, Math.max(0, t - n * 1.6)); if (a > 0) { g.globalAlpha = a; text(s, W / 2, H / 2 - 30 + n * 22, n === 3 ? "#ffd23e" : "#ffffff", 8, "center"); g.globalAlpha = 1; } });
      return;
    }
    g.drawImage(backdrop(floor), 0, 0);
    if (mode === "fight" || mode === "dead") {
      var s = foe.boss ? 4 : 3, iw = foe.img.width * s, fx = x + 84 + foe.x + foe.push - (foe.lunge > 0 ? Math.sin(foe.lunge / 0.16 * Math.PI) * 34 : 0), wind = foe.st === "wind" ? 1 : 0;
      if (foe.st !== "dead") {
        g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(fx - iw * 0.35 | 0, GY + 3, iw * 0.7 | 0, 4);
        var bob = still ? 0 : Math.sin(t * (foe.st === "stun" ? 22 : 3)) * (foe.st === "stun" ? 2 : 1.5);
        g.drawImage(foe.img, fx - iw / 2 + (foe.st === "stun" ? bob : 0) | 0, GY + 6 - iw + (foe.st === "stun" ? 4 : bob) - wind * 3 | 0, iw, iw);
        if (foe.flash > 0) { g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.8; g.drawImage(foe.img, fx - iw / 2 | 0, GY + 6 - iw | 0, iw, iw); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; }
        if (foe.st === "stun") text("よろけ", fx, GY - iw, "#ffe14d", 8, "center");
      }
      if (foe.ally > 0) { var u = 1 - foe.ally / 0.3; g.fillStyle = "#ffcf9e"; g.fillRect(x - 60 + u * 144 | 0, GY - 34 - Math.sin(u * 3) * 24 | 0, 7, 7); g.fillStyle = "#ffffff"; g.fillRect(x - 58 + u * 144 | 0, GY - 32 - Math.sin(u * 3) * 24 | 0, 3, 3); }
    }
    if (mode === "fight") {
      if (!(me.hurt > 0 && (t * 30 | 0) % 2)) hero(x + me.x, GY + 6, me.pose);
      if (foe.st === "wind") {
        var c = foe.combo.filter(function (c) { return !c.done; })[0], left = c.at - foe.clock, R = 17 + Math.max(0, left) * 62;
        g.lineWidth = 2; g.strokeStyle = "rgba(255,255,255,0.5)"; g.beginPath(); g.arc(x + 2, GY - 14, 17, 0, 7); g.stroke();
        if (left < 0.85) { g.strokeStyle = c.state ? "#9fe8ff" : left < 0.115 ? "#ffe14d" : "#ff6a50"; g.beginPath(); g.arc(x + 2, GY - 14, R, 0, 7); g.stroke(); }
      }
    }
    shards.forEach(function (s) { g.globalAlpha = 1 - s.t / s.l; g.fillStyle = s.c; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x + s.s * 1.6, s.y + s.s * 0.6); g.lineTo(s.x + s.s * 0.4, s.y + s.s * 1.7); g.fill(); }); g.globalAlpha = 1;
    words.forEach(function (w) { g.globalAlpha = Math.min(1, (0.9 - w.t) * 4); text(w.s, w.x, w.y, w.c, w.big ? 16 : 8, "center"); }); g.globalAlpha = 1;
    var bw = Math.min(126, W / 2 - 12);
    bar(8, 20, bw, me.show / 100, "あなた　" + floor + "層"); bar(W - 8 - bw, 20, bw, foe.show / foe.max, foe.name, true);
    if (mode === "dead") {
      g.fillStyle = "rgba(5,6,10," + Math.min(0.78, t * 0.7) + ")"; g.fillRect(0, 0, W, H);
      if (t > 0.8) { text("HP が 0 になりました。", W / 2, H / 2 - 6, "#ff6a50", 8, "center"); text("押すと、" + save.rest + "層から続けられます。", W / 2, H / 2 + 16, "#ffffff", 8, "center"); }
    }
  }

  var raf = 0, last = 0, seen = true;
  function loop(now) {
    raf = 0; var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!paused) { update(dt); draw(); }
    if (seen && !paused && !document.hidden && !(mode === "title")) raf = requestAnimationFrame(loop);
  }
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function resize() {
    var w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
    var z = Math.max(1, Math.min(w / 220, h / 180)); W = Math.round(w / z); H = Math.round(h / z); if (W > 380) { W = 380; H = Math.round(380 * h / w); }
    cv.width = W * 2; cv.height = H * 2; GY = Math.round(H * 0.72); g.imageSmoothingEnabled = false; backKey = ""; draw();
  }

  /* ---- メニュー ---- */
  var panel = document.getElementById("castle-menu"), btn = document.getElementById("menu-btn");
  function menu(open) {
    paused = open; panel.hidden = !open; btn.setAttribute("aria-expanded", open);
    if (!open) { wake(); return; }
    var blank = panel.querySelector(".blank"); blank.textContent = save.clear ? "ログアウト" : ""; blank.setAttribute("aria-label", save.clear ? "ログアウト" : "空欄");
    panel.querySelector(".snd").textContent = "音　" + (save.sound ? "オン" : "オフ");
    panel.querySelector(".info").textContent = "いちばん上　" + save.best + "層　／　たき火　" + save.rest + "層";
  }
  btn.addEventListener("click", function () { menu(panel.hidden); });
  panel.addEventListener("click", function (e) {
    var b = e.target.closest("button"), info = panel.querySelector(".info"); if (!b) return;
    if (b.classList.contains("bag")) info.textContent = "持ち物　剣が一本。黒いパンが一つ。光の粒が一つ。";
    if (b.classList.contains("snd")) { save.sound = save.sound ? 0 : 1; store(); b.textContent = "音　" + (save.sound ? "オン" : "オフ"); }
    if (b.classList.contains("how")) info.textContent = "輪が縮みきる瞬間に押すと受け流せます。よろけたら、続けて押してください。五回目で光が飛びます。無傷で勝つと三層登れます。";
    if (b.classList.contains("back")) menu(false);
    if (b.classList.contains("blank")) {
      // 先に登りきった人は空欄を見られないので、同じ所のログアウトでもしるしを付ける
      if (save.clear) { var first = S && S.found("blank"); document.body.classList.add("logout"); setTimeout(function () { location.href = "/"; }, first ? 3200 : 1500); return; }
      info.textContent = "ここには何もありません。前は、何かあった気がします。"; if (S) S.found("blank");
    }
  });
  cv.addEventListener("pointerdown", function (e) { e.preventDefault(); press(); wake(); });
  addEventListener("keydown", function (e) {
    if (e.key === "Escape" && mode !== "end") { menu(panel.hidden); return; }
    if ((e.key === " " || e.key === "Enter") && !e.repeat && !/BUTTON|A|INPUT/.test(e.target.tagName)) { e.preventDefault(); press(); wake(); }
  });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) wake(); else if (mode === "fight") menu(true); });
  new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; if (seen) wake(); }).observe(cv);
  new ResizeObserver(resize).observe(cv);
  document.fonts.load('16px "Dot"', "百層の城").then(function () { draw(); }, function () { /* 端末の字で出る */ });
  resize();
  if (S) { S.found("castle"); if (save.clear) S.found("floor75"); }      // 登りきった直後に閉じた人にも付ける
  window.JKCastle = { press: press, state: function () { return { mode: mode, floor: floor, hp: me && me.hp, foe: foe && { st: foe.st, hp: foe.hp, left: foe.st === "wind" ? (foe.combo.filter(function (c) { return !c.state && !c.done; })[0] || { at: 99 }).at - foe.clock : null, hits: foe.hits } }; }, jump: function (n) { begin(n); wake(); } };
})();
