// Tiny, privacy-friendly click counter for the Christmas voucher (modal + bottom bar).
//
//   GET  /go/gutschein?src=modal-50&lang=de  → counts the click, 302 to Bon-bon
//   POST /go/seen?lang=de                    → counts one modal impression (204)
//   GET  /go/stats                           → totals, by language and the last 14 days
//
// Counters live in Abacus (abacus.jasoncameron.dev), a free counting service that needs
// no account or configuration. Only this server talks to it — the visitor's browser
// never does — and only a counter name is sent: no IP, no user agent, no cookies.
// If Abacus is down the visitor is still redirected; the click is simply not counted.
//
// The numbers are not secret (this repository is public), so /go/stats is open but
// kept out of search engines (noindex + robots.txt).

const VOUCHER_URL = "https://www.bon-bon.de/gutschein/la-victoria/";
const COUNTER_API = "https://abacus.jasoncameron.dev";
const NAMESPACE = "lavictoria-berlin-gutschein";

const CLICK_SOURCES = ["modal-cta", "modal-25", "modal-50", "modal-75", "modal-100", "bar"];
const LANGUAGES = ["de", "en", "es", "fr", "it"];
// Cloudflare allows 50 outgoing requests per request on the free plan; the stats page
// reads 7 totals + 6 languages + 2 per day, so 14 days stay safely below that.
const STATS_DAYS = 14;

/** A date in Berlin as YYYYMMDD. */
function berlinDay(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" })
    .format(date)
    .replaceAll("-", "");
}

/** @param {URL} url */
function languageOf(url) {
  const lang = url.searchParams.get("lang");
  return LANGUAGES.includes(lang) ? lang : "other";
}

/** @param {string} key */
async function hit(key) {
  await fetch(`${COUNTER_API}/hit/${NAMESPACE}/${key}`);
}

/** @param {string} key @returns {Promise<number>} 0 when the counter does not exist yet */
async function read(key) {
  try {
    const response = await fetch(`${COUNTER_API}/get/${NAMESPACE}/${key}`);
    if (!response.ok) return 0;
    const { value } = await response.json();
    return Number(value) || 0;
  } catch {
    return 0;
  }
}

/** Counts in the background, so the visitor never waits for the counter service. */
function count(context, keys) {
  context.waitUntil(Promise.all(keys.map(hit)).catch(() => {}));
}

/** @param {any} context */
function handleVoucher(context) {
  const url = new URL(context.request.url);
  const source = url.searchParams.get("src");
  if (CLICK_SOURCES.includes(source)) {
    count(context, [
      `total-${source}`,
      `day-${berlinDay()}-clicks`,
      `lang-${languageOf(url)}-clicks`,
    ]);
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: VOUCHER_URL,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

/** @param {any} context */
function handleSeen(context) {
  if (context.request.method === "POST") {
    count(context, ["total-modal-view", `day-${berlinDay()}-views`]);
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

/** @param {number} part @param {number} whole */
function percent(part, whole) {
  return whole ? `${((part / whole) * 100).toFixed(1)} %` : "–";
}

async function handleStats() {
  const days = Array.from({ length: STATS_DAYS }, (_, i) =>
    berlinDay(new Date(Date.now() - i * 86_400_000)),
  );

  const [sources, views, languages, perDay] = await Promise.all([
    Promise.all(CLICK_SOURCES.map(async (s) => [s, await read(`total-${s}`)])),
    read("total-modal-view"),
    Promise.all([...LANGUAGES, "other"].map(async (l) => [l, await read(`lang-${l}-clicks`)])),
    Promise.all(
      days.map(async (d) => [d, await read(`day-${d}-clicks`), await read(`day-${d}-views`)]),
    ),
  ]);

  const barClicks = sources.find(([s]) => s === "bar")[1];
  const modalClicks = sources.filter(([s]) => s !== "bar").reduce((sum, [, n]) => sum + n, 0);
  const formatDay = (d) => `${d.slice(6, 8)}.${d.slice(4, 6)}.`;
  const rows = (pairs) => pairs.map(([label, n]) => `<tr><th>${label}</th><td>${n}</td></tr>`).join("");

  const html = `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8">
<meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Gutschein-Klicks</title>
<style>body{font:16px/1.45 system-ui,sans-serif;margin:1.25rem;color:#1d1d1b;max-width:32rem}
h2{margin:1.6rem 0 .5rem;font-size:1.05rem}table{border-collapse:collapse;width:100%}
th,td{border-bottom:1px solid #e5e5e5;padding:.4rem .3rem;text-align:right}th{text-align:left;font-weight:500}
.big{font-size:2.2rem;font-weight:800;margin:.2rem 0}.muted{color:#666}</style>
</head><body>
<h1>Gutschein-Klicks</h1>
<p class="big">${modalClicks + barClicks}</p>
<p>Klicks gesamt · Modal: ${modalClicks} von ${views} Aufrufen (${percent(modalClicks, views)}) · Leiste unten: ${barClicks}</p>
<h2>Wo geklickt</h2><table>${rows(sources)}</table>
<h2>Sprache der Seite</h2><table>${rows(languages)}</table>
<h2>Letzte ${STATS_DAYS} Tage</h2>
<table><tr><th>Tag</th><td>Klicks</td><td>Modal-Aufrufe</td></tr>
${perDay.map(([d, c, v]) => `<tr><th>${formatDay(d)}</th><td>${c}</td><td>${v}</td></tr>`).join("")}</table>
<p class="muted">Zählt seit dem 17.12.2026. Gleichzeitige Klicks können selten als einer zählen.</p>
</body></html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

/** @param {any} context */
export function onRequest(context) {
  const path = context.params.path ?? [];
  const route = Array.isArray(path) ? path.join("/") : path;

  if (route === "gutschein") return handleVoucher(context);
  if (route === "seen") return handleSeen(context);
  if (route === "stats") return handleStats();
  if (route === "debug-counter") {
    return (async () => {
      const out = [];
      for (const u of [`${COUNTER_API}/hit/${NAMESPACE}/debug-test`, `${COUNTER_API}/get/${NAMESPACE}/debug-test`, `${COUNTER_API}/get/${NAMESPACE}/total-modal-view`]) {
        try { const r = await fetch(u); out.push(`${r.status} ${u} ${(await r.text()).slice(0, 200)}`); } catch (e) { out.push(`ERR ${u} ${e}`); }
      }
      return new Response(out.join("\n"), { headers: { "Cache-Control": "no-store" } });
    })();
  }
  return new Response("Not found", { status: 404 });
}
