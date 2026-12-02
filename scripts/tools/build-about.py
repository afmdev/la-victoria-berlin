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
REELS = [  # (file stem, json title key, ISO duration, Instagram source)
    ("hugo-michi-gruender-la-victoria-berlin", "reel1_title", "PT1M13S", "https://www.instagram.com/markthallepfefferberg/reel/DfC6RVJIV76/"),
    ("hugo-michi-ceviche-anekdote-la-victoria-berlin", "reel2_title", "PT15S", "https://www.instagram.com/markthallepfefferberg/reel/Dfm9x4YMwCA/"),
]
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
        "video": [{
            "@type": "VideoObject",
            "name": d["angelo_name"] + ", " + d["angelo_role"],
            "description": d["angelo_text"],
            "thumbnailUrl": f"{BASE}/assets/videos/{VID}-poster.jpg",
            "contentUrl": f"{BASE}/assets/videos/{VID}.mp4",
            "uploadDate": VIDEO_UPLOADED,
            "duration": VIDEO_DURATION,
        }] + [{
            "@type": "VideoObject",
            "name": d[key],
            "description": d["description"],
            "thumbnailUrl": f"{BASE}/assets/videos/{stem}-poster.jpg",
            "contentUrl": f"{BASE}/assets/videos/{stem}.mp4",
            "uploadDate": VIDEO_UPLOADED,
            "duration": dur,
        } for stem, key, dur, _ in REELS],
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
    t = sub1(r'<a href="about">', '<a href="about" aria-current="page">', t)
    t = sub1(r'(?:\n\s*<!--[^\n]*-->)?\n(\s*)(<a href="\./#story" class="mobile-menu-link">)',
             lambda m: f'\n{m.group(1)}<a href="menu" class="mobile-menu-link">{menu_label}</a>\n{m.group(1)}{m.group(2)}', t)
    t = sub1(r'(<li><a href="\.\./[a-z]{2}/)menu(")', r"\1about\2", t, count=0)

    # ── main ── (same building blocks as the home page) ─────────────────
    STAR = '<img src="../assets/svg/icons/icon-big-star-la-victoria-berlin.svg" alt="" class="dish-star" width="339" height="339" />'
    SEP_STAR = '<img src="../assets/svg/icons/icon-star-2-la-victoria-berlin.svg" alt="" class="sep-icon" width="125" height="125" loading="lazy">'
    SEP_ROSE = '<img src="../assets/svg/icons/icon-rose-2-la-victoria-berlin.svg" alt="" class="sep-icon" width="198" height="167" loading="lazy">'
    sep = "\n          ".join([SEP_STAR, SEP_ROSE, SEP_STAR, SEP_ROSE, SEP_STAR, SEP_ROSE, SEP_STAR])
    story = "\n".join(f'          <p class="story-body">{esc(p)}</p>' for p in d["story"])
    reels = "\n".join(
        f'''        <figure>
          <video class="ab-video" controls playsinline preload="none" poster="../assets/videos/{stem}-poster.jpg" aria-label="{esc(d[key])}" width="720" height="1280">
            <source src="../assets/videos/{stem}.mp4" type="video/mp4">
          </video>
          <figcaption>{esc(d[key])}</figcaption>
        </figure>''' for stem, key, _, _ in REELS)
    main = f'''<main id="\\1" class="about">

    <section class="ab-hero">
      <div class="ab-title-row">
        {STAR}
        <h1>{esc(d["h1"])}</h1>
        {STAR}
      </div>
      <div class="hero-rule"></div>
      <p class="hero-sub">{esc(d["kicker"]).upper()}</p>
      <div class="hero-rule"></div>
      <p class="hero-tagline">{esc(d["lead"])}</p>
    </section>

    <section class="story-section">
      <div class="story-inner">
        <div class="story-text-col">
          <p class="story-label">{esc(d["team_label"])}</p>
          <h2 class="story-title">{esc(d["names"]).upper()}</h2>
{story}
        </div>
        <figure class="ab-photo-col">
          <picture>
            <source type="image/webp" srcset="../assets/images/{IMG}-sm.webp 500w, ../assets/images/{IMG}-md.webp 1000w, ../assets/images/{IMG}.webp 1600w" sizes="(max-width: 768px) 100vw, 50vw">
            <img src="../assets/images/{IMG}-md.jpg" srcset="../assets/images/{IMG}-sm.jpg 500w, ../assets/images/{IMG}-md.jpg 1000w, ../assets/images/{IMG}.jpg 1600w" sizes="(max-width: 768px) 100vw, 50vw" alt="{esc(d["photo_alt"])}" width="1600" height="2000">
          </picture>
          <figcaption>{esc(d["photo_caption"])}</figcaption>
        </figure>
      </div>
    </section>

    <section class="ab-reels">
      <p class="story-label">{esc(d["reels_label"])}</p>
      <div class="ab-reels-grid">
{reels}
      </div>
      <p class="ab-reels-credit">{esc(d["reels_credit"])} · <a href="{REELS[0][3]}" target="_blank" rel="nofollow noopener">{esc(d["reels_link"])}</a></p>
    </section>

    <section class="ab-quote">
      <blockquote>{esc(d["quote"])}</blockquote>
      <div class="ab-sep" aria-hidden="true">
          {sep}
      </div>
    </section>

    <section class="ab-team">
      <div class="sanguches-header">
        <h2 class="sanguches-title">{esc(d["team_title"])}</h2>
      </div>
      <div class="ab-team-grid">
        <div class="ab-team-media">
          <video class="ab-video" controls playsinline preload="none" poster="../assets/videos/{VID}-poster.jpg" aria-label="{esc(d["video_label"])}" width="720" height="1280">
            <source src="../assets/videos/{VID}.mp4" type="video/mp4">
          </video>
        </div>
        <div class="ab-team-body">
          <div class="dish-name-row">
            {STAR}
            <h3 class="dish-name">{esc(d["angelo_name"]).upper()}</h3>
            {STAR}
          </div>
          <p class="dish-subtitle">{esc(d["angelo_role"])}</p>
          <p class="dish-desc">{esc(d["angelo_text"])}</p>
        </div>
      </div>
      <div class="faq-cta">
        <p>{esc(d["cta_text"])}</p>
        <a href="menu">{esc(d["cta_button"])}</a>
      </div>
    </section>

    </main>'''
    t = sub1(r'(?:\n\s*<!--[^\n]*-->)?\s*<main id="([^"]+)"[^>]*>.*?</main>',
             lambda m: "\n\n    " + main.replace("\\1", m.group(1)), t, re.S)

    (ROOT / f"{lang}/about.html").write_text(t)
    print(f"✓ {lang}/about.html")


if __name__ == "__main__":
    for lang in LANGS:
        build(lang)
