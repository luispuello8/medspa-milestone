/* Shared presentation and sheet controls for the connected companion screens. */
(function (root) {
  'use strict';
  const actions = Object.create(null);
  const screens = Object.create(null);
  let host;
  const ui = root.MMConnected = {
    actions, screens,
    get host() { return host; },
    get G() { return host.G; },
    get K() { return host.knowledge; },
    guide: () => host.guide(),
    esc: value => host.esc(value),
    date: value => value ? new Date(value + 'T12:00:00Z').toLocaleDateString('en-US', {month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}) : '',
    setSafetyStatus(plan, id, status) {
      const prior = plan.comply?.[id] || {};
      return ui.G.setComply(plan, ui.K, id, status, prior.renews, prior.note);
    },
    link: (url, label) => /^https?:\/\//i.test(url || '') ? '<a href="' + ui.esc(url) + '" target="_blank" rel="noopener noreferrer">' + ui.esc(label || 'View source') + '</a>' : '',
    button(label, action, id = '', cls = '') {
      return '<button type="button" class="cx-button ' + cls + '" data-cx="' + action + '" data-id="' + ui.esc(id) + '">' + ui.esc(label) + '</button>';
    },
    questionList(questions,limit) {
      const count=matchMedia('(max-width:759px) and (max-height:720px)').matches?1:limit;
      const rows=list=>list.map(q=>'<li>'+ui.esc(q)+'</li>').join('');
      return '<ol>'+rows(questions.slice(0,count))+'</ol>'+(questions.length>count?'<details class="ms-more-questions"><summary>More questions ('+(questions.length-count)+')</summary><ol start="'+(count+1)+'">'+rows(questions.slice(count))+'</ol></details>':'');
    },
    lockedContext(g){
      const context=ui.G.lockedTaskContext(g);
      const picks=context.picks.map(p=>'<span class="rg-chip">'+(p.image?.src?.startsWith('/images/')?'<img alt="" src="'+ui.esc(p.image.src)+'">':'')+ui.esc(p.name)+'</span>');
      return picks.length || context.suppliers.length?'<div class="ms-locked-context" aria-label="From your opening plan">'+picks.join('')+context.suppliers.map(name=>'<span class="ms-supplier">'+ui.esc(name)+'</span>').join('')+'</div>':'';
    },
    confirmKnownTask(id){
      const g=ui.guide(),item=g.roadmap.items.find(i=>i.id===id),known=ui.G.taskConfirmation(g,id);
      if(!known || !item || item.done || item.state==='skipped')return false;
      const sheet=ui.sheet(item.title,ui.lockedContext(g)+'<p>'+known.answers.map(ui.esc).join(' · ')+'</p><h3>Does this look done?</h3><button class="cx-button primary" data-confirm-known>Yes, mark done</button> <button class="c-text" data-edit-known>Edit</button>', 'compact');
      sheet.querySelector('[data-confirm-known]').onclick=()=>{
        if(!host.canWrite())return;
        const current=ui.G.taskConfirmation(ui.guide(),id);
        if(JSON.stringify(current)!==JSON.stringify(known)){host.closeThen(sheet,()=>host.openWeekItem(id));return}
        host.change(p=>ui.G.setStep(ui.G.noteStep(p,ui.K,id,current.answers.join(' · ')),ui.K,id,true,host.today()));
        host.closeThen(sheet,host.refresh);
      };
      sheet.querySelector('[data-edit-known]').onclick=()=>host.closeThen(sheet,()=>known.tab==='foundation'?ui.actions.foundation():host.showTab(known.tab));
      return true;
    },
    taskQuestions(g,id) {
      const guide=ui.G.milestoneTaskGuide(g,id);
      if(!guide)return '';
      const context=guide.picks.length?ui.lockedContext(g):'';
      const chips=guide.picks.slice(0,2).map(p=>'<span class="rg-chip">'+(p.image?.src?.startsWith('/images/')?'<img src="'+ui.esc(p.image.src)+'" alt="">':'')+ui.esc(p.name)+'</span>').join('');
      return '<section class="ms-questions" aria-label="Task guidance"><header><img src="/images/ember/default.svg" alt="Ember"><strong>'+ui.esc(guide.heading)+'</strong></header>'+
        (context || (chips?'<div class="rg-chips">'+chips+'</div>':''))+
        (ui.G.hasMilestoneQuestions(id) ? ui.answerList(g,id) : ui.questionList(guide.questions,guide.questions.length))+
        (guide.related?.length?'<details><summary>Earlier answers</summary>'+guide.related.map(r=>'<p><strong>'+ui.esc(r.label)+'</strong><br>'+ui.esc(r.note)+'</p>').join('')+'</details>':'')+'</section>';
    },
    readiness(g) {
      return '<div class="ms-readiness"><span>Launch readiness <strong>'+g.homeJourney.readiness+'/100</strong></span><span>'+g.homeJourney.lit+' of 7 candles lit</span></div>';
    },
    page: html => '<article class="cx-page">' + html + '</article>',
    sheet(title, body, size) {
      return host.openSheet(title, '<div class="cx-sheet"><div class="cx-sheet-head"><h2>' + ui.esc(title) + '</h2><button type="button" class="cx-close" aria-label="Close" data-act="close">×</button></div>' + body + '</div>', size);
    },
    form(title, body, label, save) {
      const sheet = ui.sheet(title, '<form>' + body + '<button type="submit" class="cx-button primary wide">' + ui.esc(label) + '</button></form>');
      sheet.querySelector('form').onsubmit = event => {
        event.preventDefault();
        if (sheet._closeRequested || !host.canWrite()) return;
        if (save(new FormData(event.currentTarget), sheet) === false) return;
        sheet._closeRequested = true;
        host.closeThen(sheet, () => host.refresh());
      };
      return sheet;
    },
    field(label, name, value = '', attrs = 'type="number" min="0" max="1000000" step="0.01"') {
      return '<label class="cx-field"><span>' + ui.esc(label) + '</span><input name="' + ui.esc(name) + '" ' + attrs + ' value="' + ui.esc(value) + '"></label>';
    },
    // A few choices as one-tap pills, never a native dropdown (audit, Build 170). Same name and values as select(), so a
    // form reads it the same way; listen for 'change' on the form (a group of radios has no onchange of its own).
    pills(label, name, choices, value) {
      const on = choices.some(([id]) => id === value) ? value : choices[0]?.[0];   // like a dropdown, one is always chosen
      return '<fieldset class="cx-field cx-pills"><legend>' + ui.esc(label) + '</legend>' + choices.map(([id, text]) => '<label><input type="radio" name="' + ui.esc(name) + '" value="' + ui.esc(id) + '"' + (id === on ? ' checked' : '') + '><span>' + ui.esc(text) + '</span></label>').join('') + '</fieldset>';
    },
    select(label, name, choices, value) {
      return '<label class="cx-field"><span>' + ui.esc(label) + '</span><select name="' + name + '">' + choices.map(([id, text]) => '<option value="' + ui.esc(id) + '"' + (id === value ? ' selected' : '') + '>' + ui.esc(text) + '</option>').join('') + '</select></label>';
    },
    header(h, guide) {
      host = h;
      const slot = document.querySelector('.c-profile-slot');
      if(slot && ui.profileMenu)slot.innerHTML=ui.profileMenu(guide);
    },
  };
  /* Build 123: come back to a sheet. A sheet that hands over to another (an answer, a reply, an item) asks to be
     opened again when that one closes: ui.returnTo(() => open(id)). It runs once, when no layer is open, and a tap
     on the tab bar cancels it. ui.returning() says whether one is waiting. */
  let pending = null, pendingTimer = 0;
  ui.returnTo = fn => { pending = typeof fn === 'function' ? fn : null; };
  ui.returning = () => !!pending;
  new MutationObserver(() => {
    const html = document.documentElement;
    // Another sheet took its place: wait for that one to close. A timer left running here could fire late on a busy
    // phone, just after that sheet closes, and bring this one back under whatever opens next (audit, Build 170).
    if (html.classList.contains('has-layer')) { if (pendingTimer) { clearTimeout(pendingTimer); pendingTimer = 0; } return; }
    if (!pending || pendingTimer) return;
    pendingTimer = setTimeout(() => {
      pendingTimer = 0;
      if (!pending || html.classList.contains('has-layer')) return;
      const fn = pending; pending = null; fn();
    }, 200);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('click', event => { if (event.target.closest?.('.c-nav [data-v]')) pending = null; }, true);
  document.addEventListener('click', event => {
    const button = event.target.closest?.('button[data-cx]');
    if (button && host && actions[button.dataset.cx]) actions[button.dataset.cx](button.dataset.id, button);
  });
  actions.tab = id => host.showTab(id);
})(window);

