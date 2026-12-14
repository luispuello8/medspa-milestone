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
  page.card = async () => {
    await page.locator('.et.is-on').waitFor({timeout: live ? 20000 : 12000});
    await page.waitForTimeout(450);
    return page.evaluate(() => {
      const et = document.querySelector('.et'), ring = et.querySelector('.et-ring').getBoundingClientRect(), card = et.querySelector('.et-card').getBoundingClientRect();
      const go = et.querySelector('.et-go');
      return {id: et.dataset.etStep, title: et.querySelector('#et-title').textContent, text: et.querySelector('#et-text').textContent,
        go: go.hidden ? '' : go.textContent, ring: {top: ring.top, left: ring.left, bottom: ring.bottom, right: ring.right},
        card: {top: card.top, bottom: card.bottom, left: card.left, right: card.right}, vw: innerWidth, vh: innerHeight};
    });
  };
  return page;
}
// The control a card is about, for each card she acts on.
const CONTROL = {
  f1: '[data-cx=todayPeriod][data-id=journey]', f3: '#stage .hs-stairs [data-candle=foundation]', s3: '#stage [data-cx=homeChapter][data-id=services]',
  s4: '#stage .mmv-status-card:has([data-v-action=status]) [data-v-action=service]', s5: '#stage [data-v-action=facial-path]',
  s8: '#stage [data-v-action=facial-item][aria-pressed=false]', s9: '#stage .mmv-vision-pill.is-ready', s10: '#stage [data-v-action=finish-service-vision]:visible',
  o1: '#stage [data-cx=menuNumbers]', o6: '#stage [data-cx=review]', r1: '#stage [data-cx=launchSteps]', r4: '#stage .mr-task:has(.mr-next) [data-cx=roadAdd]', r6: '[data-cx=todayPeriod][data-id=today]:visible',
  'go-suite': 'nav [data-v=suite]', t2: '.th-profile:not([open]) > summary'
};
(async()=>{
 const f=await import('../fixtures/connected-lib.mjs');
 const browser=await pw.chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']});
 let p;
 try {
 p=await open(browser,f,{plan:newFounder(f),motion:!!process.env.MOTION});
 const shot=async n=>{if(shots)await p.screenshot({path:shots+'/'+W+'-'+n+'.png'})};
 const tap=async sel=>{console.log('tap',sel);await p.tap(sel)};
 const tip=async id=>{await p.locator('.et.is-on[data-et-step="'+id+'"]:not(.is-waiting)').waitFor();await p.calm(280);await shot(id);await tap('.et-go')};
 await tip('f1');await tip('f2');await tap('[data-cx=foundation00]');
 for (const [i,sel] of ['role=esthetician','region=undecided','space=suite','date=d90','amount="10000"'].entries()){
  await p.locator('[data-f00-'+sel+']').waitFor();
  assert.equal(await p.locator('.f00-chip').count(),5);
  await tap('[data-f00-'+sel+']');await shot('step'+i);await tap('[data-f00-next]');
 }
 assert.equal(await p.locator('.f00-row').count(),5);
 await shot('review');await tap('[data-f00-complete]');
 await p.calm(1050);await shot('lit');await tap('.foundation-moment button');
 await p.calm(1100);await shot('road');await tap('[data-cx=todayPeriod][data-id=today]');
 await tip('s0');await tap('[data-cx=homeChapter][data-id=services]');
 for(let i=0;i<19;i++){
  const c=await p.card();console.log(c.id,c.go);await shot(c.id);
  if(c.go){await tap('.et-go');if(c.id==='s7')await tap('[data-v-action=facial-brand]');continue}
  await tap(CONTROL[c.id]);
  if(c.id==='s10')break;
 }
 await p.calm(1200);await shot('toMenu');
 await p.getByRole('button',{name:'Price my first treatment →'}).click();
 const drawer=p.locator('.md-form');await drawer.waitFor();
 const dismiss=drawer.getByRole('button',{name:/Dismiss tip/});if(await dismiss.count())await dismiss.click();
 await drawer.locator('[data-visit="trt:signature"]').click();
 for(const [name,value] of Object.entries({name:'Signature Facial',amount:'95',minutes:'60'}))await drawer.locator('[name='+name+']').fill(value);
 await drawer.locator('button[type=submit]').click();await p.calm(950);
 for(let i=0;i<6;i++){
   const c=await p.card();console.log(c.id);await shot(c.id);
   if(c.id==='o1'){await tap('[data-cx=menuNumbers]');break}
   await tap('.et-go');
 }
 await p.locator('.ml-money .pc-plan').waitFor();
 assert.match(await p.locator('.pf-card').first().innerText(),/Signature Facial/);
 assert.equal(await p.evaluate(()=>MMCompanionHost.guide().money.capital),10000);
 await p.calm(900);await shot('money');
 await p.reload();await p.locator('nav [data-v=money]').waitFor();
 assert.equal(await p.evaluate(()=>MMConnected.foundation00.isLit()),true);
 assert.equal(await p.evaluate(()=>MMCompanionHost.guide().money.capital),10000);
 assert.deepEqual(p.errors,[]);
 console.log('PASS',W);
 }catch(e){console.log(e.message,p?.errors);if(p){console.log((await p.locator('body').innerText()).slice(-660));await p.screenshot({path:'/tmp/error'+W+'.png'})}process.exitCode=1}
 finally{await browser.close()}
})();
