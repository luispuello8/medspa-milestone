// Build 98: the Money polish layer (the founder's brief, December 4). Real engine and customer UI.
const openMoneyFolds = require('./money-folds-open.cjs');
// The donut, the owned group at $0 needed, source labels as links, Profits with two parts,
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
    await page.locator('.th-home').waitFor();
    const answers=fixture.A({role:'rn',services:['skin','inject'],region:'Rhode Island',owned:['chair']});
    await page.evaluate(({plan,answers})=>{
      const key='mm-companion-sample-v2',sample=JSON.parse(localStorage.getItem(key));
      sample.guide=plan;sample.answers=answers;localStorage.setItem(key,JSON.stringify(sample));
    // Build 124: her products have no opening figure until priced, so only the room had an amount and the donut one arc.
    // A quoted business filing gives a second part with a figure, so the donut still shows parts side by side.
    },{plan:fixture.G.setCost(fixture.lockedMenu(fixture.menu(fixture.vision(),{single:65})),fixture.K,'cost:business-registration',{amount:150,kind:'quote'},fixture.D),answers});
    await page.reload();
    await page.locator('.th-home').waitFor();
    await page.evaluate(()=>MMConnected.showMoneyRow('setup',''));
    const money=page.locator('.ml-money');
    await money.waitFor();
    // To open: the brief's eyebrow and lead, an SVG donut, figures in columns.
    assert.equal(await money.locator('.ml-eyebrow').innerText(),'TO OPEN');
    assert.match(await money.locator('.ml-summary').innerText(),/Simple opening estimates · Edit any amount anytime/);
    // One arc per part with an amount (Build 98 draws no arc for a part with nothing priced).
    const priced=(await money.locator('details.ml-group:not([data-ledger-group$="-owned"]) > summary').allInnerTexts()).filter(t=>/\$[1-9]/.test(t)).length;
    assert.ok(priced>=2);
    assert.equal(await money.locator('.ml-donut circle[stroke]').count(),priced);
    assert.equal(await money.evaluate(el=>getComputedStyle(el).fontVariantNumeric),'tabular-nums');
    // What she owns: its own group at $0 needed, each row $0 ✓.
    const owned=money.locator('details[data-ledger-group="setup-owned"]');
    assert.match(await owned.locator('summary').innerText(),/Owned or provided[\s\S]*\$0 needed/);
    assert.match(await owned.locator('.ml-row[data-row="need:chair"] > b').innerText(),/\$0 ✓/);
    // Build 124 (7d9d35f) removed I own this / Need to buy from room rows: they come from the opening inventory, where she confirms what she has.
    assert.equal(await money.locator('details[data-ledger-group="setup-space"] .ml-own').count(),0);
    // What her answers say links to Foundation, and is not hers to take back here.
    assert.equal(await owned.locator('.ml-row[data-row="need:chair"] .ml-unown').count(),0);
    assert.match(await owned.locator('.ml-row[data-row="need:chair"] .ml-src').innerText(),/From your Foundation/);
    // A source label goes to its milestone and marks the list there. Build 165: the milestone is its candle on My Road.
    await money.locator('details[data-ledger-group="setup-space"] summary .ml-src').click();
    await page.locator('.mr-chapter[data-chapter=space]').waitFor();
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.tab),'today');
    assert.equal(await page.locator('[data-cx=todayPeriod][data-id=journey]').getAttribute('aria-pressed'),'true');
    await page.locator('.mr-chapter.mm-target-pulse').waitFor();
    assert.equal(await page.locator('.mr-chapter.mm-target-pulse').count(),1);
    // Monthly: the brief's eyebrow and lead.
    await page.evaluate(()=>MMConnected.showMoneyRow('monthly',''));
    await page.locator('.ml-tabs [data-id=monthly][aria-pressed=true]').waitFor();
    assert.equal(await money.locator('.ml-eyebrow').innerText(),'MONTHLY BILLS');
    assert.match(await money.locator('.ml-summary').innerText(),/Simple monthly estimates · Consumables auto-estimated per visit/);
    assert.match(await money.locator('.ml-cta p').innerText(),/See how many patients cover these bills/);
    // Profits: two arcs, the 0 to 40 slider, synced until she changes something.
    await money.locator('.ml-tabs [data-id=profits]').click();
    await page.locator('#pf-month-result').waitFor();
    assert.match(await money.locator('#pf-month-result').innerText(),/Before taxes and owner pay/);
    assert.equal(await page.locator('[data-pf=calendar]').first().getAttribute('max'),'40');
    const editor=money.locator('.pc-edit').first();
    if(!await editor.evaluate(el=>el.open))await editor.locator('summary').click();
    assert.match(await money.locator('.pf-card').first().innerText(),/Auto-estimated consumables: \$[\d.]+\/visit/);
    const save=page.locator('#pf-save');
    assert.equal(await save.innerText(),'Synced with My Menu ✓');
    assert.ok(await save.isDisabled());
    assert.match(await money.locator('.ml-cta').innerText(),/Like these numbers\?/);
    const price=page.locator('[data-pf=amount][data-offer="off:1"]');
    await price.fill('95');
    assert.equal(await save.innerText(),'Review changes in My Menu →');
    assert.match(await page.locator('[data-equation="off:1"]').innerText(),/\$85 per visit/);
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
    await page.locator('[data-pf=calendar]').first().fill('20');
    assert.equal(await page.locator('[data-pf=calendar]').first().inputValue(),'20');
    assert.match(await page.locator('#pc-recap').innerText(),/working days.*visits/);
    // Nothing sits on the bottom bar.
    const nav=await page.locator('.c-nav').boundingBox();
    if(nav&&nav.height){
      await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
      const cta=await money.locator('.ml-cta').last().boundingBox();
      assert.ok(cta.y+cta.height<=nav.y+1,'the last card clears the bar');
    }
    assert.deepEqual(errors,[]);
    console.log(width+' px ('+motion+' motion) passed: donut parts, owned group, source link, Monthly copy, Profits parts, slider, save and Undo.');
  }finally{await page.close()}
}
(async()=>{
  const fixture=await import('../fixtures/connected-lib.mjs');
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL || 'chrome'});
  try{for(const [w,m] of [[320,'reduce'],[375,'no-preference'],[1280,'no-preference']])await check(browser,w,fixture,m)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
