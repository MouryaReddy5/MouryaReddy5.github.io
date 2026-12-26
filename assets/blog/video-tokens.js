// "How does a video become tokens?" The scene is drawn by code, then shrunk and cut with the rule in video-rule.js.
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var W = 1280, H = 720, FPS = 30, STAY = 2; // the cat is on screen for 2 seconds
  var LEN = [10, 30, 60, 120, 300, 600, 1800, 3600, 7200];
  var NAME = ["10 seconds", "30 seconds", "1 minute", "2 minutes", "5 minutes", "10 minutes", "30 minutes", "1 hour", "2 hours"];
  var st = { i: 0, maker: false, orig: false, place: 0.615 };
  var num = function (x) { return Math.round(x).toLocaleString("en-US"); };
  var secs = function (g) { return g < 1 ? g.toFixed(1) : g < 10 ? g.toFixed(1).replace(".0", "") : String(Math.round(g)); };

  // ---- the scene, 1280 x 720 ----
  function scene(c, cat) {
    var r = function (col, x, y, w, h) { c.fillStyle = col; c.fillRect(x, y, w, h); };
    var t = function (s, x, y, f, col, a) { c.font = f; c.fillStyle = col; c.textAlign = a || "center"; c.fillText(s, x, y); };
    var i, j;
    r("#cfe3ee", 0, 0, W, H);
    r("#d9b48f", 60, 40, 760, 500); r("#c79f78", 60, 40, 760, 14);            // bakery
    for (i = 0; i < 4; i++) { r("#fff7ea", 110 + i * 180, 84, 116, 110); r("#7d98a8", 118 + i * 180, 92, 47, 94); r("#7d98a8", 171 + i * 180, 92, 47, 94); }
    r("#7c2f22", 90, 226, 700, 70); t("BAKERY", 440, 279, "700 50px Georgia, serif", "#fff3df");
    for (i = 0; i < 14; i++) r(i % 2 ? "#fff3df" : "#c1573b", 90 + i * 50, 296, 50, 30);
    r("#4a5f6b", 100, 336, 420, 180);                                          // window with bread
    for (i = 0; i < 2; i++) { r("#8a6242", 110, 412 + i * 84, 400, 8); for (j = 0; j < 6; j++) { c.fillStyle = j % 2 ? "#e0a558" : "#c98238"; c.beginPath(); c.ellipse(148 + j * 64, 398 + i * 84, 26, 15, 0, 0, 7); c.fill(); } }
    r("#5b3a29", 570, 336, 170, 204); r("#86a5b3", 590, 354, 130, 100); c.fillStyle = "#e8c46a"; c.beginPath(); c.arc(724, 470, 7, 0, 7); c.fill();
    r("#ffffff", 598, 366, 114, 74); t("Open 8 to 6", 655, 391, "600 18px Helvetica, Arial, sans-serif", "#222"); t("Closed Sunday", 655, 411, "15px Helvetica, Arial, sans-serif", "#222"); t("Ring the bell", 655, 430, "15px Helvetica, Arial, sans-serif", "#222");
    r("#a9bcc4", 860, 110, 360, 430);                                          // building next door
    for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) r(i + j === 3 ? "#f5dd8f" : "#6f8794", 894 + j * 106, 144 + i * 118, 76, 84);
    r("#b9b4aa", 0, 540, W, 50); r("#8d8a84", 0, 586, W, 6); r("#5d6166", 0, 592, W, 128);  // pavement and road
    for (i = 0; i < 7; i++) r("#e6e2d3", 40 + i * 190, 652, 100, 8);
    r("#6b4a33", 1108, 330, 22, 214);                                          // tree
    [[1118, 270, 84], [1062, 312, 58], [1176, 316, 60]].forEach(function (q, k) { c.fillStyle = k ? "#5c9a62" : "#4c8a55"; c.beginPath(); c.arc(q[0], q[1], q[2], 0, 7); c.fill(); });
    if (cat == null) return;
    var x = 330 + cat * 560, y = 556, s = Math.sin(cat * 38) * 11;             // the cat
    c.fillStyle = c.strokeStyle = "#1f1d1c"; c.lineCap = "round"; c.lineWidth = 10;
    [[-38, s], [-24, -s], [26, -s], [40, s]].forEach(function (q) { c.beginPath(); c.moveTo(x + q[0], y); c.lineTo(x + q[0] + q[1], y + 32); c.stroke(); });
    c.beginPath(); c.ellipse(x, y - 6, 56, 23, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(x - 50, y - 10); c.quadraticCurveTo(x - 92, y - 16, x - 84, y - 60); c.stroke();
    c.beginPath(); c.arc(x + 62, y - 26, 22, 0, 7); c.fill();
    c.beginPath(); c.moveTo(x + 44, y - 38); c.lineTo(x + 48, y - 64); c.lineTo(x + 62, y - 46); c.lineTo(x + 76, y - 64); c.lineTo(x + 81, y - 36); c.fill();
    c.fillStyle = "#e8c46a"; c.beginPath(); c.arc(x + 71, y - 29, 4, 0, 7); c.fill();
  }
  function canvas(w, h) { var k = document.createElement("canvas"); k.width = w; k.height = h; return k; }
  function shrink(src, w, h) { // halve step by step, so nothing is skipped
    var a = src;
    while (a.width / 2 > w && a.height / 2 > h) { var b = canvas(Math.ceil(a.width / 2), Math.ceil(a.height / 2)), x = b.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(a, 0, 0, b.width, b.height); a = b; }
    var o = canvas(w, h), c = o.getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(a, 0, 0, w, h); return o;
  }

  // ---- which frames does the model look at? ----
  function look() {
    var L = LEN[st.i], v = videoTokens(L, FPS, H, W, st.maker), start = st.place * (L - STAY), hit = [], best = null, near = [], mid = start + STAY / 2, k, t;
    for (k = 0; k < v.frames; k++) {
      t = evenRound(k * (v.total - 1) / (v.frames - 1)) / FPS;
      if (t >= start && t < start + STAY) hit.push(t);
      if (Math.abs(t - mid) <= 15) near.push(t);
      if (best === null || Math.abs(t - mid) < Math.abs(best - mid)) best = t;
    }
    return { L: L, v: v, start: start, hit: hit, near: near, best: best, cat: hit.length ? (best - start) / STAY : null };
  }

  var full = canvas(W, H), pic = $("frame");
  function draw() {
    var o = look(), v = o.v, c = pic.getContext("2d"), a, i;
    scene(full.getContext("2d"), st.orig ? 0.5 : o.cat);
    pic.width = W; pic.height = H;
    if (st.orig) c.drawImage(full, 0, 0);
    else {
      c.imageSmoothingEnabled = false; c.drawImage(shrink(full, v.w, v.h), 0, 0, W, H);
      c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1.6; c.beginPath();
      for (a = v.w / 32, i = 1; i < a; i++) { c.moveTo(i * W / a, 0); c.lineTo(i * W / a, H); }
      for (a = v.h / 32, i = 1; i < a; i++) { c.moveTo(0, i * H / a); c.lineTo(W, i * H / a); }
      c.stroke();
    }
    pic.setAttribute("aria-label", st.orig ? "The original frame: a cat walks past a bakery" : "The frame as the model gets it, " + v.w + " by " + v.h + " pixels, " + (o.cat === null ? "with no cat" : "with the cat"));
    $("tag").textContent = st.orig ? "the video, " + W + " × " + H : "what the model gets, " + v.w + " × " + v.h;
    $("len").value = st.i; $("lenName").textContent = NAME[st.i]; $("len").setAttribute("aria-valuetext", NAME[st.i]);
    $("sGap").textContent = "every " + secs(v.gap) + " s";
    $("sPer").textContent = num(v.per); $("sTok").textContent = num(v.tokens);
    $("bOrig").setAttribute("aria-pressed", st.orig); $("bOrig").textContent = st.orig ? "Show what the model gets" : "Show the original";
    [["bSmall", false], ["bLarge", true]].forEach(function (q) { $(q[0]).setAttribute("aria-pressed", st.maker === q[1]); });
    var n = o.hit.length, odds = Math.min(1, STAY / v.gap);
    $("vTitle").textContent = n ? "The cat is in " + n + " of " + num(v.frames) + " frames" : "The model never sees the cat";
    $("vSay").innerHTML = n
      ? "The video has " + num(v.total) + " frames, and the model looks at " + num(v.frames) + ". " + (odds < 1 ? "It got lucky: with looks this far apart, a 2-second moment is caught about <b>" + Math.round(odds * 100) + "%</b> of the time." : "They're close enough that a 2-second moment can't slip through.")
      : "It looks once every " + secs(v.gap) + " seconds, and the cat was there for only 2. A moment that short is caught about <b>" + Math.round(odds * 100) + "%</b> of the time.";
    strip(o);
  }
  function strip(o) { // up to 24 seconds around the cat
    var span = Math.min(24, o.L), a = Math.max(0, Math.min(o.L - span, o.start + STAY / 2 - span / 2)), X = function (t) { return 8 + (t - a) / span * 784; }, h = "";
    h += '<rect x="' + X(o.start) + '" y="8" width="' + (STAY / span * 784) + '" height="44" rx="6" style="fill:var(--accent-soft)"/><line x1="8" x2="792" y1="52" y2="52" style="stroke:var(--line);stroke-width:2"/>';
    o.near.forEach(function (t) { if (t < a - .01 || t > a + span + .01) return; var on = o.hit.indexOf(t) >= 0; h += '<line x1="' + X(t) + '" x2="' + X(t) + '" y1="' + (on ? 14 : 26) + '" y2="52" style="stroke:var(--' + (on ? "accent" : "c1") + ');stroke-width:' + (on ? 5 : 3) + ';stroke-linecap:round"/>'; });
    $("strip").innerHTML = h;
    $("stripSay").textContent = (span < o.L ? "24 seconds of the video, around the cat" : "the whole video");
  }
  $("len").oninput = function () { st.i = +this.value; st.orig = false; draw(); };
  $("bOrig").onclick = function () { st.orig = !st.orig; draw(); };
  $("bCat").onclick = function () { var p; do p = Math.random(); while (Math.abs(p - st.place) < .05); st.place = p; st.orig = false; draw(); };
  $("bSmall").onclick = function () { st.maker = false; draw(); };
  $("bLarge").onclick = function () { st.maker = true; draw(); };
  draw();

  // ---- one minute, saving by saving ----
  (function () {
    var v = videoTokens(60, FPS, H, W), b = (1280 / 32) * (704 / 32);
    var rows = [["Every frame, full size", v.total * b], ["Look twice a second", v.frames * b], ["Join frames in pairs", v.steps * b], ["Shrink each frame", v.tokens]];
    $("save").innerHTML = rows.map(function (q) { return '<div class="vrow"><span>' + q[0] + '</span><div><i style="width:' + Math.max(.4, q[1] / rows[0][1] * 100) + '%"></i></div><b>' + num(q[1]) + "</b></div>"; }).join("");
  })();

  // ---- the table ----
  $("sizes").innerHTML = "<tr><th>Video</th><th>Looks</th><th>Small budget</th><th>Large budget</th></tr>" + [0, 2, 4, 5, 7].map(function (i) {
    var a = videoTokens(LEN[i], FPS, H, W), b = videoTokens(LEN[i], FPS, H, W, true), f = function (v) { return "<td><b>" + num(v.tokens) + "</b><br>" + v.w + " × " + v.h + "</td>"; };
    return "<tr><td>" + NAME[i] + "</td><td>every " + secs(a.gap) + " s</td>" + f(a) + f(b) + "</tr>";
  }).join("");

  $("yr").textContent = new Date().getFullYear();
  window.videoDemo = { st: st, look: look, draw: draw };
})();
