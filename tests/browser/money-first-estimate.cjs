// Exercise a personal plan on this browser, including controls that sample mode hides.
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
      await page.goto('https://studio.test/companion');
      const nav=id=>page.locator('nav [data-v="'+id+'"]').click();
      const button=name=>page.getByRole('button',{name,exact:true});
      const shot=async(id,el)=>{
        if(width!==375 || !process.env.MM_SCREEN_DIR)return;
        await el.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
        await el.screenshot({path:path.join(process.env.MM_SCREEN_DIR,id+'.jpg'),quality:85,type:'jpeg',animations:'disabled'});
      };
      await button('Guide to your plan').click();
      const guideSheet=page.locator('.cx-sheet').filter({has:page.locator('.lp-guide')});
      await shot('Plan-guide',guideSheet);
      await guideSheet.getByRole('button',{name:'Close'}).click();
      await page.locator('.has-layer').waitFor({state:'detached'});
      await nav('myMenu');
      await button('Build my menu').click();
      const seal=page.locator('[data-v-action=menu-unlock]');
      const card=page.locator('.tm-sheet.is-final');
      await seal.waitFor();
      assert.equal(await page.getByText(/save & sync my plan/i).count(),0);
      assert(await seal.locator('img').evaluate(el=>el.getBoundingClientRect().width>=70));
      assert.equal(await card.locator('.tm-cat').first().evaluate(el=>getComputedStyle(el).filter),'grayscale(1)');
      await shot('Locked-menu',card);
      await seal.click();
      if(width===375)assert(await page.locator('.vf-unlocking .vf-ember span').evaluate(el=>el.getAnimations().some(a=>a.animationName==='tm-turn-key')));
      await button('Build my menu').click();
      assert.equal(await page.locator('[id="mm-hint-menu-unlock"]').count(),0);
      const setup=page.locator('[data-cx=menuBudgetPane][data-id=setup]');
      const startCost=await setup.locator('strong').innerText();
      await setup.click();
      assert.equal(await page.locator('.ml-summary h2').innerText(),startCost);
      const group=page.locator('details').filter({has:page.locator('[data-id="need:skincare"]')});
      await group.locator('summary').click();
      assert.match(await group.innerText(),/Face Reality/);
      await button('Add an opening cost').click();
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
      await nav('myMenu');
      await page.locator('[data-cx=menuBudgetPane][data-id=monthly]').click();
      const rent=page.locator('[data-cx=ledgerItem][data-id="cost:rent"]');
      await rent.locator('xpath=ancestor::details/summary').click();
      // E-64: one advertised rent is a comparison under her line, not her rent and not in the total.
      const rentLine=rent.locator('xpath=ancestor::div[contains(@class,"ml-line")]');
      assert.match(await rentLine.innerText(),/For comparison: One suite in North Providence, RI · \$1,000 a month/);
      assert.equal(await rent.locator('b').innerText(),'');
      await rent.click();
      const layer=page.locator('.c-layer.is-open').last();
      await layer.locator('input[name=value]').fill('1200');await layer.getByRole('button',{name:'Save',exact:true}).click();
      await page.waitForFunction(()=>MMCompanionHost.guide().money.expenses['cost:rent'].amount===1200);
      await page.locator('.has-layer').waitFor({state:'detached'});
      await button('Add a monthly bill').click();
      await form.locator('select').selectOption('custom');
      await form.locator('[name=name]').fill('Phone');
      await form.locator('[name=amount]').fill('40');
      await form.getByRole('button',{name:'Save cost'}).click();
      await page.waitForFunction(()=>Object.values(MMCompanionHost.guide().money.expenses).some(l=>l.label==='Phone'&&l.amount===40));
      await page.locator('.has-layer').waitFor({state:'detached'});
      await page.locator('[data-cx=moneyPane][data-id=menu]').click();
      const row=page.locator('li.om-missing');
      assert.match(await row.innerText(),/\$55 after estimated skincare/);
      await shot('Money-first-visit',page.locator('.om-projection'));
      await row.locator('input').fill('18');await row.getByRole('button',{name:'Save'}).click();
      assert.equal(await page.locator('.om-contribution').innerText(),'Each $65 facial leaves $47 toward your fixed costs.');
      await button('Mark numbers reviewed').click();
      await page.reload();await nav('money');
      assert.equal(await page.locator('.om-contribution').innerText(),'Each $65 facial leaves $47 toward your fixed costs.');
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
