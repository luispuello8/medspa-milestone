// Exercise a second saved service, order persistence and both removal paths.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname, '../../public');
const live = process.env.MM_TEST_STAGING === '1';
const shots = process.env.MM_SHOT_DIR || '';
const W = Number(process.env.MM_WIDTH || 375);
const PLAN = 'mm-launch-preview-v2';

const newFounder = f => ({v: 1, phase: 'workspace', firstName: 'Ana', answers: {blocker: 'unsure', stage: 'planning', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [], role: 'esthetician'}, work: {guide: f.G.begin({}, f.D)}});

async function open(browser, f, {plan = null, motion = false} = {}) {
  const page = await browser.newPage({viewport: {width: W, height: 812}, reducedMotion: motion ? 'no-preference' : 'reduce', hasTouch: true});
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.setDefaultTimeout(live ? 15000 : 8000);
  await page.clock.setFixedTime(new Date(f.D + 'T15:00:00Z'));
  if (!live) await page.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'studio.test') return /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) ? r.continue() : r.abort();
    if (u.pathname === '/build.json') return r.fulfill({json: {}});
    if (u.pathname.startsWith('/api/')) return r.fulfill({status: 401, json: {}});
    const file = path.join(assets, u.pathname === '/companion' ? 'companion.html' : u.pathname);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? r.fulfill({path: file}) : r.fulfill({status: 404, body: ''});
  });
  if (plan) await page.addInitScript(([key, p]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(p)); }, [PLAN, plan]);
  await page.goto((live ? 'https://test.medspamilestone.com' : 'https://studio.test') + '/companion' + (plan ? '' : '?sample=1'));
  await page.locator('.th-home').waitFor();
  page.calm = ms => page.waitForTimeout(ms || 520);   // tap-guard.js: a second tap within 500 ms in the same spot is ignored
  page.tap = async sel => { await page.locator(sel).filter({visible: true}).first().tap(); await page.calm(); };
  return page;
}
(async()=>{
 const f=await import('../fixtures/connected-lib.mjs');
 const browser=await pw.chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']});
 let p;
 try{
 const plan=newFounder(f);
 plan.work.guide=f.G.setIntent(f.vision(),f.K,'peels','considering',f.D);
 p=await open(browser,f,{plan});await p.evaluate(()=>MMCompanionHost.keep('tour','off|'));
 await p.reload();await p.tap('nav [data-v=services]');
 const cards=p.locator('.fa-world-done');
 const order=()=>cards.evaluateAll(els=>els.map(e=>e.dataset.world));
 await cards.first().waitFor();console.log(await order());
 const row=cards.first().locator('.fa-service-pick');
 await p.tap('[data-v-action=order-down]:enabled');assert.deepEqual(await order(),['peels','skin']);
 await p.reload();await p.tap('nav [data-v=services]');await cards.first().waitFor();
 assert.deepEqual(await order(),['peels','skin']);
 await p.tap('.fa-done-head');await p.tap('[data-choice=later]');
 const intent=()=>p.evaluate(()=>MMCompanionHost.guide().vision.services.find(s=>s.id==='peels').intent);
 assert.equal(await intent(),'later');
 await p.tap('.c-toast button');assert.equal(await intent(),'considering');
 for(const full of [false,true]){
 await row.scrollIntoViewIfNeeded();
 const b=await row.boundingBox();const x=b.x+b.width*.84,y=b.y+b.height/2;
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(full?b.x+8:x-68,y,{steps:8});await p.mouse.up();await p.calm(350);
 if(!full){assert.equal(await cards.count(),2);await p.tap('.is-revealed .fa-swipe-action')}
 assert.deepEqual(await order(),['skin']);await p.tap('.c-toast button');assert.deepEqual(await order(),['peels','skin']);
 }
 await p.tap('.fa-done-head');await p.tap('[data-choice=remove]');assert.equal(await cards.count(),1);await p.tap('.c-toast button');
 assert.equal(await cards.count(),2);
 await p.evaluate(()=>window.scrollTo(0,0));
 await p.calm(500);
 const coords=await p.locator('.fa-done-head').evaluateAll(els=>els.map(el=>{const b=el.getBoundingClientRect();return [b.x+20,b.y+b.height/2]}));
 await p.mouse.move(...coords[0]);await p.mouse.down();await p.calm(560);
 assert.equal(await p.locator('.is-moving').count(),1);await p.mouse.move(...coords[1],{steps:8});await p.mouse.up();await p.calm(500);
 assert.deepEqual(await order(),['skin','peels']);
 assert.deepEqual(p.errors,[]);console.log('PASS service actions');
 }catch(e){console.log(e.message,p?.errors);if(p){console.log((await p.locator('body').innerText()).slice(-640));await p.screenshot({path:'/tmp/gesture.png'})}process.exitCode=1}
 finally{await browser.close()}
})();
