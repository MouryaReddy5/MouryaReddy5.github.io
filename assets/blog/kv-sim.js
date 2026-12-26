// A small, deterministic model of GPU memory for chat notes. An illustration, not a measurement.
// Each chat: [blocks for the question, blocks when the answer is finished]. One step adds one block per chat.
function kvSim(paged) {
  var SIZE = 96, MAX = 24, STEPS = 25;
  var JOBS = [[2, 9], [3, 14], [1, 6], [4, 24], [2, 8], [1, 11], [3, 7], [2, 16], [1, 5], [4, 13], [2, 10], [1, 8], [3, 18], [2, 6], [1, 12], [2, 9], [3, 11], [1, 7], [2, 15], [1, 9]];
  var mem = [], i, queue = JOBS.map(function (j, k) { return { id: k, need: j[0], end: j[1], blocks: [] }; }), live = [], done = 0, frames = [], paused = 0;
  for (i = 0; i < SIZE; i++) mem.push(null);
  function free() { var f = []; mem.forEach(function (m, k) { if (m === null) f.push(k); }); return f; }
  function release(c) { c.blocks.forEach(function (b) { mem[b] = null; }); c.blocks = []; }
  function admit(event) {
    while (queue.length) {
      var c = queue[0], f = free(), want = paged ? c.need : MAX;
      if (f.length < want + (paged ? live.length : 0)) break; // pages: keep one spare block per running chat
      queue.shift(); c.blocks = f.slice(0, want); c.blocks.forEach(function (b) { mem[b] = c.id; }); c.used = c.need; live.push(c); event.in.push(c.id);
    }
  }
  for (var s = 0; s < STEPS; s++) {
    var ev = { in: [], out: [], paused: [] };
    if (s) {
      live.slice().forEach(function (c) { if (c.used >= c.end) { release(c); live.splice(live.indexOf(c), 1); done++; ev.out.push(c.id); } });
      live.slice().forEach(function (c) {
        if (live.indexOf(c) < 0) return;
        if (paged) {
          var f = free();
          while (!f.length) { var v = live.pop(); v.need = v.used; release(v); queue.unshift(v); paused++; ev.paused.push(v.id); if (v === c) return; f = free(); }
          c.blocks.push(f[0]); mem[f[0]] = c.id;
        }
        c.used++;
      });
    }
    admit(ev);
    var used = mem.map(function () { return false; }); live.forEach(function (c) { c.blocks.slice(0, c.used).forEach(function (b) { used[b] = true; }); });
    frames.push({ mem: mem.slice(), used: used, live: live.map(function (c) { return c.id; }), queue: queue.map(function (c) { return c.id; }), done: done, paused: paused, ev: ev,
      filled: used.filter(Boolean).length, taken: mem.filter(function (m) { return m !== null; }).length });
  }
  return frames;
}
