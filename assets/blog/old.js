// "Why does your friend see the old version?" Three looks at machines that get the news at different times.
(function () {
  var $ = function (i) { return document.getElementById(i); }, NAME = ["Leader", "Copy 1", "Copy 2"], HAS = [1, 8, 22], rule = 0, END = 36;
  function draw() {
    var T = +$("odAt").value, looks = [0, 1, 2].map(function (k) {
      var t = T + k * 5, m = rule === 3 ? 0 : rule === 1 ? 2 : k === 1 ? 2 : 1, sent = false;
      if (rule === 2 && HAS[m] > t) { sent = m; m = 0; } return { t: t, m: m, sent: sent, ok: HAS[m] <= t };
    });
    var W = Math.max(280, $("odMap").clientWidth), H = 200, L = 62, X = function (t) { return L + t / END * (W - L - 8); }, Y = [32, 98, 164], o = "";
    function line(x1, y1, x2, y2, c, w, d) { o += "<line x1=\"" + x1 + "\" y1=\"" + y1 + "\" x2=\"" + x2 + "\" y2=\"" + y2 + "\" style=\"stroke:" + c + ";stroke-width:" + w + (d ? ";stroke-dasharray:" + d : "") + "\"/>"; }
    NAME.forEach(function (n, i) { o += "<text x=\"0\" y=\"" + (Y[i] + 5) + "\">" + n + "</text>"; line(L, Y[i], X(END), Y[i], "var(--line)", 3); line(X(HAS[i]), Y[i], X(END), Y[i], "var(--c3)", 7); });
    looks.forEach(function (l) { if (l.sent !== false) line(X(l.t), Y[l.sent], X(l.t), Y[0], "var(--muted)", 2, "4 4"); });
    looks.forEach(function (l, k) { o += "<circle cx=\"" + X(l.t) + "\" cy=\"" + Y[l.m] + "\" r=\"12\" style=\"fill:var(" + (l.ok ? "--c1" : "--accent") + ");stroke:var(--card);stroke-width:2\"/><text class=\"od-n\" text-anchor=\"middle\" x=\"" + X(l.t) + "\" y=\"" + (Y[l.m] + 5) + "\">" + (k + 1) + "</text>"; });
    $("odMap").innerHTML = "<svg viewBox=\"0 0 " + W + " " + H + "\" height=\"" + H + "\" role=\"img\" aria-label=\"Which machine each look asks, and whether it knows about the payment\">" + o + "</svg>";
    var back = looks.map(function (l, k) { return k > 0 && !l.ok && looks[k - 1].ok; }), vanish = back.indexOf(true) > 0, old = looks.filter(function (l) { return !l.ok; }).length;
    $("odSee").innerHTML = looks.map(function (l, k) { return "<div class=\"" + (back[k] ? "od-back" : l.ok ? "od-new" : "") + "\">Look " + (k + 1) + "<b>" + (l.ok ? "$20" : "$0") + "</b>" + NAME[l.m] + "</div>"; }).join("");
    $("odAtN").textContent = "after " + T + " ms";
    var moved = looks.filter(function (l) { return l.sent !== false; }).length;
    $("odT").textContent = vanish ? "The money vanished again" : old === 3 ? "Three old answers" : old ? "Old at first, then new" : "Always the new balance";
    $("odS").textContent = vanish ? "Copy 1 already knew about the $20, and copy 2 didn't. Your friend saw time go backwards." : rule === 1 ? (old ? "Copy 2 is slow, so the answer is old. But once the $20 appears, it stays." : "Copy 2 has caught up, so everything is fine.") : rule === 2 ? (moved ? "Your friend's phone has the number of your payment. When a copy is too old, the leader answers instead (" + moved + " of 3 looks here)." : "Both copies have reached your friend's number, so the leader has nothing to do.") : rule === 3 ? "The leader always knows. But now it must answer everyone, even people far away." : old ? "The money shows up once the copies hear about it." : "All the copies have caught up.";
  }
  ["Any copy", "The same copy", "Any copy, with a number", "Only the leader"].forEach(function (n, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = n; b.setAttribute("aria-pressed", i === rule); b.onclick = function () { rule = i; [].forEach.call($("odRule").children, function (y) { y.setAttribute("aria-pressed", y === b); }); draw(); }; $("odRule").appendChild(b); });
  $("odAt").oninput = draw; addEventListener("resize", draw); draw();

  /* ---------- who may answer you? ---------- */
  var AT = [9, 7, 4];
  function who() {
    var n = +$("odNum").value, may = AT.filter(function (a) { return a >= n; }).length;
    $("odWho").innerHTML = AT.map(function (a, i) { return "<div" + (a >= n ? " class=\"od-yes\"" : "") + "><b>" + NAME[i] + "</b>has 1 to " + a + "<br>" + (a >= n ? "may answer" : "too old") + "</div>"; }).join("");
    $("odNumN").textContent = n; $("odV").innerHTML = "<b>" + (may === 3 ? "Any machine may answer you." : may === 2 ? "Two machines may answer you." : "Only the leader may answer you.") + "</b> " + (may === 3 ? "All three have change " + n + "." : may === 2 ? "Copy 2 has only reached change 4, and you need " + n + "." : "You need change " + n + ", and it hasn't reached the copies yet.");
  }
  $("odNum").oninput = who; who();

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
})();
