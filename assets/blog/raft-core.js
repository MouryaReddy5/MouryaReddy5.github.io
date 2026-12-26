// The Raft consensus algorithm (elections, log replication, crash recovery) on a simulated network.
// Time is in milliseconds. Same seed, same run. `opt.bug` plants a known mistake, for testing the tests.
function Raft(n, seed, opt) {
  opt = opt || {};
  var lo = opt.lo || 150, spread = opt.spread == null ? 150 : opt.spread, HB = 50, dLo = opt.dLo || 10, dHi = opt.dHi || 20, loss = opt.loss || 0, bug = opt.bug || "";
  var s = seed >>> 0 || 1, R = { n: n, now: 0, nodes: [], msgs: [], side: [], events: [], major: Math.floor(n / 2) + 1 }, i;
  function rnd() { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  R.rnd = rnd;
  function arm(v) { v.span = lo + spread * rnd(); v.deadline = R.now + v.span; }
  function say(kind, v, x) { R.events.push({ t: R.now, kind: kind, id: v ? v.id : -1, term: v ? v.term : 0, x: x }); }
  for (i = 0; i < n; i++) { var v0 = { id: i, up: true, role: "follower", term: 0, voted: -1, log: [], commit: 0, votes: 0, yes: {}, next: [], match: [], hb: 0 }; R.nodes.push(v0); R.side.push(0); arm(v0); }
  function send(from, to, m) {
    if (R.side[from.id] !== R.side[to] || rnd() < loss) return;
    m.from = from.id; m.to = to; m.term = from.term; m.sent = R.now; m.at = R.now + dLo + (dHi - dLo) * rnd(); R.msgs.push(m);
  }
  function lastTerm(v) { return v.log.length ? v.log[v.log.length - 1].term : 0; }
  function down(v, term) { if (term > v.term) { v.term = term; v.voted = -1; } if (v.role === "leader") { say("stepdown", v); arm(v); } v.role = "follower"; }
  function append(v, to) { var p = v.next[to]; send(v, to, { type: "append", prev: p, prevTerm: p ? v.log[p - 1].term : 0, entries: v.log.slice(p), commit: v.commit }); }
  function beat(v) { v.hb = R.now + HB; for (var k = 0; k < n; k++) if (k !== v.id) append(v, k); }
  function campaign(v) {
    v.role = "candidate"; v.term++; v.voted = v.id; v.votes = 1; v.yes = {}; v.yes[v.id] = true; arm(v); say("campaign", v);
    for (var k = 0; k < n; k++) if (k !== v.id) send(v, k, { type: "ask", last: v.log.length, lastTerm: lastTerm(v) });
    win(v);
  }
  function win(v) {
    if (v.role !== "candidate" || v.votes < (bug === "majority" ? R.major - 1 : R.major)) return;
    v.role = "leader"; v.next = []; v.match = []; for (var k = 0; k < n; k++) { v.next.push(v.log.length); v.match.push(0); }
    say("leader", v); beat(v);
  }
  function advance(v) {
    for (var N = v.log.length; N > v.commit; N--) {
      if (v.log[N - 1].term !== v.term && bug !== "oldterm") break; // only entries from my own term are counted directly
      var c = 1; for (var k = 0; k < n; k++) if (k !== v.id && v.match[k] >= N) c++;
      if (c >= R.major) { v.commit = N; say("commit", v, v.log[N - 1]); break; }
    }
  }
  function get(v, m) {
    if (m.term > v.term) down(v, m.term);
    if (m.type === "ask") {
      var fresh = m.lastTerm > lastTerm(v) || (m.lastTerm === lastTerm(v) && m.last >= v.log.length);
      var ok = m.term === v.term && (v.voted === -1 || v.voted === m.from) && (fresh || bug === "stale");
      if (ok) { v.voted = m.from; arm(v); }
      send(v, m.from, { type: "vote", ok: ok });
    } else if (m.type === "vote") {
      if (v.role === "candidate" && m.term === v.term && m.ok && !v.yes[m.from]) { v.yes[m.from] = true; v.votes++; win(v); }
    } else if (m.type === "append") {
      if (m.term < v.term) { send(v, m.from, { type: "ack", ok: false, hint: v.log.length }); return; }
      v.role = "follower"; arm(v);
      if (m.prev > v.log.length || (m.prev && v.log[m.prev - 1].term !== m.prevTerm)) { send(v, m.from, { type: "ack", ok: false, hint: Math.min(m.prev - 1, v.log.length) }); return; }
      for (var k = 0; k < m.entries.length; k++) {
        var at = m.prev + k;
        if (v.log[at] && v.log[at].term !== m.entries[k].term) { say("erase", v, v.log.slice(at)); v.log.length = at; }
        if (!v.log[at]) v.log.push(m.entries[k]);
      }
      var end = m.prev + m.entries.length; v.commit = Math.max(v.commit, Math.min(m.commit, end));
      send(v, m.from, { type: "ack", ok: true, match: end });
    } else if (m.type === "ack" && v.role === "leader" && m.term === v.term) {
      if (m.ok) { v.match[m.from] = Math.max(v.match[m.from], m.match); v.next[m.from] = Math.max(v.next[m.from], v.match[m.from]); advance(v); }
      else { v.next[m.from] = Math.max(v.match[m.from], Math.min(m.hint, v.next[m.from])); append(v, m.from); }
    }
  }
  R.step = function () {
    R.now++; var due = [], rest = [];
    R.msgs.forEach(function (m) { (m.at <= R.now ? due : rest).push(m); }); R.msgs = rest;
    due.forEach(function (m) { var v = R.nodes[m.to]; if (v.up && R.side[m.from] === R.side[m.to]) get(v, m); });
    R.nodes.forEach(function (v) { if (!v.up) return; if (v.role === "leader") { if (R.now >= v.hb) beat(v); } else if (R.now >= v.deadline) campaign(v); });
  };
  R.crash = function (k) { var v = R.nodes[k]; if (!v.up) return; v.up = false; say("crash", v, v.role); v.role = "follower"; v.commit = 0; R.msgs = R.msgs.filter(function (m) { return m.from !== k || m.sent < R.now; }); };
  R.restart = function (k) { var v = R.nodes[k]; if (v.up) return; v.up = true; if (bug === "forget") v.voted = -1; arm(v); say("restart", v); };
  R.cut = function (side) { R.side = side.slice(); R.msgs = R.msgs.filter(function (m) { return side[m.from] === side[m.to]; }); say("cut"); };
  R.heal = function () { R.side = R.side.map(function () { return 0; }); say("heal"); };
  R.write = function (k, val) { var v = R.nodes[k]; if (!v.up || v.role !== "leader") return false; v.log.push({ term: v.term, val: val }); say("write", v, val); beat(v); return true; };
  R.net = function (a, b, l) { dLo = a; dHi = b; loss = l; };
  R.leaders = function () { return R.nodes.filter(function (v) { return v.up && v.role === "leader"; }); };
  return R;
}
