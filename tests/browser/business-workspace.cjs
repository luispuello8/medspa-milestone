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
  await page.addInitScript(()=>{if(!localStorage.getItem('mm-companion-ui-v1'))localStorage.setItem('mm-companion-ui-v1',JSON.stringify({kept:{tour:'off|'}}));});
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
 plan.work.guide=f.G.setBlank(f.lockedMenu(),f.K,'practice_name','Sample Studio');
 p=await open(browser,f,{plan});
 const start=async id=>{await p.evaluate(id=>{window.MMConnected.taskDetail('step:biz-'+id)},id);await p.calm()};
 const tap=id=>p.tap('[data-bw="'+id+'"]');
 const shot=async n=>{
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && document.querySelector('.bw').scrollWidth<=document.querySelector('.bw').clientWidth+1));
   if(shots)await p.screenshot({path:shots+'/'+W+'-business-'+n+'.png'});
 };
 const state=()=>p.evaluate(()=>{
   const g=window.MMConnected.guide(),line=g.money.expenses['cost:business-registration'];
   return [g.practiceName,g.sheet.tasks['step:biz-name'].state,g.sheet.tasks['step:biz-register'].state,line.amount,line.payments.length,g.roadmap.callbacks.filter(c=>c.key.includes('biz-register')).length];
 });
 await start('name');
 assert.equal(await p.inputValue('.bw input'),'Sample Studio');
 await p.fill('.bw input','Willow Studio');await shot('01');
 await tap('later');await p.reload();await p.tap('.dw-resume');
 assert.equal(await p.inputValue('.bw input'),'Willow Studio');
 await tap('preview');await shot('02');await tap('working');
 assert.deepEqual((await state()).slice(0,2),['Willow Studio','open']);
 await tap('name');await tap('preview');await tap('choose');await shot('03');
 assert.equal((await state())[1],'done');await tap('registration');await p.calm();
 await shot('04');await tap('prepare');await shot('05');await tap('details');
 await tap('office');await p.fill('[name=office]','Example state office');await tap('officeSave');
 await tap('status');await tap('wait');await tap('date-week');
 await p.fill('[name=note]','Submitted online');await shot('06');
 await tap('later');await p.reload();await p.tap('.dw-resume');
 assert.equal(await p.inputValue('[name=note]'),'Submitted online');
 await tap('waiting');await shot('07');
 assert.equal((await state())[2],'waiting');assert.equal((await state())[5],1);
 await tap('fee');await p.fill('[name=amount]','125');await shot('08');await tap('quote');
 assert.deepEqual((await state()).slice(3,5),[125,0]);
 await tap('fee');await tap('paid');await p.fill('[name=amount]','110');await shot('09');await tap('pay');
 assert.deepEqual((await state()).slice(2,5),['waiting',110,1]);
 await tap('status');await tap('outcome');await shot('10');await tap('registered');await shot('11');
 await tap('done');await p.reload();await start('register');await tap('details');
 assert.deepEqual(await state(),['Willow Studio','done','done',110,1,0]);
 assert.match(await p.innerText('.bw'),/Example state office/);
 assert.equal(await p.locator('.dw-resume').count(),0);
 assert.deepEqual(p.errors,[]);console.log('passed',W);
 }catch(e){if(p)console.log(p.errors,(await p.locator('body').innerText()).slice(-600));throw e}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
