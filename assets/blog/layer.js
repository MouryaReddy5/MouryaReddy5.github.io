// "What does a model do between looks?" Recorded switches, plus a tiny layer worked out live.
(function () {
  var $ = function (i) { return document.getElementById(i); }, D = LAYER, n = function (v, d) { return v.toFixed(d).replace(/^-(0\.?0*)$/, "$1").replace("-", "\u2212"); };
  var css = function (v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); };
  var WALL = D.wall.map(function (r) { return Uint8Array.from(atob(r), function (c) { return c.charCodeAt(0); }); }), who = 0, NAMED = [["days", 938], ["numbers", 2175], ["instruments", 2074]];

  /* ---------- 1. the wall of switches ---------- */
  function wall() {
    var cv = $("wall"), w = cv.parentNode.clientWidth, C = w > 520 ? 128 : 76, R = 4864 / C, s = w / C, dpr = Math.min(2, devicePixelRatio || 1), g = cv.getContext("2d");
    cv.width = w * dpr; cv.height = s * R * dpr; cv.style.height = s * R + "px"; g.scale(dpr, dpr); g.fillStyle = css("--c1");
    WALL[who].forEach(function (v, i) { g.globalAlpha = 0.09 + 0.91 * Math.min(1, v / 40); g.beginPath(); g.rect((i % C) * s, Math.floor(i / C) * s, s - (s > 4 ? 1 : 0.5), s - (s > 4 ? 1 : 0.5)); g.fill(); });
    g.globalAlpha = 1; $("marks").innerHTML = NAMED.map(function (m) { var on = WALL[who][m[1]] > 60, x = (m[1] % C + 0.5) / C * 100, y = (Math.floor(m[1] / C) + 0.5) / R * 100; return '<span class="' + (on ? "on" : "") + (x > 80 ? " l" : "") + '" style="left:' + x + "%;top:" + y + '%"><i></i><b>' + m[0] + "</b></span>"; }).join("");
    var lit = 0; WALL[who].forEach(function (v) { if (v >= 15) lit++; });
    NAMED.forEach(function (m, i) { $("s" + i).textContent = D.named[who][i].toFixed(1); });
    var on = NAMED.filter(function (m) { return WALL[who][m[1]] > 60; })[0];
    $("wallSay").innerHTML = "<b>" + D.words[who] + "</b> makes " + lit + " of the 4,864 switches do something noticeable. " + (on ? "One of them is the <b>" + on[0] + "</b> switch." : "None of the three marked switches is for this word, so they stay almost dark.");
    [].forEach.call($("who").children, function (b, i) { b.setAttribute("aria-pressed", i === who); });
  }
  D.words.forEach(function (t, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.onclick = function () { who = i; wall(); }; $("who").appendChild(b); });
  wall();

  /* ---------- 2. a tiny layer ---------- */
  var X = { bank: 1, river: 1, money: 0 }, sw = true;
  function toy() {
    var rows = [["river", "riverside"], ["money", "money place"]].map(function (r) { var g = 8 * X.bank + 8 * X[r[0]] - 12, on = sw ? g / (1 + Math.exp(-g)) : g; return { a: r[0], w: r[1], g: g, on: on, out: on * 0.25 }; });
    ["bank", "river", "money"].forEach(function (k) { $("x_" + k).setAttribute("aria-pressed", !!X[k]); }); $("sw").setAttribute("aria-checked", sw); $("sw").innerHTML = "<i></i>switches " + (sw ? "in place" : "taken out");
    $("lMatch").innerHTML = rows.map(function (r) { return '<div class="tr lr"><b>bank and ' + r.a + "</b><span><i class='" + (X.bank ? "on" : "") + "'>8&times;" + X.bank + "</i><em>+</em><i class='" + (X[r.a] ? "on" : "") + "'>8&times;" + X[r.a] + "</i><em>&minus;</em>12</span><b>" + n(r.g, 0) + "</b></div>"; }).join("");
    $("lOpen").innerHTML = rows.map(function (r) { return '<div class="tr lr"><b>bank and ' + r.a + "</b><span>" + n(r.g, 0) + " <em>&rarr;</em> " + (sw ? (r.g > 0 ? "open" : "shut") : "let through") + "</span><b>" + n(r.on, 2) + "</b></div>"; }).join("");
    $("lOut").innerHTML = rows.map(function (r) { return '<div class="tr lr"><b>' + r.w + '</b><div class="pm"><i class="' + (r.out < 0 ? "neg" : "") + '" style="' + (r.out < 0 ? "right:75%" : "left:25%") + ";width:" + Math.min(1, Math.abs(r.out) / 3) * 25 * (r.out < 0 ? 1 : 3) + '%"></i></div><b>' + n(r.out, 2) + "</b></div>"; }).join("");
    var both = X.bank && X.river && X.money, a = X.bank && X.river, b = X.bank && X.money;
    $("lSay").innerHTML = !sw ? "Now every word just adds its own fixed amount. <b>river</b> always adds 2 to riverside, with or without <b>bank</b>. Nothing can mean \u201cboth together\u201d." : both ? "Both switches open. This sentence mentions a river and money, so the layer keeps both ideas." : a ? "Only the first switch opens, and it writes <b>riverside</b> into the word\u2019s list." : b ? "Only the second switch opens, and it writes <b>money place</b> into the word\u2019s list." : "No pair is complete, so both switches stay shut and almost nothing is added.";
  }
  ["bank", "river", "money"].forEach(function (k) { $("x_" + k).onclick = function () { X[k] = 1 - X[k]; toy(); }; }); $("sw").onclick = function () { sw = !sw; toy(); }; toy();

  /* ---------- 3. who opens this switch? ---------- */
  var ss = 0, GN = ["used to find it", "new words", "other words"], SAY = ["It opens just as wide for the two days it had never been picked on. It also opens for <b>tomorrow</b> and <b>yesterday</b>, so \u201cdays\u201d is only my nickname for it.", "Every new number opens it, and <b>first</b>, <b>half</b> and <b>dozen</b> don\u2019t. This one really does seem to mean counting numbers.", "All five new instruments open it. <b>Music</b> and <b>band</b> open it a little.", "This one fooled me. It looked like a \u201cmovement\u201d switch on the first five words, but the new ones barely move it, and <b>eat</b> opens it more than <b>run</b>."];
  function bars() {
    var s = D.switches[ss], top = 0; [2, 3, 4].forEach(function (g) { s[g].forEach(function (w) { top = Math.max(top, w[1]); }); });
    $("swBars").innerHTML = [2, 3, 4].map(function (g, j) { return '<div class="grp"><p>' + GN[j] + "</p>" + s[g].map(function (w) { return '<div class="sb g' + j + '"><span>' + w[0] + '</span><div><i style="width:' + Math.max(0.6, 100 * Math.max(0, w[1]) / top) + '%"></i></div><b>' + n(w[1], 1) + "</b></div>"; }).join("") + "</div>"; }).join("");
    $("swSay").innerHTML = SAY[ss]; [].forEach.call($("swPick").children, function (b, i) { b.setAttribute("aria-pressed", i === ss); });
  }
  D.switches.forEach(function (s, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = s[0]; b.onclick = function () { ss = i; bars(); }; $("swPick").appendChild(b); }); bars();

  /* ---------- 4. when does the right capital win? ---------- */
  function chart() {
    var box = $("winChart"), W = Math.max(280, box.clientWidth), H = 260, L = 44, R = 14, T = 30, B = 40, P = D.wins, x = function (i) { return L + (W - L - R) * i / 23; }, y = function (v) { return H - B - (H - T - B) * v / 100; };
    var g = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="How often the right capital beats the other 35, after each layer. It stays near 3% until layer 17, reaches 39% after layer 21 and 100% after layer 22.">';
    [0, 25, 50, 75, 100].forEach(function (v) { g += '<g class="grid"><line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/></g><g class="axis"><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + "%</text></g>"; });
    [1, 6, 12, 18, 24].forEach(function (v) { g += '<g class="axis"><text x="' + x(v - 1) + '" y="' + (H - B + 18) + '" text-anchor="middle">' + v + "</text></g>"; });
    g += '<g class="axis"><text x="0" y="12">right capital beats the other 35</text><text x="' + (W - R) + '" y="' + (H - 4) + '" text-anchor="end">after layer</text></g><line class="xh" y1="' + T + '" y2="' + (H - B) + '" style="display:none"/>';
    g += '<path d="M' + P.map(function (v, i) { return x(i).toFixed(1) + " " + y(v).toFixed(1); }).join("L") + '" style="fill:none;stroke:var(--c1);stroke-width:2;stroke-linejoin:round"/>' + P.map(function (v, i) { return '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="4" style="fill:var(--c1);stroke:var(--card);stroke-width:2"/>'; }).join("") + "</svg>";
    box.querySelector(".cv").innerHTML = g; var svg = box.querySelector("svg"), xh = svg.querySelector(".xh"), tip = box.querySelector(".tip");
    svg.onpointermove = svg.onpointerdown = function (e) { var i = Math.max(0, Math.min(23, Math.round((e.clientX - svg.getBoundingClientRect().left - L) / (W - L - R) * 23))); xh.setAttribute("x1", x(i)); xh.setAttribute("x2", x(i)); xh.style.display = ""; tip.innerHTML = '<span class="k">after layer ' + (i + 1) + "</span><br>" + P[i] + "%"; tip.style.display = "block"; tip.style.left = Math.max(4, Math.min(W - tip.offsetWidth - 4, x(i) - tip.offsetWidth / 2)) + "px"; };
    svg.onpointerleave = function () { xh.style.display = "none"; tip.style.display = "none"; };
  }
  chart(); var z; addEventListener("resize", function () { clearTimeout(z); z = setTimeout(function () { wall(); chart(); }, 100); });
  new MutationObserver(wall).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", wall);
  $("copy").onclick = function () { var b = this; navigator.clipboard.writeText($("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); };
  $("yr").textContent = new Date().getFullYear();
})();
