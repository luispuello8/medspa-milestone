/* My Opening Binder (Build 235, after the founder's note and mock of December 12, 2026).

   Six dividers put together from what her plan already says. She types nothing here, nothing is saved, and no number
   is worked out in this file: every money line is a line the engine wrote for guide.blueprint, word for word, so the
   Binder, Money and the Launch Blueprint cannot disagree.

     MMBinder.model(guide, extras)   -> { title, practice, asOfLabel, rev, disclaimer, ready, total, parts[] }
     MMBinder.pdf(guide, model)      -> the same six dividers as a US Letter PDF (launch-pdf.js draws it)

   A part is { id, no, title, lines[{label, value}], open[], more?, scripts?, ready } (a record's line also says `done`):
     overview   her practice, license, state, space, opening day, and the services she opens with   (blueprint: studio, vision)
     menu       her finished menu, each offer with its length and price                              (blueprint: menu)
     money      cost to open, paid, still to fund, monthly costs, break-even                         (blueprint: money)
     room       where each opening item is (in suite, at home, ordered, still needed), no prices;
                and each supplier with her own answer to "Account open?"                             (inventory summary, extras.suppliers)
     records    her practice records, on file or not, with renewal dates; her daily checks          (guide.safety)
     kit        the messages her plan already wrote for the calls she will make                     (guide.areas steps)

   `extras` is what only the screen knows: { suppliers: [{ name, state: 'yes' | 'pending' | 'no' | '' }], inventory (the
   engine's own G.selectInventorySummary, read here when it is not passed), date (a formatter for a renewal date) }.
   `ready` is true when a part has something in it and nothing left open. Only what applies to her plan is here: a
   device message shows when a device step is on her road, a sharps record when her services bring one.

   To extend: a new line is one push in its part below. Words for a new kind of message belong in guide.json (a step's
   `assist.message`), where they are reviewed; this file never writes advice of its own. */
(function (root) {
  'use strict';
  const arr = v => Array.isArray(v) ? v : [], obj = v => v && typeof v === 'object' ? v : {};
  const PARTS = [['overview', 'Practice overview'], ['menu', 'Service menu'], ['money', 'Financial plan'], ['room', 'Room & suppliers'], ['records', 'Records & safety'], ['kit', 'Founder field kit']];
  const PLACES = [['in_suite', 'In suite'], ['at_home', 'At home'], ['ordered', 'Ordered'], ['still_need', 'Still needed']];
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  const ASKS = 'Make sure the reply covers'; // the step page's own heading over the same list (companion.js)

  function model(guide, extras) {
    const g = obj(guide), b = obj(g.blueprint), by = Object.create(null);
    arr(b.sections).forEach(s => { by[s.id] = s; });
    const lines = id => arr(obj(by[id]).lines).map(l => ({ label: l.label, value: String(l.value) }));
    const open = id => arr(obj(by[id]).open).slice();
    const part = (at, fill) => { const p = { id: PARTS[at][0], no: ('0' + (at + 1)).slice(-2), title: PARTS[at][1], lines: [], open: [] }; fill(p); return p; };

    const overview = part(0, p => {
      p.lines = lines('studio').concat(lines('vision').filter(l => ['Opening with', 'Considering', 'For later'].indexOf(l.label) >= 0));
      p.open = open('studio').concat(open('vision'));
    });
    const menu = part(1, p => { p.lines = lines('menu'); p.open = open('menu'); });
    /* The engine lists each opening item's cost after the totals, one line per item, in the same order as its
       "Opening essentials" list. Here the totals lead and the item costs fold away under them. */
    const money = part(2, p => {
      const all = lines('money'), items = arr(obj(by.inventory).lines), tail = all.slice(all.length - items.length);
      const split = items.length > 0 && tail.length === items.length && tail.every((l, at) => l.label === items[at].label);
      p.lines = split ? all.slice(0, all.length - items.length) : all;
      if (split) p.more = { label: 'Cost of each item', lines: tail };
      p.open = open('money');
    });
    const room = part(3, p => {
      const inventory = obj(extras).inventory || (root.MMGuide && typeof root.MMGuide.selectInventorySummary === 'function' ? root.MMGuide.selectInventorySummary(g) : null);
      const items = arr(obj(inventory).items), where = i => i.status === 'arriving_today' ? 'ordered' : i.status;
      PLACES.forEach(([status, label]) => {
        const here = items.filter(i => where(i) === status && !(status === 'still_need' && i.optional));
        if (here.length) p.lines.push({ label: label + ' (' + here.length + ')', value: here.map(i => i.name).join(', ') });
      });
      const need = items.filter(i => where(i) === 'still_need' && !i.optional).length;
      if (!items.length) p.open.push('Your opening items (they come from your services)');
      else if (need) p.open.push(plural(need, 'thing', 'things') + ' still to get for your room');
      const suppliers = arr(obj(extras).suppliers), words = { yes: 'Account open', pending: 'Waiting to hear back', no: 'Account not open yet' };
      suppliers.forEach(s => p.lines.push({ label: s.name, value: words[s.state] || 'Supplier, account not answered yet' }));
      const closed = suppliers.filter(s => s.state !== 'yes').length;
      if (!suppliers.length) p.open.push('Your suppliers (they come from the products you pick in Services)');
      else if (closed) p.open.push(plural(closed, 'supplier account', 'supplier accounts') + ' still to open');
    });
    const records = part(4, p => {
      const safety = obj(g.safety), c = obj(safety.credentials), seen = Object.create(null), date = typeof obj(extras).date === 'function' ? extras.date : (x => x);
      const all = arr(obj(c.general).items).concat(arr(obj(c.services).items)); // listed once each by the engine; `seen` guards a repeat
      const mine = all.filter(r => r && r.id && !seen[r.id] && (seen[r.id] = true));
      mine.forEach(r => p.lines.push({ done: !!r.done && !r.skipped, label: r.title, value: r.skipped ? 'Set aside' : r.done ? 'On file' + (r.renews ? ' · renews ' + date(r.renews) : '') + (r.expired ? ' · expired' : r.dueSoon ? ' · renews soon' : '') : 'To put on file' }));
      const todo = mine.filter(r => !r.done && !r.skipped).length;
      if (!mine.length) p.open.push('Your practice records');
      else if (todo) p.open.push(plural(todo, 'record', 'records') + ' to put on file');
      const daily = obj(safety.binder);
      if (!daily.locked && arr(daily.rules).length) p.lines.push({ label: 'Daily safety checks', value: plural(daily.rules.length, 'check', 'checks') + ' matched to your menu, in My Suite, Safety' });
    });
    const kit = part(5, p => {
      const seen = Object.create(null);
      p.scripts = arr(g.areas).reduce((list, a) => list.concat(arr(a.steps)), []).filter(s => s && obj(s.assist).message && !seen[s.id] && (seen[s.id] = true))
        .map(s => ({ id: s.id, title: s.title, to: s.assist.to || '', message: s.assist.message, asks: arr(s.assist.asks).slice() }));
      if (!p.scripts.length) p.open.push('Messages for your calls (they come with the steps on My Road)');
    });

    const parts = [overview, menu, money, room, records, kit];
    parts.forEach(p => { p.ready = (p.lines.length > 0 || arr(p.scripts).length > 0) && p.open.length === 0; });
    return { title: 'My Opening Binder', practice: g.practiceName || '', asOfLabel: b.asOfLabel || '', rev: b.rev || '', disclaimer: b.disclaimer || '',
      parts: parts, ready: parts.filter(p => p.ready).length, total: parts.length };
  }

  /* The same six dividers on paper, drawn by launch-pdf.js like the Launch Blueprint: a page a part, a record as a
     tick box she can check by hand, each message ready to read out, and the item costs on a page of their own. */
  function pdf(guide, m) {
    if (!root.MMPdf) throw Error('Load launch-pdf.js before exporting the binder.');
    const g = obj(guide), binder = m || model(g), studio = binder.practice || 'My practice', pages = [];
    binder.parts.forEach((p, at) => {
      const blocks = p.lines.map(l => typeof l.done === 'boolean' ? { type: 'check', title: l.label, text: l.value, done: l.done } : { type: 'box', label: l.label, text: l.value });
      arr(p.scripts).forEach(s => {
        blocks.push({ type: 'message', label: s.title + (s.to ? ' · To: ' + s.to : ''), text: s.message });
        if (s.asks.length) blocks.push({ text: ASKS + ': ' + s.asks.join('; ') + '.', small: true });
      });
      p.open.forEach(note => blocks.push({ text: 'Still open: ' + note }));
      if (!blocks.length) blocks.push({ text: 'Nothing here yet.' });
      pages.push({ id: 'binder' + p.no, kicker: studio, title: p.no + ' · ' + p.title, intro: at === 0 ? [g.roleWord, binder.asOfLabel].filter(Boolean).join(' · ') : undefined, blocks: blocks });
      if (p.more) pages.push({ id: 'binder' + p.no + 'b', kicker: studio, title: p.no + ' · ' + p.more.label, blocks: p.more.lines.map(l => ({ text: l.label + ': ' + l.value })) });
    });
    pages[pages.length - 1].blocks.push({ type: 'box', label: 'About this binder', text: 'It reflects your plan as of ' + binder.asOfLabel + '. ' + binder.disclaimer });
    return root.MMPdf.buildGuide({ title: studio + ' · My Opening Binder', owner: studio, documentLabel: 'My Opening Binder', footerNote: 'Your plan as of ' + binder.asOfLabel + '.', pages: pages });
  }

  root.MMBinder = { model: model, pdf: pdf, parts: PARTS.map(p => p[0]), asksLabel: ASKS };
  if (typeof module === 'object' && module.exports) module.exports = root.MMBinder;
})(typeof window === 'object' ? window : globalThis);
