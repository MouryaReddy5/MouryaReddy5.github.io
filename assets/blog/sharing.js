// "How do many cores share one memory?" Two pretend cores, and timings from a real chip.
(function () {
  var $ = function (i) { return document.getElementById(i); }, WHO = ["A", "B"], JOB = [3, 4], safe = false, s;
  function fresh() { return { total: 0, step: [0, 0], hand: [null, null], log: [], said: "" }; }
  function left(i) { return JOB[i] * 3 - s.step[i]; }
  function move(i) {
    if (!left(i)) return; var k = s.step[i] % 3, n = WHO[i];
    if (safe) { s.total += 6; s.hand[i] = s.total; s.step[i] += 3; s.log.push([i, "+6"]); s.said = "Core " + n + " read, added and wrote in one go. Nobody could get in between."; return; }
    if (k === 0) { s.hand[i] = s.total; s.said = "Core " + n + " reads " + s.total + ". The total itself hasn't changed yet."; }
    else if (k === 1) { s.hand[i] += 6; s.said = "Core " + n + " adds 6 in its own hand. Nobody else can see that."; }
    else { var old = s.total; s.total = s.hand[i]; s.said = "Core " + n + " writes " + s.total + (s.total === old + 6 ? ". That's 6 more than before." : s.total > old ? "." : s.total === old ? ", but the total was already " + old + ". A six is lost." : " over " + old + ". Work is lost."); }
    s.step[i]++; s.log.push([i, ["R", "+", "W"][k]]);
  }
  function draw() {
    var done = !left(0) && !left(1), cells = "";
    WHO.forEach(function (n, i) { var e = $("cs" + n), more = Math.ceil(left(i) / 3), k = s.step[i] % 3; e.children[1].textContent = left(i) ? more + (more === 1 ? " six" : " sixes") + " to go" : "finished"; e.children[2].textContent = s.hand[i] === null ? "hand: empty" : "hand: " + s.hand[i]; var b = $("csGo" + n); b.disabled = !left(i); b.textContent = "Core " + n + (safe ? " adds 6" : [" reads", " adds 6", " writes"][k]); });
    $("csTotal").textContent = s.total; for (var i = 0; i < 21; i++) { var l = s.log[i]; cells += l ? "<i class=\"cs-" + (l[0] ? "b" : "a") + "\">" + l[1] + "</i>" : "<i></i>"; } $("csLog").innerHTML = cells;
    $("csT").textContent = done ? (s.total === 42 ? "Done: 42, and that's right" : "Done: " + s.total + ", but it should be 42") : s.log.length ? s.log.length + (s.log.length === 1 ? " move so far" : " moves so far") : "Seven sixes to add"; $("csS").textContent = done ? (s.total === 42 ? (safe ? "With unbreakable steps, every order works." : "Nobody was interrupted. Only 35 of the 293,930 orders manage that.") : (42 - s.total) / 6 + ((42 - s.total) / 6 === 1 ? " six was" : " sixes were") + " written over. Nothing crashed, and nothing warned you.") : s.said || "Core A will add three of them, and core B four."; $("csRand").disabled = done;
  }
  function finish() { while (left(0) || left(1)) { var n = left(0) + left(1); move(Math.random() * n < left(0) ? 0 : 1); } }
  $("csGoA").onclick = function () { move(0); draw(); }; $("csGoB").onclick = function () { move(1); draw(); }; $("csZero").onclick = function () { s = fresh(); draw(); }; $("csRand").onclick = function () { finish(); draw(); };
  function pills(id, list, on, fn) { list.forEach(function (x, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = x; b.setAttribute("aria-pressed", i === on); b.onclick = function () { [].forEach.call($(id).children, function (y) { y.setAttribute("aria-pressed", y === b); }); fn(i); }; $(id).appendChild(b); }); }
  pills("csRule", ["No rules", "Unbreakable steps"], 0, function (i) { safe = !!i; s = fresh(); draw(); }); s = fresh(); draw();

  /* measured on an Apple M5, in millions of additions a second, with 1 to 4 cores */
  var DATA = [[654, 219, 144, 103], [654, 221, 150, 102], [656, 1280, 1817, 2413]], MAX = 2413, SAY = ["<b>More cores make it slower.</b> With 4, it does 103 million a second. One core alone did 654. The strip is always travelling.", "<b>Just as slow, and nothing is shared.</b> The four counters sit in one strip, so writing one throws away everyone's copy of all of them.", "<b>Now 4 cores do almost 4 times the work.</b> Each strip stays with its own core, and nobody has to ask anybody."];
  function strips(k) { var h = ""; for (var a = 0; a < 4; a++) { h += "<div>"; for (var b = 0; b < 4; b++) { var t = k === 0 ? (a + b === 0 ? "all" : "") : k === 1 ? (a === 0 ? "ABCD"[b] : "") : (b === 0 ? "ABCD"[a] : ""); h += "<i class=\"" + (t ? (k === 2 ? "cs-own" : "cs-hot") : "") + "\">" + t + "</i>"; } h += "</div>"; } return h; }
  DATA[0].forEach(function (_, i) { var d = document.createElement("div"); d.innerHTML = "<span>" + (i + 1) + (i ? " cores" : " core") + "</span><div class=\"nntrack\"><i></i></div><b></b>"; $("csBars").appendChild(d); });
  function lay(k) { $("csMem").innerHTML = strips(k); DATA[k].forEach(function (v, i) { var d = $("csBars").children[i], b = d.querySelector("i"); b.style.width = v / MAX * 100 + "%"; b.className = i && v < DATA[k][0] ? "over" : ""; d.querySelector("b").textContent = v.toLocaleString("en-US") + " M"; }); $("csD").innerHTML = SAY[k]; }
  pills("csLay", ["One counter", "Own, but neighbours", "Own, far apart"], 0, lay); lay(0);

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
  window.shareDemo = { play: function (o) { s = fresh(); for (var i = 0; i < o.length; i++) move(o[i] === "A" ? 0 : 1); draw(); return s.total; }, random: function () { s = fresh(); finish(); return s.total; } };
})();
