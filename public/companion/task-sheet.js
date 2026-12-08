/* Render the task contract. Only transient controls such as the selected suite live here. */
(function (ui) {
  'use strict';
  const { esc } = ui;
  const line = (text, cls = '') => text ? '<p class="' + cls + '">' + esc(text) + '</p>' : '';
  const label = text => line(text, 'ts-label');
  const control = (action, value, caption, selected) => '<button type="button" data-ts="' + esc(action) +
    '" data-value="' + esc(value) + '"' + (selected == null ? '' : ' aria-pressed="' + selected + '"') + '>' + esc(caption) + '</button>';
  const pills = (action, options, value) => '<div class="ts-pills">' + options.map(o => control(action, o.id, o.label, o.id === value)).join('') + '</div>';
  const chips = rows => '<div class="ts-chips">' + rows.map(text => '<span>' + esc(text) + '</span>').join('') + '</div>';
  function context(sheet, target) {
    const p = sheet.plan || {}, who = p.who, suites = sheet.suites || [];
    const active = suites.find(s => s.id === target);
    const body = (suites.length ? pills('target', suites, target) + line(active?.line, 'ts-small') : '') +
      (who ? '<strong>' + esc(who.name) + '</strong>' + line([who.tag, who.from, ...who.more].filter(Boolean).join(' · '), 'ts-small') : '') +
      (p.chips?.length ? label(p.chipsLabel) + chips(p.chips.map(c => (c.done ? '✓ ' : '') + (c.short || c.title))) : '') +
      (p.tags?.length ? label(p.tagsLabel) + chips(p.tags) : '') + line(p.text) +
      (p.list?.length ? label(p.listLabel) + '<ul>' + p.list.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
      (p.link?.copy ? control('copy', '', p.link.label) : ui.link(p.link?.href, p.link?.label));
    return body ? '<section class="ts-card">' + label(p.eyebrow) + body + '</section>' : '';
  }
  function fields(rows) {
    return (rows || []).map(f => {
      if (f.type === 'pills') return '<div>' + label(f.label) + pills('field:' + f.id, f.options, f.value) + '</div>';
      const attr = ' data-field="' + esc(f.id) + '" aria-label="' + esc(f.label) + '"';
      const box = f.type === 'amount' ? '<input type="number" inputmode="decimal" min="0" step="0.01"' + attr + ' value="' + esc(f.value ?? '') + '">' :
        '<textarea rows="2"' + attr + (f.max ? ' maxlength="' + esc(f.max) + '"' : '') + ' placeholder="' + esc(f.placeholder) + '">' + esc(f.value) + '</textarea>';
      const inner = box + line(f.hint, 'ts-small') + line(f.to, 'ts-small') + line(f.small, 'ts-small');
      return f.closed ? '<details data-fold="' + esc(f.id) + '"><summary>' + esc(f.label) + '</summary>' + inner + '</details>' :
        '<div>' + label(f.label) + inner + '</div>';
    }).join('');
  }
  function feedback(text, undo, next) {
    return '<div class="ts-feedback" role="status"><span>' + esc(text) + '</span>' +
      (undo ? control('undo', '', 'Undo') : '') + '</div>' + line(next, 'ts-small');
  }
  function calendar(key, spec, picked) {
    return label(spec.eyebrow) + pills(key, spec.options, picked ? 'pick' : spec.choice) +
      (picked || spec.choice === 'pick' ? '<input type="date" aria-label="' + esc(spec.eyebrow) + '" data-day="' + key + '" value="' + esc(spec.date) + '">' : '');
  }
  function waitBody(s, v, stand, picked) {
    let tray = '';
    if (stand === 'wait') tray = calendar('check', v.check, picked) + fields(v.waiting.fields);
    if (stand === 'done') tray = fields(v.done.fields);
    if (stand !== 'none') tray += feedback(v.said[stand], v.canUndo, stand === 'done' && v.complete ? v.said.next : '');
    return '<section class="ts-card">' + label(s.standEyebrow) + pills('stand', s.stand, stand) +
      (tray ? '<div class="ts-tray">' + tray + '</div>' : '') + '</section>';
  }
  function chooseBody(s) {
    const options = s.options.map(o => '<button type="button" class="ts-option" data-ts="pick" data-value="' + esc(o.id) +
      '" aria-pressed="' + o.chosen + '"><strong>' + esc(o.label) + '</strong>' + line(o.line) + line(o.price) +
      (o.suggested ? line(s.suggestedLabel, 'ts-suggested') + line(o.why, 'ts-small') : '') + '</button>').join('');
    const choice = s.choice;
    return '<section class="ts-card">' + line(s.settled) + label(s.pickEyebrow) + options + line(s.foot, 'ts-small') +
      (choice ? '<div class="ts-tray">' + fields(s.fields) + ui.link(choice.link?.href, choice.link?.label) +
        feedback(s.said.done, s.canUndo, s.said.next) + '</div>' : '') + '</section>';
  }
  ui.supportsTaskSheet = s => s?.full && ['wait', 'choose'].includes(s.kind);
  ui.openTaskSheet = (id, initialTarget) => {
    const read = () => ui.guide().sheet.tasks[id];
    const layer = ui.sheet(read().title, '<div class="ts-body"></div>');
    layer.classList.add('task-contract-sheet');
    const body = layer.querySelector('.ts-body');
    let target = initialTarget, draftWait = false, picked = false, later = false;
    const save = change => {
      const g = ui.guide();
      if (!ui.host.canWrite() || !g.sheet.tasks[id]) return;
      ui.host.change(plan => ui.G.sheetSave(plan, ui.K, g, id, { ...change, target }, ui.host.today()), true);
    };
    function render() {
      const opened = [...body.querySelectorAll('details[open]')].map(x => x.dataset.fold);
      const focus = body.contains(document.activeElement) ? document.activeElement.dataset : null;
      const s = read();
      if (!s) { body.textContent = 'This task is no longer in your opening plan.'; return; }
      if (!s.views?.[target]) target = s.target;
      const v = s.views?.[target], stand = draftWait && v?.stand === 'none' ? 'wait' : v?.stand;
      const answered = v ? stand !== 'none' : !!s.choice;
      const back = answered ? '' : control('later', '', s.kind === 'choose' ? 'Decide later' : 'Do this later');
      const finish = answered ? '<button class="cx-button primary wide" data-act="close">Done</button>' : '';
      body.innerHTML = line([s.chapter.title, s.kindLabel, s.meta].filter(Boolean).join(' · '), 'ts-meta') +
        line(s.ember, 'ts-ember') + context(s, target) + (s.kind === 'choose' ? chooseBody(s) : waitBody(s, v, stand, picked)) +
        '<footer>' + finish + back + (later ? pills('schedule', [{id:'tomorrow',label:'Tomorrow'}, {id:'this',label:'This week'}, {id:'next',label:'Next week'}], '') : '') + '</footer>';
      body.querySelectorAll('details').forEach(x => { x.open = opened.includes(x.dataset.fold); });
      if (focus?.ts) [...body.querySelectorAll('[data-ts]')].find(x => x.dataset.ts === focus.ts && x.dataset.value === focus.value)?.focus({preventScroll:true});
    }
    layer._render = render;
    body.addEventListener('click', async event => {
      const btn = event.target.closest('[data-ts]');
      if (!btn) return;
      const {ts, value} = btn.dataset, s = read();
      if (!s) return render();
      if (ts === 'copy') {
        try { await navigator.clipboard.writeText(s.plan.link.copy); btn.textContent = 'Copied'; }
        catch { btn.replaceWith(document.createTextNode(s.plan.link.copy)); }
        return;
      }
      if (ts === 'target') { target = value; draftWait = picked = later = false; }
      else if (ts === 'later') later = !later;
      else if (ts === 'schedule') {
        if (!ui.host.canWrite()) return;
        const g = ui.guide();
        ui.host.change(p => value === 'tomorrow' ? ui.G.dateStep(p, ui.K, id, ui.G.addDays(g.asOf, 1)) :
          ui.G.pinStep(p, ui.K, id, value === 'this' ? g.desk.weekOf : ui.G.addDays(g.desk.weekOf, 7)));
        ui.host.closeThen(layer, ui.host.refresh); return;
      } else if (ts === 'pick' || (ts === 'undo' && s.kind === 'choose')) {
        save({pick:ts === 'undo' ? '' : value}); later = false;
      } else if (ts === 'stand' || ts === 'undo') {
        const stand = ts === 'undo' ? 'none' : value;
        if (stand === 'none' && !s.views[target].canUndo) return;
        draftWait = stand === 'wait'; picked = later = false;
        save({stand});
      } else if (ts === 'check') {
        picked = value === 'pick';
        if (!picked) save({stand:'wait', date:s.views[target].check.options.find(o => o.id === value).date});
      } else if (ts.startsWith('field:')) save({fields:{[ts.slice(6)]:value}});
      render();
    });
    body.addEventListener('change', event => {
      const input = event.target;
      if (!input.validity?.valid) { input.reportValidity(); return; }
      if (input.dataset.day && input.value) { save({stand:'wait', date:input.value}); render(); }
      if (input.dataset.field) {
        save({fields:{[input.dataset.field]:input.type === 'number' && input.value !== '' ? input.valueAsNumber : input.value}});
        // Keep the button she is about to tap mounted while a text box loses focus.
        const v = read()?.views?.[target], status = body.querySelector('.ts-feedback span');
        if (status && v && v.stand !== 'none') status.textContent = v.said[v.stand];
      }
    });
    render();
    return layer;
  };
})(window.MMConnected);
