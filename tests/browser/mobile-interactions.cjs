// Run against the companion assets with Chrome or PW_ENGINE=webkit.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const {chapter} = require('./lib/road.cjs');
const root = path.resolve(__dirname, '../../public');
const origin = 'https://studio.test';
const build = require('../../release-manifest.json').builds[0].build;

async function check(browser, width, fixture) {
  const page = await browser.newPage({viewport:{width,height:820}, hasTouch:width<760, isMobile:width<760, reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(6500);
  await page.clock.setFixedTime(new Date(fixture.D+'T17:00:00Z'));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === '/build.json') return route.fulfill({json:{build, environment:'test',label:'Test',deployedAt:fixture.D}});
    const file = path.join(root,url.pathname === '/companion' ? 'companion.html' : url.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? route.fulfill({path:file}) : route.fulfill({status:404,body:''});
  });
  const top = () => page.locator('.c-layer.is-open').last();
  const money = () => page.locator('nav [data-v=money]').click();
  // Build 165: the Opening inventory sheet opens from the Space & Room candle on My Road (Stage your room), so the
  // sheet gestures are still walked on a sheet; My Suite shows the same list in the page.
  const inventory = async () => {
    await chapter(page, 'space');
    await page.locator('.mr-chapter .oi-staging [data-cx=todayInventory]').click();
    // Build 164: Content creation sits behind the row's filter button (the filter standard).
    await top().locator('.oi-views .cf-more').click(); await page.locator('.cf-pop').getByRole('button',{name:/^Content creation/}).click();
  };
  const close = async () => {
    const count = await page.locator('.c-layer.is-open').count();
    await top().getByRole('button',{name:'Close',exact:true}).first().click();
    await page.waitForFunction(n => document.querySelectorAll('.c-layer.is-open').length === n-1,count);
  };
  const item = id => top().locator('[data-id="preset:gear_'+id+'"].oi-row');
  const answer = text => top().locator('label').filter({hasText:text}).first().click();
  const amount = () => page.evaluate(() => MMCompanionHost.guide().money.board.setup.total);
  const drag = async (element, dx, dy) => {
    const box = await element.boundingBox();
    const x=box.x+box.width/2, y=box.y+box.height/2;
    await page.mouse.move(x,y); await page.mouse.down();
    await page.mouse.move(x+dx,y+dy,{steps:6}); await page.mouse.up();
  };
  try {
    await page.goto(origin+'/companion?sample=1');
    await page.locator('nav [data-v=services]').waitFor();
    await page.evaluate(({plan,answers}) => {
      const key='mm-companion-sample-v2', sample=JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key,JSON.stringify({...sample,guide:plan,answers}));
    },{plan:fixture.lockedMenu(),answers:fixture.A()});
    await page.reload();
    // The tabs must track the visible bottom through scroll, keyboard-sized viewports and tab changes.
    if(width<760){
      const nav=page.getByRole('navigation',{name:'Sections'});
      for(const id of ['today','services','myMenu','money','suite']){
        await nav.locator('[data-v="'+id+'"]').click();
        if(id==='today') await chapter(page,'space');
        for(const height of [820,520,820]){
          await page.setViewportSize({width,height});
          await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight/2));
          await page.waitForFunction(()=>{
            const bar=document.querySelector('.c-nav').getBoundingClientRect();
            return Math.abs(bar.bottom-(visualViewport.offsetTop+visualViewport.height))<=2;
          },null,{timeout:2500});
        }
      }
      await nav.locator('[data-v=today]').click();
      await page.locator('[data-cx=todayPeriod]:not([data-id=journey])').first().click();
    }
    const baseline = await amount();
    await page.locator('nav [data-v=today]').click();
    // Build 161 retired the Edit Today sheet (Edit Today goes to My Road). The week sheet is the long sheet on Today:
    // its last row clears the bottom of the screen, and a drag on its title closes it.
    await page.locator('[data-cx=todayWeek]').click();
    const body = top().locator('.td-body');
    await top().locator('.c-panel, .cx-sheet').first().evaluate(el=>{for(const s of [el,...el.querySelectorAll('*')])if(s.scrollHeight>s.clientHeight+1)s.scrollTop=s.scrollHeight;});
    const lastRow = await body.locator('button').last().boundingBox();
    assert.ok(lastRow && lastRow.y+lastRow.height <= (page.viewportSize().height)+2, 'Last row clears the bottom of the screen');
    await top().locator('.c-panel, .cx-sheet').first().evaluate(el=>{for(const s of [el,...el.querySelectorAll('*')])s.scrollTop=0;});
    await drag(top().locator('.cx-sheet-head h2'),0,84);
    await page.waitForFunction(()=>!document.querySelector('.c-layer.is-open'));
    await inventory(); await item('camera').click();
    const panel = top().getByRole('dialog');
    const bounds = await panel.boundingBox();
    assert.ok(bounds.height < 560 && bounds.y > 20, 'Two answers fit in a compact card');
    const grip = top().locator('.c-grab-zone');
    await drag(grip,60,12);
    assert.equal(await page.locator('.c-layer.is-open').count(),2,'Sideways drag keeps it open');
    if (width < 760 && browser.browserType().name() === 'chromium') {
      const cdp=await page.context().newCDPSession(page);
      const box=await grip.boundingBox(), x=box.x+box.width/2, y=box.y+box.height/2;
      const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
      await touch('touchStart',[{x,y}]);
      await touch('touchMove',[{x,y:y+90}]);
      await touch('touchCancel',[]);
      assert.equal(await page.locator('.c-layer.is-open').count(),2);
      await touch('touchStart',[{x,y}]);
      await touch('touchMove',[{x,y:y+90}]);
      await touch('touchEnd',[]);
      await cdp.detach();
    } else {
      await drag(grip,0,94);
    }
    await page.waitForFunction(() => document.querySelectorAll('.c-layer.is-open').length===1);
    assert.equal(await amount(), baseline);
    await item('video_light').click(); await answer(/I[’']ll get it/);
    await page.locator('.oi-form').waitFor({state:'detached'});
    await close(); await money();
    assert.ok(Math.abs(await amount()-baseline-22.95)<0.001);
    let row = page.locator('.ml-row').filter({has:page.locator('[data-id="preset:gear_video_light"]')}).first();
    const openRow = async row => {
      const details = row.locator('xpath=ancestor::details[contains(@class,"ml-group")]').first();
      if (!await row.isVisible()) await details.locator(':scope > summary').click();
    };
    await openRow(row);
    assert.match(await row.innerText(), /22\.95.*est\./s);
    assert.match(await row.innerText(), /Ulanzi/i);
    assert.match(await row.locator('a').first().getAttribute('href'), /ulanzi\.com/i);
    await inventory(); await item('video_light').click(); await answer('I own this');
    if (await top().getByRole('button',{name:'Save changes'}).isVisible()) await top().getByRole('button',{name:'Save changes'}).click();
    await page.locator('.oi-form').waitFor({state:'detached'});
    await item('tripod').click(); await answer(/I[’']ll get it/); await page.locator('.oi-form').waitFor({state:'detached'});
    await close(); await money(); assert.equal(await amount(),baseline);
    row = page.locator('.ml-row').filter({has:page.locator('[data-id="preset:gear_tripod"]')}).first();
    await openRow(row); assert.match(await row.innerText(),/No figure yet/);
    await page.getByRole('button',{name:'Monthly',exact:true}).click();
    const filters=page.getByRole('group',{name:'Filter costs by category'});
    const number=await page.locator('.ml-group').count(); assert.ok(number>1);
    await filters.locator('button').nth(1).click();
    assert.equal(await page.locator('.ml-group').count(),1);
    await filters.getByRole('button',{name:'All',exact:true}).click();
    assert.equal(await page.locator('.ml-group').count(),number);
    const edit = page.locator('.ml-row:has([data-cx=editRow])').first();
    await openRow(edit); await edit.locator('[data-cx=editRow]').click();
    const amountField=edit.locator('input[name=value]');
    await amountField.fill('23'); await amountField.blur();
    if(width<760) assert.ok(await amountField.evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=16));
    assert.ok(await edit.evaluate(el=>el.getBoundingClientRect().right <= innerWidth+1));
    await page.getByRole('button',{name:'Profits',exact:true}).click();
    const field=page.locator('.pc-edit input[data-pf=minutes]').first();
    await field.locator('xpath=ancestor::details[1]').evaluate(d => {d.open=true;});
    await field.fill('45');
    if(width<760) assert.ok(await field.evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=16));
    await field.blur();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
    await page.locator('nav [data-menu-slot]').click();
    const menuFilter=page.getByRole('group',{name:'Filter menu by category'});
    // Build 164: at 320 px Add-ons may sit behind the row's filter button.
    if (await menuFilter.getByRole('button',{name:'Add-ons',exact:true}).isVisible()) await menuFilter.getByRole('button',{name:'Add-ons',exact:true}).click();
    else { await menuFilter.locator('.cf-more').click(); await page.locator('.cf-pop').getByRole('button',{name:/^Add-ons/}).click(); }
    assert.equal(await page.locator('.tm-studio .tm-cat:visible').count(),1);
    await money();
    await page.getByRole('button',{name:'Report a bug'}).click();
    await top().getByLabel('What happened?').fill('Calculator shifted after editing.');
    // Exercise manual copy when the browser denies clipboard permission.
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject(new Error('Unavailable'))}}));
    await top().getByRole('button',{name:'Copy report'}).click();
    const report=await top().getByLabel('Bug report to copy').inputValue();
    assert.ok(report.includes('Build '+build+' · Money') && report.includes('Calculator shifted'));
    assert.deepEqual(errors,[]);
    console.log(width+'px passed: sheet gestures, optional prices, categories, calculator and bug report');
  } finally { await page.close(); }
}
(async () => {
  const engine=process.env.PW_ENGINE || 'chromium';
  const browser=await playwright[engine].launch(engine==='chromium'?{channel:process.env.PW_CHANNEL || 'chrome'}:{});
  try {
    const fixture=await import('../fixtures/connected-lib.mjs');
    for(const width of [320,375,390,1280]) await check(browser,width,fixture);
  } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode=1;});
