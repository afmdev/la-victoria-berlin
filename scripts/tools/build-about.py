#!/usr/bin/env python3
"""build-about.py — generates <lang>/about.html for de/en/es/fr/it.

Texts: data/about/about.<lang>.json (edit there, then re-run).
Template: <lang>/menu.html (head, nav, footer, analytics) — same approach as build-faq.py.
Media: assets/images/hugo-michi-la-victoria-berlin*.{jpg,webp},
       assets/videos/angelo-cevichero-la-victoria-berlin{.mp4,-poster.jpg}

    python3 scripts/tools/build-about.py
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LANGS = ["de", "en", "es", "fr", "it"]
BASE = "https://www.lavictoria.berlin"
IMG = "hugo-michi-la-victoria-berlin"
VID = "angelo-cevichero-la-victoria-berlin"
VIDEO_UPLOADED = "2026-12-02"   # date the video went on the site
VIDEO_DURATION = "PT45S"


def esc(s):
    return html.escape(s, quote=True)


def sub1(pattern, repl, s, flags=0, count=1):
    out, n = re.subn(pattern, repl, s, count=count, flags=flags)
    if n == 0:
        raise SystemExit(f"build-about: pattern not found: {pattern[:70]}")
    return out


def build(lang):
    d = json.loads((ROOT / f"data/about/about.{lang}.json").read_text())
    t = (ROOT / f"{lang}/menu.html").read_text()
    url = f"{BASE}/{lang}/about"

    # ── head ───────────────────────────────────────────────────────────
    title, desc = esc(d["title"]), esc(d["description"])
    t = sub1(r"<title>.*?</title>", lambda m: f"<title>{title}</title>", t, re.S)
    for attr in ('name="description"', 'property="og:description"', 'name="twitter:description"'):
        t = sub1(rf'(<meta {attr} content=")[^"]*(")', lambda m: m.group(1) + desc + m.group(2), t)
    for attr in ('property="og:title"', 'name="twitter:title"'):
        t = sub1(rf'(<meta {attr} content=")[^"]*(")', lambda m: m.group(1) + title + m.group(2), t)
    t = sub1(r'(<meta property="og:url" content=")[^"]*(")', lambda m: m.group(1) + url + m.group(2), t)
    t = sub1(r'(<link rel="(?:canonical|alternate)"[^>]*href="[^"]*/)menu(")', r"\1about\2", t, count=0)
    t = sub1(r"\n\s*<style>.*?</style>", "", t, re.S)

    about = {
        "@context": "https://schema.org",
        "@type": "AboutPage",
        "@id": url + "#about",
        "url": url,
        "inLanguage": lang,
        "name": d["h1"],
        "description": d["description"],
        "isPartOf": {"@id": f"{BASE}/#website"},
        "about": {"@id": f"{BASE}/#restaurant"},
        "primaryImageOfPage": f"{BASE}/assets/images/{IMG}.jpg",
        "video": {
            "@type": "VideoObject",
            "name": d["angelo_name"],
            "description": d["angelo_text"],
            "thumbnailUrl": f"{BASE}/assets/videos/{VID}-poster.jpg",
            "contentUrl": f"{BASE}/assets/videos/{VID}.mp4",
            "uploadDate": VIDEO_UPLOADED,
            "duration": VIDEO_DURATION,
        },
    }
    crumbs = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": d["home_label"], "item": f"{BASE}/{lang}/"},
            {"@type": "ListItem", "position": 2, "name": d["kicker"], "item": url},
        ],
    }
    ld = "".join(
        '\n    <script type="application/ld+json">\n'
        + json.dumps(obj, ensure_ascii=False, indent=2).replace("</", "<\\/")
        + "\n    </script>"
        for obj in (about, crumbs)
    )
    t = re.sub(r'\s*<script type="application/ld\+json">.*?</script>', "", t, flags=re.S)
    t = sub1(r"\n\s*</head>", lambda m: ld + "\n  </head>", t)

    # ── nav: the menu is another page from here ─────────────────────────
    menu_label = re.search(r'<a href="#menu">([^<]*)</a>', t).group(1)
    t = sub1(r'<a href="#menu">', '<a href="menu">', t)
    t = sub1(r'(?:\n\s*<!--[^\n]*-->)?\n(\s*)(<a href="\./#story" class="mobile-menu-link">)',
             lambda m: f'\n{m.group(1)}<a href="menu" class="mobile-menu-link">{menu_label}</a>\n{m.group(1)}{m.group(2)}', t)
    t = sub1(r'(<li><a href="\.\./[a-z]{2}/)menu(")', r"\1about\2", t, count=0)

    # ── main ───────────────────────────────────────────────────────────
    story = "\n".join(f"            <p>{esc(p)}</p>" for p in d["story"])
    main = f'''<main id="\\1" class="faq">
      <div class="faq-inner">
        <p class="faq-kicker">{esc(d["kicker"])}</p>
        <h1>{esc(d["h1"])}</h1>
        <p class="faq-lead">{esc(d["lead"])}</p>

        <div class="about-story">
          <figure class="about-figure">
            <picture>
              <source type="image/webp" srcset="../assets/images/{IMG}-sm.webp 500w, ../assets/images/{IMG}-md.webp 1000w, ../assets/images/{IMG}.webp 1600w" sizes="(max-width: 720px) 90vw, 340px">
              <img src="../assets/images/{IMG}-md.jpg" srcset="../assets/images/{IMG}-sm.jpg 500w, ../assets/images/{IMG}-md.jpg 1000w, ../assets/images/{IMG}.jpg 1600w" sizes="(max-width: 720px) 90vw, 340px" alt="{esc(d["photo_alt"])}" width="1600" height="2000">
            </picture>
            <figcaption>{esc(d["photo_caption"])}</figcaption>
          </figure>
          <div class="about-text">
{story}
          </div>
        </div>

        <h2>{esc(d["team_title"])}</h2>
        <div class="about-team">
          <div>
            <h3>{esc(d["angelo_name"])}</h3>
            <p>{esc(d["angelo_text"])}</p>
          </div>
          <video class="about-video" controls playsinline preload="none" poster="../assets/videos/{VID}-poster.jpg" aria-label="{esc(d["video_label"])}" width="720" height="1280">
            <source src="../assets/videos/{VID}.mp4" type="video/mp4">
          </video>
        </div>

        <div class="faq-cta">
          <p>{esc(d["cta_text"])}</p>
          <a href="menu">{esc(d["cta_button"])}</a>
        </div>
      </div>
    </main>'''
    t = sub1(r'(?:\n\s*<!--[^\n]*-->)?\s*<main id="([^"]+)"[^>]*>.*?</main>',
             lambda m: "\n\n    " + main.replace("\\1", m.group(1)), t, re.S)

    (ROOT / f"{lang}/about.html").write_text(t)
    print(f"✓ {lang}/about.html")


if __name__ == "__main__":
    for lang in LANGS:
        build(lang)
