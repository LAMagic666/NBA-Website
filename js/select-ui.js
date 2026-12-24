/* ============================================================
 * select-ui.js —— 把原生 <select> 换成「跟随鼠标」的自定义下拉
 * 为什么这么做：原生 select 的选项列表由浏览器绘制，位置和样式都改不了，
 *              要「鼠标在哪就显示在哪」只能自己画。
 * 做法：保留原生 select（只负责存值，交给原来的 doSearch 读取），
 *      在它旁边生成触发器按钮 + 一个共用的浮动选项面板。
 * 知识点：DOM 创建/插入、getBoundingClientRect 取坐标、事件委托、
 *        自定义事件 new Event("change")、定时器控制延迟
 * ============================================================ */
(function selectUI() {
  var IDS = ["pos", "era", "sort"];
  var menu = document.createElement("div");
  menu.className = "sel-menu";
  document.body.appendChild(menu);

  var current = null;        /* 当前打开的 .sel-wrap */
  var pointer = { x: 0, y: 0 };
  var frozen = false;        /* 鼠标进入面板后固定位置 */
  var opened = false;
  var openAt = 0;
  var timers = { hover: null, close: null };

  function clearTimers() {
    clearTimeout(timers.hover);
    clearTimeout(timers.close);
  }

  function labelOf(sel) {
    var o = sel.options[sel.selectedIndex];
    return o ? o.textContent : "";
  }

  function sync(wrap) {
    var sel = wrap.querySelector("select");
    wrap.querySelector(".sel-text").textContent = labelOf(sel);
    wrap.querySelector(".sel-view").setAttribute("aria-label", labelOf(sel));
  }

  function close() {
    if (!current) return;
    sync(current);              /* 收起前先把触发器还原成“真正选中”的那项 */
    unlockWidth(current);
    current.classList.remove("on");
    current = null;
    frozen = false;
    opened = false;
    menu.classList.remove("on");
  }

  /* 预览时锁住触发器宽度，避免文字长短不同把整行挤来挤去 */
  function lockWidth(wrap) {
    var v = wrap.querySelector(".sel-view");
    if (!v.style.width) v.style.width = v.offsetWidth + "px";
  }
  function unlockWidth(wrap) {
    var v = wrap.querySelector(".sel-view");
    if (v) v.style.width = "";
  }

  function later(ms) {
    clearTimeout(timers.close);
    timers.close = setTimeout(close, ms);
  }

  /* 面板定位：指针在触发器上就贴到下方，否则跟到光标旁 */
  function place(wrap, x, y) {
    var r = wrap.getBoundingClientRect();
    if (x > r.left - 8 && x < r.right + 8 && y > r.top - 8 && y < r.bottom + 8) {
      x = r.left; y = r.bottom + 4;
    }
    var w = menu.offsetWidth || 160, h = menu.offsetHeight || 200;
    var left = Math.min(x + 10, window.innerWidth - w - 10);
    var top = Math.min(y + 10, window.innerHeight - h - 10);
    menu.style.left = Math.max(8, left) + "px";
    menu.style.top = Math.max(8, top) + "px";
  }

  function open(wrap, x, y) {
    var sel = wrap.querySelector("select");
    var html = "";
    for (var i = 0; i < sel.options.length; i++) {
      var o = sel.options[i];
      html += '<button type="button" class="sel-opt' +
        (i === sel.selectedIndex ? " on" : "") + '" data-v="' +
        o.value.replace(/"/g, "&quot;") + '">' + o.textContent + "</button>";
    }
    menu.innerHTML = html;
    menu.classList.add("on");
    wrap.classList.add("on");
    current = wrap;
    opened = true;
    frozen = false;
    openAt = Date.now();
    if (x == null) { var r = wrap.getBoundingClientRect(); x = r.left; y = r.bottom; }
    place(wrap, x, y);
  }

  /* ---------- 把每个 select 包成「原生隐藏 + 触发器」 ---------- */
  IDS.forEach(function (id) {
    var sel = document.getElementById(id);
    if (!sel) return;

    var wrap = document.createElement("span");
    wrap.className = "sel-wrap";
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.classList.add("sel-native");        /* CSS 里 display:none，只存值 */

    var view = document.createElement("button");
    view.type = "button";
    view.className = "sel-view";
    view.innerHTML = '<span class="sel-text"></span><i class="sel-car"></i>';
    wrap.appendChild(view);
    sync(wrap);

    /* 悬停即展开（和搜索建议保持一致），并跟随光标 */
    wrap.addEventListener("mouseenter", function (e) {
      pointer.x = e.clientX; pointer.y = e.clientY;
      clearTimeout(timers.hover);
      timers.hover = setTimeout(function () {
        if (!opened) open(wrap, pointer.x, pointer.y);
      }, 110);
    });
    wrap.addEventListener("mousemove", function (e) {
      pointer.x = e.clientX; pointer.y = e.clientY;
      if (opened && current === wrap && !frozen) place(wrap, pointer.x, pointer.y);
    });
    wrap.addEventListener("mouseleave", function () {
      clearTimeout(timers.hover);
      later(280);
    });

    /* 点击也能开关（不依赖悬停） */
    view.addEventListener("click", function (e) {
      e.stopPropagation();
      if (current === wrap) close();
      else open(wrap, e.clientX, e.clientY);
    });

    /* 原生值被代码改动（比如重置按钮）时同步文字 */
    sel.addEventListener("change", function () { sync(wrap); });
  });

  /* 悬停到面板上：不关闭、位置固定，方便点击 */
  menu.addEventListener("mouseenter", function () {
    clearTimers();
    frozen = true;
  });
  menu.addEventListener("mouseleave", function () { later(180); });

  /* ---------- 悬停预览：鼠标停在哪一项，触发器就显示哪一项；移开还原 ---------- */
  menu.addEventListener("mouseover", function (e) {
    var opt = e.target.closest(".sel-opt");
    if (!opt || !current) return;
    lockWidth(current);
    current.querySelector(".sel-text").textContent = opt.textContent;
  });
  menu.addEventListener("mouseout", function (e) {
    var opt = e.target.closest(".sel-opt");
    if (!opt || !current) return;
    /* 只是移到同一项的子节点上不算离开 */
    var to = e.relatedTarget && e.relatedTarget.closest
      ? e.relatedTarget.closest(".sel-opt") : null;
    if (to !== opt) {
      sync(current);
      unlockWidth(current);
    }
  });

  /* 选中一项：写回原生 select 并派发 change（#sort 的 onchange 会触发查询） */
  menu.addEventListener("mousedown", function (e) {
    var opt = e.target.closest(".sel-opt");
    if (!opt || !current) return;
    e.preventDefault();
    var sel = current.querySelector("select");
    sel.value = opt.getAttribute("data-v");
    sync(current);
    sel.dispatchEvent(new Event("change"));   /* 让原有逻辑（doSearch 等）照常跑 */
    close();
  });

  /* 页面滚动 / Esc / 点空白 → 关闭（刚打开 250ms 内忽略滚动，防误关） */
  window.addEventListener("scroll", function () {
    if (!opened) return;
    if (Date.now() - openAt < 250) return;
    close();
  }, { passive: true });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  document.addEventListener("click", function (e) {
    if (current && !current.contains(e.target) && !menu.contains(e.target)) close();
  });

  /* 供外部（如重置按钮）手动刷新文字 */
  window.syncSelectUI = function () {
    IDS.forEach(function (id) {
      var sel = document.getElementById(id);
      if (sel && sel.closest(".sel-wrap")) sync(sel.closest(".sel-wrap"));
    });
  };
})();
