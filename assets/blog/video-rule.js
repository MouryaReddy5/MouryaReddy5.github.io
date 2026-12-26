// How the public Qwen3-VL models turn a video into tokens, with the settings published beside the model.
// One token covers 32 x 32 pixels in 2 neighbouring sampled frames.
var VIDEO = { block: 32, pair: 2, fps: 2, minFrames: 4, maxFrames: 768, maxPixels: 25165824, minPixels: 4096 };
function evenRound(x) { var f = Math.floor(x), d = x - f; return d < 0.5 ? f : d > 0.5 ? f + 1 : f % 2 ? f + 1 : f; } // rounds halves to even, like Python
function videoFrames(total, fps) { var n = Math.trunc(total / fps * VIDEO.fps); return Math.min(Math.max(n, VIDEO.minFrames), VIDEO.maxFrames, total); }
function videoSize(n, h, w, budget) { // the size each frame is shrunk (or stretched) to
  var b = VIDEO.block, max = budget || VIDEO.maxPixels, H = evenRound(h / b) * b, W = evenRound(w / b) * b, T = evenRound(n / VIDEO.pair) * VIDEO.pair, k;
  if (T * H * W > max) { k = Math.sqrt(n * h * w / max); H = Math.max(b, Math.floor(h / k / b) * b); W = Math.max(b, Math.floor(w / k / b) * b); }
  else if (T * H * W < VIDEO.minPixels) { k = Math.sqrt(VIDEO.minPixels / (n * h * w)); H = Math.ceil(h * k / b) * b; W = Math.ceil(w * k / b) * b; }
  return { h: H, w: W };
}
// The model makers' own tool (qwen-vl-utils) is more generous: a bigger total, and limits for each frame.
var MAKER = { total: 128000 * 0.9, most: 768, least: 128 };
function makerSize(n, h, w) {
  var b = VIDEO.block, a = b * b, min = MAKER.least * a, max = Math.max(Math.min(MAKER.most * a, MAKER.total * a / n * 2), Math.trunc(min * 1.05)), k;
  var H = Math.max(b, evenRound(h / b) * b), W = Math.max(b, evenRound(w / b) * b);
  if (H * W > max) { k = Math.sqrt(h * w / max); H = Math.floor(h / k / b) * b; W = Math.floor(w / k / b) * b; }
  else if (H * W < min) { k = Math.sqrt(min / (h * w)); H = Math.ceil(h * k / b) * b; W = Math.ceil(w * k / b) * b; }
  return { h: H, w: W };
}
function videoTokens(seconds, fps, h, w, maker) {
  var total = Math.round(seconds * fps), n = videoFrames(total, fps), s;
  if (maker) n = Math.floor(n / 2) * 2;
  s = maker ? makerSize(n, h, w) : videoSize(n, h, w);
  var t = Math.ceil(n / VIDEO.pair), per = s.h / VIDEO.block * (s.w / VIDEO.block);
  return { frames: n, h: s.h, w: s.w, steps: t, per: per, tokens: t * per, gap: seconds / n, total: total };
}
