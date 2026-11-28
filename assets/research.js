// Interactive and animated figures for the Research section and the page header.
// Numbers come from the official results tables in the papers; no author information is shown.
(function () {
  var NS = "http://www.w3.org/2000/svg";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- reveal on scroll, and start figure animations only when visible ---------- */
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      if (e.target._onShow) { e.target._onShow(); e.target._onShow = null; }
      io.unobserve(e.target);
    });
  }, { threshold: 0.15 }) : null;
  function onShow(node, fn) {
    if (fn) node._onShow = fn;
    if (io && !reduce) io.observe(node); else { node.classList.add("in"); if (fn) fn(); }
  }
  document.querySelectorAll(".reveal").forEach(function (n) { onShow(n); });

  /* ---------- reading progress bar ---------- */
  var bar = document.getElementById("progress");
  if (bar) {
    var upd = function () {
      var h = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, scrollY / h) : 0) + ")";
    };
    addEventListener("scroll", upd, { passive: true }); addEventListener("resize", upd); upd();
  }

  /* ---------- side navigation: highlight the section in view ---------- */
  (function () {
    var links = document.querySelectorAll(".side-nav a");
    if (!links.length || !("IntersectionObserver" in window)) return;
    var map = {};
    links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var obs = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove("on"); });
        if (map[e.target.id]) map[e.target.id].classList.add("on");
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    Object.keys(map).forEach(function (id) { var n = document.getElementById(id); if (n) obs.observe(n); });
  })();

  /* ---------- header: hover a word to see a toy attention pattern ---------- */
  (function () {
    var host = document.getElementById("tagline");
    if (!host) return;
    var words = host.textContent.trim().split(/\s+/);
    host.innerHTML = words.map(function (w, i) { return '<span class="w" data-i="' + i + '">' + esc(w) + "</span>"; }).join(" ");
    var svg = el("svg", { "class": "attn", "aria-hidden": "true" }, host);
    var spans = host.querySelectorAll(".w");
    // Content words attend to each other more strongly; nearby words a little. A toy, not a trained model.
    var stop = /^(i|and|the|a|of|to|for|build|measure:?)$/i;
    function weights(i) {
      var raw = [], sum = 0;
      for (var j = 0; j < words.length; j++) {
        if (j === i) { raw.push(0); continue; }
        var s = Math.exp(-Math.abs(i - j) / 4) * 0.6 + (stop.test(words[j]) ? 0 : 1) * (stop.test(words[i]) ? 0.3 : 1) * (0.55 + 0.45 * Math.cos(i * 1.3 + j * 2.1));
        s = Math.exp(3 * s); raw.push(s); sum += s;
      }
      return raw.map(function (v) { return v / sum; });
    }
    function draw(i) {
      svg.innerHTML = "";
      var hr = host.getBoundingClientRect();
      svg.setAttribute("width", hr.width); svg.setAttribute("height", hr.height);
      var a = spans[i].getBoundingClientRect(), ax = a.left + a.width / 2 - hr.left, ay = a.top - hr.top + 4;
      var w = weights(i), mx = Math.max.apply(null, w);
      spans.forEach(function (s, j) {
        s.classList.toggle("q", j === i);
        s.style.setProperty("--a", j === i ? 1 : (w[j] / mx).toFixed(2));
        if (j === i || w[j] / mx < 0.08) return;
        var b = s.getBoundingClientRect(), bx = b.left + b.width / 2 - hr.left, by = b.top - hr.top + 4;
        var lift = 8 + Math.min(22, Math.abs(bx - ax) * 0.08 + Math.abs(by - ay) * 0.2);
        var p = el("path", { d: "M" + ax + "," + ay + " C" + ax + "," + (Math.min(ay, by) - lift) + " " + bx + "," + (Math.min(ay, by) - lift) + " " + bx + "," + by,
          style: "stroke-width:" + (0.6 + 3.2 * w[j] / mx).toFixed(2) + ";opacity:" + (0.15 + 0.85 * w[j] / mx).toFixed(2) }, svg);
        if (!reduce) { var L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.getBoundingClientRect(); p.style.transition = "stroke-dashoffset .45s ease-out"; p.style.strokeDashoffset = 0; }
      });
      host.classList.add("active");
    }
    function clear() { svg.innerHTML = ""; host.classList.remove("active"); spans.forEach(function (s) { s.classList.remove("q"); s.style.removeProperty("--a"); }); }
    host.addEventListener("mouseover", function (e) { if (e.target.classList.contains("w")) draw(+e.target.dataset.i); });
    host.addEventListener("click", function (e) { if (e.target.classList.contains("w")) draw(+e.target.dataset.i); });
    host.addEventListener("mouseleave", clear);
    // A one-time demo so visitors notice it.
    if (!reduce) setTimeout(function () { var k = words.indexOf("reasoning,"); if (k < 0) k = 5; draw(k); setTimeout(clear, 2200); }, 900);
  })();

  /* ---------- stat tiles: count up ---------- */
  document.querySelectorAll("[data-count]").forEach(function (n) {
    var to = parseFloat(n.dataset.count), dec = (n.dataset.count.split(".")[1] || "").length, suf = n.dataset.suffix || "";
    n.textContent = to.toFixed(dec) + suf;
    if (reduce) return;
    onShow(n.closest(".stat-tile") || n, function () {
      var t0 = performance.now(), from = parseFloat(n.dataset.from || 0);
      (function step(t) {
        var k = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - k, 3);
        n.textContent = (from + (to - from) * e).toFixed(dec) + suf;
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    });
  });

  /* ---------- R1: TRECVID VQA, three ways to fill ten slots ---------- */
  (function () {
    var host = document.getElementById("vqaRows");
    if (!host) return;
    // Question Q_ID 1208, official per-answer METEOR against the human reference (paper, Table 4).
    var S = {
      para: { label: "Paraphrases of one answer", rows: [
        ["The man rests his head on the bowl.", .473], ["The man rests his head upon the bowl.", .185], ["On the bowl, the man rests his head.", .273],
        ["The man's head rests on the bowl.", .465], ["The man's head is resting on the bowl.", .456], ["The man places his head on the bowl.", .584],
        ["The man's head is on the bowl.", .465], ["The man's head is leaning on the bowl.", .456], ["The man lays his head on the bowl.", .473],
        ["The bowl holds the man's head.", .185]], note: "One idea, reworded ten ways. Each rewording is another chance to match the reference's words." },
      varied: { label: "Varied answers", rows: [
        ["The man rests his head on the bowl.", .473], ["The man rests his head on a bowl.", .278], ["The man rests his head on the toilet.", .694],
        ["The man leans his head against the toilet.", .473], ["The man puts his head on the toilet bowl.", .682], ["The man leans his head on the toilet's rim.", .658],
        ["The man leans his head on the toilet's surface.", .658], ["The man rests his head on the toilet's edge.", .658], ["The man leans his head on the toilet's side.", .658],
        ["The man puts his head on the toilet's edge.", .658]], note: "Sampled answers find a second hypothesis, “toilet”, which matches the reference better: the best of ten rises." },
      copies: { label: "Near-copies (a probe)", rows: [
        ["The man rests his head on the bowl.", .473], ["Then The man rests his head on the bowl.", .465], ["So The man …", .465], ["Here The man …", .465],
        ["Basically The man …", .465], ["Indeed The man …", .465], ["Clearly The man …", .465], ["Actually The man …", .465],
        ["Essentially The man …", .465], ["Evidently The man …", .465]], note: "The same answer with a filler word in front. It adds no information, yet keeps the ten-answer average close to the first answer's score." }
    };
    var MAX = 0.75;
    host.innerHTML = S.para.rows.map(function (r, i) {
      return '<div class="vrow"><span class="rk">' + (i + 1) + '</span><span class="ans"></span><span class="track"><span class="fill"></span></span><span class="sc"></span></div>';
    }).join("");
    var rows = host.querySelectorAll(".vrow"), meanL = document.getElementById("vqaMean"), bestL = document.getElementById("vqaBest");
    var meanV = document.getElementById("vqaMeanV"), bestV = document.getElementById("vqaBestV"), note = document.getElementById("vqaNote");
    function set(k) {
      var s = S[k], sum = 0, best = 0;
      document.querySelectorAll("#vqaSeg button").forEach(function (b) { b.classList.toggle("on", b.dataset.k === k); });
      s.rows.forEach(function (r, i) {
        sum += r[1]; best = Math.max(best, r[1]);
        var row = rows[i];
        row.querySelector(".ans").textContent = r[0];
        row.querySelector(".sc").textContent = r[1].toFixed(3);
        var f = row.querySelector(".fill");
        f.style.transitionDelay = reduce ? "0s" : (i * 45) + "ms";
        f.style.width = (r[1] / MAX * 100) + "%";
      });
      var mean = sum / 10;
      s.rows.forEach(function (r, i) { rows[i].classList.toggle("top", r[1] === best); });
      place();
      meanL.style.left = (mean / MAX * 100) + "%"; bestL.style.left = (best / MAX * 100) + "%";
      meanV.textContent = mean.toFixed(2); bestV.textContent = best.toFixed(2);
      note.textContent = s.note;
    }
    function place() {  // align the mean/best lines with the bar column
      var tr = rows[0].querySelector(".track"), lines = meanL.parentNode;
      lines.style.left = tr.offsetLeft + "px"; lines.style.width = tr.offsetWidth + "px";
    }
    addEventListener("resize", place);
    document.getElementById("vqaSeg").addEventListener("click", function (e) { if (e.target.dataset.k) set(e.target.dataset.k); });
    var fig = document.getElementById("fig-vqa");
    rows.forEach(function (r) { r.querySelector(".fill").style.width = "0%"; });
    onShow(fig, function () { set("para"); });
    if (reduce) set("para");
  })();

  /* ---------- R2a: TREC RAG pipeline, animated ---------- */
  (function () {
    var host = document.getElementById("ragPipe");
    if (!host) return;
    var svg = el("svg", { viewBox: "0 0 640 250", role: "img", "aria-label": "Retrieval pipeline: a narrative becomes four queries, which are searched with BM25, fused, reranked in three stages, and cut to a chosen depth; an evidence check can trigger follow-up searches." }, host);
    var wiresG = el("g", {}, svg);
    function box(x, y, w, h, t1, t2, cls) {
      var g = el("g", { "class": "nd " + (cls || "") }, svg);
      el("rect", { x: x, y: y, width: w, height: h, rx: 8 }, g);
      el("text", { x: x + w / 2, y: y + h / 2 + (t2 ? -3 : 4), "text-anchor": "middle", "class": "t1" }, g, t1);
      if (t2) el("text", { x: x + w / 2, y: y + h / 2 + 12, "text-anchor": "middle", "class": "t2" }, g, t2);
      return g;
    }
    var Q = [["original narrative", 44], ["compressed query", 88], ["facet queries", 132], ["hypothetical answer", 176]];
    var paths = [];
    box(8, 100, 82, 46, "narrative", "multi-part need", "src");
    Q.forEach(function (q) {
      box(118, q[1] - 13, 120, 26, q[0], null, "chip");
      paths.push("M90,123 C104,123 104," + q[1] + " 118," + q[1] + " L238," + q[1] + " C252," + q[1] + " 252,123 266,123");
    });
    box(266, 100, 62, 46, "BM25", "search");
    box(352, 100, 70, 46, "fusion", "RRF");
    // reranking funnel
    var fg = el("g", { "class": "nd funnel" }, svg);
    el("path", { d: "M446,70 L556,92 L556,154 L446,176 Z" }, fg);
    [["dense", "1,000", 99], ["pointwise", "300", 127], ["listwise", "30", 155]].forEach(function (r) {
      el("text", { x: 454, y: r[2], "class": "t2" }, fg, r[0]);
      el("text", { x: 548, y: r[2], "text-anchor": "end", "class": "t1 num" }, fg, r[1]);
    });
    el("text", { x: 501, y: 62, "text-anchor": "middle", "class": "t2" }, fg, "reranking cascade");
    box(568, 100, 68, 46, "LLM picks", "depth k", "out");
    // evidence loop (hybrid run)
    el("path", { d: "M387,100 C387,20 297,20 297,100", "class": "loop", "marker-end": "url(#arr)" }, svg);
    var lt = el("text", { x: 342, y: 26, "text-anchor": "middle", "class": "t2 loopt" }, svg, "evidence check → follow-up searches");
    var defs = el("defs", {}, svg), m = el("marker", { id: "arr", viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto" }, defs);
    el("path", { d: "M0,0 L10,5 L0,10 Z", "class": "arrhead" }, m);
    var main = "M266,123 L352,123 M422,123 L446,123 M556,123 L568,123";
    el("path", { d: main, "class": "wire" }, wiresG);
    paths.forEach(function (p) { el("path", { d: p, "class": "wire" }, wiresG); });
    if (reduce) return;
    // particles: each query sends documents through the pipeline
    var full = paths.map(function (p) { return p + " L352,123 L446,123 L556,123 L568,123"; });
    var dots = el("g", { "class": "dots" }, null); svg.insertBefore(dots, wiresG.nextSibling);
    full.forEach(function (p, i) {
      for (var k = 0; k < 2; k++) {
        var c = el("circle", { r: 3.6, "class": "dot q" + i }, dots);
        var a = el("animateMotion", { dur: "4.2s", repeatCount: "indefinite", begin: (-(i * 1.05 + k * 2.1)) + "s", path: p, keyTimes: "0;1", calcMode: "linear" }, c);
      }
    });
    var lc = el("circle", { r: 3, "class": "dot loopdot" }, svg);
    el("animateMotion", { dur: "3s", repeatCount: "indefinite", begin: "-1s", path: "M387,100 C387,20 297,20 297,100" }, lc);
    svg.pauseAnimations && svg.pauseAnimations();
    onShow(document.getElementById("fig-rag"), function () { svg.unpauseAnimations && svg.unpauseAnimations(); });
  })();

  /* ---------- R2b: precision vs coverage scatter ---------- */
  (function () {
    var host = document.getElementById("ragScatter");
    if (!host) return;
    // Paper Table 2: precision (82 narratives), manual nugget gain and mean documents returned (25 narratives with nugget judgments).
    var R = [
      ["bge_gemma-rankzephyr", .6683, .6707, 13.8], ["bge-rankvicuna", .6136, .6182, 12.7], ["bge-rankzephyr", .6039, .5911, 11.2],
      ["contextual-zephyr", .6811, .7258, 13.4], ["jina-rankzephyr", .6098, .6402, 12.0], ["monot5-rankvicuna", .5507, .6298, 12.1],
      ["monot5-rankzephyr", .5813, .6082, 13.5], ["local-hybrid-fusion", .5192, .8511, 40.2]];
    var tip = document.createElement("div"); tip.className = "tip"; host.parentNode.appendChild(tip);
    function render() {
      host.innerHTML = "";
      var W = Math.max(300, host.clientWidth), H = 260, m = { l: 48, r: 16, t: 14, b: 40 };
      var sx = function (v) { return m.l + (v - 0.5) / 0.2 * (W - m.l - m.r); }, sy = function (v) { return H - m.b - (v - 0.55) / 0.35 * (H - m.t - m.b); };
      var svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Precision against nugget coverage for eight retrieval runs" }, host);
      var ax = el("g", { "class": "axis" }, svg), gr = el("g", { "class": "grid" }, svg);
      [0.5, 0.55, 0.6, 0.65, 0.7].forEach(function (t) { el("line", { x1: sx(t), x2: sx(t), y1: m.t, y2: H - m.b }, gr); el("text", { x: sx(t), y: H - m.b + 16, "text-anchor": "middle" }, ax, t.toFixed(2)); });
      [0.6, 0.7, 0.8, 0.9].forEach(function (t) { el("line", { x1: m.l, x2: W - m.r, y1: sy(t), y2: sy(t) }, gr); el("text", { x: m.l - 8, y: sy(t) + 4, "text-anchor": "end" }, ax, t.toFixed(1)); });
      el("text", { x: (m.l + W - m.r) / 2, y: H - 4, "text-anchor": "middle" }, ax, W < 520 ? "precision →" : "precision: share of returned documents that are relevant →");
      el("text", { x: 0, y: 0, "text-anchor": "middle", transform: "translate(12," + (m.t + H - m.b) / 2 + ") rotate(-90)" }, ax, "facts covered →");
      var g = el("g", {}, svg), dots = [];
      R.forEach(function (r, i) {
        var hy = r[0] === "local-hybrid-fusion", best = r[0] === "contextual-zephyr";
        var c = el("circle", { cx: sx(r[1]), cy: sy(r[2]), r: 0, "class": "sdot" + (hy ? " hy" : best ? " best" : "") }, g);
        c.style.transition = reduce ? "none" : "r .6s cubic-bezier(.2,.8,.2,1.3) " + (i * 70) + "ms";
        dots.push([c, 4 + Math.sqrt(r[3]) * 2.1, r]);
        if (hy || best) {
          var t = el("text", { x: sx(r[1]) + (hy ? 18 : -10), y: sy(r[2]) + (hy ? 4 : -14), "text-anchor": hy ? "start" : "end", "class": "slab" }, g,
            hy ? "iterative hybrid · 40 docs" : "most precise · 13 docs");
        }
      });
      var show = function () { dots.forEach(function (d) { d[0].setAttribute("r", d[1]); }); };
      if (host._shown || reduce) show(); else onShow(document.getElementById("fig-rag2"), function () { host._shown = true; show(); });
      svg.addEventListener("mousemove", function (ev) {
        var rr = svg.getBoundingClientRect(), k = W / rr.width, px = (ev.clientX - rr.left) * k, py = (ev.clientY - rr.top) * k, best = null, bd = 30;
        dots.forEach(function (d) { var dd = Math.hypot(+d[0].getAttribute("cx") - px, +d[0].getAttribute("cy") - py); if (dd < bd) { bd = dd; best = d[2]; } });
        if (!best) { tip.style.display = "none"; return; }
        tip.innerHTML = '<div class="k">' + best[0] + "</div>precision " + best[1].toFixed(3) + "<br>nugget gain " + best[2].toFixed(3) + "<br>" + best[3] + " documents per question";
        tip.style.display = "block";
        var hb = host.parentNode.getBoundingClientRect(), tx = ev.clientX - hb.left + 14;
        if (tx + tip.offsetWidth > hb.width) tx = ev.clientX - hb.left - tip.offsetWidth - 14;
        tip.style.left = tx + "px"; tip.style.top = (ev.clientY - hb.top + 12) + "px";
      });
      svg.addEventListener("mouseleave", function () { tip.style.display = "none"; });
    }
    render();
    var w0 = host.clientWidth; addEventListener("resize", function () { if (host.clientWidth !== w0) { w0 = host.clientWidth; render(); } });
  })();

  /* ---------- R3: thesis, two-branch video model, animated ---------- */
  (function () {
    var host = document.getElementById("thesisAnim");
    if (!host) return;
    var svg = el("svg", { viewBox: "0 0 640 240", role: "img", "aria-label": "A video clip feeds two branches: a (2+1)D CNN and a Transformer over tubelet tokens. Their features are concatenated and classified." }, host);
    // video frames
    var fr = el("g", { "class": "frames" }, svg);
    for (var i = 3; i >= 0; i--) {
      var g = el("g", { "class": "frame f" + i, transform: "translate(" + (14 + i * 9) + "," + (78 - i * 7) + ")" }, fr);
      el("rect", { width: 70, height: 52, rx: 4 }, g);
      el("circle", { cx: 22 + i * 7, cy: 22, r: 6, "class": "fig" }, g);
      el("line", { x1: 22 + i * 7, y1: 28, x2: 22 + i * 7 - 4 + i * 3, y2: 44, "class": "figl" }, g);
      el("line", { x1: 8, y1: 46, x2: 62, y2: 46, "class": "ground" }, g);
    }
    el("text", { x: 58, y: 166, "text-anchor": "middle", "class": "t2" }, svg, "video clip");
    // top branch: (2+1)D CNN blocks
    el("text", { x: 250, y: 26, "text-anchor": "middle", "class": "t1 br" }, svg, "(2+1)D CNN · local appearance & motion");
    [0, 1, 2, 3].forEach(function (k) {
      var x = 168 + k * 46, h = 46 - k * 7, y = 62 - h / 2;
      var g = el("g", { "class": "cube c" + k }, svg);
      el("path", { d: "M" + x + "," + y + " l10,-8 h26 l-10,8 Z", "class": "top" }, g);
      el("path", { d: "M" + (x + 26) + "," + y + " l10,-8 v" + h + " l-10,8 Z", "class": "side" }, g);
      el("rect", { x: x, y: y, width: 26, height: h, "class": "front" }, g);
    });
    // bottom branch: tubelets -> tokens -> transformer
    el("text", { x: 300, y: 228, "text-anchor": "middle", "class": "t1 br" }, svg, "Transformer over tubelet tokens · long-range context");
    var tok = el("g", { "class": "tokens" }, svg);
    for (var t = 0; t < 8; t++) {
      el("rect", { x: 160 + t * 24, y: 168, width: 18, height: 18, rx: 4, "class": "tok t" + t, style: "animation-delay:" + (t * 0.12) + "s" }, tok);
    }
    var arcs = el("g", { "class": "tarcs" }, svg);
    [[0, 5], [1, 3], [2, 7], [4, 6], [0, 7], [3, 6]].forEach(function (p, k) {
      var x1 = 169 + p[0] * 24, x2 = 169 + p[1] * 24, h = 14 + (p[1] - p[0]) * 5;
      el("path", { d: "M" + x1 + ",166 C" + x1 + "," + (166 - h) + " " + x2 + "," + (166 - h) + " " + x2 + ",166", style: "animation-delay:" + (1 + k * 0.25) + "s" }, arcs);
    });
    var tb = el("g", { "class": "nd" }, svg);
    el("rect", { x: 368, y: 156, width: 84, height: 42, rx: 8 }, tb);
    el("text", { x: 410, y: 174, "text-anchor": "middle", "class": "t1" }, tb, "self-");
    el("text", { x: 410, y: 189, "text-anchor": "middle", "class": "t1" }, tb, "attention");
    // fusion and output
    var fu = el("g", { "class": "nd fuse" }, svg);
    el("rect", { x: 486, y: 96, width: 62, height: 46, rx: 8 }, fu);
    el("text", { x: 517, y: 116, "text-anchor": "middle", "class": "t1" }, fu, "concat");
    el("text", { x: 517, y: 131, "text-anchor": "middle", "class": "t2" }, fu, "+ classify");
    var outT = el("text", { x: 568, y: 124, "class": "t1 outlabel" }, svg, "“diving”");
    var wires = ["M104,100 C130,100 140,62 168,62", "M352,62 C430,62 450,110 486,110", "M104,112 C130,112 130,177 160,177", "M352,177 L368,177", "M452,177 C470,177 470,128 486,128", "M548,119 L562,119"];
    var wg = el("g", {}, null); svg.insertBefore(wg, svg.firstChild);
    wires.forEach(function (d) { el("path", { d: d, "class": "wire" }, wg); });
    if (reduce) return;
    var dots = el("g", { "class": "dots" }, null); svg.insertBefore(dots, wg.nextSibling);
    [["M104,100 C130,100 140,62 168,62 L352,62 C430,62 450,110 486,110 L548,119 L562,119", "q0"],
     ["M104,112 C130,112 130,177 160,177 L368,177 L452,177 C470,177 470,128 486,128 L548,119 L562,119", "q2"]].forEach(function (p, i) {
      for (var k = 0; k < 3; k++) {
        var c = el("circle", { r: 3.6, "class": "dot " + p[1] }, dots);
        el("animateMotion", { dur: "3.6s", repeatCount: "indefinite", begin: (-(k * 1.2 + i * 0.6)) + "s", path: p[0] }, c);
      }
    });
    var labels = ["“diving”", "“basketball”", "“biking”", "“horse riding”", "“tennis swing”"], li = 0;
    setInterval(function () { li = (li + 1) % labels.length; outT.textContent = labels[li]; }, 2400);
    svg.pauseAnimations && svg.pauseAnimations();
    var fig = document.getElementById("fig-thesis");
    onShow(fig, function () { svg.unpauseAnimations && svg.unpauseAnimations(); fig.classList.add("playing"); });
  })();
})();
