// "How does one GPU answer many people at once?" Plays the simulation in batch-sim.js.
(function () {
  var $ = function (i) { return document.getElementById(i); }, NS = "ABCDEFGHIJKL", SLOW = 3, AXIS = 5000;
  var RUN = { step: {1: 8.57, 2: 8.59, 3: 8.71, 4: 8.81, 8: 8.97, 16: 11.06, 32: 11.98}, gaps: {"4096": [8.9, 8.9, 8.9, 8.8, 8.8, 270.1, 18.4, 24.5, 2.3, 11.3, 11.0, 11.1, 11.2, 11.1, 11.1, 11.4, 11.1, 11.1, 11.4, 11.1, 11.2, 11.4, 11.2], "512": [8.7, 9.0, 8.7, 9.0, 8.9, 52.7, 47.9, 50.3, 53.0, 54.9, 55.1, 17.7, 24.3, 2.3, 11.0, 11.2, 11.1, 11.5, 11.5, 11.2, 11.1, 11.2, 11.2], "128": [8.9, 8.7, 8.8, 8.7, 8.9, 28.8, 21.5, 21.9, 21.7, 22.4, 22.0, 22.5, 22.6, 23.0, 22.6, 23.5, 23.1, 23.8, 23.5, 24.1, 24.1, 24.6, 24.4]} };
  var st = { how: "group", jobs: "mixed", t: 0, on: false }, sim, seen = false, last = 0;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var s1 = function (ms) { return (ms / 1000).toFixed(1) + " s"; };
  function load() { sim = batchSim(BATCH[st.jobs], st.how); $("bAt").max = Math.ceil(sim.end); }
  function longest() { return sim.bars.reduce(function (a, b) { return b.to - b.from > a.to - a.from ? b : a; }); }

  function draw() {
    var t = Math.min(st.t, sim.end), done = t >= sim.end, X = function (ms) { return ms / AXIS * 100; }, h = "", i;
    var now = sim.bars.filter(function (b) { return b.from <= t && t < b.to; }), hog = st.jobs === "mixed" ? longest().id : -1;
    for (i = 0; i < BATCH.seats; i++) {
      h += '<div class="seat"><span>' + (i + 1) + '</span><div><u style="width:' + X(t) + '%"></u>' + sim.bars.filter(function (b) { return b.seat === i && b.from < t; }).map(function (b) {
        var w = X(Math.min(t, b.to) - b.from);
        return '<i class="' + (b.id === hog ? "hog" : "") + (b.to > t ? " live" : "") + '" style="left:' + X(b.from) + "%;width:" + w + '%"><b>' + (w > 1.7 ? NS[b.id] : "") + "</b></i>"; }).join("") + "</div></div>";
    }
    $("seats").innerHTML = h;
    $("line").innerHTML = NS.split("").map(function (l, k) { var b = sim.bars.filter(function (q) { return q.id === k; })[0], c = t >= b.to ? "done" : t >= b.from && t > 0 ? "in" : ""; return '<i class="' + c + '">' + l + "</i>"; }).join("");
    var got = 0, area = 0, first = [];
    sim.bars.forEach(function (b) { if (t > b.from) area += Math.min(t, b.to) - b.from; if (t >= b.first) first.push(b.first); if (t >= b.to) got++; });
    $("nDone").textContent = got + " of 12"; $("nTime").textContent = s1(t);
    $("nBusy").textContent = t ? Math.round(area / (t * BATCH.seats) * 100) + "%" : "0%";
    $("bAt").value = t; $("bPlay").textContent = st.on ? "Pause" : done ? "Play again" : "Play";
    ["one", "group", "swap"].forEach(function (k) { $("h_" + k).setAttribute("aria-pressed", st.how === k); });
    ["mixed", "same"].forEach(function (k) { $("j_" + k).setAttribute("aria-pressed", st.jobs === k); });
    var x = tell(t, done, now); if ($("qTitle").textContent !== x[0]) $("qTitle").textContent = x[0]; if ($("qSay").innerHTML !== x[1]) $("qSay").innerHTML = x[1];
  }
  function names(l) { return l.map(function (b) { return NS[b.id]; }).join(", ").replace(/, (?=[A-Z]$)/, " and "); }
  function tell(t, done, now) {
    var left = sim.bars.filter(function (b) { return b.from > t; }).length;
    if (done) return ["Everyone is done after " + s1(sim.end), {
      one: "Three of the four seats were never used. The last person waited " + s1(sim.bars[11].first) + " for their first word.",
      group: st.jobs === "same" ? "All answers were the same length, so every group finished together and no seat was ever empty." : "Look at the empty stretches. Those seats had nobody in them, while people were still waiting in line.",
      swap: st.jobs === "same" ? "All answers were the same length, so there was nothing to gain. Fixed groups finish just as fast." : "Hardly any gaps until the line runs out. The same laptop did the same work, with far less waiting."
    }[st.how]];
    if (st.how === "one") return ["Only " + names(now) + " is being answered", (left ? left + (left === 1 ? " person waits" : " people wait") + " in line, and three seats stay empty." : "Nobody is left in line, and three seats are still empty.")];
    var empty = BATCH.seats - now.length;
    if (st.how === "group") {
      if (!empty) return ["This group: " + names(now), "They started together. " + (left ? "The next group can't start until all four have finished." : "This is the last group.")];
      return [empty + (empty === 1 ? " seat is" : " seats are") + " empty, waiting for " + names(now), left ? "The " + left + " people in line can't sit down yet. The whole group has to finish first." : "This is the last group, so nobody is left to use the empty seats."];
    }
    var came = sim.bars.filter(function (b) { return b.from > 0 && b.from <= t; }).pop();
    if (empty) return [empty + (empty === 1 ? " seat is" : " seats are") + " empty", "The line is empty too, so the last few people just finish."];
    if (!came) return ["Four people sit down: " + names(now), "The moment one of them finishes, the next person takes that seat."];
    return [NS[came.id] + " just took a seat", "Someone finished, so " + NS[came.id] + " could start right away. " + (left ? "The others barely notice." : "Now the line is empty.")];
  }
  function frame(n) {
    if (st.on && seen) { st.t += Math.min(100, n - last) / SLOW; if (st.t >= sim.end) { st.t = sim.end; st.on = false; } draw(); }
    last = n; if (st.on) requestAnimationFrame(frame);
  }
  function go() { if (st.on) return; st.on = true; last = performance.now(); requestAnimationFrame(frame); }
  function start() { load(); if (still) { st.on = false; st.t = sim.end; draw(); } else { st.t = 0; go(); draw(); } }
  ["one", "group", "swap"].forEach(function (k) { $("h_" + k).onclick = function () { st.how = k; start(); }; });
  ["mixed", "same"].forEach(function (k) { $("j_" + k).onclick = function () { st.jobs = k; start(); }; });
  $("bPlay").onclick = function () { if (st.on) st.on = false; else { if (st.t >= sim.end) st.t = 0; go(); } draw(); };
  $("bAt").oninput = function () { st.on = false; st.t = +this.value; draw(); };
  new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe($("seats"));
  load(); st.t = sim.end; draw();

  $("cheap").innerHTML = [1, 4, 16, 32].map(function (n) { var v = RUN.step[n]; return '<div class="vrow"><span>' + n + (n === 1 ? " person" : " people") + '</span><div><i style="width:' + v / 13 * 100 + '%"></i></div><b>' + v.toFixed(1) + " ms</b></div>"; }).join("");
  $("pause").innerHTML = [["4096", "The whole document at once"], ["512", "In pieces of 512 tokens"]].map(function (q) {
    var g = RUN.gaps[q[0]], top = Math.max.apply(0, g);
    return '<div class="gap"><p>' + q[1] + " <b>longest pause " + Math.round(top) + ' ms</b></p><div>' + g.map(function (v) { return '<i class="' + (v > 14 ? "slow" : "") + '" style="height:' + Math.max(2, v / 275 * 100) + '%"></i>'; }).join("") + "</div></div>"; }).join("");
  $("yr").textContent = new Date().getFullYear();
  window.batchDemo = { st: st, draw: draw, load: load, sim: function () { return sim; } };
})();
