// The worked examples in "How do servers agree when some of them crash?"
(function () {
  var $ = function (i) { return document.getElementById(i); };
  function group(el, names, cb) { names.forEach(function (t, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.setAttribute("aria-pressed", i === 0); b.onclick = function () { [].forEach.call(el.children, function (x) { x.setAttribute("aria-pressed", x === b); }); cb(i); }; el.appendChild(b); }); }
  function row(name, cells, end, cls) { return '<div class="dl-row ' + (cls || "") + '"><span>' + name + "</span><div>" + cells + "</div><b>" + (end || "") + "</b></div>"; }
  function box(e, cls) { return '<i class="' + (cls || "") + '">' + e[0] + (e[1] ? "<sub>" + e[1] + "</sub>" : "") + "</i>"; }

  /* ---------- 1. the second fastest answer decides ---------- */
  var ACK = [["all close by", [2, 3, 4, 5]], ["one far away", [2, 3, 4, 80]], ["two far away", [2, 3, 70, 80]], ["three far away", [2, 60, 70, 80]]];
  function acks(k) {
    var t = ACK[k][1], c = t.slice().sort(function (a, b) { return a - b; })[1], X = function (v) { return 100 * v / 90; };
    $("acks").innerHTML = t.map(function (v, i) { return '<div class="ak"><span>Server ' + (i + 2) + '</span><div><i class="' + (v <= c ? "in" : "") + '" style="width:' + X(v) + '%"></i><em style="left:' + X(c) + '%"></em></div><b>' + v + " ms</b></div>"; }).join("");
    $("wSay").innerHTML = "Server 1 leads. With its own copy and the two fastest answers, it has three. <b>Committed after " + c + " ms.</b> " + ["Everyone is quick.", "Waiting for all four would take 80 ms.", "Waiting for all four would take 80 ms.", "Now a slow server is needed for every write."][k];
  }
  group($("wPick"), ACK.map(function (a) { return a[0]; }), acks); acks(0);

  /* ---------- 2. who may win ---------- */
  var LOG = [[1, 1, 3, 3], [1, 1, 3], [1, 1, 3, 3], [1, 1, 2, 2, 2], [1, 1]];
  function fresh(a, b) { var x = a[a.length - 1], y = b[b.length - 1]; return x > y || (x === y && a.length >= b.length); }
  function votes(k) {
    var me = LOG[k], n = 0;
    $("votes").innerHTML = LOG.map(function (l, i) {
      var y = fresh(me, l); if (y) n++; var why = i === k ? "asks, votes for itself" : y ? "yes" : l[l.length - 1] > me[me.length - 1] ? "no, term " + l[l.length - 1] + " beats " + me[me.length - 1] : "no, mine is longer";
      return row("Server " + (i + 1), l.map(function (t) { return box([t], "t" + t); }).join(""), why, y ? "yes" : "no");
    }).join("");
    $("vSay").innerHTML = "<b>" + n + (n === 1 ? " vote" : " votes") + " of 5.</b> " + (n >= 3 ? "Server " + (k + 1) + " can win." + (k === 1 ? " It's missing the last entry of servers 1 and 3. That's fine: only two servers have it, so it was never committed." : "") : "Server " + (k + 1) + " can't win" + (k === 3 ? ", even with the longest log." : ". It would have lost committed entries."));
  }
  group($("vPick"), ["Server 1", "Server 2", "Server 3", "Server 4", "Server 5"], votes); votes(0);

  /* ---------- 3. repair ---------- */
  var LE = [["A", 1], ["B", 1], ["E", 3], ["F", 3]], FO = [["A", 1], ["B", 1], ["C", 2], ["D", 2], ["G", 2]], at = 0;
  var FIX = [["The follower was cut off for a while. Its last three entries come from term 2, but the leader has moved on to term 3.", 0], ["Leader: <b>&ldquo;Is your entry 4 from term 3?&rdquo;</b> The follower has D there, from term 2. It says no.", 4], ["Leader: <b>&ldquo;Is your entry 3 from term 3?&rdquo;</b> The follower has C there, from term 2. No again.", 3], ["Leader: <b>&ldquo;Is your entry 2 from term 1?&rdquo;</b> Yes, that's B. So everything up to here is the same.", 2], ["The follower throws away C, D and G, and copies E and F. <b>The two logs now match.</b>", 0]];
  function fix() {
    var p = FIX[at][1], f = at === 4 ? LE : FO, c = function (L, who) { return L.map(function (e, i) { return box(e, "t" + e[1] + (p === i + 1 ? " at" : "") + (who && at === 4 && i > 1 ? " got" : "") + (who && at === 3 && i > 1 ? " bad" : "")); }).join(""); };
    $("fix").innerHTML = row("Leader", c(LE, 0)) + row("Follower", c(f, 1)); $("fSay").innerHTML = FIX[at][0]; $("fNext").disabled = at === 4; $("fBack").disabled = at === 0;
  }
  $("fNext").onclick = function () { at++; fix(); }; $("fBack").onclick = function () { at--; fix(); }; fix();

  /* ---------- 4. the trap ---------- */
  // each step: title, text, leader (1-5), servers that are down, logs, how many entries the client was told are safe
  var A = ["A", 1], B = ["B", 2], C = ["C", 3], D = ["D", 4];
  var START = [["Server 1 leads term 2", "It writes B, but only server 2 gets a copy. Two of five isn't a majority, so the client is told nothing yet.", 1, [], [[A, B], [A, B], [A], [A], [A]], 1],
    ["Server 5 takes over", "Server 1 has crashed. Servers 3 and 4 vote for server 5, because their logs match its own. It leads term 3 and writes C, then crashes before anyone gets a copy.", 5, [1], [[A, B], [A, B], [A], [A], [A, C]], 1],
    ["Server 1 is back, in term 4", "It leads again and carries on sending its old B, and server 3 saves it. Now B is on three servers of five. <b>Is it safe?</b>", 1, [5], [[A, B], [A, B], [A, B], [A], [A, C]], 1]];
  var OFF = [["&ldquo;Yes, three copies&rdquo;", "Server 1 counts three copies and tells the client that B is safe.", 1, [5], [[A, B], [A, B], [A, B], [A], [A, C]], 2],
    ["Server 5 asks for votes", "Server 1 has crashed again. Server 5's last entry is from term 3. The others end in term 2 or 1, so by the voting rule they must all say yes. It leads term 5.", 5, [1], [[A, B], [A, B], [A, B], [A], [A, C]], 2],
    ["B is gone", "The new leader's log is the truth, so C replaces B everywhere it can reach. <b>The client was told B was safe, and it's lost.</b>", 5, [1], [[A, B], [A, C], [A, C], [A, C], [A, C]], 1]];
  var ON = [["&ldquo;Not yet&rdquo;", "B is from term 2, and this is term 4. So server 1 doesn't count it. It writes D first, in its own term, and sends that too.", 1, [5], [[A, B, D], [A, B], [A, B], [A], [A, C]], 1],
    ["D reaches three servers", "D is from term 4, so it counts. It's committed, and B just before it is committed too. Only now is the client told.", 1, [5], [[A, B, D], [A, B, D], [A, B, D], [A], [A, C]], 3],
    ["Server 5 asks for votes", "Server 1 has crashed again. Servers 2 and 3 end in term 4, so they refuse. Server 5 gets only two votes. Server 2 wins instead. <b>B and D are kept.</b>", 2, [1], [[A, B, D], [A, B, D], [A, B, D], [A, B, D], [A, B, D]], 3]];
  var rule = 0, s = 0;
  function trap() {
    var x = START.concat(rule ? ON : OFF)[s];
    $("trap").innerHTML = x[4].map(function (l, i) { var off = x[3].indexOf(i + 1) >= 0; return row("Server " + (i + 1), l.map(function (e, j) { return box(e, j < x[5] && (e !== C) ? "safe" : s === 5 && !rule && e === C && i !== 4 ? "bad" : ""); }).join(""), off ? "crashed" : x[2] === i + 1 ? "leader" : "", off ? "off" : x[2] === i + 1 ? "boss" : ""); }).join("");
    $("tT").innerHTML = x[0]; $("tSay").innerHTML = x[1]; $("tNext").disabled = s === 5; $("tBack").disabled = s === 0;
  }
  group($("tPick"), ["without the last rule", "with the last rule"], function (i) { rule = i; s = Math.min(s, 3); trap(); });
  $("tNext").onclick = function () { s++; trap(); }; $("tBack").onclick = function () { s--; trap(); }; trap();

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
})();
