// Build 103: To open as the founder approved it (December 4). Build 104: sections start folded with an Ember tip once,
// and Profits leads with the projected profit. A TruHydro picked in Services counts once a treatment on
// her menu uses it; sections are chapters that fold (remembered), Services folds per treatment, rows carry a picture,
// the product, its maker and a One-time purchase chip. Real engine and customer UI. SHOTS=dir saves screenshots.
// Build 249: one picture per card (the peek strip is gone). Build 250: Services brings two cards, Treatment equipment
// (the machine, by treatment) and Professional skincare (one opening order per brand; her picks are inside it).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const shots = process.env.SHOTS || '';
async function check(browser, width, fx) {
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce',deviceScaleFactor:shots?2:1});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(6000);
  const origin='https://companion.test';
  await page.clock.setFixedTime(new Date(fx.D+'T17:00:00Z'));
  await page.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.origin!==origin)return /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)?r.continue():r.abort();
    if(url.pathname==='/build.json')return r.fulfill({json:{}});
    const file=path.join(assets,url.pathname==='/companion'?'companion.html':url.pathname);
    return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.fulfill({status:404,body:''});
  });
  try {
    // Her vision names the TruHydro; her menu has a facial and Glownar, a hydro treatment.
    let p=fx.G.setPreference(fx.vision(),fx.K,'hydro',{systems:['MMV-001']},fx.D);
    p=fx.G.unlockMenu(fx.lockedMenu(fx.menu(p,{single:65})),fx.D);
    p=fx.G.completeMenu(fx.G.setOffering(p,fx.K,{name:'Glownar',service:'skin',kind:'treatment',approaches:['device-assisted'],visit:'trt:hydro',uses:[],minutes:60,amount:150,status:'ready'},fx.D),fx.K,fx.D);
    await page.goto(origin+'/companion?sample=1');
    await page.locator('.th-home').waitFor();
    await page.evaluate(({plan,answers})=>{
      const key='mm-companion-sample-v2',s=JSON.parse(localStorage.getItem(key));
      s.guide=plan;s.answers=answers;localStorage.setItem(key,JSON.stringify(s));localStorage.removeItem('mm-money-folds-v2');
    },{plan:p,answers:fx.A({role:'esthetician',services:['skin'],region:'Rhode Island'})});
    await page.reload();
    await page.locator('.th-home').waitFor();
    await page.locator('.c-nav button:has-text("Money")').first().click();
    const money=page.locator('.ml-money');
    await money.waitFor();
    await page.evaluate(()=>document.fonts.ready);
    const services=money.locator('details.ml-group[data-ledger-group="setup-equipment"]');
    assert.match(await services.locator('summary').first().innerText(),/M1 · Services[\s\S]*Treatment equipment[\s\S]*est\./);
    // Build 104: every section starts folded, with its total and a peek of its pictures, and Ember says how to open one.
    assert.equal(await money.locator('details.ml-group[open]').count(),0);
    assert.equal(await money.locator('[data-cx=moneyFolds]').innerText(),'Open all');
    assert.equal(await services.locator('summary .ml-category-art img').count(),1);
    const hint=money.locator('.mm-control-hint');
    assert.match(await hint.innerText(),/Tap a section to see its costs\./);
    if(shots)await page.screenshot({path:path.join(shots,'To-open-folded-'+width+'.png'),fullPage:true});
    // Tapping a section opens it, and its parts inside are open.
    await services.locator('summary').first().click();
    await page.waitForFunction(()=>document.querySelector('.ml-money details.ml-group[data-ledger-group="setup-equipment"]').open);
    assert.equal(await services.locator('details.ml-part:not([open])').count(),0);
    // Got it: the tip does not come back.
    await hint.getByRole('button',{name:/Dismiss tip/}).click();
    await page.reload();await page.locator('.th-home').waitFor();
    await page.locator('.c-nav button:has-text("Money")').first().click();
    await money.waitFor();
    assert.equal(await money.locator('.mm-control-hint').count(),0);
    assert.equal(await services.evaluate(d=>d.open),true,'the section she opened is still open');
    await money.locator('[data-cx=moneyFolds]').click();
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('.ml-money details.ml-group')).every(d=>!d.open));
    await money.locator('[data-cx=moneyFolds]').click();
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('.ml-money details.ml-group')).every(d=>d.open));
    // The machine is its own part, named for the treatment, with its picture, product, maker and chip.
    const hydro=services.locator('details.ml-part').filter({hasText:'Glownar'}).first();
    assert.match(await hydro.locator('summary').innerText(),/Glownar[\s\S]*Hydro facial system · 1 purchase/);
    const row=money.locator('.ml-row[data-row="need:hydro"]');
    const text=await row.innerText();
    assert.match(text,/TruHydro 2-in-1/);assert.match(text,/Glownar · Hydro facial system/);
    assert.match(text,/One-time purchase/);assert.match(text,/Your pick/);assert.match(text,/est\./);
    assert.equal(await row.locator('.ml-thumb img').getAttribute('src'),'/images/candle-01/illustrations/hydro.webp');
    assert.ok(await row.locator('.ml-row-text a[href^="https://"]').count(),'the estimate links its source');
    // Build 250: her picks are in their brand's opening order, one row per brand, under Professional skincare.
    assert.equal(await money.locator('.ml-row[data-row="inv:vision:'+fx.CLEANSER+'"]').count(),0);
    assert.match(await money.locator('details[data-ledger-group="setup-skincare"] .ml-row[data-row="inv:vision:brand:brand:face-reality"]').innerText(),/Face Reality[\s\S]*Opening order[\s\S]*2 picks from Services/);
    // Space & Room is chapter M5, Business M4.
    assert.match(await money.locator('details.ml-group[data-ledger-group="setup-space"] summary').first().innerText(),/M5 · Space & Room[\s\S]*Space & Room/);
    assert.match(await money.locator('details.ml-group[data-ledger-group="setup-business"] summary').first().innerText(),/M4 · Business[\s\S]*Business setup/);
    // The new type is on Money only.
    assert.match(await money.evaluate(el=>getComputedStyle(el).fontFamily),/Plus Jakarta Sans/);
    assert.match(await money.locator('.ml-summary h2').evaluate(el=>getComputedStyle(el).fontFamily),/Cormorant Garamond/);
    if(shots)await page.screenshot({path:path.join(shots,'To-open-'+width+'.png'),fullPage:true});
    // Close all: every section folds, and a folded section shows its total and a peek of its pictures.
    await money.locator('[data-cx=moneyFolds]').click();
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('.ml-money details.ml-group')).every(d=>!d.open));
    assert.equal(await money.locator('[data-cx=moneyFolds]').innerText(),'Open all');
    assert.equal(await services.locator('summary .ml-category-art img').count(),1);
    // One section open; remembered after a reload.
    await services.locator('summary').first().click();
    await page.reload();await page.locator('.th-home').waitFor();
    await page.locator('.c-nav button:has-text("Money")').first().click();
    await money.waitFor();
    assert.deepEqual(await page.evaluate(()=>Array.from(document.querySelectorAll('.ml-money details.ml-group')).filter(d=>d.open).map(d=>d.dataset.ledgerGroup)),['setup-equipment']);
    if(shots)await page.screenshot({path:path.join(shots,'To-open-one-open-'+width+'.png'),fullPage:true});
    // I own this still works on a row inside a part, and the machine leaves the total.
    await money.locator('.ml-row[data-row="need:hydro"] .ml-own').click();
    await page.waitForFunction(()=>MMCompanionHost.guide().shop.needs.find(n=>n.id==='hydro').state==='owned');
    // Profits leads with the projected profit at her weekly patients, with break-even under it (Build 104).
    // Build 249 (ChatGPT's compact summary): "Your potential", the figure a month, then revenue, supplies and overhead.
    await money.locator('.ml-tabs [data-id=profits]').click();
    const hero=money.locator('#pf-month-result');await hero.waitFor();
    // Build 111 (6e9ec8c) reworded the hero for the month projection; bills with no amount are named, never counted as $0.
    assert.match(await hero.innerText(),/^YOUR POTENTIAL\s+-?\$[\d,.]+\s+\/ month\s+After known costs\s+Before taxes and owner pay\.[\s\S]*Revenue[\s\S]*Treatment supplies[\s\S]*Monthly overhead[\s\S]*\d+ bill amounts to add/i);
    if(shots)await page.screenshot({path:path.join(shots,'Profits-'+width+'.png')});
    assert.deepEqual(errors,[]);
    console.log(width+' px passed: TruHydro counted from her menu with picture, maker and chip; folded by default with the Ember tip; M chapters; open, Open all, Close all, remembered fold; I own this; Profits figure.');
  }finally{await page.close()}
}
(async()=>{
  const fx=await import('../fixtures/connected-lib.mjs');
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL || 'chrome'});
  try{for(const w of [320,375,1280])await check(browser,w,fx)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
