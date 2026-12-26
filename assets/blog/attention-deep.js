// The worked example and the 64 real products in "How does a model know which words matter?"
(function () {
  var $ = function (i) { return document.getElementById(i); }, D = window.ATTENTION;
  /* ---------- a tiny head, worked by hand ---------- */
  var W = ["Baker", "Foster", "Miller", "John"], K = [[3, 0, 0, 1], [0, 3, 0, 1], [0, 0, 3, 1], [0, 0, 0, 0]], V = [[2, 0], [0, 2], [1, 1], [0, 0]];
  var MEAN = ["comes after Anna", "comes after John", "comes after Kate", "is a surname"], WHO = [["Anna", [3, 0, 0, 1]], ["John", [0, 3, 0, 1]], ["Kate", [0, 0, 3, 1]], ["Nobody", [0, 0, 0, 1]]];
  var q = [0, 3, 0, 1], n = function (v) { return String(v).replace("-", "\u2212"); };
  function toy() {
    var sum = K.map(function (k) { return k.reduce(function (a, x, i) { return a + x * q[i]; }, 0); }), sc = sum.map(function (x) { return x / 2; }), ex = sc.map(Math.exp), tot = ex.reduce(function (a, b) { return a + b; }), sh = ex.map(function (e) { return e / tot; });
    var f = function (e) { return e >= 100 ? Math.round(e).toLocaleString("en-US") : e.toFixed(2); };
    $("tRows").innerHTML = K.map(function (k, i) { return '<div class="tr"><b>' + W[i] + "</b><span>" + k.map(function (x, j) { return '<i class="' + (x * q[j] ? "on" : "") + '">' + n(q[j]) + "&times;" + x + "</i>"; }).join("<em>+</em>") + '</span><span class="te">= ' + n(sum[i]) + "<em>&divide; 2 =</em><b>" + n(sc[i].toFixed(1)) + "</b></span></div>"; }).join("");
    $("tSum").textContent = "The total here is " + f(tot) + ".";
    $("tShare").innerHTML = W.map(function (w, i) { return '<div class="tr sh"><b>' + w + '</b><span class="tw">' + f(ex[i]) + '</span><div><i style="width:' + sh[i] * 100 + '%"></i></div><b>' + (sh[i] * 100).toFixed(1) + "%</b></div>"; }).join("");
    var o = [0, 1].map(function (j) { return sh.reduce(function (a, s, i) { return a + s * V[i][j]; }, 0).toFixed(2); });
    $("tOut").innerHTML = W.slice(0, 3).map(function (w, i) { return "<span>" + sh[i].toFixed(3) + " &times; [" + V[i].join(", ") + "]</span>"; }).join("<em>+</em>") + "<em>=</em><b>[" + o.join(", ") + "]</b>";
    [].forEach.call($("tWho").children, function (b, i) { b.setAttribute("aria-pressed", WHO[i][1].join() === q.join()); });
    q.forEach(function (x, i) { $("tq" + i).textContent = n(x); $("tm" + i).disabled = x <= -3; $("tp" + i).disabled = x >= 6; });
  }
  WHO.forEach(function (w) { var b = document.createElement("button"); b.type = "button"; b.textContent = w[0]; b.onclick = function () { q = w[1].slice(); toy(); }; $("tWho").appendChild(b); });
  $("tQ").innerHTML = MEAN.map(function (m, i) { return "<div><small>" + m + '</small><span><button type="button" id="tm' + i + '" aria-label="Lower: ' + m + '">&minus;</button><b id="tq' + i + '" aria-live="polite"></b><button type="button" id="tp' + i + '" aria-label="Raise: ' + m + '">+</button></span></div>'; }).join("");
  MEAN.forEach(function (m, i) { $("tm" + i).onclick = function () { q[i]--; toy(); }; $("tp" + i).onclick = function () { q[i]++; toy(); }; });
  toy();

  /* ---------- 64 real products ---------- */
  var R = D.runs[1], sel = R.tokens.indexOf(" Foster"), last = R.tokens.length - 1, neg = function (v, d) { return v.toFixed(d).replace("-", "\u2212"); };
  $("mSent").innerHTML = R.tokens.map(function (t, i) { return '<button type="button" class="st" data-i="' + i + '"><small></small><b>' + t.trim() + "</b></button>"; }).join("");
  function prod() {
    var P = D.products[sel], sum = P.reduce(function (a, b) { return a + b; }, 0), box = $("mChart"), w = Math.max(280, box.clientWidth), H = 290, L = 34, T = 14, B = 10, HI = 32, LO = -98, bw = (w - L) / 64;
    var y = function (v) { return T + (H - T - B) * (HI - v) / (HI - LO); }, g = '<svg viewBox="0 0 ' + w + " " + H + '" role="img" aria-label="64 products for ' + R.tokens[sel].trim() + ", adding up to " + sum.toFixed(1) + '">';
    [25, 0, -25, -50, -75].forEach(function (v) { g += '<g class="grid"><line x1="' + L + '" x2="' + w + '" y1="' + y(v) + '" y2="' + y(v) + '"/></g><g class="axis"><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + n(v) + "</text></g>"; });
    P.forEach(function (v, i) { g += '<rect x="' + (L + i * bw + 0.75).toFixed(1) + '" width="' + (bw - 1.5).toFixed(1) + '" y="' + Math.min(y(0), y(v)).toFixed(1) + '" height="' + Math.max(1, Math.abs(y(v) - y(0))).toFixed(1) + '" rx="1" style="fill:var(' + (v >= 0 ? "--c1" : "--accent") + ')"/>'; });
    box.querySelector(".cv").innerHTML = g + "</svg>";
    var svg = box.querySelector("svg"), tip = box.querySelector(".tip");
    svg.onpointermove = svg.onpointerdown = function (e) {
      var i = Math.max(0, Math.min(63, Math.floor((e.clientX - svg.getBoundingClientRect().left - L) / bw)));
      tip.innerHTML = '<span class="k">number ' + (i + 1) + " of 64</span><br>" + neg(P[i], 1); tip.style.display = "block"; tip.style.left = Math.max(4, Math.min(w - tip.offsetWidth - 4, L + i * bw - tip.offsetWidth / 2)) + "px";
    };
    svg.onpointerleave = function () { tip.style.display = "none"; }; tip.style.display = "none";
    var a = R.att[sel], s = R.score[sel];
    $("mSay").innerHTML = "<b>" + R.tokens[sel].trim() + "</b>: the 64 products add up to " + neg(sum, 1) + ". Divided by 8, that's a score of <b>" + neg(s, 1) + "</b>, and a share of <b>" + (a < 0.01 ? "under 1%" : Math.round(a * 100) + "%") + "</b>.";
    [].forEach.call($("mSent").children, function (b, i) { b.classList.toggle("cur", i === sel); b.setAttribute("aria-pressed", i === sel); });
  }
  $("mSent").addEventListener("click", function (e) { var b = e.target.closest("[data-i]"); if (b) { sel = +b.dataset.i; prod(); } });
  prod(); var z; addEventListener("resize", function () { clearTimeout(z); z = setTimeout(prod, 100); });
  $("copy").onclick = function () { var b = this; navigator.clipboard.writeText($("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); };
})();
