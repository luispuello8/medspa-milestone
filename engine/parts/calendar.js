/* Part: calendar. Her commitments as calendar events, and a calendar file she can add to her phone.
   Contract: docs/contracts/connected-engine.md, sections 4 (item 8), 7 (decision 9) and 8 (Gate E). It saves nothing.

   WHAT IT GIVES
     guide.calendar          { events[{ uid, ref, kind, date, end, title, note }], count }
                             `date` is the day it starts and `end` its last day (the same day, except for a week)
     G.calendarFile(input)   an .ics file (text) of those events

   WHAT IS AN EVENT
     Only what she committed to, and facts with a date. Never a suggestion: the engine's suggested dates are not hers.
       'task'      a step with a date she chose
       'week'      a step she put on a week of her desk without a day: it spans that week, Monday to Sunday, titled
                   "This week: ...". She committed to a week, so the event does not pretend she chose a day
       'wait'      the day someone told her a wait would end ("Check on: ..."), from the days SHE entered
       'renewal'   something on file that renews, and (1.8.58) what renews under a Money line: a domain, a policy.
                   One event per renewal, named by the line and the renewal, so a new date moves the same event;
                   `ref` is the Money line ('cost:domain')
       'opening'   her opening day
       'delivery'  the day a purchase she ordered is expected (its `eta`), until she marks it received; `ref` is the need
       'callback'  a follow-up she set: the day she will chase an answer, one event per task and party; `key` is that follow-up's key, `ref` the task

   ONE EVENT PER TASK, FOR GOOD
     An event's `uid` is made from the task's id and nothing else, so moving a date moves the same event in her
     calendar instead of adding a second one. (The earlier G.ics put the date inside the id; it is kept as it was
     for the screens that use it.) The file's SEQUENCE grows with the day it was made, so a newer file wins.

   WHAT THIS IS NOT
     A live link. The file is a snapshot she adds herself. A screen may say "Calendar file saved"; it may say
     "In Google Calendar" only after Google itself confirms an event, and that connection is not built (it needs a
     Google sign-in the founder has to set up). When it is, it uses these same events and these same uids.

   To extend: a new kind of event is one push in `read`. */
(function (root, install) {
  'use strict';
  // Under Node the engine installs this part (engine/parts/index.js). In a page or the server it installs itself.
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const HOST = '@medspamilestone.com';
  const EPOCH = '2026-01-01';

  function read(c, guide, t) {
    const events = [];
    const add = (uid, ref, kind, date, title, note, end) => events.push({ uid: uid.replace(/[^A-Za-z0-9:.-]/g, '') + HOST, ref: ref, kind: kind, date: date, end: end || date, title: title, note: note || '' });
    t.arr(t.obj(guide.roadmap).items).concat(t.arr(t.obj(guide.roadmap).records)).forEach(i => {
      // One event per follow-up, for good: its uid is the task and the party, so Suite B's callback is never
      // Suite A's event moved. A follow-up kept before parties existed keeps the uid it had. A finished task keeps
      // its follow-up event until the reply is logged (an order placed, its delivery still owed).
      // A follow-up about one question (Sprint 2) is its own event, named by that question: 'Follow up: Sink installation · Suite A'.
      t.arr(i.followUps).forEach(f => { add(i.id + (f.question ? '.' + f.question : '') + (f.target ? '.' + f.target : '') + '-callback', i.id, 'callback', f.date, 'Follow up: ' + (f.question && f.subject ? f.subject : i.title) + (f.targetLabel ? ' · ' + f.targetLabel : ''), f.subject); events[events.length - 1].key = f.key; });
      if (i.state !== 'open' && i.state !== 'waiting') return;
      if (i.due) add(i.id, i.id, 'task', i.due, i.title, i.state === 'waiting' ? i.wait.label : i.how);
      else if (i.week) add(i.id, i.id, 'week', i.week, 'This week: ' + i.title, i.state === 'waiting' ? i.wait.label : i.how, t.addDays(i.week, 6));
      if (i.wait && i.wait.expectedBy) add(i.id + '-wait', i.id, 'wait', i.wait.expectedBy, 'Check on: ' + i.title, i.wait.label);
    });
    t.arr(guide.comply).forEach(row => { if (row.status === 'onfile' && row.renews) add(row.id + '-renewal', row.id, 'renewal', row.renews, 'Renew: ' + row.title, ''); });
    // 1.8.58: what renews under a Money line (the ledger part keeps it). A line she set aside has none.
    Object.values(t.obj(t.obj(guide.money).expenses)).forEach(line => t.arr(line.renewals).forEach(r => {
      if (t.isDate(r.on) && line.evidence !== 'skipped') add(line.id + (r.id === 'main' ? '' : '.' + r.id) + '-renewal', line.id, 'renewal', r.on, /renew/i.test(line.label) ? line.label : 'Renew: ' + line.label, '');
    }));
    // A purchase she ordered, on the day it is expected. Today's cards come and go; this date stays until it arrives.
    t.arr(t.obj(guide.shop).needs).filter(n => n.buy && n.buy.status === 'ordered' && t.isDate(n.buy.eta)).forEach(n => {
      const rec = n.product && n.product.record;
      add('buy-' + n.id + '-delivery', n.id, 'delivery', n.buy.eta, 'Delivery: ' + (rec ? rec.vendor.split(' / ')[0] : n.name || n.title), n.title);
    });
    if (guide.openingDate) add('opening', '', 'opening', guide.openingDate, 'Opening day', '');
    events.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.title < b.title ? -1 : 1));
    const confirmed=t.obj(t.obj(c.ext.calendar).confirmed);
    for (const i of guide.roadmap.items) {
      const event=events.find(e=>e.ref===i.id && (e.kind==='task'||e.kind==='week'));
      i.calendarSynced=!!event && confirmed[i.id]===event.date+'/'+event.end;
    }
    guide.calendar = { events: events, count: events.length };
  }

  /* The calendar file: G.calendarFile(input). Events that are over are left out (a week still running is kept); a
     renewal reminds her a month ahead. */
  function calendarFile(guide, options, t) {
    const esc = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/[\r\n]+/g, ' ').slice(0, 160);
    const day = d => d.replace(/-/g, ''), stamp = day(guide.asOf) + 'T000000Z', sequence = Math.max(0, t.daysBetween(EPOCH, guide.asOf));
    const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Medspa Milestone//Launch plan//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:My launch plan'];
    t.arr(t.obj(guide.calendar).events).filter(e => options.uid ? e.uid===options.uid : e.end >= guide.asOf).forEach(e => {
      out.push('BEGIN:VEVENT', 'UID:' + e.uid, 'SEQUENCE:' + sequence, 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + day(e.date), 'DTEND;VALUE=DATE:' + day(t.addDays(e.end, 1)), 'SUMMARY:' + esc(e.title));
      const item=options.uid && guide.roadmap.items.find(i=>i.id===e.ref);
      const note=item?[item.tileLabel,item.whyFirst||item.why||e.note].filter(Boolean).join(' · '):e.note;
      if (note) out.push('DESCRIPTION:' + esc(note));
      out.push('TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(e.title), 'TRIGGER:' + (e.kind === 'renewal' ? '-P30D' : 'PT9H'), 'END:VALARM', 'END:VEVENT');
    });
    out.push('END:VCALENDAR');
    return out.join('\r\n') + '\r\n';
  }

  G.extend({ id: 'calendar', needs: ['ledger', 'roadmap'], gives: ['calendar'], read: read,
    clean(raw,t){const confirmed={};for(const [id,value] of Object.entries(t.obj(t.obj(raw).confirmed)).slice(0,200)) {
      if(/^(step|dec|req):[a-z0-9-]+$/.test(id) && typeof value==='string' && value.length===21 && value.split('/').every(t.isDate)) confirmed[id]=value;
    }return Object.keys(confirmed).length?{confirmed}:null;},
    commands:{confirmCalendar(ctx,id,date,end){if(!ctx.tools.isDate(date)||!ctx.tools.isDate(end))return;(ctx.slice.confirmed ||= {})[id]=date+'/'+end;}},
    questions: { calendarFile: calendarFile } });
});
