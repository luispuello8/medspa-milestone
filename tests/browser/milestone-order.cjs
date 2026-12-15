// Build 165: My Milestone retired into My Road. A milestone is a candle on the dial; tapping it shows every step of
// that milestone under Today's plan, in the engine's order: the step Ember starts with first (Up next), then the
// other open steps once each as quiet rows with + Today, optional steps folded under Optional, finished ones under
// Done. Tapping a step opens its sheet, which reads in one order.
// (History: Build 162 opened My Milestone on a milestone with tabs above it; Build 137 read a milestone in one order.)
//   MM_TEST_STAGING=1  run on https://test.medspamilestone.com
//   ENGINE=webkit      a Safari-engine phone (iPhone 13) instead of a Chrome-engine one (375 x 812)
//   MM_WIDTH=1280      page width (default 375); MM_SHOT_DIR=<folder> (or SHOTS) saves screenshots
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const R = require('./lib/road.cjs');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const engine = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium';
const shots = process.env.MM_SHOT_DIR || process.env.SHOTS || '';
const W = Number(process.env.MM_WIDTH || 375);

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const {G, K, D} = f;
  // Mid-plan: her menu is sealed, one suite is being compared, two Space steps are done.
  let plan = f.lockedMenu();
  plan = G.setSpace(plan, 's1', {name: 'Suite A', rent: 1450});
  plan = G.choose(plan, K, 'dec:space-type', K.decisions.find(d => d.id === 'dec:space-type').options[0].id, D);
  plan = G.setStep(plan, K, 'step:space-needs', true, D);
  const browser = engine === 'webkit' ? await pw.webkit.launch() : await pw.chromium.launch({channel: process.env.PW_CHANNEL || undefined});
  const context = await browser.newContext(engine === 'webkit' ? {...pw.devices['iPhone 13'], reducedMotion: 'reduce'} : {viewport: {width: W, height: 812}, hasTouch: true, reducedMotion: 'reduce'});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(live ? 15000 : 8000);
  if (shots) fs.mkdirSync(shots, {recursive: true});
  const shot = async name => { if (shots) { await page.waitForTimeout(300); await page.screenshot({path: path.join(shots, 'order-' + engine + '-' + name + '-' + W + '.png')}); } };
  // The size, weight and typeface a piece of text is really drawn in.
  const type = sel => page.locator(sel).first().evaluate(el => { const s = getComputedStyle(el); return {size: parseFloat(s.fontSize), weight: Number(s.fontWeight), face: s.fontFamily.split(',')[0].replace(/["']/g, '').trim(), caps: s.textTransform === 'uppercase'}; });
  try {
    await page.clock.setFixedTime(new Date(D + 'T15:00:00Z'));
    if (!live) await page.route('**/*', r => {
      const u = new URL(r.request().url());
      if (u.hostname !== 'studio.test') return /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) ? r.continue() : r.abort();
      if (u.pathname === '/build.json') return r.fulfill({json: {}});
      const file = path.join(assets, u.pathname === '/companion' ? 'companion.html' : u.pathname);
      return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
    });
    await page.goto((live ? 'https://test.medspamilestone.com' : 'https://studio.test') + '/companion?sample=1');
    await page.locator('nav [data-v=services]').waitFor();
    await page.evaluate(({plan, answers}) => {
      const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify({...sample, firstName: 'Ruby', guide: plan, answers}));
    }, {plan, answers: f.A()});
    await page.reload();
    await R.road(page);
    await page.locator('.hs-dial').waitFor();
    await shot('1-road');

    for (const id of ['business', 'space', 'vendors', 'digital']) {
      const chapter = await R.chapter(page, id);
      // What the engine says about this milestone: its name, its count, the step Ember starts with and what follows.
      const want = await page.evaluate(id => {
        const g = MMCompanionHost.guide(), tile = g.tiles.find(t => t.id === id), ch = MMConnected.G.journeyChapter(g, id);
        const required = r => g.roadmap.items.find(i => i.id === r.id)?.required !== false;
        const now = ch.steps.ready.some(r => r.id === ch.now?.step) ? ch.now.step : (ch.steps.ready.find(required) || {}).id;
        const ready = ch.steps.ready.slice().sort((a, b) => (b.id === now) - (a.id === now));
        const open = [...ready, ...ch.steps.waiting, ...ch.steps.later];
        return {label: tile.label, n: ch.n, left: Math.max(0, ch.total - ch.done), lit: ch.state === 'lit', now, all: open.map(r => r.id),
          rows: open.filter(required).map(r => r.id), optional: open.filter(r => !required(r)).map(r => r.id), done: ch.steps.done.length, short: ch.label,
          title: now ? g.roadmap.items.find(i => i.id === now).title : '',
          meta: Object.fromEntries(ch.steps.ready.map(r => [r.id, g.sheet.tasks[r.id]?.meta || (r.minutes ? 'About ' + r.minutes + ' min' : '')]))};
      }, id);
      // Build 181: the card shows two candles (the lit ones under Completed); this one's steps are under it.
      assert.equal(await page.locator('.hs-dial .hs-pillar').count(), await page.evaluate(() => Math.min(2, 7 - MMCompanionHost.guide().homeJourney.lit)));
      assert.equal(await page.locator('.mr-chapter').getAttribute('data-chapter'), id);
      // 1. Where she is: the milestone's number and name head its steps, with what is left. The page has one title,
      // My Road, for screen readers (no header repeating the tab name).
      assert.equal((await chapter.locator('header h2').innerText()).trim(), String(want.n).padStart(2, '0') + ' · ' + want.label);
      assert.equal((await page.locator('#stage h1').allInnerTexts()).join('|'), 'My Road');
      assert.equal((await chapter.locator('header .mr-left').innerText()).trim(), want.lit ? 'Lit ✓' : want.left + ' left');
      // 2. The step Ember starts with leads the list and says Up next.
      const first = chapter.locator(':scope > .mr-tasks > .mr-task').first();
      if (want.now && want.rows[0] === want.now) {
        assert.equal(await first.locator('[data-act=week-item]').getAttribute('data-v'), want.now);
        assert.equal((await first.locator('.mr-next').innerText()).trim().toLowerCase(), 'up next');
        assert.equal((await first.locator('strong').innerText()).trim(), want.title);
      }
      assert.equal(await chapter.locator('.mr-next').count(), want.now && want.rows.includes(want.now) ? 1 : 0, 'one Up next');
      // 3. What follows: every open step once, in the engine's order, as quiet rows. No dropdowns.
      const rows = await chapter.locator(':scope > .mr-tasks [data-act=week-item]').evaluateAll(list => list.map(b => b.dataset.v));
      assert.deepEqual(rows, want.rows);
      assert.equal(await chapter.locator('.mr-fold:not(.mr-done)').count(), want.optional.length ? 1 : 0);
      assert.deepEqual(await chapter.locator('.mr-fold:not(.mr-done) [data-act=week-item]').evaluateAll(list => list.map(b => b.dataset.v)), want.optional);
      assert.equal(new Set([...rows, ...want.optional]).size, want.all.length, 'every open step once');
      // Each ready step carries the engine's short line (a decision, about 15 minutes).
      const lines = await chapter.locator(':scope > .mr-tasks > .mr-task.is-ready').evaluateAll(list => list.map(r => [r.querySelector('[data-act=week-item]').dataset.v, r.querySelector('small span:not(.mr-next)')?.textContent || '']));
      for (const [step, line] of lines) assert.equal(line, want.meta[step], step);
      assert.equal(await chapter.locator('select').count(), 0, 'no dropdowns');
      assert.equal(await chapter.locator('.cx-week').count(), 0);
      assert.equal(await chapter.locator('.mr-done').count(), want.done ? 1 : 0);
      if (want.done) assert.equal((await chapter.locator('.mr-done > summary').innerText()).trim(), 'Done in ' + want.short + ' (' + want.done + ')');
      // The levels step down: the milestone's name, a step's title, its line, the Up next label in small capitals.
      const title = await type('.mr-chapter > header h2');
      if (rows.length) {
        const row = await type('.mr-chapter > .mr-tasks .mr-task-open strong'), note = await type('.mr-chapter > .mr-tasks .mr-task-open small span:not(.mr-next)');
        assert(title.size > row.size && row.size > note.size, JSON.stringify({title, row, note}));
        if (await chapter.locator('.mr-next').count()) {
          const label = await type('.mr-chapter .mr-next');
          assert(note.size > label.size && label.caps && label.weight >= 700, JSON.stringify({note, label}));
        }
      }
      // The house pair (CLAUDE.md): Cormorant heads the milestone, Plus Jakarta draws the rest.
      assert.equal(title.face, 'Floating Cormorant');
      const faces = await chapter.evaluate(root => { const out = new Set(), w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.nodeValue.trim()) continue; const el = n.parentElement, r = el.getBoundingClientRect(); if (r.width && r.height) out.add(getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim()); }
        return [...out].sort(); });
      // Two typefaces only.
      assert.deepEqual(faces, ['Floating Cormorant', 'Floating Jakarta']);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'no sideways scroll');
      if (id === 'business' || id === 'space') await shot('2-' + id);
    }

    // Tapping a row opens that step's sheet, in one order. Since Build 151 that is the task sheet standard
    // (docs/contracts/task-sheet-standard.md): the quiet chapter line, the title, then what to do, then the foot with
    // at most one filled button (none until she answers or a site is given; "Done" once she has answered).
    await R.chapter(page, 'business');
    // Builds 277 and 278: the business name and registration steps (and the domain steps) open My Workspace, not the
    // standard sheet, so the second step that opens the standard sheet is the one read here.
    const ids = await page.locator('.mr-chapter > .mr-tasks [data-act=week-item]').evaluateAll(list => list.map(b => b.dataset.v));
    const standard = await page.evaluate(ids => { const g = MMCompanionHost.guide(); return ids.filter(i => MMConnected.supportsTaskSheet(g.sheet.tasks[i]) && !MMConnected.businessAvailable(i, g) && !MMConnected.domainAvailable(i, g)); }, ids);
    assert.ok(standard.length >= 2, 'two steps open the standard sheet: ' + JSON.stringify(ids));
    const id = standard[1], second = page.locator('.mr-chapter > .mr-tasks [data-act=week-item][data-v="' + id + '"]');
    const item = await page.evaluate(id => { const i = MMConnected.G.milestoneItem(MMCompanionHost.guide(), id); return {title: i.title, how: MMCompanionHost.guide().sheet.tasks[id].ember, tile: i.tileLabel}; }, id);
    // The line under the title is Ember's one line from the engine's sheet (sheet.tasks[id].ember), the band of the sheet standard.
    await second.click();
    const sheet = page.locator('.task-contract-sheet.is-open');
    await sheet.waitFor();
    assert.equal(await page.locator('.c-layer.is-open').count(), 1, 'one sheet');
    assert.equal((await sheet.locator('.cx-sheet-head h2').innerText()).trim(), item.title);
    assert.match(await sheet.locator('.ts-chap').innerText(), new RegExp(item.tile.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
    const how = sheet.locator('.ts-body p', {hasText: item.how}).first();
    if (item.how) assert.equal((await how.innerText()).trim(), item.how);
    // Reading order on the page: chapter line, title, what to do, foot.
    const order = await sheet.evaluate((el, how) => {
      const at = x => x ? x.getBoundingClientRect().top : NaN;
      const lead = [...el.querySelectorAll('.ts-body p')].find(p => p.textContent.trim() === how);
      return [at(el.querySelector('.ts-chap')), at(el.querySelector('.cx-sheet-head h2')), how ? at(lead) : NaN, at(el.querySelector('.ts-foot'))].filter(n => !Number.isNaN(n));
    }, item.how);
    assert.deepEqual(order, [...order].sort((a, b) => a - b), 'chapter line, title, what to do, foot');
    const filled = () => sheet.locator('.primary').count();
    assert.ok(await filled() <= 1, 'at most one filled button');
    assert.equal(await filled(), await sheet.locator('.ts-foot .primary').count(), 'the filled button is in the foot');
    const sheetTitle = await sheet.locator('.cx-sheet-head h2').evaluate(el => ({size: parseFloat(getComputedStyle(el).fontSize), face: getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim()}));
    const sheetLead = item.how ? await how.evaluate(el => parseFloat(getComputedStyle(el).fontSize)) : 0, sheetNote = await sheet.locator('.ts-chap').evaluate(el => parseFloat(getComputedStyle(el).fontSize));
    assert.equal(sheetTitle.face, 'Floating Cormorant', 'the display face of the task sheet standard');
    assert(sheetTitle.size > sheetLead && sheetTitle.size > sheetNote, JSON.stringify({sheetTitle, sheetLead, sheetNote}));
    // Once she answers, the one filled button is "Done", in the foot.
    const yes = sheet.locator('[data-ts=answer][data-value=yes]');
    if (await yes.count()) {
      await yes.click();
      assert.equal(await filled(), 1, 'one filled button once she has answered');
      assert.equal((await sheet.locator('.ts-foot .primary').innerText()).trim(), 'Done');
    }
    await shot('3-step-sheet');
    assert.deepEqual(errors, []);
    console.log('milestone-order (' + engine + (live ? ', live' : '') + '): four candles on My Road and a step sheet read in one order');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
