/* The field in the footer: a drawn land, Buray at his desk, and grass that is drawn blade by blade so a light wind can move it.
   Field units are 2800 x 1120; the canvas shows them the way object-fit: cover would. */
(function () {
  'use strict';
  var W = 2800, H = 1120, FEET = 846, blades = null, art = {}, calm = matchMedia('(prefers-reduced-motion: reduce)');
  function rng(s) { return function () { s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function plant() {
    var r = rng(29), n1 = [], n2 = [], i; for (i = 0; i < 60; i++) { n1.push(r() * 2 - 1); n2.push(r() * 2 - 1); }
    function wave(n, len, s) { var x = Math.max(0, s) / len, i = Math.floor(x), t = x - i, u = t * t * (3 - 2 * t); return n[i % 60] * (1 - u) + n[(i + 1) % 60] * u; }
    blades = [];
    function sow(y0, y1, count, keep) {
      for (var i = 0; i < count; i++) {
        var x = r() * (W + 160) - 100, y = y0 + (y1 - y0) * r();
        if (y < 706 - Math.min(1, x / 1250) * 62 || !keep(x, y, r()) || r() > .62 + .5 * wave(n1, 95, x + 100 + y * 2.3)) continue;
        var t = (y - 640) / (H - 640), k = 1 + Math.floor(r() * 3), a = .45 + t * .5 - r() * .2, deep = r() > .86;
        for (var j = 0; j < k; j++) blades.push({ x: x + j * (4 + t * 7), y: y, l: (24 + t * 96) * (.6 + r() * .7), s: .5 + .32 * wave(n2, 210, x + y + 100) + (r() - .5) * .5, h: .86 + r() * .1, w: (3.4 + t * 5) * (.42 + r() * .16), a: Math.min(1, a), c: deep ? '#1B3BBE' : '#2A50D8', p: r() * 6.28, m: r() });
      }
    }
    function near(x) { return Math.abs(x - 1400) < 270; }
    sow(650, FEET, 850, function (x, y, q) { return !near(x) || (y > 800 && q < .25); });
    sow(FEET + 6, 1150, 1400, function (x, y, q) { return !(near(x) && y < 930 && q < .5); });
    blades.sort(function (a, b) { return a.y - b.y; });
  }
  // how far the wind bends a blade: slow gusts that travel to the right, and a small flutter of its own
  function wind(b, t) {
    var g = Math.sin(b.x * .0034 + b.y * .0021 - t * .95) * .5 + .5, k = Math.sin(b.x * .0083 - b.y * .004 - t * 1.7 + 2);
    return g * g * .34 + k * .07 + Math.sin(t * 2.6 + b.p) * .035 - .1;
  }
  function draw(g, view, t) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(0, 0, g.canvas.width, g.canvas.height);
    g.setTransform(view.k, 0, 0, view.k, -view.x * view.k, -view.y * view.k); g.drawImage(art.kir, 0, 0, W, H);
    var seated = false, i, b, s, tx, ty, cx, cy, w, e;
    for (i = 0; i < blades.length; i++) {
      b = blades[i];
      if (!seated && b.y > FEET) { seated = true; g.globalAlpha = 1; g.drawImage(art.masa, 1140, 410, 540, 460); }
      if (b.x < view.x - 160 || b.x > view.x + view.w + 40) continue;
      s = b.s + wind(b, t); tx = b.x + b.l * s; ty = b.y - b.l * (b.h - s * s * .1); cx = b.x + b.l * s * .3; cy = b.y - b.l * .55; w = b.w; e = w * s * .45;
      g.globalAlpha = b.a; g.fillStyle = b.c; g.beginPath(); g.moveTo(b.x - w, b.y); g.quadraticCurveTo(cx - w * .85, cy - e, tx, ty); g.quadraticCurveTo(cx + w * .85, cy + e, b.x + w, b.y); g.quadraticCurveTo(b.x, b.y + w * 1.9, b.x - w, b.y); g.fill();
      if (w > 2.6 && b.m > .3) { g.globalAlpha = b.a * .5; g.strokeStyle = '#9EC2FF'; g.lineWidth = w * .5; g.beginPath(); g.moveTo(b.x + (cx - b.x) * .15, b.y - b.l * .1); g.quadraticCurveTo(b.x + (cx - b.x) * .7, b.y - b.l * .38, b.x + (tx - b.x) * .42, b.y - b.l * .56); g.stroke(); }
    }
  }
  function load(name) { return new Promise(function (ok) { var i = new Image(); i.onload = ok; i.onerror = ok; i.src = 'img/' + name + '.webp'; art[name] = i; }); }
  window.Field = function (canvas) {
    if (!canvas) return; var g = canvas.getContext('2d'), view, on = false, last = 0, ready = false;
    function fit() {
      var r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), k = Math.max(r.width / W, r.height / H); if (!r.width) return;
      canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); view = { k: k * d, w: r.width / k, x: (W - r.width / k) / 2, y: H - r.height / k };
      if (ready) draw(g, view, last / 1000);
    }
    function tick(now) { if (!on || !canvas.isConnected) return; requestAnimationFrame(tick); if (now - last < 30) return; last = now; draw(g, view, now / 1000); }
    new IntersectionObserver(function (es) {
      var see = es[es.length - 1].isIntersecting; if (!see) { on = false; return; } if (on) return; on = true;
      Promise.all(art.kir ? [] : [load('kir'), load('masa')]).then(function () { return Promise.all([art.kir.decode(), art.masa.decode()]); }).then(function () {
        if (!blades) plant(); if (!ready) { ready = true; new ResizeObserver(fit).observe(canvas); fit(); } if (calm.matches) { on = false; return; } requestAnimationFrame(tick);
      });
    }, { rootMargin: '300px 0px' }).observe(canvas);
  };
})();
