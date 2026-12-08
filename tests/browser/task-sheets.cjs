// All five task sheet kinds, including the two conditional treatment bed paths.
// For each one: it opens as one sheet with its own title, nothing spills sideways, every control is big enough for a
// thumb, one tap is saved and read back through the engine, Undo takes it back, and the sheet closes.
// Like the acceptance walk it reports every sheet PASS or FAIL and exits 1 when any failed.
//   MM_TEST_STAGING=1  run on https://test.medspamilestone.com
//   ENGINE=webkit      a Safari-engine phone (iPhone 13) instead of a Chrome-engine one (375 x 812)
//   SHOTS=<folder>     save a screenshot per sheet
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const engine = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium';
const shots = process.env.SHOTS || '';
const KINDS = ['wait', 'choose', 'confirm', 'file', 'own'];
const width = Number(process.env.VIEWPORT_WIDTH || 375);

// The acceptance founder: two treatments, two suites to compare, a skincare order on its way.
function founder(f) {
  const {G, K, D} = f;
  let p = f.vision();
  for (const [name, visit, amount] of [['Signature facial', 'signature', 95], ['Hydro facial', 'hydro', 165]])
    p = G.setOffering(p, K, {name, service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:' + visit, uses: [f.CLEANSER, f.MASK], minutes: 60, amount, status: 'ready'}, D);
  p = G.setSpace(p, 's1', {name: 'Suite A', rent: 1450});
  p = G.setSpace(p, 's2', {name: 'Suite B', rent: 1300, contact: 'Maria'});
  p = G.setBuy(p, K, 'skincare', {status: 'ordered', product: 'MMV-036', orderedOn: '2026-11-30', eta: D}, D);
  return p;
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const browser = engine === 'webkit' ? await pw.webkit.launch() : await pw.chromium.launch({channel: process.env.PW_CHANNEL || undefined});
  const context = await browser.newContext(engine === 'webkit'
    ? {...pw.devices['iPhone 13'], reducedMotion: 'reduce'}
    : {viewport: {width, height: 812}, hasTouch: width < 700, deviceScaleFactor: shots ? 2 : 1, reducedMotion: 'reduce'});
  const page = await context.newPage();
  const errors = [], results = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(live ? 15000 : 8000);
  if (shots) fs.mkdirSync(shots, {recursive: true});
  const task = id => page.evaluate(id => MMCompanionHost.guide().sheet.tasks[id], id);
  const layer = page.locator('.task-contract-sheet.is-open');
  const settle = () => page.waitForTimeout(live ? 350 : 150);
  const seed = async (plan = founder(f)) => {
    await page.evaluate(({plan, answers}) => {
      const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify({...sample, firstName: 'Ruby', guide: plan, answers}));
    }, {plan, answers: f.A({owned: ['linens']})});
    await page.reload();
    await page.locator('nav [data-v=today]').click();
    await page.waitForFunction(() => window.MMCompanionHost && MMCompanionHost.guide().sheet);
  };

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
    await seed();
    const all = await page.evaluate(() => Object.values(MMCompanionHost.guide().sheet.tasks).map(s => ({id: s.id, kind: s.kind, full: s.full, title: s.title})));
    const mine = all.filter(s => s.full && KINDS.includes(s.kind));
    assert.ok(mine.length >= 30, 'the sample plan has its sheets (' + mine.length + ')');
    for (const kind of KINDS) assert.ok(mine.some(s => s.kind === kind), 'a ' + kind + ' sheet is in the sample plan');

    for (const [id, choice] of [['step:bed-own', 'owned'], ['step:bed-receive', 'manual']]) {
      const plan = f.G.choose(founder(f), f.K, 'dec:bed', choice, f.D);
      const sheet = f.guide(plan).sheet.tasks[id];
      mine.push({id, kind:sheet.kind, title:sheet.title, plan});
      if (choice === 'manual') {
        let ordered = plan;
        for (const step of ['step:bed-check', 'step:bed-order'])
          ordered = f.G.sheetSave(ordered, f.K, f.guide(ordered), step, {answer:'yes', fields:{amount:520}}, f.D);
        assert.ok(f.guide(ordered).sheet.tasks[id].views[''].rows.length);
        mine.push({id, kind:sheet.kind, title:sheet.title, plan:ordered});
      }
    }
    for (const {id, kind, title, plan} of mine) {
      let dirty = false;
      try {
        if (plan) await seed(plan);
        await page.evaluate(id => MMCompanionHost.openWeekItem(id), id);
        await layer.waitFor();
        assert.equal(await page.locator('.c-layer.is-open').count(), 1, 'one sheet, nothing stacked');
        assert.ok((await layer.innerText()).includes(title), 'the sheet carries the task title');
        const fit = await layer.evaluate(el => ({
          page: document.documentElement.scrollWidth <= innerWidth,
          body: [...el.querySelectorAll('.ts-body, .ts-card')].every(x => x.scrollWidth <= x.clientWidth + 1),
          small: [...el.querySelectorAll('.ts-body [data-ts]')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim().slice(0, 30))
        }));
        assert.ok(fit.page && fit.body, 'nothing spills sideways');
        assert.deepEqual(fit.small, [], 'every control is at least 44 px tall');
        if (shots) { await settle(); await page.screenshot({path: path.join(shots, 'sheet-' + engine + '-' + id.replace(/[^a-z0-9]+/gi, '-') + '.png')}); }
        const s = await task(id);
        let note = 'opens and closes';
        if (kind === 'own') {
          const current = async () => (await task(id)).views[s.target];
          const view = await current();
          assert.equal(await layer.locator('[data-own-row]').count(), view.rows.length);
          // The count is a label over the list, set in capitals by the style, so the words are compared in any case.
          assert.ok((await layer.innerText()).toLowerCase().includes(view.count.toLowerCase()), 'the count is over the list');
          assert.equal(await layer.locator('footer .primary').innerText(), s.primary.label);
          const r = view.rows.find(r => r.tap && !r.on) || view.rows.find(r => r.tap);
          if (r) {
            const item = layer.locator('[data-own-row="' + r.id + '"]');
            const toggle = item.locator('[data-ts=row]');
            await toggle.click();
            assert.equal((await current()).rows.find(x => x.id === r.id).on, !r.on);
            if (s.list === 'tour') {
              const other = s.suites.find(x => x.id !== s.target);
              const before = s.views[other.id].rows.find(x => x.id === r.id).on;
              const share = layer.locator('[data-field=share]');
              await layer.locator('[data-fold=share] summary').click();
              await share.fill('Tuesday afternoons');
              await layer.locator('[data-ts=target][data-value="' + other.id + '"]').click();
              assert.equal(await toggle.getAttribute('aria-pressed'), String(before));
              assert.equal(await share.inputValue(), '');
              await layer.locator('[data-ts=target][data-value="' + s.target + '"]').click();
              assert.equal(await share.inputValue(), 'Tuesday afternoons');
              dirty = true;
            }
            if (s.list === 'receive' && !r.on) {
              assert.equal(await item.locator('[data-field=note]').count(), 0);
              await item.locator('[data-value=problem]').click();
              await item.locator('[data-field=note]').fill('One bottle missing');
              await layer.locator('footer .primary').click();
              await page.reload();
              await page.evaluate(id => MMCompanionHost.openWeekItem(id), id);
              await item.locator('[data-ts=tray]').click();
              assert.equal(await item.locator('[data-field=note]').inputValue(), 'One bottle missing');
            }
            if (s.list === 'order' && !r.on) {
              await item.locator('[data-value=next]').click();
              await item.locator('summary').click();
              await item.locator('[data-field=paid]').fill('125');
              await item.locator('[data-field=paid]').press('Tab');
              assert.equal(await toggle.count(), 0);
              assert.match(await item.innerText(), /125 paid/);
              dirty = true;
            } else {
              await toggle.click();
              assert.equal((await current()).rows.find(x => x.id === r.id).on, r.on);
            }
          } else if (view.empty) {
            assert.ok((await layer.innerText()).includes(view.empty));
          } else {
            assert.equal(await layer.locator('[data-ts=row]').count(), 0);
          }
          if (s.primary.does === 'done') {
            await layer.locator('[data-ts=complete]').click();
            assert.ok((await task(id)).complete);
            if ((await task(id)).canUndo) {
              await layer.locator('[data-ts=undo]').click();
              assert.equal((await task(id)).complete, false);
            }
          }
          note = view.empty || 'rows, saved state and primary action checked';
        } else if (kind === 'wait' || kind === 'file') {
          const at = s.target, v = s.views[at];
          if (v.stand === 'none') {
            dirty = true;
            await layer.locator('[data-ts=stand][data-value=wait]').click(); await settle();
            await layer.locator('[data-ts=check]:not([data-value=pick])').first().click(); await settle();
            const now = (await task(id)).views[at];
            assert.equal(now.stand, 'wait', 'waiting is saved');
            assert.ok(now.check.date, 'with the day to check back');
            assert.ok((await layer.locator('.ts-feedback span').innerText()).trim(), 'the sheet says what happened');
            await layer.locator('.ts-feedback [data-ts=undo]').click(); await settle();
            assert.equal((await task(id)).views[at].stand, 'none', 'Undo takes it back');
            note = 'waiting with a day, saved; Undo takes it back'; dirty = false;
          }
        } else if (kind === 'choose') {
          if (!s.choice) {
            dirty = true;
            const first = s.options.find(o => !o.own) || s.options[0];
            await layer.locator('[data-ts=pick][data-value="' + first.id + '"]').click(); await settle();
            assert.equal(((await task(id)).choice || {}).option, first.id, 'the choice is saved');
            assert.equal(await layer.locator('[data-ts=pick][aria-pressed=true]').count(), 1, 'one option is marked');
            await layer.locator('.ts-feedback [data-ts=undo]').click(); await settle();
            assert.ok(!(await task(id)).choice, 'Undo takes it back');
            note = 'a choice, saved; Undo takes it back'; dirty = false;
          }
        } else if (kind === 'confirm' && !s.auto && s.answer !== 'yes') {
          dirty = true;
          await layer.locator('[data-ts=answer][data-value=yes]').click(); await settle();
          const now = await task(id);
          assert.equal(now.answer, 'yes', 'Yes is saved');
          assert.ok((await layer.locator('.ts-feedback span').innerText()).trim(), 'the sheet says what happened');
          await layer.locator('[data-ts=answer][data-value=no]').click(); await settle();
          const back = await task(id);
          assert.ok(back.answer !== 'yes' && !back.complete, 'Not yet takes it back');
          note = 'Yes, saved; Not yet takes it back'; dirty = false;
        }
        await layer.locator('.cx-close').first().click();
        await layer.waitFor({state: 'detached'}).catch(() => {});
        await settle();
        assert.equal(await page.locator('.c-layer.is-open').count(), 0, 'the sheet closes');
        results.push({id, kind, pass: true, note});
      } catch (e) {
        results.push({id, kind, pass: false, note: String(e && e.message || e).split('\n')[0].slice(0, 220)});
        dirty = true;
      }
      if (dirty) await seed();   // a sheet that failed half way does not spoil the next one
    }
    results.push({id: 'no script errors', kind: '', pass: !errors.length, note: errors.slice(0, 3).join(' | ') || 'None'});
  } finally { await browser.close(); }

  console.log('Task sheets · ' + (live ? 'test.medspamilestone.com' : 'local build') + ' · ' + (engine === 'webkit' ? 'Safari engine, iPhone 13' : 'Chrome engine, ' + width + ' x 812'));
  for (const r of results) console.log((r.pass ? 'PASS  ' : 'FAIL  ') + (r.kind ? r.kind.padEnd(8) : '') + r.id + '  ·  ' + r.note);
  const passed = results.filter(r => r.pass).length;
  console.log(passed + ' of ' + results.length + ' checks passed');
  if (passed !== results.length) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
