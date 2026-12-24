/* ============================================================
 * bgm.js —— 导航栏背景音乐开关（跨页续播）
 * 知识点：Audio 对象、play / pause 事件、sessionStorage、
 *         requestAnimationFrame 淡入、pagehide / visibilitychange
 *
 * 跨页续播原理：
 *   纯多页站点切页会重建 Audio，没法让声音"不断"；
 *   但可以把「是否在播 + 播到第几秒」存进 sessionStorage（同一标签页共享），
 *   新页面加载后先跳到上次的位置再播放，并做 220ms 淡入盖住接缝，
 *   听感上就是接着放，而不是从头开始。
 * ============================================================ */

(function bgmCtrl() {
  var btn = document.getElementById("bgmBtn");
  if (!btn) return;

  var SRC = "../images/media/bgm.m4a";
  var BASE_VOL = 0.45;          /* 背景音乐，不盖过人声 */
  var K_ON = "bgmOn";           /* "1" 在播 / "0" 用户暂停 */
  var K_POS = "bgmPos";         /* 上次播到的秒数 */

  var audio = new Audio(SRC);
  audio.loop = true;            /* 循环播放 */
  audio.volume = BASE_VOL;
  audio.preload = "none";       /* 不点就不下载，省流量 */

  var userPaused = false;       /* 用户在本页手动暂停过 */
  var gestureArmed = false;     /* 是否已挂上"首次交互续播" */

  function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }

  function markOn() {
    btn.classList.add("on");
    btn.setAttribute("aria-label", "暂停背景音乐");
    btn.title = "暂停背景音乐";
  }
  function markOff() {
    btn.classList.remove("on");
    btn.setAttribute("aria-label", "播放背景音乐");
    btn.title = "播放背景音乐";
  }

  /* 用媒体事件驱动按钮状态，而不是依赖 play() 的 Promise */
  audio.addEventListener("play", markOn);
  audio.addEventListener("pause", markOff);
  audio.addEventListener("ended", markOff);

  /* ---------- 1. 记进度：切页前把"播到哪了"存下来 ---------- */
  var lastSave = 0;
  function saveState() {
    if (audio.paused) return;                 /* 没在播就不用记位置 */
    if (!isFinite(audio.currentTime)) return;
    ssSet(K_POS, audio.currentTime.toFixed(2));
  }
  audio.addEventListener("timeupdate", function () {
    var now = Date.now();
    if (now - lastSave < 700) return;         /* 节流：约 0.7 秒记一次，够用又不费性能 */
    lastSave = now;
    saveState();
  });
  /* pagehide 比 unload 可靠（后退缓存、移动端都能触发） */
  window.addEventListener("pagehide", saveState);
  window.addEventListener("beforeunload", saveState);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) saveState();         /* 切到别的标签页也先记一笔 */
  });

  /* ---------- 2. 淡入：盖住切页这一瞬间的接缝 ---------- */
  function fadeTo(target, ms) {
    var start = audio.volume;
    var t0 = performance.now();
    function step(now) {
      if (audio.paused) return;
      var k = Math.min(1, (now - t0) / ms);
      audio.volume = start + (target - start) * k;
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
    /* 保险：标签页在后台时 rAF 会被暂停，用定时器兜底把音量拉满 */
    setTimeout(function () { if (!audio.paused) audio.volume = target; }, ms + 80);
  }

  function targetVolume() {
    return BASE_VOL;            /* 固定音量；不持久化音量，避免淡入中途暂停把"半截音量"存下来 */
  }

  /* ---------- 3. 播放（自动播放被拦时，等用户第一次交互再续） ---------- */
  function armGestureFallback() {
    if (gestureArmed) return;
    gestureArmed = true;
    function onGesture(e) {
      var onBtn = e.target && e.target.closest && e.target.closest("#bgmBtn");
      document.removeEventListener("pointerdown", onGesture, true);
      document.removeEventListener("keydown", onGesture, true);
      gestureArmed = false;
      if (onBtn) return;         /* 点在音乐按钮上：交给按钮自己的逻辑，避免"刚续播又被按停" */
      if (ssGet(K_ON) === "1" && !userPaused && audio.paused) playWithFade(120);
    }
    document.addEventListener("pointerdown", onGesture, true);
    document.addEventListener("keydown", onGesture, true);
  }

  function playWithFade(fadeMs) {
    if (!audio.paused) return;
    var target = targetVolume();
    audio.volume = fadeMs ? 0 : target;
    var p;
    try { p = audio.play(); } catch (e) { markOff(); return; }
    if (p && p.then) {
      p.then(function () {
        if (fadeMs) fadeTo(target, fadeMs);
      }).catch(function () {
        markOff();
        armGestureFallback();     /* 浏览器拦了自动播放：等第一次点击/按键再播 */
      });
    } else if (fadeMs) {
      fadeTo(target, fadeMs);
    }
  }

  /* ---------- 4. 进入新页面：跳到上次的位置再放 ---------- */
  function resumeFromSaved() {
    if (userPaused) return;
    var pos = parseFloat(ssGet(K_POS) || "");
    if (!isFinite(pos) || pos < 0) pos = 0;

    function seekAndPlay() {
      var d = audio.duration;
      if (isFinite(d) && d > 1 && pos > d - 0.8) pos = 0;   /* 别停在结尾，直接从头 */
      try { audio.currentTime = pos; } catch (e) {}
      playWithFade(220);          /* 220ms 淡入，把"重建音频"的接缝藏掉 */
    }

    if (audio.readyState >= 1) { seekAndPlay(); return; }

    audio.preload = "auto";       /* 要续播，提前加载元数据 */
    audio.addEventListener("loadedmetadata", seekAndPlay, { once: true });
    audio.load();
  }

  /* ---------- 5. 按钮：播放 / 暂停 ---------- */
  btn.addEventListener("click", function () {
    if (audio.paused) {
      userPaused = false;
      ssSet(K_ON, "1");
      playWithFade(0);
    } else {
      userPaused = true;
      saveState();                /* 先记下当前位置，下次点了还能接着放 */
      audio.pause();
      ssSet(K_ON, "0");
    }
  });

  /* ---------- 启动：同一会话里上一页在播，就接着放 ---------- */
  if (ssGet(K_ON) === "1") {
    /* 不等图片加载完，尽早开声，缩短切页空档 */
    resumeFromSaved();
  }
})();
