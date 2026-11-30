/**
 * fetch-reviews.js — paste into the DevTools console of YOUR normal Chrome.
 * (Google blocks sign-in in automated browsers and hides reviews when signed
 *  out, so this runs in the browser you're already logged into.)
 *
 * 1. Open the La Victoria listing on Google Maps (hl=es), click "Reseñas",
 *    sort by "Más recientes".
 * 2. DevTools (Cmd+Opt+J) → paste this whole file → Enter. Wait for "DONE".
 *    It scrolls to the last review, expands "Más", shows "Ver original",
 *    and copies the reviews HTML to the clipboard.
 * 3. Terminal:
 *      pbpaste > /tmp/lv-reviews.html
 *      node scripts/tools/parse-reviews.js /tmp/lv-reviews.html > /tmp/lv-reviews.json
 */
(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const feed = document.querySelector('div.jftiEf')?.closest('div.m6QErb.DxyBCb');
  if (!feed) return console.error('Open the "Reseñas" tab first.');

  let last = -1, stable = 0;
  while (stable < 4) {
    feed.scrollTo(0, feed.scrollHeight);
    await sleep(1500);
    const n = feed.querySelectorAll('div.jftiEf').length;
    stable = n === last ? stable + 1 : 0;
    last = n;
    console.log('reviews loaded:', n);
  }

  const clickAll = sel => feed.querySelectorAll(sel).forEach(b => b.click());
  clickAll('button.w8nwRe');                                   // "Más"
  [...feed.querySelectorAll('button')]
    .filter(b => /Ver original/i.test(b.innerText)).forEach(b => b.click());
  await sleep(2000);
  clickAll('button.w8nwRe');                                   // "Más" again on originals
  await sleep(1000);

  copy(feed.outerHTML);
  console.log(`DONE: ${last} reviews copied to clipboard → pbpaste > /tmp/lv-reviews.html`);
})();
