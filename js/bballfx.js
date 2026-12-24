/* ============================================================
 * bballfx.js —— 首页背景「投篮」特效
 * 知识点：Canvas 绘图、requestAnimationFrame 动画循环、
 *        Math 随机数/三角函数、物理抛物线运动、对象数组管理
 * 说明：整层为装饰元素，pointer-events:none 不影响点击
 *
 * 球体用一张已抠好背景的真实篮球贴图（images/ball-sprite.png），
 * 每帧按自转角旋转绘制 —— 真球贴图 + 旋转，比用代码画缝线更像球。
 * ============================================================ */
(function () {
  var canvas = document.getElementById("bballFx");
  if (!canvas) return;

  /* 尊重系统「减少动态效果」设置 */
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    canvas.style.display = "none";
    return;
  }

  var ctx = canvas.getContext("2d");
  var W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

  /* ---------- 球体贴图 ---------- */
  var sprite = new Image();
  var spriteReady = false;
  sprite.onload = function () { spriteReady = true; };
  sprite.src = "../images/ball-sprite.png";

  /* ---------- 外发光贴图：径向渐变，边缘自然消隐 ---------- */
  function makeGlow() {
    var size = 160, r = size / 2;
    var c = document.createElement("canvas");
    c.width = size; c.height = size;
    var g = c.getContext("2d");
    var rg = g.createRadialGradient(r, r, r * 0.45, r, r, r);
    rg.addColorStop(0, "rgba(255,170,60,.10)");
    rg.addColorStop(0.6, "rgba(255,160,50,.04)");
    rg.addColorStop(1, "rgba(255,150,40,0)");
    g.fillStyle = rg; g.fillRect(0, 0, size, size);
    return c;
  }
  var glowTexture = makeGlow();

  /* ---------- 篮球对象 ---------- */
  var balls = [];
  var G = 2300;                 /* 重力加速度 px/s²（越大下坠越快） */
  var MAX = 16;                 /* 同屏最多几颗球 */
  var TRAIL_MAX = 8;            /* 残影采样点数 */

  function spawn() {
    if (balls.length >= MAX) return;
    var fromLeft = Math.random() > 0.5;
    var r = 24 + Math.random() * 18;                    /* 半径 24~42 */
    var x = fromLeft ? Math.random() * W * 0.42 : W * 0.58 + Math.random() * W * 0.42;
    var y = H + r * 2;
    var vx = (fromLeft ? 1 : -1) * (200 + Math.random() * 380);   /* 横速 200~580 */
    var vy = -(1250 + Math.random() * 480);                       /* 上抛 1250~1730 */
    balls.push({
      x: x, y: y, r: r,
      vx: vx, vy: vy,
      rot: Math.random() * Math.PI * 2,                 /* 自转角 */
      vrot: (Math.random() > 0.5 ? 1 : -1) * (5 + Math.random() * 7),  /* 5~12 rad/s */
      alpha: 0.78 + Math.random() * 0.18,
      trail: []
    });
  }

  /* ---------- 画一颗篮球 ---------- */
  function drawBall(b) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.globalAlpha = b.alpha;

    /* 外发光 */
    ctx.drawImage(glowTexture, -b.r * 1.55, -b.r * 1.55, b.r * 3.1, b.r * 3.1);

    /* 球体：贴图 + 自转 */
    if (spriteReady) {
      ctx.save();
      ctx.rotate(b.rot);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(sprite, -b.r, -b.r, b.r * 2, b.r * 2);
      ctx.restore();
    } else {
      /* 贴图还没加载好时的兜底：一个橙色圆 */
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.fillStyle = "#d9741f";
      ctx.fill();
    }

    ctx.restore();
  }

  /* ---------- 残影：极淡的速度拖尾 ---------- */
  function drawTrail(b) {
    for (var i = 0; i < b.trail.length; i++) {
      var t = b.trail[i];
      var k = (i + 1) / b.trail.length;
      ctx.beginPath();
      ctx.arc(t.x, t.y, b.r * (0.16 + 0.3 * k), 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,176,72," + (b.alpha * 0.045 * k * k).toFixed(3) + ")";
      ctx.fill();
    }
  }

  var last = 0, lastDraw = 0, rafId = 0, running = true;
  var MIN_GAP = 1000 / 60;      /* 60fps，球速快时更顺滑 */

  function loop(ts) {
    if (!running) return;
    if (!last) last = ts;
    var dt = Math.min((ts - last) / 1000, 0.05);
    last = ts;

    if (ts - lastDraw < MIN_GAP) {
      rafId = requestAnimationFrame(loop);
      return;
    }
    lastDraw = ts;

    ctx.clearRect(0, 0, W, H);
    for (var i = balls.length - 1; i >= 0; i--) {
      var b = balls[i];
      b.vy += G * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.vrot * dt;

      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > TRAIL_MAX) b.trail.shift();

      drawTrail(b);
      drawBall(b);

      if (b.y > H + b.r * 3 || b.x < -260 || b.x > W + 260) balls.splice(i, 1);
    }
    rafId = requestAnimationFrame(loop);
  }
  rafId = requestAnimationFrame(loop);

  /* 切到后台 / 最小化时暂停，回来再续 */
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(rafId);
    } else if (!running) {
      running = true;
      last = 0; lastDraw = 0;
      rafId = requestAnimationFrame(loop);
    }
  });

  /* ---------- 投球节奏：首屏先来三颗，之后更密集 ---------- */
  setTimeout(spawn, 120);
  setTimeout(spawn, 380);
  setTimeout(spawn, 700);
  setInterval(function () {
    if (Math.random() > 0.08) spawn();
  }, 340);
})();
