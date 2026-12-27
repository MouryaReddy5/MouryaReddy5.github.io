// The worked examples in "How does a video become tokens?"
(function () {
  var $ = function (i) { return document.getElementById(i); };
  function group(el, names, cb) { names.forEach(function (t, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.setAttribute("aria-pressed", i === 0); b.onclick = function () { [].forEach.call(el.children, function (x) { x.setAttribute("aria-pressed", x === b); }); cb(i); }; el.appendChild(b); }); }

  /* ---------- a token by hand ---------- */
  var T = [[1, 1, 1, 1, 1, 1, 1, 1], [1, -1, 1, -1, -1, 1, -1, 1]], MOVE = [[0, 1], [1, 0], [0, 0]];
  function px(col) { var h = ""; for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) h += '<i class="' + (x === col ? "lit " : "") + (x < 2 && y < 2 ? "in" : "") + '">' + (x === col ? 9 : 0) + "</i>"; return h; }
  function make(k) {
    var a = MOVE[k][0], b = MOVE[k][1], v = [0, 1, 0, 1].map(function (x) { return x === a ? 9 : 0; }).concat([0, 1, 0, 1].map(function (x) { return x === b ? 9 : 0; }));
    var t = T.map(function (r) { return r.reduce(function (s, w, i) { return s + w * v[i]; }, 0); }), f = v.map(function (x, i) { return [T[1][i], x]; });
    var sum = f.filter(function (q) { return q[1]; }).map(function (q, i) { return (q[0] < 0 ? (i ? " \u2212 " : "\u2212") : i ? " + " : "") + q[1]; }).join("");
    $("mA").innerHTML = px(a); $("mB").innerHTML = px(b); $("mTok").textContent = "[" + t[0] + ", " + String(t[1]).replace("-", "\u2212") + "]";
    $("mSay").innerHTML = "Brightness: 9 + 9 + 9 + 9 = <b>36</b>. Movement: " + sum + " = <b>" + String(t[1]).replace("-", "\u2212") + "</b>. " + ["Above zero, so it moved right.", "Below zero, so it moved left.", "Zero, so it didn't move."][k];
  }
  group($("mPick"), ["moving right", "moving left", "standing still"], make); make(0);

  /* ---------- the same pictures, with and without times ---------- */
  function pic(open) { var w = 44 - 13 * open; return '<svg viewBox="0 0 100 92" aria-hidden="true"><rect x="28" y="10" width="44" height="74" style="fill:var(--fg);opacity:.82"/><path d="M28 10h' + w + "v" + (74 + 3 * open) + "h-" + w + 'z" style="fill:color-mix(in oklab,var(--c1) 60%,var(--card));stroke:var(--fg);stroke-width:1.5"/><circle cx="' + (28 + w - 6) + '" cy="50" r="2.6" style="fill:var(--fg)"/><path d="M12 84h76" style="stroke:var(--muted);stroke-width:2"/></svg>'; }
  var D = [[[0, 1, 2], ["0 s", "1 s", "2 s"], "The door is <b>opening</b>."], [[2, 1, 0], ["0 s", "1 s", "2 s"], "The door is <b>closing</b>. Every block is the same as before. Only the times have changed."], [[1, 2, 0], ["?", "?", "?"], "Three pictures of a door. <b>Opening or closing? There's no way to tell.</b>"]];
  function door(k) { $("door").innerHTML = D[k][0].map(function (o, i) { return "<div>" + pic(o) + "<span>" + D[k][1][i] + "</span></div>"; }).join(""); $("dSay").innerHTML = D[k][2]; }
  group($("dPick"), ["one order", "the other order", "no times"], door); door(0);

  /* ---------- measured: words read correctly after shrinking ---------- */
  var L = [["10 seconds", "1280 \u00d7 704"], ["30 seconds", "832 \u00d7 480"], ["1 minute", "608 \u00d7 320"], ["2 minutes", "416 \u00d7 224"], ["5 minutes", "256 \u00d7 128"], ["10 minutes or more", "224 \u00d7 128"]], O = [[98, 100, 95, 68, 0, 0], [100, 100, 100, 98, 42, 32], [99, 100, 100, 100, 100, 100]];
  function ocr(k) { $("ocr").innerHTML = L.map(function (r, i) { return '<div class="or"><span>' + r[0] + "<small>" + r[1] + '</small></span><div><i style="width:' + O[k][i] + '%"></i></div><b>' + O[k][i] + "%</b></div>"; }).join(""); }
  group($("oPick"), ["18 pixels", "28 pixels", "50 pixels"], ocr); ocr(0);

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
})();
