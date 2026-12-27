// "How does a chip follow instructions?" A complete computer with 16 boxes of 8 bits.
(function () {
  var $ = function (i) { return document.getElementById(i); }, css = function (n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); };
  var NAME = ["STOP", "LOAD", "ADD", "SUB", "STORE", "JUMP", "JUMPZ"], LAB = { 12: "one", 13: "left", 14: "add", 15: "answer" };
  function program(x, y) { return [0x1d, 0x68, 0x3c, 0x4d, 0x1f, 0x2e, 0x4f, 0x50, 0, 0, 0, 0, 1, y, x, 0]; }
  function boot(m) { return { m: m.slice(), at: 0, hand: 0, n: 0, end: "", last: -1, hit: -1 }; }
  function tick(s) {
    if (s.end) return s; if (s.at > 15) { s.end = "off"; return s; }
    var v = s.m[s.at], c = v >> 4, w = v & 15; s.last = s.at; s.hit = -1; s.at++; s.n++;
    if (c === 0) s.end = "stop"; else if (c === 1) { s.hand = s.m[w]; s.hit = w; } else if (c === 2) { s.hand = s.hand + s.m[w] & 255; s.hit = w; } else if (c === 3) { s.hand = s.hand - s.m[w] & 255; s.hit = w; }
    else if (c === 4) { s.m[w] = s.hand; s.hit = w; } else if (c === 5) s.at = w; else if (c === 6) { if (s.hand === 0) s.at = w; } else s.end = "bad";
    return s;
  }
  function whole(m) { var s = boot(m); while (!s.end && s.n < 5000) tick(s); if (!s.end) s.end = "loop"; return s; }
  function bits(v) { return ("0000000" + v.toString(2)).slice(-8); }
  function say(v) { var c = v >> 4; return c > 6 ? "???" : NAME[c] + (c ? " " + (v & 15) : ""); }

  /* ---------- the picture ---------- */
  var SUMS = [[6, 7], [7, 6]], pick = 0, s, timer = 0, slow = matchMedia("(prefers-reduced-motion: reduce)").matches, box = [];
  for (var i = 0; i < 16; i++) { var d = document.createElement("div"); d.innerHTML = "<small><span>" + i + "</span><code></code></small><b></b>"; $("tcMem").appendChild(d); box.push(d); }
  function draw() {
    box.forEach(function (d, i) { var v = s.m[i]; d.className = (i > 11 ? "data" : i > 8 ? "idle" : "") + (i === s.last ? " now" : "") + (i === s.hit ? " touched" : ""); d.querySelector("code").textContent = bits(v); d.querySelector("b").textContent = i > 11 ? LAB[i] + " " + v : i > 8 ? "unused" : say(v); });
    $("tcHand").textContent = s.hand; $("tcAt").textContent = s.end ? "–" : s.at; $("tcTicks").textContent = s.n; $("tcStep").disabled = !!s.end; $("tcRun").disabled = !!s.end;
    var x = SUMS[pick], T, D, v, c, w;
    if (!s.n) { T = x[0] + " × " + x[1]; D = "The program is waiting in the memory. The chip starts at box 0."; }
    else {
      v = s.m[s.last]; c = v >> 4; w = v & 15; T = s.end ? "Done: the answer is " + s.m[15] : "Box " + s.last + ": " + say(v);
      D = ["It took " + s.n + " instructions, and not one of them was “multiply”.", "Pick up the number in box " + w + ". The hand now holds " + s.hand + ".", "Add the number in box " + w + ". The hand now holds " + s.hand + ".", "Take away the number in box " + w + ". The hand now holds " + s.hand + ".", "Write " + s.hand + " into box " + w + ".", "Go back to box " + w + ".", s.hand === 0 ? "The hand holds 0, so jump to box " + w + "." : "The hand holds " + s.hand + ", not 0, so just carry on."][c];
    }
    $("tcT").textContent = T; $("tcS").textContent = D;
  }
  function halt() { clearInterval(timer); timer = 0; $("tcRun").textContent = "Run"; }
  function reset() { halt(); s = boot(program(SUMS[pick][0], SUMS[pick][1])); draw(); }
  $("tcStep").onclick = function () { halt(); tick(s); draw(); };
  $("tcRun").onclick = function () { if (timer) return halt(); if (slow) { while (!s.end) tick(s); return draw(); } this.textContent = "Pause"; timer = setInterval(function () { tick(s); draw(); if (s.end) halt(); }, 180); };
  $("tcZero").onclick = reset;
  SUMS.forEach(function (x, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = x[0] + " × " + x[1]; b.setAttribute("aria-pressed", i === 0); b.onclick = function () { pick = i; [].forEach.call($("tcPick").children, function (y) { y.setAttribute("aria-pressed", y === b); }); reset(); }; $("tcPick").appendChild(b); });
  reset();

  /* ---------- flip one switch ---------- */
  var P = program(6, 7), KIND = [["ok", "still 42"], ["wrong", "wrong answer"], ["loop", "runs forever"], ["bad", "no such instruction"]], res = [], f = { box: 2, bit: 4 };
  function flip(b, k) { var m = P.slice(); m[b] ^= 1 << k; var r = whole(m); return { k: r.end === "loop" ? "loop" : r.end !== "stop" ? "bad" : r.m[15] === 42 ? "ok" : "wrong", v: m[b], a: r.m[15], n: r.n }; }
  for (var b = 0; b < 16; b++) for (var k = 0; k < 8; k++) res.push(flip(b, k));
  function shade(k) { return k === "ok" ? "color-mix(in oklab, " + css("--c1") + " 38%, " + css("--card") + ")" : k === "wrong" ? css("--accent") : k === "loop" ? css("--fg") : "color-mix(in oklab, " + css("--fg") + " 42%, " + css("--card") + ")"; }
  function map() {
    var el = $("tcMap"), r = window.devicePixelRatio || 1, w = el.clientWidth || 320, q = w / 16, rh = Math.min(q, 26), h = rh * 8, c = el.getContext("2d"); el.width = Math.round(w * r); el.height = Math.round(h * r); c.setTransform(r, 0, 0, r, 0, 0);
    res.forEach(function (x, i) { var bx = i >> 3, y = 7 - (i & 7); c.fillStyle = shade(x.k); c.beginPath(); c.roundRect(bx * q + 1.5, y * rh + 1.5, q - 3, rh - 3, 3); c.fill(); });
    c.lineWidth = 2; c.strokeStyle = css("--fg"); c.strokeRect(f.box * q + 1, (7 - f.bit) * rh + 1, q - 2, rh - 2);
    $("tcKey").innerHTML = KIND.map(function (x) { return "<span><i style=\"background:" + shade(x[0]) + "\"></i>" + x[1] + "</span>"; }).join("");
  }
  function what(b, v) { return b > 11 ? "the number " + v : b > 8 ? "an unused box" : say(v); }
  function told() {
    var x = res[f.box * 8 + f.bit]; $("tcBox").value = f.box; $("tcBit").value = f.bit; $("tcBoxN").textContent = "box " + f.box; $("tcBitN").textContent = "worth " + (1 << f.bit); map();
    $("tcF").innerHTML = (f.box > 8 && f.box < 12 ? "Nobody uses this box. " : "<b>" + what(f.box, P[f.box]) + "</b> becomes <b>" + (x.v >> 4 > 6 && f.box < 9 ? "something the chip doesn't know" : what(f.box, x.v)) + "</b>. ") + { ok: "The answer is still 42.", wrong: "It stops after " + x.n.toLocaleString("en-US") + (x.n === 1 ? " instruction" : " instructions") + " and says <b>" + x.a + "</b>.", loop: "It never stops.", bad: "It stops with an error, so at least you'd notice." }[x.k];
  }
  $("tcBox").oninput = function () { f.box = +this.value; told(); }; $("tcBit").oninput = function () { f.bit = +this.value; told(); };
  $("tcMap").onclick = function (e) { var r = this.getBoundingClientRect(); f.box = Math.max(0, Math.min(15, Math.floor((e.clientX - r.left) / r.width * 16))); f.bit = 7 - Math.max(0, Math.min(7, Math.floor((e.clientY - r.top) / r.height * 8))); told(); };
  told();

  addEventListener("resize", map); new MutationObserver(map).observe(document.documentElement, { attributes: true }); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", map);
  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
  window.chipDemo = { whole: whole, program: program, res: res, state: function () { return s; } };
})();
