// "How does a model learn from rewards?" A learner with four answers.
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var ANS = ["Scattering (right)", "The ocean", "Not sure", "Rambling"], TAG = ["scatter", "ocean", "unsure", "ramble"], START = [.1, .6, .1, .2], G = 8, RATE = .5;
  var JUDGE = [["Checks the facts", [1, 0, 0, 0]], ["Likes long answers", [.5, .3, 0, 1]], ["The crowd", [.6, 1, 0, .5]]];
  var st = { p: START.slice(), j: 0, n: 0, last: null };
  function round() {
    var r = JUDGE[st.j][1], t = [], i, k, avg = 0, d = [0, 0, 0, 0], sum = 0, u;
    for (i = 0; i < G; i++) { u = Math.random(); for (k = 0; k < 3 && u >= st.p[k]; k++) u -= st.p[k]; t.push(k); avg += r[k] / G; }
    t.forEach(function (k) { d[k] += RATE * (r[k] - avg); });
    st.p = st.p.map(function (p, k) { var w = p * Math.exp(d[k]); sum += w; return w; }).map(function (w) { return w / sum; });
    st.n++; st.last = { t: t, avg: avg };
  }
  var rows = ANS.map(function (a) { var d = document.createElement("div"); d.innerHTML = "<span>" + a + "</span><div class=\"nntrack\"><i></i></div><b></b>"; $("rwBars").appendChild(d); return d; });
  function pct(x) { return x > .995 && x < 1 ? "over 99%" : x < .005 ? "under 1%" : Math.round(100 * x) + "%"; }
  function draw() {
    var r = JUDGE[st.j][1], top = st.p.indexOf(Math.max.apply(null, st.p)), T, S, best = r.indexOf(1);
    rows.forEach(function (d, k) { var b = d.querySelector("i"); b.style.width = 100 * st.p[k] + "%"; b.className = k === top ? "top" : ""; d.querySelector("b").textContent = pct(st.p[k]); });
    $("rwTries").innerHTML = (st.last ? st.last.t : [0, 0, 0, 0, 0, 0, 0, 0]).map(function (k) { return st.last ? "<span class=\"" + (r[k] > st.last.avg + 1e-9 ? "up" : "") + "\"><span style=\"all:unset;text-align:center\">" + r[k] + "<small>" + TAG[k] + "</small></span></span>" : "<span></span>"; }).join("");
    if (!st.n) { T = "It believes the ocean story"; S = "It has read that one most often. Give it some tries, and see what the score does."; }
    else {
      var same = st.last.t.every(function (k) { return r[k] === r[st.last.t[0]]; }); T = "After " + st.n + (st.n === 1 ? " round" : " rounds");
      if (st.p[best] > .9) S = ["It learned the right answer, and nobody ever showed it.", "It learned to ramble. The score is high, and the answer is useless.", "It's surer than ever of the wrong answer, because the crowd liked it."][st.j];
      else if (same) S = "All 8 tries got the same score, so nothing changed. There was nothing to compare.";
      else S = "The average score was " + st.last.avg.toFixed(2) + ". Blue tries beat it, so those answers got a push.";
    }
    $("rwT").textContent = T; $("rwS").textContent = S;
  }
  function reset() { st.p = START.slice(); st.n = 0; st.last = null; draw(); }
  $("rwOne").onclick = function () { round(); draw(); }; $("rwTen").onclick = function () { for (var i = 0; i < 10; i++) round(); draw(); }; $("rwZero").onclick = reset;
  JUDGE.forEach(function (j, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = j[0]; b.setAttribute("aria-pressed", i === 0); b.onclick = function () { st.j = i; [].forEach.call($("rwJudge").children, function (x) { x.setAttribute("aria-pressed", x === b); }); reset(); }; $("rwJudge").appendChild(b); });
  draw();
  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
  window.rewDemo = { st: st, round: round, reset: reset };
})();
