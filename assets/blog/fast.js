// "How do you make a model answer faster?" Replays real words and real guesses; times were measured on an Apple M5 laptop.
(function () {
  var $ = function (i) { return document.getElementById(i); }, D = FAST;
  var ALONE = 52.1, GUESS = 6.5, CHECK = [0, 52.7, 53.2, 55.4, 57.6, 57.9, 58.3, 58.6, 58.9]; // ms: one word alone, one guess, one trip that checks k guesses
  var esc = function (s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;"); };
  function group(el, names, cb, at) { names.forEach(function (t, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.setAttribute("aria-pressed", i === at); b.onclick = function () { [].forEach.call(el.children, function (x) { x.setAttribute("aria-pressed", x === b); }); cb(i); }; el.appendChild(b); }); }

  /* ---------- 1. the race ---------- */
  function race(T, k) {
    var p = 0, t = 0, n = T.ids.length, out = [];
    while (p < n) {
      var a = 0; while (a < k && p + a < n && T.roll[p][a] === T.ids[p + a]) a++;
      t += k * GUESS + CHECK[k]; out.push({ at: t, from: p, kept: a, to: Math.min(n, p + a + 1), g: T.roll[p].slice(0, k) }); p += a + 1;
    }
    return out;
  }
  var cur = 0, now = 0, on = false, seen = false, last = 0, R, end, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function setup() {
    var T = D.texts[cur], own = {}; R = race(T, +$("gK").value); end = Math.max(T.ids.length * ALONE, R[R.length - 1].at);
    R.forEach(function (r) { for (var i = r.from; i < r.from + r.kept; i++) own[i] = 1; });
    $("tAsk").textContent = T.q; $("lA").innerHTML = T.words.map(function (w) { return "<i>" + esc(w) + "</i>"; }).join("");
    $("lB").innerHTML = T.words.map(function (w, i) { return '<i class="' + (own[i] ? "g1" : "g2") + '">' + esc(w) + "</i>"; }).join("");
    $("rAt").max = Math.ceil(end); $("gV").textContent = $("gK").value; now = Math.min(now, end);
    $("rX").textContent = (T.ids.length * ALONE / R[R.length - 1].at).toFixed(1) + "\u00d7";
  }
  function fit() { // same height for every question, so the page never jumps
    var ask = 0, Q = $("tAsk"); Q.style.minHeight = 0;
    D.texts.forEach(function (T) { Q.textContent = T.q; ask = Math.max(ask, Math.ceil(Q.getBoundingClientRect().height)); });
    Q.style.minHeight = ask + "px"; setup(); draw();
  }
  function draw() {
    var n = D.texts[cur].ids.length, a = Math.min(n, Math.floor(now / ALONE)), k = 0; while (k < R.length && R[k].at <= now + 0.01) k++;
    var b = k ? R[k - 1].to : 0, done = now >= end, tA = n * ALONE, tB = R[R.length - 1].at;
    [["lA", a], ["lB", b]].forEach(function (x) { [].forEach.call($(x[0]).children, function (e, i) { e.classList.toggle("off", i >= x[1]); }); follow($(x[0]), x[1]); });
    $("rA").textContent = a; $("rB").textContent = k; $("cA").textContent = (Math.min(now, tA) / 1000).toFixed(1) + " s"; $("cB").textContent = (Math.min(now, tB) / 1000).toFixed(1) + " s";
    if (k) { var r = R[k - 1]; $("lg").innerHTML = r.g.map(function (v, i) { return r.from + i < n || i < r.kept ? '<span class="' + (i < r.kept ? "g1" : "g3") + '">' + esc(show(D.voc[v])) + "</span>" : ""; }).join("") + (r.from + r.kept < n ? '<span class="g2">' + esc(show(D.voc[D.texts[cur].ids[r.from + r.kept]])) + "</span>" : ""); } else $("lg").innerHTML = "";
    $("rAt").value = now; $("rPlay").textContent = on ? "Pause" : done ? "Play again" : "Play";
  }
  function follow(el, n) { var e = el.children[Math.max(0, n - 1)]; el.scrollTop = Math.max(0, e.offsetTop + e.offsetHeight - el.clientHeight + 12); }
  function show(s) { var t = s.trim(); return t || (s.indexOf("\n") >= 0 ? "new line" : "space"); }
  function frame(t) { if (on && seen) { now += Math.min(100, t - last); if (now >= end) { now = end; on = false; } draw(); } last = t; if (on) requestAnimationFrame(frame); }
  function go() { if (!on) { on = true; last = performance.now(); requestAnimationFrame(frame); } }
  function again() { setup(); if (still) { on = false; now = end; } else { now = 0; go(); } draw(); }
  group($("tPick"), D.texts.map(function (t) { return t.n; }), function (i) { cur = i; again(); }, 0);
  $("gK").oninput = function () { on = false; setup(); now = end; draw(); };
  $("rPlay").onclick = function () { if (on) on = false; else { if (now >= end) now = 0; go(); } draw(); };
  $("rAt").oninput = function () { on = false; now = +this.value; draw(); };
  new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe($("lB"));
  now = 1e9; fit(); if (document.fonts) document.fonts.ready.then(fit);

  /* ---------- 2. smaller numbers ---------- */
  function ruler(i) {
    var q = D.bits[i], w = D.w, lo = Math.min.apply(0, w), hi = Math.max.apply(0, w), W = Math.max(280, $("ruler").clientWidth), P = 10, x = function (v) { return P + (W - 2 * P) * (v - lo) / (hi - lo); }, n = Math.pow(2, q.b), g = "", j;
    if (n <= 256) for (j = 0; j < n; j++) { var m = x(lo + j * (hi - lo) / (n - 1)); g += '<line x1="' + m + '" x2="' + m + '" y1="' + (n > 64 ? 92 : 86) + '" y2="104" style="stroke:var(--muted);stroke-width:1;opacity:' + (n > 64 ? 0.45 : 0.8) + '"/>'; }
    w.forEach(function (v) { var r = n > 256 ? v : lo + Math.round((v - lo) / (hi - lo) * (n - 1)) * (hi - lo) / (n - 1); g += '<line x1="' + x(v) + '" x2="' + x(r) + '" y1="26" y2="80" style="stroke:var(--c1);stroke-width:1;opacity:.4"/><circle cx="' + x(v) + '" cy="26" r="4" style="fill:var(--c1);fill-opacity:.55"/><circle cx="' + x(r) + '" cy="80" r="4" style="fill:var(--accent);fill-opacity:.6"/>'; });
    $("ruler").innerHTML = '<svg viewBox="0 0 ' + W + ' 124" role="img" aria-label="64 numbers moved to the nearest of ' + n.toLocaleString("en-US") + ' marks"><g class="axis"><text x="0" y="12">the real numbers</text><text x="' + P + '" y="121">' + lo.toFixed(4) + '</text><text x="' + (W - P) + '" y="121" text-anchor="end">' + hi.toFixed(4) + '</text><text x="' + W / 2 + '" y="121" text-anchor="middle">' + n.toLocaleString("en-US") + " possible values</text></g>" + g + "</svg>";
    $("bG").textContent = q.gb.toFixed(2) + " GB"; $("bM").textContent = q.ms.toFixed(1) + " ms"; $("bS").textContent = q.same + "%"; $("oS").textContent = q.sky + "\u2026"; $("oF").textContent = q.fr + "\u2026";
  }
  var bitAt = 4; group($("bPick"), D.bits.map(function (b) { return b.b + " bits"; }), function (i) { ruler(bitAt = i); }, bitAt); ruler(bitAt);

  /* ---------- 3. plain bars ---------- */
  function rows(el, L, top, unit) { $(el).innerHTML = L.map(function (r) { return '<div class="nrow wide"><span>' + r[0] + '</span><div><i class="' + (r[2] ? "hot" : "") + '" style="width:' + Math.max(0.4, 100 * r[1] / top) + '%"></i></div><b>' + r[1] + unit + "</b></div>"; }).join(""); }
  rows("share", [["32 numbers share a ruler", 73], ["64 numbers", 71], ["128 numbers", 62], ["one row of the table", 54], ["the whole table", 0, 1]], 100, "%");
  rows("chk", [["write 1 word", 49], ["check 2 words", 50], ["check 5 words", 55], ["check 9 words", 55], ["check 17 words", 65], ["write 9, one by one", 444, 1]], 444, " ms");

  /* ---------- 4. speed against number of guesses ---------- */
  function chart() {
    var W = Math.max(280, $("sp").clientWidth), H = 300, L = 34, R1 = W < 480 ? 74 : 112, T = 26, B = 40, x = function (k) { return L + (W - L - R1) * (k - 1) / 7; }, y = function (v) { return H - B - (H - T - B) * v / 4; };
    var g = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Speed with one to eight guesses. Code reaches 3.7 times, the strange story falls below 1.">', C = { code: "--c1", fix: "--c3", sky: "--c4", list: "--muted", story: "--accent" }, S = { code: "code", fix: "spelling", sky: "sky", list: "planets", story: "story" }, ends = [];
    [0, 1, 2, 3, 4].forEach(function (v) { g += '<g class="grid"><line x1="' + L + '" x2="' + (W - R1) + '" y1="' + y(v) + '" y2="' + y(v) + '"' + (v === 1 ? ' style="stroke:var(--muted);stroke-dasharray:4 4"' : "") + '/></g><g class="axis"><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + "\u00d7</text></g>"; });
    for (var k = 1; k <= 8; k++) g += '<g class="axis"><text x="' + x(k) + '" y="' + (H - B + 18) + '" text-anchor="middle">' + k + "</text></g>";
    g += '<g class="axis"><text x="0" y="12">speed (1\u00d7 = big model alone)</text><text x="' + (W - R1) + '" y="' + (H - 4) + '" text-anchor="end">guesses each time</text></g>';
    D.texts.forEach(function (t) {
      var v = []; for (var k = 1; k <= 8; k++) { var r = race(t, k); v.push(t.ids.length * ALONE / r[r.length - 1].at); }
      g += '<path d="M' + v.map(function (s, i) { return x(i + 1).toFixed(1) + " " + y(s).toFixed(1); }).join("L") + '" style="fill:none;stroke:var(' + C[t.k] + ');stroke-width:2.5;stroke-linejoin:round"/>';
      t.real.forEach(function (d) { g += '<circle cx="' + x(d[0]) + '" cy="' + y(d[1]) + '" r="5" style="fill:var(' + C[t.k] + ');stroke:var(--card);stroke-width:2"><title>' + S[t.k] + ", " + d[0] + " guesses: " + d[1].toFixed(1) + "\u00d7 in a real run</title></circle>"; });
      ends.push([y(v[7]), S[t.k], C[t.k]]);
    });
    ends.sort(function (a, b) { return a[0] - b[0]; }); ends.forEach(function (e, i) { if (i) e[0] = Math.max(e[0], ends[i - 1][0] + 17); g += '<circle cx="' + (W - R1 + 16) + '" cy="' + e[0] + '" r="4" style="fill:var(' + e[2] + ')"/><text class="dl" x="' + (W - R1 + 25) + '" y="' + (e[0] + 4) + '">' + e[1] + "</text>"; });
    $("sp").querySelector(".cv").innerHTML = g + "</svg>";
  }
  chart();
  var z, wide = innerWidth; addEventListener("resize", function () { if (innerWidth === wide) return; wide = innerWidth; clearTimeout(z); z = setTimeout(function () { fit(); ruler(bitAt); chart(); }, 100); });

  /* ---------- 5. drawing with the big model's chances ---------- */
  var BIG = [0.6, 0.3, 0.1], SML = [0.8, 0.1, 0.1], WD = ["blue", "grey", "red"], got = [0, 0, 0], kept = 0, all = 0;
  function pick(p) { var s = 0, r, i; for (i = 0; i < 3; i++) s += p[i]; r = Math.random() * s; for (i = 0; i < 2; i++) { r -= p[i]; if (r < 0) return i; } return 2; }
  function draws(n) {
    while (n--) { var g = pick(SML); all++; if (Math.random() < BIG[g] / SML[g]) kept++; else g = pick(BIG.map(function (b, i) { return Math.max(0, b - SML[i]); })); got[g]++; }
    $("dBars").innerHTML = WD.map(function (w, i) { var v = all ? 100 * got[i] / all : 0; return '<div class="nrow"><span>' + w + '</span><div class="mk"><i style="width:' + v + '%"></i><u style="left:' + 100 * BIG[i] + '%"></u></div><b>' + (all ? v.toFixed(1) + "%" : "") + "</b></div>"; }).join("");
    $("dN").innerHTML = all ? all.toLocaleString("en-US") + " drawn, " + Math.round(100 * kept / all) + "% of guesses kept" : "Nothing drawn yet";
  }
  $("dGo").onclick = function () { draws(1000); }; draws(0);

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
})();
