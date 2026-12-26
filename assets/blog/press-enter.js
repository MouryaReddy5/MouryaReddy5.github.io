// "What happens when you press Enter?" — interactive journey and two measured charts.
(function () {
  var D = window.PRESS_ENTER, $ = function (id) { return document.getElementById(id); };
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var word = function (s) { return esc(s.trim() + (/\n/.test(s) ? "↵" : "") || "␣"); };
  var pct = function (p) { return p < 0.01 ? "<1%" : Math.round(p * 100) + "%"; };
  var run = D.runs[0], stop = 0, tick = 0, playing = false, timer = null, pick = null, began = false;

  /* ---------- 2. the queue: a fixed little schedule, 4 seats ---------- */
  var SEATS = [[["a", 0, 6], ["you", 6, 14]], [["b", 0, 9], ["e", 9, 14]], [["c", 0, 7], ["f", 7, 14]], [["d", 0, 12], ["g", 12, 14]]];
  var ARRIVE = 2, SEATED = 6, COLS = 14;

  var STOPS = [
    { name: "Split", title: "Your text becomes tokens", ms: 1100, n: function () { return 3; } },
    { name: "Wait", title: "It waits for a seat", ms: 480, n: function () { return COLS; } },
    { name: "Read", title: "The model reads it", ms: 900, n: function () { return run.tokens.length; } },
    { name: "Remember", title: "It keeps notes", ms: 1000, n: function () { return 6; } },
    { name: "Pick", title: "It picks a word", ms: 1700, n: function () { return 2; } },
    { name: "Repeat", title: "It does it again", ms: 620, n: function () { return run.steps.length; } }
  ];

  function chip(t, i, cls, extra) { return '<span class="tk c' + (i % 5) + " " + (cls || "") + '"' + (extra || "") + ">" + word(t) + "</span>"; }

  var DRAW = [
    function (t) {
      if (!began) return ['<div class="ask"><span>' + esc(run.q) + '</span><button type="button" class="enter" data-start="1">Enter ↵</button></div>', "Pick a question above, then press Enter and follow it."];
      if (t === 0) return ['<div class="big-q">' + esc(run.q) + "</div>", "This is what you typed. The model can't read letters, so the text is cut up first."];
      return ['<div class="tks">' + run.tokens.map(function (x, i) {
        return '<span class="tcol">' + chip(x[0], i, "pop", ' style="animation-delay:' + i * 60 + 'ms"') + '<span class="tid' + (t > 1 ? " on" : "") + '">' + x[1] + "</span></span>"; }).join("") + "</div>",
        t === 1 ? "Each piece is called a <b>token</b>. Here every token happens to be a whole word or a symbol. Longer or rarer words often split into several." :
          "Each token has a number in the model's fixed list of about 152,000. From here on, the model sees only these numbers."];
    },
    function (t) {
      var h = '<div class="q-grid" style="--cols:' + COLS + '">';
      SEATS.forEach(function (row, r) {
        h += '<span class="q-lab">seat ' + (r + 1) + "</span>";
        for (var c = 0; c < COLS; c++) {
          var j = row.filter(function (k) { return c >= k[1] && c < k[2]; })[0], on = c <= t;
          h += '<i class="' + (on ? "on " : "") + (j[0] === "you" ? "you" : "oth") + (on && c === j[1] ? " first" : "") + (c === t ? " now" : "") + '"></i>';
        }
      });
      h += "</div>";
      var st = t < ARRIVE ? "" : t < SEATED ? '<span class="who wait">your question is waiting</span>' : '<span class="who in">your question has a seat</span>';
      return ['<div class="q-top"><span>step ' + (t + 1) + "</span>" + st + "</div>" + h + '<div class="q-key"><span><i class="you"></i>you</span><span><i class="oth"></i>other people</span><span><i class="oth first"></i>someone new sits down</span></div>',
        t < ARRIVE ? "The GPU is already answering other people. Each column is one step, and everyone seated gets one word per step." :
          t < SEATED ? "All four seats are taken, so your question joins the queue." :
            "Someone's answer finished, so you take that seat straight away. Nobody waits for the whole group to finish. This is called <b>continuous batching</b>."];
    },
    function (t) {
      var a = run.attn[t], sum = a.slice(0, t).reduce(function (x, y) { return x + y; }, 0) || 1;
      var h = '<div class="tks arcs" id="arcRow"><svg aria-hidden="true"></svg>' + run.tokens.map(function (x, i) {
        var w = i < t ? a[i] / sum : 0;
        return '<button type="button" class="tk at' + (i === t ? " cur" : i > t ? " dim" : "") + '" data-tok="' + i + '" style="--w:' + w.toFixed(3) + '" aria-label="' + word(x[0]) + '">' + word(x[0]) + "</button>"; }).join("") + "</div>";
      var best = -1; for (var i = 0; i < t; i++) if (best < 0 || a[i] > a[best]) best = i;
      return [h, t === 0 ? "To understand each token, the model looks back at the ones before it. The first word has nothing before it here." :
        "Reading <b>" + word(run.tokens[t][0]) + "</b>, it looks back most at <b>" + word(run.tokens[best][0]) + "</b> in this layer. A thicker line means more attention. Tap any word."];
    },
    function (t) {
      var base = run.tokens.map(function (x) { return x[0]; }), gen = run.steps.slice(0, t).map(function (s) { return s.t; }), all = base.concat(gen), n = base.length;
      var tot0 = 0, tot1 = 0; for (var k = 0; k <= t; k++) { tot0 += n + k; tot1 += k ? 1 : n; }
      var row = function (keep) { return '<div class="memo">' + all.map(function (x, i) { var lit = !keep || t === 0 || i === all.length - 1; return '<span class="mk' + (lit ? " lit" : " kept") + '">' + word(x) + "</span>"; }).join("") + "</div>"; };
      return ['<div class="mm"><div class="mh"><b>Without notes</b><span>' + tot0 + " tokens read</span></div>" + row(false) + '<div class="mh"><b>With notes</b><span>' + tot1 + " tokens read</span></div>" + row(true) + "</div>",
        t === 0 ? "First, the whole question is read. Both ways do the same work." :
          "For every new word, the top row reads <b>everything again</b>. The bottom row reads only the newest token, because it kept notes on the rest. Those notes are the <b>KV cache</b>."];
    },
    function (t) { return [bars(0, t > 0), "The model gives every token in its list a chance of coming next. These are its real top five. Here it simply takes the likeliest. Chatbots usually add some randomness."]; },
    function (t) {
      var k = pick == null ? t : pick;
      var h = '<div class="ans" aria-label="Answer so far">' + run.steps.slice(0, t + 1).map(function (s, i) {
        return '<button type="button" class="aw' + (i === k ? " cur" : "") + (/^\s/.test(s.t) ? " sp" : "") + '" data-aw="' + i + '" style="--p:' + s.top[0][1] + '">' + word(s.t) + "</button>"; }).join("") + (t < run.steps.length - 1 ? '<span class="caret"></span>' : "") + "</div>" + bars(k, true);
      var end = t === run.steps.length - 1, fr = /fridge/.test(run.q);
      return [h, end ? (fr ? "It sounds confident, and it's <b>wrong</b>: a fridge works by moving heat out with a refrigerant, not by convection. The model picks <b>likely</b> words, not true ones." :
        "That's the whole trick: pick a word, add it, and go again. Tap any word to see what else it considered. Paler words were less certain.") :
        "Each new word goes back in as input, and the loop from stop 3 runs again. That's why answers appear word by word."];
    }
  ];

  function bars(k, on) {
    var s = run.steps[k], m = s.top[0][1];
    return '<div class="nb"><div class="nb-h">chance of the next token' + (k ? ", after “" + word(run.steps[k - 1].t) + "”" : "") + "</div>" + s.top.map(function (x, i) {
      return '<div class="nb-r' + (i ? "" : " best") + '"><span class="nb-w">' + word(x[0]) + '</span><span class="nb-t"><i style="width:' + (on ? Math.max(1, 100 * x[1]) : 0) + '%"></i></span><span class="nb-v">' + pct(x[1]) + "</span></div>"; }).join("") + "</div>";
  }

  function arcs() {
    var box = $("arcRow"); if (!box) return;
    var el = box.querySelectorAll(".tk"), svg = box.querySelector("svg"), b = box.getBoundingClientRect(), a = run.attn[tick], sum = 0, i, out = "";
    if (el[0].offsetTop !== el[el.length - 1].offsetTop) { svg.innerHTML = ""; return; }
    for (i = 0; i < tick; i++) sum += a[i];
    var mid = function (e) { var r = e.getBoundingClientRect(); return r.left - b.left + r.width / 2; }, y = el[0].offsetTop - 4, x1 = mid(el[tick]);
    for (i = 0; i < tick; i++) {
      var x0 = mid(el[i]), w = a[i] / sum, hgt = Math.min(y - 6, 22 + (x1 - x0) * 0.42);
      out += '<path d="M' + x1 + " " + y + "C" + x1 + " " + (y - hgt * 1.3) + " " + x0 + " " + (y - hgt * 1.3) + " " + x0 + " " + y + '" style="stroke-width:' + (1 + 9 * w).toFixed(1) + ";opacity:" + (0.25 + 0.75 * w).toFixed(2) + '"/>';
    }
    svg.innerHTML = out;
  }

  /* ---------- player ---------- */
  function render() {
    var r = DRAW[stop](tick), foc = document.activeElement, key = foc && $("scene").contains(foc) ? (foc.dataset.tok != null ? '[data-tok="' + foc.dataset.tok + '"]' : '[data-aw="' + foc.dataset.aw + '"]') : null;
    $("scene").className = "scene s" + stop; $("scene").innerHTML = r[0]; $("say").innerHTML = r[1];
    $("stopTitle").innerHTML = began ? "<span>Stop " + (stop + 1) + " of 6</span>" + STOPS[stop].title : "<span>Six stops</span>Ready when you are";
    [].forEach.call($("rail").children, function (b, i) { b.classList.toggle("on", began && i === stop); b.classList.toggle("done", i < stop); if (began && i === stop) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
    $("rail").style.setProperty("--at", began ? Math.min(1, (stop + 0.5 + tick / STOPS[stop].n()) / 6) : 0);
    $("play").hidden = $("prev").hidden = $("next").hidden = !began; $("play").textContent = playing ? "Pause" : atEnd() ? "Play again" : "Play";
    $("prev").disabled = stop === 0; $("next").disabled = stop === 5;
    if (key) { var f = $("scene").querySelector(key); if (f) f.focus({ preventScroll: true }); }
    if (stop === 2) arcs();
  }
  function last() { return STOPS[stop].n() - 1; }
  function atEnd() { return stop === 5 && tick === last(); }
  function halt() { playing = false; clearTimeout(timer); }
  function sched() { clearTimeout(timer); if (playing) timer = setTimeout(adv, STOPS[stop].ms + (tick === last() ? 2200 : 0)); }
  function adv() {
    if (tick < last()) tick++; else if (stop < 5) { stop++; tick = 0; } else { halt(); render(); return; }
    render(); if (atEnd()) { halt(); render(); } else sched();
  }
  function go(s) { pick = null; began = true; stop = s; if (still) { halt(); tick = last(); render(); } else { tick = 0; playing = true; render(); sched(); } }
  $("play").onclick = function () {
    if (playing) { halt(); render(); return; }
    if (!began || atEnd()) { go(0); return; }
    if (still) { if (stop < 5) go(stop + 1); return; }
    pick = null; playing = true; render(); sched();
  };
  $("prev").onclick = function () { go(stop - 1); };
  $("next").onclick = function () { go(stop + 1); };
  STOPS.forEach(function (s, i) { var b = document.createElement("button"); b.type = "button"; b.innerHTML = "<i>" + (i + 1) + "</i><span>" + s.name + "</span>"; b.onclick = function () { go(i); }; $("rail").appendChild(b); });
  D.runs.forEach(function (r, i) {
    var b = document.createElement("button"); b.type = "button"; b.textContent = r.q; b.setAttribute("aria-pressed", i === 0);
    b.onclick = function () { run = r; [].forEach.call($("qs").children, function (c) { c.setAttribute("aria-pressed", c === b); }); halt(); began = false; stop = tick = 0; pick = null; render(); };
    $("qs").appendChild(b);
  });
  $("scene").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; if (b.dataset.start) { go(0); $("play").focus({ preventScroll: true }); return; } halt();
    if (b.dataset.tok != null) tick = +b.dataset.tok; else pick = +b.dataset.aw;
    render();
  });
  document.querySelectorAll("[data-goto]").forEach(function (a) { a.addEventListener("click", function () { go(+a.dataset.goto); }); });
  addEventListener("resize", function () { if (stop === 2) arcs(); });
  render();

  /* ---------- measured charts ---------- */
  function tip(box, html, x) { var t = box.querySelector(".tip"); t.innerHTML = html; t.style.display = "block"; var w = t.offsetWidth; t.style.left = Math.max(4, Math.min(box.clientWidth - w - 4, x - w / 2)) + "px"; }
  function lineChart() {
    var box = $("cacheChart"), W = Math.max(300, box.clientWidth), H = 270, L = 42, R = 14, T = 26, B = 38, T0 = D.time;
    var xs = Object.keys(T0.whole).map(Number), x = function (v) { return L + (W - L - R) * v / 2048; }, y = function (v) { return H - B - (H - T - B) * v / 200; };
    var path = function (o) { return "M" + xs.map(function (n) { return x(n).toFixed(1) + " " + y(o[n][0]).toFixed(1); }).join("L"); };
    var g = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Time for one new word. Without notes it grows from 17 to 182 milliseconds as the conversation reaches 2,048 tokens. With notes it stays between 12 and 14.">';
    [0, 50, 100, 150, 200].forEach(function (v) { g += '<g class="grid"><line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/></g><g class="axis"><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + "</text></g>"; });
    [512, 1024, 1536, 2048].forEach(function (v) { g += '<g class="axis"><text x="' + x(v) + '" y="' + (H - B + 18) + '" text-anchor="' + (v === 2048 ? "end" : "middle") + '">' + v.toLocaleString("en-US") + "</text></g>"; });
    g += '<g class="axis"><text x="' + L + '" y="12">ms per new word</text><text x="' + (W - R) + '" y="' + (H - 4) + '" text-anchor="end">tokens in the conversation so far</text></g>';
    g += '<line class="xh" y1="' + T + '" y2="' + (H - B) + '" style="display:none"/>';
    [["whole", "--accent"], ["cached", "--c1"]].forEach(function (s) { g += '<path d="' + path(T0[s[0]]) + '" style="fill:none;stroke:var(' + s[1] + ');stroke-width:2"/>' + xs.map(function (n) { return '<circle cx="' + x(n) + '" cy="' + y(T0[s[0]][n][0]) + '" r="4" style="fill:var(' + s[1] + ');stroke:var(--card);stroke-width:2"/>'; }).join(""); });
    g += '<text class="dl" x="' + (x(1536) - 12) + '" y="' + (y(T0.whole[1536][0]) - 8) + '" text-anchor="end">without notes</text><text class="dl" x="' + x(1280) + '" y="' + (y(13) - 12) + '" text-anchor="middle">with notes</text></svg>';
    box.querySelector(".cv").innerHTML = g;
    var svg = box.querySelector("svg"), xh = svg.querySelector(".xh");
    var show = function (n) { xh.setAttribute("x1", x(n)); xh.setAttribute("x2", x(n)); xh.style.display = ""; tip(box, '<span class="k">' + n.toLocaleString("en-US") + ' tokens</span><br><i style="background:var(--accent)"></i>without ' + T0.whole[n][0] + ' ms<br><i style="background:var(--c1)"></i>with ' + T0.cached[n][0] + " ms", x(n)); };
    svg.onpointermove = svg.onpointerdown = function (e) { var px = (e.clientX - svg.getBoundingClientRect().left) * W / svg.clientWidth; show(xs.reduce(function (a, b) { return Math.abs(x(b) - px) < Math.abs(x(a) - px) ? b : a; })); };
    svg.onpointerleave = function () { xh.style.display = "none"; box.querySelector(".tip").style.display = "none"; };
  }
  function batchChart() {
    var b = D.time.batch, ks = Object.keys(b);
    $("batchChart").innerHTML = '<div class="hb-h"><span>people at once</span><span>words a second, all together</span><span>wait per word</span></div>' + ks.map(function (k) {
      return '<div class="hb"><span>' + k + '</span><span class="nb-t"><i style="width:' + (100 * b[k][3] / 1500) + '%"></i><em style="left:' + (100 * b[k][3] / 1500) + '%">' + b[k][3].toLocaleString("en-US") + "</em></span><span>" + b[k][0].toFixed(1) + " ms</span></div>"; }).join("");
  }
  lineChart(); batchChart(); var rz; addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(lineChart, 120); });
  $("yr").textContent = new Date().getFullYear();
})();
