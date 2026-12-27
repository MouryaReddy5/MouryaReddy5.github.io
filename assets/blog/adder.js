// "How can a switch add two numbers?" Everything here is computed by pretend NAND gates.
(function () {
  var $ = function (i) { return document.getElementById(i); }, BITS = 4, gate = 0, jam = null;
  var css = function (n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); };
  function nand(a, b) { var v = a && b ? 0 : 1; if (jam && jam[0] === gate) v = jam[1]; gate++; return v; }
  function column(a, b, c) { var n = nand(a, b), d = nand(nand(a, n), nand(b, n)), m = nand(d, c); return [nand(nand(d, m), nand(c, m)), nand(n, m)]; }
  function adder(x, y) { var c = 0, out = [], car = [0], i, r; gate = 0; for (i = 0; i < BITS; i++) { r = column(x >> i & 1, y >> i & 1, c); out.push(r[0]); c = r[1]; car.push(c); } out.push(c); return { out: out, car: car }; }
  function value(o) { return o.reduce(function (s, b, i) { return s + (b << i); }, 0); }

  /* ---------- the sum, column by column ---------- */
  var st = { a: 6, b: 7, k: 0 }, grid = $("gxGrid"), cells = {};
  function put(tag, key, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; if (key) cells[key] = e; grid.appendChild(e); return e; }
  function row(name, key, tag) { put("span", key + "n", "", name); for (var i = 4; i >= 0; i--) { if (key === "h") put("b", "h" + i, "head", 1 << i); else if (tag === "button" && i < 4) (function (i) { var e = put("button", key + i); e.type = "button"; e.onclick = function () { st[key] ^= 1 << i; st.k = 0; draw(); }; })(i); else put("b", key + i); } }
  row("worth", "h"); row("carry", "c"); row("", "a", "button"); row("", "b", "button"); row("sum", "s");
  function set(key, v, now) { var e = cells[key]; e.textContent = v === null ? "" : v; e.className = (key[0] === "c" ? "car " : "") + (v === 1 ? "one " : "") + (now ? "now" : ""); }
  function draw() {
    var r = adder(st.a, st.b), k = st.k, i, T, S;
    cells.an.textContent = st.a; cells.bn.textContent = "+ " + st.b;
    for (i = 0; i < 5; i++) {
      set("c" + i, i > 0 && i <= k && r.car[i] ? 1 : null, false); set("s" + i, i < k || (i === 4 && k === 4) ? r.out[i] : null, i === k - 1);
      if (i < 4) ["a", "b"].forEach(function (n) { set(n + i, st[n] >> i & 1, i === k - 1); cells[n + i].setAttribute("aria-label", (n === "a" ? "First" : "Second") + " number, column " + (1 << i) + ", now " + (st[n] >> i & 1)); }); else { set("a4", null); set("b4", null); }
    }
    if (!k) { T = st.a + " + " + st.b; S = "Two numbers, written as switches. Start with the column on the right."; }
    else {
      i = k - 1; var a = st.a >> i & 1, b = st.b >> i & 1, c = r.car[i], t = a + b + c;
      T = k === 4 ? "Done: " + st.a + " + " + st.b + " = " + value(r.out) : "Column " + (1 << i); S = a + " + " + b + (i ? " + carry " + c : "") + " = " + t + ". Write " + r.out[i] + (r.car[k] ? " and carry 1 to the left." : ", nothing to carry.") + (k === 4 ? " That took 36 gates." : "");
    }
    $("gxT").textContent = T; $("gxS").textContent = S; $("gxStep").disabled = k === 4;
  }
  $("gxStep").onclick = function () { if (st.k < 4) st.k++; draw(); }; $("gxAll").onclick = function () { st.k = 4; draw(); }; $("gxZero").onclick = function () { st.k = 0; draw(); }; draw();

  /* ---------- one gate ---------- */
  var sw = [0, 0];
  function wire(d, c) { return "<path d=\"" + d + "\" style=\"fill:none;stroke:" + c + ";stroke-width:3;stroke-linecap:round\"/>"; }
  function nandPic() {
    var on = sw[0] && sw[1], out = nand(sw[0], sw[1]), g = "var(--muted)", h = "var(--accent)", c = on ? h : g, t = function (x, y, s, w) { return "<text x=\"" + x + "\" y=\"" + y + "\" text-anchor=\"middle\" style=\"font:" + (w || 400) + " 15px var(--sans);fill:var(--fg)\">" + s + "</text>"; };
    function s(x, v, n) { return "<circle cx=\"" + x + "\" cy=\"65\" r=\"4.5\" style=\"fill:" + (v ? h : g) + "\"/><circle cx=\"" + (x + 54) + "\" cy=\"65\" r=\"4.5\" style=\"fill:" + (v ? h : g) + "\"/>" + wire("M" + x + " 65L" + (x + (v ? 54 : 46)) + " " + (v ? 65 : 36), v ? h : g) + t(x + 27, 100, n + " is " + (v ? "on" : "off")); }
    $("gxNand").innerHTML = wire("M74 65H130", c) + s(130, sw[0], "A") + wire("M184 65H234", c) + s(234, sw[1], "B") + wire("M288 65H346", c) + "<circle cx=\"48\" cy=\"65\" r=\"26\" style=\"fill:" + (out ? "color-mix(in oklab,var(--c1) 34%,var(--card))" : "var(--card)") + ";stroke:" + (out ? "var(--c1)" : g) + ";stroke-width:2\"/>" + t(48, 71, out, 600) + t(48, 114, "output") + t(366, 71, "0", 600) + t(366, 100, "zero");
    $("gxN").innerHTML = on ? "<b>Output 0.</b> Both switches are on, so there's a path to zero, and the output is pulled down." : "<b>Output 1.</b> " + (sw[0] || sw[1] ? "One switch is still off, so the path to zero is broken." : "Both switches are off, so nothing pulls the output down.");
  }
  ["A", "B"].forEach(function (n, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = "Switch " + n; b.setAttribute("aria-pressed", false); b.onclick = function () { sw[i] ^= 1; b.setAttribute("aria-pressed", !!sw[i]); nandPic(); }; $("gxSw").appendChild(b); }); nandPic();

  /* ---------- one broken gate ---------- */
  var ft = { g: 8, v: 1 }, wrong = [];
  function map() {
    var el = $("gxMap"), r = window.devicePixelRatio || 1, w = el.clientWidth || 240, s = w / 16, c, i; el.width = el.height = Math.round(w * r); c = el.getContext("2d"); c.setTransform(r, 0, 0, r, 0, 0);
    var ok = "color-mix(in oklab, " + css("--c1") + " 45%, " + css("--card") + ")", no = css("--accent");
    for (i = 0; i < 256; i++) { c.fillStyle = wrong[i] ? no : ok; c.beginPath(); c.roundRect((i % 16) * s + .75, Math.floor(i / 16) * s + .75, s - 1.5, s - 1.5, 2); c.fill(); }
  }
  function broken(g, v) { var o = [], x, y; jam = [g, v]; for (y = 0; y < 16; y++) for (x = 0; x < 16; x++) o.push(value(adder(x, y).out)); jam = null; return o; }
  function fault() {
    var o = broken(ft.g, ft.v), n; wrong = o.map(function (v, i) { return v !== i % 16 + Math.floor(i / 16); }); n = wrong.filter(Boolean).length; map();
    $("gxGN").textContent = (ft.g + 1) + " of 36"; $("gxGate").value = ft.g + 1;
    $("gxF").innerHTML = "<b>" + n + " of 256</b> sums are wrong. " + (n ? "It says 6 + 7 is <b>" + o[7 * 16 + 6] + "</b>" + (wrong[7 * 16 + 6] ? "." : ", which happens to be right.") : "Nothing is ever carried into the first column, so this gate always says 1 anyway.") + " This gate works in column " + (1 << Math.floor(ft.g / 9)) + ".";
  }
  $("gxGate").oninput = function () { ft.g = +this.value - 1; fault(); };
  [0, 1].forEach(function (v) { var b = document.createElement("button"); b.type = "button"; b.textContent = "always " + v; b.setAttribute("aria-pressed", v === ft.v); b.onclick = function () { ft.v = v; [].forEach.call($("gxJam").children, function (x) { x.setAttribute("aria-pressed", x === b); }); fault(); }; $("gxJam").appendChild(b); }); fault();

  addEventListener("resize", map); new MutationObserver(map).observe(document.documentElement, { attributes: true }); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", map);
  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
  window.addDemo = { st: st, adder: adder, value: value, broken: broken, draw: draw };
})();
