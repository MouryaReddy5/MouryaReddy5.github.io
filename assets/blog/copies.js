// "How do you keep copies of the same data?" When to say "paid", and why the groups must overlap.
(function () {
  var $ = function (i) { return document.getElementById(i); }, NAME = ["Leader", "Copy 1", "Copy 2"], HAS = [1, 7, 22], need = 1;
  function draw() {
    var T = +$("rpAt").value, told = HAS[need - 1], safe = HAS[1] <= T || HAS[2] <= T, W = Math.max(280, $("rpMap").clientWidth), H = 212, L = 62, X = function (t) { return L + t / 30 * (W - L - 8); }, Y = [62, 118, 174], o = "";
    function line(x1, y1, x2, y2, c, w, d) { o += "<line x1=\"" + x1 + "\" y1=\"" + y1 + "\" x2=\"" + x2 + "\" y2=\"" + y2 + "\" style=\"stroke:" + c + ";stroke-width:" + w + (d ? ";stroke-dasharray:" + d : "") + "\"/>"; }
    NAME.forEach(function (n, i) {
      o += "<text x=\"0\" y=\"" + (Y[i] + 5) + "\">" + n + "</text>"; line(L, Y[i], i ? W - 2 : X(T), Y[i], "var(--line)", 3); var end = i ? 30 : T, got = HAS[i] <= T;
      if (got) line(X(HAS[i]), Y[i], X(end), Y[i], "var(--c3)", 7); if (got) o += "<circle cx=\"" + X(HAS[i]) + "\" cy=\"" + Y[i] + "\" r=\"8\" style=\"fill:var(--c3)\"/>";
    });
    if (T >= told) { line(X(told), 32, X(told), H - 20, "var(--c1)", 2, "5 5"); o += "<text x=\"" + Math.max(X(told), L + 20) + "\" y=\"22\" text-anchor=\"middle\">“paid”</text>"; }
    line(X(T) - 8, Y[0] - 8, X(T) + 8, Y[0] + 8, "var(--accent)", 4); line(X(T) - 8, Y[0] + 8, X(T) + 8, Y[0] - 8, "var(--accent)", 4);
    $("rpMap").innerHTML = "<svg viewBox=\"0 0 " + W + " " + H + "\" height=\"" + H + "\" role=\"img\" aria-label=\"When each machine gets the payment\">" + o + "</svg>"; $("rpAtN").textContent = "after " + T + " ms";
    $("rpT").textContent = T < told ? "No promise was made" : safe ? "The payment is safe" : "A broken promise";
    $("rpS").textContent = T < told ? "The customer hasn't heard “paid” yet, so nobody was told anything false. " + (safe ? "One copy has the payment, so the bank still has to find out if it counts." : "They'll have to try again.") : safe ? (HAS[2] <= T ? "Both copies have it" : "Copy 1 has it") + ", so the bank can go on without the leader." + (need === 3 ? " But the customer had to wait for the slowest machine." : need === 1 ? " This time, the copy was quick enough." : "") : "The customer heard “paid”, but only the leader had it. Now nobody does.";
  }
  ["1 machine", "2 machines", "3 machines"].forEach(function (n, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = n; b.setAttribute("aria-pressed", i + 1 === need); b.onclick = function () { need = i + 1; [].forEach.call($("rpWait").children, function (y) { y.setAttribute("aria-pressed", y === b); }); draw(); }; $("rpWait").appendChild(b); });
  $("rpAt").oninput = draw; addEventListener("resize", draw); draw();

  /* ---------- the groups must overlap ---------- */
  var N = 5;
  function groups() {
    var w = Math.min(N, +$("rpW").value), r = Math.min(N, +$("rpR").value), both = w + r - N, h = "", down = N - Math.max(w, r);
    for (var i = 0; i < N; i++) { var a = i < w, b = i >= N - r; h += "<i class=\"" + (a && b ? "rp-both\">both" : a ? "rp-w\">write" : b ? "rp-r\">read" : "\">none") + "</i>"; }
    $("rpDots").innerHTML = h; $("rpWN").textContent = w + " of " + N; $("rpRN").textContent = r + " of " + N;
    $("rpV").innerHTML = both > 0 ? "<b>" + w + " + " + r + " is more than " + N + ", so they always share at least " + both + ".</b> " + (down ? "Reads and writes both still work with " + down + " machine" + (down > 1 ? "s" : "") + " down." : "But one broken machine is enough to stop " + (w === N && r === N ? "everything." : w === N ? "all writes." : "all reads.")) : "<b>" + w + " + " + r + " is not more than " + N + ", so they can miss each other.</b> A reader may get an old balance, and not know it.";
  }
  [3, 5, 7].forEach(function (n) { var b = document.createElement("button"); b.type = "button"; b.textContent = n; b.setAttribute("aria-pressed", n === N); b.onclick = function () { N = n; $("rpW").max = $("rpR").max = n; $("rpW").value = $("rpR").value = (n + 1) / 2; [].forEach.call($("rpN").children, function (y) { y.setAttribute("aria-pressed", y === b); }); groups(); }; $("rpN").appendChild(b); });
  $("rpW").oninput = $("rpR").oninput = groups; groups();

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
})();
