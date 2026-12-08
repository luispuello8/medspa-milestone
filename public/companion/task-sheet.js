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
      (p.askers?.length ? pills('target', p.askers, target) : '') + fields(p.fields) +
      (p.rows || []).map(r => control('record', r.id, r.title + ' · ' + r.label)).join('') +
      (who ? '<strong>' + esc(who.name) + '</strong>' + line([who.tag, who.from, ...who.more].filter(Boolean).join(' · '), 'ts-small') : '') +
      (p.chips?.length ? label(p.chipsLabel) + chips(p.chips.map(c => (c.done ? '✓ ' : '') + (c.short || c.title))) : '') +
      (p.tags?.length ? label(p.tagsLabel) + chips(p.tags) : '') + line(p.text) +
      (p.list?.length ? label(p.listLabel) + '<ul>' + p.list.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
      (p.link?.copy ? control('copy', '', p.link.label) : ui.link(p.link?.href, p.link?.label));
    return body ? '<section class="ts-card">' + label(p.eyebrow) + body + '</section>' : '';
  }
  function fields(rows) {
    return (rows || []).map(f => {
      if (f.type === 'small') return line(f.text, 'ts-small');
      if (f.type === 'day') return calendar('day:' + f.id, {...f, eyebrow:f.label, date:f.value}, false);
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
    if (stand === 'done') tray = (v.renew ? calendar('renew', v.renew, picked) : '') + fields(v.done.fields);
    if (stand !== 'none') tray += feedback(v.said[stand], v.canUndo, stand === 'done' && v.complete ? v.said.next : '');
    if (s.skipped) return '<section class="ts-tray">' + feedback(s.said.aside, true, '') + '</section>';
    return '<section class="ts-card">' + label(s.standEyebrow) + pills('stand', s.stand, stand) +
      (v.link ? ui.link(v.link.href, v.link.label) : '') +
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
  function confirmBody(s) {
    if (s.auto) return s.complete ? line(s.said.done, 'ts-feedback') : '';
    return '<section class="ts-card">' + label(s.ask) + pills('answer', s.answers, s.answer || 'no') +
      (s.answer === 'yes' ? '<div class="ts-tray">' + fields(s.fields) +
        feedback(s.needs || s.said.done, s.canUndo, s.complete ? s.said.next : '') + '</div>' : '') + '</section>';
  }
  ui.supportsTaskSheet = s => s?.full && ['wait', 'choose', 'confirm', 'file'].includes(s.kind);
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
      const answered = s.skipped || (v ? stand !== 'none' : !!s.choice || s.answer === 'yes');
      const back = answered ? '' : control('later', '', s.kind === 'choose' ? 'Decide later' : 'Do this later');
      const finish = answered ? '<button class="cx-button primary wide" data-act="close">Done</button>' : '';
      body.innerHTML = line([s.chapter.title, s.kindLabel, s.meta].filter(Boolean).join(' · '), 'ts-meta') +
        line(s.ember, 'ts-ember') + context(s, target) +
        (v ? waitBody(s, v, stand, picked) : s.kind === 'confirm' ? confirmBody(s) : chooseBody(s)) +
        '<footer>' + finish + back + (!answered && s.canSkip ? control('skip', '', s.skipLabel) : '') +
        (later ? pills('schedule', [{id:'tomorrow',label:'Tomorrow'}, {id:'this',label:'This week'}, {id:'next',label:'Next week'}], '') : '') + '</footer>';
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
      if (ts === 'record') {
        ui.host.closeThen(layer, () => { ui.returnTo(() => ui.openTaskSheet(id)); ui.openTaskSheet(value); }); return;
      }
      if (ts === 'target') { target = value; draftWait = picked = later = false; }
      else if (ts === 'later') later = !later;
      else if (ts === 'schedule') {
        if (!ui.host.canWrite()) return;
        const g = ui.guide();
        ui.host.change(p => value === 'tomorrow' ? ui.G.dateStep(p, ui.K, id, ui.G.addDays(g.asOf, 1)) :
          ui.G.pinStep(p, ui.K, id, value === 'this' ? g.desk.weekOf : ui.G.addDays(g.desk.weekOf, 7)));
        ui.host.closeThen(layer, ui.host.refresh); return;
      } else if (ts === 'skip' || (ts === 'undo' && s.skipped)) {
        save({skip:ts === 'skip'}); later = false;
      } else if (ts === 'answer' || (ts === 'undo' && s.kind === 'confirm')) {
        save({answer:ts === 'undo' ? 'no' : value}); later = false;
      } else if (ts.startsWith('day:')) {
        const f = s.fields.find(row => row.id === ts.slice(4));
        if (value === 'pick') {
          const parent = btn.parentElement;
          if (!parent.nextElementSibling?.matches('input[type=date]')) parent.insertAdjacentHTML('afterend', '<input type="date" aria-label="' + esc(f.label) + '" data-day="' + esc(ts) + '" value="' + esc(f.value) + '">');
          parent.nextElementSibling.focus(); return;
        }
        save({fields:{[f.id]:f.options.find(o => o.id === value).date}});
      } else if (ts === 'pick' || (ts === 'undo' && s.kind === 'choose')) {
        save({pick:ts === 'undo' ? '' : value}); later = false;
      } else if (ts === 'stand' || ts === 'undo') {
        const stand = ts === 'undo' ? 'none' : value;
        if (stand === 'none' && !s.views[target].canUndo) return;
        draftWait = stand === 'wait'; picked = later = false;
        save({stand});
      } else if (ts === 'check' || ts === 'renew') {
        picked = value === 'pick';
        if (!picked) {
          const date = s.views[target][ts].options.find(o => o.id === value).date;
          save(ts === 'renew' ? {renew:date} : {stand:'wait', date});
        }
      } else if (ts.startsWith('field:')) save({fields:{[ts.slice(6)]:value}});
      render();
    });
    body.addEventListener('change', event => {
      const input = event.target;
      if (!input.validity?.valid) { input.reportValidity(); return; }
      if (input.dataset.day) {
        const key = input.dataset.day;
        if (key === 'renew') save({renew:input.value});
        else if (key.startsWith('day:')) save({fields:{[key.slice(4)]:input.value}});
        else if (input.value) save({stand:'wait', date:input.value});
        render();
      }
      if (input.dataset.field) {
        save({fields:{[input.dataset.field]:input.type === 'number' && input.value !== '' ? input.valueAsNumber : input.value}});
        // Keep the button she is about to tap mounted while a text box loses focus.
        const v = read()?.views?.[target], status = body.querySelector('.ts-feedback span');
        if (status && v && v.stand !== 'none') status.textContent = v.said[v.stand];
        if (status && read()?.kind === 'confirm') status.textContent = read().needs || read().said.done;
      }
    });
    render();
    return layer;
  };
})(window.MMConnected);
