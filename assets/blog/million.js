// "How do you serve a million people?" Four machines with notes and lines, and a rush for eight simulated ones.
(function () {
  var $ = function (i) { return document.getElementById(i); }, P = "ABCDEFGH", HOW = [4, 3, 1, 1, 1, 1, 1, 1], AGAIN = 3000 / 10895, WRITE = 0.36, GAP = 0.11, M = 4;
  var rule = 0, seed, done, home, n, wait, read, got, last;
  function rnd() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }
  function fresh() { seed = 77; done = [0, 0, 0, 0]; home = P.split("").map(function (p, i) { return i % M; }); n = wait = read = 0; got = -1; last = null; }
  function next() {
    var now = n * GAP, u = rnd() * 13, who = 0, k = 0, tie = [rnd(), rnd(), rnd(), rnd()];
    while (u >= HOW[who]) u -= HOW[who++];
    var line = done.map(function (d) { return Math.max(0, d - now); }), cost = line.map(function (l, m) { return rule === 0 ? l + tie[m] * 1e-6 : rule === 1 ? (m === home[who] ? 0 : 1) : l + (m === home[who] ? 0 : 2 * AGAIN); });
    for (var m = 1; m < M; m++) if (cost[m] < cost[k]) k = m;
    var a = home[who] === k ? 0 : AGAIN, w = line[k] + a;
    done[k] = now + w + WRITE; home[who] = k; n++; wait += w; if (a) read++; got = k; last = [who, k, a, w];
  }
  function draw() {
    var now = Math.max(0, n - 1) * GAP, h = "";
    for (var m = 0; m < M; m++) {
      var l = Math.max(0, done[m] - now);
      h += "<div class=\"sv-m" + (m === got ? " sv-got" : "") + "\"><b>Machine " + (m + 1) + "</b><div class=\"sv-notes\">" + P.split("").map(function (p, i) { return home[i] === m ? "<i" + (last && last[0] === i ? " class=\"sv-me\"" : "") + ">" + p + "</i>" : ""; }).join("") + "</div><div class=\"sv-line\"><i style=\"width:" + Math.min(100, l / 5 * 100) + "%\"></i></div>" + l.toFixed(1) + " s of work</div>";
    }
    $("svRoom").innerHTML = h;
    $("svT").textContent = P[last[0]] + "'s message goes to machine " + (last[1] + 1) + (last[2] ? ", without notes" : ", with notes");
    $("svS").textContent = "The wait is " + last[3].toFixed(2) + " s. After " + n + (n === 1 ? " message" : " messages") + ", the average is " + (wait / n).toFixed(2) + " s, and " + read + (read === 1 ? " chat was" : " chats were") + " read again.";
  }
  function pills(id, names, set) { names.forEach(function (x, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = x; b.setAttribute("aria-pressed", i === 0); b.onclick = function () { set(i); [].forEach.call($(id).children, function (y) { y.setAttribute("aria-pressed", y === b); }); }; $(id).appendChild(b); }); }
  function start() { fresh(); next(); draw(); }
  pills("svRule", ["Shortest line", "Always the same machine", "Count the cost"], function (i) { rule = i; start(); });
  $("svOne").onclick = function () { next(); draw(); };
  $("svTen").onclick = function () { for (var i = 0; i < 20; i++) next(); draw(); };
  $("svNew").onclick = start; start();

  /* ---------- the rush ---------- */
  var R = [
    [[1.1, 0.5, 11.4, 30.4, 39.5, 38.7, 38.0, 37.7, 37.2, 35.3, 33.8, 33.6], "Still 34 seconds at the end", "This rule reads nearly every chat again, so it had almost no room to spare, even before the rush."],
    [[0.1, 0.1, 6.0, 24.2, 33.2, 32.6, 31.7, 31.5, 31.5, 29.5, 28.1, 27.8], "Still 28 seconds at the end", "It was fine before the rush. More than two minutes after it, people still wait half a minute."],
    [[0, 0, 1.9, 5.9, 4.3, 0.1, 0, 0, 0, 0, 0, 0], "Back to normal within a minute", "The wait goes up to 6 seconds, and then the line clears."],
    [[0, 0, 0.3, 0.3, 0, 0, 0, 0, 0, 0, 0, 0], "Hardly a rush at all", "The wait stays at 0.3 seconds, but about 1 message in 26 was turned away."]];
  function rush(i) { $("svBars").innerHTML = R[i][0].map(function (v, k) { return "<i" + (k === 2 || k === 3 ? " class=\"sv-hot\"" : "") + " title=\"" + v + " s\" style=\"height:" + v / 40 * 100 + "%\"></i>"; }).join(""); $("svRT").textContent = R[i][1]; $("svRS").textContent = R[i][2]; }
  pills("svRush", ["Shortest line", "Notes, unless it's busier", "Count the cost", "Count the cost, and say no"], rush); $("svRush").children[1].click();

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
})();
