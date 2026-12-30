// Build 347 (test site only): the 12 modules, My Path, the candle screens and Module 2's milestone.
// One founder, start to finish: the folded path, all 47 lessons inside the 12 modules, Module 2 set aside and picked
// up again, its candle, a change to the saved result (still one candle), a reload, and a second candle from lessons.
// MM_WIDTH (375 by default), MM_SHOT_DIR for pictures, MM_ORIGIN to walk a real site, PLAYWRIGHT_MODULE, PW_CHANNEL.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const width = Number(process.env.MM_WIDTH) || 375, shots = process.env.MM_SHOT_DIR, folder = path.resolve(__dirname, '../../public');
const real = process.env.MM_ORIGIN || '', origin = real || 'https://companion.test', D = '2026-12-03';
const PLAN = 'mm-companion-sample-v2', SPACE = 'dec:space-type';

(async () => {
  const browser = await chromium.launch({channel: process.env.PW_CHANNEL || undefined});
  try {
    const page = await browser.newPage({viewport: {width, height: 812}, reducedMotion: 'reduce', acceptDownloads: true}), errors = [], seen = [];
    page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(real ? 20000 : 9000);
    await page.clock.setFixedTime(new Date(D + 'T17:00:00Z'));
    if (!real) await page.route('**/*', r => {
      const url = new URL(r.request().url()); if (url.origin !== origin) return r.abort();
      if (url.pathname === '/build.json') return r.fulfill({json: {}});
      const file = path.join(folder, url.pathname === '/companion' ? 'companion.html' : url.pathname);
      return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
    });
    const stage = page.locator('#stage .bp-page');
    const now = () => page.locator('.bp-flow:not(.is-closing) .c-flow-body > .c-page').last();
    let shot = 0;
    const look = async name => {
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), name + ' fits ' + width + ' px without sideways scrolling');
      seen.push(await page.evaluate(() => document.body.innerText));
      if (shots) await page.screenshot({path: path.join(shots, width + '-' + String(++shot).padStart(2, '0') + '-' + name + '.png')});
    };
    const title = async (re, name) => { await now().locator('h1').filter({hasText: re}).waitFor(); await look(name); };
    const tap = async text => { await now().locator('button, a').filter({hasText: text}).first().click(); };
    const closed = () => page.locator('.bp-flow').waitFor({state: 'detached'});
    const dock = async name => { await page.locator('.c-nav button:visible').filter({hasText: name}).click(); };
    const toPath = async () => { await dock('My Path'); await page.locator('[data-bp-view=path]').waitFor(); };
    const program = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)).guide.ext.program, PLAN);
    const online = () => page.evaluate(key => JSON.stringify(window.MMCompanionHost.G.shareable(JSON.parse(localStorage.getItem(key)).guide)), PLAN);
    const room = () => page.evaluate(id => { let found = null; (window.MMCompanionHost.guide().areas || []).forEach(a => (a.decisions || []).forEach(x => { if (x.id === id) found = {status: x.status, chosen: x.chosen || null}; })); return JSON.stringify(found); }, SPACE);
    const lit = () => stage.locator('.bp-flames svg[aria-label$=", done"]').count();

    await page.goto(origin + '/companion?sample=1&program=1'); await stage.waitFor();
    assert.match(await stage.innerText(), /Before you’re ready\.[\s\S]*90 days\. 12 modules\. 47 small lessons\./);
    await look('welcome');
    const roomBefore = await room();

    // My Path before anything is saved: no candle, one next step, the list folded.
    await toPath();
    assert.match(await stage.innerText(), /My path\.[\s\S]*0 of 12 done\s+0 candles lit[\s\S]*Up next \/ Module 01[\s\S]*Discover yourself[\s\S]*Next lesson: Say hello to your Day 90 self[\s\S]*Start module 1[\s\S]*What you’ve saved[\s\S]*Your first saved plan will show up here\.[\s\S]*See all 12 modules/);
    assert.equal(await stage.locator('.bp-flames svg').count(), 12); assert.equal(await lit(), 0);
    assert.equal(await stage.locator('.bp-mods').count(), 0, 'the 12 modules are folded until she asks');
    await look('path-empty');

    // All 12 modules, and the 47 lessons inside them.
    await stage.locator('[data-bp=mods]').click(); await stage.locator('[data-bp=mods][aria-expanded=true]').waitFor();
    assert.equal(await stage.locator('[data-bp=mod]').count(), 13, '12 modules and the review of Days 85 to 90');
    assert.match(await stage.innerText(), /Nothing is locked\.[\s\S]*Discover yourself\s+Continue here · 4 lessons[\s\S]*Define your business\s+3 lessons[\s\S]*Day 30 check-in[\s\S]*Know your numbers\s+On the way · 4 lessons[\s\S]*Day 60 check-in[\s\S]*Your milestone\s+Days 85 to 90\s+Day 90 check-in[\s\S]*My confidence[\s\S]*How your confidence grows/);
    let lessons = 0;
    for (let n = 1; n <= 13; n++) {
      const top = stage.locator('[data-bp=mod][data-id="' + n + '"]');
      if (await top.getAttribute('aria-expanded') !== 'true') { await top.click(); await stage.locator('[data-bp=mod][data-id="' + n + '"][aria-expanded=true]').waitFor(); }
      lessons += await stage.locator('.bp-mods > button[data-bp=lesson], .bp-mods > button:disabled').count();
      if (n === 2) {
        assert.match(await stage.locator('.bp-mods').innerText(), /Milestone · Choose how to start\s+Choose one room idea or save two to compare\.\s+Open ›[\s\S]*05 · [\s\S]*06 · [\s\S]*07 · [\s\S]*Coaching checkpoint/);
        await look('path-module-2');
      }
    }
    assert.equal(lessons, 47, 'all 47 lessons are on My Path');

    // Module 2: where could she start? Three ideas, and a question for the owner that follows her tap.
    await stage.locator('[data-bp=mod][data-id="2"]').click(); await stage.locator('.bp-msrow').click();
    await title(/Where could\s+you start\?/, 'module-2');
    assert.match(await now().innerText(), /Module 2 of 12\s+0 done[\s\S]*Pick an idea to explore\. You can change it later\.[\s\S]*Share a room\s+Ask about renting by the day\.[\s\S]*Rent my own room\s+Compare the full monthly cost\.[\s\S]*I’m still deciding\s+Save both to compare\.[\s\S]*Your question for the owner/);
    assert.equal(await now().locator('.bp-rail i').count(), 12);
    await now().locator('[data-bp=ms-pick][data-id="0"]').click(); await now().locator('[data-bp=ms-pick][data-id="0"][aria-pressed=true]').waitFor();
    assert.match(await now().innerText(), /Could I rent just the days I need\?/); assert.match(await page.locator('.bp-flow .bp-foot').innerText(), /Save my starting point[\s\S]*Save for later/);
    await now().locator('[data-bp=ms-pick][data-id="2"]').click(); await now().locator('[data-bp=ms-pick][data-id="2"][aria-pressed=true]').waitFor();
    assert.match(await now().innerText(), /What would each room cost for the same days\?/); assert.match(await page.locator('.bp-flow .bp-foot').innerText(), /Save both to compare/);
    await look('module-2-still-deciding');

    // She sets it aside. No candle, and it stays in sight on My Path and in My Business.
    await tap('Save for later'); await closed(); await page.locator('[data-bp-view=path]').waitFor();
    assert.deepEqual((await program()).picks, {startd: 2}); assert.equal(await lit(), 0);
    assert.match(await stage.innerText(), /0 of 12 done[\s\S]*Choose how to start\s+Saved for later\. Pick up where you stopped\./);
    await look('path-set-aside');
    await dock('My Business'); await page.locator('[data-bp-view=business]').waitFor();
    assert.match(await stage.innerText(), /What you’ve saved[\s\S]*Choose how to start\s+Saved for later/);
    await toPath();

    // She comes back: her tap is still there. She writes her own question, and saves both.
    await stage.locator('[data-bp=ms][data-id="2"]').first().click(); await title(/Where could\s+you start\?/, 'module-2-back');
    assert.equal(await now().locator('[data-bp=ms-pick][data-id="2"]').getAttribute('aria-pressed'), 'true', 'she picks up where she stopped');
    await tap('Change my question'); await now().locator('#bp-ownerq').fill('Is Saturday open, and what would it cost?');
    await now().locator('[data-bp=ms-save]').filter({hasText: 'Save both to compare'}).click(); await title(/Two options\s+saved\./, 'candle-02');
    assert.match(await now().innerText(), /Module 02 complete[\s\S]*Two options\s+saved\.[\s\S]*My Business \/ Room ideas[\s\S]*Shared room or private suite[\s\S]*You can decide later\. Ask each owner, “Is Saturday open, and what would it cost\?”[\s\S]*Review or edit[\s\S]*1 of 12 modules done[\s\S]*Up next · Discover yourself/);
    assert.match(await page.locator('.bp-flow .bp-foot').innerText(), /Start module 1[\s\S]*Pause here · See My Path/);
    assert.equal(await now().locator('.bp-won.is-new').count(), 1);
    let p = await program();
    assert.deepEqual(p.picks, {start: 2}, 'one tap is kept, and the set-aside copy is gone'); assert.equal(p.words.ownerq, 'Is Saturday open, and what would it cost?'); assert.equal(p.done, undefined);
    assert.ok(!/Saturday/.test(await online()), 'her own question stays on her device');
    assert.equal(await room(), roomBefore, 'saving the comparison leaves her room decision as it was');

    // She pauses on My Path: one candle, and her saved work.
    await tap('Pause here'); await closed(); await page.locator('[data-bp-view=path]').waitFor();
    assert.match(await stage.innerText(), /1 of 12 done\s+1 candle lit[\s\S]*Up next \/ Module 01[\s\S]*What you’ve saved\s+View all[\s\S]*Room ideas\s+Shared room or private suite/);
    assert.equal(await lit(), 1); assert.equal(await stage.locator('.bp-flames svg').nth(1).getAttribute('aria-label'), 'Module 2, done');
    await look('path-one-candle');
    await page.reload(); await stage.waitFor(); await toPath(); assert.equal(await lit(), 1, 'the candle is still lit after a reload');

    // She opens the saved work and changes it. The same candle, never a second one.
    await stage.locator('[data-bp=saved][data-id="2"]').click(); await title(/Two options\s+saved\./, 'saved-work');
    assert.match(await now().innerText(), /Saved work/); assert.equal(await now().locator('.bp-won.is-new').count(), 0);
    await tap('Review or edit'); await title(/Where could\s+you start\?/, 'module-2-edit');
    assert.match(await page.locator('.bp-flow .bp-foot').innerText(), /Save my changes[\s\S]*Keep it as it was/);
    await now().locator('[data-bp=ms-pick][data-id="0"]').click(); await now().locator('[data-bp=ms-pick][data-id="0"][aria-pressed=true]').waitFor();
    await tap('Save my changes'); await title(/You picked a\s+starting point\./, 'changes-saved');
    assert.match(await now().innerText(), /Changes saved[\s\S]*Share a room[\s\S]*Your question for the owner is “Is Saturday open, and what would it cost\?”[\s\S]*1 of 12 modules done/);
    assert.deepEqual((await program()).picks, {start: 0}); assert.equal(await room(), roomBefore);
    await tap('Review or edit'); await title(/Where could\s+you start\?/, 'module-2-edit-again'); await tap('Save my changes'); await title(/You picked a\s+starting point\./, 'changes-saved-again');
    assert.match(await now().innerText(), /1 of 12 modules done/, 'saving again lights nothing new');
    await tap('Pause here'); await closed(); await page.locator('[data-bp-view=path]').waitFor(); assert.equal(await lit(), 1);

    // A module without its own milestone screen yet: its candle lights when its lessons are done. Three of
    // Module 1's four lessons are done here; she plays the fourth.
    await page.evaluate(day => { const h = window.MMCompanionHost, was = h.guide().program; h.change(plan => h.G.setProgram(plan, h.knowledge, {startedOn: day, picks: Object.assign({'q.cam': 0}, was.picks), words: was.words, done: ['intro', 'why', 'self']}), true); }, D);
    await page.reload(); await stage.waitFor();
    assert.match(await stage.innerText(), /Day 1 · Module 1 of 12 · Discover yourself[\s\S]*Lesson 04 of 47[\s\S]*Module 1 of 12 · Discover yourself\s+3 of 4 lessons done\. Finish them to light its candle\./);
    await look('today-module-1');
    await stage.getByRole('button', {name: 'Start', exact: true}).click(); await title(/A small time you keep/, 'lesson-04'); await tap('Let’s go');
    await title(/^Make time\s+your way\.$/, 'lesson-04-held'); await now().locator('[data-bp=t-day][data-id="0"]').click(); await now().locator('[data-bp=t-day][data-id="0"][aria-pressed=true]').waitFor();
    await Promise.all([page.waitForEvent('download'), tap('Save and add to calendar')]);
    await tap('Next'); await title(/^Document your first work session$/, 'lesson-04-challenge'); await tap('I did it'); await tap('Finish');
    await title(/^That time is yours\.$/, 'lesson-04-done'); assert.match(await now().innerText(), /Lesson 04 of 47/);
    await tap('What’s next'); await title(/You finished\s+discover yourself\./, 'candle-01');
    assert.match(await now().innerText(), /Module 01 complete[\s\S]*4 of 4 lessons done[\s\S]*My Business \/ Discover yourself[\s\S]*My weekly plan\s+Sunday, 7:30 to 8:00 PM[\s\S]*See its lessons[\s\S]*Optional challenges\s+1 of 4 done\s+See the 3 still open[\s\S]*2 of 12 modules done[\s\S]*Up next · Build your brand/);
    assert.match(await page.locator('.bp-flow .bp-foot').innerText(), /Start module 3[\s\S]*Pause here · See My Path/);
    await tap('Pause here'); await closed(); await page.locator('[data-bp-view=path]').waitFor();
    assert.match(await stage.innerText(), /2 of 12 done\s+2 candles lit[\s\S]*Up next \/ Module 03[\s\S]*Build your brand[\s\S]*Start module 3[\s\S]*What you’ve saved[\s\S]*Room ideas\s+Share a room[\s\S]*Discover yourself\s+4 lessons done[\s\S]*See all 12 modules/);
    assert.equal(await lit(), 2);
    await look('path-two-candles');
    await dock('My Business'); await page.locator('[data-bp-view=business]').waitFor();
    assert.match(await stage.innerText(), /What you’ve saved[\s\S]*Room ideas[\s\S]*Discover yourself[\s\S]*My Content/);
    await look('business-saved');

    // "Start module 3" opens its next lesson. Today names the module.
    await toPath(); await stage.locator('[data-bp=mod-go]').click();
    await page.locator('.bp-flow .c-panel[aria-label="Lesson 08"]').waitFor(); await title(/You can’t talk to everyone/, 'lesson-08-open'); await look('lesson-08');
    await page.locator('.bp-flow .c-x').first().click(); await closed();
    await dock('Today'); await page.locator('[data-bp-view=ready]').waitFor();
    assert.match(await stage.innerText(), /Module 2 of 12 · Define your business[\s\S]*Lesson 05 of 47[\s\S]*Its candle is lit\.[\s\S]*Room ideas\s+Share a room/);
    await look('today-module-2');

    const all = seen.join('\n');
    assert.ok(!/—/.test(all), 'no long dash on any screen'); assert.ok(!/\b(must|required)\b/i.test(all), 'nothing she "must" do');
    assert.deepEqual(errors, [], 'no page errors');
    console.log('companion-modules-347 passed at ' + width + ' px' + (real ? ' on ' + real : ''));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
