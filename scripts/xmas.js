// Christmas mode: gift-voucher bar, string lights under the navbar, light snow on the home hero.
// Switches itself off after Epiphany (END) — no redeploy needed; delete this file and its
// <script> tags afterwards. No cookies: the closed bar is remembered in localStorage.
// Respects prefers-reduced-motion (no snow, no twinkling).

(function () {
  var END = new Date('2027-01-07T00:00:00+01:00');
  if (Date.now() >= END.getTime()) return;

  var VOUCHER_URL = 'https://www.bon-bon.de/gutschein/la-victoria/';
  var DISMISS_KEY = 'lv_xmas_bar_closed';

  var TEXT = {
    de: { lead: 'Noch ein Weihnachtsgeschenk gesucht?', strong: 'Verschenk La Victoria.', cta: 'Gutschein kaufen', close: 'Schließen' },
    en: { lead: 'Still looking for a Christmas gift?', strong: 'Give La Victoria.', cta: 'Buy a voucher', close: 'Close' },
    es: { lead: '¿Buscas un regalo de Navidad?', strong: 'Regala La Victoria.', cta: 'Comprar vale', close: 'Cerrar' },
    fr: { lead: 'Une idée cadeau pour Noël ?', strong: 'Offrez La Victoria.', cta: 'Acheter un bon', close: 'Fermer' },
    it: { lead: 'Cerchi un regalo di Natale?', strong: 'Regala La Victoria.', cta: 'Compra un buono', close: 'Chiudi' },
  };

  var lang = (document.documentElement.lang || 'de').slice(0, 2).toLowerCase();
  var t = TEXT[lang] || TEXT.de;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Bulb colours along a black wire; one SVG tile repeated across the navbar.
  var BULBS = ['#e63946', '#2a9d8f', '#ffffff', '#ef7903'];
  function lightsSvg(colors) {
    var bulbs = colors
      .map(function (c, i) {
        var x = 12 + i * 24;
        var y = i % 2 ? 9 : 7;
        return '<rect x="' + (x - 1.5) + '" y="' + (y - 2) + '" width="3" height="3" fill="%231d1d1b"/>' +
          '<ellipse cx="' + x + '" cy="' + (y + 5) + '" rx="3.6" ry="5" fill="' + c.replace('#', '%23') + '"/>';
      })
      .join('');
    return "url('data:image/svg+xml;utf8,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"96\" height=\"20\">" +
      '<path d="M0 4 Q12 10 24 6 T48 6 T72 6 T96 4" fill="none" stroke="%231d1d1b" stroke-width="1.2"/>' +
      bulbs + "</svg>')";
  }

  var css =
    // string lights hanging just below the sticky navbar
    '.xmas-lights{position:absolute;left:0;right:0;top:100%;height:20px;pointer-events:none;' +
    'background:' + lightsSvg(BULBS) + ' repeat-x;filter:drop-shadow(0 1px 3px rgba(239,121,3,.55))}' +
    '.xmas-lights::after{content:"";position:absolute;inset:0;background:' +
    lightsSvg(['#ffd166', '#ffd166', '#ffd166', '#ffd166']) + ' repeat-x;background-position:24px 0;opacity:0;' +
    'animation:xmas-twinkle 2.4s ease-in-out infinite alternate}' +
    '@keyframes xmas-twinkle{to{opacity:.85}}' +
    // gift-voucher bar, fixed at the bottom so it never shifts the layout
    '.xmas-bar{position:fixed;left:var(--frame,0);right:var(--frame,0);bottom:var(--frame,0);z-index:98;' +
    'display:flex;align-items:center;justify-content:center;gap:.75rem 1rem;flex-wrap:wrap;' +
    'padding:.65rem 3rem .65rem 1rem;background:var(--black,#1d1d1b);color:var(--yellow,#fc0);' +
    "font-family:'Barlow Condensed',sans-serif;font-size:1.05rem;letter-spacing:.04em;text-align:center;" +
    'border-top:2px solid var(--yellow,#fc0);box-shadow:0 -4px 16px rgba(0,0,0,.25);' +
    'transform:translateY(0);transition:transform .35s ease}' +
    '.xmas-bar[hidden]{display:flex;transform:translateY(calc(100% + var(--frame,0px) + 4px));visibility:hidden;' +
    'transition:transform .35s ease,visibility 0s .35s}' +
    '.xmas-bar strong{font-weight:800;text-transform:uppercase;letter-spacing:.08em}' +
    '.xmas-bar a{display:inline-block;padding:.35rem .9rem;background:var(--orange,#ef7903);color:var(--black,#1d1d1b);' +
    'font-weight:800;text-transform:uppercase;letter-spacing:.12em;text-decoration:none;border-radius:2px}' +
    '.xmas-bar a:hover,.xmas-bar a:focus-visible{background:var(--yellow,#fc0)}' +
    '.xmas-bar button{position:absolute;right:.5rem;top:50%;transform:translateY(-50%);width:2.25rem;height:2.25rem;' +
    'border:0;background:none;color:inherit;font-size:1.4rem;line-height:1;cursor:pointer}' +
    '.xmas-bar a:focus-visible,.xmas-bar button:focus-visible{outline:2px solid var(--yellow,#fc0);outline-offset:2px}' +
    // snow on the home hero only
    '.xmas-snow{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0}' +
    '.xmas-snow i{position:absolute;top:-12px;border-radius:50%;background:#fff;' +
    'box-shadow:0 0 4px rgba(29,29,27,.18);animation:xmas-fall linear infinite;will-change:transform}' +
    '@keyframes xmas-fall{to{transform:translate3d(var(--drift),calc(100svh + 24px),0)}}' +
    '.hero>.hero-wrapper{position:relative;z-index:1}' +
    '@media (prefers-reduced-motion:reduce){.xmas-lights::after{animation:none;opacity:.5}.xmas-bar,.xmas-bar[hidden]{transition:none}}' +
    '@media (max-width:600px){.xmas-bar{font-size:.9rem;padding:.5rem 2.75rem .5rem .75rem;flex-wrap:nowrap;gap:.6rem}.xmas-lead{display:none}.xmas-bar strong{letter-spacing:.03em;white-space:nowrap}.xmas-bar a{padding:.3rem .55rem;letter-spacing:.06em;white-space:nowrap}.xmas-lights{height:16px;background-size:72px 15px}.xmas-lights::after{background-size:72px 15px;background-position:18px 0}}';

  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  // 1) Lights
  var nav = document.getElementById('navbar');
  if (nav) {
    var lights = document.createElement('div');
    lights.className = 'xmas-lights';
    lights.setAttribute('aria-hidden', 'true');
    nav.appendChild(lights);
  }

  // 2) Gift-voucher bar
  var closed = false;
  try { closed = localStorage.getItem(DISMISS_KEY) === '1'; } catch (e) {}
  if (!closed) {
    var bar = document.createElement('aside');
    bar.className = 'xmas-bar';
    bar.setAttribute('aria-label', t.cta);
    bar.hidden = true; // slides in after first paint
    bar.innerHTML =
      '<span>🎁 <span class="xmas-lead">' + t.lead + ' </span><strong>' + t.strong + '</strong></span>' +
      '<a href="' + VOUCHER_URL + '" target="_blank" rel="nofollow noopener">' + t.cta + '</a>' +
      '<button type="button" aria-label="' + t.close + '">×</button>';
    bar.querySelector('button').addEventListener('click', function () {
      bar.hidden = true;
      try { localStorage.setItem(DISMISS_KEY, '1'); } catch (e) {}
    });
    document.body.appendChild(bar);
    setTimeout(function () { bar.hidden = false; }, 1200);
  }

  // 3) Snow — home hero only, few slow flakes
  var hero = document.querySelector('.hero');
  if (hero && !reduceMotion) {
    var snow = document.createElement('div');
    snow.className = 'xmas-snow';
    snow.setAttribute('aria-hidden', 'true');
    var FLAKES = window.innerWidth < 600 ? 14 : 26;
    for (var i = 0; i < FLAKES; i++) {
      var flake = document.createElement('i');
      var size = 3 + Math.random() * 5;
      flake.style.cssText =
        'left:' + (Math.random() * 100).toFixed(2) + '%;' +
        'width:' + size.toFixed(1) + 'px;height:' + size.toFixed(1) + 'px;' +
        'opacity:' + (0.45 + Math.random() * 0.45).toFixed(2) + ';' +
        '--drift:' + Math.round(Math.random() * 60 - 30) + 'px;' +
        'animation-duration:' + (9 + Math.random() * 9).toFixed(1) + 's;' +
        'animation-delay:-' + (Math.random() * 18).toFixed(1) + 's';
      snow.appendChild(flake);
    }
    hero.insertBefore(snow, hero.firstChild);
  }
})();
