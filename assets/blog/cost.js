// "What does one answer cost?" The bill for a chat, with and without the model's notes.
(function () {
  var $ = function (i) { return document.getElementById(i); }, notes = 0, READ = 4, SAVED = .2, REMEMBER = 5, WRITE = 20, ASK = 50;
  /* the three parts of the price of each question, in cents */
  function chat(n, answer, kept) {
    var out = [], before = 0;
    for (var t = 0; t < n; t++) { var fresh = ASK + (t ? answer : 0); out.push([before * (kept ? SAVED : READ) / 1e4, fresh * (kept ? REMEMBER : READ) / 1e4, answer * WRITE / 1e4]); before += fresh; }
    return out;
  }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function money(c) { return c >= 100 ? "$" + (c / 100).toFixed(2) : c.toFixed(c < 10 ? 2 : 1) + " cents"; }
  function draw() {
    var n = +$("ctN").value, a = +$("ctA").value, B = chat(n, a, notes), top = Math.max(sum(chat(n, a, 0)[n - 1]), sum(chat(n, a, 1)[n - 1])), all = sum(B.map(sum)), old = sum(B.map(function (b) { return b[0]; })), other = sum(chat(n, a, 1 - notes).map(sum)), last = sum(B[n - 1]), first = sum(B[0]);
    $("ctBars").innerHTML = B.map(function (b) { return "<div>" + ["ct-old", "ct-new", "ct-write"].map(function (c, i) { return "<i class=\"" + c + "\" style=\"height:" + (100 * b[i] / top).toFixed(2) + "%\"></i>"; }).join("") + "</div>"; }).join("");
    $("ctNN").textContent = n; $("ctAN").textContent = a.toLocaleString("en-US");
    $("ctT").textContent = n > 1 ? "The whole chat costs " + money(all) : "One answer costs " + money(all);
    $("ctS").textContent = n > 1 ? "The first question costs " + money(first) + ", and the last one " + money(last) + ". Reading the old chat is " + Math.round(100 * old / all) + "% of the bill. " + (notes ? "Without notes, it would be " : "With notes, it would be ") + money(other) + "." : "Most of it is for writing. There's no old chat to read yet, so notes don't help.";
  }
  ["No, it reads everything again", "Yes, it keeps its notes"].forEach(function (t, i) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.setAttribute("aria-pressed", i === notes); b.onclick = function () { notes = i; [].forEach.call($("ctNotes").children, function (y) { y.setAttribute("aria-pressed", y === b); }); draw(); }; $("ctNotes").appendChild(b); });
  $("ctN").oninput = $("ctA").oninput = draw; draw();

  [].forEach.call(document.querySelectorAll(".copy"), function (b) { b.onclick = function () { navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select and copy"; }); setTimeout(function () { b.textContent = "Copy"; }, 1800); }; });
  $("yr").textContent = new Date().getFullYear();
})();
