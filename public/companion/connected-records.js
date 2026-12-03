/* Foundation, Service Safety and the two exports all read the same current guide. */
(function (ui) {
  'use strict';
  const {esc, button, field, select} = ui;
  function fieldLabel(f, g) {
    if (f.edit === 'profile') return ui.G.profileOptions[f.id]?.[f.value] || 'Choose';
    if (f.edit === 'date') return ui.date(f.value) || 'Choose a date';
    const labels = new Map((window.MMModel.Q.find(q => q.id === f.id)?.options) || []);
    if (f.edit === 'services') (g.menu?.items || []).forEach(i => labels.set(i.id,i.name));
    const values = [].concat(f.value || []).map(x => labels.get(x) || x);
    return values.join(', ') || (f.multi && f.answered ? 'None selected' : 'Choose');
  }
  ui.actions.foundation = () => {
    const sheet = ui.sheet('Your Foundation','');
    const paint = () => {
      const g = ui.guide(), f = g.foundation;
      const body = sheet.querySelector('.cx-sheet');
      body.querySelector('.cx-foundation')?.remove();
      body.insertAdjacentHTML('beforeend','<div class="cx-foundation"><p>' + f.answered + ' of ' + f.total + ' answered · ' + f.creditedCount + ' steps credited</p>' + f.fields.map(x => '<button class="cx-expense" data-foundation-field="' + esc(x.id) + '"><span><strong>' + esc(x.label) + '</strong><small>' + esc(fieldLabel(x,g)) + '</small></span><i>›</i></button>').join('') +
        (f.owned.length ? '<h3>Already yours</h3><p>' + f.owned.map(x => esc(x.title)).join(', ') + '</p>' : '') + '</div>');
    };
    sheet._render = paint; paint();
    sheet.addEventListener('click', event => {
      const id = event.target.closest('[data-foundation-field]')?.dataset.foundationField;
      if (!id) return;
      const f = ui.guide().foundation.fields.find(x => x.id === id);
      if (f.edit === 'services') { ui.host.closeThen(sheet, () => ui.host.showTab('services')); return; }
      if (f.edit === 'profile') { ui.host.editProfile(); return; }
      if (f.edit === 'date') { ui.actions.date(); return; }
      const q = window.MMModel.Q.find(q => q.id === id);
      const options = id === 'region' ? window.MMModel.STATES.map(s => [s,s]).concat([['undecided','Still deciding']]) : q?.options || [];
      const input = f.multi ? options.map(([key,label]) => '<label class="cx-choice"><input type="checkbox" name="value" value="' + esc(key) + '"' + (f.value.includes(key) ? ' checked' : '') + '>' + esc(label) + '</label>').join('') :
        select(f.label,'value',[['','Use my assessment answer'],...options],f.value);
      ui.form(f.label,input,'Save answer', data => ui.host.change(p => ui.G.setFoundation(p,ui.K,id,f.multi ? data.getAll('value') : data.get('value'))));
    });
  };
  function safetyRows(items) {
    return items.map(i => '<section class="cx-safety-row"><button class="cx-task" data-cx="safetyItem" data-id="' + esc(i.id) + '"><i aria-hidden="true" class="cx-check ' + (i.done ? 'done' : '') + '">' + (i.done ? '✓' : '') + '</i><span><strong>' + esc(i.title) + '</strong><small>' + (i.done ? 'On file' : i.skipped ? 'Does not apply' : 'To confirm') + (i.shared ? ' · Shared across services' : '') + '</small></span></button></section>').join('');
  }
  ui.safety = g => {
    const s = g.safety;
    return '<p class="cx-note">' + esc(s.banner) + '</p><div class="cx-safety-grid">' + s.services.map(c => '<section class="cx-card"><div class="cx-service-head">' +
      (c.image?.src ? '<img src="' + esc(c.image.src) + '" alt="">' : '') + '<h2>' + esc(c.name) + '</h2></div>' + (c.note ? '<p>' + esc(c.note) + '</p>' : '') +
      safetyRows(c.items) + '</section>').join('') + '<section class="cx-card"><h2>' + esc(s.general.label) + '</h2>' + safetyRows(s.general.items) +
      (g.official?.links || []).filter(x => /board|licens/i.test(x.label)).map(x => '<p>' + ui.link(x.url,x.label) + '</p>').join('') + '</section></div>';
  };
  ui.actions.safetyItem = id => {
    const s = ui.guide().safety;
    const i = s.general.items.concat(...s.services.map(c => c.items)).find(x => x.id === id);
    if (!i) return;
    const choices = [['todo','To confirm'],['onfile','On file']];
    if (i.from === 'requirement') choices.push(['na','Does not apply']);
    ui.form(i.title, '<p>' + esc(i.note) + '</p>' + (i.shared ? '<p>Shared with ' + esc(i.sharedWith.join(', ')) + '.</p>' : '') +
      (i.source ? '<p>' + ui.link(i.source.url,i.source.label) + ' · Checked ' + esc(ui.date(i.source.checkedOn)) + '</p>' : '') + ui.link(i.link,i.linkLabel) +
      select('My record','status',choices,i.status), 'Save status', f => ui.host.change(p => i.from === 'requirement' ? ui.setSafetyStatus(p,id,f.get('status')) : ui.G.checkSafety(p,ui.K,id,f.get('status') === 'onfile',ui.host.today())));
  };
  ui.actions.blueprint = () => {
    const g = ui.guide(), b = g.blueprint;
    const sheet = ui.sheet('Launch Blueprint','<article class="cx-paper"><header><small>Medspa Milestone</small><h2>' + esc(g.practiceName || b.title) + '</h2><p>Your Launch Blueprint · ' + esc(b.asOfLabel) + '</p></header>' +
      b.sections.map(s => '<section><h3>' + esc(s.title) + '</h3><dl>' + s.lines.map(l => '<div><dt>' + esc(l.label) + '</dt><dd>' + esc(l.value) + '</dd></div>').join('') + '</dl>' + (s.open.length ? '<p class="cx-pending">Still to fill in · ' + s.open.map(esc).join(', ') + '</p>' : '') + '</section>').join('') + '<footer>' + esc(b.disclaimer) + '</footer></article><div class="cx-actions"><button class="cx-button primary" data-print>Print or save PDF</button><button class="cx-button" data-text>Download text</button></div>');
    sheet.classList.add('cx-print-layer');
    sheet.querySelector('[data-print]').onclick = () => window.print();
    sheet.querySelector('[data-text]').onclick = () => ui.host.downloadBlueprint();
  };
})(window.MMConnected);
