// "How does it do several things at once?" A small pipeline and a small guesser, both simulated here.
(function () {
  var $ = function (i) { return document.getElementById(i); };
  /* ---------- the pipeline ---------- */
  var P = [["a = 6 × 7", 3, []], ["b = 2 × 5", 3, []], ["c = a + b", 1, [0, 1]], ["d = 3 × 4", 3, []], ["e = 4 × 4", 3, []], ["f = d + e", 1, [3, 4]], ["g = c + f", 1, [2, 5]]];
  function plan(mode) {
    var w = mode > 1 ? 2 : 1, T = [], n = {};
    P.forEach(function (p, i) {
      var f, d, x, e, k, last = T[i - 1], back = T[i - w];
      if (!mode) { f = last ? last.w + 1 : 1; d = f + 1; x = f + 2; }
      else {
        f = back ? back.d : 1; if (last) f = Math.max(f, last.f); d = f + 1; if (back) d = Math.max(d, mode < 3 ? back.x : back.d + 1);
        x = d + 1; p[2].forEach(function (s) { x = Math.max(x, T[s].e + 1); }); if (last && mode < 3) x = Math.max(x, last.x); while ((n[x] || 0) >= w) x++; n[x] = (n[x] || 0) + 1;
      }
      e = x + p[1] - 1; k = e + 1;
      if (last && mode) { k = Math.max(k, last.w); while (T.filter(function (t) { return t.w === k; }).length >= w) k++; }
      T.push({ f: f, d: d, x: x, e: e, w: k });
    });
    return T;
  }
  var MODES = [["One at a time", "Each instruction waits until the one before is completely done. Most of the chip sits idle."], ["Overlap", "As soon as one instruction moves on, the next takes its place. But a + b must wait for b, and that holds up the rest."], ["Two per tick", "Two can start together. But they still start in order, so 3 × 4 is stuck behind a + b, although it doesn't need it."], ["Any order", "3 × 4 doesn't need a or b, so it goes ahead while a + b waits. The results are still written in order."]];
  var KIND = [["f", "fetch", "color-mix(in oklab, var(--fg) 26%, var(--card))"], ["d", "decode", "color-mix(in oklab, var(--c1) 42%, var(--card))"], ["s", "wait", "color-mix(in oklab, var(--fg) 9%, var(--card))"], ["x", "do it", "var(--accent)"], ["w", "write down", "var(--c1)"]], END = 36;
  var mode = 3, T, tick = END, timer = 0, bars = [], still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  P.forEach(function (p) { var s = document.createElement("span"), d = document.createElement("div"); s.textContent = p[0]; $("ovGrid").appendChild(s); $("ovGrid").appendChild(d); bars.push(d); });
  $("ovKey").innerHTML = KIND.map(function (k) { return "<span><i style=\"background:" + k[2] + "\"></i>" + k[1] + "</span>"; }).join("");
  function at(t, k) { return k < t.f || k > t.w ? "" : k === t.f ? "f" : k === t.w ? "w" : k === t.d ? "d" : k >= t.x && k <= t.e ? "x" : "s"; }
  function draw() {
    var end = T[6].w, doing = 0, busy = 0;
    bars.forEach(function (b, i) { var h = ""; for (var k = 1; k <= Math.min(tick, end); k++) { var c = at(T[i], k); if (c) h += "<i style=\"left:" + (k - 1) / END * 100 + "%;width:" + 100 / END + "%;background:" + KIND.filter(function (q) { return q[0] === c; })[0][2] + "\"></i>"; } b.innerHTML = h; });
    T.forEach(function (t) { var c = at(t, tick); if (c) busy++; if (c === "x") doing++; });
    tick = Math.min(tick, end); $("ovTick").max = end; $("ovTick").value = tick; $("ovTickN").textContent = tick + " of " + end;
    $("ovT").textContent = tick >= end ? "Done after " + end + " ticks: g = 80" : "Tick " + tick + ": " + busy + (busy === 1 ? " instruction" : " instructions") + " in the chip, " + doing + " being done"; $("ovS").textContent = MODES[mode][1];
  }
  function halt() { clearInterval(timer); timer = 0; $("ovRun").textContent = "Play it"; }
  $("ovRun").onclick = function () { if (timer) return halt(); if (still) { tick = END; return draw(); } this.textContent = "Pause"; if (tick >= T[6].w) tick = 0; timer = setInterval(function () { tick++; draw(); if (tick >= T[6].w) halt(); }, 260); };
  $("ovTick").oninput = function () { halt(); tick = +this.value; draw(); };
  function pills(id, list, on, fn) { list.forEach(function (x, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = x[0]; b.setAttribute("aria-pressed", i === on); b.onclick = function () { [].forEach.call($(id).children, function (y) { y.setAttribute("aria-pressed", y === b); }); fn(i); }; $(id).appendChild(b); }); }
  pills("ovPick", MODES, 0, function (i) { halt(); mode = i; T = plan(i); tick = END; draw(); }); mode = 0; T = plan(0); draw();

  /* ---------- the guesser ---------- */
  var N = 4200, SHOW = 63, seed = 7, pat = 2, mem = 3;
  function rnd() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }
  var PAT = [["Always yes", function () { return true; }], ["Yes, no, yes, no", function (i) { return i % 2 === 0; }], ["Round 7 times", function (i) { return i % 7 !== 6; }], ["Coin toss", function () { return rnd() < .5; }]];
  var seqs = PAT.map(function (p) { var a = []; for (var i = 0; i < N; i++) a.push(p[1](i)); return a; });
  function guess(seq, k) { var t = {}, h = "", hit = [], c = 0; seq.forEach(function (a, i) { var v = h in t ? t[h] : 1, ok = v > 1 === a; hit.push(ok); if (i >= N / 2 && ok) c++; t[h] = a ? Math.min(3, v + 1) : Math.max(0, v - 1); h = k ? (h + (a ? "1" : "0")).slice(-k) : ""; }); return { hit: hit, pc: Math.round(200 * c / N) }; }
  function told() {
    var r = guess(seqs[pat], mem), s = seqs[pat], h = ""; for (var i = N - SHOW; i < N; i++) h += "<i class=\"" + (r.hit[i] ? "" : "miss") + "\">" + (s[i] ? "Y" : "N") + "</i>"; $("ovDots").innerHTML = h; $("ovMem").value = mem; $("ovMemN").textContent = "last " + mem;
    $("ovG").innerHTML = "<b>" + r.pc + "% right.</b> " + (pat === 0 ? "Easy. It doesn't need to remember anything." : pat === 1 ? (mem ? "One answer is enough to know the next." : "Without a memory, it's always one step behind.") : pat === 2 ? (mem > 5 ? "After six times “yes”, it knows that “no” comes next." : "It can't count to six, so it doesn't see the end coming.") : "There's nothing to learn here, so it's right about half the time.");
  }
  pills("ovPat", PAT, 2, function (i) { pat = i; told(); }); $("ovMem").oninput = function () { mem = +this.value; told(); }; told();

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
  window.overlapDemo = { plan: plan, P: P, guess: guess, seqs: seqs };
})();
