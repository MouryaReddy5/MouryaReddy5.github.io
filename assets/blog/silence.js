// "What can go wrong between two machines?" Five failures that look the same from one side.
(function () {
  var $ = function (i) { return document.getElementById(i); }, now = 0, shopOnly = false;
  /* times run from 0 to 100. ask / back: [leaves, arrives], cut: where a message is lost, pay: money moves, dead: bank stops */
  var CASES = [
    { n: "Nothing", ask: [6, 24], pay: 32, back: [38, 56], t: "Paid, and everyone knows it", s: "The request arrives, the bank takes the $20, and the answer comes back." },
    { n: "Request lost", ask: [6, 24], cutAsk: 1, t: "Not paid", s: "The bank never heard about it. Trying again would be the right thing to do." },
    { n: "Crash before paying", ask: [6, 24], dead: 29, t: "Not paid", s: "The request arrived, but the bank's computer stopped before it did anything." },
    { n: "Crash after paying", ask: [6, 24], pay: 32, dead: 38, t: "Paid, but the shop doesn't know", s: "The money is gone. The bank stopped just before it could say so. Trying again could take another $20." },
    { n: "Answer lost", ask: [6, 24], pay: 32, back: [38, 56], cutBack: 1, t: "Paid, but the shop doesn't know", s: "The bank did everything right. Trying again could take another $20." },
    { n: "Too slow", ask: [6, 24], pay: 66, back: [72, 90], t: "Paid, but too late", s: "The shop has already given up when the bank gets to work. The answer arrives after nobody is waiting for it." }
  ], LIMIT = 62;
  function draw() {
    var c = CASES[now], W = Math.max(280, $("pmMap").clientWidth), H = 196, y1 = 52, y2 = 150, X = function (t) { return 12 + t / 100 * (W - 24); }, o = "", late = now > 0;
    function line(x1, a, x2, b, col, w, dash) { o += "<line x1=\"" + x1 + "\" y1=\"" + a + "\" x2=\"" + x2 + "\" y2=\"" + b + "\" style=\"stroke:" + col + ";stroke-width:" + w + (dash ? ";stroke-dasharray:" + dash : "") + ";stroke-linecap:round\"/>"; }
    function text(x, y, s, a, cls) { o += "<text x=\"" + x + "\" y=\"" + y + "\" text-anchor=\"" + (a || "start") + "\"" + (cls ? " class=\"" + cls + "\"" : "") + ">" + s + "</text>"; }
    function cross(x, y) { line(x - 6, y - 6, x + 6, y + 6, "var(--accent)", 3); line(x - 6, y + 6, x + 6, y - 6, "var(--accent)", 3); }
    function msg(m, a, b, cut) { var f = cut ? .55 : 1, xa = X(m[0]), xb = xa + (X(m[1]) - xa) * f, ye = a + (b - a) * f; line(xa, a, xb, ye, "var(--c1)", 2.5); if (cut) cross(xb, ye); else o += "<circle cx=\"" + xb + "\" cy=\"" + ye + "\" r=\"5\" style=\"fill:var(--c1)\"/>"; }
    text(12, 26, "Shop"); line(X(0), y1, X(100), y1, "var(--muted)", 2);
    if (shopOnly) {
      o += "<rect x=\"1\" y=\"84\" width=\"" + (W - 2) + "\" height=\"104\" rx=\"12\" style=\"fill:color-mix(in oklab,var(--fg) 5%,var(--card));stroke:var(--line)\"/>"; text(W / 2, 141, "The shop can't look in here", "middle", "pm-soft");
      line(X(c.ask[0]), y1, X(c.ask[0]) + 9, y1 + 26, "var(--c1)", 2.5); if (!late) { o += "<circle cx=\"" + X(c.back[1]) + "\" cy=\"" + y1 + "\" r=\"5\" style=\"fill:var(--c1)\"/>"; line(X(c.back[1]) - 9, y1 + 26, X(c.back[1]), y1, "var(--c1)", 2.5); }
    } else {
      text(12, 184, "Bank"); line(X(0), y2, X(c.dead || 100), y2, "var(--muted)", 2);
      msg(c.ask, y1, y2, c.cutAsk); if (c.dead) { cross(X(c.dead), y2); text(X(c.dead) + 14, y2 + 5, "stopped", "start", "pm-soft"); }
      if (c.pay) { o += "<circle cx=\"" + X(c.pay) + "\" cy=\"" + y2 + "\" r=\"9\" style=\"fill:var(--c3)\"/>"; text(X(c.pay), 184, "takes $20", "middle"); }
      if (c.back) msg(c.back, y2, y1, c.cutBack);
    }
    if (late) { line(X(LIMIT), 34, X(LIMIT), y1 + 12, "var(--accent)", 2.5); text(X(LIMIT), 26, "gives up", "middle"); }
    $("pmMap").innerHTML = "<svg viewBox=\"0 0 " + W + " " + H + "\" height=\"" + H + "\" role=\"img\" aria-label=\"" + (shopOnly ? "Only the shop's side" : "Shop and bank") + "\">" + o + "</svg>";
    $("pmT").textContent = !shopOnly ? c.t : late ? "No answer. Paid or not?" : "Paid"; $("pmS").textContent = !shopOnly ? c.s : late ? "The shop asked, waited, and gave up. This view is exactly the same for all five failures." : "The answer came back. This is the only case where the shop can be sure.";
    $("pmView").textContent = shopOnly ? "Show the bank's side too" : "Show only what the shop sees"; $("pmView").setAttribute("aria-pressed", shopOnly);
  }
  CASES.forEach(function (c, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = c.n; b.setAttribute("aria-pressed", i === now); b.onclick = function () { now = i; [].forEach.call($("pmCase").children, function (y) { y.setAttribute("aria-pressed", y === b); }); draw(); }; $("pmCase").appendChild(b); });
  $("pmView").onclick = function () { shopOnly = !shopOnly; draw(); }; addEventListener("resize", draw); draw();

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
})();
