// "How do you change two machines together?" Crash a payment after any step, with and without asking first.
(function () {
  var $ = function (i) { return document.getElementById(i); }, how = 0, when = 0;
  var STEPS = [["Take $20 from your account", "Add $20 to the shop"], ["Your machine promises to pay $20", "The shop's machine promises to take $20", "The program writes down “yes”", "Your machine does it", "The shop's machine does it"]];
  function draw() {
    var n = +$("tpAt").value, S = STEPS[how], you = 100, shop = 0, hy = false, hs = false, note = false;
    if (!how) { if (n > 0) you = 80; if (n > 1) shop = 20; }
    else { hy = n > 0 && n < 4; hs = n > 1 && n < 5; note = n > 2; if (n > 3) you = 80; if (n > 4) shop = 20; if (when) { if (note) { you = 80; shop = 20; } hy = hs = false; } }
    $("tpSteps").innerHTML = S.map(function (s, i) { return "<li" + (i < n ? " class=\"tp-done\"" : "") + "><i>" + (i + 1) + "</i>" + s + "</li>"; }).join("");
    var lost = !how && n === 1, card = function (t, big, small, c) { return "<div" + (c ? " class=\"" + c + "\"" : "") + ">" + t + "<b>" + big + "</b>" + small + "</div>"; };
    $("tpMs").innerHTML = card("Your account", "$" + you, hy ? "$20 held" : "", hy ? "tp-held" : lost ? "tp-bad" : "") + card("Shop's account", "$" + shop, hs ? "$20 expected" : "", hs ? "tp-held" : lost ? "tp-bad" : "") + card("The program's notes", how ? (note ? "yes" : "empty") : "none", "", "");
    $("tpAtN").textContent = n === 0 ? "none" : n; var all = n === S.length;
    var T, D;
    if (!how) { T = lost ? "$20 is gone" : n ? "Both changes are done" : "Nothing has happened"; D = lost ? (when ? "The program is back, but it has no notes. It can't know that the shop is still waiting for $20." : "You have $80 and the shop has $0. Together that's $80, and it should be $100.") : n ? "This time, the crash came late enough." : "This time, the crash came early enough."; }
    else if (when) { T = note ? "The payment is finished" : n ? "The payment is dropped" : "Nothing has happened"; D = note ? (all ? "Everything was done already." : "The notes say “yes”, so the program finishes what was left.") + " Together, you still have $100." : n ? "The notes are empty, so the program drops the promises. You have your $100 and can try again." : "The crash came before the first step. You can try again."; }
    else { T = all ? "Both changes are done" : note ? "Half done, but decided" : n === 2 ? "Both promised, and both stuck" : n ? "One promise" : "Nothing has happened"; D = all ? "The crash came after the last step." : note ? "“Yes” is written down, so this payment will happen. Now restart." : n === 2 ? "Neither machine knows the decision, so both must wait. Now restart." : n ? "Your $20 is held, but it hasn't gone anywhere. Now restart." : "The crash came before the first step."; }
    $("tpT").textContent = T; $("tpS").textContent = D;
  }
  function pills(id, names, now, set) { names.forEach(function (n, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = n; b.setAttribute("aria-pressed", i === now); b.onclick = function () { set(i); [].forEach.call($(id).children, function (y) { y.setAttribute("aria-pressed", y === b); }); }; $(id).appendChild(b); }); }
  pills("tpHow", ["Just do it", "Ask first"], 0, function (i) { how = i; $("tpAt").max = STEPS[i].length; $("tpAt").value = i ? 2 : 1; draw(); });
  pills("tpWhen", ["At the crash", "After a restart"], 0, function (i) { when = i; draw(); }); $("tpAt").oninput = draw; draw();

  /* ---------- do and undo ---------- */
  var DO = ["Take $20", "Reserve the item", "Book the delivery"], UN = ["Give $20 back", "Free the item", ""], fail = 2;
  function saga() {
    var h = ""; DO.forEach(function (d, i) { h += i < fail ? "<div class=\"tp-ok\"><b>" + (i + 1) + ". " + d + "</b>done</div>" : i === fail ? "<div class=\"tp-no\"><b>" + (i + 1) + ". " + d + "</b>failed</div>" : "<div class=\"tp-off\"><b>" + (i + 1) + ". " + d + "</b>never started</div>"; });
    for (var i = 0; i < 3; i++) h += i < fail && fail < 3 ? "<div class=\"tp-back\"><b>" + (fail + fail - i + 1) + ". " + UN[i] + "</b>done</div>" : "<div class=\"tp-off\">nothing to undo</div>";
    $("tpSaga").innerHTML = h; $("tpV").innerHTML = fail === 3 ? "<b>Everything worked.</b> No undo was needed, and nobody had to wait." : fail === 0 ? "<b>The first step failed.</b> Nothing was done yet, so there's nothing to undo." : "<b>Step " + (fail + 1) + " failed, so " + (fail === 1 ? "one step is" : "two steps are") + " undone.</b> In the end, you have your $20 again" + (fail === 2 ? ", and someone else can buy the item." : ".");
  }
  pills("tpFail", ["The payment", "The item", "The delivery", "Nothing"], fail, function (i) { fail = i; saga(); }); saga();

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
})();
