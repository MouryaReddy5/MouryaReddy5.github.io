// Three ways to share one GPU between 12 people. Step times were measured on an Apple M5 laptop with Qwen2.5-0.5B.
var BATCH = {
  seats: 4,
  mixed: [18, 64, 24, 110, 30, 12, 48, 90, 20, 36, 16, 60], // words in each person's answer
  same: [44, 44, 44, 44, 44, 44, 44, 44, 44, 44, 44, 44],
  step: [0, 8.57, 8.59, 8.71, 8.81], // ms for everyone seated to get one more word, by people seated
  join: [0, 21.65, 24.49, 24.6, 24.78]  // extra ms to read the questions of 1 to 4 people who just sat down
};
function batchSim(jobs, how) { // how: "one", "group" or "swap"
  var seats = how === "one" ? 1 : BATCH.seats, wait = jobs.map(function (_, i) { return i; }), sit = [], t = 0, i, bars = [], ticks = [];
  for (i = 0; i < seats; i++) sit.push(null);
  function seated() { return sit.filter(Boolean).length; }
  while (wait.length || seated()) {
    var fresh = 0;
    if (how === "swap" || !seated()) for (i = 0; i < seats && wait.length; i++) if (!sit[i]) { sit[i] = { id: wait.shift(), seat: i, from: t, words: 0 }; bars.push(sit[i]); fresh++; }
    var n = seated();
    t += BATCH.step[n] + BATCH.join[fresh];
    for (i = 0; i < seats; i++) if (sit[i]) {
      var p = sit[i]; p.words++;
      if (p.words === 1) p.first = t;
      if (p.words === jobs[p.id]) { p.to = t; sit[i] = null; }
    }
    ticks.push([t, n]);
  }
  var words = jobs.reduce(function (a, b) { return a + b; }, 0), busy = bars.reduce(function (a, b) { return a + b.to - b.from; }, 0);
  return { bars: bars, end: t, words: words, ticks: ticks, first: bars.reduce(function (a, b) { return a + b.first; }, 0) / jobs.length, busy: busy / (t * BATCH.seats) };
}
