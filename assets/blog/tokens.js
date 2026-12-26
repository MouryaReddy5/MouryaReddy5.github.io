// "How does text become numbers?" The tokenizer runs live; the model's numbers are recorded.
(function () {
  var $ = function (i) { return document.getElementById(i); }, D = TOKENS, M = D.merges.split("\n").map(function (l) { return l.split("\t"); });
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }, show = function (s) { return esc(s).replace(/ /g, '<u>\u00b7</u>'); };
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches, MAX = M.length;

  /* ---------- 1. join pieces ---------- */
  var k = 200, timer = null, text = "Why is the sky blue?", TRY = ["Why is the sky blue?", "strawberry", "The server crashed twice", "unbelievable"], REAL = [6, 3, 4, 3];
  /* The slider is stretched so the early joins, which change the most, get more room. */
  var toK = function (v) { return Math.round(MAX * Math.pow(v / 100, 2.2)); }, toV = function (k) { return 100 * Math.pow(k / MAX, 1 / 2.2); };
  function draw() {
    var p = bpe(text, k), last = k ? M[k - 1] : null, made = last ? last[0] + last[1] : null;
    $("pieces").innerHTML = p.map(function (x) { return '<span class="' + (x === made ? "new" : "") + '">' + show(x) + "</span>"; }).join("") || '<em>Type something above.</em>';
    $("nP").textContent = p.length; $("nJ").textContent = k.toLocaleString("en-US"); $("nV").textContent = (D.letters + k).toLocaleString("en-US");
    $("joins").innerHTML = M.slice(Math.max(0, k - 3), k).reverse().map(function (m, i) { return "<li><span>join " + (k - i) + "</span><b>" + show(m[0]) + "</b> + <b>" + show(m[1]) + "</b> &rarr; <b>" + show(m[0] + m[1]) + "</b><em>seen " + (+m[2]).toLocaleString("en-US") + " times</em></li>"; }).join("") || "<li><span>no joins yet</span>every piece is one letter</li>";
    var i = TRY.indexOf(text); $("realSay").innerHTML = i < 0 ? "The dot marks a space. Pieces only grow where this blog\u2019s own words taught them to." : "The real model has learned 151,387 joins, and cuts this into <b>" + REAL[i] + "</b> pieces. The dot marks a space.";
    [].forEach.call($("tTry").children, function (b, j) { b.setAttribute("aria-pressed", j === i); }); $("jAt").value = toV(k); $("jPlay").textContent = timer ? "Pause" : k >= MAX ? "Play again" : "Play";
  }
  function halt() { clearInterval(timer); timer = null; }
  $("jPlay").onclick = function () {
    if (timer) { halt(); draw(); return; } if (still) { k = MAX; draw(); return; } if (k >= MAX) k = 0;
    timer = setInterval(function () { k = Math.min(MAX, k + Math.max(1, Math.round(k / 14))); if (k >= MAX) halt(); draw(); }, 220); draw();
  };
  $("jAt").oninput = function () { halt(); k = toK(+this.value); draw(); };
  $("own").oninput = function () { text = this.value; draw(); };
  TRY.forEach(function (t) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.onclick = function () { text = $("own").value = t; draw(); }; $("tTry").appendChild(b); });
  $("own").value = text; draw();

  /* ---------- 2. look up a row ---------- */
  var ROW = D.rows.map(function (r) { return Int8Array.from(atob(r), function (c) { return c.charCodeAt(0); }); }), sel = 3;
  D.tokens.forEach(function (t, i) { var b = document.createElement("button"); b.type = "button"; b.innerHTML = "<b>" + show(t) + "</b><small>" + D.ids[i].toLocaleString("en-US") + "</small>"; b.onclick = function () { sel = i; look(); }; $("ids").appendChild(b); });
  function look() {
    var g = '<svg viewBox="0 0 560 160" role="img" aria-label="The 896 numbers for one token, drawn as small squares">';
    ROW[sel].forEach(function (v, i) { g += '<rect x="' + (i % 56) * 10 + '" y="' + Math.floor(i / 56) * 10 + '" width="9" height="9" rx="1.5" style="fill:var(' + (v < 0 ? "--accent" : "--c1") + ");opacity:" + Math.min(1, 0.06 + Math.abs(v) / 75).toFixed(2) + '"/>'; });
    $("strip").innerHTML = g + "</svg>";
    $("near").innerHTML = D.near[sel].map(function (n) { return "<span><b>" + show(n[0]) + "</b>" + n[1].toFixed(2) + "</span>"; }).join("");
    [].forEach.call($("ids").children, function (b, i) { b.setAttribute("aria-pressed", i === sel); });
  }
  look();

  /* ---------- 3. sixty words compared ---------- */
  var KIND = ["animals", "colours", "days", "countries", "fruit", "jobs", "feelings", "movement", "furniture", "weather", "numbers", "instruments"], N = 60;
  (function () {
    var g = '<svg viewBox="0 0 600 600" role="img" aria-label="Sixty words compared with each other. Words of the same kind form twelve dark blocks along the diagonal.">';
    D.sim.forEach(function (v, i) { if (v > 9) g += '<rect x="' + (i % N) * 10 + '" y="' + Math.floor(i / N) * 10 + '" width="9.4" height="9.4" style="fill:var(--c1);opacity:' + Math.min(1, (v - 5) / 65).toFixed(2) + '"/>'; });
    $("gridL").innerHTML = KIND.map(function (x) { return "<span>" + x + "</span>"; }).join(""); $("gridS").innerHTML = g + "</svg>";
    var svg = $("gridS").firstChild, base = "Point at or tap any square to compare two words.";
    svg.onpointermove = svg.onpointerdown = function (e) { var r = svg.getBoundingClientRect(), c = Math.min(59, Math.max(0, Math.floor((e.clientX - r.left) / r.width * N))), w = Math.min(59, Math.max(0, Math.floor((e.clientY - r.top) / r.height * N))); $("gridSay").innerHTML = "<b>" + D.words[w] + "</b> and <b>" + D.words[c] + "</b>: " + (D.sim[w * N + c] / 100).toFixed(2).replace("-", "\u2212"); };
    $("gridSay").textContent = base;
  })();

  /* ---------- 4. one word, two meanings ---------- */
  function chart() {
    var box = $("senseChart"), W = Math.max(280, box.clientWidth), H = 270, L = 40, R = 14, T = 30, B = 40, lo = 0.5, n = D.same.length - 1;
    var x = function (i) { return L + (W - L - R) * i / n; }, y = function (v) { return H - B - (H - T - B) * (v - lo) / (1 - lo); };
    var g = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="How alike the list for bank is in different sentences, layer by layer. It starts at 1. With the same meaning it stays above 0.85. With different meanings it falls to 0.59 at layer 7.">';
    [0.5, 0.6, 0.7, 0.8, 0.9, 1].forEach(function (v) { g += '<g class="grid"><line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/></g><g class="axis"><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v.toFixed(1) + "</text></g>"; });
    [0, 6, 12, 18, 24].forEach(function (v) { g += '<g class="axis"><text x="' + x(v) + '" y="' + (H - B + 18) + '" text-anchor="middle">' + v + "</text></g>"; });
    g += '<g class="axis"><text x="0" y="12">how alike the two lists are</text><text x="' + (W - R) + '" y="' + (H - 4) + '" text-anchor="end">layers passed</text></g><line class="xh" y1="' + T + '" y2="' + (H - B) + '" style="display:none"/>';
    [["same", "--c1"], ["diff", "--accent"]].forEach(function (s) { g += '<path d="M' + D[s[0]].map(function (v, i) { return x(i).toFixed(1) + " " + y(v).toFixed(1); }).join("L") + '" style="fill:none;stroke:var(' + s[1] + ');stroke-width:2;stroke-linejoin:round"/>'; });
    g += '<text class="dl" x="' + x(13) + '" y="' + (y(D.same[13]) - 12) + '">same meaning</text><text class="dl" x="' + x(10) + '" y="' + (y(D.diff[10]) + 26) + '">different meanings</text></svg>';
    box.querySelector(".cv").innerHTML = g; var svg = box.querySelector("svg"), xh = svg.querySelector(".xh"), tip = box.querySelector(".tip");
    svg.onpointermove = svg.onpointerdown = function (e) {
      var i = Math.max(0, Math.min(n, Math.round(((e.clientX - svg.getBoundingClientRect().left) - L) / (W - L - R) * n))); xh.setAttribute("x1", x(i)); xh.setAttribute("x2", x(i)); xh.style.display = "";
      tip.innerHTML = '<span class="k">' + (i ? "after layer " + i : "before any layer") + '</span><br><i style="background:var(--c1)"></i>same ' + D.same[i].toFixed(2) + '<br><i style="background:var(--accent)"></i>different ' + D.diff[i].toFixed(2);
      tip.style.display = "block"; tip.style.left = Math.max(4, Math.min(W - tip.offsetWidth - 4, x(i) - tip.offsetWidth / 2)) + "px";
    };
    svg.onpointerleave = function () { xh.style.display = "none"; tip.style.display = "none"; };
  }
  chart(); var z; addEventListener("resize", function () { clearTimeout(z); z = setTimeout(chart, 100); });
  $("copy").onclick = function () { var b = this; navigator.clipboard.writeText($("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); };
  $("yr").textContent = new Date().getFullYear();
  window.tokDemo = { set: function (t, n) { halt(); text = t; k = n; draw(); } };
})();
