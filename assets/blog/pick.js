// "How does it choose the next word?" Real scores; the chances and the draws are worked out live.
(function () {
  var $ = function (i) { return document.getElementById(i); }, D = PICK, SHOW = 8;
  var esc = function (s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;"); }, pc = function (v) { return v === 0 ? "0%" : v < 0.001 ? "<0.1%" : (100 * v).toFixed(1) + "%"; };
  var name = function (t) { var s = t.trim(); return /^_+$/.test(s) ? "____" : s === "" ? "new line" : s; };
  function group(el, names, cb, at) { names.forEach(function (t, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.setAttribute("aria-pressed", i === at); b.onclick = function () { [].forEach.call(el.children, function (x) { x.setAttribute("aria-pressed", x === b); }); cb(i); }; el.appendChild(b); }); }

  /* ---------- 1. the draw ---------- */
  var at = 0, keep = 0, now, picks = [], hot = -1;
  function chances() {
    var P = D.prompts[at], t = +$("temp").value, m = P.top[0][1], f = function (s) { return Math.exp((s - m) / t); };
    var a = P.top.map(function (x) { return f(x[1]); }), r = P.rest.map(function (x) { return x[1] * f(x[0]); }), sum = a.concat(r).reduce(function (x, y) { return x + y; }, 0), left = 0, cum = 0;
    a = a.map(function (v) { return v / sum; }); r = r.map(function (v) { return v / sum; });
    if (keep === 2) { a = a.map(function (v, i) { return i < 50 ? v : 0; }); r = r.map(function () { return 0; }); left = 50; }
    else if (keep === 1) {
      a = a.map(function (v) { var on = cum < 0.9; cum += v; if (on) left++; return on ? v : 0; });
      r = r.map(function (v, i) { if (cum >= 0.9) return 0; var n = P.rest[i][1], k = Math.min(n, Math.ceil((0.9 - cum) / (v / n))); cum += v; left += k; return v * k / n; });
    } else left = 151936;
    sum = a.concat(r).reduce(function (x, y) { return x + y; }, 0);
    a = a.map(function (v) { return v / sum; }); return { a: a, rest: r.reduce(function (x, y) { return x + y; }, 0) / sum, left: left };
  }
  function draw() {
    now = chances(); var P = D.prompts[at], shown = 0, h = "";
    for (var i = 0; i < SHOW; i++) { shown += now.a[i]; h += row(name(P.top[i][0]), now.a[i], i === hot); }
    var other = Math.max(0, 1 - shown); if (other < 1e-9) other = 0;
    $("bars").innerHTML = h + row("anything else", other, hot >= SHOW, 1);
    $("tVal").textContent = (+$("temp").value).toFixed(1); $("prompt").innerHTML = esc(P.p) + ' <b>' + (hot >= 0 ? esc(picks[0]) : "?") + "</b>";
    $("p0").textContent = pc(now.a[0]); $("p1").textContent = pc(other); $("p2").textContent = now.left.toLocaleString("en-US");
    $("picks").innerHTML = picks.length ? picks.map(function (p) { return "<span>" + esc(p) + "</span>"; }).join("") : "<em>Your picks appear here.</em>";
  }
  function row(n, v, on, o) { return '<div class="pk' + (on ? " on" : "") + (o ? " oth" : "") + '"><span>' + esc(n) + '</span><div><i style="width:' + 100 * v + '%"></i></div><b>' + pc(v) + "</b></div>"; }
  function pick() {
    var u = Math.random(), i = 0, P = D.prompts[at]; while (i < now.a.length && u >= now.a[i]) u -= now.a[i++];
    if (i >= now.a.length && now.rest <= 0) i = 0;
    hot = i; picks.unshift(i < now.a.length ? name(P.top[i][0]) : "(a rarer word)"); picks = picks.slice(0, 12); draw();
  }
  group($("pr"), D.prompts.map(function (p) { return p.n; }), function (i) { at = i; hot = -1; picks = []; draw(); }, 0);
  group($("keep"), ["all of them", "the top 90%", "the top 50"], function (i) { keep = i; hot = -1; draw(); }, 0);
  $("temp").oninput = function () { hot = -1; draw(); }; $("pick").onclick = pick; draw();

  /* ---------- 2. by hand ---------- */
  var W = [["scattering", 18.10], ["way", 16.03], ["light", 15.70], ["absorption", 15.33]];
  function hand() {
    var t = +$("ht").value, g = W.map(function (w) { return (w[1] - 18.10) / t; }), e = g.map(Math.exp), s = e.reduce(function (a, b) { return a + b; }, 0), n = function (v, d) { return v.toFixed(d).replace(/^-(0\.?0*)$/, "$1").replace("-", "\u2212"); };
    $("htVal").textContent = t.toFixed(1); $("hSum").textContent = n(s, 2);
    $("hand").innerHTML = "<tr><th>Word</th><th>Score</th><th>Behind the best</th><th>e to that power</th><th>Chance</th></tr>" + W.map(function (w, i) { return "<tr><td>" + w[0] + "</td><td>" + w[1].toFixed(2) + "</td><td>" + n(g[i], 2) + "</td><td>" + n(e[i], 3) + "</td><td><b>" + (100 * e[i] / s).toFixed(1) + "%</b></td></tr>"; }).join("");
  }
  $("ht").oninput = hand; hand();

  /* ---------- 3. real texts ---------- */
  var ti = 0, st = 1, NOTE = ["", "Little variety, and it can still get stuck.", "A common choice: varied, and it still makes sense most of the time.", "The model\u2019s own chances, unchanged. Livelier, and it wanders.", "The rare words have taken over. One bad pick leads to the next."];
  function text() {
    var x = D.texts[st][ti], n = 0, all = 0; x[0].forEach(function (p) { all += p[0].length; if (p[1]) n += p[0].length; });
    $("txt").innerHTML = "<span class='q'>" + esc(D.starts[st]) + "</span>" + x[0].map(function (p) { return p[1] ? "<mark>" + esc(p[0]) + "</mark>" : esc(p[0]); }).join("") + (x[1] ? " <em>(the model chose to stop here)</em>" : " \u2026");
    $("txtSay").innerHTML = ti ? NOTE[ti] : st ? "Stuck. Each sentence makes the next copy of it more likely." : "It reads well, but it\u2019s wrong: blue light is scattered the <b>most</b>, not the least.";
  }
  group($("tSet"), ["always the top word", "0.3", "0.7", "1.0", "1.5"], function (i) { ti = i; text(); }, 0); group($("tStart"), ["the sky", "the old man"], function (i) { st = i; text(); }, 1); text();

  /* ---------- 4. is 70% really 70%? ---------- */
  function chart() {
    var box = $("cal"), w = Math.max(280, box.clientWidth), H = 300, L = 44, R = 14, T = 30, B = 42, C = D.cal, x = function (v) { return L + (w - L - R) * v / 100; }, y = function (v) { return H - B - (H - T - B) * v / 100; };
    var g = '<svg viewBox="0 0 ' + w + " " + H + '" role="img" aria-label="How often the top word was right, for each level of confidence. It runs a little below a perfect match, by up to 10 points.">';
    [0, 25, 50, 75, 100].forEach(function (v) { g += '<g class="grid"><line x1="' + L + '" x2="' + (w - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/></g><g class="axis"><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '%</text><text x="' + x(v) + '" y="' + (H - B + 18) + '" text-anchor="' + (v === 100 ? "end" : "middle") + '">' + v + "%</text></g>"; });
    g += '<g class="axis"><text x="0" y="12">how often it was right</text><text x="' + (w - R) + '" y="' + (H - 4) + '" text-anchor="end">chance the model gave its top word</text><text x="' + (x(50) - 10) + '" y="' + (y(50) - 12) + '" text-anchor="end">perfect match</text></g>';
    g += '<line x1="' + x(0) + '" y1="' + y(0) + '" x2="' + x(100) + '" y2="' + y(100) + '" style="stroke:var(--muted);stroke-width:1.5;stroke-dasharray:4 5"/><path d="M' + C.map(function (c) { return x(c[0]).toFixed(1) + " " + y(c[1]).toFixed(1); }).join("L") + '" style="fill:none;stroke:var(--c1);stroke-width:2;stroke-linejoin:round"/>' + C.map(function (c) { return '<circle cx="' + x(c[0]) + '" cy="' + y(c[1]) + '" r="4.5" style="fill:var(--c1);stroke:var(--card);stroke-width:2"/>'; }).join("") + "</svg>";
    box.querySelector(".cv").innerHTML = g; var svg = box.querySelector("svg"), tip = box.querySelector(".tip");
    svg.onpointermove = svg.onpointerdown = function (e) { var v = (e.clientX - svg.getBoundingClientRect().left - L) / (w - L - R) * 100, c = C.reduce(function (a, b) { return Math.abs(b[0] - v) < Math.abs(a[0] - v) ? b : a; }); tip.innerHTML = '<span class="k">said ' + c[0].toFixed(0) + "%</span><br>right " + c[1].toFixed(0) + "%<br><span class='k'>" + c[2].toLocaleString("en-US") + " words</span>"; tip.style.display = "block"; tip.style.left = Math.max(4, Math.min(w - tip.offsetWidth - 4, x(c[0]) - tip.offsetWidth / 2)) + "px"; };
    svg.onpointerleave = function () { tip.style.display = "none"; };
  }
  chart(); var z; addEventListener("resize", function () { clearTimeout(z); z = setTimeout(chart, 100); });
  $("copy").onclick = function () { var b = this; navigator.clipboard.writeText($("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); };
  $("yr").textContent = new Date().getFullYear();
})();
