/* いまの時刻と季節。見ている人の端末の時計から決める。通信も保存もしない。
   <html> に data-time（dawn / day / dusk / night）と data-season（winter / spring / summer / autumn）を付け、
   window.JKWhen に中身を置く。見た目が切り替わる前に決めたいので、<head> で defer なしで読む。
   ためすときは URL に ?at=2027-07-07T20:00 のように付ける。 */
(function () {
  "use strict";
  var q = /[?&]at=([\dT:-]+)/.exec(location.search), d = q ? new Date(q[1]) : new Date();
  if (isNaN(d)) d = new Date();
  var m = d.getMonth() + 1, day = d.getDate(), h = d.getHours(), md = m * 100 + day;
  var season = m === 12 || m < 3 ? "winter" : m < 6 ? "spring" : m < 9 ? "summer" : "autumn";
  // 夜明け・昼・夕方・夜の始まる時刻
  var s = { winter: [6, 8, 16, 18], spring: [5, 7, 17, 19], summer: [4, 6, 18, 20], autumn: [5, 7, 16, 18] }[season];
  var time = h < s[0] || h >= s[3] ? "night" : h < s[1] ? "dawn" : h < s[2] ? "day" : "dusk";
  var event = md === 1224 || md === 1225 ? "xmas" : md <= 103 ? "newyear" : md === 707 ? "tanabata" : md === 1031 ? "halloween" : "";
  // 月の満ち欠け。0 = 新月、0.5 = 満月（2000-01-06 18:14 UTC の新月から数える）
  var moon = ((d.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000 / 29.530588853) % 1;

  var line = {
    winter: { dawn: "冬の夜明け。雪が明るくなってきました。", day: "冬の昼。雪が積もっています。", dusk: "冬の夕方。もう日が沈みます。", night: "冬の夜。雪が降っています。" },
    spring: { dawn: "春の夜明け。花びらが落ちてきます。", day: "春の昼。花びらが飛んでいます。", dusk: "春の夕方。風が少しあります。", night: "春の夜。花びらが見えにくくなりました。" },
    summer: { dawn: "夏の夜明け。もう暑いです。", day: "夏の昼。泡が上がっていきます。", dusk: "夏の夕方。日が長いです。", night: "夏の夜。花火が上がります。" },
    autumn: { dawn: "秋の夜明け。葉が落ちています。", day: "秋の昼。葉が落ちてきます。", dusk: "秋の夕方。すぐ暗くなります。", night: "秋の夜。葉の音がします。" }
  }[season][time];
  line = { xmas: "クリスマスです。題字に灯りを付けました。", newyear: d.getFullYear() + "年です。あけましておめでとうございます。", tanabata: "七夕です。短冊は掲示板へどうぞ。", halloween: "ハロウィンです。今夜は誰か来るかもしれません。" }[event] || line;

  window.JKWhen = { date: d, time: time, season: season, event: event, moon: moon, line: line, hour: h, fixed: !!q };
  document.documentElement.dataset.time = time;
  document.documentElement.dataset.season = season;
})();
