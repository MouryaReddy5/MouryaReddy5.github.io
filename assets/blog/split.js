// "What if a model doesn't fit on one GPU?" The big model is calculated from published figures; the 8B results were measured on an Apple M5 laptop.
(function () {
  var $ = function (i) { return document.getElementById(i); };
  function group(el, names, cb, at) { names.forEach(function (t, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.setAttribute("aria-pressed", i === at); b.onclick = function () { [].forEach.call(el.children, function (x) { x.setAttribute("aria-pressed", x === b); }); cb(i); }; el.appendChild(b); }); }

  /* ---------- 1. eight GPUs ---------- */
  var N = 8, ALL = 405.85 * 2 / 8, PART = ALL / N, EX = 252, DELAY = [2, 3.5, 11, 25, 50, 100, 200, 350], NM = "ABCDEFGH", SPAN = 120, SLOW = 40; // ms, exchanges per word, microseconds
  var st = { how: 0, many: 0, t: SPAN, on: false }, seen = false, last = 0, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function talk() { return EX * DELAY[+$("hd").value] / 1000; }
  function bars() { // [gpu, from, to, kind, label]
    var out = [], g, w, p, d = DELAY[+$("hd").value] / 1000;
    if (st.how) { var one = PART + talk(); for (w = 0; w * one < SPAN; w++) for (g = 0; g < N; g++) { out.push([g, w * one, w * one + PART, 0, st.many ? "all" : "A"]); out.push([g, w * one + PART, (w + 1) * one, 1, ""]); } }
    else { var s = PART + d, P = st.many ? N : 1; for (p = 0; p < P; p++) for (w = 0; w < 3; w++) for (g = 0; g < N; g++) { var a = (w * N + p + g) * s; if (a < SPAN) { out.push([g, a, a + PART, 0, NM[p]]); out.push([g, a + PART, a + s, 1, ""]); } } }
    return out;
  }
  function draw() {
    var L = bars(), h = "", g, X = function (v) { return 100 * v / SPAN; }, P = st.many ? N : 1, d = DELAY[+$("hd").value];
    for (g = 0; g < N; g++) h += '<div class="gr"><span>' + (g + 1) + '</span><div><u style="width:' + X(st.t) + '%"></u>' + L.filter(function (b) { return b[0] === g && b[1] < st.t; }).map(function (b) { var w = X(Math.min(st.t, b[2], SPAN) - b[1]); return '<i class="' + (b[3] ? "xch" : b[4] === "A" || b[4] === "all" ? "me" : "") + '" style="left:' + X(b[1]) + "%;width:" + w + '%">' + (w > 5 ? b[4] : "") + "</i>"; }).join("") + "</div></div>";
    $("gp").innerHTML = h; $("hAt").value = st.t; $("hPlay").textContent = st.on ? "Pause" : st.t >= SPAN ? "Play again" : "Play"; $("hv").textContent = d + " \u00b5s";
    var wait = st.how ? PART + talk() : N * (PART + d / 1000), busy = st.how ? PART / wait : P / N * PART / (PART + d / 1000);
    $("sW").textContent = wait.toFixed(wait < 100 ? 1 : 0) + " ms"; $("sT").textContent = Math.round(P / wait * 1000); $("sB").textContent = Math.round(100 * busy) + "%";
    var x = st.how ? ["All eight on the same word", "They stop to add up their results 252 times per word. Here that talking is drawn as one block, and it takes " + talk().toFixed(1) + " ms."] : st.many ? ["Eight people on the assembly line", "Every GPU is busy with somebody. But each word still has to visit all eight, so nobody gets theirs sooner."] : ["One word, eight stops", "GPU 1 finishes its layers and hands over to GPU 2. The other seven have nothing to do. The handovers are too short to see."];
    $("hT").textContent = x[0]; $("hS").textContent = x[1];
  }
  function frame(n) { if (st.on && seen) { st.t += Math.min(100, n - last) / SLOW; if (st.t >= SPAN) { st.t = SPAN; st.on = false; } draw(); } last = n; if (st.on) requestAnimationFrame(frame); }
  function go() { if (!st.on) { st.on = true; last = performance.now(); requestAnimationFrame(frame); } }
  function again() { if (still) { st.on = false; st.t = SPAN; } else { st.t = 0; go(); } draw(); }
  group($("hw"), ["By layers", "By slices"], function (i) { st.how = i; again(); }, 0); group($("hp"), ["1 person", "8 people"], function (i) { st.many = i; again(); }, 0);
  $("hd").oninput = function () { st.on = false; st.t = SPAN; draw(); }; $("hAt").oninput = function () { st.on = false; st.t = +this.value; draw(); };
  $("hPlay").onclick = function () { if (st.on) st.on = false; else { if (st.t >= SPAN) st.t = 0; go(); } draw(); };
  new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe($("gp")); draw();

  /* ---------- 2. how many GPUs ---------- */
  var MODEL = [["Qwen2.5-0.5B", 0.494], ["Qwen3-8B", 8.19], ["Llama 3.1 405B", 405.85], ["Kimi K2", 1026.4]], BIT = [16, 8, 4];
  function need(k) {
    $("fit").innerHTML = MODEL.map(function (m) { var gb = m[1] * BIT[k] / 8, n = Math.ceil(gb / 180), q = ""; for (var i = 0; i < n; i++) q += '<i style="--f:' + Math.min(100, Math.max(3, 100 * (gb - 180 * i) / 180)) + '%"></i>'; return '<div class="fr"><span>' + m[0] + "<small>" + (gb < 10 ? gb.toFixed(1) : Math.round(gb).toLocaleString("en-US")) + " GB</small></span><div>" + q + "</div><b>" + n + (n === 1 ? " GPU" : " GPUs") + "</b></div>"; }).join("");
  }
  group($("fPick"), ["16 bits", "8 bits", "4 bits"], need, 0); need(0);

  /* ---------- 3. the ring ---------- */
  var R0 = [[1, 2, 3, 4], [10, 20, 30, 40], [100, 200, 300, 400], [0, 1, 0, 1]], at = 0;
  function ring() {
    var v = R0.map(function (r) { return r.slice(); }), n = 4, got = [], who = R0.map(function (r, i) { return r.map(function () { return 1; }); }), s, me;
    for (s = 0; s < at; s++) { var mv = []; for (me = 0; me < n; me++) { var c = ((me - s) % n + n) % n; mv.push([c, v[me][c], who[me][c]]); } got = [];
      mv.forEach(function (m, i) { var r = (i + 1) % n; if (s < n - 1) { v[r][m[0]] += m[1]; who[r][m[0]] += m[2]; } else { v[r][m[0]] = m[1]; who[r][m[0]] = m[2]; } got.push(r + "," + m[0]); }); }
    $("ring").innerHTML = v.map(function (r, i) { return '<div class="rr"><span>GPU ' + (i + 1) + "</span>" + r.map(function (x, c) { return '<i class="' + (who[i][c] === n ? "full" : "") + (got.indexOf(i + "," + c) >= 0 ? " got" : "") + '">' + x + "</i>"; }).join("") + "</div>"; }).join("");
    $("rSay").innerHTML = at === 0 ? "Each GPU starts with its own four numbers. We want the total of every column, on every GPU." : at < 3 ? "<b>Step " + at + ", adding.</b> Each GPU sent one number to the next, which added it to its own." : at === 3 ? "<b>Step 3, adding.</b> Now every GPU has one finished total. Together they have all four." : at < 6 ? "<b>Step " + at + ", sharing.</b> The finished totals go round the ring and replace the old numbers." : "<b>Done.</b> All four GPUs have the same four totals, and each one sent six numbers.";
    $("rAt").value = at; $("rNext").disabled = at === 6; $("rBack").disabled = at === 0;
  }
  $("rNext").onclick = function () { at = Math.min(6, at + 1); ring(); }; $("rBack").onclick = function () { at = Math.max(0, at - 1); ring(); }; $("rAt").oninput = function () { at = +this.value; ring(); }; ring();

  /* ---------- 4. the talking doesn't shrink ---------- */
  function limit() {
    var W = Math.max(280, $("lim").clientWidth), H = 290, L = 34, R = W < 480 ? 88 : 130, T = 28, B = 40, G = [8, 16, 32, 64], x = function (i) { return L + (W - L - R) * i / 3; }, y = function (v) { return H - B - (H - T - B) * v / 30; };
    var g = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Time per word for 8 to 64 GPUs. Without talking it falls from 12.7 to 1.6 milliseconds. With 50 microseconds per exchange it only falls from 25.3 to 14.2.">';
    [0, 10, 20, 30].forEach(function (v) { g += '<g class="grid"><line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/></g><g class="axis"><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + "</text></g>"; });
    G.forEach(function (n, i) { g += '<g class="axis"><text x="' + x(i) + '" y="' + (H - B + 18) + '" text-anchor="middle">' + n + "</text></g>"; });
    g += '<g class="axis"><text x="0" y="12">ms per word</text><text x="' + (W - R) + '" y="' + (H - 4) + '" text-anchor="end">GPUs</text></g>';
    [[50, "--accent", "50 \u00b5s"], [11, "--c4", "11 \u00b5s"], [3.5, "--c1", "3.5 \u00b5s"], [0, "--muted", "no talking"]].forEach(function (s) {
      var v = G.map(function (n) { return ALL / n + EX * s[0] / 1000; });
      g += '<path d="M' + v.map(function (a, i) { return x(i).toFixed(1) + " " + y(a).toFixed(1); }).join("L") + '" style="fill:none;stroke:var(' + s[1] + ");stroke-width:2.5;stroke-linejoin:round" + (s[0] ? "" : ";stroke-dasharray:5 5") + '"/>' + v.map(function (a, i) { return '<circle cx="' + x(i) + '" cy="' + y(a) + '" r="4.5" style="fill:var(' + s[1] + ');stroke:var(--card);stroke-width:2"><title>' + G[i] + " GPUs: " + a.toFixed(1) + " ms</title></circle>"; }).join("");
      var ly = y(v[3]) + (s[0] === 0 ? 10 : s[0] === 3.5 ? -3 : s[0] === 11 ? -10 : 0); g += '<text class="dl" x="' + (x(3) + 12) + '" y="' + (ly + 4) + '">' + s[2] + "</text>";
    });
    $("lim").querySelector(".cv").innerHTML = g + "</svg>";
  }
  limit(); var z, wide = innerWidth; addEventListener("resize", function () { if (innerWidth === wide) return; wide = innerWidth; clearTimeout(z); z = setTimeout(limit, 100); });

  /* ---------- 5. one part missing ---------- */
  var LOST = [[["1st slice", 284, "The sky is blue due to a combination of several factors, including the way in which light is refracted\u2026"], ["2nd slice", 322, "The sky appears blue because the atmosphere of Earth blocks out the sunlight\u2026"], ["3rd slice", 281, "The sky is blue because of the presence of the gas, and the gas is the presence of the gas\u2026"], ["4th slice", 327, "The sky is blue because it is mostly made by the empty space between the stars and the sky\u2026"]],
    [["Layers 1\u20139", 7, "00000000000000000000000000"], ["Layers 10\u201318", 293, "The sky is blue, the clouds are white, and the moon is a pale yellow. The sky is blue\u2026"], ["Layers 19\u201327", 265, "The the the the the the the the the the the the\u2026"], ["Layers 28\u201336", 137, "\u8fd9\u662f\u56e0\u4e3a\u5730\u7403\u4e0a\u7684 atmosphere\uff08\u7a7a\u6c14\u5c42\u6216\u5927\u6c14\u5c42\uff09\u5438\u6536\u4e86\u4e00\u4e9b\u2026"]]];
  function lost(k) { $("lost").innerHTML = LOST[k].map(function (r) { var p = Math.round(100 * r[1] / 499); return '<div class="lr"><div class="nrow wide"><span>without ' + r[0].replace("Layers", "layers") + '</span><div><i style="width:' + p + '%"></i></div><b>' + p + "%</b></div><p>" + r[2] + "</p></div>"; }).join(""); }
  group($("lPick"), ["cut by slices", "cut by layers"], lost, 0); lost(0);

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
})();
