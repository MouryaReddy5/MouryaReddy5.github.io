// "Why does one slow machine slow everyone?" 100 machines, each slow 1 time in 100, and what asking again does.
(function () {
  var $ = function (i) { return document.getElementById(i); }, again = 0, seed = 7, now, past = [];
  function rnd() { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function ms() { return rnd() < .01 ? 100 : 2 + rnd() * 4; }
  function customer() { var a = []; for (var i = 0; i < 100; i++) a.push([ms(), ms()]); return a; }
  /* how long one customer waits for the first n machines */
  function wait(c, n) { var w = 0, slow = 0, saved = 0, cls = c.map(function (m, i) { if (i >= n) return ""; if (m[0] <= 10) { w = Math.max(w, m[0]); return "lm-q"; } if (again && m[1] <= 10) { saved++; w = Math.max(w, 10 + m[1]); return "lm-a"; } slow++; w = Math.max(w, 100); return "lm-s"; }); return { w: w, slow: slow, saved: saved, cls: cls }; }
  function draw() {
    var n = +$("lmN").value, r = wait(now, n), P = past.map(function (c) { return wait(c, n).w; }), late = P.filter(function (w) { return w > 50; }).length, p = again ? .0001 : .01, all = 100 * (1 - Math.pow(1 - p, n));
    $("lmGrid").innerHTML = r.cls.map(function (c) { return "<i" + (c ? " class=\"" + c + "\"" : "") + "></i>"; }).join(""); $("lmNN").textContent = n;
    $("lmPast").innerHTML = P.map(function (w) { return "<i" + (w > 50 ? " class=\"lm-s\"" : "") + " style=\"height:" + Math.max(6, w) + "%\"></i>"; }).join("");
    $("lmT").textContent = r.slow ? "This customer waits 100 ms" : "This customer waits " + Math.round(r.w) + " ms";
    $("lmS").textContent = (r.slow ? r.slow + (r.slow > 1 ? " machines were" : " machine was") + " slow. " : r.saved ? r.saved + (r.saved > 1 ? " machines were slow, but copies" : " machine was slow, but a copy") + " answered instead (green). " : "No machine was slow. ") + late + " of the last 20 customers had to wait. Over a long time, it's " + (all < .1 ? "fewer than 0.1" : all < 10 ? all.toFixed(1).replace(/\.0$/, "") : Math.round(all)) + "%.";
  }
  function next() { now = customer(); past.push(now); if (past.length > 20) past.shift(); }
  function pills(id, names, on, set) { names.forEach(function (n, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = n; b.setAttribute("aria-pressed", i === on); b.onclick = function () { set(i); [].forEach.call($(id).children, function (y) { y.setAttribute("aria-pressed", y === b); }); }; $(id).appendChild(b); }); }
  for (var i = 0; i < 20; i++) next();
  while (!wait(now, 100).slow) next();
  pills("lmHow", ["Wait for it", "Ask a copy after 10 ms"], 0, function (i) { again = i; draw(); }); $("lmN").oninput = draw; $("lmGo").onclick = function () { next(); draw(); }; draw();

  /* ---------- everyone tries again ---------- */
  var one = 0;
  function chain() {
    var L = +$("lmL").value, k = +$("lmK").value, h = "", c = 1;
    for (var i = 0; i < 5; i++) { if (i < L) c *= !one || i === 0 ? k : 1; h += i < L ? "<div>Program " + (i + 1) + "<b>×" + c + "</b></div>" : "<div class=\"lm-off\"><br>–</div>"; }
    $("lmChain").innerHTML = h + "<div class=\"lm-db\">Database<b>×" + c + "</b></div>"; $("lmLN").textContent = L; $("lmKN").textContent = k;
    $("lmV").innerHTML = c === 1 ? "<b>The database gets each question once.</b> Nobody tries again, so one lost message is a failed payment." : "<b>The database gets " + c + " times the work,</b> " + (one ? "because only the first program tries again. A longer chain doesn't make it worse." : L > 1 ? "just when it's already in trouble: " + Array(L).fill(k).join(" × ") + " = " + c + "." : "just when it's already in trouble.");
  }
  pills("lmWho", ["Everyone", "Only the first one"], 0, function (i) { one = i; chain(); }); $("lmL").oninput = $("lmK").oninput = chain; chain();

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
})();
