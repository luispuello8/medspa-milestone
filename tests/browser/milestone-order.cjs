// Build 162: My Milestone opens on a milestone, with the four milestones as tabs above it.
// Build 137: inside a milestone the page reads in one order. A founder opens My Milestone, opens a milestone, and
// sees its name as the title, her one next step with what to do and one filled button, then quieter rows for what
// follows. No dropdowns. The text levels step down in size, in two typefaces only. Tapping a step opens its sheet,
// which reads in the same order.
//   MM_TEST_STAGING=1  run on https://test.medspamilestone.com
//   ENGINE=webkit      a Safari-engine phone (iPhone 13) instead of a Chrome-engine one (375 x 812)
//   SHOTS=<folder>     save screenshots
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const engine = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium';
const shots = process.env.SHOTS || '';

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const {G, K, D} = f;
  // Mid-plan: her menu is sealed, one suite is being compared, two Space steps are done.
  let plan = f.lockedMenu();
  plan = G.setSpace(plan, 's1', {name: 'Suite A', rent: 1450});
  plan = G.choose(plan, K, 'dec:space-type', K.decisions.find(d => d.id === 'dec:space-type').options[0].id, D);
  plan = G.setStep(plan, K, 'step:space-needs', true, D);
  const browser = engine === 'webkit' ? await pw.webkit.launch() : await pw.chromium.launch({channel: process.env.PW_CHANNEL || undefined});
  const context = await browser.newContext(engine === 'webkit' ? {...pw.devices['iPhone 13'], reducedMotion: 'reduce'} : {viewport: {width: 375, height: 812}, hasTouch: true, reducedMotion: 'reduce'});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(live ? 15000 : 8000);
  if (shots) fs.mkdirSync(shots, {recursive: true});
  const shot = async name => { if (shots) { await page.waitForTimeout(300); await page.screenshot({path: path.join(shots, 'order-' + engine + '-' + name + '.png')}); } };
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
    await page.locator('nav [data-v=milestone]').click();
    await page.locator('.cx-tile[data-id=business]').waitFor();
    await shot('1-all-milestones');

    for (const id of ['business', 'space', 'vendors', 'digital']) {
      await page.locator('.cx-tile[data-id=' + id + ']').click();
      const chapter = page.locator('.mt-chapter');
      await chapter.waitFor();
      // What the engine says about this milestone: its name, its count, its one next step and what follows.
      const want = await page.evaluate(id => {
        const g = MMCompanionHost.guide(), tile = g.tiles.find(t => t.id === id), ch = MMConnected.G.journeyChapter(g, id);
        const item = g.roadmap.items.find(i => i.id === ch.now.step);
        const required = r => g.roadmap.items.find(i => i.id === r.id)?.required !== false, open = ['ready', 'waiting', 'later'].flatMap(k => ch.steps[k]).filter(r => r.id !== ch.now.step);
        return {label: tile.label, n: ch.n, open: tile.open, step: ch.now.step, title: item.title, how: item.how, cta: ch.now.cta,
          rest: open.filter(required).map(r => r.id), optional: open.filter(r => !required(r)).map(r => r.id), done: ch.steps.done.length,
          meta: Object.fromEntries(open.map(r => [r.id, g.sheet.tasks[r.id]?.meta || '']))};
      }, id);
      // Build 162 (the founder's "22 Master Questions" prototype): the four milestones are tabs above the page and
      // this one is pressed; each step card carries the engine's short line; optional steps fold under Optional.
      assert.equal(await page.locator('.mt-pillars .mt-pillar').count(), 4);
      assert.equal(await page.locator('.mt-pillar[aria-pressed=true]').getAttribute('data-id'), id);
      const chips = await chapter.locator('.mt-group .mt-row').evaluateAll(rows => rows.map(r => [r.querySelector('.cx-row-main').dataset.v, r.querySelector('.mt-format')?.textContent || '']));
      for (const [step, chip] of chips) assert.equal(chip, want.meta[step], step);
      assert.equal(await chapter.locator('.mt-optional').count(), want.optional.length ? 1 : 0);
      assert.deepEqual(await chapter.locator('.mt-optional .cx-row-main').evaluateAll(list => list.map(b => b.dataset.v)), want.optional);
      // 1. Where she is: the milestone's own name is the page title. The tab name and the plan count step aside.
      assert.equal((await chapter.locator('.mt-head .mt-kicker').innerText()).trim().toLowerCase(), 'milestone ' + want.n);
      assert.equal((await page.locator('#stage h1, .cx-page h1').allInnerTexts()).join('|'), want.label, 'one page title, the milestone');
      assert.equal((await chapter.locator('.mt-head .mt-meta').innerText()).trim(), want.open + (want.open === 1 ? ' step left' : ' steps left'));
      assert.equal(await page.locator('.cx-page .le-count').count(), 0);
      assert.equal(await page.locator('.cx-page .cx-segments').count(), 1, 'the view switch (Launch milestones, Service Safety) stays above');
      // 2. Her one next step: label, title, what to do, one filled button. It is the engine's step.
      const step = chapter.locator('.mt-step');
      assert.equal(await step.count(), 1);
      assert.equal((await step.locator('.mt-kicker').innerText()).trim().toLowerCase(), 'your next step');
      assert.equal((await step.locator('h2').innerText()).trim(), want.title);
      if (want.how) assert.equal((await step.locator('.mt-lead').innerText()).trim(), want.how);
      const filled = page.locator('.cx-page .cx-button.primary');
      assert.equal(await filled.count(), 1, 'one filled button on the page');
      assert.equal((await filled.innerText()).trim(), want.cta);
      assert.equal(await filled.getAttribute('data-v'), want.step);
      // 3. What follows: every other open step once, in the engine's order, as quiet rows. No dropdowns, no pills.
      const rows = await chapter.locator('.mt-group .cx-row-main').evaluateAll(list => list.map(b => b.dataset.v));
      assert.deepEqual(rows, want.rest);
      assert.equal(await chapter.locator('select').count(), 0, 'no dropdowns');
      assert.equal(await chapter.locator('.cx-week').count(), 0);
      assert.equal(await chapter.locator('.mt-done').count(), want.done ? 1 : 0);
      // The levels step down: title, step title, what to do, a row, a note. Labels are small capitals.
      const title = await type('.mt-head h1'), stepTitle = await type('.mt-step h2'), row = await type('.mt-group .cx-row-text strong'), note = await type('.mt-head .mt-meta'), label = await type('.mt-step .mt-kicker');
      const lead = want.how ? await type('.mt-step .mt-lead') : {size: 16, face: 'Inter'};
      assert(title.size > stepTitle.size && stepTitle.size > lead.size && lead.size > row.size && row.size > note.size && note.size > label.size, JSON.stringify({title, stepTitle, lead, row, note, label}));
      assert(label.caps && label.weight >= 700);
      assert.equal(title.face, 'Playfair Display'); assert.equal(stepTitle.face, 'Playfair Display');
      const faces = await chapter.evaluate(root => { const out = new Set(), w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.nodeValue.trim()) continue; const el = n.parentElement, r = el.getBoundingClientRect(); if (r.width && r.height) out.add(getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim()); }
        return [...out].sort(); });
      assert.deepEqual(faces, ['Inter', 'Playfair Display'], 'two typefaces only');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'no sideways scroll');
      if (id === 'business' || id === 'space') await shot('2-' + id);
    }

    // Tapping a row opens that step's sheet, in one order. Since Build 151 that is the task sheet standard
    // (docs/contracts/task-sheet-standard.md): the quiet chapter line, the title, then what to do, then the foot with
    // at most one filled button (none until she answers or a site is given; "Done" once she has answered).
    await page.locator('.cx-tile[data-id=business]').click();
    const second = page.locator('.mt-chapter .mt-group .cx-row-main').first();
    const id = await second.getAttribute('data-v');
    const item = await page.evaluate(id => { const i = MMConnected.G.milestoneItem(MMCompanionHost.guide(), id); return {title: i.title, how: i.how, tile: i.tileLabel}; }, id);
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
    console.log('milestone-order (' + engine + (live ? ', live' : '') + '): four milestones and a step sheet read in one order');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
