// "How do you split data that won't fit?" Adding a machine with two rules, and one account that is too popular.
(function () {
  var $ = function (i) { return document.getElementById(i); }, A = 24, rule = 0;
  /* the list: for each number of machines, who has which account. A new machine takes a fair share and nothing else moves. */
  var LIST = { 3: [] }; for (var a = 0; a < A; a++) LIST[3][a] = a % 3;
  [4, 5, 6].forEach(function (k) {
    var L = LIST[k - 1].slice(), want = Math.floor(A / k), got = 0;
    while (got < want) { var c = []; for (var m = 0; m < k - 1; m++) c[m] = L.filter(function (x) { return x === m; }).length; var from = c.indexOf(Math.max.apply(null, c)); L[L.lastIndexOf(from)] = k - 1; got++; } LIST[k] = L;
  });
  function where(x, k) { return rule ? LIST[k][x] : x % k; }
  function draw() {
    var k = +$("sdN").value, moved = 0, h = "";
    for (var m = 0; m < 6; m++) { var c = ""; for (var x = 0; x < A; x++) if (m < k && where(x, k) === m) { var mv = k > 3 && where(x, k - 1) !== m; moved += mv; c += "<i" + (mv ? " class=\"sd-mv\"" : "") + ">" + x + "</i>"; } h += "<div" + (m < k ? "" : " class=\"sd-none\"") + "><b>" + m + "</b><p>" + c + "</p></div>"; }
    $("sdMs").innerHTML = h; $("sdNN").textContent = k;
    $("sdT").textContent = k === 3 ? "Three machines, 8 accounts each" : moved + " of 24 accounts moved";
    $("sdS").textContent = k === 3 ? (rule ? "A list says which machine has which account. Now add a machine." : "Account number ÷ 3, and the remainder is the machine. Now add a machine.") : rule ? "Machine " + (k - 1) + " took a few from the others. Everything else stayed where it was." : "Every number is now divided by " + k + " instead of " + (k - 1) + ", so most remainders are different.";
  }
  function pills(id, names, now, set) { names.forEach(function (n, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = n; b.setAttribute("aria-pressed", i === now); b.onclick = function () { set(i); [].forEach.call($(id).children, function (y) { y.setAttribute("aria-pressed", y === b); }); }; $(id).appendChild(b); }); }
  pills("sdRule", ["Remainder", "Keep a list"], 0, function (i) { rule = i; draw(); }); $("sdN").oninput = draw; draw();

  /* ---------- one busy shop ---------- */
  var KS = [1, 4, 16], parts = 1;
  function hot() {
    var M = +$("sdM").value, s = +$("sdH").value / 100, rest = (1 - s) / M, h = "", top = 0;
    for (var m = 0; m < M; m++) { var p = Math.floor(parts / M) + (m < parts % M ? 1 : 0), b = s * p / parts; top = Math.max(top, rest + b); h += "<div>" + (b ? "<i class=\"sd-hot\" style=\"height:" + b * 180 + "px\"></i>" : "") + "<i class=\"sd-rest\" style=\"height:" + rest * 180 + "px\"></i></div>"; }
    $("sdBars").innerHTML = h; $("sdMN").textContent = M; $("sdHN").textContent = Math.round(s * 100) + "%"; var pc = Math.round(top * 100), fast = (1 / top).toFixed(1).replace(/\.0$/, "");
    $("sdV").innerHTML = (fast === "" + M ? "<b>Each machine does " + pc + "% of the work.</b> A perfect split: " + M + " machines handle " + M + " times as much as one." : "<b>The busiest machine does " + pc + "% of the work.</b> When it's full, the others can't help. These " + M + " machines handle only " + fast + " times as much as one.") + (parts > 1 ? " To read the shop's balance, you add up " + parts + " parts." : "");
  }
  pills("sdK", ["1 part", "4 parts", "16 parts"], 0, function (i) { parts = KS[i]; hot(); }); $("sdM").oninput = $("sdH").oninput = hot; hot();

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
})();
