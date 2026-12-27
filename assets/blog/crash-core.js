// A crash tester for the Raft code in this blog. Every run is decided by one number, the seed.
// It can make a run, replay it from its list of events, check it, and shrink a failing list.
var CrashTest = (function () {
  function dice(seed) { var s = seed >>> 0 || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function act(R, e) { // e = [time, what, who]
    if (e[1] === "crash") R.crash(e[2]); else if (e[1] === "restart") R.restart(e[2]); else if (e[1] === "heal") R.heal();
    else if (e[1] === "cut") R.cut([0, 1, 2, 3, 4].map(function (i) { return e[2] >> i & 1; }));
    else if (e[1] === "write") R.leaders().forEach(function (v) { R.write(v.id, "w" + e[0]); });
  }
  // looks at what just happened, and returns the first broken promise
  function checker(R) {
    var at = 0, lead = {}, safe = [];
    return function () {
      for (; at < R.events.length; at++) {
        var e = R.events[at], v = R.nodes[e.id], i;
        if (e.kind === "leader") {
          if (lead[e.term] != null && lead[e.term] !== e.id) return "two leaders in term " + e.term; lead[e.term] = e.id;
          for (i = 0; i < safe.length; i++) if (!v.log[i] || v.log[i].term !== safe[i].term) return "a safe write is lost";
        } else if (e.kind === "commit") for (i = 0; i < v.commit; i++) { if (!safe[i]) safe[i] = v.log[i]; else if (safe[i].term !== v.log[i].term) return "a safe write is lost"; }
      }
      return "";
    };
  }
  // plan: a list of events to replay, or a function that invents them
  function run(seed, bug, plan, ms) {
    var R = Raft(5, seed, { bug: bug, loss: 0 }), check = checker(R), did = [], list = Array.isArray(plan) ? plan : null, k = 0, make = list ? null : plan(R, dice(seed * 7919 + 13)), bad = "";
    while (R.now < ms && !bad) {
      if (list) while (k < list.length && list[k][0] <= R.now) { act(R, list[k]); did.push(list[k++]); }
      else make(function (what, who) { var e = [R.now, what, who == null ? 0 : who]; act(R, e); did.push(e); });
      R.step(); bad = check();
    }
    return { bad: bad, t: R.now, did: did, R: R };
  }
  function up(R) { return R.nodes.filter(function (v) { return v.up; }); }
  function some(R, d, a) { return a[Math.floor(d() * a.length)]; }
  // faults at random moments
  function blind(R, d) {
    var next = 200 + 300 * d();
    return function (go) {
      if (R.now < next) return; next = R.now + 20 + 230 * d(); var x = d(), U = up(R), D = R.nodes.filter(function (v) { return !v.up; });
      if (x < 0.4) go("write"); else if (x < 0.6 && U.length > 2) go("crash", some(R, d, U).id); else if (x < 0.8 && D.length) go("restart", some(R, d, D).id);
      else if (x < 0.9) go("cut", 1 + Math.floor(30 * d())); else go("heal");
    };
  }
  // every run gets its own mix: how often, how quickly servers come back, and which faults
  function mixed(R, d) {
    var gap = [15, 40, 120, 250][Math.floor(4 * d())], W = 0.05 + d(), C = d(), X = d() < 0.5 ? 0 : d(), quick = d() < 0.5 ? 0.9 : 0.4, all = W + C + X, next = 200 + 300 * d();
    return function (go) {
      if (R.now < next) return; next = R.now + 1 + 2 * gap * d(); var U = up(R), D = R.nodes.filter(function (v) { return !v.up; });
      if (D.length && d() < quick) { go("restart", some(R, d, D).id); return; }
      var x = d() * all, L = R.leaders();
      if (x < W) go("write"); else if (x < W + C) { if (U.length > 2) go("crash", L.length && d() < 0.5 ? L[0].id : some(R, d, U).id); }
      else if (R.side.some(function (q) { return q; }) && d() < 0.5) go("heal"); else go("cut", 1 + Math.floor(30 * d()));
    };
  }
  // drop events while the run still breaks the same promise. next() tries one shorter list.
  function shrinker(seed, bug, list, why, ms) {
    var S = { list: list, tries: 0, done: false }, n = 2, i = 0;
    S.next = function () {
      if (S.done) return; if (S.list.length < 2) { S.done = true; return; }
      var size = Math.ceil(S.list.length / n);
      if (i >= S.list.length) { if (size === 1) { S.done = true; return; } n = Math.min(S.list.length, n * 2); i = 0; size = Math.ceil(S.list.length / n); }
      var l = S.list.slice(0, i).concat(S.list.slice(i + size)), r = run(seed, bug, l, ms); S.tries++;
      if (r.bad && r.bad.slice(0, 9) === why.slice(0, 9)) { S.list = l; n = Math.max(2, n - 1); i = 0; } else i += size;
    };
    return S;
  }
  function shrink(seed, bug, list, why, ms) { var S = shrinker(seed, bug, list, why, ms); while (!S.done) S.next(); return S; }
  return { run: run, blind: blind, mixed: mixed, shrink: shrink, shrinker: shrinker };
})();
