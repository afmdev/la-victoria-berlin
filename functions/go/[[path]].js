// Tiny, privacy-friendly click counter for the Christmas voucher (modal + bottom bar).
//
//   GET  /go/gutschein?src=modal-50&lang=de  → counts the click, 302 to Bon-bon
//   POST /go/seen?lang=de                    → counts one modal impression (204)
//   GET  /go/stats?key=…                     → totals and the last 30 days, as a table
//
// Only counters are stored: no IP, no user agent, no cookies, nothing per person.
// Storage is the Cloudflare KV namespace "lv-clicks", bound to the Pages project
// (production) as CLICKS. Without that binding the links still work — the click is
// simply not counted. The stats page needs the STATS_KEY secret (set on the project)
// and stays closed while it is unset.

const VOUCHER_URL = "https://www.bon-bon.de/gutschein/la-victoria/";
const SOURCES = ["modal-cta", "modal-25", "modal-50", "modal-75", "modal-100", "bar", "modal-view"];
const LANGUAGES = ["de", "en", "es", "fr", "it"];
// The Christmas campaign: the counter went live on 17 Dec, and scripts/xmas.js switches
// the modal and bar off on 7 Jan (after Heilige Drei Könige, 6 Jan).
const CAMPAIGN_FIRST_DAY = "2026-12-17";
const CAMPAIGN_LAST_DAY = "2027-01-06";

/** Today's date in Berlin as YYYY-MM-DD (the en-CA locale formats exactly that way). */
function berlinDay(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(date);
}

/**
 * Campaign days up to today (or the last campaign day), newest first, as YYYY-MM-DD.
 * Day strings are compared and stepped in UTC, which is safe for plain calendar dates.
 */
function campaignDaysSoFar() {
  const today = berlinDay();
  const last = today < CAMPAIGN_LAST_DAY ? today : CAMPAIGN_LAST_DAY;
  const days = [];
  for (let d = new Date(`${CAMPAIGN_FIRST_DAY}T12:00:00Z`); ; d.setUTCDate(d.getUTCDate() + 1)) {
    const day = d.toISOString().slice(0, 10);
    if (day > last) break;
    days.push(day);
  }
  return days.reverse();
}

/** @param {URLSearchParams} params */
function pickLanguage(params) {
  const lang = params.get("lang");
  return LANGUAGES.includes(lang) ? lang : "other";
}

/**
 * Adds one to each key. KV has no atomic increment, so two clicks in the same
 * instant can count as one — fine for a rough "how many people click" number.
 * @param {KVNamespace} kv
 * @param {string[]} keys
 */
async function increment(kv, keys) {
  await Promise.all(
    keys.map(async (key) => {
      const current = Number.parseInt((await kv.get(key)) ?? "0", 10) || 0;
      await kv.put(key, String(current + 1));
    }),
  );
}

/** @param {any} context @param {string} source */
function count(context, source) {
  const kv = context.env.CLICKS;
  if (!kv) return;
  const lang = pickLanguage(new URL(context.request.url).searchParams);
  const day = berlinDay();
  // waitUntil: the visitor is redirected right away, the write finishes in the background
  context.waitUntil(
    increment(kv, [`total:${source}`, `day:${day}:${source}`, `lang:${lang}:${source}`]).catch(
      () => {},
    ),
  );
}

/** @param {any} context */
function handleVoucher(context) {
  const source = new URL(context.request.url).searchParams.get("src");
  if (SOURCES.includes(source) && source !== "modal-view") count(context, source);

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
  if (context.request.method === "POST") count(context, "modal-view");
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

/** @param {string} value */
function escapeHtml(value) {
  return value.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}

/** @param {any} context */
async function handleStats(context) {
  const { env, request } = context;
  const key = new URL(request.url).searchParams.get("key");
  if (!env.STATS_KEY || key !== env.STATS_KEY) return new Response("Not found", { status: 404 });
  if (!env.CLICKS) return new Response("KV binding CLICKS is missing", { status: 500 });

  const read = async (k) => Number.parseInt((await env.CLICKS.get(k)) ?? "0", 10) || 0;

  const totals = await Promise.all(SOURCES.map(async (s) => [s, await read(`total:${s}`)]));
  const byLanguage = await Promise.all(
    [...LANGUAGES, "other"].map(async (lang) => [
      lang,
      await Promise.all(SOURCES.map((s) => read(`lang:${lang}:${s}`))),
    ]),
  );
  const days = campaignDaysSoFar();
  const byDay = await Promise.all(
    days.map(async (day) => [day, await Promise.all(SOURCES.map((s) => read(`day:${day}:${s}`)))]),
  );

  const countOf = (source) => totals.find(([s]) => s === source)[1];
  const views = countOf("modal-view");
  const barClicks = countOf("bar");
  const modalClicks = totals
    .filter(([s]) => s.startsWith("modal-") && s !== "modal-view")
    .reduce((sum, [, n]) => sum + n, 0);
  const rate = views ? `${((modalClicks / views) * 100).toFixed(1)} %` : "–";

  const head = `<tr><th></th>${SOURCES.map((s) => `<th>${s}</th>`).join("")}</tr>`;
  const row = (label, values) =>
    `<tr><th>${escapeHtml(label)}</th>${values.map((n) => `<td>${n}</td>`).join("")}</tr>`;

  const html = `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8">
<meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Gutschein-Klicks</title>
<style>body{font:15px/1.4 system-ui,sans-serif;margin:1.5rem;color:#1d1d1b}table{border-collapse:collapse;margin:0 0 2rem}
th,td{border:1px solid #ddd;padding:.35rem .6rem;text-align:right}th:first-child{text-align:left}.big{font-size:1.6rem;font-weight:700}</style>
</head><body>
<h1>Gutschein-Klicks</h1>
<p class="big">${modalClicks + barClicks} Klicks gesamt</p>
<p>Modal: ${views} Aufrufe, ${modalClicks} Klicks (${rate}) · Leiste unten: ${barClicks} Klicks</p>
<h2>Gesamt</h2><table>${head}${row("gesamt", totals.map(([, n]) => n))}</table>
<h2>Nach Sprache</h2><table>${head}${byLanguage.map(([l, v]) => row(l, v)).join("")}</table>
<h2>Pro Tag (Kampagne 17.12. – 06.01.)</h2><table>${head}${byDay.map(([d, v]) => row(d, v)).join("")}</table>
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
  if (route === "stats") return handleStats(context);
  return new Response("Not found", { status: 404 });
}
