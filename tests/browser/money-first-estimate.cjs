// Exercise a personal plan on this browser, including controls that sample mode hides.
const openMoneyFolds = require('./money-folds-open.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');

(async () => {
  const f = await import('../fixtures/connected-lib.mjs');
  const publicDir = path.resolve(__dirname, '../../public');
  const browser = await chromium.launch({channel:'chrome'});
  try {
    for (const width of [320, 375, 890, 1280]) {
      const page = await browser.newPage({viewport:{width,height:812},hasTouch:width<600,reducedMotion:width===375?'no-preference':'reduce'});
      await openMoneyFolds(page);
      const errors = [];
      page.on('pageerror',e=>errors.push(e.message));
      await page.clock.setFixedTime(new Date('2026-12-04T15:00:00Z'));
      await page.route('**/*',route=>{
        const url=new URL(route.request().url());
        if(url.origin!=='https://studio.test')return route.abort();
        const file=path.join(publicDir,url.pathname==='/companion'?'companion.html':url.pathname);
        return fs.existsSync(file)&&fs.statSync(file).isFile()?route.fulfill({path:file}):route.fulfill({status:404});
      });
      const priced=f.G.setOffering(f.vision(),f.K,{name:'Signature Facial',service:'skin',kind:'treatment',
        uses:[f.CLEANSER,f.MASK],minutes:60,amount:65,status:'ready'},f.D);
      const plan=f.G.completeServiceVision(f.input(priced),'know');
      await page.addInitScript(snapshot=>{
        if(!localStorage.getItem('mm-launch-preview-v2'))localStorage.setItem('mm-launch-preview-v2',JSON.stringify(snapshot));
      },{v:1,phase:'workspace',answers:f.A(),work:{guide:plan}});
      await page.addInitScript(() => { const k = 'mm-companion-ui-v1'; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({kept: {tour: 'off|'}})); });   // Build 183: Ember's tour has its own walk (build-183)
      await page.goto('https://studio.test/companion');
      const nav=id=>page.locator('nav [data-v="'+id+'"]').click();
      const button=name=>page.getByRole('button',{name,exact:true});
      const shot=async(id,el)=>{
        if(width!==375 || !process.env.MM_SCREEN_DIR)return;
        await el.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
        await el.screenshot({path:path.join(process.env.MM_SCREEN_DIR,id+'.jpg'),quality:85,type:'jpeg',animations:'disabled'});
      };

      await page.locator('.has-layer').waitFor({state:'detached'});
      await nav('myMenu');
      // Build 154: nothing locks. Her priced facial counts at once: the payback estimate sits on top of her menu.
      const slip=page.locator('.tm-payback');
      await slip.waitFor();
      assert.equal(await page.locator('[data-v-action=menu-unlock],[data-v-action=menu-done],.vf-ember').count(),0,'no lock or seal');
      assert.equal(await page.getByText(/save & sync my plan/i).count(),0);
      assert.match(await page.locator('.tm-seal').innerText(),/Candle 02 · Menu ready/);
      await shot('Menu-ready',page.locator('.tm-sheet'));
      await nav('money');
      await page.locator('[data-cx=moneyPane][data-id=setup]').click();
      await page.locator('[data-cx=moneyPane][data-id=setup][aria-pressed=true]').waitFor();
      assert.match(await page.locator('.ml-summary h2').innerText(),/[$][0-9]/);
      // Build 96: groups by milestone, open; her skincare line is a first order with its products named (Build 103 words).
      // Build 124: the one skincare placeholder row became a row per product from her vision (the opening inventory),
      // each a first purchase. A product with no price reads "No figure yet", never $0.
      const skin=page.locator('.ml-row[data-row="inv:vision:'+f.CLEANSER+'"]');
      assert.match(await skin.innerText(),/Ultra Gentle Gel Cleanser[\s\S]*First time purchase/);
      assert.match(await skin.innerText(),/No figure yet/);
      assert.doesNotMatch(await skin.innerText(),/\$0(?![.,]?\d)/);
      assert.match(await page.locator('.ml-row[data-row="inv:vision:'+f.MASK+'"]').innerText(),/HydraCalm Mask[\s\S]*First time purchase/);
      assert.match(await page.locator('details.ml-group').filter({has:skin}).locator('summary').first().innerText(),/M1 · Services[\s\S]*For your services/);
      await button('+ Add a cost').click();
      const form=page.locator('.c-layer.is-open form').last();
      await form.locator('select').selectOption('custom');
      await form.locator('[name=name]').fill('Mirror installation');
      await form.locator('[name=amount]').fill('125');
      await form.getByRole('button',{name:'Save cost'}).click();
      await page.waitForFunction(()=>Object.values(MMCompanionHost.guide().money.expenses).some(l=>l.label==='Mirror installation'&&l.amount===125));
      await page.locator('.has-layer').waitFor({state:'detached'});
      await button('Opening budget · Add amount').click();
      await page.locator('input[name=capital]').fill('5000');
      await button('Preview investment').click();
      await button('Save this change').click();
      await page.waitForFunction(()=>MMCompanionHost.guide().money.capital===5000);
      await page.locator('.has-layer').waitFor({state:'detached'});
      // My Menu's To open / Monthly money card was replaced by the payback slip on Dec 6 (7bad1e8); open Monthly in Money.
      await page.locator('[data-cx=moneyPane][data-id=monthly]').click();
      await page.locator('[data-cx=moneyPane][data-id=monthly][aria-pressed=true]').waitFor();
      // Rent is under Space & Room, and her own figure replaces any estimate in the same row.
      const rentRow=()=>page.locator('.ml-row').filter({has:page.locator('[data-id="cost:rent"]')});
      assert.match(await page.locator('details.ml-group').filter({has:rentRow()}).locator('summary').first().innerText(),/M5 · Space & Room[\s\S]*Space & Room/);
      await rentRow().locator('.ml-edit').click();
      const rentForm=page.locator('form.ml-inline[data-id="cost:rent"]');
      await rentForm.locator('input').fill('1200');await rentForm.getByRole('button',{name:'Save'}).click();
      await page.waitForFunction(()=>MMCompanionHost.guide().money.expenses['cost:rent'].amount===1200);
      assert.match(await rentRow().innerText(),/\$1,200\/mo/);
      await button('+ Add a bill').click();
      await form.locator('select').selectOption('custom');
      await form.locator('[name=name]').fill('Phone');
      await form.locator('[name=amount]').fill('40');
      await form.getByRole('button',{name:'Save cost'}).click();
      await page.waitForFunction(()=>Object.values(MMCompanionHost.guide().money.expenses).some(l=>l.label==='Phone'&&l.amount===40));
      await page.locator('.has-layer').waitFor({state:'detached'});
      // Profits: the facial leaves $55 after the sourced skincare estimate; her own consumables replace it.
      await page.locator('[data-cx=moneyPane][data-id=profits]').click();
      assert.match(await page.locator('.pf-card').first().innerText(),/\$55 per visit est\./);
      await shot('Money-first-visit',page.locator('#pf-month-result'));
      await page.locator('[data-cx=moneyPane][data-id=monthly]').click();
      const cons=page.locator('.ml-row',{hasText:'consumables'}).first();
      await cons.locator('.ml-edit').click();
      const consForm=page.locator('form.ml-inline[data-kind=supply]').first();
      await consForm.locator('input').fill('18');await consForm.getByRole('button',{name:'Save'}).click();
      await page.locator('[data-cx=moneyPane][data-id=profits]').click();
      assert.match(await page.locator('.pf-card').first().innerText(),/\$47 per visit/);
      await button('Mark numbers reviewed').click();
      await page.reload();await nav('money');
      await page.locator('[data-cx=moneyPane][data-id=profits]').click();
      assert.match(await page.locator('.pf-card').first().innerText(),/\$47 per visit/);
      assert.doesNotMatch(await page.locator('.pf-card').first().innerText(),/\$47 per visit est/);
      assert(await page.locator('nav').evaluate(n=>{
        const r=n.getBoundingClientRect();
        return [...n.querySelectorAll('button')].every(b=>{
          const x=b.getBoundingClientRect(), label=b.querySelector('span').getBoundingClientRect();
          return x.left>=r.left-1 && x.right<=r.right+1 && label.right<=x.right+1 && label.left>=x.left-1;
        });
      }));
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert.deepEqual(errors,[]);await page.close();console.log(width+' px personal plan passed');
    }
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
