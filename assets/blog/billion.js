// "How do you count a billion things?" Which answers can be combined, and counting customers without a list.
(function () {
  var $ = function (i) { return document.getElementById(i); }, ask = 0, send = 0;
  var M = [[["Ana", 10], ["Ben", 10], ["Ana", 10], ["Cy", 10]], [["Ana", 50], ["Ben", 30]], [["Cy", 20], ["Dee", 20], ["Ana", 30], ["Eve", 10], ["Dee", 20], ["Ben", 20]]];
  function sum(p) { return p.reduce(function (a, x) { return a + x[1]; }, 0); }
  function names(p) { return p.map(function (x) { return x[0]; }).filter(function (n, i, a) { return a.indexOf(n) === i; }); }
  var OUT = [
    [function (p) { return "" + p.length; }, function (p) { return "" + p.length; }],
    [function (p) { return "$" + sum(p) / p.length; }, function (p) { return "$" + sum(p) + " from " + p.length; }],
    [function (p) { return "" + names(p).length; }, function (p) { return names(p).join(", "); }]
  ];
  var SAY = [
    [[1, "12 payments, which is right", "4 + 2 + 6 = 12. Every payment is on one machine only, so you can simply add."], [1, "12 payments, which is right", "Here the answer is already enough. There's nothing more to send."]],
    [[0, "$23.33, but the right answer is $20", "(10 + 40 + 20) ÷ 3 = 23.33. The second machine has only 2 payments, but counts as much as the one with 6."], [1, "$20, which is right", "$40 + $80 + $120 = $240, from 4 + 2 + 6 = 12 payments. And 240 ÷ 12 = 20."]],
    [[0, "10 people, but the right answer is 5", "3 + 2 + 5 = 10. Ana and Ben paid on all three machines, and Cy on two, so they were counted again and again."], [1, "5 people, which is right", "Join the lists and cross out repeats: Ana, Ben, Cy, Dee, Eve. But the lists can get very long."]]
  ];
  function draw() {
    $("bnMs").innerHTML = M.map(function (p, i) { return "<div class=\"bn-m\"><h4>Machine " + (i + 1) + "</h4><ul>" + p.map(function (x) { return "<li><span>" + x[0] + "</span><span>$" + x[1] + "</span></li>"; }).join("") + "</ul><div class=\"bn-out\">" + OUT[ask][send](p) + "</div></div>"; }).join("");
    var s = SAY[ask][send]; $("bnT").textContent = s[1]; $("bnS").textContent = s[2];
  }
  function pills(id, names, on, set) { names.forEach(function (n, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = n; b.setAttribute("aria-pressed", i === on); b.onclick = function () { set(i); [].forEach.call($(id).children, function (y) { y.setAttribute("aria-pressed", y === b); }); }; $(id).appendChild(b); }); }
  pills("bnAsk", ["How many payments?", "The average payment?", "How many different people?"], 2, function (i) { ask = i; draw(); });
  pills("bnSend", ["Only its answer", "What's needed to combine"], 0, function (i) { send = i; draw(); }); ask = 2; draw();

  /* ---------- counting without a list ---------- */
  var SIZE = [1, 16, 1024, 16384], ALPHA = [0, .673, .7205, .7213], REAL = [1000, 10000, 100000, 1000000], k = 3, day = 1;
  function mix(x) { x = Math.imul(x ^ (x >>> 16), 0x85ebca6b); x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35); return (x ^ (x >>> 16)) >>> 0; }
  function count(n, m, salt) {
    var notes = new Uint8Array(m), i, h, g, z, s = 0, none = 0;
    for (i = 0; i < n; i++) { h = mix(i + salt * 0x3C6EF372 | 0); g = mix(h ^ 0x5bd1e995) & (m - 1); z = h ? Math.clz32(h) + 1 : 33; if (z > notes[g]) notes[g] = z; }
    if (m === 1) return Math.pow(2, notes[0] - 1);
    for (i = 0; i < m; i++) { s += Math.pow(2, -notes[i]); if (!notes[i]) none++; }
    var e = ALPHA[SIZE.indexOf(m)] * m * m / s; return e < 2.5 * m && none ? m * Math.log(m / none) : e;
  }
  function round(x) { return Math.round(x).toLocaleString("en-US"); }
  function test() {
    var n = REAL[+$("bnN").value], m = SIZE[k], g = count(n, m, day), off = 100 * (g / n - 1), a = Math.abs(off);
    $("bnNN").textContent = round(n);
    $("bnRes").innerHTML = "<span><b>" + round(n) + "</b>real customers</span><i>→</i><span><b>" + round(g) + "</b>the guess</span>";
    $("bnV").innerHTML = "<b>" + (a < .05 ? "Almost exactly right." : (a < 10 ? a.toFixed(1) : round(a)) + "% too " + (off > 0 ? "many" : "few") + ".") + "</b> The " + (m > 1 ? round(m) + " notes need " : "note needs ") + (m > 1000 ? m / 1024 + " KB" : m > 1 ? m + " bytes" : "1 byte") + ". A list would need " + (n >= 1e6 ? n * 8 / 1e6 + " MB" : n * 8 / 1000 + " KB") + ".";
  }
  pills("bnNotes", ["1", "16", "1,024", "16,384"], k, function (i) { k = i; test(); }); $("bnN").oninput = test; $("bnGo").onclick = function () { day++; test(); }; test();

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
})();
