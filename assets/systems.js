/* Section 2: systems figures. S1 log simulation, S2 throughput, S3 live search (WebAssembly), S4 WAND, S5 query benchmark. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $(id) { return document.getElementById(id); }
  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function escH(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fmtInt(n) { return Math.round(n).toLocaleString("en-US"); }
  // Run fn only while node is on screen.
  function whileVisible(node, start, stop) {
    if (!("IntersectionObserver" in window)) { start(); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? start() : stop(); }); }, { threshold: 0.15 }).observe(node);
  }
  // A shared hover tip inside a .plot box.
  function tipFor(plot) {
    var t = document.createElement("div"); t.className = "tip"; plot.appendChild(t);
    return {
      show: function (ev, html) {
        t.innerHTML = html; t.style.display = "block";
        var r = plot.getBoundingClientRect(), x = ev.clientX - r.left + 12, y = ev.clientY - r.top + 12;
        if (x + t.offsetWidth > r.width - 4) x = ev.clientX - r.left - t.offsetWidth - 12;
        t.style.left = Math.max(4, x) + "px"; t.style.top = y + "px";
      },
      hide: function () { t.style.display = "none"; }
    };
  }

  /* ================= S1: replicated log simulation ================= */
  (function () {
    var svg = $("logSim"); if (!svg) return;
    var killBtn = $("logKill"), stat = $("logStat"), msg = $("logMsg");
    var COLS = 15, X0 = 150, CW = 28, GAP = 3, ROWY = [80, 140, 200], RH = 40;
    var brokers = [1, 2, 3].map(function (id) { return { id: id, alive: true, log: [], trunc: 0 }; });
    var leader = 0, epoch = 0, isr = [0, 1, 2], hw = 0, acked = 0, retry = [], consumer = 0, base = 0;
    var phase = "run", waitTicks = 0, downIdx = -1, timer = null, lastNew = -1, nextId = 0, ackedIds = {}, electMsg = "";
    for (var i = 0; i < 6; i++) { brokers.forEach(function (b) { b.log.push({ e: 0, id: nextId }); }); ackedIds[nextId++] = 1; }
    hw = 6; acked = 6; consumer = 5;

    // static parts
    var gWire = el("g", {}, svg);
    var prod = el("g", { "class": "nd src" }, svg);
    el("rect", { x: 10, y: 8, width: 120, height: 44, rx: 8 }, prod);
    el("text", { x: 20, y: 27, "class": "t1" }, prod, "producer");
    var prodT = el("text", { x: 20, y: 43, "class": "t2" }, prod, "acks=all");
    var ctl = el("g", { "class": "nd" }, svg);
    el("rect", { x: 470, y: 8, width: 160, height: 44, rx: 8 }, ctl);
    el("text", { x: 480, y: 27, "class": "t1" }, ctl, "controller");
    var ctlT = el("text", { x: 480, y: 43, "class": "t2" }, ctl, "heartbeats ok");
    var rows = ROWY.map(function (y, i) {
      var g = el("g", {}, svg);
      var box = el("g", { "class": "nd" }, g);
      el("rect", { x: 10, y: y, width: 120, height: RH, rx: 8 }, box);
      el("text", { x: 20, y: y + 17, "class": "t1" }, box, "broker " + (i + 1));
      var role = el("text", { x: 20, y: y + 32, "class": "t2" }, box, "");
      var cells = el("g", {}, g);
      return { g: g, box: box, role: role, cells: cells };
    });
    var hwG = el("g", { "class": "hw" }, svg);
    var hwLine = el("line", { y1: 70, y2: 248 }, hwG);
    var hwTxt = el("text", { y: 66, "class": "t2", "text-anchor": "middle" }, hwG, "high watermark");
    var offG = el("g", {}, svg);
    var consG = el("g", { "class": "cons" }, svg);
    var consMark = el("path", { d: "" }, consG);
    var consTxt = el("text", { x: 10, y: 280, "class": "t2" }, consG, "");

    function cx(off) { return X0 + (off - base) * (CW + GAP); }
    function say(s) { msg.textContent = s; }

    function render() {
      var maxLeo = Math.max.apply(null, brokers.map(function (b) { return b.log.length; }));
      if (maxLeo - base > COLS - 1) base = maxLeo - (COLS - 1);
      var have = {}; brokers[leader].log.forEach(function (r) { have[r.id] = 1; });
      var lost = 0; for (var id in ackedIds) if (!have[id]) lost++;
      gWire.innerHTML = "";
      if (phase !== "elect" && brokers[leader].alive) {
        var ly = ROWY[leader] + RH / 2;
        el("path", { "class": "wire", d: "M130,30 C142,30 140," + ly + " 150," + ly }, gWire);
      }
      rows.forEach(function (r, i) {
        var b = brokers[i], s = "";
        r.g.setAttribute("class", "brow" + (b.alive ? "" : " down"));
        r.role.textContent = !b.alive ? "down" : i === leader && phase !== "elect" ? "leader · epoch " + epoch : (isr.indexOf(i) >= 0 ? "follower · in sync" : "follower · behind");
        r.box.setAttribute("class", "nd" + (i === leader && b.alive && phase !== "elect" ? " src" : ""));
        for (var c = 0; c < COLS; c++) {
          var off = base + c, x = cx(off), y = ROWY[i] + 6, rec = b.log[off];
          var cls = "cell";
          if (!rec) cls += " empty";
          else if (b.trunc && off >= b.log.length - b.trunc) cls += " cut";
          else if (off < hw && b.alive) cls += " done";
          else cls += " pend";
          if (rec && off === lastNew && i === leader) cls += " pop";
          s += '<rect class="' + cls + '" x="' + x + '" y="' + y + '" width="' + CW + '" height="' + (RH - 12) + '" rx="4"/>';
          if (rec) s += '<text class="ep" x="' + (x + CW / 2) + '" y="' + (y + 19) + '" text-anchor="middle">' + (b.trunc && off >= b.log.length - b.trunc ? "×" : rec.e) + "</text>";
        }
        r.cells.innerHTML = s;
      });
      var hx = cx(hw) - GAP / 2;
      hwLine.setAttribute("x1", hx); hwLine.setAttribute("x2", hx); hwTxt.setAttribute("x", Math.min(hx, 590));
      hwG.style.display = hw - base >= 0 ? "" : "none";
      var o = "";
      for (var c2 = 0; c2 < COLS; c2 += 2) o += '<text class="t2" x="' + (cx(base + c2) + CW / 2) + '" y="' + 258 + '" text-anchor="middle">' + (base + c2) + "</text>";
      offG.innerHTML = '<text class="t2" x="130" y="258" text-anchor="end">offset</text>' + o;
      var mx = cx(consumer) + CW / 2;
      consMark.setAttribute("d", "M" + (mx - 6) + ",272 L" + mx + ",264 L" + (mx + 6) + ",272 Z");
      consTxt.textContent = "consumer: read up to offset " + (consumer - 1);
      stat.innerHTML = "epoch <b>" + epoch + "</b> · high watermark <b>" + hw + "</b> · acknowledged <b>" + acked + "</b> · acknowledged then lost <b>" + lost + "</b>";
    }

    function copyFrom(i, n) {
      var L = brokers[leader].log, f = brokers[i].log, upto = Math.min(L.length - (n.excludeNewest ? 1 : 0), f.length + n.k);
      while (f.length < upto) f.push({ e: L[f.length].e, id: L[f.length].id });
    }
    function tick() {
      lastNew = -1;
      if (phase === "run") {
        var L = brokers[leader];
        // producer appends; followers copy what the leader had before this tick
        var k = retry.length ? Math.min(retry.length, 2) : (Math.random() < 0.3 ? 2 : 1);
        // while a broker is down, keep its divergent tail in view: the producer idles once the leader is 10 records ahead
        if (downIdx >= 0 && !brokers[downIdx].alive && L.log.length - brokers[downIdx].log.length >= 10 && !retry.length) {
          k = 0; say(electMsg + " Press “Restart broker " + (downIdx + 1) + "” to bring it back.");
        }
        var wasRetry = retry.length > 0;
        for (var j = 0; j < k; j++) L.log.push(retry.length ? { e: epoch, id: retry.shift() } : { e: epoch, id: nextId++ });
        if (wasRetry && !retry.length) say(electMsg + " Done: nothing acknowledged was lost.");
        lastNew = L.log.length - 1;
        brokers.forEach(function (b, i) {
          if (i === leader || !b.alive) return;
          if (b.trunc) { if (--b.hold <= 0) { b.log.length -= b.trunc; b.trunc = 0; } return; }
          copyFrom(i, { k: isr.indexOf(i) >= 0 ? 3 : 4, excludeNewest: true });
          if (isr.indexOf(i) < 0 && b.log.length >= L.log.length - 2) {
            isr.push(i); electMsg = ""; say("Broker " + (i + 1) + " has caught up and rejoins the in-sync replicas. Kill the leader again to repeat.");
            ctlT.textContent = "heartbeats ok"; killBtn.textContent = "Kill the leader"; killBtn.disabled = false; downIdx = -1;
          }
        });
        var m = Infinity; isr.forEach(function (i) { m = Math.min(m, brokers[i].log.length); });
        if (m > hw) { for (var o = hw; o < m; o++) ackedIds[L.log[o].id] = 1; acked += m - hw; hw = m; }
        if (consumer < hw) consumer = Math.min(hw, consumer + 1 + (hw - consumer > 3 ? 1 : 0));
        prodT.textContent = "acks=all · in flight " + (L.log.length - hw);
      } else if (phase === "elect") {
        if (--waitTicks === 2) ctlT.textContent = "broker " + (downIdx + 1) + ": session expired";
        if (waitTicks <= 0) {
          isr = isr.filter(function (i) { return i !== downIdx; });
          var old = leader; leader = isr[0]; epoch++;
          var lost = brokers[old].log.length - hw;
          // records the old leader wrote past the new leader's log were never acknowledged; the producer retries them
          retry = brokers[old].log.slice(brokers[leader].log.length).map(function (r) { return r.id; });
          phase = "run"; ctlT.textContent = "broker " + (leader + 1) + " leads epoch " + epoch;
          electMsg = ("The controller makes broker " + (leader + 1) + " (in sync) the leader for epoch " + epoch + ". " +
            (lost > 0 ? "Broker " + (old + 1) + " had " + lost + " record" + (lost > 1 ? "s" : "") + " above the high watermark. " + (lost > 1 ? "They were" : "It was") + " never acknowledged, so the producer resends " + (lost > 1 ? "them" : "it") + "." : "No records were above the high watermark."));
          say(electMsg);
          killBtn.textContent = "Restart broker " + (old + 1); killBtn.disabled = false;
          prodT.textContent = "acks=all";
        }
      }
      render();
    }
    killBtn.addEventListener("click", function () {
      if (phase === "elect") return;
      if (downIdx >= 0 && !brokers[downIdx].alive) {
        var b = brokers[downIdx], L = brokers[leader].log, keep = 0;
        while (keep < b.log.length && keep < L.length && b.log[keep].e === L[keep].e) keep++;
        b.alive = true; b.trunc = b.log.length - keep; b.hold = 2;
        say("Broker " + (downIdx + 1) + " restarts as a follower. It asks the leader where epoch " + (b.log.length ? b.log[b.log.length - 1].e : 0) + " ended and " +
          (b.trunc ? "truncates " + b.trunc + " uncommitted record" + (b.trunc > 1 ? "s" : "") + " (marked ×) back to offset " + keep + "," : "has nothing to truncate,") + " then catches up.");
        killBtn.disabled = true; killBtn.textContent = "Catching up…";
        render(); return;
      }
      downIdx = leader; brokers[leader].alive = false; phase = "elect"; waitTicks = 4;
      killBtn.disabled = true; killBtn.textContent = "Electing…";
      ctlT.textContent = "broker " + (leader + 1) + ": no heartbeat";
      prodT.textContent = "acks=all · waiting for a leader";
      say("Broker " + (leader + 1) + " stopped. Writes pause while the controller waits for its session to expire.");
      render();
      if (!timer) tick();
    });
    say("Records go to the leader; followers copy them; the high watermark moves once every in-sync replica has a record.");
    render();
    whileVisible(svg, function () { if (!timer) timer = setInterval(tick, reduce ? 1400 : 800); }, function () { clearInterval(timer); timer = null; });
  })();

  /* ================= S2: throughput dot plot ================= */
  (function () {
    var host = $("tputPlot"); if (!host) return;
    var rows = [
      { k: "never", label: "fsync left to the OS", a1: 543957, all: 461718 },
      { k: "interval", label: "fsync every 100 ms", a1: 241411, all: 232440 },
      { k: "batch", label: "fsync every batch", a1: 10718, all: 5638 }
    ];
    var series = [{ k: "a1", name: "acks=1 (leader only)", c: "var(--c1)" }, { k: "all", name: "acks=all (all in-sync replicas)", c: "var(--accent)" }];
    $("tputLegend").innerHTML = series.map(function (s) { return '<span><i class="dot" style="background:' + s.c + '"></i>' + s.name + "</span>"; }).join("");
    var tip = tipFor(host.parentNode);
    function draw() {
      host.innerHTML = "";
      var W = Math.max(320, host.clientWidth), narrow = W < 480, lw = narrow ? 0 : 150, H = narrow ? 210 : 150, m = { l: lw + 12, r: 16, t: 8, b: 30 };
      var svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Throughput by fsync policy, log scale" }, host);
      var sx = function (v) { return m.l + (Math.log10(v) - 3) / 3 * (W - m.l - m.r); };
      var ax = el("g", { "class": "axis" }, svg), grid = el("g", { "class": "grid" }, svg);
      [1e3, 1e4, 1e5, 1e6].forEach(function (t) {
        el("line", { x1: sx(t), x2: sx(t), y1: m.t, y2: H - m.b }, grid);
        el("text", { x: sx(t), y: H - m.b + 16, "text-anchor": "middle" }, ax, t >= 1e6 ? "1M" : t / 1e3 + "k");
      });
      el("text", { x: (m.l + W - m.r) / 2, y: H - 2, "text-anchor": "middle" }, ax, "messages per second (log scale)");
      var band = (H - m.t - m.b) / rows.length;
      rows.forEach(function (r, i) {
        var cy = m.t + band * (i + .5) + (narrow ? 8 : 0);
        if (narrow) el("text", { x: m.l, y: cy - 14, "class": "rowlab" }, svg, r.label);
        else el("text", { x: lw, y: cy + 4, "text-anchor": "end", "class": "rowlab" }, svg, r.label);
        el("line", { x1: sx(r.all), x2: sx(r.a1), y1: cy, y2: cy, style: "stroke:var(--muted);stroke-width:2;opacity:.5" }, svg);
        var k = function (v) { return v >= 1e5 ? Math.round(v / 1e3) + "k" : (v / 1e3).toFixed(1) + "k"; };
        var lab = k(r.all) + " / " + k(r.a1), lx = sx(Math.min(r.all, r.a1)) - 12, fits = lx - lab.length * 6.7 > m.l;
        el("text", { x: fits ? lx : sx(Math.max(r.all, r.a1)) + 12, y: cy + 4, "text-anchor": fits ? "end" : "start", "class": "vlab" }, svg, lab);
        series.forEach(function (s) {
          var v = r[s.k];
          el("circle", { cx: sx(v), cy: cy, r: 6, style: "fill:" + s.c + ";stroke:var(--card);stroke-width:2" }, svg);
          var hit = el("circle", { cx: sx(v), cy: cy, r: 13, fill: "transparent" }, svg);
          var html = '<i style="background:' + s.c + '"></i>' + s.name + "<br><span class=k>" + r.label + "</span><br><b>" + fmtInt(v) + "</b> msg/s · " + (v * 1024 / 1e6).toFixed(1) + " MB/s";
          hit.addEventListener("mousemove", function (ev) { tip.show(ev, html); });
          hit.addEventListener("mouseleave", tip.hide);
          hit.addEventListener("touchstart", function (ev) { tip.show(ev.touches[0], html); }, { passive: true });
        });
      });
    }
    draw();
    var w0 = host.clientWidth;
    window.addEventListener("resize", function () { if (host.clientWidth !== w0) { w0 = host.clientWidth; draw(); } });
  })();

  /* ================= S5: query benchmark bars ================= */
  (function () {
    var host = $("qbench"); if (!host) return;
    var groups = [
      { t: "median latency", x: "faster", ex: 0.297, w: 0.079, f: function (v) { return v.toFixed(3) + " ms"; } },
      { t: "99th-percentile latency", x: "faster", ex: 3.312, w: 0.639, f: function (v) { return v.toFixed(2) + " ms"; } },
      { t: "documents fully scored per query (mean)", x: "fewer", ex: 17922, w: 337, f: fmtInt }
    ];
    var tip = tipFor(host.parentNode);
    host.innerHTML = groups.map(function (g) {
      return '<div class="hg"><div class="ht">' + g.t + '</div>' +
        [["scoring every match", g.ex, "ex"], ["block-max WAND", g.w, "w"]].map(function (r) {
          return '<div class="hr" data-tip="' + escH("<b>" + r[0] + "</b><br>" + g.t + ": " + g.f(r[1])) + '"><span class="hl">' + r[0] + '</span><span class="htrack"><span class="hfill ' + r[2] + '" style="--w:' + (r[1] / g.ex * 100).toFixed(2) + '%"></span></span><span class="hv">' + g.f(r[1]) + "</span></div>";
        }).join("") + '<div class="hx">' + (g.ex / g.w).toFixed(1) + "× " + g.x + " with WAND</div></div>";
    }).join("");
    host.querySelectorAll(".hr").forEach(function (r) {
      r.addEventListener("mousemove", function (ev) { tip.show(ev, r.getAttribute("data-tip")); });
      r.addEventListener("mouseleave", tip.hide);
    });
    whileVisible(host, function () { host.classList.add("in"); }, function () {});
  })();

  /* ================= S4: WAND animation ================= */
  (function () {
    var svg = $("wandSvg"); if (!svg) return;
    var playBtn = $("wandPlay"), stepBtn = $("wandStep"), stat = $("wandStat"), msg = $("wandMsg");
    var N = 40, K = 3, X0 = 150, DX = 11.6, ROWY = [52, 102, 152];
    // Pseudo-random postings. A few seeds are dry-run and the one whose run shows the most skipping is kept.
    var defs = [{ t: "the", ub: 0.4, p: 0.7 }, { t: "roman", ub: 1.6, p: 0.28 }, { t: "cathedral", ub: 2.4, p: 0.16 }];
    var terms, totalDocs, heap, theta, scored, done, pivotDoc, timer = null, playing = false, lastKind = "";
    function gen(seed) {
      function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
      terms = defs.map(function (d) {
        var post = [];
        for (var i = 0; i < N; i++) if (rnd() < d.p) post.push({ doc: i, s: +(d.ub * (0.3 + 0.7 * rnd())).toFixed(2), st: "" });
        if (post.length) post[Math.floor(rnd() * post.length)].s = d.ub;
        return { t: d.t, ub: d.ub, post: post, ptr: 0 };
      });
      var all = {}; terms.forEach(function (t) { t.post.forEach(function (p) { all[p.doc] = 1; }); });
      totalDocs = Object.keys(all).length;
    }
    (function pick() {
      var best = 1, bestV = -1;
      for (var sd = 1; sd <= 400; sd++) {
        gen(sd); reset(true);
        var steps = 0, skips = 0, deep = 0;
        while (!done && steps < 40) { step(true); steps++; if (lastKind === "skip") skips++; if (lastKind === "skip2") { skips++; deep = 1; } }
        if (steps > 22 || scored < 7 || totalDocs < 26) continue;
        var v = skips + 4 * deep;
        if (v > bestV) { bestV = v; best = sd; }
      }
      gen(best);
    })();

    function reset(quiet) {
      terms.forEach(function (t) { t.ptr = 0; t.post.forEach(function (p) { p.st = ""; }); });
      heap = []; theta = -1; scored = 0; done = false; pivotDoc = -1;
      if (!quiet) msg.textContent = "Three terms, top 3 results. Until three documents are found, every candidate is scored.";
    }
    function cur(t) { return t.ptr < t.post.length ? t.post[t.ptr].doc : Infinity; }
    function say(quiet, t) { if (!quiet) msg.textContent = t; }
    function step(quiet) {
      if (done) { reset(); render(); return; }
      var live = terms.filter(function (t) { return cur(t) < Infinity; }).sort(function (a, b) { return cur(a) - cur(b); });
      var acc = 0, piv = -1;
      for (var i = 0; i < live.length; i++) { acc += live[i].ub; if (heap.length < K || acc > theta) { piv = i; break; } }
      if (piv < 0) {
        terms.forEach(function (t) { for (; t.ptr < t.post.length; t.ptr++) t.post[t.ptr].st = "skip"; });
        done = true; pivotDoc = -1; lastKind = "stop";
        say(quiet, (live.length ? "Even all remaining terms together (" + acc.toFixed(1) + ") cannot beat θ = " + theta.toFixed(2) + ", so the search stops early." : "Every posting list is finished.") +
          " Scored " + scored + " of " + totalDocs + " matching documents; the top 3 is exact.");
        if (!quiet) render(); return;
      }
      var pd = cur(live[piv]); pivotDoc = pd;
      if (cur(live[0]) === pd) {
        var s = 0, names = [];
        terms.forEach(function (t) { if (cur(t) === pd) { s += t.post[t.ptr].s; t.post[t.ptr].st = "score"; names.push(t.t); t.ptr++; } });
        scored++;
        var wasFull = heap.length >= K, entered = !wasFull || s > theta;
        if (entered) { heap.push({ d: pd, s: s }); heap.sort(function (a, b) { return b.s - a.s; }); if (heap.length > K) heap.pop(); }
        if (heap.length === K) theta = heap[K - 1].s;
        lastKind = "score";
        say(quiet, (!wasFull ? "Fewer than 3 results so far, so doc " + pd + " (" + names.join(", ") + ") is scored: " + s.toFixed(2) + "."
          : "Doc " + pd + " (" + names.join(", ") + ") could beat θ, so it is scored: " + s.toFixed(2) + ". " + (entered ? "It enters the top 3." : "Not enough.")) +
          (heap.length === K && entered ? " θ is now " + theta.toFixed(2) + "." : ""));
      } else {
        var skipped = 0, who = [];
        live.slice(0, piv).forEach(function (t) {
          var n0 = skipped;
          while (cur(t) < pd) { t.post[t.ptr].st = "skip"; t.ptr++; skipped++; }
          if (skipped > n0) who.push(t.t);
        });
        var ubs = live.slice(0, piv).reduce(function (a, t) { return a + t.ub; }, 0);
        lastKind = who.length > 1 ? "skip2" : "skip";
        say(quiet, "A document before " + pd + " can only contain " + who.join(" and ") + ", worth at most " + ubs.toFixed(1) + " ≤ θ = " + theta.toFixed(2) + ". Skip " + skipped + " posting" + (skipped > 1 ? "s" : "") + " without scoring.");
      }
      if (!quiet) render();
    }
    function render() {
      var s = "";
      terms.forEach(function (t, r) {
        var y = ROWY[r];
        s += '<g class="nd"><rect x="10" y="' + (y - 18) + '" width="120" height="36" rx="8"/><text class="t1" x="20" y="' + (y - 2) + '">' + t.t + '</text><text class="t2" x="20" y="' + (y + 12) + '">max ' + t.ub.toFixed(1) + "</text></g>";
        t.post.forEach(function (p, j) {
          var x = X0 + p.doc * DX, c = "pst" + (p.st ? " " + p.st : "") + (j === t.ptr && !done ? " at" : "") + (p.doc === pivotDoc ? " piv" : "");
          s += '<rect class="' + c + '" x="' + x + '" y="' + (y - 9) + '" width="9" height="18" rx="2.5"/>';
        });
      });
      if (pivotDoc >= 0) { var px = X0 + pivotDoc * DX + 4.5; s += '<line class="cursor" x1="' + px + '" x2="' + px + '" y1="24" y2="176"/><text class="t2" x="' + px + '" y="20" text-anchor="middle">doc ' + pivotDoc + "</text>"; }
      for (var d = 0; d < N; d += 5) s += '<text class="t2" x="' + (X0 + d * DX + 4.5) + '" y="188" text-anchor="middle">' + d + "</text>";
      s += '<text class="t2" x="130" y="188" text-anchor="end">doc id</text>';
      s += '<text class="t1" x="10" y="216">top 3:</text>';
      heap.forEach(function (h, i) { s += '<text class="t1" x="' + (64 + i * 104) + '" y="216">doc ' + h.d + ' <tspan class="t2">' + h.s.toFixed(2) + "</tspan></text>"; });
      s += '<text class="t1 theta" x="630" y="216" text-anchor="end">θ = ' + (heap.length < K ? "–" : theta.toFixed(2)) + "</text>";
      svg.innerHTML = s;
      var skippedN = 0, totalP = 0; terms.forEach(function (t) { t.post.forEach(function (p) { totalP++; if (p.st === "skip") skippedN++; }); });
      stat.innerHTML = "scored <b>" + scored + "</b> of " + totalDocs + " docs · skipped <b>" + skippedN + "</b> of " + totalP + " postings";
    }
    function play(on) {
      playing = on; playBtn.textContent = on ? "Pause" : "Play";
      clearInterval(timer); timer = null;
      if (on) timer = setInterval(function () { step(); if (done) { clearInterval(timer); timer = setTimeout(function () { if (playing) { reset(); render(); play(true); } }, 3500); } }, 1300);
    }
    playBtn.addEventListener("click", function () { play(!playing); });
    stepBtn.addEventListener("click", function () { play(false); step(); });
    reset(); render();
    var auto = !reduce;
    whileVisible(svg, function () { if (auto && !playing) play(true); }, function () { if (playing) { play(false); auto = true; } });
    playBtn.addEventListener("click", function () { auto = false; });
  })();

  /* ================= S3: live search (Go engine in WebAssembly) ================= */
  (function () {
    var btn = $("sload"); if (!btn) return;
    var q = $("sq"), out = $("shits"), stat = $("sstat"), chips = $("schips");
    var examples = ["the history of the city", "roman cathedral", "\"world war\" navy", "jazz saxophonist", "volcano eruption", "river NOT dam"];
    chips.innerHTML = examples.map(function (e) { return '<button type="button" disabled>' + escH(e) + "</button>"; }).join("");
    var BASE = "assets/search/", loaded = false;

    function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
    function fetchGz(url, onBytes) {
      return fetch(url).then(function (r) {
        if (!r.ok) throw new Error(url + ": HTTP " + r.status);
        var reader = r.body.getReader(), chunks = [];
        function pump() { return reader.read().then(function (x) { if (x.done) return; chunks.push(x.value); onBytes(x.value.length); return pump(); }); }
        return pump().then(function () { return new Response(new Blob(chunks).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); });
      }).then(function (b) { return new Uint8Array(b); });
    }
    btn.addEventListener("click", function () {
      if (loaded) return;
      if (!("DecompressionStream" in window) || !("WebAssembly" in window)) { stat.textContent = "This browser cannot run the demo (it needs WebAssembly and DecompressionStream)."; return; }
      btn.disabled = true; var got = 0, total = 4.13e6, t0 = performance.now();
      function prog(n) { got += n; btn.textContent = "Downloading " + (got / 1e6).toFixed(1) + " / " + (total / 1e6).toFixed(1) + " MB"; }
      Promise.all([loadScript(BASE + "memfs.js").then(function () { return loadScript(BASE + "wasm_exec.js"); }), fetchGz(BASE + "engine.wasm.gz?v=2", prog), fetchGz(BASE + "index.bin.gz", prog)])
        .then(function (r) {
          btn.textContent = "Starting…";
          window.MemFS.unpack("/index", r[2]);
          var go = new window.Go();
          return WebAssembly.instantiate(r[1], go.importObject).then(function (m) {
            go.run(m.instance);
            return new Promise(function (res, rej) { (function wait() { if (window.miniSearchReady) res(); else if (window.miniSearchError) rej(new Error(window.miniSearchError)); else setTimeout(wait, 10); })(); });
          });
        })
        .then(function () {
          // warm up the JIT so the first timings shown are representative
          ["city history", "music", "\"united states\"", "war river"].forEach(function (w) { window.miniSearch(w, 8); window.miniSearch(w, 8); });
          loaded = true; btn.hidden = true; q.disabled = false;
          chips.querySelectorAll("button").forEach(function (b) { b.disabled = false; });
          stat.textContent = "Engine ready in " + ((performance.now() - t0) / 1000).toFixed(1) + " s. Try a query.";
          q.value = examples[0]; run(); q.focus({ preventScroll: true });
        })
        .catch(function (e) { btn.disabled = false; btn.textContent = "Retry"; stat.textContent = "Could not load the engine: " + e.message; });
    });
    chips.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b || !loaded) return; q.value = b.textContent; run(); });
    var deb; q.addEventListener("input", function () { clearTimeout(deb); deb = setTimeout(run, 120); });

    function words(s) {
      return s.toLowerCase().replace(/\b(and|or|not)\b/g, " ").replace(/-\S+/g, " ").match(/[\p{L}\p{N}]{3,}/gu) || [];
    }
    function highlight(text, ws) {
      var h = escH(text);
      if (!ws.length) return h;
      var re = new RegExp("\\b(" + ws.map(function (w) { return w.slice(0, Math.max(3, w.length - 2)).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|") + ")[\\p{L}\\p{N}]*", "giu");
      return h.replace(re, "<mark>$&</mark>");
    }
    function ms(us) { return us < 1000 ? (us / 1000).toFixed(us < 100 ? 3 : 2) + " ms" : (us / 1000).toFixed(1) + " ms"; }
    function run() {
      var s = q.value.trim();
      if (!s) { out.innerHTML = ""; stat.textContent = "Type a query."; return; }
      var r = JSON.parse(window.miniSearch(s, 8));
      if (r.error) { out.innerHTML = ""; stat.textContent = "Query error: " + r.error; return; }
      var w = r.wand.result, x = r.exhaustive.result, ws = words(s);
      if (!w.hits.length) stat.innerHTML = "No matches.";
      else if (w.profile.strategy !== "wand")
        stat.innerHTML = "<b>" + fmtInt(x.total) + "</b> matching articles in <b>" + ms(r.exhaustive.micros) + "</b>. WAND only handles plain OR queries of words; phrases, AND and NOT score every match.";
      else {
        var n = w.profile.docs_scored, all = x.profile.docs_scored, same = (x.hits || []).map(function (h) { return h.id; }).join() === w.hits.map(function (h) { return h.id; }).join();
        var bar = function (label, v, cls) {
          return '<div class="hr"><span class="hl">' + label + '</span><span class="htrack"><span class="hfill ' + cls + '" style="--w:' + (v / all * 100).toFixed(1) + '%"></span></span><span class="hv">' + fmtInt(v) + " docs</span></div>";
        };
        stat.innerHTML = '<div class="hbars in work"><div class="ht">documents fully scored for this query</div>' +
          bar("scoring every match", all, "ex") + bar("block-max WAND", n, "w") + "</div>" +
          "<p>WAND scored <b>" + Math.round(n / all * 100) + "%</b> of the " + fmtInt(x.total) + " matches" + (all / n >= 1.5 ? " (" + (all / n).toFixed(1) + "× fewer)" : "") +
          (same ? " and returned the same top " + w.hits.length + "." : ".") +
          ' <span class="k">Time on your device: ' + ms(r.wand.micros) + " vs " + ms(r.exhaustive.micros) + ".</span></p>";
      }
      out.innerHTML = w.hits.map(function (h) {
        return '<li><div class="ht"><a href="https://en.wikipedia.org/?curid=' + encodeURIComponent(h.id) + '" target="_blank" rel="noopener">' + escH(h.title) + '</a><span class="hs">' + h.score.toFixed(2) + '</span></div><div class="hsn">' + highlight(h.snippet || "", ws) + "</div></li>";
      }).join("");
    }
  })();
})();

/* ================= S2: a recorded crash of the real cluster, replayed ================= */
(function () {
  "use strict";
  var C = window.CHAOS, host = document.getElementById("crashTl");
  if (!C || !host) return;
  var NS = "http://www.w3.org/2000/svg";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function fmt(n) { return Math.round(n).toLocaleString("en-US"); }
  var S = C.summary;
  document.getElementById("crashSum").innerHTML =
    "<b>" + (S.leader_kills + S.follower_kills) + "</b> broker crashes (" + S.leader_kills + " leaders, " + S.follower_kills + " followers) under load · <b>" +
    fmt(S.acked_writes) + "</b> acknowledged writes · <b>" + S.lost_acked_writes + "</b> lost · replica logs " + (S.replica_logs_byte_identical ? "<b>byte-identical</b> at the end" : "differ");

  var seg = document.getElementById("crashSeg"), playBtn = document.getElementById("crashPlay"), cur = 0, raf = 0;
  seg.innerHTML = C.shown.map(function (t, i) { return '<button type="button" data-i="' + i + '"' + (i ? "" : ' class="on"') + ">" + t.label + "</button>"; }).join("");
  seg.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    seg.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
    cur = +b.getAttribute("data-i"); draw(true);
  });
  playBtn.addEventListener("click", function () { draw(true); });

  var W = 640, H = 262, X0 = 118, X1 = 628;
  function draw(animate) {
    cancelAnimationFrame(raf);
    var t = C.shown[cur], bms = t.bucket_ms, nb = t.acks_per_bucket.length;
    var tMin = t.bucket_start_ms, tMax = Math.max(tMin + nb * bms, t.rejoin_isr_ms + 200);
    var sx = function (ms) { return X0 + (ms - tMin) / (tMax - tMin) * (X1 - X0); };
    var rates = t.acks_per_bucket.map(function (n) { return n * 1000 / bms; });
    var rMax = Math.max.apply(null, rates), mag = Math.pow(10, Math.floor(Math.log10(rMax || 1))), top = [1, 2, 2.5, 5, 10].map(function (k) { return k * mag; }).filter(function (v) { return v >= rMax; })[0];
    var ty0 = 50, ty1 = 126;
    var s = "";
    // throughput bars
    s += '<g class="axis"><line x1="' + X0 + '" x2="' + X1 + '" y1="' + ty1 + '" y2="' + ty1 + '"/>' +
      '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + ty0 + '" y2="' + ty0 + '" style="stroke-dasharray:2 3"/><text x="' + (X0 - 8) + '" y="' + (ty0 + 4) + '" text-anchor="end">' + (top >= 1000 ? top / 1000 + "k" : top) + '/s</text><text x="' + (X0 - 8) + '" y="' + (ty1 + 4) + '" text-anchor="end">0</text></g>';
    s += '<text class="t1" x="4" y="' + (ty0 + 30) + '">acknowledged</text><text class="t1" x="4" y="' + (ty0 + 44) + '">writes</text>';
    s += '<g class="clip">';
    rates.forEach(function (r, i) {
      if (!r) return;
      var x = sx(tMin + i * bms) + 0.5, w = Math.max(1, sx(tMin + (i + 1) * bms) - sx(tMin + i * bms) - 1), h = r / top * (ty1 - ty0);
      s += '<rect class="tbar" x="' + x.toFixed(1) + '" y="' + (ty1 - h).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="1"/>';
    });
    // broker lanes
    var cuts = [tMin, 0, t.restart_ms, t.rejoin_isr_ms, tMax];
    t.states.forEach(function (st) { if (st.ms > 0) cuts.push(st.ms); });
    cuts = cuts.filter(function (v, i, a) { return v >= tMin && v <= tMax && a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
    function stateAt(b, ms) {
      if (b === t.killed && ms >= 0 && ms < t.restart_ms) return "down";
      if (b === t.killed && ms >= t.restart_ms && ms < t.rejoin_isr_ms) return "catch";
      var st = t.states[0];
      t.states.forEach(function (x) { if (x.ms <= ms) st = x; });
      if (st.leader === b) return "lead";
      return st.isr.indexOf(b) >= 0 ? "isr" : "out";
    }
    [1, 2, 3].forEach(function (b, r) {
      var y = 144 + r * 30;
      for (var i = 0; i + 1 < cuts.length; i++) {
        var a = cuts[i], z = cuts[i + 1], k = stateAt(b, (a + z) / 2), x = sx(a), w = sx(z) - x;
        if (w <= 0) continue;
        s += '<rect class="lane ' + k + '" x="' + (x + 0.5).toFixed(1) + '" y="' + y + '" width="' + Math.max(0, w - 1).toFixed(1) + '" height="20" rx="3"/>';
        if (w > 46) s += '<text class="lt ' + k + '" x="' + (x + 6).toFixed(1) + '" y="' + (y + 14) + '">' + { lead: "leader", isr: "in sync", out: "out of ISR", down: "down", catch: "catching up" }[k] + "</text>";
      }
    });
    s += "</g>";
    [1, 2, 3].forEach(function (b, r) { s += '<text class="t1" x="4" y="' + (158 + r * 30) + '">broker ' + b + "</text>"; });
    // events
    var ev = [{ ms: 0, l: "kill " + (t.kind === "leader" ? "leader " : "follower ") + t.killed }];
    if (t.leader_change_ms && t.kind === "leader") ev.push({ ms: t.leader_change_ms, l: "broker " + t.new_leader + " elected" });
    else { var shrink = t.states.filter(function (x) { return x.ms > 0 && x.isr.indexOf(t.killed) < 0; })[0]; if (shrink) ev.push({ ms: shrink.ms, l: "ISR shrinks" }); }
    ev.push({ ms: t.first_ack_after_kill_ms, l: "writes resume" });
    ev.push({ ms: t.restart_ms, l: "restart" });
    if (t.truncated_records) ev.push({ ms: t.truncate_ms, l: "truncates " + t.truncated_records });
    ev.push({ ms: t.rejoin_isr_ms, l: "back in ISR" });
    var rowEnd = [-1e9, -1e9, -1e9], nums = "①②③④⑤⑥⑦", list = "";
    ev.forEach(function (e, i) {
      var x = sx(e.ms), row = 0;
      while (row < 2 && x - 8 < rowEnd[row] + 3) row++;
      rowEnd[row] = x + 8;
      var ly = 12 + row * 13;
      s += '<g class="ev" data-ms="' + e.ms + '"><line x1="' + x + '" x2="' + x + '" y1="' + (ly + 4) + '" y2="232"/><text class="evn" x="' + x + '" y="' + (ly + 3) + '" text-anchor="middle">' + nums[i] + "</text></g>";
      list += '<li data-ms="' + e.ms + '"><span class="evn">' + nums[i] + '</span><span class="evt">' + (e.ms >= 0 ? "+" : "") + Math.round(e.ms) + " ms</span>" + e.l + "</li>";
    });
    // time axis
    s += '<g class="axis">';
    s += '<line x1="' + X0 + '" x2="' + X1 + '" y1="236" y2="236"/>';
    for (var tk = Math.ceil(tMin / 500) * 500; tk <= tMax; tk += 500) s += '<line x1="' + sx(tk) + '" x2="' + sx(tk) + '" y1="236" y2="240"/><text x="' + sx(tk) + '" y="254" text-anchor="' + (sx(tk) > X1 - 24 ? "end" : "middle") + '">' + (tk > 0 ? "+" : "") + tk + " ms</text>";
    s += "</g>";
    s += '<line class="playhead" x1="' + X0 + '" x2="' + X0 + '" y1="40" y2="234"/>';
    s += '<rect class="hit" x="' + X0 + '" y="40" width="' + (X1 - X0) + '" height="196" fill="transparent"/>';
    host.innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Recorded timeline of a broker crash: writes per second and each broker\'s role over time"><defs><clipPath id="crashClip"><rect id="crashClipR" x="0" y="0" width="' + W + '" height="' + H + '"/></clipPath></defs>' + s + "</svg>";
    document.getElementById("crashEvents").innerHTML = list;
    var lis = document.querySelectorAll("#crashEvents li");
    var svg = host.firstChild, clipR = svg.querySelector("#crashClipR"), clipG = svg.querySelector(".clip"), ph = svg.querySelector(".playhead"), evs = svg.querySelectorAll(".ev");
    clipG.setAttribute("clip-path", "url(#crashClip)");
    function at(ms) {
      var x = sx(ms);
      clipR.setAttribute("width", x);
      ph.setAttribute("x1", x); ph.setAttribute("x2", x);
      evs.forEach(function (g) { g.classList.toggle("on", +g.getAttribute("data-ms") <= ms); });
      lis.forEach(function (g) { g.classList.toggle("on", +g.getAttribute("data-ms") <= ms); });
    }
    if (!animate || reduce) { at(tMax); ph.style.display = "none"; }
    else {
      var span = tMax - tMin, dur = span * 1.6, t0 = performance.now();
      (function frame(now) {
        var k = Math.min(1, (now - t0) / dur);
        at(tMin + k * span);
        if (k < 1) raf = requestAnimationFrame(frame); else ph.style.display = "none";
      })(t0);
    }
    // hover: time and write rate
    var tip = document.getElementById("crashTip");
    svg.querySelector(".hit").addEventListener("mousemove", function (ev) {
      var r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) * W / r.width, ms = tMin + (x - X0) / (X1 - X0) * (tMax - tMin);
      var i = Math.floor((ms - tMin) / bms), rate = rates[i] || 0;
      tip.innerHTML = '<span class="k">t =</span> ' + (ms >= 0 ? "+" : "") + Math.round(ms) + " ms<br>" + fmt(rate) + " writes/s<br>" +
        [1, 2, 3].map(function (b) { return "broker " + b + ": " + { lead: "leader", isr: "in sync", out: "out of ISR", down: "down", catch: "catching up" }[stateAt(b, ms)]; }).join("<br>");
      tip.style.display = "block";
      var pr = host.closest(".plot").getBoundingClientRect(), tx = ev.clientX - pr.left + 14;
      if (tx + tip.offsetWidth > pr.width - 4) tx = ev.clientX - pr.left - tip.offsetWidth - 14;
      tip.style.left = Math.max(4, tx) + "px"; tip.style.top = (ev.clientY - pr.top + 14) + "px";
    });
    svg.querySelector(".hit").addEventListener("mouseleave", function () { tip.style.display = "none"; });
  }

  // every crash: time until writes resumed
  (function () {
    var dh = document.getElementById("crashDots"); if (!dh) return;
    var tip = document.getElementById("crashTip");
    var xs = C.all.map(function (a) { return a[1]; }), lo = Math.floor((Math.min.apply(null, xs) - 20) / 50) * 50, hi = Math.ceil((Math.max.apply(null, xs) + 20) / 50) * 50;
    var w = 640, h = 92, x0 = 118, x1 = 628, sx = function (v) { return x0 + (v - lo) / (hi - lo) * (x1 - x0); };
    var s = '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Time until writes resumed for every crash">';
    s += '<g class="axis"><line x1="' + x0 + '" x2="' + x1 + '" y1="66" y2="66"/>';
    for (var v = lo; v <= hi; v += 50) if (v % 100 === 0) s += '<text x="' + sx(v) + '" y="80" text-anchor="' + (sx(v) > x1 - 24 ? "end" : "middle") + '">' + v + " ms</text>";
    s += "</g>";
    s += '<text class="t1" x="4" y="24">leader</text><text class="t1" x="4" y="50">follower</text>';
    C.all.forEach(function (a, i) {
      var y = a[0] === "l" ? 20 : 46, jitter = ((i * 37) % 11 - 5) * 0.9;
      s += '<circle class="cd ' + (a[0] === "l" ? "l" : "f") + (a[2] ? " tr" : "") + '" cx="' + sx(a[1]).toFixed(1) + '" cy="' + (y + jitter).toFixed(1) + '" r="3.6" data-i="' + i + '"/>';
    });
    s += "</svg>";
    dh.innerHTML = s;
    dh.addEventListener("mousemove", function (ev) {
      var c = ev.target.closest("circle"); if (!c) { tip.style.display = "none"; return; }
      var a = C.all[+c.getAttribute("data-i")];
      tip.innerHTML = "crash #" + (+c.getAttribute("data-i") + 1) + " (" + (a[0] === "l" ? "leader" : "follower") + ")<br>writes resumed after <b>" + a[1] + " ms</b>" +
        (a[2] ? "<br>restarted broker truncated " + a[2] + " record" + (a[2] > 1 ? "s" : "") : "") + "<br>back in sync " + a[3] + " ms after restart";
      tip.style.display = "block";
      var pr = dh.closest(".plot").getBoundingClientRect(), tx = ev.clientX - pr.left + 14;
      if (tx + tip.offsetWidth > pr.width - 4) tx = ev.clientX - pr.left - tip.offsetWidth - 14;
      tip.style.left = Math.max(4, tx) + "px"; tip.style.top = (ev.clientY - pr.top + 14) + "px";
    });
    dh.addEventListener("mouseleave", function () { tip.style.display = "none"; });
  })();

  draw(false);
  var played = false;
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting && !played) { played = true; draw(true); } });
  }, { threshold: 0.4 }).observe(host);
})();
