// "How do you test a system that's allowed to crash?" The tester itself is in crash-core.js.
(function () {
  var $ = function (i) { return document.getElementById(i); }, MS = 3000, CAP = 6000;
  function group(el, names, cb, at) { names.forEach(function (t, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.setAttribute("aria-pressed", i === (at || 0)); b.onclick = function () { [].forEach.call(el.children, function (x) { x.setAttribute("aria-pressed", x === b); }); cb(i); }; el.appendChild(b); }); }
  function row(name, cells, end, cls) { return '<div class="dl-row ' + (cls || "") + '"><span>' + name + "</span><div>" + cells + "</div><b>" + (end || "") + "</b></div>"; }

  /* ---------- 1. the tester ---------- */
  var BUG = ["forget", "majority", "stale", "oldterm", ""], DICE = ["mixed", "blind"], ON = matchMedia("(prefers-reduced-motion: reduce)").matches ? 4 : 1;
  var T = { bug: 0, dice: 0, n: 0, base: 1 + Math.floor(1e6 * Math.random()), on: false, fail: null, S: null };
  var cv = $("cGrid"), CELL = 11, GAP = 3, cols = 0, rows = 9;
  function say(t, s) { $("cT").innerHTML = t; $("cS").innerHTML = s; }
  function paint() {
    var w = cv.parentNode.clientWidth - 2 * parseFloat(getComputedStyle(cv.parentNode).paddingLeft), k = devicePixelRatio || 1, h = rows * (CELL + GAP) - GAP, g = cv.getContext("2d"), css = getComputedStyle(document.documentElement);
    cols = Math.floor((w + GAP) / (CELL + GAP)); cv.style.height = h + "px"; cv.width = w * k; cv.height = h * k; g.scale(k, k);
    var page = cols * rows, from = T.n ? Math.floor((T.n - 1) / page) * page : 0;
    for (var i = 0; i < page; i++) { var id = from + i, x = i % cols * (CELL + GAP), y = Math.floor(i / cols) * (CELL + GAP), hit = T.fail && id === T.n - 1;
      g.fillStyle = css.getPropertyValue(hit ? "--accent" : id < T.n ? "--c1" : "--line"); g.globalAlpha = hit ? 1 : id < T.n ? 0.6 : 0.6; g.fillRect(x, y, CELL, CELL); if (hit) { g.lineWidth = 2; g.strokeStyle = css.getPropertyValue("--fg"); g.strokeRect(x + 1, y + 1, CELL - 2, CELL - 2); } }
  }
  function words(e) {
    if (e[1] === "write") return "write"; if (e[1] === "heal") return "mend the network"; if (e[1] !== "cut") return e[1] + " " + (e[2] + 1);
    var a = [], b = []; for (var i = 0; i < 5; i++) (e[2] >> i & 1 ? a : b).push(i + 1); return "cut " + (a.length < b.length ? a : b).join(", ") + " off";
  }
  function chips(l) { $("cList").innerHTML = l && l.length ? l.map(function (e) { return '<i class="' + e[1] + '"><small>' + e[0] + " ms</small>" + words(e) + "</i>"; }).join("") : '<span class="none">' + (l ? "No crashes, cuts or writes were needed." : "When a run fails, its events appear here.") + "</span>"; }
  function buttons() { var f = T.fail && !T.on; $("cGo").textContent = T.on === 1 ? "Stop" : "Run tests"; $("cGo").disabled = T.on === 2; $("cShrink").disabled = !f || T.fail.all < 2 || T.S && T.S.done; $("cAgain").disabled = $("cOther").disabled = !f; }
  function reset() { T.n = 0; T.on = false; T.fail = T.S = null; T.base = 1 + Math.floor(1e6 * Math.random()); chips(); paint(); buttons();
    say("Ready", ["A server that crashes and comes back has forgotten who it voted for.", "A server becomes leader with only 2 votes of 5.", "Servers vote for anyone who asks, even if that server is missing writes.", "A leader calls an old term's write safe as soon as it counts three copies.", "These servers follow every rule. Nothing should break."][T.bug]); }
  function num(n) { return n.toLocaleString("en-US"); }
  function test() {
    if (T.on !== 1) return; var t = performance.now(), k = 0;
    while (performance.now() - t < 12 && (T.n > 40 || k < ON)) {
      var seed = T.base + T.n, r = CrashTest.run(seed, BUG[T.bug], CrashTest[DICE[T.dice]], MS); T.n++; k++;
      if (r.bad) { T.fail = { seed: seed, why: r.bad, t: r.t, list: r.did, all: r.did.length }; T.on = false; chips(r.did); say("Run " + num(T.n) + " broke a promise", "After " + num(r.t) + " ms: <b>" + r.bad + "</b>. " + (r.did.length ? "It took " + r.did.length + (r.did.length === 1 ? " event" : " events") + " to get there." + (r.did.length > 1 ? " Which ones mattered?" : "") : "It didn't even need a crash. The first vote was enough.")); break; }
      if (T.n >= CAP) { T.on = false; say(num(CAP) + " runs, and nothing broke", BUG[T.bug] ? "But the bug is still in there. These dice rarely roll what it needs. Run them again, or change how the crashes are chosen." : "That's what we want to see. It still isn't proof, only " + num(CAP) + " orders out of very many."); break; }
    }
    if (T.on) say("Run " + num(T.n), "Nothing broken yet."); paint(); buttons(); if (T.on) requestAnimationFrame(test);
  }
  function less() {
    if (T.on !== 2) return; var t = performance.now(), a = T.S.list.length; while (!T.S.done && performance.now() - t < 12 && T.S.list.length === a) T.S.next();
    if (T.S.list.length !== a) chips(T.S.list); T.fail.list = T.S.list;
    if (T.S.done) { T.on = false; say(T.fail.all + " events became " + T.S.list.length, "It still breaks the same promise. " + (T.S.list.length > 1 ? "Take away any one of these, and it doesn't. " : "") + "That took " + num(T.S.tries) + " more runs."); buttons(); }
    else { say("Shrinking: " + T.S.list.length + " of " + T.fail.all + " events left", "Try " + num(T.S.tries) + ". Leave some out, run it again, and see if it still fails."); setTimeout(less, T.S.list.length !== a ? 90 : 0); }
  }
  $("cGo").onclick = function () { if (T.on === 1) { T.on = false; say("Stopped after " + num(T.n) + " runs", "Nothing broken so far."); buttons(); return; } if (T.fail || T.n >= CAP || !T.n) reset(); T.on = 1; buttons(); requestAnimationFrame(test); };
  $("cShrink").onclick = function () { var f = T.fail; T.S = CrashTest.shrinker(f.seed, BUG[T.bug], f.list, f.why, MS); T.on = 2; buttons(); less(); };
  $("cAgain").onclick = function () { var f = T.fail, n = 0, r; for (var i = 0; i < 20; i++) { r = CrashTest.run(f.seed, BUG[T.bug], f.list, MS); n += !!r.bad; } say("Failed " + n + " times out of 20", "Same seed and same events, so it's the same run: <b>" + r.bad + "</b>, after " + num(r.t) + " ms, every time."); };
  $("cOther").onclick = function () { var f = T.fail, n = 0; for (var i = 1; i <= 100; i++) n += !!CrashTest.run(f.seed + 7e6 + i, BUG[T.bug], f.list, MS).bad; say("Failed " + n + (n === 1 ? " time" : " times") + " out of 100", "The events are the same, but each message now takes a few milliseconds more or less. " + (n < 20 ? "The bug has almost disappeared." : n < 70 ? "The bug comes and goes." : "This bug doesn't need special timing.")); };
  group($("cBug"), ["forgets its vote", "wins with 2 votes", "votes for anyone", "counts old copies", "no bug"], function (i) { T.bug = i; reset(); }); group($("cDice"), ["a new mix each run", "steady dice"], function (i) { T.dice = i; reset(); }); reset();
  var wide = innerWidth; addEventListener("resize", function () { if (innerWidth !== wide) { wide = innerWidth; paint(); } }); new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", paint);
  window.crashDemo = T; // used by my checks

  /* ---------- 2. crash after every step ---------- */
  var note = 0;
  function pay() {
    var S = note ? ["Write the note: Ann 40, Bob 30", "Ann: 50 becomes 40", "Bob: 20 becomes 30", "Throw the note away"] : ["Ann: 50 becomes 40", "Bob: 20 becomes 30"], in_ = $("pAt"); in_.max = S.length; var k = Math.min(+in_.value, S.length), a = note, ann = k > a ? 40 : 50, bob = k > a + 1 ? 30 : 20, has = note && k > 0 && k < 4, A = has ? 40 : ann, B = has ? 30 : bob, ok = A + B === 70;
    $("pay").innerHTML = "<ol>" + [0, 1, 2, 3].map(function (i) { return S[i] ? '<li class="' + (i < k ? "did" : "") + '">' + S[i] + "</li>" : '<li class="blank"></li>'; }).join("") + '</ol><div class="pd"><span>on disk at the crash</span><b>Ann ' + ann + ", Bob " + bob + (has ? ", and the note" : "") + '</b></div><div class="pd ' + (ok ? "" : "bad") + '"><span>after the restart</span><b>Ann ' + A + ", Bob " + B + " = " + (A + B) + "</b></div>";
    $("pV").textContent = k === 0 ? "nothing" : "step " + k; $("pSay").innerHTML = ok ? k === 0 ? "Nothing had happened yet. The 70 is all there." : has ? "The note says how it should end, so the restart simply finishes the job. <b>The 70 is all there.</b>" : "Everything was done. The 70 is all there." : "Ann has paid, and Bob never got it. <b>10 has vanished.</b>";
  }
  group($("pPick"), ["without a note", "with a note first"], function (i) { note = i; pay(); }); $("pAt").oninput = pay; pay();

  /* ---------- 3. same crashes, other timing ---------- */
  $("seed").innerHTML = [["Votes for a server that's behind", 71], ["Wins with 2 votes of 5", 57], ["Forgets its vote in a crash", 3], ["Counts copies of an old term's entry", 3]].map(function (r) { return '<div class="sd"><span>' + r[0] + '</span><div><i style="width:' + r[1] + '%"></i></div><b>' + r[1] + "%</b></div>"; }).join("");

  /* ---------- 4. what the users saw ---------- */
  var H = [["an old answer", [["write A", 0, 5], ["write B", 3, 9], ["read A", 6, 8]], "<b>Possible.</b> Writing B hadn't finished yet, so it may count as later: write A, read A, write B."], ["a very old answer", [["write A", 0, 2], ["write B", 3, 5], ["read A", 6, 8]], "<b>Impossible.</b> Writing B had finished before the read began. The read should have seen B, so a write was lost or ignored."], ["back in time", [["write A", 0, 2], ["write B", 3, 9], ["read B", 4, 5], ["read A", 6, 8]], "<b>Impossible.</b> Each read alone would be fine. But one user saw B, and a later one saw A again. No order explains both."]];
  function hist(k) { var L = H[k][1]; $("hist").innerHTML = [0, 1, 2, 3].map(function (i) { var o = L[i]; return '<div class="ho">' + (o ? '<i class="' + (o[0][0] === "w" ? "w" : "r") + '" style="left:' + 100 * o[1] / 9 + "%;width:" + 100 * (o[2] - o[1]) / 9 + '%">' + o[0] + "</i>" : "") + "</div>"; }).join("") + '<div class="ha"><span>earlier</span><span>later</span></div>'; $("oSay").innerHTML = H[k][2]; }
  group($("oPick"), H.map(function (h) { return h[0]; }), hist); hist(0);

  /* ---------- 5. the shortest way to break it, as found by the search ---------- */
  var A = ["A", 1], B = ["B", 2], P = [["Three empty logs", "Nobody leads yet. The search starts here.", [[], [], []], [0, 0, 0], 0], ["1 wins term 1", "Server 2 votes for it. That's two of three, a majority.", [[], [], []], [1, 0, 0], 0], ["1 writes A", "Only server 1 has it. Then nobody hears from server 1 for a while.", [[A], [], []], [1, 0, 0], 0], ["2 wins term 2", "Server 3 votes for it. Neither of them has heard of A.", [[A], [], []], [1, 2, 0], 0], ["1 wins term 3", "It's back, and server 3 votes for it. Server 2 hasn't noticed, and still thinks it leads.", [[A], [], []], [3, 2, 0], 0], ["1 copies its log to 3", "Now A is on two of three servers. Without the last rule, server 1 calls it <b>safe</b>.", [[A], [], [A]], [3, 2, 0], 1], ["2 writes B", "It still believes it leads term 2, so it adds B to its own log.", [[A], [B], [A]], [3, 2, 0], 1], ["2 wins term 4", "Server 1 must vote for it, because term 2 beats term 1 at the end of the log. <b>The new leader doesn't have A.</b> A safe write is lost.", [[A], [B], [A]], [0, 4, 0], 1]], g = 0;
  function path() { var p = P[g]; $("path").innerHTML = p[2].map(function (l, i) { return row("Server " + (i + 1), l.map(function (e) { return '<i class="' + (e === A && p[4] ? "safe" : g === 7 && e === B ? "bad" : "") + '">' + e[0] + "<sub>" + e[1] + "</sub></i>"; }).join("") || '<i class="hole"></i>', p[3][i] ? "leads term " + p[3][i] : "", p[3][i] ? "boss" : ""); }).join(""); $("gT").textContent = (g ? g + ". " : "") + p[0]; $("gS").innerHTML = p[1]; $("gNext").disabled = g === 7; $("gBack").disabled = g === 0; }
  $("gNext").onclick = function () { g++; path(); }; $("gBack").onclick = function () { g--; path(); }; path();

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
})();
