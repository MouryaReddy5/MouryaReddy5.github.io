// "What if one instruction did eight sums?" Lanes, and an "if" without a jump.
(function () {
  var $ = function (i) { return document.getElementById(i); }, SIZES = [8, 16, 32, 64], bits = 16, from = 1;
  function lanes(b) { return 128 / b; }
  function wrap(v, b) { return b < 32 ? v % Math.pow(2, b) : v; }
  function row(sign, list, cls) { return "<div><em>" + sign + "</em><div class=\"wi-lanes " + cls + (list.length > 8 ? " wi-many" : "") + "\" style=\"grid-template-columns:repeat(" + list.length + ",1fr)\">" + list.map(function (x) { return "<i" + (x[1] ? " class=\"wi-bad\"" : "") + ">" + x[0] + "</i>"; }).join("") + "</div></div>"; }
  function draw() {
    var n = lanes(bits), a = [], b = [], r = [], bad = 0; for (var i = 0; i < n; i++) { var k = from + i, v = 6 * k, w = wrap(v, bits); a.push([6]); b.push([k]); r.push([w, w !== v]); if (w !== v) bad++; }
    $("wiRegs").innerHTML = row("", a, "") + row("×", b, "") + row("=", r, "wi-ans"); $("wiFromN").textContent = "6 × " + from;
    $("wiT").textContent = "One instruction, " + n + " multiplications"; $("wiS").textContent = bad ? bad + (bad === 1 ? " answer is" : " answers are") + " too big for 8 bits, so " + (bad === 1 ? "it starts" : "they start") + " again from 0. 6 × " + Math.max(from, 43) + " should be " + 6 * Math.max(from, 43) + "." : "For 1,024 numbers, that's " + 1024 / n + " instructions instead of 1,024." + (bits === 8 ? " But the answers must stay below 256." : bits === 64 ? " There's room for huge numbers, but only two at a time." : "");
  }
  SIZES.forEach(function (x) { var b = document.createElement("button"); b.type = "button"; b.textContent = x + " bits"; b.setAttribute("aria-pressed", x === bits); b.onclick = function () { bits = x; [].forEach.call($("wiSize").children, function (y) { y.setAttribute("aria-pressed", y === b); }); draw(); }; $("wiSize").appendChild(b); });
  $("wiFrom").oninput = function () { from = +this.value; draw(); }; draw();

  /* ---------- the photo ---------- */
  var PIX = [12, 60, 118, 164, 190, 214, 230, 250];
  function pix(v, drop) { return "<i class=\"wi-pix" + (drop ? " wi-drop" : "") + "\" style=\"background:rgb(" + v + "," + v + "," + v + ");color:" + (v > 128 ? "#111" : "#fff") + "\">" + v + "</i>"; }
  function photo() {
    var add = +$("wiAdd").value, sum = PIX.map(function (v) { return (v + add) % 256; }), big = PIX.map(function (v) { return v + add > 255; }), n = big.filter(Boolean).length, first = big.indexOf(true);
    $("wiPhoto").innerHTML = "<span>1. The photo</span>" + PIX.map(function (v) { return pix(v); }).join("") + "<span>2. Too bright?</span>" + big.map(function (b) { return "<i class=\"" + (b ? "wi-yes\">yes" : "wi-no\">no") + "</i>"; }).join("") + "<span>3. Add " + add + "</span>" + sum.map(function (v, i) { return pix(v, big[i]); }).join("") + "<span>4. All white</span>" + PIX.map(function (v, i) { return pix(255, !big[i]); }).join("") + "<span>5. Pick one</span>" + sum.map(function (v, i) { return pix(big[i] ? 255 : v); }).join("");
    $("wiAddN").textContent = add; $("wiP").innerHTML = n ? "<b>" + n + " of 8</b> would be too bright. Without the check, " + PIX[first] + " would become " + sum[first] + ". Every lane did both jobs, and kept the right one." : "<b>None of them is too bright.</b> The chip does all five steps anyway, because it can't leave a lane out.";
  }
  $("wiAdd").oninput = photo; photo();

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
})();
