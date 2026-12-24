/* ============================================================
 * players_page.js —— 球员查询页（真实数据版）
 * 数据：ALL_PLAYERS（js/players_data.js，抓取自 ESPN 公开接口）
 * 知识点：DOM 操作、数组方法、事件、字符串处理、SVG 图表绘制
 * ============================================================ */

var PAGE_SIZE = 24;          // 每页显示球员数
var currentList = [];        // 当前筛选结果
var shownCount = 0;          // 已显示数量

/* 数据行下标说明（与 build_data.py 对应）：
   0赛季 1球队 2GP 3GS 4MIN 5FG 6FG% 7三分 8三分% 9FT 10FT%
   11前场板 12后场板 13篮板 14助攻 15盖帽 16抢断 17犯规 18失误 19得分 */

/* ---------- 照片加载：本地已下载照片 / ESPN CDN → 本地默认图 ---------- */
function photoHtml(p, extra) {
  if (p.photo) {
    return '<img src="' + p.photo + '" alt="' + p.name + '" loading="lazy" ' + (extra || "") +
           ' onerror="this.onerror=null;this.src=\'../images/ball.svg\'">';
  }
  return '<img src="https://a.espncdn.com/i/headshots/nba/players/full/' + p.id + '.png" ' +
         'alt="' + p.name + '" loading="lazy" ' + (extra || "") +
         ' onerror="this.onerror=null;this.src=\'../images/ball.svg\';this.style.padding=\'12px\'">';
}

/* ---------- 生涯场均（按出场数加权） ---------- */
function careerAvg(rows, idx) {
  var gp = 0, sum = 0;
  for (var i = 0; i < rows.length; i++) {
    var g = parseFloat(rows[i][2]) || 0;
    gp += g;
    sum += g * (parseFloat(rows[i][idx]) || 0);
  }
  return gp ? sum / gp : 0;
}
function careerGP(rows) {
  var gp = 0;
  for (var i = 0; i < rows.length; i++) gp += parseFloat(rows[i][2]) || 0;
  return gp;
}

/* ---------- 初始化 ---------- */
(function init() {
  document.getElementById("total-count").innerHTML =
    "（共收录 <b class='hl'>" + ALL_PLAYERS.length + "</b> 位球员 · 数据截至 2025-26 赛季）";

  // datalist 输入提示：中文 + 英文
  var dl = "";
  for (var i = 0; i < ALL_PLAYERS.length; i++) {
    var p = ALL_PLAYERS[i];
    dl += '<option value="' + p.name + '">' + p.cn + "</option>";
    if (p.cn) dl += '<option value="' + p.cn + '"></option>';
  }
  document.getElementById("star-names").innerHTML = dl;

  currentList = ALL_PLAYERS.slice();
  renderList(true);

  // 支持 ?kw= / ?pos= 地址栏参数（BOM）
  var qs = window.location.search;
  if (qs.indexOf("kw=") >= 0) {
    document.getElementById("kw").value = decodeURIComponent(qs.split("kw=")[1].split("&")[0]);
    doSearch2();
  }
})();

/* ---------- 筛选 + 排序 ---------- */
function doSearch2() {
  var kw = document.getElementById("kw").value.toLowerCase().trim();
  var pos = document.getElementById("pos").value;
  var sortBy = document.getElementById("sort").value;

  currentList = ALL_PLAYERS.filter(function (p) {
    var hit = !kw;
    if (kw) {
      hit = p.name.toLowerCase().indexOf(kw) >= 0 ||
            (p.cn && p.cn.toLowerCase().indexOf(kw) >= 0);
      // 支持球队缩写查询，如 LAL
      if (!hit && kw.length <= 4) {
        for (var i = 0; i < p.regular.length; i++) {
          if (p.regular[i][1].toLowerCase() === kw) { hit = true; break; }
        }
      }
    }
    if (!hit) return false;
    if (pos === "全部位置") return true;
    return (p.pos || "").indexOf(pos) >= 0;
  });

  if (sortBy === "gp") currentList.sort(function (a, b) { return b.gp - a.gp; });
  else if (sortBy === "pts") currentList.sort(function (a, b) { return careerAvg(b.regular, 19) - careerAvg(a.regular, 19); });
  else currentList.sort(function (a, b) { return a.name.localeCompare(b.name); });

  renderList(true);
  return false;
}

function resetSearch() {
  document.getElementById("kw").value = "";
  document.getElementById("pos").value = "全部位置";
  currentList = ALL_PLAYERS.slice();
  renderList(true);
}

function quickPos(pos) {
  document.getElementById("pos").value = pos;
  document.getElementById("kw").value = "";
  doSearch2();
}

/* ---------- 列表渲染（分页） ---------- */
function renderList(reset) {
  var box = document.getElementById("player-list");
  if (reset) { box.innerHTML = ""; shownCount = 0; }

  var end = Math.min(shownCount + PAGE_SIZE, currentList.length);
  var html = "";
  for (var i = shownCount; i < end; i++) {
    var p = currentList[i];
    var display = p.cn ? p.cn : p.name;
    html += '<div class="p-item" onclick="showPlayer(\'' + p.id + '\')">' +
            photoHtml(p) +
            "<b>" + display + "</b>" +
            "<small>" + p.name + "</small><br>" +
            "<small>" + (p.pos || "—") + " · 生涯 " + p.gp + " 场</small>" +
            "</div>";
  }
  box.innerHTML += html;
  shownCount = end;

  document.getElementById("search-tip").innerHTML =
    "共找到 <span class='hl'>" + currentList.length + "</span> 位球员，已显示 " + shownCount + " 位";
  document.getElementById("more-btn").style.display = shownCount < currentList.length ? "inline-block" : "none";
}
function showMore() { renderList(false); }

/* ---------- 详情：逐赛季表格 + 生涯汇总 + 得分走势 ---------- */
function seasonTable(rows, caption) {
  if (!rows.length) return "<p style='color:#888'>无季后赛记录</p>";
  var html = '<div class="table-scroll"><table class="data-table season-table"><caption>' + caption + "</caption>" +
    "<tr><th>赛季</th><th>球队</th><th>出场</th><th>首发</th><th>时间</th>" +
    "<th>投篮</th><th>命中率</th><th>三分</th><th>三分%</th><th>罚球</th><th>罚球%</th>" +
    "<th>前板</th><th>后板</th><th>篮板</th><th>助攻</th><th>盖帽</th><th>抢断</th>" +
    "<th>犯规</th><th>失误</th><th class='hl'>得分</th></tr>";
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    html += "<tr>";
    for (var j = 0; j < r.length; j++) {
      html += j === 19 ? "<td class='hl'>" + r[j] + "</td>" : "<td>" + r[j] + "</td>";
    }
    html += "</tr>";
  }
  // 生涯汇总行（加权场均）
  var gp = careerGP(rows);
  html += "<tr style='background:#eaf0ff;font-weight:bold'><td>生涯</td><td>—</td><td>" + gp + "</td>" +
          "<td>—</td><td>" + careerAvg(rows, 4).toFixed(1) + "</td><td>—</td><td>—</td><td>—</td><td>—</td>" +
          "<td>—</td><td>—</td><td>—</td><td>—</td>" +
          "<td>" + careerAvg(rows, 13).toFixed(1) + "</td>" +
          "<td>" + careerAvg(rows, 14).toFixed(1) + "</td>" +
          "<td>" + careerAvg(rows, 15).toFixed(1) + "</td>" +
          "<td>" + careerAvg(rows, 16).toFixed(1) + "</td>" +
          "<td>—</td><td>—</td>" +
          "<td class='hl'>" + careerAvg(rows, 19).toFixed(1) + "</td></tr>";
  return html + "</table></div>";
}

/* 简单 SVG 折线图：逐赛季得分走势 */
function ptsChart(rows) {
  if (rows.length < 2) return "";
  var w = 640, h = 150, pad = 26;
  var max = 0;
  for (var i = 0; i < rows.length; i++) max = Math.max(max, parseFloat(rows[i][19]) || 0);
  if (!max) return "";
  var pts = [];
  for (i = 0; i < rows.length; i++) {
    var x = pad + i * (w - 2 * pad) / (rows.length - 1);
    var y = h - pad - (parseFloat(rows[i][19]) || 0) / max * (h - 2 * pad);
    pts.push(x.toFixed(1) + "," + y.toFixed(1));
  }
  var svg = '<svg viewBox="0 0 ' + w + " " + h + '" class="pts-chart">' +
    '<polyline points="' + pts.join(" ") + '" fill="none" stroke="#0d1b3e" stroke-width="2.5"/>';
  for (i = 0; i < rows.length; i++) {
    var xy = pts[i].split(",");
    svg += '<circle cx="' + xy[0] + '" cy="' + xy[1] + '" r="3.5" fill="#f5a623"><title>' +
           rows[i][0] + " 赛季：" + rows[i][19] + " 分</title></circle>";
  }
  svg += '<text x="' + pad + '" y="16" font-size="12" fill="#666">最高 ' + max + ' 分</text></svg>';
  return '<p style="margin-top:14px"><b>常规赛逐赛季得分走势</b>（鼠标悬停查看数值）</p>' + svg;
}

function showPlayer(id) {
  var p = null;
  for (var i = 0; i < ALL_PLAYERS.length; i++) {
    if (ALL_PLAYERS[i].id === id) { p = ALL_PLAYERS[i]; break; }
  }
  if (!p) return;

  var seasons = p.regular.length ? p.regular[0][0] + " ~ " + p.regular[p.regular.length - 1][0] : "—";
  var html =
    '<div class="detail-head">' +
      '<div class="detail-photo">' + photoHtml(p) + "</div>" +
      "<div><h3>" + (p.cn || p.name) + " <small style='color:#888'>" + p.name + "</small></h3>" +
      "<p>位置：" + (p.pos || "—") + " ｜ 生涯跨度：" + seasons +
      " ｜ 常规赛总出场：<span class='hl'>" + careerGP(p.regular) + "</span> 场</p>" +
      '<div class="career-cards">' +
        '<div class="cc"><b>' + careerAvg(p.regular, 19).toFixed(1) + '</b><span>生涯场均得分</span></div>' +
        '<div class="cc"><b>' + careerAvg(p.regular, 13).toFixed(1) + '</b><span>篮板</span></div>' +
        '<div class="cc"><b>' + careerAvg(p.regular, 14).toFixed(1) + '</b><span>助攻</span></div>' +
        '<div class="cc"><b>' + (p.playoffs.length ? careerAvg(p.playoffs, 19).toFixed(1) : "—") + '</b><span>季后赛场均得分</span></div>' +
      "</div>" +
      '<p style="font-size:12px;color:#999">ESPN ID: ' + p.id + " ｜ 照片来源：ESPN / Basketball-Reference（加载失败时显示默认图）</p>" +
      "</div></div>" +
    ptsChart(p.regular) +
    seasonTable(p.regular, "🏀 常规赛 · 逐赛季场均数据（Per Game）") +
    seasonTable(p.playoffs, "🏆 季后赛 · 逐赛季场均数据（Playoffs）");

  document.getElementById("detail").innerHTML = html;
  document.getElementById("detail").scrollIntoView(true);
}
