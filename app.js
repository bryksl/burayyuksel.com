(function () {
  'use strict';
  // In the content panel this page runs inside a frame named 'panel' and gets its content by message.
  var framed = window.name === 'panel' && window.parent !== window, fresh = {};
  var S = window.SITE, D = window.Draw, app = document.getElementById('app');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var lang; try { lang = localStorage.getItem('lang'); } catch (e) {}
  if (lang !== 'tr' && lang !== 'en') lang = 'en'; // English first; a visitor's own choice is remembered
  var seed = 1, films;

  // A hand-drawn stroke with three takes; the takes only alternate while the pointer is on it.
  function ink(d, w, amp, step) {
    seed += 5;
    var k = [0, 1, 2].map(function (i) { return D.wobble(d, seed + i * 19, amp, step); });
    return '<path d="' + k[0] + '" data-k="' + k.join('|') + '" stroke-width="' + w + '"/>';
  }
  // A name swiped over with the marker, inked like the letters: full ink, a paler middle, a darker line where two strokes meet and a dry streak.
  function swatch(name, n) {
    var w = Math.round(name.length * 8 + 36), s = 40 + n * 23, x = function (f) { return (w * f).toFixed(1); };
    function p(d, k, width, color, a, amp) { return '<path d="' + D.wobble(d, s + k, amp, 18) + '" stroke="' + color + '" stroke-width="' + width + '" stroke-opacity="' + a + '"/>'; }
    return '<svg class="swatch" viewBox="0 0 ' + w + ' 38" preserveAspectRatio="none" aria-hidden="true">' +
      p('M6 8L' + (w - 8) + ' 7L7 19L' + (w - 7) + ' 18L6 30L' + (w - 7) + ' 31', 0, 13.5, '#2A50D8', 1, 1.1) +
      p('M' + x(.1 + n * .05) + ' 7.6L' + x(.8) + ' 7.2', 1, 3.4, '#96BEFF', .22, .7) + p('M' + x(.16) + ' 31L' + x(.72 + n * .06) + ' 31.4', 2, 3.4, '#96BEFF', .2, .7) +
      p('M' + x(.3 - n * .08) + ' 13L' + x(.8) + ' 12.6', 3, 1.5, '#0E26B0', .42, .5) + p('M' + x(.14) + ' 25.4L' + x(.56 + n * .1) + ' 25', 4, 1.5, '#0E26B0', .42, .5) +
      p('M' + x(.56) + ' 4.4L' + x(.88) + ' 4', 5, .8, '#F8F7F6', .7, .4) + p('M' + x(.12) + ' 33.8L' + x(.34) + ' 34.2', 6, .8, '#F8F7F6', .6, .4) + '</svg>';
  }
  function frame() {
    return '<svg class="line" viewBox="-16 -16 422 880" aria-hidden="true">' + ink(D.rr(-3, -3, 396, 854, 54), 7, 2.4, 24) +
      ink(D.line(-12, 170, -12, 206) + D.line(-12, 232, -12, 294) + D.line(402, 220, 402, 318), 5, 1.4, 20) + '</svg>';
  }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function url(v) { return /^(https?:|mailto:)/i.test(v) ? esc(v) : esc('https://' + v); }
  // Image names have no extension: jpg = screen or photo, webp = cut-out drawing.
  function src(f, ext) { var p = 'img/' + f + (ext || '.jpg'); return fresh[p] || esc(p); }
  function T(v) { return esc(typeof v === 'string' ? v : v && (v[lang] || v.tr)); }
  // every work has its own pencil colour; the grey line pictures in the lens take it too
  function pen(x) { return ' style="--pen:' + esc(x.pen || '#2340E0') + '"'; }
  function lens(f) { return '<i class="lens" style="background-image:linear-gradient(var(--pen),var(--pen)),url(' + src(f, '-line.webp') + ')"></i><i class="ring"></i>'; }
  function phone(f, cls, alt) {
    if (!f) return '<div class="phone ' + cls + '"><div class="screen empty"></div>' + frame() + '</div>';
    return '<div class="phone ' + cls + '" data-peek><div class="screen"><img src="' + src(f) + '" alt="' + alt + '">' + lens(f) + '</div>' + frame() + '</div>';
  }
  function win(f, cls, alt, tall) {
    var H = tall ? 899 : 756;
    return '<div class="win ' + cls + (tall ? ' tall' : '') + '"' + (f ? ' data-peek' : '') + '><div class="screen' + (f ? '' : ' empty') + '">' + (f ? '<img src="' + src(f) + '" alt="' + alt + '">' + lens(f) : '') + '</div><svg class="line" viewBox="0 0 1280 ' + H + '" aria-hidden="true">' +
      ink(D.rr(3, 3, 1274, H - 6, 24) + D.line(6, 76, 1274, 76), 7, 2.4, 40) + ink(D.circle(46, 41, 10) + D.circle(82, 41, 10) + D.circle(118, 41, 10), 5, .8, 6) + '</svg></div>';
  }

  function shown(list) { return list.filter(function (x) { return !x.hidden; }); }
  function link(x) { return 'project.html?p=' + encodeURIComponent(x.id); }
  function plain(v) { return typeof v === 'string' ? v : v[lang] || v.tr; }
  // Home has two sides: Work shows, Index tells. The switch at the bottom turns the page over.
  // Asleep for now (Buray, 2026-12-30): set INDEX to true and the switch, the Index side and its footer link are back.
  var INDEX = false;
  // Two short pen strokes in the middle of the photo's lower edge, running out of the print. Placed for this photo, so they stay away when the panel gets another one.
  var DRAWN = true, HIS = /^(img\/)?buray-print-(tr|en)(\.jpg)?$/;
  function homePage(u) {
    var n = 0;
    function sheet(x, web) {
      var go = to(x), name = plain(x.name);
      n += 1;
      var inner = '<span class="dev ' + (web ? 'mac' : 'iph') + (x.print ? '' : ' plate') + '"><span class="glass">' + (x.print || x.logo ? '<img src="' + (x.print ? src(x.print) : src(x.logo, '.webp')) + '" alt="">' : '') + '</span></span>' +
        window.Marker(web && x.id === 'arculo' ? 'box' : x.id, n * 13) + '<h3>' + esc(name) + '</h3><p>' + esc(what(x)) + '</p>';
      return '<article id="' + (web ? 'web-' : '') + esc(x.id) + '">' + (go ? '<a class="sheet"' + go + '>' + inner + '</a>' : '<div class="sheet">' + inner + '</div>') + '</article>';
    }
    function row(x, web) {
      var go = to(x), inner = '<b>' + esc(plain(x.name)) + '</b><span>' + esc(what(x)) + '</span>', at = ' data-of="' + (web ? 'web-' : '') + esc(x.id) + '"';
      return '<li>' + (go ? '<a' + go + at + '>' + inner + '</a>' : '<div' + at + '>' + inner + '</div>') + '</li>';
    }
    function list(title, rows) { return '<h2>' + title + '</h2><ul>' + rows.join('') + '</ul>'; }
    var shot = S.prints[lang] || S.prints.tr || S.prints.en, photo = shot ? '<div class="print"><img src="' + src(shot) + '" width="960" height="1200" alt="' + esc(plain(u.hero)) + '"></div>' : '', pen = DRAWN && HIS.test(shot || ''), apps = shown(S.projects), webs = shown(S.web);
    return '<div class="view" id="works"><section class="hello' + (pen ? ' drawn' : '') + '">' + (pen ? photo.replace('</div>', '<img class="strokes" src="' + src('buray-cizgi', '.svg') + '" width="160" height="220" alt=""></div>') : photo) + '<h1><span>' + T(u.hero) + ' </span>' + T(u.hero2) + '</h1></section>' +
      '<section class="paper" id="work"><h2>' + T(u.works) + '</h2><div class="prints four">' + apps.map(function (p) { return sheet(p, false); }).join('') + '</div></section>' +
      '<section class="paper" id="web"><h2>' + T(u.webs) + '</h2><div class="prints three">' + webs.map(function (w) { return sheet(w, true); }).join('') + '</div></section></div>' + (!INDEX ? '' :
      '<div class="view" id="told"><section class="told"><div class="side">' + photo + '<div class="shown" aria-hidden="true"></div></div><div class="lists"><h1><span>' + T(u.hero) + ' </span>' + T(u.hero2) + '</h1>' +
      list(T(u.works), apps.map(function (p) { return row(p, false); })) + list(T(u.webs), webs.map(function (w) { return row(w, true); })) +
      list(T(u.jobs), S.jobs.map(function (j) { return '<li><div><b>' + esc(plain(j.place)) + '</b><span>' + esc(plain(j.role)) + '<i>' + esc(plain(j.years)) + '</i></span></div></li>'; })) + '</div></section></div>');
  }
  function to(x) { var h = x.detail ? link(x) : x.host ? url(x.host) : ''; return h ? ' href="' + h + '"' + (x.detail ? '' : ' target="_blank" rel="noopener"') : ''; }
  function what(x) { var name = plain(x.name); return plain(x.kind).split(' · ').filter(function (k) { return k !== name; }).join(' · '); }
  function turn(stay) {
    var index = location.hash === '#index'; if (page !== 'home' || !INDEX) return;
    document.getElementById('works').hidden = index; document.getElementById('told').hidden = !index;
    document.querySelectorAll('.switch a').forEach(function (a, i) { if (!!i === index) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    if (!stay) scrollTo({ top: 0, behavior: 'instant' });
  }
  // phones: the links sit behind three marker strokes and open as a full sheet of paper
  // small signs in front of the links, 24 by 24, from the same pen
  var ICONS = { work: 'M7 2.5H16Q18 2.5 18 4.5V19.5Q18 21.5 16 21.5H7Q5 21.5 5 19.5V4.5Q5 2.5 7 2.5M10 18.3H13', me: 'M11.5 3.2Q15.6 3.2 15.6 7.5Q15.6 11.8 11.5 11.8Q7.4 11.8 7.4 7.5Q7.4 3.2 11.5 3.2M3.5 21Q4.2 14.8 11.5 14.8Q18.8 14.8 19.6 21', contact: 'M2.5 5H21.5V18.8H2.5V5L12 12.8L21.5 5', lang: 'M12 2.8Q21 2.8 21 12Q21 21.2 12 21.2Q3 21.2 3 12Q3 2.8 12 2.8M12 2.8Q7.3 7 7.3 12Q7.3 17 12 21.2Q16.7 17 16.7 12Q16.7 7 12 2.8M3.2 12H20.8' };
  // The small drawings in front of the menu links are resting. true brings them back.
  var MENU_ICONS = false;
  function icon(k) { return !MENU_ICONS ? '' : '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + ink(ICONS[k], 2, .35, 4) + '</svg>'; }
  // Wide screens: the language stands at the bottom left. Where the drawn field begins it stays above the horizon, so it never sinks into the grass.
  function rest() {
    var l = document.getElementById('lang'), f = document.querySelector('.field'); if (!l || !f) return;
    l.style.setProperty('--rise', Math.max(0, Math.round(innerHeight - f.getBoundingClientRect().bottom + f.offsetWidth * .2 - 30)) + 'px');
  }
  function word(v) { return '<span class="t" data-t="' + esc(plain(v)) + '">' + T(v) + '</span>'; } // under the pointer a menu word turns into Buray's hand
  function menuWire() {
    var b = document.querySelector('.burger'), nav = document.getElementById('menu'), root = document.documentElement;
    function set(on) {
      b.setAttribute('aria-expanded', on); root.classList.toggle('menu-open', on); document.getElementById('top').inert = on;
      b.setAttribute('aria-label', lang === 'tr' ? (on ? 'Menüyü kapat' : 'Menüyü aç') : on ? 'Close menu' : 'Open menu');
    }
    b.onclick = function () { set(b.getAttribute('aria-expanded') !== 'true'); };
    document.querySelectorAll('header a').forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
    // the menu that stands still on wide screens marks Contact while the last section fills the screen
    if (menuWire.end) menuWire.end.disconnect(); menuWire.end = new IntersectionObserver(function (es) { nav.classList.toggle('at-end', es[es.length - 1].isIntersecting); }, { rootMargin: '-45% 0px -45% 0px' }); menuWire.end.observe(document.getElementById('contact'));
    set(false); menuWire.close = function () { if (root.classList.contains('menu-open')) { set(false); return b; } };
    rest(); if (menuWire.on) return; menuWire.on = 1; addEventListener('scroll', rest, { passive: true }); addEventListener('resize', rest);
    addEventListener('keydown', function (e) { var was = e.key === 'Escape' && menuWire.close(); if (was) was.focus(); });
    addEventListener('pageshow', function () { menuWire.close(); });
    matchMedia('(min-width: 761px)').addEventListener('change', function () { menuWire.close(); });
  }
  function switchWire() {
    var bar = document.querySelector('.switch'), end = document.getElementById('contact');
    if (bar) new IntersectionObserver(function (es) { bar.classList.toggle('away', es[0].isIntersecting); }, { rootMargin: '0px 0px -60px 0px' }).observe(end);
    if (page !== 'home') return;
    if (bar) bar.querySelectorAll('a').forEach(function (a, i) { a.onclick = function (e) { e.preventDefault(); var h = i ? '#index' : ''; if (location.hash !== h) history.pushState(null, '', location.pathname + location.search + h); turn(); }; });
    turn(true); if (!wire.on) { wire.on = 1; addEventListener('popstate', function () { turn(); }); }
    // colour follows the pointer; on a touch screen it follows the middle of the screen
    if (!fine) { var mid = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.closest('.sheet').classList.toggle('lit', e.isIntersecting); }); }, { rootMargin: '-30% 0px -45% 0px' }); document.querySelectorAll('.prints .dev').forEach(function (m) { mid.observe(m); }); return; }
    if (!INDEX) return; var side = document.querySelector('.side'), box = side.querySelector('.shown');
    document.querySelectorAll('.lists [data-of]').forEach(function (r) {
      function on() { var d = document.getElementById(r.dataset.of).querySelector('.dev'); box.innerHTML = ''; box.appendChild(d.cloneNode(true)); side.classList.add('on'); }
      function off() { side.classList.remove('on'); }
      r.addEventListener('pointerenter', on); r.addEventListener('pointerleave', off); r.addEventListener('focus', on); r.addEventListener('blur', off);
    });
  }

  // ---------- about: one blue line runs down the page and draws every stop ----------
  // Every drawing lives in 320 x 300; the line enters at (160, 0) and leaves at (160, 300).
  var c = D.circle, l = D.line, rr = D.rr;
  var ART = {
    // the O of the Studio Arqon logo: four petals around a star
    arqon: { fill: '#F3E6BC', shape: c(160, 146, 84) + 'ZM160 62A84 84 0 0 0 244 146A84 84 0 0 0 160 230A84 84 0 0 0 76 146A84 84 0 0 0 160 62Z', d: 'M160 0V62' + c(160, 146, 84) + 'M160 62A84 84 0 0 0 244 146A84 84 0 0 0 160 230A84 84 0 0 0 76 146A84 84 0 0 0 160 62M160 230V300' },
    tower: { fill: '#F1D6CC', shape: rr(108, 40, 104, 212, 20), d: 'M160 0V40' + rr(108, 40, 104, 212, 20) + 'M160 252V300' + 'M136 226V150H184V226M130 150H190M134 140H186V150M134 140V150M138 140V126H182V140M140 126L160 86L180 126M160 86V72' + l(148, 226, 148, 206) + 'M148 206Q160 192 172 206V226' + l(118, 226, 202, 226) + 'M150 168H156M164 168H170M150 184H156M164 184H170' },
    tv: { fill: '#E6DFF2', shape: rr(54, 74, 212, 136, 16), d: 'M160 0V74M160 74L128 40M160 74L192 40' + rr(54, 74, 212, 136, 16) + 'M146 118L186 142L146 166Z' + 'M112 210L100 236M208 210L220 236M160 210V300' + l(74, 192, 246, 192) + c(104, 192, 6) },
    phone: { fill: '#F3E6BC', shape: rr(110, 54, 104, 196, 20), d: 'M160 0V54' + rr(110, 54, 104, 196, 20) + 'M160 250V300M124 92H200M124 92V136H200V92M124 152H176M124 166H190M124 182H160' + rr(124, 204, 76, 24, 9) + 'M134 126L150 108L164 120L178 104L192 124' },
    bottle: { fill: '#DAE4F8', shape: 'M142 78H178V104Q202 124 202 152V236Q202 250 188 250H132Q118 250 118 236V152Q118 124 142 104Z', d: 'M160 0V54M142 54H178V78H142ZM142 78V104Q118 124 118 152V236Q118 250 132 250H188Q202 250 202 236V152Q202 124 178 104V78M118 160H202M118 210H202M130 190Q145 174 160 188T190 184M160 250V300' },
    browser: { fill: '#DCE7D3', shape: rr(46, 64, 228, 166, 14), d: 'M160 0V64' + rr(46, 64, 228, 166, 14) + 'M46 92H274' + c(62, 78, 4) + c(78, 78, 4) + c(94, 78, 4) + rr(64, 108, 192, 58, 6) + 'M80 128H150M80 144H124M208 148L222 124L238 148ZM64 184H116V212H64ZM134 184H186V212H134ZM204 184H256V212H204ZM160 230V300' },
    computer: { fill: '#ECE7DB', shape: rr(82, 50, 156, 124, 14), d: 'M160 0V50' + rr(82, 50, 156, 124, 14) + rr(98, 66, 124, 84, 8) + 'M112 90L126 102L112 114M134 114H160M140 174V190H180V174' + rr(66, 190, 188, 34, 8) + 'M82 207H150M206 207H238' }
  };
  // Buray cut out of his photo, a wide marker down one side, and what flies around him: x, y (percent of the stage), size, turn.
  // Letters: the first word of the page. merhaba flies around him and the headline goes on with "Ben Buray." The word comes from the panel.
  // Loose on purpose: near and far, large and small, more on the left than on the right; but each side reads downwards, first the left (mer, he), then the right (haba, llo). The two l of hello stay a pair, apart they read as two strokes.
  var SPOTS = { 7: [[-6, 6, 2, -12], [13, 27, 1.35, 15], [2, 55, 1.75, -9], [67, -1, 1.95, -15], [80, 16, 1.25, 16], [95, 25, 2.05, 7], [98, 63, 1.45, -14]], 5: [[-5, 15, 2.15, -15], [6, 53, 1.75, 15], [72.5, 4, 1.85, -12], [77, 7, 2.2, -5], [98, 56, 1.6, 12]] };
  // another word of the panel: the first letters down the left side, the rest down the right
  function spots(n) {
    if (SPOTS[n]) return SPOTS[n];
    var k = Math.round(n * .43), out = [];
    for (var i = 0; i < n; i++) { var left = i < k, m = left ? k : n - k, j = left ? i : i - k, y = m > 1 ? j / (m - 1) : 0; out.push([left ? (j % 2 ? 12 : -5) : 67 + 31 * y, (left ? 6 : 0) + (left ? 50 : 62) * y, [1.95, 1.35, 1.7][i % 3], i % 2 ? 13 : -12]); }
    return out;
  }
  function around(u) {
    var word = plain(u.hello).toLocaleLowerCase(lang).replace(/[^\p{L}]/gu, '').split('').slice(0, 10), at = spots(word.length);
    return '<div class="stand">' + (S.portrait ? '<img src="' + src(S.portrait, '.webp') + '" width="1290" height="1466" alt="Buray Yüksel">' : '') + '<div class="fly" aria-hidden="true">' + word.map(function (l, i) {
      var p = at[i]; return '<span style="--x:' + p[0] + ';--y:' + p[1] + ';--s:' + p[2] + ';--r:' + p[3] + 'deg;--d:' + (-i * 1.7).toFixed(1) + 's;--t:' + (6 + i * 37 % 5) + 's">' + esc(l) + '</span>'; }).join('') + '</div></div>';
  }
  function aboutPage(u) {
    return '<section class="me"><div><h1>' + (plain(u.hello) ? '<i class="said">' + T(u.hello) + '.</i> ' : '') + T(u.hi) + ' <span>' + T(u.hi2) + '</span></h1>' + S.story.filter(function (p) { return T(p); }).map(function (p) { return '<p>' + T(p) + '</p>'; }).join('') + '</div>' +
        around(u) + '</section>' + '<svg class="ground" viewBox="0 0 1600 20" preserveAspectRatio="xMinYMid slice" aria-hidden="true">' + ink('M-120 10H1720', 6, 2.4, 60) + ink('M5 10H1720', 6, 2.4, 60) + '</svg>' +
      '<section class="path"><h2>' + T(u.jobs) + '</h2><ol>' + S.jobs.map(function (j, i) {
        var a = ART[j.art] || ART.browser, last = i === S.jobs.length - 1; // the line stops at the last drawing
        return '<li><p class="years">' + T(j.years) + '</p><svg class="stop" viewBox="0 0 320 300" aria-hidden="true"><path class="fill" fill-rule="evenodd" d="' + a.shape + '" fill="' + a.fill + '" transform="translate(9 9)"/>' + a.d.match(/M[^M]+/g).filter(function (d) { return !last || !/^M160 \d+V300$/.test(d); }).map(function (d) { return ink(d, 4, 1.3, 14).replace('/>', ' pathLength="1"/>'); }).join('') + '</svg>' +
          '<div class="what"><h3>' + T(j.place) + '</h3>' + (j.list ? '<dl>' + j.list.map(function (x) { return '<dt>' + T(x.name) + '</dt><dd>' + T(x.value) + '</dd>'; }).join('') + '</dl>' : '<p class="role">' + T(j.role) + '</p><p>' + T(j.text) + '</p>') + '</div></li>'; }).join('') + '</ol></section>';
  }

  // ---------- project detail ----------
  var page = document.body.dataset.page, id = new URLSearchParams(location.search).get('p'), item, one;
  function find() { item = page === 'project' && S.projects.concat(S.web).filter(function (x) { return x.id === id && x.detail && (framed || !x.hidden); })[0]; one = item && item.detail; }
  function pickers(x) { return '<div class="pick">' + x.items.map(function (w, i) { return '<button type="button" data-word="' + i + '" aria-pressed="' + (i === 0) + '">' + T(w.name) + '</button>'; }).join('') + '</div>'; }
  function box(cls) { return '<div class="stage ' + cls + '">'; }
  // a circle drawn by hand: starts a little outside and runs past its own beginning
  function ring(e) { var s = 'M'; for (var i = 0; i <= 40; i++) { var t = Math.PI * (1.15 + 2.14 * i / 40), k = 1.05 - .08 * i / 40; s += (i ? 'L' : '') + (e[0] + e[2] * k * Math.cos(t)).toFixed(1) + ' ' + (e[1] + e[3] * k * Math.sin(t)).toFixed(1); } return s; }
  var PART = {
    phones: function (x) { return box('n' + x.items.length) + x.items.map(function (f) { return phone(f, '', ''); }).join('') + '</div>'; },
    win: function (x) { return box('wide' + (x.mid ? ' mid' : '')) + win(x.item, '', '', x.tall) + '</div>'; },
    // whole pages side by side; r = height divided by width
    pages: function (x) { var W = x.items.length > 2 ? 430 : 620; return box('pages p' + x.items.length) + x.items.map(function (o) { var r = o.r || 1.6, H = Math.round(W * r); return '<div class="sheet"' + (o.img ? ' data-peek' : '') + ' style="aspect-ratio:1/' + r + '"><div class="screen' + (o.img ? '' : ' empty') + '">' + (o.img ? '<img src="' + src(o.img) + '" alt="">' + lens(o.img) : '') + '</div><svg class="line" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' + ink(D.rr(3, 3, W - 6, H - 6, 22), 6, 2, 38) + '</svg></div>'; }).join('') + '</div>'; },
    image: function (x) { return x.item ? '<img class="full" src="' + src(x.item) + '" alt="">' : box('blank') + '</div>'; },
    // a short silent loop in a drawn frame; w and h are the size of the film
    video: function (x) { var w = x.w || 1280, h = x.h || 800, k = w / 908; return box('film') + (x.item ? '<div class="clip" style="aspect-ratio:' + w + '/' + h + '"><video src="' + src(x.item, '.mp4') + '" poster="' + src(x.item) + '" muted loop playsinline preload="metadata" aria-label="' + T(x.name) + '"></video><svg class="line" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' + ink(D.rr(2, 2, w - 4, h - 4, 30 * k), 6 * k, 2 * k, 34 * k) + '</svg><button type="button" class="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg></button></div>' : '') + '</div>'; },
    cards: function (x) { return '<div class="cards">' + x.items.map(function (f) { return '<button type="button" class="card" data-toggle aria-pressed="false" aria-label="' + T(f.name) + '"><span><img src="' + src(f.draw, '.webp') + '" alt=""><img src="' + src(f.photo) + '" alt=""></span></button>'; }).join('') + '</div>'; },
    styles: function (x) { return '<ul class="styles">' + x.items.map(function (f) { return '<li><img src="' + src(f.img, '.webp') + '" alt=""><p>' + T(f.name) + '</p></li>'; }).join('') + '</ul>'; },
    box: function (x) { return box('oak') + '<button type="button" class="box" data-toggle aria-pressed="false" data-names="' + T(x.open) + '|' + T(x.close) + '" aria-label="' + T(x.open) + '"><img src="img/box-open.webp" alt="">' + ['21', '05', '27', 'couple'].map(function (f, i) { return '<img class="in b' + i + '" src="img/draw-' + f + '.webp" alt="">'; }).join('') + '<img class="lid" src="img/box-lid.webp" alt=""></button></div>'; },
    fold: function (x) { return box('') + '<div class="fold" data-peek><div class="screen"><img src="' + src(x.item) + '" alt="">' + lens(x.item) + '</div><svg class="line" viewBox="0 0 1000 1454" aria-hidden="true">' +
      ink('M22 -8H850Q1008 -8 1008 150V1304Q1008 1462 850 1462H22Q-8 1462 -8 1432V22Q-8 -8 22 -8', 13, 4, 46) + ink(l(-30, 14, -30, 1440) + l(400, -26, 520, -26) + l(560, -26, 680, -26) + l(1026, 330, 1026, 530), 9, 2.4, 34) + '</svg></div></div>'; },
    tags: function (x) { return '<div class="tagged"><div class="pic"><img src="img/foto-kirmizi.jpg" alt="' + T(x.alt) + '"><svg viewBox="0 0 1600 826" aria-hidden="true">' + x.items.map(function (t, i) { return '<g' + (i ? '' : ' class="on"') + '>' + t.at.map(function (e) { return ink(ring(e), 6, 3, Math.min(46, (e[2] + e[3]) / 5)).replace('/>', ' pathLength="1"/>'); }).join('') + '</g>'; }).join('') + '</svg></div>' +
      '<div class="chips">' + x.items.map(function (t, i) { return '<button type="button" data-tag aria-pressed="' + !i + '">' + T(t.name) + '</button>'; }).join('') + '</div></div>'; },
    find: function (x) { return '<div class="find"><div class="filters">' + x.groups.map(function (g, i) { return '<div role="group" aria-label="' + T(g.name) + '"><p>' + T(g.name) + '</p><div class="chips">' + g.options.map(function (o) { return '<button type="button" data-filter="' + i + '" value="' + o.value + '" aria-pressed="false">' + T(o.name) + '</button>'; }).join('') + '</div></div>'; }).join('') +
      '<p class="count" aria-live="polite">' + x.photos.length + ' ' + T(x.count) + '</p></div><div class="wall">' + x.photos.map(function (f) { return '<img src="' + src(f.img) + '" alt="" data-f="' + f.match + '" style="--a:' + f.ratio + '">'; }).join('') + '<p hidden>' + T(x.none) + '</p></div></div>'; },
    share: function (x) { return '<div class="share">' + pickers(x) + '<div class="forms">' + x.items.map(function (w, i) { return w.img ? '<img src="' + src(w.img) + '" alt=""' + (i ? '' : ' class="on"') + '>' : '<i></i>'; }).join('') + '</div></div>'; }
  };
  function projectPage(u) {
    var all = S.projects.concat(S.web).filter(function (x) { return x.detail && !x.hidden; }), next = all[(all.indexOf(item) + 1) % all.length], wide = S.web.indexOf(item) >= 0;
    return '<section class="case-top"><h1>' + T(item.name) + '. <span>' + T(one.line) + '</span></h1><dl class="facts">' + one.facts.map(function (f) { return '<div><dt>' + T(f.name) + '</dt><dd>' + T(f.value) + '</dd></div>'; }).join('') +
        (one.site ? '<div><dt>' + T(u.site) + '</dt><dd><a href="' + url(one.site) + '" target="_blank" rel="noopener">' + esc(one.site) + '</a></dd></div>' : '') +
        (one.ios || one.android ? '<div><dt>' + T(u.get) + '</dt><dd class="stores">' + [['App Store', one.ios], ['Google Play', one.android]].map(function (s) { return s[1] ? '<a href="' + url(s[1]) + '" target="_blank" rel="noopener">' + s[0] + '</a>' : ''; }).join('') + '</dd></div>' : '') + '</dl><div class="cover' + (wide ? ' wide' : '') + '">' + one.cover.map(function (f, i) { return wide ? win(f, '', T(item.name), one.tall) : phone(f, 'c' + i, i === 1 ? T(item.name) : ''); }).join('') + '</div></section>' +
      one.parts.map(function (x, i) { return PART[x.type] ? '<section class="part ' + x.type + '-part" id="part-' + i + '" aria-label="' + T(x.name) + '">' + PART[x.type](x) + '</section>' : ''; }).join('') +
      (next && next !== item ? '<section class="next"><a href="' + link(next) + '"' + pen(next) + '><span><small>' + T(u.next) + '</small>' + T(next.name) + '</span>' + (S.web.indexOf(next) >= 0 ? win(next.detail.cover[0], '', '') : phone(next.detail.cover[1], '', '')) + '</a></section>' : '<section class="next"></section>');
  }

  function render() {
    var u = S.ui; find(); document.documentElement.lang = lang;
    var by = ' — Buray Yüksel'; document.title = one ? (typeof item.name === 'string' ? item.name : item.name[lang]) + by : page === 'about' ? u.me[lang] + by : u.title[lang];
    var home = page === 'home', base = home ? '' : 'index.html';
    var under = '<svg class="under" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">' + ink('M3 6H197', 4.5, 1.6, 30) + '</svg>'; // marks the open page, in the phone menu only
    app.innerHTML = '<header><a class="name" href="' + (base || '#top') + '">Buray Yüksel</a>' +
        '<button type="button" class="burger" aria-expanded="false" aria-controls="menu"><svg viewBox="0 0 34 28" aria-hidden="true">' + ink('M4 5H30', 3.4, .8, 9) + ink('M4 14H25', 3.4, .8, 9) + ink('M4 23H29', 3.4, .8, 9) + '</svg></button>' +
        '<nav id="menu"' + (MENU_ICONS ? '' : ' class="bare"') + '><a class="only-menu" href="' + base + '#work"' + (home ? ' aria-current="page"' : '') + '>' + icon('work') + word(u.work) + under + '</a><a href="about.html"' + (page === 'about' ? ' aria-current="page"' : '') + '>' + icon('me') + word(u.me) + under + '</a><a class="nav-contact" href="#contact">' + icon('contact') + word(u.contact) + under + '</a>' +
        '<button type="button" id="lang" aria-label="' + (lang === 'tr' ? 'English' : 'Türkçe') + '">' + icon('lang') + '<span>' + word(lang === 'tr' ? 'EN' : 'TR') + '</span><span class="only-menu">' + word(lang === 'tr' ? 'English' : 'Türkçe') + '</span></button></nav></header>' +
      '<main id="top"' + (one ? pen(item) : '') + '>' + (home ? homePage(u) : one ? projectPage(u) : page === 'about' ? aboutPage(u) : '') +
      '<section class="end" id="contact"><div class="last"><h2>' + T(u.cta) + '</h2><a class="mail" href="mailto:' + esc(S.email) + '">' + esc(S.email) + '</a><svg class="rule" viewBox="0 0 240 8" aria-hidden="true">' + ink('M3 4H237', 1.3, .9, 26) + '</svg><nav>' + S.links.map(function (l, i) { return '<a href="' + url(l.url) + '" target="_blank" rel="noopener">' + swatch(l.name, i % 3) + esc(l.name) + '</a>'; }).join('') + '</nav></div><canvas class="field" aria-hidden="true"></canvas></section></main>' + (!INDEX ? '' : '<div class="switch"><a href="' + (base || 'index.html') + '">' + T(u.work) + '</a><a href="' + base + '#index">Index</a></div>');
    document.getElementById('lang').onclick = function () { lang = lang === 'tr' ? 'en' : 'tr'; if (framed) parent.postMessage({ type: 'lang', lang: lang }, '*'); else try { localStorage.setItem('lang', lang); } catch (e) {} render(); };
    wire();
  }

  function wire() {
    document.querySelectorAll('[data-toggle]').forEach(function (b) { b.onclick = function () { var on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); if (b.dataset.names) b.setAttribute('aria-label', b.dataset.names.split('|')[+on]); }; });
    document.querySelectorAll('[data-word]').forEach(function (b) { b.onclick = function () {
      var box = b.closest('.share'); box.querySelectorAll('[data-word]').forEach(function (o) { o.setAttribute('aria-pressed', o === b); }); box.querySelectorAll('.forms > *').forEach(function (m, i) { m.classList.toggle('on', i === +b.dataset.word); }); }; });
    document.querySelectorAll('[data-tag]').forEach(function (b, i, all) { b.onclick = function () {
      all.forEach(function (o) { o.setAttribute('aria-pressed', o === b); }); document.querySelectorAll('.pic g').forEach(function (g, n) { g.classList.toggle('on', n === i); }); }; });
    document.querySelectorAll('[data-filter]').forEach(function (b, i, all) { b.onclick = function () {
      var on = b.getAttribute('aria-pressed') !== 'true', x = one.parts[b.closest('.part').id.slice(5)], n = 0;
      all.forEach(function (o) { if (o.dataset.filter === b.dataset.filter) o.setAttribute('aria-pressed', o === b && on); });
      var want = Array.prototype.filter.call(all, function (o) { return o.getAttribute('aria-pressed') === 'true'; });
      document.querySelectorAll('.wall img').forEach(function (m) { var f = m.dataset.f.split(' '); m.hidden = !want.every(function (o) { return f[o.dataset.filter] === o.value; }); if (!m.hidden) n += 1; });
      document.querySelector('.wall p').hidden = n > 0; document.querySelector('.count').textContent = n + ' ' + (lang === 'en' && n === 1 ? 'photo' : x.count[lang]); }; });
    // films run only while they are on screen, and stay still once stopped or when the visitor prefers less motion
    if (films) films.disconnect(); films = new IntersectionObserver(function (es) { es.forEach(function (e) { var v = e.target; if (e.isIntersecting && !v.stopped) v.play().catch(function () {}); else v.pause(); }); }, { threshold: .35 });
    document.querySelectorAll('.clip').forEach(function (c) {
      var v = c.querySelector('video'), b = c.querySelector('.play'); v.muted = true; v.stopped = still;
      function show() { var on = !v.stopped; b.setAttribute('aria-label', lang === 'en' ? (on ? 'Pause video' : 'Play video') : on ? 'Videoyu durdur' : 'Videoyu oynat'); b.querySelector('path').setAttribute('d', on ? 'M9 6V18M15 6V18' : 'M9 6L18 12L9 18Z'); }
      b.onclick = function () { v.stopped = !v.stopped; if (v.stopped) v.pause(); else v.play().catch(function () {}); show(); }; show(); films.observe(v);
    });
    function alive(el) {
      var n = 0, timer;
      return { on: function () { if (!timer && !still) timer = setInterval(function () { n = (n + 1) % 3; el.querySelectorAll('[data-k]').forEach(function (p) { p.setAttribute('d', p.getAttribute('data-k').split('|')[n]); }); }, 260); }, off: function () { clearInterval(timer); timer = 0; } };
    }
    menuWire(); switchWire(); window.Field(document.querySelector('.field'));
    if (fine) document.querySelectorAll('[data-draw]').forEach(function (el) { var a = alive(el); el.addEventListener('pointerenter', a.on); el.addEventListener('pointerleave', a.off); });
    document.querySelectorAll('[data-peek]').forEach(function (el) {
      var scr = el.querySelector('.screen'), a = alive(el);
      function at(e) { scr.style.setProperty('--x', e.offsetX + 'px'); scr.style.setProperty('--y', e.offsetY + 'px'); }
      if (fine) {
        scr.addEventListener('pointermove', function (e) { at(e); el.classList.add('peek'); a.on(); });
        scr.addEventListener('pointerleave', function () { el.classList.remove('peek'); a.off(); });
      } else if (!el.closest('a')) scr.addEventListener('click', function (e) { at(e); el.classList.toggle('peek'); });
    });
    var stops = document.querySelectorAll('.path li');
    if (still || framed || !('IntersectionObserver' in window)) stops.forEach(function (x) { x.classList.add('in'); });
    else { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -22% 0px' }); stops.forEach(function (x) { io.observe(x); }); }
  }
  find();
  if (page === 'project' && !one && !framed) { location.replace('index.html'); return; }
  render();
  if (framed) {
    document.documentElement.style.scrollBehavior = 'auto';
    addEventListener('message', function (e) {
      var m = e.data; if (e.source !== parent || !m || m.type !== 'content') return;
      var y = scrollY; S = m.site; lang = m.lang;
      Object.keys(m.images).forEach(function (k) { fresh[k] = URL.createObjectURL(m.images[k]); });
      render(); var t = m.at && document.querySelector(m.at);
      if (t) t.scrollIntoView({ block: t.offsetHeight > innerHeight * .8 ? 'start' : 'center' }); else scrollTo(0, y);
    });
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a'); if (!a) return;
      if (a.target === '_blank' || a.protocol === 'mailto:') e.preventDefault();
    }, true);
    parent.postMessage({ type: 'ready', page: page, id: id }, '*');
  }
  if (location.hash && location.hash !== '#index') { var target = document.getElementById(location.hash.slice(1)); if (target) target.scrollIntoView(); }
})();
