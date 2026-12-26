// "How do servers agree when some of them crash?" — a live Raft cluster you can break.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches, SPEED = 55; // simulated ms per real second
  var R, letter, running = !still, seen = false, prev = 0, acc = 0, W = 0, pos = [], el = [], evAt = 0, lastTell = { p: 0, t: -1e9 }, shown = [0, 0, 0, 0, 0];
  var NS = "http://www.w3.org/2000/svg", MAX = 8;
  function mk(tag, cls, parent) { var e = document.createElementNS(NS, tag); if (cls) e.setAttribute("class", cls); parent.appendChild(e); return e; }
  function set(e, o) { for (var k in o) e.setAttribute(k, o[k]); }
  function name(k) { return "Server " + (k + 1); }
  function next() { letter++; return String.fromCharCode(65 + (letter - 1) % 26); }

  function layout() {
    var svg = $("net"); W = Math.max(290, svg.parentNode.clientWidth); W = Math.min(W, 400); var H = 316, cx = W / 2, cy = 172, rx = Math.min(140, W / 2 - 48), ry = 116;
    svg.innerHTML = ""; svg.setAttribute("viewBox", "0 0 " + W + " " + H); pos = []; el = [];
    for (var i = 0; i < 5; i++) { var a = -Math.PI / 2 + i * 2 * Math.PI / 5; pos.push({ x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) }); }
    svg._links = []; var gl = mk("g", "links", svg);
    for (i = 0; i < 5; i++) for (var j = i + 1; j < 5; j++) { var l = mk("line", "", gl); set(l, { x1: pos[i].x, y1: pos[i].y, x2: pos[j].x, y2: pos[j].y }); svg._links.push([i, j, l]); }
    svg._dots = mk("g", "dots", svg);
    pos.forEach(function (p, k) {
      var g = mk("g", "node", svg); set(g, { tabindex: 0, role: "button", transform: "translate(" + p.x + " " + p.y + ")" });
      var o = { g: g, ring: mk("circle", "ring", g), body: mk("circle", "body", g), num: mk("text", "num", g), term: mk("text", "term", g) };
      set(o.ring, { r: 37, pathLength: 1, transform: "rotate(-90)" }); set(o.body, { r: 31 }); set(o.num, { y: 0, "text-anchor": "middle" }); set(o.term, { y: 16, "text-anchor": "middle" }); o.num.textContent = k + 1;
      var hit = function () { if (R.nodes[k].up) R.crash(k); else R.restart(k); fresh(); draw(); };
      g.addEventListener("click", hit); g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hit(); } });
      el.push(o);
    });
  }
  function tell(p, title, text) { // a more important message holds the line for a moment
    if (p < lastTell.p && performance.now() - lastTell.t < 2600) return;
    lastTell = { p: p, t: performance.now() }; $("rTitle").textContent = title; $("rSay").innerHTML = text;
  }
  function fresh() { lastTell.p = 0; } // the reader just did something: answer it now
  function split() { return R.side.some(function (x) { return x !== R.side[0]; }); }
  function group(k) { return R.nodes.filter(function (v) { return v.up && R.side[v.id] === R.side[k]; }).length; }
  function narrate() {
    for (; evAt < R.events.length; evAt++) {
      var e = R.events[evAt], k = e.id, w = "<b>" + (e.x && e.x.val || e.x) + "</b>";
      if (e.kind === "crash") {
        var up = R.nodes.filter(function (v) { return v.up; }).length;
        if (up < 3) tell(5, "Only " + up + (up === 1 ? " server is" : " servers are") + " left", "A majority of five is three. Without it, no leader can be chosen and nothing new can be committed. The group stops, but it never gives a wrong answer.");
        else if (e.x === "leader" && !split()) tell(4, name(k) + ", the leader, has crashed", "Nobody tells the others. They simply stop hearing from it. The first one whose ring runs out will ask to take over.");
        else tell(3, name(k) + " has crashed", (split() ? "The group can only make progress if three servers can still reach each other." : "The others carry on, because a majority is still up.") + " Its saved log stays on its disk.");
      } else if (e.kind === "restart") tell(3, name(k) + " is back", "It still has its old log. The leader will send whatever it missed.");
      else if (e.kind === "campaign") {
        if (group(k) >= 3) tell(2, name(k) + " asks for votes", "It heard nothing for too long, so it starts <b>term " + e.term + "</b> and votes for itself. It needs 3 votes out of 5.");
        else tell(1, name(k) + " asks for votes, but can't win", "It can reach only " + group(k) + " of 5 servers, itself included, and it needs 3 votes. It will keep trying.");
      } else if (e.kind === "leader") tell(4, name(k) + " wins term " + e.term, "It has a majority of the votes. Its regular messages reset everyone's ring, which keeps them from starting another election.");
      else if (e.kind === "write") {
        if (group(k) >= 3) tell(3, name(k) + " writes down " + (e.x), w + " is outlined because it isn't safe yet. It must reach 3 servers first.");
        else tell(3, name(k) + " takes " + e.x + ", but can't commit it", "It still thinks it's the leader, but it can reach only " + group(k) + " of 5. " + w + " stays outlined, and the client is never told it's safe.");
      } else if (e.kind === "commit") tell(3, e.x.val + " is committed", w + " is on at least 3 servers. Any future majority must include one of them, so it can't be lost.");
      else if (e.kind === "erase") tell(5, name(k) + " throws away " + e.x.map(function (z) { return z.val; }).join(", "), "Its log disagreed with the new leader's. The entry was never committed, so nobody was promised it.");
      else if (e.kind === "cut") tell(5, "The network is cut", R.nodes.every(function (v) { return v.up; }) ? "The old leader is on the small side, with 2 servers. The 3 on the other side will choose their own. Once they have, try sending a write." : "Two servers are on one side and three on the other. Only a side with three running servers can choose a leader and commit.");
      else if (e.kind === "heal") tell(4, "The network is back", "The higher term wins. A leader from an older term steps down as soon as it hears about the newer one.");
      else if (e.kind === "stepdown") tell(4, name(k) + " steps down", "It heard from a newer term, so its time as leader is over.");
    }
  }
  function draw() {
    narrate();
    R.nodes.forEach(function (v, k) {
      var o = el[k], role = v.up ? v.role : "off"; o.g.setAttribute("class", "node " + role);
      o.term.textContent = v.up ? "term " + v.term : "off"; o.g.setAttribute("aria-label", name(k) + ", " + (v.up ? v.role + ", term " + v.term + ". Press to crash it" : "crashed. Press to restart it"));
      var f = v.up && v.role !== "leader" ? Math.max(0, Math.min(1, (v.deadline - R.now) / v.span)) : v.up ? 1 : 0; o.ring.style.strokeDasharray = f.toFixed(3) + " 2";
    });
    $("net")._links.forEach(function (l) { l[2].setAttribute("class", R.side[l[0]] !== R.side[l[1]] || !R.nodes[l[0]].up || !R.nodes[l[1]].up ? "gone" : ""); });
    $("net")._dots.innerHTML = R.msgs.map(function (m) {
      var f = Math.min(1, (R.now + acc - m.sent) / (m.at - m.sent)), a = pos[m.from], b = pos[m.to], big = m.type === "append" && m.entries.length;
      return '<circle class="' + (m.type === "ask" || m.type === "vote" ? "vote" : big ? "data" : "beat") + '" cx="' + (a.x + (b.x - a.x) * f).toFixed(1) + '" cy="' + (a.y + (b.y - a.y) * f).toFixed(1) + '" r="' + (big ? 7 : m.type === "ask" || m.type === "vote" ? 6 : 3.5) + '"/>'; }).join("");
    var longest = Math.max.apply(null, R.nodes.map(function (v) { return v.log.length; })), from = Math.max(0, longest - MAX), h = "";
    R.nodes.forEach(function (v, k) {
      shown[k] = Math.max(shown[k], v.commit); // a crashed server forgets this number, but its committed entries are still safe
      h += '<div class="lrow' + (v.up ? "" : " off") + (v.up && v.role === "leader" ? " lead" : "") + '"><span>' + (k + 1) + "</span>";
      for (var i = from; i < from + MAX; i++) { var e = v.log[i]; h += e ? '<i class="' + (i < shown[k] ? "ok" : "") + '">' + e.val + "<sub>" + e.term + "</sub></i>" : "<i class='none'></i>"; }
      h += "</div>";
    });
    if ($("logs")._h !== h) { $("logs").innerHTML = h; $("logs")._h = h; }
    $("bCut").textContent = split() ? "Mend the network" : "Cut the network"; $("bLead").disabled = !R.leaders().length; $("bAll").disabled = !split() && R.nodes.every(function (v) { return v.up; });
    $("bPause").textContent = running ? "Pause" : "Play";
  }
  function boss() { return R.leaders().sort(function (a, b) { return b.term - a.term; })[0]; }
  $("bWrite").onclick = function () {
    var L = R.leaders();
    if (!L.length) { lastTell.p = 0; tell(3, "There's no leader right now", "The client has to wait and try again. A write needs a leader to put it in order."); return; }
    L.sort(function (a, b) { return group(a.id) - group(b.id); }).forEach(function (v) { v.wrote = next(); R.write(v.id, v.wrote); }); fresh(); draw();
    if (L.length > 1) { var a = L[0], b = L[L.length - 1]; tell(9, "Two leaders, two letters", name(a.id) + " takes <b>" + a.wrote + "</b> but reaches only " + group(a.id) + " of 5, so it can't commit it. " + name(b.id) + " takes <b>" + b.wrote + "</b>" + (group(b.id) >= 3 ? " and reaches " + group(b.id) + ". Watch which one fills in." : ", and it can't commit either.")); }
  };
  $("bLead").onclick = function () { var b = boss(); if (b) R.crash(b.id); fresh(); draw(); };
  $("bCut").onclick = function () {
    if (split()) R.heal();
    else { var b = boss(), k = b ? b.id : 0, m = (k + 1) % 5; R.cut([0, 1, 2, 3, 4].map(function (i) { return i === k || i === m ? 1 : 0; })); }
    fresh(); draw();
  };
  $("bAll").onclick = function () { if (split()) R.heal(); R.nodes.forEach(function (v) { R.restart(v.id); }); fresh(); draw(); };
  $("bPause").onclick = function () { running = !running; draw(); };
  function start() {
    R = Raft(5, 11); letter = 0; while (!R.leaders().length) R.step(); for (var i = 0; i < 60; i++) R.step();
    for (var w = 0; w < 2; w++) { R.write(boss().id, next()); for (i = 0; i < 120; i++) R.step(); }
    R.events.length = 0; evAt = 0; var b = boss();
    tell(0, name(b.id) + " is the leader", "It sends regular messages so the others know it's alive. A and B are filled in because they're <b>committed</b>. Now try to break it.");
  }
  function frame(t) {
    var dt = Math.min(0.1, (t - prev) / 1000 || 0); prev = t;
    if (running && seen && !document.hidden) { acc += dt * SPEED; while (acc >= 1) { R.step(); acc--; } draw(); }
    requestAnimationFrame(frame);
  }
  start(); layout(); draw();
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }, { threshold: 0.15 }).observe($("net")); else seen = true;
  var rz; addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { layout(); draw(); }, 120); });
  requestAnimationFrame(frame);
  window.raftDemo = { get: function () { return R; }, run: function (ms) { for (var i = 0; i < ms; i++) R.step(); lastTell.p = 0; draw(); }, pause: function () { running = false; draw(); } }; // used by my checks

  /* ---------- waiting times ---------- */
  var E = [["same for all", null, 0], ["0 to 10 ms", 1716, 0.001], ["0 to 25 ms", 482, 0.212], ["0 to 50 ms", 193, 0.637], ["0 to 150 ms", 199, 0.922]];
  $("elect").innerHTML = '<div class="hb-h"><span>random extra wait</span><span>typical time without a leader</span><span>won first try</span></div>' + E.map(function (r) {
    var w = r[1] == null ? 100 : 100 * r[1] / 1716; return '<div class="hb' + (r[1] == null ? " never" : "") + '"><span>' + r[0] + '</span><span class="nb-t"><i style="width:' + w + '%"></i><em style="left:' + (r[1] == null ? 0 : w) + '%">' + (r[1] == null ? "no leader in any of 1,000 runs" : r[1].toLocaleString("en-US") + " ms") + "</em></span><span>" + (r[2] < 0.01 ? r[2] ? "<1%" : "0%" : Math.round(100 * r[2]) + "%") + "</span></div>"; }).join("");
  /* ---------- group sizes ---------- */
  $("sizes5").innerHTML = [3, 4, 5, 7].map(function (n) { var m = Math.floor(n / 2) + 1, d = ""; for (var i = 0; i < n; i++) d += '<i class="' + (i < m ? "in" : "") + '"></i>'; return '<div class="gs"><b>' + n + ' servers</b><span class="gd" aria-hidden="true">' + d + "</span><span>needs " + m + ", can lose <b>" + (n - m) + "</b></span></div>"; }).join("");
  $("yr").textContent = new Date().getFullYear();
})();
