const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const {chapter} = require('./lib/road.cjs');
const assets = path.resolve(__dirname, '../../public');
const engine = process.env.ENGINE === 'webkit' ? 'webkit' : 'chromium';
const shots = process.env.SHOTS || '';
// Two services and one sample suite. SHOTS optionally saves the fifteen phone views.
function founder(f) {
  const {G, K, D} = f;
  let p = f.vision();
  for (const [name, visit, amount] of [['Signature facial', 'signature', 95], ['Hydro facial', 'hydro', 165]])
    p = G.setOffering(p, K, {name, service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:' + visit, minutes: 60, amount, status: 'ready'}, D);
  p = G.setSpace(p, 's1', {name: 'Suite A', rent: 1450});
  p = G.choose(p, K, 'dec:space-type', K.decisions.find(d => d.id === 'dec:space-type').options[0].id, D);
  p = G.setStep(p, K, 'step:space-needs', true, D);
  p = G.setStep(p, K, 'step:space-tour', true, D);
  return p;
}

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const browser = engine === 'webkit' ? await pw.webkit.launch() : await pw.chromium.launch({channel: process.env.PW_CHANNEL || undefined});
  const context = await browser.newContext(engine === 'webkit'
    ? {...pw.devices['iPhone 13'], reducedMotion: 'reduce', acceptDownloads: true}
    : {viewport: {width: Number(process.env.WIDTH||390), height: 844}, hasTouch: true, deviceScaleFactor: 2, reducedMotion: 'reduce', acceptDownloads: true});
  const page = await context.newPage();
  const errors = [];
  page.on('console', m=>{ if(m.type()==='error'&&!m.text().includes('ERR_FAILED'))errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(8000);
  if (shots) fs.mkdirSync(shots, {recursive: true});
  const g = () => page.evaluate(() => MMCompanionHost.guide());
  const sheet = () => page.locator('.c-layer.is-open').last();
  const layers = () => page.locator('.c-layer.is-open').count();
  const closeAll = async () => { for (let i = 0; i < 4 && await layers(); i++) { await sheet().locator('.cx-close').first().click(); await page.waitForTimeout(500); } };
  const backToToday = async () => { await page.locator('[data-cx=todayBack]').click(); await page.waitForTimeout(400); };
  const nav = async id => { await page.locator('nav [data-v=' + id + ']').click(); await page.waitForTimeout(250); };
  const today = async () => {
    await nav('today');
    const tab = page.locator('[data-cx=todayPeriod][data-id=today]');
    if (await tab.getAttribute('aria-pressed') !== 'true') await tab.click();
  };
  try {
    await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
    await page.route('**/*', r => {
      const u = new URL(r.request().url());
      if (u.hostname !== 'studio.test') return r.abort();
      if (u.pathname === '/build.json') return r.fulfill({json: {}});
      const file = path.join(assets, u.pathname === '/companion' ? 'companion.html' : u.pathname);
      return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
    });
    await page.goto('https://studio.test' + '/companion?sample=1');
    await page.locator('nav [data-v=services]').click();
    await page.evaluate(({plan, answers}) => {
      const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify({...sample, firstName: 'Emma', guide: plan, answers}));
    }, {plan: founder(f), answers: f.A({owned: ['linens']})});
    await page.reload();
    await today();

    const click=async sel=>{await page.locator(sel).first().click();await page.waitForTimeout(360)};
    const capture=async name=>{await page.waitForTimeout(350);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page overflow at '+name);
      if(shots)await page.screenshot({path:path.join(shots,name+'.png')});console.log(name);};
    await chapter(page,'business');

    await page.locator('.mr-add').first().evaluate(el=>el.scrollIntoView({block:'center'}));
    await capture('01-road');
    await click('[data-cx=roadAdd][data-id="task:dec:biz-help"]');
    await capture('02-pick');
    await backToToday();
    await capture('03-today');
    assert.equal(await page.locator('.tc-deck article').count(),1);
    await click('[data-work=calendar]');
    assert.equal(await page.locator('.td-row[data-ref="task:dec:biz-help"]').count(),1);
    await closeAll();
    await click('.tc-card .pt-link');
    await capture('04-plan');
    await click('.pt-dates button');
    await click('.pt-form [type=submit]');
    await click('[data-work=calendar]');
    await capture('05-calendar');
    const find=id=>page.locator('.td-row[data-ref="task:'+id+'"]');
    const current='dec:biz-help';
    const due=async id=>(await g()).roadmap.items.find(i=>i.id===id)?.due||'';
    assert.equal(await due(current),'2026-12-14'); assert.equal(await find(current).count(),1);
    await click('.td-row .pt-link');
    await click('.pt-dates button:last-child');
    await capture('06-next-week');
    await click('.pt-form [type=submit]');

    assert.equal(await due(current),'2026-12-21');
    await click('[data-shift="7"]');
    await capture('07-rescheduled');
    assert.equal(await find(current).count(),1);
    await closeAll();await page.reload();await today();
    assert.equal(await due(current),'2026-12-21');
    await click('[data-work=calendar]');
    assert.equal(await find(current).count(),0);
    await click('[data-shift="7"]');
    await click('.td-row .pt-link');
    await click('.pt-dates button:first-child');
    await capture('08-bring-back');
    await click('.pt-form [type=submit]');await closeAll();
    await click('.tc-card .pt-link');await click('[data-swap]');
    await capture('09-replace');

    await sheet().locator('[data-choice]',{hasText:'Choose your business name'}).click();await page.waitForTimeout(500);
    await capture('10-new-focus');
    await click('[data-work=calendar]');
    await capture('11-original-kept');
    assert.equal(await find('step:biz-name').count(),1);
    assert.equal(await find(current).count(),1);
    assert.equal(await due(current),'2026-12-14');

    await find(current).locator('.pt-link').click();
    await capture('12-remove-date');
    await click('[data-clear]');

    assert.equal(await due(current),'');
    assert.equal(await find(current).count(),0);
    await closeAll();
    await click('.tc-card .pt-link');
    await click('.pt-form [type=submit]');
    await click('.tc-card .fl-primary');
    await capture('13-open-task');
    // Build 278: the business name task opens the My Workspace naming sheet (name, review, confirm, summary).
    await sheet().locator('input[name=name]').fill('Willow Skin Studio');
    await sheet().getByRole('button',{name:'Review this name'}).click();
    await sheet().getByRole('button',{name:'I\u2019ve checked and chosen it',exact:true}).click();
    await sheet().getByText('Chosen name').waitFor();
    await capture('14-complete');
    await sheet().locator('[data-bw=done]').click();
    await page.waitForTimeout(720);
    await page.reload();await today();
    assert.equal((await g()).roadmap.items.find(i=>i.id==='step:biz-name').done,true);
    assert.equal((await g()).calendar.events.some(e=>e.ref==='step:biz-name'&&e.kind==='task'),false);
    await click('[data-work=calendar]');
    assert.equal(await find('step:biz-name').count(),0);
    await capture('15-calendar-clear');
    console.log('PASS focus, date move, reload, swap, clear, completion');

    // A due task can be the active card with no manual picks on that day.
    await closeAll();
    await chapter(page,'business');
    await click('[data-cx=roadAdd][data-id="task:dec:biz-help"]');
    await backToToday();await click('.tc-card .pt-link');
    await page.locator('.pt-form [name=due]').fill('2026-12-17');
    await closeAll();
    assert.equal(await due(current),'','cancel leaves the date alone');
    await click('.tc-card .pt-link');
    await click('.pt-dates button:nth-child(2)');
    await click('.pt-form [type=submit]');
    assert.equal(await due(current),'2026-12-15');
    await page.clock.setFixedTime(new Date('2026-12-15T15:00:00Z'));
    await page.reload();await today();
    assert.equal(await page.locator('.tc-card[data-state=due]').getAttribute('data-ref'),'task:'+current);
    await click('.tc-card .pt-link');
    await click('[data-swap]');
    await click('[data-choice="0"]');
    assert.equal(await due(current),'2026-12-15');
    await click('[data-work=calendar]');
    assert.equal(await find(current).count(),1);
    await find(current).locator('.pt-link').click();
    await page.locator('.pt-form [name=due]').fill('2026-12-17');
    await click('.pt-form [type=submit]');
    assert.equal(await due(current),'2026-12-17');
    assert.equal(await find(current).count(),1);
    console.log('PASS cancel, tomorrow, automatic due card, swap and custom date');
    assert.deepEqual(errors,[]);
  } catch(e){console.log(errors, (await page.locator('body').innerText()).slice(-620));await page.screenshot({path:'failed.png'});throw e}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});