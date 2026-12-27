// "Why does it spend so much time waiting?" A small cache, simulated here, and timings from a real chip.
(function () {
  var $ = function (i) { return document.getElementById(i); }, R = 8, C = 16, L = 8, HIT = 3, TRIP = 400;
  var seed = 5; function rnd() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }
  var along = [], down = [], mixed, i, j;
  for (i = 0; i < R; i++) for (j = 0; j < C; j++) along.push(i * C + j); for (j = 0; j < C; j++) for (i = 0; i < R; i++) down.push(i * C + j);
  mixed = along.slice(); for (i = mixed.length - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); var t = mixed[i]; mixed[i] = mixed[j]; mixed[j] = t; }
  var WALK = [["Along the rows", along], ["Down the columns", down], ["Jumping around", mixed]], mode = 0, room = 4, at = 128, timer = 0, cells = [];
  function run(order, room, upto) { var near = [], trip = {}, trips = 0; for (var k = 0; k < upto; k++) { var s = Math.floor(order[k] / L), p = near.indexOf(s); if (p < 0) { trips++; trip[order[k]] = 1; if (near.length === room) near.shift(); } else near.splice(p, 1); near.push(s); } return { near: near, trip: trip, trips: trips, ticks: trips * TRIP + (upto - trips) * HIT }; }
  for (i = 0; i < R * C; i++) { if (i % C === L) $("mwGrid").appendChild(document.createElement("span")); var c = document.createElement("i"); $("mwGrid").appendChild(c); cells.push(c); }
  function num(n) { return n.toLocaleString("en-US"); }
  function draw() {
    var o = WALK[mode][1], r = run(o, room, at), done = {}; for (var k = 0; k < at; k++) done[o[k]] = 1;
    cells.forEach(function (c, i) { c.className = (r.trip[i] ? "mw-trip " : done[i] ? "mw-read " : "") + (r.near.indexOf(Math.floor(i / L)) >= 0 ? "mw-near " : "") + (at && at < 128 && o[at - 1] === i ? "mw-here" : ""); });
    $("mwRoomN").textContent = room + (room === 1 ? " strip" : " strips"); $("mwT").textContent = (at < 128 ? at + " read: " : "All 128 read: ") + r.trips + (r.trips === 1 ? " trip, " : " trips, ") + num(r.ticks) + " ticks";
    $("mwS").textContent = mode === 0 ? "One trip brings 8 neighbours, and the next 7 reads use them. Even room for one strip is enough." : mode === 1 ? (room < 8 ? "Each step down needs another strip. By the time it comes back to the top, the first strip is gone." : "Now one strip from every row fits, so they're still there when it comes back. It's as good as going along the rows.") : room === 16 ? "Everything fits, so each strip is fetched only once. The order doesn't matter any more." : "There's no pattern to use. It's lucky only when it lands on a strip that's still there.";
  }
  function halt() { clearInterval(timer); timer = 0; $("mwRun").textContent = "Play it"; }
  $("mwRun").onclick = function () { if (timer) return halt(); if (matchMedia("(prefers-reduced-motion: reduce)").matches) { at = 128; return draw(); } this.textContent = "Pause"; if (at >= 128) at = 0; timer = setInterval(function () { at++; draw(); if (at >= 128) halt(); }, 90); };
  $("mwRoom").oninput = function () { halt(); room = +this.value; at = 128; draw(); };
  WALK.forEach(function (x, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = x[0]; b.setAttribute("aria-pressed", i === 0); b.onclick = function () { halt(); mode = i; at = 128; [].forEach.call($("mwWalk").children, function (y) { y.setAttribute("aria-pressed", y === b); }); draw(); }; $("mwWalk").appendChild(b); }); draw();

  /* measured on an Apple M5: ticks per step of a random hunt */
  var T = [3, 3, 3, 3, 12, 12, 14, 27, 29, 32, 75, 255, 380, 398, 399], bars = T.map(function (t) { var e = document.createElement("i"); e.style.height = t / 4 + "%"; $("mwBars").appendChild(e); return e; });
  function size(k) { var kb = 16 << k; return kb < 1024 ? kb + " KB" : kb / 1024 + " MB"; }
  function told() {
    var k = +$("mwSize").value, t = T[k]; bars.forEach(function (b, i) { b.className = i === k ? "mw-sel" : ""; }); $("mwSizeN").textContent = size(k);
    $("mwD").innerHTML = "<b>" + t + " ticks</b> for each step. " + (k < 4 ? "Everything fits in the first cache, right next to the calculating parts." : k < 10 ? "Too big for the first cache, but it fits in the second." : k === 10 ? "This just about fills the second cache, so some steps have to go further." : k === 11 ? "Twice the second cache. Most steps now go further, but some still find it close." : "Nearly every step goes all the way to main memory. In that time, the chip could have done over " + num(Math.floor(t * 6.7 / 100) * 100) + " additions.");
  }
  $("mwSize").oninput = told; told();

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
  window.waitDemo = { run: run, WALK: WALK };
})();
