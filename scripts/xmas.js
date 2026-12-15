// Christmas mode: fairy lights under the navbar, snow on the home hero and a gift-voucher bar.
// Switches itself off after Epiphany (END) — no redeploy needed; afterwards delete this file,
// styles/xmas.css and the <script> tags. No cookies: the closed bar is remembered in localStorage.

(function () {
  var END = new Date('2027-01-07T00:00:00+01:00');
  if (Date.now() >= END.getTime()) return;

  var VOUCHER_URL = 'https://www.bon-bon.de/gutschein/la-victoria/';
  var CSS_URL = '/styles/xmas.css?v=3';
  var BAR_CLOSED_KEY = 'lv_xmas_bar_closed';

  var TEXT = {
    de: { lead: 'Noch ein Weihnachtsgeschenk gesucht?', strong: 'Verschenk La Victoria.', cta: 'Gutschein kaufen', close: 'Schließen' },
    en: { lead: 'Still looking for a Christmas gift?', strong: 'Give La Victoria.', cta: 'Buy a voucher', close: 'Close' },
    es: { lead: '¿Buscas un regalo de Navidad?', strong: 'Regala La Victoria.', cta: 'Comprar vale', close: 'Cerrar' },
    fr: { lead: 'Une idée cadeau pour Noël ?', strong: 'Offrez La Victoria.', cta: 'Acheter un bon', close: 'Fermer' },
    it: { lead: 'Cerchi un regalo di Natale?', strong: 'Regala La Victoria.', cta: 'Compra un buono', close: 'Chiudi' },
  };
  var lang = (document.documentElement.lang || 'de').slice(0, 2).toLowerCase();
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

  // ── 2) Snow on the home hero ────────────────────────────────────
  var hero = document.querySelector('.hero');
  if (hero) {
    var snow = document.createElement('div');
    snow.className = 'xmas-snow';
    snow.setAttribute('aria-hidden', 'true');
    var mobile = window.innerWidth < 600;
    var flakes = mobile ? 22 : 30;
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
        // negative delay: the hero starts already snowing instead of waiting for flakes to fall in
        'animation-delay:-' + (Math.random() * duration).toFixed(1) + 's"></i>';
    }
    snow.innerHTML = html;
    hero.insertBefore(snow, hero.firstChild);
  }

  // ── 3) Gift-voucher bar ─────────────────────────────────────────
  var barClosed = false;
  try { barClosed = localStorage.getItem(BAR_CLOSED_KEY) === '1'; } catch (e) {}
  if (!barClosed) {
    var bar = document.createElement('aside');
    bar.className = 'xmas-bar';
    bar.setAttribute('aria-label', t.cta);
    bar.hidden = true; // slides in after first paint
    bar.innerHTML =
      '<span class="xmas-icon" aria-hidden="true">🎁</span>' +
      '<span class="xmas-text"><span class="xmas-lead">' + t.lead + '</span><strong>' + t.strong + '</strong></span>' +
      '<a href="' + VOUCHER_URL + '" target="_blank" rel="nofollow noopener">' + t.cta + '</a>' +
      '<button type="button" aria-label="' + t.close + '">' + CLOSE_ICON + '</button>';
    bar.querySelector('button').addEventListener('click', function () {
      bar.hidden = true;
      try { localStorage.setItem(BAR_CLOSED_KEY, '1'); } catch (e) {}
    });
    document.body.appendChild(bar);
    setTimeout(function () { bar.hidden = false; }, 1200);
  }
})();
