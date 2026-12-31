// Build 363: drafts 019 to 022 in a real browser. Usage as guide-standard-361.cjs: node tests/browser/guide-drafts-363.cjs [origin] [folder for pictures]
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const origin = process.argv[2] || 'http://localhost:4359', shots = process.argv[3] || '';
const CATCH = "(function(){var rec=function(n,d){(window.__ev=window.__ev||[]).push([n,d||{}])};Object.defineProperty(window,'mmTrack',{get:function(){return rec},set:function(){}})})()";
let bad = 0, n = 0; const ok = (c, w) => { n++; if (!c) { bad++; console.log('FAIL ' + w); } };
const USE = {
  'one-room-suite-monthly-bills': async d => { await d.locator('[data-unit="month"]').click(); },
  'open-without-expensive-machines': async d => { await d.locator('[data-pick]').nth(1).click(); ok(await d.locator('[data-pick-say]:visible').count() === 1, 'one tap, one step'); },
  '90-days-to-opening-day': async d => {
    ok((await d.locator('[data-back="90"]').innerText()) === 'Sunday, January 3', 'example dates');
    await d.locator('[data-day]').fill('2028-03-15'); ok((await d.locator('[data-back="0"]').innerText()) === 'Wednesday, March 15' && (await d.locator('[data-back="30"]').innerText()) === 'Monday, February 14', 'her dates follow'); ok(/days from today/.test(await d.locator('[data-day-line]').innerText()), 'how far away it is');
  },
  'ready-to-go-solo-10-questions': async d => {
    const q = d.locator('[data-ten]'); for (let i = 0; i < 10; i++) { ok(await d.locator('[data-done]:visible').count() === 0, 'waits for all ten'); const b = q.nth(i).locator('[data-ans="' + (i % 3 ? 'yes' : 'not') + '"]'); if (!i) ok((await b.boundingBox()).height >= 44, 'easy to tap'); await b.click(); }
    ok(await d.locator('[data-ten-say]:visible').count() === 4, 'a step under each not yet'); ok((await d.locator('[data-ten-line]').innerText()).startsWith('6 yes. 4 not yet.'), 'the count');
    await q.nth(0).locator('[data-ans="yes"]').click(); ok(await d.locator('[data-ten-say]:visible').count() === 3 && (await d.locator('[data-ten-line]').innerText()).startsWith('7 yes. 3 not yet.'), 'she can change her mind');
  }
};
(async () => {
  const b = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge' });
  await Promise.all(Object.keys(USE).map(async slug => {
    const errors = [], ctx = await b.newContext({ viewport: { width: 375, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await ctx.addInitScript(CATCH);
    const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
    ok((await p.goto(origin + '/guides/' + slug + '?preview=1', { waitUntil: 'load' })).status() === 200, slug + ' opens in preview');
    const d = p.locator('.g-demo').first(); ok(await d.locator('[data-done]:visible').count() === 0, slug + ' takeaway waits'); await USE[slug](d); ok(await d.locator('[data-done]:visible').count() === 1, slug + ' takeaway shows');
    ok(!/2028|"not"|"yes"/.test(await p.evaluate(() => JSON.stringify(window.__ev || []))), slug + ' nothing she picked is sent');
    for (const img of await p.locator('main img').all()) { await img.scrollIntoViewIfNeeded().catch(() => {}); }
    await p.waitForTimeout(500); ok(await p.evaluate(() => [...document.querySelectorAll('.g-figure img,.g-app img')].every(i => i.naturalWidth > 0)), slug + ' pictures load');
    ok(await p.evaluate(() => [...document.querySelectorAll('.g-table-wrap')].every(t => t.scrollWidth <= t.clientWidth + 1)), slug + ' tables fit a phone');
    if (shots) { await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: shots + '/' + slug + '.png', fullPage: true }); await d.screenshot({ path: shots + '/' + slug + ' exercise.png' }); }
    for (const w of [320, 375, 1280]) { await p.setViewportSize({ width: w, height: 800 }); await p.waitForTimeout(60); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), slug + ' no sideways scroll at ' + w); }
    ok(!errors.length, slug + ' ' + errors.join(' | ')); await ctx.close();
  }));
  await b.close(); console.log(bad ? bad + ' OF ' + n + ' FAILED' : 'All ' + n + ' checks passed.'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAIL', e); process.exit(2); });
