// Normal entry points for ordinary steps, Space & Room, paperwork and a dated reply.
// Builds 146 to 151 replaced the per-question answer list inside a task with one task sheet per task
// (docs/contracts/task-sheet-standard.md): an ordinary step is "Do and confirm" with its answers in the tray, a room
// question is "Ask and wait", a practice record is "Keep on file". What she answers there is kept with the task's
// answers (`keep.with: 'answer'`), so this walk checks that each one is saved, survives a reload and is shown again.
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
  const sheet=page.locator('.task-contract-sheet.is-open');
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
      // A record that is on file has left "Needs attention"; it is under All records, in its group's fold.
      const row=page.locator('#stage [data-cx=safetyItem][data-id="'+id+'"]');
      if(!await row.first().isVisible()){
        await page.locator('#stage [data-ss-view=records]').click();
        const group=page.locator('#stage [data-ss-panel=records] details',{has:page.locator('[data-cx=safetyItem][data-id="'+id+'"]')});
        if(!await group.evaluate(d=>d.open))await group.locator('summary').click();
      }
      await page.locator('#stage [data-cx=safetyItem][data-id="'+id+'"]:visible').first().click();
    } else {
      if(await page.locator('.mt-chapter').count())await page.locator('.mt-chapter .cx-back[data-cx=tile]').click();
      await page.locator('[data-cx=tile][data-id="'+tile+'"]').click();
      const step=page.locator('.mt-chapter [data-act=week-item][data-v="'+id+'"]').first();
      if(!await step.isVisible())await page.locator('.mt-done summary').click();
      await step.click();
    }
    await sheet.waitFor();
    assert.equal(await page.locator('.c-layer.is-open').count(),1,'one sheet');
    assert.equal((await sheet.locator('.cx-sheet-head h2').innerText()).trim(),await page.evaluate(id=>MMCompanionHost.guide().sheet.tasks[id].title,id));
  };
  const close=async()=>{await sheet.locator('.cx-close').click();await sheet.waitFor({state:'detached'});};
  const pressed=async(ts,value)=>sheet.locator('[data-ts="'+ts+'"][data-value="'+value+'"]').getAttribute('aria-pressed');
  // A box she leaves is the save (task sheet standard, section 4).
  const note=async(field,text)=>{
    const fold=sheet.locator('[data-fold="'+field+'"]:not([open]) summary');
    if(await fold.count())await fold.click();
    const box=sheet.locator('[data-field="'+field+'"]');
    await box.fill(text);await box.press('Tab');
  };
  const noteValue=async field=>{
    const fold=sheet.locator('[data-fold="'+field+'"]:not([open]) summary');
    if(await fold.count())await fold.click();
    return sheet.locator('[data-field="'+field+'"]').inputValue();
  };
  const said=()=>sheet.locator('.ts-feedback span').innerText();
  const noOverflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
    [...document.querySelectorAll('.c-layer.is-open .c-panel, .c-layer.is-open .ts-card')].every(p=>p.scrollWidth<=p.clientWidth+1)));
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

    // An ordinary step: she opened the account, the bank has a fee, and she notes the terms.
    const task='step:bank';
    await openTask(task);
    await sheet.locator('[data-ts=answer][data-value=yes]').click();
    await sheet.locator('[data-ts="field:fee"][data-value=has]').click();
    await note('terms','Practice checking');
    assert.ok((await said()).trim(),'the sheet says what happened');
    await noOverflow(); await shot('milestone-question-editor');
    await page.reload();await openTask(task);
    assert.equal(await pressed('answer','yes'),'true');
    assert.equal(await pressed('field:fee','has'),'true');
    assert.equal(await noteValue('terms'),'Practice checking');
    await noOverflow(); await shot('milestone-task-with-follow-up');
    await close();
    // The step's own note is not a piece of the task sheet (Build 151 standard, section 1); it is kept in
    // My Decision Log under task notes (engine-parts, G.decisionLogPages), so that is where it is checked.
    await page.locator('nav [data-v=today]').click();
    await page.locator('.th-strip .th-profile summary').click();
    await page.locator('.th-strip [data-cx=decisionLog]').click();
    await page.locator('.c-layer.is-open').last().getByText('Prior bank note').first().waitFor();
    await page.reload();

    // Space & Room: the landlord answered, and her note of his answer is kept.
    await openTask('step:space-landlord');
    await sheet.locator('[data-ts=stand][data-value=done]').click();
    await note('answer','Written terms requested');
    await page.reload();await openTask('step:space-landlord');
    assert.equal(await pressed('stand','done'),'true');
    assert.equal(await noteValue('answer'),'Written terms requested');
    await close();

    // Paperwork: her license is on file, with a note for her records.
    await page.reload();await openTask('comp:license');
    await sheet.locator('[data-ts=stand][data-value=done]').click();
    await note('note','City clerk answered');
    await page.reload();await openTask('comp:license');
    assert.equal(await pressed('stand','done'),'true');
    assert.equal(await noteValue('note','City clerk answered'),'City clerk answered');
    await noOverflow();
    await close();

    // A dated reply: she asked about zoning and checks back today; Today offers Log reply on that day, and the
    // reply closes the follow-up and is kept with the task.
    await page.reload();await openTask('step:space-zoning');
    await sheet.locator('[data-ts=stand][data-value=wait]').click();
    await sheet.locator('[data-ts=check][data-value=pick]').click();
    const day=sheet.locator('input[data-day=check]');
    await day.fill(f.D);await day.dispatchEvent('change');
    assert.match(await said(),/Check back/);
    await close();
    await page.reload(); await page.locator('nav [data-v=today]').click();
    await page.locator('[data-cx=todayWeek]').click();
    const reply=page.locator('.c-layer.is-open .td-row [data-day-act=reply][data-key^="step:space-zoning#"]');
    await reply.click();
    const form=page.locator('.c-layer.is-open .mq-form');
    assert.equal(await form.getByRole('radio',{name:'I have an answer'}).isChecked(),true);
    await form.locator('textarea').fill('The city allows facials at this address');
    await form.getByRole('button',{name:/^Save reply$/}).click();
    await form.waitFor({state:'hidden'});
    assert.equal(await reply.count(),0);
    assert.equal(await page.evaluate(()=>MMCompanionHost.guide().roadmap.callbacks.filter(c=>c.id==='step:space-zoning').length),0,'the follow-up is closed');
    await page.reload(); await openTask('step:space-zoning');
    assert.match(await sheet.evaluate(el=>el.innerText+' '+[...el.querySelectorAll('textarea,input')].map(x=>x.value).join(' ')),
      /The city allows facials at this address/,'the reply she logged is shown with the task');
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
