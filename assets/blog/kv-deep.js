// Added for the deeper version of "Why do long chats fill up a GPU?": reading with notes, one head by hand, and a memory sum.
(function () {
  var $ = function (i) { return document.getElementById(i); }, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function group(el, names, cb, at) { names.forEach(function (t, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.setAttribute("aria-pressed", i === at); b.onclick = function () { [].forEach.call(el.children, function (x) { x.setAttribute("aria-pressed", x === b); }); cb(i); }; el.appendChild(b); }); }

  /* ---------- 1. reading, with and without notes ---------- */
  var ASK = "Why is the sky blue? The sky is blue because of the", NEW = [" scattering", " of", " light", " by", " the", " atmosphere", ".", " The", " atmosphere", " is"], Q = 13, keep = 0, at = 1, timer = null;
  for (var h = "", r = 1; r <= 10; r++) { for (var c = 1; c <= 22; c++) h += '<i data-r="' + r + '" data-c="' + c + '"></i>'; } $("tri").innerHTML = h;
  function read() {
    [].forEach.call($("tri").children, function (e) { var r = +e.dataset.r, c = +e.dataset.c, n = Q + r - 1; e.className = r > at || c > n ? "" : !keep || r === 1 || c === n ? "rd" : "nt"; });
    var n = Q + at - 1; $("rText").innerHTML = ASK + NEW.slice(0, at - 1).join("") + "<b>" + NEW[at - 1] + "</b>";
    $("r0").textContent = keep && at > 1 ? 1 : n; $("r1").textContent = keep ? n : (n * (n + 1) - Q * (Q - 1)) / 2; $("r2").textContent = keep ? n : 0;
    $("rAt").value = at; $("rPlay").textContent = timer ? "Pause" : at === 10 ? "Play again" : "Play";
  }
  function stop() { clearInterval(timer); timer = null; }
  group($("rMode"), ["Read everything again", "Keep notes"], function (i) { keep = i; read(); }, 0);
  $("rAt").oninput = function () { stop(); at = +this.value; read(); };
  $("rPlay").onclick = function () { if (timer) { stop(); read(); return; } if (at === 10) at = 1; timer = setInterval(function () { at++; if (at >= 10) { at = 10; stop(); } read(); }, still ? 1200 : 600); read(); };
  read();

  /* ---------- 2. one head by hand ---------- */
  var W = [["The", [1, 0], [0, 1], [1, 0]], ["river", [1, 1], [2, 0], [0, 4]], ["was", [1, 0], [0, 0], [1, 1]], ["wide", [2, 0], [1, 1], [2, 0]]];
  var SAY = ["The first word can only look at itself.", "<b>river</b> matches its own key best.", "<b>was</b> looks back and mostly finds <b>river</b>. It didn\u2019t have to make that key again.", "<b>wide</b> finds <b>river</b>, from a note made two steps ago."];
  function hand(n) {
    var q = W[n][1], s = W.slice(0, n + 1).map(function (w) { return q[0] * w[2][0] + q[1] * w[2][1]; }), e = s.map(Math.exp), t = e.reduce(function (a, b) { return a + b; }, 0), v = [0, 1].map(function (d) { return e.reduce(function (a, x, i) { return a + x / t * W[i][3][d]; }, 0); });
    $("hQ").innerHTML = "<b>" + W[n][0] + "</b> makes its query: <b>(" + q.join(", ") + ")</b>";
    $("hTab").innerHTML = "<tr><th>Word</th><th>Key</th><th>Value</th><th>Query &middot; key</th><th>Share</th></tr>" + W.map(function (w, i) { return i > n ? '<tr class="nil"><td>&nbsp;</td><td></td><td></td><td></td><td></td></tr>' : '<tr class="' + (i === n ? "now" : "") + '"><td>' + w[0] + "</td><td>(" + w[2].join(", ") + ")</td><td>(" + w[3].join(", ") + ")</td><td>" + s[i] + "</td><td>" + (100 * e[i] / t).toFixed(0) + "%</td></tr>"; }).join("");
    $("hSay").innerHTML = SAY[n] + " Values mixed by share: <b>(" + v.map(function (x) { return x.toFixed(2); }).join(", ") + ")</b>.";
    $("h0").textContent = n + 1; $("h1").textContent = (n + 1) * (n + 2) / 2;
  }
  group($("hStep"), W.map(function (w) { return w[0]; }), hand, 3); hand(3);

  /* ---------- 3. how many chats fit? ---------- */
  var M = [["Qwen3-8B", 16.4, 147456], ["Qwen3-32B", 65.5, 262144]], G = [24, 48, 80], mi = 1, gi = 2;
  function fit() {
    var len = 1024 << +$("cL").value, one = len * M[mi][2] / 1e9, left = G[gi] - M[mi][1], n = left > 0 ? Math.floor(left / one) : 0, g = G[gi], h = "";
    $("cLv").textContent = len.toLocaleString("en-US") + " tokens";
    h = '<i class="mo" style="width:' + Math.min(100, 100 * M[mi][1] / g) + '%"></i>'; if (n > 60) h += '<i class="ch" style="width:' + 100 * n * one / g + '%"></i>'; else for (var i = 0; i < n; i++) h += '<i class="ch" style="width:' + 100 * one / g + '%"></i>';
    $("cBar").innerHTML = h;
    $("cSay").innerHTML = left <= 0 ? "The model needs about <b>" + M[mi][1].toFixed(1) + " GB</b>. It doesn\u2019t fit on this GPU at all." : "The model takes about " + M[mi][1].toFixed(1) + " GB, which leaves " + left.toFixed(1) + " GB. One chat needs " + (one < 1 ? one.toFixed(2) : one.toFixed(1)) + " GB of notes, so <b>" + n + (n === 1 ? " chat fits" : " chats fit") + "</b>.";
  }
  group($("cM"), M.map(function (m) { return m[0]; }), function (i) { mi = i; fit(); }, 1); group($("cG"), G.map(function (g) { return g + " GB GPU"; }), function (i) { gi = i; fit(); }, 2); $("cL").oninput = fit; fit();

  $("copy").onclick = function () { var b = this; navigator.clipboard.writeText($("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); };
})();
