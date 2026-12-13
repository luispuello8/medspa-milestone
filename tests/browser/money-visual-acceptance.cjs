// Visual acceptance for the founder-approved December 13 Money storyboard.
// Run locally: MM_SHOT_DIR=money-shots node tests/browser/money-visual-acceptance.cjs
// Run against integrated TEST only: MM_TEST_STAGING=1 MM_SHOT_DIR=money-shots node tests/browser/money-visual-acceptance.cjs
// The browser uses synthetic local sample state. It never uses production or a real founder's account.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = path.resolve(__dirname,'../../public');
const live = process.env.MM_TEST_STAGING === '1';
const shots = process.env.MM_SHOT_DIR;
const origin = live ? 'https://test.medspamilestone.com' : 'https://studio.test';
const widths = [[320,667],[375,812],[390,844],[1280,800]];
const dollar = n => n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:Number.isInteger(n)?0:2});
(async()=>{
  const f=await import('../fixtures/connected-lib.mjs');
  const {G,K,D,SINGLE,SERIES}=f;
  let plan=f.lockedMenu();
  plan=G.setSupplyCost(plan,K,SINGLE,18);
  plan=G.setSupplyCost(plan,K,SERIES,22);
  plan=G.setCost(plan,K,'cost:rent',{amount:950,kind:'quote'},D);
  plan=G.setCost(plan,K,'cost:insurance',{amount:1020,kind:'quote'},D);
  const browser=await pw.chromium.launch(process.env.PW_CHANNEL==='none'?{}:{channel:process.env.PW_CHANNEL||'chrome'});
  if(shots)fs.mkdirSync(shots,{recursive:true});
  try{
    for(const [width,height] of widths){
      const page=await browser.newPage({viewport:{width,height},hasTouch:width<600,reducedMotion:'reduce'});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.setDefaultTimeout(live?15000:8000);
      await page.clock.setFixedTime(new Date(D+'T15:00:00Z'));
      if(!live)await page.route('**/*',r=>{
        const u=new URL(r.request().url());
        if(u.origin!==origin)return r.abort();
        if(u.pathname==='/build.json')return r.fulfill({json:{}});
        if(u.pathname.startsWith('/api/'))return r.fulfill({status:401,json:{}});
        const file=path.join(assets,u.pathname==='/companion'?'companion.html':u.pathname);
        return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.fulfill({status:404,body:''});
      });
      await page.addInitScript(()=>{
        const key='mm-companion-ui-v1';
        if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({kept:{tour:'off|'}}));
      });
      await page.goto(origin+'/companion?sample=1');
      await page.locator('nav [data-v=services]').waitFor();
      await page.evaluate(({plan,answers})=>{
        const k='mm-companion-sample-v2',sample=JSON.parse(localStorage.getItem(k));
        localStorage.setItem(k,JSON.stringify({...sample,guide:plan,answers}));
        localStorage.removeItem('mm-money-folds-v2');
      },{plan,answers:f.A()});
      await page.reload();
      const tab=id=>page.locator('.ml-tabs [data-id="'+id+'"]').click();
      const money=page.locator('.ml-money');
      const top=()=>page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      const fit=async(label)=>{
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+': horizontal overflow at '+width);
        const clipped=await money.locator('.ml-category-art img,.pc-treatment-head img').evaluateAll(imgs=>imgs.filter(i=>i.getBoundingClientRect().width>0&&i.getBoundingClientRect().height>0&&i.complete&&!i.naturalWidth).map(i=>i.src));
        assert.deepEqual(clipped,[],label+': broken artwork');
      };
      const shot=async(name,full=false)=>{
        await fit(name);
        if(shots){await page.waitForTimeout(250);await page.screenshot({path:path.join(shots,width+'-'+name+'.png'),fullPage:full});}
      };
      await page.locator('nav [data-v=money]').click();
      await tab('setup');
      await top();
      const setupCards=page.locator('.ml-opening-group > summary');
      assert.ok(await setupCards.count()>=2,'opening uses illustrated category cards');
      assert.equal(await setupCards.locator('.ml-category-art').count(),await setupCards.count());
      await shot('00-opening-overview');
      await tab('monthly');
      await page.locator('.ml-monthly-group').first().waitFor();
      await top();
      assert.match(await money.locator('.ml-summary').innerText(),/Monthly overhead/i);
      assert.ok(await page.locator('.ml-monthly-group > summary .ml-category-art').count()>=2);
      const cards=await page.locator('.ml-monthly-group:not(.ml-variable-group)>summary').evaluateAll(els=>els.map(e=>({height:e.getBoundingClientRect().height,bottom:e.getBoundingClientRect().bottom})));
      assert.ok(cards.every(c=>c.height<=112),'compact group cards');
      const nav=await page.locator('.c-nav').boundingBox();
      const visible=cards.filter(c=>c.bottom<=(nav?nav.y:height)).length;
      console.log(width+'px Monthly: '+visible+' of '+cards.length+' categories fit before the nav');
      await shot('01-monthly-overview');
      const rent=page.locator('.ml-row[data-row="cost:rent"]');
      const group=page.locator('.ml-monthly-group').filter({has:rent});
      if(!await group.evaluate(d=>d.open))await group.locator(':scope > summary').click();
      assert.ok(await rent.isVisible());
      await shot('02-monthly-expanded',true);
      await rent.locator('.ml-edit').click();
      const input=rent.locator('input[name=value]');
      await input.fill('975');
      await shot('03-monthly-edit',true);
      await rent.getByRole('button',{name:'Save',exact:true}).click();
      await page.waitForFunction(()=>MMCompanionHost.guide().money.board.monthly.groups.flatMap(g=>g.lines).some(l=>l.id==='cost:rent'&&l.amount===975));
      const variable=page.locator('.ml-variable-group');
      if(!await variable.evaluate(d=>d.open))await variable.locator(':scope > summary').click();
      assert.match(await variable.innerText(),/Per visit, separate from monthly bills/);
      await variable.scrollIntoViewIfNeeded();
      await shot('04-variable-supplies',true);
      await tab('profits');
      await top();
      const headline=page.locator('.pc-outcome > strong');
      await headline.waitFor();
      assert.match(await page.locator('.pc-forecast').innerText(),/Revenue.*visits[\s\S]*Treatment supplies[\s\S]*Monthly overhead/);
      await shot('05-profits-overview');
      const slider=page.locator('.pc-treatment [data-pf=calendar]').first();
      const before=await headline.innerText();
      const sliderBox=await slider.boundingBox(), profitNav=await page.locator('.c-nav').boundingBox();
      console.log(width+'px Profits: first slider initially '+(sliderBox&&profitNav&&sliderBox.y+sliderBox.height<=profitNav.y?'above':'below')+' the nav');
      await slider.scrollIntoViewIfNeeded();
      await shot('06-treatment-volume');
      await slider.fill('12');
      assert.notEqual(await headline.innerText(),before,'slider updates headline');
      const filled=await slider.evaluate(el=>({fill:el.style.getPropertyValue('--fill'),value:Number(el.value),max:Number(el.max)}));
      assert.equal(filled.fill,Math.round(filled.value/filled.max*1000)/10+'%','rose track matches the native slider position');
      assert.equal(await page.locator('.pc-forecast-compact .pc-forecast-line').count(),3,'result is not duplicated above the sliders');
      await top();
      await shot('07-live-projection');
      const editor=page.locator('.pc-treatment .pc-edit').first();
      if(!await editor.evaluate(d=>d.open))await editor.locator('summary').click();
      await editor.scrollIntoViewIfNeeded();
      await shot('08-treatment-edit',true);
      const payback=page.locator('.pc-payback');
      assert.match(await payback.innerText(),/Recover your opening investment/);
      await payback.scrollIntoViewIfNeeded();
      await shot('09-recovery-or-blocked',true);
      await top();
      await shot('10-break-even');
      await page.reload();
      await page.locator('nav [data-v=money]').click();
      await tab('monthly');
      assert.ok(await page.evaluate(()=>MMCompanionHost.guide().money.board.monthly.groups.flatMap(g=>g.lines).some(l=>l.id==='cost:rent'&&l.amount===975)),'bill persists after reload');
      await tab('profits');
      await top();
      assert.match(await page.locator('#pf-month-result').innerText(),/Before taxes and owner pay/);
      await shot('11-returning-founder');
      // Existing test fixture retains some missing amounts; the warning must not be hidden by the new hero.
      const missing=await page.evaluate(()=>MMCompanionHost.guide().money.board.monthly.missing);
      if(missing)assert.match(await page.locator('.pc-figures-note').innerText(),/bill amounts to add/);
      await shot('12-missing-figures');
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
