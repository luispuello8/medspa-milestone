// Build 164, the filter standard (Lu: "we have to standardize menu"). Every category row shows at most three pills,
// whole and on one line; the chosen one always shows; the rest, with counts, open from the sliders button at the end.
// Opening inventory's have / need filter lives inside that list, so the sheet has one row.
// Run against the companion assets with Chrome or PW_ENGINE=webkit.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const root = path.resolve(__dirname, '../../public');
const origin = 'https://studio.test';
const build = require('../../release-manifest.json').builds[0].build;

async function check(browser, width, fixture) {
  const page = await browser.newPage({viewport: {width, height: 820}, hasTouch: width < 760, isMobile: width < 760, reducedMotion: 'reduce'});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(6500);
  await page.clock.setFixedTime(new Date(fixture.D + 'T17:00:00Z'));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === '/build.json') return route.fulfill({json: {build, environment: 'test', label: 'Test', deployedAt: fixture.D}});
    const file = path.join(root, url.pathname === '/companion' ? 'companion.html' : url.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? route.fulfill({path: file}) : route.fulfill({status: 404, body: ''});
  });
  const top = () => page.locator('.c-layer.is-open').last();
  const row = label => page.locator('[data-category-filter][aria-label="' + label + '"]:visible').last();
  // The row's rule, read from the page: at most three pills, the chosen one among them, nothing past the edge,
  // and a filter button exactly when a choice is left out (or a second filter lives in the list).
  const rule = async (label, where) => {
    const r = await row(label).evaluate(el => {
      const pills = Array.from(el.querySelectorAll(':scope > button:not(.cf-more)'));
      const shown = pills.filter(b => !b.hidden), box = el.getBoundingClientRect();
      return {
        shown: shown.map(b => b.textContent.trim()), total: pills.length,
        chosen: pills.find(b => b.getAttribute('aria-pressed') === 'true')?.textContent.trim(),
        icon: !!el.querySelector(':scope > .cf-more'), extra: !!document.querySelector('[data-filter-into="' + el.getAttribute('aria-label') + '"]'),
        inside: [...shown, ...el.querySelectorAll(':scope > .cf-more')].every(b => { const r = b.getBoundingClientRect(); return r.left >= box.left - 1 && r.right <= box.right + 1 && r.right <= innerWidth + 1; }),
        oneLine: new Set(shown.map(b => Math.round(b.getBoundingClientRect().top))).size <= 1,
        whole: shown.every(b => b.scrollWidth <= b.clientWidth + 1)};
    });
    assert.ok(r.shown.length >= 1 && r.shown.length <= 3, where + ': ' + r.shown.length + ' pills');
    assert.ok(r.shown.includes(r.chosen), where + ': the chosen pill shows');
    assert.ok(r.inside && r.oneLine && r.whole, where + ': pills whole, on one line, inside the row');
    assert.equal(r.icon, r.extra || r.shown.length < r.total, where + ': filter button only when something is behind it');
    return r;
  };
  // Choose from the list behind the filter button; the choice takes a place on the row and keeps focus.
  const choose = async (label, name, where) => {
    await row(label).locator('.cf-more').click();
    const list = page.locator('.cf-pop');
    await list.waitFor();
    assert.equal(await row(label).locator('.cf-more').getAttribute('aria-expanded'), 'true');
    await list.getByRole('button', {name: new RegExp('^' + name)}).first().click();
    await list.waitFor({state: 'detached'});
    const r = await rule(label, where);
    assert.equal(r.chosen, name, where + ': chosen');
    return r;
  };
  try {
    await page.goto(origin + '/companion?sample=1');
    await page.locator('nav [data-v=services]').waitFor();
    await page.evaluate(({plan, answers}) => {
      const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify({...sample, guide: plan, answers}));
    }, {plan: fixture.lockedMenu(), answers: fixture.A({owned: ['linens']})});
    await page.reload();

    // My Menu: four categories, so one waits behind the button; choosing it moves it onto the row.
    await page.locator('nav [data-menu-slot]').click();
    const menu = 'Filter menu by category';
    const before = await rule(menu, 'My Menu');
    assert.ok(before.icon && before.total === 4);
    await choose(menu, 'Packages', 'My Menu, Packages');
    await page.waitForFunction(() => document.activeElement?.textContent.trim() === 'Packages', null, {timeout: 2000});   // focus on the chosen pill
    await row(menu).getByRole('button', {name: 'All', exact: true}).click();

    // Money: six categories on To open, with counts in the list; Escape closes the list and returns focus.
    await page.locator('nav [data-v=money]').click();
    const costs = 'Filter costs by category';
    await rule(costs, 'Money, To open');
    await row(costs).locator('.cf-more').click();
    const counts = await page.locator('.cf-pop .cf-option small').allInnerTexts();
    assert.ok(counts.length >= 4 && counts.every(n => /^\d+$/.test(n)), 'every category has a count: ' + counts);
    await page.keyboard.press('Escape');
    await page.locator('.cf-pop').waitFor({state: 'detached'});
    assert.ok(await row(costs).locator('.cf-more').evaluate(el => el === document.activeElement), 'focus back on the button');
    await choose(costs, 'You already own', 'Money, You already own');
    assert.equal(await page.locator('.ml-group').count(), 1);
    // A tap outside closes the list.
    await row(costs).locator('.cf-more').click();
    await page.locator('.ml-summary').click({position: {x: 5, y: 5}});
    await page.locator('.cf-pop').waitFor({state: 'detached'});
    await page.locator('.ml-tabs [data-id=monthly]').click();
    await rule(costs, 'Money, Monthly');

    // Build 182: My Suite's three parts are the three Where you stand tiles (each with its count), not a filter row.
    await page.locator('nav [data-v=suite]').click();
    assert.equal(await page.locator('#stage [data-category-filter][aria-label="My Suite"]').count(), 0);
    assert.deepEqual(await page.locator('#stage .su-tile strong').allInnerTexts(), ['Safety', 'Inventory', 'Suppliers']);
    // Opening inventory (My Suite, Inventory): one row; the have / need filter sits in the list, and the button says
    // when it is on.
    await page.locator('[data-cx=suitePane][data-id=inventory]').click();
    const stock = page.locator('#stage [data-suite-inventory]');
    await stock.locator('.oi-views').waitFor();
    assert.equal(await stock.locator('[data-category-filter]:visible').count(), 1, 'one filter row in the list');
    const inv = await rule('Show', 'Opening inventory');
    assert.equal(inv.shown[0], 'All');
    await row('Show').locator('.cf-more').click();
    await page.locator('.cf-pop').getByRole('button', {name: 'Still need', exact: true}).click();
    await page.locator('.cf-pop').waitFor({state: 'detached'});
    assert.equal(await row('Show').locator('.cf-more.is-on').count(), 1, 'the button shows a filter is on');
    assert.ok(await stock.locator('.oi-row').count() > 0);
    assert.equal(await stock.locator('.oi-row', {hasText: 'I own this'}).count(), 0, 'Still need hides what she owns');
    await choose('Show', 'Opening products', 'Opening inventory, products');
    // The row starts at the page's edge, like every other row on the page (no bleed past the left margin).
    const edges = await page.evaluate(() => [document.querySelector('#stage [data-suite-inventory] .oi-views').getBoundingClientRect().left, document.querySelector('#stage .su-tiles').getBoundingClientRect().left]);
    assert.ok(Math.abs(edges[0] - edges[1]) <= 1, 'inventory row lines up with the page: ' + edges);

    // Service Safety's three views fit on one row with no button.
    await page.locator('[data-cx=suitePane][data-id=safety]').click();
    await page.locator('#stage').getByText('Practice records and notes', {exact: true}).click();
    const safety = await rule('Safety views', 'Safety views');
    assert.deepEqual(safety.shown, ['To check', 'All', 'My notes']);
    assert.ok(!safety.icon);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
    assert.deepEqual(errors, []);
    console.log(width + 'px passed: My Menu, Money, Opening inventory and Safety rows follow the filter standard');
  } finally { await page.close(); }
}
(async () => {
  const engine = process.env.PW_ENGINE || 'chromium';
  const browser = await playwright[engine].launch(engine === 'chromium' ? {channel: process.env.PW_CHANNEL || 'chrome'} : {});
  try {
    const fixture = await import('../fixtures/connected-lib.mjs');
    for (const width of [320, 375, 390, 1280]) await check(browser, width, fixture);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
