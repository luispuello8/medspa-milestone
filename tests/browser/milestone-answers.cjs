// Normal entry points for ordinary steps, Space & Room, paperwork and a dated reply.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets=path.resolve(__dirname,'../../public');
const live=process.env.MM_TEST_STAGING==='1';
async function walk(browser,width,f) {
  const page=await browser.newPage({viewport:{width,height:812},reducedMotion:'reduce',hasTouch:width<760});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(10000);
  await page.clock.setFixedTime(new Date(f.D+'T15:00:00Z'));
  if(!live)await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.host!=='studio.test')return r.abort();
    if(u.pathname==='/build.json')return r.fulfill({json:{}});
    const file=path.join(assets,u.pathname==='/companion'?'companion.html':u.pathname);
    return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.fulfill({status:404,body:''});
  });
  const openTask=async id=>{
    await page.locator('nav [data-v=milestone]').click();
    // Build 137: no dropdowns. Open the task's milestone, then tap the step (a finished one sits under Done).
    const tile=await page.evaluate(id=>MMConnected.G.milestoneItem(MMCompanionHost.guide(),id).tile,id);
    if(!tile){
      // A practice record that belongs to no chapter (her own license) opens from the Service Safety side.
      await page.locator('[data-cx=pane][data-id=safety]').click();
      // Build 138: her records sit under a fold below the one next safety step.
      const fold=page.locator('#stage details[data-safety-section=records]:not([open]) > summary');
      if(await fold.count())await fold.click();
      await page.locator('#stage [data-cx=safetyItem][data-id="'+id+'"]').first().click();
    } else {
      if(await page.locator('.mt-chapter').count())await page.locator('.mt-chapter .cx-back[data-cx=tile]').click();
      await page.locator('[data-cx=tile][data-id="'+tile+'"]').click();
      const step=page.locator('.mt-chapter [data-act=week-item][data-v="'+id+'"]').first();
      if(!await step.isVisible())await page.locator('.mt-done summary').click();
      await step.click();
    }
    await page.locator('[data-mq-task="'+id+'"]').waitFor();
  };
  const region=id=>page.locator('[data-mq-task="'+id+'"]');
  const form=()=>page.locator('.c-layer.is-open .mq-form');
  const save=async()=>{
    await form().getByRole('button',{name:/^Save (answer|reply|follow-up)$/}).click();
    await form().waitFor({state:'hidden'});
  };
  const noOverflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
    [...document.querySelectorAll('.c-layer.is-open .c-panel')].every(p=>p.scrollWidth<=p.clientWidth+1)));
  const shot=async name=>{
    if(!process.env.SHOTS || width!==375)return;
    fs.mkdirSync(process.env.SHOTS,{recursive:true});
    await page.locator('.c-toast').waitFor({state:'detached',timeout:8000});
    await page.screenshot({path:path.join(process.env.SHOTS,name+'.png')});
  };
  try {
    await page.goto((live?'https://test.medspamilestone.com':'https://studio.test')+'/companion?sample=1');
    await page.locator('nav [data-v=services]').click();
    await page.evaluate(({plan,answers})=>{
      const key='mm-companion-sample-v2';
      localStorage.setItem(key,JSON.stringify({...JSON.parse(localStorage.getItem(key)),guide:plan,answers}));
    },{plan:f.G.noteStep(f.lockedMenu(),f.K,'step:bank','Prior bank note'),answers:f.A()});
    await page.reload();
    const task='step:bank';
    await openTask(task);
    const rows=region(task).locator('.mq-row');
    assert.equal(await rows.count(),2);
    await rows.nth(0).click();
    await form().getByRole('radio',{name:'I have an answer'}).check();
    await form().locator('textarea').fill('Practice checking');
    await save();
    await rows.nth(1).click();
    await form().getByRole('radio',{name:'I need to ask'}).check();
    await form().locator('[name=date]').fill(f.D);
    await noOverflow(); await shot('milestone-question-editor');
    await save();
    await page.waitForFunction(()=>document.querySelector('.mq-waiting'));
    assert.match(await rows.nth(0).innerText(),/Practice checking/);
    await noOverflow(); await shot('milestone-task-with-follow-up');
    await page.reload();await openTask(task);
    assert.match(await rows.nth(1).innerText(),/Follow up/);
    assert.ok(await page.getByText('Prior bank note',{exact:true}).first().isVisible());
    await page.reload(); await page.locator('nav [data-v=today]').click();
    await page.locator('.fu-week button.current').click();
    const reply=page.locator('[data-day-act=reply][data-key="step:bank#prompt-2"]');
    await reply.click();
    assert.equal(await form().getByRole('radio',{name:'I have an answer'}).isChecked(),true);
    await form().locator('textarea').fill('No monthly maintenance fee');
    await save();
    await page.locator('.td-body').waitFor();
    assert.equal(await reply.count(),0);
    await page.reload(); await openTask(task);
    assert.match(await rows.nth(0).innerText(),/Practice checking/);
    assert.match(await rows.nth(1).innerText(),/No monthly maintenance fee/);
    await page.reload(); await openTask('step:space-landlord');
    const room=region('step:space-landlord').locator('.mq-row').first();
    await room.click(); await form().getByRole('radio',{name:'I have an answer'}).check(); await form().locator('textarea').fill('Written terms requested');
    await save(); await page.waitForFunction(()=>document.querySelector('.mq-row span')?.textContent==='Written terms requested');
    await page.reload(); await openTask('comp:license');
    const record=region('comp:license').locator('.mq-row').first();
    await record.click(); await form().getByRole('radio',{name:'I have an answer'}).check(); await form().locator('textarea').fill('City clerk answered');
    await save(); await page.waitForFunction(()=>document.querySelector('.mq-row span')?.textContent==='City clerk answered');
    await noOverflow();assert.deepEqual(errors,[]);
    console.log(width+'px: step, room, paperwork, reload and dated reply passed');
  } finally {await page.close();}
}
(async()=>{
  const f=await import('../fixtures/connected-lib.mjs');
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL || undefined});
  try {for(const w of [375,320,1280])await walk(browser,w,f);}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
