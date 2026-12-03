/* Part: candles. The four workspace candles on Today: 01 Services, 02 My Menu, 03 Money, 04 My Milestone.
   Contract: docs/contracts/connected-engine.md, sections 2, 6 and 12. It saves nothing: each candle is read from
   what the other parts already know. (These are not the seven areas of the earlier journey, which keep their own
   candles in guide.areas, and they are not the four tiles.)

   WHAT IT GIVES
     guide.candles   [{ id, n, label, state, note, action }]  in order: services, menu, money, milestone

   STATES
     'unlit'   nothing started
     'ember'   something started, or finished and then opened again
     'lit'     complete

   WHAT LIGHTS EACH ONE
     services   lit: she completed her service vision (and has not unlocked it). ember: she saved a vision or chose
                anything herself. Services that only came from the questionnaire do not start the candle
     menu       lit: she completed My Menu (locked). ember: she has any offering
     money      lit: she reviewed her numbers as they stand today (G.reviewMoney, the visit part). ember: she
                reviewed them and they have changed since (`note: 'changed'`, the screen says "Review updated
                numbers"), or she has entered any money at all. Opening the Money tab never lights it
     milestone  lit: every step she needs is resolved, opening week included. ember: she put a step on her desk,
                completed one herself, or started a wait. Steps credited from Foundation do not start the candle,
                and a roadmap with no steps is unlit, never complete

   `note` says why, in one word a screen can switch on; `action` names the next thing to do there, when there is one.

   To extend: the labels are guide.json `connect.candles`. A fifth candle is a new entry there and a rule below. */
(function (root, install) {
  'use strict';
  // Under Node the engine installs this part (engine/parts/index.js). In a page or the server it installs itself.
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const IDS = ['services', 'menu', 'money', 'milestone'];

  function validate(k, check, t) {
    const list = t.arr(t.obj(k.connect).candles);
    if (list.length !== IDS.length || list.some((x, at) => !x || x.id !== IDS[at])) check.errors.push('candles: connect.candles must list services, menu, money, milestone in that order');
    list.forEach(x => { if (x) check.text(x.label, 'candle ' + x.id + ' label', 30); });
  }

  /* Each rule returns [state, note, action]. */
  const RULES = {
    services(c, guide, t) {
      const v = t.obj(guide.vision), chose = t.arr(t.obj(guide.menu).items).some(m => m.chosen);
      if (v.completionMode === 'locked') return ['lit', 'complete', ''];
      if (v.completionMode === 'editing') return ['ember', 'editing', 'complete'];
      if (v.saved || chose) return ['ember', 'started', 'complete'];
      return ['unlit', '', 'start'];
    },
    menu(c, guide, t) {
      const v = t.obj(guide.vision), mine = t.obj(v.myMenu), any = t.arr(v.offerings).length > 0;
      if (mine.locked) return ['lit', 'complete', ''];
      if (any) return ['ember', 'editing', 'complete'];
      return ['unlit', '', 'start'];
    },
    money(c, guide, t) {
      const m = t.obj(guide.money), review = t.obj(m.review), setup = t.obj(m.setup);
      const entered = m.capital !== null && m.capital !== undefined || setup.paid > 0 || t.arr(setup.groups).some(g => g.lines.some(l => l.evidence === 'quote' || l.evidence === 'allowance' || l.evidence === 'paid'))
        || t.arr(t.obj(m.monthly).groups).some(g => g.lines.some(l => l.amount !== null)) || !!t.obj(m.visit).mix;
      if (review.current) return ['lit', 'reviewed', ''];
      if (review.stale) return ['ember', 'changed', 'review'];
      if (entered) return ['ember', 'started', 'review'];
      return ['unlit', '', 'start'];
    },
    milestone(c, guide, t) {
      const r = t.obj(guide.roadmap), items = t.arr(r.items);
      if (r.empty) return ['unlit', 'empty', ''];
      if (r.complete) return ['lit', 'complete', ''];
      const hers = items.some(i => i.week || i.state === 'waiting' || (i.done && i.completionSource !== 'foundation'));
      return hers ? ['ember', 'started', 'continue'] : ['unlit', '', 'start'];
    }
  };

  function read(c, guide, t) {
    const labels = Object.create(null);
    t.arr(t.obj(c.k.connect).candles).forEach(x => { labels[x.id] = x.label; });
    guide.candles = IDS.map((id, at) => {
      const out = RULES[id](c, guide, t);
      return { id: id, n: '0' + (at + 1), label: labels[id] || id, state: out[0], note: out[1], action: out[2] };
    });
  }

  G.extend({ id: 'candles', needs: ['visit', 'roadmap'], gives: ['candles'], validate: validate, read: read });
});
