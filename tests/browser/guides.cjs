// Decision Library browser check (Build 207). Opens every guide at 320, 375 and 1280 px and checks: no sideways
// scroll, no script errors, one h1, every image with width, height and alt, the demos answer taps and typing,
// keyboard reach, layout shift and the largest paint. Writes the result to content/guides/qa.json, which the
// editorial status page shows under "Mobile and performance testing".
// Run: PLAYWRIGHT_MODULE=<folder>/node_modules/playwright-core node tests/browser/guides.cjs [origin]
//   origin defaults to the local preview (npm run dev, port 4173); guides are opened with ?preview=1.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const origin = process.argv[2] || 'http://localhost:4173';
const qaFile = path.join(__dirname, '../../content/guides/qa.json');

(async () => {
  const feed = await (await fetch(origin + '/guides/feed.json?preview=1')).json();
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge' });
  const qa = fs.existsSync(qaFile) ? JSON.parse(fs.readFileSync(qaFile, 'utf8')) : {};
  let failed = 0;
  for (const g of feed.guides) {
    const problems = [], notes = [];
    for (const width of [320, 375, 1280]) {
      const mobile = width < 760;
      const page = await browser.newPage({ viewport: { width, height: mobile ? 760 : 900 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error' && !/umami|favicon/i.test(m.text())) errors.push(m.text()); });
      await page.addInitScript(() => {
        window.__cls = 0; window.__lcp = 0;
        new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
        new PerformanceObserver(l => { const e = l.getEntries().pop(); if (e) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
      });
      await page.goto(origin + g.url + '?preview=1', { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      const facts = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - innerWidth,
        h1: document.querySelectorAll('h1').length,
        badImages: [...document.images].filter(i => !i.getAttribute('width') || !i.getAttribute('height') || !i.hasAttribute('alt')).map(i => i.src),
        brokenImages: [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.src),
        smallTargets: [...document.querySelectorAll('.g-body button, .g-final a, .g-buy')].filter(b => { const r = b.getBoundingClientRect(); return r.width && r.height < 32; }).length
      }));
      if (facts.overflow > 0) problems.push(width + ' px: the page scrolls sideways by ' + facts.overflow + ' px');
      if (facts.h1 !== 1) problems.push(width + ' px: ' + facts.h1 + ' h1 headings');
      if (facts.badImages.length) problems.push(width + ' px: images without size or alt: ' + facts.badImages.join(', '));
      if (facts.brokenImages.length) problems.push(width + ' px: images that do not load: ' + facts.brokenImages.join(', '));
      if (facts.smallTargets) problems.push(width + ' px: ' + facts.smallTargets + ' buttons shorter than 32 px');
      // Demos
      if (await page.locator('[data-demo="suite-compare"]').count()) {
        const input = page.locator('[data-demo="suite-compare"] input[data-suite="A"][data-key="equipment"]');
        await input.fill('500');
        await input.press('Tab');
        const out = await page.locator('[data-out="A"]').textContent();
        if (out !== '$8,900') problems.push(width + ' px: suite compare shows ' + out + ' for Suite A, expected $8,900');
        await page.locator('[data-months="12"]').click();
        const verdict = await page.locator('[data-verdict]').textContent();
        if (!/12 months/.test(verdict)) problems.push(width + ' px: the months buttons do not change the result');
      }
      if (await page.locator('[data-demo="suite-tour"]').count()) {
        const chip = page.locator('[data-demo="suite-tour"] [data-tour-answer]').first();
        await chip.focus(); await page.keyboard.press('Enter');
        const count = await page.locator('[data-tour-count]').textContent();
        if (!/^1 of/.test(count)) problems.push(width + ' px: the tour demo does not answer a keyboard Enter');
      }
      if (await page.locator('[data-demo="app-steps"]').count()) {
        const box = page.locator('[data-demo="app-steps"]'), steps = await box.locator('[data-step]').count();
        for (let i = 1; i < steps; i++) {
          if (i === 1) { await box.locator('.g-hot:visible').focus(); await page.keyboard.press('Enter'); } else await box.locator('.g-hot:visible').click();
          await box.locator('[data-pic="' + i + '"]').waitFor({ timeout: 3000 }).catch(() => {});
          if (!await box.locator('[data-pic="' + i + '"] img').evaluate(img => img.checkVisibility() && img.complete && img.naturalWidth > 0)) problems.push(width + ' px: app steps does not move to step ' + (i + 1));
        }
        if (await box.locator('.g-hot:visible').count()) problems.push(width + ' px: the last app step still shows a spot to tap');
      }
      if (await page.locator('[data-demo="facial-basket"]').count()) {
        const box = page.locator('[data-demo="facial-basket"]'), order = () => box.locator('[data-order]').textContent();
        // Build 294: two guides use this demo with their own example bottles, so the numbers are read off the page.
        // In both, the last bottle starts on the later list. Blog 002 starts at $243, Blog 007 at $279.
        const money = t => Number(String(t).replace(/[^0-9.]/g, ''));
        const start = money(await order()), items = await box.locator('.g-item').count();
        const want = { 'professional-skincare-lines-no-minimum-order': 243, 'circadia-vs-face-reality': 279 }[g.slug];
        if (want && start !== want) problems.push(width + ' px: the basket starts at $' + start + ', expected $' + want);
        const first = box.locator('[data-price]').first(), was = money(await first.inputValue());
        await first.fill(String(was + 30)); await first.press('Tab');
        if (money(await order()) !== start + 30) problems.push(width + ' px: a new price gives ' + await order() + ', expected $' + (start + 30));
        const last = box.locator('.g-item').nth(items - 1), later = money(await last.locator('[data-price]').inputValue());
        await last.locator('[data-in="a"]').click();
        if (money(await order()) !== start + 30 + later) problems.push(width + ' px: the later bottle gives ' + await order() + ', expected $' + (start + 30 + later));
        await box.locator('[data-add]').click();
        if (await box.locator('.g-item').count() !== items + 1 || money(await order()) !== start + 30 + later) problems.push(width + ' px: an added product changes the order before she fills it in');
        await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => { window.__copied = t; return Promise.resolve(); } } }));
        await box.locator('[data-copy]').click();
        await page.waitForTimeout(50);
        const said = await page.evaluate(() => window.__copied || '');
        if (!/- Eye cream/.test(said) || /\$/.test(said)) problems.push(width + ' px: the copied list is wrong');
      }
      if (await page.locator('[data-demo="rent-cover"]').count()) {
        const box = page.locator('[data-demo="rent-cover"]'), out = k => box.locator('[data-cover="' + k + '"]').textContent();
        if (await out('rent') !== '17' || await out('all') !== '20') problems.push(width + ' px: rent cover starts at ' + await out('rent') + ' and ' + await out('all'));
        await box.locator('[data-num="price"]').fill('125'); await box.locator('[data-num="price"]').press('Tab');
        if (await out('rent') !== '12') problems.push(width + ' px: a $125 facial gives ' + await out('rent') + ', expected 12');
        await box.locator('[data-unit="month"]').click();
        if (await out('rent') !== '3') problems.push(width + ' px: monthly rent gives ' + await out('rent') + ', expected 3');
        await box.locator('[data-num="price"]').fill('');
        if (await out('rent') !== 'None yet') problems.push(width + ' px: an empty price shows ' + await out('rent'));
      }
      if (await page.locator('[data-demo="lease-exit"]').count()) {
        const box = page.locator('[data-demo="lease-exit"]'), out = k => box.locator('[data-exit="' + k + '"]').textContent();
        if (await out('found') !== '$3,700' || await out('empty') !== '$11,000') problems.push(width + ' px: lease exit starts at ' + await out('found') + ' and ' + await out('empty'));
        await box.locator('[data-num="months"]').fill('4'); await box.locator('[data-num="months"]').press('Tab');
        if (await out('empty') !== '$5,800') problems.push(width + ' px: four months left gives ' + await out('empty') + ', expected $5,800');
      }
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(300);
      const perf = await page.evaluate(() => ({ cls: window.__cls, lcp: window.__lcp }));
      if (perf.cls > 0.1) problems.push(width + ' px: layout shift ' + perf.cls.toFixed(3) + ' (target 0.1 or less)');
      notes.push(width + ' px: shift ' + perf.cls.toFixed(3) + ', largest paint ' + Math.round(perf.lcp) + ' ms');
      if (errors.length) problems.push(width + ' px: script errors: ' + errors.join(' | '));
      await page.close();
    }
    qa[g.slug] = { checked: new Date().toISOString().slice(0, 10), ok: !problems.length, summary: (problems.length ? problems.join('. ') : 'Passed at 320, 375 and 1280 px: no sideways scroll, one h1, sized and described images, demos work by touch and keyboard') + '. ' + notes.join('; ') + '. Local preview, not field data.' };
    console.log((problems.length ? 'FAIL ' : 'ok   ') + g.slug + '\n  ' + qa[g.slug].summary);
    failed += problems.length;
  }
  await browser.close();
  fs.writeFileSync(qaFile, JSON.stringify(qa, null, 2) + '\n');
  process.exit(failed ? 1 : 0);
})();
