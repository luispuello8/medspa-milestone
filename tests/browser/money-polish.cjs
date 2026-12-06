// Build 98: the Money polish layer (the founder's brief, December 4). Real engine and customer UI.
const openMoneyFolds = require('./money-folds-open.cjs');
// I own this with Undo, the owned group at $0 needed, source labels as links, Profits with two parts,
// the 0 to 40 slider, Synced with My Menu, and a save that Undo takes back.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
async function check(browser, width, fixture, motion) {
  const page=await browser.newPage({viewport:{width,height:850},reducedMotion:motion});
  await openMoneyFolds(page);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(5500);
  const origin='https://companion.test';
  await page.clock.setFixedTime(new Date(fixture.D+'T17:00:00Z'));
  await page.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.origin!==origin)return r.abort();
    if(url.pathname==='/build.json')return r.fulfill({json:{}});
    const file=path.join(assets,url.pathname==='/companion'?'companion.html':url.pathname);
    return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.fulfill({status:404,body:''});
  });
  try {
    await page.goto(origin+'/companion?sample=1');
    await page.locator('.wd-card').waitFor();
    const answers=fixture.A({role:'rn',services:['skin','inject'],region:'Rhode Island',owned:['chair']});
    await page.evaluate(({plan,answers})=>{
      const key='mm-companion-sample-v2',sample=JSON.parse(localStorage.getItem(key));
      sample.guide=plan;sample.answers=answers;localStorage.setItem(key,JSON.stringify(sample));
    },{plan:fixture.lockedMenu(fixture.menu(fixture.vision(),{single:65})),answers});
    await page.reload();
    await page.locator('.wd-card').waitFor();
    await page.evaluate(()=>MMConnected.showMoneyRow('setup',''));
    const money=page.locator('.ml-money');
    await money.waitFor();
    // To open: the brief's eyebrow and lead, an SVG donut, figures in columns.
    assert.equal(await money.locator('.ml-eyebrow').innerText(),'TO OPEN');
    assert.match(await money.locator('.ml-summary').innerText(),/Simple opening estimates · Edit any amount anytime/);
    assert.ok(await money.locator('.ml-donut circle[stroke]').count()>=2);
    assert.equal(await money.evaluate(el=>getComputedStyle(el).fontVariantNumeric),'tabular-nums');
    // What she owns: its own group at $0 needed, each row $0 ✓.
    const owned=money.locator('details[data-ledger-group="setup-owned"]');
    assert.match(await owned.locator('summary').innerText(),/You already own[\s\S]*\$0 needed/);
    assert.match(await owned.locator('.ml-row[data-row="need:chair"] > b').innerText(),/\$0 ✓/);
    // I own this: the work light moves there, and Undo puts it back.
    const total=await money.locator('.ml-summary h2').innerText();
    await money.locator('.ml-row[data-row="need:light"] .ml-own').click();
    await owned.locator('.ml-row[data-row="need:light"]').waitFor();
    assert.match(await owned.locator('.ml-row[data-row="need:light"] > b').innerText(),/\$0 ✓/);
    const toast=page.locator('.mm-toast');
    assert.match(await toast.innerText(),/moved to You already own/);
    assert.equal(await page.locator('.mm-toast').count(),1,'one toast at a time');
    await toast.getByRole('button',{name:'Undo'}).click();
    await money.locator('details[data-ledger-group="setup-space"] .ml-row[data-row="need:light"] .ml-own').waitFor();
    await page.waitForFunction(t=>document.querySelector('.ml-summary h2').innerText===t,total);
    // Build 99: after the toast has gone, "Need to buy" still takes it back. What her answers say links to Foundation.
    await money.locator('.ml-row[data-row="need:stool"] .ml-own').click();
    await owned.locator('.ml-row[data-row="need:stool"]').waitFor();
    await page.evaluate(()=>document.querySelector('.mm-toast-holder').innerHTML='');
    assert.match(await owned.locator('.ml-row[data-row="need:stool"]').innerText(),/Marked by you/);
    assert.equal(await owned.locator('.ml-row[data-row="need:chair"] .ml-unown').count(),0);
    assert.match(await owned.locator('.ml-row[data-row="need:chair"] .ml-src').innerText(),/From your Foundation/);
    await owned.locator('.ml-row[data-row="need:stool"] .ml-unown').click();
    await money.locator('details[data-ledger-group="setup-space"] .ml-row[data-row="need:stool"] .ml-own').waitFor();
    assert.match(await page.locator('.mm-toast').innerText(),/moved back to To open/);
    await page.waitForFunction(t=>document.querySelector('.ml-summary h2').innerText===t,total);
    // A source label goes to its milestone and marks the list there.
    await money.locator('details[data-ledger-group="setup-space"] summary .ml-src').click();
    await page.locator('.cx-list').waitFor();
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.tab),'milestone');
    assert.equal(await page.locator('.cx-list.mm-target-pulse').count(),1);
    // Monthly: the brief's eyebrow and lead.
    await page.evaluate(()=>MMConnected.showMoneyRow('monthly',''));
    await page.locator('.ml-tabs [data-id=monthly][aria-pressed=true]').waitFor();
    assert.equal(await money.locator('.ml-eyebrow').innerText(),'MONTHLY BILLS');
    assert.match(await money.locator('.ml-summary').innerText(),/Simple monthly estimates · Consumables auto-estimated per visit/);
    assert.match(await money.locator('.ml-cta p').innerText(),/See how many patients cover these bills/);
    // Profits: two arcs, the 0 to 40 slider, synced until she changes something.
    await money.locator('.ml-tabs [data-id=profits]').click();
    await page.locator('#pf-hero').waitFor();
    assert.match(await money.locator('.ml-eyebrow').innerText(),/^AT \d+ PATIENTS? \/ WK$/);
    assert.match(await money.locator('#pf-hero h2.pf-figure').innerText(),/^[+-]\$[\d,]+\s*\/mo est\. profit$/);
    assert.equal(await money.locator('#pf-hero .ml-donut circle[stroke]').count(),2);
    assert.match(await money.locator('#pf-hero').innerText(),/(Break-even: \d+ patients? \/ wk|At these prices, visits do not cover your bills) · Covers \$[\d,]+\/mo bills( est\.)?/);
    assert.match(await money.locator('#pf-hero .ml-legend').innerText(),/Fixed bills[\s\S]*Projected profit/);
    assert.equal(await page.locator('#pf-range').getAttribute('max'),'40');
    assert.match(await money.locator('.pf-card').first().innerText(),/Auto-estimated consumables: \$[\d.]+\/visit/);
    const save=page.locator('#pf-save');
    assert.equal(await save.innerText(),'Synced with My Menu ✓');
    assert.ok(await save.isDisabled());
    assert.match(await money.locator('.ml-cta').innerText(),/Like these numbers\?/);
    const price=page.locator('[data-pf=amount][data-offer="off:1"]');
    await price.fill('95');
    assert.equal(await save.innerText(),'Review changes in My Menu →');
    assert.match(await page.locator('[data-leaves-for="off:1"]').innerText(),/Leaves \$85/);
    await save.click();
    await page.locator('[data-mm-confirm=yes]').waitFor();
    assert.equal(await page.locator('nav [aria-current=page]').getAttribute('data-v'),'myMenu');
    assert.equal(await page.evaluate(()=>MMCompanionHost.guide().vision.offerings.find(o=>o.id==='off:1').amount),65);
    await page.locator('[data-mm-confirm=yes]').click();
    await page.waitForFunction(()=>MMCompanionHost.guide().vision.offerings.find(o=>o.id==='off:1').amount===95);
    assert.match(await page.locator('.mm-toast').innerText(),/My Menu updated with new prices & times/);

    // Undo restores $65.
    await page.locator('.mm-toast').getByRole('button',{name:'Undo'}).click();
    await page.waitForFunction(()=>MMCompanionHost.guide().vision.offerings.find(o=>o.id==='off:1').amount===65);
    await page.locator('nav [data-v=money]').click();
    await page.locator('[data-cx=moneyTab][data-id=profits], .ml-tabs [data-id=profits]').first().click();
    assert.equal(await page.locator('#pf-save').innerText(),'Synced with My Menu ✓');
    assert.equal(await page.locator('[data-pf=amount][data-offer="off:1"]').inputValue(),'65');
    // The slider rolls the profit; at the end it shows the engine's figure.
    await page.locator('#pf-range').fill('20');
    const engineProfit=await page.evaluate(()=>MMCompanionHost.guide()&&MMConnected.G.profits(MMConnected.guide(),{perWeek:20}).profit);
    const want=(engineProfit>=0?'+':'-')+'$'+Math.round(Math.abs(engineProfit)).toLocaleString('en-US');
    await page.waitForFunction(w=>document.querySelector('#pf-hero .ml-roll').textContent===w,want);
    // Nothing sits on the bottom bar.
    const nav=await page.locator('.c-nav').boundingBox();
    if(nav&&nav.height){
      await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
      const cta=await money.locator('.ml-cta').last().boundingBox();
      assert.ok(cta.y+cta.height<=nav.y+1,'the last card clears the bar');
    }
    assert.deepEqual(errors,[]);
    console.log(width+' px ('+motion+' motion) passed: owned group, I own this and Undo, Need to buy, source link, Monthly copy, Profits parts, slider, save and Undo.');
  }finally{await page.close()}
}
(async()=>{
  const fixture=await import('../fixtures/connected-lib.mjs');
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL || 'chrome'});
  try{for(const [w,m] of [[320,'reduce'],[375,'no-preference'],[1280,'no-preference']])await check(browser,w,fixture,m)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
