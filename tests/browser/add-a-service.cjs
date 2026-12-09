// Walk a new anonymous founder from service selection to a menu that counts (Build 154: nothing locks), then edit a
// specific item from Vision.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const liveStaging = process.env.MM_TEST_STAGING==='1';
const assets = path.resolve(__dirname, '../../public');

async function check(browser, width, motion = 'reduce') {
  const page = await browser.newPage({viewport:{width,height:812},hasTouch:width<=375,reducedMotion:motion});
  const errors = [];
  page.on('pageerror', e=>errors.push(e.message));
  page.setDefaultTimeout(liveStaging?18000:8000);
  if (!liveStaging) await page.route('**/*',route=>{
    const {hostname,pathname} = new URL(route.request().url());
    if (hostname !== 'companion.test') return route.abort();
    if (pathname === '/build.json') return route.fulfill({json:{}});
    const file = path.join(assets,pathname==='/companion'?'companion.html':pathname);
    return fs.existsSync(file) ? route.fulfill({path:file}) : route.fulfill({status:404,body:''});
  });
  const tap = locator => width<=375 ? locator.tap() : locator.click();
  const button = (scope,name) => scope.getByRole('button',{name,exact:true});
  const action = (cmd,id) => page.locator('[data-v-action="'+cmd+'"]'+(id?'[data-v-id="'+id+'"]':''));
  const offers = () => page.evaluate(()=>MMCompanionHost.guide().vision.offerings);
  const shot = async name => {
    // A tab slides in about 30px when motion is on; measure once it has settled.
    await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth,null,{timeout:2500}).catch(()=>{});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if (process.env.SHOTS && width===375) {
      await page.locator('.c-toast').waitFor({state:'detached'});
      await page.screenshot({path:path.join(process.env.SHOTS,name+'.png')});
    }
  };
  try {
    await page.goto(liveStaging?'https://test.medspamilestone.com/companion?sample=1':'https://companion.test/companion?sample=1');
    await tap(page.locator('nav [data-v=services]'));
    await tap(action('status-add','skin'));
    await tap(action('service','skin'));
    await tap(action('facial-path','hybrid'));
    await tap(action('facial-brand','brand:face-reality'));
    await tap(action('facial-item','prod:face-reality-ultra-gentle-cleanser'));
    await tap(action('facial-item','prod:face-reality-hydracalm-mask'));
    await tap(action('facial-shelf','equipment').first());
    const hydroDevice=action('facial-device-add','MMV-001');
    const glownar=page.locator('details[data-device-brand]').filter({has:hydroDevice});
    if (!await hydroDevice.isVisible()) await tap(glownar.locator('summary'));
    await tap(hydroDevice);
    await tap(page.getByRole('button',{name:/^Build my vision/i}));
    await tap(action('finish-service-vision').last());
    const ceremony=page.locator('.vc-bridge');
    await ceremony.waitFor();
    assert.match(await ceremony.locator('h1').innerText(),/Your vision is lit\.\s*Now, what are you charging\?/);
    assert.match(await ceremony.locator('.vc-picks').innerText(),/Facials · Face Reality · TruHydro/);
    assert.equal(await ceremony.locator('.vc-thumbs i').count(),3);
    assert.match(await ceremony.locator('[aria-current=step]').innerText(),/02 My Menu[\s\S]*Set 1 price/);
    assert.equal((await ceremony.innerText()).includes('—'),false);
    assert.equal(await ceremony.getAttribute('data-motion'),motion==='reduce'?'still':'full');
    if(motion==='reduce')assert.equal(await ceremony.locator('.mmc-fire').evaluate(el=>getComputedStyle(el).opacity),'1');
    if(motion==='no-preference')await ceremony.locator('.vc-ember').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
    assert(!await page.evaluate(()=>MMCompanionHost.guide().shop.needs.some(n=>n.viaMenu && n.menuProduct?.id==='MMV-001')));
    if (width===375 && motion==='no-preference') {
      await page.waitForTimeout(7200);
      assert(await ceremony.isVisible(),'the founder controls when to leave the ceremony');
    }
    await shot('Vision-ceremony');
    if (width===320) {
      await tap(button(ceremony,'Stay in Services'));
      await ceremony.waitFor({state:'detached'});
      await tap(page.locator('nav [data-v=myMenu]'));
      await tap(action('menu-add-service','skin').first());
    } else await tap(button(ceremony,'Price my first treatment →'));

    const drawer = page.locator('.mq-batch');
    assert.match(await drawer.locator('.mq-filter-list').textContent(),/Exfoliation & Peels/);
    assert.equal(await drawer.locator('.mq-rail [aria-pressed=true]').getAttribute('data-family'),'skin');
    const signature = drawer.locator('[data-record="trt:signature"]');
    const hydro = drawer.locator('[data-record="trt:hydro"]');
    await tap(drawer.locator('[data-visit="trt:signature"]'));
    assert.equal(await signature.locator('[name=amount]').inputValue(),'120');
    assert.match(await signature.locator('.mq-sources').innerText(),/60-minute visit/);
    await signature.locator('[name=amount]').fill('95');
    assert.match(await signature.locator('[data-net]').innerText(),/After supplies: \$85/);
    await tap(drawer.locator('[data-visit="trt:hydro"]'));
    assert.equal(await hydro.locator('[name=amount]').inputValue(),'');
    await hydro.locator('[name=amount]').fill('165');
    await hydro.locator('[name=minutes]').fill('60');
    await tap(button(drawer,'Filter'));
    await tap(drawer.locator('[data-filter-family=micro]'));
    assert.match(await drawer.locator('[data-family-note]').innerText(),/joins your vision as Opening/);
    await tap(drawer.locator('[data-visit=micro]'));
    await tap(drawer.locator('[data-record=micro] [data-remove-row]'));
    await tap(button(drawer,'Filter')); await tap(drawer.locator('[data-filter-family=skin]'));
    assert.equal(await signature.locator('[name=amount]').inputValue(),'95');
    assert.equal(await hydro.locator('[name=minutes]').inputValue(),'60');
    await shot('Menu-drawer');

    const detail = page.locator('.mq-detail');
    await tap(button(drawer,'Add-ons ↓'));
    await tap(button(drawer,'Hydrojelly Mask'));
    // Build 157: an add-on opens the same card as a treatment, in place. No second sheet.
    assert.equal(await detail.count(),0,'no add-on sheet');
    const mask = drawer.locator('fieldset.mq-addon').first();
    assert.equal(await mask.locator('[name=name]').inputValue(),'Hydrojelly Mask');
    await tap(button(mask,'+ My own product'));
    await mask.getByLabel('Product name').fill('Studio rose mask');
    await mask.getByLabel('Add-on price ($)').fill('25');
    await tap(button(mask,'During visit'));
    assert.match(await drawer.locator('.mq-grid').innerText(),/Studio rose mask/);
    // From Services: her chosen products as picture tiles, already selected on a new treatment.
    assert(await signature.locator('.mq-tile[aria-pressed=true]').count()>0,'Signature facial starts with her products from Services');
    assert.equal(await signature.locator('details.mq-uses').count(),0,'products are open, not folded');
    assert.equal((await offers()).length,0,'selection has not written any offers');
    await tap(button(drawer,'Add 3 to menu'));
    await drawer.waitFor({state:'detached'});
    let items = await offers();
    assert.deepEqual(items.map(o=>[o.service,o.label,o.amount,o.minutes]),[
      ['skin','Signature facial',95,60],['skin','Hydrodermabrasion',165,60],['skin','Hydrojelly Mask',25,0]
    ]);
    assert(items[0].uses.some(i=>i.id==='prod:face-reality-ultra-gentle-cleanser'));
    assert(items[1].uses.some(i=>i.id==='MMV-001'));
    const device=await page.evaluate(()=>MMCompanionHost.guide().shop.needs.find(n=>n.id==='hydro'));
    assert.equal(device.menuProduct.id,'MMV-001');assert.equal(device.cost.value,2950);
    const extra = items[2], treatment = items[0];
    assert.deepEqual(extra.uses.map(i=>i.name),['Studio rose mask']);
    assert(!await page.evaluate(()=>MMCompanionHost.guide().vision.services.find(s=>s.id==='micro').inVision));
    await page.locator('.tm-payback').waitFor();
    assert(await page.evaluate(()=>MMCompanionHost.guide().vision.myMenu.counts));
    assert.equal(await page.locator('[data-v-action=menu-unlock],[data-v-action=menu-done],.vf-ember').count(),0,'no lock or seal');
    await shot('Menu-ready');
    // Build 157: the Profits-to-Today button this walk once followed is gone; the Money walks cover Profits now.

    await tap(page.locator('nav [data-v=services]'));
    // Build 154: her saved vision is never locked; Finished opens My Menu with no second ceremony.
    assert.equal(await action('vision-unlock').count(),0);
    await tap(page.locator('.mm-vision-dock .mm-finished'));
    await page.waitForFunction(()=>document.querySelector('nav [aria-current=page]')?.dataset.v==='myMenu');
    assert.equal(await ceremony.count(),0);
    await page.reload();
    // Build 158: Services no longer repeats her menu under "From My Menu" (the founder). Her items are read and edited in My Menu.
    await tap(page.locator('nav [data-v=services]'));
    await page.locator('.fa-world').first().waitFor();
    assert.equal(await page.locator('.mq-vision-items').count(),0,'Services does not repeat her menu');
    await tap(page.locator('nav [data-v=myMenu]'));
    const vision = page.locator('#stage');
    const line = id => page.locator('[data-menu-line="'+id+'"]');
    await line(extra.id).waitFor();
    assert.match(await line(extra.id).innerText(),/Hydrojelly Mask[\s\S]*\$25/);
    assert.match(await line(treatment.id).innerText(),/Signature facial[\s\S]*\$95[\s\S]*60 min/);
    await shot('Menu-in-My-Menu');
    await tap(line(extra.id).locator('.tm-edit'));
    await detail.waitFor();
    assert.equal(await page.locator('nav [aria-current=page]').getAttribute('data-v'),'myMenu');
    assert.match(await detail.locator('.mq-products').innerText(),/Studio rose mask/);
    await detail.getByLabel('Menu name').fill('Rose mask upgrade');
    await detail.getByLabel('Add-on price ($)').fill('30');
    await tap(button(detail,'+10 min'));
    await tap(button(detail,'Save changes'));
    await detail.waitFor({state:'detached'});
    await line(extra.id).filter({hasText:'Rose mask upgrade'}).waitFor();
    assert.match(await line(extra.id).innerText(),/Rose mask upgrade[\s\S]*\$30/);
    await tap(line(treatment.id).locator('.tm-edit'));
    const edit = page.locator('.md-add').last();
    await edit.locator('[name=amount]').fill('98');
    await tap(button(edit,'Save changes'));
    await edit.waitFor({state:'detached'});
    await page.waitForFunction(()=>MMCompanionHost.guide().vision.offerings.some(o=>o.amount===98));
    await page.reload();
    await tap(page.locator('nav [data-v=myMenu]'));
    await line(treatment.id).waitFor();
    assert.match(await line(treatment.id).innerText(),/Signature facial[\s\S]*\$98[\s\S]*60 min/);
    assert.match(await line(extra.id).innerText(),/Rose mask upgrade[\s\S]*\$30/);
    assert(await page.evaluate(id=>MMCompanionHost.guide().vision.offerings.find(o=>o.id===id).uses.some(u=>/Studio rose mask/.test(u.name||'')),extra.id),'the add-on keeps its product');
    items = await offers();
    assert.deepEqual(items.map(o=>o.id),[treatment.id,'off:2',extra.id]);
    assert(await page.evaluate(()=>MMCompanionHost.guide().vision.myMenu.counts));
    if (width===375 && !liveStaging) {
      // Build 157: add-ons offer what she chose in Services, so she picks the LED device there first.
      await page.evaluate(()=>{const h=MMCompanionHost;h.change(p=>h.G.setPreference(p,h.knowledge,'led',{systems:['MMV-020']},h.today()),true);});
      await tap(page.locator('nav [data-v=myMenu]'));
      await tap(action('menu-add-service','skin').first());
      await tap(drawer.locator('[data-extra-index]').filter({hasText:/^LED Light/}));
      const ledCard = drawer.locator("fieldset.mq-addon").first();
      const device = ledCard.locator(`[data-use="MMV-020"]`);
      if (await device.getAttribute('aria-pressed')!=='true') await tap(device);
      await ledCard.getByLabel("Add-on price ($)").fill("35");
      await tap(button(ledCard,"+15 min"));
      await tap(button(drawer,'Filter'));
      await tap(drawer.locator('[data-filter-family=micro]'));
      await tap(drawer.locator('[data-visit=micro]'));
      const micro=drawer.locator('[data-record=micro]');
      await micro.locator('[name=amount]').fill('250');
      await micro.locator('[name=minutes]').fill('50');
      await tap(button(micro,'Also offer as an add-on'));
      const microExtra = drawer.locator('[data-record="extra-micro"]');
      await microExtra.getByLabel('Add-on price ($)').fill('40');
      await tap(button(microExtra,'+10 min'));
      await tap(button(drawer,'Add 3 to menu'));
      await drawer.waitFor({state:'detached'});
      await page.reload();
      const saved=await offers();
      const led=saved.find(o=>o.label==='LED Light');
      assert.deepEqual(led.uses.map(i=>[i.id,i.kind]),[['MMV-020','system']]);
      assert.deepEqual(saved.filter(o=>o.service==='micro').map(o=>[o.kind,o.amount,o.minutes]),[['treatment',250,50],['enhancement',40,10]]);
      assert(await page.evaluate(()=>MMCompanionHost.guide().vision.services.find(s=>s.id==='micro').inVision));
      // Build 157: something already on her menu taps off, after one question.
      await tap(page.locator('nav [data-v=myMenu]'));
      await tap(action('menu-add-service','skin').first());
      await tap(drawer.locator('[data-extra-index][data-saved]').filter({hasText:/^LED Light/}));
      const ask = page.locator('.mmv-confirm');
      assert.match(await ask.innerText(),/Take LED Light off your menu?/);
      await tap(ask.locator('[data-mm-confirm=yes]'));
      await page.waitForFunction(()=>!MMCompanionHost.guide().vision.offerings.some(o=>o.label==='LED Light'));
      assert.equal(await drawer.locator('[data-extra-index][data-saved]').filter({hasText:/^LED Light/}).count(),0);
      await tap(drawer.locator('header button').first());
      await drawer.waitFor({state:'detached'});

      // Put this sample one slot below the engine limit, then exercise the regular drawer and a retry.
      const newFamily=await page.evaluate(()=>{
        const h=MMCompanionHost;
        h.change(plan=>{
          for (let i=plan.offerings.length;i<23;i++) plan=h.G.setOffering(plan,h.knowledge,{name:'Limit test '+i,service:'skin',kind:'treatment',status:'ready'},h.today());
          return plan;
        },true);
        return h.guide().vision.services.find(s=>!s.inVision).id;
      });
      await tap(page.locator('nav [data-v=myMenu]'));
      await tap(action('menu-add-service','skin').first());
      await tap(button(drawer,'Filter'));
      await tap(drawer.locator('[data-filter-family="'+newFamily+'"]'));
      for (const name of ['First custom','Second custom']) {
        await tap(button(drawer,'+ My own treatment'));
        const draftRow=drawer.locator('[data-record]').last();
        await draftRow.locator('[name=name]').fill(name);
        await draftRow.locator('[name=amount]').fill('100');
        await draftRow.locator('[name=minutes]').fill('45');
      }
      await tap(button(drawer,'Add 2 to menu'));
      await page.getByText(/Your menu holds up to 24 items/).waitFor();
      assert.equal((await offers()).length,23);
      assert(!await page.evaluate(id=>MMCompanionHost.guide().vision.services.find(s=>s.id===id).inVision,newFamily));
      await tap(button(drawer,'Remove Second custom'));
      await tap(button(drawer,'Add 1 to menu'));
      await drawer.waitFor({state:'detached'});
      assert.equal((await offers()).length,24);
      assert.equal((await offers()).filter(o=>o.service===newFamily && o.label==='First custom').length,1);
      console.log('375 px passed: catalog LED device, new service family and matching add-on, and no partial writes at the 24-item limit.');
    }
    assert.deepEqual(errors,[]);
    console.log(width+' × 812 ('+motion+') passed: first ceremony, automatic drawer, no lock, TruHydro in opening costs, later edits and reload.');
  } finally { await page.close(); }
}

(async()=>{
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL || 'chrome'});
  try { for (const width of liveStaging?[375]:[375,320,768,1280]) await check(browser,width,width>=768?'no-preference':'reduce'); await check(browser,375,'no-preference'); }
  finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
