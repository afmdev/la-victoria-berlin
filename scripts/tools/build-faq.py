#!/usr/bin/env python3
"""build-faq.py — generates <lang>/faq.html for de/en/es/fr/it.

Source of truth for the texts: data/faq/faq.<lang>.json (edit there, then re-run).
Template: <lang>/menu.html (head, nav, footer, analytics), so the FAQ page always
matches the rest of the site. Idempotent.

    python3 scripts/tools/build-faq.py
    python3 scripts/tools/inline-css.py     # only if styles/site.css changed
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LANGS = ["de", "en", "es", "fr", "it"]
BASE = "https://www.lavictoria.berlin"


def esc(s):
    return html.escape(s, quote=True)


def plain(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s))).strip()


def sub1(pattern, repl, s, flags=0, count=1):
    out, n = re.subn(pattern, repl, s, count=count, flags=flags)
    if n == 0:
        raise SystemExit(f"build-faq: pattern not found: {pattern[:70]}")
    return out


def build(lang):
    d = json.loads((ROOT / f"data/faq/faq.{lang}.json").read_text())
    t = (ROOT / f"{lang}/menu.html").read_text()
    url = f"{BASE}/{lang}/faq"

    # ── head ───────────────────────────────────────────────────────────
    title, desc = esc(d["title"]), esc(d["description"])
    t = sub1(r"<title>.*?</title>", lambda m: f"<title>{title}</title>", t, re.S)
    for attr in ('name="description"', 'property="og:description"', 'name="twitter:description"'):
        t = sub1(rf'(<meta {attr} content=")[^"]*(")', lambda m: m.group(1) + desc + m.group(2), t)
    for attr in ('property="og:title"', 'name="twitter:title"'):
        t = sub1(rf'(<meta {attr} content=")[^"]*(")', lambda m: m.group(1) + title + m.group(2), t)
    t = sub1(r'(<meta property="og:url" content=")[^"]*(")', lambda m: m.group(1) + url + m.group(2), t)
    t = sub1(r'(<link rel="(?:canonical|alternate)"[^>]*href="[^"]*/)menu(")', r"\1faq\2", t, count=0)
    # page-specific <style> of the menu page is not needed here
    t = sub1(r"\n\s*<style>.*?</style>", "", t, re.S)

    crumbs = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": d["home_label"], "item": f"{BASE}/{lang}/"},
            {"@type": "ListItem", "position": 2, "name": d["h1"], "item": url},
        ],
    }
    faq = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "@id": url + "#faq",
        "url": url,
        "inLanguage": lang,
        "name": d["h1"],
        "isPartOf": {"@id": f"{BASE}/#website"},
        "about": {"@id": f"{BASE}/#restaurant"},
        "mainEntity": [
            {"@type": "Question", "name": it["q"],
             "acceptedAnswer": {"@type": "Answer", "text": plain(it["a"])}}
            for sec in d["sections"] for it in sec["items"]
        ],
    }
    ld = "".join(
        '\n    <script type="application/ld+json">\n'
        + json.dumps(obj, ensure_ascii=False, indent=2).replace("</", "<\\/")
        + "\n    </script>"
        for obj in (faq, crumbs)
    )
    t = re.sub(r'\s*<script type="application/ld\+json">.*?</script>', "", t, flags=re.S)
    t = sub1(r"\n\s*</head>", lambda m: ld + "\n  </head>", t)

    # ── nav: we are on /faq now, the menu is another page ───────────────
    t = sub1(r'<a href="#menu">', '<a href="menu">', t)
    t = sub1(r'<a href="faq">', '<a href="faq" aria-current="page">', t)
    # the menu page hides its own link in the mobile menu (de has a comment there) → add it back
    t = sub1(r'(?:\n\s*<!--[^\n]*-->)?\n(\s*)(<a href="\./#story" class="mobile-menu-link">)',
             lambda m: f'\n{m.group(1)}<a href="menu" class="mobile-menu-link">{d["menu_label"]}</a>\n{m.group(1)}{m.group(2)}', t)
    t = sub1(r'\n\s*<a href="faq" class="mobile-menu-link">[^\n]*', "", t)   # no self-link in the mobile menu
    t = sub1(r'(<li><a href="\.\./[a-z]{2}/)menu(")', r"\1faq\2", t, count=0)

    # ── main ───────────────────────────────────────────────────────────
    toc = "\n".join(f'          <li><a href="#{s["id"]}">{esc(s["title"])}</a></li>' for s in d["sections"])
    body = []
    for s in d["sections"]:
        body.append(f'\n        <h2 id="{s["id"]}">{esc(s["title"])}</h2>')
        for it in s["items"]:
            body.append(
                '        <details class="faq-item">\n'
                f'          <summary><h3>{esc(it["q"])}</h3></summary>\n'
                f'          <p class="faq-answer">{it["a"]}</p>\n'
                "        </details>"
            )
    main = f'''<main id="\\1" class="faq">
      <div class="faq-inner">
        <p class="faq-kicker">{esc(d["kicker"])}</p>
        <h1>{esc(d["h1"])}</h1>
        <p class="faq-lead">{esc(d["lead"])}</p>
        <nav aria-label="{esc(d["toc_label"])}">
          <ul class="faq-toc">
{toc}
          </ul>
        </nav>
{chr(10).join(body)}

        <div class="faq-cta">
          <p>{esc(d["cta_text"])}</p>
          <a href="menu">{esc(d["cta_button"])}</a>
        </div>
      </div>
    </main>'''
    t = sub1(r'(?:\n\s*<!--[^\n]*-->)?\s*<main id="([^"]+)"[^>]*>.*?</main>',
             lambda m: "\n\n    " + main.replace("\\1", m.group(1)), t, re.S)

    (ROOT / f"{lang}/faq.html").write_text(t)
    n = sum(len(s["items"]) for s in d["sections"])
    print(f"✓ {lang}/faq.html  ({n} questions)")


if __name__ == "__main__":
    for lang in LANGS:
        build(lang)
