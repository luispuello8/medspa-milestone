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
  // Build 170: a second tap in the same spot within half a second is a ghost tap and is ignored, so on a phone the walk
  // takes a breath between taps, as a person does.
  const tap = async locator => { if (width<=375) { await locator.tap(); await page.waitForTimeout(520); } else await locator.click(); };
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

    const drawer = page.locator('.mq-batch'), detail = page.locator('.mq-detail');
    // Build 174: the family names are the services' own, the same as in Services and My Menu.
    assert.match(await drawer.locator('.mq-filter-list').textContent(),/Chemical peels/);
    assert.doesNotMatch(await drawer.locator('.mq-filter-list').textContent(),/Exfoliation & Peels|Laser & Energy|Body Treatments/);
    assert.equal(await drawer.locator('.mq-rail [aria-pressed=true]').getAttribute('data-family'),'skin');
    // Build 166 ("Tap, Tap, Price, Voilà"): one treatment at a time. The one button says what is missing until it says
    // exactly what it adds; the picker folds to one line; nothing starts ticked; a published price is never filled in.
    const cta = drawer.locator('footer button');
    assert.equal(await cta.innerText(),'Pick a treatment above');
    assert.equal(await cta.getAttribute('aria-disabled'),'true');
    await tap(drawer.locator('[data-visit="trt:signature"]'));
    assert(await drawer.locator('.mq-pick').isHidden(),'the picker folds once she picks');
    assert.match(await drawer.locator('.mq-picked').innerText(),/Signature facial[\s\S]*Change/);
    assert.equal(await drawer.locator('[name=name]').inputValue(),'Signature facial');
    assert.equal(await drawer.locator('[name=amount]').inputValue(),'','a published price is never filled in for her');
    assert.match(await drawer.locator('.mq-sources').innerText(),/Suggested \$120 · A 60-minute visit/);
    assert.equal(await drawer.locator('[data-price="120"]').count(),1,'the published price is one tap away');
    assert.equal(await drawer.locator('.mq-tile[aria-pressed=true]').count(),0,'nothing starts ticked');
    assert.equal(await drawer.locator('details.mq-uses').count(),0,'products are open, not folded');
    assert.match(await cta.innerText(),/^Set price for Signature facial ↓$/);
    await tap(drawer.locator('.mq-tile[data-use="prod:face-reality-ultra-gentle-cleanser"]'));
    assert.equal(await drawer.locator('[data-count]').innerText(),'1 picked');
    await drawer.locator('.mq-next').waitFor();
    await tap(cta);
    await page.waitForFunction(()=>document.activeElement?.name==='amount');
    await drawer.locator('[name=amount]').fill('95');
    assert.match(await drawer.locator('[data-net]').innerText(),/After supplies: \$85/);
    await tap(drawer.locator('[data-min="60"]'));
    // Change opens the picker again; another family's note; her price and time stay when she picks again here.
    await tap(button(drawer,'Change'));
    await tap(button(drawer,'Filter'));
    await tap(drawer.locator('[data-filter-family=micro]'));
    assert.match(await drawer.locator('[data-family-note]').innerText(),/joins your vision as Opening/);
    await tap(button(drawer,'Filter')); await tap(drawer.locator('[data-filter-family=skin]'));
    await tap(drawer.locator('[data-visit="trt:signature"]'));
    assert.equal(await drawer.locator('[name=amount]').inputValue(),'95');
    assert.equal(await drawer.locator('[name=minutes]').inputValue(),'60');
    assert.equal(await drawer.locator('.mq-tile[aria-pressed=true]').count(),1);
    assert.equal(await drawer.locator('.mq-extras, .mq-grid').count(),0,'add-ons are not in the add sheet');
    await shot('Menu-drawer');
    assert.equal((await offers()).length,0,'picking has not written any offers');
    assert.equal(await cta.innerText(),'Add Signature facial · $95 · 60m ✓');
    if (width === 1280 && motion === 'reduce') {
      // A real second click can hit the tab underneath the disappearing Save button.
      await cta.scrollIntoViewIfNeeded();
      const box = await cta.boundingBox();
      await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2, {delay:30});
    } else await tap(cta);
    await drawer.waitFor({state:'detached'});
    assert.equal(await page.locator('nav [aria-current=page]').getAttribute('data-v'),'myMenu','Save stays in My Menu');
    assert.equal((await offers()).length,1,'Save creates the treatment once');

    assert.equal(await page.locator('.tm-sheet [data-v-action=menu-add-service]:visible, .tm-sheet [data-v-action=menu-pick-service]:visible').count(),1);
    // The second treatment: the sheet again from My Menu. Her TruHydro device is one tap, not ticked for her.
    await tap(action('menu-add-service','skin').first());
    await tap(drawer.locator('[data-visit="trt:hydro"]'));
    assert.equal(await drawer.locator('[name=amount]').inputValue(),'');
    await drawer.locator('[name=amount]').fill('165');
    await drawer.locator('[name=minutes]').fill('60');
    await tap(drawer.locator('.mq-tile[data-use="MMV-001"]'));
    await tap(button(drawer,'Add Hydrodermabrasion · $165 · 60m ✓'));
    await drawer.waitFor({state:'detached'});

    // Build 176 (Lu): the add-on ideas live in "Add an add-on" only. One tap picks one, a price adds it.
    assert.equal(await page.locator('.tm-quick-addons').count(),0,'no add-on ideas card on My Menu');
    await tap(action('menu-add-extra'));
    const extras = page.locator('.mq-batch');
    await extras.waitFor();
    await tap(extras.locator('.mq-grid button').filter({hasText:'Hydrojelly Mask'}));
    await extras.locator('.mq-addon [name=amount]').fill('25');
    await tap(extras.locator('footer button'));
    await extras.waitFor({state:'detached'});
    await page.waitForFunction(()=>MMCompanionHost.guide().vision.offerings.some(o=>o.label==='Hydrojelly Mask'));
    let items = await offers();
    assert.deepEqual(items.map(o=>[o.service,o.label,o.amount,o.minutes ?? null]),[
      ['skin','Signature facial',95,60],['skin','Hydrodermabrasion',165,60],['skin','Hydrojelly Mask',25,null]
    ]);
    assert.deepEqual(items[0].uses.map(i=>i.id),['prod:face-reality-ultra-gentle-cleanser']);
    assert(items[1].uses.some(i=>i.id==='MMV-001'));
    const device=await page.evaluate(()=>MMCompanionHost.guide().shop.needs.find(n=>n.id==='hydro'));
    assert.equal(device.menuProduct.id,'MMV-001');assert.equal(device.cost.value,2950);
    const extra = items[2], treatment = items[0];
    assert.deepEqual(extra.uses,[],'no product fits a hydrojelly mask yet, so none is linked for her');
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
    await detail.getByLabel('Add my own product').check();
    await detail.getByLabel('Product name').fill('Studio rose mask');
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
      await tap(action('menu-add-extra'));
      const ledSheet = page.locator('.mq-batch');
      await ledSheet.waitFor();
      await tap(ledSheet.locator('.mq-grid button').filter({hasText:/^LED Light/}));
      await ledSheet.locator('.mq-addon [name=amount]').fill('35');
      await tap(ledSheet.locator('footer button'));
      await ledSheet.waitFor({state:'detached'});
      await page.waitForFunction(()=>MMCompanionHost.guide().vision.offerings.some(o=>o.label==='LED Light'));
      await tap(action('menu-add-service','skin').first());
      await tap(button(drawer,'Filter'));
      await tap(drawer.locator('[data-filter-family=micro]'));
      await tap(drawer.locator('[data-visit=micro]'));
      await drawer.locator('[name=amount]').fill('250');
      await drawer.locator('[name=minutes]').fill('50');
      await tap(drawer.locator('footer button'));
      await drawer.waitFor({state:'detached'});
      await page.reload();
      const saved=await offers();
      const ledOffer=saved.find(o=>o.label==='LED Light');
      assert.deepEqual(ledOffer.uses.map(i=>[i.id,i.kind]),[['MMV-020','system']]);
      assert.equal(ledOffer.amount,35);
      assert.deepEqual(saved.filter(o=>o.service==='micro').map(o=>[o.kind,o.amount,o.minutes]),[['treatment',250,50]]);
      assert(await page.evaluate(()=>MMCompanionHost.guide().vision.services.find(s=>s.id==='micro').inVision));
      // Both populated families share the same entry on All.
      await tap(page.locator('nav [data-v=myMenu]'));
      await page.locator('.tm-sheet').waitFor();
      assert.equal(await page.locator('.tm-sheet [data-v-action=menu-add-service]:visible, .tm-sheet [data-v-action=menu-pick-service]:visible').count(),1);
      // Build 157: something already on her menu taps off, after one question.
      await tap(page.locator('nav [data-v=myMenu]'));
      await tap(action('menu-add-service','skin').first());
      await tap(button(drawer,'Filter'));
      await tap(drawer.locator('[data-filter-family=micro]'));
      await tap(drawer.locator('[data-visit=micro][data-saved]'));
      const ask = page.locator('.mmv-confirm');
      assert.match(await ask.innerText(),/Take .+ off your menu\?/);
      await tap(ask.locator('[data-mm-confirm=yes]'));
      await page.waitForFunction(()=>!MMCompanionHost.guide().vision.offerings.some(o=>o.service==='micro'));
      assert.equal(await drawer.locator('[data-visit=micro][data-saved]').count(),0);
      await tap(drawer.locator('header button').first());
      await drawer.waitFor({state:'detached'});

      // One slot below the engine limit: her own treatment fills it; the next one is refused with nothing written.
      const newFamily=await page.evaluate(()=>{
        const h=MMCompanionHost;
        h.change(plan=>{
          for (let i=plan.offerings.length;i<23;i++) plan=h.G.setOffering(plan,h.knowledge,{name:'Limit test '+i,service:'skin',kind:'treatment',status:'ready'},h.today());
          return plan;
        },true);
        return h.guide().vision.services.find(s=>!s.inVision).id;
      });
      const own = async (familyId, name) => {
        await tap(page.locator('nav [data-v=myMenu]'));
        await tap(action('menu-add-service','skin').first());
        await tap(button(drawer,'Filter'));
        await tap(drawer.locator('[data-filter-family="'+familyId+'"]'));
        await tap(button(drawer,'+ My own treatment'));
        assert.equal(await drawer.locator('footer button').innerText(),'Name your treatment ↑');
        await drawer.locator('[name=name]').fill(name);
        await drawer.locator('[name=amount]').fill('100');
        await drawer.locator('[name=minutes]').fill('45');
        await tap(button(drawer,'Add '+name+' · $100 · 45m ✓'));
      };
      await own(newFamily,'First custom');
      await drawer.waitFor({state:'detached'});
      assert.equal((await offers()).length,24);
      assert.equal((await offers()).filter(o=>o.service===newFamily && o.label==='First custom').length,1);
      const another=await page.evaluate(()=>MMCompanionHost.guide().vision.services.find(s=>!s.inVision).id);
      await own(another,'Second custom');
      await page.getByText(/Your menu holds up to 24 items/).waitFor();
      assert.equal((await offers()).length,24);
      assert(!await page.evaluate(id=>MMCompanionHost.guide().vision.services.find(s=>s.id===id).inVision,another),'a refused save writes nothing');
      await tap(drawer.locator('header button').first());
      await drawer.waitFor({state:'detached'});
      console.log('375 px passed: LED add-on from the quick card, a new service family, a saved treatment taken off, and nothing written past the 24-item limit.');
    }
    assert.deepEqual(errors,[]);
    console.log(width+' × 812 ('+motion+') passed: first ceremony, automatic drawer, no lock, TruHydro in opening costs, later edits and reload.');
  } finally { await page.close(); }
}

(async()=>{
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL || 'chrome'});
  try { for (const width of liveStaging?[375]:[375,320,768,1280]) await check(browser,width,width>=768?'no-preference':'reduce'); await check(browser,375,'no-preference'); await check(browser,1280,'reduce'); }
  finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
