// "When can you believe a score?" Every score is from real runs.
(function () {
  var $ = function (i) { return document.getElementById(i); }, S = {"a":[53.2,40.4,42.6,53.2,46.8,48.9,57.4,38.3,44.7,51.1,51.1,55.3,53.2,59.6,44.7,40.4,51.1,40.4,53.2,44.7,44.7,51.1,55.3,53.2,36.2,53.2,46.8,53.2,55.3,40.4,48.9,46.8,46.8,46.8,44.7,48.9,51.1,42.6,53.2,51.1,48.9,44.7,46.8,46.8,46.8,48.9,46.8,55.3,46.8,48.9,42.6,46.8,48.9,36.2,38.3,48.9,51.1,46.8,53.2,40.4,38.3,42.6,48.9,48.9,46.8,55.3,46.8,53.2,53.2,51.1,44.7,46.8,46.8,46.8,46.8,51.1,51.1,48.9,44.7,48.9,51.1,38.3,48.9,44.7,46.8,53.2,42.6,51.1,48.9,55.3,44.7,59.6,38.3,48.9,44.7,36.2],"b":[46.8,57.4,57.4,46.8,51.1,51.1,55.3,48.9,59.6,57.4,44.7,48.9,53.2,53.2,59.6,59.6,51.1,44.7,42.6,51.1,51.1,44.7,57.4,46.8,68.1,40.4,53.2,46.8,53.2,59.6,53.2,61.7,44.7,44.7,48.9,46.8,51.1,61.7,48.9,53.2,42.6,70.2,46.8,36.2,48.9,53.2,48.9,51.1,57.4,68.1,55.3,53.2,57.4,48.9,63.8,46.8,44.7,61.7,53.2,66.0,53.2,59.6,53.2,44.7,53.2,59.6,51.1,55.3,59.6,51.1,55.3,55.3,51.1,38.3,53.2,63.8,61.7,55.3,59.6,48.9,59.6,53.2,53.2,51.1,46.8,57.4,48.9,53.2,61.7,51.1,44.7,48.9,57.4,44.7,61.7,46.8],"c":[25.5,25.5,29.8,29.8,23.4,34.0,21.3,31.9,25.5,25.5,27.7,21.3,25.5,21.3,29.8,19.1,23.4,27.7,29.8,17.0,25.5,25.5,29.8,29.8,23.4,19.1,25.5,34.0,25.5,19.1,29.8,31.9,25.5,25.5,25.5,23.4,19.1,25.5,23.4,12.8,19.1,23.4,17.0,21.3,25.5,27.7,29.8,36.2]}, N = ["average_of_two","is_adult","triple","box_volume","remainder","rectangle_area","is_even","passed_exam","largest","rectangle_perimeter","contains","is_empty","sum_of_squares","both_true","add_one","smallest","only_negative","highest_score","distance","half","is_longer","average","is_odd","subtract_one","hypotenuse","only_positive","is_shorter","countdown","in_range","either_true","celsius_to_fahrenheit","difference","is_same","price_after_discount","count_even","lowest_price","is_different","factorial","newest_first","total_price","oldest_age","count_long_words","cheapest","largest_first","product","sum_of_even","join_words"], L = [8,12,15,21,27,34,37,39,41,44,45,46], D = [[38,33,23,23,21,19,19,17,15,15,15,15,12,12,10,8,8,8,8,6,6,4,4,4,4,2,2,2,2,0,-2,-4,-4,-4,-6,-6,-10,-10,-12,-12,-12,-17,-17,-17,-21,-25,-29],[31,29,12,23,19,6,31,25,8,8,15,12,-6,12,0,31,19,10,10,8,15,8,-2,17,10,6,-10,-4,-2,15,-6,10,25,-15,10,15,-19,-8,-31,0,0,6,13,-12,-6,10,-21]], K = [[48,48],[65,30],[74,21],[79,16],[83,12],[85,10],[87,8],[88,6],[89,5],[90,4]];
  if (!$('bvWhat')) return;
  var what = 0, runs = 0, R = [1, 5, 20], V = ['a', 'b', 'c'], n = 0, up = 0, down = 0, old = [];
  function pills(box, names, click) {
    names.forEach(function (s, i) { var b = document.createElement('button'); b.type = 'button'; b.textContent = s; b.onclick = function () { click(i); }; box.appendChild(b); });
  }
  function mark(box, k) { [].forEach.call(box.children, function (b, i) { b.setAttribute('aria-pressed', i === k); b.classList.toggle('on', i === k); }); }
  function mean(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
  function take(list, k) {                       // k different runs, chosen by chance
    var a = list.slice();
    for (var i = 0; i < k; i++) { var j = i + Math.floor(Math.random() * (a.length - i)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a.slice(0, k);
  }
  function dots(box, k) {
    box.textContent = '';
    old.slice(-30).forEach(function (p, i, a) { var e = document.createElement('i'); e.style.left = (p[k] - 5) / 75 * 100 + '%'; if (i === a.length - 1) e.className = 'on'; box.appendChild(e); });
  }
  function test() {
    var k = R[runs], x, y;
    if (what) { x = take(S.a, k); y = take(S[V[what]], k); } else { y = take(S.a, 2 * k); x = y.splice(0, k); }
    x = Math.round(mean(x)); y = Math.round(mean(y)); var d = y - x;
    old.push([x, y]); n++; if (d > 0) up++; if (d < 0) down++;
    dots($('bvA'), 0); dots($('bvB'), 1); $('bvAN').textContent = x + '%'; $('bvBN').textContent = y + '%';
    var p = Math.abs(d) === 1 ? ' point' : ' points';
    $('bvH').textContent = d ? 'It looks ' + Math.abs(d) + p + (d > 0 ? ' better' : ' worse') : 'It looks the same';
    $('bvS').textContent = 'After ' + n + (n === 1 ? ' test' : ' tests') + ': ' + up + ' better, ' + down + ' worse. ' +
      ['In truth, nothing changed.', 'In truth, it\'s about 5 points better.', 'In truth, it\'s about 23 points worse.'][what];
  }
  function fresh() { n = up = down = 0; old = []; mark($('bvWhat'), what); mark($('bvRuns'), runs); test(); }
  pills($('bvWhat'), ['Nothing', 'New wording', 'Longer advice'], function (i) { what = i; fresh(); });
  pills($('bvRuns'), ['1 run', '5 runs', '20 runs'], function (i) { runs = i; fresh(); });
  $('bvGo').onclick = test; fresh();

  N.forEach(function (s, i) { var c = document.createElement('span'), e = document.createElement('i'); if (L.indexOf(i) >= 0) c.className = 'bv-l'; c.appendChild(e); $('bvBars').appendChild(c); });
  function avg(k, loop) { return Math.round(mean(D[k].filter(function (v, i) { return (L.indexOf(i) >= 0) === loop; }))); }
  function say(v) { return (v < 0 ? 'lost ' + -v : 'gained ' + v) + (Math.abs(v) === 1 ? ' point' : ' points'); }
  function when(k) {
    mark($('bvWhen'), k);
    [].forEach.call($('bvBars').children, function (c, i) { var v = D[k][i], e = c.firstChild; e.style.height = Math.abs(v) / 80 * 100 + '%'; e.style.bottom = v >= 0 ? '50%' : ''; e.style.top = v < 0 ? '50%' : ''; c.title = N[i] + ': ' + (v > 0 ? '+' : '') + v + ' points'; });
    $('bvBH').textContent = 'Bugs with a loop ' + say(avg(k, true));
    $('bvBS').textContent = 'The others ' + say(avg(k, false)) + '. ' + (k ? 'The loss is gone.' : 'It looks like a clear pattern.');
    $('bvBars').setAttribute('aria-label', $('bvBH').textContent + '. ' + $('bvBS').textContent);
  }
  pills($('bvWhen'), ['First 48 runs', '48 fresh runs'], when); when(0);

  function tries() {
    var k = +$('bvK').value, v = K[k - 1];
    $('bvKN').textContent = k; $('bvK').setAttribute('aria-valuetext', k + (k === 1 ? ' try' : ' tries'));
    [1, 2].forEach(function (j) { $('bvK' + j).style.width = v[j - 1] + '%'; $('bvK' + j + 'N').textContent = v[j - 1] + '%'; });
    $('bvKS').textContent = k === 1 ? 'With one try, both questions are the same.' : 'With ' + k + ' tries, it\'s the same helper with ' + v[0] + '% or ' + v[1] + '%.';
  }
  $('bvK').oninput = tries; tries();
})();
