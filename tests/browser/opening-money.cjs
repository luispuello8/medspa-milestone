// Run with PW pointing to a directory containing playwright-core.
const openMoneyFolds = require('./money-folds-open.cjs');
// Run with --menu for the full Menu to Money proof on a disposable plan.
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || require.resolve('playwright-core', {paths: [process.env.PW || process.cwd()]}));
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const origin = 'http://localhost:4274';
const assets = path.resolve(__dirname, '../../public');

async function check(browser, width, checkMenu) {
  const context = await browser.newContext({viewport: {width, height:812}, reducedMotion:'reduce'});
  const page = await context.newPage();
  await openMoneyFolds(page);
  await page.clock.setFixedTime(new Date('2026-12-03T17:00:00Z'));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const name = url.pathname === '/companion' ? 'companion.html' : url.pathname.slice(1);
    try { return await route.fulfill({body:await fs.readFile(path.join(assets,name)),contentType:({'js':'application/javascript','css':'text/css','html':'text/html','webp':'image/webp','png':'image/png'})[path.extname(name).slice(1)]}); }
    catch { return route.fulfill({status:404,body:''}); }
  });
  const tab = name => page.locator('nav [data-v="' + name + '"]').click();
  const reloadMoney = async () => { await page.reload(); await tab('money'); await page.locator('.ml-money').waitFor(); await page.locator('[data-cx=moneyPane][data-id=setup]').click(); const row=page.locator('.ml-row[data-row="need:microderm-device"]'); if(await row.count()&&!(await row.isVisible())) await row.locator('xpath=ancestor::details/summary').click(); };
  // Build 97: the row that holds the purchase carries the ledger id (its Edit button opens the order once one is placed).
  const purchase = page.locator('.ml-row[data-row="need:microderm-device"]');
  const updateCost = values => page.evaluate(values => {
    const h=MMCompanionHost;
    h.change(p=>h.G.setBuy(p,h.knowledge,'microderm-device',values,h.today()),true);
  },values);
  try {
    await page.goto(origin+'/companion?sample=1');
    await page.evaluate(() => {
      const h=MMCompanionHost,G=h.G,K=h.knowledge,day=h.today();
      h.change(p=>{
        p=G.setIntent(p,K,'skin','open',day);
        p=G.setApproaches(p,K,'skin',['hands-on'],day);
        p=G.saveVision(p,K,day);
        p=G.setOffering(p,K,{name:'Opening facial',service:'skin',kind:'treatment',approaches:['hands-on'],minutes:60,amount:95,status:'ready'},day);
        p=G.setBuy(p,K,'microderm-device',{status:'researching',product:'MMV-016'},day);
        return G.completeMenu(p,K,day);
      },true);
      h.syncMenuTab(true);
    });
    await reloadMoney();
    // The published record supplies the amount and day. A future recheck can change either.
    const record = await page.evaluate(()=>MMCompanionHost.knowledge.catalog.records.find(r=>r.id==='MMV-016'));
    const source=purchase.locator('a');
    if (await page.evaluate(()=>MMCompanionHost.guide().shop.needs.find(n=>n.id==='microderm-device').cost.stale)) {
      assert.equal(await source.count(),0);
    } else {
      assert.match(await purchase.innerText(),/Auto-estimated/);
      assert.ok((await purchase.innerText()).includes('$'+record.upfront.toLocaleString('en-US')+' est.'));
      assert.equal(await source.getAttribute('href'),record.source);
      assert((await source.getAttribute('title')).includes(record.checkedOn));
    }
    await updateCost({status:'quoted',quote:801.25}); await reloadMoney();
    assert.match(await purchase.innerText(),/Your quote/);
    assert.match(await purchase.innerText(),/801\.25/);
    assert.equal(await source.count(),0);
    await updateCost({status:'ordered',paid:784,ref:'OPENING-TEST'}); await reloadMoney();
    assert.match(await purchase.innerText(),/Paid/);
    assert.doesNotMatch(await purchase.innerText(),/est\./);
    assert.match(await purchase.innerText(),/\$784/);
    const savedPurchase = () => page.evaluate(()=>JSON.parse(localStorage.getItem('mm-companion-sample-v2')).guide.buy['microderm-device']);
    const receipt = await savedPurchase();
    assert.equal(receipt.paid,784);
    if (checkMenu) {
      // Build 96: Money's Profits tab is the projection; Monthly holds the bills.
      const menu=()=>page.locator('[data-cx=moneyPane][data-id=profits]').click(); await menu(); const card=page.locator('.ml-money');
      const cards=page.locator('.pf-card');
      assert.ok(await page.evaluate(()=>Boolean(MMCompanionHost.guide().money.visit)), 'Requires Claude’s guide.money.visit implementation.');
      assert.match(await cards.first().innerText(),/Opening facial/);
      await page.locator('[data-cx=moneyPane][data-id=monthly]').click();
      const rentRow=page.locator('.ml-row').filter({has:page.locator('[data-id="cost:rent"]')});
      await rentRow.locator('.ml-edit').click();
      const bill=page.locator('form.ml-inline[data-id="cost:rent"]');await bill.locator('input').fill('1300');await bill.getByRole('button',{name:'Save'}).click();
      await page.waitForFunction(()=>MMCompanionHost.guide().money.expenses['cost:rent'].amount===1300);
      await menu();
      const menuId = await page.evaluate(() => MMCompanionHost.guide().money.visit.treatments[0].id);
      const editNumbers = () => page.getByRole('button', {name:'Set your expected visit mix'}).click();
      const form = page.locator('.om-inputs');
      const sales = form.locator('[name="sales:' + menuId + '"]');
      const supplies = form.locator('[name="cost:' + menuId + '"]');
      const saveNumbers = async () => {
        await form.getByRole('button', {name:'Save my numbers'}).click();
        await form.waitFor({state:'detached'});
      };
      await editNumbers();
      await supplies.fill('15');
      await saveNumbers();
      await menu();
      // The Profits card says it as an equation since the Day/Week/Month planner (5d09f08); her own supplies carry no "est.".
      assert.match(await cards.first().innerText(), /\$95 price − \$15 supplies = \$80 per visit/);
      assert.doesNotMatch(await cards.first().innerText(), /\$80 per visit est/);
      await editNumbers();
      await sales.fill('5');
      await saveNumbers();
      await reloadMoney(); await menu();
      // Build 111 (6e9ec8c) dropped the "Using your expected mix" note: Profits projects her mix onto the month's working days.
      assert.match(await card.innerText(), /working days in December · 5 visits/);
      const mix = () => page.evaluate(() => MMCompanionHost.guide().money.visit.mix);
      assert.equal((await mix()).revenue, 475);
      assert.equal((await mix()).visits, 5);
      const intent = value => page.evaluate(value=>{
        const h=MMCompanionHost;h.change(p=>h.G.setIntent(p,h.knowledge,'skin',value,h.today()),true);
      },value);
      await intent('considering'); await reloadMoney(); await menu();
      assert.equal(await cards.count(),0);
      assert.equal(await mix(),null);
      assert.deepEqual(await savedPurchase(),receipt);
      await intent('open'); await tab('myMenu');
      // Build 154: nothing locks; Profits always shows her menu as it is, never a blank "Menu unlocked" screen.
      assert.equal(await page.locator('[data-v-action=menu-unlock],[data-v-action=menu-done],.vf-ember').count(),0,'no lock or seal');
      await tab('money'); await menu(); assert.equal(await cards.count(),1);
      assert.doesNotMatch(await card.innerText(),/Menu unlocked/);
      await page.getByRole('button',{name:/Receipts/}).click();const receipts=page.locator('.cx-sheet');assert.match(await receipts.innerText(),/\$784/);await receipts.getByRole('button',{name:'Close'}).click();await receipts.waitFor({state:'detached'});
      await tab('myMenu');
      await page.getByRole('button',{name:'Edit Opening facial',exact:true}).click();
      const service = page.locator('form.md-form');
      await service.getByLabel('Price per visit ($)',{exact:true}).fill('107');
      await service.getByRole('button',{name:'Save changes'}).click();
      await page.waitForFunction(()=>MMCompanionHost.guide().vision.offerings.some(o=>o.label==='Opening facial' && o.amount===107));
      assert.ok(await page.evaluate(()=>MMCompanionHost.guide().vision.myMenu.counts));
      await reloadMoney(); await menu();
      assert.equal(await cards.count(),1);
      assert.equal(await cards.first().locator('[data-pf=amount]').inputValue(),'107');
      assert.deepEqual(await savedPurchase(),receipt);
      assert.equal((await mix()).revenue,535);
      assert.equal((await mix()).visits,5);
      await editNumbers();
      assert.equal(await supplies.inputValue(),'15');
      await sales.fill('');
      await saveNumbers();
      await reloadMoney(); await menu();
      assert.equal(await mix(),null);
      assert.match(await cards.first().innerText(), /\$107 price − \$15 supplies = \$92 per visit/);
      // The sandbox saves to My Menu only when she asks. The price sits under "Edit price, time & supplies" (5d09f08).
      await cards.first().locator('details.pc-edit > summary').click();
      await cards.first().locator('[data-pf=amount]').fill('110');
      assert.equal(await page.evaluate(()=>MMCompanionHost.guide().vision.offerings.find(o=>o.label==='Opening facial').amount),107);
      // Build 108/154: Profits asks once before changing her menu; nothing relocks.
      await page.getByRole('button',{name:'Review changes in My Menu →'}).click();
      await page.getByRole('button',{name:'Save menu changes'}).click();
      await page.waitForFunction(()=>MMCompanionHost.guide().vision.offerings.some(o=>o.label==='Opening facial' && o.amount===110));
      assert.ok(await page.evaluate(()=>MMCompanionHost.guide().vision.myMenu.counts));
      if (process.env.MM_PROOF_SCREENSHOT && width === 375) {
        await card.screenshot({path:process.env.MM_PROOF_SCREENSHOT});
      }
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
    assert.deepEqual(errors,[]);
    console.log(width+' px: '+(checkMenu?'connected menu and purchases':'sourced estimate, quote, receipt and reload')+' passed');
  } finally { await context.close(); }
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'chrome'});
  try { for (const width of [320,375,1280]) await check(browser,width,process.argv.includes('--menu')); }
  finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
