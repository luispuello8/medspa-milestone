/* Part: facts. What she told a task, kept as named answers, so every task sheet saves and reads the same way.
   Contract: docs/contracts/engine-parts.md, "facts". The founder approved the saved answers for the test site on
   December 14, 2026 (plan format 18, engine 1.8.58).

   THE IDEA
     A task (a step, a decision or a record to keep on file) may have FIELDS in the guide. A field has a name, one
     of five kinds, and ONE home: the place its answer is kept. An answer is never copied to a second place.
       kind    'pick'   one of the options the guide lists (an id), or 'other' when the field allows it
               'words'  her own words
               'money'  an amount
               'date'   a day
               'yesno'  yes or no
       home    (nothing)                              this part's slice
               { answer: '<question id>' }            the answer the task's sheet already saves
                                                      (roadmap.questionAnswers; her words, on her device)
               { cost: 'cost:<id>', as: 'quote' }     her number on that Money line (G.setCost)
               { cost: 'cost:<id>', as: 'payment' }   one payment toward it, named after the task (G.payCost),
                                                      so saving it twice is one payment
               { cost: 'cost:<id>', as: 'renewal' }   what one renewal costs (G.setRenewal, named after the task)
               { cost: 'cost:<id>', as: 'renewalOn' } the next renewal date (the same renewal)
               { comply: 'comp:<id>', as: 'renews' }  the renewal date of that record on file (G.setComply)
               { step: true }                         the task itself: yes marks the step done (G.setStep)
     A task may also keep RECORDS: the same few fields, more than once (two quotes, two suites, two web addresses).
     Each record has an id. She may choose one; the guide can say that the chosen record's amount goes to Money.

   WHAT IT GIVES
     guide.taskFacts   { tasks: { '<task id>': view }, list[], answered }
       view    { task, title, fields[], records, done[], missing[], complete, answered, total }
       field   { id, kind, label, hint, value, text, state, home, options[], other, next }
                 value   the answer as saved: an option id, her words, a number, a day, true or false; null when open
                 text    the answer in words a screen or search can show ('' when open): the option's label,
                         '$24', the day as saved (the screen writes it out), 'Yes' or 'No'
                 state   'answered' | 'open'
                 home    'facts' | 'answer' | 'money' | 'record' | 'step': where it is kept
                 options for a pick: [{ id, label, link, source, checkedOn }] from the guide. No price is ever here
                 next    true on the first open field: the one to ask now
       records null, or { label, max, canAdd, chosen, needsChoice, items[{ id, chosen, fields[], answered }] }
       done      the field ids the guide says finish this task
       missing   the ones of those still open (and 'choice' when a record must be chosen and none is)
       complete  true when nothing is missing. It never ticks the task: finishing is her tap, as before
     G.taskFacts(guide, taskId) -> that view, or null when the task has no fields or is not in her plan.

   WHAT IT SAVES (plan.ext.facts), all optional
     tasks: { '<task id>': { values: { '<field>': option id | number | day | true | false },
                             words:  { '<field>': her own words },
                             records: [{ id, values, words }], chosen: '<record id>' } }
     `words` never leave her device. Ids, numbers, days and yes or no may: they say nothing in her own words.
     An answer whose home is somewhere else is not here at all.

   WRITING (each returns a new plan; a value that does not fit its kind changes nothing)
     G.saveTaskFact(plan, K, taskId, fieldId, value, asOf, recordId)
       sends the value to the field's home. '' or null forgets the answer. For a pick that allows 'other', the value
       may be { option: 'other', words: '...' }. With `recordId` it saves a field of that record (the record is
       made when it does not exist yet, so a retry never makes two).
     G.addTaskRecord(plan, K, taskId, recordId)      a new empty record. The id is hers to give ('r1', 'suite-a');
                                                     left out, the next free 'r<n>'. An id already there adds nothing
     G.removeTaskRecord(plan, K, taskId, recordId)   takes one away. Money keeps what it was told
     G.chooseTaskRecord(plan, K, taskId, recordId, asOf)   marks one as chosen ('' for none). When the guide names
                                                     a cost for the choice, the chosen record's amount goes there

   WHAT IT NEVER DOES
     It never marks a task done on its own, never invents an answer, never offers a price for an option, and never
     says an address, a name or a policy is available or approved.

   To extend: a task's fields are one record in guide.json `connect.facts.tasks`. A new home is one branch in
   `readHome` and one in `saveTaskFact`. */
(function (root, install) {
  'use strict';
  // Under Node the engine installs this part (engine/parts/index.js). In a page or the server it installs itself.
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const TASK_ID = /^(step|dec|comp):[a-z0-9][a-z0-9-]{0,50}$/;
  const FIELD_ID = /^[a-z][a-z0-9-]{0,30}$/;
  const RECORD_ID = /^[a-z0-9][a-z0-9-]{0,30}$/;
  const OPTION_ID = /^[a-z0-9][a-z0-9-]{0,40}$/;
  const KINDS = ['pick', 'words', 'money', 'date', 'yesno'];
  const COST_AS = ['quote', 'payment', 'renewal', 'renewalOn'];
  const MAX_TASKS = 80, MAX_FIELDS = 24, MAX_RECORDS = 8, MAX_WORDS = 200;
  const has = (o, key) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, key);

  /* ---------- her slice ---------- */

  function cleanValues(raw, t) {
    const out = {}, input = t.obj(raw);
    Object.keys(input).slice(0, MAX_FIELDS).forEach(id => {
      const v = input[id];
      if (!FIELD_ID.test(id)) return;
      if (v === true || v === false) out[id] = v;
      else if (typeof v === 'number') { const n = t.amount(v); if (n !== null && n >= 0) out[id] = n; }
      else if (typeof v === 'string' && (t.isDate(v) || OPTION_ID.test(v))) out[id] = v;
    });
    return out;
  }
  function cleanWords(raw, t) {
    const out = {}, input = t.obj(raw);
    Object.keys(input).slice(0, MAX_FIELDS).forEach(id => { const w = FIELD_ID.test(id) ? t.words(input[id], MAX_WORDS) : ''; if (w) out[id] = w; });
    return out;
  }
  function cleanEntry(raw, t) {
    const e = t.obj(raw), out = {}, values = cleanValues(e.values, t), words = cleanWords(e.words, t);
    if (Object.keys(values).length) out.values = values;
    if (Object.keys(words).length) out.words = words;
    return out;
  }
  function clean(raw, t) {
    const tasks = {}, input = t.obj(t.obj(raw).tasks);
    Object.keys(input).slice(0, MAX_TASKS).forEach(id => {
      if (!TASK_ID.test(id)) return;
      const e = t.obj(input[id]), out = cleanEntry(e, t), seen = Object.create(null), records = [];
      t.arr(e.records).slice(0, MAX_RECORDS).forEach(r => {
        const rec = t.obj(r);
        if (typeof rec.id !== 'string' || !RECORD_ID.test(rec.id) || seen[rec.id]) return;
        seen[rec.id] = true; records.push(Object.assign({ id: rec.id }, cleanEntry(rec, t)));
      });
      // A record she added stays even while it is empty: it is a row she is filling in.
      if (records.length) out.records = records;
      if (typeof e.chosen === 'string' && seen[e.chosen]) out.chosen = e.chosen;
      if (Object.keys(out).length) tasks[id] = out;
    });
    return Object.keys(tasks).length ? { tasks: tasks } : null;
  }
  /* What may leave her device: ids, numbers, days and yes or no. Her own words stay. */
  function share(slice, t) {
    const out = JSON.parse(JSON.stringify(slice));
    Object.keys(t.obj(out.tasks)).forEach(id => { delete out.tasks[id].words; t.arr(out.tasks[id].records).forEach(r => { delete r.words; }); });
    return clean(out, t);
  }

  /* ---------- knowledge ---------- */

  function config(k, t) { return t.obj(t.obj(t.obj(k).connect).facts); }
  function defOf(k, t, taskId) { return t.arr(config(k, t).tasks).find(d => d && d.task === taskId) || null; }
  const fieldOf = (def, t, fieldId, inRecord) => t.arr(inRecord ? t.obj(def.records).fields : def.fields).find(f => f && f.id === fieldId) || null;

  function validate(k, check, t) {
    const errors = check.errors, cfg = config(k, t), seenTask = Object.create(null);
    const known = new Set(t.arr(k.steps).map(s => s.id).concat(t.arr(k.decisions).map(d => d.id), t.arr(k.compliance).map(c => c.id)));
    const costs = new Map(t.arr(k.costs).map(c => [c.id, c]));
    const fields = (list, where, inRecord) => {
      const ids = Object.create(null);
      if (!Array.isArray(list) || !list.length || list.length > MAX_FIELDS) { errors.push(where + ': needs 1 to ' + MAX_FIELDS + ' fields'); return ids; }
      list.forEach(f => {
        const at = where + ' ' + (f && f.id);
        if (!f || !FIELD_ID.test(String(f.id)) || ids[f.id]) { errors.push(at + ': a field needs an id of its own'); return; }
        ids[f.id] = f;
        if (KINDS.indexOf(f.kind) < 0) errors.push(at + ': kind must be one of ' + KINDS.join(', '));
        check.text(f.label, at + ' label', 60);
        if (f.hint !== undefined) check.text(f.hint, at + ' hint', 140);
        if (/—/.test(JSON.stringify(f))) errors.push(at + ': no em dashes in customer copy');
        if (f.kind === 'pick') {
          const seen = Object.create(null);
          if (!Array.isArray(f.options) || (!f.options.length && f.other !== true)) errors.push(at + ': a pick needs options, or `other`');
          t.arr(f.options).forEach(o => {
            if (!o || !OPTION_ID.test(String(o.id)) || o.id === 'other' || seen[o.id]) { errors.push(at + ': an option needs an id of its own (never "other")'); return; }
            seen[o.id] = true; check.text(o.label, at + ' option ' + o.id, 60);
            // An option that sends her somewhere says where it was read and when. A price is never an option's business.
            if (o.link !== undefined) { check.url(o.link, at + ' option ' + o.id); check.text(o.source, at + ' option ' + o.id + ' source', 80); if (!t.isDate(o.checkedOn)) errors.push(at + ' option ' + o.id + ': a link needs the day it was checked'); }
            if (has(o, 'price') || has(o, 'amount')) errors.push(at + ' option ' + o.id + ': an option carries no price');
          });
        } else if (f.options !== undefined || f.other !== undefined) errors.push(at + ': only a pick has options');
        const h = f.home;
        if (h === undefined) return;
        if (inRecord) { errors.push(at + ': a record field is kept with its record, it has no other home'); return; }
        const keys = Object.keys(t.obj(h));
        if (has(h, 'answer')) { if (f.kind !== 'words' || !/^[a-z][a-z0-9-]{0,65}$/.test(String(h.answer)) || keys.length !== 1) errors.push(at + ': an answer home is for words and names one question'); }
        else if (has(h, 'cost')) {
          const c = costs.get(h.cost);
          if (!c || COST_AS.indexOf(h.as) < 0) errors.push(at + ': a cost home names a cost and quote, payment, renewal or renewalOn');
          else if ((h.as === 'renewalOn') !== (f.kind === 'date') || (h.as !== 'renewalOn' && f.kind !== 'money')) errors.push(at + ': quote, payment and renewal are money; renewalOn is a date');
          else if ((h.as === 'renewal' || h.as === 'renewalOn') && c.cadence === 'once') errors.push(at + ': a cost paid once has no renewal');
        }
        else if (has(h, 'comply')) { if (f.kind !== 'date' || h.as !== 'renews' || !t.arr(k.compliance).some(c => c.id === h.comply && c.renews)) errors.push(at + ': a comply home is the renewal date of a record that renews'); }
        else if (has(h, 'step')) { if (f.kind !== 'yesno' || h.step !== true) errors.push(at + ': a step home is a yes or no'); }
        else errors.push(at + ': unknown home');
      });
      return ids;
    };
    if (cfg.tasks !== undefined && !Array.isArray(cfg.tasks)) { errors.push('facts: connect.facts.tasks must be a list'); return; }
    t.arr(cfg.tasks).forEach(d => {
      const where = 'facts ' + (d && d.task);
      if (!d || !TASK_ID.test(String(d.task)) || !known.has(d.task) || seenTask[d.task]) { errors.push(where + ': names a task in the guide, once'); return; }
      seenTask[d.task] = true;
      const ids = fields(d.fields, where, false);
      if (t.arr(d.fields).some(f => f && t.obj(f.home).step === true) && d.task.indexOf('step:') !== 0) errors.push(where + ': only a step has a step home');
      if (d.records !== undefined) {
        const r = t.obj(d.records);
        check.text(r.label, where + ' records label', 40);
        if (!Number.isInteger(r.max) || r.max < 1 || r.max > MAX_RECORDS) errors.push(where + ': records.max is 1 to ' + MAX_RECORDS);
        const recordIds = fields(r.fields, where + ' record', true);
        if (r.choose !== undefined) {
          const ch = t.obj(r.choose), c = costs.get(ch.cost);
          if (ch.cost !== undefined && (!c || ['quote', 'renewal'].indexOf(ch.as) < 0 || !recordIds[ch.amount] || recordIds[ch.amount].kind !== 'money' || (ch.as === 'renewal' && c.cadence === 'once'))) errors.push(where + ': records.choose names a cost, quote or renewal, and a money field of the record');
        }
      }
      // Explicit completion: the guide says which answers finish the task. Nothing is inferred from a payment or a note.
      if (!Array.isArray(d.done) || !d.done.length || d.done.some(id => id !== 'choice' && !ids[id])) errors.push(where + ': `done` lists the fields that finish the task');
      else if (d.done.indexOf('choice') >= 0 && !(d.records && t.obj(d.records).choose)) errors.push(where + ': `done` asks for a choice, so records.choose is needed');
    });
  }

  /* ---------- reading ---------- */

  const dollars = n => '$' + (Math.round(n) === n ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

  /* The answer in its home: { value, words } with value null when open. */
  function readHome(c, guide, t, taskId, f, entry) {
    const h = f.home, e = t.obj(entry);
    if (!h) {
      if (f.kind === 'words') { const w = t.obj(e.words)[f.id]; return { value: typeof w === 'string' ? w : null, words: '' }; }
      const v = has(e.values, f.id) ? e.values[f.id] : null;
      return { value: v, words: f.kind === 'pick' && v === 'other' ? t.obj(e.words)[f.id] || '' : '' };
    }
    if (has(h, 'answer')) { const a = t.obj(t.obj(t.obj(guide.roadmap).questionAnswers)[taskId + '#' + h.answer]); return { value: a.state === 'answered' && a.answer ? a.answer : null, words: '' }; }
    if (has(h, 'cost')) {
      const cost = t.obj(t.obj(t.obj(c.ext.ledger).costs)[h.cost]);
      if (h.as === 'quote') return { value: typeof cost.amount === 'number' && cost.kind === 'quote' ? cost.amount : null, words: '' };
      if (h.as === 'payment') { const p = t.arr(cost.payments).find(x => x.id === taskId); return { value: p ? p.amount : null, words: '' }; }
      const r = t.obj(t.arr(cost.renewals).find(x => x.id === taskId));
      return { value: h.as === 'renewal' ? (typeof r.amount === 'number' ? r.amount : null) : r.on || null, words: '' };
    }
    if (has(h, 'comply')) { const row = t.obj(t.obj(c.progress.comply)[h.comply]); return { value: t.isDate(row.renews) ? row.renews : null, words: '' }; }
    if (has(h, 'step')) { const s = t.obj(t.obj(c.progress.steps)[taskId]); return { value: s.done === true ? true : null, words: '' }; }
    return { value: null, words: '' };
  }
  const homeName = f => { const h = f.home; return !h ? 'facts' : has(h, 'answer') ? 'answer' : has(h, 'cost') ? 'money' : has(h, 'comply') ? 'record' : 'step'; };

  function fieldView(c, guide, t, taskId, f, entry) {
    const got = readHome(c, guide, t, taskId, f, entry), options = t.arr(f.options).map(o => ({ id: o.id, label: o.label, link: o.link || '', source: o.source || '', checkedOn: o.checkedOn || '' }));
    let value = got.value, text = '';
    // An answer that no longer fits the guide (an option that was taken out) reads as open; it stays in her plan.
    if (f.kind === 'pick' && value !== null && !(value === 'other' ? f.other === true : options.some(o => o.id === value))) value = null;
    if (f.kind === 'money' && typeof value !== 'number') value = null;
    if (f.kind === 'date' && !t.isDate(value)) value = null;
    if (f.kind === 'yesno' && value !== true && value !== false) value = null;
    if (f.kind === 'words' && typeof value !== 'string') value = null;
    if (value !== null) text = f.kind === 'pick' ? (value === 'other' ? got.words || 'Something else' : options.find(o => o.id === value).label) : f.kind === 'money' ? dollars(value) : f.kind === 'yesno' ? (value ? 'Yes' : 'No') : String(value);
    return { id: f.id, kind: f.kind, label: f.label, hint: f.hint || '', value: value, text: text, state: value === null ? 'open' : 'answered', home: homeName(f), options: options, other: f.other === true, next: false };
  }

  function read(c, guide, t) {
    const cfg = config(c.k, t), slice = t.obj(t.obj(c.ext.facts).tasks), tasks = {}, list = [];
    const titles = new Map(t.arr(t.obj(guide.roadmap).items).concat(t.arr(t.obj(guide.roadmap).records)).map(i => [i.id, i.title]));
    let answered = 0;
    t.arr(cfg.tasks).forEach(def => {
      // Only what is in her plan: a task that does not apply to her has no fields to ask.
      if (!titles.has(def.task)) return;
      const entry = t.obj(slice[def.task]);
      const fields = t.arr(def.fields).map(f => fieldView(c, guide, t, def.task, f, entry));
      let records = null;
      if (def.records) {
        const r = def.records, saved = t.arr(entry.records), chosen = saved.some(x => x.id === entry.chosen) ? entry.chosen : '';
        const items = saved.map(rec => { const fs = t.arr(r.fields).map(f => fieldView(c, guide, t, def.task, f, rec)); return { id: rec.id, chosen: rec.id === chosen, fields: fs, answered: fs.filter(f => f.state === 'answered').length }; });
        records = { label: r.label, max: r.max, canAdd: items.length < r.max, chosen: chosen, needsChoice: t.arr(def.done).indexOf('choice') >= 0, items: items };
      }
      const firstOpen = fields.find(f => f.state === 'open'); if (firstOpen) firstOpen.next = true;
      const done = t.arr(def.done).slice();
      const missing = done.filter(id => id === 'choice' ? !(records && records.chosen) : (fields.find(f => f.id === id) || {}).state !== 'answered');
      const count = fields.filter(f => f.state === 'answered').length + (records ? records.items.reduce((n, x) => n + x.answered, 0) : 0);
      answered += count;
      tasks[def.task] = { task: def.task, title: titles.get(def.task), fields: fields, records: records, done: done, missing: missing, complete: !missing.length, answered: count, total: fields.length };
      list.push(def.task);
    });
    guide.taskFacts = { tasks: tasks, list: list, answered: answered };
  }

  function taskFacts(guide, taskId) {
    const all = guide && guide.taskFacts && guide.taskFacts.tasks;
    return (typeof taskId === 'string' && has(all, taskId) && all[taskId]) || null;
  }

  /* ---------- writing ---------- */

  /* A value as its kind keeps it: undefined when it does not fit, null when it forgets the answer. */
  function fit(f, value, t) {
    if (value === '' || value === null || value === undefined) return null;
    if (f.kind === 'yesno') return value === true || value === false ? value : undefined;
    if (f.kind === 'money') { if (typeof value !== 'number' && typeof value !== 'string') return undefined; const n = t.amount(value); return n !== null && n >= 0 ? n : undefined; }
    if (f.kind === 'date') return t.isDate(value) ? value : undefined;
    if (f.kind === 'words') { const w = typeof value === 'string' ? t.words(value, MAX_WORDS) : ''; return w || undefined; }
    const v = t.obj(value), id = typeof value === 'string' ? value : v.option;
    if (id === 'other') return f.other === true ? { option: 'other', words: t.words(v.words, MAX_WORDS) || '' } : undefined;
    return t.arr(f.options).some(o => o.id === id) ? { option: id, words: '' } : undefined;
  }

  const entryFor = (ctx, taskId) => { const tasks = ctx.slice.tasks || (ctx.slice.tasks = {}); return tasks[taskId] || (tasks[taskId] = {}); };
  const knownTask = (ctx, taskId) => typeof taskId === 'string' && TASK_ID.test(taskId) && !!defOf(ctx.knowledge, ctx.tools, taskId);

  const commands = {
    /* The slice's own door. Screens use G.saveTaskFact, which sends each answer to its home; this keeps the ones
       whose home is here. */
    setFact(ctx, taskId, fieldId, value, recordId) {
      const t = ctx.tools; if (!knownTask(ctx, taskId)) return;
      const def = defOf(ctx.knowledge, t, taskId), inRecord = recordId !== undefined && recordId !== '', f = fieldOf(def, t, fieldId, inRecord);
      if (!f || f.home) return;
      const v = fit(f, value, t); if (v === undefined) return;
      const entry = entryFor(ctx, taskId);
      let target = entry;
      if (inRecord) {
        if (typeof recordId !== 'string' || !RECORD_ID.test(recordId)) return;
        const records = entry.records || (entry.records = []);
        target = records.find(r => r.id === recordId);
        if (!target) { if (v === null || records.length >= Math.min(MAX_RECORDS, t.obj(def.records).max || 0)) return; target = { id: recordId }; records.push(target); }
      }
      const values = target.values || (target.values = {}), words = target.words || (target.words = {});
      delete values[fieldId]; delete words[fieldId];
      if (v === null) return;
      if (f.kind === 'words') words[fieldId] = v;
      else if (f.kind === 'pick') { values[fieldId] = v.option; if (v.words) words[fieldId] = v.words; }
      else values[fieldId] = v;
    },
    addFactRecord(ctx, taskId, recordId) {
      const t = ctx.tools; if (!knownTask(ctx, taskId)) return;
      const def = defOf(ctx.knowledge, t, taskId); if (!def.records) return;
      const entry = entryFor(ctx, taskId), records = entry.records || (entry.records = []);
      let id = recordId;
      if (id === undefined || id === '') { let n = 1; while (records.some(r => r.id === 'r' + n)) n++; id = 'r' + n; }
      if (typeof id !== 'string' || !RECORD_ID.test(id) || records.some(r => r.id === id) || records.length >= def.records.max) return;
      records.push({ id: id });
    },
    removeFactRecord(ctx, taskId, recordId) {
      const entry = ctx.tools.obj(ctx.tools.obj(ctx.slice.tasks)[taskId]); if (!Array.isArray(entry.records)) return;
      entry.records = entry.records.filter(r => r.id !== recordId);
      if (entry.chosen === recordId) delete entry.chosen;
      if (!entry.records.length) delete entry.records;
    },
    chooseFactRecord(ctx, taskId, recordId) {
      const entry = ctx.tools.obj(ctx.tools.obj(ctx.slice.tasks)[taskId]);
      if (recordId === '' || recordId === null || recordId === undefined) { delete entry.chosen; return; }
      if (ctx.tools.arr(entry.records).some(r => r.id === recordId)) entry.chosen = recordId;
    }
  };

  /* G.saveTaskFact(plan, K, taskId, fieldId, value, asOf, recordId): one answer, sent to its one home. */
  function saveTaskFact(raw, knowledge, taskId, fieldId, value, asOf, recordId) {
    const t = G.tools, def = defOf(knowledge, t, taskId), inRecord = recordId !== undefined && recordId !== '';
    const f = def && fieldOf(def, t, fieldId, inRecord);
    if (!f) return G.normalize(raw);
    const h = f.home;
    if (!h) return G.setFact(raw, knowledge, taskId, fieldId, value, inRecord ? recordId : undefined);
    const v = fit(f, value, t);
    if (v === undefined) return G.normalize(raw);
    if (has(h, 'answer')) {
      if (v === null) return G.clearMilestoneAnswer(raw, knowledge, taskId, h.answer, '');
      // The question keeps the words it was first asked in (the sheet's own), so her log never says the same thing twice.
      const was = t.obj(t.obj(t.obj(t.obj(G.normalize(raw).ext).roadmap).questionAnswers)[taskId + '#' + h.answer]);
      return t.isDate(asOf) ? G.saveMilestoneAnswer(raw, knowledge, taskId, h.answer, '', { label: was.label || f.label, state: 'answered', answer: v }, asOf) : G.normalize(raw);
    }
    if (has(h, 'cost')) {
      if (h.as === 'quote') return G.setCost(raw, knowledge, h.cost, v === null ? { amount: null } : { amount: v, kind: 'quote' }, asOf);
      // The payment is named after the task, so a second tap, a retry or a correction is the same payment.
      if (h.as === 'payment') return v === null ? G.unpayCost(raw, knowledge, h.cost, taskId) : v > 0 && t.isDate(asOf) ? G.payCost(raw, knowledge, h.cost, { id: taskId, amount: v, on: asOf }) : G.normalize(raw);
      if (h.as === 'renewal') return v === 0 ? G.normalize(raw) : G.setRenewal(raw, knowledge, h.cost, { amount: v }, taskId);
      return G.setRenewal(raw, knowledge, h.cost, { on: v }, taskId);
    }
    if (has(h, 'comply')) { const row = t.obj(G.normalize(raw).comply[h.comply]); return G.setComply(raw, knowledge, h.comply, row.status || 'todo', v === null ? undefined : v, row.note); }
    if (has(h, 'step')) return t.isDate(asOf) ? G.setStep(raw, knowledge, taskId, v === true, asOf) : G.normalize(raw);
    return G.normalize(raw);
  }

  function addTaskRecord(raw, knowledge, taskId, recordId) { return G.addFactRecord(raw, knowledge, taskId, recordId); }
  function removeTaskRecord(raw, knowledge, taskId, recordId) { return G.removeFactRecord(raw, knowledge, taskId, recordId); }

  /* G.chooseTaskRecord(plan, K, taskId, recordId, asOf): she picked one of her records. When the guide names a cost
     for the choice, the chosen record's amount goes to Money: as her quote, or as what renews under the line, named
     after the task so two tasks sharing a line (two policies, one Insurance line) each keep their own. */
  function chooseTaskRecord(raw, knowledge, taskId, recordId, asOf) {
    const t = G.tools, def = defOf(knowledge, t, taskId), next = G.chooseFactRecord(raw, knowledge, taskId, recordId);
    const choose = def && def.records && t.obj(def.records.choose), entry = t.obj(t.obj(t.obj(t.obj(next.ext).facts).tasks)[taskId]);
    if (!choose || !choose.cost || !entry.chosen || entry.chosen !== recordId) return next;
    const amount = t.obj(t.obj(t.arr(entry.records).find(r => r.id === recordId)).values)[choose.amount];
    if (typeof amount !== 'number' || amount <= 0) return next;
    return choose.as === 'renewal' ? G.setRenewal(next, knowledge, choose.cost, { amount: amount }, taskId) : G.setCost(next, knowledge, choose.cost, { amount: amount, kind: 'quote' }, asOf);
  }

  G.extend({
    id: 'facts', needs: ['ledger', 'roadmap'], gives: ['taskFacts'],
    clean: clean, share: share, validate: validate, read: read,
    commands: commands,
    functions: { taskFacts: taskFacts, saveTaskFact: saveTaskFact, addTaskRecord: addTaskRecord, removeTaskRecord: removeTaskRecord, chooseTaskRecord: chooseTaskRecord }
  });
});
