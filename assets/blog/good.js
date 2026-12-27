// "How do you know if a model is good?" Two real models, 400 questions, and tests of any size drawn from them.
(function () {
  var $ = function (i) { return document.getElementById(i); }, SIZE = [10, 20, 50, 100, 200, 400], ALL = 400, form = 0, D = [["fffffffffff7ffffffffffffffcfffddff6ff77fff98cdefffffffffffffdffffffffffffffefbff6dffffd3bf7b7f7ff6fb","fffffffffffffffffffffffffffffffffffffffffffffffffdffffffffeffffffefffffdfff881d094899c0aa0ada80e4880"],["fffffff7fffffffffbffff7feffbeffff4ffff7ffb9fcdff7bffffffffffffffffdff7fffffffeff6fffff7ffffb7fffffff","ffffffffdfbfffffffffffffffffffffffffffffffffffeffdfffb7ff7fefffffeffae7ffff0010000000000000100040000"],["ffeffffffffefffbefdfff7ffffffffdfeffff7ffbfffdff7fffffffffffffffffdff7fffbffdfff6dfffffffffb7fffffff","ffffffffffffffffffffffffffffffffffef7fffdfffffffff29bfec190990e0263d7df713c0104c44ad040000561c010040"],["fffffffffffffffbffdfff7ffffffffffffffffffffffdffffffffffffffffffffffffffffffffff6ffffffffffa7fff7ffd","ffffffffdfffffffffffffffffffffffffffffffffffdffffffffffffffffffffffffffffffffffffffffffffffffdffffff"]];
  var NAME = ["Question, Answer", "Q, A", "In one word", "Four examples first"], ASK = ["Question: What is the capital of Nepal?\nAnswer:", "Q: What is the capital of Nepal?\nA:", "Please answer this question in one word or number. What is the capital of Nepal?\nAnswer:", "(four solved questions)\nQuestion: What is the capital of Nepal?\nAnswer:"];
  var B = D.map(function (p) { return p.map(function (h) { return h.split("").map(function (c) { return ("000" + parseInt(c, 16).toString(2)).slice(-4); }).join("").split("").map(Number); }); }), order = []; for (var i = 0; i < ALL; i++) order.push(i);
  function test(n) { var q = 0, g = 0; for (var i = 0; i < n; i++) { var j = i + Math.floor(Math.random() * (ALL - i)), t = order[i]; order[i] = order[j]; order[j] = t; q += B[form][0][order[i]]; g += B[form][1][order[i]]; } return [q, g]; }
  function draw() {
    var n = SIZE[+$("fxN").value], r = test(n), w = [0, 0, 0], T = 2000;
    for (var i = 0; i < T; i++) { var x = test(n); w[x[0] > x[1] ? 0 : x[0] < x[1] ? 1 : 2]++; }
    var p = w.map(function (v) { var y = 100 * v / T; return y && y < 1 ? "under 1%" : y < 100 && y > 99 ? "over 99%" : Math.round(y) + "%"; });
    $("fxAsk").textContent = ASK[form]; $("fxNN").textContent = n; $("fxQ").style.width = 100 * r[0] / n + "%"; $("fxG").style.width = 100 * r[1] / n + "%";
    $("fxQN").textContent = r[0] + " of " + n; $("fxGN").textContent = r[1] + " of " + n;
    $("fxT").textContent = r[0] === r[1] ? "It's a tie" : (r[0] > r[1] ? "Qwen" : "Granite") + " wins this test";
    $("fxS").textContent = n === ALL ? "That's the whole exam, so the result is always the same." : "In 2,000 tests like this one, Qwen wins " + p[0] + ", Granite " + p[1] + ", and " + p[2] + " are ties.";
  }
  NAME.forEach(function (n, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = n; b.setAttribute("aria-pressed", i === 0); b.onclick = function () { form = i; [].forEach.call($("fxForm").children, function (y) { y.setAttribute("aria-pressed", y === b); }); draw(); }; $("fxForm").appendChild(b); });
  $("fxN").oninput = draw; $("fxNew").onclick = draw; draw();

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
})();
