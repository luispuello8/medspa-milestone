// Run with PW pointing to a directory containing playwright-core.
// The default check covers a real sourced cost. --menu also requires the connected engine.
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || require.resolve('playwright-core', {paths: [process.env.PW || process.cwd()]}));
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const origin = 'http://localhost:4274';
const assets = path.resolve(__dirname, '../../public');

async function check(browser, width, checkMenu) {
  const context = await browser.newContext({viewport: {width, height:812}, reducedMotion:'reduce'});
  const page = await context.newPage();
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
  const reloadMoney = async () => { await page.reload(); await tab('money'); await page.locator('.m-plan').waitFor(); };
  const purchase = page.locator('.m-plan [data-v="microderm-device"]');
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
    const source = purchase.locator('xpath=following-sibling::*[1][contains(@class,"om-source")]');
    if (await page.evaluate(()=>MMCompanionHost.guide().shop.needs.find(n=>n.id==='microderm-device').cost.stale)) {
      assert.equal(await source.count(),0);
    } else {
      assert.match(await purchase.innerText(),/Estimate/);
      assert.ok((await purchase.innerText()).includes('$'+record.upfront.toLocaleString('en-US')));
      assert.equal(await source.locator('a').getAttribute('href'),record.source);
      assert.equal(await source.locator('time').getAttribute('datetime'),record.checkedOn);
    }
    await updateCost({status:'quoted',quote:801.25}); await reloadMoney();
    assert.match(await purchase.innerText(),/supplier quote/);
    assert.match(await purchase.innerText(),/801\.25/);
    assert.equal(await source.count(),0);
    await updateCost({status:'ordered',paid:784,ref:'OPENING-TEST'}); await reloadMoney();
    assert.match(await purchase.innerText(),/paid/);
    assert.match(await purchase.innerText(),/\$784/);
    const savedPurchase = () => page.evaluate(()=>JSON.parse(localStorage.getItem('mm-companion-sample-v2')).guide.buy['microderm-device']);
    const receipt = await savedPurchase();
    assert.equal(receipt.paid,784);
    if (checkMenu) {
      const card=page.locator('.om-projection');
      assert.ok(await page.evaluate(()=>Boolean(MMCompanionHost.guide().money.visit)), 'Requires Claude’s guide.money.visit implementation.');
      assert.match(await card.locator('.om-treatments').innerText(),/Opening facial/);
      const intent = value => page.evaluate(value=>{
        const h=MMCompanionHost;h.change(p=>h.G.setIntent(p,h.knowledge,'skin',value,h.today()),true);
      },value);
      await intent('considering'); await reloadMoney();
      assert.equal(await card.locator('.om-treatments li').count(),0);
      assert.deepEqual(await savedPurchase(),receipt);
      await intent('open'); await tab('myMenu');
      await page.getByRole('button',{name:'Unlock menu to edit'}).click();
      await page.waitForFunction(()=>!MMCompanionHost.guide().vision.myMenu.locked);
      await tab('money'); assert.match(await card.innerText(),/Finish editing My Menu to update your numbers/);
      assert.equal(await card.locator('.om-result').count(),0);
      const updated = await page.evaluate(()=>{
        const h=MMCompanionHost,o=h.guide().vision.offerings.find(o=>o.label==='Opening facial');
        h.change(p=>h.G.setOffering(p,h.knowledge,{...h.G.offeringState(p,o.id),amount:107},h.today()),true);
        return h.guide().vision.offerings.find(x=>x.id===o.id).amount;
      });
      assert.equal(updated,107);
      await tab('myMenu'); await page.getByRole('button',{name:'Build my menu',exact:true}).click();
      await page.waitForFunction(()=>MMCompanionHost.guide().vision.myMenu.locked);
      await reloadMoney();
      assert.equal(await card.locator('.om-treatments li').count(),1);
      assert.match(await card.innerText(),/\$107 per visit/);
      assert.deepEqual(await savedPurchase(),receipt);
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
    assert.deepEqual(errors,[]);
    console.log(width+' px: '+(checkMenu?'connected menu and purchases':'sourced estimate, quote, receipt and reload')+' passed');
  } finally { await context.close(); }
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'chrome'});
  try { for (const width of [375,1280]) await check(browser,width,process.argv.includes('--menu')); }
  finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
