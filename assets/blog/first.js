// "Which event happened first?" Clocks, a counter, and events that never knew about each other.
(function () {
  var $ = function (i) { return document.getElementById(i); }, WHO = ["Phone", "Shop", "Bank"], by = 0;
  /* true time in ms, machine, counter, what each machine knows, the message it came from */
  var E = [
    { t: 10, m: 0, c: 1, v: [1, 0, 0], n: "Phone pays" }, { t: 34, m: 1, c: 2, v: [1, 1, 0], n: "Shop gets the order", from: 0 }, { t: 60, m: 2, c: 3, v: [1, 1, 1], n: "Bank takes $20", from: 1 },
    { t: 88, m: 1, c: 4, v: [1, 2, 1], n: "Shop marks it paid", from: 2 }, { t: 76, m: 0, c: 2, v: [2, 0, 0], n: "Phone cancels" }, { t: 112, m: 1, c: 5, v: [2, 3, 1], n: "Shop hears “cancel”", from: 4 }
  ];
  function map() {
    var W = Math.max(280, $("evMap").clientWidth), H = 218, L = 56, X = function (t) { return L + t / 122 * (W - L - 6); }, Y = [34, 109, 184], o = "";
    WHO.forEach(function (w, i) { o += "<text x=\"0\" y=\"" + (Y[i] + 5) + "\">" + w + "</text><line x1=\"" + L + "\" y1=\"" + Y[i] + "\" x2=\"" + (W - 2) + "\" y2=\"" + Y[i] + "\" style=\"stroke:var(--line);stroke-width:2\"/>"; });
    E.forEach(function (e) { if (e.from === undefined) return; var f = E[e.from]; o += "<line x1=\"" + X(f.t) + "\" y1=\"" + Y[f.m] + "\" x2=\"" + X(e.t) + "\" y2=\"" + Y[e.m] + "\" style=\"stroke:var(--muted);stroke-width:2\"/>"; });
    E.forEach(function (e, i) { o += "<circle cx=\"" + X(e.t) + "\" cy=\"" + Y[e.m] + "\" r=\"13\" style=\"fill:var(" + (i === 4 || i === 5 ? "--accent" : "--c1") + ")\"/><text class=\"ev-num\" text-anchor=\"middle\" x=\"" + X(e.t) + "\" y=\"" + (Y[e.m] + 5) + "\">" + (i + 1) + "</text>"; });
    $("evMap").innerHTML = "<svg viewBox=\"0 0 " + W + " " + H + "\" height=\"" + H + "\" role=\"img\" aria-label=\"Six events on three machines, with the messages between them\">" + o + "</svg>";
  }
  function draw() {
    var off = +$("evOff").value, key = E.map(function (e) { return by ? e.c : e.t + (e.m === 2 ? off : 0); }), odd = {}, bad = [], order = [0, 1, 2, 3, 4, 5].sort(function (a, b) { return key[a] - key[b] || E[a].m - E[b].m; });
    if (!by) E.forEach(function (e, i) { if (e.from !== undefined && key[i] <= key[e.from]) { odd[i] = odd[e.from] = 1; bad.push(i); } });
    $("evList").innerHTML = order.map(function (i) { return "<div" + (odd[i] ? " class=\"ev-odd\"" : "") + "><b>" + (by ? key[i] : key[i] + " ms") + "</b>" + (i + 1) + ". " + E[i].n + "</div>"; }).join("");
    $("evOffN").textContent = off === 0 ? "right" : Math.abs(off) + " ms " + (off < 0 ? "slow" : "fast"); $("evOff").disabled = !!by;
    $("evT").textContent = by ? "No clocks, and nothing impossible" : bad.length ? "Impossible!" : off ? "Still possible, but by luck" : "The right order";
    $("evS").textContent = by ? "Every message has a bigger number when it arrives than when it was sent. But look at 5: it has a smaller number than 3, though it happened later." : bad.length ? (bad[0] === 2 ? "The list says the bank took the $20 before the shop got the order." : "The list says the shop marked the order as paid before the bank took the $20.") + " Nothing went wrong, except one clock." : off ? "The bank's clock is wrong, and you can't see it. " + (order.indexOf(4) < order.indexOf(2) ? "But the cancel now seems to come before the bank took the money." : "The error is smaller than the time between the events.") : "All three clocks agree, so the times tell the true story. In real life, they never quite do.";
  }
  ["Clock", "Counter"].forEach(function (n, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = n; b.setAttribute("aria-pressed", i === by); b.onclick = function () { by = i; [].forEach.call($("evBy").children, function (y) { y.setAttribute("aria-pressed", y === b); }); draw(); }; $("evBy").appendChild(b); });
  $("evOff").oninput = draw; addEventListener("resize", map); map(); draw();

  /* ---------- what each event knew ---------- */
  var pick = [2, 4];
  function vec(v, u) { return "<div>" + v.map(function (x, i) { return "<i" + (x > u[i] ? " class=\"ev-more\"" : "") + "><b>" + x + "</b>" + WHO[i].toLowerCase() + "</i>"; }).join("") + "</div>"; }
  function compare() {
    var a = E[pick[0]], b = E[pick[1]], le = function (p, q) { return p.every(function (x, i) { return x <= q[i]; }); }, ab = le(a.v, b.v), ba = le(b.v, a.v);
    $("evVecs").innerHTML = "<div><p><b>" + (pick[0] + 1) + ".</b> " + a.n + "</p>" + vec(a.v, b.v) + "</div><div><p><b>" + (pick[1] + 1) + ".</b> " + b.n + "</p>" + vec(b.v, a.v) + "</div>";
    $("evV").innerHTML = ab && ba ? "<b>That's the same event.</b> Pick two different ones." : ab || ba ? "<b>" + ((ab ? pick[0] : pick[1]) + 1) + " came first.</b> Event " + ((ab ? pick[1] : pick[0]) + 1) + " already knew about it, so this order is certain." : "<b>Neither came first.</b> Each side has a number the other doesn't know about yet. They're concurrent.";
  }
  ["evA", "evB"].forEach(function (id, w) { E.forEach(function (e, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = i + 1; b.setAttribute("aria-label", (i + 1) + ". " + e.n); b.setAttribute("aria-pressed", i === pick[w]); b.onclick = function () { pick[w] = i; [].forEach.call($(id).children, function (y) { y.setAttribute("aria-pressed", y === b); }); compare(); }; $(id).appendChild(b); }); }); compare();

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
})();
