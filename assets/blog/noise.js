// "How does a video come out of noise?" The generator itself is in noise-core.js.
(function () {
  var $ = function (i) { return document.getElementById(i); }, W = SunWorld, S = W.S, N = 50;
  var st = { seed: 7, how: 0, ask: 0, k: 0, on: 0, f: 0 }, path = [], ASK = ["any", "rise", "set"], slow = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function group(el, names, cb) { names.forEach(function (t, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.setAttribute("aria-pressed", i === 0); b.onclick = function () { [].forEach.call(el.children, function (x) { x.setAttribute("aria-pressed", x === b); }); cb(i); }; el.appendChild(b); }); }
  function paint(c, x, j, left) { // -1 is sky, 1 is sun
    var im = c.createImageData(S, S), p, v; for (p = 0; p < W.PX; p++) { v = Math.max(0, Math.min(1, (x[j * W.PX + p] + 1) / 2)); im.data[p * 4] = 92 + 163 * v; im.data[p * 4 + 1] = 150 + 62 * v; im.data[p * 4 + 2] = 214 - 134 * v; im.data[p * 4 + 3] = 255; } c.putImageData(im, left, 0);
  }
  function film(el, x) { var c = el.getContext("2d"); for (var j = 0; j < W.F; j++) paint(c, x, j, j * 18); }
  function play() { paint($("nzPlay").getContext("2d"), path[st.k].x, st.f, 0); }
  function draw() {
    var s = path[st.k], t = s.t, a = st.how === 1, T, D; film($("nzNow"), s.x); film($("nzGuess"), s.g); play();
    $("nzStep").value = st.k; $("nzName").textContent = st.k + " of " + N; $("nzStep").setAttribute("aria-valuetext", "step " + st.k + " of " + N + ", noise " + t.toFixed(2));
    if (st.k === 0) { T = "Only static"; D = a ? "The best guess is a blur of every place the sun could be. Each frame guesses for itself." : "The best guess is a blur of every clip it could become."; }
    else if (st.k < 15) { T = "Noise " + t.toFixed(2); D = a ? "Each frame is choosing a place for its sun, without asking the others." : "The frames still look like static, but the guess is settling on one clip."; }
    else if (st.k < N) { T = "Noise " + t.toFixed(2); D = a ? "Each frame has made up its mind. Look at where the suns are." : "The clip is chosen. From here on, it only gets cleaner."; }
    else { T = a ? "Eight good pictures, no video" : "Done: a clip that makes sense"; D = a ? "Every frame is a perfect sun in the sky. But it jumps around, because no frame knew about the others." : "The sun moves the same distance in every frame. Nobody drew it. It came out of this static."; }
    $("nzT").textContent = T; $("nzS").textContent = D;
  }
  function make() { path = W.make(st.seed, N, { alone: st.how === 1, ask: ASK[st.ask] }); draw(); }
  function stop() { st.on = 0; $("nzRun").textContent = "Clean it up"; }
  function tick(id) { if (st.on !== id) return; if (st.k >= N) return stop(); st.k++; draw(); setTimeout(function () { tick(id); }, 70); }
  $("nzRun").onclick = function () { if (st.on) return stop(); if (st.k >= N) st.k = 0; if (slow) { st.k = N; return draw(); } st.on = Date.now(); this.textContent = "Pause"; tick(st.on); };
  $("nzStep").oninput = function () { stop(); st.k = +this.value; draw(); };
  $("nzNew").onclick = function () { stop(); st.seed = 1 + Math.floor(Math.random() * 1e6); st.k = 0; make(); };
  group($("nzHow"), ["together", "each frame alone"], function (i) { stop(); st.how = i; [].forEach.call($("nzAsk").children, function (b) { b.disabled = i === 1; }); make(); });
  group($("nzAsk"), ["any clip", "a sunrise", "a sunset"], function (i) { stop(); st.ask = i; make(); });
  make();
  if (!slow) setInterval(function () { st.f = (st.f + 1) % W.F; if (!document.hidden) play(); }, 170);
  else st.f = 0;

  /* ---------- fewer steps: counts from 1,000 starts ---------- */
  var FW = [[1, "One step gives the average of everything. <b>0 of 1,000</b> were clean clips."], [2, "Better, but often two clips at once. <b>609 of 1,000</b> were clean."], [3, "Nearly always clean: <b>998 of 1,000</b>."], [4, "<b>1,000 of 1,000</b> were clean."], [50, "<b>1,000 of 1,000</b> were clean, and it reaches more of the possible clips."]];
  group($("fwPick"), ["1 step", "2 steps", "3 steps", "4 steps", "50 steps"], few);
  function few(i) { film($("fwCan"), W.make(16, FW[i][0]).pop().x); $("fwS").innerHTML = FW[i][1]; }
  few(0);

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
  window.noiseDemo = { st: st, path: function () { return path; } };
})();
