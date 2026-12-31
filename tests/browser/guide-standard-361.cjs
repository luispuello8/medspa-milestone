// Build 361: guides 001 to 013 at the blog standard, in a real browser at 375 px (and the page width at 320 and 1280).
// Needs the preview server: PORT=4359 MM_ASK=1 node scripts/preview-server.mjs
// Run: PLAYWRIGHT_MODULE=<folder>/node_modules/playwright-core node tests/browser/guide-standard-361.cjs [origin] [folder for pictures]
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const V = require('../../content/media/videos.json'), origin = process.argv[2] || 'http://localhost:4359', shots = process.argv[3] || '';
const CATCH = "(function(){var rec=function(n,d){(window.__ev=window.__ev||[]).push([n,d||{}])};Object.defineProperty(window,'mmTrack',{get:function(){return rec},set:function(){}})})()";
let bad = 0, n = 0; const ok = (c, what) => { n++; if (!c) { bad++; console.log('FAIL ' + what); } };
const USE = {
  'suite-compare': async d => { await d.locator('input').first().fill('1250.5'); await d.locator('input').first().press('Tab'); },
  'facial-basket': async d => { await d.locator('[data-in]').first().click(); },
  'rent-cover': async d => { await d.locator('[data-unit="month"]').click(); },
  'lease-exit': async d => { await d.locator('[data-num="months"]').fill('5'); await d.locator('[data-num="months"]').press('Tab'); },
  'left-over': async d => { await d.locator('[data-num="cost"]').fill('600'); await d.locator('[data-num="cost"]').press('Tab'); },
  'my-line': async (d, tag) => {
    const f = d.locator('[data-word]'), k = await f.count();
    if (!k) { const b = d.locator('[data-pick]'); await b.nth(1).click(); ok(await d.locator('[data-pick-say]:visible').count() === 1, tag + 'one tap, one step'); await b.first().click(); ok(await d.locator('[data-pick-say]:visible').count() === 1 && await b.nth(1).getAttribute('aria-pressed') === 'false', tag + 'a second tap replaces it'); ok((await b.first().boundingBox()).height >= 44, tag + 'easy to tap'); return; }
    for (let i = 0; i < k; i++) { ok(await d.locator('[data-done]:visible').count() === 0, tag + 'no takeaway before she is done'); await f.nth(i).fill('zebra ' + i); await f.nth(i).press('Tab'); }
    ok((await d.locator('[data-line]').innerText()).includes('zebra ' + (k - 1)), tag + 'her words fill the sentence');
  }
};
(async () => {
  const b = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge' });
  const one = async ([id, v]) => {
    const tag = id.slice(5) + ' ', errors = [];
    const ctx = await b.newContext({ viewport: { width: 375, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await ctx.addInitScript(CATCH);
    const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
    const res = await p.goto(origin + '/guides/' + v.guide, { waitUntil: 'load' }); ok(res.status() === 200, tag + 'opens');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), tag + 'no sideways scroll at 375');
    ok(await p.locator('.g-video').count() === 1, tag + 'one film');
    if (await p.locator('.g-answer').count()) ok(await p.evaluate(() => document.querySelector('.g-answer').nextElementSibling === document.querySelector('.g-video')), tag + 'film right under the short answer');
    const pic = p.locator('.g-figure img').first(); await pic.scrollIntoViewIfNeeded(); await p.waitForFunction(() => { const i = document.querySelector('.g-figure img'); return i.complete && i.naturalWidth > 0; }, null, { timeout: 8000 }).catch(() => {});
    ok(await pic.evaluate(i => i.naturalWidth > 0 && i.alt.length > 20 && i.getBoundingClientRect().right <= innerWidth), tag + 'the photo loads and is described');
    const d = p.locator('.g-demo[data-demo]:not([data-demo="app-steps"]):not([data-demo="suite-tour"])').first();
    const contrast = l => l.evaluate(e => { const lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, s = getComputedStyle(e), a = lum(s.color), b = lum(s.backgroundColor); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); });
    if (await d.count()) { const kind = await d.getAttribute('data-demo'); ok(await d.locator('[data-done]:visible').count() === 0, tag + 'takeaway waits'); await USE[kind](d, tag); ok(await d.locator('[data-done]:visible').count() === 1, tag + kind + ' ends with a takeaway'); ok(await contrast(d.locator('[data-done]')) >= 4.5, tag + 'the takeaway can be read');
      ok(await d.evaluate(x => [...x.querySelectorAll('*')].every(e => e.getBoundingClientRect().right <= innerWidth + 1)), tag + 'the exercise fits');
      const sent = await p.evaluate(() => JSON.stringify(window.__ev || [])); ok(!/zebra|1250|"600"/.test(sent), tag + 'nothing she typed is sent'); ok(sent.includes('"demo_start"'), tag + 'using it is counted');
      if (shots) { await d.evaluate(x => window.scrollBy(0, x.getBoundingClientRect().top - 60)); await p.waitForTimeout(150); await p.screenshot({ path: shots + '/' + id.slice(5) + ' exercise.png' }); } }
    const next = await p.locator('.g-next li').count(), seen = await p.locator('.g-next li:visible').count(); ok(id === 'film-011' ? next === 0 : next >= 3 && seen === next, tag + 'next steps: ' + seen + ' of ' + next);
    for (const href of await p.locator('.g-answer a[href^="#"]').evaluateAll(a => a.map(x => x.getAttribute('href')))) ok(await p.evaluate(h => !!document.getElementById(h.slice(1)), href), tag + 'jump ' + href);
    if (shots) { await p.evaluate(() => window.scrollTo(0, 0)); await p.screenshot({ path: shots + '/' + id.slice(5) + ' top.png' }); if (await p.locator('.g-answer').count()) await p.evaluate(() => window.scrollBy(0, document.querySelector('.g-answer').getBoundingClientRect().top - 60)); await p.waitForTimeout(200); await p.screenshot({ path: shots + '/' + id.slice(5) + ' answer and film.png' }); }
    for (const w of [320, 1280]) { await p.setViewportSize({ width: w, height: 800 }); await p.waitForTimeout(60); ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), tag + 'no sideways scroll at ' + w); }
    ok(!errors.length, tag + 'no page errors ' + errors.join(' | ')); await ctx.close();
  };
  const list = Object.entries(V); for (let i = 0; i < list.length; i += 5) await Promise.all(list.slice(i, i + 5).map(one));
  await b.close(); console.log(bad ? bad + ' OF ' + n + ' CHECKS FAILED' : 'All ' + n + ' checks passed.'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAIL', e); process.exit(2); });
