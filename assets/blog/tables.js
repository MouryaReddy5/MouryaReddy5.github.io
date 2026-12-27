// "How does a chip multiply two big tables?" The same 27 multiplications in 27, 9 or 3 beats.
(function () {
  var $ = function (i) { return document.getElementById(i); }, A = [[6, 2, 1], [3, 5, 4], [1, 7, 2]], B = [[7, 1, 3], [4, 5, 2], [2, 6, 8]], NTH = ["first", "second", "third"], way = 0;
  /* each beat is a list of [row, column, k]: answer[row][column] += A[row][k] * B[k][column] */
  function all(f) { var r = []; [0, 1, 2].forEach(function (x) { r.push(f(x)); }); return r; }
  var one = [], row = [], grid = [];
  all(function (i) { all(function (j) { all(function (k) { one.push([[i, j, k]]); }); }); all(function (k) { row.push(all(function (j) { return [i, j, k]; })); }); });
  all(function (k) { var b = []; all(function (i) { all(function (j) { b.push([i, j, k]); }); }); grid.push(b); });
  var WAYS = [["One answer at a time", one], ["A row at a time", row], ["A whole grid", grid]];
  function table(v, cls) { return "<div class=\"tb-grid\">" + v.map(function (r, i) { return r.map(function (x, j) { var c = cls(i, j); return "<i" + (c ? " class=\"" + c + "\"" : "") + ">" + x + "</i>"; }).join(""); }).join("") + "</div>"; }
  function draw() {
    var beats = WAYS[way][1], s = +$("tbAt").value, now = beats[s - 1], C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], before;
    beats.slice(0, s).forEach(function (b, n) { b.forEach(function (m) { if (n === s - 1 && m === b[0]) before = C[m[0]][m[1]]; C[m[0]][m[1]] += A[m[0]][m[2]] * B[m[2]][m[1]]; }); });
    var has = function (f) { return function (i, j) { return now.some(function (m) { return f(m, i, j); }); }; }, a = has(function (m, i, j) { return m[0] === i && m[2] === j; }), b = has(function (m, i, j) { return m[2] === i && m[1] === j; }), c = has(function (m, i, j) { return m[0] === i && m[1] === j; });
    $("tbRow").innerHTML = table(A, function (i, j) { return a(i, j) && "tb-use"; }) + "<b>×</b>" + table(B, function (i, j) { return b(i, j) && "tb-use"; }) + "<b>=</b>" + table(C, function (i, j) { return c(i, j) && "tb-grow"; });
    $("tbAtN").textContent = s + " of " + beats.length; var m = now[0], x = A[m[0]][m[2]], y = B[m[2]][m[1]];
    $("tbT").textContent = now.length === 1 ? "1 multiplication" : now.length + " multiplications at once";
    $("tbS").textContent = way === 0 ? x + " × " + y + " = " + x * y + (before ? ", added to " + before + " makes " + (before + x * y) + "." : ". A new answer begins.") + (m[2] === 2 ? " This answer is finished." : "") : way === 1 ? "The number " + x + " meets the whole " + NTH[m[2]] + " row. Three answers grow together, in three lanes." : "The " + NTH[m[2]] + " column meets the " + NTH[m[2]] + " row. Six numbers come in, and all nine answers grow." + (s === 3 ? " Done!" : "");
  }
  WAYS.forEach(function (w, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = w[0]; b.setAttribute("aria-pressed", i === way); b.onclick = function () { way = i; $("tbAt").max = w[1].length; $("tbAt").value = 1; [].forEach.call($("tbWay").children, function (y) { y.setAttribute("aria-pressed", y === b); }); draw(); }; $("tbWay").appendChild(b); });
  $("tbAt").oninput = draw; draw();

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
})();
