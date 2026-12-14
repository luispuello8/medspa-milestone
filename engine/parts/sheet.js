/* Part: sheet. One sheet per task (engine 1.8.37, Build 144; the Choose sheets in 1.8.38, Build 145; the Do and
   confirm and Keep on file sheets in 1.8.39; the Have or need sheets in 1.8.40, which makes every task a full sheet).
   The founder, December 7: every task opens as ONE sheet, with one focus, one action and one next step. The picture
   she approved is docs/mockups/task-sheets/index.html. This part gives a screen everything that sheet shows, so the
   screen never has to guess a word, a pill or what happens next.

   It saves nothing of its own. There is no slice in her plan, no new field and no new plan format. Its one write,
   G.sheetSave, is made only of writes the engine already had (see WRITING below).

   WHAT IT GIVES
     guide.sheet.kinds   the five kinds of task, in the order a screen lists them, each with the tasks of her plan:
                         [{ id, label, tasks: [ids], count }]
                           wait     Ask and wait      she asks someone and waits for the answer
                           choose   Choose            every decision
                           confirm  Do and confirm    every step that is none of the others
                           own      Have or need      a list she checks against what she has
                           file     Keep on file      every record
     guide.sheet.tasks   { <task id>: sheet } for every item and record on her roadmap

   EVERY SHEET
     id, kind, kindLabel
     full       true once the kind's own content is here (every task, since engine 1.8.40). false: the facts below only
     chapter    { id, number, label, title }   "06", "Vendors", "Vendors & Backbar"
     meta       "About 30 min", or "A record to keep"
     title, ember   the task's name and the one line under it (why first while its wait has not started, else why)
     state      open, waiting, done or skipped: the roadmap's own word
     source     who completed it: 'you' (her tap, so she can take it back), 'menu', 'foundation', and so on
     before     [{ id, title, short, state, done }]  what usually comes before this task. `short` is a name that fits a
                chip ("Registration", "EIN"), from connect.sheet.short; '' when the task has none, so show the title
     opens      [{ id, title }]  what is free to start once this task is done: each waits on nothing else
     money      [{ id, label, cadence, amount, state, to }]  the Money lines this task feeds. `to` is the sentence
                "Goes to Money › To open as Professional skincare line."
     link       { href, label } or null: the official page her plan already has for this task
     said       { done, next, counts }  the true sentences. `done` names what opened ("Step complete. X is open now.")
                from the real order of steps; `next` is the next step in the same milestone

   AN ASK AND WAIT SHEET (kind 'wait', full)
     standEyebrow, stand   "Where does this stand?" and its three pills: [{ id: 'none' | 'wait' | 'done', label }]
     waits, startedOn      the task has a wait the guide names (her state, her supplier), and the day she started it
     plan       the card that shows what her plan already knows:
                { eyebrow, who: { name, tag, from, more } or null, chipsLabel, chips (the `before` list), tagsLabel,
                  tags, listLabel, list, text, link: { label, href, copy } or null }
                `who` is her supplier from My Menu or the adviser she chose; null until her plan knows one.
                `link.copy` is text for her clipboard (the questions, or the message we wrote); `link.href` opens a page
     suites     [{ id, label, picked, line }]  her spaces when the task is asked per suite, else []
     target     the suite to show first (the one she chose, else the first), or '' when there are none
     views      { <suite id or ''>: view }  everything that differs per suite:
       stand      'none', 'wait' or 'done': which pill is pressed
       complete   the step counts as done. Almost always the same as stand 'done'. The one difference: a purchase step
                  (Ask about the first order and returns) completes when the purchase reached its stage, never by a tap
                  alone, so her tap on the third pill is kept as her tick and `said.done` says what completes it
       ticked     her own tick is saved
       canUndo    false when the task was completed by her menu, her questionnaire or a purchase, not by her tap
       check      { eyebrow, date, overdue, choice, options: [{ id: 'soon' | 'week' | 'pick', label, date }] }
       followUps  [{ key, question, date }]  the follow-ups open for this suite
       waiting    { title, counts, fields: [her one note, when the task keeps one], keep }
       done       { fields: [...] }
       said       { none, wait, done, next }  the one line to show where she tapped
       after      { label, title, line, moved } or null: what Today shows once she closes the sheet
     A field is { id, type: 'pills' | 'note' | 'amount', label, value, keep, ... }. Pills carry `options`
     [{ id, label }]; a note carries `placeholder` and `small`; an amount carries `to`; `closed` means it stays folded
     until she wants it. `value` is what her plan holds now. `keep` says where it is kept: { with: 'answer', question }
     (the answers a task already keeps, one per suite), { with: 'money', cost, action } or { with: 'suite', question }
     (the suite's own record).
     An amount's `value` is HER number only (what she was quoted or paid; for a box that asks what she paid, only what
     she paid). When her plan holds another number for that line, it is `est`, with `hint` to show beside the box
     ("$479 est. in your plan", "$500 quoted", "$75 paid so far") and `evidence` (the Money line's own word). Never
     put `est` in the box. What she paid toward a cost is kept per task, so two tasks that pay into one line each show
     their own payment. `per` is 'once', 'month' or 'year': a yearly bill (insurance) is asked for and shown by the
     year, the way she is billed, and Money shows it per month. `shared` is true when a quote box feeds a line that
     other tasks feed too: Money keeps one number for that line, and `small` is the sentence that says so.

   A DO AND CONFIRM SHEET (kind 'confirm', full): one question, Not yet or Yes
     ask, answers  the question and its two pills: [{ id: 'no', label: 'Not yet' }, { id: 'yes', label: 'Yes' }]
     answer        'yes' or '': which pill is pressed
     plan          the same card as an Ask and wait sheet, or null when her plan has nothing to show on it
     fields        what the sheet asks once she says Yes, all of it hers to add or leave: pills, a note, one open line
                   (type 'text'), an amount, a day (type 'day': `options` [{ id: 'target' | 'pick', label, date }],
                   `value` a date, `choice`), or a small line of plain text (type 'small': `text`, nothing to save).
                   `keep` says where each is kept: { with: 'answer', question }, { with: 'money', cost, action },
                   { with: 'blank', blank } (the practice name) or { with: 'step' } (the step's own note)
     complete      the step counts as done
     ticked        her own tick is saved
     needs         on a purchase step, what completes it ("Add the order total to complete this step."), else ''.
                   Her Yes is kept as her tick and the step completes when that amount is in (the core's rule)
     canUndo       Not yet takes her tick back. false when her questionnaire, her menu or a purchase completed it
     auto          true on the one step that checks her records: it has no question. `plan.rows` lists her records
                   [{ id, title, state: 'todo' | 'waiting' | 'onfile' | 'expired' | 'skipped', label }], each row
                   opens that record's sheet, and the roadmap completes the step when every record is on file (and
                   not past its renewal) or set aside (connect.roadmap.recordsStep). It takes no change
     said, after   as on every sheet. `after.line` is the first thing she answered, never her private note
     A step with no entry in connect.sheet.confirm still gets all of this: "Is this done?", how to do it in the
     step's own words, the steps before it as chips, one note, and on a purchase step the amount that completes it.

   A KEEP ON FILE SHEET (kind 'file', full): a record and where it stands
     standEyebrow, stand   as on an Ask and wait sheet: To confirm, Asked · Waiting, On file
     waits, startedOn      the record has a wait the guide names (the insurer, her state board)
     plan          the card: { eyebrow, tagsLabel, tags (what is on her menu), text, link, askers, fields }.
                   `askers` [{ id, label, href, picked }] are the people she can ask (the insurers for her profession),
                   [] when the record names none, and [] once the record is on file or set aside (since 1.8.40: she
                   is no longer asking anyone). `fields` are pills the card itself asks ("Who covers the room?")
     target        who to show first: the one she is waiting on, else one she has a note for, else the first; '' when
                   the record names nobody
     views         { <asker id or ''>: view }  everything that differs per person she asks:
       stand       'none', 'wait' or 'done'. 'done' is the record's own status, so it is the same in every view
       asking      she tapped "Asked · Waiting" for this person and has no answer yet (with or without a day)
       check, followUps, waiting   as on an Ask and wait sheet. The waiting note's id is 'asked'
       renew       { eyebrow, date, expired, dueSoon, choice, options: [{ id: 'year' | 'pick', label, date }] }, or
                   null when the record does not renew. Show it once the record is on file
       done        { fields: [the amount, when the record has a Money line; the record's own note (max 120)] }
       link        { label: "Open CM&F Group's site", href } for the person in this view, or null
       said        { none, wait, done, next };  after: what Today shows
     record        { status: 'todo' | 'onfile' | 'na', renews, note, expired, dueSoon }: the same record Service
                   Safety shows
     skipped, canSkip, skipLabel   "Not part of my setup": the record is set aside and stops counting
     said          { done, aside, next, counts }
     A record with no entry in connect.sheet.file uses connect.sheet.fileDefault.

   A HAVE OR NEED SHEET (kind 'own', full): a list going down, one tap per row
     list          what the rows are: 'checks' (the room checks that fit her menu; nothing to tap), 'tour' (the same
                   checks for each space), 'have' (does she have it), 'order' (has she ordered it), 'receive' (has
                   it arrived). The last three read her opening list, the list her inventory and Money read
     pill          { off, on }: the two labels of the pill on every row ("Still need", "Have it ✓"). null on a
                   list of checks
     eyebrow, suites, target   on the tour: "Which space are you in?", her spaces [{ id, label, picked, line,
                   blank }] and the one to show first. `blank` is room for one more space: it is kept the moment
                   she ticks a check in it. Elsewhere suites is [] and target ''
     views         { <space id or ''>: view }
       count       the line over the list: "Room essentials · 3 of 9 yours";  on, of: the same two numbers
       rows        [{ id, name, group, sub, on, tap, locked, tray }]
                     group   'gear' or 'products' on her opening list (since 1.8.41, for the screen's picture); not on checks or the tour
                     sub     the one line under the name: where it is, "$139 est.", "Arriving this week"
                     on      which label the pill shows
                     tap     false when the pill cannot change here; `locked` then says why ("On order",
                             "Arrived December 3", "$210 paid", "From your answers")
                     tray    null, or { fields, said }: what the row asks once she has said yes
                               have     place (pills: At home, In suite, and Suite provides where the suite she chose
                                        can provide it) and spot (a note, max 60, on her device)
                               order    arrive (pills: This week, Next week, Not sure yet, Pick date; each option carries its
                                        `date`) and paid (an amount, folded)
                               receive  how (pills: As ordered, Damaged or short) and note (shown `when` how is
                                        'problem')
       empty       the line to show when there are no rows ("You own everything on the list. Nothing to order.")
       fields      what is asked under the list: on the tour, who else shares the space (a note, max 200)
       line        what Today shows under the title once the step is done: "3 yours, 6 still to buy"
     primary       { label, does }: the filled button. does 'done' completes the step with her tap ("That is
                   everything I own"). does 'close' only closes: the step is done already, or it completes itself
     needs         what completes a step her tap cannot: "This step is complete when your order has arrived."
     complete, ticked, canUndo, said, after   as on a Do and confirm sheet

   A CHOOSE SHEET (kind 'choose', full): the decision itself
     meta          "A decision"
     pickEyebrow   "Pick one"
     options       [{ id, label, line, price, suggested, why, chosen, other }]  the options the core shows HER (her role
                   and her menu decide), in its order. `line` is who it suits and the first thing to know; `price` is
                   the published price in full, when there is one. `suggested` marks the one the guide suggests, with
                   `why`; show `suggestedLabel` ("Suggested for you") on it. The last option, `other: true`, is a choice
                   of her own in the decision's own words ("I use something else", "I already have one")
     foot          the line under the options: "Example prices checked November 29, 2026.", or ''
     choice        { option, label, date, other, note, link: { href, label } or null }, or null until she chooses
     settled       her menu already names it ("On your menu: Circadia") or her answers say it is in place: the task is
                   done without a choice of hers. She can still choose, and then her own answer stands
     adds          [{ id, title, free }]  what her choice put on her plan. The ones she can start now come first
     fields        [] until she chooses. Then, in order: the one open line that names a choice of her own (id 'other'),
                   the amount (id 'amount', folded), her note (id 'note', folded). A note carries `max`.
                   `keep` is { with: 'choice', part: 'other' | 'detail' } or { with: 'money', cost, action: 'quote' }
     canUndo       she has a choice to take back
     said          { done: "Saved in your plan and in My Decision Log.", next, counts }. `next` names the first added
                   step she can start ("Next in Booking & Opening: Start a trial or book a demo.")
     after         { label, title, line, moved } or null: what Today shows once she closes the sheet

   WRITING
     G.sheetSave(plan, knowledge, guide, taskId, change, asOf) returns the new plan.
     For a Choose sheet:
       change = { pick, fields }
         pick     an option id: tapping an option is the save (G.choose). '' is Undo (G.reopenDecision)
         fields   { other: her name for her own choice, note: her note, amount: the number she was quoted }
                  Her words are kept by the decision itself, as they always were, and stay on her device. Saving them
                  keeps the day she chose. An amount goes to Money through G.confirmStepCost as a quote
     For an Ask and wait sheet:
       change = { target, stand, date, fields }
         target   the suite, when the task has suites (default: sheet.target)
         stand    'wait'  she did her part. With `date`, she checks back that day. Uses G.startWait when the guide
                          names a wait, and a follow-up (G.saveMilestoneAnswer with a date, or G.scheduleCallback)
                  'done'  the answer is in: G.setStep, and the follow-ups for that suite close
                  'none'  Undo: back to the start. A step she did not tick herself stays as it is
         date     the day to check back
         fields   { <field id>: value }. A pill takes its option id, a note her words, an amount a number.
                  The waiting note's id is 'asked'
     For a Do and confirm sheet:
       change = { answer, fields }
         answer   'yes' is the save (G.setStep). 'no' is Not yet, or Undo: her own tick comes off
         fields   { <field id>: value }. A pill takes its option id, a note or an open line her words, an amount a
                  number, a day a date ('' takes the day away). The practice name goes to G.setBlank, a step's own
                  note to G.noteStep, everything else to the task's answers or to Money
     For a Keep on file sheet:
       change = { target, stand, date, renew, skip, fields }
         target   who she is asking (default: sheet.target)
         stand    'wait'  she asked. It is kept with or without `date`, the day to check back
                  'done'  it is on file (G.setComply). Every follow-up on the record closes; her waiting note stays
                          as what she was told
                  'none'  Undo: back to "to confirm" for this person
         renew    the renewal date, once it is on file ('' takes it away)
         skip     true sets the record aside (G.setComply 'na'); false brings it back
         fields   { asked: her note while she waits, note: the record's own note, amount: a number, and the pills on
                  its card }
     For a Have or need sheet:
       change = { target, row, on, fields, done }
         target   the space, on the tour (default: sheet.target)
         row      the row she tapped. With `on` (true or false) its pill flips. With `fields`, something in its
                  tray: { place, spot }, { arrive, paid } or { how, note }. `arrive` takes an option id or a date
         fields   without `row`: what is under the list ({ share } on the tour)
         done     true is the filled button when primary.does is 'done' (G.setStep). false is Undo
       Her opening list is written by G.updateOpeningInventory, the write her inventory screen uses: marking a thing
       hers takes its estimate out of Money, an order puts it on Today the day it arrives, an arrival completes the
       step that receives it. That write builds her guide again, so this part remembers what each guide was built
       from: pass the guide G.build returned, not a copy of it. An order with no payment can be taken back
       (G.setBuy); a paid one stays. A space's checks and note go through G.setSpace. How an order arrived is one
       of the task's own answers.

     Every part of a change goes through one of the engine's own writes: G.startWait, G.setStep, G.setBlank,
     G.noteStep, G.setComply, G.saveMilestoneAnswer, G.clearMilestoneAnswer (she erased a note), G.scheduleCallback,
     G.clearCallback, G.confirmStepCost, G.answerSuiteQuestions, G.updateOpeningInventory, G.editOpeningItem, G.setBuy
     and G.setSpace. Each of them checks what it is given, so a change
     that makes no sense changes nothing. Her notes are her words: the core and the roadmap part keep them on her
     device.

   To extend: the kinds, every label and every task's words are in guide.json `connect.sheet`.
   A new Ask and wait task is one id in `kinds` and one entry in `wait`. A new decision is a Choose sheet with nothing
   added here: `connect.sheet.choose` only holds what a decision does not say itself (the line under its options, what
   to ask when she names her own choice, her note's label, and the amount for the thing it buys). A new step is a Do
   and confirm sheet with nothing added here; an entry in `confirm` gives it a question and fields of its own. A new
   record is a Keep on file sheet from `fileDefault`; an entry in `file` gives it its own words. A short name for a
   chip is one line in `short`. A new Have or need task is one id in `kinds` and one entry in `own`: which list it shows
   (`list`, and for her opening list `group`, `only`, `except`), the two labels of its pill, and the words around it. */
(function (root, install) {
  'use strict';
  // Under Node the engine installs this part (engine/parts/index.js). In a page or the server it installs itself.
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const KINDS = ['wait', 'choose', 'confirm', 'own', 'file'], LISTED = ['wait', 'own'];
  const COPY = ['meta', 'record', 'money', 'once', 'monthly', 'fromMenu', 'standEyebrow', 'checkEyebrow', 'soon', 'week', 'pick', 'waiting', 'pickDate', 'done',
    'doneOpens', 'saved', 'savedOpens', 'next', 'moves', 'counts', 'today', 'noteSmall', 'rent', 'labelWaiting', 'labelDone', 'checkBack', 'noDate',
    'decision', 'pickEyebrow', 'suggested', 'chosen', 'inLog', 'inPlace', 'hintEst', 'hintQuoted', 'hintPaid', 'sharedLine',
    'confirmAsk', 'no', 'yes', 'whatToDo', 'beforeLabel', 'confirmNote', 'noteSubject', 'quoteLabel', 'paidLabel', 'needsQuote', 'needsPaid', 'openingTarget', 'asPlanned', 'anotherDay',
    'recordsText', 'recordsDone', 'recTodo', 'recWaiting', 'recOnFile', 'recExpired', 'recAside',
    'renewEyebrow', 'renewYear', 'onFile', 'onFileRenews', 'onFileLine', 'aside', 'asideLine', 'asideMoved', 'labelAside', 'skipLabel', 'openSite', 'countsFile',
    'close', 'est', 'space', 'forHydro', 'forLinens', 'placeEyebrow', 'placeHome', 'placeSuite', 'placeProvided', 'spotLabel', 'spotPlaceholder', 'providedLine', 'haveSaid', 'haveSaidEst', 'providedSaid',
    'lockAnswers', 'onOrder', 'inOrder', 'arrivedOn', 'arriveEyebrow', 'arriveWeek', 'arriveNext', 'arriveUnsure', 'arrivingWeek', 'arrivingNext', 'arrivingOn', 'arrivingLate', 'arrivingAsk',
    'paidAdd', 'paidTo', 'paidLine', 'orderedSaid', 'orderedNoDay', 'howEyebrow', 'howOk', 'howProblem', 'problemLabel', 'problemPlaceholder', 'howSubject', 'arrivedSaid', 'problemSaid', 'problemWho'];
  const FIELD_ID = /^[a-z][a-z0-9-]{0,30}$/, OPTION_ID = /^[a-z0-9][a-z0-9-]{0,20}$/, COST_ID = /^(cost|need):[a-z0-9][a-z0-9-]{0,40}$/;
  const TYPES = ['pills', 'note', 'amount'], SUITE_QUESTIONS = ['rent', 'utilities', 'laundry', 'sink'], ACTIONS = ['paid', 'quote'];
  // What a Do and confirm sheet may ask after Yes: the three above, one open line, a day, and a small line of plain text.
  const CONFIRM_TYPES = ['pills', 'note', 'amount', 'text', 'day', 'small'];
  const BLANK_MAX = 60, RECORD_MAX = 120, WORDS_MAX = 300; // the core's own limits for a named blank, a record's note and her words
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const ASKED = 'asked'; // the id of the one note a waiting task keeps
  const OTHER = 'other'; // the core's id for a choice of her own, and the id of the field that names it
  const OTHER_MAX = 80, DETAIL_MAX = 120; // what a decision keeps of her words (the core's own limits)
  /* An amount box shows HER number only. A quote box takes what she was quoted or paid; a paid box only what she paid.
     Anything else her plan holds for that line (a listed price, an estimate, a quote in a paid box) is a hint beside it. */
  const HERS = { quote: ['quote', 'paid'], paid: ['paid'] };
  const usd = n => '$' + (Number.isInteger(n) ? n.toLocaleString('en-US') : Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  const sentence = s => { const x = String(s || '').trim(); return !x ? '' : /[.!?]$/.test(x) ? x : x + '.'; };
  const config = (k, t) => t.obj(t.obj(k.connect).sheet);
  const fill = (text, values) => String(text || '').replace(/\{(\w+)\}/g, (m, key) => (values[key] === undefined || values[key] === null ? '' : String(values[key])));
  const keyOf = (id, target, question) => id + (question ? '#' + question : '') + (target ? '@' + target : '');
  const has = (o, key) => Object.prototype.hasOwnProperty.call(o, key);
  // A day is kept in her answers as words ("March 9, 2027"), the way her log shows it. This reads it back.
  const fromLong = text => {
    const m = /^([A-Z][a-z]+) (\d{1,2}), (\d{4})$/.exec(String(text || '')), at = m ? MONTHS.indexOf(m[1]) : -1;
    return at < 0 ? '' : m[3] + '-' + String(at + 1).padStart(2, '0') + '-' + String(m[2]).padStart(2, '0');
  };
  const monthYear = date => MONTHS[Number(String(date).slice(5, 7)) - 1].slice(0, 3) + ' ' + String(date).slice(0, 4);
  const nextYear = date => (Number(date.slice(0, 4)) + 1) + (date.slice(4) === '-02-29' ? '-02-28' : date.slice(4));
  const filled = f => f.type !== 'small' && f.value !== '' && f.value !== null && f.value !== undefined;
  // A row of her opening list can have a long id. An answer about it is kept under a short key made from that id.
  const shortKey = id => Array.from(String(id)).reduce((h, ch) => Math.imul(h, 31) + ch.charCodeAt(0) | 0, 0).toString(36).replace('-', 'n');
  /* What each guide was built from. A change to her opening list builds her guide again (her answers decide what
     she already has), so G.sheetSave needs the same input the screen's guide came from. Held weakly: it goes when
     the guide does. */
  const BUILT = new WeakMap();

  function validate(k, check, t) {
    const errors = check.errors, cfg = config(k, t), kinds = t.arr(cfg.kinds);
    if (kinds.map(x => x && x.id).join() !== KINDS.join()) { errors.push('sheet: connect.sheet.kinds must be ' + KINDS.join(', ') + ', in that order'); return; }
    const stepIds = t.arr(k.steps).map(s => s.id), decisionIds = t.arr(k.decisions).map(d => d.id), seen = Object.create(null);
    kinds.forEach(x => {
      check.text(x.label, 'sheet kind ' + x.id + ' label', 30);
      // A decision is always Choose, a record is always Keep on file, and Do and confirm is every other step.
      if (LISTED.indexOf(x.id) < 0 && x.tasks !== undefined) errors.push('sheet: kind ' + x.id + ' takes no list of tasks');
      t.arr(x.tasks).forEach(id => {
        if (stepIds.indexOf(id) < 0) errors.push('sheet: ' + id + ' in kind ' + x.id + ' is not a step');
        if (seen[id]) errors.push('sheet: ' + id + ' is in two kinds');
        seen[id] = true;
      });
    });
    const days = t.obj(cfg.check);
    if (!Number.isInteger(days.soonDays) || !Number.isInteger(days.weekDays) || days.soonDays < 1 || days.soonDays >= days.weekDays || days.weekDays > 60) errors.push('sheet: check needs soonDays below weekDays');
    COPY.forEach(key => check.text(t.obj(cfg.copy)[key], 'sheet copy ' + key, 140));
    /* A bill that comes once a year is asked for by the year: her number is kept the way she is billed, and Money
       shows it per month. So the label of such a box says "year", and no other amount label does. */
    const yearly = Object.create(null);
    t.arr(k.costs).forEach(c => { if (c && c.cadence === 'annual') yearly[c.id] = true; });
    const checkPer = (label, cost, at) => {
      const says = /\byear\b/i.test(String(label));
      if (yearly[cost] && !says) errors.push(at + ': this bill comes once a year, so the label asks for the amount a year');
      if (!yearly[cost] && says) errors.push(at + ': the label says "year" and this is not a yearly bill');
    };

    const waits = t.obj(cfg.wait), waitIds = t.arr(kinds[0].tasks);
    waitIds.forEach(id => { if (!has(waits, id)) errors.push('sheet: ' + id + ' is Ask and wait and has no words in connect.sheet.wait'); });
    Object.keys(waits).forEach(id => {
      const w = t.obj(waits[id]), where = 'sheet ' + id, p = t.obj(w.plan), wt = t.obj(w.waiting), dn = t.obj(w.done), note = t.obj(wt.note);
      if (waitIds.indexOf(id) < 0) errors.push(where + ': has wait words and is not in the Ask and wait kind');
      if (t.arr(w.stand).length !== 3) errors.push(where + ': stand needs three labels');
      t.arr(w.stand).forEach((label, n) => check.text(label, where + ' stand ' + (n + 1), 30));
      check.text(p.eyebrow, where + ' plan eyebrow', 40);
      if (p.who !== undefined && p.who !== 'supplier' && decisionIds.indexOf(p.who) < 0) errors.push(where + ': who is "supplier" or a decision');
      ['whoTag', 'chipsLabel', 'tagsLabel', 'listLabel'].forEach(key => { if (p[key] !== undefined) check.text(p[key], where + ' plan ' + key, 40); });
      if (p.list !== undefined && p.list !== 'guide') { if (!t.arr(p.list).length) errors.push(where + ': list is "guide" or a list of lines'); t.arr(p.list).forEach(line => check.text(line, where + ' plan list', 80)); check.text(p.listLabel, where + ' plan listLabel', 40); }
      if (p.text !== undefined && p.text !== 'how') errors.push(where + ': text is "how"');
      if (p.tags !== undefined && p.tags !== 'service') errors.push(where + ': tags is "service"');
      if (p.link !== undefined && p.link !== 'item') { const l = t.obj(p.link); if (l.copy !== 'questions' && l.copy !== 'message') errors.push(where + ': link is "item" or copies the questions or the message'); check.text(l.label, where + ' plan link label', 40); }
      check.text(wt.title, where + ' waiting title', 60);
      if (/\{supplier\}/.test(String(wt.title))) check.text(wt.titlePlain, where + ' waiting titlePlain', 60);
      ['counts', 'said', 'line', 'eyebrow'].forEach(key => { if (wt[key] !== undefined) check.text(wt[key], where + ' waiting ' + key, 120); });
      if (wt.note !== undefined) {
        // Her note is kept with the task's answers, one per suite. A task that keeps no answers of its own has no note.
        if (!G.hasMilestoneQuestions(id)) errors.push(where + ': this task keeps no answers, so it has no waiting note');
        check.text(note.label, where + ' waiting note label', 60);
        if (note.placeholder !== undefined) check.text(note.placeholder, where + ' waiting note placeholder', 60);
        if (note.question !== undefined && !FIELD_ID.test(String(note.question))) errors.push(where + ': the waiting note names a question id');
      }
      ['said', 'empty', 'needs'].forEach(key => { if (dn[key] !== undefined) check.text(dn[key], where + ' done ' + key, 140); });
      // A purchase step is completed by the purchase, so its sheet names the amount that does it and says so.
      const stage = t.obj(t.obj(t.arr(k.steps).find(s => s.id === id)).assist);
      if (stage.stage && (!dn.needs || !t.arr(dn.fields).some(f => f && f.type === 'amount' && f.cost === 'need:' + stage.need))) errors.push(where + ': a purchase step needs done.needs and the amount that completes it');
      if (!Array.isArray(dn.fields)) errors.push(where + ': done needs a list of fields, even an empty one');
      const ids = Object.create(null);
      t.arr(dn.fields).forEach(f => {
        const at = where + ' field ' + (f && f.id);
        if (!f || !FIELD_ID.test(String(f.id)) || f.id === ASKED || ids[f.id]) { errors.push(at + ': needs an id of its own'); return; }
        ids[f.id] = true;
        if (TYPES.indexOf(f.type) < 0) errors.push(at + ': is pills, a note or an amount');
        if (f.suite !== undefined && SUITE_QUESTIONS.indexOf(f.suite) < 0) errors.push(at + ': suite names one of the rent questions');
        // A suite's own pills take their label and choices from the suite question, so the two can never disagree.
        if (!(f.type === 'pills' && f.suite)) check.text(f.label, at + ' label', 60);
        if (f.placeholder !== undefined) check.text(f.placeholder, at + ' placeholder', 60);
        if (f.subject !== undefined) check.text(f.subject, at + ' subject', 60);
        if (f.type === 'note' && (f.suite || !G.hasMilestoneQuestions(id))) errors.push(at + ': a note is kept with the task\'s answers, and this task keeps none');
        if (f.question !== undefined && !FIELD_ID.test(String(f.question))) errors.push(at + ': names a question id');
        if (f.type === 'pills' && !f.suite) {
          if (t.arr(f.options).length < 2) errors.push(at + ': pills need two choices or more');
          t.arr(f.options).forEach(o => { if (!Array.isArray(o) || !OPTION_ID.test(String(o[0])) || (o[2] !== undefined && o[2] !== 'confirm')) errors.push(at + ': a choice is [id, label] or [id, label, "confirm"]'); else check.text(o[1], at + ' choice', 40); });
        }
        if (f.type === 'amount') {
          if (!COST_ID.test(String(f.cost))) errors.push(at + ': an amount names the Money line it goes to');
          if (!f.suite && ACTIONS.indexOf(f.action) < 0) errors.push(at + ': an amount is paid or a quote');
          checkPer(f.label, f.cost, at);
        }
      });
    });
    /* Choose: a decision's sheet is made from the decision itself. This adds only what the decision does not say:
       the line under its options, what to ask when she names a choice of her own, her one note, and the amount. */
    const chooses = t.obj(cfg.choose);
    Object.keys(chooses).forEach(id => {
      const w = t.obj(chooses[id]), where = 'sheet ' + id, d = t.arr(k.decisions).find(x => x.id === id);
      if (!d) { errors.push(where + ': has choose words and is not a decision'); return; }
      Object.keys(w).forEach(key => { if (['foot', 'other', 'note', 'amount'].indexOf(key) < 0) errors.push(where + ': choose takes foot, other, note and amount'); });
      if (w.foot !== undefined) {
        check.text(w.foot, where + ' foot', 80);
        // A line that names the day we checked needs a day: one option or more carries the date its price was read.
        if (/\{date\}/.test(String(w.foot)) && !t.arr(d.options).some(o => t.isDate(o.priceCheckedOn))) errors.push(where + ': foot names a date and no option has one');
      }
      if (w.other !== undefined) {
        if (!d.otherLabel) errors.push(where + ': the decision has no choice of her own to name');
        check.text(t.obj(w.other).ask, where + ' other ask', 40);
        if (t.obj(w.other).placeholder !== undefined) check.text(t.obj(w.other).placeholder, where + ' other placeholder', 60);
      }
      if (w.note !== undefined) {
        check.text(t.obj(w.note).label, where + ' note label', 60);
        if (t.obj(w.note).placeholder !== undefined) check.text(t.obj(w.note).placeholder, where + ' note placeholder', 60);
      }
      if (w.amount !== undefined) {
        check.text(t.obj(w.amount).label, where + ' amount label', 60);
        // Deciding is not paying: the amount is the number she was quoted, on the line of the thing this decision buys.
        const cost = t.obj(w.amount).cost;
        if (!d.need || (cost !== 'need:' + d.need && cost !== 'need:' + d.need + ':monthly')) errors.push(where + ': the amount goes to the Money line of what this decision buys');
        checkPer(t.obj(w.amount).label, cost, where + ' amount');
      }
    });
    /* The card that shows what her plan knows, on a Do and confirm or Keep on file sheet. */
    const checkPlan = (p, where, record) => {
      Object.keys(p).forEach(key => { if (['eyebrow', 'who', 'whoTag', 'chipsLabel', 'tagsLabel', 'tags', 'text', 'link', 'rows', 'askers', 'fields'].indexOf(key) < 0) errors.push(where + ': the plan card does not take ' + key); });
      if (p.eyebrow !== undefined) check.text(p.eyebrow, where + ' plan eyebrow', 40);
      if (p.who !== undefined && p.who !== 'supplier' && decisionIds.indexOf(p.who) < 0) errors.push(where + ': who is "supplier" or a decision');
      ['whoTag', 'chipsLabel', 'tagsLabel'].forEach(key => { if (p[key] !== undefined) check.text(p[key], where + ' plan ' + key, 40); });
      if (p.tags !== undefined && (p.tags !== 'menu' || !p.tagsLabel)) errors.push(where + ': tags is "menu", with a tagsLabel');
      if (p.text !== undefined && p.text !== 'how' && p.text !== 'opening') errors.push(where + ': text is "how" or "opening"');
      if (p.link !== undefined && p.link !== 'item' && p.link !== 'board') errors.push(where + ': link is "item" or "board"');
      if (p.rows !== undefined && (p.rows !== 'records' || record)) errors.push(where + ': rows is "records", on a step');
      if (p.askers !== undefined && (p.askers !== true || !record || !record.insurance)) errors.push(where + ': askers is true, on an insurance record');
      if (p.fields !== undefined && !record) errors.push(where + ': only a record asks something on its plan card');
    };
    /* What a sheet asks: pills, a note, one open line, an amount, a day, or a small line of plain text. Every answer
       names where it is kept, and each of those is a place her plan already has. */
    const checkFields = (list, where, id, only) => {
      const ids = Object.create(null);
      t.arr(list).forEach(f => {
        const at = where + ' field ' + (f && f.id);
        if (!f || !FIELD_ID.test(String(f.id)) || f.id === ASKED || ids[f.id]) { errors.push(at + ': needs an id of its own'); return; }
        ids[f.id] = true;
        if ((only || CONFIRM_TYPES).indexOf(f.type) < 0) { errors.push(at + ': is not something this sheet can ask'); return; }
        if (f.type === 'small') { check.text(f.text, at + ' text', 100); return; }
        check.text(f.label, at + ' label', 60);
        if (f.placeholder !== undefined) check.text(f.placeholder, at + ' placeholder', 60);
        if (f.subject !== undefined) check.text(f.subject, at + ' subject', 60);
        if (f.question !== undefined && !FIELD_ID.test(String(f.question))) errors.push(at + ': names a question id');
        if (f.type === 'amount') {
          if (!COST_ID.test(String(f.cost))) errors.push(at + ': an amount names the Money line it goes to');
          if (ACTIONS.indexOf(f.action) < 0) errors.push(at + ': an amount is paid or a quote');
          checkPer(f.label, f.cost, at);
          return;
        }
        // One open line can be the practice name or the step's own note. Everything else is kept with the task's answers.
        if (f.blank !== undefined && (f.type !== 'text' || !t.arr(k.blanks).some(b => b.id === f.blank && b.type === 'text'))) errors.push(at + ': blank names a line of text her plan keeps');
        if (f.step !== undefined && (f.step !== true || f.type !== 'text' || stepIds.indexOf(id) < 0 || f.blank !== undefined)) errors.push(at + ': step is true, on one open line of a step');
        if (f.blank === undefined && f.step === undefined && !G.hasMilestoneQuestions(id)) errors.push(at + ': this task keeps no answers of its own');
        if (f.type === 'pills') {
          if (t.arr(f.options).length < 2) errors.push(at + ': pills need two choices or more');
          t.arr(f.options).forEach(o => { if (!Array.isArray(o) || !OPTION_ID.test(String(o[0])) || (o[2] !== undefined && o[2] !== 'confirm')) errors.push(at + ': a choice is [id, label] or [id, label, "confirm"]'); else check.text(o[1], at + ' choice', 40); });
        }
      });
    };

    /* Do and confirm: every step that is in no other kind. A step needs no words here to get a full sheet. */
    const confirms = t.obj(cfg.confirm), recordsStep = t.obj(t.obj(k.connect).roadmap).recordsStep;
    Object.keys(confirms).forEach(id => {
      const w = t.obj(confirms[id]), where = 'sheet ' + id, def = t.arr(k.steps).find(s => s.id === id);
      if (!def || seen[id]) { errors.push(where + ': has confirm words and is not a Do and confirm step'); return; }
      Object.keys(w).forEach(key => { if (['ask', 'plan', 'fields', 'said', 'needs', 'auto'].indexOf(key) < 0) errors.push(where + ': confirm takes ask, plan, fields, said, needs and auto'); });
      checkPlan(t.obj(w.plan), where, null);
      if (w.auto !== undefined) {
        // The one step with nothing of its own to do: the roadmap completes it from her records.
        if (w.auto !== true || id !== recordsStep || t.obj(w.plan).rows !== 'records' || w.fields !== undefined || w.ask !== undefined) errors.push(where + ': only the step that checks her records completes itself, and it shows them');
        return;
      }
      if (t.obj(w.plan).rows !== undefined) errors.push(where + ': only the step that checks her records lists them');
      check.text(w.ask, where + ' ask', 60);
      if (w.said !== undefined) check.text(w.said, where + ' said', 140);
      if (w.fields !== undefined && !Array.isArray(w.fields)) errors.push(where + ': fields is a list');
      checkFields(w.fields, where, id);
      // A purchase step is completed by the purchase, so its sheet names the amount that does it and says so.
      const stage = t.obj(def.assist), action = stage.stage === 'order' ? 'paid' : stage.stage === 'quote' ? 'quote' : '';
      if (stage.stage && !action) errors.push(where + ': a step that receives or checks a purchase belongs in Have or need');
      if (action && Array.isArray(w.fields) && (!w.needs || !w.fields.some(f => f && f.type === 'amount' && f.cost === 'need:' + stage.need && f.action === action))) errors.push(where + ': a purchase step needs `needs` and the amount that completes it');
      if (w.needs !== undefined) { check.text(w.needs, where + ' needs', 140); if (!action) errors.push(where + ': only a purchase step has `needs`'); }
    });
    // A step that receives or checks a purchase completes in its own way, so it is never left to Do and confirm.
    t.arr(k.steps).forEach(s => { const stage = t.obj(s.assist).stage; if (!seen[s.id] && (stage === 'receive' || stage === 'own')) errors.push('sheet: ' + s.id + ' receives or checks a purchase and belongs in Have or need'); });

    /* Keep on file: every record. `fileDefault` is the sheet a record gets with no words of its own. */
    const checkFile = (w, where, record) => {
      Object.keys(w).forEach(key => { if (['stand', 'plan', 'waiting', 'done', 'skip'].indexOf(key) < 0) errors.push(where + ': file takes stand, plan, waiting, done and skip'); });
      if (w.stand !== undefined) { if (t.arr(w.stand).length !== 3) errors.push(where + ': stand needs three labels'); t.arr(w.stand).forEach((label, n) => check.text(label, where + ' stand ' + (n + 1), 30)); }
      if (w.plan !== undefined) { checkPlan(t.obj(w.plan), where, record || { insurance: true }); if (record) checkFields(t.obj(w.plan).fields, where, record.id, ['pills']); else if (t.obj(w.plan).fields !== undefined || t.obj(w.plan).askers !== undefined) errors.push(where + ': the default card asks nothing'); }
      const wt = t.obj(w.waiting), dn = t.obj(w.done);
      if (wt.title !== undefined) check.text(wt.title, where + ' waiting title', 60);
      [[wt.note, 'waiting note'], [dn.note, 'done note']].forEach(pair => { if (pair[0] !== undefined) { check.text(t.obj(pair[0]).label, where + ' ' + pair[1] + ' label', 60); if (t.obj(pair[0]).placeholder !== undefined) check.text(t.obj(pair[0]).placeholder, where + ' ' + pair[1] + ' placeholder', 60); } });
      if (dn.amount !== undefined) {
        const a = t.obj(dn.amount);
        check.text(a.label, where + ' amount label', 60);
        if (!/^cost:[a-z0-9][a-z0-9-]{0,40}$/.test(String(a.cost)) || ACTIONS.indexOf(a.action) < 0) errors.push(where + ': the amount names a cost line, paid or a quote');
        if (!record) errors.push(where + ': the default sheet has no amount');
        checkPer(a.label, a.cost, where + ' amount');
      }
      if (w.skip !== undefined && typeof w.skip !== 'boolean') errors.push(where + ': skip is true or false');
    };
    const fileDefault = t.obj(cfg.fileDefault);
    checkFile(fileDefault, 'sheet fileDefault', null);
    if (t.arr(fileDefault.stand).length !== 3 || !t.obj(fileDefault.done).note || !t.obj(fileDefault.waiting).note) errors.push('sheet: fileDefault needs stand, a waiting note and a done note');
    Object.keys(t.obj(cfg.file)).forEach(id => {
      const record = t.arr(k.compliance).find(x => x.id === id);
      if (!record) { errors.push('sheet ' + id + ': has file words and is not a record'); return; }
      checkFile(t.obj(cfg.file[id]), 'sheet ' + id, record);
    });

    /* Have or need: each task says which list it shows and the words around it. */
    const OWN_LISTS = ['checks', 'tour', 'have', 'order', 'receive'], ownIds = t.arr(t.obj(kinds.find(x => x.id === 'own')).tasks), ownWords = t.obj(cfg.own);
    Object.keys(ownWords).forEach(id => {
      const o = t.obj(ownWords[id]), at = 'sheet ' + id, step = t.obj(t.arr(k.steps).find(s => s.id === id));
      if (ownIds.indexOf(id) < 0) { errors.push(at + ': has Have or need words and is not listed under that kind'); return; }
      if (OWN_LISTS.indexOf(o.list) < 0) { errors.push(at + ': list must be one of ' + OWN_LISTS.join(', ')); return; }
      check.text(o.count, at + ' count', 80); check.text(o.after, at + ' after', 80);
      if (o.list !== 'checks' && (t.arr(o.pill).length !== 2 || o.pill.some(x => typeof x !== 'string' || !x || x.length > 24))) errors.push(at + ': pill takes two short labels, off then on');
      if (o.list === 'checks' && o.pill !== undefined) errors.push(at + ': a list of checks has nothing to tap, so it takes no pill');
      if (['have', 'order', 'receive'].indexOf(o.list) >= 0) {
        if (['gear', 'products'].indexOf(o.group) < 0) errors.push(at + ': group must be gear or products');
        check.text(o.empty, at + ' empty', 120);
        t.arr(o.only).concat(t.arr(o.except)).forEach(n => { if (!t.arr(k.needs).some(x => x.id === n)) errors.push(at + ': ' + n + ' is not a need'); });
      } else if (o.group !== undefined || o.only !== undefined || o.except !== undefined) errors.push(at + ': only a list from her opening list takes group, only or except');
      // Receiving is completed by the purchase, never by a tick: the step has to be one the core treats that way.
      const receives = t.obj(step.assist).stage === 'receive';
      if ((o.list === 'receive') !== receives) errors.push(at + ': a receive list is for a step whose purchase stage is receive, and only for those');
      if (o.list === 'receive') { check.text(o.needs, at + ' needs', 120); if (o.primary !== undefined) errors.push(at + ': a receive list completes itself, so it takes no primary'); }
      if (o.note !== undefined) { if (o.list !== 'tour') errors.push(at + ': only the tour takes a note under its list'); else check.text(t.obj(o.note).label, at + ' note label', 80); }
      ['primary', 'next', 'eyebrow'].forEach(key => { if (o[key] !== undefined) check.text(o[key], at + ' ' + key, 120); });
    });
    ownIds.forEach(id => { if (!has(ownWords, id)) errors.push('sheet ' + id + ': a Have or need task needs its words in connect.sheet.own'); });

    // A short name for a task, shown on the chips that say what comes before another task.
    const everyId = stepIds.concat(decisionIds, t.arr(k.compliance).map(x => x.id));
    Object.keys(t.obj(cfg.short)).forEach(id => { if (everyId.indexOf(id) < 0) errors.push('sheet: short names ' + id + ', which is not a task'); else check.text(cfg.short[id], 'sheet short ' + id, 24); });

    const text = JSON.stringify(cfg);
    if (/—/.test(text)) errors.push('sheet: no em dashes in customer copy');
    if (/\b(must|required)\b/i.test(text)) errors.push('sheet: no "must" or "required" in customer copy');
  }

  function read(c, guide, t) {
    BUILT.set(guide, c.input);
    const cfg = config(c.k, t), copy = t.obj(cfg.copy), kinds = t.arr(cfg.kinds), days = t.obj(cfg.check), waits = t.obj(cfg.wait);
    const road = t.obj(guide.roadmap), all = t.arr(road.items).concat(t.arr(road.records)), byId = Object.create(null);
    all.forEach(i => { byId[i.id] = i; });
    const listed = Object.create(null), label = Object.create(null);
    kinds.forEach(k => { label[k.id] = k.label; t.arr(k.tasks).forEach(id => { listed[id] = k.id; }); });
    const tiles = t.arr(t.obj(t.obj(c.k.connect).roadmap).tiles), defs = Object.create(null), steps = Object.create(null);
    t.arr(c.k.steps).concat(t.arr(c.k.compliance)).forEach(d => { defs[d.id] = d; });
    t.arr(guide.areas).forEach(a => t.arr(a.steps).forEach(s => { steps[s.id] = s; }));
    const decisions = t.arr(guide.areas).reduce((list, a) => list.concat(t.arr(a.decisions)), []);
    const live = i => i.state === 'open' || i.state === 'waiting';
    const afterIds = id => t.arr(t.obj(defs[id]).after);
    const day = date => t.longDate(date).replace(/, \d{4}$/, '');
    const kindOf = i => (i.kind === 'paperwork' ? 'file' : i.kind === 'decision' ? 'choose' : listed[i.id] || 'confirm');
    const order = (a, b) => (a.rank || 9999) - (b.rank || 9999);
    const shorts = t.obj(cfg.short), expenses = t.obj(t.obj(guide.money).expenses);
    // How many of her tasks feed one Money line: two insurance records share one line, so its number is their total.
    const feeds = Object.create(null);
    all.forEach(i => t.arr(i.costRefs).forEach(r => { feeds[r.id] = (feeds[r.id] || 0) + 1; }));

    /* What is free to start once this task is done: everything that usually comes after it and waits on nothing else.
       It reads the same before and after she finishes the task, so the sentence she is shown is the one that came true. */
    const opens = i => all.filter(j => j.id !== i.id && live(j) && afterIds(j.id).indexOf(i.id) >= 0 && !afterIds(j.id).some(p => p !== i.id && byId[p] && live(byId[p])))
      .sort(order).map(j => ({ id: j.id, title: j.title, tile: j.tile || '' }));

    /* The facts every sheet has, whatever its kind. */
    const shared = i => {
      const kind = kindOf(i), tile = tiles.find(x => x.id === i.tile), ch = t.obj(tile && tile.chapter);
      const chapter = { id: tile ? tile.id : '', number: ch.number || '', label: ch.label || (tile ? tile.label : i.tileLabel || ''), title: tile ? tile.label : i.tileLabel || '' };
      const o = opens(i), inTile = o.find(x => x.tile && x.tile === i.tile), notStarted = !!(i.wait && i.wait.state === 'not-started');
      return {
        id: i.id, kind: kind, kindLabel: label[kind] || '', full: false,
        chapter: chapter, meta: kind === 'file' ? copy.record : kind === 'choose' ? copy.decision : i.minutes ? fill(copy.meta, { minutes: i.minutes }) : '',
        title: i.title, ember: (notStarted && i.whyFirst) || i.why || '',
        state: i.state, source: i.completionSource || '',
        before: afterIds(i.id).map(id => byId[id]).filter(Boolean).map(p => ({ id: p.id, title: p.title, short: shorts[p.id] || '', state: p.state, done: !!p.done })),
        opens: o.map(x => ({ id: x.id, title: x.title })),
        money: t.arr(i.costRefs).map(r => ({ id: r.id, label: r.label, cadence: r.cadence, amount: typeof r.amount === 'number' ? r.amount : null, state: r.state, evidence: r.evidence || '',
          to: fill(copy.money, { tab: r.cadence === 'once' ? copy.once : copy.monthly, label: r.label }) })),
        link: i.link ? { href: i.link, label: i.linkLabel || '' } : null,
        said: { done: o.length ? fill(copy.doneOpens, { title: o[0].title }) : copy.done,
          next: inTile ? fill(copy.next, { milestone: chapter.title, title: inTile.title }) : i.required && chapter.id ? fill(copy.moves, { milestone: chapter.title }) : '',
          counts: copy.counts }
      };
    };

    /* What an amount box holds. `value` is her own number and nothing else. When her plan holds another number for the
       line (a listed price, an estimate, or a quote where the box asks what she paid) it is `est`, with the words to
       show beside the box in `hint`, so an estimate is never shown as something she typed. */
    const amountOf = (line, action, taskId) => {
      /* A bill that comes once a year is asked for by the year, the way she is billed. Money shows it per month. */
      const exp = t.obj(expenses[line.id]), yearly = exp.per === 'year' && typeof exp.billed === 'number', amount = yearly ? exp.billed : line.amount;
      const known = typeof amount === 'number';
      /* What she paid toward a cost is kept per step (the payment is named after the step), so two steps that pay
         into one line each show their own payment. The line's total, when it is more than hers, is the hint. */
      const perStep = action === 'paid' && /^cost:/.test(line.id), own = perStep ? t.arr(t.obj(expenses[line.id]).payments).find(p => p.id === taskId) || null : null;
      const mine = perStep ? !!own : known && HERS[action].indexOf(line.evidence) >= 0, value = perStep ? (own ? own.amount : null) : mine ? amount : null;
      const other = known && !mine && line.evidence !== 'owned' && line.evidence !== 'skipped';
      // A quote on a cost line is one number for the whole line. When several of her tasks feed it, the box says so.
      const total = action === 'quote' && /^cost:/.test(line.id) && feeds[line.id] > 1;
      return { value: value, est: other ? amount : null, evidence: line.evidence || '', per: exp.per === 'year' ? 'year' : line.cadence === 'once' ? 'once' : 'month',
        hint: other ? fill(line.evidence === 'quote' ? copy.hintQuoted : line.evidence === 'paid' ? copy.hintPaid : copy.hintEst, { amount: usd(amount) }) : '',
        shared: total, small: total ? copy.sharedLine : '' };
    };

    /* What her plan already knows, for the card at the top of an Ask and wait sheet. */
    const menu = guide.vision ? t.obj(G.lockedTaskContext(guide)) : {}, suppliers = t.arr(menu.suppliers), picks = t.arr(menu.picks);
    const offerings = t.arr(t.obj(guide.vision).offerings).filter(o => o.kind === 'treatment' && o.status === 'ready');
    const serviceFor = name => { const o = offerings.find(x => t.arr(x.uses).some(p => p && p.brandName === name)); return o ? o.label || '' : ''; };
    const whoOf = p => {
      if (p.who === 'supplier') return suppliers.length ? { name: suppliers[0], tag: serviceFor(suppliers[0]), from: copy.fromMenu, more: suppliers.slice(1) } : null;
      const chosen = t.obj(t.obj(decisions.find(d => d.id === p.who)).chosen);
      return p.who && chosen.label ? { name: chosen.label, tag: p.whoTag || '', from: '', more: [] } : null;
    };
    const roomSuites = t.arr(t.obj(guide.room).suites);
    const suitesOf = i => t.arr(i.targets).map(x => {
      const rent = t.arr(t.obj(roomSuites.find(r => r.id === x.id)).costs).find(line => line.id === 'rent' && line.known);
      return { id: x.id, label: x.label, picked: !!x.picked, line: rent ? fill(copy.rent, { amount: rent.text }) : '' };
    });

    const waitSheet = (i, base) => {
      const w = t.obj(waits[i.id]), p = t.obj(w.plan), wt = t.obj(w.waiting), dn = t.obj(w.done), stand = t.arr(w.stand), note = t.obj(wt.note);
      const tg = t.obj(G.milestoneTaskGuide(guide, i.id)), ids = t.arr(tg.questionIds), hasQ = G.hasMilestoneQuestions(i.id);
      // "prompt-1" and "prompt-2" are the two questions the task already keeps; their real ids can carry her service.
      const real = q => (q === 'prompt-1' ? ids[0] || q : q === 'prompt-2' ? ids[1] || q : q);
      const waitQ = hasQ ? real(note.question || ASKED) : '', step = t.obj(steps[i.id]), kwait = !!t.obj(defs[i.id]).wait;
      /* A purchase step is done when the purchase really reached that stage, never by a tap alone (the core's rule).
         So on such a task her tap on the third pill is kept as her tick, and the sheet says what completes the step. */
      const stage = t.obj(t.obj(defs[i.id]).assist), staged = !!stage.stage, ticked = t.obj(t.obj(t.obj(c.progress).steps)[i.id]).done === true;
      const suites = p.suites ? suitesOf(i) : [], target = (suites.find(s => s.picked) || suites[0] || { id: '' }).id;
      const title = /\{supplier\}/.test(String(wt.title)) ? (suppliers.length ? fill(wt.title, { supplier: suppliers[0] }) : wt.titlePlain || '') : wt.title || i.title;
      const list = p.list === 'guide' ? { label: tg.heading || '', items: t.arr(tg.questions).slice() } : Array.isArray(p.list) ? { label: p.listLabel || '', items: p.list.slice() } : null;
      const copies = t.obj(p.link).copy, message = t.obj(step.assist).message || '';
      const link = p.link === 'item' ? (base.link ? { label: base.link.label, href: base.link.href, copy: '' } : null)
        : copies === 'questions' ? (t.arr(tg.questions).length ? { label: p.link.label, href: '', copy: t.arr(tg.questions).join('\n') } : null)
        : copies === 'message' ? (message ? { label: p.link.label, href: '', copy: message } : null) : null;
      const answers = t.obj(road.questionAnswers);

      const view = at => {
        // A sheet that is not asked per suite waits on every party she asked (Build 178: a supplier she marked Pending
        // on My Suite is a follow-up for that supplier, and the step reads Applied · Waiting).
        const mine = t.arr(i.followUps).filter(f => (f.target || '') === at || (!suites.length && !at)), first = mine.find(f => f.key === keyOf(i.id, at, waitQ)) || mine[0] || null;
        const started = !!(kwait && i.wait && i.wait.startedOn);
        // A reply she logged (Log reply on Today) closes that follow-up but never completes the task: she asked and heard
        // back, so the sheet stays on Asked and shows what they said until she taps the last pill (Build 158).
        const heard = hasQ && !first ? t.obj(answers[keyOf(i.id, at, waitQ)]) : {}, reply = heard.state === 'answered' && heard.answer ? heard : null;
        const value = i.done || (staged && ticked) ? 'done' : first || started || reply ? 'wait' : 'none';
        const soon = t.addDays(c.asOf, days.soonDays), week = t.addDays(c.asOf, days.weekDays), date = first ? first.date : '';
        const saved = q => t.obj(answers[keyOf(i.id, at, q)]);
        const suite = suites.find(s => s.id === at), name = suite ? suite.label : '';
        const asked = hasQ && note.label ? { id: ASKED, type: 'note', label: reply && copy.replyLabel ? copy.replyLabel : note.label, placeholder: note.placeholder || '', small: copy.noteSmall, closed: !reply,
          value: saved(waitQ).answer || '', keep: { with: 'answer', question: waitQ } } : null;
        const suiteQuestion = id => t.arr(t.obj(t.arr(tg.suites).find(s => s.id === at)).questions).find(q => q.id === id) || null;
        const fields = t.arr(dn.fields).map(f => {
          if (f.type === 'amount' && orderToQuote(f.cost) !== undefined) {
            /* Engine 1.8.55: the total a supplier quotes for her first order is that brand order's quote (as on
               "Place your first order"), never a second line for her whole skincare beside her brand orders. */
            const o = orderToQuote(f.cost), value = o.quote !== null ? o.quote : o.paidInFull;
            return { id: f.id, type: 'amount', label: f.label, to: fill(copy.money, { tab: copy.once, label: o.label }), closed: !(staged && f.cost === 'need:' + stage.need), value: value, mine: value !== null, shared: false, small: '', order: { id: o.id, name: o.name }, keep: { with: 'order', order: o.id, settled: o.paidInFull !== null } };
          }
          if (f.type === 'amount') {
            // The total that completes a purchase step always has a home: the purchase itself (Build 158, as fieldOf).
            const line = base.money.find(m => m.id === f.cost) || (staged && f.cost === 'need:' + stage.need ? orderLine(f.cost) : null);
            if (!line) return null;       // her plan has no such Money line, so there is nowhere true for an amount to go
            if (f.suite) { const q = suiteQuestion(f.suite); return q ? { id: f.id, type: 'amount', label: f.label, to: line.to, closed: true, value: typeof q.deposit === 'number' ? q.deposit : null, keep: { with: 'suite', question: f.suite } } : null; }
            // The amount that completes a purchase step is shown open: it is the one thing left to do.
            return Object.assign({ id: f.id, type: 'amount', label: f.label, to: line.to, closed: !(staged && f.cost === 'need:' + stage.need) }, amountOf(line, f.action, i.id), { keep: { with: 'money', cost: f.cost, action: f.action } });
          }
          if (f.suite) {
            const q = suiteQuestion(f.suite);
            if (!q) return null;          // a question her menu does not raise (a sink, without a machine that needs one)
            const options = t.arr(q.choices).filter(o => o[0] !== 'confirm').map(o => ({ id: o[0], label: o[1], state: 'answered' }));
            return { id: f.id, type: 'pills', label: q.label, options: options, value: options.some(o => o.id === q.choice) ? q.choice : '', keep: { with: 'suite', question: f.suite } };
          }
          const q = real(f.question || f.id), a = saved(q);
          if (f.type === 'pills') {
            const options = t.arr(f.options).map(o => ({ id: o[0], label: o[1], state: o[2] === 'confirm' ? 'confirm' : 'answered' })), hit = options.find(o => o.label === a.answer);
            return { id: f.id, type: 'pills', label: f.label, options: options, value: hit ? hit.id : '', keep: { with: 'answer', question: q } };
          }
          return { id: f.id, type: 'note', label: f.label, subject: f.subject || f.label, placeholder: f.placeholder || '', small: copy.noteSmall, closed: true, value: a.answer || '', keep: { with: 'answer', question: q } };
        }).filter(Boolean);

        // The one line shown where she tapped. A sentence that names a suite or a day is used only when there is one.
        const any = fields.some(f => f.value !== '' && f.value !== null);
        const latest = fields.map(f => (f.keep.with === 'answer' ? saved(f.keep.question).on || '' : '')).sort().pop() || '';
        const fits = s => !!s && (!/\{suite\}/.test(s) || !!name) && (!/\{date\}/.test(s) || !!latest);
        const said = s => fill(s, { suite: name, date: latest ? day(latest) : '' });
        const plain = name ? (base.opens.length ? fill(copy.savedOpens, { suite: name, title: base.opens[0].title }) : fill(copy.saved, { suite: name })) : base.said.done;
        return {
          target: at, stand: value, complete: !!i.done, ticked: ticked, canUndo: value !== 'done' || (staged ? !i.done : base.source === 'you'),
          check: { eyebrow: wt.eyebrow || copy.checkEyebrow, date: date, overdue: !!(first && first.overdue), choice: !date ? '' : date === soon ? 'soon' : date === week ? 'week' : 'pick',
            options: [{ id: 'soon', label: fill(copy.soon, { days: days.soonDays }), date: soon }, { id: 'week', label: copy.week, date: week }, { id: 'pick', label: copy.pick, date: '' }] },
          followUps: mine.map(f => ({ key: f.key, question: f.question || '', date: f.date })),
          waiting: { title: title, counts: wt.counts || copy.counts, fields: asked ? [asked] : [], keep: waitQ ? { with: 'answer', question: waitQ } : { with: 'follow-up' } },
          done: { fields: fields },
          said: { none: '', wait: date ? fill(wt.said || copy.waiting, { date: day(date) }) : reply && copy.replied ? fill(copy.replied, { date: day(reply.on), last: stand[2] || '' }) : copy.pickDate,
            done: !i.done && dn.needs ? dn.needs : any && fits(dn.said) ? said(dn.said) : !any && fits(dn.empty) ? said(dn.empty) : plain, next: base.said.next },
          after: value === 'wait' ? { label: copy.labelWaiting, title: title, line: date ? fill(wt.line || copy.checkBack, { date: day(date) }) : copy.noDate, moved: copy.today + ' ' + (wt.counts || copy.counts) }
            : i.done ? { label: copy.labelDone, title: i.title, line: stand[2] || '', moved: base.said.next } : null
        };
      };

      const views = {};
      (suites.length ? suites.map(s => s.id) : ['']).forEach(at => { views[at] = view(at); });
      return Object.assign(base, {
        full: true, waits: kwait, startedOn: (kwait && i.wait && i.wait.startedOn) || '',
        standEyebrow: copy.standEyebrow, stand: ['none', 'wait', 'done'].map((id, n) => ({ id: id, label: stand[n] || '' })),
        plan: { eyebrow: p.eyebrow || '', who: whoOf(p), chipsLabel: p.chipsLabel || '', chips: p.chipsLabel ? base.before : [],
          tagsLabel: p.tagsLabel || '', tags: p.tags === 'service' && picks.length ? [picks[0].name] : [],
          listLabel: list ? list.label : '', list: list ? list.items : [], text: p.text === 'how' ? i.how || '' : '', link: link },
        suites: suites, target: target, views: views
      });
    };

    /* A Choose sheet is the decision itself: its options as the core shows them to her, the one the guide suggests,
       what she chose, and what her choice put on her plan. Tapping an option is the save. */
    const chooses = t.obj(cfg.choose), kdecisions = Object.create(null);
    t.arr(c.k.decisions).forEach(d => { kdecisions[d.id] = d; });
    const chooseSheet = (i, base) => {
      const d = decisions.find(x => x.id === i.id);
      if (!d) return base;
      const w = t.obj(chooses[i.id]), kd = t.obj(kdecisions[i.id]), chosen = d.chosen || null, ask = t.obj(w.other), note = t.obj(w.note), amount = t.obj(w.amount);
      // Her own words for this decision: the name of a choice of her own, and her note. The core keeps both on her device.
      const words = chosen ? t.obj(t.obj(t.obj(c.progress).decisions)[i.id]) : {};
      const options = t.arr(d.options).map(o => ({ id: o.id, label: o.label,
        // One line: who it suits, then the first thing to know. A published price has its own line, in full.
        line: [sentence(o.bestIf), o.price ? '' : sentence(t.arr(o.points)[0])].filter(Boolean).join(' '), price: o.price || '',
        suggested: !!o.pick, why: o.pick ? d.pickWhy || '' : '', chosen: !!chosen && chosen.option === o.id, other: false }));
      if (d.otherLabel) options.push({ id: OTHER, label: d.otherLabel, line: '', price: '', suggested: false, why: '', chosen: !!chosen && chosen.option === OTHER, other: true });
      // The day we read the prices: the oldest of the options' dates, so the line never claims more than is true.
      const checked = t.arr(d.options).map(o => o.priceCheckedOn).filter(t.isDate).sort()[0] || '';
      const foot = !w.foot ? '' : /\{date\}/.test(w.foot) ? (checked ? fill(w.foot, { date: t.longDate(checked) }) : '') : w.foot;
      /* What her choice put on her plan: the steps of that option that are still ahead of her. The ones she can start
         now come first, then the plan's own order, so the step named as next is one she can really begin. */
      const picked = !chosen ? null : chosen.option === OTHER ? { steps: kd.otherSteps } : t.arr(kd.options).find(o => o.id === chosen.option);
      const free = x => !afterIds(x.id).some(p => byId[p] && live(byId[p]));
      const adds = t.arr(t.obj(picked).steps).map(id => byId[id]).filter(x => x && live(x)).map(x => ({ id: x.id, title: x.title, milestone: x.tileLabel || '', free: free(x), rank: x.rank }))
        .sort((a, b) => (b.free ? 1 : 0) - (a.free ? 1 : 0) || order(a, b));
      const next = adds.length && adds[0].free ? fill(copy.next, { milestone: adds[0].milestone, title: adds[0].title }) : base.said.next;
      const chosenOption = chosen ? t.arr(d.options).find(o => o.id === chosen.option) : null;

      const fields = [];
      if (chosen) {
        if (chosen.option === OTHER && ask.ask) fields.push({ id: OTHER, type: 'note', label: ask.ask, placeholder: ask.placeholder || '', small: copy.noteSmall, closed: false, max: OTHER_MAX,
          value: words.other || '', keep: { with: 'choice', part: 'other' } });
        // Something she already owns is off her purchases, so there is no price to add.
        const line = amount.label && !(chosenOption && chosenOption.owns) ? base.money.find(m => m.id === amount.cost) : null;
        if (line && line.evidence !== 'owned' && line.evidence !== 'skipped') fields.push(Object.assign({ id: 'amount', type: 'amount', label: amount.label, to: line.to, closed: true }, amountOf(line, 'quote', i.id), { keep: { with: 'money', cost: amount.cost, action: 'quote' } }));
        if (note.label) fields.push({ id: 'note', type: 'note', label: note.label, placeholder: note.placeholder || '', small: copy.noteSmall, closed: true, max: DETAIL_MAX,
          value: words.detail || '', keep: { with: 'choice', part: 'detail' } });
      }
      // Done without a choice of hers: her menu already names it, or her answers say it is in place. She can still choose.
      const settled = chosen ? '' : i.answeredBy || (d.status === 'settled' ? copy.inPlace : '');
      return Object.assign(base, {
        full: true, pickEyebrow: copy.pickEyebrow, suggestedLabel: copy.suggested, options: options, foot: foot,
        choice: chosen ? { option: chosen.option, label: chosen.label || '', date: chosen.date || '', other: words.other || '', note: words.detail || '',
          link: chosen.link ? { href: chosen.link, label: chosen.linkLabel || '' } : null } : null,
        settled: settled, adds: adds.map(x => ({ id: x.id, title: x.title, free: x.free })), fields: fields, canUndo: !!chosen,
        said: { done: copy.chosen, next: next, counts: base.said.counts },
        after: chosen ? { label: copy.labelDone, title: i.title, line: chosen.label || '', moved: next || copy.inLog }
          : i.done ? { label: copy.labelDone, title: i.title, line: settled, moved: '' } : null
      });
    };

    /* The card at the top of a Do and confirm or Keep on file sheet: what her plan already knows, in the same shape as
       the card on an Ask and wait sheet. A line that only repeats the sentence under the title is left out, and so is
       a label with nothing under it. */
    const board = t.obj(guide.board);
    const card = (i, base, p) => {
      const text = p.text === 'opening' && guide.openingDate ? fill(copy.openingTarget, { date: t.longDate(guide.openingDate) }) : p.text ? i.how || '' : '';
      const link = p.link === 'item' && base.link ? { label: base.link.label, href: base.link.href, copy: '' } : p.link === 'board' && board.url ? { label: board.label || '', href: board.url, copy: '' } : null;
      const tags = p.tags === 'menu' ? picks.map(x => x.name) : [];
      return { eyebrow: p.eyebrow || '', who: whoOf(p), chipsLabel: p.chipsLabel && base.before.length ? p.chipsLabel : '', chips: p.chipsLabel ? base.before : [],
        tagsLabel: tags.length ? p.tagsLabel || '' : '', tags: tags, listLabel: '', list: [], text: text === base.ember ? '' : text, link: link };
    };
    const bare = plan => !plan.who && !plan.chips.length && !plan.tags.length && !plan.text && !plan.link && !t.arr(plan.rows).length && !t.arr(plan.askers).length && !t.arr(plan.fields).length;
    const answersAll = t.obj(road.questionAnswers);
    // She asked about this task and has no answer yet, whoever she asked.
    const askedOpen = id => Object.keys(answersAll).some(key => (key === keyOf(id, '', ASKED) || key.indexOf(keyOf(id, '', ASKED) + '@') === 0) && t.obj(answersAll[key]).state === 'confirm');
    // "prompt-1" and "prompt-2" are the two questions a task already keeps; their real ids can carry her service.
    const realFor = id => { const ids = G.hasMilestoneQuestions(id) ? t.arr(t.obj(G.milestoneTaskGuide(guide, id)).questionIds) : []; return q => (q === 'prompt-1' ? ids[0] || q : q === 'prompt-2' ? ids[1] || q : q); };
    /* One thing a sheet asks, with what her plan holds for it now and where it is kept. `completes` marks the amount
       that completes a purchase step: it is shown open, because it is the one thing left to do. */
    /* The purchase a step completes, as a Money line, when Money lists her products one by one instead (1.8.40, 158). */
    const orderLine = cost => { const n = t.arr(t.obj(guide.shop).needs).find(x => 'need:' + x.id === cost && x.state !== 'owned'); return n ? { id: cost, label: n.title || '', cadence: 'once', amount: null, evidence: 'needed', to: fill(copy.money, { tab: copy.once, label: n.title || '' }) } : null; };
    /* Engine 1.8.55 (audit E-82): her plan keeps one opening order per skincare brand (Build 250), so the total she
       gives on "Place your first order" belongs to that order, never to a second line for her whole skincare. The
       sheet has one box per brand order, and each box belongs to its order for good: a total she corrects always
       lands on the order it names. A quote she already has is in its box, so she is not asked for it twice. A plan
       whose whole line was ordered before brand orders existed keeps that older order (the brand orders it covers
       are not listed here). */
    const brandOrders = t.arr(guide.openingOrders).filter(o => !o.coveredBy);
    // Her products inside a brand order she placed. An older order for her whole line is one delivery of its own.
    const inPlacedOrder = new Set(brandOrders.filter(o => o.placed).reduce((all, o) => all.concat(t.arr(o.products).filter(x => !x.owned && !x.separate).map(x => x.id)), []));
    // The order a supplier's quote belongs to: the order of the supplier she is asking (the first on her menu).
    const orderToQuote = cost => cost === 'need:skincare' && brandOrders.length ? brandOrders.find(o => o.name === suppliers[0]) || brandOrders[0] : undefined;
    const fieldOf = (i, base, f, real, completes) => {
      if (f.type === 'small') return { id: f.id, type: 'small', text: f.text || '' };
      if (f.type === 'amount' && completes && f.cost === 'need:skincare' && brandOrders.length) {
        return brandOrders.map((o, at) => {
          const value = o.quote !== null ? o.quote : o.paidInFull;
          return { id: at ? f.id + '-' + (at + 1) : f.id, type: 'amount', label: brandOrders.length > 1 ? o.name + ' · ' + f.label : f.label, to: fill(copy.money, { tab: copy.once, label: o.label }), closed: false, value: value, mine: value !== null, shared: false, small: '',
            order: { id: o.id, name: o.name, placed: !!o.placed }, keep: { with: 'order', order: o.id, settled: o.paidInFull !== null } };
        });
      }
      if (f.type === 'amount') {
        /* The amount that completes a purchase step always has a home: the purchase itself. Once her opening list is
           started, Money shows her products one by one in place of the one line for her order, so the step no longer
           lists that line. Her order total still goes to the purchase, and Money shows it as her order (1.8.40:
           before this the box was gone and "Place your first order" could not be finished from its sheet). */
        const line = base.money.find(m => m.id === f.cost) || (completes ? orderLine(f.cost) : null);
        // Her plan has no such line, or she already owns the thing: there is nowhere true for an amount to go.
        if (!line || line.evidence === 'owned' || line.evidence === 'skipped') return null;
        return Object.assign({ id: f.id, type: 'amount', label: f.label, to: line.to, closed: !completes }, amountOf(line, f.action, i.id), { keep: { with: 'money', cost: f.cost, action: f.action } });
      }
      const q = real(f.question || f.id), a = t.obj(answersAll[keyOf(i.id, '', q)]);
      if (f.type === 'text') {
        // One open line. The practice name and a step's own note already have a home in her plan; anything else is an answer.
        const keep = f.blank ? { with: 'blank', blank: f.blank } : f.step ? { with: 'step' } : { with: 'answer', question: q };
        const value = f.blank ? t.obj(t.obj(c.progress).blanks)[f.blank] || '' : f.step ? t.obj(steps[i.id]).note || '' : a.answer || '';
        return { id: f.id, type: 'text', label: f.label, subject: f.subject || f.label, placeholder: f.placeholder || '', small: copy.noteSmall, closed: false, max: f.blank ? BLANK_MAX : WORDS_MAX, value: value, keep: keep };
      }
      if (f.type === 'pills') {
        const options = t.arr(f.options).map(o => ({ id: o[0], label: o[1], state: o[2] === 'confirm' ? 'confirm' : 'answered' })), hit = options.find(o => o.label === a.answer);
        return { id: f.id, type: 'pills', label: f.label, options: options, value: hit ? hit.id : '', keep: { with: 'answer', question: q } };
      }
      if (f.type === 'day') {
        // Her opening target is the first choice, when her plan has one. The day she picks is kept as words.
        const target = guide.openingDate || '', value = fromLong(a.answer);
        const options = (target ? [{ id: 'target', label: fill(copy.asPlanned, { date: day(target) }), date: target }] : []).concat([{ id: 'pick', label: target ? copy.anotherDay : copy.pick, date: '' }]);
        return { id: f.id, type: 'day', label: f.label, options: options, value: value, choice: !value ? '' : value === target ? 'target' : 'pick', keep: { with: 'answer', question: q } };
      }
      return { id: f.id, type: 'note', label: f.label, subject: f.subject || f.label, placeholder: f.placeholder || '', small: copy.noteSmall, closed: true, max: WORDS_MAX, value: a.answer || '', keep: { with: 'answer', question: q } };
    };

    /* A Do and confirm sheet: one question, Not yet or Yes. Yes is the save. What it asks after that is optional,
       except on a purchase step, where the amount is what completes it. A step with no words of its own in
       connect.sheet.confirm still gets all of this from what her plan knows. */
    const confirms = t.obj(cfg.confirm);
    const confirmSheet = (i, base) => {
      const w = t.obj(confirms[i.id]), stage = t.obj(t.obj(defs[i.id]).assist), ticked = t.obj(t.obj(t.obj(c.progress).steps)[i.id]).done === true;
      const plan = card(i, base, w.plan ? t.obj(w.plan) : { eyebrow: copy.whatToDo, chipsLabel: copy.beforeLabel, text: 'how', link: 'item' });
      if (w.auto) {
        // The step that checks her records. The list is the sheet, each row opens that record, and the roadmap completes it.
        const label = { todo: copy.recTodo, waiting: copy.recWaiting, onfile: copy.recOnFile, expired: copy.recExpired, skipped: copy.recAside };
        plan.rows = t.arr(guide.comply).map(r => {
          const state = r.status === 'na' ? 'skipped' : r.status === 'onfile' ? (r.expired ? 'expired' : 'onfile') : t.obj(byId[r.id]).state === 'waiting' || askedOpen(r.id) ? 'waiting' : 'todo';
          return { id: r.id, title: r.title, state: state, label: label[state] };
        });
        plan.text = copy.recordsText;
        const line = base.source === 'records' ? copy.recordsDone : '';
        return Object.assign(base, { full: true, auto: true, ask: '', answers: [], answer: i.done ? 'yes' : '', plan: plan, fields: [], complete: !!i.done, ticked: ticked, needs: '', canUndo: false,
          said: { done: line || base.said.done, next: base.said.next, counts: base.said.counts },
          after: i.done ? { label: copy.labelDone, title: i.title, line: line, moved: base.said.next } : null });
      }
      // The core's rule: a purchase step is done when the purchase reached its stage. A quote does it for "get the
      // price in writing"; a payment does it for "place the order". Her Yes is kept as her tick until then.
      const action = stage.stage === 'order' ? 'paid' : stage.stage === 'quote' ? 'quote' : '', cost = action ? 'need:' + stage.need : '';
      const listed = Array.isArray(w.fields) ? w.fields
        : (action ? [{ id: 'amount', type: 'amount', label: action === 'paid' ? copy.paidLabel : copy.quoteLabel, cost: cost, action: action }] : [])
          .concat(G.hasMilestoneQuestions(i.id) ? [{ id: 'note', type: 'note', label: copy.confirmNote, subject: copy.noteSubject }] : []);
      const real = realFor(i.id), fields = listed.reduce((all, f) => all.concat(fieldOf(i, base, f, real, !!action && f.type === 'amount' && f.cost === cost)), []).filter(Boolean);
      const needs = action && !i.done && fields.some(f => f.type === 'amount' && (f.keep.cost === cost || (f.keep.with === 'order' && f.value === null))) ? w.needs || (action === 'paid' ? copy.needsPaid : copy.needsQuote) : '';
      const yes = !!i.done || ticked, first = fields.find(f => filled(f) && f.type !== 'note');
      // What Today shows under the title once it is done: the first thing she answered, never her private note.
      const line = !first ? '' : first.type === 'amount' ? usd(first.value) : first.type === 'pills' ? t.obj(first.options.find(o => o.id === first.value)).label || '' : first.type === 'day' ? t.longDate(first.value) : first.value;
      return Object.assign(base, {
        full: true, auto: false, ask: w.ask || copy.confirmAsk, answers: [{ id: 'no', label: copy.no }, { id: 'yes', label: copy.yes }], answer: yes ? 'yes' : '',
        plan: bare(plan) ? null : plan, fields: fields, complete: !!i.done, ticked: ticked, needs: needs,
        // Her own tick comes off. A step her questionnaire, her menu or a purchase completed has nothing of hers to take back.
        canUndo: yes && (action ? !i.done : base.source === 'you'),
        said: { done: needs || (w.said && fields.some(filled) ? w.said : base.said.done), next: base.said.next, counts: base.said.counts },
        after: i.done ? { label: copy.labelDone, title: i.title, line: line, moved: base.said.next } : null
      });
    };

    /* A Keep on file sheet: where the record stands (to confirm, asked and waiting, on file), who she is asking, the
       day to check back, the renewal date, and "Not part of my setup". Only the record's own status completes it, the
       same status Service Safety shows. A record with no words of its own uses connect.sheet.fileDefault. */
    const files = t.obj(cfg.file), fileDefault = t.obj(cfg.fileDefault), rowOf = Object.create(null), insurerOf = Object.create(null);
    t.arr(guide.comply).forEach(r => { rowOf[r.id] = r; });
    t.arr(guide.insurers).forEach(x => { insurerOf[x.id] = x; });
    const fileSheet = (i, base) => {
      const row = t.obj(rowOf[i.id]), w = Object.assign({}, fileDefault, t.obj(files[i.id])), p = t.obj(w.plan), stand = t.arr(w.stand);
      const note = t.obj(t.obj(w.waiting).note), kept = t.obj(t.obj(w.done).note), amount = t.obj(t.obj(w.done).amount);
      const kwait = !!t.obj(defs[i.id]).wait, started = !!(kwait && i.wait && i.wait.startedOn), skipped = row.status === 'na', onfile = row.status === 'onfile';
      const title = t.obj(w.waiting).title || i.title, counts = base.chapter.id ? copy.countsFile : '';
      // Who she can ask (the insurers for her profession). The one she has a day or a note for is the one she is asking.
      /* "Asked" with nobody's answer yet is an answer she still has to confirm. It is what keeps her tap on
         "Asked · Waiting" when she has not picked a day to check back. */
      const asking = at => t.obj(answersAll[keyOf(i.id, at, ASKED)]).state === 'confirm';
      const chasing = at => !onfile && !skipped && (t.arr(i.followUps).some(f => (f.target || '') === at) || asking(at));
      /* Once the record is on file or set aside she is no longer asking anyone, and her plan does not keep who it
         was: the sheet does not ask "Who are you asking?" again (it used to come back with the first one lit). */
      const askers = p.askers && !onfile && !skipped ? t.arr(i.targets).map(x => ({ id: x.id, label: x.label, href: t.obj(insurerOf[x.id]).url || '',
        picked: t.arr(i.followUps).some(f => (f.target || '') === x.id) || has(answersAll, keyOf(i.id, x.id, ASKED)) })) : [];
      const target = (askers.find(a => chasing(a.id)) || askers.find(a => a.picked) || askers[0] || { id: '' }).id;
      const soon = t.addDays(c.asOf, days.soonDays), week = t.addDays(c.asOf, days.weekDays), year = nextYear(c.asOf);
      const plan = card(i, base, p), real = realFor(i.id);
      plan.askers = askers;
      plan.fields = t.arr(p.fields).map(f => fieldOf(i, base, f, real, false)).filter(Boolean);
      const line = amount.label ? base.money.find(m => m.id === amount.cost) : null, fields = [];
      if (line && line.evidence !== 'skipped') fields.push(Object.assign({ id: 'amount', type: 'amount', label: amount.label, to: line.to, closed: true }, amountOf(line, amount.action, i.id), { keep: { with: 'money', cost: amount.cost, action: amount.action } }));
      if (kept.label) fields.push({ id: 'note', type: 'note', label: kept.label, placeholder: kept.placeholder || '', small: copy.noteSmall, closed: true, max: RECORD_MAX, value: row.savedNote || '', keep: { with: 'record' } });
      const renew = row.canRenew ? { eyebrow: copy.renewEyebrow, date: row.renews || '', expired: !!row.expired, dueSoon: !!row.dueSoon, choice: !row.renews ? '' : row.renews === year ? 'year' : 'pick',
        options: [{ id: 'year', label: copy.renewYear, date: year }, { id: 'pick', label: copy.pick, date: '' }] } : null;
      const onFile = row.renews ? fill(copy.onFileRenews, { date: monthYear(row.renews) }) : copy.onFile;

      const view = at => {
        const mine = t.arr(i.followUps).filter(f => (f.target || '') === at), first = mine.find(f => f.key === keyOf(i.id, at, ASKED)) || mine[0] || null;
        // With several people to ask, she is waiting on the one she has a day for. With no one named, the record's own wait says it.
        const value = skipped ? 'none' : onfile ? 'done' : chasing(at) || (!askers.length && started) ? 'wait' : 'none', date = first ? first.date : '';
        const asker = askers.find(a => a.id === at) || null;
        const asked = note.label ? { id: ASKED, type: 'note', label: note.label, placeholder: note.placeholder || '', small: copy.noteSmall, closed: true, max: WORDS_MAX,
          value: t.obj(answersAll[keyOf(i.id, at, ASKED)]).answer || '', keep: { with: 'answer', question: ASKED } } : null;
        return {
          target: at, stand: value, complete: onfile, canUndo: value !== 'none', asking: asking(at),
          check: { eyebrow: copy.checkEyebrow, date: date, overdue: !!(first && first.overdue), choice: !date ? '' : date === soon ? 'soon' : date === week ? 'week' : 'pick',
            options: [{ id: 'soon', label: fill(copy.soon, { days: days.soonDays }), date: soon }, { id: 'week', label: copy.week, date: week }, { id: 'pick', label: copy.pick, date: '' }] },
          followUps: mine.map(f => ({ key: f.key, question: f.question || '', date: f.date })),
          waiting: { title: title, counts: counts, fields: asked ? [asked] : [], keep: { with: 'answer', question: ASKED } },
          renew: renew, done: { fields: fields },
          link: asker && asker.href ? { label: fill(copy.openSite, { name: asker.label.replace(/ \(.*\)$/, '') }), href: asker.href } : null,
          said: { none: '', wait: date ? fill(copy.waiting, { date: day(date) }) : copy.pickDate, done: onFile, next: base.said.next },
          after: skipped ? { label: copy.labelAside, title: i.title, line: copy.asideLine, moved: base.chapter.id ? fill(copy.asideMoved, { milestone: base.chapter.title }) : '' }
            : value === 'wait' ? { label: copy.labelWaiting, title: title, line: date ? fill(copy.checkBack, { date: day(date) }) : copy.noDate, moved: copy.today + (counts ? ' ' + counts : '') }
            : onfile ? { label: copy.labelDone, title: i.title, line: copy.onFileLine, moved: base.said.next } : null
        };
      };
      const views = {};
      (askers.length ? askers.map(a => a.id) : ['']).forEach(at => { views[at] = view(at); });
      return Object.assign(base, {
        full: true, waits: kwait, startedOn: started ? i.wait.startedOn : '',
        standEyebrow: copy.standEyebrow, stand: ['none', 'wait', 'done'].map((id, n) => ({ id: id, label: stand[n] || '' })),
        plan: bare(plan) ? null : plan, target: target, views: views,
        record: { status: row.status || 'todo', renews: row.renews || '', note: row.savedNote || '', expired: !!row.expired, dueSoon: !!row.dueSoon },
        skipped: skipped, canSkip: w.skip !== false, skipLabel: copy.skipLabel,
        said: { done: onFile, aside: copy.aside, next: base.said.next, counts: counts }
      });
    };

    /* A Have or need sheet: a list going down, one tap per row. The rows come from her plan: the room checks, her
       spaces, or her opening list (the list her inventory and Money read). The pill on a row is the save. A row she
       has said yes to can carry a tray with one or two things more. connect.sheet.own says, for each task, which list
       it shows (`list`) and the words around it. */
    const owns = t.obj(cfg.own), ON_ORDER = ['ordered', 'arriving_today'];
    let opening;                        // her opening list, read once and only when a sheet needs it
    const openingList = () => (opening !== undefined ? opening : (opening = t.arr(t.obj(typeof G.previewInventorySummary === 'function' ? G.previewInventorySummary(guide, c.k) : null).items)));
    const roomChecks = t.arr(t.obj(guide.room).checks).length ? guide.room.checks : t.arr(t.obj(guide.spaces).checks).map(ch => ({ id: ch.id, label: ch.label, for: '' }));
    const whyCheck = ch => (ch.for === 'hydro' ? copy.forHydro : ch.for === 'linens' ? copy.forLinens : '');
    /* "This week" is the Friday of this week (today, at a weekend) and "Next week" the Friday after. A day she picked
       reads back as the week it now falls in, so the pill that is lit is always true today. */
    const friday = t.addDays(t.monday(c.asOf), 4), thisWeek = friday < c.asOf ? c.asOf : friday, nextWeek = t.addDays(t.monday(c.asOf), 11);
    const arriving = it => {
      const eta = t.isDate(it.eta) ? it.eta : '', choice = !eta ? 'unsure' : eta === thisWeek ? 'week' : eta === nextWeek ? 'next' : '';
      return { eta: eta, choice: choice, line: !eta ? copy.arrivingAsk : eta < c.asOf ? fill(copy.arrivingLate, { day: day(eta) }) : choice === 'week' ? copy.arrivingWeek : choice === 'next' ? copy.arrivingNext : fill(copy.arrivingOn, { day: day(eta) }) };
    };
    const estOf = it => (typeof it.amount === 'number' && it.amount > 0 && it.evidence === 'estimate' ? it.amount : null);
    const estLine = it => (estOf(it) === null ? '' : fill(copy.est, { amount: usd(estOf(it)) }));
    const note = (id, label, placeholder, max, value, keep, more) => Object.assign({ id: id, type: 'note', label: label, placeholder: placeholder || '', small: copy.noteSmall, closed: true, max: max, value: value || '', keep: keep }, more);
    // What the list keeps for a row, so the write knows where it goes: the room need it belongs to, if it has one.
    const kept = it => ({ with: 'list', need: it.need || '' });

    /* Does she have it? On: it is hers (at home or in her suite) or her suite provides it. */
    const haveRow = (it, o) => {
      const provided = !!it.provided, ordered = !provided && ON_ORDER.indexOf(it.whereStatus) >= 0, arrived = !!it.receivedOn, on = !!it.hasItem;
      const opt = t.obj(it.suiteOption), suite = provided ? t.obj(it.provided).label || copy.placeSuite : '';
      /* A row she cannot flip here: it is on order, it arrived through an order, it is a product in her line's order
         (since 1.8.41: it read "In your order" beside a "To order" pill), or her first answers say she has it. */
      // Build 250: only an order she has placed locks it. A product counted in a brand's order not placed yet can still be on her shelf.
      const inOrder = !on && !!it.covered && it.orderPlaced !== false;
      const locked = ordered ? copy.onOrder : arrived ? fill(copy.arrivedOn, { day: day(it.receivedOn) }) : inOrder ? copy.inOrder : opt.state === 'yours' && opt.why === 'answers' ? copy.lockAnswers : '';
      const place = provided ? 'provided' : it.whereStatus === 'in_suite' ? 'suite' : 'home';
      const options = [{ id: 'home', label: copy.placeHome }, { id: 'suite', label: copy.placeSuite }].concat(opt.state === 'on' || opt.state === 'off' ? [{ id: 'provided', label: copy.placeProvided }] : []);
      return { id: it.id, name: it.name, group: it.group || '', on: on, tap: !locked, locked: locked, keep: kept(it),
        sub: on ? (o.tray === false ? '' : provided ? fill(copy.providedLine, { suite: suite }) : it.place || '') : ordered ? copy.onOrder : inOrder ? copy.inOrder : estLine(it),
        tray: on && o.tray !== false ? {
          fields: [{ id: 'place', type: 'pills', label: copy.placeEyebrow, options: options, value: place, keep: { with: 'list', part: 'place' } },
            note('spot', copy.spotLabel, copy.spotPlaceholder, 60, it.spot, { with: 'list', part: 'spot' })],
          said: provided ? fill(copy.providedSaid, { suite: suite }) : typeof it.estPrice === 'number' && it.estPrice > 0 ? fill(copy.haveSaidEst, { amount: usd(it.estPrice) }) : copy.haveSaid } : null };
    };
    /* Has she ordered it? The rows are what she does not have yet. One that arrived stays, as arrived. */
    const orderRow = it => {
      const ordered = ON_ORDER.indexOf(it.whereStatus) >= 0, arrived = !!it.receivedOn, a = arriving(it);
      const paid = it.paid === true && typeof it.confirmedPrice === 'number' ? it.confirmedPrice : null, est = paid === null ? estOf(it) : null;
      // An order she has paid for, or one that arrived, is not taken back with a tap.
      const locked = arrived ? fill(copy.arrivedOn, { day: day(it.receivedOn) }) : paid !== null ? fill(copy.paidLine, { amount: usd(paid) }) : '';
      return { id: it.id, name: it.name, group: it.group || '', on: ordered || arrived, tap: !locked, locked: locked, keep: kept(it),
        sub: arrived ? locked : ordered ? a.line : estLine(it),
        tray: ordered && !arrived ? {
          // "Pick date" (since 1.8.41) is lit for a day that is neither Friday. It saves nothing itself: the screen opens a date box.
          fields: [{ id: 'arrive', type: 'pills', label: copy.arriveEyebrow, value: a.choice || 'pick', date: a.eta, keep: { with: 'list', part: 'eta' },
            options: [{ id: 'week', label: copy.arriveWeek, date: thisWeek }, { id: 'next', label: copy.arriveNext, date: nextWeek }, { id: 'unsure', label: copy.arriveUnsure, date: '' }, { id: 'pick', label: copy.pick, date: '' }] },
          { id: 'paid', type: 'amount', label: copy.paidAdd, to: est !== null ? copy.paidTo : fill(copy.money, { tab: copy.once, label: it.name }), closed: true, value: paid, est: est, evidence: it.evidence || '', per: 'once',
            hint: est !== null ? fill(copy.hintEst, { amount: usd(est) }) : '', shared: false, small: '', keep: { with: 'list', part: 'paid' } }],
          said: a.eta ? copy.orderedSaid : copy.orderedNoDay } : null };
    };
    /* Has it arrived? The rows are what is on order. How it arrived is kept with the task's own answers, in her words. */
    const receiveRow = (i, it) => {
      const arrived = !!it.receivedOn, a = arriving(it), q = 'how-' + shortKey(it.id), canNote = G.hasMilestoneQuestions(i.id);
      const said = t.obj(answersAll[keyOf(i.id, '', q)]).answer || '', problem = said.indexOf(copy.howProblem) === 0, words = problem ? said.slice(copy.howProblem.length).replace(/^: /, '') : '';
      const who = it.group === 'products' && suppliers.length ? suppliers[0] : copy.problemWho;
      const keep = { with: 'answer', question: q, subject: fill(copy.howSubject, { name: it.name }) };
      // inOrder: it is on its way inside an opening order she placed, with no order of its own on its row (E-86).
      return { id: it.id, name: it.name, group: it.group || '', on: arrived, tap: true, locked: '', keep: kept(it), inOrder: !arrived && it.whereStatus === 'still_need',
        sub: arrived ? (problem ? copy.howProblem : copy.howOk) : a.eta ? a.line : copy.onOrder,
        tray: arrived ? {
          fields: !canNote ? [] : [{ id: 'how', type: 'pills', label: copy.howEyebrow, options: [{ id: 'ok', label: copy.howOk }, { id: 'problem', label: copy.howProblem }], value: problem ? 'problem' : 'ok', keep: keep },
            note('note', copy.problemLabel, copy.problemPlaceholder, 200, words, keep, { closed: false, when: { field: 'how', is: 'problem' } })],
          said: problem ? fill(copy.problemSaid, { who: who }) : copy.arrivedSaid } : null };
    };

    const ownSheet = (i, base) => {
      const o = t.obj(owns[i.id]), mode = o.list, pill = t.arr(o.pill), stage = t.obj(t.obj(defs[i.id]).assist).stage || '';
      const ticked = t.obj(t.obj(t.obj(c.progress).steps)[i.id]).done === true;
      const only = t.arr(o.only), except = t.arr(o.except);
      const mine = () => openingList().filter(it => it.group === o.group && (!only.length || only.indexOf(it.need || '') >= 0) && except.indexOf(it.need || '') < 0);
      const view = (at, name, rows, fields) => {
        const n = rows.length, on = rows.filter(r => r.on).length, words = { n: n, on: on, off: n - on, suite: name };
        return { target: at, count: fill(o.count, words), of: n, on: on, rows: rows, empty: n ? '' : o.empty || '', fields: fields || [], line: fill(o.after, words) };
      };
      const views = {}; let suites = [];
      if (mode === 'checks') views[''] = view('', '', roomChecks.map(ch => ({ id: ch.id, name: ch.label, on: true, tap: false, locked: '', keep: { with: 'none' }, sub: whyCheck(ch), tray: null })));
      else if (mode === 'tour') {
        /* Her spaces, and room for one more: the step is "Visit two spaces". A space is kept the moment she ticks a
           check in it. One new space is offered at a time, so each keeps the name every other screen gives it. */
        const hers = t.arr(t.obj(guide.spaces).items), free = ['s1', 's2', 's3', 's4'].filter(id => !hers.some(sp => sp.id === id));
        suites = hers.map((sp, at) => {
          const rent = t.arr(t.obj(roomSuites.find(r => r.id === sp.id)).costs).find(line => line.id === 'rent' && line.known);
          return { id: sp.id, label: sp.name || fill(copy.space, { n: at + 1 }), picked: !!sp.picked, line: rent ? fill(copy.rent, { amount: rent.text }) : '', blank: false, has: t.obj(sp.has), note: sp.note || '' };
        });
        if (suites.length < 2 && free.length) suites.push({ id: free.shift(), label: fill(copy.space, { n: suites.length + 1 }), picked: false, line: '', blank: true, has: {}, note: '' });
        suites.forEach(s => {
          views[s.id] = view(s.id, s.label, roomChecks.map(ch => ({ id: ch.id, name: ch.label, on: s.has[ch.id] === true, tap: true, locked: '', keep: { with: 'space' }, sub: whyCheck(ch), tray: null })),
            o.note ? [note('share', o.note.label, o.note.placeholder, 200, s.note, { with: 'space' })] : []);
        });
      } else {
        const list = mine();
        // Build 250: an opening order is something she places, not a bottle on her shelf, so the shelf list leaves it out.
        views[''] = view('', '', mode === 'have' ? list.filter(it => !/^delivery:/.test(it.id) && !it.order).map(it => haveRow(it, o))
          : mode === 'order' ? list.filter(it => !!it.receivedOn || (!it.hasItem && !it.provided)).map(orderRow)
          // Engine 1.8.55 (audit E-86): a product in an opening order she placed is on its way, so it is here to check in, one product at a time.
          : list.filter(it => !it.order && (!!it.receivedOn || ON_ORDER.indexOf(it.whereStatus) >= 0 || (inPlacedOrder.has(it.id) && !it.hasItem))).map(it => receiveRow(i, it)));
      }
      const target = mode === 'tour' ? (suites.find(s => s.picked) || suites[0] || { id: '' }).id : '', cur = views[target];
      /* Receiving completes from the list itself (the core's rule: a purchase step is done when the purchase reached
         that stage). Every other step is done when she says so, with the filled button. */
      const byTick = stage !== 'receive', does = byTick && !i.done ? 'done' : 'close', needs = !byTick && !i.done ? o.needs || '' : '';
      return Object.assign(base, {
        full: true, list: mode, pill: pill.length === 2 ? { off: pill[0], on: pill[1] } : null, eyebrow: o.eyebrow || '',
        suites: suites.map(s => ({ id: s.id, label: s.label, picked: s.picked, line: s.line, blank: s.blank })), target: target, views: views,
        primary: { label: does === 'done' ? o.primary || copy.close : copy.close, does: does },
        complete: !!i.done, ticked: ticked, needs: needs,
        // Her own tick comes off. A step her answers, her menu or her list completed has nothing of hers to take back.
        canUndo: byTick && ticked && !!i.done && (base.source === 'you' || stage === 'own'),
        said: { done: needs || base.said.done, next: o.next || base.said.next, counts: base.said.counts },
        after: i.done && cur ? { label: copy.labelDone, title: i.title, line: cur.line, moved: o.next || base.said.next } : null
      });
    };

    const tasks = {};
    all.forEach(i => {
      const base = shared(i), kind = base.kind;
      tasks[i.id] = kind === 'wait' && has(waits, i.id) ? waitSheet(i, base) : kind === 'choose' ? chooseSheet(i, base) : kind === 'confirm' ? confirmSheet(i, base) : kind === 'file' ? fileSheet(i, base) : kind === 'own' && has(owns, i.id) ? ownSheet(i, base) : base;
    });
    guide.sheet = {
      kinds: kinds.map(k => { const ids = all.filter(i => tasks[i.id].kind === k.id).map(i => i.id); return { id: k.id, label: k.label, tasks: ids, count: ids.length }; }),
      tasks: tasks
    };
  }

  /* The one write a sheet needs: G.sheetSave(plan, knowledge, guide, taskId, change, asOf). `guide` is the guide built
     from `plan`, the one the screen is showing. Nothing here touches her plan directly: each line below is a write the
     engine already had, and each of those checks what it is given. */
  function sheetSave(plan, K, guide, id, change, on) {
    const t = G.tools, ch = t.obj(change), sheets = t.obj(t.obj(t.obj(guide).sheet).tasks), sheet = has(sheets, id) ? sheets[id] : null;
    if (!sheet || !sheet.full || !t.isDate(on)) return G.normalize(plan);
    if (sheet.kind === 'choose') return chooseSave(plan, K, sheet, id, ch, on, t);
    if (sheet.kind === 'confirm') return confirmSave(plan, K, sheet, id, ch, on, t, BUILT.get(guide));
    if (sheet.kind === 'file') return fileSave(plan, K, sheet, id, ch, on, t);
    if (sheet.kind === 'own') return ownSave(plan, K, guide, sheet, id, ch, on, t);
    if (sheet.kind !== 'wait') return G.normalize(plan);
    const target = typeof ch.target === 'string' ? ch.target : sheet.target, view = has(sheet.views, target) ? sheet.views[target] : null;
    if (!view) return G.normalize(plan);
    const fields = t.obj(ch.fields), asked = view.waiting.fields[0] || null, title = view.waiting.title, q = view.waiting.keep.question || '';
    const typed = !!asked && has(fields, ASKED), note = !asked ? '' : typed ? t.words(fields[ASKED], 300) : asked.value;
    let next = plan;
    // Her own tick comes off when she goes back. A step her menu or her questionnaire completed has no tick to take off.
    const untick = () => { if (view.ticked) next = G.setStep(next, K, id, false, on); };
    const close = () => { view.followUps.forEach(f => { next = G.clearCallback(next, K, id, target, f.question || undefined); }); };
    // She is waiting: her note, and the day she checks back. The same follow-up moves when she picks another day.
    const keep = date => {
      if (q) {
        const v = { label: title, state: 'confirm' };
        if (note) v.answer = note;
        if (date) v.date = date;
        next = G.saveMilestoneAnswer(next, K, id, q, target, v, on);
      } else if (date) next = G.scheduleCallback(next, K, id, date, title, target);
    };
    // The answer is in: her note stays as what she was told, with nothing left to chase.
    const answered = () => {
      if (!q) return;
      next = note ? G.saveMilestoneAnswer(next, K, id, q, target, { label: title, answer: note, state: 'answered' }, on) : G.clearMilestoneAnswer(next, K, id, q, target);
    };

    if (ch.stand === 'wait') {
      const date = t.isDate(ch.date) ? ch.date : view.check.date;
      if (view.stand === 'done') untick();
      if (sheet.waits && !sheet.startedOn) next = G.startWait(next, K, id, on);
      if (date || typed) keep(date);
    } else if (ch.stand === 'done') {
      next = G.setStep(next, K, id, true, on);
      close();                       // nothing is left to chase for this suite
      answered();
    } else if (ch.stand === 'none') {
      if (view.stand === 'done') untick();
      if (sheet.waits) next = G.startWait(next, K, id, '');
      close();
      // Back to the start: an answer she heard (a reply she logged, or the note kept with Answered) no longer holds the
      // sheet on Asked. My Decision Log keeps what was said; it is history (Build 158).
      if (q && t.obj(t.obj(t.obj(guide.roadmap).questionAnswers)[keyOf(id, target, q)]).state === 'answered') next = G.clearMilestoneAnswer(next, K, id, q, target);
    } else if (typed && (note || asked.value)) {
      if (view.stand === 'done' || !(note || view.check.date)) answered();
      else keep(view.check.date);
    }

    view.done.fields.forEach(f => {
      if (!has(fields, f.id)) return;
      const v = fields[f.id], k = f.keep;
      if (k.with === 'money') { const n = t.amount(v); if (n !== null) next = G.confirmStepCost(next, K, k.cost, { stepId: id, action: k.action, amount: n, asOf: on }); }
      else if (k.with === 'order') { const n = t.amount(v), input = BUILT.get(guide); if (n !== null && n !== f.value && input && !k.settled) next = G.updateOpeningInventory(Object.assign({}, input, { progress: next, asOf: on }), k.order, { confirmedPrice: n }); }
      else if (k.with === 'suite') {
        if (f.type === 'amount') { const n = t.amount(v); if (n !== null) next = G.answerSuiteQuestions(next, K, id, target, { rent: { deposit: n } }, on); }
        else if (f.options.some(o => o.id === v)) next = G.answerSuiteQuestions(next, K, id, target, { [k.question]: { choice: v } }, on);
      } else if (f.type === 'pills') {
        const o = f.options.find(x => x.id === v);
        if (o) next = G.saveMilestoneAnswer(next, K, id, k.question, target, { label: f.label, answer: o.label, state: o.state }, on);
      } else {
        const text = t.words(v, 300);
        // A note she erased is gone. An empty note that was never written saves nothing.
        if (text) next = G.saveMilestoneAnswer(next, K, id, k.question, target, { label: f.subject, answer: text, state: 'answered' }, on);
        else if (f.value) next = G.clearMilestoneAnswer(next, K, id, k.question, target);
      }
    });
    return next === plan ? G.normalize(plan) : next;
  }

  /* A tap on a Choose sheet. change = { pick, fields }.
       pick     an option id from sheet.options ('other' is her own choice): G.choose. An empty string is Undo: the
                decision is open again (G.reopenDecision)
       fields   { other: her name for her own choice, note: her note, amount: the number she was quoted }
     Her words ride on the choice itself, so saving them is the same G.choose with the day she first chose. */
  function chooseSave(plan, K, sheet, id, ch, on, t) {
    const fields = t.obj(ch.fields), choice = sheet.choice, box = sheet.fields.find(f => f.id === 'amount') || null;
    if (ch.pick === '') return choice ? G.reopenDecision(plan, id, on) : G.normalize(plan);
    const option = typeof ch.pick === 'string' ? ch.pick : choice ? choice.option : '';
    // Before she has chosen, a note or an amount has nothing to belong to.
    if (!option || !sheet.options.some(o => o.id === option)) return G.normalize(plan);
    const same = !!choice && choice.option === option;
    const other = option !== OTHER ? '' : has(fields, OTHER) ? t.words(fields[OTHER], OTHER_MAX) : same ? choice.other : '';
    // Her note stays with the decision when she changes her mind: they are her words, and she can erase them.
    const note = has(fields, 'note') ? t.words(fields.note, DETAIL_MAX) : choice ? choice.note : '';
    let next = plan;
    if (!same || other !== choice.other || note !== choice.note) {
      next = G.choose(next, K, id, option, same && t.isDate(choice.date) ? choice.date : on, other, note);
      /* The core starts the purchase of a choice of her own afresh each time it is saved. When only her words changed,
         the number she was quoted is still hers, so it goes back through the same door it came in by. */
      const need = same && box && box.evidence === 'quote' && typeof box.value === 'number' ? /^need:([a-z0-9-]+)$/.exec(box.keep.cost) : null;
      if (need && t.obj(t.obj(next.buy)[need[1]]).quote !== box.value) next = G.confirmStepCost(next, K, box.keep.cost, { stepId: id, action: 'quote', amount: box.value, asOf: on });
    }
    if (box && has(fields, 'amount')) { const n = t.amount(fields.amount); if (n !== null) next = G.confirmStepCost(next, K, box.keep.cost, { stepId: id, action: 'quote', amount: n, asOf: on }); }
    return next === plan ? G.normalize(plan) : next;
  }

  /* One answer from a Do and confirm or Keep on file sheet, saved where the field says it is kept. Each line is a write
     the engine already had. */
  function saveField(next, K, id, f, v, on, t) {
    const k = f.keep;
    if (k.with === 'money') { const n = t.amount(v); return n === null ? next : G.confirmStepCost(next, K, k.cost, { stepId: id, action: k.action, amount: n, asOf: on }); }
    if (k.with === 'blank') return G.setBlank(next, K, k.blank, t.words(v, BLANK_MAX));
    if (k.with === 'step') return G.noteStep(next, K, id, typeof v === 'string' ? v : '');
    if (k.with !== 'answer') return next;
    if (f.type === 'pills') { const o = f.options.find(x => x.id === v); return o ? G.saveMilestoneAnswer(next, K, id, k.question, '', { label: f.label, answer: o.label, state: o.state }, on) : next; }
    // A day is kept as words. An empty value takes her day away; anything else that is not a day changes nothing.
    if (f.type === 'day') return t.isDate(v) ? G.saveMilestoneAnswer(next, K, id, k.question, '', { label: f.label, answer: t.longDate(v), state: 'answered' }, on) : v === '' && f.value ? G.clearMilestoneAnswer(next, K, id, k.question, '') : next;
    const text = t.words(v, WORDS_MAX);
    // A note she erased is gone. An empty note that was never written saves nothing.
    return text ? G.saveMilestoneAnswer(next, K, id, k.question, '', { label: f.subject || f.label, answer: text, state: 'answered' }, on) : f.value ? G.clearMilestoneAnswer(next, K, id, k.question, '') : next;
  }

  /* A tap on a Do and confirm sheet. change = { answer, fields }.
       answer   'yes'  it is done: G.setStep. On a purchase step this is kept as her tick, and the step completes when
                       the amount is in (sheet.needs says which)
                'no'   Not yet, or Undo: her own tick comes off. A step her questionnaire, her menu, her records or a
                       purchase completed stays as it is
       fields   { <field id>: value }: pills take an option id, a note or an open line her words, an amount a number,
                a day a date ('' takes the day away)
     The step that checks her records (sheet.auto) takes no change: her records complete it. */
  function confirmSave(plan, K, sheet, id, ch, on, t, input) {
    if (sheet.auto) return G.normalize(plan);
    const fields = t.obj(ch.fields);
    let next = plan;
    if (ch.answer === 'yes' && !sheet.complete && !sheet.ticked) next = G.setStep(next, K, id, true, on);
    else if (ch.answer === 'no' && sheet.ticked && sheet.canUndo) next = G.setStep(next, K, id, false, on);
    sheet.fields.forEach(f => { if (f.type !== 'small' && f.keep.with !== 'order' && has(fields, f.id)) next = saveField(next, K, id, f, fields[f.id], on, t); });
    /* Engine 1.8.55 (audit E-82): the total of an opening order is that order's quote, and her Yes places the order.
       Both are written to the order itself (the write Money uses), so Money still shows one line for it: the same
       total changes nothing, a new one replaces her budget or her earlier quote, and what she paid stays beside it. */
    const yes = ch.answer === 'yes' || (ch.answer === undefined && sheet.answer === 'yes');
    sheet.fields.filter(f => f.type === 'amount' && f.keep.with === 'order').forEach(box => {
      // An order she paid in full keeps the amount she paid: its total is not rewritten from here.
      if (!input || box.keep.settled) return;
      const n = has(fields, box.id) ? t.amount(fields[box.id]) : null;
      const patch = Object.assign({}, n !== null && n !== box.value ? { confirmedPrice: n } : {}, yes && !box.order.placed && (n !== null || box.value !== null) ? { whereStatus: 'ordered' } : {});
      if (Object.keys(patch).length) next = G.updateOpeningInventory(Object.assign({}, input, { progress: next, asOf: on }), box.keep.order, patch);
    });
    return next === plan ? G.normalize(plan) : next;
  }

  /* A tap on a Keep on file sheet. change = { target, stand, date, renew, skip, fields }.
       target   who she is asking, when the record lists people to ask (default: sheet.target)
       stand    'wait'  she asked. With `date`, she checks back that day (a follow-up for that person)
                'done'  it is on file: G.setComply. Every follow-up on this record closes
                'none'  Undo: back to "to confirm" for this person
       date     the day to check back
       renew    the renewal date, once it is on file ('' takes it away)
       skip     true: not part of her setup (the record is set aside and stops counting). false brings it back
       fields   { asked: her note while she waits, note: the record's own note, amount: a number, and what the card asks }
     The record's status, renewal date and note are one record in her plan, so they are written together, once. */
  function fileSave(plan, K, sheet, id, ch, on, t) {
    const target = typeof ch.target === 'string' ? ch.target : sheet.target, view = has(sheet.views, target) ? sheet.views[target] : null;
    if (!view) return G.normalize(plan);
    const fields = t.obj(ch.fields), rec = sheet.record, asked = view.waiting.fields[0] || null, title = view.waiting.title;
    const typed = !!asked && has(fields, ASKED), words = !asked ? '' : typed ? t.words(fields[ASKED], WORDS_MAX) : asked.value;
    let next = plan, status = rec.status, renews = rec.renews, note = rec.note;
    const everyone = Object.keys(sheet.views), waitingElsewhere = everyone.some(at => at !== target && sheet.views[at].stand === 'wait');
    const wordsOf = at => (at === target ? words : t.obj(sheet.views[at].waiting.fields[0]).value || '');
    /* Nothing is left to chase with this person. Her note stays as what she was told; "asked" with no note goes. */
    const close = at => {
      const v = sheet.views[at], w = wordsOf(at);
      v.followUps.forEach(f => { next = G.clearCallback(next, K, id, at, f.question || undefined); });
      if (w && (v.asking || at === target)) next = G.saveMilestoneAnswer(next, K, id, ASKED, at, { label: title, answer: w, state: 'answered' }, on);
      else if (v.asking) next = G.clearMilestoneAnswer(next, K, id, ASKED, at);
    };
    const keep = date => { const v = { label: title, state: 'confirm' }; if (words) v.answer = words; if (date) v.date = date; next = G.saveMilestoneAnswer(next, K, id, ASKED, target, v, on); };

    if (ch.skip === true) {
      status = 'na'; renews = '';
      everyone.forEach(close);
      if (sheet.waits && sheet.startedOn) next = G.startWait(next, K, id, '');
    } else if (ch.skip === false) {
      if (status === 'na') status = 'todo';
    } else if (ch.stand === 'wait') {
      const date = t.isDate(ch.date) ? ch.date : view.check.date;
      status = 'todo'; renews = '';
      if (sheet.waits && !sheet.startedOn) next = G.startWait(next, K, id, on);
      keep(date);                    // with or without a day: she asked, and the sheet keeps saying so
    } else if (ch.stand === 'done') {
      status = 'onfile';
      everyone.forEach(close);       // it is on file, so nothing is left to chase with anyone
    } else if (ch.stand === 'none') {
      status = 'todo'; renews = '';
      close(target);
      if (sheet.waits && sheet.startedOn && !waitingElsewhere) next = G.startWait(next, K, id, '');
    } else if (typed) {
      // Her note while she waits rides on the same "asked". Anywhere else it is simply what she was told.
      if (view.stand === 'wait') keep(view.check.date);
      else if (words) next = G.saveMilestoneAnswer(next, K, id, ASKED, target, { label: title, answer: words, state: 'answered' }, on);
      else if (asked.value) next = G.clearMilestoneAnswer(next, K, id, ASKED, target);
    }
    if (has(ch, 'renew') && status === 'onfile') renews = t.isDate(ch.renew) ? ch.renew : '';
    if (has(fields, 'note') && view.done.fields.some(f => f.id === 'note')) note = t.words(fields.note, RECORD_MAX);
    if (status !== rec.status || renews !== rec.renews || note !== rec.note) next = G.setComply(next, K, id, status, renews, note);
    view.done.fields.concat(t.arr(t.obj(sheet.plan).fields)).forEach(f => { if (f.keep.with !== 'record' && has(fields, f.id)) next = saveField(next, K, id, f, fields[f.id], on, t); });
    return next === plan ? G.normalize(plan) : next;
  }

  /* A tap on a Have or need sheet. change = { target, row, on, fields, done }.
       target   the space she is in, on the tour sheet (default: sheet.target)
       row      the row she tapped. With `on` (true or false) its pill flips. With `fields`, something in its tray:
                { place, spot } on a thing she has, { arrive, paid } on an order, { how, note } on an arrival
       fields   without `row`, the fields under the list: { share } on the tour sheet
       done     true is the filled button when sheet.primary.does is 'done' (G.setStep). false is Undo
     Her opening list is written by G.updateOpeningInventory, the write her inventory screen uses, so her list, Money
     and Today read one thing. That write builds her guide again, so it is given what `guide` was built from: this
     part remembers that for every guide it reads, which is why `guide` is the guide G.build returned and not a copy.
     A space's checks and its note go through G.setSpace. A row that cannot change here (row.tap false) changes nothing. */
  function ownSave(plan, K, guide, sheet, id, ch, on, t) {
    const target = typeof ch.target === 'string' ? ch.target : sheet.target, view = has(sheet.views, target) ? sheet.views[target] : null;
    if (!view) return G.normalize(plan);
    const fields = t.obj(ch.fields), named = typeof ch.row === 'string', row = named ? view.rows.find(r => r.id === ch.row) || null : null;
    if (named && !row) return G.normalize(plan);
    const flip = !!row && row.tap && typeof ch.on === 'boolean' && ch.on !== row.on;
    let next = plan;
    if (ch.done === true && sheet.primary.does === 'done') next = G.setStep(next, K, id, true, on);
    else if (ch.done === false && sheet.canUndo) next = G.setStep(next, K, id, false, on);

    if (sheet.list === 'tour') {
      // A space she has not recorded yet is kept the moment she ticks a check in it or writes its note.
      const blank = t.obj(sheet.suites.find(s => s.id === target)).blank === true;
      if (flip && (ch.on || !blank)) next = G.setSpace(next, target, { has: { [row.id]: ch.on } });
      const share = view.fields.find(f => f.id === 'share');
      if (!row && share && has(fields, 'share')) { const words = t.words(fields.share, share.max); if (words || !blank) next = G.setSpace(next, target, { note: words }); }
      return next === plan ? G.normalize(plan) : next;
    }
    if (!row || row.keep.with !== 'list') return next === plan ? G.normalize(plan) : next;

    const input = BUILT.get(guide);
    if (!input) return next === plan ? G.normalize(plan) : next;
    const write = (p, patch) => G.updateOpeningInventory(Object.assign({}, input, { progress: p, asOf: on }), row.id, patch);
    const need = row.keep.need, buyOf = p => t.obj(t.obj(G.normalize(p).buy)[need]);
    const field = fid => t.arr(t.obj(row.tray).fields).find(f => f.id === fid) || null;

    if (sheet.list === 'have') {
      const place = field('place');
      if (flip) next = ch.on ? write(next, { owned: true, whereStatus: 'at_home' }) : place && place.value === 'provided' ? write(next, { suiteProvides: false }) : write(next, { owned: false, whereStatus: 'still_need' });
      if (place && has(fields, 'place') && fields.place !== place.value && place.options.some(o => o.id === fields.place)) {
        // "Suite provides" is the suite's, written to the suite's own record. Any other place makes it hers again.
        next = fields.place === 'provided' ? write(next, { suiteProvides: true })
          : write(next, Object.assign(place.value === 'provided' ? { suiteProvides: false, owned: true } : {}, { whereStatus: fields.place === 'suite' ? 'in_suite' : 'at_home' }));
      }
      const spot = field('spot');
      if (spot && has(fields, 'spot')) next = write(next, { spot: t.words(fields.spot, spot.max) });
    } else if (sheet.list === 'order') {
      if (flip && ch.on) next = write(next, { whereStatus: 'ordered' });
      else if (flip) {
        /* A tap taken back. An order on a room need is kept by the purchase itself, which does not let an order be
           wiped in one step; it goes back to where it stood before (a quote stays a quote) and, when it held nothing
           else, off her plan. Only an order with no payment gets here (row.tap). */
        if (need) {
          const b = buyOf(next);
          if (b.status === 'ordered') {
            next = G.setBuy(next, K, need, { status: typeof b.quote === 'number' ? 'quoted' : 'researching', eta: '', orderedOn: '' }, on);
            if (typeof b.quote !== 'number' && typeof b.estimate !== 'number' && !b.product && !b.name && !b.ref) next = G.setBuy(next, K, need, { status: 'open' }, on);
          }
        }
        next = write(next, { whereStatus: 'still_need', eta: '' });
      }
      const arrive = field('arrive');
      if (arrive && has(fields, 'arrive')) {
        const picked = arrive.options.find(o => o.id === fields.arrive && o.id !== 'pick'), date = picked ? picked.date : t.isDate(fields.arrive) ? fields.arrive : null;
        if (date !== null && date !== arrive.date) {
          if (need && !date) next = G.setBuy(next, K, need, { status: 'ordered', eta: '' }, on);
          next = write(next, { whereStatus: 'ordered', eta: date });
        }
      }
      const paid = field('paid');
      if (paid && has(fields, 'paid')) {
        const n = t.amount(fields.paid);
        // What she paid for a room need goes where every payment goes (Money, by this step). Anything else on her list keeps its own price.
        if (n !== null) next = need ? G.confirmStepCost(next, K, 'need:' + need, { stepId: id, action: 'paid', amount: n, asOf: on }) : write(next, { confirmedPrice: n, paid: true });
      }
    } else if (sheet.list === 'receive') {
      const how = field('how'), words = field('note');
      // A product that came inside an opening order arrives the way any ordered thing does: the day is kept.
      if (flip && ch.on) next = write(row.inOrder ? write(next, { whereStatus: 'ordered' }) : next, { whereStatus: 'at_home' });
      else if (flip) {
        // "Arrived" taken back: it is on order again, and what she said about how it arrived goes with it.
        if (need && buyOf(next).status === 'received') next = G.setBuy(next, K, need, { status: 'ordered' }, on);
        next = G.editOpeningItem(next, K, row.id, { whereStatus: 'ordered', receivedOn: '' }, on);
        if (how && how.value === 'problem') next = G.clearMilestoneAnswer(next, K, id, how.keep.question, '');
      } else if (how && (has(fields, 'how') || has(fields, 'note'))) {
        const now = has(fields, 'how') ? fields.how : how.value, text = has(fields, 'note') && words ? t.words(fields.note, words.max) : words ? words.value : '';
        const problem = t.obj(how.options.find(o => o.id === 'problem')).label || '';
        if (now === 'problem' && problem) next = G.saveMilestoneAnswer(next, K, id, how.keep.question, '', { label: how.keep.subject, answer: problem + (text ? ': ' + text : ''), state: 'answered' }, on);
        else if (now === 'ok' && how.value === 'problem') next = G.clearMilestoneAnswer(next, K, id, how.keep.question, '');
      }
    }
    return next === plan ? G.normalize(plan) : next;
  }

  G.extend({ id: 'sheet', needs: ['roadmap', 'ledger', 'room'], gives: ['sheet'], validate: validate, read: read, functions: { sheetSave: sheetSave } });
});
