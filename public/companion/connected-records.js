/* Foundation, Service Safety and the two exports all read the same current guide. */
(function (ui) {
  'use strict';
  const {esc, button, field, pills} = ui;
  /* My Profile shows words, never an id (Build 175). A field whose words live in the knowledge gives them (f.choices:
     her strategy, what matters most, where she is today); her state is its own name; the rest read the assessment's
     questions. Her services also read the names Services shows. */
  const STILL_DECIDING = [['undecided', 'Still deciding']];
  // Candle 00's own questions. The assessment never asked them, so there is no assessment answer to go back to.
  const ASKED_IN_APP = ['strategy', 'priority'];
  function choicesOf(f, g) {
    if (Array.isArray(f.choices)) return f.choices;
    if (f.id === 'region') return window.MMModel.STATES.map(s => [s, s]).concat(STILL_DECIDING);
    const asked = (window.MMModel.Q.find(q => q.id === f.id)?.options) || [];
    if (f.edit !== 'services') return asked;
    return (g.vision?.services || []).map(s => [s.id, s.name]).concat(asked, (g.menu?.items || []).map(i => [i.id, i.name]));
  }
  function fieldLabel(f, g) {
    if (f.edit === 'profile') return ui.G.profileOptions[f.id]?.[f.value] || 'Choose';
    if (f.edit === 'date') return ui.date(f.value) || 'Choose a date';
    const labels = new Map(choicesOf(f, g));
    const values = [].concat(f.value || []).map(x => labels.get(x) || x);
    return values.join(', ') || (f.multi && f.answered ? 'None selected' : 'Choose');
  }
  ui.foundationWords = fieldLabel;
  /* Build 175: one line to Candle 00 (My Foundation) when its flow is on the page. Its state comes from that flow:
     ui.foundation00Progress(guide) gives {done, answered, total}. Set opens her foundation's summary; otherwise she
     goes on where she left off. */
  function candle00(g) {
    if (typeof ui.actions.foundation00 !== 'function') return '';
    const p = typeof ui.foundation00Progress === 'function' ? ui.foundation00Progress(g) : null;
    const state = !p ? '' : p.done ? 'Set' : p.answered + ' of ' + p.total;
    return '<button type="button" class="cx-expense cx-c00" data-c00="' + (p && p.done ? 'reveal' : 'resume') + '"><span><strong>My Foundation · 00</strong>' +
      (state ? '<small>' + esc(state) + '</small>' : '') + '</span><i>›</i></button>' +
      // Lu (December 9): a way to see the whole onboarding again, every question in order, then the candle.
      '<button type="button" class="cx-expense cx-c00-walk" data-c00="walk"><span><strong>Walk through onboarding</strong><small>All eight questions, then the candle</small></span><i>›</i></button>';
  }
  /* One answer, one tap (Build 175): a list going down with her answer checked. A tap saves it and closes, and My
     Profile shows the new words. No dropdown. Once she has changed an answer the assessment asked, the first row takes
     her change away. */
  function pickAnswer(f, g) {
    const rows = choicesOf(f, g).slice(), now = f.value || '';
    if (f.from === 'app' && ASKED_IN_APP.indexOf(f.id) < 0) rows.unshift(['', 'Use my assessment answer']);
    const sheet = ui.sheet(f.label, '<div class="mm-choices cx-pick"><div role="listbox" aria-label="' + esc(f.label) + '">' + rows.map(([id, words]) => {
      const on = id !== '' && id === now;
      return '<button type="button" class="mm-choice" role="option" aria-selected="' + on + '" data-pick="' + esc(id) + '"><span><strong>' + esc(words) + '</strong></span><i aria-hidden="true">' + (on ? '✓' : '') + '</i></button>';
    }).join('') + '</div></div>');
    sheet.addEventListener('click', event => {
      const row = event.target.closest('[data-pick]');
      if (!row || sheet._closeRequested || !ui.host.canWrite()) return;
      sheet._closeRequested = true;
      ui.host.change(p => ui.G.setFoundation(p, ui.K, f.id, row.dataset.pick));
      ui.host.closeThen(sheet, () => ui.host.refresh());
    });
    sheet.querySelector('[aria-selected=true]')?.focus({preventScroll: true});
  }
  ui.actions.foundation = () => {
    const sheet = ui.sheet('My Profile','');
    const paint = () => {
      const g = ui.guide(), f = g.foundation;
      const body = sheet.querySelector('.cx-sheet');
      body.querySelector('.cx-foundation')?.remove();
      body.insertAdjacentHTML('beforeend','<div class="cx-foundation">' + candle00(g) + '<p>' + f.answered + ' of ' + f.total + ' answered · ' + f.creditedCount + ' steps credited</p>' + f.fields.map(x => '<button class="cx-expense" data-foundation-field="' + esc(x.id) + '"><span><strong>' + esc(x.label) + '</strong><small>' + esc(fieldLabel(x,g)) + '</small></span><i>›</i></button>').join('') +
        (f.owned.length ? '<h3>Already yours</h3><p>' + f.owned.map(x => esc(x.title)).join(', ') + '</p>' : '') + '</div>');
    };
    sheet._render = paint; paint();
    sheet.addEventListener('click', event => {
      const c00 = event.target.closest('[data-c00]');
      if (c00) { ui.host.closeThen(sheet, () => ui.actions.foundation00(c00.dataset.c00)); return; }
      const id = event.target.closest('[data-foundation-field]')?.dataset.foundationField;
      if (!id) return;
      const g = ui.guide(), f = g.foundation.fields.find(x => x.id === id);
      if (f.edit === 'services') { ui.host.closeThen(sheet, () => ui.host.showTab('services')); return; }
      if (f.edit === 'profile') { ui.host.editProfile(); return; }
      if (f.edit === 'date') { ui.actions.date(); return; }
      if (!f.multi) { pickAnswer(f, g); return; }
      // A list keeps its boxes: she ticks what applies, then saves once.
      const input = choicesOf(f, g).map(([key,label]) => '<label class="cx-choice"><input type="checkbox" name="value" value="' + esc(key) + '"' + (f.value.includes(key) ? ' checked' : '') + '>' + esc(label) + '</label>').join('');
      ui.form(f.label,input,'Save answer', data => ui.host.change(p => ui.G.setFoundation(p,ui.K,id,data.getAll('value'))));
    });
  };
  /* The reference guide groups published habits in visit order. Practice credentials live in safetyOverview. */
  const tick = i => '<i aria-hidden="true" class="cx-check ' + (i.done ? 'done' : '') + '">' + (i.done ? '✓' : '') + '</i>';
  const stateOf = (i, s) => i.phase ? (i.done ? s.habitStatus.done : s.habitStatus.todo) : i.done ? 'On file' : i.skipped ? 'Does not apply' : 'To confirm';
  function habitCard(c, s) {
    return '<section class="cx-card cx-habits"><div class="cx-service-head">' + (c.image?.src ? '<img src="' + esc(c.image.src) + '" alt="">' : '') + '<h3>' + esc(c.name) + '</h3></div>' +
      (c.habitNote ? '<p>' + esc(c.habitNote) + '</p>' : '') +
      c.habits.map(group => '<div class="cx-phase"><h4>' + esc(group.label) + '</h4><div>' + group.items.map(i => '<button type="button" class="cx-habit" data-cx="safetyItem" data-id="' + esc(i.id) + '" aria-label="' + esc(i.title + '. ' + stateOf(i, s)) + '">' + tick(i) + '<span>' + esc(i.title) + '</span></button>').join('') + '</div></div>').join('') + '</section>';
  }
  ui.safety = g => {
    const s = g.safety;
    const kicker = s.state === 'ready' ? [s.kicker, s.role].filter(Boolean).join(' · ') : '';
    const board = (g.official?.links || []).filter(x => /board|licens/i.test(x.label)).map(x => '<p>' + ui.link(x.url,x.label) + '</p>').join('');
    // With no service chosen nothing is locked: one line points to Services, and what every practice needs still shows.
    const suiteHabits = s.suiteHabits.filter(item => item.phase);
    const common = suiteHabits.length ? habitCard({name:'Universal suite rules', habits:[{label:'Every practice', items:suiteHabits}]},s) : '';
    const specific=s.services.map(card=>({...card, habits:card.habits.map(group=>({...group,items:group.items.filter(i=>!i.suite)})).filter(group=>group.items.length)})).filter(card=>card.habits.length);
    const habits = s.state === 'none' ? '<section class="cx-card cx-pick"><p>' + esc(s.pick) + '</p><button type="button" class="cx-button" data-cx="tab" data-id="services">Choose my services</button></section>' : specific.map(card => habitCard(card, s)).join('');
    return '<div class="cx-note cx-safety-note">' + (kicker ? '<small>' + esc(kicker) + '</small>' : '') + '<p>' + esc(s.banner) + '</p></div>' +
      '<section class="cx-safety-part"><h2 class="cx-part">' + esc(s.habitsLabel) + '</h2>' + common + habits + board + '</section>';
  };
  ui.actions.safetyItem = id => {
    if(ui.G.milestoneItem(ui.guide(),id))return ui.taskDetail(id);
    return ui.editSafetyRecord(id);
  };
  ui.editSafetyRecord = id => {
    const s = ui.guide().safety;
    const i = s.suiteHabits.concat(s.general.items).concat(...s.services.map(c => c.items)).find(x => x.id === id);
    if (!i && !ui.guide().comply.some(r=>r.id===id)) return;
    // A habit is hers to say she has in place; a requirement is on file, to confirm, or not for her.
    const record=ui.guide().comply.find(row=>row.id===id);
    const prompts={
      'comp:establishment':['Does your room need its own facility license, or does the building cover it?','License number or contact you’re waiting on','Renewal date'],
      'comp:device-training':['Which machine is your training certificate for?','Machine, certificate location or booked training date'],
      'comp:waste':['How will you dispose of full sharps containers?','Record note or receipt reference','Reorder or renewal date'],
      'comp:privacy':['Where will client forms and treatment photos live safely?','Secure app and agreement location, or who you’re waiting on']
    };
    if(record){
      const [,note,date]=prompts[id] || ['', 'Answer, reference or contact', record.canRenew?'Renewal date':''];
      const task=ui.G.milestoneItem(ui.guide(),id);
      const save=f=>ui.host.change(p=>ui.G.setComply(p,ui.K,id,f.get('status'),date?f.get('renewal'):record.renews,f.get('note')));
      const sheet=ui.form(record.title,ui.taskQuestions(ui.guide(),id)+pills('My record','status',[['todo','To confirm'],['onfile','On file'],['na','Doesn’t apply to my setup']],record.status)+
        field(note,'note',record.savedNote,'type="text" maxlength="120"')+(date?field(date,'renewal',record.renews,'type="date"'):'')+
        ui.link(record.link,record.linkLabel)+(ui.host.canWrite()?ui.todayAddButton(id):'')+(task?.canFollowUp?'<button type="button" class="wd-button" data-record-follow>Save note and set follow-up</button>':''),'Save record',save);
      const form=sheet.querySelector('form');
      const follow=form.querySelector('[data-record-follow]');
      if(follow)follow.onclick=()=>{
        if(!ui.host.canWrite() || form.elements.status.value!=='todo' || !form.reportValidity())return;
        save(new FormData(form));
        ui.actions.callbackDate(id);
      };
      const sync=()=>{if(follow)follow.hidden=form.elements.status.value!=='todo';form.elements.note.required=form.elements.status.value==='na';form.elements.note.previousElementSibling.textContent=form.elements.note.required?'Why doesn’t this apply to your setup?':note;};
      form.addEventListener('change',e=>{if(e.target.name==='status')sync();});sync();return;
    }
    const choices = i.phase ? [['todo',s.habitStatus.todo],['onfile',s.habitStatus.done]] : [['todo','To confirm'],['onfile','On file']];
    if (i.from === 'requirement') choices.push(['na','Does not apply']);
    ui.form(i.title, '<p>' + esc(i.note) + '</p>' + (i.shared ? '<p>Shared with ' + esc(i.sharedWith.join(', ')) + '.</p>' : '') +
      (i.source ? '<p>' + ui.link(i.source.url,i.source.label) + ' · Checked ' + esc(ui.date(i.source.checkedOn)) + '</p>' : '') + ui.link(i.link,i.linkLabel) +
      pills('My record','status',choices,i.status), 'Save status', f => ui.host.change(p => i.from === 'requirement' ? ui.setSafetyStatus(p,id,f.get('status')) : ui.G.checkSafety(p,ui.K,id,f.get('status') === 'onfile',ui.host.today())));
  };
  ui.actions.blueprint = () => {
    const g = ui.guide(), b = g.blueprint;
    const sheet = ui.sheet('Launch Blueprint','<article class="cx-paper"><header><small>Medspa Milestone</small><h2>' + esc(g.practiceName || b.title) + '</h2><p>Your Launch Blueprint · ' + esc(b.asOfLabel) + '</p></header>' +
      b.sections.map(s => '<section><h3>' + esc(s.title) + '</h3><dl>' + s.lines.map(l => '<div><dt>' + esc(l.label) + '</dt><dd>' + esc(l.value) + '</dd></div>').join('') + '</dl>' + (s.open.length ? '<p class="cx-pending">Still to fill in · ' + s.open.map(esc).join(', ') + '</p>' : '') + '</section>').join('') + '<footer>' + esc(b.disclaimer) + '</footer></article><div class="cx-actions"><button class="cx-button primary" data-print>Print or save PDF</button><button class="cx-button" data-text>Download text</button></div>');
    sheet.classList.add('cx-print-layer'); ui.blueprintFiles(sheet,g);
    sheet.querySelector('[data-print]').onclick = () => window.print();
    sheet.querySelector('[data-text]').onclick = () => ui.host.downloadBlueprint();
  };
})(window.MMConnected);
