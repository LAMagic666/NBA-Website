/* ============================================================
 * compare75.js —— 球员对比页
 * 功能：双人选择（可搜索）/ 交换 / 随机 / 11 项指标双向条形对比 /
 *       生涯场均得分双折线图 / 累计数据对照表 / 自动结论
 * 依赖：data75.js（NBA75）、photos.js（NBA75_PHOTO）
 * ============================================================ */

var CMP_POS = { PG: "控球后卫", SG: "得分后卫", SF: "小前锋", PF: "大前锋", C: "中锋" };
var CMP_COLOR = { A: "#1d4ed8", B: "#f5a623" };

var CMP_STATE = { A: null, B: null };

/* 对比的 11 项指标（全部取自生涯常规赛汇总） */
var CMP_METRICS = [
  { k: "pts",       label: "场均得分",   fmt: 1 },
  { k: "reb",       label: "场均篮板",   fmt: 1 },
  { k: "ast",       label: "场均助攻",   fmt: 1 },
  { k: "stl",       label: "场均抢断",   fmt: 1 },
  { k: "blk",       label: "场均盖帽",   fmt: 1 },
  { k: "tov",       label: "场均失误",   fmt: 1, lowerBetter: true, quiet: true },
  { k: "fgp",       label: "投篮命中率", pct: true },
  { k: "tpp",       label: "三分命中率", pct: true },
  { k: "ftp",       label: "罚球命中率", pct: true },
  { k: "g",         label: "生涯出场",   fmt: 0, comma: true },
  { k: "total_pts", label: "生涯总得分", fmt: 0, comma: true }
];

/* ---------- 小工具 ---------- */
function cmpFind(v) {
  if (!v) return null;
  for (var i = 0; i < NBA75.length; i++) {
    if (NBA75[i].name === v || NBA75[i].cn === v) return NBA75[i];
  }
  return null;
}
function cmpPhoto(p) {
  var f = NBA75_PHOTO[p.name];
  return f ? "../images/" + f : "../images/ball.svg";
}
function cmpTm(code) {
  var t = NBA75_META.teams[code];
  return t ? t[1] : code;
}
function cmpTeams(p, limit) {
  var arr = p.teams.map(cmpTm);
  if (limit && arr.length > limit) return arr.slice(0, limit).join(" / ") + " 等 " + arr.length + " 队";
  return arr.join(" / ") || "—";
}
function cmpSeason(y) { return (y - 1) + "-" + String(y % 100).padStart(2, "0"); }
function cmpNum(v, m) {
  if (v === null || v === undefined || isNaN(v)) return "—";
  if (m.pct) return (v * 100).toFixed(1) + "%";
  if (m.fmt === 0) return m.comma ? Number(v).toLocaleString() : String(v);
  return Number(v).toFixed(1);
}
/* 返回值：-1 表示 A 更好，1 表示 B 更好，0 表示持平 */
function cmpBetter(a, b, m) {
  var x = a[m.k], y = b[m.k];
  if (x === y) return 0;
  var aWin = m.lowerBetter ? x < y : x > y;
  return aWin ? -1 : 1;
}

/* ============================================================
 * 一、选择区
 * ============================================================ */
function slotRoot(side) { return document.getElementById("slot" + side); }

function renderSlot(side) {
  var root = slotRoot(side), p = CMP_STATE[side];
  var img = root.querySelector(".slot-photo");
  var nameEl = root.querySelector(".slot-name");
  var enEl = root.querySelector(".slot-en");
  var metaEl = root.querySelector(".slot-meta");
  if (!p) {
    img.src = "../images/ball.svg";
    nameEl.textContent = "选择球员";
    enEl.textContent = "点击下方按钮挑一位";
    metaEl.textContent = "—";
    return;
  }
  img.src = cmpPhoto(p);
  img.alt = p.cn + " 照片";
  nameEl.textContent = p.cn;
  enEl.textContent = p.name;
  metaEl.textContent = CMP_POS[p.pos] + " · 生涯 " + p.era + " · " + cmpTeams(p, 3);
}

function openMenu(side) {
  closeMenus();
  var root = slotRoot(side);
  var menu = root.querySelector(".slot-menu");
  var search = root.querySelector(".slot-search");
  menu.hidden = false;
  search.value = "";
  buildList(side, "");
  setTimeout(function () { search.focus(); }, 30);
}
function closeMenus() {
  ["A", "B"].forEach(function (s) {
    var m = slotRoot(s).querySelector(".slot-menu");
    if (m) m.hidden = true;
  });
}

function buildList(side, kw) {
  var list = slotRoot(side).querySelector(".slot-list");
  var q = (kw || "").trim().toLowerCase();
  var hits = NBA75.filter(function (p) {
    if (!q) return true;
    var hay = (p.cn + " " + p.name + " " + CMP_POS[p.pos] + " " +
               p.teams.map(cmpTm).join(" ")).toLowerCase();
    return hay.indexOf(q) >= 0;
  });
  list.innerHTML = "";
  if (!hits.length) {
    list.innerHTML = '<li class="slot-empty" style="display:block;cursor:default">没有找到匹配的球员，换个关键字试试</li>';
    return;
  }
  hits.forEach(function (p) {
    var li = document.createElement("li");
    if (CMP_STATE[side] && CMP_STATE[side].name === p.name) li.className = "on";
    li.innerHTML =
      '<img src="' + cmpPhoto(p) + '" alt="">' +
      '<span class="li-txt"><b>' + p.cn + "</b><span>" + p.name + "</span></span>" +
      '<span class="li-pos">' + CMP_POS[p.pos] + "</span>";
    li.onclick = function () { pick(side, p); };
    list.appendChild(li);
  });
}

function pick(side, p) {
  CMP_STATE[side] = p;
  renderSlot(side);
  closeMenus();
  renderStage();
  syncUrl();
}

/* 地址栏同步：?a=英文名&b=英文名（方便分享） */
function syncUrl() {
  var q = [];
  if (CMP_STATE.A) q.push("a=" + encodeURIComponent(CMP_STATE.A.name));
  if (CMP_STATE.B) q.push("b=" + encodeURIComponent(CMP_STATE.B.name));
  var url = location.pathname.split("/").pop() + (q.length ? "?" + q.join("&") : "");
  try { history.replaceState(null, "", url); } catch (e) { /* file:// 下可能被拦，忽略 */ }
}

/* ============================================================
 * 二、对比结果
 * ============================================================ */
function renderStage() {
  var a = CMP_STATE.A, b = CMP_STATE.B;
  var stage = document.getElementById("cmpStage");
  if (!a || !b) {
    stage.innerHTML =
      '<div class="cmp-empty"><b>还差一位球员</b>' +
      "<span>左右两边各选一位 75 大巨星，马上开始逐项对比。</span></div>";
    return;
  }
  stage.innerHTML = verdictHtml(a, b) + duelHtml(a, b) + chartHtml(a, b) + totalsHtml(a, b);
}

/* ---------- 自动结论 ---------- */
function verdictHtml(a, b) {
  var ra = a.total.regular, rb = b.total.regular;
  var aWin = [], bWin = [], tie = 0;
  CMP_METRICS.forEach(function (m) {
    var r = cmpBetter(ra, rb, m);
    if (r < 0) aWin.push(m);
    else if (r > 0) bWin.push(m);
    else tie++;
  });
  /* 失误这类"越少越好"的指标只参与计数，不进结论里的优点罗列 */
  function part(p, wins, verb, cls) {
    var labels = wins.filter(function (m) { return !m.quiet; })
                     .map(function (m) { return m.label; });
    if (!labels.length) return "";
    var shown = labels.slice(0, 4).join("、");
    var tail = labels.length > 4 ? "」等 " + labels.length + " 项" : "」";
    return '<span class="vd-name ' + cls + '">' + p.cn + "</span> 在「" + shown + tail + verb;
  }
  var parts = [part(a, aWin, "上占优", "vd-a"), part(b, bWin, "上更胜一筹", "vd-b")].filter(Boolean);
  var body = parts.length
    ? parts.join("；") + "。"
    : "两人在这 " + CMP_METRICS.length + " 项指标上完全打平。";
  var sub = CMP_METRICS.length + " 项指标：" + a.cn + " 领先 " + aWin.length +
            " 项，" + b.cn + " 领先 " + bWin.length + " 项，持平 " + tie + " 项。";
  return '<div class="cmp-verdict"><span class="vd-icon">🏀</span><div><p>' + body +
         '<span class="vd-sub">' + sub + "</span></p></div></div>";
}

/* ---------- 11 项指标：双向条形 ---------- */
function duelHtml(a, b) {
  var regA = a.total.regular, regB = b.total.regular;
  var rows = "";
  CMP_METRICS.forEach(function (m) {
    var va = regA[m.k], vb = regB[m.k];
    var max = Math.max(va, vb) || 1;
    var wa = Math.round(va / max * 100), wb = Math.round(vb / max * 100);
    var r = cmpBetter(regA, regB, m);
    rows +=
      '<div class="duel">' +
        '<div class="duel-side a">' +
          '<b class="' + (r < 0 ? "win" : "") + '">' + cmpNum(va, m) + "</b>" +
          '<span class="duel-bar"><i class="' + (r < 0 ? "win" : "") + '" style="width:' + wa + '%"></i></span>' +
        "</div>" +
        '<div class="duel-label">' + m.label + "</div>" +
        '<div class="duel-side b">' +
          '<b class="' + (r > 0 ? "win" : "") + '">' + cmpNum(vb, m) + "</b>" +
          '<span class="duel-bar"><i class="' + (r > 0 ? "win" : "") + '" style="width:' + wb + '%"></i></span>' +
        "</div>" +
      "</div>";
  });
  return '<div class="cmp-panel">' +
    '<div class="cmp-panel-head"><h3>逐项数据对比</h3>' +
    '<span class="hint">深色数字为该项占优的一方</span></div>' +
    '<div class="duel-scale">' +
      '<span class="sc-a">' + a.cn + "</span>" +
      '<span class="sc-c">' + "生 涯 场 均" + "</span>" +
      '<span class="sc-b">' + b.cn + "</span>" +
    "</div>" + rows + "</div>";
}

/* ---------- 生涯场均得分双折线 ---------- */
function chartHtml(a, b) {
  var sA = a.regular.map(function (r) { return [r[0], r[22]]; });
  var sB = b.regular.map(function (r) { return [r[0], r[22]]; });
  var ov = overlapYears(a, b);

  return '<div class="cmp-panel">' +
    '<div class="cmp-panel-head"><h3>生涯场均得分走势</h3>' +
      '<span class="hint">单位：分 · 按赛季（常规赛）' +
      (ov ? '<span class="cmp-overlap-tag">共同征战 ' + ov + " 个赛季</span>" : "") +
      "</span></div>" +
    '<div class="cmp-legend">' +
      '<span><i style="background:' + CMP_COLOR.A + '"></i>' + a.cn + "</span>" +
      '<span><i style="background:' + CMP_COLOR.B + '"></i>' + b.cn + "</span>" +
    "</div>" +
    lineSvg(sA, sB, a, b) +
    "</div>";
}

/* 两人生涯重叠的赛季数（赛季按跨年算，取年份交集） */
function overlapYears(a, b) {
  var ya = a.regular.map(function (r) { return r[0]; });
  var yb = b.regular.map(function (r) { return r[0]; });
  var lo = Math.max(Math.min.apply(null, ya), Math.min.apply(null, yb));
  var hi = Math.min(Math.max.apply(null, ya), Math.max.apply(null, yb));
  return hi >= lo ? hi - lo + 1 : 0;
}

function lineSvg(sA, sB, a, b) {
  var W = 900, H = 340, padL = 46, padR = 20, padT = 20, padB = 40;
  var innerW = W - padL - padR, innerH = H - padT - padB;

  var years = sA.map(function (d) { return d[0]; }).concat(sB.map(function (d) { return d[0]; }));
  var minY = Math.min.apply(null, years);
  var maxY = Math.max.apply(null, years);
  if (maxY - minY < 4) { minY -= 2; maxY += 2; }
  var vals = sA.map(function (d) { return d[1]; }).concat(sB.map(function (d) { return d[1]; }));
  var yMax = Math.ceil(Math.max.apply(null, vals) / 5) * 5 || 10;

  function X(y) { return padL + (y - minY) / (maxY - minY) * innerW; }
  function Y(v) { return padT + innerH * (1 - v / yMax); }

  var svg = '<svg class="cmp-chart" viewBox="0 0 ' + W + " " + H +
            '" role="img" aria-label="' + a.cn + " 与 " + b.cn + ' 的逐赛季场均得分对比">';

  /* 重叠区间底纹 */
  var lo = Math.max(Math.min.apply(null, sA.map(function (d) { return d[0]; })),
                    Math.min.apply(null, sB.map(function (d) { return d[0]; })));
  var hi = Math.min(Math.max.apply(null, sA.map(function (d) { return d[0]; })),
                    Math.max.apply(null, sB.map(function (d) { return d[0]; })));
  if (hi >= lo) {
    svg += '<rect x="' + X(lo) + '" y="' + padT + '" width="' + Math.max(2, X(hi) - X(lo)) +
           '" height="' + innerH + '" fill="#f5a623" opacity=".07"/>';
  }

  /* 横向网格 + 纵轴刻度 */
  for (var v = 0; v <= yMax; v += 5) {
    svg += '<line x1="' + padL + '" y1="' + Y(v) + '" x2="' + (W - padR) + '" y2="' + Y(v) +
           '" stroke="#e6ebf5" stroke-width="1"/>' +
           '<text x="' + (padL - 10) + '" y="' + (Y(v) + 4) +
           '" font-size="11" fill="#9aa4b8" text-anchor="end">' + v + "</text>";
  }

  /* 纵向网格 + 年份刻度（每 5 年） */
  var start = Math.ceil(minY / 5) * 5;
  for (var yr = start; yr <= maxY; yr += 5) {
    svg += '<line x1="' + X(yr) + '" y1="' + padT + '" x2="' + X(yr) + '" y2="' + (H - padB) +
           '" stroke="#eef2f9" stroke-width="1"/>' +
           '<text x="' + X(yr) + '" y="' + (H - padB + 18) +
           '" font-size="11" fill="#9aa4b8" text-anchor="middle">' + yr + "</text>";
  }

  /* 两条曲线：面积 + 折线 + 数据点 */
  [
    { data: sA, color: CMP_COLOR.A, name: a.cn },
    { data: sB, color: CMP_COLOR.B, name: b.cn }
  ].forEach(function (s) {
    var pts = s.data.map(function (d) { return [X(d[0]), Y(d[1])]; });
    if (!pts.length) return;
    var line = pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" ");
    var base = padT + innerH;
    svg += '<path d="' + line + " L" + pts[pts.length - 1][0].toFixed(1) + " " + base +
           " L" + pts[0][0].toFixed(1) + " " + base + ' Z" fill="' + s.color +
           '" opacity=".10"/>';
    svg += '<path d="' + line + '" fill="none" stroke="' + s.color +
           '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>';
    s.data.forEach(function (d, i) {
      svg += '<circle cx="' + pts[i][0].toFixed(1) + '" cy="' + pts[i][1].toFixed(1) +
             '" r="2.8" fill="#fff" stroke="' + s.color + '" stroke-width="1.8">' +
             "<title>" + s.name + " " + cmpSeason(d[0]) + "：" + d[1] + " 分</title></circle>";
    });
  });

  svg += "</svg>";
  return svg;
}

/* ---------- 累计数据对照表 ---------- */
function totalsHtml(a, b) {
  var ra = a.total.regular, rb = b.total.regular;
  var pa = a.total.playoffs, pb = b.total.playoffs;
  /* fmt: int 整数 / dec 一位小数 / raw 原样；noWin：比大小没意义，不做胜负标记 */
  var rows = [
    { label: "生涯出场",     a: ra.g,            b: rb.g,            fmt: "int" },
    { label: "生涯总得分",   a: ra.total_pts,    b: rb.total_pts,    fmt: "int" },
    { label: "场均出场时间", a: ra.mp,           b: rb.mp,           fmt: "dec" },
    { label: "季后赛出场",   a: pa ? pa.g : null,        b: pb ? pb.g : null,        fmt: "int" },
    { label: "季后赛总得分", a: pa ? pa.total_pts : null, b: pb ? pb.total_pts : null, fmt: "int" },
    { label: "征战赛季数",   a: a.regular.length, b: b.regular.length, fmt: "int" },
    { label: "生涯起始赛季", a: a.regular[0][0] - 1, b: b.regular[0][0] - 1, fmt: "raw", noWin: true },
    { label: "效力球队数",   a: a.teams.length,  b: b.teams.length,  fmt: "int", noWin: true }
  ];
  function fmt(v, how) {
    if (v === null || v === undefined) return "—";
    if (how === "raw") return String(v);
    if (how === "dec") return Number(v).toFixed(1);
    return Number(v).toLocaleString();
  }
  var html = '<table class="cmp-table"><thead><tr>' +
    '<th class="th-a">' + a.cn + "</th>" +
    '<th class="th-m">项目</th>' +
    '<th class="th-b">' + b.cn + "</th>" +
    "</tr></thead><tbody>";
  rows.forEach(function (r) {
    var unknown = r.a === null || r.a === undefined || r.b === null || r.b === undefined;
    var aWin = !r.noWin && !unknown && r.a > r.b;
    var bWin = !r.noWin && !unknown && r.b > r.a;
    html += "<tr>" +
      '<td class="val' + (bWin || r.a === null ? " muted" : "") + '">' + fmt(r.a, r.fmt) + "</td>" +
      "<td>" + r.label + "</td>" +
      '<td class="val' + (aWin || r.b === null ? " muted" : "") + '">' + fmt(r.b, r.fmt) + "</td>" +
      "</tr>";
  });
  html += "</tbody></table>";
  return '<div class="cmp-panel"><div class="cmp-panel-head"><h3>生涯累计对照</h3>' +
         '<span class="hint">灰底为落后一方，「—」表示数据源未收录</span></div>' + html + "</div>";
}

/* ============================================================
 * 三、事件绑定与初始化
 * ============================================================ */
["A", "B"].forEach(function (side) {
  var root = slotRoot(side);
  root.querySelector(".slot-change").onclick = function (e) {
    e.stopPropagation();
    var menu = root.querySelector(".slot-menu");
    if (menu.hidden) openMenu(side); else closeMenus();
  };
  var search = root.querySelector(".slot-search");
  search.oninput = function () { buildList(side, this.value); };
  search.onkeydown = function (e) {
    if (e.key === "Escape") closeMenus();
    if (e.key === "Enter") {
      var first = root.querySelector(".slot-list li");
      if (first && first.onclick) first.onclick();
    }
  };
});

document.addEventListener("click", function (e) {
  ["A", "B"].forEach(function (side) {
    var root = slotRoot(side);
    var menu = root.querySelector(".slot-menu");
    if (!menu.hidden && !root.contains(e.target)) menu.hidden = true;
  });
});
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") closeMenus();
});

document.getElementById("swapBtn").onclick = function () {
  var t = CMP_STATE.A;
  CMP_STATE.A = CMP_STATE.B;
  CMP_STATE.B = t;
  renderSlot("A"); renderSlot("B");
  renderStage(); syncUrl();
};

document.getElementById("randBtn").onclick = function () {
  var i = Math.floor(Math.random() * NBA75.length);
  var j = Math.floor(Math.random() * (NBA75.length - 1));
  if (j >= i) j++;
  CMP_STATE.A = NBA75[i];
  CMP_STATE.B = NBA75[j];
  renderSlot("A"); renderSlot("B");
  renderStage(); syncUrl();
};

/* 初始化：优先读地址栏参数，否则用「詹姆斯 vs 乔丹」做默认 */
(function initCompare() {
  var q = new URLSearchParams(location.search);
  var a = cmpFind(q.get("a")) || cmpFind("LeBron James");
  var b = cmpFind(q.get("b")) || cmpFind("Michael Jordan");
  CMP_STATE.A = a;
  CMP_STATE.B = b;
  renderSlot("A");
  renderSlot("B");
  renderStage();
  syncUrl();
})();
