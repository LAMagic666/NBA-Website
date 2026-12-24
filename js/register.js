/* ============================================================
 * register.js —— 球迷注册页的三块增强
 * 1. 头像：选图后立即预览（FileReader + canvas 压到 160px，省 localStorage 空间）
 * 2. 资料：提交后存入 localStorage，页面下方“已注册球迷查询”可搜索 / 查看 / 删除
 * 3. 公约：点击弹出弹层；头像点击可放大查看
 * 知识点：FileReader、canvas 缩放、JSON 序列化、localStorage、
 *        事件委托、弹层显隐、表单 reset 事件
 * ============================================================ */
(function registerPage() {
  var KEY = "nba_fans_v1";

  var fileInput = document.getElementById("avatar");
  var preview = document.getElementById("avatar-preview");
  var tipAvatar = document.getElementById("tip-avatar");
  var avaBox = document.getElementById("avaBox");
  var avaMeta = document.getElementById("ava-meta");
  var search = document.getElementById("fanSearch");
  var listEl = document.getElementById("fanList");
  var countEl = document.getElementById("fanCount");
  var clearBtn = document.getElementById("fanClear");
  var modal = document.getElementById("modal");
  var modalBody = document.getElementById("modalBody");
  var modalX = document.getElementById("modalX");
  var pactLink = document.getElementById("pactLink");

  if (!preview || !listEl) return;

  var avatarData = "";      /* 当前选择的头像（dataURL），没选就是空字符串 */

  /* ---------- 工具 ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function escName(t) {
    return String(t || "").replace(/[&<>"]/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch];
    });
  }
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; }
    catch (e) { return []; }
  }
  function persist(list) {
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
      return true;
    } catch (e) {                    /* 存满（头像太多）时给个提示，不静默失败 */
      alert("浏览器本地存储已满，建议先删除几条旧记录再试。");
      return false;
    }
  }

  /* ---------- 1. 头像预览 ---------- */
  if (fileInput) {
    fileInput.addEventListener("change", function () {
      var f = this.files && this.files[0];
      if (!f) return;
      if (!/^image\//.test(f.type)) {
        tipAvatar.textContent = "请选择图片文件（jpg / png / gif）";
        this.value = ""; avatarData = ""; preview.classList.remove("on");
        return;
      }
      tipAvatar.textContent = "";
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          /* 压到最长边 160px：原图几 MB 也能塞进 localStorage */
          var max = 160;
          var s = Math.min(max / img.width, max / img.height, 1);
          var c = document.createElement("canvas");
          c.width = Math.round(img.width * s);
          c.height = Math.round(img.height * s);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          avatarData = c.toDataURL("image/jpeg", 0.82);
          preview.src = avatarData;
          if (avaBox) avaBox.classList.add("on");
          if (avaMeta) {
            var kb = Math.round(avatarData.length * 0.75 / 1024);
            avaMeta.innerHTML = "<b>" + escName(f.name) + "</b>" +
              img.width + "×" + img.height + " · 已压缩为 " + c.width + "×" + c.height +
              "<br>约 " + kb + " KB（存进浏览器本地）";
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(f);
    });
  }

  /* 点预览图放大查看 */
  if (preview) {
    preview.addEventListener("click", function () {
      if (!avatarData) return;
      openModal('<h3>头像预览</h3><p class="modal-sub">这就是提交后存进档案里的样子</p>' +
        '<img class="zoom-img" src="' + avatarData + '" alt="头像大图">');
    });
  }

  /* 重置表单时把预览也清掉 */
  var form = document.forms.regForm;
  if (form) {
    form.addEventListener("reset", function () {
      setTimeout(function () {
        avatarData = "";
        if (avaBox) avaBox.classList.remove("on");
        preview.removeAttribute("src");
        if (avaMeta) avaMeta.innerHTML = "";
        tipAvatar.textContent = "";
      }, 0);
    });
  }

  /* ---------- 2. 保存与查询 ---------- */
  function collect(fanId) {
    var tabs = [];
    ["c1", "c2", "c3", "c4"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.checked) tabs.push(el.value);
    });
    var g = document.querySelector('input[name="gender"]:checked');
    return {
      id: fanId,
      name: document.getElementById("uname").value.trim(),
      email: document.getElementById("email").value.trim(),
      gender: g ? g.value : "保密",
      birth: document.getElementById("birth").value,
      age: document.getElementById("age").value,
      fav: document.getElementById("fav").value,
      color: document.getElementById("color").value,
      level: document.getElementById("level").value,
      tabs: tabs,
      intro: document.getElementById("intro").value.trim(),
      avatar: avatarData,
      time: new Date().toLocaleString("zh-CN", { hour12: false })
    };
  }

  /* main.js 的 checkForm() 校验通过后会调用这个函数 */
  window.onFanRegistered = function (fanId) {
    var rec = collect(fanId);
    var list = load();
    list.unshift(rec);
    if (!persist(list)) return;
    search.value = "";
    render();
    /* 滚到查询区，让用户马上看到自己刚注册的卡片 */
    setTimeout(function () {
      var sec = listEl.closest(".section-title");
      if (sec && sec.scrollIntoView) sec.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
  };

  function cardHTML(f) {
    var ava = f.avatar
      ? '<img class="fan-avatar" src="' + f.avatar + '" alt="' + esc(f.name) + ' 的头像" data-zoom="' + f.avatar.length + '">'
      : '<span class="fan-avatar fan-ava-txt" style="background:' + esc(f.color || "#1d4ed8") + '">' +
        esc((f.name || "?").slice(0, 1)) + "</span>";
    return '<article class="fan-card" data-id="' + esc(f.id) + '">' +
      ava +
      '<div class="fan-main">' +
        '<div class="fan-name">' + esc(f.name) + '<span class="fan-id">' + esc(f.id) + '</span></div>' +
        '<div class="fan-meta">' +
          '<span>📧 ' + esc(f.email) + '</span>' +
          '<span>⭐ ' + esc(f.fav) + '</span>' +
          '<span>🏀 球龄 ' + esc(f.age) + ' 年</span>' +
          '<span>🔥 热情 ' + esc(f.level) + '/10</span>' +
          '<span><i class="fan-swatch" style="background:' + esc(f.color) + '"></i>主队色</span>' +
        '</div>' +
        (f.intro ? '<p class="fan-intro">“' + esc(f.intro) + '”</p>' : "") +
        '<div class="fan-foot">' +
          (f.tabs && f.tabs.length ? '<span>关注：' + esc(f.tabs.join(" / ")) + '</span>' : "") +
          '<span class="fan-time">🕒 ' + esc(f.time) + '</span>' +
          '<button type="button" class="fan-del" data-del="' + esc(f.id) + '">删除</button>' +
        '</div>' +
      '</div></article>';
  }

  function render() {
    var all = load();
    var kw = (search.value || "").trim().toLowerCase();
    var list = all.filter(function (f) {
      if (!kw) return true;
      return (f.name + " " + f.email + " " + f.fav + " " + f.id).toLowerCase().indexOf(kw) !== -1;
    });

    countEl.textContent = kw
      ? "找到 " + list.length + " 位 / 共 " + all.length + " 位"
      : "共 " + all.length + " 位已注册球迷";

    if (!all.length) {
      listEl.innerHTML = '<p class="fan-empty">还没有注册记录 —— 填好上面的表单并提交，这里就会出现你的球迷档案卡。</p>';
      return;
    }
    if (!list.length) {
      listEl.innerHTML = '<p class="fan-empty">没有匹配的球迷，换个关键词试试（昵称 / 邮箱 / 球星名）。</p>';
      return;
    }
    listEl.innerHTML = list.map(cardHTML).join("");
  }

  if (search) search.addEventListener("input", render);

  if (listEl) {
    /* 事件委托：删除 / 点头像放大 */
    listEl.addEventListener("click", function (e) {
      var del = e.target.closest("[data-del]");
      if (del) {
        var id = del.getAttribute("data-del");
        if (!confirm("确定删除这条注册记录吗？")) return;
        var list = load().filter(function (f) { return f.id !== id; });
        persist(list);
        render();
        return;
      }
      var img = e.target.closest(".fan-avatar[data-zoom]");
      if (img) {
        openModal('<h3>头像大图</h3><p class="modal-sub">点击空白处或按 Esc 关闭</p>' +
          '<img class="zoom-img" src="' + img.getAttribute("src") + '" alt="头像大图">');
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", function () {
      if (!load().length) { alert("还没有任何注册记录。"); return; }
      if (!confirm("确定清空所有注册记录吗？此操作不可撤销。")) return;
      localStorage.removeItem(KEY);
      render();
    });
  }

  /* ---------- 3. 公约弹层 ---------- */
  var PACT = [
    "尊重每一位球员、球队与球迷，不因立场不同进行人身攻击。",
    "讨论以数据与事实为依据，转载内容请注明来源。",
    "禁止发布广告、刷屏、引战与任何违法违规内容。",
    "理性看待胜负与排名，不贬损他人热爱。",
    "尊重版权：本站球员照片与数据仅用于学习演示，不用于商业用途。",
    "违反公约的账号，管理员有权删除其注册信息。"
  ];

  function openModal(html) {
    modalBody.innerHTML = html;
    modal.hidden = false;
    document.body.classList.add("modal-open");
    modalX.focus();
  }
  function closeModal() {
    modal.hidden = true;
    modalBody.innerHTML = "";
    document.body.classList.remove("modal-open");
  }

  if (pactLink) {
    pactLink.addEventListener("click", function (e) {
      e.preventDefault();
      openModal(
        '<h3>球迷社区公约</h3>' +
        '<p class="modal-sub">NBA Legendary Data Center · 共 ' + PACT.length + ' 条</p>' +
        "<ol>" + PACT.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ol>" +
        '<p class="modal-tail">勾选“我已阅读并同意”即视为接受以上条款。</p>'
      );
    });
  }

  if (modal) {
    modalX.addEventListener("click", closeModal);
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeModal();       /* 点遮罩关闭 */
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !modal.hidden) closeModal();
    });
  }

  /* 首次渲染 */
  render();
})();
