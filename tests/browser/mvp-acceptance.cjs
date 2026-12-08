// The founder's MVP acceptance walkthrough (the final UI handoff, section 5), through the normal mobile UI.
// A founder who owns towels and is comparing two suites.
//  1. Save Suite B with a provided bed, monthly rent and a pending sink quote. Schedule a landlord callback.
//     Comparing suites leaves Money untouched.
//  2. From Today, swap the callback card for another milestone. Reload: the chosen card stays put and the callback
//     is still in View week. Undo on a fresh swap.
//  3. Choose Suite B. The bed is Provided by Suite B, the towels stay Already own, confirmed costs are in Money
//     exactly once. Log the landlord's reply: the callback closes and the dated answer is in My Decision Log and
//     its PDF.
//  4. Receive a delivery. The quantity persists after a reload; the item under its treatment; My suppliers and
//     Service Safety open from Today.
//  5. Layout, PDF download, clearance above the five tabs, and Money, Profits Day / Week / Month with its sliders.
//
// Unlike the other walks this one does not stop at the first failure: every check is reported PASS or FAIL, because
// the founder asked for a result per step. It exits 1 when any check failed.
//   MM_TEST_STAGING=1  run on https://test.medspamilestone.com
//   ENGINE=webkit      a Safari-engine phone (iPhone 13) instead of a Chrome-engine one (375 x 812)
//   SHOTS=<folder>     save a screenshot per step
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const engine = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium';
const shots = process.env.SHOTS || '';
const LANDLORD = 'step:space-landlord', RENT = 'step:space-included';
const REPLY = 'Maria: the sink quote is $900 and she will split it. Laundry is included.';

// Two treatments on her menu, Suite A already saved, the first Space & Room steps done, a skincare order due today.
function founder(f) {
  const {G, K, D} = f;
  let p = f.vision();
  for (const [name, visit, amount] of [['Signature facial', 'signature', 95], ['Hydro facial', 'hydro', 165]])
    p = G.setOffering(p, K, {name, service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:' + visit, minutes: 60, amount, status: 'ready'}, D);
  p = G.setSpace(p, 's1', {name: 'Suite A', rent: 1450});
  p = G.choose(p, K, 'dec:space-type', K.decisions.find(d => d.id === 'dec:space-type').options[0].id, D);
  p = G.setStep(p, K, 'step:space-needs', true, D);
  p = G.setStep(p, K, 'step:space-tour', true, D);
  p = G.setBuy(p, K, 'skincare', {status: 'ordered', product: 'MMV-036', orderedOn: '2026-11-30', eta: D}, D);
  return p;
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const browser = engine === 'webkit' ? await pw.webkit.launch() : await pw.chromium.launch({channel: process.env.PW_CHANNEL || undefined});
  const context = await browser.newContext(engine === 'webkit'
    ? {...pw.devices['iPhone 13'], reducedMotion: 'reduce', acceptDownloads: true}
    : {viewport: {width: 375, height: 812}, hasTouch: true, deviceScaleFactor: shots ? 2 : 1, reducedMotion: 'reduce', acceptDownloads: true});
  const page = await context.newPage();
  const errors = [], results = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(live ? 15000 : 8000);
  if (shots) fs.mkdirSync(shots, {recursive: true});
  const check = async (step, name, fn) => {
    try { const note = await fn(); results.push({step, name, pass: true, note: note || ''}); }
    catch (e) { results.push({step, name, pass: false, note: String(e && e.message || e).split('\n')[0].slice(0, 220)}); }
  };
  const shot = async name => { if (shots) { await page.waitForTimeout(250); await page.screenshot({path: path.join(shots, 'acceptance-' + engine + '-' + name + '.png')}); } };
  const g = () => page.evaluate(() => MMCompanionHost.guide());
  const text = async loc => (await loc.innerText()).replace(/\s+/g, ' ').trim();
  const sheet = () => page.locator('.c-layer.is-open').last();
  const layers = () => page.locator('.c-layer.is-open').count();
  const closeAll = async () => { for (let i = 0; i < 4 && await layers(); i++) { await sheet().locator('.cx-close').first().click(); await page.waitForTimeout(500); } };
  // Build 134: "Swap task" is "Edit Today", one sheet for the three cards, saved together.
  const editToday = async () => { await page.locator('.tc-card:not([inert]) .tc-swap').click(); const all = page.locator('.c-layer.is-open [data-edit-filter=all]'); await all.waitFor(); await all.click(); await page.locator('.c-layer.is-open [data-pick]').first().waitFor(); };
  const pickToday = async ref => { await page.locator('.c-layer.is-open [data-pick="' + ref + '"]').click(); await page.locator('.c-layer.is-open [data-save-today]').click(); await page.waitForTimeout(500); };
  const nav = async id => { await page.locator('nav [data-v=' + id + ']').click(); await page.waitForTimeout(250); };
  const today = async () => {
    await nav('today');
    const tab = page.locator('[data-cx=todayPeriod][data-id=today]');
    if (await tab.getAttribute('aria-pressed') !== 'true') await tab.click();
  };
  const cardRef = () => page.locator('.tc-card:not([inert])').getAttribute('data-ref');
  // Build 142: Today shows one card. No count, no dots, no arrows.
  const oneCard = async () => {
    assert.equal(await page.locator('.tc-deck > article').count(), 1, 'Today shows one card');
    assert.equal(await page.locator('.tc-pos, .tc-dots, .tc-arrow, [data-slide-to]').count(), 0, 'no count, no dots, no arrows');
  };
  const amounts = guide => Object.fromEntries(Object.entries(guide.money.expenses).map(([k, v]) => [k, v.amount]));
  const openSuite = async id => {
    await nav('milestone');
    if (!await page.locator('.sr-card').count()) await page.locator('.cx-tile[data-id=space]').click();
    await page.locator('.sr-card [data-cx=suite][data-id=' + id + ']').click();
    await page.locator('.c-layer.is-open .sr-body[data-suite=' + id + ']').waitFor();
  };
  const record = id => page.locator('.c-layer.is-open .sr-body[data-suite=' + id + ']');

  try {
    await page.clock.setFixedTime(new Date(f.D + 'T15:00:00Z'));
    if (!live) await page.route('**/*', r => {
      const u = new URL(r.request().url());
      if (u.hostname !== 'studio.test') return /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) ? r.continue() : r.abort();
      if (u.pathname === '/build.json') return r.fulfill({json: {}});
      const file = path.join(assets, u.pathname === '/companion' ? 'companion.html' : u.pathname);
      return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
    });
    await page.goto((live ? 'https://test.medspamilestone.com' : 'https://studio.test') + '/companion?sample=1');
    await page.locator('nav [data-v=services]').click();
    await page.evaluate(({plan, answers}) => {
      const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify({...sample, firstName: 'Ruby', guide: plan, answers}));
    }, {plan: founder(f), answers: f.A({owned: ['linens']})});
    await page.reload();
    await today();
    const start = await g(), money0 = amounts(start), monthly0 = start.money.monthly.total;

    // ---------------------------------------------------------------- 1. Suite B, and a landlord callback
    await check(1, 'Save Suite B with a provided bed and a sink she pays to install', async () => {
      await nav('milestone');
      await page.locator('.cx-tile[data-id=space]').click();
      await page.locator('.sr-card [data-cx=suite][data-id=new]').click();
      const form = page.locator('.c-layer.is-open .sr-form form');
      await form.waitFor();
      await form.locator('[name=name]').fill('Suite B');
      await form.locator('[name=address]').fill('12 Harbor Street, Salem, MA');
      await form.locator('[name=contact]').fill('Maria');
      await form.locator('.sr-pick', {hasText: 'Treatment bed'}).click();
      await form.locator('label', {hasText: 'No sink yet'}).click();
      await form.locator('label', {hasText: 'I pay to install'}).click();
      await form.locator('button[type=submit]').click();
      await record('s2').waitFor();
      const all = await text(record('s2'));
      assert.match(all, /Comparing/i); assert.match(all, /Treatment bed/i);
      assert.match(await text(record('s2').locator('.sr-verify')), /A quote to install the sink/i);
      return 'Record shows Comparing, Treatment bed, and "A quote to install the sink" under Still to verify';
    });
    await check(1, 'Save its monthly rent', async () => {
      await record('s2').locator('.sr-q[data-key="' + RENT + '#rent@s2"]').click();
      const q = page.locator('.c-layer.is-open .rq-form');
      await q.waitFor();
      await q.locator('[name=rent]').fill('1300');
      await q.locator('button[type=submit]').click();
      await record('s2').waitFor();
      assert.match(await text(record('s2')), /\$1,300 a month/i);
      await shot('1-suite-b');
      await closeAll();
      return '$1,300 a month on the record';
    });
    await check(1, 'Schedule a landlord callback for Suite B', async () => {
      await nav('milestone');
      if (!await page.locator('[data-act=week-item][data-v="' + LANDLORD + '"]').count()) await page.locator('.cx-tile[data-id=space]').click();
      await page.locator('[data-act=week-item][data-v="' + LANDLORD + '"]').first().click();
      // Build 146: the step opens as one sheet. She picks the suite, says she has asked, and picks the day to check back.
      const task = page.locator('.task-contract-sheet.is-open');
      await task.waitFor();
      assert.equal(await layers(), 1, 'one sheet, nothing stacked on it');
      await task.locator('[data-ts=target]', {hasText: 'Suite B'}).click();
      await task.locator('[data-ts=stand][data-value=wait]').click();
      await task.locator('[data-ts=check][data-value=pick]').click();
      const day = task.locator('input[data-day=check]');
      await day.fill(f.D); await day.dispatchEvent('change');
      await page.waitForTimeout(400);
      assert.match(await text(task.locator('.ts-feedback')), /Check back/, 'the sheet says when she checks back');
      await shot('1-landlord-sheet');
      await task.locator('footer [data-act=close]').click();
      await page.waitForTimeout(500);
      await closeAll();
      const cb = (await g()).roadmap.callbacks.filter(c => c.target === 's2');
      assert.equal(cb.length, 1); assert.equal(cb[0].date || cb[0].due, f.D);
      return 'One open follow-up for Suite B, due today';
    });
    await check(1, 'Comparing suites leaves Money untouched', async () => {
      const now = await g();
      assert.deepEqual(amounts(now), money0); assert.equal(now.money.monthly.total, monthly0);
      assert.equal(now.room.suites.find(s => s.id === 's2').state, 'comparing');
      return 'Every Money line and the monthly total are as before';
    });

    // ---------------------------------------------------------------- 2. Swap the callback card
    let picked = '';
    await check(2, 'Swap the callback card for another milestone', async () => {
      await today();
      await oneCard();
      assert.ok((await cardRef() || '').startsWith('callback:'), 'the callback is the card on Today');
      await shot('2-today-callback');
      await editToday();
      const options = page.locator('.c-layer.is-open [data-pick]:not([disabled])');
      await shot('2-swap-task');
      const refs = await options.evaluateAll(els => els.map(e => e.dataset.pick));
      picked = refs.find(r => !/^(callback|delivery):/.test(r));
      assert.ok(picked, 'a milestone is offered');
      await pickToday(picked);
      assert.equal(await cardRef(), picked);
      return 'Today now shows ' + (await text(page.locator('.tc-card:not([inert]) h2, .tc-card:not([inert]) h3').first()));
    });
    await check(2, 'After a reload the chosen card stays put', async () => {
      await page.reload();
      await today(); await oneCard();
      assert.equal(await cardRef(), picked);
      return 'Same card after the reload';
    });
    await check(2, 'The callback is still in View week', async () => {
      await page.locator('[data-cx=todayWeek]').click();
      const row = sheet().locator('.td-row', {hasText: 'Follow up with Maria'});
      await row.first().waitFor();
      const said = await text(row.first());
      await shot('2-view-week');
      await closeAll();
      return said.slice(0, 90);
    });
    await check(2, 'Undo on a fresh swap', async () => {
      await today();
      const before = await cardRef();
      await editToday();
      const options = page.locator('.c-layer.is-open [data-pick]:not([disabled])');
      const refs = await options.evaluateAll(els => els.map(e => e.dataset.pick));
      const pick = refs.find(r => r !== before && !/^callback:/.test(r)) || refs[0];
      await pickToday(pick);
      assert.equal(await cardRef(), pick);
      await page.locator('.tc-card:not([inert]) [data-cx=todayUndo]').click();
      await page.waitForTimeout(400);
      assert.equal(await cardRef(), before);
      return 'Undo put her card back';
    });

    // ---------------------------------------------------------------- 3. Choose Suite B
    await check(3, 'Choose Suite B (preview first, then the change)', async () => {
      await openSuite('s2');
      await record('s2').locator('.sr-foot [data-sr=choose]').click();
      const choose = page.locator('.c-layer.is-open .sr-choose');
      await choose.waitFor();
      const preview = await text(choose);
      assert.match(preview, /Rent or space payment.*→ \$1,300 a month/i);
      assert.match(preview, /Provided by Suite B.*Treatment bed/i);
      await shot('3-choose-preview');
      await choose.locator('[data-sr-yes]').click();
      await record('s2').waitFor();
      assert.match(await text(record('s2')), /Chosen for opening/i);
      await closeAll();
      return 'Suite B is Chosen for opening';
    });
    await check(3, 'The bed shows Provided by Suite B; the towels stay Already own', async () => {
      await today();
      await page.locator('[data-cx=todayInventory]').click();
      const inv = page.locator('.c-layer.is-open [data-inventory]');
      await inv.waitFor();
      await inv.locator('[data-list=gear] summary').click();
      assert.match(await text(inv.locator('[data-id="preset:gear_linens"]')),/Linens.*I own this.*At home/i);
      assert.match(await text(inv.locator('[data-id="preset:gear_bed"]')),/Treatment bed.*Suite provides.*In Suite B/i);
      await shot('3-inventory');
      await closeAll();
      return 'Already own: Linens and covers. Provided by Suite B: Treatment bed';
    });
    await check(3, 'Confirmed costs appear exactly once in Money', async () => {
      const now = await g();
      assert.equal(now.money.expenses['cost:rent'].amount, 1300);
      assert.equal(now.money.monthly.total, monthly0 - (money0['cost:rent'] || 0) + 1300, 'the monthly total moved by the rent, once');
      await nav('money');
      await page.evaluate(() => MMConnected.actions.moneyPane('monthly'));
      const monthly = (await page.locator('.ml-money').textContent()).replace(/\s+/g, ' ');
      assert.equal(monthly.split('Rent or space payment').length - 1, 1, 'one rent line');
      assert.match(monthly, /\$1,300/); assert.match(monthly, /From Suite B/i);
      await shot('3-money-monthly');
      return 'One rent line, $1,300, From Suite B; monthly total moved by exactly the rent';
    });
    await check(3, 'The sink quote she does not have yet stays pending', async () => {
      const line = (await g()).money.expenses['cost:buildout'];
      assert.equal(line.amount, null); assert.equal(line.evidence, 'needed');
      await page.evaluate(() => MMConnected.actions.moneyPane('setup'));
      const setup = (await page.locator('.ml-money').textContent()).replace(/\s+/g, ' ');
      assert.match(setup, /Treatment bed\s*Provided by Suite B\s*\$0 ✓/i);
      assert.match(setup, /You pay to install the sink at Suite B\. Add the quote when you have it/i);
      assert.match(setup, /Linens and covers\s*From your Foundation\s*\$0 ✓/i, 'her towels are still hers');
      return 'To open: "You pay to install the sink at Suite B. Add the quote when you have it", not $0; the bed is $0, Provided by Suite B';
    });
    await check(3, 'Log the landlord\'s reply; the callback closes', async () => {
      await today();
      await page.locator('[data-cx=todayWeek]').click();
      const row = sheet().locator('.td-row', {hasText: 'Follow up with Maria'});
      await row.first().waitFor();
      await row.first().locator('[data-day-act=reply]').click();
      await page.locator('.c-layer.is-open textarea[name=answer]').fill(REPLY);
      await page.locator('.c-layer.is-open form button[type=submit]').click();
      await page.waitForTimeout(900);
      await closeAll();
      assert.equal((await g()).roadmap.callbacks.filter(c => c.target === 's2').length, 0);
      return 'No open follow-up left for Suite B';
    });
    await check(3, 'The dated answer is in My Decision Log', async () => {
      await today();
      await page.locator('.th-strip .th-profile summary').click();
      await page.locator('.th-strip [data-cx=decisionLog]').click();
      await page.waitForTimeout(500);
      const log = await text(sheet());
      assert.ok(log.includes(REPLY), 'her exact words');
      assert.match(log, /Suite B · Chosen for opening/i);
      await shot('3-decision-log');
      return 'Her exact words, under Suite B · Chosen for opening';
    });
    await check(3, 'And in its PDF', async () => {
      const downloading = page.waitForEvent('download', {timeout: 20000});
      downloading.catch(() => {});   // a failed tap below is reported as this check's failure, not a crash at close
      await page.locator('[data-log-pdf]').click();
      const download = await downloading, file = await download.path(), bytes = fs.readFileSync(file);
      assert.equal(download.suggestedFilename(), 'my-decision-log.pdf');
      assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
      const body = bytes.toString('latin1').replace(/\s+/g, ' ');
      const has = /sink quote is \$900/.test(body) || /sink quote is/.test(body.replace(/\\\(|\\\)/g, ''));
      await closeAll();
      if (!has) throw new Error('the PDF downloaded (' + bytes.length + ' bytes) but the reply text was not found in it as plain text');
      return 'my-decision-log.pdf, ' + bytes.length + ' bytes, contains the reply';
    });

    // ---------------------------------------------------------------- 4. Receive a delivery
    await check(4, 'Receive the delivery from Opening essentials', async () => {
      await closeAll(); await today();
      await page.locator('[data-cx=todayInventory]').click();
      const inv = page.locator('.c-layer.is-open [data-inventory]');
      await inv.waitFor();
      await inv.locator('[data-id="delivery:skincare"]').click();
      await sheet().locator('label:has([name=have][value=yes])').click();await sheet().locator('label:has([value=in_suite])').click();
      return 'Opened the delivery and selected Suite B';
    });
    await check(4, 'She confirms the quantity at the moment of receiving', async () => {
      await sheet().getByLabel('Quantity received').fill('3');
      await sheet().getByRole('button',{name:'Save changes'}).click();
      await page.locator('.oi-form').waitFor({state:'detached'});
      return 'Received three units into Suite B';
    });
    await check(4, 'The quantity persists after a reload and is not double-counted', async () => {
      await page.reload();await today();await page.locator('[data-cx=todayInventory]').click();
      const inv=page.locator('[data-inventory]'), item=inv.locator('[data-id="delivery:skincare"]');
      await item.waitFor({state:'attached'});
      if(!await item.isVisible())await inv.locator('[data-list=products] summary').click();
      assert.equal(await item.count(),1);
      assert.match(await text(item),/In Suite B/i);
      await item.click();await sheet().getByText('More details',{exact:true}).click();
      assert.equal(await sheet().locator('[name=qty]').inputValue(),'3');
      await shot('4-received-item');
      return 'Three received, one item';
    });
    await check(4, 'The received item shows which treatments use it', async () => {
      const item=await text(sheet());
      assert.match(item,/Needed for .*facial/i);await closeAll();
      return 'The item names its linked menu treatments';
    });
    await check(4, 'My suppliers opens from Today', async () => {
      await closeAll(); await today();
      await page.locator('[data-cx=todaySuppliers]').click();
      await page.waitForTimeout(500);
      const all = await text(sheet());
      assert.match(all, /My suppliers/i); assert.match(all, /Circadia/i);
      assert.ok(await sheet().locator('a[href^="https://"]').count(), 'a direct link to the supplier');
      await shot('4-suppliers');
      await closeAll();
      return 'Circadia with a link to the supplier' + (/Open milestone|Open application/i.test(all) ? ' and its milestone' : '');
    });
    await check(4, 'Service Safety opens from Today', async () => {
      await today();
      await page.locator('[data-cx=todaySafety]').click();
      await page.waitForTimeout(500);
      const all = await text(sheet());
      assert.match(all, /Service Safety/i);
      await shot('4-safety');
      await closeAll();
      return all.replace(/^.*?Service Safety\s*/i, '').slice(0, 80);
    });

    // ---------------------------------------------------------------- 5. Layout, the tab bar, Profits
    await check(5, 'No sideways scroll on any of the five tabs', async () => {
      for (const id of ['today', 'services', 'myMenu', 'money', 'milestone']) {
        await nav(id);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), id + ' scrolls sideways');
      }
      return 'Today, Services, My Menu, Money, My Milestone';
    });
    await check(5, 'Clearance above the five-tab bar', async () => {
      await today(); await oneCard();
      const box = await page.locator('.tc-card:not([inert]) .tc-actions').first().boundingBox(), bar = await page.locator('.c-nav').boundingBox();
      assert.ok(box && bar && box.y + box.height <= bar.y + 1, 'Today\'s card actions sit above the tabs');
      const seen = [];
      for (const id of ['today', 'money', 'milestone']) {
        await nav(id);
        // Scroll first, measure after: a page still moving would be measured in the wrong place.
        // A long page can grow as it draws, so go to the end until it is the end.
        for (let i = 0; i < 6; i++) {
          await page.evaluate(() => window.scrollTo({top: document.documentElement.scrollHeight, behavior: 'instant'}));
          await page.waitForTimeout(250);
          if (await page.evaluate(() => Math.abs(innerHeight + scrollY - document.documentElement.scrollHeight) < 2)) break;
        }
        await shot('5-bottom-of-' + id);
        const gap = await page.evaluate(() => {
          const bar = document.querySelector('.c-nav').getBoundingClientRect();
          let low = 0, who = '';
          for (const el of document.querySelectorAll('button, a, input, summary')) {
            if (el.closest('.c-nav, .c-layer, [hidden]')) continue;
            // A row inside a closed fold has a size but is not on screen.
            const fold = el.closest('details:not([open])');
            if (fold && !(el.tagName === 'SUMMARY' && el.parentElement === fold)) continue;
            if (el.checkVisibility && !el.checkVisibility()) continue;
            const r = el.getBoundingClientRect();
            if (r.width && r.height && r.bottom > low && r.top < innerHeight) { low = r.bottom; who = (el.innerText || el.getAttribute('aria-label') || el.className || el.tagName).trim().slice(0, 40); }
          }
          return {gap: Math.round(bar.top - low), who};
        });
        assert.ok(gap.gap >= 0, id + ': "' + gap.who + '" is ' + (-gap.gap) + 'px under the tabs');
        seen.push(id + ' ' + gap.gap + 'px');
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      return 'Card actions above the tabs; last control at the bottom of each page clears them (' + seen.join(', ') + ')';
    });
    await check(5, 'Money, Profits: Day / Week / Month', async () => {
      await nav('money');
      await page.evaluate(() => MMConnected.actions.moneyPane('profits'));
      await page.waitForTimeout(400);
      for (const period of ['day', 'week', 'month']) {
        await page.locator('[data-cx=profitPeriod][data-id=' + period + ']').click();
        await page.waitForTimeout(200);
        assert.equal(await page.locator('[data-cx=profitPeriod][data-id=' + period + ']').getAttribute('aria-pressed'), 'true', period);
      }
      await shot('5-profits');
      return 'Each view selects';
    });
    await check(5, 'Profits sliders respond and save nothing', async () => {
      const saved = JSON.stringify((await g()).money.expenses);
      const range = page.locator('.pf-range').first();
      await range.waitFor();
      const before = (await page.locator('.ml-money').textContent()).replace(/\s+/g, ' ');
      await range.evaluate(el => { el.value = String(Math.min(Number(el.max), Number(el.value) + 2)); el.dispatchEvent(new Event('input', {bubbles: true})); el.dispatchEvent(new Event('change', {bubbles: true})); });
      await page.waitForTimeout(400);
      const after = (await page.locator('.ml-money').textContent()).replace(/\s+/g, ' ');
      assert.notEqual(after, before, 'the numbers follow the slider');
      assert.equal(JSON.stringify((await g()).money.expenses), saved, 'the plan\'s Money is as it was');
      return (await page.locator('.pf-range').count()) + ' sliders; moving one changes the view, not her saved Money';
    });
    await check(5, 'No script errors during the walkthrough', async () => { assert.deepEqual(errors, []); return 'None'; });
  } finally {
    await browser.close();
  }
  const where = (live ? 'https://test.medspamilestone.com' : 'local build') + ' · ' + (engine === 'webkit' ? 'Safari engine, iPhone 13' : 'Chrome engine, 375 x 812');
  console.log('MVP acceptance walkthrough · ' + where);
  for (const r of results) console.log((r.pass ? 'PASS' : 'FAIL') + '  ' + r.step + '. ' + r.name + (r.note ? '  ·  ' + r.note : ''));
  const failed = results.filter(r => !r.pass).length;
  console.log(results.length - failed + ' of ' + results.length + ' checks passed');
  if (shots) fs.writeFileSync(path.join(shots, 'acceptance-' + engine + '.json'), JSON.stringify({where, results}, null, 2));
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
