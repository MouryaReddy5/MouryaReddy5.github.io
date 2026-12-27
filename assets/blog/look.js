// "How does a model look things up?" Word search runs here; meaning and close-reading scores were computed on a laptop.
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var P = [
 [
  "Light in the air",
  "Air scatters short waves of sunlight far more than long ones. So blue light reaches us from every direction overhead."
 ],
 [
  "Paint: Sky Blue",
  "Sky Blue is our best-selling wall paint. Why is Sky Blue so popular? It is calm, bright and easy to match."
 ],
 [
  "Red evenings",
  "At sunset, light crosses much more air. Most of the short waves are lost on the way, and red and orange are left."
 ],
 [
  "The color of the sea",
  "Deep water looks blue mainly because water absorbs red light. Its color also changes with the weather above."
 ],
 [
  "Evenings on Mars",
  "Fine dust makes the Martian sky look butterscotch by day. Near the setting sun, it turns blue."
 ],
 [
  "Making a rainbow",
  "Each raindrop bends sunlight and splits it into bands of color, from red to violet."
 ],
 [
  "Clouds",
  "Cloud drops are large, so they scatter every color about equally. Mixed together, that looks white."
 ],
 [
  "Night",
  "After dark there is no sunlight to scatter, so you see straight through to the stars."
 ],
 [
  "Washer error E17",
  "E17 means the washing machine cannot drain. Clean the filter and check the hose for a kink."
 ],
 [
  "Washer error E71",
  "E71 means the washing machine door is not locked. Close it firmly and start again."
 ],
 [
  "Bakery hours",
  "The bakery on Mill Lane opens at 8 and closes at 6. It is closed on Sundays."
 ],
 [
  "Feeling low in winter",
  "Short days can leave people tired and sad. Bright light in the morning helps some of them."
 ]
];
  var Q = [{"q": "Why is the sky blue?", "m": [0.674, 0.646, 0.471, 0.55, 0.555, 0.356, 0.46, 0.377, 0.009, -0.016, 0.05, 0.226], "c": [-0.3, 5.6, -10.5, 0.5, -0.2, -10.4, -8.8, -10.5, -11.3, -11.3, -11.3, -11.1]}, {"q": "washing machine E17", "m": [-0.034, -0.039, -0.05, 0.038, 0.029, 0.113, 0.042, -0.037, 0.639, 0.62, 0.01, 0.004], "c": [-11.2, -11.3, -11.2, -11.2, -11.3, -11.2, -11.3, -11.2, 8.7, 1.3, -11.3, -11.2]}, {"q": "When can I buy bread?", "m": [-0.027, 0.015, 0.063, -0.031, 0.166, 0.018, -0.022, 0.143, -0.099, -0.039, 0.394, 0.064], "c": [-11.2, -11.4, -11.2, -11.3, -11.3, -11.3, -11.3, -11.3, -11.4, -11.4, -11.2, -11.2]}, {"q": "I feel down when it gets dark early", "m": [0.175, 0.195, 0.37, 0.179, 0.351, 0.148, 0.183, 0.397, 0.02, 0.01, 0.065, 0.591], "c": [-11.1, -11.3, -10.9, -11.2, -11.1, -11.2, -11.3, -5.9, -11.4, -11.4, -11.3, -5.7]}];
  var RIGHT = [0, 8, 10, 11], st = { q: 0, m: 0 };
  function group(el, names, cb) { names.forEach(function (t, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.setAttribute("aria-pressed", i === 0); b.onclick = function () { [].forEach.call(el.children, function (x) { x.setAttribute("aria-pressed", x === b); }); cb(i); }; el.appendChild(b); }); }

  /* ---------- word search (BM25) ---------- */
  function words(s) { return s.toLowerCase().match(/[a-z0-9]+/g) || []; }
  var D = P.map(function (p) { return words(p[0] + ". " + p[1]); }), avg = D.reduce(function (s, d) { return s + d.length; }, 0) / D.length;
  function count(d, t) { return d.filter(function (x) { return x === t; }).length; }
  function bm25(q) {
    var W = words(q).filter(function (t, i, a) { return a.indexOf(t) === i; });
    return D.map(function (d) { return W.reduce(function (s, t) { var n = D.filter(function (x) { return x.indexOf(t) >= 0; }).length, c = count(d, t); return n ? s + Math.log(1 + (D.length - n + 0.5) / (n + 0.5)) * c * 2.2 / (c + 1.2 * (0.25 + 0.75 * d.length / avg)) : s; }, 0); });
  }
  function order(s) { return s.map(function (v, i) { return i; }).sort(function (a, b) { return s[b] - s[a] || a - b; }); }
  function mix(a, b) { var s = {}; [a, b].forEach(function (l) { l.forEach(function (i, p) { s[i] = (s[i] || 0) + 1 / (61 + p); }); }); return s; }
  function search(q, m) {
    var w = bm25(Q[q].q), rw = order(w).filter(function (i) { return w[i] > 0; }), rv = order(Q[q].m), s, ids;
    if (m === 0) return rw.map(function (i) { return [i, w[i].toFixed(1)]; });
    if (m === 1) return rv.map(function (i) { return [i, Q[q].m[i].toFixed(2)]; });
    s = mix(rw, rv); ids = Object.keys(s).map(Number).sort(function (a, b) { return s[b] - s[a]; });
    if (m === 2) return ids.map(function (i) { return [i, s[i].toFixed(4)]; });
    return ids.sort(function (a, b) { return Q[q].c[b] - Q[q].c[a]; }).map(function (i) { return [i, Q[q].c[i].toFixed(1).replace("-", "\u2212")]; });
  }
  var SAY = [
    ["The paint shares the words, so it wins. The page that explains the sky shares only \u201cthe\u201d.", "The model for meaning finds the page about scattered light, even without the word \u201csky\u201d.", "The paint is near the top of both lists, so it beats a page that only one list likes.", "Even the careful reader likes the paint. Its text really does ask \u201cWhy is Sky Blue so popular?\u201d"],
    ["\u201cE17\u201d is on one page only, so that page wins clearly.", "It's first, but look at the scores. A different fault is almost level.", "Both lists agree on the first two.", "Reading the question and the page together tells the two codes apart clearly."],
    ["No page has \u201cbuy\u201d or \u201cbread\u201d. One happens to have \u201ccan\u201d.", "No shared words at all, but a bakery is about bread.", "The page with \u201ccan\u201d gets points from both lists, so it beats the bakery. Mixing made this one worse.", "All the scores are very low, so the order means nothing. It doesn't think any page answers this."],
    ["The words match \u201cdark\u201d, so you get the stars.", "It finds the page about low mood, though it never says \u201cdown\u201d or \u201cdark\u201d.", "The right page isn't in the top four, because the word search never found it at all.", "Close reading puts it back on top, but only just."]];
  function hero() {
    var L = search(st.q, st.m), r = RIGHT[st.q], ids = L.map(function (x) { return x[0]; }), pos = ids.indexOf(r) + 1, h = "", k;
    for (k = 0; k < 4; k++) h += L[k] ? '<div class="hit' + (L[k][0] === r ? " yes" : "") + '"><b>' + (k + 1) + "</b><div><strong>" + P[L[k][0]][0] + "</strong><p>" + P[L[k][0]][1] + "</p></div><i>" + L[k][1] + "</i></div>" : '<div class="hit none"><b>' + (k + 1) + "</b><div><p>no other page has any of these words</p></div></div>";
    $("hits").innerHTML = h;
    $("hT").textContent = pos === 1 ? "The right page is first" : pos ? "The right page is number " + pos : "The right page isn't found";
    $("hS").textContent = SAY[st.q][st.m];
  }
  group($("hQ"), Q.map(function (q) { return q.q; }), function (i) { st.q = i; hero(); });
  group($("hM"), ["words", "meaning", "both", "both, then read closely"], function (i) { st.m = i; hero(); });
  hero();

  /* ---------- measured on 107 pieces of this blog ---------- */
  var N = ["Words", "Meaning", "Both", "Both, then read closely"], B = [[[88, 96], [73, 97], [87, 97], [97, 100]], [[32, 54], [45, 72], [42, 75], [52, 84]]];
  var BS = ["When the question uses the page's own words, plain word search is hard to beat.", "In other words, everything gets worse, and word search falls the most. Close reading helps in both cases."];
  function bars(k) { $("bars").innerHTML = B[k].map(function (v, i) { return '<div class="lb"><span>' + N[i] + '</span><div><i style="width:' + v[1] + '%"></i><i class="top" style="width:' + v[0] + '%"></i></div><b>' + v[1] + "%<small>first " + v[0] + "%</small></b></div>"; }).join(""); $("bS").textContent = BS[k]; }
  group($("bQ"), ["the page's own words", "other words"], bars); bars(0);

  /* ---------- answers with right, wrong and no pages: [right, wrong, didn't know] ---------- */
  var R = [[[4, 20, 0], "It makes something up", "It never saw these shops, but it named a day every time. Four were right by luck."],
    [[24, 0, 0], "All 24 are right", "With the page in front of it, this is just reading. It also got all 24 when four other shops' pages came along."],
    [[0, 22, 2], "Wrong, and sounding sure", "It got a page about a different shop. In 22 answers it gave that shop's day, as if it belonged to the shop I asked about."],
    [[0, 0, 24], "It admits it doesn't know", "The same wrong pages, plus one rule: use only the page, and if it doesn't say, answer \u201cI don't know.\u201d"]];
  function read(k) { var v = R[k][0], h = ""; for (var i = 0; i < 24; i++) h += '<i class="' + (i < v[0] ? "ok" : i < v[0] + v[1] ? "no" : "") + '"></i>'; $("sq").innerHTML = h + "<span><b>" + v[0] + "</b> right, <b>" + v[1] + "</b> wrong, <b>" + v[2] + "</b> didn't know</span>"; $("rT").textContent = R[k][1]; $("rS").textContent = R[k][2]; }
  group($("rQ"), ["no page", "the right page", "another shop's page", "another shop's page, with a rule"], read); read(0);

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
  window.lookDemo = { search: search };
})();
