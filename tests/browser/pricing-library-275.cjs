// Build 275 browser walk: the pricing page and the Decision Library index, at 375, 768 and 1280 px.
// Starts its own small server: /guides* comes from the Worker's guides code with test rules (?preview=1 shows
// drafts), every other address is a file in public/. Nothing else needs to be running.
// Run: PLAYWRIGHT_MODULE=<folder>/node_modules/playwright-core PW_CHANNEL=msedge node tests/browser/pricing-library-275.cjs
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');

const repo = path.join(__dirname, '../..'), pub = path.join(repo, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

async function serve() {
  const { handleGuides, isGuidePath } = await import(pathToFileURL(path.join(repo, 'server/guides.mjs')).href);
  const env = { PLAN_ORIGIN: 'https://test.medspamilestone.com', ASSETS: { fetch: async () => new Response('not found', { status: 404 }) } };
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    try {
      if (url.pathname === '/mm-analytics.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(''); }
      if (isGuidePath(url.pathname)) {
        const r = await handleGuides(new Request(url, { method: req.method }), env, url);
        res.writeHead(r.status, Object.fromEntries(r.headers));
        return res.end(Buffer.from(await r.arrayBuffer()));
      }
      let file = path.join(pub, decodeURIComponent(url.pathname));
      if (!path.extname(file)) file += '.html';
      if (!file.startsWith(pub) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(fs.readFileSync(file));
    } catch (e) { res.writeHead(500); res.end(String(e && e.stack || e)); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  return { server, origin: 'http://127.0.0.1:' + server.address().port };
}

const facts = page => page.evaluate(async () => {
  for (let y = 0; y < document.documentElement.scrollHeight; y += 400) { scrollTo(0, y); await new Promise(r => setTimeout(r, 80)); }
  // The swipe row on a phone: bring each screen into view once, so its lazy picture loads.
  for (const row of document.querySelectorAll('.screens')) { for (let x = 0; x <= row.scrollWidth; x += 200) { row.scrollLeft = x; await new Promise(r => setTimeout(r, 80)); } row.scrollLeft = 0; }
  scrollTo(0, 0);
  await Promise.race([Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))), new Promise(r => setTimeout(r, 5000))]);
  return {
    overflow: document.documentElement.scrollWidth - innerWidth,
    h1: document.querySelectorAll('h1').length,
    broken: [...document.images].filter(i => !i.naturalWidth).map(i => i.getAttribute('src')),
    unsized: [...document.images].filter(i => !i.getAttribute('width') || !i.getAttribute('height') || !i.hasAttribute('alt')).map(i => i.getAttribute('src')),
    small: [...document.querySelectorAll('a.btn, a.buy, a.g-btn, a.g-buy, summary, .g-topics a')].filter(b => { const r = b.getBoundingClientRect(); return r.width && r.height < 40; }).map(b => b.textContent.trim().slice(0, 30))
  };
});

(async () => {
  const { server, origin } = await serve();
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge' });
  try {
    for (const width of [375, 768, 1280]) {
      const mobile = width < 760;
      const page = await browser.newPage({ viewport: { width, height: mobile ? 760 : 900 }, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + new URL(r.url()).pathname); });

      /* ---- the pricing page ---- */
      await page.goto(origin + '/pricing?src=ig_bio', { waitUntil: 'networkidle' });
      let f = await facts(page);
      assert.equal(f.overflow, 0, width + ': pricing scrolls sideways');
      assert.equal(f.h1, 1);
      assert.deepEqual(f.broken, [], width + ': pictures that did not load');
      assert.deepEqual(f.unsized, []);
      assert.deepEqual(f.small, [], width + ': tap targets under 40 px');
      // This host does not sell, so every buy button opens the free start and keeps where she came from.
      const buys = await page.$$eval('[data-buy]', l => l.map(a => a.getAttribute('href')));
      assert.equal(buys.length, 3);
      for (const h of buys) assert.equal(h, '/assessment?src=ig_bio');
      // On a phone the price comes before the three parts; on a wide screen it sits beside the words.
      const price = await page.locator('.price').boundingBox(), parts = await page.locator('.parts').boundingBox(), words = await page.locator('.hero h2').boundingBox();
      if (width < 900) assert.ok(price.y > words.y && price.y < parts.y, width + ': words, then the price, then the parts');
      else assert.ok(price.x > words.x + words.width / 2 && Math.abs(price.y - words.y) < 200, width + ': the price sits beside the words');
      assert.equal((await page.locator('.price .num b').textContent()).trim(), '89');
      // Build 293: three plans above the bundle. Side by side on a wide screen; stacked on a smaller one, with a jump row.
      const cards = await page.$$eval('.mm-plan', l => l.map(c => { const r = c.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y + scrollY), bottom: Math.round(r.bottom + scrollY) }; }));
      assert.equal(cards.length, 3);
      if (width > 960) assert.ok(cards[0].y === cards[1].y && cards[1].y === cards[2].y && cards[0].bottom === cards[2].bottom && cards[0].x < cards[1].x && cards[1].x < cards[2].x, width + ': three plans side by side, the same height');
      else assert.ok(cards[0].bottom <= cards[1].y && cards[1].bottom <= cards[2].y, width + ': the plans stack');
      assert.equal(await page.locator('.mm-jump').isVisible(), width <= 960, width + ': the jump row');
      assert.match(await page.locator('[data-mm-book]').textContent(), /Request a call by email/);
      assert.equal(await page.locator('[data-mm-book]').getAttribute('href'), 'mailto:support@medspamilestone.com?subject=Medspa%20Milestone%20call%20request');
      const weeks = page.locator('#sprint details');
      await weeks.locator('summary').click();
      assert.notEqual(await weeks.getAttribute('open'), null);
      assert.equal(await weeks.locator('ol li').count(), 4);
      const low = await page.$$eval('.mm-action, .mm-link, .mm-jump a, .mm-plan summary, .mm-questions summary', l => l.filter(b => { const r = b.getBoundingClientRect(); return r.width && r.height < 44; }).map(b => b.textContent.trim().slice(0, 30)));
      assert.deepEqual(low, [], width + ': plan buttons and links under 44 px');
      // "Start with a free call" lands on the call section.
      await page.locator('#partner .mm-action').click();
      await page.waitForFunction(() => { const r = document.querySelector('#book').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
      // The header links show on a wide screen only. Build 276: Guides shows too, since the library always answers.
      assert.equal(await page.locator('.top nav').isVisible(), width >= 760);
      assert.equal(await page.locator('.top nav [data-guides-link]').isVisible(), width >= 760);
      // Questions open and close.
      const second = page.locator('.faq details').nth(1);
      assert.equal(await second.getAttribute('open'), null);
      await second.locator('summary').click();
      assert.notEqual(await second.getAttribute('open'), null);
      assert.match(await second.locator('p').textContent(), /You can keep the files you download\./);
      // The four screens: a swipe row on a phone, four across on a wide screen.
      const row = await page.locator('.screens').evaluate(el => ({ scroll: el.scrollWidth - el.clientWidth, tops: [...el.children].map(c => Math.round(c.getBoundingClientRect().top)) }));
      assert.equal(new Set(row.tops).size, 1, 'the four screens share one row');
      if (width < 900) assert.ok(row.scroll > 100, 'the row swipes'); else assert.ok(row.scroll <= 1, 'all four fit');
      // "Try the app" lands on the demo on the landing page.
      assert.equal(await page.locator('.faq a[data-track=pricing-try]').getAttribute('href'), '/start?src=pricing#try');

      /* ---- the Decision Library has its own walk since five guides went live: tests/browser/guides.cjs (Build 293). ---- */

      await page.goto(origin + '/start', { waitUntil: 'networkidle' });

      // The landing page: Guides and Pricing in the top bar from tablet size up; on a phone they sit in the footer.
      const nav = page.locator('.top-nav');
      assert.equal(await nav.isVisible(), width >= 640, width + ': top bar links');
      if (width >= 640) {
        assert.deepEqual(await nav.locator('a').evaluateAll(as => as.map(a => [a.textContent, a.getAttribute('href')])), [['Guides', '/guides'], ['Pricing', '/pricing']]);
        for (const box of await nav.locator('a').evaluateAll(as => as.map(a => a.getBoundingClientRect().height))) assert.ok(box >= 40, 'a top bar link is at least 40px tall');
        const bar = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(); return { nav: r('.top-nav'), buy: r('#top-buy'), logo: r('.top-logo') }; });
        assert.ok(bar.logo.right < bar.nav.left && bar.nav.right < bar.buy.left, width + ': logo, links, button, with no overlap');
      }
      assert.equal(await page.locator('#lib-foot').isVisible(), true, 'Guides in the footer');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, width + ': no sideways scroll on the landing page');

      assert.deepEqual(errors, [], width + ': page errors');
      await page.close();
      console.log('PASS', width);
    }

    /* ---- Build 293: the smallest phone. The three plans, the call section and the line on the landing page. ---- */
    {
      const small = await browser.newPage({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
      await small.goto(origin + '/pricing', { waitUntil: 'networkidle' });
      assert.equal(await small.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, '320: pricing scrolls sideways');
      const cut = await small.$$eval('.mm-plans *, .mm-book *', l => l.filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1); }).map(e => e.className || e.tagName));
      assert.deepEqual(cut, [], '320: something runs off the screen');
      await small.goto(origin + '/start', { waitUntil: 'networkidle' });
      assert.equal(await small.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, '320: the landing page scrolls sideways');
      const line = small.locator('.mm-support a');
      assert.equal(await line.getAttribute('href'), '/pricing#plans');
      assert.ok((await line.boundingBox()).height >= 44);
      await Promise.all([small.waitForURL(/\/pricing#plans$/), line.click()]);
      await small.close();
      console.log('PASS 320');
    }

    /* ---- a host that sells: the test site's address, answered by this server. Stripe itself is never reached. ---- */
    const page = await browser.newPage({ viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    let checkout = '';
    await page.route('**/*', async r => {
      const u = new URL(r.request().url());
      if (u.hostname === 'buy.stripe.com') { checkout = u.href; return r.fulfill({ status: 200, contentType: 'text/html', body: '<title>checkout</title>' }); }
      if (u.hostname === 'test.medspamilestone.com') {
        const res = await fetch(origin + u.pathname + u.search);
        return r.fulfill({ status: res.status, contentType: res.headers.get('content-type') || 'text/plain', body: Buffer.from(await res.arrayBuffer()) });
      }
      return /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) ? r.continue() : r.abort();
    });
    await page.goto('https://test.medspamilestone.com/pricing?src=reel01', { waitUntil: 'load' });
    await Promise.all([page.waitForURL(/buy\.stripe\.com/), page.locator('.price [data-buy]').click()]);
    assert.match(checkout, /^https:\/\/buy\.stripe\.com\/test_[A-Za-z0-9]+\?client_reference_id=reel01__na_na_p$/, 'pricing: the test checkout, with the source and the device');
    // The landing page shares the same file, and still adds what she picked in the calculator.
    await page.goto('https://test.medspamilestone.com/start?src=reel01', { waitUntil: 'load' });
    checkout = '';
    await Promise.all([page.waitForURL(/buy\.stripe\.com/), page.locator('[data-buy]:visible').first().click()]);
    assert.match(checkout, /^https:\/\/buy\.stripe\.com\/test_[A-Za-z0-9]+\?client_reference_id=reel01__[a-z]+_\d+(-\d+)*_p$/, 'start: the test checkout, with her practice and visits');
    await page.close();
    // And on a host that does not sell, the landing page's buttons open the free start.
    const plain = await browser.newPage({ viewport: { width: 375, height: 760 } });
    await plain.goto(origin + '/start?src=reel01', { waitUntil: 'load' });
    for (const h of await plain.$$eval('[data-buy]', l => l.map(a => a.getAttribute('href')))) assert.equal(h, '/assessment?src=reel01');
    await plain.close();
    console.log('PASS buy buttons');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
