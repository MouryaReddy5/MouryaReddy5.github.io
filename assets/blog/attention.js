// "How does a model know which words matter?" — attention, step by step, from recorded data.
(function () {
  var D = window.ATTENTION, $ = function (id) { return document.getElementById(id); };
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var word = function (s) { return esc(s.trim() + (/\n/.test(s) ? "↵" : "")); };
  var pct = function (p) { return p < 0.01 ? "<1%" : Math.round(p * 100) + "%"; };
  var NAMES = ["Anna", "John", "Kate"], LAST = ["Baker", "Foster", "Miller"];

  /* A sentence of word chips with curves drawn behind them. */
  function sentence(box, tokens, blank) {
    box.innerHTML = '<svg aria-hidden="true"></svg>' + tokens.map(function (t, i) { return '<button type="button" class="st" data-i="' + i + '"><small></small><b>' + word(t) + "</b></button>"; }).join("") + (blank ? '<span class="st blank"><small></small><b>?</b></span>' : "");
    var svg = box.querySelector("svg"), el = [].slice.call(box.querySelectorAll(".st")), cur = null;
    function draw() {
      if (!cur) { svg.innerHTML = ""; return; }
      var b = box.getBoundingClientRect(), out = "";
      var at = function (e) { var r = e.querySelector("b").getBoundingClientRect(); return { x: r.left - b.left + r.width / 2, y: r.top - b.top, h: r.height }; };
      var f = at(el[cur.from]);
      cur.w.forEach(function (w, i) {
        if (i >= cur.from || w < 0.02) return;
        var t = at(el[i]), same = Math.abs(t.y - f.y) < 4, lift = same ? Math.min(24, 14 + Math.abs(f.x - t.x) * 0.05) : 0, fb = f.y + f.h, tb = t.y + t.h;
        var d = same ? "M" + f.x + " " + fb + "C" + f.x + " " + (fb + lift) + " " + t.x + " " + (tb + lift) + " " + t.x + " " + tb
          : "M" + f.x + " " + f.y + "C" + f.x + " " + (f.y - 26) + " " + t.x + " " + (tb + 30) + " " + t.x + " " + tb;
        out += '<path pathLength="1" class="' + (cur.back ? "back" : "") + '" d="' + d + '" style="stroke-width:' + (1.5 + 5 * w).toFixed(1) + ";opacity:" + (0.3 + 0.7 * w).toFixed(2) + '"/>';
      });
      svg.innerHTML = out;
    }
    return {
      el: el, draw: draw,
      set: function (o) { // {from, w, labels, beams, back}
        el.forEach(function (e, i) {
          var w = o.w && i !== o.from ? o.w[i] || 0 : 0;
          e.style.setProperty("--w", w.toFixed(3)); e.classList.toggle("cur", i === o.from); e.classList.toggle("later", o.from < tokens.length && i > o.from && i < tokens.length);
          e.classList.toggle("hit", w > 0.5);
          e.querySelector("small").textContent = o.labels && o.labels[i] != null ? o.labels[i] : "";
        });
        cur = o.beams ? { from: o.from, w: o.w, back: o.back } : null; draw();
      }
    };
  }
  function rows(list, max, fmt) {
    return list.map(function (r) { return '<div class="nb-r' + (r[2] ? " best" : "") + '"><span class="nb-w">' + word(r[0]) + '</span><span class="nb-t"><i style="width:' + Math.max(0.7, 100 * Math.max(0, r[1]) / max) + '%"></i></span><span class="nb-v">' + fmt(r[1]) + "</span></div>"; }).join("");
  }

  /* ---------- Figure 1 ---------- */
  var who = 1, step = 0, on = true, playing = false, timer = null, S;
  var STEPS = [{ n: "Ask", t: "The last word asks a question" }, { n: "Compare", t: "Every word gets a score" }, { n: "Share", t: "Scores become shares" }, { n: "Fetch", t: "The winner hands it over" }];
  function top3(r, key) { return r.score.map(function (s, i) { return i; }).slice(0, -1).sort(function (a, b) { return r.score[b] - r.score[a]; }).slice(0, 3).map(function (i, k) { return [r.tokens[i], r[key][i], k === 0]; }); }
  function build() { S = sentence($("sent"), D.runs[who].tokens, true); }
  function render() {
    var r = D.runs[who], N = r.tokens.length, me = NAMES[who], sur = LAST[who], from = N - 1, lab = null, h = "", say = "";
    if (step === 0) {
      h = '<div class="ask-q"><span>' + me + ' asks</span>“I’ve been mentioned before.<br>What came right after me?”</div>';
      say = "The model has read up to <b>" + me + "</b> and must write the next word. This is my wording. Inside the model, the question is a list of 64 numbers, called the <b>query</b>.";
    } else if (step === 1) {
      lab = r.score.map(function (s, i) { return i < from ? s.toFixed(1) : null; });
      h = '<div class="nb"><div class="nb-h">best matches, by score</div>' + rows(top3(r, "score"), 7, function (v) { return v.toFixed(1); }) + "</div>";
      say = "Every earlier word carries a label, called its <b>key</b>. The question is compared with each one, and a better match gets a higher score. <b>" + sur + "</b> stands out.";
    } else if (step === 2) {
      lab = r.att.map(function (s, i) { return i < from && s >= 0.01 ? pct(s) : null; });
      h = '<div class="nb"><div class="nb-h">share of attention</div>' + rows(top3(r, "att"), 1, pct) + "</div>";
      say = "The scores are turned into shares that add up to 100%. This step exaggerates the gaps, so a clear lead becomes almost everything: <b>" + pct(r.att[r.tokens.indexOf(" " + sur)]) + "</b> goes to " + sur + ".";
    } else {
      var L = (on ? r.on : r.off).map(function (x) { return [x[0], x[1], x[0].trim() === sur]; });
      if (!L.some(function (x) { return x[2]; })) L[4] = [" " + sur, r.offp[who], true];
      h = '<div class="nb"><div class="nb-h sw"><span>next word</span><button type="button" id="tog" role="switch" aria-checked="' + on + '"><i></i>lookup heads ' + (on ? "on" : "off") + "</button></div>" + rows(L, 1, pct) + "</div>";
      say = on ? "What " + sur + " carries, its <b>value</b>, is copied to the last word, and the model writes <b>" + sur + "</b>. Now try the switch: it turns off 16 of the model’s 336 heads." :
        "Without those 16 heads, <b>" + sur + "</b> falls from " + pct(r.onp[who]) + " to " + (r.offp[who] < 0.01 ? "under 1%" : pct(r.offp[who])) + ". The name is still there in the sentence, but the model has lost its way of finding it.";
    }
    var fill = step === 3 ? (on ? r.on : r.off)[0][0] : null, bl = S.el[N];
    S.set({ from: from, w: step >= 2 && (step < 3 || on) ? r.att : null, labels: lab, beams: step >= 2 && (step < 3 || on), back: step === 3 });
    bl.querySelector("b").textContent = fill ? fill.trim() : "?"; bl.classList.toggle("full", !!fill);
    $("panel").innerHTML = h; $("say").innerHTML = say;
    $("stopTitle").innerHTML = "<span>Step " + (step + 1) + " of 4</span>" + STEPS[step].t;
    [].forEach.call($("rail").children, function (b, i) { b.classList.toggle("on", i === step); b.classList.toggle("done", i < step); if (i === step) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
    $("rail").style.setProperty("--at", (step + 0.5) / 4);
    $("play").textContent = playing ? "Pause" : step === 3 ? "Play again" : "Play"; $("prev").disabled = step === 0; $("next").disabled = step === 3;
    var t = $("tog"); if (t) t.onclick = function () { halt(); on = !on; render(); $("tog").focus({ preventScroll: true }); };
  }
  function halt() { playing = false; clearTimeout(timer); }
  function sched() { clearTimeout(timer); timer = setTimeout(function () { step++; if (step === 3) playing = false; render(); if (playing) sched(); }, 4200); }
  function go(i) { halt(); on = true; step = i; render(); }
  $("play").onclick = function () { if (playing) { halt(); render(); return; } if (step === 3) step = 0; on = true; playing = true; render(); sched(); };
  $("prev").onclick = function () { go(step - 1); }; $("next").onclick = function () { go(step + 1); };
  STEPS.forEach(function (s, i) { var b = document.createElement("button"); b.type = "button"; b.innerHTML = "<i>" + (i + 1) + "</i><span>" + s.n + "</span>"; b.onclick = function () { go(i); }; $("rail").appendChild(b); });
  NAMES.forEach(function (n, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = "… by " + n; b.setAttribute("aria-pressed", i === who); b.onclick = function () { who = i; [].forEach.call($("qs").children, function (c, k) { c.setAttribute("aria-pressed", k === i); }); build(); render(); }; $("qs").appendChild(b); });
  build(); render();

  /* ---------- Figure 2: three heads on one sentence ---------- */
  var HEADS = [
    { k: "prev", n: "The word before", d: 7, say: "This head looks one word back, almost whatever the word is. It sounds dull, but the lookup depends on it." },
    { k: "look", n: "The lookup", d: 17, say: "This is the head from the first picture. It rests on the first word until a name appears again, then jumps to what followed it." },
    { k: "same", n: "The same word", d: 17, say: "This head finds an earlier copy of the word itself. With no copy to find, it also rests on the first word." }];
  var hd = 0, sel = 7, G = sentence($("gal"), D.galTokens, false);
  function gal() {
    var a = D.gal[HEADS[hd].k][sel], T = D.galTokens, best = 0; a.forEach(function (v, i) { if (i <= sel && v > a[best]) best = i; });
    G.set({ from: sel, w: a.map(function (v, i) { return i <= sel ? v : 0; }), labels: a.map(function (v, i) { return i < sel && v >= 0.05 ? pct(v) : null; }), beams: true });
    $("galSay").innerHTML = (sel === 0 ? "<b>The</b> comes first, so there is nothing earlier to look at. " : "<b>" + word(T[sel]) + "</b> gives " + pct(a[best]) + " of its attention to " + (best === sel ? "itself" : "<b>" + word(T[best]) + "</b>") + ". ") + HEADS[hd].say;
    [].forEach.call($("heads").children, function (b, i) { b.setAttribute("aria-pressed", i === hd); });
  }
  HEADS.forEach(function (h, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = h.n; b.onclick = function () { hd = i; sel = h.d; gal(); }; $("heads").appendChild(b); });
  $("gal").addEventListener("click", function (e) { var b = e.target.closest("[data-i]"); if (b) { sel = +b.dataset.i; gal(); } });
  gal();

  /* ---------- Figure 4: switching heads off ---------- */
  function chart() {
    var box = $("offChart"), W = Math.max(290, box.clientWidth), H = 280, L = 44, R = 14, T = 28, B = 40, P = D.off;
    var x = function (v) { return L + (W - L - R) * v / 16; }, y = function (v) { return H - B - (H - T - B) * v; };
    var g = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="How often the right surname beats the other two. With 16 lookup heads off it falls from 100% to 43%. With 16 random heads off it stays above 99%.">';
    [0, 0.25, 0.5, 0.75, 1].forEach(function (v) { g += '<g class="grid"><line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/></g><g class="axis"><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v * 100 + "%</text></g>"; });
    [0, 4, 8, 12, 16].forEach(function (v) { g += '<g class="axis"><text x="' + x(v) + '" y="' + (H - B + 18) + '" text-anchor="middle">' + v + "</text></g>"; });
    g += '<g class="axis"><text x="0" y="12">right surname beats the other two</text><text x="' + (W - R) + '" y="' + (H - 4) + '" text-anchor="end">heads switched off, out of 336</text></g>';
    g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(1 / 3) + '" y2="' + y(1 / 3) + '" style="stroke:var(--muted);stroke-dasharray:4 4"/><g class="axis"><text x="' + (L + 6) + '" y="' + (y(1 / 3) - 6) + '">pure guessing, 33%</text></g><line class="xh" y1="' + T + '" y2="' + (H - B) + '" style="display:none"/>';
    [[2, "--c1"], [1, "--accent"]].forEach(function (s) { g += '<path d="M' + P.map(function (p) { return x(p[0]) + " " + y(p[s[0]]); }).join("L") + '" style="fill:none;stroke:var(' + s[1] + ');stroke-width:2"/>' + P.map(function (p) { return '<circle cx="' + x(p[0]) + '" cy="' + y(p[s[0]]) + '" r="4" style="fill:var(' + s[1] + ');stroke:var(--card);stroke-width:2"/>'; }).join(""); });
    g += '<text class="dl" x="' + (W - R) + '" y="' + (y(1) + 20) + '" text-anchor="end">random heads</text><text class="dl" x="' + (x(8) + 10) + '" y="' + (y(0.76) + 2) + '">lookup heads</text></svg>';
    box.querySelector(".cv").innerHTML = g;
    var svg = box.querySelector("svg"), xh = svg.querySelector(".xh"), tip = box.querySelector(".tip");
    svg.onpointermove = svg.onpointerdown = function (e) {
      var px = (e.clientX - svg.getBoundingClientRect().left) * W / svg.clientWidth, p = P.reduce(function (a, b) { return Math.abs(x(b[0]) - px) < Math.abs(x(a[0]) - px) ? b : a; });
      xh.setAttribute("x1", x(p[0])); xh.setAttribute("x2", x(p[0])); xh.style.display = "";
      tip.innerHTML = '<span class="k">' + p[0] + (p[0] === 1 ? " head" : " heads") + ' off</span><br><i style="background:var(--accent)"></i>lookup ' + (100 * p[1]).toFixed(0) + '%<br><i style="background:var(--c1)"></i>random ' + (100 * p[2]).toFixed(1) + "%";
      tip.style.display = "block"; tip.style.left = Math.max(4, Math.min(box.clientWidth - tip.offsetWidth - 4, x(p[0]) - tip.offsetWidth / 2)) + "px";
    };
    svg.onpointerleave = function () { xh.style.display = "none"; tip.style.display = "none"; };
  }
  chart();
  var rz; addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { S.draw(); G.draw(); chart(); }, 100); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { S.draw(); G.draw(); });
  $("yr").textContent = new Date().getFullYear();
})();
