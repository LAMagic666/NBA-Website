/* ============================================================
 * main.js —— 全站脚本
 * 覆盖知识点：标识符和变量、数据类型、运算符和表达式、
 * 分支结构 if/else、循环结构 for、函数(自定义/带参数/return)、
 * 事件(onclick/onmouseover/onfocus/onblur/onsubmit/onload)、
 * DOM 操作、Array/Date/Math/String 对象、BOM(window/alert)
 * ============================================================ */

/* ---------- 公共：页脚年份 + 控制台问候（window.onload 窗口事件） ---------- */
window.onload = function () {
  var yearSpan = document.getElementById("year");
  if (yearSpan) {
    var now = new Date();                 // Date 对象
    yearSpan.innerHTML = now.getFullYear();
  }
  console.log("欢迎访问 NBA Legendary Data Center！");
};

/* ============================================================
 * players.html —— 球员查询与详情
 * ============================================================ */

// 渲染球员卡片列表（DOM + for 循环 + 字符串拼接）
function renderPlayerList(list) {
  var box = document.getElementById("player-list");
  if (!box) return;
  var html = "";
  for (var i = 0; i < list.length; i++) {
    var p = list[i];
    html += '<div class="p-item" onclick="showDetail(\'' + p.id + '\')" ' +
            'onmouseover="this.style.borderColor=\'#f5a623\'" ' +
            'onmouseout="this.style.borderColor=\'#dde3ef\'">' +
            '<img src="../images/avatar-' + p.id + '.svg" alt="' + p.cnName + ' 头像">' +
            "<b>" + p.cnName + "</b>" +
            "<small>" + p.name + "</small><br>" +
            "<small>" + p.team + " · " + p.position + "</small>" +
            "</div>";
  }
  box.innerHTML = html;

  // String 对象：统计并提示结果数量
  var tip = document.getElementById("search-tip");
  if (tip) tip.innerHTML = "共找到 <span class='hl'>" + list.length + "</span> 位传奇球星";
}

// 搜索（表单提交事件 onsubmit 调用）
function doSearch() {
  var kw = document.getElementById("kw").value;
  kw = kw.toLowerCase();                  // String 对象方法
  var pos = document.getElementById("pos").value;

  var result = [];
  for (var i = 0; i < players.length; i++) {
    var p = players[i];
    var hit = p.cnName.toLowerCase().indexOf(kw) >= 0 ||
              p.name.toLowerCase().indexOf(kw) >= 0 ||
              p.team.toLowerCase().indexOf(kw) >= 0;
    // 分支结构：关键字 + 位置双重筛选
    if (hit && (pos === "全部位置" || p.position === pos)) {
      result.push(p);
    }
  }
  renderPlayerList(result);
  document.getElementById("detail").innerHTML =
    "<p style='color:#888'>点击上方球员卡片，查看常规赛 / 季后赛详细数据。</p>";
  return false;                           // 阻止表单默认提交
}

// 展示某位球员的详情（DOM 动态生成表格 + meter 元素）
function showDetail(id) {
  var p = null;
  for (var i = 0; i < players.length; i++) {
    if (players[i].id === id) { p = players[i]; break; }
  }
  if (p == null) return;

  // 荣誉徽章
  var honorsHtml = "";
  for (var j = 0; j < p.honors.length; j++) {
    honorsHtml += '<span class="badge">' + p.honors[j] + "</span>";
  }

  // 生成数据行：常规赛 vs 季后赛对照
  function row(label, r, po, best) {
    var rc = best === "r" ? " class='hl'" : "";
    var pc = best === "p" ? " class='hl'" : "";
    return "<tr><td>" + label + "</td><td" + rc + ">" + r + "</td><td" + pc + ">" + po + "</td></tr>";
  }

  var html =
    '<div class="detail-head">' +
      '<img src="../images/avatar-' + p.id + '.svg" alt="' + p.cnName + '">' +
      "<div><h3>" + p.cnName + " <small style='color:#888'>" + p.name + "</small></h3>" +
      "<p>球衣号码：" + p.number + " 号 ｜ 效力球队：" + p.team + " ｜ 位置：" + p.position +
      " ｜ 生涯：<time>" + p.years + "</time></p>" +
      "<p>" + p.intro + "</p>" + honorsHtml + "</div>" +
    "</div>" +
    '<table class="data-table">' +
      "<caption>职业生涯场均数据对照（常规赛 vs 季后赛）</caption>" +
      "<tr><th>项目</th><th>常规赛</th><th>季后赛</th></tr>" +
      row("出场数 GP", p.regular.gp, p.playoff.gp, "") +
      row("场均时间 MPG", p.regular.mpg, p.playoff.mpg, p.playoff.mpg > p.regular.mpg ? "p" : "r") +
      row("场均得分 PTS", p.regular.pts, p.playoff.pts, p.playoff.pts > p.regular.pts ? "p" : "r") +
      row("场均篮板 REB", p.regular.reb, p.playoff.reb, p.playoff.reb > p.regular.reb ? "p" : "r") +
      row("场均助攻 AST", p.regular.ast, p.playoff.ast, p.playoff.ast > p.regular.ast ? "p" : "r") +
      row("投篮命中率 FG%", p.regular.fg, p.playoff.fg, p.playoff.fg > p.regular.fg ? "p" : "r") +
    "</table>" +
    '<p>常规赛投篮命中率：<meter min="0" max="70" low="40" high="52" optimum="60" value="' + p.regular.fg + '"></meter> ' + p.regular.fg + '%' +
    '　季后赛：<meter min="0" max="70" low="40" high="52" optimum="60" value="' + p.playoff.fg + '"></meter> ' + p.playoff.fg + '%</p>' +
    '<p style="color:#888;font-size:13px">红色加粗数字表示该球员在常规赛 / 季后赛中更强的一侧。</p>';

  document.getElementById("detail").innerHTML = html;
  // BOM：平滑滚动到详情区
  document.getElementById("detail").scrollIntoView(true);
}

/* ============================================================
 * teams.html —— 球队数据表（点击表头排序）
 * ============================================================ */
var sortAsc = true;   // 排序方向标志

function sortTeams(colIndex, isNumber) {
  // Array 对象的 sort 方法 + 自定义比较函数
  teams.sort(function (a, b) {
    var va = a[colIndex], vb = b[colIndex];
    if (isNumber) {
      return sortAsc ? va - vb : vb - va;         // 条件运算符
    }
    return sortAsc ? String(va).localeCompare(String(vb), "zh") : String(vb).localeCompare(String(va), "zh");
  });
  sortAsc = !sortAsc;
  renderTeams();
}

function renderTeams() {
  var tbody = document.getElementById("team-body");
  if (!tbody) return;
  var html = "";
  for (var i = 0; i < teams.length; i++) {
    var t = teams[i];
    var crown = t.titles >= 10 ? " 👑" : "";      // 冠军王朝标记
    html += "<tr><td><b>" + t.name + crown + "</b><br><small style='color:#888'>" + t.en + "</small></td>" +
            "<td>" + t.founded + "</td>" +
            "<td class='hl'>" + t.titles + "</td>" +
            "<td>" + t.division + "</td>" +
            "<td>" + t.arena + "</td>" +
            "<td>" + t.star + "</td></tr>";
  }
  tbody.innerHTML = html;
}

/* ============================================================
 * register.html —— 表单验证（事件分析）
 * ============================================================ */

// 获得焦点：提示语变灰；失去焦点：非空校验
function onFocusInput(obj, tipId, tipText) {
  var tip = document.getElementById(tipId);
  tip.style.color = "#888";
  tip.innerHTML = tipText;
}
function onBlurCheck(obj, tipId, minLen, label) {
  var tip = document.getElementById(tipId);
  var v = obj.value;
  if (v.length < minLen) {                        // String 对象 length 属性
    tip.style.color = "#c0392b";
    tip.innerHTML = label + "不能少于 " + minLen + " 个字符！";
    return false;
  }
  tip.style.color = "#1a9b54";
  tip.innerHTML = "√ 格式正确";
  return true;
}

// 提交事件：综合验证（分支结构 + alert 对话框）
function checkForm() {
  var name = document.getElementById("uname").value;
  var pwd = document.getElementById("pwd").value;
  var email = document.getElementById("email").value;
  var agree = document.getElementById("agree").checked;

  if (name.length < 2) { alert("昵称至少 2 个字符！"); return false; }
  if (pwd.length < 6)  { alert("密码至少 6 位！"); return false; }
  if (email.indexOf("@") < 0) { alert("邮箱格式不正确，必须包含 @ ！"); return false; }
  if (!agree) { alert("请先勾选同意《球迷社区公约》！"); return false; }

  // Math 对象：随机生成球迷编号
  var fanId = "NBA-" + Math.floor(Math.random() * 900000 + 100000);

  /* 交给 register.js：把资料存进浏览器本地，并刷新下方“已注册球迷查询”列表 */
  if (window.onFanRegistered) window.onFanRegistered(fanId);

  alert("注册成功！欢迎加入球迷社区，" + name + "！\n你的专属球迷编号是：" + fanId +
        "\n\n资料已保存，可在页面下方「已注册球迷查询」里查看。");
  return false;   // 作业演示：不真正提交
}

// 键盘事件：按键实时显示昵称字数
function countName() {
  var v = document.getElementById("uname").value;
  document.getElementById("name-count").innerHTML = "已输入 " + v.length + " 个字符";
}

// 重置事件
function onResetForm() {
  return confirm("确定要清空所有填写内容吗？");
}
