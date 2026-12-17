// Tiny, privacy-friendly click counter for the Christmas voucher (modal + bottom bar).
//
//   GET  /go/gutschein?src=modal-50&lang=de  → counts the click, 302 to Bon-bon
//   POST /go/seen?lang=de                    → counts one modal impression (204)
//   GET  /go/stats                           → totals per link
//
// Counters live in Abacus (abacus.jasoncameron.dev), a free counting service that needs
// no account or configuration. Only this server talks to it — the visitor's browser
// never does — and only a counter name is sent: no IP, no user agent, no cookies.
// If Abacus is down the visitor is still redirected; the click is simply not counted.
// Abacus rate-limits per IP (and Cloudflare shares egress IPs), so each event is a
// single counter hit, retried once on 429, and the stats page reads only 7 counters.
//
// The numbers are not secret (this repository is public), so /go/stats is open but
// kept out of search engines (noindex + robots.txt).

const VOUCHER_URL = "https://www.bon-bon.de/gutschein/la-victoria/";
const COUNTER_API = "https://abacus.jasoncameron.dev";
const NAMESPACE = "lavictoria-berlin-gutschein";

const CLICK_SOURCES = ["modal-cta", "modal-25", "modal-50", "modal-75", "modal-100", "bar"];
const RETRY_LIMIT_MS = 20_000; // waitUntil work must finish within 30 s

/** Adds one to a counter; on "429 Too many requests" waits as told and tries once more. */
async function hit(key) {
  const url = `${COUNTER_API}/hit/${NAMESPACE}/${key}`;
  const response = await fetch(url);
  if (response.status !== 429) return;
  const { error = "" } = await response.json().catch(() => ({}));
  const seconds = Number.parseFloat(error.match(/([\d.]+)s/)?.[1] ?? "10");
  await new Promise((resolve) => setTimeout(resolve, Math.min(seconds * 1000 + 250, RETRY_LIMIT_MS)));
  await fetch(url);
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
function count(context, key) {
  context.waitUntil(hit(key).catch(() => {}));
}

/** @param {any} context */
function handleVoucher(context) {
  const source = new URL(context.request.url).searchParams.get("src");
  if (CLICK_SOURCES.includes(source)) count(context, `total-${source}`);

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
    count(context, "total-modal-view");
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

/** @param {number} part @param {number} whole */
function percent(part, whole) {
  return whole ? `${((part / whole) * 100).toFixed(1)} %` : "–";
}

async function handleStats() {
  const [sources, views] = await Promise.all([
    Promise.all(CLICK_SOURCES.map(async (s) => [s, await read(`total-${s}`)])),
    read("total-modal-view"),
  ]);

  const barClicks = sources.find(([s]) => s === "bar")[1];
  const modalClicks = sources.filter(([s]) => s !== "bar").reduce((sum, [, n]) => sum + n, 0);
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
  return new Response("Not found", { status: 404 });
}
