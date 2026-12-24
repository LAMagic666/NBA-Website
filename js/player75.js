/* ============================================================
 * player75.js —— 75大巨星逐赛季数据查询
 * 知识点：DOM 操作、事件(onclick/onsubmit/onchange)、Array 方法、
 *        String 方法、Math、location.search(BOM)、动态表格生成
 * 依赖：data75.js(NBA75 / NBA75_META) + photos.js(NBA75_PHOTO)
 * ============================================================ */

var POS_CN = { PG: "控球后卫", SG: "得分后卫", SF: "小前锋", PF: "大前锋", C: "中锋" };
/* 年代筛选：按「生涯区间与时代区间是否有交集」归类，
   只要在该时代打过球就算——所以詹姆斯会同时出现在 2000-10s 和 2010 至今 */
var ERA_RANGE = {
  "1940": [1940, 1959], "1960": [1960, 1979], "1980": [1980, 1989],
  "1990": [1990, 1999], "2000": [2000, 2009], "2010": [2010, 2100]
};

/* 当前查看的球员与数据类别
   ⚠ 必须声明在 init() 之前：否则深链接(?p=)进入时，
   showDetail 先执行、随后这里的 null 赋值会把状态清空，
   导致点击「季后赛」报错、只能看到常规赛。 */
var curPlayer = null, curType = "regular", curSortCol = null, curAsc = false;
/* 行字段下标：0年份 1球队 2场次 3首发 4分钟 5FG 6FGA 7FG% 8三分 9三分A
   10三分% 11罚球 12罚球A 13罚球% 14前板 15后板 16篮板 17助攻 18抢断
   19盖帽 20失误 21犯规 22得分 */
var COLS = [
  ["赛季", 0], ["球队", 1], ["场次", 2], ["首发", 3], ["分钟", 4],
  ["投篮%", 7], ["三分", 8], ["三分%", 10], ["罚球%", 13],
  ["篮板", 16], ["助攻", 17], ["抢断", 18], ["盖帽", 19], ["失误", 20], ["犯规", 21], ["得分", 22]
];

function seasonLabel(y) { return y - 1 + "-" + String(y % 100).padStart(2, "0"); }
function tmName(code) {
  var t = NBA75_META.teams[code];
  return t ? t[1] : code;
}
function photoOf(p) {
  var f = NBA75_PHOTO[p.name];
  if (f) return "../images/" + f;
  return "../images/ball.svg";       /* 回退：篮球图标 */
}
function pct(x) { return (x * 100).toFixed(1) + "%"; }

/* 生涯区间：赛季数据里的年份是「赛季结束年」（1985 表示 1984-85 赛季），
   所以区间起点取 min-1，让跨年赛季在前后两个年代里都算“打过球” */
function careerSpan(p) {
  if (p._span) return p._span;
  var min = 9999, max = 0;
  p.regular.concat(p.playoffs).forEach(function (r) {
    if (r[0] < min) min = r[0];
    if (r[0] > max) max = r[0];
  });
  p._span = [min - 1, max];
  return p._span;
}

/* ---------- 初始化：URL 参数 ----------
   本文件同时服务两个页面：
   · players.html（二级：查询列表 + 页内快速预览）
   · player.html （三级：独立球员详情页，只有 #detail，没有搜索栏） */
(function init() {
  var form = document.getElementById("searchForm");
  if (form) {                                 /* players.html：列表页 */
    var q = new URLSearchParams(location.search);
    if (q.get("pos")) document.getElementById("pos").value = q.get("pos");
    if (q.get("era")) document.getElementById("era").value = q.get("era");
    if (q.get("kw")) document.getElementById("kw").value = q.get("kw");
    doSearch();
    if (q.get("p")) showDetail(q.get("p"));
  } else {                                    /* player.html：详情页 */
    var q2 = new URLSearchParams(location.search);
    var nm = q2.get("p") || q2.get("name");
    if (nm) { showDetail(nm); return; }
    var box = document.getElementById("detail");
    box.innerHTML =
      '<div class="panel" style="text-align:center;padding:36px">' +
      "<p>没有指定要查看的球员。请先到球员查询页挑选一位巨星。</p>" +
      '<p style="margin-top:14px"><a class="btn" href="players.html">→ 前往球员查询</a></p></div>';
  }
})();

/* ---------- 查询（表单提交 / 下拉变更触发） ---------- */
function doSearch(e) {
  if (e) e.preventDefault();
  var kw = document.getElementById("kw").value.trim().toLowerCase();
  var pos = document.getElementById("pos").value;
  var era = document.getElementById("era").value;
  var sort = document.getElementById("sort").value;

  var list = NBA75.filter(function (p) {
    if (pos && p.pos !== pos) return false;
    if (era) {
      var range = ERA_RANGE[era] || [0, 9999];
      var span = careerSpan(p);                 /* 生涯区间 */
      /* 时代区间与生涯区间有交集才算（跨时代球星会出现在多个时代里） */
      if (span[1] < range[0] || span[0] > range[1]) return false;
    }
    if (kw) {
      var hay = (p.name + " " + p.cn + " " + p.pos + " " + p.teams.map(tmName).join("")).toLowerCase();
      if (hay.indexOf(kw) === -1) return false;
    }
    return true;
  });

  list.sort(function (a, b) {
    if (sort === "name") return a.name < b.name ? -1 : 1;
    if (sort === "seasons") return b.regular.length - a.regular.length;
    if (sort === "ppg") return b.total.regular.pts - a.total.regular.pts;
    return b.total.regular.total_pts - a.total.regular.total_pts;
  });

  var grid = document.getElementById("grid");
  grid.innerHTML = "";
  document.getElementById("resultTip").innerHTML =
    "共找到 <b class='hl'>" + list.length + "</b> 位巨星（点击卡片查看逐赛季数据）" +
    (era ? "　·　当前为「在该时代出场过」的筛选，跨时代球星会重复出现" : "");

  list.forEach(function (p) { grid.appendChild(cardOf(p)); });
  return false;
}
function resetSearch() {
  setTimeout(function () {
    document.getElementById("pos").value = "";
    document.getElementById("era").value = "";
    /* 三个下拉换成了自定义控件，重置后要手动刷新显示的文字 */
    if (window.syncSelectUI) window.syncSelectUI();
    doSearch();
  }, 0);
}

/* ---------- 球员卡片 ---------- */
function cardOf(p) {
  var fig = document.createElement("figure");
  fig.className = "pl-card";
  fig.onclick = function () { showDetail(p.name); };
  fig.innerHTML =
    '<div class="pl-card-photo">' +
      '<img src="' + photoOf(p) + '" alt="' + p.cn + ' 照片" loading="lazy" decoding="async">' +
      '<span class="pl-card-era">' + careerSpan(p)[0] + '–' + careerSpan(p)[1] + '</span>' +
    '</div>' +
    '<div class="pl-card-body">' +
      '<b class="pl-name">' + p.cn + '</b>' +
      '<i class="pl-en">' + p.name + '</i>' +
      '<p class="pl-meta">' +
        '<span class="pl-pos">' + POS_CN[p.pos] + '</span>' +
        '<span class="pl-pts">' + (p.total.regular ? p.total.regular.total_pts.toLocaleString() : "—") + ' 分</span>' +
      '</p>' +
    '</div>';
  return fig;
}

/* ---------- 球员详情 ---------- */
function showDetail(name) {
  var p = null, pi = -1;
  for (var i = 0; i < NBA75.length; i++)
    if (NBA75[i].name === name) { p = NBA75[i]; pi = i; break; }
  /* isList：players.html 有 #grid（列表页）；player.html 没有（独立详情页） */
  var isList = !!document.getElementById("grid");
  var box = document.getElementById("detail");
  if (!p) {
    if (!isList && box) {                       /* 详情页上找不到人：给提示而不是白屏 */
      box.style.display = "block";
      box.innerHTML =
        '<div class="panel" style="text-align:center;padding:36px">' +
        "<p>没有找到这位球员 😢 名字可能拼写有误。</p>" +
        '<p style="margin-top:14px"><a class="btn" href="players.html">← 返回球员查询</a></p></div>';
      document.title = "球员不存在 - NBA Legendary Data Center";
    }
    return;
  }
  curPlayer = p; curType = "regular";
  box.style.display = "block";
  if (isList) document.getElementById("grid").style.display = "none";

  /* 返回按钮：列表页是「收起详情」，详情页是「回到查询页」；
     列表页额外给一个「查看完整球员页」入口，指向三级页面 */
  var backBtn = isList
    ? '<button class="btn btn-w" onclick="backToList()">← 返回列表</button> ' +
      '<a class="btn" href="player.html?p=' + encodeURIComponent(p.name) + '">查看完整球员页 →</a>'
    : '<a class="btn btn-w" href="players.html">← 返回球员查询</a>';

  if (!isList) {                                /* 详情页：更新标题与面包屑 */
    document.title = p.cn + " · 球员详情 - NBA Legendary Data Center";
    var crumb = document.getElementById("crumbName");
    if (crumb) crumb.innerHTML = "<b>" + p.cn + "</b>";
  }

  var reg = p.total.regular, po = p.total.playoffs;
  var teamsCn = p.teams.map(tmName).join(" / ");
  box.innerHTML =
    backBtn +
    '<div class="detail-head">' +
      '<figure class="detail-photo"><img src="' + photoOf(p) + '" alt="' + p.cn + ' 真实照片"></figure>' +
      '<div class="detail-info">' +
        "<h3>" + p.cn + " <small>" + p.name + "</small></h3>" +
        '<p><b>' + POS_CN[p.pos] + "</b> ｜ 生涯 " + p.era +
            " ｜ 效力球队：" + (teamsCn || "—") + "</p>" +
        '<div class="career-cards">' +
          cc(reg ? reg.g : "-", "出场") + cc(reg ? reg.pts : "-", "场均得分") +
          cc(reg ? reg.reb : "-", "场均篮板") + cc(reg ? reg.ast : "-", "场均助攻") +
          cc(reg ? reg.total_pts.toLocaleString() : "-", "生涯总得分") +
          cc(po ? po.pts : "—", "季后场均") +
        "</div>" +
      "</div>" +
    "</div>" +
    '<div class="tabbar">' +
      '<button id="tab-r" class="btn" onclick="switchType(\'regular\')">常规赛（' + p.regular.length + "）</button>" +
      '<button id="tab-p" class="btn btn-w" onclick="switchType(\'playoffs\')">季后赛（' + p.playoffs.length + "）</button>" +
    "</div>" +
    '<div id="chart-box" class="panel"></div>' +
    '<div id="table-box" class="table-scroll panel"></div>' +
    /* 详情页底部：上一位 / 下一位巨星，方便连续浏览（页间互链） */
    (isList ? "" :
      '<div class="p-pn">' +
        '<a class="btn btn-w" href="player.html?p=' +
          encodeURIComponent(NBA75[(pi - 1 + NBA75.length) % NBA75.length].name) + '">← ' +
          NBA75[(pi - 1 + NBA75.length) % NBA75.length].cn + '</a>' +
        '<a class="btn btn-w" href="player.html?p=' +
          encodeURIComponent(NBA75[(pi + 1) % NBA75.length].name) + '">' +
          NBA75[(pi + 1) % NBA75.length].cn + ' →</a>' +
      "</div>");
  switchType("regular");
  if (isList) box.scrollIntoView({ behavior: "smooth" });
}

function cc(v, label) {
  return '<div class="cc"><b>' + v + "</b><span>" + label + "</span></div>";
}

function backToList() {
  document.getElementById("detail").style.display = "none";
  var grid = document.getElementById("grid");
  if (grid) grid.style.display = "";
}

/* ---------- 常规赛 / 季后赛切换（事件） ---------- */
function switchType(t) {
  curType = t;
  var tr = document.getElementById("tab-r"), tp = document.getElementById("tab-p");
  if (t === "regular") {
    tr.className = "btn"; tp.className = "btn btn-w";
  } else {
    tr.className = "btn btn-w"; tp.className = "btn";
  }
  renderChart();
  renderTable();
}

/* ---------- 逐赛季数据表（动态表格 + 隔行变色 + 表头点击排序） ---------- */
function renderTable() {
  var rows = curPlayer[curType].slice();
  var html = '<table class="data-table season-table" id="seasonTable">' +
    "<caption>" + curPlayer.cn + " 逐赛季" +
    (curType === "regular" ? "常规赛" : "季后赛") + "场均数据</caption><thead><tr>";
  COLS.forEach(function (c, i) {
    html += "<th onclick='sortSeason(" + i + ")' title='点击排序'>" + c[0] +
            (curSortCol === i ? (curAsc ? " ▲" : " ▼") : "") + "</th>";
  });
  html += "</tr></thead><tbody>";
  if (!rows.length) {
    html += '<tr><td colspan="' + COLS.length + '" style="text-align:center;color:#888;">' +
            "该球员的季后赛逐场数据暂未被数据源收录 😢</td></tr>";
  }
  rows.forEach(function (r, idx) {
    html += "<tr" + (idx % 2 ? ' class="alt"' : "") + ">";
    COLS.forEach(function (c) {
      var i = c[1], v = r[i];
      if (i === 0) v = seasonLabel(r[0]);
      else if (i === 1) v = tmName(r[1]);
      else if (i === 7 || i === 10 || i === 13) v = pct(v);
      else if (typeof v === "number") v = Math.round(v * 10) / 10;
      else v = v || "—";
      html += "<td>" + v + "</td>";
    });
    html += "</tr>";
  });
  html += "</tbody></table>";
  document.getElementById("table-box").innerHTML = html;
}

function sortSeason(col) {
  var fi = COLS[col][1];
  if (curSortCol === col) curAsc = !curAsc; else { curSortCol = col; curAsc = true; }
  curPlayer[curType].sort(function (a, b) {
    var x = a[fi], y = b[fi];
    if (fi === 1) { x = tmName(x); y = tmName(y); }
    if (x < y) return curAsc ? -1 : 1;
    if (x > y) return curAsc ? 1 : -1;
    return 0;
  });
  renderTable();
}

/* ---------- 赛季得分柱状图（SVG 动态绘制） ---------- */
function renderChart() {
  var rows = curPlayer[curType];
  if (!rows.length) {
    document.getElementById("chart-box").innerHTML = "";
    return;
  }
  var w = 640, h = 220, pad = 40;
  var pts = rows.map(function (r) { return r[22]; });
  var max = Math.max.apply(null, pts) * 1.15;
  var bw = Math.min(26, (w - pad * 2) / rows.length - 3);
  var svg = '<svg viewBox="0 0 ' + w + " " + h + '" class="pts-chart" role="img">';
  svg += "<text x='" + pad + "' y='20' font-size='13' fill='#0d1b3e'>" +
         curPlayer.cn + (curType === "regular" ? " 常规赛" : " 季后赛") + "逐赛季场均得分</text>";
  for (var g = 0; g <= 4; g++) {                    /* 网格线 */
    var gy = h - pad - (h - pad * 2) * g / 4;
    var label = (max * g / 4).toFixed(1);
    svg += "<line x1='" + pad + "' y1='" + gy + "' x2='" + (w - pad) + "' y2='" + gy +
           "' stroke='#dfe6f2'/>" +
           "<text x='4' y='" + (gy + 4) + "' font-size='10' fill='#8a94ab'>" + label + "</text>";
  }
  rows.forEach(function (r, i) {
    var bh = (h - pad * 2) * r[22] / max;
    var x = pad + 6 + i * ((w - pad * 2) / rows.length);
    var y = h - pad - bh;
    svg += "<rect x='" + x + "' y='" + y + "' width='" + bw + "' height='" + bh +
           "' rx='2' fill='" + (curType === "regular" ? "#1d4ed8" : "#f5a623") +
           "'><title>" + seasonLabel(r[0]) + "：" + r[22] + " 分</title></rect>";
    if (rows.length <= 22)
      svg += "<text x='" + (x + bw / 2) + "' y='" + (h - pad + 14) +
             "' font-size='9' fill='#8a94ab' text-anchor='middle'>" +
             ("'" + String(r[0] % 100)) + "</text>";
  });
  svg += "</svg>";
  document.getElementById("chart-box").innerHTML = svg;
}

/* ============================================================
 * 搜索建议面板（替代浏览器原生 datalist）
 * 行为：输入框获得焦点/输入时浮现；鼠标在搜索区移动时面板跟随光标；
 *      鼠标进入面板即“冻结”位置（否则点不到）；移开输入框与面板则自动收起。
 * 知识点：DOM 创建与事件流、mousemove 坐标、getBoundingClientRect、
 *        requestAnimationFrame 配合的节流、事件冒泡
 * ============================================================ */
(function searchSuggest() {
  var input = document.getElementById("kw");
  var form = document.getElementById("searchForm");
  if (!input || !form) return;

  var box = document.createElement("div");
  box.className = "sug";
  document.body.appendChild(box);

  var opened = false;      /* 面板是否显示 */
  var frozen = false;      /* 鼠标进入面板后冻结位置 */
  var typed = "";          /* 用户真正输入的内容（悬停预览时临时改写输入框，要靠它还原） */
  var openAt = 0;          /* 打开时刻：滚动的头 250ms 不响应，避免聚焦时的自动滚动误关 */
  var hideTimer = null;
  var pointer = { x: 0, y: 0 };

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  /* 按关键字筛人；空关键字时给“热门”（按生涯总分取前 8） */
  function match(kw) {
    kw = (kw || "").trim().toLowerCase();
    var list = NBA75.filter(function (p) {
      if (!kw) return true;
      var hay = (p.name + " " + p.cn + " " + POS_CN[p.pos] + " " +
                 p.teams.map(tmName).join(" ")).toLowerCase();
      return hay.indexOf(kw) !== -1;
    });
    list.sort(function (a, b) {
      return b.total.regular.total_pts - a.total.regular.total_pts;
    });
    return list.slice(0, 8);
  }

  function render(kw) {
    var list = match(kw);
    if (!list.length) { hide(); return; }
    var html = "";
    for (var i = 0; i < list.length; i++) {
      var p = list[i], t = p.total.regular;
      html += '<button type="button" class="sug-item" data-name="' + esc(p.name) + '">' +
        '<img class="sug-photo" src="' + photoOf(p) + '" alt="">' +
        '<span class="sug-main"><b>' + esc(p.cn) + '</b><i>' + esc(p.name) + '</i></span>' +
        '<span class="sug-meta">' + esc(POS_CN[p.pos]) + '<br>' +
          (t ? t.pts + " 分" : "—") + '</span></button>';
    }
    box.innerHTML = html;
    open();
  }

  /* 把面板放到 (x, y) 附近，并保证不出视口 */
  function place(x, y) {
    var r = input.getBoundingClientRect();
    /* 指针在搜索栏内时，改为落到整条搜索栏下方：
       既不挡输入框，也不压住同一行的“位置/年代/排序”下拉框 */
    var f = form.getBoundingClientRect();
    if (x > f.left - 8 && x < f.right + 8 && y > f.top - 8 && y < f.bottom + 8) {
      x = r.left; y = f.bottom + 4;
    }
    var w = box.offsetWidth || 300, h = box.offsetHeight || 200;
    var left = Math.min(x + 14, window.innerWidth - w - 10);
    var top = Math.min(y + 14, window.innerHeight - h - 10);
    box.style.left = Math.max(8, left) + "px";
    box.style.top = Math.max(8, top) + "px";
  }

  function open() {
    if (!opened) { opened = true; box.classList.add("on"); openAt = Date.now(); }
    if (!frozen) {
      if (pointer.x || pointer.y) place(pointer.x, pointer.y);
      else {
        var r = input.getBoundingClientRect();
        place(r.left, r.bottom);
      }
    }
  }

  function hide() {
    opened = false; frozen = false;
    box.classList.remove("on");
    input.value = typed;          /* 收起时把悬停预览还原成用户真正输入的内容 */
  }

  function later(fn, ms) {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(fn, ms);
  }

  /* 输入：实时过滤（同时记住“真实输入”，供预览还原） */
  input.addEventListener("input", function () {
    typed = input.value;
    frozen = false;
    render(typed);
  });

  /* 获得焦点：空值时展示热门 8 人 */
  input.addEventListener("focus", function () {
    typed = input.value;
    render(typed);
  });

  /* 鼠标移进输入框即浮现（不用先点击），移开由 mouseleave 收起 */
  var hoverTimer = null;
  input.addEventListener("mouseenter", function () {
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(function () { if (!opened) render(input.value); }, 120);
  });
  input.addEventListener("mouseleave", function () { clearTimeout(hoverTimer); });

  /* 鼠标在搜索区内移动 → 面板跟着光标（这就是“跟着鼠标停的位置显示”） */
  form.addEventListener("mousemove", function (e) {
    pointer.x = e.clientX; pointer.y = e.clientY;
    if (opened && !frozen) place(pointer.x, pointer.y);
  });

  /* 鼠标离开搜索区：短暂延时再收，给“从输入框移到面板”留出通道 */
  form.addEventListener("mouseleave", function () { later(function () { hide(); }, 320); });

  box.addEventListener("mouseenter", function () {
    clearTimeout(hideTimer);
    frozen = true;                 /* 进入面板就固定，避免面板追着鼠标跑 */
  });
  box.addEventListener("mouseleave", function () {
    input.value = typed;           /* 彻底离开面板：还原关键字 */
    if (document.activeElement !== input) later(function () { hide(); }, 160);
    else frozen = false;
  });

  /* ---------- 悬停预览：鼠标落在某个人名上，关键字框随之显示他；移开就还原 ---------- */
  function inputIndexOf(name) {
    for (var i = 0; i < NBA75.length; i++) if (NBA75[i].name === name) return i;
    return -1;
  }
  box.addEventListener("mouseover", function (e) {
    var item = e.target.closest(".sug-item");
    if (!item) return;
    var i = inputIndexOf(item.getAttribute("data-name"));
    if (i > -1) input.value = NBA75[i].cn;
  });
  box.addEventListener("mouseout", function (e) {
    var item = e.target.closest(".sug-item");
    if (!item) return;
    /* 移动到同一条目的子元素上不算“离开” */
    var to = e.relatedTarget && e.relatedTarget.closest
      ? e.relatedTarget.closest(".sug-item") : null;
    if (to !== item) input.value = typed;
  });

  /* 选中一条建议 */
  box.addEventListener("mousedown", function (e) {
    e.preventDefault();            /* 阻止输入框失焦，否则面板先消失、点不中 */
    var item = e.target.closest(".sug-item");
    if (!item) return;
    var i = inputIndexOf(item.getAttribute("data-name"));
    if (i > -1) {
      input.value = NBA75[i].cn;
      typed = NBA75[i].cn;         /* 这次是“真的选定了”，不再是预览 */
    }
    hide();
    doSearch();
  });

  /* 失焦 / Esc / 点空白处 → 收起 */
  input.addEventListener("blur", function () { later(function () { hide(); }, 160); });
  form.addEventListener("submit", function () { typed = input.value; hide(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") hide();
  });
  document.addEventListener("click", function (e) {
    if (e.target !== input && !box.contains(e.target)) hide();
  });

  /* 页面滚动 → 立即收起：
     面板是 position:fixed，滚页面时会一直浮在原地挡内容；
     但忽略刚打开的头 250ms，避免聚焦输入框时的自动滚动把它误关。 */
  window.addEventListener("scroll", function () {
    if (!opened) return;
    if (Date.now() - openAt < 250) return;
    hide();
  }, { passive: true });

  /* 在面板内部滚轮滚动时不要连带把页面滚走 */
  box.addEventListener("wheel", function (e) { e.stopPropagation(); }, { passive: true });
})();
