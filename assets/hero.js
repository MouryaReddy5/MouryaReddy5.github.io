/* Hero drawing: video frames stream past, the relevant ones are picked out and flow into an answer. No photo, all drawn. */
(function () {
  var cv = document.getElementById("heroArt"); if (!cv) return;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function v(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || "#888"; }
  var C = {}, W = 0, H = 0, dpr = 1, g = cv.getContext("2d");
  function colors() { C = { acc: v("--accent"), line: v("--line"), muted: v("--muted"), c1: v("--c1"), c3: v("--c3"), card: v("--card"), fg: v("--fg") }; }
  function size() {
    dpr = window.devicePixelRatio || 1; W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  var SPEED = 26, flights = [], got = 0, pulse = 0, last = 0, t = 40, seen = {};
  function rr(x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
  function geom() {
    var fw = Math.max(40, Math.min(96, W / 5)), fh = fw * 0.62, gap = fw * 0.22;
    return { fw: fw, fh: fh, gap: gap, y: H * 0.18, scan: W * 0.55, ax: W * 0.55, ay: H * 0.72, ar: Math.max(18, Math.min(H * 0.13, fw * 0.42)) };
  }
  function relevant(id) { return id % 4 === 1 || id % 7 === 3; }
  function draw(dt) {
    var G = geom(), step = G.fw + G.gap;
    g.clearRect(0, 0, W, H);
    /* film strip rails */
    g.strokeStyle = C.line; g.lineWidth = 1;
    [G.y - 8, G.y + G.fh + 8].forEach(function (yy) { g.beginPath(); g.moveTo(0, yy); g.lineTo(W, yy); g.stroke(); });
    /* frames */
    var D = t * SPEED, lo = Math.ceil((D - W - G.fw) / step), hi = Math.floor(D / step) + 1;
    for (var id = lo; id <= hi; id++) {
      var x = W - (D - id * step);
      var rel = relevant(id), past = x + G.fw / 2 < G.scan;
      rr(x, G.y, G.fw, G.fh, 5);
      if (rel && past) { g.fillStyle = C.acc; g.globalAlpha = 0.18; g.fill(); g.globalAlpha = 1; g.strokeStyle = C.acc; g.lineWidth = 1.6; g.stroke(); }
      else { g.fillStyle = C.card; g.fill(); g.strokeStyle = C.line; g.lineWidth = 1.2; g.stroke(); }
      /* a tiny scene inside each frame */
      g.globalAlpha = rel && past ? 0.9 : 0.45;
      g.fillStyle = rel ? C.acc : C.c1;
      g.beginPath(); g.arc(x + G.fw * (0.3 + 0.08 * (id % 3)), G.y + G.fh * 0.42, G.fh * 0.14, 0, 7); g.fill();
      g.fillStyle = C.c3; g.fillRect(x + G.fw * 0.12, G.y + G.fh * 0.72, G.fw * (0.5 + 0.1 * (id % 4)), 2);
      g.globalAlpha = 1;
      if (rel && past && !seen[id]) { seen[id] = 1; flights.push({ x: G.scan, p: 0 }); }
    }
    /* scan line */
    g.strokeStyle = C.acc; g.lineWidth = 1.5; g.setLineDash([4, 4]);
    g.beginPath(); g.moveTo(G.scan, G.y - 16); g.lineTo(G.scan, G.y + G.fh + 16); g.stroke(); g.setLineDash([]);
    /* flights from frame to answer */
    flights.forEach(function (f) {
      f.p += dt / 1.3;
      var e = f.p < 1 ? 1 - Math.pow(1 - f.p, 2) : 1;
      var sx = f.x, sy = G.y + G.fh + 8, cx = sx, cy = (sy + G.ay) / 2, x = (1 - e) * (1 - e) * sx + 2 * (1 - e) * e * cx + e * e * G.ax, y = (1 - e) * (1 - e) * sy + 2 * (1 - e) * e * cy + e * e * (G.ay - G.ar);
      g.fillStyle = C.acc; g.globalAlpha = 0.85; rr(x - 7, y - 5, 14, 10, 3); g.fill(); g.globalAlpha = 1;
      if (f.p >= 1 && !f.done) { f.done = 1; got = Math.min(3, got + 1); pulse = 1; }
    });
    flights = flights.filter(function (f) { return f.p < 1; });
    /* answer node */
    pulse = Math.max(0, pulse - dt * 1.6);
    g.beginPath(); g.arc(G.ax, G.ay, G.ar + pulse * 8, 0, 7);
    g.fillStyle = C.acc; g.globalAlpha = 0.12 + pulse * 0.15; g.fill(); g.globalAlpha = 1;
    g.beginPath(); g.arc(G.ax, G.ay, G.ar, 0, 7); g.strokeStyle = C.acc; g.lineWidth = 2; g.stroke();
    /* evidence ticks filling the answer */
    for (var i = 0; i < 3; i++) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / 3;
      g.beginPath(); g.arc(G.ax + Math.cos(a) * G.ar * 0.42, G.ay + Math.sin(a) * G.ar * 0.42, G.ar * 0.2, 0, 7);
      if (i < got) { g.fillStyle = C.acc; g.fill(); } else { g.strokeStyle = C.line; g.lineWidth = 1.2; g.stroke(); }
    }
    if (got >= 3 && pulse === 0) { got = 0; }
    /* labels */
    g.font = "12px " + (v("--sans") || "sans-serif"); g.fillStyle = C.muted; g.textAlign = "left"; g.textBaseline = "middle";
    g.fillText("video frames", W * 0.13, G.y + G.fh + 26);
    g.textAlign = "left"; g.fillText("answer", G.ax + G.ar + 10, G.ay);
  }
  var visible = true, raf = 0;
  function loop(now) {
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; t += dt;
    draw(dt);
    raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
  }
  function start() { if (!raf && !reduce) { last = 0; raf = requestAnimationFrame(loop); } }
  function init() {
    colors(); size();
    if (reduce) { t = 7; for (var i = 0; i < 40; i++) draw(0.05); return; }
    start();
  }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) start(); }).observe(cv);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) start(); });
  window.addEventListener("resize", function () { size(); if (reduce) draw(0); });
  window.addEventListener("themechange", function () { colors(); if (reduce) draw(0); });
  if (document.readyState === "complete") init(); else window.addEventListener("load", init);
})();
