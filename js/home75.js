/* ============================================================
 * home75.js —— 首页：滚动球星墙 / 数字滚动 / 得分榜 / 位置分布
 * 知识点：DOM 动态创建节点、Array 遍历与排序、setInterval 定时器、
 *        Math 运算、模板字符串拼接、事件(onmouseover/onclick)
 * ============================================================ */

var POS_CN = { PG: "控球后卫", SG: "得分后卫", SF: "小前锋", PF: "大前锋", C: "中锋" };
var POS_COLOR = { PG: "#1d4ed8", SG: "#d94f04", SF: "#0e9f6e", PF: "#7c3aed", C: "#c026d3" };

function photoOf(p) {
  var f = NBA75_PHOTO[p.name];
  return f ? "../images/" + f : "../images/ball.svg";
}

/* ---------- 1. 流动滚动球星墙（复制一份实现无缝循环） ---------- */
(function buildWall() {
  var track = document.getElementById("starTrack");
  if (!track) return;
  /* 按总得分排序，视觉上先出现最著名的球星 */
  var list = NBA75.slice().sort(function (a, b) {
    return b.total.regular.total_pts - a.total.regular.total_pts;
  });

  function card(p) {
    var fig = document.createElement("figure");
    fig.className = "wall-item";
    fig.onclick = function () {
      location.href = "players.html?p=" + encodeURIComponent(p.name);
    };
    fig.innerHTML =
      '<img src="' + photoOf(p) + '" alt="' + p.cn + '真实照片" loading="lazy" decoding="async" fetchpriority="low">' +
      "<figcaption><b>" + p.cn + "</b><span>" + POS_CN[p.pos] + " · " +
      p.total.regular.total_pts.toLocaleString() + " 分</span></figcaption>";
    return fig;
  }

  /* 两遍 = 无缝滚动；动画位移正好是一半宽度 */
  for (var round = 0; round < 2; round++) {
    list.forEach(function (p) { track.appendChild(card(p)); });
  }
  /* 滚动速度随卡片数量自适应（约 55px/秒） */
  var width = track.scrollWidth / 2 || 4000;
  track.style.animationDuration = Math.max(40, Math.round(width / 55)) + "s";
})();

/* ---------- 2. 数字滚动动画（setInterval + Math） ---------- */
(function countUp() {
  hpSyncStats();                       /* 先用真实数据改写 data-to，避免硬编码 */
  var nums = document.querySelectorAll(".stat .num");
  var start = null;
  function step(ts) {
    if (!start) start = ts;
    var prog = Math.min((ts - start) / 1400, 1);          /* 1.4 秒完成 */
    nums.forEach(function (el) {
      var to = parseInt(el.getAttribute("data-to"), 10);
      var ease = 1 - Math.pow(1 - prog, 3);                /* 缓出效果 */
      el.innerHTML = Math.floor(to * ease).toLocaleString();
    });
    if (prog < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
})();

/* ---------- 3. 历史总得分榜 TOP8（动态表格） ---------- */
(function rank() {
  var body = document.getElementById("rankBody");
  if (!body) return;
  var list = NBA75.slice().sort(function (a, b) {
    return b.total.regular.total_pts - a.total.regular.total_pts;
  }).slice(0, 8);

  list.forEach(function (p, i) {
    var tr = document.createElement("tr");
    if (i % 2) tr.className = "alt";
    var medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : (i + 1);
    tr.innerHTML =
      "<td><b>" + medal + "</b></td>" +
      '<td style="text-align:left">' +
        '<img src="' + photoOf(p) + '" alt="' + p.cn + '" class="rank-photo">' +
        '<a href="players.html?p=' + encodeURIComponent(p.name) + '"><b>' + p.cn + "</b></a>" +
        ' <small style="color:#8a94ab">' + p.name + "</small></td>" +
      "<td>" + POS_CN[p.pos] + "</td>" +
      "<td>" + p.era + "</td>" +
      "<td>" + p.regular.length + "</td>" +
      "<td class='hl'><b>" + p.total.regular.total_pts.toLocaleString() + "</b></td>" +
      "<td>" + p.total.regular.pts.toFixed(1) + "</td>";
    body.appendChild(tr);
  });
})();

/* ---------- 4. 位置分布条形图（CSS 宽度动画） ---------- */
(function posBars() {
  var box = document.getElementById("posBars");
  if (!box) return;
  var count = {}, total = NBA75.length;
  NBA75.forEach(function (p) { count[p.pos] = (count[p.pos] || 0) + 1; });

  var order = ["PG", "SG", "SF", "PF", "C"];
  order.forEach(function (k) {
    var n = count[k] || 0;
    var pct = Math.round(n / total * 100);
    var row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML =
      "<span class='bar-label'>" + POS_CN[k] + "</span>" +
      "<span class='bar-track'><i style='width:" + pct + "%;background:" + POS_COLOR[k] + "'></i></span>" +
      "<span class='bar-val'>" + n + " 位 · " + pct + "%</span>";
    box.appendChild(row);
  });
})();

/* ============================================================
 * 5. 首页新增板块：四大入口 / 时代长河 / 场均之最
 * ============================================================ */

/* ---------- 图标 ---------- */
var HP_ICON = {
  search: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<circle cx="11" cy="11" r="6.6" stroke="currentColor" stroke-width="2.1"/>' +
    '<path d="M16.2 16.2L21 21" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></svg>',
  compare: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<circle cx="9" cy="12" r="5.2" stroke="currentColor" stroke-width="2"/>' +
    '<circle cx="15" cy="12" r="5.2" stroke="currentColor" stroke-width="2" opacity=".55"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<path d="M6.6 2.6h10.8v6.1a5.4 5.4 0 0 1-10.8 0V2.6z" fill="currentColor"/>' +
    '<path d="M6.6 4.2H3.9a3.9 3.9 0 0 0 3.9 3.9M17.4 4.2h2.7a3.9 3.9 0 0 1-3.9 3.9" ' +
    'stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' +
    '<path d="M12 14.1v4.2" stroke="currentColor" stroke-width="1.8"/>' +
    '<path d="M7.6 18.3h8.8c.7 0 1.2.5 1.2 1.2v1.7H6.4v-1.7c0-.7.5-1.2 1.2-1.2z" fill="currentColor"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<path d="M12 2.6l7.4 2.9v6.2c0 4.4-3 8.2-7.4 9.7-4.4-1.5-7.4-5.3-7.4-9.7V5.5L12 2.6z" ' +
    'stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>' +
    '<path d="M8.8 12l2.2 2.3 4.2-4.6" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round"/></svg>'
};

/* ---------- 数据带改为实时汇总 ---------- */
function hpSyncStats() {
  var reg = 0, po = 0;
  NBA75.forEach(function (p) { reg += p.regular.length; po += p.playoffs.length; });
  var vals = [NBA75.length, reg + po, reg, po];
  var nums = document.querySelectorAll(".stat .num");
  for (var i = 0; i < nums.length && i < vals.length; i++) {
    nums[i].setAttribute("data-to", vals[i]);
  }
}

/* ---------- 四大功能入口 ---------- */
(function hpEntries() {
  var box = document.getElementById("hpEntries");
  if (!box) return;

  /* 荣誉合计：若页面加载了 honors_data.js 就用真实数据 */
  var ring = 0, star = 0, hasHonor = (typeof NBA75_HONORS !== "undefined");
  if (hasHonor) {
    for (var k in NBA75_HONORS) {
      ring += NBA75_HONORS[k][0];
      star += NBA75_HONORS[k][3];
    }
  }
  var record = 0;
  NBA75.forEach(function (p) { record += p.regular.length + p.playoffs.length; });

  var list = [
    { href: "players.html", icon: "search", title: "球员查询", accent: "#1d4ed8", line: "rgba(59,130,246,.7)",
      sub: NBA75.length + " 位巨星 · " + record + " 条逐赛季数据" },
    { href: "compare.html", icon: "compare", title: "球员对比", accent: "#d94f04", line: "rgba(245,166,35,.7)",
      sub: "任选两人 · 11 项指标逐条对照" },
    { href: "honors.html", icon: "trophy", title: "荣誉殿堂", accent: "#b8860b", line: "rgba(245,197,66,.75)",
      sub: hasHonor ? (ring + " 枚冠军戒指 · " + star + " 次全明星")
                    : "冠军 / MVP / FMVP / 全明星" },
    { href: "teams.html", icon: "shield", title: "球队数据", accent: "#0e9f6e", line: "rgba(16,185,129,.7)",
      sub: "30 支球队 · 队史巨星与冠军数" }
  ];

  box.innerHTML = list.map(function (d) {
    return '<a class="hp-entry" href="' + d.href + '" ' +
      'style="--accent:' + d.accent + ';--accent-line:' + d.line + ';--accent-arrow:' + d.accent + '">' +
      '<span class="hp-e-ico" style="background:' + d.accent + '">' + HP_ICON[d.icon] + "</span>" +
      "<b>" + d.title + "</b>" +
      '<span class="hp-e-sub">' + d.sub + "</span>" +
      '<span class="hp-e-go">' +
        '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
        '<path d="M5 12h13M12.5 5.8L19 12l-6.5 6.2" stroke="currentColor" stroke-width="2.1" ' +
        'stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      "</span></a>";
  }).join("");
})();

/* ---------- 时代长河 ---------- */
var HP_ERAS = [
  { key: "1940", name: "1940-50s",  theme: "上古时代",  from: 1940, to: 1959 },
  { key: "1960", name: "1960-70s",  theme: "绿色王朝",  from: 1960, to: 1979 },
  { key: "1980", name: "1980-90s",  theme: "魔鸟争霸",  from: 1980, to: 1989 },
  { key: "1990", name: "1990-2000s", theme: "乔丹统治", from: 1990, to: 1999 },
  { key: "2000", name: "2000-10s",  theme: "群雄逐鹿",  from: 2000, to: 2009 },
  { key: "2010", name: "2010 至今", theme: "小球时代",  from: 2010, to: 2100 }
];

function hpSpan(p) {
  var min = 9999, max = 0;
  p.regular.concat(p.playoffs).forEach(function (r) {
    if (r[0] < min) min = r[0];
    if (r[0] > max) max = r[0];
  });
  return [min - 1, max];      /* 赛季跨年，起点减 1 */
}

(function hpEras() {
  var box = document.getElementById("hpEras");
  if (!box) return;

  var spans = {};
  NBA75.forEach(function (p) { spans[p.name] = hpSpan(p); });

  var html = '<div class="hp-line"></div>';
  HP_ERAS.forEach(function (e) {
    var hit = NBA75.filter(function (p) {
      var s = spans[p.name];
      return s[0] <= e.to && s[1] >= e.from;
    });
    var top = hit.slice().sort(function (a, b) {
      return b.total.regular.total_pts - a.total.regular.total_pts;
    }).slice(0, 2);

    html += '<a class="hp-era" href="players.html?era=' + e.key + '" ' +
            'title="查看 ' + e.name + ' 出场过的 ' + hit.length + ' 位球星">' +
      '<span class="hp-era-name">' + e.name + "</span>" +
      '<span class="hp-era-theme">' + e.theme + "</span>" +
      '<span class="hp-era-dot"></span>' +
      '<span class="hp-era-faces">' +
        top.map(function (p) {
          return '<img src="' + photoOf(p) + '" alt="' + p.cn + '" loading="lazy" decoding="async">';
        }).join("") +
      "</span>" +
      '<b class="hp-era-n">' + hit.length + "<small>位</small></b>" +
    "</a>";
  });
  box.innerHTML = html;
})();

/* ---------- 生涯场均之最 ---------- */
(function hpKings() {
  var box = document.getElementById("hpKings");
  if (!box) return;

  var cats = [
    { k: "pts", lb: "场均得分" },
    { k: "reb", lb: "场均篮板" },
    { k: "ast", lb: "场均助攻" },
    { k: "stl", lb: "场均抢断" },
    { k: "blk", lb: "场均盖帽" }
  ];

  box.innerHTML = cats.map(function (c) {
    var rank = NBA75.slice().sort(function (a, b) {
      return b.total.regular[c.k] - a.total.regular[c.k];
    });
    var king = rank[0], second = rank[1];
    return '<div class="hp-king" title="' + c.lb + "第 2 名：" + second.cn + " " +
             second.total.regular[c.k].toFixed(2) + '">' +
      '<span class="hp-k-tag">' + c.lb + "</span>" +
      '<img class="hp-k-img" src="' + photoOf(king) + '" alt="' + king.cn + '" loading="lazy" decoding="async">' +
      '<b class="hp-k-val">' + king.total.regular[c.k].toFixed(1) + "</b>" +
      '<span class="hp-k-name">' + king.cn + "</span>" +
      '<span class="hp-k-sub">次席 · ' + second.cn + " " + second.total.regular[c.k].toFixed(2) + "</span>" +
    "</div>";
  }).join("");
})();


/* ---------- 冠军图鉴：四项荣誉数字由数据实时汇总 ---------- */
(function hpHallStats() {
  var box = document.getElementById("hallStats");
  if (!box || typeof NBA75_HONORS === "undefined") return;
  var t = [0, 0, 0, 0];
  for (var k in NBA75_HONORS) {
    if (!NBA75_HONORS.hasOwnProperty(k)) continue;
    var v = NBA75_HONORS[k];
    for (var i = 0; i < 4; i++) t[i] += v[i];
  }
  var nums = box.querySelectorAll("b");
  for (var j = 0; j < nums.length && j < 4; j++) nums[j].textContent = t[j];
})();


/* ---------- 精彩视频：本地 1080P 文件，用原生 video 播放（无任何第三方界面） ---------- */
(function localPlayer() {
  var wrap = document.getElementById("biliWrap");
  var btn = document.getElementById("biliPlay");
  if (!wrap || !btn) return;

  /* 视频文件改过名就会 404，所以给一组候选文件名，按顺序自动往后找。
   * 以后重命名视频，只要把新名字加到这个数组最前面即可。 */
  var SOURCES = [
    "../images/media/video.mp4",
    "../images/media/moments-clean.mp4",
    "../images/media/moments.mp4"
  ];

  btn.addEventListener("click", function () {
    var v = document.createElement("video");
    v.className = "bili-video";
    var idx = 0;

    v.addEventListener("error", function () {
      idx++;
      if (idx < SOURCES.length) {          /* 换下一个候选文件名再试 */
        v.src = SOURCES[idx];
        v.load();
        return;
      }
      var tip = document.createElement("div");
      tip.className = "bili-err";
      tip.innerHTML = '视频加载失败：没找到 ' + SOURCES.join(" 或 ") +
        '，请确认文件放在 images/media/ 目录下。';
      wrap.appendChild(tip);
    });

    v.src = SOURCES[0];
    v.poster = "../images/bili-cover.jpg";
    v.controls = true;
    v.preload = "metadata";
    v.playsInline = true;
    v.setAttribute("controlsList", "nodownload");
    v.setAttribute("disablepictureinpicture", "false");
    wrap.innerHTML = "";
    wrap.appendChild(v);
    v.load();                       /* 显式触发元数据加载 */
    var pr = v.play();
    if (pr && pr.catch) pr.catch(function () {});
  });
})();
