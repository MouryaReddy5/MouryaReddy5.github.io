// "Why is a GPU faster than a CPU?" Timings from a real chip, and groups that march in step.
(function () {
  var $ = function (i) { return document.getElementById(i); }, css = function (n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); };
  /* measured on an Apple M5, microseconds: one core with lanes, four cores with lanes, the GPU */
  var D = [[256, 4.2, 30.5, 151], [1024, 17, 38.4, 167], [4096, 68.3, 48.6, 160], [16384, 273, 114, 138], [65536, 1096, 342, 210], [262144, 4379, 1225, 297], [1048576, 17748, 4795, 693]];
  var WHO = ["One CPU core", "Four CPU cores", "GPU"];
  function num(v) { return v < 10 ? String(v) : Math.round(v).toLocaleString("en-US"); }
  WHO.forEach(function (n) { var d = document.createElement("div"); d.innerHTML = "<span>" + n + "</span><div class=\"nntrack\"><i></i></div><b></b>"; $("gqBars").appendChild(d); });
  function draw() {
    var d = D[+$("gqMany").value], t = d.slice(1), hi = Math.max.apply(0, t), lo = Math.min.apply(0, t), win = t.indexOf(lo), cpu = Math.min(t[0], t[1]);
    t.forEach(function (v, i) { var e = $("gqBars").children[i], b = e.querySelector("i"); b.style.width = v / hi * 100 + "%"; b.className = i === win ? "over" : ""; e.querySelector("b").textContent = num(v); });
    $("gqManyN").textContent = d[0].toLocaleString("en-US"); var r = win === 2 ? cpu / t[2] : t[2] / cpu;
    $("gqT").textContent = win === 2 ? "The GPU wins, " + r.toFixed(1) + " times faster" : r < 1.5 ? "Almost even" : win === 0 ? "One core wins, " + Math.round(r) + " times faster than the GPU" : "Four cores win, " + r.toFixed(1) + " times faster than the GPU";
    $("gqS").textContent = win === 0 ? "The job is so small that even waking the other cores isn't worth it. The GPU spends nearly all its time getting started." : win === 1 ? (r < 1.5 ? "The GPU has hardly begun to work hard. Almost all of its time is still the start." : "The GPU takes about as long as it did for a much smaller job. It's still mostly just the start.") : "Four times the numbers, but far less than four times the time. The GPU is only now getting busy.";
    if (+$("gqMany").value === 6) $("gqS").textContent = "The start hardly matters any more. With even more numbers, the lead grows to almost 9 times.";
  }
  $("gqMany").oninput = draw; draw();

  /* ---------- groups of 32 ---------- */
  var seed = 11, mix = 1, MAX = 100; function rnd() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }
  var any = [], one = [], i; for (i = 0; i < 128; i++) { any.push(5 + Math.round(rnd() * 95)); one.push(10); } [7, 45, 82, 118].forEach(function (k) { one[k] = 100; });
  function sorted(a) { return a.slice().sort(function (x, y) { return x - y; }); }
  var MIX = [["All the same", one.map(function () { return 60; }), "Nobody waits. This is the kind of work a GPU is made for."], ["One long job in each", one, "One long job holds up 31 others. Most of the GPU is paid for, and does nothing."], ["The same, sorted", sorted(one), "The four long jobs are now in one group. Three groups finish early and can take new work."], ["Any length", any, "Each group has to wait for its longest job, and in a group of 32 there's nearly always a long one."], ["Any length, sorted", sorted(any), "Neighbours now have a similar length, so there's much less standing still. With more jobs, it gets even better."]];
  function busy(a) { var paid = 0, sum = 0; for (var g = 0; g < 128; g += 32) paid += 32 * Math.max.apply(0, a.slice(g, g + 32)); a.forEach(function (v) { sum += v; }); return Math.round(100 * sum / paid); }
  function map() {
    var el = $("gqMap"), r = window.devicePixelRatio || 1, w = el.clientWidth || 300, h = 170, c = el.getContext("2d"), a = MIX[mix][1], gap = 12, q = (w - 3 * gap) / 128; el.width = Math.round(w * r); el.height = Math.round(h * r); c.setTransform(r, 0, 0, r, 0, 0);
    var work = css("--c1"), idle = "color-mix(in oklab, " + css("--accent") + " 32%, " + css("--card") + ")";
    for (var g = 0; g < 4; g++) { var m = Math.max.apply(0, a.slice(g * 32, g * 32 + 32)), x0 = g * (32 * q + gap); c.fillStyle = idle; c.fillRect(x0, h - m / MAX * h, 32 * q, m / MAX * h); c.fillStyle = work; for (var k = 0; k < 32; k++) { var v = a[g * 32 + k] / MAX * h; c.fillRect(x0 + k * q, h - v, Math.max(q - .8, 1), v); } }
    $("gqD").innerHTML = "<b>" + busy(a) + "% busy.</b> " + MIX[mix][2];
  }
  MIX.forEach(function (x, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = x[0]; b.setAttribute("aria-pressed", i === mix); b.onclick = function () { mix = i; [].forEach.call($("gqMix").children, function (y) { y.setAttribute("aria-pressed", y === b); }); map(); }; $("gqMix").appendChild(b); }); map();

  addEventListener("resize", map); new MutationObserver(map).observe(document.documentElement, { attributes: true }); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", map);
  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
})();
