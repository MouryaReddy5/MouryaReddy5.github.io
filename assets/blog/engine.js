// "How do you build a fast engine?" A real bug fix by Qwen3-8B on an Apple M5, replayed trip by trip.
(function () {
  var $ = function (i) { return document.getElementById(i); }, P = ["def"," total","(numbers","):\n","   "," result"," ="," ","0","\n","   "," for"," n"," in"," numbers",":\n","       "," result"," +="," n","\n","   "," return"," result","\n\n","def"," average","(numbers","):\n","   "," result"," ="," ","0","\n","   "," for"," n"," in"," numbers",":\n","       "," result"," +="," n"," "," #"," Fixed",":"," accumulate"," sum"," instead"," of"," over","writing","\n","   "," return"," result"," /"," len","(numbers",")\n\n","def"," largest","(numbers","):\n","   "," result"," ="," numbers","[","0","]\n","   "," for"," n"," in"," numbers",":\n","       "," if"," n"," >"," result",":\n","           "," result"," ="," n","\n","   "," return"," result","\n\n","def"," smallest","(numbers","):\n","   "," result"," ="," numbers","[","0","]\n","   "," for"," n"," in"," numbers",":\n","       "," if"," n"," <"," result",":\n","           "," result"," ="," n","\n","   "," return"," result","\n\n","def"," spread","(numbers","):\n","   "," return"," largest","(numbers",")"," -"," smallest","(numbers",")\n\n","def"," report","(name",","," numbers","):\n","   "," print","(name",")\n","   "," print","(\""," "," total","  "," \","," total","(numbers","))\n","   "," print","(\""," "," average"," \","," average","(numbers","))\n","   "," print","(\""," "," largest"," \","," largest","(numbers","))\n","   "," print","(\""," "," smallest","\","," smallest","(numbers","))\n","   "," print","(\""," "," spread"," "," \","," spread","(numbers","))\n","``","`\n"];
  // each trip: [tokens written, tokens that came from the file, milliseconds]
  var TRIPS = [[33,32,71.8],[12,11,66.7],[1,0,53.9],[1,0,49.8],[1,0,48.9],[1,0,49.8],[1,0,49.3],[1,0,49.8],[1,0,49.0],[1,0,49.5],[1,0,48.9],[1,0,48.9],[2,1,65.2],[2,1,72.0],[33,32,71.7],[2,1,72.4],[2,1,72.4],[33,32,72.2],[33,32,72.2],[2,1,54.8],[33,32,72.2],[1,0,49.9]], NAIVE = [[220,253,286,319,352,385,418],[266.8,274.2,359.4,339.0,432.5,517.4,511.8]], READ = 266.8, STEP = 49.8;
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches, now = 2, raf = 0;
  var RUN = [
    P.map(function (x, i) { var a = NAIVE[0], b = NAIVE[1], n = 220 + i, k = 0; while (k < a.length - 2 && a[k + 1] < n) k++; return [1, 0, b[k] + (b[k + 1] - b[k]) * (n - a[k]) / (a[k + 1] - a[k])]; }),
    P.map(function (x, i) { return [1, 0, i ? STEP : READ]; }),
    [[1, 0, READ]].concat(TRIPS)
  ];
  var SAY = [["Read everything again", "Every token costs a trip through the question and all it wrote so far. The trips get slower as the text grows."], ["Keep notes", "Each trip reads only the newest token. But it's still one trip for each token."], ["Copy guesses", "Most of the file arrives in five big steps. Then watch it slow down at the comment."]];
  function total(r) { return r.reduce(function (s, x) { return s + x[2]; }, 0); }
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  function draw(ms, end) {
    var r = RUN[now], t = 0, k = 0, n = 0, h = "";
    while (n < r.length && t + r[n][2] <= ms + 0.01) { t += r[n][2]; var c = P.slice(k, k + r[n][1]).join(""), o = P.slice(k + r[n][1], k + r[n][0]).join(""); h += (c ? "<mark>" + esc(c) + "</mark>" : "") + esc(o); k += r[n][0]; n++; }
    $("enCode").innerHTML = h; $("enCode").scrollTop = end ? 0 : 1e5;
    $("enT").textContent = (Math.min(ms, total(r)) / 1000).toFixed(1) + " s"; $("enN").textContent = n; $("enK").textContent = k;
    return n < r.length;
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; $("enGo").textContent = "Play"; }
  function finish() { stop(); draw(1e9, true); }
  function pills(id, names, on, set) { names.forEach(function (x, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = x; b.setAttribute("aria-pressed", i === on); b.onclick = function () { set(i); [].forEach.call($(id).children, function (y) { y.setAttribute("aria-pressed", y === b); }); }; $(id).appendChild(b); }); }
  function pick(i) { now = i; $("enH").textContent = SAY[i][0] + ": " + (total(RUN[i]) / 1000).toFixed(i ? 1 : 0) + " seconds"; $("enS").textContent = SAY[i][1]; finish(); }
  $("enGo").onclick = function () {
    if (raf) return finish();
    var t0 = performance.now(); $("enGo").textContent = "Skip to the end";
    if (calm) return finish();
    (function tick() { if (draw(performance.now() - t0)) raf = requestAnimationFrame(tick); else stop(); })();
  };
  pills("enPick", SAY.map(function (s) { return s[0]; }), 2, pick); pick(2);

  var K = [1, 2, 4, 8, 16, 32, 64], MS = [50.2,51.8,54.9,54.5,65.2,72.4,115.3], ONE = 50.0;
  function bars() {
    var p = +$("enP").value / 100, v = K.map(function (k, i) { return (1 - Math.pow(p, k + 1)) / (1 - p) * ONE / MS[i]; }), m = Math.max.apply(0, v), best = v.indexOf(m), top = Math.max(4, m);
    $("enPN").textContent = Math.round(p * 100) + "%";
    $("enBars").innerHTML = v.map(function (x, i) { return "<div class=\"en-row" + (i === best ? " en-top" : "") + "\"><span>" + K[i] + (i ? " guesses" : " guess") + "</span><i><b style=\"width:" + (x / top * 100).toFixed(1) + "%\"></b></i><em>" + x.toFixed(1) + "\u00d7</em></div>"; }).join("");
    $("enBest").textContent = "Best with " + K[best] + (best ? " guesses. " : " guess. ") + (p > 0.965 ? "When the text is nearly certain, long guesses pay off." : p < 0.55 ? "When the text is hard to guess, there isn't much to win." : "Longer guesses only make the trip slower.");
  }
  $("enP").oninput = bars; bars();

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
})();
