// "Why do long chats fill up a GPU?" — memory simulation, erasing notes, reusing notes.
(function () {
  var D = window.KV, $ = function (id) { return document.getElementById(id); };
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var word = function (s) { return esc(s.trim() + (/\n/.test(s) ? "↵" : "")); };
  var pct = function (p) { return p < 0.01 ? "<1%" : Math.round(p * 100) + "%"; };
  var press = function (box, i) { [].forEach.call(box.children, function (b, k) { b.setAttribute("aria-pressed", k === i); }); };
  var button = function (box, text, fn) { var b = document.createElement("button"); b.type = "button"; b.textContent = text; b.onclick = fn; box.appendChild(b); };
  var L = "ABCDEFGHIJKLMNOPQRST", COL = ["--c1", "--accent", "--c3", "--c4", "--c5"];

  /* ---------- Figure 1: memory ---------- */
  var RUN = [kvSim(false), kvSim(true)], mode = 0, t = 0, timer = null, last = RUN[0].length - 1, cells = [];
  for (var i = 0; i < 96; i++) { var c = document.createElement("i"); $("grid").appendChild(c); cells.push(c); }
  function names(a) { a = a.map(function (k) { return "<b>" + L[k] + "</b>"; }); return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
  function mem() {
    var f = RUN[mode][t], e = f.ev, empty = f.taken - f.filled, s;
    cells.forEach(function (c, k) {
      var m = f.mem[k]; c.className = m === null ? "" : f.used[k] ? "full" : "held"; c.textContent = m === null ? "" : L[m];
      if (m !== null) c.style.setProperty("--k", "var(" + COL[m % 5] + ")");
    });
    $("mLive").textContent = f.live.length; $("mDone").textContent = f.done; $("mWait").textContent = f.queue.length; $("mEmpty").textContent = empty;
    $("clock").value = t; $("clock").setAttribute("aria-valuetext", "step " + t + " of " + last); $("clockT").textContent = "step " + t;
    if (mode === 0) s = t === 0 ? "Each chat gets room for the longest answer it might ever write. Four chats fill the GPU, and 16 people wait." :
      t === last ? "By the end, only <b>" + f.done + " of 20</b> chats are finished. Now switch to small pages and compare." :
      "All 96 blocks are taken, but <b>" + empty + "</b> of them are empty. They're held for words that may never be written.";
    else s = e.paused.length ? "Memory ran out, so " + names(e.paused) + (e.paused.length > 1 ? " were" : " was") + " paused and the notes thrown away. They'll be made again when there's room." :
      t === 0 ? "Each chat gets only the blocks it needs now, and one more whenever it grows. All 20 people start at once." :
      f.done === 20 ? "All <b>20 of 20</b> chats are finished. With reserved space, only " + RUN[0][t].done + " were done by now." :
      "A chat's blocks don't have to sit together. When a chat finishes, its blocks go straight to someone else.";
    $("mSay").innerHTML = s; $("mPlay").textContent = timer ? "Pause" : t === last ? "Play again" : "Play"; press($("modes"), mode);
  }
  function stop() { clearInterval(timer); timer = null; }
  $("mPlay").onclick = function () { if (timer) { stop(); mem(); return; } if (t === last) t = 0; timer = setInterval(function () { t++; if (t >= last) { t = last; stop(); } mem(); }, still ? 1500 : 750); mem(); };
  $("clock").max = last; $("clock").oninput = function () { stop(); t = +this.value; mem(); };
  ["Reserve the maximum", "Hand out small pages"].forEach(function (n, k) { button($("modes"), n, function () { mode = k; mem(); }); });
  mem();

  /* ---------- Figure 2: note size ---------- */
  var SIZE = [["Qwen2.5-0.5B", 12, "0.4"], ["Qwen3-8B", 144, "4.8"], ["Qwen3-235B-A22B", 188, "6.3"], ["Qwen3-32B", 256, "8.6"]];
  $("sizes").innerHTML = '<div class="hb-h"><span>model</span><span>KB for each token</span><span>32K chat</span></div>' + SIZE.map(function (r) { return '<div class="hb"><span>' + r[0] + '</span><span class="nb-t"><i style="width:' + 100 * r[1] / 256 + '%"></i><em style="left:' + 100 * r[1] / 256 + '%">' + r[1] + "</em></span><span>" + r[2] + " GB</span></div>"; }).join("");

  /* ---------- Figure 3: erase one note ---------- */
  var who = 1, gone = 7;
  function build() {
    var R = D.erase[who];
    $("notes").innerHTML = R.tokens.map(function (w, k) { return '<button type="button" class="st" data-i="' + k + '" aria-pressed="false"><b>' + word(w) + "</b></button>"; }).join("") + '<span class="st cur"><b>' + R.name + '</b></span><span class="st blank"><b>?</b></span>';
  }
  function erase() {
    var R = D.erase[who], sur = R.sur.trim(), r = gone === null ? { p: R.base, top: R.top } : R.erase[gone], rows = r.top.slice(0, 4), d;
    if (!rows.some(function (x) { return x[0] === R.sur; })) rows[3] = [R.sur, r.p];
    [].forEach.call($("notes").querySelectorAll("[data-i]"), function (b, k) { b.classList.toggle("gone", k === gone); b.setAttribute("aria-pressed", k === gone); });
    var bl = $("notes").querySelector(".blank"); bl.querySelector("b").textContent = r.top[0][0].trim(); bl.classList.add("full");
    $("after").innerHTML = '<div class="nb"><div class="nb-h">chance of the next word</div>' + rows.map(function (x) { return '<div class="nb-r' + (x[0] === R.sur ? " best" : "") + '"><span class="nb-w">' + word(x[0]) + '</span><span class="nb-t"><i style="width:' + Math.max(0.7, 100 * x[1]) + '%"></i></span><span class="nb-v">' + pct(x[1]) + "</span></div>"; }).join("") + "</div>";
    var w = gone === null ? "" : word(R.tokens[gone]), ch = "<b>" + sur + "</b> goes from " + pct(R.base) + " to <b>" + (r.p < 0.01 ? "under 1%" : pct(r.p)) + "</b>. ";
    if (gone === null) d = "All the notes are there, and the model writes <b>" + sur + "</b>. Tap a word to erase its note.";
    else if (R.tokens[gone] === R.sur) d = "The note for " + w + " is gone. " + ch + "The model read the name, but it can't go back to it.";
    else if (gone === 0) d = "A strange one. " + ch + "The first word holds no clue, but many heads rest on it. Remove it and they behave unpredictably.";
    else d = "The note for “" + w + "” is gone. " + ch + (Math.abs(r.p - R.base) < 0.1 ? "The model barely notices." : "This one mattered.");
    $("eSay").innerHTML = d; press($("ends"), who);
  }
  $("notes").onclick = function (e) { var b = e.target.closest("[data-i]"); if (!b) return; gone = gone === +b.dataset.i ? null : +b.dataset.i; erase(); };
  D.erase.forEach(function (r, k) { button($("ends"), "… by " + r.name, function () { who = k; gone = r.tokens.indexOf(r.sur); build(); erase(); }); });
  build(); erase();

  /* ---------- Figure 4: reuse ---------- */
  $("reuse").innerHTML = Object.keys(D.cold).map(function (n) {
    return '<div class="pair"><span>' + (+n).toLocaleString("en-US") + '</span><div>' + [["cold", "--accent"], ["warm", "--c1"]].map(function (s) { var v = D[s[0]][n]; return '<span class="nb-t"><i style="width:' + 100 * v / 400 + "%;background:var(" + s[1] + ')"></i><em style="left:' + 100 * v / 400 + '%">' + Math.round(v) + " ms</em></span>"; }).join("") + "</div></div>"; }).join("");
  $("yr").textContent = new Date().getFullYear();
})();
