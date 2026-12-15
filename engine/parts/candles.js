/* Part: candles. The four workspace candles (01 Services, 02 My Menu, 03 Money, 04 My Milestone) and, for Today,
   the seven chapters (`homeJourney`).
   Contract: docs/contracts/connected-engine.md, sections 2, 6 and 12. It saves nothing: each candle is read from
   what the other parts already know. (These are not the seven areas of the earlier journey, which keep their own
   candles in guide.areas, and they are not the four tiles.)

   WHAT IT GIVES
     guide.candles       [{ id, n, label, state, note, action, current, status }]  in order: services, menu, money, milestone
     guide.candleFocus   { lit, total, candle, state, action, kicker, title, text, cta, hint, tap }   (engine 1.8.4)
     guide.practiceOpening   { openedOn, target, ready }   (engine 1.8.34, plan format 14)
       openedOn  the day she says her practice opened ('' until she marks it). Saved by G.markPracticeOpen
       target    the date she is planning for (plan.openingDate), untouched by marking the practice open
       ready     true once every step on her roadmap is resolved: the screen offers "Mark my practice open" then
     guide.homeJourney   { chapters[7], review[], lit, planningComplete, suggested, next, attention }   (engine 1.8.5, rules settled in 1.8.6)
       attention (1.8.60, Build 284) a lit chapter that needs her once more, in the shape of `next`, else null.
                 Today shows it ahead of `next`. The only case: Money, when her plan went over her opening budget
                 after her review (money.review.stale). The candle stays lit and the road's next step is untouched.
       next      (1.8.33) the one next step, for every screen that says what comes next:
                 { chapter, n, label, kind, state, kicker, title, text, cta, step }. kind 'plan' (01 to 03: the words of
                 the candle card), 'launch' (04 to 07: `step` is the roadmap item to open, `title` its title, `text`
                 why it comes first) or 'done' (all seven lit; `chapter` is ''). Each chapter that is not lit carries
                 the same four fields as `now` ({ title, text, cta, step }); a lit chapter has now: null.

   THE SEVEN CHAPTERS ON TODAY (homeJourney)
     `chapters` are the first three candles above, then her four launch tiles in order (04 to 07). Today shows four
     of the seven at a time; which four, and which one she is looking at, are the screen's and stay on her device.
       state     'lit' / 'ember' / 'unlit'. A launch chapter is lit when its tile is complete. It is an ember when
                 she has scheduled work in it for ANY week on her calendar, carried a step over, started a wait, or
                 finished a step herself (the founder, December 4: "the small flame means I have scheduled work in
                 this chapter"). Steps credited from Foundation do not light anything
       begun     she has started the work: a wait she started or a step she finished. Scheduling alone is not
                 beginning, so it never moves `suggested`
     `review`   chapters she finished and opened again: 'services' while her vision is being edited, 'menu' while
                 a finished menu is unlocked. A menu she is building for the first time is never a review
     `suggested` the first planning chapter that is not lit, then the first launch chapter that is not lit, else ''
     `lit`      how many of the seven are lit. While a finished menu is open, Money keeps its light (the visit part)

   THE CANDLE SHE IS ON (engine 1.8.4)
     Today shows the four candles as its staircase and one card for the candle she is on: the first that is not
     lit. That one has `current: true`. Nothing is a lock: every candle can be opened at any time. A candle that
     opens again (a menu with no priced treatment left) is the one she is on again, so work
     moves in and out of the four as her plan moves. My Milestone stays the one she is on for as long as steps
     remain. `candleFocus` carries the words for that card; with all four lit, `candle` is '' and the words say so.
     `status` is the candle's state in a word for a label ("Complete", "Started", "Not started").

   STATES
     'unlit'   nothing started
     'ember'   something started, or finished and then opened again
     'lit'     complete

   WHAT LIGHTS EACH ONE
     services   lit: she saved her service vision AND it is still complete as it stands (vision.buildProgress.ready:
                every service in it has a real choice). Build 227, the founder: "all these cards need to be attached
                to real outcomes". A saved vision she has emptied, or added an empty service to, is an ember again
                and lights by itself once each service has a pick. ember: she saved a vision or chose anything
                herself. Services that only came from the questionnaire do not start the candle
     menu       lit: her menu counts (a treatment ready, priced and timed; Build 154). ember: she has any offering
     money      lit: she reviewed her numbers once (G.reviewMoney, the visit part) and it stays lit (Build 284).
                `note` is 'reviewed' (nothing moved since), 'updated' (numbers moved since her review: a quiet
                note in Money, never a task) or 'over' (they moved and her plan is over her opening budget:
                homeJourney.attention brings Money to Today once). ember: she has entered any money at all
                and has not reviewed. Opening the Money tab never lights it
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
  /* The next-card words each candle needs. 'over' is Money when her plan went over her budget after her review. */
  const ACTIONS = { services: ['start', 'complete'], menu: ['start', 'complete'], money: ['start', 'review', 'over'], milestone: ['start', 'continue'] };

  function validate(k, check, t) {
    const list = t.arr(t.obj(k.connect).candles);
    if (list.length !== IDS.length || list.some((x, at) => !x || x.id !== IDS[at])) check.errors.push('candles: connect.candles must list services, menu, money, milestone in that order');
    list.forEach(x => { if (x) check.text(x.label, 'candle ' + x.id + ' label', 30); });
    const tiles = t.arr(t.obj(t.obj(k.connect).roadmap).tiles);
    tiles.forEach((tile, index) => {
      const chapter = t.obj(t.obj(tile).chapter);
      check.text(chapter.label, 'launch chapter label', 30);
      if (chapter.number !== String(index + 4).padStart(2, '0')) check.errors.push('launch chapter number differs from roadmap order');
    });
    const focus = t.obj(t.obj(k.connect).candleFocus), next = t.obj(focus.next);
    check.text(focus.kicker, 'candle focus kicker', 40); check.text(focus.tap, 'candle focus tap line', 80);
    ['lit', 'ember', 'unlit'].forEach(s => check.text(t.obj(focus.states)[s], 'candle state ' + s, 20));
    ['start', 'continue'].forEach(h => check.text(t.obj(focus.hints)[h], 'candle hint ' + h, 16));
    const card = (x, where) => { const w = t.obj(x); check.text(w.title, where + ' title', 60); check.text(w.text, where + ' text', 160); check.text(w.cta, where + ' button', 30); };
    IDS.forEach(id => ACTIONS[id].forEach(a => card(t.obj(next[id])[a], 'candle ' + id + ' ' + a)));
    card(focus.done, 'candles all lit'); check.text(t.obj(focus.done).kicker, 'candles all lit kicker', 40);
    const journey = t.obj(focus.journey);
    check.text(journey.stepCta, 'journey step button', 30);
    card(journey.done, 'journey all lit'); check.text(t.obj(journey.done).kicker, 'journey all lit kicker', 40);
    if (/—/.test(JSON.stringify(focus))) check.errors.push('candle focus: no em dashes in customer copy');
  }

  /* Each rule returns [state, note, action]. */
  const RULES = {
    services(c, guide, t) {
      const v = t.obj(guide.vision), chose = t.arr(t.obj(guide.menu).items).some(m => m.chosen);
      // Build 154: nothing is locked. Build 227: saved AND still complete lights the candle; it follows her vision as it stands.
      if (v.completionMode === 'saved' && t.obj(v.buildProgress).ready) return ['lit', 'complete', ''];
      if (v.saved || chose) return ['ember', 'started', 'complete'];
      return ['unlit', '', 'start'];
    },
    menu(c, guide, t) {
      const v = t.obj(guide.vision), mine = t.obj(v.myMenu), any = t.arr(v.offerings).length > 0;
      // Build 154: lit as soon as her menu counts (a priced, timed treatment); nothing to seal.
      if (mine.counts) return ['lit', 'complete', ''];
      if (any) return ['ember', 'editing', 'complete'];
      return ['unlit', '', 'start'];
    },
    money(c, guide, t) {
      const m = t.obj(guide.money), review = t.obj(m.review), setup = t.obj(m.setup);
      const entered = m.capital !== null && m.capital !== undefined || setup.paid > 0 || t.arr(setup.groups).some(g => g.lines.some(l => l.evidence === 'quote' || l.evidence === 'allowance' || l.evidence === 'paid'))
        || t.arr(t.obj(m.monthly).groups).some(g => g.lines.some(l => l.amount !== null)) || !!t.obj(m.visit).mix;
      // Build 284: one review lights it and it stays lit. What moved since is a note, never an ember.
      if (review.reviewed) return ['lit', review.paused ? 'paused' : review.stale ? 'over' : review.changed ? 'updated' : 'reviewed', ''];
      if (entered) return ['ember', 'started', 'review'];
      return ['unlit', '', 'start'];
    },
    milestone(c, guide, t) {
      const r = t.obj(guide.roadmap), items = t.arr(r.items);
      if (r.empty) return ['unlit', 'empty', ''];
      if (r.complete) return ['lit', 'complete', ''];
      const hers = items.some(i => i.week || i.state === 'waiting' || (i.done && !credited(i)));
      return hers ? ['ember', 'started', 'continue'] : ['unlit', '', 'start'];
    }
  };

  /* Done without work of hers in this chapter: credited from her questionnaire, or answered by her menu (Build 128).
     It counts toward the chapter and never lights its ember: the small flame means work she scheduled or did here. */
  function credited(item) { return item.completionSource === 'foundation' || item.completionSource === 'menu'; }

  function read(c, guide, t) {
    const labels = Object.create(null);
    t.arr(t.obj(c.k.connect).candles).forEach(x => { labels[x.id] = x.label; });
    guide.candles = IDS.map((id, at) => {
      const out = RULES[id](c, guide, t);
      return { id: id, n: '0' + (at + 1), label: labels[id] || id, state: out[0], note: out[1], action: out[2] };
    });
    // Today has two overlapping views. Preserve the four-workspace contract used by other screens.
    const planning = guide.candles.slice(0, 3).map(c => ({...c, begun:c.state === 'ember'}));
    const chapterByTile = new Map(c.k.connect.roadmap.tiles.map(tile => [tile.id, tile.chapter]));
    const launch = guide.tiles.map(tile => {
      const chapter = chapterByTile.get(tile.id);
      const rows = guide.roadmap.items.filter(item => item.tile === tile.id);
      // An ember: work scheduled in this chapter for any week, carried over, waiting, or done by her.
      const began = rows.some(item => item.week || item.carried ||
        item.state === 'waiting' || (item.done && !credited(item)));
      return {id:tile.id, begun:rows.some(i => i.state === 'waiting' || (i.done && !credited(i))), n:chapter.number, label:chapter.label,
        state:tile.state === 'complete' ? 'lit' : began ? 'ember' : 'unlit'};
    });
    const chapters = planning.concat(launch);
    const nextChapter = launch.find(x => x.state !== 'lit');
    const nextPlan = planning.find(x => x.state !== 'lit');
    const review = [];
    // Build 154: nothing is locked, so nothing is reopened and nothing waits for a review here. `review` stays for screens.
    const planningPoints = planning.reduce((sum, candle) => sum + (candle.state === 'lit' ? (candle.id === 'services' ? 10 : 15) : 0), 0);
    const launchPoints = guide.tiles.reduce((sum, tile) => sum + (tile.total ? 15 * (tile.done + tile.waiting / 2) / tile.total : 0), 0);
    const readiness = Math.min(chapters.every(chapter => chapter.state === 'lit') ? 100 : 99, Math.round(planningPoints + launchPoints));
    guide.homeJourney = {chapters, review, readiness, lit:chapters.filter(x => x.state === 'lit').length,
      planningComplete:!nextPlan, suggested:(nextPlan || nextChapter)?.id || ''};
    /* The one next step (1.8.33). Every chapter that is not lit says what to do in it now (`now`): a planning
       chapter in the candle card's own words, a launch chapter with its next step, a ready one before one she is
       waiting on, before one that needs an earlier step. `homeJourney.next` is the suggested chapter's `now` with the
       chapter it belongs to. Today, the Candle Journey and My Milestone all read it, so they say one thing. */
    const journeyWords = t.obj(t.obj(t.obj(c.k.connect).candleFocus).journey), cardWords = t.obj(t.obj(t.obj(c.k.connect).candleFocus).next);
    const kickerOf = x => String(t.obj(t.obj(c.k.connect).candleFocus).kicker || '').replace('{n}', x.n).replace('{label}', x.label);
    const open = i => i.state === 'open' || i.state === 'waiting';
    const order = i => (i.state === 'waiting' ? 1 : t.arr(i.waitsOn).length ? 2 : 0);
    chapters.forEach(x => {
      if (x.state === 'lit') { x.now = null; return; }
      const candle = guide.candles.find(y => y.id === x.id);
      if (candle) {
        const w = t.obj(t.obj(cardWords[x.id])[candle.action || 'start']);
        x.now = { title: w.title || '', text: w.text || '', cta: w.cta || '', step: '' };
        return;
      }
      const step = guide.roadmap.items.filter(i => i.tile === x.id && open(i)).sort((a, b) => order(a) - order(b) || a.rank - b.rank)[0];
      x.now = step ? { title: step.title, text: step.whyFirst || step.why || '', cta: journeyWords.stepCta || '', step: step.id } : null;
    });
    const at = chapters.find(x => x.id === guide.homeJourney.suggested), all = t.obj(journeyWords.done);
    guide.homeJourney.next = at && at.now
      ? Object.assign({ chapter: at.id, n: at.n, label: at.label, kind: nextPlan ? 'plan' : 'launch', state: at.state, kicker: kickerOf(at) }, at.now)
      : { chapter: '', n: '', label: '', kind: 'done', state: 'lit', kicker: all.kicker || '', title: all.title || '', text: all.text || '', cta: all.cta || '', step: '' };
    /* Build 284: Money asks for her once more only when her plan went over her opening budget after her review. */
    const moneyAt = chapters.find(x => x.id === 'money'), overWords = t.obj(t.obj(cardWords.money).over);
    guide.homeJourney.attention = moneyAt && t.obj(t.obj(guide.money).review).stale
      ? { chapter: 'money', n: moneyAt.n, label: moneyAt.label, kind: 'plan', state: moneyAt.state, kicker: kickerOf(moneyAt), title: overWords.title || '', text: overWords.text || '', cta: overWords.cta || '', step: '' }
      : null;
    /* The candle she is on: the first that is not lit. */
    const focus = t.obj(t.obj(c.k.connect).candleFocus), states = t.obj(focus.states), hints = t.obj(focus.hints);
    const current = guide.candles.find(x => x.state !== 'lit') || null;
    guide.candles.forEach(x => { x.current = x === current; x.status = states[x.state] || ''; });
    const key = !current ? '' : current.action || 'start';
    const words = current ? t.obj(t.obj(t.obj(focus.next)[current.id])[key]) : t.obj(focus.done);
    const openedOn = t.obj(c.ext.candles).openedOn;
    guide.practiceOpening = { openedOn: t.isDate(openedOn) ? openedOn : '', target: guide.openingDate || '', ready: !!t.obj(guide.roadmap).complete };
    guide.candleFocus = { lit: guide.candles.filter(x => x.state === 'lit').length, total: guide.candles.length,
      candle: current ? current.id : '', state: current ? current.state : 'lit', action: key,
      kicker: current ? String(focus.kicker || '').replace('{n}', current.n).replace('{label}', current.label) : words.kicker || '',
      title: words.title || '', text: words.text || '', cta: words.cta || '',
      hint: current ? (current.state === 'ember' ? hints.continue : hints.start) || '' : '', tap: focus.tap || '' };
  }

  /* Her actual opening day (1.8.34, plan format 14): the one thing this part keeps. It is the day she says she opened,
     apart from the date she is planning for (plan.openingDate), which it never changes. */
  function clean(raw, t) { const day = t.obj(raw).openedOn; return t.isDate(day) ? { openedOn: day } : null; }

  G.extend({ id: 'candles', needs: ['visit', 'roadmap', 'desk'], gives: ['candles', 'candleFocus', 'homeJourney', 'practiceOpening'], validate: validate, read: read, clean: clean,
    commands: {
      /* G.markPracticeOpen(plan, knowledge, day): saves the day she opened. A day that is not a date changes nothing;
         '' takes the day back. The screen offers it once every step is resolved (guide.practiceOpening.ready). */
      markPracticeOpen(ctx, day) {
        if (day === '') { delete ctx.slice.openedOn; return; }
        if (ctx.tools.isDate(day)) ctx.slice.openedOn = day;
      }
    } });
});
