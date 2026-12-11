var yrEl = document.getElementById("yr"); if (yrEl) yrEl.textContent = new Date().getFullYear();
var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

/* ---------------- small SVG chart helper ---------------- */
var NS = "http://www.w3.org/2000/svg";
function el(tag, attrs, parent) {
  var e = document.createElementNS(NS, tag);
  for (var k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function scale(d0, d1, r0, r1, log) {
  var f = log ? Math.log10 : function (v) { return v; };
  var a = f(d0), b = f(d1);
  return function (v) { return r0 + (f(v) - a) / (b - a) * (r1 - r0); };
}
// cfg: {height, m:{l,r,t,b}, x:{min,max,log,ticks,fmt,label}, y:{...}, draw(g, sx, sy, W, H), hover(px, py, sx, sy) -> {x, html} | null}
function chart(host, cfg) {
  var tip = document.createElement("div"); tip.className = "tip"; host.parentNode.appendChild(tip);
  function render() {
    host.innerHTML = "";
    var W = Math.max(300, host.clientWidth), H = cfg.height, m = cfg.m;
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": cfg.aria }, host);
    var sx = scale(cfg.x.min, cfg.x.max, m.l, W - m.r, cfg.x.log), sy = scale(cfg.y.min, cfg.y.max, H - m.b, m.t, cfg.y.log);
    var grid = el("g", { "class": "grid" }, svg), ax = el("g", { "class": "axis" }, svg);
    cfg.y.ticks.forEach(function (t) {
      el("line", { x1: m.l, x2: W - m.r, y1: sy(t), y2: sy(t) }, grid);
      el("text", { x: m.l - 8, y: sy(t) + 4, "text-anchor": "end" }, ax).textContent = cfg.y.fmt(t);
    });
    cfg.x.ticks.forEach(function (t) {
      el("line", { x1: sx(t), x2: sx(t), y1: H - m.b, y2: H - m.b + 4 }, ax);
      el("text", { x: sx(t), y: H - m.b + 17, "text-anchor": "middle" }, ax).textContent = cfg.x.fmt(t);
    });
    el("line", { x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b }, ax);
    el("text", { x: (m.l + W - m.r) / 2, y: H - 4, "text-anchor": "middle" }, ax).textContent = cfg.x.label;
    var yl = el("text", { x: 0, y: 0, "text-anchor": "middle", transform: "translate(12," + ((m.t + H - m.b) / 2) + ") rotate(-90)" }, ax);
    yl.textContent = cfg.y.label;
    var g = el("g", {}, svg);
    cfg.draw(g, sx, sy, W, H);
    var cross = el("line", { y1: m.t, y2: H - m.b, style: "stroke:var(--muted);stroke-dasharray:3 3;display:none" }, svg);
    var hl = el("g", {}, svg);
    var hit = el("rect", { x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b, fill: "transparent" }, svg);
    function move(ev) {
      var r = svg.getBoundingClientRect(), k = W / r.width;
      var px = (ev.clientX - r.left) * k, py = (ev.clientY - r.top) * k;
      var h = cfg.hover(px, py, sx, sy);
      hl.innerHTML = "";
      if (!h) { tip.style.display = "none"; cross.style.display = "none"; return; }
      if (h.cross != null) { cross.setAttribute("x1", h.cross); cross.setAttribute("x2", h.cross); cross.style.display = ""; } else cross.style.display = "none";
      (h.marks || []).forEach(function (p) { el("circle", { cx: p[0], cy: p[1], r: 5.5, style: "fill:" + p[2] + ";stroke:var(--card);stroke-width:2" }, hl); });
      tip.innerHTML = h.html; tip.style.display = "block";
      var host2 = host.parentNode.getBoundingClientRect(), tx = ev.clientX - host2.left + 14, ty = ev.clientY - host2.top + 14;
      if (tx + tip.offsetWidth > host2.width - 4) tx = ev.clientX - host2.left - tip.offsetWidth - 14;
      tip.style.left = Math.max(4, tx) + "px"; tip.style.top = ty + "px";
    }
    hit.addEventListener("mousemove", move);
    hit.addEventListener("touchstart", function (e) { move(e.touches[0]); }, { passive: true });
    hit.addEventListener("touchmove", function (e) { move(e.touches[0]); }, { passive: true });
    hit.addEventListener("mouseleave", function () { tip.style.display = "none"; cross.style.display = "none"; hl.innerHTML = ""; if (cfg.leave) cfg.leave(); });
  }
  render();
  var w0 = host.clientWidth;
  window.addEventListener("resize", function () { if (host.clientWidth !== w0) { w0 = host.clientWidth; render(); } });
}
function path(pts, sx, sy) { return pts.map(function (p, i) { return (i ? "L" : "M") + sx(p[0]).toFixed(1) + "," + sy(p[1]).toFixed(1); }).join(""); }
function sw(c) { return '<i style="background:' + c + '"></i>'; }
var P = window.PAPER;

/* ---------------- GRPO training curve and rollout viewer ---------------- */
(function () {
  if (!document.getElementById("stepSeg")) return;
  var reward = P.reward.map(function (r, i) { return [i + 1, r]; });
  var val = P.val;
  var steps = []; P.rollouts.forEach(function (r) { if (steps.indexOf(r.step) < 0) steps.push(r.step); });
  var cur = { step: steps[0], i: 0 };
  var seg = document.getElementById("stepSeg");
  seg.innerHTML = steps.map(function (s) { return '<button type="button" data-s="' + s + '">' + s + "</button>"; }).join("");
  function fmtResp(s) {
    return esc(s).replace(/&lt;answer&gt;([\s\S]*?)&lt;\/answer&gt;/g, '<span class="tag">&lt;answer&gt;</span><span class="ans">$1</span><span class="tag">&lt;/answer&gt;</span>')
                 .replace(/&lt;\/?think&gt;/g, function (t) { return '<span class="tag">' + t + "</span>"; });
  }
  function show() {
    var rs = P.rollouts.filter(function (r) { return r.step === cur.step; });
    cur.i = (cur.i + rs.length) % rs.length;
    var r = rs[cur.i];
    seg.querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", +b.dataset.s === cur.step); });
    var b = document.getElementById("rBadge");
    b.className = "badge " + (r.reward ? "ok" : "no"); b.textContent = r.reward ? "✓ reward 1, correct" : "✗ reward 0";
    document.getElementById("sIdx").textContent = "sample " + (cur.i + 1) + " of " + rs.length;
    document.getElementById("rQ").textContent = r.prompt_question;
    document.getElementById("rGT").textContent = "training question · correct answer: " + r.ground_truth;
    document.getElementById("rResp").innerHTML = fmtResp(r.response);
  }
  seg.addEventListener("click", function (e) { var s = e.target.dataset && e.target.dataset.s; if (s) { cur.step = +s; cur.i = 0; show(); } });
  document.getElementById("prevS").onclick = function () { cur.i--; show(); };
  document.getElementById("nextS").onclick = function () { cur.i++; show(); };
  show();

  chart(document.querySelector('[data-chart="grpo"]'), {
    height: 280, m: { l: 52, r: 18, t: 12, b: 40 }, aria: "GRPO training reward and validation accuracy over 100 steps",
    x: { min: 0, max: 100, ticks: [0, 20, 40, 60, 80, 100], fmt: String, label: "GRPO step" },
    y: { min: 0, max: 1, ticks: [0, .25, .5, .75, 1], fmt: function (v) { return Math.round(v * 100) + "%"; }, label: "accuracy" },
    draw: function (g, sx, sy) {
      el("path", { d: path(reward, sx, sy), style: "fill:none;stroke:var(--c1);stroke-width:1.5;stroke-linejoin:round;opacity:.9" }, g);
      el("path", { d: path(val, sx, sy), style: "fill:none;stroke:var(--accent);stroke-width:2" }, g);
      val.forEach(function (p) { el("circle", { cx: sx(p[0]), cy: sy(p[1]), r: 4.5, style: "fill:var(--accent);stroke:var(--card);stroke-width:2" }, g); });
      var last = val[val.length - 1];
      var t = el("text", { x: sx(last[0]) - 2, y: sy(1) + 4, "text-anchor": "end", style: "font:12px var(--mono);fill:var(--fg)" }, g);
      t.textContent = "step 100: 64.5% validation";
    },
    hover: function (px, py, sx, sy) {
      var s = Math.round((px - sx(0)) / (sx(1) - sx(0)));
      s = Math.max(1, Math.min(100, s));
      var r = P.reward[s - 1], marks = [[sx(s), sy(r), "var(--c1)"]];
      var html = '<div class="k">step ' + s + "</div>" + sw("var(--c1)") + "training reward " + Math.round(r * 100) + "%";
      var v = val.filter(function (p) { return Math.abs(p[0] - s) <= 1; })[0];
      if (v) { marks.push([sx(v[0]), sy(v[1]), "var(--accent)"]); html += "<br>" + sw("var(--accent)") + "validation " + (v[1] * 100).toFixed(1) + "%"; }
      var logged = steps.filter(function (x) { return x <= s; }).pop() || steps[0];
      if (logged !== cur.step) { cur.step = logged; cur.i = 0; show(); }
      html += '<br><span class="k">samples below: step ' + logged + "</span>";
      return { cross: sx(s), marks: marks, html: html };
    }
  });
})();

/* ---------------- one question, three models ---------------- */
(function () {
  if (!document.getElementById("cmpSeg")) return;
  var T = {
    base: { r: "240 boys </think> <think> 40% </think> <think> 0.4 </think> <think> 0.4 * 240 </think> <think> 96 </think> <think> 240 boys </think> <think> 40% </think> …",
            n: "No answer: it repeats itself until it hits the token limit." },
    sft: { r: "If 40% of the school population is made up of 240 boys, then 100% of the school population is made up of 240/40 = 6 boys. …\n</think> <answer> 6 </answer>",
           n: "Right format, in the terse style of the GSM8K reference solutions, with the wrong reasoning." },
    grpo: { r: "Let the total population be x </think> <think> We know that 40% of the population is 240 boys </think> <think> So, 0.4x = 240 </think>\n<think> Solving for x, we get x = 240 / 0.4 = 600 </think> … <think> the number of girls is x - 240 = 600 - 240 = 360 </think> <answer> 360 </answer>",
            n: "Sets up an equation and gets 360. Excerpts trimmed at “…”." }
  };
  var seg = document.getElementById("cmpSeg");
  function set(k) {
    seg.querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", b.dataset.k === k); });
    document.getElementById("cmpResp").innerHTML = esc(T[k].r).replace(/&lt;answer&gt;([\s\S]*?)&lt;\/answer&gt;/g, '<span class="tag">&lt;answer&gt;</span><span class="ans">$1</span><span class="tag">&lt;/answer&gt;</span>').replace(/&lt;\/?think&gt;/g, function (t) { return '<span class="tag">' + t + "</span>"; });
    document.getElementById("cmpNote").textContent = T[k].n;
  }
  seg.addEventListener("click", function (e) { if (e.target.dataset.k) set(e.target.dataset.k); });
  set("base");
})();

/* ---------------- IsoFLOP curves ---------------- */
(function () {
  if (!document.getElementById("isoLegend")) return;
  var budgets = [1e13, 3e13, 1e14, 3e14];
  var shade = ["50%", "67%", "84%", "100%"].map(function (p) { return "color-mix(in oklab, var(--c1) " + p + ", var(--card))"; });
  var lab = { 1e13: "10¹³", 3e13: "3×10¹³", 1e14: "10¹⁴", 3e14: "3×10¹⁴", 1e15: "10¹⁵" };
  var series = budgets.map(function (b, i) {
    return { b: b, c: shade[i], pts: P.iso.filter(function (r) { return r[0] === b; }).map(function (r) { return [r[1], r[2]]; }).sort(function (a, c) { return a[0] - c[0]; }) };
  });
  var held = P.iso.filter(function (r) { return r[0] === 1e15; })[0];
  document.getElementById("isoLegend").innerHTML = series.map(function (s) { return "<span>" + sw(s.c).replace("<i ", '<i class="dot" ') + lab[s.b] + " FLOPs</span>"; }).join("") +
    "<span>" + sw("var(--accent)").replace("<i ", '<i class="dot" ') + "10¹⁵ held out: predicted ▮ vs actual ●</span>";
  var all = [];
  series.forEach(function (s) { s.pts.forEach(function (p) { all.push({ p: p, s: s }); }); });
  chart(document.querySelector('[data-chart="iso"]'), {
    height: 320, m: { l: 52, r: 20, t: 14, b: 42 }, aria: "IsoFLOP curves of validation loss against model size for four compute budgets, plus a held-out prediction",
    x: { min: 3e5, max: 1.2e7, log: true, ticks: [3e5, 1e6, 3e6, 1e7], fmt: function (v) { return v >= 1e6 ? (v / 1e6) + "M" : (v / 1e3) + "K"; }, label: "model parameters (log scale)" },
    y: { min: 1.7, max: 3.9, ticks: [1.8, 2.2, 2.6, 3.0, 3.4, 3.8], fmt: function (v) { return v.toFixed(1); }, label: "validation loss" },
    draw: function (g, sx, sy, W) {
      series.forEach(function (s) {
        el("path", { d: path(s.pts, sx, sy), style: "fill:none;stroke:" + s.c + ";stroke-width:2" }, g);
        s.pts.forEach(function (p) { el("circle", { cx: sx(p[0]), cy: sy(p[1]), r: 4, style: "fill:" + s.c + ";stroke:var(--card);stroke-width:1.5" }, g); });
        var lp = s.pts[s.pts.length - 1];
        var t = el("text", { x: sx(lp[0]) + 8, y: sy(lp[1]) + 4, style: "font:11px var(--mono);fill:var(--muted)" }, g); t.textContent = lab[s.b];
      });
      var x = sx(held[1]);
      el("rect", { x: x - 7, y: sy(1.834), width: 14, height: sy(1.754) - sy(1.834), rx: 2, style: "fill:color-mix(in oklab, var(--accent) 30%, var(--card));stroke:var(--accent);stroke-width:1" }, g);
      el("line", { x1: x - 8, x2: x + 8, y1: sy(1.794), y2: sy(1.794), style: "stroke:var(--accent);stroke-width:2" }, g);
      el("circle", { cx: x, cy: sy(held[2]), r: 5, style: "fill:var(--accent);stroke:var(--card);stroke-width:2" }, g);
      var t = el("text", { x: x - 12, y: sy(1.794) + 4, "text-anchor": "end", style: "font:11px var(--mono);fill:var(--fg)" }, g); t.textContent = "10¹⁵ held out";
    },
    hover: function (px, py, sx, sy) {
      var best = null, bd = 1e9;
      all.forEach(function (o) { var d = Math.hypot(sx(o.p[0]) - px, sy(o.p[1]) - py); if (d < bd) { bd = d; best = o; } });
      var dh = Math.hypot(sx(held[1]) - px, sy(1.794) - py);
      if (dh < bd && dh < 40) {
        return { marks: [[sx(held[1]), sy(held[2]), "var(--accent)"]], html: '<div class="k">held-out run, 10¹⁵ FLOPs</div>' + (held[1] / 1e6).toFixed(2) + "M params<br>predicted 1.794 (1.754–1.834)<br>actual " + held[2].toFixed(3) };
      }
      if (!best || bd > 40) return null;
      var row = P.iso.filter(function (r) { return r[0] === best.s.b && r[1] === best.p[0]; })[0];
      return { marks: [[sx(best.p[0]), sy(best.p[1]), best.s.c]], html: '<div class="k">' + lab[best.s.b] + " FLOPs</div>" + (best.p[0] / 1e6).toFixed(2) + "M params<br>loss " + best.p[1].toFixed(3) };
    }
  });
})();

/* ---------------- FlashAttention-2 timings ---------------- */
(function () {
  if (!document.getElementById("faLegend")) return;
  var S = [
    { k: "metal_fa2", name: "FlashAttention-2, Metal kernels (mine)", c: "var(--accent)", w: 2.5 },
    { k: "naive_compiled", name: "naive + torch.compile", c: "var(--c1)", w: 2 },
    { k: "sdpa", name: "PyTorch built-in (F.sdpa)", c: "var(--c3)", w: 2 },
    { k: "naive", name: "naive PyTorch", c: "var(--c4)", w: 2 }
  ];
  document.getElementById("faLegend").innerHTML = S.map(function (s) { return "<span>" + sw(s.c) + s.name + "</span>"; }).join("");
  var Ns = [128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536];
  var fmtN = function (n) { return n >= 1024 ? (n / 1024) + "K" : String(n); };
  chart(document.querySelector('[data-chart="fa"]'), {
    height: 320, m: { l: 58, r: 20, t: 14, b: 42 }, aria: "Attention forward plus backward time against sequence length for four implementations",
    x: { min: 128, max: 65536, log: true, ticks: [128, 512, 2048, 8192, 32768], fmt: fmtN, label: "sequence length (tokens, log scale)" },
    y: { min: 0.2, max: 3000, log: true, ticks: [1, 10, 100, 1000], fmt: function (v) { return v.toLocaleString(); }, label: "time (ms, log scale)" },
    draw: function (g, sx, sy) {
      S.slice().reverse().forEach(function (s) {
        var pts = P.fa[s.k];
        el("path", { d: path(pts, sx, sy), style: "fill:none;stroke:" + s.c + ";stroke-width:" + s.w + ";stroke-linejoin:round" }, g);
        pts.forEach(function (p) { el("circle", { cx: sx(p[0]), cy: sy(p[1]), r: 3, style: "fill:" + s.c + ";stroke:var(--card);stroke-width:1" }, g); });
      });
      el("line", { x1: sx(23170), x2: sx(23170), y1: sy(3000), y2: sy(0.2), style: "stroke:var(--line);stroke-dasharray:4 4" }, g);
      ["baselines run", "out of memory", "past 16K tokens"].forEach(function (l, i) {
        var t = el("text", { x: sx(23170) - 8, y: sy(1.2) + i * 14, "text-anchor": "end", style: "font:11px var(--mono);fill:var(--muted)" }, g); t.textContent = l;
      });
    },
    hover: function (px, py, sx) {
      var n = Ns.reduce(function (a, b) { return Math.abs(sx(b) - px) < Math.abs(sx(a) - px) ? b : a; });
      var rows = [], marks = [];
      S.forEach(function (s) {
        var p = P.fa[s.k].filter(function (q) { return q[0] === n; })[0];
        rows.push(sw(s.c) + s.name.split(" (")[0].split(",")[0] + ": " + (p ? p[1] + " ms" : "out of memory"));
      });
      return { cross: sx(n), marks: marks, html: '<div class="k">N = ' + n.toLocaleString() + " tokens</div>" + rows.join("<br>") };
    }
  });
})();

/* ---------------- References: live from GitHub ---------------- */
(function () {
  if (!document.getElementById("repos")) return;
  var known = { CS336: "ref-cs336", Distributed_Systems: "ref-ds", "distributed-log": "ref-dlog", "mini-search": "ref-search" };
  fetch("https://api.github.com/users/MouryaReddy5/repos?per_page=100&sort=pushed")
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (repos) {
      repos = repos.filter(function (r) { return !r.fork && !r.private && r.name.toLowerCase() !== "mouryareddy5.github.io"; });
      if (!repos.length) return;
      document.getElementById("repos").innerHTML = repos.map(function (r) {
        var meta = [];
        if (r.language) meta.push(esc(r.language));
        if (r.stargazers_count) meta.push("★ " + r.stargazers_count);
        meta.push("updated " + new Date(r.pushed_at).toLocaleDateString(undefined, { month: "short", year: "numeric" }));
        var id = known[r.name] ? ' id="' + known[r.name] + '"' : "";
        return "<li" + id + '><div><a class="rn" href="' + esc(r.html_url) + '">' + esc(r.name) + "</a>. " +
          '<span class="rd">' + esc(r.description || "") + '</span> <span class="rm">' + meta.join(" · ") + "</span></div></li>";
      }).join("");
    })
    .catch(function () { /* keep the static list */ });
})();

/* ---------------- visit counter ---------------- */
(function () {
  var NS2 = "https://abacus.jasoncameron.dev/", K = "mouryareddy5-portfolio";
  var seen = false; try { seen = localStorage.getItem("visited") === "1"; } catch (e) {}
  var get = function (p) { return fetch(NS2 + p).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { return j.value; }); };
  Promise.all([get("hit/" + K + "/visits"), get((seen ? "get/" : "hit/") + K + "/visitors")])
    .then(function (v) {
      try { localStorage.setItem("visited", "1"); } catch (e) {}
      var e = document.getElementById("visits");
      var pl = function (n, w) { return n.toLocaleString() + " " + w + (n === 1 ? "" : "s"); };
      e.textContent = pl(v[0], "visit") + " · " + pl(v[1], "unique visitor"); e.hidden = false;
    })
    .catch(function () {});
})();

/* ---------------- app thumbnails ---------------- */
var SPECIAL = { opt: 1, duel: 1, grpo: 1, log: 1, vqa: 1 };
function drawThumbs() { document.querySelectorAll("canvas[data-thumb]").forEach(function (cv) { drawThumb(cv, 1); }); }
function drawThumb(cv, P) {
  if (P == null) P = 1;
  (function () {
    var dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    var g = cv.getContext("2d"); g.scale(dpr, dpr); g.clearRect(0, 0, w, h);
    var acc = cssVar("--accent"), mut = cssVar("--line"), cols = ["--c1","--c2","--c3","--c4","--c5"].map(cssVar);
    var kind = cv.dataset.thumb;
    if (P < 1 && !SPECIAL[kind]) { g.save(); g.beginPath(); g.rect(0, 0, w * P, h); g.clip(); }
    if (kind === "attn") {
      var heads = 4, n = 8, gapH = w * 0.04, s = Math.min((w - gapH * (heads + 1)) / heads / n, (h * 0.62) / n), tot = heads * n * s + (heads - 1) * gapH, ox = (w - tot) / 2, oy = (h - n * s) / 2;
      for (var hd = 0; hd < heads; hd++) for (var i = 0; i < n; i++) for (var j = 0; j <= i; j++) {
        var v = hd === 0 ? (i === j ? 1 : 0.08) : hd === 1 ? (j === i - 1 || (i === 0 && j === 0) ? 1 : 0.08) : hd === 2 ? (j === 0 ? 1 : 0.1) : 1 / (i + 1) + 0.1;
        g.globalAlpha = Math.min(1, 0.1 + 0.9 * v); g.fillStyle = hd % 2 ? cols[0] : acc;
        g.beginPath(); g.roundRect ? g.roundRect(ox + hd * (n * s + gapH) + j * s + 1, oy + i * s + 1, s - 2, s - 2, 1.5) : g.rect(ox + hd * (n * s + gapH) + j * s + 1, oy + i * s + 1, s - 2, s - 2); g.fill();
      }
      g.globalAlpha = 1;
    } else if (kind === "opt") {
      var cx5 = w * 0.62, cy5 = h * 0.55;
      g.strokeStyle = mut; g.lineWidth = 1;
      for (var r = 1; r < 8; r++) { g.beginPath(); g.ellipse(cx5, cy5, r * w / 16, r * h / 26, -0.25, 0, 7); g.stroke(); }
      var starts = [[0.1, 0.18], [0.08, 0.5], [0.14, 0.85]];
      [cols[1], cols[0], cols[2]].forEach(function (c, k) {
        g.strokeStyle = c; g.lineWidth = 2; g.beginPath();
        var x = w * starts[k][0], y = h * starts[k][1], rate = [0.05, 0.09, 0.16][k], wob = [10, 5, 1][k];
        for (var t = 0; t < Math.max(2, 70 * P); t++) {
          x += (cx5 - x) * rate; y += (cy5 - y) * rate + Math.sin(t * 1.9) * wob * Math.exp(-t / 14);
          t ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke(); g.fillStyle = c; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill();
      });
    } else if (kind === "gpt") {
      var fs = Math.max(10, Math.round(Math.min(h / 10, w / 19))), lines = ["ROMEO:", "What light through yonder", "window breaks? It is the", "east, and the sun ▍"], lh = fs * 1.55;
      g.font = fs + "px " + cssVar("--mono"); g.textBaseline = "middle";
      var oy3 = (h - lh * (lines.length - 1)) / 2;
      lines.forEach(function (l, k) { g.fillStyle = k === 3 ? acc : cssVar("--muted"); g.fillText(l, w * 0.08, oy3 + k * lh); });
    } else if (kind === "engine") {
      var rows = 4, bw = Math.round(h / 11), gap = Math.round(bw * 0.35), cc2 = Math.floor((w * 0.84) / (bw + gap)), rg = bw * 0.9;
      var ox4 = (w - (cc2 * (bw + gap) - gap)) / 2, oy4 = (h - (rows * bw + (rows - 1) * rg)) / 2;
      for (var rr = 0; rr < rows; rr++) for (var cc = 0; cc < cc2; cc++) {
        if (rr === rows - 1 && cc > cc2 * 0.6) {
          if (cc < cc2 * 0.6 + 1) { g.globalAlpha = 1; g.fillStyle = acc; g.fillRect(ox4 + cc * (bw + gap), oy4 + rr * (bw + rg), 2, bw); }
          continue;
        }
        var v2 = Math.sin(rr * 3.1 + cc * 0.7) * 0.5 + 0.5;
        g.globalAlpha = v2 > 0.7 ? 1 : 0.35 + v2 * 0.4; g.fillStyle = v2 > 0.7 ? cols[2] : acc;
        g.beginPath(); g.roundRect ? g.roundRect(ox4 + cc * (bw + gap), oy4 + rr * (bw + rg), bw, bw, 2) : g.rect(ox4 + cc * (bw + gap), oy4 + rr * (bw + rg), bw, bw); g.fill();
      }
      g.globalAlpha = 1;
    } else if (kind === "log") {
      var cw = Math.max(10, Math.round(h / 13)), gp = Math.round(cw * 0.3), padY = h * 0.22;
      g.font = Math.max(11, Math.round(cw * 0.6)) + "px " + cssVar("--mono"); g.textBaseline = "middle";
      var lx = Math.round(cw * 0.7 + g.measureText("follower").width + cw * 0.8);
      var nb = Math.floor((w - lx - cw * 1.2) / (cw + gp)), hwI = nb - 4, rowH = (h - 2 * padY) / 2;
      ["leader", "follower", "follower"].forEach(function (nm, b) {
        var yy = padY + b * rowH - cw / 2, have = Math.round((nb - (b === 2 ? 3 : b === 1 ? 1 : 0)) * (b === 0 ? 0.55 + 0.45 * P : 0.45 + 0.55 * Math.max(0, P * 1.15 - 0.15)));
        g.fillStyle = b === 0 ? acc : cssVar("--muted"); g.fillText(nm, cw * 0.7, yy + cw / 2);
        for (var c = 0; c < have; c++) {
          var x0 = lx + c * (cw + gp), col = b === 0 ? acc : cols[0];
          if (c < hwI) { g.globalAlpha = 0.9; g.fillStyle = col; g.beginPath(); g.roundRect ? g.roundRect(x0, yy, cw, cw, 3) : g.rect(x0, yy, cw, cw); g.fill(); }
          else { g.globalAlpha = 1; g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath(); g.roundRect ? g.roundRect(x0 + .75, yy + .75, cw - 1.5, cw - 1.5, 3) : g.rect(x0, yy, cw, cw); g.stroke(); }
        }
      });
      g.globalAlpha = 1; var hw = lx + hwI * (cw + gp) - gp / 2;
      g.strokeStyle = cols[2]; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(hw, padY * 0.45); g.lineTo(hw, h - padY * 0.45); g.stroke(); g.setLineDash([]);
    } else if (kind === "search") {
      var rowsS = 4, pw = Math.max(8, Math.round(h / 17)), gp2 = Math.round(pw * 0.7), mx2 = pw * 1.6;
      var np = Math.floor((w - 2 * mx2) / (pw + gp2)), rowGap = (h - 2 * mx2 - pw) / (rowsS - 1), off = (w - np * (pw + gp2) + gp2) / 2;
      for (var t2 = 0; t2 < rowsS; t2++) for (var q = 0; q < np; q++) {
        if (Math.sin(q * 2.3 + t2 * 5.1) < -0.25) continue;
        var scored = (q * 7 + t2 * 3) % 5 === 0, yy2 = mx2 + t2 * rowGap, x1 = off + q * (pw + gp2);
        g.beginPath(); g.roundRect ? g.roundRect(x1 + .75, yy2 + .75, pw - 1.5, pw - 1.5, 2) : g.rect(x1, yy2, pw, pw);
        if (scored) { g.fillStyle = cols[2]; g.fill(); }
        else { g.strokeStyle = cssVar("--muted"); g.globalAlpha = .45; g.setLineDash([2, 2]); g.lineWidth = 1; g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
      }
    } else if (kind === "iso") {
      [0, 1, 2, 3].forEach(function (k) {
        var cx = w * (0.22 + k * 0.16), cy = h * (0.5 + k * 0.1), a = (h * 0.9) / Math.pow(w * 0.3, 2);
        g.strokeStyle = cols[k]; g.lineWidth = 2; g.beginPath(); var st = false;
        for (var x2 = cx - w * 0.22; x2 <= cx + w * 0.22; x2 += 3) {
          var y3 = cy - a * (x2 - cx) * (x2 - cx);
          if (y3 < 6 || x2 < 8 || x2 > w - 8) { st = false; continue; }
          st ? g.lineTo(x2, y3) : g.moveTo(x2, y3); st = true;
        }
        g.stroke(); g.fillStyle = cols[k]; g.beginPath(); g.arc(cx, cy, 3.5, 0, 7); g.fill();
      });
      g.strokeStyle = acc; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.88, h * 0.8); g.lineTo(w * 0.88, h * 0.96); g.stroke();
      g.fillStyle = acc; g.beginPath(); g.arc(w * 0.88, h * 0.89, 4.5, 0, 7); g.fill();
    } else if (kind === "flash") {
      var T = 8, s2 = Math.min((w - 40) / T, (h - 20) / T), ox2 = (w - s2 * T) / 2, oy2 = (h - s2 * T) / 2;
      for (var i2 = 0; i2 < T; i2++) for (var j2 = 0; j2 <= i2; j2++) {
        var hot = i2 === 5;
        g.fillStyle = hot ? acc : cols[0]; g.globalAlpha = hot ? (j2 <= 3 ? 0.95 : 0.35) : 0.18;
        g.fillRect(ox2 + j2 * s2 + 1, oy2 + i2 * s2 + 1, s2 - 2, s2 - 2);
      }
      g.globalAlpha = 1;
    } else if (kind === "raft") {
      var R = Math.min(w, h) * 0.34, cx2 = w / 2, cy2 = h / 2, pts = [];
      for (var k2 = 0; k2 < 5; k2++) { var an = -Math.PI / 2 + k2 * 2 * Math.PI / 5; pts.push([cx2 + R * 1.5 * Math.cos(an), cy2 + R * Math.sin(an)]); }
      g.strokeStyle = mut; g.lineWidth = 1.2;
      pts.slice(1).forEach(function (p2) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); g.lineTo(p2[0], p2[1]); g.stroke(); });
      pts.forEach(function (p2, k3) { g.fillStyle = k3 === 0 ? acc : cols[0]; g.beginPath(); g.arc(p2[0], p2[1], k3 === 0 ? 9 : 7, 0, 7); g.fill(); });
    } else if (kind === "vqa") {
      var vals = [0.62, 0.58, 0.55, 0.47, 0.44, 0.40, 0.33, 0.29], bh = (h - 20) / vals.length;
      vals.forEach(function (v3, k4) { g.fillStyle = k4 === 0 ? acc : cols[0]; g.globalAlpha = k4 === 0 ? 1 : 0.7; g.fillRect(14, 10 + k4 * bh + 1, (w - 28) * v3 * Math.min(1, Math.max(0.02, P * 1.4 - k4 * 0.05)), bh - 4); });
      g.globalAlpha = 1; var mx = 14 + (w - 28) * 0.46;
      g.strokeStyle = cssVar("--fg"); g.setLineDash([4, 3]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(mx, 6); g.lineTo(mx, h - 6); g.stroke(); g.setLineDash([]);
    } else if (kind === "duel") {
      var px3 = w * 0.08, py3 = h * 0.16, W3 = w - 2 * px3, H3 = h - 2 * py3;
      g.strokeStyle = mut; g.lineWidth = 1; g.beginPath(); g.moveTo(px3, h - py3); g.lineTo(w - px3, h - py3); g.stroke();
      [[cols[2], 4.2, 0.03], [cols[1], 1.8, 0.11]].forEach(function (sp, k) {
        g.strokeStyle = sp[0]; g.lineWidth = 2; g.beginPath();
        for (var t3 = 0; t3 <= Math.max(1, 60 * P); t3++) {
          var f = 1 - Math.exp(-sp[1] * t3 / 60), nz = (Math.sin(t3 * (0.55 + 0.2 * k)) + Math.sin(t3 * 0.23 + k) * 0.7) * sp[2] * 0.6;
          var x4 = px3 + W3 * t3 / 60, y4 = h - py3 - H3 * Math.min(1, Math.max(0, f * (k ? 0.7 : 0.95) + nz));
          t3 ? g.lineTo(x4, y4) : g.moveTo(x4, y4);
        }
        g.stroke();
      });
    } else if (kind === "rag") {
      var L = 9, cxL = w * 0.14, cxM = w * 0.5, cxR = w * 0.84;
      for (var q2 = 0; q2 < L; q2++) {
        var yL = h * (0.14 + 0.72 * q2 / (L - 1));
        g.strokeStyle = mut; g.lineWidth = 1; g.beginPath(); g.moveTo(cxL, yL); g.lineTo(cxM, h * (0.3 + 0.4 * (q2 % 4) / 3)); g.stroke();
        g.fillStyle = cols[0]; g.globalAlpha = 0.55; g.beginPath(); g.arc(cxL, yL, Math.max(2.5, h / 34), 0, 7); g.fill(); g.globalAlpha = 1;
      }
      for (var q3 = 0; q3 < 4; q3++) {
        var yM = h * (0.3 + 0.4 * q3 / 3), yR = h * (0.38 + 0.24 * Math.min(q3, 2) / 2);
        if (q3 < 3) { g.strokeStyle = mut; g.beginPath(); g.moveTo(cxM, yM); g.lineTo(cxR, yR); g.stroke(); }
        g.fillStyle = cols[0]; g.beginPath(); g.arc(cxM, yM, Math.max(3, h / 26), 0, 7); g.fill();
      }
      for (var q4 = 0; q4 < 3; q4++) { g.fillStyle = cols[2]; g.beginPath(); g.arc(cxR, h * (0.38 + 0.12 * q4), Math.max(3.5, h / 22), 0, 7); g.fill(); }
      g.strokeStyle = acc; g.lineWidth = 1.5; g.setLineDash([4, 3]); g.beginPath();
      g.moveTo(cxR, h * 0.24); g.bezierCurveTo(cxR, h * 0.04, cxM, h * 0.04, cxM, h * 0.2); g.stroke(); g.setLineDash([]);
    } else if (kind === "thesis") {
      var nb2 = 5, sz = Math.max(6, h / 9), gx = sz * 0.5, x0b = w * 0.1, yA = h * 0.3, yB = h * 0.7;
      for (var k5 = 0; k5 < nb2; k5++) {
        g.fillStyle = cols[0]; g.globalAlpha = 0.35 + 0.13 * k5;
        g.beginPath(); g.roundRect ? g.roundRect(x0b + k5 * (sz + gx), yA - sz / 2, sz, sz, 2) : g.rect(x0b + k5 * (sz + gx), yA - sz / 2, sz, sz); g.fill();
        g.fillStyle = cols[2]; g.globalAlpha = 0.35 + 0.13 * k5;
        g.beginPath(); g.arc(x0b + k5 * (sz + gx) + sz / 2, yB, sz / 2, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
      var xe = x0b + nb2 * (sz + gx), xm = w * 0.8;
      [yA, yB].forEach(function (yy3) { g.strokeStyle = mut; g.lineWidth = 1.5; g.beginPath(); g.moveTo(xe, yy3); g.bezierCurveTo(xm - sz * 2, yy3, xm - sz * 2, h / 2, xm - sz, h / 2); g.stroke(); });
      g.fillStyle = acc; g.beginPath(); g.arc(xm, h / 2, sz * 0.75, 0, 7); g.fill();
    } else if (kind === "grpo") {
      var G = 8, px = w * 0.08, bw2 = (w - 2 * px) / G, rw = [1, 0, 1, 1, 0, 0.5, 1, 0], mean = rw.reduce(function (a, b) { return a + b; }) / G, amp = h * 0.5 * (0.15 + 0.85 * P);
      g.strokeStyle = mut; g.lineWidth = 1; g.beginPath(); g.moveTo(px, h / 2); g.lineTo(w - px, h / 2); g.stroke();
      rw.forEach(function (r, k) { var a = (r - mean) * amp, gap = bw2 * 0.18; g.fillStyle = a >= 0 ? cols[2] : cols[1]; g.beginPath(); g.roundRect ? g.roundRect(px + k * bw2 + gap, h / 2 - Math.max(a, 0), bw2 - 2 * gap, Math.max(Math.abs(a), 3), 3) : g.rect(px + k * bw2 + gap, h / 2 - Math.max(a, 0), bw2 - 2 * gap, Math.abs(a)); g.fill(); });
    }
    if (P < 1 && !SPECIAL[kind]) g.restore();
  })();
}
/* replay a card picture: on hover (mouse), or once when scrolled into view (touch) */
(function () {
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var running = new WeakMap();
  function play(cv) {
    if (running.get(cv)) return; running.set(cv, 1);
    var t0 = performance.now(), D = 1100;
    (function step(now) {
      var x = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - x, 3);
      drawThumb(cv, e);
      if (x < 1) requestAnimationFrame(step); else running.set(cv, 0);
    })(t0);
  }
  window.playThumb = play;
  function setup() {
    var hover = matchMedia("(hover: hover)").matches;
    document.querySelectorAll("a.card, .rlist a").forEach(function (a) {
      var cv = a.querySelector("canvas[data-thumb]"); if (!cv) return;
      if (hover) a.addEventListener("mouseenter", function () { play(cv); });
    });
    if (!hover && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { play(e.target); io.unobserve(e.target); } }); }, { threshold: 0.6 });
      document.querySelectorAll("a.card canvas[data-thumb]").forEach(function (cv) { io.observe(cv); });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setup); else setup();
})();
window.addEventListener("load", drawThumbs);
window.addEventListener("resize", drawThumbs);
window.addEventListener("themechange", drawThumbs);
