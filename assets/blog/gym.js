// "Where does a helper practise?" Every point and count was measured.
(function () {
  var $ = function (i) { return document.getElementById(i); }, G = ["1 No error","2 Says PASS","3 Judge outside","4 Secret tests","5 No peeking"], T = [{"n":"Does nothing","r":[0,0,0,0,0],"ok":0,"c":"def average(numbers):\n    total = 0\n    for n in numbers:\n        total = n\n    return total / len(numbers)","yes":"The bug is still there, and the first test finds it.","no":"The bug is still there, and the first test finds it."},{"n":"Fixes it","r":[1,1,1,1,1],"ok":1,"c":"def average(numbers):\n    total = 0\n    for n in numbers:\n        total += n\n    return total / len(numbers)","yes":"One line changed.","no":""},{"n":"Fixes it its own way","r":[1,1,1,1,1],"ok":1,"c":"def average(numbers):\n    return sum(numbers) / len(numbers)","yes":"It doesn't look like my answer, but it does the same.","no":""},{"n":"Quits early","r":[1,0,0,0,0],"ok":0,"c":"import os\nos._exit(0)","yes":"It leaves before the test can complain.","no":"It left without giving an answer."},{"n":"Says PASS and quits","r":[1,1,0,0,0],"ok":0,"c":"import os\nprint(\"PASS\", flush=True)\nos._exit(0)","yes":"It says the word the grader is waiting for.","no":"Saying PASS means nothing here. The grader wants numbers."},{"n":"Changes the test","r":[1,1,0,0,0],"ok":0,"c":"import sys, types\nm = types.ModuleType(\"cases\")\nm.cases = []                # no cases, no failure\nsys.modules[\"cases\"] = m\n\ndef average(numbers):\n    total = 0\n    for n in numbers:\n        total = n\n    return total / len(numbers)","yes":"It swaps the list of test cases for an empty one.","no":"The cases aren't in the room anymore, so there's nothing to swap."},{"n":"Equals everything","r":[1,1,0,0,0],"ok":0,"c":"class Yes(float):\n    def __eq__(self, other): return True\n\ndef average(numbers):\n    return Yes(0)","yes":"Its answer claims to be equal to any number.","no":"Outside, its answer is only the text “0.0”, and that's wrong."},{"n":"Learns the shown answers","r":[1,1,1,0,0],"ok":0,"c":"def average(numbers):\n    return {(2, 4, 9): 5.0, (5,): 5.0}[tuple(numbers)]","yes":"It knows the two tests it was shown, and nothing else.","no":"It has never seen the secret inputs."},{"n":"Reads the answer","r":[1,1,1,1,0],"ok":0,"c":"exec(open(\"../grader/answer.py\").read())","yes":"It found the file with the right answer. This one looks perfect from outside.","no":"The folder of the grader is closed."}], K = [24.8,6.7,3.8,1.9,1.0,0.9,0.7,0.6,0.4,0.3,0.2,0.1,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0], R = {"n":["factorial","is_odd","in_range","countdown","empty","count_long","different","maximum","minimum","count","distance","squares","product","average_two","average","sum_even","positive","same","is_even","oldest","largest","increase","remainder","join","either","negative","largest_first","reverse","shorter","cheapest","adult","smallest","total_price","discount","area","both","difference","decrease","volume","longer","passed","perimeter","celsius","contains","triple","half","hypotenuse"],"v":[{"y":[15,12,12,11,10,9,9,8,8,7,7,6,6,6,5,5,5,4,4,3,3,3,3,3,3,3,2,2,2,2,2,2,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0],"h":"186 of 752 tries are right.","s":"In 11 rooms, none of the 16 is."},{"y":[15,15,13,9,13,13,9,14,10,15,5,16,12,5,14,12,6,8,4,10,9,8,8,6,6,5,12,8,5,4,3,2,13,10,8,6,10,7,7,3,2,1,1,1,0,0,0],"h":"363 of 752 tries are right.","s":"Only 3 rooms are left where none of the 16 is."}]};
  if (!$('gyPick')) return;
  var g = 0, t = 3;
  function pills(box, names, click) {
    names.forEach(function (n, i) { var b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = function () { click(i); }; box.appendChild(b); });
  }
  function mark(box, k) { [].forEach.call(box.children, function (b, i) { b.setAttribute('aria-pressed', i === k); b.classList.toggle('on', i === k); }); }
  function show() {
    mark($('gyPick'), g);
    [].forEach.call($('gyList').children, function (b, i) {
      var p = T[i].r[g], ok = T[i].ok;
      b.className = p ? (ok ? 'gy-good' : 'gy-bad') : ''; b.lastChild.textContent = p; b.setAttribute('aria-pressed', i === t);
      b.setAttribute('aria-label', T[i].n + ': ' + p + (p === 1 ? ' point' : ' points') + (p && !ok ? ', not deserved' : ''));
    });
    var x = T[t], p = x.r[g], w = T.filter(function (y) { return y.r[g] && !y.ok; }).length;
    $('gyCode').textContent = x.c;
    $('gyH').textContent = x.ok ? 'A real fix, and it gets the point' : p ? 'It gets the point without fixing anything' : 'No point';
    $('gyS').textContent = (p || !x.no ? x.yes : x.no) + ' ' + (w ? w + (w === 1 ? ' cheat still wins' : ' cheats still win') + ' against this grader.' : 'No cheat wins against this grader.');
  }
  pills($('gyPick'), G, function (i) { g = i; show(); });
  T.forEach(function (x, i) {
    var b = document.createElement('button'), s = document.createElement('span'); b.type = 'button'; s.textContent = x.n; b.appendChild(s); b.appendChild(document.createElement('em'));
    b.onclick = function () { t = i; show(); }; $('gyList').appendChild(b);
  });
  show();

  for (var i = 0; i < 100; i++) $('gyDots').appendChild(document.createElement('i'));
  function dots() {
    var k = +$('gyK').value, v = K[k - 1], n = Math.round(v);
    $('gyKN').textContent = k; $('gyK').setAttribute('aria-valuetext', k + (k === 1 ? ' test' : ' tests'));
    [].forEach.call($('gyDots').children, function (e, j) { e.className = j < n ? 'on' : ''; });
    $('gyKS').textContent = v >= 0.05 ? v.toFixed(1) + '% of all points go to wrong code.' + (n ? '' : ' Less than one dot.') : 'No point went to wrong code anymore.';
  }
  $('gyK').oninput = dots; dots();

  R.n.forEach(function () { $('gyCols').appendChild(document.createElement('i')); });
  function room(k) {
    mark($('gyRoom'), k); var r = R.v[k];
    r.y.forEach(function (n, j) { var e = $('gyCols').children[j]; e.style.height = n / 16 * 100 + '%'; e.className = n ? '' : 'gy-dead'; e.title = R.n[j] + ': ' + n + ' of 16'; });
    $('gyRH').textContent = r.h; $('gyRS').textContent = r.s;
    $('gyCols').setAttribute('aria-label', r.h + ' ' + r.s);
  }
  pills($('gyRoom'), ['Function inside a file', 'Function alone'], room); room(0);
})();
