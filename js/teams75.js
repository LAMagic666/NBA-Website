/* ============================================================
 * teams75.js —— 球队数据页逻辑
 * 视觉概念：联盟「星图」——深色底 + 每队主色发光 + 冠军旗帜墙
 * 知识点：二维数组、Array.sort 排序、DOM 动态生成、事件委托
 * ============================================================ */

/* 30 支球队：[代码, 中文名, 英文名, 城市, 建队年, 冠军数, 主色] */
var TEAMS30 = [
  ["ATL", "老鹰", "Hawks", "亚特兰大", 1946, 1, "#E03A3E"],
  ["BOS", "凯尔特人", "Celtics", "波士顿", 1946, 18, "#007A33"],
  ["BKN", "篮网", "Nets", "布鲁克林", 1967, 0, "#000000"],
  ["CHA", "黄蜂", "Hornets", "夏洛特", 2004, 0, "#1D1160"],
  ["CHI", "公牛", "Bulls", "芝加哥", 1966, 6, "#CE1141"],
  ["CLE", "骑士", "Cavaliers", "克利夫兰", 1970, 1, "#860038"],
  ["DAL", "独行侠", "Mavericks", "达拉斯", 1980, 1, "#00538C"],
  ["DEN", "掘金", "Nuggets", "丹佛", 1967, 1, "#0E2240"],
  ["DET", "活塞", "Pistons", "底特律", 1941, 3, "#C8102E"],
  ["GSW", "勇士", "Warriors", "金州", 1946, 7, "#1D428A"],
  ["HOU", "火箭", "Rockets", "休斯敦", 1967, 2, "#CE1141"],
  ["IND", "步行者", "Pacers", "印第安纳", 1967, 0, "#002D62"],
  ["LAC", "快船", "Clippers", "洛杉矶", 1970, 0, "#C8102E"],
  ["LAL", "湖人", "Lakers", "洛杉矶", 1947, 17, "#552583"],
  ["MEM", "灰熊", "Grizzlies", "孟菲斯", 1995, 0, "#5D76A9"],
  ["MIA", "热火", "Heat", "迈阿密", 1988, 3, "#98002E"],
  ["MIL", "雄鹿", "Bucks", "密尔沃基", 1968, 2, "#00471B"],
  ["MIN", "森林狼", "Timberwolves", "明尼苏达", 1989, 0, "#0C2340"],
  ["NOP", "鹈鹕", "Pelicans", "新奥尔良", 2002, 0, "#0C2340"],
  ["NYK", "尼克斯", "Knicks", "纽约", 1946, 2, "#F58426"],
  ["OKC", "雷霆", "Thunder", "俄克拉荷马城", 1967, 1, "#007AC1"],
  ["ORL", "魔术", "Magic", "奥兰多", 1989, 0, "#0077C0"],
  ["PHI", "76人", "76ers", "费城", 1949, 3, "#006BB6"],
  ["PHO", "太阳", "Suns", "菲尼克斯", 1968, 0, "#1D1160"],
  ["POR", "开拓者", "Trail Blazers", "波特兰", 1970, 1, "#E03A3E"],
  ["SAC", "国王", "Kings", "萨克拉门托", 1945, 1, "#5A2D81"],
  ["SAS", "马刺", "Spurs", "圣安东尼奥", 1967, 5, "#C4CED4"],
  ["TOR", "猛龙", "Raptors", "多伦多", 1995, 1, "#CE1141"],
  ["UTA", "爵士", "Jazz", "犹他", 1974, 0, "#002B5C"],
  ["WAS", "奇才", "Wizards", "华盛顿", 1961, 1, "#002B5C"]
];

/* 历史球队代码 → 现存球队代码 */
var HIST = {
  MNL: "LAL", SDR: "HOU", SDCLAL: "LAL", SDC: "LAC", BUF: "LAC", SYR: "PHI",
  NJN: "BKN", VAN: "MEM", NOH: "NOP", NOK: "NOP", NOJ: "UTA", SEA: "OKC",
  CHH: "CHA", WSB: "WAS", CAP: "WAS", BAL: "WAS", STL: "ATL", MLH: "ATL",
  TRI: "ATL", SFW: "GSW", PHW: "GSW", KCK: "SAC", KCO: "SAC", CIN: "SAC",
  ROC: "SAC", NYA: "BKN", WSH: "WAS"
};

function curCode(code) { return HIST[code] || code; }

/* 每队 75 大成员（从球员数据自动统计） */
var members = {};
NBA75.forEach(function (p) {
  var seen = {};
  p.teams.forEach(function (t) {
    var c = curCode(t);
    if (!seen[c]) {
      seen[c] = 1;
      (members[c] = members[c] || []).push(p);
    }
  });
});

function logoOf(code) { return "../images/teams/" + code + ".png"; }
function membersOf(code) { return members[code] || []; }
function teamByCode(code) {
  for (var i = 0; i < TEAMS30.length; i++) if (TEAMS30[i][0] === code) return TEAMS30[i];
  return null;
}

/* ---------- 页头数字 ---------- */
function renderStats() {
  var titles = 0, mem = 0;
  TEAMS30.forEach(function (t) { titles += t[5]; mem += membersOf(t[0]).length; });
  var a = document.getElementById("tmTitles");
  var b = document.getElementById("tmMembers");
  if (a) a.textContent = titles;
  if (b) b.textContent = mem;
}

/* ---------- 冠军旗帜墙 ---------- */
function renderBanners() {
  var box = document.getElementById("champBanners");
  if (!box) return;
  var top3 = TEAMS30.slice().sort(function (a, b) { return b[5] - a[5]; }).slice(0, 3);
  box.innerHTML = top3.map(function (t, i) {
    return '<article class="tm-banner" style="--c:' + t[6] + '" onclick="showTeam(\'' + t[0] + '\')">' +
      '<span class="tm-rope" aria-hidden="true"></span>' +
      '<div class="tm-banner-body">' +
        '<span class="tm-banner-rank">NO.' + (i + 1) + '</span>' +
        '<img src="' + logoOf(t[0]) + '" alt="' + t[1] + '队徽">' +
        '<b>' + t[1] + '</b>' +
        '<em>' + t[5] + '</em>' +
        '<small>座总冠军</small>' +
      '</div></article>';
  }).join("");
}

/* ---------- 30 队星图瓷砖 ---------- */
function renderGrid() {
  var grid = document.getElementById("teamGrid");
  if (!grid) return;
  var list = TEAMS30.slice().sort(function (a, b) {
    if (b[5] !== a[5]) return b[5] - a[5];                 /* 冠军多的排前面 */
    return membersOf(b[0]).length - membersOf(a[0]).length;
  });
  grid.innerHTML = list.map(function (t) {
    var n = membersOf(t[0]).length;
    return '<button type="button" class="tm-tile' + (t[5] ? " is-champ" : "") +
      '" style="--c:' + t[6] + '" onclick="showTeam(\'' + t[0] + '\')">' +
      (t[5] ? '<span class="tm-tile-crown">🏆 ' + t[5] + '</span>' : "") +
      '<img src="' + logoOf(t[0]) + '" alt="' + t[1] + '队徽" loading="lazy">' +
      '<span class="tm-tile-name">' + t[1] + '</span>' +
      '<span class="tm-tile-en">' + t[2] + '</span>' +
      '<span class="tm-tile-meta">' + (t[5] ? t[5] + " 冠 · " : "") + n + ' 位巨星</span>' +
      '</button>';
  }).join("");
}

/* ---------- 球队荣誉榜（可排序表格） ---------- */
var sortCol = null, asc = false;

function teamRows() {
  return TEAMS30.map(function (t) {
    return [t[1], t[3], t[4], t[5], membersOf(t[0]).length, t];
  });
}

function renderTeams() {
  var rows = teamRows();
  if (sortCol !== null) {
    rows.sort(function (a, b) {
      var x = a[sortCol], y = b[sortCol];
      if (typeof x === "string") {
        var c = x.localeCompare(y, "zh");
        return asc ? c : -c;
      }
      return asc ? x - y : y - x;
    });
  }
  var html = "";
  rows.forEach(function (r, i) {
    var t = r[5];
    html += "<tr" + (i % 2 ? ' class="alt"' : "") + " onclick='showTeam(\"" + t[0] +
            "\")' style='cursor:pointer'>" +
      "<td class='t-name'><img class='team-logo' src='" + logoOf(t[0]) + "' alt='" + t[1] +
        "队徽' loading='lazy'>" +
        "<b>" + t[1] + "</b> <small>" + t[2] + "</small></td>" +
      "<td>" + t[3] + "</td><td>" + t[4] + "</td>" +
      "<td>" + (t[5] ? "<span class='t-ring'>🏆 × " + t[5] + "</span>" : "<span class='t-none'>—</span>") + "</td>" +
      "<td><span class='t-count'>" + r[4] + "</span> 位</td></tr>";
  });
  document.getElementById("teamBody").innerHTML = html;
  markSort();
}

function sortTeam(col) {
  if (sortCol === col) asc = !asc; else { sortCol = col; asc = false; }
  renderTeams();
}

function markSort() {
  var ths = document.querySelectorAll("#teamTable thead th");
  for (var i = 0; i < ths.length; i++) {
    var th = ths[i];
    th.classList.toggle("on", i === sortCol);
    var arrow = th.querySelector(".arrow");
    if (!arrow) { arrow = document.createElement("i"); arrow.className = "arrow"; th.appendChild(arrow); }
    arrow.textContent = i === sortCol ? (asc ? " ▲" : " ▼") : "";
  }
}

/* ---------- 点击球队：详情头部 + 队内巨星 ---------- */
function showTeam(code) {
  var t = teamByCode(code);
  if (!t) return;
  var list = membersOf(code).slice().sort(function (a, b) {
    return b.total.regular.total_pts - a.total.regular.total_pts;
  });

  var head = document.getElementById("team-head");
  head.style.display = "";
  head.style.setProperty("--c", t[6]);
  head.innerHTML =
    '<img class="team-head-logo" src="' + logoOf(t[0]) + '" alt="' + t[1] + '队徽">' +
    '<div class="team-head-info">' +
      "<h3>" + t[1] + " <small>" + t[3] + " " + t[2] + "</small></h3>" +
      '<p class="team-head-meta">' +
        "<span>建队 " + t[4] + "</span>" +
        "<span>🏆 " + (t[5] || 0) + " 座总冠军</span>" +
        "<span>⭐ " + list.length + " 位 75 大巨星</span>" +
      "</p>" +
    "</div>" +
    '<button type="button" class="team-head-back" onclick="hideTeam()">收起 ↑</button>';

  var box = document.getElementById("team-players");
  box.innerHTML = "";
  list.forEach(function (p) {
    var fig = document.createElement("figure");
    fig.className = "p-item";
    fig.onclick = function () { location.href = "player.html?p=" + encodeURIComponent(p.name); };
    var f = NBA75_PHOTO[p.name];
    fig.innerHTML = '<img src="../images/' + (f || "ball.svg") + '" alt="' + p.cn +
      '" loading="lazy" decoding="async">' +
      "<figcaption><b>" + p.cn + "</b><span>" + p.era + "</span></figcaption>";
    box.appendChild(fig);
  });

  head.scrollIntoView({ behavior: "smooth", block: "start" });
}

function hideTeam() {
  var head = document.getElementById("team-head");
  var box = document.getElementById("team-players");
  if (head) head.style.display = "none";
  if (box) box.innerHTML = "";
}

/* ---------- 启动 ---------- */
renderStats();
renderBanners();
renderGrid();
renderTeams();
