// Offline. Use sample data only. No clipboard, share, analytics or mail leaves this page.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const root = path.resolve(__dirname, '../../public');
const build = require('../../release-manifest.json').builds[0].build;
const engine = process.env.PW_ENGINE || 'chromium';

async function check(browser, width) {
  const page = await browser.newPage({viewport:{width,height:812},hasTouch:width<760,isMobile:width<760,reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', e=>errors.push(e.message));
  await page.route('**/*', route=>{
    const url = new URL(route.request().url());
    if (url.origin !== 'https://studio.test') return route.abort();
    if (url.pathname === '/build.json') return route.fulfill({json:{build,environment:'test',label:'Test',deployedAt:'2026-12-12'}});
    if (url.pathname === '/mm-analytics.js') return route.fulfill({contentType:'text/javascript',body:''});
    if (url.pathname === '/guides/feed.json') return route.fulfill({json:{guides:[]}});
    const file = path.join(root, url.pathname.replace(/^\/(companion|start)$/,'$1.html'));
    return fs.existsSync(file) && fs.statSync(file).isFile() ? route.fulfill({path:file}) : route.fulfill({status:404,body:''});
  });
  const shot = async label=>{
    if (process.env.MM_PROOF && width===375) await page.screenshot({path:process.env.MM_PROOF+'-'+label+'.png'});
  };
  await page.goto('https://studio.test/start');
  const row = page.locator('#service-sliders-container [data-row]').first();
  const slider = row.locator('input[type=range]');
  await slider.fill('10');
  const plus = row.locator('[aria-label^=Increase]');
  await plus.click();
  await shot('week');
  const verify = async label=>{
    const visible = await row.locator('[data-val]').textContent();
    const control = await slider.inputValue();
    assert.equal(visible,label);
    assert.equal(Number(control),parseFloat(label),'Slider must agree with '+label);
  };
  await verify('11/wk');
  await plus.click();
  await plus.click();
  await verify('12/wk');
  await page.locator('#tf-btn-month').click();
  await verify('52/mo');
  await page.locator('#tf-btn-day').click();
  await verify('2.4/day');
  await page.goto('https://studio.test/companion?sample=1');
  await page.evaluate(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw Error('blocked');}},configurable:true});
    Object.defineProperty(navigator,'share',{value:async data=>{window.shared=data.text;},configurable:true});
  });
  await page.locator('nav [data-v=suite]').click();
  await page.locator('[data-cx=suitePane][data-id=binder]').click();
  await page.locator('[data-binder-part=money] > summary').click();
  await shot('binder');
  const [download] = await Promise.all([page.waitForEvent('download'),page.locator('.bn-export').click()]);
  const pdf = fs.readFileSync(await download.path(),'latin1');
  assert.ok(pdf.startsWith('%PDF-') && pdf.includes('Financial plan') && pdf.includes('Founder field kit'));
  const button = name=>page.getByRole('button',{name,exact:true});
  await button('Report a bug').click();
  const desc = page.getByLabel('What happened?');
  await desc.fill('First draft');
  await button('Copy report').click();
  const fallback = page.getByLabel('Bug report to copy');
  await fallback.waitFor();
  const draft = await fallback.inputValue();
  await desc.fill('Last line cut off');
  await shot('report');
  assert.equal(await fallback.isVisible(),false,'Hide the old copy after any edit');
  assert.ok(draft.includes('Build '+build+' · My Suite') && draft.includes('Binder') && draft.includes('Financial plan'));
  await page.locator('[name=lastTap]').fill('Export PDF');
  await page.locator('[name=expected]').fill('All rows visible');
  await button('Copy report').click();
  await fallback.waitFor();
  const report = await fallback.inputValue();
  for (const s of ['Export PDF','All rows visible','Last line cut off']) assert.ok(report.includes(s));
  assert.ok(!report.includes('First draft') && !report.includes('sample='));
  await button('Share report').click();
  assert.equal(await page.evaluate(()=>window.shared),report);
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.copied=t;}}}));
  await button('Copy report').click();
  assert.equal(await page.evaluate(()=>window.copied),report);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  console.log(engine+' '+width+' passed. Volume controls, Binder PDF, current report text, copy and share.');
  await page.close();
}

(async()=>{
  const browser = await pw[engine].launch(engine==='chromium'?{channel:process.env.PW_CHANNEL||'chrome'}:{});
  try { for (const w of [375,320,390,1280]) await check(browser,w); }
  finally { await browser.close(); }
})().catch(e=>{ console.error(e);process.exitCode=1;});
