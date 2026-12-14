/* The task sheet: one sheet per task, drawn from the engine's sheet contract (docs/contracts/engine-parts.md).
   It looks like the picture the founder approved (docs/mockups/task-sheets/index.html) and follows the rules in
   docs/contracts/task-sheet-standard.md. Only passing things live here: the suite she is looking at, a row she
   opened, a date box she asked for. Everything she says is saved through G.sheetSave. */
(function (ui) {
  'use strict';
  const { esc } = ui;
  const svg = (d, size) => '<svg viewBox="0 0 24 24" width="' + (size || 18) + '" height="' + (size || 18) +
    '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const IC = {
    check: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 16), plus: svg('<path d="M12 5v14M5 12h14"/>', 16),
    out: svg('<path d="M8 16 17 7M9 7h8v8"/>', 16), chev: svg('<path d="m9 6 6 6-6 6"/>', 16),
    cal: svg('<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/>', 16),
    bottle: svg('<path d="M10 3h4v3l2 3v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9l2-3z"/><path d="M8 13h8"/>', 22),
    box: svg('<path d="M12 3 4 7v10l8 4 8-4V7z"/><path d="m4 7 8 4 8-4M12 11v10"/>', 22),
    person: svg('<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>', 22)
  };
  const EMBER = '/images/ember/thoughtful.webp';
  const line = (text, cls) => text ? '<p class="' + cls + '">' + esc(text) + '</p>' : '';
  const eyebrow = text => line(text, 'ts-eyebrow');
  const small = text => line(text, 'ts-small');
  const control = (action, value, caption, selected, cls, icon) => '<button type="button" class="' + cls + '" data-ts="' + esc(action) +
    '" data-value="' + esc(value) + '"' + (selected == null ? '' : ' aria-pressed="' + selected + '"') + '>' + (icon || '') + esc(caption) + '</button>';
  /* Pills. `soft` marks the quiet ones: a pill that only says where she is looking (a suite, an insurer), and the
     first pill of a question ("To ask", "Not yet"), which is where everything starts. Her answer is the filled one. */
  const pills = (action, options, value, soft) => '<div class="ts-pills">' + options.map((o, n) =>
    control(action, o.id, o.label, o.id === value, 'ts-pill' + (soft === true || (soft === 'first' && n === 0) ? ' ts-quiet' : ''), o.id === 'pick' ? IC.cal : '')).join('') + '</div>';
  const outLink = link => link && /^https?:\/\//i.test(link.href || '') ? '<a class="ts-out" href="' + esc(link.href) +
    '" target="_blank" rel="noopener noreferrer">' + esc(link.label) + IC.out + '</a>' : '';
  const feedback = (text, undo, next, act) => '<div class="ts-feedback" role="status">' + IC.check + '<span>' + esc(text) + '</span>' +
    (undo ? control(act || 'undo', '', 'Undo', null, 'ts-undo') : '') + '</div>' + small(next);

  /* The card of what her plan already knows: who she asks, what is ready, what to bring. A supplier from her menu
     has a bottle on its medal, the adviser she chose a person. */
  function context(s, target) {
    const p = s.plan || {}, who = p.who, suites = s.suites || [], active = suites.find(x => x.id === target);
    const top = (suites.length ? pills('target', suites, target, true) + small(active && active.line) : '') +
      (p.askers && p.askers.length ? pills('target', p.askers, target, true) : '') +
      (who ? '<div class="ts-who"><span class="ts-medal">' + (who.from ? IC.bottle : IC.person) + '</span><div><strong>' + esc(who.name) + '</strong>' +
        (who.tag ? '<span class="ts-tag">' + esc(who.tag) + '</span>' : '') + small((who.more || []).filter(Boolean).join(' · ')) + '</div>' +
        (who.from ? '<span class="ts-from">' + esc(who.from) + '</span>' : '') + '</div>' : '') + fields(p.fields);
    const rest = (p.chips && p.chips.length ? small(p.chipsLabel) + '<div class="ts-row">' + p.chips.map(c =>
        '<span class="ts-ready">' + (c.done ? IC.check : '') + esc(c.short || c.title) + '</span>').join('') + '</div>' : '') +
      (p.tags && p.tags.length ? small(p.tagsLabel) + '<div class="ts-row">' + p.tags.map(x => '<span class="ts-tag">' + esc(x) + '</span>').join('') + '</div>' : '') +
      (p.list && p.list.length ? small(p.listLabel) + '<ul class="ts-asks">' + p.list.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
      (p.rows && p.rows.length ? '<div>' + p.rows.map(r => '<button type="button" class="ts-rec" data-ts="record" data-value="' + esc(r.id) + '"><span>' +
        esc(r.title) + '</span><em>' + esc(r.label) + IC.chev + '</em></button>').join('') + '</div>' : '') +
      small(p.text) +
      (p.link && p.link.copy ? control('copy', '', p.link.label, null, 'ts-out', '') : outLink(p.link));
    if (!top && !rest) return '';
    return '<section class="ts-card">' + eyebrow(p.eyebrow || s.eyebrow) + top + (top && rest ? '<div class="ts-rule"></div>' : '') + rest + '</section>';
  }
  /* The lines under a box: a hint, where it goes in Money, a note. Kept in one place so a save can redraw them. */
  const info = f => small(f.hint) + small(f.to) + small(f.small);
  function fields(rows, opt) {
    const o = opt || {};
    return (rows || []).map(f => {
      if (f.type === 'small') return small(f.text);
      if (f.type === 'day') return calendar('day:' + f.id, Object.assign({}, f, { eyebrow: f.label, date: f.value }), false);
      if (f.type === 'pills') {
        // "Pick date" opens a date box. It is open when her day is one of her own, or when she just tapped it.
        const canPick = f.options.some(x => x.id === 'pick'), open = canPick && (f.value === 'pick' || o.pick);
        return '<div class="ts-field" data-wrap="' + esc(f.id) + '">' + eyebrow(f.label) + pills('field:' + f.id, f.options, o.pick && canPick ? 'pick' : f.value) +
          (open ? '<input type="date" data-field="' + esc(f.id) + '" aria-label="' + esc(f.label) + '" value="' + esc(f.date || '') + '">' : '') + '</div>';
      }
      const attr = ' data-field="' + esc(f.id) + '" aria-label="' + esc(f.label) + '"';
      const box = f.type === 'amount' ? '<div class="ts-money"><span aria-hidden="true">$</span><input type="number" inputmode="decimal" min="0" step="0.01"' + attr + ' value="' + esc(f.value == null ? '' : f.value) + '"></div>' :
        '<textarea rows="2"' + attr + (f.max ? ' maxlength="' + esc(f.max) + '"' : '') + ' placeholder="' + esc(f.placeholder) + '">' + esc(f.value) + '</textarea>';
      const inner = box + '<div class="ts-info" data-info="' + esc(f.id) + '">' + info(f) + '</div>';
      return f.closed ? '<details class="ts-fold" data-fold="' + esc(f.id) + '"><summary>' + IC.plus + '<span>' + esc(f.label) + '</span></summary><div class="ts-field">' + inner + '</div></details>' :
        '<div class="ts-field" data-wrap="' + esc(f.id) + '"><p class="ts-flabel">' + esc(f.label) + '</p>' + inner + '</div>';
    }).join('');
  }
  function calendar(key, spec, picked) {
    return eyebrow(spec.eyebrow) + pills(key, spec.options, picked ? 'pick' : spec.choice) +
      (picked || spec.choice === 'pick' ? '<input type="date" aria-label="' + esc(spec.eyebrow) + '" data-day="' + key + '" value="' + esc(spec.date) + '">' : '');
  }
  function waitBody(s, v, stand, picked) {
    let tray = '';
    if (stand === 'wait') tray = calendar('check', v.check, picked) + fields(v.waiting.fields);
    if (stand === 'done') tray = (v.renew ? calendar('renew', v.renew, picked) : '') + fields(v.done.fields);
    if (stand !== 'none') tray += feedback(v.said[stand], v.canUndo, stand === 'done' && v.complete ? v.said.next : '');
    if (s.skipped) return '<section class="ts-card"><div class="ts-tray">' + feedback(s.said.aside, true, '') + '</div></section>';
    // Before she answers, the site is the one filled button in the foot. After, it stays here, quiet.
    return '<section class="ts-card">' + eyebrow(s.standEyebrow) + pills('stand', s.stand, stand, 'first') +
      (stand !== 'none' ? outLink(v.link) : '') + (tray ? '<div class="ts-tray">' + tray + '</div>' : '') + '</section>';
  }
  // An option: a round mark, its name, one small line (the price, or what it is when it has no price). The suggested
  // one also says why it suits her.
  function chooseBody(s) {
    const options = s.options.map(o => '<button type="button" class="ts-option" data-ts="pick" data-value="' + esc(o.id) + '" aria-pressed="' + o.chosen + '"><i>' +
      (o.chosen ? IC.check : '') + '</i><span><strong>' + esc(o.label) + '</strong>' + (o.suggested ? '<span class="ts-tag">' + esc(s.suggestedLabel) + '</span>' : '') +
      (o.price || o.line ? '<small>' + esc(o.price || o.line) + '</small>' : '') +
      (o.suggested && o.why ? '<small>' + esc(o.why) + '</small>' : '') + '</span></button>').join('');
    const choice = s.choice;
    return '<section class="ts-card">' + small(s.settled) + eyebrow(s.pickEyebrow) + options + small(s.foot) +
      (choice ? '<div class="ts-tray">' + fields(s.fields) + outLink(choice.link) + feedback(s.said.done, s.canUndo, s.said.next) + '</div>' : '') + '</section>';
  }
  function confirmBody(s) {
    if (s.auto) return s.complete ? '<section class="ts-card"><div class="ts-tray">' + feedback(s.said.done, false, '') + '</div></section>' : '';
    return '<section class="ts-card">' + eyebrow(s.ask) + pills('answer', s.answers, s.answer || 'no', 'first') +
      (s.answer === 'yes' ? '<div class="ts-tray">' + fields(s.fields) +
        feedback(s.needs || s.said.done, s.canUndo, s.complete ? s.said.next : '') + '</div>' : '') + '</section>';
  }

  /* Have or need: a list going down, one tap per row. */
  // The same picture her inventory shows; a soft medal when there is none. Checks and the tour have no pictures.
  function thumb(s, r) {
    if (s.list === 'checks' || s.list === 'tour') return '';
    const pic = typeof ui.itemThumb === 'function' ? ui.itemThumb({ id: r.id, group: r.group || '' }) : '';
    // Build 179: a product or device from her vision brings its Services picture (a photo or our own bottle).
    if (/^<span class="oi-pic"/.test(pic)) return pic.replace('class="oi-pic"', 'class="ts-thumb ts-pic"');
    return /<img /.test(pic) ? pic.replace(/class="[^"]*"/, 'class="ts-thumb"') : '<span class="ts-medal">' + (r.group === 'products' ? IC.bottle : IC.box) + '</span>';
  }
  // Under the name: where it is or when it comes. A row she cannot change also says why, unless the state says it.
  const subOf = r => r.on && r.locked ? [r.sub, r.locked].filter((x, n, all) => x && all.indexOf(x) === n).join(' · ') : r.sub === r.locked ? '' : r.sub || '';
  const stateOf = (s, r) => !s.pill ? '' : r.tap ? '<button type="button" class="ts-state' + (r.on ? ' is-have' : '') + '" data-ts="row" data-value="' + esc(r.id) +
    '" aria-label="' + esc(r.name + ', ' + s.pill[r.on ? 'on' : 'off']) + '" aria-pressed="' + r.on + '">' + esc(s.pill[r.on ? 'on' : 'off']) + '</button>' :
    '<span class="ts-state is-locked' + (r.on ? ' is-have' : '') + '">' + esc(r.on ? s.pill.on : r.locked) + '</span>';
  function ownRow(s, r, expanded, pickRow) {
    const open = !!r.tray && expanded === r.id;
    const name = '<strong>' + esc(r.name) + '</strong><small data-row-sub>' + esc(subOf(r)) + '</small>';
    const visible = open ? r.tray.fields.filter(f => !f.when || r.tray.fields.some(other => other.id === f.when.field && other.value === f.when.is)) : [];
    const tray = open ? '<div class="ts-tray">' + fields(visible, { pick: pickRow === r.id }) + feedback(r.tray.said, r.tap && r.on, '', 'rowoff') + '</div>' : '';
    return '<li class="ts-item" data-own-row="' + esc(r.id) + '"><div class="ts-item-row">' + thumb(s, r) +
      (r.tray ? '<button type="button" class="ts-item-name" data-ts="tray" data-value="' + esc(r.id) + '" aria-expanded="' + open + '">' + name + '</button>' : '<div class="ts-item-name">' + name + '</div>') +
      '<div data-row-state>' + stateOf(s, r) + '</div></div>' + tray + '</li>';
  }
  function ownBody(s, view, expanded, pickRow) {
    return '<section class="ts-card">' + eyebrow(view.count) + (view.rows.length ? '<ul class="ts-list">' +
      view.rows.map(row => ownRow(s, row, expanded, pickRow)).join('') + '</ul>' : small(view.empty)) +
      fields(view.fields) + small(s.needs) + (s.complete ? '<div class="ts-tray">' + feedback(view.line, s.canUndo, s.said.next) + '</div>' : '') + '</section>';
  }

  ui.supportsTaskSheet = s => s && s.full && ['wait', 'choose', 'confirm', 'file', 'own'].includes(s.kind);
  ui.openTaskSheet = (id, initialTarget, standard=false) => {
    if (!standard && ui.businessAvailable(id,ui.guide()) && ui.host.canWrite()) return ui.openBusiness(id);
    if (!standard && ui.domainAvailable(id,ui.guide()) && ui.host.canWrite()) return ui.openDomain(id);
    const read = () => ui.guide().sheet.tasks[id];
    const layer = ui.sheet(read().title, '<div class="ts-body"></div>');
    layer.classList.add('task-contract-sheet');
    const body = layer.querySelector('.ts-body');
    // The chapter and the time sit above the title, beside the close button.
    const head = layer.querySelector('.cx-sheet-head');
    if (head) head.insertAdjacentHTML('afterbegin', '<div class="ts-top"><span class="ts-chap"></span><span class="ts-time"></span></div>');
    let target = initialTarget, draftWait = false, picked = false, later = false, expanded = '', pickRow = '';
    const save = change => {
      const g = ui.guide();
      if (!ui.host.canWrite() || !g.sheet.tasks[id]) return;
      ui.host.change(plan => ui.G.sheetSave(plan, ui.K, g, id, Object.assign({}, change, { target }), ui.host.today()), true);
    };
    const saveField = (input, key, value) => {
      const row = input.closest('[data-own-row]');
      save(row ? { row: row.dataset.ownRow, fields: { [key]: value } } : { fields: { [key]: value } });
    };
    function render() {
      const foldKey = x => [x.closest('[data-own-row]') ? x.closest('[data-own-row]').dataset.ownRow : '', x.dataset.fold].join('/');
      const opened = [...body.querySelectorAll('details[open]')].map(foldKey);
      const focus = body.contains(document.activeElement) ? document.activeElement.dataset : null;
      const s = read();
      if (!s) { body.textContent = 'This task is no longer in your opening plan.'; return; }
      if (!s.views || !s.views[target]) target = s.target;
      const v = s.views && s.views[target], stand = draftWait && v && v.stand === 'none' ? 'wait' : v && v.stand;
      const own = s.kind === 'own';
      const answered = own ? s.complete : s.skipped || (v ? stand !== 'none' : !!s.choice || s.answer === 'yes');
      if (head) {
        head.querySelector('.ts-chap').textContent = [s.chapter && s.chapter.number, s.chapter && s.chapter.title].filter(Boolean).join(' · ');
        head.querySelector('.ts-chap').hidden = !(s.chapter && s.chapter.title);
        head.querySelector('.ts-time').textContent = s.meta || '';
      }
      // One filled button. Before she answers an Ask and wait or a record, it is the site she goes to, if there is one.
      const site = !own && !answered && v && v.link && /^https?:\/\//i.test(v.link.href || '') ? v.link : null;
      const primary = own ? '<button type="button" class="primary ts-primary" ' + (s.primary.does === 'done' ? 'data-ts="complete"' : 'data-act="close"') + '>' + esc(s.primary.label) + '</button>' :
        answered ? '<button type="button" class="primary ts-primary" data-act="close">Done</button>' :
        site ? '<a class="primary ts-primary" href="' + esc(site.href) + '" target="_blank" rel="noopener noreferrer">' + esc(site.label) + IC.out + '</a>' : '';
      const links = (answered ? '' : control('later', '', (s.kind === 'choose' ? 'Decide later' : 'Do this later') + ' ›', null, 'ts-link')) +
        (!answered && s.canSkip ? control('skip', '', s.skipLabel + ' ›', null, 'ts-link') : '');
      body.innerHTML = (s.ember ? '<div class="ts-ember"><img src="' + EMBER + '" width="40" height="40" alt=""><p>' + esc(s.ember) + '</p></div>' : '') + context(s, target) +
        (own ? ownBody(s, v, expanded, pickRow) : v ? waitBody(s, v, stand, picked) : s.kind === 'confirm' ? confirmBody(s) : chooseBody(s)) +
        '<footer class="ts-foot">' + (later ? '<div class="ts-later">' + eyebrow(s.kind === 'choose' ? 'Decide later' : 'Do this later') +
          pills('schedule', [{ id: 'tomorrow', label: 'Tomorrow' }, { id: 'this', label: 'This week' }, { id: 'next', label: 'Next week' }], '') + '</div>' : '') +
        primary + (links ? '<div class="ts-links">' + links + '</div>' : '') + '</footer>';
      body.querySelectorAll('details').forEach(x => { x.open = opened.includes(foldKey(x)); });
      if (focus && focus.ts) { const back = [...body.querySelectorAll('[data-ts]')].find(x => x.dataset.ts === focus.ts && x.dataset.value === focus.value); if (back) back.focus({ preventScroll: true }); }
    }
    /* After a box loses focus the sheet is not redrawn: the button she is about to tap has to stay where it is.
       The words that changed are written in place instead. */
    function patchRow(item, row) {
      const s = read();
      item.querySelector('[data-row-sub]').textContent = subOf(row);
      if (!row.tap) item.querySelector('[data-row-state]').innerHTML = stateOf(s, row);
      (row.tray ? row.tray.fields : []).forEach(f => {
        const box = item.querySelector('[data-info="' + f.id + '"]');
        if (box) box.innerHTML = info(f);
        const input = item.querySelector('[data-field="' + f.id + '"]');
        if (input && input.type === 'number') input.value = f.value == null ? '' : f.value;
        if (input && input.type === 'date') {
          input.value = f.date || '';
          item.querySelectorAll('[data-ts="field:' + f.id + '"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.value === f.value)));
        }
      });
      const said = item.querySelector('.ts-feedback span');
      if (said && row.tray) said.textContent = row.tray.said;
      if (!row.tap) { const off = item.querySelector('[data-ts=rowoff]'); if (off) off.remove(); }
    }
    layer._render = render;
    body.addEventListener('click', async event => {
      const btn = event.target.closest('[data-ts]');
      if (!btn) return;
      const ts = btn.dataset.ts, value = btn.dataset.value, s = read();
      if (!s) return render();
      if (ts === 'copy') {
        try { await navigator.clipboard.writeText(s.plan.link.copy); btn.textContent = 'Copied'; }
        catch (e) { btn.replaceWith(document.createTextNode(s.plan.link.copy)); }
        return;
      }
      if (ts === 'record') {
        ui.host.closeThen(layer, () => { ui.returnTo(() => ui.openTaskSheet(id)); ui.openTaskSheet(value); }); return;
      }
      if (ts === 'target') { target = value; expanded = pickRow = ''; draftWait = picked = later = false; }
      else if (ts === 'tray') { expanded = expanded === value ? '' : value; pickRow = ''; }
      else if (ts === 'row' || ts === 'rowoff') {
        const rowId = ts === 'row' ? value : btn.closest('[data-own-row]').dataset.ownRow;
        const row = s.views[target].rows.find(r => r.id === rowId);
        if (row && row.tap) {
          const on = ts === 'row' ? !row.on : false;
          save({ row: rowId, on });
          expanded = on ? rowId : '';
          pickRow = '';
        }
      } else if (s.kind === 'own' && (ts === 'complete' || ts === 'undo')) {
        save({ done: ts === 'complete' }); later = false;
      }
      else if (ts === 'later') later = !later;
      else if (ts === 'schedule') {
        if (!ui.host.canWrite()) return;
        const g = ui.guide();
        ui.host.change(p => value === 'tomorrow' ? ui.G.dateStep(p, ui.K, id, ui.G.addDays(g.asOf, 1)) :
          ui.G.pinStep(p, ui.K, id, value === 'this' ? g.desk.weekOf : ui.G.addDays(g.desk.weekOf, 7)));
        ui.host.closeThen(layer, ui.host.refresh); return;
      } else if (ts === 'skip' || (ts === 'undo' && s.skipped)) {
        save({ skip: ts === 'skip' }); later = false;
      } else if (ts === 'answer' || (ts === 'undo' && s.kind === 'confirm')) {
        save({ answer: ts === 'undo' ? 'no' : value }); later = false;
      } else if (ts.startsWith('day:')) {
        const f = s.fields.find(row => row.id === ts.slice(4));
        if (value === 'pick') {
          const parent = btn.parentElement;
          if (!parent.nextElementSibling || !parent.nextElementSibling.matches('input[type=date]')) parent.insertAdjacentHTML('afterend', '<input type="date" aria-label="' + esc(f.label) + '" data-day="' + esc(ts) + '" value="' + esc(f.value) + '">');
          parent.nextElementSibling.focus(); return;
        }
        save({ fields: { [f.id]: f.options.find(o => o.id === value).date } });
      } else if (ts === 'pick' || (ts === 'undo' && s.kind === 'choose')) {
        save({ pick: ts === 'undo' ? '' : value }); later = false;
      } else if (ts === 'stand' || ts === 'undo') {
        const next = ts === 'undo' ? 'none' : value;
        if (next === 'none' && !s.views[target].canUndo) return;
        draftWait = next === 'wait'; picked = later = false;
        save({ stand: next });
      } else if (ts === 'check' || ts === 'renew') {
        picked = value === 'pick';
        if (!picked) {
          const date = s.views[target][ts].options.find(o => o.id === value).date;
          save(ts === 'renew' ? { renew: date } : { stand: 'wait', date });
        }
      } else if (ts.startsWith('field:')) {
        const row = btn.closest('[data-own-row]');
        if (value === 'pick') {
          // Pick date saves nothing: it opens the date box under the pills.
          pickRow = row ? row.dataset.ownRow : '';
          render();
          const box = body.querySelector('[data-own-row="' + CSS.escape(pickRow) + '"] input[type=date]');
          if (box) box.focus();
          return;
        }
        saveField(btn, ts.slice(6), value);
        if (row) pickRow = '';
      }
      render();
    });
    body.addEventListener('change', event => {
      const input = event.target;
      if (!input.validity || !input.validity.valid) { input.reportValidity(); return; }
      if (input.dataset.day) {
        const key = input.dataset.day;
        if (key === 'renew') save({ renew: input.value });
        else if (key.startsWith('day:')) save({ fields: { [key.slice(4)]: input.value } });
        else if (input.value) save({ stand: 'wait', date: input.value });
        render();
      }
      if (input.dataset.field) {
        if (input.type === 'date' && !input.value) return;
        saveField(input, input.dataset.field, input.type === 'number' && input.value !== '' ? input.valueAsNumber : input.value);
        const s = read();
        if (s && s.kind === 'own') {
          const item = input.closest('[data-own-row]');
          const row = item && s.views[target].rows.find(r => r.id === item.dataset.ownRow);
          if (row) patchRow(item, row);
          return;
        }
        const v = s && s.views && s.views[target], status = body.querySelector('.ts-feedback span');
        if (status && v && v.stand !== 'none') status.textContent = v.said[v.stand];
        if (status && s && s.kind === 'confirm') status.textContent = s.needs || s.said.done;
      }
    });
    render();
    return layer;
  };
})(window.MMConnected);
