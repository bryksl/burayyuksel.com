/* Content panel: edits window.SITE, previews it in the frame and publishes content.js + img/ to the site's GitHub repository. */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, copy = function (o) { return JSON.parse(JSON.stringify(o)); };
  var base = JSON.stringify(window.SITE), site = copy(window.SITE), images = {}, urls = {}, view = ['home'], lang = 'tr', at = '', shownPage = 'index.html', undo = null, stale = null, overwrite = false;
  var PENS = [['#E3A008', 'Sarı'], ['#2340E0', 'Mavi'], ['#E8542F', 'Kiremit'], ['#2F9A57', 'Yeşil'], ['#7C4DD4', 'Mor'], ['#0F938C', 'Turkuaz']];
  var PARTS = { phones: 'Telefon ekranları', win: 'Masaüstü ekranı', pages: 'Yan yana sayfalar', image: 'Geniş görsel', video: 'Kısa video', cards: 'Dönen kartlar', styles: 'Stil sırası', box: 'Açılan kutu', fold: 'Katlanan telefon', tags: 'Etiketli fotoğraf', find: 'Fotoğraf arama', share: 'Paylaşım formu' };
  var STOPS = [['arqon', 'Studio Arqon logosu'], ['tower', 'Telefonda kule'], ['tv', 'Televizyon'], ['phone', 'Uygulama ekranı'], ['bottle', 'Şişe'], ['browser', 'Web sayfası'], ['computer', 'Eski bilgisayar']];
  // w x h = exact crop from the top; max = longest side; line = also draw it in pencil
  var KIND = { phone: { w: 780, h: 1696, line: 720 }, win: { w: 1600, h: 850, line: 1280 }, tall: { w: 1600, h: 1030, line: 1280 }, page: { wide: 900, line: 640, ar: '1/2' }, fold: { w: 1000, h: 1454, line: 1000 }, form: { w: 1000, h: 1644 }, portrait: { w: 960, h: 1200 }, screen: { w: 780, h: 1696 }, desk: { w: 1600, h: 960 }, figure: { max: 1466, cut: true, ar: '1290/1466' }, full: { max: 2000 }, photo: { max: 1200 }, cut: { max: 900, cut: true }, face: { max: 900, cut: true, ar: '1/1' }, logo: { max: 900, cut: true, ar: '2/1' }, icon: { max: 128, cut: true, ar: '1/1' } };
  var ICON = { up: 'M8 13V3M4 7l4-4 4 4', down: 'M8 3v10M4 9l4 4 4-4', del: 'M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5', gone: '' };

  // ---------- small DOM helpers ----------
  function el(tag, props, kids) {
    var n = document.createElement(tag); props = props || {};
    Object.keys(props).forEach(function (k) { if (k === 'text') n.textContent = props[k]; else if (k in n && k !== 'list') n[k] = props[k]; else n.setAttribute(k, props[k]); });
    (kids || []).forEach(function (c) { if (c) n.append(c); }); return n;
  }
  function icon(name, label, fn, off) { var b = el('button', { type: 'button', className: 'icon', title: label, 'aria-label': label, disabled: !!off, onclick: fn }); b.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="' + ICON[name] + '"/></svg>'; return b; }
  function group(title, hint, kids, to, page) { var g = el('section', { className: 'group' }, [title && el('h2', { text: title }), hint && el('p', { className: 'hint', text: hint })].concat(kids)); if (to) g.dataset.at = to; if (page) g.dataset.page = page; return g; }
  function grow(t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; }
  function slug(s) { return s.toLocaleLowerCase('tr').replace(/[çğıöşü]/g, function (c) { return { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u' }[c]; }).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function tr(v) { return typeof v === 'string' ? v : v && v.tr || ''; }

  // ---------- fields ----------
  function box(o, k, area, label) {
    var n = area ? el('textarea', { rows: 1, value: o[k] || '' }) : el('input', { type: 'text', value: o[k] || '' });
    n.setAttribute('aria-label', label); n.oninput = function () { o[k] = n.value.replace(/\n+/g, ' '); if (area) grow(n); changed(); }; return n;
  }
  function text(o, k, label, hint) { return el('div', { className: 'field' }, [el('span', { className: 'label', text: label }), box(o, k, false, label), hint && el('p', { className: 'hint', text: hint })]); }
  function two(o, k, label, area) {
    if (!o[k] || typeof o[k] === 'string') o[k] = { tr: o[k] || '', en: o[k] || '' };
    return el('div', { className: 'field' }, [el('span', { className: 'label', text: label })].concat(['tr', 'en'].map(function (l) {
      var w = el('div', { className: 'lang' }, [el('i', { text: l.toUpperCase() }), box(o[k], l, area, label + ', ' + (l === 'tr' ? 'Türkçe' : 'İngilizce'))]); w.dataset.lang = l; return w; })));
  }
  function check(o, k, label, flip) { var c = el('input', { type: 'checkbox', checked: flip ? !o[k] : !!o[k] }); c.onchange = function () { if (flip ? !c.checked : c.checked) o[k] = true; else delete o[k]; changed(); }; return el('label', { className: 'check' }, [c, el('span', { text: label })]); }
  function pen(o) {
    var w = el('div', { className: 'tints', role: 'group', 'aria-label': 'Kalem rengi' });
    PENS.forEach(function (t) { var b = el('button', { type: 'button', title: t[1], 'aria-label': t[1], 'aria-pressed': String(o.pen === t[0]) }); b.style.background = t[0]; b.onclick = function () { o.pen = t[0]; w.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); changed(); }; w.append(b); });
    return el('div', { className: 'field' }, [el('span', { className: 'label', text: 'Kalem rengi' }), w]);
  }
  function thumb(path) { return urls[path] || path; }
  function pic(o, k, kind, label, name, remove) {
    var K = KIND[kind], wide = kind === 'win' || kind === 'desk' || kind === 'tall' || kind === 'full', ext = K.cut ? '.webp' : '.jpg', w = el('div', { className: 'pic' }); w.style.width = wide ? '100%' : '118px';
    var inp = el('input', { type: 'file', accept: 'image/*', hidden: true }), drop = el('button', { type: 'button', className: 'drop' + (K.cut ? ' cut' : ''), 'aria-label': label + ': görsel seç' });
    drop.style.aspectRatio = K.ar || K.w ? K.ar || K.w + '/' + K.h : wide ? '16/9' : '3/4';
    drop.append(o[k] ? el('img', { src: thumb('img/' + o[k] + ext), alt: '' }) : el('span', { text: 'Görsel seç' }));
    drop.onclick = function () { inp.click(); }; inp.onchange = function () { take(inp.files[0]); };
    drop.ondragover = function (e) { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = function () { drop.classList.remove('over'); }; drop.ondrop = function (e) { e.preventDefault(); drop.classList.remove('over'); take(e.dataTransfer.files[0]); };
    function take(file) {
      if (!file) return; w.classList.add('busy');
      prepare(file, kind, slug(name) || 'gorsel').then(function (n) { o[k] = n; if (kind === 'page') o.r = ratio[n]; changed(); draw(); }, function () { w.classList.remove('busy'); toast('Bu dosya açılamadı. PNG, JPG ya da WebP deneyin.'); });
    }
    w.append(drop, inp, el('span', { className: 'label', text: label }), el('div', { className: 'acts' }, [o[k] && el('button', { type: 'button', text: 'Değiştir', onclick: function () { inp.click(); } }), remove ? el('button', { type: 'button', text: 'Kaldır', onclick: remove }) : o[k] && el('button', { type: 'button', text: 'Kaldır', onclick: function () { keep('Görsel kaldırıldı.'); o[k] = ''; changed(); draw(); } })]));
    return w;
  }
  // A short film: kept as it is, with its first frame as the still picture.
  function film(o, name) {
    var w = el('div', { className: 'pic' }), inp = el('input', { type: 'file', accept: 'video/mp4', hidden: true }), drop = el('button', { type: 'button', className: 'drop', 'aria-label': 'Video seç' }); w.style.width = '100%';
    drop.style.aspectRatio = o.item ? o.w + '/' + o.h : '16/9'; drop.append(o.item ? el('img', { src: thumb('img/' + o.item + '.jpg'), alt: '' }) : el('span', { text: 'Video seç' })); drop.onclick = function () { inp.click(); };
    inp.onchange = async function () {
      var f = inp.files[0], v = document.createElement('video'), no = function (m) { w.classList.remove('busy'); toast(m); }; if (!f) return; if (f.size > 8e6) return no('Video 8 MB’tan büyük. Sayfa yavaşlamasın diye daha küçük bir MP4 seçin.'); w.classList.add('busy');
      try {
        v.muted = true; v.src = URL.createObjectURL(f); await new Promise(function (ok, bad) { v.onloadeddata = ok; v.onerror = bad; });
        await new Promise(function (ok) { v.onseeked = ok; v.currentTime = Math.min(.1, v.duration / 2 || 0); }); // without this the still picture can come out black
        var c = document.createElement('canvas'), n = slug(name) + '-video-' + Date.now().toString(36), out = {}; c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
        out['img/' + n + '.jpg'] = await new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', .86); }); out['img/' + n + '.mp4'] = f; Object.keys(out).forEach(addImage(out)); o.item = n; o.w = c.width; o.h = c.height; changed(); draw();
      } catch (e) { no('Bu video açılamadı. MP4 (H.264) deneyin.'); }
    };
    w.append(drop, inp, el('span', { className: 'label', text: 'Video' }), el('p', { className: 'hint', text: 'Sessiz ve kısa bir MP4. Ziyaretçi görünce kendiliğinden döner.' }), el('div', { className: 'acts' }, [o.item && el('button', { type: 'button', text: 'Değiştir', onclick: function () { inp.click(); } })])); return w;
  }
  function pics(kids) { return el('div', { className: 'pics' }, kids); }
  var ratio = {};
  async function prepare(file, kind, name) {
    var K = KIND[kind], img = new Image(), u = URL.createObjectURL(file); img.src = u; await img.decode();
    var iw = img.naturalWidth, ih = img.naturalHeight, c = document.createElement('canvas'), s;
    if (K.w) { c.width = K.w; c.height = K.h; s = Math.max(K.w / iw, K.h / ih); } else { s = Math.min(1, K.wide ? K.wide / iw : K.max / Math.max(iw, ih)); c.width = Math.round(iw * s); c.height = Math.round(ih * s); }
    var g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; if (!K.cut) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
    g.drawImage(img, (c.width - iw * s) / 2, kind === 'portrait' ? (c.height - ih * s) / 2 : 0, iw * s, ih * s); URL.revokeObjectURL(u);
    var blob = function (cv, type, q) { return new Promise(function (ok, no) { cv.toBlob(function (b) { if (b) ok(b); else no(); }, type, q); }); };
    var n = name + '-' + Date.now().toString(36), out = {}; out['img/' + n + (K.cut ? '.webp' : '.jpg')] = await blob(c, K.cut ? 'image/webp' : 'image/jpeg', .86);
    if (K.line) {
      var small = document.createElement('canvas'); small.width = small.height = 16; var sg = small.getContext('2d'); sg.drawImage(c, 0, 0, 16, 16); var d = sg.getImageData(0, 0, 16, 16).data, sum = 0; for (var i = 0; i < d.length; i += 4) sum += .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2];
      var ready = new Image(); ready.src = c.toDataURL('image/png'); var line = await pencil(ready, K.line, sum / 256 / 255 < .4), o = document.createElement('canvas'); o.width = line.width; o.height = line.height; var og = o.getContext('2d'); og.fillStyle = '#FDFDFB'; og.fillRect(0, 0, o.width, o.height); og.drawImage(line, 0, 0);
      out['img/' + n + '-line.webp'] = await blob(o, 'image/webp', .72);
    }
    ratio[n] = +(c.height / c.width).toFixed(4); Object.keys(out).forEach(addImage(out)); return n;
  }
  function addImage(from) { return function (p) { images[p] = from[p]; urls[p] = URL.createObjectURL(from[p]); }; }

  // opened rows survive a redraw
  var openRows = new WeakSet();
  function rows(arr, o) {
    var w = el('div', { className: 'rows' });
    arr.forEach(function (x, i) {
      var t = o.title(x, i), up = function (d) { return function () { arr.splice(i, 1); arr.splice(i + d, 0, x); changed(); draw(); }; };
      var head = el('button', { type: 'button', className: 'open' + (x.hidden ? ' off' : '') }, [t[2], el('span', {}, [el('b', { text: t[0] || 'Adsız' }), t[1] && el('small', { text: t[1] })])]), r = el('div', { className: 'row' }, [el('div', { className: 'top' }, [head, icon('up', 'Yukarı taşı', up(-1), !i), icon('down', 'Aşağı taşı', up(1), i === arr.length - 1), o.fixed ? null : icon('del', 'Sil', function () { keep((t[0] || 'Satır') + ' silindi.'); arr.splice(i, 1); changed(); draw(); })])]);
      if (o.at) r.dataset.at = o.at(x, i); if (o.page) r.dataset.page = o.page;
      if (o.go) head.onclick = function () { go(o.go.concat(i)); };
      else { var fill = function () { var b = el('div', { className: 'body' }, o.body(x, i)); r.append(b); b.querySelectorAll('textarea').forEach(grow); }; head.setAttribute('aria-expanded', String(openRows.has(x)));
        head.onclick = function () { var was = openRows.has(x); if (was) { openRows.delete(x); r.lastChild.remove(); } else { openRows.add(x); fill(); look(r); } head.setAttribute('aria-expanded', String(!was)); };
        if (openRows.has(x)) fill(); }
      w.append(r);
    });
    var adds = el('div', { className: 'adds' }, (o.adds || []).map(function (a) { return el('button', { type: 'button', className: 'quiet', text: a[0], onclick: function () { var x = a[1](); arr.push(x); changed(); if (o.go) go(o.go.concat(arr.length - 1)); else { openRows.add(x); draw(); } } }); }));
    return el('div', {}, [w, adds]);
  }
  var blank = function () { return { tr: '', en: '' }; };

  // ---------- screens ----------
  var NAV = [['home', 'Karşılama'], ['projects', 'Uygulamalar'], ['web', 'Web siteleri'], ['about', 'Hakkımda'], ['contact', 'İletişim ve menü']];
  var SCREEN = {
    home: function () { var u = site.ui; return [group('', '', [two(u, 'hero2', 'Fotoğrafın altındaki cümle', true), pics([pic(site.prints, 'tr', 'portrait', 'Fotoğraf, Türkçe', 'giris-tr'), pic(site.prints, 'en', 'portrait', 'Fotoğraf, İngilizce', 'giris-en')]), el('p', { className: 'hint', text: 'El yazısı fotoğrafın kendisinde. Yazıyı değiştirmek için yeni bir fotoğraf yüklemeniz gerekir.' }), two(u, 'hero', 'Fotoğrafta yazan cümle', true), el('p', { className: 'hint', text: 'Sayfada ayrıca yazmaz. Google’a ve ekran okuyucu kullanan ziyaretçilere bu cümle okunur.' })], '#top')]; },
    projects: function () { return [rows(site.projects, { go: ['projects'], at: function (p) { return '#' + CSS.escape(p.id); }, title: function (p) { return [tr(p.name), p.hidden ? 'Gizli' : tr(p.kind), chip(p, p.face, p.print)]; }, adds: [['Yeni iş ekle', function () { return { id: fresh(), name: blank(), kind: blank(), pen: PENS[site.projects.length % 6][0], print: '', logo: '' }; }]] })]; },
    web: function () { return [rows(site.web, { go: ['web'], at: function (p) { return '#web-' + CSS.escape(p.id); }, title: function (p) { return [tr(p.name), p.hidden ? 'Gizli' : tr(p.kind), chip(p, p.icon, p.print)]; }, adds: [['Yeni web sitesi ekle', function () { return { id: fresh(), name: blank(), kind: blank(), pen: PENS[site.web.length % 6][0], host: '', print: '' }; }]] })]; },
    about: function () {
      var u = site.ui; return [
        group('Giriş', '', [two(u, 'hello', 'Çevrenizde uçuşan kelime'), el('p', { className: 'hint', text: 'En çok 10 harf görünür. Telefonda harfler yerine başlığın başında yazar.' }), two(u, 'hi', 'Başlık, ilk satır', true), two(u, 'hi2', 'Başlığın devamı', true)].concat(site.story.map(function (s, i) { return two(site.story, i, (i + 1) + '. paragraf', true); }), [el('p', { className: 'hint', text: 'Paragrafları boş bırakırsanız sayfada yalnızca başlık görünür.' }), pics([pic(site, 'portrait', 'figure', 'Fotoğraf', 'portre')]), el('p', { className: 'hint', text: 'Zemini silinmiş, saydam bir PNG yükleyin. Kenardaki mavi kalem çizgisi fotoğrafın kendisinde, yeni fotoğrafa kendiliğinden eklenmez.' })]), '.me'),
        group('Kariyer çizgisi', '', [two(u, 'jobs', 'Bölüm başlığı'), rows(site.jobs, { at: function (j, i) { return '.path li:nth-child(' + (i + 1) + ')'; }, title: function (j) { return [tr(j.place), tr(j.years)]; }, adds: [['Yeni durak ekle', function () { return { art: 'browser', years: blank(), place: blank(), role: blank(), text: blank() }; }]],
          body: function (j) { var s = el('select', { 'aria-label': 'Çizim' }, STOPS.map(function (a) { return el('option', { value: a[0], text: a[1], selected: a[0] === j.art }); })); s.onchange = function () { j.art = s.value; changed(); };
            return [two(j, 'place', 'Yer'), two(j, 'years', 'Yıllar')].concat(j.list ? [pairs(j.list, 'Okul', 'Bölüm', 'Yeni okul ekle')] : [two(j, 'role', 'Rol'), two(j, 'text', 'Açıklama', true)], [el('div', { className: 'field' }, [el('span', { className: 'label', text: 'Çizim' }), s])]); } })], '.path')]; },
    contact: function () { var u = site.ui; return [
      group('İletişim', '', [two(u, 'cta', 'Çağrı'), text(site, 'email', 'E-posta'), rows(site.links, { title: function (l) { return [l.name, l.url.replace(/^https?:\/\/(www\.)?/, '')]; }, body: function (l) { return [text(l, 'name', 'Ad'), text(l, 'url', 'Bağlantı')]; }, adds: [['Bağlantı ekle', function () { return { name: '', url: '' }; }]] })], '#contact'),
      group('Menü', '', [two(u, 'work', 'İşler'), two(u, 'me', 'Hakkımda'), two(u, 'contact', 'İletişim')], '#top'),
      group('Küçük yazılar', '', [two(u, 'next', 'Proje sayfasının sonunda'), two(u, 'site', 'Proje künyesinde site bağlantısının etiketi'), two(u, 'get', 'Proje künyesinde mağaza bağlantılarının etiketi'), two(u, 'title', 'Ana sayfanın tarayıcı sekmesindeki adı')])]; }
  };
  function chip(p, f, shot) { var c = el('span', { className: 'chip' }, [(f || shot) && el('img', { src: thumb('img/' + (f ? f + '.webp' : shot + '.jpg')), alt: '' })]); c.style.borderColor = p.pen; return c; }
  function fresh() { return 'yeni-' + Date.now().toString(36); }
  function pairs(arr, a, b, add) { return rows(arr, { title: function (f) { return [tr(f.name), tr(f.value)]; }, body: function (f) { return [two(f, 'name', a), two(f, 'value', b)]; }, adds: [[add, function () { return { name: blank(), value: blank() }; }]] }); }

  function item(kind, i) {
    var p = site[kind][i], web = kind === 'web', all = site.projects.concat(site.web), nm = two(p, 'name', 'Ad'), page = 'project.html?p=' + p.id, d = p.detail;
    nm.querySelector('input').onchange = function () { var s = slug(tr(p.name)); if (/^yeni-/.test(p.id) && s) { p.id = all.some(function (x) { return x !== p && x.id === s; }) ? s + '-2' : s; changed(); draw(); } };
    var card = [check(p, 'hidden', 'Sitede göster', true), el('p', { className: 'hint', text: 'Kapatırsanız iş sitede görünmez, ama bilgileri sitenin herkese açık dosyalarında kalır. Gizli kalması gereken bir işi eklemeyin.' }), nm, two(p, 'kind', 'Kısa açıklama'), pen(p)];
    card.push(pics(web ? [pic(p, 'print', 'desk', 'Bilgisayardaki ekran', p.id + '-kart')] : [pic(p, 'print', 'screen', 'Telefondaki ekran', p.id + '-kart'), pic(p, 'logo', 'logo', 'Logo', p.id + '-logo')]));
    if (web && !d) card.push(text(p, 'host', 'Site adresi', 'Karta tıklayınca bu adres açılıyor. Boş kalırsa kart tıklanmıyor.'));
    var out = [group('Kart', web ? 'Ana sayfadaki küçük bilgisayarda bu ekran görünür.' : 'Ana sayfadaki küçük telefonda bu ekran görünür. Ekran yoksa onun yerine logo durur.', card, '#' + (web ? 'web-' : '') + CSS.escape(p.id), 'index.html')];
    if (!d) return out.concat(group('Detay sayfası', 'Bu işin henüz detay sayfası yok.', [el('button', { type: 'button', className: 'quiet', text: 'Detay sayfası oluştur', onclick: function () {
      p.detail = { line: blank(), cover: web ? [p.img || ''] : p.shots ? [p.shots[1], p.shots[0], ''] : ['', '', ''], facts: [{ name: { tr: 'Rol', en: 'Role' }, value: { tr: 'Ürün tasarımı', en: 'Product design' } }, { name: { tr: 'Yıl', en: 'Year' }, value: blank() }], site: '', parts: [] }; changed(); draw(); setPage('project.html?p=' + p.id); } })]));
    out.push(group('Detay sayfası', 'Ekran görüntüsü yükleyince çizimi de işin kalem renginde kendiliğinden hazırlanır.', [two(d, 'line', 'Tek cümlelik tanım', true), pics(d.cover.map(function (c, n) { return pic(d.cover, n, web ? d.tall ? 'tall' : 'win' : 'phone', web ? 'Kapak' : ['Sol', 'Orta', 'Sağ'][n] + ' telefon', p.id); })), web && tall(d), text(d, 'site', 'Web adresi'), text(d, 'ios', 'App Store bağlantısı'), text(d, 'android', 'Google Play bağlantısı', 'Boş bıraktığınız bağlantı sayfada görünmez.'), el('div', { className: 'field' }, [el('span', { className: 'label', text: 'Künye' }), pairs(d.facts, 'Başlık', 'Bilgi', 'Künyeye satır ekle')])], '.case-top', page));
    var add = function (type, more) { return function () { return Object.assign({ type: type, name: blank() }, more()); }; };
    out.push(group('Görseller', 'Sayfada başlıkla künyenin altında sırayla görünürler.', [rows(d.parts, { page: page, at: function (x, n) { return '#part-' + n; }, title: function (x) { return [tr(x.name), PARTS[x.type]]; }, body: function (x) { return part(x, p); }, adds: [['Telefon ekranları ekle', add('phones', function () { return { items: ['', ''] }; })], ['Masaüstü ekranı ekle', add('win', function () { return { item: '' }; })], ['Yan yana sayfa ekle', add('pages', function () { return { items: [{ img: '' }, { img: '' }] }; })], ['Geniş görsel ekle', add('image', function () { return { item: '' }; })], ['Kısa video ekle', add('video', function () { return { item: '', w: 1280, h: 800 }; })]] })], '', page));
    out.push(group('', '', [el('button', { type: 'button', className: 'quiet red', text: 'Detay sayfasını sil', onclick: function () { keep('Detay sayfası silindi.'); delete p.detail; changed(); draw(); setPage('index.html'); } })]));
    return out;
  }
  function tall(o) { var c = check(o, 'tall', 'Pencere daha uzun olsun'); c.addEventListener('change', draw); return c; }
  function part(x, p) {
    var f = [two(x, 'name', 'Adı'), el('p', { className: 'hint', text: 'Sayfada yazmaz. Bu listede görünür ve ekran okuyucu kullanan ziyaretçilere okunur.' })], names = function (arr, label) { return arr.map(function (t, i) { return two(t, 'name', label + ' ' + (i + 1)); }); };
    if (x.type === 'phones') { f.push(pics(x.items.map(function (n, i) { return pic(x.items, i, 'phone', (i + 1) + '. telefon', p.id, x.items.length > 1 && function () { keep('Telefon kaldırıldı.'); x.items.splice(i, 1); changed(); draw(); }); }))); if (x.items.length < 3) f.push(el('button', { type: 'button', className: 'quiet', text: 'Telefon ekle', onclick: function () { x.items.push(''); changed(); draw(); } })); }
    if (x.type === 'win') f.push(pics([pic(x, 'item', x.tall ? 'tall' : 'win', 'Ekran görüntüsü', p.id)]), tall(x), check(x, 'mid', 'Telefonda ekranın ortasını göster'));
    if (x.type === 'pages') { f.push(pics(x.items.map(function (n, i) { return pic(n, 'img', 'page', (i + 1) + '. sayfa', p.id, x.items.length > 1 && function () { keep('Sayfa kaldırıldı.'); x.items.splice(i, 1); changed(); draw(); }); }))); if (x.items.length < 3) f.push(el('button', { type: 'button', className: 'quiet', text: 'Sayfa ekle', onclick: function () { x.items.push({ img: '' }); changed(); draw(); } })); }
    if (x.type === 'image') f.push(pics([pic(x, 'item', 'full', 'Görsel', p.id)]));
    if (x.type === 'video') f.push(pics([film(x, p.id)]));
    if (x.type === 'fold') f.push(pics([pic(x, 'item', 'fold', 'Açık ekran', p.id)]));
    if (x.type === 'cards') x.items.forEach(function (c, i) { f.push(two(c, 'name', (i + 1) + '. kart'), pics([pic(c, 'draw', 'cut', 'Çizim', p.id), pic(c, 'photo', 'photo', 'Fotoğraf', p.id)])); });
    if (x.type === 'styles') x.items.forEach(function (c, i) { f.push(two(c, 'name', (i + 1) + '. stil'), pics([pic(c, 'img', 'cut', 'Çizim', p.id)])); });
    if (x.type === 'share') f.push(rows(x.items, { title: function (w) { return [tr(w.name)]; }, body: function (w) { return [two(w, 'name', 'Seçenek'), pics([pic(w, 'img', 'form', 'Görsel', p.id)])]; } }));
    if (x.type === 'box') f.push(el('p', { className: 'hint', text: 'Kutunun çizimleri sabit.' }));
    if (x.type === 'tags') f = f.concat(names(x.items, 'Etiket'), [el('p', { className: 'hint', text: 'Fotoğraf ve daireler sabit, yalnızca etiketlerin adı değişiyor.' })]);
    if (x.type === 'find') { x.groups.forEach(function (g) { f.push(two(g, 'name', 'Filtre grubu')); f = f.concat(names(g.options, 'Seçenek')); }); f.push(two(x, 'none', 'Sonuç yoksa'), el('p', { className: 'hint', text: 'Fotoğraflar sabit.' })); }
    return f;
  }

  function draw() {
    var form = $('form'), y = form.scrollTop, deep = view.length > 1, head = $('head'), cur = NAV.filter(function (n) { return n[0] === view[0]; })[0];
    if (deep && !site[view[0]][view[1]]) { view = [view[0]]; deep = false; }
    $('nav').replaceChildren.apply($('nav'), NAV.map(function (n) { var b = el('button', { type: 'button', text: n[1], onclick: function () { go([n[0]]); } }); if (n[0] === view[0]) b.setAttribute('aria-current', 'page'); return b; }));
    head.replaceChildren(); if (deep) head.append(el('button', { type: 'button', className: 'back', text: '← ' + cur[1], onclick: function () { go([view[0]]); } }));
    head.append(el('h1', { text: deep ? tr(site[view[0]][view[1]].name) || 'Yeni iş' : cur[1] }));
    var kids = deep ? item(view[0], view[1]) : SCREEN[view[0]]();
    if (stale) kids.unshift(el('div', { className: 'notice' }, [el('p', { text: 'Yayınlanmamış bir taslak var, ama site ondan sonra değişmiş. Taslağı açıp yayınlarsanız o değişiklikler geri alınır.' }), el('div', {}, [el('button', { type: 'button', className: 'quiet', text: 'Taslağı aç', onclick: function () { var s = stale; stale = null; site = s.site; Object.keys(s.images).forEach(addImage(s.images)); changed(); draw(); } }), el('button', { type: 'button', className: 'quiet', text: 'Taslağı sil', onclick: function () { stale = null; put('draft', null); draw(); } })])]));
    form.replaceChildren.apply(form, kids); form.querySelectorAll('textarea').forEach(grow); form.scrollTop = y; status();
  }
  function go(v) {
    view = v; at = ''; draw(); $('form').scrollTop = 0; var p = v.length > 1 && site[v[0]][v[1]];
    at = p ? (p.detail ? '.case-top' : '#' + (v[0] === 'web' ? 'web-' : '') + CSS.escape(p.id)) : { home: '#top', projects: '#work', web: '#web', about: '.me', contact: '#contact' }[v[0]];
    setPage(v[0] === 'about' ? 'about.html' : p && p.detail ? 'project.html?p=' + p.id : 'index.html');
  }

  // ---------- preview ----------
  function setPage(p) { if (p === shownPage) push(at); else { shownPage = p; $('frame').src = p; } }
  function push(where) { $('frame').contentWindow.postMessage({ type: 'content', site: site, images: images, lang: lang, at: where || '' }, '*'); }
  function look(n) {
    var g = n.closest('[data-at]'), p = n.closest('[data-page]'), l = n.closest('[data-lang]'), to = g && g.dataset.at || at, move = to !== at;
    if (l && l.dataset.lang !== lang) { setLang(l.dataset.lang); }
    at = to; if (p && p.dataset.page !== shownPage) setPage(p.dataset.page); else if (move) push(at);
  }
  $('form').addEventListener('focusin', function (e) { look(e.target); });
  addEventListener('message', function (e) {
    if (e.source !== $('frame').contentWindow || !e.data) return;
    if (e.data.type === 'ready') { shownPage = e.data.page === 'home' ? 'index.html' : e.data.page === 'about' ? 'about.html' : 'project.html?p=' + e.data.id; push(at); }
    if (e.data.type === 'lang') setLang(e.data.lang);
  });
  function press(w, v) { $(w).querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.value === String(v))); }); }
  function setLang(l) { lang = l; press('lang', l); push(''); }
  $('lang').onclick = function (e) { if (e.target.value) setLang(e.target.value); };
  var width = 1440; $('size').onclick = function (e) { if (e.target.value) { width = +e.target.value; press('size', width); fit(); } };
  function fit() { var r = $('stage').getBoundingClientRect(), f = $('frame'); if (!r.width) return; var k = Math.min(1, r.width / width); f.style.width = width + 'px'; f.style.height = r.height / k + 'px'; f.style.transform = 'scale(' + k + ')'; f.style.left = (r.width - width * k) / 2 + 'px'; }
  new ResizeObserver(fit).observe($('stage'));
  function regrow() { $('form').querySelectorAll('textarea').forEach(grow); }
  var formWidth = 0; new ResizeObserver(function () { var w = $('form').clientWidth; if (w && w !== formWidth) { formWidth = w; regrow(); } }).observe($('form')); document.fonts.ready.then(regrow);
  $('swap').onclick = function () { var p = document.body.dataset.view === 'edit'; document.body.dataset.view = p ? 'preview' : 'edit'; $('swap').textContent = p ? 'Düzenle' : 'Önizleme'; };

  // ---------- draft, undo ----------
  var timer, dbp = new Promise(function (ok) { try { var r = indexedDB.open('buray-panel', 1); r.onupgradeneeded = function () { r.result.createObjectStore('kv'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ok(null); }; } catch (e) { ok(null); } });
  function put(k, v) { return dbp.then(function (db) { if (db) db.transaction('kv', 'readwrite').objectStore('kv').put(v, k); }).catch(function () {}); }
  function get(k) { return dbp.then(function (db) { return db && new Promise(function (ok) { var r = db.transaction('kv').objectStore('kv').get(k); r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ok(null); }; }); }); }
  function dirty() { return JSON.stringify(site) !== base; }
  function used() { var s = JSON.stringify(site), out = {}; Object.keys(images).forEach(function (p) { if (s.indexOf('"' + p.slice(4).replace(/(-line)?\.\w+$/, '') + '"') >= 0) out[p] = images[p]; }); return out; }
  function changed() { overwrite = false; status(); clearTimeout(timer); timer = setTimeout(function () { push(''); if (!stale) put('draft', dirty() ? { base: base, site: site, images: used() } : null); }, 160); }
  function status() { var d = dirty(); $('status').textContent = d ? 'Yayınlanmamış değişiklik var' : 'Her şey yayında'; $('save').disabled = !d; }
  function keep(msg) { undo = JSON.stringify(site); toast(msg, 'Geri al', function () { site = JSON.parse(undo); changed(); draw(); }); }
  var tt; function toast(msg, act, fn) { var t = $('toast'); t.replaceChildren(el('span', { text: msg })); if (act) t.append(el('button', { type: 'button', text: act, onclick: function () { t.classList.remove('on'); fn(); } })); t.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('on'); }, act ? 9000 : 6000); }
  var HEAD = '/* All copy and image names of the site. Written by the content panel (admin.html). */\nwindow.SITE = ';
  function file(json) { return HEAD + JSON.stringify(json, null, 1) + ';\n'; }
  // a draft written before the ink design lacks its pictures and words; they come from the site as it is now
  function upgrade(s) {
    if (s.prints) return s; s.prints = copy(site.prints); s.portrait = site.portrait; ['hello', 'work', 'hi', 'hi2'].forEach(function (k) { s.ui[k] = copy(site.ui[k]); });
    ['projects', 'web'].forEach(function (k) { s[k].forEach(function (x) { var n = site[k].filter(function (y) { return y.id === x.id; })[0]; x.print = n && n.print || ''; }); }); return s;
  }
  function saved(msg) { base = JSON.stringify(site); overwrite = false; put('draft', null); status(); toast(msg); }

  // ---------- publishing ----------
  // The key is a GitHub token of the site's owner. It stays in this browser and is only ever sent to api.github.com.
  var API = 'https://api.github.com/repos/bryksl/burayyuksel.com/', BRANCH = 'main', WHO = { name: 'Buray Yüksel', email: '365947144+bryksl@users.noreply.github.com' }, key = '', sentPics = {};
  function Refused(text, code) { this.text = text; this.code = code; }
  async function api(path, body, method, raw) {
    var r; try {
      r = await fetch(API + path, { method: method || (body ? 'POST' : 'GET'), cache: 'no-store', headers: { Authorization: 'Bearer ' + key, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, body: body ? JSON.stringify(body) : undefined });
    } catch (e) { throw new Refused('GitHub’a ulaşılamadı. İnternet bağlantınızı kontrol edip yeniden deneyin.', 0); }
    if (r.ok) return raw ? r.text() : r.json();
    if (r.status === 401) throw new Refused('Anahtar geçersiz ya da süresi dolmuş.', 401);
    if (r.status === 403 && r.headers.get('x-ratelimit-remaining') === '0') throw new Refused('GitHub kısa süreliğine sınır koydu. Biraz sonra yeniden deneyin.', 429);
    if (r.status === 403 || r.status === 404) throw new Refused('Bu anahtarın site deposuna yazma izni yok. Anahtarda burayyuksel.com deposunu ve Contents için “Read and write” iznini seçin.', 403);
    throw new Refused('GitHub isteği kabul etmedi (' + r.status + '). Biraz sonra yeniden deneyin.', r.status);
  }
  async function latest() { var head = (await api('git/ref/heads/' + BRANCH)).object.sha, t = await api('contents/content.js?ref=' + head, null, 'GET', true); return { head: head, json: JSON.parse(t.slice(t.indexOf('window.SITE = ') + 14).trim().replace(/;$/, '')) }; }
  function base64(blob) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result.slice(r.result.indexOf(',') + 1)); }; r.onerror = no; r.readAsDataURL(blob); }); }
  async function publish() {
    var now = await latest(), pics = used(), tree = [{ path: 'content.js', mode: '100644', type: 'blob', content: file(site) }];
    if (JSON.stringify(now.json) !== base && !overwrite) { overwrite = true; return 'Site, siz panele başladıktan sonra başka bir yerden değişmiş. Yine de bu hâlini yayınlamak için Yayınla’ya bir daha basın.'; }
    for (var p in pics) if (sentPics[p] !== pics[p]) tree.push({ path: p, mode: '100644', type: 'blob', sha: (await api('git/blobs', { content: await base64(pics[p]), encoding: 'base64' })).sha });
    var old = await api('git/commits/' + now.head), t = await api('git/trees', { base_tree: old.tree.sha, tree: tree });
    var c = await api('git/commits', { message: 'Update content from the panel', tree: t.sha, parents: [now.head], author: WHO, committer: WHO });
    await api('git/refs/heads/' + BRANCH, { sha: c.sha, force: false }, 'PATCH'); Object.assign(sentPics, pics); return '';
  }
  $('save').onclick = async function () {
    var sent = JSON.stringify(site); $('save').disabled = true; $('status').textContent = 'Yayınlanıyor…'; document.body.classList.add('sending');
    try { var no = await publish(); if (no) { status(); toast(no); } else { if (JSON.stringify(site) === sent) saved('Yayınlandı. Birkaç dakika içinde sitede görünür.'); else { base = sent; changed(); } } }
    catch (e) { status(); toast((e.text || 'Yayınlanamadı.') + ' Değişiklikleriniz taslakta duruyor.'); if (e.code === 401) { leave(); help(e); } }
    document.body.classList.remove('sending');
  };

  // ---------- signing in ----------
  function recall() { try { return localStorage.getItem('panel-key') || sessionStorage.getItem('panel-key') || ''; } catch (e) { return ''; } }
  function forget() { key = ''; try { localStorage.removeItem('panel-key'); sessionStorage.removeItem('panel-key'); } catch (e) {} }
  function help(e) { $('help').hidden = !e || e.code !== 401 && e.code !== 403; } // the link to a new key only shows when the old one no longer works
  function leave() { forget(); help(); document.body.classList.add('locked'); $('key').value = ''; $('key').focus(); }
  async function enter(k, keepIt) {
    key = k; await api('git/blobs', { content: 'panel', encoding: 'utf-8' }); // a loose blob proves that the key may write; it changes nothing on the site
    var now = await latest(); forget(); key = k; try { (keepIt ? localStorage : sessionStorage).setItem('panel-key', k); } catch (e) {}
    site = now.json; base = JSON.stringify(site); document.body.classList.remove('locked');
    var d = await get('draft'); if (d) upgrade(d.site); if (d && d.base === base) { site = d.site; Object.keys(d.images).forEach(addImage(d.images)); } else if (d) stale = d;
    draw(); push('');
  }
  $('login').onsubmit = async function (e) {
    e.preventDefault(); var k = $('key').value.trim(), b = $('enter'); if (!k) return $('key').focus();
    b.disabled = true; b.textContent = 'Kontrol ediliyor…'; $('why').textContent = ''; help();
    try { await enter(k, $('remember').checked); $('key').value = ''; } catch (x) { key = ''; $('why').textContent = x.text || 'Giriş yapılamadı. Yeniden deneyin.'; help(x); }
    b.disabled = false; b.textContent = 'Giriş yap';
  };
  $('leave').onclick = leave;
  var known = recall(); if (known) { $('why').textContent = 'Giriş yapılıyor…'; enter(known, !!localStorage.getItem('panel-key')).then(function () { $('why').textContent = ''; }, function (x) { if (x.code === 401 || x.code === 403) forget(); key = ''; $('why').textContent = x.text || 'Giriş yapılamadı. Yeniden deneyin.'; help(x); }); }
})();
