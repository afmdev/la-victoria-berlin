// Root "/" → server-side 302 to the visitor's language folder.
//
// Why a Function and not the old JS redirect in /index.html: Google rendered
// that page, followed the script to /en/ (Googlebot reports en-US) and flagged
// "/" as "Duplicate, Google chose different canonical than user". A real HTTP
// redirect makes "/" a plain redirector ("Page with redirect" in Search Console),
// which is exactly what the hreflang x-default on "/" expects.
//
// Crawlers send no Accept-Language, so they always land on the default (/de/).
// No cookies are used — the site promises none (see /datenschutz).

const SUPPORTED_LANGUAGES = ["de", "en", "es", "fr", "it"];
const DEFAULT_LANGUAGE = "de";

/**
 * Picks the best supported language from an Accept-Language header,
 * honouring q-values (e.g. "es-PE,es;q=0.9,en;q=0.8" → "es").
 * @param {string | null} header
 * @returns {string}
 */
export function pickLanguage(header) {
  if (!header) return DEFAULT_LANGUAGE;

  const ranked = header
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const qParam = params.find((p) => p.trim().startsWith("q="));
      const quality = qParam ? Number.parseFloat(qParam.trim().slice(2)) : 1;
      return {
        code: tag.slice(0, 2).toLowerCase(),
        quality: Number.isNaN(quality) ? 0 : quality,
        index,
      };
    })
    .filter(({ quality }) => quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index);

  return ranked.find(({ code }) => SUPPORTED_LANGUAGES.includes(code))?.code ?? DEFAULT_LANGUAGE;
}

/** @param {{ request: Request }} context */
export function onRequest({ request }) {
  const language = pickLanguage(request.headers.get("Accept-Language"));
  const target = new URL(`/${language}/`, request.url);

  return new Response(null, {
    status: 302,
    headers: {
      Location: target.href,
      // the answer depends on the header → no shared caching of one language for everyone
      Vary: "Accept-Language",
      "Cache-Control": "private, no-store",
    },
  });
}
