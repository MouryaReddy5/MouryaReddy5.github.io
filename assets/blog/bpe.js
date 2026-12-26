// Cuts text into pieces using the first k learned joins: always make the earliest-learned join first.
var bpe = (function () {
  var rank = null;
  function load() { rank = {}; TOKENS.merges.split("\n").forEach(function (l, i) { var p = l.split("\t"); rank[p[0] + "\t" + p[1]] = i; }); }
  return function (text, k) {
    if (!rank) load();
    var out = [];
    (text.match(/ ?[A-Za-z]+| ?[0-9]| ?[^\sA-Za-z0-9]+|\s+/g) || []).forEach(function (w) {
      w = Array.from(w);
      for (;;) {
        var best = k, i; for (i = 0; i + 1 < w.length; i++) { var r = rank[w[i] + "\t" + w[i + 1]]; if (r < best) best = r; }
        if (best >= k) break;
        var o = []; for (i = 0; i < w.length; i++) { if (i + 1 < w.length && rank[w[i] + "\t" + w[i + 1]] === best) { o.push(w[i] + w[i + 1]); i++; } else o.push(w[i]); }
        w = o;
      }
      out = out.concat(w);
    });
    return out;
  };
})();
