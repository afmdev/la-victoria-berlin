// Christmas mode: fairy lights under the navbar, snow on the home hero and a gift-voucher bar.
// Animations run regardless of prefers-reduced-motion (owner's choice).
// Switches itself off after Epiphany (END) — no redeploy needed; afterwards delete this file,
// styles/xmas.css and the <script> tags. No cookies: the closed bar is remembered in localStorage.

(function () {
  var END = new Date('2027-01-07T00:00:00+01:00');
  if (Date.now() >= END.getTime()) return;

  var CSS_URL = '/styles/xmas.css?v=11';
  var BAR_CLOSED_KEY = 'lv_xmas_bar_closed';

  var TEXT = {
    de: { lead: 'Noch ein Weihnachtsgeschenk gesucht?', strong: 'Verschenk La Victoria.', cta: 'Gutschein kaufen', close: 'Schließen' },
    en: { lead: 'Still looking for a Christmas gift?', strong: 'Give La Victoria.', cta: 'Buy a voucher', close: 'Close' },
    es: { lead: '¿Buscas un regalo de Navidad?', strong: 'Regala La Victoria.', cta: 'Comprar vale', close: 'Cerrar' },
    fr: { lead: 'Une idée cadeau pour Noël ?', strong: 'Offrez La Victoria.', cta: 'Acheter un bon', close: 'Fermer' },
    it: { lead: 'Cerchi un regalo di Natale?', strong: 'Regala La Victoria.', cta: 'Compra un buono', close: 'Chiudi' },
  };
  var lang = (document.documentElement.lang || 'de').slice(0, 2).toLowerCase();

  // Voucher links go through /gutschein/ (logs a visit for the Scoby goal), which
  // continues to /go/gutschein (functions/go/[[path]].js): that counts the click
  // anonymously in Cloudflare KV and redirects to Bon-bon. No cookies, nothing per person.
  function voucherLink(source) {
    return '/gutschein/?src=' + source + '&amp;lang=' + lang;
  }
  var t = TEXT[lang] || TEXT.de;
  var CLOSE_ICON =
    '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="2"/></svg>';

  var link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = CSS_URL;
  document.head.appendChild(link);

  // ── 1) Fairy lights ─────────────────────────────────────────────
  // One SVG tile holds the wire and four dim bulbs; a glow element sits on each bulb and blinks.
  var BULB_COLORS = ['#e63946', '#2a9d8f', '#ffffff', '#ef7903'];
  var GLOW_COLORS = ['#ff5964', '#44e3c9', '#fff8dc', '#ffa53d'];

  function stripSvg() {
    var bulbs = BULB_COLORS.map(function (color, i) {
      var x = 12 + i * 24;
      var y = i % 2 ? 9 : 7;
      return '<rect x="' + (x - 1.5) + '" y="' + (y - 2) + '" width="3" height="3" fill="%231d1d1b"/>' +
        '<ellipse cx="' + x + '" cy="' + (y + 5) + '" rx="3.6" ry="5" fill="' + color.replace('#', '%23') + '"/>';
    }).join('');
    return "url('data:image/svg+xml;utf8,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"96\" height=\"20\">" +
      '<path d="M0 4 Q12 10 24 6 T48 6 T72 6 T96 4" fill="none" stroke="%231d1d1b" stroke-width="1.2"/>' +
      bulbs + "</svg>')";
  }

  function buildGlows(strip, width) {
    var scale = window.innerWidth <= 600 ? 0.75 : 1; // matches the CSS breakpoint
    var step = 24 * scale;
    var count = Math.ceil(width / step) + 1;
    var html = '';
    for (var i = 0; i < count; i++) {
      var k = i % 4;
      var x = (12 + i * 24) * scale;
      var y = (k % 2 ? 14 : 12) * scale;
      html += '<span class="xmas-glow" style="left:' + x + 'px;top:' + y + 'px;' +
        '--c:' + GLOW_COLORS[k] + ';' +
        '--dur:' + (2.4 + Math.random() * 2.6).toFixed(2) + 's;' +
        // left-to-right power-on on load, then each bulb keeps its own rhythm
        '--delay:' + (i * 0.07).toFixed(2) + 's"></span>';
    }
    strip.innerHTML = html;
  }

  var nav = document.getElementById('navbar');
  if (nav) {
    var strip = document.createElement('div');
    strip.className = 'xmas-lights';
    strip.setAttribute('aria-hidden', 'true');
    strip.style.setProperty('--strip', stripSvg());
    nav.appendChild(strip);
    buildGlows(strip, nav.clientWidth);
    var resizeTimer;
    var lastWidth = window.innerWidth;
    window.addEventListener('resize', function () {
      if (window.innerWidth === lastWidth) return; // ignore mobile URL-bar height changes
      lastWidth = window.innerWidth;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { buildGlows(strip, nav.clientWidth); }, 200);
    });
  }

  // ── 2) Snow on every page: a fixed layer over the viewport, so it keeps snowing while scrolling
  var hero = document.querySelector('.hero'); // home pages (used by the modal below)
  {
    var snow = document.createElement('div');
    snow.className = 'xmas-snow';
    snow.setAttribute('aria-hidden', 'true');
    var mobile = window.innerWidth < 600;
    var flakes = mobile ? 20 : 28;
    var html = '';
    for (var f = 0; f < flakes; f++) {
      var size = (mobile ? 4 : 3.5) + Math.random() * (mobile ? 5 : 5.5);
      var duration = 10 + Math.random() * 10;
      html += '<i class="xmas-flake" style="' +
        'left:' + (Math.random() * 100).toFixed(2) + '%;' +
        'width:' + size.toFixed(1) + 'px;height:' + size.toFixed(1) + 'px;' +
        '--rest:' + (5 + Math.random() * 85).toFixed(1) + '%;' +
        'opacity:' + (0.6 + Math.random() * 0.4).toFixed(2) + ';' +
        'animation-duration:' + duration.toFixed(1) + 's;' +
        // negative delay: the page starts already snowing instead of waiting for flakes to fall in
        'animation-delay:-' + (Math.random() * duration).toFixed(1) + 's"></i>';
    }
    snow.innerHTML = html;
    document.body.appendChild(snow);
  }

  // ── 3) Gift-voucher modal (German Christmas motifs) ─────────────
  // Shown on every load of a home page (the pages with the hero), a few seconds in; the bar comes after it.
  var MODAL_DELAY_MS = 3500;
  var VOUCHER_IMG = '/assets/images/xmas/gutschein-la-victoria.webp';
  var AMOUNTS = [25, 50, 75, 100];

  var MODAL_TEXT = {
    de: { kicker: 'Geschenkgutschein', title: 'Verschenk La Victoria', copy: 'Ceviche, Anticuchos und Pollo a la Brasa unterm Weihnachtsbaum – als PDF sofort per E\u2011Mail oder als Karte per Post.', amounts: 'Wert wählen', later: 'Vielleicht später', days: 'Noch {n} Tage bis Heiligabend', tomorrow: 'Morgen ist Heiligabend', eve: 'Heute ist Heiligabend', img: 'Geschenkgutschein von La Victoria (Muster)' },
    en: { kicker: 'Gift voucher', title: 'Give La Victoria', copy: 'Ceviche, anticuchos and pollo a la brasa under the tree – as a PDF by email right away, or as a card by post.', amounts: 'Choose an amount', later: 'Maybe later', days: '{n} days to Christmas Eve', tomorrow: 'Christmas Eve is tomorrow', eve: 'It’s Christmas Eve', img: 'La Victoria gift voucher (sample)' },
    es: { kicker: 'Vale regalo', title: 'Regala La Victoria', copy: 'Ceviche, anticuchos y pollo a la brasa bajo el árbol: en PDF al instante por e\u2011mail o en tarjeta por correo.', amounts: 'Elige el importe', later: 'Quizás más tarde', days: 'Nochebuena en {n} días', tomorrow: 'Mañana es Nochebuena', eve: 'Hoy es Nochebuena', img: 'Vale regalo de La Victoria (muestra)' },
    fr: { kicker: 'Bon cadeau', title: 'Offrez La Victoria', copy: 'Ceviche, anticuchos et pollo a la brasa sous le sapin : en PDF tout de suite par e\u2011mail ou en carte par la poste.', amounts: 'Choisissez le montant', later: 'Plus tard', days: 'Réveillon dans {n} jours', tomorrow: 'Réveillon demain', eve: 'C’est le réveillon', img: 'Bon cadeau La Victoria (exemple)' },
    it: { kicker: 'Buono regalo', title: 'Regala La Victoria', copy: 'Ceviche, anticuchos e pollo a la brasa sotto l’albero: in PDF subito via e\u2011mail o come cartolina per posta.', amounts: 'Scegli l’importo', later: 'Forse più tardi', days: 'Vigilia tra {n} giorni', tomorrow: 'Domani è la Vigilia', eve: 'Oggi è la Vigilia', img: 'Buono regalo La Victoria (esempio)' },
  };
  var m = MODAL_TEXT[lang] || MODAL_TEXT.de;

  function countdownLabel() {
    var now = new Date();
    var eve = new Date(now.getFullYear(), 11, 24);
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var days = Math.round((eve - today) / 86400000);
    if (days > 1) return m.days.replace('{n}', days);
    if (days === 1) return m.tomorrow;
    if (days === 0) return m.eve;
    return ''; // after Christmas Eve the voucher still works, the countdown doesn't
  }

  // Herrnhuter Stern: 8 spikes, each with a light and a dark facet.
  function herrnhutStar() {
    var cx = 50, cy = 82, facets = '';
    for (var i = 0; i < 8; i++) {
      var a = (i * Math.PI) / 4 - Math.PI / 2;
      var tip = [cx + 40 * Math.cos(a), cy + 40 * Math.sin(a)];
      var l = [cx + 13 * Math.cos(a - 0.39), cy + 13 * Math.sin(a - 0.39)];
      var r = [cx + 13 * Math.cos(a + 0.39), cy + 13 * Math.sin(a + 0.39)];
      var pt = function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); };
      facets += '<polygon points="' + cx + ',' + cy + ' ' + pt(l) + ' ' + pt(tip) + '" fill="#e8343f"/>' +
        '<polygon points="' + cx + ',' + cy + ' ' + pt(tip) + ' ' + pt(r) + '" fill="#a3111d"/>';
    }
    return '<svg class="xm-star" viewBox="0 0 100 125" aria-hidden="true">' +
      '<line x1="50" y1="0" x2="50" y2="44" stroke="#d9b24c" stroke-width="1.5"/>' + facets +
      '<circle cx="50" cy="82" r="4" fill="#ffd24d"/></svg>';
  }

  function bauble(className, color, shine, length) {
    var cy = length + 22;
    return '<svg class="' + className + '" viewBox="0 0 44 ' + (cy + 24) + '" aria-hidden="true">' +
      '<defs><radialGradient id="b' + color.slice(1) + '" cx="35%" cy="30%" r="75%">' +
      '<stop offset="0" stop-color="' + shine + '"/><stop offset="1" stop-color="' + color + '"/></radialGradient></defs>' +
      '<line x1="22" y1="0" x2="22" y2="' + (cy - 22) + '" stroke="#d9b24c" stroke-width="1.2"/>' +
      '<rect x="17" y="' + (cy - 25) + '" width="10" height="6" rx="1.5" fill="#d9b24c"/>' +
      '<circle cx="22" cy="' + cy + '" r="19" fill="url(#b' + color.slice(1) + ')"/>' +
      '<ellipse cx="15" cy="' + (cy - 7) + '" rx="5" ry="3" fill="#fff" opacity=".55" transform="rotate(-30 15 ' + (cy - 7) + ')"/></svg>';
  }

  // Fir branch: a curved twig with needles on both sides.
  function firBranch(className) {
    var needles = '';
    for (var i = 0; i <= 22; i++) {
      var tt = i / 22;
      var x = 8 + tt * 150, y = 70 - tt * 40 + Math.sin(tt * 3) * 6;
      var len = 18 - tt * 7;
      var shades = ['#1f5130', '#2a6b3e', '#18432a'];
      [-1, 1].forEach(function (side, k) {
        var ang = -0.25 + side * 1.0;
        needles += '<line x1="' + x.toFixed(1) + '" y1="' + y.toFixed(1) + '" x2="' + (x + Math.cos(ang) * len).toFixed(1) +
          '" y2="' + (y + Math.sin(ang) * len).toFixed(1) + '" stroke="' + shades[(i + k) % 3] + '" stroke-width="2.6" stroke-linecap="round"/>';
      });
    }
    return '<svg class="' + className + '" viewBox="0 0 175 100" aria-hidden="true">' +
      '<path d="M8 70 Q80 40 158 30" fill="none" stroke="#5b3a1e" stroke-width="2.5"/>' + needles +
      '<circle cx="62" cy="52" r="5" fill="#c41e2a"/><circle cx="70" cy="57" r="4.5" fill="#e8343f"/></svg>';
  }

  // Lebkuchenherz from the Weihnachtsmarkt, with icing and ribbon.
  var HEART_PATH = 'M50 92 C22 72 4 54 4 34 C4 19 15 9 29 9 C39 9 46 15 50 23 C54 15 61 9 71 9 C85 9 96 19 96 34 C96 54 78 72 50 92Z';
  var GINGERBREAD_HEART =
    '<svg class="xm-heart" viewBox="0 0 100 100" aria-hidden="true">' +
    '<path d="M50 23 L46 0 M50 23 L54 0" stroke="#c41e2a" stroke-width="2"/>' +
    '<path d="' + HEART_PATH + '" fill="#8a4a22"/>' +
    '<path d="' + HEART_PATH + '" fill="none" stroke="#fff" stroke-width="2.2" stroke-dasharray="0.1 4.2" stroke-linecap="round" transform="translate(7 7.5) scale(.86)"/>' +
    '<circle cx="50" cy="27" r="3" fill="#f3e3c3"/>' +
    '<text x="50" y="46" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="12.5" fill="#fff">Frohe</text>' +
    '<text x="50" y="59" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="9" textLength="50" lengthAdjust="spacingAndGlyphs" fill="#fff">Weihnachten</text>' +
    '<circle cx="24" cy="38" r="2.4" fill="#e8343f"/><circle cx="76" cy="38" r="2.4" fill="#2a9d8f"/>' +
    '<circle cx="50" cy="71" r="2.4" fill="#ffd24d"/></svg>';

  function strawStar(className) {
    return '<svg class="' + className + '" viewBox="0 0 40 40" aria-hidden="true"><g stroke="#e9c46a" stroke-width="2" stroke-linecap="round">' +
      '<line x1="20" y1="2" x2="20" y2="38"/><line x1="2" y1="20" x2="38" y2="20"/>' +
      '<line x1="7" y1="7" x2="33" y2="33"/><line x1="33" y1="7" x2="7" y2="33"/></g>' +
      '<circle cx="20" cy="20" r="3" fill="#c41e2a"/></svg>';
  }

  function openModal(onClosed) {
    var dialog = document.createElement('dialog');
    dialog.className = 'xm-modal';
    dialog.setAttribute('aria-labelledby', 'xm-title');
    var countdown = countdownLabel();
    var amountLinks = AMOUNTS.map(function (amount) {
      return '<li><a href="' + voucherLink('modal-' + amount) + '" target="_blank" rel="nofollow noopener">' + amount + ' €</a></li>';
    }).join('');
    dialog.innerHTML =
      '<div class="xm-scene">' +
        firBranch('xm-fir xm-fir--left') + firBranch('xm-fir xm-fir--right') +
        herrnhutStar() +
        bauble('xm-bauble xm-bauble--gold', '#b8860b', '#ffe08a', 38) +
        bauble('xm-bauble xm-bauble--red', '#a3111d', '#ff6b74', 46) +
        bauble('xm-bauble xm-bauble--green', '#1f5130', '#5fbf83', 14) +
        strawStar('xm-straw xm-straw--1') + strawStar('xm-straw xm-straw--2') +
        '<img class="xm-voucher" src="' + VOUCHER_IMG + '" alt="' + m.img + '" width="480" height="679">' +
        GINGERBREAD_HEART +
        (countdown ? '<p class="xm-countdown">' + countdown + '</p>' : '') +
      '</div>' +
      '<div class="xm-body">' +
        '<p class="xm-kicker">' + m.kicker + '</p>' +
        '<h2 class="xm-title" id="xm-title" tabindex="-1" autofocus>' + m.title + '</h2>' +
        '<p class="xm-copy">' + m.copy + '</p>' +
        '<ul class="xm-amounts" aria-label="' + m.amounts + '">' + amountLinks + '</ul>' +
        '<a class="xm-cta" href="' + voucherLink('modal-cta') + '" target="_blank" rel="nofollow noopener">' + t.cta + '</a>' +
        '<button type="button" class="xm-later">' + m.later + '</button>' +
      '</div>' +
      '<button type="button" class="xm-close" aria-label="' + t.close + '">' + CLOSE_ICON + '</button>';

    function close() { dialog.close(); }
    dialog.querySelector('.xm-close').addEventListener('click', close);
    dialog.querySelector('.xm-later').addEventListener('click', close);
    dialog.addEventListener('click', function (e) { if (e.target === dialog) close(); }); // backdrop
    dialog.addEventListener('close', function () {
      dialog.remove();
      onClosed();
    });
    document.body.appendChild(dialog);
    dialog.showModal();
    // one anonymous impression, so clicks can be read as a rate
    if (navigator.sendBeacon) navigator.sendBeacon('/go/seen?lang=' + lang);
  }

  // ── 4) Gift-voucher bar ─────────────────────────────────────────
  var bar = null;
  var barClosed = false;
  try { barClosed = localStorage.getItem(BAR_CLOSED_KEY) === '1'; } catch (e) {}
  if (!barClosed) {
    bar = document.createElement('aside');
    bar.className = 'xmas-bar';
    bar.setAttribute('aria-label', t.cta);
    bar.hidden = true; // slides in after first paint
    bar.innerHTML =
      '<span class="xmas-icon" aria-hidden="true">🎁</span>' +
      '<span class="xmas-text"><span class="xmas-lead">' + t.lead + '</span><strong>' + t.strong + '</strong></span>' +
      '<a href="' + voucherLink('bar') + '" target="_blank" rel="nofollow noopener">' + t.cta + '</a>' +
      '<button type="button" aria-label="' + t.close + '">' + CLOSE_ICON + '</button>';
    bar.querySelector('button').addEventListener('click', function () {
      bar.hidden = true;
      try { localStorage.setItem(BAR_CLOSED_KEY, '1'); } catch (e) {}
    });
    document.body.appendChild(bar);
  }
  function showBar() { if (bar) bar.hidden = false; }

  if (hero && typeof HTMLDialogElement === 'function') {
    setTimeout(function () {
      // preload the voucher so the modal opens complete
      var img = new Image();
      img.onload = img.onerror = function () { openModal(showBar); };
      img.src = VOUCHER_IMG;
    }, MODAL_DELAY_MS);
  } else {
    setTimeout(showBar, 1200);
  }
})();
