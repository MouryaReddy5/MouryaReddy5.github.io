// Added for the deeper version of "How does one GPU answer many people at once?": two seats by hand, group sizes, random arrivals.
(function () {
  var $ = function (i) { return document.getElementById(i); };
  // measured: ms for everyone to get one more word, by group size
  var STEP = {"1": 8.5, "2": 8.5, "4": 8.7, "8": 8.9, "16": 10.7, "32": 11.6, "64": 12.8, "128": 22.0, "256": 38.6, "512": 74.6};
  // simulated: average wait for a first word in ms, for 1 to 8 people per second in steps of 0.25
  var ARR = {"group":[137,162,186,209,230,255,279,304,337,366,402,448,494,564,662,793,1020,1394,2258,4301,15963,32849,50706,68192,84191,99822,112874,125986,138031],"swap":[32,33,33,34,35,36,37,39,41,43,46,50,54,60,66,73,82,93,106,121,140,163,193,235,290,366,475,623,852]};
  function group(el, names, cb, at) { names.forEach(function (t, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.setAttribute("aria-pressed", i === at); b.onclick = function () { [].forEach.call(el.children, function (x) { x.setAttribute("aria-pressed", x === b); }); cb(i); }; el.appendChild(b); }); }

  /* ---------- 1. two seats, four people ---------- */
  var NM = "ABCD", A = [2, 6, 3, 2], MAX = 8;
  function plan(swap) {
    var line = [0, 1, 2, 3], sit = [null, null], out = [];
    while (line.length || sit[0] || sit[1]) {
      if (swap || (!sit[0] && !sit[1])) [0, 1].forEach(function (s) { if (!sit[s] && line.length) { var p = line.shift(); sit[s] = { p: p, left: A[p] }; } });
      out.push(sit.map(function (c) { return c ? c.p : -1; }));
      sit = sit.map(function (c) { return c && --c.left > 0 ? c : null; });
    }
    return out;
  }
  function show(el, steps) {
    el.innerHTML = [0, 1].map(function (s) { var h = ""; for (var i = 0; i < 2 * MAX; i++) h += i < steps.length ? (steps[i][s] < 0 ? '<i class="em"></i>' : '<i class="p' + steps[i][s] + '">' + NM[steps[i][s]] + "</i>") : "<i></i>"; return "<div>" + h + "</div>"; }).join("");
  }
  function hand() {
    $("lens").innerHTML = A.map(function (n, i) { return '<div><b class="p' + i + '">' + NM[i] + '</b><button type="button" data-i="' + i + '" data-d="-1" aria-label="Shorter answer for ' + NM[i] + '"' + (n === 1 ? " disabled" : "") + '>&minus;</button><span>' + n + '</span><button type="button" data-i="' + i + '" data-d="1" aria-label="Longer answer for ' + NM[i] + '"' + (n === MAX ? " disabled" : "") + ">+</button></div>"; }).join("");
    var g = plan(false), s = plan(true), a = Math.max(A[0], A[1]), b = Math.max(A[2], A[3]), d = g.length - s.length;
    show($("gPlan"), g); show($("sPlan"), s);
    $("gSum").textContent = "longest of A and B, plus longest of C and D: " + a + " + " + b + " = " + g.length + " steps"; $("sSum").textContent = s.length + " steps";
    $("pSay").innerHTML = (d > 0 ? "Swapping saves <b>" + d + (d === 1 ? " step" : " steps") + "</b>." : "No difference this time.") + " One at a time would take " + A.join(" + ") + " = " + A.reduce(function (x, y) { return x + y; }) + " steps.";
  }
  $("lens").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; var i = +b.dataset.i, d = b.dataset.d; A[i] = Math.max(1, Math.min(MAX, A[i] + +d)); hand(); var f = $("lens").querySelector('[data-i="' + i + '"][data-d="' + d + '"]'); if (!f.disabled) f.focus(); };
  hand();

  /* ---------- 2. group sizes ---------- */
  var KEYS = Object.keys(STEP).map(Number).sort(function (a, b) { return a - b; });
  var V = [function (n) { return STEP[n]; }, function (n) { return n / STEP[n] * 1000; }, function (n) { return 1000 / STEP[n]; }];
  var SAY = ["From 1 to 64 people, the wait only grows from 8.5 to 12.8 ms. From 64 to 512, it grows to 74.6.", "The laptop writes 42 times more words with 64 people than with one. Going from 256 to 512 adds only 3%.", "Each person still gets 78 words a second in a group of 64. In a group of 512, it\u2019s 13."];
  function sizes(k) {
    var top = Math.max.apply(0, KEYS.map(V[k]));
    $("nBars").innerHTML = KEYS.map(function (n) { var v = V[k](n); return '<div class="nrow"><span>' + n + (n === 1 ? " person" : " people") + '</span><div><i class="' + (n === 64 ? "hot" : "") + '" style="width:' + Math.max(0.5, 100 * v / top) + '%"></i></div><b>' + (k ? Math.round(v).toLocaleString("en-US") : v.toFixed(1) + " ms") + "</b></div>"; }).join("");
    $("nSay").innerHTML = SAY[k];
  }
  group($("nPick"), ["wait for one word", "words per second, everyone", "words per second, each person"], sizes, 0); sizes(0);

  /* ---------- 3. random arrivals ---------- */
  function sec(v) { return v > 5000 ? "the line never clears" : v < 1000 ? v + " ms" : (v / 1000).toFixed(1) + " s"; }
  function arrivals() {
    var box = $("arr"), W = Math.max(280, box.clientWidth), H = 260, L = 44, R = 12, T = 30, B = 40, TOP = 1500, at = +$("aAt").value, x = function (i) { return L + (W - L - R) * i / 28; }, y = function (v) { return H - B - (H - T - B) * v / TOP; };
    var g = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Average wait for a first word against people per second. With fixed groups it shoots up at about 5.5 people per second. With swapped seats it stays under half a second until 7.25."><defs><clipPath id="ac"><rect x="' + L + '" y="' + (T - 4) + '" width="' + (W - L - R + 6) + '" height="' + (H - T - B + 8) + '"/></clipPath></defs>';
    [0, 500, 1000, 1500].forEach(function (v) { g += '<g class="grid"><line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/></g><g class="axis"><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v / 1000 + " s</text></g>"; });
    for (var i = 1; i <= 8; i++) g += '<g class="axis"><text x="' + x((i - 1) * 4) + '" y="' + (H - B + 18) + '" text-anchor="middle">' + i + "</text></g>";
    g += '<g class="axis"><text x="0" y="12">wait for a first word</text><text x="' + (W - R) + '" y="' + (H - 4) + '" text-anchor="end">people per second</text></g><line x1="' + x(at) + '" x2="' + x(at) + '" y1="' + T + '" y2="' + (H - B) + '" style="stroke:var(--muted);stroke-width:1.5"/>';
    [["group", "--accent"], ["swap", "--c1"]].forEach(function (s) { var d = ARR[s[0]]; g += '<path clip-path="url(#ac)" d="M' + d.map(function (v, i) { return x(i).toFixed(1) + " " + y(v).toFixed(1); }).join("L") + '" style="fill:none;stroke:var(' + s[1] + ');stroke-width:2.5;stroke-linejoin:round"/>' + (d[at] <= TOP ? '<circle cx="' + x(at) + '" cy="' + y(d[at]) + '" r="5" style="fill:var(' + s[1] + ');stroke:var(--card);stroke-width:2"/>' : ""); });
    box.querySelector(".cv").innerHTML = g + "</svg>"; $("aV").textContent = (1 + at / 4).toFixed(2).replace(/\.?0+$/, ""); $("aG").textContent = sec(ARR.group[at]); $("aS").textContent = sec(ARR.swap[at]);
  }
  $("aAt").oninput = arrivals; arrivals(); var z; addEventListener("resize", function () { clearTimeout(z); z = setTimeout(arrivals, 100); });
  $("copy").onclick = function () { var b = this; navigator.clipboard.writeText($("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); };
})();
