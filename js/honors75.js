/* ============================================================
 * honors75.js —— 荣誉殿堂页逻辑
 * 数据：honors_data.js（NBA75_HONORS）
 *       + data75.js（NBA75 球员资料 / 照片）
 * 功能：顶部总计数字滚动、焦点球员陈列、四大榜单、荣誉墙排序与切换
 * ============================================================ */

/* ---------- 矢量图标（全部内联 SVG，非 emoji） ---------- */
var HN_ICON = {
  /* 冠军戒指：戒圈 + 顶端钻石 */
  ring:
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<ellipse cx="12" cy="15.4" rx="6.2" ry="5.1" stroke="currentColor" stroke-width="2.4"/>' +
      '<path d="M12 2.4l3 4.2h-6l3-4.2z" fill="currentColor"/>' +
      '<path d="M9 6.6h6l-.9 2.1H9.9L9 6.6z" fill="currentColor" opacity=".5"/>' +
      '<path d="M12 8.7v5.6" stroke="currentColor" stroke-width="1.1" opacity=".45"/>' +
    '</svg>',
  /* 常规赛 MVP：奖杯 */
  mvp:
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M7.2 2.8h9.6v5.4a4.8 4.8 0 0 1-9.6 0V2.8z" fill="currentColor"/>' +
      '<path d="M7.2 4.4H4.7a3.4 3.4 0 0 0 3.4 3.4M16.8 4.4h2.5a3.4 3.4 0 0 1-3.4 3.4" ' +
        'stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' +
      '<path d="M12 13.2v3.6" stroke="currentColor" stroke-width="1.8"/>' +
      '<rect x="7.4" y="16.6" width="9.2" height="2" rx="1" fill="currentColor"/>' +
      '<rect x="5.8" y="19.2" width="12.4" height="2.4" rx="1.2" fill="currentColor"/>' +
    '</svg>',
  /* 总决赛 FMVP：奖章 */
  fmvp:
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M8.2 2.2l3.1 5.2M15.8 2.2l-3.1 5.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
      '<circle cx="12" cy="14.2" r="6.4" stroke="currentColor" stroke-width="2.1"/>' +
      '<path d="M12 10.6l1.55 3.15 3.45.5-2.5 2.45.6 3.45L12 18.6l-3.1 1.6.6-3.45-2.5-2.45 3.45-.5L12 10.6z" fill="currentColor"/>' +
    '</svg>',
  /* 全明星：五角星 */
  star:
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M12 2.4l2.95 6.02 6.63.93-4.82 4.66 1.16 6.6L12 17.5l-5.92 3.11 1.16-6.6L2.42 9.35l6.63-.93L12 2.4z" ' +
        'fill="currentColor"/>' +
    '</svg>',
  /* 大号奖杯（英雄区装饰） */
  trophy:
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M6.6 2.6h10.8v6.1a5.4 5.4 0 0 1-10.8 0V2.6z" fill="currentColor"/>' +
      '<path d="M6.6 4.2H3.9a3.9 3.9 0 0 0 3.9 3.9M17.4 4.2h2.7a3.9 3.9 0 0 1-3.9 3.9" ' +
        'stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M12 14.1v4.2" stroke="currentColor" stroke-width="1.7"/>' +
      '<path d="M7.6 18.3h8.8c.7 0 1.2.5 1.2 1.2v1.7H6.4v-1.7c0-.7.5-1.2 1.2-1.2z" fill="currentColor"/>' +
    '</svg>'
};

var HN_KEY = [
  { k: "ring", lb: "总冠军",       en: "CHAMPIONSHIPS",     icon: "ring", board: "总冠军戒指" },
  { k: "mvp",  lb: "常规赛 MVP",   en: "REGULAR SEASON MVP", icon: "mvp",  board: "常规赛 MVP" },
  { k: "fmvp", lb: "总决赛 MVP",   en: "FINALS MVP",         icon: "fmvp", board: "总决赛 MVP" },
  { k: "star", lb: "全明星",       en: "ALL-STAR",           icon: "star", board: "全明星入选" }
];

/* ---------- 组装数据 ---------- */
var HN_DATA = NBA75.map(function (p) {
  var h = NBA75_HONORS[p.name] || [0, 0, 0, 0];
  return {
    p: p,
    ring: h[0], mvp: h[1], fmvp: h[2], star: h[3],
    score: h[0] * 3 + h[1] * 4 + h[2] * 3 + h[3] * 1
  };
});

/* 按荣誉值排序，得到每个人的名次 */
var HN_RANKED = HN_DATA.slice().sort(function (a, b) {
  return b.score - a.score || b.ring - a.ring || b.mvp - a.mvp || a.p.name.localeCompare(b.p.name);
});
HN_RANKED.forEach(function (d, i) { d.rank = i + 1; });

function hnPhoto(p) {
  var f = NBA75_PHOTO[p.name];
  return f ? "../images/" + f : "../images/ball.svg";
}
function hnFind(key) {                     /* key = 英文名 或 中文名 */
  for (var i = 0; i < HN_DATA.length; i++) {
    if (HN_DATA[i].p.name === key || HN_DATA[i].p.cn === key) return HN_DATA[i];
  }
  return null;
}
var HN_POS = { PG: "控球后卫", SG: "得分后卫", SF: "小前锋", PF: "大前锋", C: "中锋" };

/* ---------- 顶部图标与数字滚动 ---------- */
function mountIcons() {
  var nodes = document.querySelectorAll("[data-icon]");
  for (var i = 0; i < nodes.length; i++) {
    var k = nodes[i].getAttribute("data-icon");
    if (HN_ICON[k]) nodes[i].innerHTML = HN_ICON[k];
  }
}
function countUpAll() {
  var nums = document.querySelectorAll(".hn-num");
  var start = null;
  function step(ts) {
    if (!start) start = ts;
    var prog = Math.min((ts - start) / 1400, 1);
    var ease = 1 - Math.pow(1 - prog, 3);
    for (var i = 0; i < nums.length; i++) {
      var to = parseInt(nums[i].getAttribute("data-to"), 10);
      nums[i].innerHTML = Math.floor(to * ease).toLocaleString();
    }
    if (prog < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* ---------- 焦点球员陈列 ---------- */
var HN_CUR = null;

function renderStage(d, animate) {
  HN_CUR = d;
  var p = d.p;

  var photo = document.getElementById("hnPhoto");
  photo.src = hnPhoto(p);
  photo.alt = p.cn + " 照片";

  document.getElementById("hnName").textContent = p.cn;
  document.getElementById("hnEn").textContent = p.name;
  document.getElementById("hnMeta").innerHTML =
    HN_POS[p.pos] + " ｜ 生涯 " + p.era + " ｜ " + p.teams.map(function (c) {
      var t = NBA75_META.teams[c];
      return t ? t[1] : c;
    }).join(" / ");
  document.getElementById("hnRank").textContent = "NO." + d.rank;

  /* 四格荣誉 */
  var cells = document.getElementById("hnCells");
  cells.innerHTML = "";
  HN_KEY.forEach(function (k, i) {
    var v = d[k.k];
    var el = document.createElement("div");
    el.className = "hn-cell" + (v > 0 ? " has" : " zero");
    el.innerHTML =
      '<span class="hn-c-ico">' + HN_ICON[k.icon] + "</span>" +
      '<b class="hn-c-n" data-v="' + v + '">0</b>' +
      '<span class="hn-c-lb">' + k.lb + "</span>" +
      '<span class="hn-c-en">' + k.en + "</span>";
    cells.appendChild(el);
  });

  /* 戒指带 */
  var ringBox = document.getElementById("hnRings");
  if (d.ring > 0) {
    var html = "";
    for (var i = 0; i < d.ring; i++) {
      html += '<span style="display:inline-flex;animation-delay:' + (i * 60) + 'ms">' +
              HN_ICON.ring + "</span>";
    }
    ringBox.innerHTML = html;
  } else {
    ringBox.innerHTML = '<span class="hn-noring">生涯未能夺冠 —— 但伟大不止于戒指</span>';
  }

  if (animate) {
    var stage = document.getElementById("hnStage");
    stage.classList.remove("hn-fade");
    void stage.offsetWidth;          /* 触发重绘，重启动画 */
    stage.classList.add("hn-fade");
    animateCells();
  } else {
    var ns = cells.querySelectorAll(".hn-c-n");
    for (var j = 0; j < ns.length; j++) ns[j].textContent = ns[j].getAttribute("data-v");
  }
}

/* 四格数字从 0 跳到目标值 */
function animateCells() {
  var nodes = document.getElementById("hnCells").querySelectorAll(".hn-c-n");
  var start = null;
  function step(ts) {
    if (!start) start = ts;
    var prog = Math.min((ts - start) / 620, 1);
    var ease = 1 - Math.pow(1 - prog, 3);
    for (var i = 0; i < nodes.length; i++) {
      var to = parseInt(nodes[i].getAttribute("data-v"), 10);
      nodes[i].textContent = Math.round(to * ease);
    }
    if (prog < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* ---------- 四大榜单 ---------- */
function renderBoards() {
  var box = document.getElementById("hnBoards");
  var html = "";
  HN_KEY.forEach(function (k) {
    var list = HN_DATA.slice().sort(function (a, b) {
      return b[k.k] - a[k.k] || b.score - a.score;
    }).slice(0, 6);

    html += '<div class="hn-board b-' + k.k + '">' +
      "<h4><span class='ico'>" + HN_ICON[k.icon] + "</span>" + k.board + "</h4>";
    list.forEach(function (d, i) {
      html += '<div class="hn-brow' + (i === 0 ? " first" : "") + '">' +
        '<span class="rk">' + (i + 1) + "</span>" +
        '<span class="nm">' + d.p.cn + "</span>" +
        '<span class="vv">' + d[k.k] + "</span>" +
      "</div>";
    });
    html += "</div>";
  });
  box.innerHTML = html;
}

/* ---------- 荣誉墙 ---------- */
var HN_SORT = "score";

function sortWall() {
  var arr = HN_DATA.slice();
  if (HN_SORT === "score") {
    arr.sort(function (a, b) { return b.score - a.score || b.ring - a.ring; });
  } else {
    arr.sort(function (a, b) { return b[HN_SORT] - a[HN_SORT] || b.score - a.score; });
  }
  return arr;
}

function renderWall() {
  var wall = document.getElementById("hnWall");
  var list = sortWall();
  var html = "";
  list.forEach(function (d, i) {
    var p = d.p;
    var cls = i === 0 ? " top1" : i === 1 ? " top2" : i === 2 ? " top3" : "";
    var medal = i < 3 ? '<span class="medal">' + (i + 1) + "</span>" : "";
    html += '<div class="hn-card' + cls + '" data-name="' + p.name + '" ' +
            'style="animation-delay:' + Math.min(i * 8, 320) + 'ms">' +
      medal +
      '<img src="' + hnPhoto(p) + '" alt="' + p.cn + '" loading="lazy" decoding="async" title="' + p.cn + '">' +
      '<span class="hn-card-nm">' + p.cn + "</span>" +
      '<span class="hn-cards-en">' + p.name + "</span>" +
      '<div class="hn-chips">';
    HN_KEY.forEach(function (k) {
      var v = d[k.k];
      html += '<span class="hn-chip' + (v > 0 ? " has" : " z") + '" title="' +
              k.lb + "：" + v + '">' +
              HN_ICON[k.icon] + "<b>" + v + "</b></span>";
    });
    html += "</div></div>";
  });
  wall.innerHTML = html;

  var cards = wall.querySelectorAll(".hn-card");
  for (var i = 0; i < cards.length; i++) {
    cards[i].onclick = function () {
      var d = hnFind(this.getAttribute("data-name"));
      if (!d) return;
      renderStage(d, true);
      document.getElementById("hnStage").scrollIntoView({ behavior: "smooth", block: "center" });
      try { history.replaceState(null, "", "honors.html?p=" + encodeURIComponent(d.p.name)); } catch (e) {}
    };
  }
}

/* ---------- 排序按钮 ---------- */
function bindSort() {
  var btns = document.querySelectorAll(".hn-sort");
  for (var i = 0; i < btns.length; i++) {
    btns[i].onclick = function () {
      HN_SORT = this.getAttribute("data-sort");
      for (var j = 0; j < btns.length; j++) btns[j].className = "hn-sort";
      this.className = "hn-sort on";
      renderWall();
    };
  }
}

/* ---------- 初始化 ---------- */
/* 顶部四个总计由数据实时汇总，杜绝硬编码与数据脱节 */
function sumHonors() {
  var t = { ring: 0, mvp: 0, fmvp: 0, star: 0 };
  HN_DATA.forEach(function (d) {
    t.ring += d.ring; t.mvp += d.mvp; t.fmvp += d.fmvp; t.star += d.star;
  });
  return t;
}
function applyTotals() {
  var t = sumHonors();
  var nums = document.querySelectorAll(".hn-num");
  for (var i = 0; i < HN_KEY.length && i < nums.length; i++) {
    nums[i].setAttribute("data-to", t[HN_KEY[i].k]);
  }
  return t;
}

(function initHonors() {
  mountIcons();
  applyTotals();
  countUpAll();
  renderBoards();
  bindSort();
  renderWall();

  var q = new URLSearchParams(location.search);
  var d = hnFind(q.get("p")) || HN_RANKED[0];
  renderStage(d, false);
})();
