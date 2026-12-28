/* Hand-drawn line: re-samples a clean path with a little wobble. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var probe = document.createElementNS(NS, 'path');
  function hash(n) { var s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }
  function noise(x, seed) {
    var i = Math.floor(x), f = x - i; f = f * f * (3 - 2 * f);
    return (hash(i + seed * 57) * (1 - f) + hash(i + 1 + seed * 57) * f) * 2 - 1;
  }
  function one(d, seed, amp, step) {
    probe.setAttribute('d', d);
    var L = probe.getTotalLength(), n = Math.max(L > 24 ? 10 : 3, Math.round(L / step)), pts = [];
    amp = Math.min(amp, 0.3 + L / 60);
    for (var i = 0; i <= n; i += 1) {
      var p = probe.getPointAtLength(L * i / n);
      pts.push([p.x + noise(i * 0.55, seed) * amp, p.y + noise(i * 0.55 + 40, seed + 3) * amp]);
    }
    var f = function (v) { return v.toFixed(1); };
    var s = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    for (i = 1; i < pts.length - 1; i += 1) {
      s += 'Q' + f(pts[i][0]) + ' ' + f(pts[i][1]) + ' ' + f((pts[i][0] + pts[i + 1][0]) / 2) + ' ' + f((pts[i][1] + pts[i + 1][1]) / 2);
    }
    return s + 'L' + f(pts[n][0]) + ' ' + f(pts[n][1]);
  }
  /* Sub-paths are wobbled one by one, otherwise the pen would drag between them. */
  function wobble(d, seed, amp, step) {
    return d.match(/M[^M]+/g).map(function (part, i) { return one(part, seed + i * 7, amp, step || 13); }).join('');
  }
  function rr(x, y, w, h, r) {
    return 'M' + (x + r) + ' ' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r) + 'V' + (y + h - r) +
      'Q' + (x + w) + ' ' + (y + h) + ' ' + (x + w - r) + ' ' + (y + h) + 'H' + (x + r) + 'Q' + x + ' ' + (y + h) + ' ' + x + ' ' + (y + h - r) + 'V' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y;
  }
  function circle(x, y, r) { return 'M' + (x - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 1 ' + (2 * r) + ' 0a' + r + ' ' + r + ' 0 1 1 ' + (-2 * r) + ' 0'; }
  function line(x1, y1, x2, y2) { return 'M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2; }

  window.Draw = { wobble: wobble, rr: rr, circle: circle, line: line };
})();
