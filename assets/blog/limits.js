// "What is holding your program back?" Carrying against calculating, measured on a real chip.
(function () {
  var $ = function (i) { return document.getElementById(i); }, css = function (n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); };
  var N = 67108864, KS = [1, 2, 4, 8, 16, 32, 64, 128, 256];
  /* milliseconds, Apple M5: carry = reading the whole list, step = one step on every number, t = measured */
  var CHIPS = [{ n: "Four CPU cores", carry: 3.2, step: .309, t: [3.22, 3.11, 3.26, 3.23, 5.41, 10.26, 19.96, 40.35, 79.12] }, { n: "GPU", carry: 2.06, step: .0332, t: [2.04, 2.06, 2.06, 2.06, 2.04, 2.05, 2.27, 4.34, 8.5] }], chip = 0;
  ["Carrying", "Calculating", "Real time"].forEach(function (n) { var d = document.createElement("div"); d.innerHTML = "<span>" + n + "</span><div class=\"nntrack\"><i></i></div><b></b>"; $("rlBars").appendChild(d); });
  function ms(v) { return v < .1 ? v.toFixed(2) : v.toFixed(1); }
  function draw() {
    var c = CHIPS[chip], i = +$("rlK").value, k = KS[i], calc = c.step * k, v = [c.carry, calc, c.t[i]], hi = Math.max.apply(0, v), mem = c.carry > calc, near = Math.max(calc, c.carry) / Math.min(calc, c.carry) < 1.4, busy = Math.min(100, Math.round(100 * calc / c.t[i]));
    v.forEach(function (x, j) { var e = $("rlBars").children[j], b = e.querySelector("i"); b.style.width = x / hi * 100 + "%"; b.className = j === (mem ? 0 : 1) ? "over" : ""; e.querySelector("b").textContent = ms(x); });
    $("rlKN").textContent = k;
    $("rlT").textContent = near ? "Almost balanced" : mem ? "Memory is holding it back" : "Calculating is holding it back";
    $("rlS").textContent = near ? "Both jobs take nearly as long, so both halves of the chip are well used." : mem ? "The calculating parts are busy only " + busy + "% of the time. Twice the steps would take about as long." : "The numbers arrive faster than the chip can use them. Twice the steps would take twice as long.";
  }
  CHIPS.forEach(function (c, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = c.n; b.setAttribute("aria-pressed", i === chip); b.onclick = function () { chip = i; [].forEach.call($("rlChip").children, function (y) { y.setAttribute("aria-pressed", y === b); }); draw(); }; $("rlChip").appendChild(b); });
  $("rlK").oninput = draw; draw();

  /* ---------- the roof ---------- */
  function roof() {
    var el = $("rlRoof"), r = window.devicePixelRatio || 1, w = el.clientWidth || 300, h = el.clientHeight || 300, c = el.getContext("2d"); el.width = Math.round(w * r); el.height = Math.round(h * r); c.setTransform(r, 0, 0, r, 0, 0);
    var L = 48, R = 14, T = 30, B = 46, X = function (k) { return L + Math.log2(k) / 8 * (w - L - R); }, Y = function (g) { return h - B - (Math.log10(g) - 1) / 2.6 * (h - T - B); }, sans = css("--sans") || "sans-serif", muted = css("--muted"), rate = function (k, t) { return N * k / t / 1e6; };
    c.font = "12.5px " + sans; c.lineWidth = 1; c.fillStyle = muted; c.strokeStyle = css("--line");
    c.textAlign = "right"; [10, 100, 1000].forEach(function (g) { c.beginPath(); c.moveTo(L, Y(g)); c.lineTo(w - R, Y(g)); c.stroke(); c.fillText(g.toLocaleString("en-US"), L - 8, Y(g) + 4); });
    c.textAlign = "center"; KS.forEach(function (k) { c.fillText(k, X(k), h - B + 19); }); c.fillText("steps per number", (L + w - R) / 2, h - 6); c.textAlign = "left"; c.fillText("billion steps per second", 0, 13);
    CHIPS.forEach(function (d, i) {
      var col = css(i ? "--accent" : "--c1"), knee = d.carry / d.step, top = rate(1, d.step); c.strokeStyle = c.fillStyle = col; c.lineWidth = 2;
      c.beginPath(); c.moveTo(X(1), Y(rate(1, d.carry))); c.lineTo(X(knee), Y(top)); c.lineTo(X(256), Y(top)); c.stroke();
      d.t.forEach(function (t, j) { c.beginPath(); c.arc(X(KS[j]), Y(rate(KS[j], t)), 4.5, 0, 7); c.fillStyle = col; c.fill(); c.strokeStyle = css("--card"); c.stroke(); });
      c.fillStyle = css("--fg"); c.textAlign = "right"; c.font = "600 13px " + sans; c.fillText(d.n, w - R, Y(top) - 11); c.font = "12.5px " + sans;
    });
  }
  roof(); addEventListener("resize", roof); new MutationObserver(roof).observe(document.documentElement, { attributes: true }); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", roof);

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
})();
