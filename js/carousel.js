/* ============================================================
 * carousel.js —— 首页「传奇时刻」图片轮播
 * 知识点：setInterval 定时切换、手动切换（箭头/圆点）、
 *        事件冒泡、transform 过渡、悬停暂停
 * ============================================================ */

var CB_SLIDES = [
  {
    name: "Michael Jordan", tag: "THE GOAT", color: "#c8102e",
    title: "篮球之神",
    line: "6 冠 · 6 次 FMVP · 5 次 MVP",
    desc: "六进总决赛、六次夺冠。1998 年的「最后一投」，是无数人心里篮球的终点。"
  },
  {
    name: "Kobe Bryant", tag: "MAMBA", color: "#552583",
    title: "曼巴精神",
    line: "5 冠 · 2 次 FMVP · 18 次全明星",
    desc: "凌晨四点的洛杉矶。81 分之夜与退役战 60 分，都是曼巴精神的注脚。"
  },
  {
    name: "LeBron James", tag: "THE KING", color: "#1d4ed8",
    title: "历史得分王",
    line: "43,492 分 · 4 冠 · 4 次 MVP",
    desc: "2023 年超越贾巴尔登顶历史得分榜，二十三个赛季仍在刷新纪录。"
  },
  {
    name: "Stephen Curry", tag: "CHEF CURRY", color: "#d94f04",
    title: "三分革命",
    line: "4 冠 · 2 次 MVP · 历史首位全票 MVP",
    desc: "用三分球改变了整个篮球世界，是小球时代真正的开创者。"
  }
];

(function cbInit() {
  var track = document.getElementById("cbTrack");
  if (!track) return;

  /* ---------- 1. 生成幻灯片 ---------- */
  CB_SLIDES.forEach(function (s) {
    var p = null;
    for (var i = 0; i < NBA75.length; i++) {
      if (NBA75[i].name === s.name) { p = NBA75[i]; break; }
    }
    var photo = "../images/" + (NBA75_PHOTO[s.name] || "ball.svg");
    var slide = document.createElement("div");
    slide.className = "cb-slide";
    slide.style.setProperty("--c", s.color);
    slide.innerHTML =
      '<div class="cb-text">' +
        '<span class="cb-tag">' + s.tag + "</span>" +
        "<h3>" + p.cn + "</h3>" +
        '<p class="cb-line">' + s.line + "</p>" +
        '<p class="cb-desc">' + s.desc + "</p>" +
        '<a class="cb-link" href="players.html?p=' + encodeURIComponent(s.name) + '">' +
          "查看生涯数据 " +
          '<svg viewBox="0 0 24 24" fill="none"><path d="M5 12h13M12.5 5.8L19 12l-6.5 6.2" ' +
          'stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        "</a>" +
      "</div>" +
      '<figure class="cb-photo"><img src="' + photo + '" alt="' + p.cn + '"></figure>';
    track.appendChild(slide);
  });

  var total = CB_SLIDES.length;
  var idx = 0, timer = null;

  /* ---------- 2. 圆点 ---------- */
  var dots = document.getElementById("cbDots");
  for (var d = 0; d < total; d++) {
    var dot = document.createElement("button");
    dot.type = "button";
    dot.className = "cb-dot" + (d === 0 ? " on" : "");
    dot.setAttribute("aria-label", "第 " + (d + 1) + " 张");
    (function (n) { dot.onclick = function () { go(n, true); }; })(d);
    dots.appendChild(dot);
  }

  /* ---------- 3. 切换逻辑 ---------- */
  function go(n, manual) {
    idx = (n + total) % total;
    track.style.transform = "translateX(-" + idx * 100 + "%)";
    var ds = dots.children;
    for (var i = 0; i < ds.length; i++) ds[i].className = "cb-dot" + (i === idx ? " on" : "");
    if (manual) restart();
  }
  function next() { go(idx + 1); }
  function restart() {
    if (timer) clearInterval(timer);
    timer = setInterval(next, 4000);          /* 定时切换：每 4 秒 */
  }

  document.getElementById("cbPrev").onclick = function () { go(idx - 1, true); };
  document.getElementById("cbNext").onclick = function () { go(idx + 1, true); };

  /* ---------- 4. 悬停暂停 ---------- */
  var box = document.getElementById("cbCarousel");
  box.onmouseenter = function () { if (timer) clearInterval(timer); timer = null; };
  box.onmouseleave = function () { if (!timer) restart(); };

  restart();
})();
