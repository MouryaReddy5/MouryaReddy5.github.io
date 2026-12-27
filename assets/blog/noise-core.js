// A tiny world of video: the sun crossing a blue sky. 8 frames of 16 x 16 pixels, 0 = sky, 1 = sun.
// The world is small enough to work out the best possible guess exactly, so no model is trained.
// Noise level t runs from 1 (only noise) to 0 (clean): shown = (1 - t) * clean + t * noise.
var SunWorld = (function () {
  var S = 16, F = 8, PX = S * S, LO = 3, HI = 12, frames = {}, clips = [], i;
  function frame(x, y) {
    var k = x + "," + y, a, r, c, d; if (frames[k]) return frames[k];
    a = new Float32Array(PX);
    for (r = 0; r < S; r++) for (c = 0; c < S; c++) { d = Math.sqrt((c - x) * (c - x) + (r - y) * (r - y)); a[r * S + c] = 2 * Math.max(0, Math.min(1, 3 - d)) - 1; }
    a.id = Object.keys(frames).length; return frames[k] = a;
  }
  var V = [-1, -0.5, 0, 0.5, 1];
  V.forEach(function (vx) { V.forEach(function (vy) { if (!vx && !vy) return; for (var x = LO; x <= HI; x++) for (var y = LO; y <= HI; y++) { var ex = x + 7 * vx, ey = y + 7 * vy; if (ex < LO || ex > HI || ey < LO || ey > HI) continue; var f = []; for (i = 0; i < F; i++) f.push(frame(x + i * vx, y + i * vy)); clips.push({ f: f, vx: vx, vy: vy }); } }); });
  var singles = Object.keys(frames).map(function (k) { return { f: [frames[k]] }; });
  function norm(L) { L.forEach(function (c) { var s = 0; c.f.forEach(function (a) { for (var p = 0; p < PX; p++) s += a[p] * a[p]; }); c.n = s; }); }
  norm(clips); norm(singles);
  var ASK = { any: clips, rise: clips.filter(function (c) { return c.vy < 0; }), set: clips.filter(function (c) { return c.vy > 0; }) };
  function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function noise(seed) { var r = rng(seed), a = new Float32Array(F * PX); for (var i = 0; i < a.length; i++) a[i] = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); return a; }
  // the best guess at the clean clip: the average of every clip in the world, weighted by how well it fits
  function guess(x, t, L, from, out) {
    var n = L[0].f.length, k = 1 - t, w = [], seen = [], q, best = -Infinity, i, j, p, a, o, s, tot = 0;
    for (i = 0; i < L.length; i++) { s = 0; for (j = 0; j < n; j++) { a = L[i].f[j]; q = a.id * n + j; if (seen[q] === undefined) { o = from + j * PX; seen[q] = 0; for (p = 0; p < PX; p++) seen[q] += x[o + p] * a[p]; } s += seen[q]; } w[i] = (k * s - k * k * L[i].n / 2) / (t * t); if (w[i] > best) best = w[i]; }
    for (p = from; p < from + n * PX; p++) out[p] = 0;
    for (i = 0; i < L.length; i++) tot += w[i] = Math.exp(w[i] - best);
    for (i = 0; i < L.length; i++) if (w[i] / tot > 1e-7) for (j = 0; j < n; j++) { a = L[i].f[j]; o = from + j * PX; s = w[i] / tot; for (p = 0; p < PX; p++) out[o + p] += s * a[p]; }
  }
  // walk from noise to a clip; returns every stop on the way
  function make(seed, steps, opt) {
    opt = opt || {}; var x = noise(seed), t, k, p, g, next, path = [], j;
    for (k = 0; k < steps; k++) {
      t = 1 - k / steps; next = 1 - (k + 1) / steps; g = new Float32Array(F * PX);
      if (opt.alone) for (j = 0; j < F; j++) guess(x, t, singles, j * PX, g); else guess(x, t, ASK[opt.ask || "any"], 0, g);
      path.push({ t: t, x: x, g: g }); x = Float32Array.from(x); for (p = 0; p < x.length; p++) x[p] -= (t - next) * (x[p] - g[p]) / t;
    }
    path.push({ t: 0, x: x, g: x }); return path;
  }
  function miss(x, L) { // distance per pixel to the closest clip in the world
    var best = Infinity; L.forEach(function (c) { var s = 0, j, p, d; for (j = 0; j < F && s < best; j++) for (p = 0; p < PX; p++) { d = x[j * PX + p] - c.f[j][p]; s += d * d; } if (s < best) best = s; }); return Math.sqrt(best / (F * PX)) / 2;
  }
  function where(x) { var o = []; for (var j = 0; j < F; j++) { var sx = 0, sy = 0, m = 0; for (var p = 0; p < PX; p++) { var v = Math.max(0, (x[j * PX + p] + 1) / 2); sx += v * (p % S); sy += v * Math.floor(p / S); m += v; } o.push([sx / m, sy / m]); } return o; }
  return { S: S, F: F, PX: PX, clips: clips, singles: singles, ask: ASK, make: make, miss: miss, where: where };
})();
