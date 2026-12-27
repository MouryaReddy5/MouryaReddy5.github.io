// "How does someone pay only once?" Three banks, four accidents, and which changes are safe to repeat.
(function () {
  var $ = function (i) { return document.getElementById(i); }, bank = 0, wrong = 1;
  function story() {
    var L = [], n = bank ? ", payment 7" : "", paid = 0;
    function say(who, t, c) { L.push([who, t, c || ""]); }
    function charge() { paid++; say("Bank", bank === 2 ? "Writes 7 and takes $20, as one change" : "Takes $20", paid > 1 ? "oc-over" : "oc-pay"); }
    say("Shop", "“Take $20" + n + "”");
    if (wrong === 2) {
      say("Shop", "“Take $20" + n + "” (the second click)");
      if (bank === 1) { say("Bank", "Program A looks for 7: not there"); say("Bank", "Program B looks for 7: not there"); charge(); charge(); }
      else { charge(); if (bank) say("Bank", "7 is taken, so it only repeats “paid”"); else charge(); }
      say("Bank", "“Paid”"); return { L: L, paid: paid };
    }
    if (bank === 1) say("Bank", "Looks for 7: not there");
    if (wrong === 3) {
      if (bank === 2) say("Bank", "Crashes before the change is saved", "oc-lost"); else { charge(); say("Bank", bank ? "Crashes before writing 7" : "Crashes before answering", "oc-lost"); }
    } else { charge(); if (bank === 1) say("Bank", "Writes 7"); say("Bank", wrong ? "“Paid” (lost on the way)" : "“Paid”", wrong ? "oc-lost" : ""); }
    if (wrong) {
      say("Shop", "Hears nothing. “Take $20" + n + "”");
      if (bank && wrong === 1) say("Bank", "7 is already there, so it only repeats “paid”"); else { if (bank === 1) say("Bank", "Looks for 7: not there"); charge(); say("Bank", "“Paid”"); }
    }
    return { L: L, paid: paid };
  }
  var WHY = [["Without accidents, you don't need a number.", "The bank can't tell a repeat from a second payment.", "Two clicks look like two payments.", "The money moved, but the shop never heard about it, and asked again."], ["One message, one payment.", "The second message has the same number, so nothing is taken.", "Both programs looked before either one wrote. Both saw an empty list.", "The $20 was taken, but the number wasn't written down. So the next try looked new."], ["One message, one payment.", "The second message has the same number, so nothing is taken.", "The list refuses a second 7, so only one program can take the money.", "Nothing was half done. The next try simply does the whole thing."]];
  function draw() {
    var s = story(); $("ocLog").innerHTML = s.L.map(function (l) { return "<li" + (l[2] ? " class=\"" + l[2] + "\"" : "") + "><b>" + l[0] + "</b><span>" + l[1] + "</span></li>"; }).join("");
    $("ocT").textContent = "You paid $" + s.paid * 20 + (s.paid > 1 ? ", which is $20 too much" : ", once"); $("ocS").textContent = WHY[bank][wrong];
  }
  function pills(id, names, now, set) { names.forEach(function (n, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = n; b.setAttribute("aria-pressed", i === now); b.onclick = function () { set(i); [].forEach.call($(id).children, function (y) { y.setAttribute("aria-pressed", y === b); }); }; $(id).appendChild(b); }); }
  pills("ocBank", ["No number", "Look, then charge", "All in one step"], bank, function (i) { bank = i; draw(); });
  pills("ocBad", ["Nothing", "The answer is lost", "Double click", "The bank crashes"], wrong, function (i) { wrong = i; draw(); }); draw();

  /* ---------- safe to repeat? ---------- */
  var op = 0, OP = [
    { n: "Take $20", r: function (k) { return ["$100", "$" + (100 - 20 * k)]; }, ok: 0, w: "Every time takes another $20." },
    { n: "Set the balance to $80", r: function () { return ["$100", "$80"]; }, ok: 1, w: "But be careful: if someone added $50 in between, repeating it wipes that out." },
    { n: "Change the address", r: function () { return ["Old street", "New street"]; }, ok: 1, w: "The second time, it's already changed." },
    { n: "Cancel the order", r: function () { return ["Open", "Cancelled"]; }, ok: 1, w: "A cancelled order can't be cancelled more." },
    { n: "Send an email", r: function (k) { return ["0 emails", k + (k > 1 ? " emails" : " email")]; }, ok: 0, w: "Every time sends another one." }
  ];
  function test() {
    var k = +$("ocN").value, o = OP[op], r = o.r(k); $("ocNN").textContent = k;
    $("ocRes").innerHTML = "<span><b>" + r[0] + "</b>before</span><i>→</i><span><b>" + r[1] + "</b>after " + k + (k > 1 ? " times" : " time") + "</span>";
    $("ocV").innerHTML = "<b>" + (o.ok ? "Safe to repeat." : "Not safe to repeat.") + "</b> " + o.w;
  }
  pills("ocOp", OP.map(function (o) { return o.n; }), op, function (i) { op = i; test(); }); $("ocN").oninput = test; test();

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
})();
