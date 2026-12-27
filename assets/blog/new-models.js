// "What do 2026's new models change?" Memory sums, a fixed-size notepad, and two ways to write.
(function () {
  var $ = function (i) { return document.getElementById(i); }, slow = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var css = function (n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); };

  /* ---------- memory for the notes, in bytes for each token ---------- */
  var CARD = 24, GIB = Math.pow(2, 30), KINDS = [["An ordinary design", 43 * 8 * 128 * 2 * 2], ["DeepSeek-V4-Flash", 21 * (512 + 128) / 4 + 20 * 512 / 128], ["DeepSeek-V4.1-Flash", 890]];
  var rows = KINDS.map(function (k) { var d = document.createElement("div"); d.innerHTML = "<span>" + k[0] + "</span><div class=\"nntrack\"><i></i></div><b></b>"; $("nnBars").appendChild(d); return d; });
  function size(g) { return g >= 10 ? g.toFixed(0) + " GiB" : g >= 1 ? g.toFixed(1) + " GiB" : g * 1024 >= 10 ? (g * 1024).toFixed(0) + " MiB" : (g * 1024).toFixed(1) + " MiB"; }
  function memory() {
    var e = +$("nnLen").value, n = 1024 * Math.pow(2, e), g = KINDS.map(function (k) { return k[1] * n / GIB; }), cards = Math.ceil(g[0] / CARD);
    rows.forEach(function (r, i) { var b = r.querySelector("i"); b.style.width = Math.min(100, 100 * g[i] / CARD) + "%"; b.className = g[i] > CARD ? "over" : ""; r.querySelector("b").textContent = size(g[i]); });
    $("nnName").textContent = e === 10 ? "1M tokens" : Math.pow(2, e) + "K tokens"; $("nnLen").setAttribute("aria-valuetext", n.toLocaleString("en-US") + " tokens");
    $("nnT").textContent = e < 3 ? "A short chat" : e < 7 ? "A long document" : e < 9 ? "A few books" : "A shelf of books";
    $("nnS").textContent = g[0] > CARD ? "The ordinary notes need " + cards + " cards for one reader. The new ones take " + size(g[1]) + " and " + size(g[2]) + "." : e < 3 ? "Everything fits easily. At this length, you'd hardly notice the difference." : e < 7 ? "The ordinary notes start to matter, above all with many readers at once." : "The ordinary notes nearly fill the card, for one reader. Now go one step longer.";
  }
  $("nnLen").oninput = memory; memory();

  /* ---------- drawing a grid of squares ---------- */
  function grid(el, n, cols, colour) {
    var r = window.devicePixelRatio || 1, w = el.clientWidth || 300, s = w / cols, h = Math.ceil(n / cols) * s, c = el.getContext("2d"), i;
    if (el.width !== Math.round(w * r) || el.height !== Math.round(h * r)) { el.width = Math.round(w * r); el.height = Math.round(h * r); }
    c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h);
    for (i = 0; i < n; i++) { c.fillStyle = colour(i); c.beginPath(); c.roundRect((i % cols) * s + 1, Math.floor(i / cols) * s + 1, s - 2, s - 2, Math.min(3, s / 5)); c.fill(); }
  }
  function off() { return "color-mix(in oklab, " + css("--fg") + " 13%, " + css("--card") + ")"; }

  /* ---------- the notepad ---------- */
  var D = 32, FACTS = [8, 16, 32, 64, 128, 256], pad = { seed: 1, n: 32, ok: [] };
  function dice(a) { return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function test(n, seed) {
    var r = dice(seed), S = new Float64Array(D * D), i, j, f;
    function unit() { var v = [], s = 0, k; for (k = 0; k < D; k++) { v[k] = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); s += v[k] * v[k]; } s = Math.sqrt(s); return v.map(function (x) { return x / s; }); }
    function read(k) { var o = []; for (i = 0; i < D; i++) { o[i] = 0; for (j = 0; j < D; j++) o[i] += S[i * D + j] * k[j]; } return o; }
    function many(m) { var a = []; while (a.length < m) a.push(unit()); return a; }
    var L = many(26), K = many(n), A = K.map(function () { return Math.floor(r() * 26); });
    for (f = 0; f < n; f++) { var o = read(K[f]); for (i = 0; i < D; i++) for (j = 0; j < D; j++) S[i * D + j] += (L[A[f]][i] - o[i]) * K[f][j]; }
    return K.map(function (k, q) { var o = read(k), best = -1e9, at = 0; L.forEach(function (l, z) { var s = 0; for (i = 0; i < D; i++) s += l[i] * o[i]; if (s > best) { best = s; at = z; } }); return at === A[q]; });
  }
  function drawPad() { var on = css("--c1"), no = off(); grid($("nnPad"), 256, 32, function (i) { return i >= pad.n ? "transparent" : pad.ok[i] ? on : no; }); }
  function doPad() {
    pad.ok = test(pad.n, pad.seed); drawPad(); var c = pad.ok.filter(Boolean).length, r = c / pad.n;
    $("nnPadS").innerHTML = "<b>" + c + " of " + pad.n + "</b> remembered. " + (r > .9 ? "There's still room on the page." : r > .6 ? "The page is filling up, and older facts start to go." : "The newest facts are safe. The oldest have been written over.") + " Ordinary notes would take " + (pad.n * 64).toLocaleString("en-US") + " numbers. The pad always takes 1,024.";
  }
  FACTS.forEach(function (n) { var b = document.createElement("button"); b.type = "button"; b.textContent = n; b.setAttribute("aria-pressed", n === pad.n); b.onclick = function () { pad.n = n; [].forEach.call($("nnPick").children, function (x) { x.setAttribute("aria-pressed", x === b); }); doPad(); }; $("nnPick").appendChild(b); });
  $("nnNew").onclick = function () { pad.seed = 1 + Math.floor(Math.random() * 1e6); doPad(); }; doPad();

  /* ---------- one at a time, or a block at once ---------- */
  var N = 256, PER = 16, ONE = 24, BLK = 96, race = { on: 0, a: 0, b: 0 }, rank = [], q = dice(5), i, j, t;
  for (i = 0; i < N; i++) rank[i] = i; for (i = N - 1; i > 0; i--) { j = Math.floor(q() * (i + 1)); t = rank[i]; rank[i] = rank[j]; rank[j] = t; }
  function runs(n) { return n + (n === 1 ? " run" : " runs"); }
  function drawRace() {
    var on = css("--c1"), hot = css("--accent"), no = off(), a = race.a, b = race.b * PER;
    grid($("nnOne"), N, 16, function (i) { return i < a ? (i === a - 1 && a < N ? hot : on) : no; });
    grid($("nnBlk"), N, 16, function (i) { return rank[i] < b ? (rank[i] >= b - PER && b < N ? hot : on) : no; });
    $("nnOneS").textContent = runs(a) + (a === N ? ", done" : ""); $("nnBlkS").textContent = runs(race.b) + (b === N ? ", done" : "");
  }
  function step(id, t0) { if (race.on !== id) return; var d = performance.now() - t0; race.a = Math.min(N, Math.floor(d / ONE)); race.b = Math.min(N / PER, Math.floor(d / BLK)); drawRace(); if (race.a < N) requestAnimationFrame(function () { step(id, t0); }); else race.on = 0; }
  $("nnGo").onclick = function () { if (slow) { race.a = N; race.b = N / PER; return drawRace(); } race.on = Math.random() + 1; step(race.on, performance.now()); };
  drawRace();

  function again() { drawPad(); drawRace(); }
  addEventListener("resize", again); new MutationObserver(again).observe(document.documentElement, { attributes: true }); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", again);
  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
  window.newDemo = { test: test, race: race, pad: pad };
})();
