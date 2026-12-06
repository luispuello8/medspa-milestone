// Walk a new anonymous founder from service selection to a locked menu, then edit a specific item from Vision.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');

async function check(browser, width) {
  const page = await browser.newPage({viewport:{width,height:812},hasTouch:width<=375,reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror', e=>errors.push(e.message));
  page.setDefaultTimeout(8000);
  await page.route('**/*',route=>{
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
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if (process.env.SHOTS && width===375) {
      await page.locator('.c-toast').waitFor({state:'detached'});
      await page.screenshot({path:path.join(process.env.SHOTS,name+'.png')});
    }
  };
  try {
    await page.goto('https://companion.test/companion?sample=1');
    await tap(page.locator('nav [data-v=services]'));
    await tap(action('status-add','skin'));
    await tap(action('service','skin'));
    await tap(action('facial-path','hands-on'));
    await tap(action('facial-brand','brand:face-reality'));
    await tap(action('facial-item','prod:face-reality-ultra-gentle-cleanser'));
    await tap(action('facial-item','prod:face-reality-hydracalm-mask'));
    await tap(page.getByRole('button',{name:/^Build my vision/i}));
    await tap(action('finish-service-vision').last());
    await tap(button(page,'Continue to My Menu'));
    await tap(button(page,'Price my first treatment'));

    const drawer = page.locator('.mq-batch');
    const signature = drawer.locator('[data-record="trt:signature"]');
    const hydrating = drawer.locator('[data-record="trt:hydrating"]');
    await tap(drawer.locator('[data-visit="trt:signature"]'));
    assert.equal(await signature.locator('[name=amount]').inputValue(),'120');
    assert.match(await signature.locator('.mq-sources').innerText(),/60-minute visit/);
    await signature.locator('[name=amount]').fill('95');
    assert.match(await signature.locator('[data-net]').innerText(),/After supplies: \$85/);
    await tap(drawer.locator('[data-visit="trt:hydrating"]'));
    assert.equal(await hydrating.locator('[name=amount]').inputValue(),'');
    await hydrating.locator('[name=amount]').fill('105');
    await hydrating.locator('[name=minutes]').fill('50');
    await tap(button(drawer,'Filter'));
    await tap(drawer.locator('[data-filter-family=micro]'));
    assert.match(await drawer.locator('[data-family-note]').innerText(),/joins your vision as Opening/);
    await tap(drawer.locator('[data-visit=micro]'));
    await tap(drawer.locator('[data-record=micro] [data-remove-row]'));
    await tap(drawer.locator('[data-family=skin]'));
    assert.equal(await signature.locator('[name=amount]').inputValue(),'95');
    assert.equal(await hydrating.locator('[name=minutes]').inputValue(),'50');
    await shot('Menu-drawer');

    const detail = page.locator('.mq-detail');
    await tap(button(drawer,'Hydrojelly Mask'));
    await detail.getByLabel('Add my own product').check();
    await detail.getByLabel('Product name').fill('Studio rose mask');
    await detail.getByLabel('Add-on price ($)').fill('25');
    await tap(button(detail,'During visit'));
    await tap(button(detail,'Select add-on'));
    assert.match(await drawer.locator('.mq-grid').innerText(),/Studio rose mask/);
    assert.equal((await offers()).length,0,'selection has not written any offers');
    await tap(button(drawer,'Add 3 to menu'));
    await drawer.waitFor({state:'detached'});
    let items = await offers();
    assert.deepEqual(items.map(o=>[o.service,o.label,o.amount,o.minutes]),[
      ['skin','Signature facial',95,60],['skin','Hydrating facial',105,50],['skin','Hydrojelly Mask',25,0]
    ]);
    assert(items[0].uses.some(i=>i.id==='prod:face-reality-ultra-gentle-cleanser'));
    const extra = items[2], treatment = items[0];
    assert.deepEqual(extra.uses.map(i=>i.name),['Studio rose mask']);
    assert(!await page.evaluate(()=>MMCompanionHost.guide().vision.services.find(s=>s.id==='micro').inVision));
    await tap(button(page,'Build my menu'));
    await action('menu-unlock').waitFor();
    await shot('Locked-menu');
    await page.reload();
    await tap(page.locator('nav [data-v=services]'));
    const vision = page.locator('.mq-vision-items');
    await vision.waitFor();
    assert.match(await vision.innerText(),/Hydrojelly Mask[\s\S]*\$25[\s\S]*During visit[\s\S]*Studio rose mask/);
    assert.match(await vision.innerText(),/Signature facial[\s\S]*\$95[\s\S]*60 min/);
    if (process.env.SHOTS && width===375) await vision.evaluate(section=>section.scrollIntoView({block:'center'}));
    await shot('Menu-in-Vision');
    await tap(action('menu-edit-from-vision',extra.id));
    await tap(button(page,'Keep menu locked'));
    assert(await page.evaluate(()=>MMCompanionHost.guide().vision.myMenu.locked));
    await tap(page.locator('nav [data-v=services]'));
    await tap(action('menu-edit-from-vision',extra.id));
    await tap(button(page,'Unlock and edit'));
    await detail.waitFor();
    assert.equal(await page.locator('nav [aria-current=page]').getAttribute('data-v'),'myMenu');
    assert.match(await detail.locator('.mq-products').innerText(),/Studio rose mask/);
    await detail.getByLabel('Menu name').fill('Rose mask upgrade');
    await detail.getByLabel('Add-on price ($)').fill('30');
    await tap(button(detail,'+10 min'));
    await tap(button(detail,'Save changes'));
    await detail.waitFor({state:'detached'});
    await tap(page.locator('nav [data-v=services]'));
    assert.match(await vision.innerText(),/Rose mask upgrade[\s\S]*\$30[\s\S]*10 min/);
    await tap(action('menu-edit-from-vision',treatment.id));
    const edit = page.locator('.md-add').last();
    await edit.locator('[name=amount]').fill('98');
    await tap(button(edit,'Save changes'));
    await edit.waitFor({state:'detached'});
    await tap(button(page,'Build my menu'));
    await action('menu-unlock').waitFor();
    await page.reload();
    await tap(page.locator('nav [data-v=services]'));
    assert.match(await vision.innerText(),/Signature facial[\s\S]*\$98[\s\S]*60 min/);
    assert.match(await vision.innerText(),/Rose mask upgrade[\s\S]*\$30[\s\S]*Studio rose mask/);
    items = await offers();
    assert.deepEqual(items.map(o=>o.id),[treatment.id,'off:2',extra.id]);
    assert(await page.evaluate(()=>MMCompanionHost.guide().vision.myMenu.locked));
    if (width===375) {
      await tap(page.locator('nav [data-v=myMenu]'));
      await tap(action('menu-unlock'));
      await tap(action('menu-add-service','skin').first());
      await tap(button(drawer,'LED Light'));
      const device = detail.locator('[name=product][value="MMV-020"]');
      if (!await device.isVisible()) await detail.getByRole('button',{name:/^See all /}).click();
      await device.check();
      await detail.getByLabel('Add-on price ($)').fill('35');
      await tap(button(detail,'+15 min'));
      await tap(button(detail,'Select add-on'));
      await tap(button(drawer,'Filter'));
      await tap(drawer.locator('[data-filter-family=micro]'));
      await tap(drawer.locator('[data-visit=micro]'));
      const micro=drawer.locator('[data-record=micro]');
      await micro.locator('[name=amount]').fill('250');
      await micro.locator('[name=minutes]').fill('50');
      await tap(button(micro,'Also offer as an add-on'));
      await detail.getByLabel('Add-on price ($)').fill('40');
      await tap(button(detail,'+10 min'));
      await tap(button(detail,'Select add-on'));
      await tap(button(drawer,'Add 3 to menu'));
      await drawer.waitFor({state:'detached'});
      await page.reload();
      const saved=await offers();
      const led=saved.find(o=>o.label==='LED Light');
      assert.deepEqual(led.uses.map(i=>[i.id,i.kind]),[['MMV-020','system']]);
      assert.deepEqual(saved.filter(o=>o.service==='micro').map(o=>[o.kind,o.amount,o.minutes]),[['treatment',250,50],['enhancement',40,10]]);
      assert(await page.evaluate(()=>MMCompanionHost.guide().vision.services.find(s=>s.id==='micro').inVision));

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
    console.log(width+' × 812 passed: fresh Vision, multi-select and filter, editable suggestion, two facials and a linked add-on, lock, same-item edits and reload.');
  } finally { await page.close(); }
}

(async()=>{
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL || 'chrome'});
  try { for (const width of [375,320,768,1280]) await check(browser,width); }
  finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
