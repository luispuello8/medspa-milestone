// Build 97: the search box (public/companion/search.js on the search part). Real engine and customer UI.
// Opens from Today and from the header, finds by brand, misspelling and alias, and each row lands on the exact place.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
async function check(browser, width, fixture) {
  const page=await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce'});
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
    await page.locator('.wd-card').waitFor();
    const answers=fixture.A({role:'rn',services:['skin','inject'],region:'Rhode Island',owned:['chair']});
    await page.evaluate(({plan,answers})=>{
      const key='mm-companion-sample-v2',sample=JSON.parse(localStorage.getItem(key));
      sample.guide=plan;sample.answers=answers;localStorage.setItem(key,JSON.stringify(sample));
    },{plan:fixture.lockedMenu(fixture.menu(fixture.vision(),{single:65})),answers});
    await page.reload();
    const layer=page.locator('.ms-layer'), input=layer.locator('input');
    const open=async()=>{await page.locator('button.ms-open:visible').first().click();await input.waitFor();};
    const rows=()=>layer.locator('.ms-row');
    const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.ms-row')].every(r=>r.getBoundingClientRect().right<=innerWidth+1));
    // Today carries the button; empty, it shows the five hints.
    await open();
    assert.equal(await layer.locator('[data-ms-hint]').count(),5);
    assert.equal(await rows().count(),0);
    // A hint fills the box. Results show a badge, a path pill and a picture.
    await layer.locator('[data-ms-hint="medical director"]').click();
    assert.equal(await input.inputValue(),'medical director');
    const fee=rows().filter({hasText:'Medical director or collaboration fee'});
    assert.equal(await fee.count(),1);
    assert.match(await fee.locator('.ms-path').innerText(),/M3 · Money → Monthly/);
    assert.ok(await fee.locator('.ms-thumb img').count());
    assert.ok(await fits(),'no row leaves the screen');
    if(width<700)assert.ok(await layer.locator('.ms-hints').isHidden(),'on a phone the hints give way to results');
    // A misspelled brand still finds the treatment.
    await input.fill('hydrafcial');
    assert.match(await rows().first().innerText(),/Hydrodermabrasion/);
    // Keyboard: Escape closes and gives focus back.
    await page.keyboard.press('Escape');
    assert.equal(await layer.count(),0);
    // View cost lands on Monthly with the row marked.
    await open();await input.fill('suite rent');
    await rows().filter({hasText:'Rent or space payment'}).locator('.ms-main').click();
    assert.equal(await layer.count(),0);
    assert.equal(await page.locator('.ml-tabs [data-id=monthly]').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('.ml-row.is-found[data-row="cost:rent"]').count(),1);
    // The header carries the button on every other tab. + This week works inside the search and says so.
    await open();await input.fill('register the business');
    const row=rows().filter({hasText:'Register the business'}).first(), week=row.locator('.ms-quick');
    assert.equal(await week.getAttribute('aria-pressed'),'false');
    await week.click();
    await page.waitForFunction(()=>MMCompanionHost.guide().roadmap.items.find(i=>i.title==='Register the business').week);
    assert.equal(await rows().filter({hasText:'Register the business'}).first().locator('.ms-quick').getAttribute('aria-pressed'),'true');
    await rows().filter({hasText:'Register the business'}).first().locator('.ms-quick').click();
    await page.waitForFunction(()=>!MMCompanionHost.guide().roadmap.items.find(i=>i.title==='Register the business').week);
    // Check rules opens the Service Safety item.
    await input.fill('malpractice');
    await rows().filter({has:page.locator('.ms-thumb .ms-c-safety')}).first().locator('.ms-main').click();
    const sheet=page.locator('.c-layer.is-open').last();
    await sheet.waitFor();
    assert.match(await sheet.innerText(),/My record/);
    assert.equal(await page.locator('.cx-segments [data-id=safety]').getAttribute('aria-pressed'),'true');
    await sheet.locator('.cx-close').click();
    await page.locator('.c-layer.is-open').waitFor({state:'detached'});
    // + Add service: Microneedling joins her vision and Services opens on it.
    await open();await input.fill('skin pen');
    const micro=rows().first();
    assert.match(await micro.innerText(),/Microneedling/);
    await micro.locator('.ms-quick').click();
    await page.waitForFunction(()=>MMCompanionHost.guide().vision.services.find(s=>s.id==='micro').inVision);
    await page.getByText('Microneedling',{exact:false}).first().waitFor();
    assert.match(await page.locator('#stage').innerText(),/Microneedling/);
    assert.deepEqual(errors,[]);
    console.log(width+' px passed: hints, badges, misspelling, Escape, view cost, this week, check rules, add service.');
  }finally{await page.close()}
}
(async()=>{
  const fixture=await import('../fixtures/connected-lib.mjs');
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL || 'chrome'});
  try{for(const w of [320,375,1280])await check(browser,w,fixture)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
