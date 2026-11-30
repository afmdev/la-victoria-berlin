#!/usr/bin/env node
const { chromium } = require('/opt/homebrew/lib/node_modules/playwright');
/**
 * fetch-reviews.js — dumps ALL Google Maps reviews (newest first, "Más" expanded,
 * originals instead of Google translations) as HTML for parse-reviews.js.
 *
 * Google hides reviews when signed out and blocks sign-in in Playwright-launched
 * browsers, so this attaches to a NORMAL Chrome you started with a debug port:
 *
 *   open -na "Google Chrome" --args --user-data-dir="$HOME/.cache/lv-maps-chrome" \
 *        --remote-debugging-port=9333 https://accounts.google.com
 *   # sign in once in that window (the profile keeps the session), then:
 *   node scripts/tools/fetch-reviews.js /tmp/lv-reviews.html
 *   node scripts/tools/parse-reviews.js /tmp/lv-reviews.html > /tmp/lv-reviews.json
 *
 * Avatars are self-hosted as assets/avatars/avatar-<md5(reviewer_image_link)[:8]>.png
 */
const fs = require('fs');
const PLACE = 'https://www.google.com/maps/place/La+Victoria/data=!4m6!3m5!1s0x47a85185dd24ce8f:0x864b92ad030b917d!8m2!3d52.5319727!4d13.4117297!16s%2Fg%2F11msmy7d8b?hl=es';
(async () => {
  const b = await chromium.connectOverCDP('http://127.0.0.1:9333');
  const ctx = b.contexts()[0];
  const page = await ctx.newPage();
  await page.goto(PLACE, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(5000);
  const tabs = await page.locator('[role="tab"]').allInnerTexts();
  console.log('tabs:', tabs);
  await page.locator('button[role="tab"]:has-text("Reseñas")').first().click({ timeout: 20000 });
  await page.waitForSelector('div.jftiEf', { timeout: 20000 });
  console.log('total shown:', await page.locator('div.F7nice, div.jANrlb').first().innerText().catch(() => '?'));
  await page.locator('button[aria-label*="Ordenar"]').first().click().catch(() => {});
  await page.waitForTimeout(800);
  await page.locator('[role="menuitemradio"]:has-text("Más recientes")').first().click().catch(() => {});
  await page.waitForTimeout(2500);
  const html = await page.evaluate(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const feed = document.querySelector('div.jftiEf').closest('div.m6QErb.DxyBCb');
    let last = -1, stable = 0;
    while (stable < 5) {
      feed.scrollTo(0, feed.scrollHeight); await sleep(1500);
      const n = feed.querySelectorAll('div.jftiEf').length;
      stable = n === last ? stable + 1 : 0; last = n;
    }
    feed.querySelectorAll('button.w8nwRe').forEach(b => b.click());
    [...feed.querySelectorAll('button')].filter(b => /Ver original/i.test(b.innerText)).forEach(b => b.click());
    await sleep(2500);
    feed.querySelectorAll('button.w8nwRe').forEach(b => b.click());
    await sleep(1000);
    return feed.outerHTML;
  });
  fs.writeFileSync(process.argv[2] || '/tmp/lv-reviews.html', html);
  console.log('blocks:', (html.match(/class="jftiEf/g) || []).length, 'bytes:', html.length);
  await page.close();
  await b.close();
})();
