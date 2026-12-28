/* Part: program. Her place in the 90-day program "Before you're ready": what she answered, which modules and
   confidence challenges are done, and the posts the program wrote with her.
   Contract: docs/contracts/engine-parts.md, "program". The founder approved saving this in her plan for the test
   site on December 28, 2026 (plan format 20, engine 1.8.63, Build 304).

   WHAT THIS PART IS NOT. It does not hold the curriculum. The 47 modules, their questions and every word she reads
   live in public/companion/program-data.js. This part only keeps her side of it, so the engine never needs a new
   release when a module is added. That is why her answers are kept as the POSITION of the option she tapped, never
   as its words: a position cannot carry anything she typed, so it may be part of her online copy.

   WHAT IT GIVES
     guide.program   { started, startedOn, day, picks, done, chal, use, checkins, posts, words, vals }
       started    true once she has begun
       startedOn  the day she began ('' until then)
       day        which day of her 90 she is on, counted from startedOn: 1 on the first day, 0 before she begins.
                  It keeps counting past 90: the program never ends her
       picks      { <key>: n }   the option she tapped for a question, as its position in that question's list
       done       [<module id>]  the modules she finished, in the order she finished them
       chal       { <module id>: { state: 'done' | 'later', mode, on } }   her confidence challenges.
                  mode is how she did it ('video', 'voice' or 'photo'); on is the day. Both only when done
       use        { <product type>: { mode: 'both' | 'one', ml } }   Module 23: how she uses the bottles she
                  kept for one step of her facial ('both' in the same facial, or 'one' or the other), and how much
                  one facial uses, in millilitres
       checkins   [{ day: 30 | 60 | 90, on, picks }]   her Day 30, 60 and 90 answers, one for each day
       posts      { <module id>: { tone, aud, lines[], cap } }   a post the program wrote with her. tone and aud
                  are positions, like picks. lines and cap are her words
       words      { <key>: text }   what she typed: a detail for her story, the email to her board
       vals       { <product id>: { p, z, u } }   a price or a size she typed for a product: p dollars, z the
                  size, u 'oz' or 'ml'. 0 means she cleared it, so it is unknown, never the library's number again

   WHAT IT SAVES (plan.ext.program): the same fields, each only when it holds something.
     Part of her online copy: startedOn, picks, done, chal, use, checkins, and a post's tone and aud.
     Stay on her device: words, vals, and a post's lines and cap. They are hers (rule 4).
   Nothing here reaches her money, her menu, her road or her opening date.

   WRITING
     G.setProgram(plan, K, next)   replaces her program with `next`, checked field by field. Anything that does
       not fit is dropped; a value that is not an object changes nothing. An empty `next` takes her program away.

   To extend: a new kind of answer that is a tap goes in `picks` under a new key, with no change here. A new kind
   of thing she types goes in `words`. Only a new SHAPE needs a field here, a line in `clean`, a decision in
   `share`, and the founder's word (saved data). */
(function (root, install) {
  'use strict';
  // Under Node the engine installs this part (engine/parts/index.js). In a page or the server it installs itself.
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const KEY = /^[a-z][a-z0-9.-]{0,23}$/, ID = /^[a-z][a-z0-9-]{0,15}$/, PRODUCT = /^(prod:[a-z0-9][a-z0-9-]{0,50}|my:[1-9][0-9]{0,3})$/;
  const MODES = ['video', 'voice', 'photo'], USES = ['both', 'one'], DAYS = [30, 60, 90], UNITS = ['oz', 'ml'];
  const MAX = { picks: 96, pick: 63, done: 64, use: 12, ml: 60, words: 40, text: 2400, lines: 10, line: 400, vals: 120, money: 100000, size: 100000 };

  const whole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  /* What she typed, with its line breaks kept. The engine's own `words` is for one line. */
  const text = (v, max) => typeof v !== 'string' ? '' : v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f<>]/g, ' ')
    .replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);

  /* { key: position }: only keys and whole numbers. */
  function picksOf(raw, t) {
    const src = t.obj(raw), out = {};
    Object.keys(src).filter(k => KEY.test(k) && whole(src[k], MAX.pick)).slice(0, MAX.picks).forEach(k => { out[k] = src[k]; });
    return out;
  }

  function clean(raw, t) {
    const r = t.obj(raw), out = {};
    if (t.isDate(r.startedOn)) out.startedOn = r.startedOn;
    const picks = picksOf(r.picks, t);
    if (Object.keys(picks).length) out.picks = picks;
    const done = t.arr(r.done).filter((id, at, all) => typeof id === 'string' && ID.test(id) && all.indexOf(id) === at).slice(0, MAX.done);
    if (done.length) out.done = done;
    const chal = {};
    Object.keys(t.obj(r.chal)).filter(id => ID.test(id)).slice(0, MAX.done).forEach(id => {
      const c = t.obj(r.chal[id]);
      if (c.state === 'later') chal[id] = { state: 'later' };
      else if (c.state === 'done' && MODES.indexOf(c.mode) >= 0 && t.isDate(c.on)) chal[id] = { state: 'done', mode: c.mode, on: c.on };
    });
    if (Object.keys(chal).length) out.chal = chal;
    const use = {};
    Object.keys(t.obj(r.use)).filter(id => ID.test(id)).slice(0, MAX.use).forEach(id => {
      const u = t.obj(r.use[id]), kept = {};
      if (USES.indexOf(u.mode) >= 0) kept.mode = u.mode;
      if (typeof u.ml === 'number' && u.ml >= 1 && u.ml <= MAX.ml) kept.ml = Math.round(u.ml * 10) / 10;
      if (Object.keys(kept).length) use[id] = kept;
    });
    if (Object.keys(use).length) out.use = use;
    // One check-in for each of the three days: the last one she gave wins.
    const byDay = {};
    t.arr(r.checkins).forEach(c => { c = t.obj(c); if (DAYS.indexOf(c.day) >= 0 && t.isDate(c.on)) byDay[c.day] = { day: c.day, on: c.on, picks: picksOf(c.picks, t) }; });
    const checkins = DAYS.filter(d => byDay[d]).map(d => byDay[d]);
    if (checkins.length) out.checkins = checkins;
    const posts = {};
    Object.keys(t.obj(r.posts)).filter(id => ID.test(id)).slice(0, MAX.done).forEach(id => {
      const p = t.obj(r.posts[id]), kept = {};
      if (whole(p.tone, 7)) kept.tone = p.tone;
      if (whole(p.aud, 7)) kept.aud = p.aud;
      const lines = t.arr(p.lines).slice(0, MAX.lines).map(x => text(x, MAX.line));
      if (lines.some(Boolean)) kept.lines = lines;
      const cap = text(p.cap, MAX.text);
      if (cap) kept.cap = cap;
      posts[id] = kept;   // a post with nothing else kept is still a post she saved
    });
    if (Object.keys(posts).length) out.posts = posts;
    const words = {};
    Object.keys(t.obj(r.words)).filter(k => KEY.test(k)).slice(0, MAX.words).forEach(k => { const v = text(r.words[k], MAX.text); if (v) words[k] = v; });
    if (Object.keys(words).length) out.words = words;
    const vals = {};
    Object.keys(t.obj(r.vals)).filter(id => PRODUCT.test(id)).slice(0, MAX.vals).forEach(id => {
      const v = t.obj(r.vals[id]), kept = {};
      if (typeof v.p === 'number' && v.p >= 0 && v.p <= MAX.money) kept.p = t.cents(v.p);
      if (typeof v.z === 'number' && v.z >= 0 && v.z <= MAX.size) { kept.z = Math.round(v.z * 100) / 100; kept.u = UNITS.indexOf(v.u) >= 0 ? v.u : 'oz'; }
      if (Object.keys(kept).length) vals[id] = kept;
    });
    if (Object.keys(vals).length) out.vals = vals;
    return Object.keys(out).length ? out : null;
  }

  /* Her online copy: taps, days and marks. What she typed stays on her device. */
  function share(slice, t) {
    const s = clean(slice, t);
    if (!s) return null;
    delete s.words; delete s.vals;
    Object.keys(s.posts || {}).forEach(id => { delete s.posts[id].lines; delete s.posts[id].cap; });
    return s;
  }

  function read(c, guide, t) {
    const s = clean(c.ext.program, t) || {}, on = s.startedOn || '';
    const day = on && t.isDate(c.asOf) ? Math.max(1, t.daysBetween(on, c.asOf) + 1) : 0;
    guide.program = { started: !!on, startedOn: on, day: day, picks: s.picks || {}, done: s.done || [], chal: s.chal || {}, use: s.use || {},
      checkins: s.checkins || [], posts: s.posts || {}, words: s.words || {}, vals: s.vals || {} };
  }

  G.extend({
    id: 'program', gives: ['program'], clean: clean, share: share, read: read,
    commands: {
      setProgram(ctx, next) {
        if (!next || typeof next !== 'object' || Array.isArray(next)) return;
        Object.keys(ctx.slice).forEach(k => { delete ctx.slice[k]; });
        Object.assign(ctx.slice, next);
      }
    }
  });
});
