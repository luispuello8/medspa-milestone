/* Part: foundation. The questionnaire as a pill in the header ("Foundation 7/12"), what it already did for her,
   and the way she changes one of its answers inside the app.
   Contract: docs/contracts/connected-engine.md, sections 2 and 5; docs/connected-launch-execution.md, section 2.

   WHAT IT GIVES
     guide.foundation   { answered, total, complete, fields[], answers, credited[], creditedCount, owned[],
                          ownedCount, ownedValue }

   WHAT THE NUMBERS MEAN
     answered / total   how many of the questionnaire's questions have an answer. A question she answered
                        "not sure" is not counted as answered (which answers mean that is knowledge: `open`)
     fields[]           { id, label, answered, value, from, edit, multi }
                        value  her answer as it stands now
                        from   'app' when she changed it inside the app, 'assessment' when it is what she first
                               said, '' when there is no answer
                        edit   which write changes it (see below)
     answers            her answers as they stand now, every key: what the rest of the engine read. A screen that
                        shows her state or her license reads it here, never from the questionnaire's saved copy
     credited[]         roadmap items that are done BECAUSE of an answer, not because she ticked them. A screen says
                        "Credited from Foundation" on these and never "you completed"
     owned[]            what she said she already has. Each one is something she does not have to buy
     ownedValue         always null. The app knows she owns a bed; it does not know what the bed is worth, and it
                        never invents a number. A screen shows the count ("5 things you already own"), not dollars

   CHANGING AN ANSWER INSIDE THE APP
     Her questionnaire answers are saved once, with her plan's identity: the app uses them to tell her plan from
     someone else's, so they are never edited. What she changes in the app is kept in her plan and stands over
     them. Each field says which write does it:
       edit 'answer'    G.setFoundation(plan, K, fieldId, value)    a value, or a list for `multi`. Empty takes
                                                                    her change away: the questionnaire answer is back
       edit 'profile'   G.setPlanningProfile(plan, role, team)      her license and who she works with (already there)
       edit 'services'  her Services tab (G.setIntent)              what she opens with is decided there
       edit 'date'      G.setBlank(plan, K, 'opening_date', date)   an empty date is planning mode
     Everything else follows by itself: a changed answer changes her steps, her credits and her requirements the
     next time the guide is built, and nothing she already recorded (a tick, a payment, a pin) is touched.

     G.foundationAnswers(answers, plan, K) gives the same answers without building a guide, for code outside the
     engine that needs them (the server's report).

   WHAT IT SAVES (plan.ext.foundation), optional
     answers: { '<answer key>': value | [values] }   choices from the questionnaire's own lists and state names:
                                                     never her own words, so it is part of her online backup

   To extend: the questions are a list in guide.json `connect.foundation.fields`:
     { id, label, answer, open?, edit, multi?, options? }
   `answer` is the key of her answer; `open` lists the values that mean "not answered yet"; `options`, when given,
   are the only values G.setFoundation accepts for that field. `choices`, when given, names each option in her words
   ({ lean: 'Start lean' }) and comes back on the field as `choices: [[id, words], ...]`, so a screen never keeps a
   second copy of them.

   CANDLE 00 (Build 175, founder decision December 9, 2026)
     Two answers were added for Candle 00, My Foundation: `strategy` (lean, strategic, elevated, undecided) and
     `priority` (startup, monthly, balanced, tech, premium, undecided). They are choice ids in plan.ext.foundation
     like her state, written with G.setFoundation, and read by the direction part. "What she can put into opening"
     is the one number Money already keeps (G.setCapital): it is after the cash she keeps aside, and no reserve is
     saved. Plan format unchanged. */
(function (root, install) {
  'use strict';
  // Under Node the engine installs this part (engine/parts/index.js). In a page or the server it installs itself.
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const EDITS = ['answer', 'profile', 'services', 'date'];
  /* A choice id or a state name: short, and nothing that could be a sentence of hers. */
  const VALUE = /^[A-Za-z0-9][A-Za-z0-9 .'-]{0,39}$/;
  const MAX_VALUES = 30;

  const fieldsOf = (k, t) => t.arr(t.obj(t.obj(t.obj(k).connect).foundation).fields);
  const okValue = v => typeof v === 'string' && VALUE.test(v);
  const okList = v => Array.isArray(v) && v.length <= MAX_VALUES && v.every(okValue);

  function clean(raw, t) {
    const input = t.obj(t.obj(raw).answers), answers = {};
    Object.keys(input).slice(0, 40).forEach(key => {
      if (!t.safeKey(key)) return;
      const v = input[key];
      if (okValue(v)) answers[key] = v;
      else if (okList(v)) answers[key] = v.filter((x, at) => v.indexOf(x) === at);
    });
    return Object.keys(answers).length ? { answers: answers } : null;
  }

  function validate(k, check, t) {
    const seen = Object.create(null), fields = fieldsOf(k, t);
    if (!fields.length) check.errors.push('foundation: connect.foundation.fields is required');
    fields.forEach(f => {
      if (!f || !t.safeKey(f.id) || seen[f.id] || typeof f.answer !== 'string' || !t.safeKey(f.answer)) { check.errors.push('foundation: a field needs an id and the answer it reads'); return; }
      seen[f.id] = true;
      check.text(f.label, 'foundation field ' + f.id + ' label', 50);
      if (f.open !== undefined && (!Array.isArray(f.open) || f.open.some(v => typeof v !== 'string'))) check.errors.push('foundation: ' + f.id + ' open must be a list of answers');
      if (EDITS.indexOf(f.edit) < 0) check.errors.push('foundation: ' + f.id + ' needs `edit`: ' + EDITS.join(', '));
      if (f.multi !== undefined && typeof f.multi !== 'boolean') check.errors.push('foundation: ' + f.id + ' multi must be true or false');
      if (f.options !== undefined && (!Array.isArray(f.options) || !f.options.length || !f.options.every(okValue))) check.errors.push('foundation: ' + f.id + ' options must be a list of choice ids');
      if (f.choices !== undefined) {
        if (!f.choices || typeof f.choices !== 'object' || Array.isArray(f.choices) || !Array.isArray(f.options)) check.errors.push('foundation: ' + f.id + ' choices need options, and name each one');
        else f.options.forEach(o => { if (typeof f.choices[o] !== 'string') check.errors.push('foundation: ' + f.id + ' has no words for ' + o); else check.text(f.choices[o], 'foundation choice ' + f.id + '.' + o, 60); });
      }
      if (/—/.test(String(f.label))) check.errors.push('foundation: no em dashes in customer copy');
    });
  }

  /* Her answers as they stand now: the questionnaire's, with what she changed in the app on top. Only a field the
     knowledge marks `edit: 'answer'` can be changed this way, so an old or unknown key in her plan changes nothing. */
  function effective(answers, slice, k, t) {
    const mine = t.obj(t.obj(slice).answers), out = Object.assign({}, t.obj(answers));
    fieldsOf(k, t).forEach(f => { if (f.edit === 'answer' && t.own(mine, f.answer)) out[f.answer] = mine[f.answer]; });
    return out;
  }

  function read(c, guide, t) {
    const answers = c.answers, mine = t.obj(t.obj(c.ext.foundation).answers), blanks = t.obj(c.progress.blanks);
    const opening = t.arr(t.obj(c.facts.answers).services), menuItems = t.arr(t.obj(guide.menu).items);
    const fields = fieldsOf(c.k, t).map(f => {
      // `changed`: she gave or changed this answer inside the app.
      let value = answers[f.answer], changed = f.edit === 'answer' && t.own(mine, f.answer);
      // Her license and who she works with can be set in Services; her date and her services have their own homes.
      if (f.edit === 'profile') { value = t.obj(guide.profile)[f.answer]; changed = !!blanks['profile_' + f.answer]; }
      if (f.edit === 'date') { value = guide.openingDate || ''; changed = !!c.progress.openingDate; }
      if (f.edit === 'services') { value = opening.slice(); changed = menuItems.some(m => m.chosen); }
      // A list counts as answered once she has seen it ("none of these" is an answer). Her services are answered once she has any.
      const answered = Array.isArray(value) ? (f.edit !== 'services' || value.length > 0 || menuItems.length > 0) : typeof value === 'string' && value.trim() !== '' && t.arr(f.open).indexOf(value) < 0;
      const out = { id: f.id, label: f.label, answered: answered, value: value === undefined ? (f.multi ? [] : '') : value, from: changed ? 'app' : answered ? 'assessment' : '', edit: f.edit, multi: f.multi === true };
      // A field whose words live in the knowledge gives them to the screen: [[id, words], ...] in the knowledge's order.
      if (f.choices && Array.isArray(f.options)) out.choices = f.options.map(o => [o, String(f.choices[o] || o)]);
      return out;
    });
    const answered = fields.filter(f => f.answered).length;
    const credited = t.arr(t.obj(guide.roadmap).items).filter(i => i.completionSource === 'foundation').map(i => ({ id: i.id, title: i.title, tile: i.tile, tileLabel: i.tileLabel }));
    const owned = t.arr(t.obj(guide.shop).needs).filter(n => n.state === 'owned').map(n => ({ id: n.id, title: n.title, group: n.group }));
    guide.foundation = { answered: answered, total: fields.length, complete: fields.length > 0 && answered === fields.length, fields: fields, answers: JSON.parse(JSON.stringify(answers)),
      credited: credited, creditedCount: credited.length, owned: owned, ownedCount: owned.length, ownedValue: null };
  }

  const commands = {
    /* Change one answer inside the app: G.setFoundation(plan, K, 'region', 'Texas'), or a list for a `multi` field:
       G.setFoundation(plan, K, 'owned', ['chair', 'linens']). An empty value ('' or null) takes her change away.
       An empty list is an answer ("none of these"). Anything that is not a choice changes nothing. */
    setFoundation(ctx, fieldId, value) {
      const t = ctx.tools, f = fieldsOf(ctx.knowledge, t).find(x => x && x.id === fieldId);
      if (!f || f.edit !== 'answer') return;
      const answers = ctx.slice.answers || (ctx.slice.answers = {});
      if (value === null || value === undefined || value === '') { delete answers[f.answer]; return; }
      if (f.multi ? !okList(value) : !okValue(value)) return;
      const allowed = t.arr(f.options);
      if (allowed.length && [].concat(value).some(v => allowed.indexOf(v) < 0)) return;
      answers[f.answer] = f.multi ? value.filter((x, at) => value.indexOf(x) === at) : value;
    }
  };

  /* Her answers as they stand now, without building a guide: G.foundationAnswers(answers, plan, K). */
  function foundationAnswers(answers, raw, knowledge) {
    return effective(answers, G.tools.obj(G.normalize(raw).ext).foundation, knowledge, G.tools);
  }

  G.extend({ id: 'foundation', needs: ['roadmap'], gives: ['foundation'], clean: clean, validate: validate, answers: effective, read: read, commands: commands, functions: { foundationAnswers: foundationAnswers } });
});
