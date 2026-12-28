/* Medspa Milestone guide layer: decisions, dated steps, unlocks, calendar and
   role-based compliance. Pure and deterministic: no clock, storage or network.
   The caller supplies asOf (YYYY-MM-DD). See docs/guided-app-plan.md. */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.MMGuide = api;
  /* The engine's parts (engine/parts/, see docs/contracts/engine-parts.md). Under Node, which is every test and
     script, they are always loaded with the engine, so there is one engine and never a bare one. A page loads the
     compiled copy, /launch-guide-parts.js, right after this file; the server imports the same copy. */
  if (typeof module === 'object' && module.exports && typeof require === 'function') require('../engine/parts/index.js')(api);
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  var VERSION = '1.8.63'; // 1.8.63 (Build 304, plan format 20): the program part (engine/parts/program.js) keeps her place in the 90-day program "Before you're ready" in her plan: her answers as the position of the option she tapped, the modules and confidence challenges she finished, how she uses the bottles she kept, her Day 30, 60 and 90 check-ins, and the posts written with her. What she typed (a post's words, a detail, an email, a price) stays on her device; her online copy carries taps, days and marks only. The curriculum itself is not in the engine. Nothing here reaches her money, menu, road or opening date. Approved by the founder on December 28, 2026 for the test site.
  // 1.8.62 (Build 286, plan format 19): Money remembers how far over her opening budget she was when she reviewed (`over` on the review). It asks when she first goes over, stays quiet once she has reviewed, and asks again only when she is over by at least another 5% of her opening budget. Back within her budget, G.settleReview forgets the amount.
  // 1.8.61 (Build 285): the medical oversight question first, for the founders it applies to. Registering the business and her liability or malpractice insurance now usually come after it (three `after` lines in the guide; a heads up, never a lock), and the question can take a follow-up date while she waits for an answer. No saved data changes.
  // 1.8.60 (Build 284): Money asks once. One review lights Candle 03 and it stays lit. Numbers that move afterwards are `money.review.changed`, a quiet note in Money. Money comes back to Today (`homeJourney.attention`) only when her numbers moved and her plan is over her opening budget (`money.review.stale`, `.over`). No saved data changes: the review record is still { on, rev }.
  // 1.8.59 (Build 282): the order of a few tasks, and one reading of an expired record. A choice may now name what usually comes first (`after`), like a step: furnishing the room follows what the rent includes, measuring follows a visit, payments follow the booking tool. A record on file whose renewal date has passed is open again on My Road and Today, as Service Safety already read it. No saved data changes.
  // 1.8.58 (Build 281, plan format 18): saved task answers and renewals. The facts part (engine/parts/facts.js) keeps named, typed answers per task, with more than one record per task where the guide says so, and sends each answer to its one home: Money (G.setCost, G.payCost, G.setRenewal), the answers the sheets already save (G.saveMilestoneAnswer), a record on file (G.setComply) or its own slice. The ledger keeps what renews under a recurring cost; on a line billed by the year the renewal amounts are the yearly figure and payments stay receipts. The calendar gives one renewal event per renewal, and search finds her saved answers. Older plans read as before.
  // 1.8.57 (Build 279): an area may list steps she can start early (`early`), before the decision that normally brings them. Until that decision brings them they can wait: they hold nothing back and are never late. Digital lists the two domain steps, so picking a web address no longer waits for the email choice (workspace audit, December 14, 2026). Nothing new is saved.
  // 1.8.56 (Build 257): a product she picked in Services and has not put on her menu yet makes its skincare brand's opening order appear in Money, with no figure (inventory part; the founder, December 13, 2026). Nothing new is saved.
  // 1.8.55 (Build 255, audit E-88): an id made from her own words (a part's `ownIds`: an opening order for a brand she named, custom:line-<her words>) leaves her device as a number; G.shareable numbers them in the copy, her saved plan is unchanged. Was 1.8.54: 1.8.54 (Build 250): one opening order per skincare brand (guide.openingOrders, from the inventory part). Every skincare line of her opening vision has one: a skincare brand she picked, the brand of a product she plans to use, or a brand she names herself; she can add one in Money. An order keeps her opening budget (`budget`) and whether she added it (`manual`) on its opening-list record, beside the supplier's quote it already kept; payments toward it are kept by the ledger under its Money line (inv:<record id>). Money counts each order once (the quote, else her budget, else the listed prices of its products when every one has a checkable price, else unknown) and a product in an order has no row of its own unless she owns it or bought it apart. A budget marks nothing ordered, received or owned. A quote, a budget, a payment or an order she added outlives a change in her vision. Money's To open splits Services into Professional skincare and Treatment equipment. Plan format 17. // 1.8.53 (Build 247, ChatGPT's PR #117, reviewed by Claude): calendarProfits also gives breakEvenVisits, openingTotal, openingMissing, openingEstimated, paybackStatus and paybackMonths from the same calendar visits as its profit, and "estimated" now follows only the treatments counted that month. Nothing is saved.
  // 1.8.52 (Build 240): the supplies part (engine/parts/supplies.js): everyday supplies as a checklist of suggestions, with her ticks and the ones she took off kept as ids (plan format 16; the founder approved the saved list for the test site on December 12, 2026). No price, no quantity, no line in Money.
  // 1.8.51 (Build 233): a product passes on `summary` (one plain line of ours for its card, when the library has one) and `usageRole` (backbar when the library does not say), and a product in her collection carries its `focus` too. Nothing is saved and no number changes.
  // 1.8.50: 1.8.50 (Build 227): a treatment can say quick:false, and her menu's Quick add leaves it out unless she already chose it (the founder: LED is an add-on, microdermabrasion makes room for Anti-aging facial). The Services candle (candles part) is lit only while her saved vision is still complete; emptied, it is an ember again (the founder: "all these cards need to be attached to real outcomes"). // 1.8.49 (Build 178): her account with each supplier (Yes, Pending, No) from My Suite › Suppliers, kept as the answer to the first supplier account step's question `account` per supplier (G.setSupplierAccount); a Yes completes that step, nothing new is saved. 1.8.48 (Build 175): Candle 00, My Foundation. Two new Foundation answers, her opening strategy (`strategy`) and what matters most (`priority`), saved as choice ids in plan.ext.foundation with G.setFoundation (plan format unchanged), each field giving its words as `choices`. A new part, direction, gives guide.direction: her treatments in an order that follows those answers and what she can put into opening, each with one reason for Ember and the lowest price on our list for its machine. Nothing is hidden or blocked; nothing new is computed about money (it reads money.left). 1.8.47 (Build 174): 1.8.47 (Build 174): Profits starts on her own expected mix, else 5 visits a week (G.profits .defaultPerWeek), the pace My Menu's payback line starts on. It was break-even + 2, which jumped to 10 a week while a supply cost was missing. 1.8.46 (Build 170): My Decision Log reads a question she marked Need to confirm as "Asked, waiting to hear back", not a reply, and its dates as December 6, 2026 (G.logText). My Menu's per-visit amount toward bills is divided by the exact visits a month (it read $99.98 beside Profits' $100) and says when a supply cost in it is an estimate (G.menuPayback .estimated). Nothing new is saved; plan format 15. Before: 1.8.45 (Build 157): a machine she picked or her menu uses keeps its To open row once the opening inventory exists; a reply she logged keeps an Ask and wait task on Asked with Their reply; the first-order total box is back on Ask about the first order; the sharps arrangement has its monthly cost box. Before: 1.8.44 (Build 156): the pace weighs all the work still open against the days left, cautiously (hands-on minutes at 45 a day, outside waits from her told days or a cautious guess, the longest chain or all her hands-on days, plus a quarter for real life): Behind, On track or Ahead, never On track when it does not fit (connect.roadmap.pace, guide 45). Profits names a treatment not counted yet. 1.8.43 (Build 154): nothing is locked. Her vision is draft until she saves it once, then saved (completionMode 'saved'), and she changes it whenever she wants. Her menu counts (myMenu.counts; completed and locked stay as the same value for older readers) as soon as a treatment is ready, priced and timed, and she adds or removes treatments at any time. G.completeMenu, G.unlockMenu and G.unlockServiceVision change nothing; G.completeServiceVision saves her vision once. Money, Service Safety and Today read her menu as it stands. Old plans keep menuDoneOn and vision_mode; nothing reads them as a lock. Nothing new is saved; plan format 15. 1.8.42 (Build 153): a Content creation group on her opening list (filming phone or camera, phone tripod, video light, phone microphone, overhead phone stand). Each row is optional until she says she has it or will get it: an optional row has no amount, no place and no line in Money. One she keeps is a record like any other (id preset:gear_..., saved under the group 'gear'; the group 'content' is read from the engine), counts in Money under Booking & Opening, and is optional again when she takes it off. A suite never provides these. The estimates wait for a price read on a page that can be checked. Nothing new is saved; plan format 15. 1.8.41: two Have or need rows told the truth badly. A product in her line's order is locked as "In your order" (it read "In your order" beside a "To order" pill). An order's arrival offers "Pick date", lit for a day that is neither Friday; it saves nothing itself. Nothing new is saved; plan format 15. 1.8.40: A record that is on file or set aside no longer lists who she can ask (the sheet came back with the first insurer lit). the Have or need sheets, the last kind, so every task is now a full sheet. A list going down with one tap per row: the room checks that fit her menu, the same checks for each space she visits, what she already owns, what she has ordered and what has arrived. The rows are her opening list, written through G.updateOpeningInventory, so her list, Money and Today read one thing: marking a thing hers takes its estimate out of Money, an order shows on Today the day it arrives, an arrival completes the step that receives it. A tap can be taken back, except an order she has paid for. New, read only: G.previewInventorySummary(guide, knowledge) (her list before it is started) and guide.room.checks (the room checks that fit her menu). Fixed: once her opening list was started, the sheet for placing her first order lost its Order total box and could not be finished. Nothing new is saved; plan format 15. 1.8.39: the Do and confirm and Keep on file sheets. Every step outside the other kinds is now a full sheet: one question with Not yet and Yes, the card of what her plan knows, and what the sheet asks after Yes (pills, a note, one open line, an amount, a day). A purchase step completes when its amount is in. The step that checks her records completes itself from her records (connect.roadmap.recordsStep, completionSource 'records'), read each time and never saved. Every record is a full sheet: where it stands, who she is asking with a view for each insurer, the day to check back, the renewal date, her note, and Not part of my setup. G.sheetSave takes { answer, fields } for a step and { target, stand, date, renew, skip, fields } for a record, made of G.setStep, G.setBlank, G.noteStep, G.setComply and the writes it already used. Connect payments (step:booking-pay) is a ninth Ask and wait sheet. sheet.before carries a short name for chips. An amount box says `per` (a yearly bill is asked for by the year), shows this task's own payment where two tasks pay into one line, and says when a quote is one total for a shared line. Nothing new is saved; FORMAT stays 15. 1.8.38 (Build 145): the Choose sheets. For every decision guide.sheet.tasks[id] is now a full sheet made from the decision itself: the options the core shows her with one line and the published price each, the one the guide suggests and why, the line under the options with the day the prices were read, her choice, what it put on her plan (the step she can start first is named as next), and the fields that follow a choice. G.sheetSave takes { pick, fields } for a decision and is made of G.choose, G.reopenDecision and G.confirmStepCost. An amount box on any sheet now carries her own number only in `value`; a listed price, an estimate or a quote where the box asks what she paid is `est` with a `hint`. Nothing new is saved; FORMAT stays 15. 1.8.37 (Build 144): one sheet per task. The sheet part gives guide.sheet: the kind of every task (Ask and wait, Choose, Do and confirm, Have or need, Keep on file), what her plan fills in, the steps before it, the Money lines it feeds and the true sentence after each tap, complete for the eight Ask and wait tasks. G.sheetSave(plan, knowledge, guide, taskId, change, asOf) is its one write and is made only of writes the engine already had. G.clearMilestoneAnswer takes away one answer she erased. A note changing under "Need to confirm" no longer adds a second line to her log. Nothing new is saved; FORMAT stays 15. 1.8.36 (Build 142): Today shows one card. guide.today.size is 1 (it was 3) and G.todayCards gives the one card to show: her pick, or Ember's first; `next` is what follows it. Nothing saved changes. 1.8.35 (Build 140): her brand colours. G.setBrandColors(plan, knowledge, colors) saves up to six colour codes (plan format 15), and guide.brand gives them back with the looks the guide already offers and what she decided about her logo. The logo file is never in the plan: it stays on her device. Nothing else changes. 1.8.34 (Build 136): her actual opening day. G.markPracticeOpen(plan, knowledge, day) saves the day she opened (plan format 14) and guide.practiceOpening gives it back with the date she planned for, which it never changes, and whether every step is resolved. 1.8.33 (Build 135): one next step for every screen. guide.homeJourney.next says what comes next (a planning chapter in the candle card's words, a launch chapter with its next step, or the Blueprint when all seven are lit), and each chapter that is not lit carries the same as `now`. G.journeyChapter gives a launch chapter's steps in four groups (ready, waiting, later, done), a later step naming the step it waits for. guide.today.rows says when none of Today's three rows has anything of hers to say, with one line to show in their place. Nothing new is saved; FORMAT stays 13. 1.8.32 (Build 132): she can say "Suite provides" on her opening list. It is written to the record of the suite she chose, so her list, the suite record and Money read one list (G.updateOpeningInventory with `suiteProvides`; `suiteOption` and `suite` on the inventory summary). She can type where she keeps an item (`spot`, plan format 13): her words, kept on her device and out of the copy that leaves it. A treatment she opens with that uses a Face Reality product brings the certification step once, whether or not she recorded the line; a treatment she is Considering or keeping For later no longer answers the skincare question (`opening` on an offering). 1.8.31 (Build 128): estimates for the gear on her opening list come from the research library, each read on its own page: towel warmer, facial steamer and covered trash can have one now, and the two bed types take theirs from the library records, so no amount is written in engine code. The speaker has none until a page that can be checked shows its price. A room item is named the same everywhere (Treatment trolley, Linens and covers). When a treatment on her menu uses skincare products, the question "Which skincare line will you start with?" and the step "List the products you will use first" are answered by her menu (completionSource 'menu', answeredBy), read each time and never saved. The inventory summary also gives `unpriced` and `bedTypes`. Nothing new is saved; FORMAT stays 12. 1.8.30 (Build 126): one list for the room. Task lighting and closed storage are on her opening essentials, so every room need is, and Money keeps their estimates. A suite can provide any gear on that list, the four with no need of their own included. What her suite provides is never charged, whatever estimate or bed type she had picked before. An order for her whole skincare line covers its products. A sealed menu she reopens keeps its Service Safety binder while she edits. 1.8.28 and 1.8.29 (Builds 124 and 125, ChatGPT): the opening inventory part (plan format 12), an answer kept per milestone question, and the Service Safety binder on Today. 1.8.27 (Build 123): the suite record. A suite keeps its address, the person she deals with, the room items it provides and where its sink is (plan format 11). A room item the suite she chose provides is nothing to buy: it reads as provided on her list, in Money and in her purchase steps, and comes back to her list if she chooses another suite. What she owns or already ordered is never changed by a suite. A sink she pays to install is a one-time cost with no number until she has a quote. 1.8.26 (Build 121): chapters 06 Vendors & Backbar and 07 Booking & Opening (the tile ids do not change, so every saved answer, follow-up and Money link stays where it was), the three rows on Today (guide.today.shortcuts), Ember's sentence for a card (G.todayEmber) and what a candle shows when tapped (G.journeyChapter). 1.8.25 (Build 120): the today part, up to three cards on Today and what she can swap one for, and a delivery event on the calendar for an order she is waiting on. 1.8.24 (Sprint 2): questions inside a task, answered one at a time for one suite; laundry, sink, utilities and facility license each keep their own answer and status, a follow-up can be about one question ("<task>#<question>@<suite>"), plan format 10. 1.8.23 (Build 116): follow-ups per task and party, suite terms into Money with a preview and kept conflicts, My Decision Log, plan format 9 (PR 76 with Claude). 1.8.22: the room part (engine/parts/room.js) gives guide.room, what to ask in each of the six Space & Room tasks from her opening menu, her suites, her Money lines and her earlier answers, each topic once; G.roomTaskGuide moves there (Build 115). 1.8.21: G.roomTaskGuide in the core (PR 75, ChatGPT). 1.8.20: G.calendarProfits projects her Profits plan onto the working days of a calendar month (Day, Week and Month are views of one plan; Build 111, ChatGPT). 1.8.19: Profits takes patients per treatment (perTreatment) and gives each treatment its whole patients a week and its month. 1.8.18: an add-on can take zero extra minutes during a visit. 1.8.17: all selected visits count toward projected revenue and time, annual bills keep their billed amount, and her own cost wins over a library default. 1.8.16: G.visitPreview, what one visit of a treatment she is still pricing leaves after supplies and per hour (the Add a service sheet, Build 105), read from money.supplyBasis. 1.8.15: a machine she picked in Services is counted in To open once a treatment on her menu uses it (the device rule, Build 103), at its listed price with its source; money.board lines say what they are (item) and Services in To open splits per treatment (parts). 1.8.14: an owned Money line says where it was said (ownedFrom: answers, services or you), and G.unownNeed takes back "I own this". 1.8.13: Money's owned lines are one group, "You already own", From Services first, a line says if she can mark it owned, and Profits' default weekly patients stays within 0 to 40. 1.8.12: search (the search part, G.search), one box that finds every place a thing touches her plan. 1.8.11: live draft numbers while she edits her menu (money.visit.draft; the review still waits for the lock), and money.neededFor. 1.8.10: examples that are not hers (one advertised rent, another brand's kit) are comparisons beside her totals, never in them (E-64). 1.8.8: launch chapter numbers and labels come from guide content. 1.8.7: a locked treatment with a known contribution qualifies for Money review. 1.8.6: her Money review survives opening a finished menu (paused, not changed), a chapter's ember is work scheduled for any week, and the reopened flag is cleared when she completes her menu again. 1.8.5: the seven chapters on Today (homeJourney, in the candles part) and the flag an explicit menu unlock leaves. 1.8.4: the candle she is on, and the words for Today's candle card (the candles part). 1.8.3: verified cost and menu readings; 1.8.2: Service Safety in two parts, habits by service and credentials listed once (the safety part). 1.8.1: a finished step no longer hides what usually comes before the work after it (the roadmap part). Earlier note: Plan format 6: her own product says its brand, type, description and her price, and sits beside that brand's products (founder, December 2, 2026).
  var DEFAULT_SPAN = 84; // twelve weeks when she has not set an opening date
  var AREA_PACE_DAYS = 14; // how long one open candle usually takes, for the honest read of her opening date (companion.js says "about two weeks each")
  var arr = function (v) { return Array.isArray(v) ? v : []; };
  var obj = function (v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
  var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o || {}, k); };
  var safeKey = function (k) { return typeof k === 'string' && /^[a-z][a-z0-9:_-]{0,60}$/.test(k); };

  function isDate(v) {
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
    var t = Date.parse(v + 'T12:00:00Z');
    return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === v;
  }
  function addDays(date, n) { var d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function daysBetween(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000); }
  function weekday(date) { return new Date(date + 'T12:00:00Z').getUTCDay(); }

  var ICONS = ['face', 'needle', 'syringe', 'bolt', 'body', 'scale', 'calculator', 'door', 'building', 'type', 'pen', 'bed', 'boxes', 'bottle'];
  var BRAND_LOGOS = ['google', 'microsoft', 'ar', 'gg', 'square'];

  var STATE_KINDS = ['nursing_board', 'medical_board', 'cosmetology_board', 'licensing', 'business', 'medspa', 'salon'];
  var BOARD_KIND = { np: 'nursing_board', rn: 'nursing_board', md: 'medical_board', pa: 'medical_board', esthetician: 'cosmetology_board' };

  /* The three checks on each service, and where she places it. */
  var MENU = { scope: ['yes', 'unsure', 'no'], ready: ['yes', 'training', 'no'], afford: ['yes', 'tight', 'no'], place: ['now', 'later'] };
  /* Candle 01, her opening services. What she intends is kept apart from what is confirmed:
     a service can be in her opening vision while its requirements are still open. */
  var INTENTS = ['open', 'considering', 'later'];
  var SYSTEMS = ['own', 'later', 'other'];
  var RANK = { later: 0, considering: 1, open: 2 };
  /* A listed price is trusted for this many days after it was read on its page. After that it is
     still shown and still counted in her plan, and marked to check again. The monthly audit uses the same number. */
  var FRESH_DAYS = 31;
  var OFFER_KINDS = ['sample', 'bundle', 'kit', 'training', 'program', 'line', 'consumable', 'accessory', 'item'];
  /* An individual product she would stock says what it is and what it is for. Its number, when it has one, is a retail
     reference price unless the library read a professional one; it is never counted in her money (V3 contract, Rule M). */
  var CATEGORIES = ['cleanser', 'exfoliant', 'mask', 'serum', 'moisturiser', 'spf', 'treatment', 'tool', 'kit', 'consumable', 'program', 'activator'];
  /* Where she finds a product while browsing: its category first, and any other the maker gives it (a mask that is an enzyme). */
  var TAGS = CATEGORIES.concat(['enzyme']);
  /* What a price is, in the words she sees. A login price and a quote have no number: the amount stays unknown. */
  var PRICE_LABELS = { own: 'Your price', account: 'Professional login for pricing', retail: 'Retail price', regular: 'Listed price', wholesale: 'Professional price', promo: 'Promotional price', financing: 'Financing terms', quote: 'Request a quote', unknown: 'Price to confirm' };
  var SHELVES = { skincare: ['skincare', 'supplies'], technology: ['device'] };
  /* Public menu prices. A range is only shown from MIN_EXAMPLES menus of the same kind of visit.
     A starting price is only suggested from SUGGEST_MENUS menus across SUGGEST_STATES states.
     Below that the evidence is too thin to put a number in front of her. */
  var MIN_EXAMPLES = 3, SUGGEST_MENUS = 8, SUGGEST_STATES = 3;

  function emptyProgress() { return { v: 1, startedOn: '', openingDate: '', blanks: {}, decisions: {}, steps: {}, comply: {}, opened: {}, setup: {}, menu: {}, buy: {}, capital: null, lit: {}, log: [], compare: {}, spaces: [], vision: {}, prices: {}, prefer: {}, collect: {}, offerings: [] }; }

  /* The format of a saved plan, as a level. 1: everything up to engine 1.7.4. 2: planning lines and her own
     estimates. A plan carries the lowest level that can read all of it, in `v`. Every new saved field raises
     FORMAT, and an engine that meets a plan above its own level changes nothing in it: it cannot know what it
     would be throwing away. It still reads what it understands and says the plan is newer (`newerPlan`). */
  var FORMAT = 20; // 20: her place in the 90-day program (`ext.program`, the program part; 1.8.63, Build 304). A plan is level 20 only once she has started the program; every other plan keeps its level and reads as before. Approved by the founder on December 28, 2026 for the test site. // 19: how far over her opening budget she was at her Money review (`ext.visit.review.over`, dollars; 1.8.62, Build 286). A plan is level 19 only while that amount is kept; every other plan keeps its level and reads as before. Approved by the founder on December 15, 2026 for the test site. // 18: saved task answers and renewals (1.8.58, Build 281): the facts part's slice (`ext.facts`: named answers per task, more than one record per task) and `renewals` on a recurring cost in the ledger. A plan is level 18 only once she has saved one of these; every older plan keeps its level and reads as before. Approved by the founder on December 14, 2026 for the test site. // 17: her opening orders (1.8.54, Build 250): an opening budget (`budget`) and `manual` on an order's opening-list record, an order she named herself (custom:line-<her words>), and payments toward an order kept by the ledger under inv:<record id>. A plan is level 17 only once she has given one of these. Approved by the founder on December 13, 2026 for the test site. // 16: 16: her everyday supplies: the suggestions she ticked and the ones she took off, as fixed ids kept by the supplies part (1.8.52, Build 240). A plan is level 16 only once she has ticked or removed one. Staging only until the founder approves it for the app.
  // 15: her brand colours (`colors` kept by the brand part; 1.8.35, Build 140): colour codes only, never her words. A plan is level 15 only once she has picked one. Staging only until the founder approves it for the app. 14: her actual opening day (`openedOn` kept by the candles part; 1.8.34, Build 136), apart from the date she planned for. A plan is level 14 only once she has marked her practice open. Staging only until the founder approves it for the app. 13: where she keeps an opening item, in her own words (`spot` on an inventory record; 1.8.32, Build 132). Her words stay on her device. A plan is level 13 only once she has typed one. Staging only until the founder approves it.
   // 12: opening inventory source records and preset dismissals.
   // 12 also stores individual milestone answers. Level 11 preserves suite details.
  // 11: a suite's address and the person she deals with there (her words: they stay on her device), the room items it provides, where its sink is and whether access is confirmed (1.8.27, Build 123). Staging only until the founder approves it.
   // 10: a suite's utilities (and their monthly rate), its facility-license answer, "Need to confirm" kept per question, and follow-ups and replies about one question of a task (1.8.24, Sprint 2). Staging only until the founder approves it.
  // 9: 9: a suite's laundry, sink, deposit, terms date and the day she passed on it, a decision's detail, and follow-ups and replies kept per task and party (1.8.23, Build 116; docs/contracts/connected-engine.md, 15). Staging only until the founder approves it.
  // 8: what an installed part keeps for her, under `ext` (1.8.0, the connected engine; approved by the founder on December 3, 2026).
  // 3: her approach on a service, and her collection (1.7.15). 4: her offerings (1.7.16). Both approved by the founder on December 1, 2026.
  // 5: optional upgrades on an offering, bundles, and "Done with menu" (1.7.22), asked for by the founder on December 2, 2026 (docs/contracts/my-menu.md, 8).
  // 6: what she says about her own product (1.7.24): its brand, type, description and her price (docs/contracts/my-menu.md, 9).
  /* ---------- Parts (1.8.0) ----------
     A part is one self-contained piece of the engine: it may keep a small slice of her plan, add reads to the
     guide, check its own knowledge, and offer writes and questions. It is installed with G.extend(part) and
     lives in its own file under engine/parts/. There is still one engine, one plan and one build: a part is a
     boundary in the code, never a second engine. How to write one: docs/contracts/engine-parts.md.

     What a part may define (all optional except id):
       id        its name, and the key of its slice in her saved plan: plan.ext[id]
       needs     ids of parts that must be installed before it (it reads what they gave)
       gives     the guide fields it adds, for the record and for the test that no two parts give the same one
       clean     (rawSlice, tools) -> slice. Validates everything it saves. Whatever it returns is all that is kept
       share     (slice, tools) -> slice. What may leave her device. Her own words never do
       validate  (knowledge, check, tools). Adds to check.errors when its knowledge is wrong
       read      (c, guide, tools). Adds its fields to the guide. Pure: no clock, storage or network
       commands  { name: fn(ctx, ...args) }. Writes. Each becomes G.name(plan, knowledge, ...args) and returns a new plan
       questions { name: fn(guide, options, tools) }. Reads that take an argument. Each becomes G.name(input, options)
       functions { name: fn }. Added to the engine as they are. For a write that is made of other writes (it calls
                 G.setBuy or the part's own commands), so it never touches her plan except through them.
                 The same helpers are at G.tools
     A part that throws while reading never takes the app down: the guide is returned without its fields, and
     guide.parts.errors says which part failed. The tests require that list to be empty. */
  var PARTS = [], PART_BY_ID = Object.create(null), api = null;
  var partKey = function (k) { return typeof k === 'string' && /^[a-z][a-z0-9-]{1,30}$/.test(k); };
  function newer(raw) {
    var r = obj(raw);
    if (Number.isInteger(r.v) && r.v > FORMAT) return true;
    // A slice kept by a part this copy of the engine does not have is information it cannot read: the same safeguard.
    var ext = obj(r.ext);
    return Object.keys(ext).some(function (id) { return partKey(id) && !PART_BY_ID[id] && ext[id] && typeof ext[id] === 'object'; });
  }
  function untouched(raw) { return JSON.parse(JSON.stringify(raw)); }
  var OWN_FIELDS = ['brand', 'brandName', 'category', 'tags', 'about', 'amount'];
  function level(p) {
    var road = obj(obj(p.ext).roadmap), kept = obj(obj(obj(p.ext).inventory).records);
    var ledgerCosts = obj(obj(obj(p.ext).ledger).costs);
    if (obj(p.ext).program) return 20;
    if (own(obj(obj(p.ext).visit).review, 'over')) return 19;
    if (obj(p.ext).facts || Object.keys(ledgerCosts).some(function (id) { return arr(obj(ledgerCosts[id]).renewals).length > 0; })) return 18;
    if (Object.keys(kept).some(function (id) { return own(obj(kept[id]), 'budget') || obj(kept[id]).manual === true; }) || Object.keys(obj(obj(obj(p.ext).ledger).costs)).some(function (id) { return id.indexOf('inv:') === 0; })) return 17;
    if (obj(p.ext).supplies) return 16;
    if (arr(obj(obj(p.ext).brand).colors).length) return 15;
    if (isDate(obj(obj(p.ext).candles).openedOn)) return 14;
    if (Object.keys(kept).some(function (id) { return !!obj(kept[id]).spot; })) return 13;
    if (obj(p.ext).inventory) return 12;
    if (own(road,'questionAnswers')) return 12;
    if (p.spaces.some(function (sp) { return !!sp.address || !!sp.contact || arr(sp.provides).length > 0 || !!sp.sinkAt || !!sp.sinkAccess; })) return 11;
    if (p.spaces.some(function (sp) { return own(sp, 'utilities') || own(sp, 'license') || sp.laundry === 'confirm' || sp.sinkCost === 'confirm'; }) || Object.keys(obj(road.callbacks)).some(function (k) { return k.indexOf('#') >= 0; }) || arr(road.replyLog).some(function (e) { return own(e, 'question'); })) return 10;
    if (p.spaces.some(function (sp) { return ['laundry', 'laundryRate', 'loadsPerMonth', 'sinkCost', 'termsOn', 'deposit', 'passedOn'].some(function (f) { return own(sp, f); }); }) || Object.keys(p.decisions).some(function (k) { return own(p.decisions[k], 'detail'); }) || own(road, 'callbacks') || own(road, 'replyLog')) return 9;
    if (p.ext && Object.keys(p.ext).length) return 8;
    if (p.offerings.some(function(o) { return o.seriesVisits || o.customExtras || own(o,"sharedExtras") || arr(o.upgrades).some(function(u){ return own(u,"minutes"); }); })) return 7;
    if (Object.keys(p.collect).some(function (id) { return OWN_FIELDS.some(function (f) { return own(p.collect[id], f); }); })) return 6;
    if (p.vision.menuDoneOn || p.offerings.some(function (o) { return o.kind === 'bundle' || arr(o.upgrades).length > 0; })) return 5;
    if (p.offerings.length) return 4;
    if (Object.keys(p.collect).length || Object.keys(p.menu).some(function (k) { return arr(p.menu[k].approaches).length > 0; })) return 3;
    return Object.keys(p.buy).some(function (k) { return k.indexOf('plan:') === 0 || own(p.buy[k], 'estimate'); }) ? 2 : 1;
  }
  /* What she may say about a product in her collection. A product is never bought here: planned means she means to. */
  var COLLECT_STATES = ['interested', 'planned', 'later'];
  var productKey = function (k) { return typeof k === 'string' && /^prod:[a-z0-9][a-z0-9-]{0,50}$/.test(k); };
  var customKey = function (k) { return typeof k === 'string' && /^my:[1-9][0-9]{0,3}$/.test(k); };
  /* Format 6: what she says about her own product, so it can sit beside the catalog's. The brand it belongs to (one of
     ours by id, or a name in her words, never both), its type and where else it is found (as a catalog product's
     category and tags), a description in her words, and what she pays for it. Every one is optional, and none of them
     reaches her money: her price here is a note on her product, not a purchase. */
  var brandKey = function (k) { return typeof k === 'string' && /^brand:[a-z0-9][a-z0-9-]{0,50}$/.test(k); };
  function ownDetails(src, out) {
    src = obj(src);
    if (brandKey(src.brand)) out.brand = src.brand; else { var bn = words(src.brandName, 40); if (bn) out.brandName = bn; }
    if (CATEGORIES.indexOf(src.category) >= 0) {
      out.category = src.category;
      var tags = []; arr(src.tags).forEach(function (t) { if (TAGS.indexOf(t) >= 0 && t !== src.category && tags.indexOf(t) < 0 && tags.length < 3) tags.push(t); });
      if (tags.length) out.tags = tags;
    }
    var ab = words(src.about, 160); if (ab) out.about = ab;
    var a = amount(src.amount); if (a !== null && a > 0 && a <= 100000) out.amount = a;
    return out;
  }
  /* What clients will book, in her words: a treatment, an enhancement to one, a bundle (one appointment: one treatment with
     enhancements or its optional upgrades, sold as one), or a package (several visits sold together). A package never holds a
     package, and a bundle holds only one treatment and enhancements, so nothing can contain itself. */
  var OFFERING_KINDS = ['treatment', 'enhancement', 'bundle', 'package'], OFFERING_STATUS = ['draft', 'ready'];
  var offeringKey = function (k) { return typeof k === 'string' && /^off:[1-9][0-9]{0,3}$/.test(k); };
  var usesKey = function (k) { return productKey(k) || customKey(k) || (typeof k === 'string' && /^MMV-\d{3}$/.test(k)); };
  /* The next number for her own entries, or for her offerings. A number stays taken while anything in her plan still
     points at it (a facial that used a removed product, a package that included a removed treatment), so a new item
     can never silently take a deleted item's place. Nothing new is saved for this: the references themselves hold it. */
  function nextNumber(p, prefix) {
    var n = 0, note = function (id) { if (typeof id === 'string' && id.indexOf(prefix) === 0) n = Math.max(n, Number(id.slice(prefix.length)) || 0); };
    Object.keys(p.collect).forEach(note);
    p.offerings.forEach(function (o) { note(o.id); arr(o.uses).forEach(note); arr(o.includes).forEach(function (e) { note(e.offering); arr(e.with).forEach(note); }); });
    return n + 1;
  }
  function normalize(raw) { if (newer(raw)) return untouched(raw); var p = clean(raw); p.v = level(p); return p; }
  /* Format 5: the optional upgrades of one offering. Each names one of its uses, once, with her price for it (or none yet)
     and a short name in her words; they are kept in the order of the uses, so the order she gave the products holds. */
  // Optional format-7 fields. Existing plans retain their lowest compatible version.
  function menuDetails(out, input) {
    if (out.kind !== 'treatment') return;
    if (own(input,'seriesVisits')) {
      delete out.seriesVisits;
      if (Number.isInteger(input.seriesVisits) && input.seriesVisits >= 2 && input.seriesVisits <= 20) out.seriesVisits = input.seriesVisits;
    }
    if (own(input,'sharedExtras')) { delete out.sharedExtras; if (typeof input.sharedExtras === 'boolean') out.sharedExtras = input.sharedExtras; }
    if (own(input,'customExtras')) {
      var extras = [];
      arr(input.customExtras).slice(0,24).forEach(function(extra) {
        if (!extra || !words(extra.name,40)) return;
        var row = {name:words(extra.name,40)}, price = amount(extra.amount);
        if (price !== null) row.amount = price;
        if (Number.isInteger(extra.minutes) && extra.minutes >= 0 && extra.minutes <= 600) row.minutes = extra.minutes;
        extras.push(row);
      });
      delete out.customExtras;
      if (extras.length) out.customExtras = extras;
    }
  }
  function cleanUpgrades(list, uses) {
    var byUse = Object.create(null);
    arr(list).forEach(function (x) { var u = obj(x); if (arr(uses).indexOf(u.use) < 0 || byUse[u.use]) return; var e = { use: u.use }, a = amount(u.amount), nm = words(u.name, 40); if (a !== null) e.amount = a; if (nm) e.name = nm; if (Number.isInteger(u.minutes) && u.minutes >= 0 && u.minutes <= 600) e.minutes = u.minutes; byUse[u.use] = e; });
    return arr(uses).filter(function (u) { return byUse[u]; }).map(function (u) { return byUse[u]; });
  }
  /* Everything an offering may use: her collection, the products and machines of her preferences, the machines she is
     comparing, and a machine she bought or plans to. */
  function plannerIds(p) {
    var inPlanner = Object.create(null);
    Object.keys(p.collect).forEach(function (id) { inPlanner[id] = true; });
    Object.keys(p.prefer).forEach(function (key) { arr(p.prefer[key].offers).forEach(function (id) { inPlanner[id] = true; }); arr(p.prefer[key].systems).forEach(function (id) { inPlanner[id] = true; }); });
    Object.keys(p.compare).forEach(function (need) { Object.keys(p.compare[need]).forEach(function (id) { inPlanner[id] = true; }); });
    Object.keys(p.buy).forEach(function (need) { var b = p.buy[need]; if (b && b.product && b.product !== 'other') inPlanner[b.product] = true; });
    return inPlanner;
  }
  /* The device need a machine of the catalog answers for one service, as discovery finds it. */
  function deviceNeedFor(k, serviceId, id) {
    var r = arr(obj(k.catalog).records).find(function (x) { return x.id === id; }); if (!r) return null;
    return arr(k.needs).find(function (n) { return n.group === 'devices' && arr(n.services).indexOf(serviceId) >= 0 && arr(n.cats).indexOf(r.category) >= 0; }) || null;
  }

  /* Keep only well-formed saved progress. Unknown or malformed entries are dropped, never trusted. */
  function clean(raw) {
    var p = emptyProgress(), r = obj(raw);
    if (isDate(r.startedOn)) p.startedOn = r.startedOn;
    if (isDate(r.openingDate)) p.openingDate = r.openingDate;
    Object.keys(obj(r.blanks)).slice(0, 40).forEach(function (k) { var v = r.blanks[k]; if (safeKey(k) && typeof v === 'string' && v.length <= 80) p.blanks[k] = v; });
    Object.keys(obj(r.decisions)).slice(0, 80).forEach(function (k) {
      var d = obj(r.decisions[k]);
      if (!safeKey(k) || !safeKey(d.option)) return;
      p.decisions[k] = { option: d.option, date: isDate(d.date) ? d.date : '' };
      if (typeof d.detail==='string' && d.detail.trim()) p.decisions[k].detail=words(d.detail,120);
      if (typeof d.other === 'string' && d.other.trim()) p.decisions[k].other = d.other.trim().slice(0, 80);
    });
    Object.keys(obj(r.steps)).slice(0, 300).forEach(function (k) {
      var s = obj(r.steps[k]);
      if (!safeKey(k)) return;
      var out = {};
      if (typeof s.done === 'boolean') out.done = s.done;
      if (isDate(s.due)) out.due = s.due;
      if (isDate(s.date)) out.date = s.date;
      var note = words(s.note, 300); if (note) out.note = note;
      if (typeof s.who === 'string' && s.who.replace(/[\u0000-\u001f\u007f<>]/g, '').trim()) out.who = s.who.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 50);
      if (Object.keys(out).length) p.steps[k] = out;
    });
    Object.keys(obj(r.comply)).slice(0, 80).forEach(function (k) {
      var c = obj(r.comply[k]);
      if (!safeKey(k)) return;
      var out = { status: ['onfile', 'na'].indexOf(c.status) >= 0 ? c.status : 'todo' };
      if (isDate(c.renews)) out.renews = c.renews;
      if (typeof c.note === 'string' && c.note.trim()) out.note = c.note.trim().slice(0, 120);
      p.comply[k] = out;
    });
    Object.keys(obj(r.opened)).slice(0, 40).forEach(function (k) { if (safeKey(k) && isDate(r.opened[k])) p.opened[k] = r.opened[k]; });
    Object.keys(obj(r.setup)).slice(0, 40).forEach(function (k) { if (safeKey(k) && r.setup[k] === true) p.setup[k] = true; });
    Object.keys(obj(r.menu)).slice(0, 20).forEach(function (k) {
      var m = obj(r.menu[k]), out = {};
      if (!safeKey(k)) return;
      Object.keys(MENU).forEach(function (field) { if (MENU[field].indexOf(m[field]) >= 0) out[field] = m[field]; });
      // A service she took off her menu keeps the three checks she answered, so adding it back never asks again.
      if (m.removed === true) { var gone = { removed: true }; ['scope', 'ready', 'afford'].forEach(function (field) { if (out[field]) gone[field] = out[field]; }); p.menu[k] = gone; return; }
      if (INTENTS.indexOf(m.intent) >= 0) out.intent = m.intent;
      if (m.added === true) out.added = true;
      var picked = arr(m.treatments).filter(function (t, i, all) { return safeKey(t) && all.indexOf(t) === i; }).slice(0, 12);
      if (picked.length) out.treatments = picked;
      var ti = {}; Object.keys(obj(m.tIntent)).forEach(function (t) { if (picked.indexOf(t) >= 0 && INTENTS.indexOf(m.tIntent[t]) >= 0) ti[t] = m.tIntent[t]; });
      if (Object.keys(ti).length) out.tIntent = ti;
      // How she means to deliver this service: approach ids as the guide declares them, checked again against the knowledge on use.
      var ap = arr(m.approaches).filter(function (a, i, all) { return typeof a === 'string' && /^[a-z][a-z-]{1,30}$/.test(a) && all.indexOf(a) === i; }).slice(0, 4);
      if (ap.length) out.approaches = ap;
      if (Object.keys(out).length) p.menu[k] = out;
    });
    var v = obj(r.vision);
    if (isDate(v.savedOn)) { p.vision.savedOn = v.savedOn; if (isDate(v.revisedOn) && v.revisedOn >= v.savedOn) p.vision.revisedOn = v.revisedOn; }
    if (safeKey(v.kit)) p.vision.kit = v.kit;
    if (v.path === 'know' || v.path === 'discover') p.vision.path = v.path;
    // "Done with menu" (format 5): the day she said her menu was complete. Unlocking removes it.
    if (isDate(v.menuDoneOn)) p.vision.menuDoneOn = v.menuDoneOn;
    /* What she is drawn to, by group (a need or a treatment), with an optional choice of its own for
       one treatment. Ids only, plus one line in her own words. */
    Object.keys(obj(r.prefer)).slice(0, 40).forEach(function (key) {
      var x = obj(r.prefer[key]), out = {}, list = function (v, re, max) { return arr(v).filter(function (b, i, all) { return typeof b === 'string' && re.test(b) && all.indexOf(b) === i; }).slice(0, max); };
      if (!safeKey(key)) return;
      var b = list(x.brands, /^brand:[a-z0-9-]{1,50}$/, 8), o = list(x.offers, /^prod:[a-z0-9-]{1,50}$/, 12), sy = list(x.systems, /^MMV-\d{3}$/, 6), other = words(x.other, 60);
      if (b.length) out.brands = b; if (o.length) out.offers = o; if (sy.length) out.systems = sy; if (other) out.other = other;
      if (x.later === true) out.later = true; if (x.owned === true) out.owned = true; if (x.own === true) out.own = true;
      if (Object.keys(out).length) p.prefer[key] = out;
    });
    // Before chemical peels had a brand shelf, her own name and "later" choice used the service key.
    if (p.prefer.peels) {
      p.prefer['peel-stock'] = Object.assign({}, p.prefer.peels, p.prefer['peel-stock']);
      delete p.prefer.peels;
    }
    // What she plans to charge. Her numbers only: nothing here is suggested by us.
    Object.keys(obj(r.prices)).slice(0, 30).forEach(function (key) {
      var x = obj(r.prices[key]), a = amount(x.amount), mins = minutes(x.minutes), out = {};
      if (!safeKey(key) || (a === null && mins === null)) return;
      if (a !== null) out.amount = a; if (mins !== null) out.minutes = mins; if (isDate(x.setOn)) out.setOn = x.setOn;
      p.prices[key] = out;
    });
    Object.keys(obj(r.buy)).slice(0, 60).forEach(function (k) { var b = safeKey(k) ? cleanBuy(r.buy[k]) : null; if (b) p.buy[k] = b; });
    /* Her collection: products she gathered while discovering, by library id or her own entry. The day, her state,
       the service it is for, and, for her own entry, its name in her words. Equipment never lives here. */
    Object.keys(obj(r.collect)).slice(0, 120).forEach(function (id) {
      var c = obj(r.collect[id]), out = {};
      if (!(productKey(id) || customKey(id)) || !isDate(c.on) || COLLECT_STATES.indexOf(c.state) < 0 || !safeKey(c.service)) return;
      out.on = c.on; out.state = c.state; out.service = c.service;
      if (customKey(id)) { var nm = words(c.name, 60); if (nm) out.name = nm; ownDetails(c, out); }
      p.collect[id] = out;
    });
    /* Her offerings. Ids only, her name in her words, her price and length, and what each one uses or includes. */
    var offIds = Object.create(null);
    arr(r.offerings).slice(0, 24).forEach(function (x) {
      var o = obj(x), out = {};
      if (!offeringKey(o.id) || offIds[o.id] || !safeKey(o.service) || OFFERING_KINDS.indexOf(o.kind) < 0 || !isDate(o.on)) return;
      offIds[o.id] = true; out.id = o.id; out.service = o.service; out.kind = o.kind; out.on = o.on;
      var nm = words(o.name, 60); if (nm) out.name = nm;
      var ap = arr(o.approaches).filter(function (a, i, all) { return typeof a === 'string' && /^[a-z][a-z-]{1,30}$/.test(a) && all.indexOf(a) === i; }).slice(0, 4); if (ap.length) out.approaches = ap;
      if (safeKey(o.visit)) out.visit = o.visit;
      var uses = arr(o.uses).filter(function (u, i, all) { return usesKey(u) && all.indexOf(u) === i; }).slice(0, 24); if (uses.length) out.uses = uses;
      // Format 5: which of her uses are optional upgrades on this offering, each with its own price (or none yet) and her own words.
      if ((o.kind === 'treatment' || o.kind === 'enhancement') && uses.length) { var ups = cleanUpgrades(o.upgrades, uses); if (ups.length) out.upgrades = ups; }
      if (o.kind === 'package') { var inc = []; arr(o.includes).forEach(function (e) { var y = obj(e); if (offeringKey(y.offering) && y.offering !== o.id && Number.isInteger(y.qty) && y.qty >= 1 && y.qty <= 20 && !inc.some(function (z) { return z.offering === y.offering; })) inc.push({ offering: y.offering, qty: y.qty }); }); if (inc.length) out.includes = inc.slice(0, 12); }
      // A bundle is one appointment: each part once, and the treatment's upgrades she sells with it named in `with`.
      if (o.kind === 'bundle') { var binc = []; arr(o.includes).forEach(function (e) { var y = obj(e); if (offeringKey(y.offering) && y.offering !== o.id && (y.qty === undefined || y.qty === 1) && !binc.some(function (z) { return z.offering === y.offering; })) { var part = { offering: y.offering, qty: 1 }, w = arr(y.with).filter(function (u, i, all) { return usesKey(u) && all.indexOf(u) === i; }).slice(0, 8); if (w.length) part.with = w; binc.push(part); } }); if (binc.length) out.includes = binc.slice(0, 8); }
      var mins = offeringMinutes(o.kind, o.minutes); if (mins !== null) out.minutes = mins;
      var amt = amount(o.amount); if (amt !== null) out.amount = amt;
      out.status = OFFERING_STATUS.indexOf(o.status) >= 0 ? o.status : 'draft';
      menuDetails(out,o);
      p.offerings.push(out);
    });
    p.capital = amount(r.capital);
    // Options she is weighing for one need, with what each supplier told her.
    Object.keys(obj(r.compare)).slice(0, 40).forEach(function (k) {
      if (!safeKey(k)) return; var out = {};
      Object.keys(obj(r.compare[k])).filter(function (pid) { return /^MMV-\d{3}$/.test(pid); }).slice(0, 3).forEach(function (pid) { var c = obj(r.compare[k][pid]), e = {}, q = amount(c.quote), nt = words(c.note, 160); if (q !== null) { e.quote = q; if (isDate(c.quotedOn)) e.quotedOn = c.quotedOn; if (isDate(c.validUntil)) e.validUntil = c.validUntil; } if (nt) e.note = nt; out[pid] = e; });
      if (Object.keys(out).length) p.compare[k] = out;
    });
    // Spaces she is considering. Names and notes are her own words.
    var spaceIds = Object.create(null);
    arr(r.spaces).slice(0, 4).forEach(function (x) {
      var sp = obj(x); if (typeof sp.id !== 'string' || !/^s[1-9]$/.test(sp.id) || spaceIds[sp.id]) return; spaceIds[sp.id] = true;
      var out = { id: sp.id, has: {} }, rent = amount(sp.rent), nm = words(sp.name, 60), nt = words(sp.note, 200);
      if (amount(sp.deposit) !== null) out.deposit = amount(sp.deposit);
      if (isDate(sp.passedOn)) out.passedOn = sp.passedOn;
      if (rent !== null) out.rent = rent; if (nm) out.name = nm; if (nt) out.note = nt;
      if (['included','monthly','load','offsite','confirm'].includes(sp.laundry)) out.laundry=sp.laundry;
      if (['monthly','load'].includes(out.laundry) && amount(sp.laundryRate)!==null) out.laundryRate=amount(sp.laundryRate);
      if (out.laundry==='load' && Number.isInteger(sp.loadsPerMonth) && sp.loadsPerMonth>=0 && sp.loadsPerMonth<=1000) out.loadsPerMonth=sp.loadsPerMonth;
      if (['landlord','founder','existing','confirm'].includes(sp.sinkCost)) out.sinkCost=sp.sinkCost;
      // Sprint 2: utilities (included in rent, extra at a monthly rate, or still to confirm) and whose facility license covers the room.
      if (['included','extra','confirm'].includes(sp.utilities)) out.utilities=sp.utilities;
      if (out.utilities==='extra' && amount(sp.utilitiesRate)!==null) out.utilitiesRate=amount(sp.utilitiesRate);
      if (['covered','own','confirm'].includes(sp.license)) out.license=sp.license;
      // Build 123 (format 11): where it is and who she deals with (her words), the room items it provides (ids from
      // her list, never words), where the sink is and whether she has access to it confirmed.
      var ad = words(sp.address, 120), who = words(sp.contact, 60);
      if (ad) out.address = ad; if (who) out.contact = who;
      var gives = arr(sp.provides).filter(function (id, at, all) { return safeKey(id) && all.indexOf(id) === at; }).slice(0, 12);
      if (gives.length) out.provides = gives;
      if (['room','shared','none','confirm'].includes(sp.sinkAt)) out.sinkAt = sp.sinkAt;
      if (['confirmed','confirm'].includes(sp.sinkAccess)) out.sinkAccess = sp.sinkAccess;
      if (isDate(sp.termsOn)) out.termsOn=sp.termsOn;
      if (sp.use === 'yes' || sp.use === 'no') out.use = sp.use;
      Object.keys(obj(sp.has)).slice(0, 12).forEach(function (key) { if (safeKey(key) && sp.has[key] === true) out.has[key] = true; });
      if (sp.picked === true && !p.spaces.some(function (y) { return y.picked; })) out.picked = true;
      p.spaces.push(out);
    });
    Object.keys(obj(r.lit)).slice(0, 40).forEach(function (k) { if (safeKey(k) && isDate(r.lit[k])) p.lit[k] = r.lit[k]; });
    arr(r.log).slice(-100).forEach(function (e) {
      var x = obj(e), ok = function (v) { return typeof v === 'string' && /^[A-Za-z0-9:_-]{0,40}$/.test(v); };
      if (isDate(x.on) && ['decision', 'buy', 'menu'].indexOf(x.kind) >= 0 && safeKey(x.id) && ok(x.from) && ok(x.to)) p.log.push({ on: x.on, kind: x.kind, id: x.id, from: x.from, to: x.to });
    });
    /* Format 8: what each installed part keeps for her. A part validates its own slice and nothing else is kept.
       The key exists only when a part has something to keep, so a plan without any reads exactly as before. */
    var ext = obj(r.ext);
    PARTS.forEach(function (part) {
      if (!part.clean || !own(ext, part.id)) return;
      var slice = part.clean(ext[part.id], TOOLS);
      if (slice && typeof slice === 'object' && !Array.isArray(slice) && Object.keys(slice).length) { if (!p.ext) p.ext = {}; p.ext[part.id] = slice; }
    });
    return p;
  }

  /* Conditions read her answers. Anything unknown is simply not true: a pick or a
     pre-filled step needs a real answer behind it. */
  function evaluate(cond, facts) {
    if (!cond) return true;
    if (cond.always === true) return true;
    if (cond.all) return cond.all.every(function (c) { return evaluate(c, facts); });
    if (cond.any) return cond.any.some(function (c) { return evaluate(c, facts); });
    if (cond.not) return !evaluate(cond.not, facts);
    var a = facts.answers;
    if (cond.role) return cond.role.indexOf(a.role) >= 0;
    if (cond.service) return arr(a.services).some(function (s) { return cond.service.indexOf(s) >= 0; });
    if (cond.answer) return a[cond.answer.q] === cond.answer.is;
    if (cond.has) return arr(a[cond.has.q]).indexOf(cond.has.value) >= 0;
    return false;
  }

  function validateKnowledge(k) {
    var errors = [], ids = Object.create(null);
    if (!k || k.schemaVersion !== 'guide-1' || typeof k.id !== 'string' || !isDate(k.reviewBy)) return { valid: false, errors: ['Guide knowledge needs schemaVersion guide-1, id and reviewBy'] };
    function cond(c, where) {
      if (c === undefined) return;
      if (!c || typeof c !== 'object' || Array.isArray(c) || Object.keys(c).length !== 1) { errors.push(where + ': invalid condition'); return; }
      var key = Object.keys(c)[0], v = c[key];
      if (key === 'always') { if (v !== true) errors.push(where + ': always must be true'); }
      else if (key === 'all' || key === 'any') { if (!Array.isArray(v) || !v.length) errors.push(where + ': list required'); else v.forEach(function (x) { cond(x, where); }); }
      else if (key === 'not') cond(v, where);
      else if (key === 'role' || key === 'service') { if (!Array.isArray(v) || !v.length || v.some(function (x) { return typeof x !== 'string'; })) errors.push(where + ': string list required'); }
      else if (key === 'answer') { if (!v || typeof v.q !== 'string' || typeof v.is !== 'string') errors.push(where + ': invalid answer condition'); }
      else if (key === 'has') { if (!v || typeof v.q !== 'string' || typeof v.value !== 'string') errors.push(where + ': invalid has condition'); }
      else errors.push(where + ': unknown condition ' + key);
    }
    function id(x, prefix, where) {
      if (!x || typeof x.id !== 'string' || (prefix && x.id.indexOf(prefix) !== 0) || !safeKey(x.id)) { errors.push(where + ': invalid id'); return false; }
      if (ids[x.id]) errors.push('Duplicate id ' + x.id); ids[x.id] = true; return true;
    }
    function url(v, where) { if (v !== undefined && !(typeof v === 'string' && /^https:\/\/[^\s/@]+(?:\/[^\s]*)?$/.test(v))) errors.push(where + ': unsafe URL'); }
    function text(v, where, max) { if (typeof v !== 'string' || !v.trim() || v.length > (max || 140)) errors.push(where + ': text required (max ' + (max || 140) + ')'); }
    var steps = Object.create(null), decisions = Object.create(null), blanks = Object.create(null), areas = Object.create(null);
    arr(k.services).forEach(function (s) { if (!id(s, '', 'service')) return; text(s.name, s.id + ' name', 40); text(s.needs, s.id + ' needs', 90); if (ICONS.indexOf(s.icon) < 0) errors.push(s.id + ': a picture is required'); });
    arr(k.steps).forEach(function (s) {
      if (!id(s, 'step:', 'step')) return; steps[s.id] = s;
      text(s.title, s.id + ' title', 60); text(s.how, s.id + ' how', 120);
      if (!Number.isInteger(s.minutes) || s.minutes < 1 || s.minutes > 480) errors.push(s.id + ': minutes required');
      if (!Number.isInteger(s.offsetDays) || s.offsetDays < 0 || s.offsetDays > 120) errors.push(s.id + ': offsetDays required');
      cond(s.appliesWhen, s.id); cond(s.doneWhen, s.id); url(s.link, s.id);
      if (s.canWait !== undefined && typeof s.canWait !== 'boolean') errors.push(s.id + ': canWait must be true or false');
      if (s.stateLink !== undefined && STATE_KINDS.indexOf(s.stateLink) < 0) errors.push(s.id + ': unknown state link');
      if (s.link && !s.linkLabel) errors.push(s.id + ': linkLabel required');
    });
    arr(k.blanks).forEach(function (b) { if (!id(b, '', 'blank')) return; blanks[b.id] = b; text(b.ask, b.id + ' ask', 80); cond(b.appliesWhen, b.id); if (!b.type && (!Array.isArray(b.options) || b.options.length < 2)) errors.push(b.id + ': options required'); });
    arr(k.decisions).forEach(function (d) {
      if (!id(d, 'dec:', 'decision')) return; decisions[d.id] = d;
      text(d.title, d.id + ' title', 70); text(d.why, d.id + ' why', 120); text(d.otherLabel, d.id + ' otherLabel', 40);
      cond(d.appliesWhen, d.id); cond(d.settledWhen, d.id);
      if (!Array.isArray(d.options) || d.options.length < 2) errors.push(d.id + ': at least two options');
      arr(d.blanks).forEach(function (b) { if (!blanks[b]) errors.push(d.id + ': missing blank ' + b); });
      var seen = Object.create(null);
      arr(d.options).forEach(function (o) {
        var where = d.id + '/' + (o && o.id);
        if (!o || !safeKey(o.id) || o.id === 'other' || seen[o.id]) { errors.push(where + ': invalid option id'); return; }
        seen[o.id] = true; text(o.label, where + ' label', 40); text(o.bestIf, where + ' bestIf', 60);
        cond(o.showWhen, where); cond(o.pickWhen, where); url(o.link, where);
        if (o.icon !== undefined && ICONS.indexOf(o.icon) < 0) errors.push(where + ': unknown picture');
        if (o.logo !== undefined && BRAND_LOGOS.indexOf(o.logo) < 0) errors.push(where + ': unknown logo');
        if (!o.icon && !o.logo && !arr(o.palette).length) errors.push(where + ': every option needs a logo, a picture or a palette');
        if (o.pickWhen && !o.pickWhy) errors.push(where + ': a pick needs its reason');
        if (o.price !== undefined) text(o.price, where + ' price', 90);
        if ((o.price !== undefined || o.priceCheckedOn !== undefined) && (!isDate(o.priceCheckedOn) || !Array.isArray(o.sources) || !o.sources.length)) errors.push(where + ': an advertised price needs the date it was checked and a source');
        if (o.link && (!Array.isArray(o.sources) || !o.sources.length)) errors.push(where + ': a vendor link needs a source');
        arr(o.sources).forEach(function (s) { url(s && s.url, where + ' source'); if (!s || !isDate(s.retrievedAt)) errors.push(where + ': source date required'); });
        arr(o.steps).forEach(function (s) { if (!steps[s]) errors.push(where + ': missing ' + s); });
        arr(o.palette).forEach(function (c) { if (!/^#[0-9A-Fa-f]{6}$/.test(c)) errors.push(where + ': invalid colour'); });
      });
      arr(d.otherSteps).forEach(function (s) { if (!steps[s]) errors.push(d.id + ': missing ' + s); });
    });
    arr(k.areas).forEach(function (a) {
      if (!id(a, '', 'area')) return; areas[a.id] = a;
      text(a.name, a.id + ' name', 20); text(a.headline, a.id + ' headline', 50);
      if (typeof a.at !== 'number' || a.at <= 0 || a.at > 1) errors.push(a.id + ': at must be within (0,1]');
      cond(a.litWhen, a.id);
      arr(a.later).forEach(function (t) { text(t, a.id + ' later', 50); });
      arr(a.items).forEach(function (ref) { if (!steps[ref] && !decisions[ref]) errors.push(a.id + ': missing ' + ref); });
      if (a.early !== undefined && !Array.isArray(a.early)) errors.push(a.id + ': early must be a list');
      arr(a.early).forEach(function (ref) { if (!steps[ref]) errors.push(a.id + ': early step missing ' + ref); });
    });
    arr(k.areas).forEach(function (a) { arr(a.after).forEach(function (x) { if (!areas[x] || x === a.id) errors.push(a.id + ': invalid after ' + x); }); });
    var visiting = Object.create(null), visited = Object.create(null);
    (function walkAll() { function walk(idv) { if (visiting[idv]) { errors.push('Area cycle at ' + idv); return; } if (visited[idv] || !areas[idv]) return; visiting[idv] = true; arr(areas[idv].after).forEach(walk); visiting[idv] = false; visited[idv] = true; } Object.keys(areas).forEach(walk); })();
    arr(k.compliance).forEach(function (c) {
      if (!id(c, 'comp:', 'compliance')) return;
      text(c.title, c.id + ' title', 50); text(c.note, c.id + ' note', 110); cond(c.appliesWhen, c.id); url(c.link, c.id);
      if (/\bcomplian(t|ce)\b|\bapproved\b|\bcertified\b/i.test(c.title + ' ' + c.note)) errors.push(c.id + ': wording must not claim compliance or approval');
    });
    arr(k.insurers).forEach(function (i) {
      if (!id(i, 'ins:', 'insurer')) return;
      text(i.name, i.id + ' name', 40); text(i.statement, i.id + ' statement', 110); url(i.url, i.id);
      if (!Array.isArray(i.covers) || !i.covers.length) errors.push(i.id + ': covers required');
      if (!Array.isArray(i.sources) || !i.sources.length || i.sources.some(function (s) { return !s || !isDate(s.retrievedAt); })) errors.push(i.id + ': a dated source is required');
      arr(i.sources).forEach(function (s) { url(s && s.url, i.id + ' source'); });
      if (/\b(best|top|leading|approved|certified|compliant|cheapest|trusted)\b/i.test(i.statement)) errors.push(i.id + ': statement must stay neutral');
    });
    Object.keys(obj(k.states)).forEach(function (name) {
      var st = k.states[name];
      if (!st || !isDate(st.checkedOn) || !Array.isArray(st.links) || !st.links.length) { errors.push('State ' + name + ': links and a checked date are required'); return; }
      st.links.forEach(function (l) { if (!l || STATE_KINDS.indexOf(l.kind) < 0) errors.push('State ' + name + ': unknown link kind'); text(l && l.label, 'State ' + name + ' label', 60); url(l && l.url, 'State ' + name); });
    });
    Object.keys(obj(k.boards)).forEach(function (r) { url(k.boards[r] && k.boards[r].url, 'board ' + r); });
    if (!obj(k.boards).default) errors.push('A default board link is required');
    var needIds = Object.create(null), catIds = Object.create(null);
    arr(k.needs).forEach(function (n) {
      if (!n || !safeKey(n.id)) { errors.push('need: invalid id'); return; }
      needIds[n.id] = true; text(n.title, 'need ' + n.id + ' title', 40); text(n.why, 'need ' + n.id + ' why', 200);
      if (!TIERS[n.tier]) errors.push('need ' + n.id + ': unknown tier');
      if (!Array.isArray(n.services) || !n.services.length) errors.push('need ' + n.id + ': services required');
      if (n.decision && !decisions[n.decision]) errors.push('need ' + n.id + ': unknown decision');
      cond(n.ownedWhen, 'need ' + n.id + ' ownedWhen');
    });
    arr(obj(k.catalog).records).forEach(function (r) {
      if (!r || typeof r.id !== 'string' || !/^MMV-\d{3}$/.test(r.id)) { errors.push('catalog: invalid id'); return; }
      catIds[r.id] = true; url(r.source, r.id + ' source'); url(r.photo, r.id + ' photo');
      ['upfront', 'monthly', 'regular'].forEach(function (key) { if (r[key] !== null && !(typeof r[key] === 'number' && r[key] >= 0)) errors.push(r.id + ': ' + key + ' must be a number or null'); });
      if (r.partial !== undefined && r.partial !== true) errors.push(r.id + ': partial is true or left out');
      if (r.terms !== undefined && r.terms !== 'lease') errors.push(r.id + ': terms must be "lease" when present');
      if (/\blease\b/i.test(r.basis || '') && r.terms !== 'lease') errors.push(r.id + ': its basis speaks of a lease; mark the record terms "lease" or reword the basis');
      if (r.leaseMonths !== undefined && !(Number.isInteger(r.leaseMonths) && r.leaseMonths > 0 && r.terms === 'lease' && typeof r.monthly === 'number')) errors.push(r.id + ': leaseMonths is a whole number of months on a lease with a monthly payment');
    });
    var serviceIds = Object.create(null), treatmentIds = Object.create(null);
    arr(k.services).forEach(function (sv) {
      if (!sv) return; serviceIds[sv.id] = true;
      if (sv.researched !== undefined && typeof sv.researched !== 'boolean') errors.push((sv.id || 'service') + ': researched must be true or false');
      if (sv.systemNeed !== undefined && !needIds[sv.systemNeed]) errors.push((sv.id || 'service') + ': unknown system need');
    });
    arr(k.treatments).forEach(function (t) {
      if (!t || !safeKey(t.id) || treatmentIds[t.id]) { errors.push('treatment: invalid or duplicate id'); return; }
      treatmentIds[t.id] = t.service; text(t.name, t.id + ' name', 40);
      if (!serviceIds[t.service]) errors.push(t.id + ': unknown service');
      if (t.need !== undefined && !needIds[t.need]) errors.push(t.id + ': unknown need');
      if (t.note !== undefined) text(t.note, t.id + ' note', 140);
      if (t.quick !== undefined && typeof t.quick !== 'boolean') errors.push(t.id + ': quick must be true or false');
    });
    arr(k.kits).forEach(function (kit) {
      if (!kit || !safeKey(kit.id)) { errors.push('kit: invalid id'); return; }
      text(kit.name, kit.id + ' name', 40); text(kit.blurb, kit.id + ' blurb', 160); text(kit.note, kit.id + ' note', 200);
      if (kit.art !== undefined && !safeKey(kit.art)) errors.push(kit.id + ': art names one of our drawings');
      var listed = Object.keys(obj(kit.services));
      if (!listed.length) errors.push(kit.id + ': a kit needs at least one service');
      listed.forEach(function (sid) { if (!serviceIds[sid] || INTENTS.indexOf(kit.services[sid]) < 0) errors.push(kit.id + ': invalid service ' + sid); });
      arr(kit.treatments).concat(arr(kit.explore), arr(kit.later)).forEach(function (tid) { if (!treatmentIds[tid] || listed.indexOf(treatmentIds[tid]) < 0) errors.push(kit.id + ': treatment ' + tid + ' is not in one of its services'); });
      if (/\b(eligible|qualif|certif|approved|licensed to)\b/i.test(kit.name + ' ' + kit.blurb + ' ' + kit.note)) errors.push(kit.id + ': a kit must not read as an eligibility statement');
    });
    /* Ideas for her menu (docs/contracts/my-menu.md, 3). Each names what it needs from her collection or her equipment
       planner, in categories and needs, never a specific product; its reason is shown as written. Two ideas of the same
       service, kind and visit whose needs nest could not be told apart in a saved plan (an offering saves no idea id,
       the match is derived from what it uses), so the knowledge refuses them: the derived match stays unambiguous. */
    var ideaIds = Object.create(null), ideaShapes = [];
    arr(k.menuIdeas).forEach(function (idea) {
      if (!idea || typeof idea.id !== 'string' || idea.id.indexOf('idea:') !== 0 || !safeKey(idea.id) || ideaIds[idea.id]) { errors.push('menuIdeas: invalid or duplicate id'); return; }
      ideaIds[idea.id] = true; text(idea.name, idea.id + ' name', 60); text(idea.reason, idea.id + ' reason', 140);
      if (/—/.test(idea.name + ' ' + idea.reason)) errors.push(idea.id + ': no em dashes in customer copy');
      if (/\bcomplian(t|ce)\b|\bapproved\b|\bcertified\b|\bcleared\b|\$\s?\d/i.test(idea.name + ' ' + idea.reason)) errors.push(idea.id + ': an idea states no clearance and no price');
      if (['treatment', 'enhancement'].indexOf(idea.kind) < 0) errors.push(idea.id + ': kind must be treatment or enhancement');
      if (!serviceIds[idea.service]) errors.push(idea.id + ': unknown service');
      if (idea.visit !== undefined && treatmentIds[idea.visit] !== idea.service) errors.push(idea.id + ': visit is not a treatment of its service');
      var svc = arr(k.services).find(function (sv) { return sv && sv.id === idea.service; }), declared = svc ? arr(svc.approaches).map(function (a) { return a.id; }) : [];
      arr(idea.approaches).forEach(function (a) { if (declared.indexOf(a) < 0) errors.push(idea.id + ': unknown approach ' + a); });
      var spec = function (s, where) {
        if (!s || typeof s !== 'object' || Object.keys(s).length !== 1) { errors.push(where + ': a need is { category } or { need }'); return ''; }
        if (own(s, 'category')) { if (CATEGORIES.indexOf(s.category) < 0) errors.push(where + ': unknown category ' + s.category); return 'category:' + s.category; }
        if (own(s, 'need')) { if (!needIds[s.need]) errors.push(where + ': unknown need ' + s.need); return 'need:' + s.need; }
        errors.push(where + ': a need is { category } or { need }'); return '';
      };
      if (!Array.isArray(idea.needs) || !idea.needs.length) errors.push(idea.id + ': needs required');
      var needKeys = arr(idea.needs).map(function (s) { return spec(s, idea.id + ' needs'); }).filter(Boolean);
      arr(idea.also).forEach(function (s) { spec(s, idea.id + ' also'); });
      ideaShapes.push({ id: idea.id, group: idea.service + '|' + idea.kind + '|' + (idea.visit || ''), needs: needKeys });
    });
    ideaShapes.forEach(function (a, i) { ideaShapes.slice(i + 1).forEach(function (b) {
      if (a.group !== b.group) return;
      var nested = a.needs.every(function (x) { return b.needs.indexOf(x) >= 0; }) || b.needs.every(function (x) { return a.needs.indexOf(x) >= 0; });
      if (nested) errors.push(a.id + ' and ' + b.id + ': the same service, kind and visit with nested needs cannot be told apart in a saved plan; give one a visit of its own or a need the other lacks');
    }); });
    /* Brands to explore, public menu prices and per-visit supplies. Each carries the page it came
       from and the day we read it. An amount is never accepted without the words that say what it is. */
    var brandIds = Object.create(null);
    arr(k.brands).forEach(function (b) {
      // One entry for each thing a brand answers: a need, or a treatment where there is no need.
      if (!b || !safeKey(b.id) || !safeKey(b.key) || brandIds[b.id + '|' + b.key]) { errors.push('brand: invalid id, or listed twice for one group'); return; }
      var offerIds = Object.create(null); brandIds[b.id + '|' + b.key] = true;
      text(b.name, b.id + ' name', 40); text(b.account, b.id + ' account', 200);
      if (typeof b.source !== 'string') errors.push(b.id + ': a source is required'); url(b.source, b.id + ' source');
      if (!isDate(b.checkedOn)) errors.push(b.id + ': a checked date is required');
      if (!needIds[b.key] && !treatmentIds[b.key]) errors.push(b.id + ': its group is not a need or a treatment');
      if (!arr(b.services).length || arr(b.services).some(function (sid) { return !serviceIds[sid]; })) errors.push(b.id + ': unknown service');
      arr(b.ledger).forEach(function (pid) { if (!catIds[pid]) errors.push(b.id + ': unknown ledger record'); });
      arr(b.treatments).forEach(function (t) { if (arr(b.services).indexOf(treatmentIds[t]) < 0) errors.push(b.id + ': treatment ' + t + ' is not in its services'); });
      arr(b.offers).forEach(function (o) {
        if (!o || !safeKey(o.id) || offerIds[o.id]) { errors.push(b.id + ': invalid or duplicate offer id'); return; }
        offerIds[o.id] = true; text(o.name, o.id + ' name', 60); if (o.note) text(o.note, o.id + ' note', 220); url(o.source, o.id + ' source');
        if (OFFER_KINDS.indexOf(o.kind) < 0) errors.push(o.id + ': unknown kind');
        if (o.category !== undefined && CATEGORIES.indexOf(o.category) < 0) errors.push(o.id + ': unknown category');
        if (o.tags !== undefined && (!Array.isArray(o.tags) || o.tags.some(function (t) { return TAGS.indexOf(t) < 0; }) || (o.category !== undefined && o.tags[0] !== o.category))) errors.push(o.id + ': tags must come from the list and start with its category');
        if (o.for !== undefined) text(o.for, o.id + ' for', 110);
        if (o.kind === 'item' && (CATEGORIES.indexOf(o.category) < 0 || !o.for || !arr(o.approaches).length)) errors.push(o.id + ': an item needs a category, what it is for, and the approach it serves');
        if (o.amount !== undefined && !(typeof o.amount === 'number' && o.amount >= 0)) errors.push(o.id + ': amount must be a number');
        if (o.amount !== undefined && (typeof o.basis !== 'string' || !o.basis.trim() || ['once', 'month', 'year'].indexOf(o.per) < 0)) errors.push(o.id + ': an amount needs its basis and its period');
        if (o.ledger !== undefined && !catIds[o.ledger]) errors.push(o.id + ': unknown ledger record');
        if (o.ledger !== undefined && o.amount !== undefined) errors.push(o.id + ': its price lives in the ledger record');
        arr(o.treatments).forEach(function (t) { if (arr(b.services).indexOf(treatmentIds[t]) < 0) errors.push(o.id + ': treatment ' + t + ' is not in its services'); });
      });
    });
    /* Pictures are our own or reviewed files, served from this site. Never an address on someone else's. */
    Object.keys(obj(k.images)).forEach(function (subject) { arr(k.images[subject]).forEach(function (im) { if (!im || typeof im.src !== 'string' || !/^\/images\/[A-Za-z0-9/_.-]+$/.test(im.src)) errors.push('image for ' + subject + ': must be a file under /images/'); else { text(im.alt, 'image for ' + subject + ' alt', 120); if (['own', 'reviewed'].indexOf(im.rights) < 0) errors.push('image for ' + subject + ': rights must be own or reviewed'); } }); });
    var priceIds = Object.create(null);
    arr(k.menuPrices).forEach(function (e) {
      if (!e || !safeKey(e.id) || priceIds[e.id]) { errors.push('menuPrices: invalid or duplicate id'); return; }
      priceIds[e.id] = true; text(e.label, e.id + ' label', 60); text(e.basis, e.id + ' basis', 60); text(e.city, e.id + ' city', 40); text(e.state, e.id + ' state', 2);
      if (!serviceIds[e.service]) errors.push(e.id + ': unknown service');
      if (e.treatment !== undefined && treatmentIds[e.treatment] !== e.service) errors.push(e.id + ': treatment is not in its service');
      if (!(typeof e.amount === 'number' && e.amount > 0)) errors.push(e.id + ': amount must be a positive number');
      if (e.minutes !== undefined && minutes(e.minutes) === null) errors.push(e.id + ': minutes out of range');
      if (typeof e.source !== 'string') errors.push(e.id + ': a source is required'); url(e.source, e.id + ' source');
      if (!isDate(e.checkedOn)) errors.push(e.id + ': a checked date is required');
    });
    Object.keys(obj(k.systemSupplies)).forEach(function (pid) {
      if (!catIds[pid]) errors.push('systemSupplies: unknown ledger record ' + pid);
      arr(k.systemSupplies[pid]).forEach(function (x) { if (!x || !safeKey(x.id)) { errors.push('systemSupplies: invalid id'); return; } text(x.name, x.id + ' name', 60); url(x.source, x.id + ' source'); if (x.amount !== undefined && (typeof x.basis !== 'string' || !x.basis.trim())) errors.push(x.id + ': an amount needs its basis'); });
    });
    arr(k.consumables).forEach(function (c) {
      if (!c || !safeKey(c.id)) { errors.push('consumables: invalid id'); return; }
      text(c.name, c.id + ' name', 80); text(c.note, c.id + ' note', 200); url(c.source, c.id + ' source');
      if (!needIds[c.need]) errors.push(c.id + ': unknown need');
      if (/\$\s?\d/.test(c.name + ' ' + c.note)) errors.push(c.id + ': no cost per treatment is stated without verified usage');
    });
    arr(k.spaceChecks).forEach(function (c) { if (!Array.isArray(c) || !safeKey(c[0])) errors.push('spaceChecks: invalid entry'); else text(c[1], 'space check ' + c[0], 60); });
    arr(k.decisions).forEach(function (d) {
      if (d && d.need !== undefined && !needIds[d.need]) errors.push((d.id || 'decision') + ': unknown need');
      arr(d && d.options).forEach(function (o) { if (o && o.product !== undefined && !catIds[o.product]) errors.push((d.id || 'decision') + ': unknown product ' + o.product); });
    });
    arr(k.steps).forEach(function (st) {
      if (!st || st.assist === undefined) return;
      var a = st.assist;
      if (!a || typeof a !== 'object' || Array.isArray(a)) { errors.push(st.id + ': invalid assist'); return; }
      if (a.message !== undefined) text(a.message, st.id + ' message', 900);
      if (a.to !== undefined) text(a.to, st.id + ' to', 40);
      arr(a.asks).forEach(function (x) { text(x, st.id + ' ask', 110); });
      if (a.stage !== undefined && (STAGES.indexOf(a.stage) < 0 || !needIds[a.need])) errors.push(st.id + ': a stage needs a known need');
      if (a.view !== undefined && ['owned', 'missing', 'tiers', 'spaces'].indexOf(a.view) < 0) errors.push(st.id + ': unknown view');
      if (a.sources !== undefined && a.sources !== true) errors.push(st.id + ': sources must be true');
      if (a.noteLabel !== undefined) text(a.noteLabel, st.id + ' noteLabel', 60);
      if (a.need !== undefined && !needIds[a.need]) errors.push(st.id + ': unknown need');
      arr(a.records).forEach(function (x) { if (['note', 'rent', 'insurance'].indexOf(x) < 0) errors.push(st.id + ': unknown record ' + x); });
      if (/\u2014/.test(JSON.stringify(a))) errors.push(st.id + ': no em dashes in customer copy');
    });
    // Each part checks the knowledge it reads, with the same helpers this function uses.
    PARTS.forEach(function (part) { if (part.validate) part.validate(k, { errors: errors, text: text, url: url, cond: cond, steps: steps, decisions: decisions }, TOOLS); });
    return { valid: errors.length === 0, errors: errors };
  }

  /* ---------- purchasing and money (1.1) ----------
     One record per thing she needs. A quote, an order and a delivery are stages of the
     same purchase, so an amount is only ever counted once. Nothing here invents a price. */
  var BUY = ['researching', 'awaiting', 'quoted', 'ordered', 'received', 'owned', 'deferred', 'dropped'];
  var STAGES = ['quote', 'order', 'receive', 'own'];
  var TIERS = { essential: 'Essential', recommended: 'Recommended', optional: 'Optional', later: 'Can wait' };
  var ROLE_WORDS = { np: 'nurse practitioner', rn: 'registered nurse', md: 'physician', pa: 'physician assistant', esthetician: 'licensed esthetician' };
  function amount(v) { var n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v; return typeof n === 'number' && isFinite(n) && n >= 0 && n <= 10000000 ? Math.round(n * 100) / 100 : null; }
  function offeringMinutes(kind, value) {
    if (kind === 'enhancement' && (typeof value === 'number' || (typeof value === 'string' && value.trim() !== ''))) {
      var n = Number(value);
      if (Number.isInteger(n) && n >= 0 && n <= 600) return n;
    }
    return minutes(value);
  }
  function minutes(v) { var n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v; return typeof n === 'number' && isFinite(n) && n >= 5 && n <= 600 ? Math.round(n) : null; }
  function words(v, max) { return typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : ''; }
  function cleanBuy(raw) {
    var b = obj(raw); if (BUY.indexOf(b.status) < 0) return null;
    var out = { status: b.status };
    if (typeof b.product === 'string' && /^(MMV-\d{3}|other)$/.test(b.product)) out.product = b.product;
    var name = words(b.name, 80); if (name) out.name = name;
    var ref = words(b.ref, 40); if (ref) out.ref = ref;
    ['quote', 'paid', 'listed'].forEach(function (f) { var n = amount(b[f]); if (n !== null) out[f] = n; });
    /* Her own allowance for something that has no price yet. It is her number: never a quote, never a
       listed price, never money paid. The day she entered it is kept beside it. */
    var est = amount(b.estimate); if (est !== null) { out.estimate = est; if (isDate(b.estimatedOn)) out.estimatedOn = b.estimatedOn; }
    ['eta', 'quotedOn', 'orderedOn', 'receivedOn', 'validUntil'].forEach(function (f) { if (isDate(b[f])) out[f] = b[f]; });
    if (!own(out, 'quote')) delete out.validUntil;
    // The listed price is only kept beside an order that was placed.
    if (!own(out, 'orderedOn')) delete out.listed;
    return out;
  }
  /* One catalog record's price, read the way the research recorded it. Regular price is the
     baseline; a promotion is kept apart; a quote-only item has no number at all. */
  function price(r) {
    if (!r) return { kind: 'quote' };
    var basis = r.basis || '';
    /* A lease is the first payment and then a payment every month. When the research recorded the term,
       the payments still to come and the whole commitment are known too. Nothing is assumed when it did not. */
    if (r.terms === 'lease') {
      var months = Number.isInteger(r.leaseMonths) && r.leaseMonths > 0 && typeof r.monthly === 'number' ? r.leaseMonths : null;
      var payments = months ? Math.round(r.monthly * months * 100) / 100 : null;
      return { kind: 'lease', upfront: r.upfront, monthly: r.monthly, months: months, payments: payments, total: months ? Math.round(((r.upfront || 0) + payments) * 100) / 100 : null, note: basis };
    }
    if (r.upfront === null && r.monthly === null) return { kind: 'quote', note: basis };
    if (r.upfront === null) return { kind: 'monthly', monthly: r.monthly, note: basis };
    if (r.monthly !== null) return { kind: 'setup', upfront: r.upfront, monthly: r.monthly, note: basis };
    var promo = r.regular !== null && r.upfront < r.regular ? r.upfront : null;
    return { kind: 'cash', upfront: r.regular !== null ? r.regular : r.upfront, promo: promo, note: basis };
  }
  /* The same price, with the day it was read and whether that is too long ago to rely on. */
  function priceAt(r, asOf) {
    var p = price(r), on = r && r.checkedOn ? r.checkedOn : '';
    p.checkedOn = on; p.stale = !!on && isDate(on) && isDate(asOf) && daysBetween(on, asOf) > FRESH_DAYS;
    return p;
  }
  /* What a tool is recorded as doing. A booking tool books and takes payment; a clinical
     platform does what its own vendor record says. */
  var VENDOR_CAPS = { 'Aesthetic Record': ['booking', 'payments', 'clinical records'], GlossGenius: ['booking', 'payments', 'clinical records'], Square: ['booking', 'payments'] };
  function caps(r) {
    if (!r) return [];
    if (r.category === 'Clinical practice platform') return VENDOR_CAPS[r.vendor] || ['clinical records'];
    return r.category === 'Booking / POS' ? ['booking', 'payments'] : [];
  }
  function rank(p) { return p.kind === 'quote' ? 1e9 : (p.upfront || 0) + (p.monthly || 0) * 12; }

  function buyOut(b) { return { status: b.status, product: b.product || '', name: b.name || '', ref: b.ref || '', quote: own(b, 'quote') ? b.quote : null, paid: own(b, 'paid') ? b.paid : null, listed: own(b, 'listed') ? b.listed : null, eta: b.eta || '', quotedOn: b.quotedOn || '', validUntil: b.validUntil || '', orderedOn: b.orderedOn || '', receivedOn: b.receivedOn || '', estimate: own(b, 'estimate') ? b.estimate : null, estimatedOn: b.estimatedOn || '' }; }
  function imageFor(k, subject) { var im = arr(obj(k.images)[subject])[0]; return im ? { src: im.src, alt: im.alt, kind: im.kind, label: im.label || '', rights: im.rights } : null; }
  /* What goes with one exact model, where a page says so: what it uses at every visit, and parts to
     replace now and then. The same list wherever that model appears. Empty means not recorded, never "nothing". */
  function staleOn(on, asOf) { return isDate(on) && isDate(asOf) && daysBetween(on, asOf) > FRESH_DAYS; }
  function tagsOf(o) { return o && arr(o.tags).length ? arr(o.tags).slice() : o && o.category ? [o.category] : []; }
  /* A product's price as every screen shows it: the same kind, number and words in discovery and in her collection. */
  function productPrice(o) {
    if (!o) return { kind: 'unknown', label: PRICE_LABELS.unknown };
    var out = typeof o.amount === 'number' ? { kind: o.priceKind || 'regular', amount: o.amount, per: o.per || 'once', basis: o.basis || '', reference: o.priceKind === 'retail' } : { kind: o.priceKind || 'unknown' };
    out.label = PRICE_LABELS[out.kind] || PRICE_LABELS.unknown;
    return out;
  }
  /* What the maker says goes with a product: an activator its directions name (requires), the product an activator is for
     (requiredBy), or one it sells with it as a set (soldWith). Names and the maker's words, never a cost. */
  function goesWith(o) { var list = function (v) { return arr(v).map(function (x) { return { id: x.id, name: x.name, note: x.note || '' }; }); }; return { requires: list(o && o.requires), requiredBy: list(o && o.requiredBy), soldWith: list(o && o.soldWith) }; }
  function modelSupplies(k, id, asOf) { return arr(obj(k.systemSupplies)[id]).map(function (x) { return { id: x.id, name: x.name, art: x.art || 'supply', image: imageFor(k, x.id), note: x.note || '', package: x.package || '', packs: arr(x.packs).slice(), perVisit: x.perVisit === true, priceKind: x.priceKind || 'unknown', amount: typeof x.amount === 'number' ? x.amount : null, source: x.source, checkedOn: x.checkedOn, stale: staleOn(x.checkedOn, asOf) }; }); }

  /* Planning lines. A treatment or a service whose purchases we have not researched still gets a line she
     can plan on: say she owns the equipment, name her own product, record a quote or a payment, or enter
     her own allowance. The engine suggests no product and no amount for it. Its id is "plan:" and the id
     of the treatment, or of the service when she ticked no treatment under it. */
  var PLAN = 'plan:';
  var PLAN_WHY = 'We have not researched what this needs or what it costs. Nothing here is a recommendation.';
  function planSubject(k, id) {
    if (typeof id !== 'string' || id.indexOf(PLAN) !== 0) return null;
    var key = id.slice(PLAN.length), kk = obj(k);
    var t = arr(kk.treatments).find(function (x) { return x.id === key; });
    if (t) { var sv = arr(kk.services).find(function (x) { return x.id === t.service; }) || null; return { kind: 'treatment', id: t.id, name: t.name, service: t.service, need: t.need || '', researched: !!t.need || !sv || sv.researched === true }; }
    var s = arr(kk.services).find(function (x) { return x.id === key; });
    return s ? { kind: 'service', id: s.id, name: s.name, service: s.id, need: '', researched: s.researched === true } : null;
  }
  /* The planning line's id for a treatment or a service, or '' when our research already covers it. */
  function planId(k, key) { var sub = planSubject(k, PLAN + key); return sub && !sub.researched ? PLAN + key : ''; }
  /* Once research arrives for it: the researched needs her own entry could move to, the closest first. */
  function planOptions(k, sub) {
    return arr(obj(k).needs).filter(function (n) { return n.id === sub.need || arr(n.services).indexOf(sub.service) >= 0; }).sort(function (a, b) { return (b.id === sub.need) - (a.id === sub.need); });
  }
  function plainName(name) { return /^[A-Z][a-z]/.test(name) ? name.charAt(0).toLowerCase() + name.slice(1) : name; }

  /* The device rule (the founder, December 4, Build 103): a machine she picked in Services is a wish, and a treatment
     on her menu that uses it makes it a purchase. For each device need, the machine a finished treatment (status ready)
     brings: the catalog machine it names in its uses, else, for a treatment whose kind needs a machine (Hydrodermabrasion:
     hydro), the one machine she picked in Services for that need or that treatment. Two picks and none named is still a
     choice to make, so nothing is counted. { needId: { product, offering } }. */
  function menuDevices(k, progress, treatmentIndex) {
    var out = Object.create(null), index = Object.create(null);
    arr(obj(k.catalog).records).forEach(function (r) { index[r.id] = r; });
    arr(progress.offerings).forEach(function (o) {
      if (o.status !== 'ready') return;
      arr(o.uses).forEach(function (id) { var n = index[id] ? deviceNeedFor(k, o.service, id) : null; if (n && !out[n.id]) out[n.id] = { product: id, offering: o.id }; });
      var visit = o.visit && treatmentIndex[o.visit] ? treatmentIndex[o.visit] : null, needId = visit ? visit.need : '';
      if (!needId || out[needId]) return;
      var picks = arr(obj(progress.prefer[needId]).systems).concat(arr(obj(progress.prefer[visit.id]).systems)).filter(function (id, i, all) {
        var n = index[id] ? deviceNeedFor(k, o.service, id) : null; return all.indexOf(id) === i && !!n && n.id === needId; });
      if (picks.length === 1) out[needId] = { product: picks[0], offering: o.id };
    });
    return out;
  }

  /* Her opening list: every need her services create, the state each one is in, and the
     checked options for it. */
  /* What the suite she chose for opening provides (format 11). Only a room item, and never over something she owns
     or already ordered: those stand. Nothing is saved for it: choose another suite and the item is back on her list
     as it was, with any quote she had. */
  function suiteGives(k, progress, needId) {
    var at = arr(progress.spaces).findIndex(function (x) { return x.picked; }), sp = at < 0 ? null : progress.spaces[at];
    if (!sp || arr(sp.provides).indexOf(needId) < 0) return null;
    var n = arr(k.needs).find(function (x) { return x.id === needId; }), b = progress.buy[needId] || null;
    if (!n || n.group !== 'room' || (b && ['ordered', 'received', 'owned'].indexOf(b.status) >= 0)) return null;
    return { id: sp.id, label: sp.name || 'Space ' + (at + 1) };
  }
  function buildShop(k, answers, menu, progress, choiceLabels, promote, asOf, listed, plans, menuDevice) {
    promote = promote || {}; menuDevice = menuDevice || {};
    /* A quote with a last day stops counting the day after. It is never replaced by a listed price. */
    var lapsed = function (x) { return !!x && typeof x.quote === 'number' && isDate(x.validUntil) && isDate(asOf) && x.validUntil < asOf; };
    var cat = obj(k.catalog), records = arr(cat.records), index = Object.create(null);
    records.forEach(function (r) { index[r.id] = r; });
    var now = listed ? listed.now : menu.done ? menu.now.map(function (m) { return m.id; }) : arr(answers.services).slice();
    var later = listed ? listed.later : menu.done ? menu.later.map(function (m) { return m.id; }) : [];
    var owned = arr(answers.owned);
    var serviceName = Object.create(null); arr(k.services).forEach(function (sv) { serviceName[sv.id] = sv.name; });
    /* Money she paid, or an order she placed, keeps a need on her list whatever her plan says now. */
    var paidFor = function (n) { var b = progress.buy[n.id]; return !!b && (typeof b.paid === 'number' || b.status === 'ordered' || b.status === 'received' || own(b, 'listed')); };
    /* A need is on her list when one of her services brings it, when money is committed to it, or when
       she made its choice in her journey. A choice she made never disappears from her list or her money. */
    var onMenu = function (n) { return arr(n.services).some(function (s) { return now.indexOf(s) >= 0 || later.indexOf(s) >= 0; }); };
    var viaChoice = function (n) { return !!n.decision && !!choiceLabels[n.decision]; };
    var needs = arr(k.needs).filter(function (n) { return paidFor(n) || onMenu(n) || viaChoice(n); }).map(function (n) {
      var tier = promote[n.id] && n.tier === 'later' ? 'essential' : n.tier;
      var waits = onMenu(n) ? !arr(n.services).some(function (s) { return now.indexOf(s) >= 0; }) : !viaChoice(n);
      var b = progress.buy[n.id] || null, hint = choiceLabels[n.decision] || '';
      var products = records.filter(function (r) { return arr(n.cats).indexOf(r.category) >= 0; }).map(function (r) {
        var first = hint ? hint.toLowerCase().replace(/^an? /, '').split(' ')[0] : '';
        return { id: r.id, record: r, price: priceAt(r, asOf), match: !!first && (r.vendor + ' ' + r.product).toLowerCase().indexOf(first) >= 0, chosen: !!b && b.product === r.id };
      }).sort(function (x, y) { return (y.match - x.match) || (rank(x.price) - rank(y.price)); });
      var record = b && b.product && b.product !== 'other' ? index[b.product] || null : null;
      var fromMenu = !b && !record && menuDevice[n.id] && index[menuDevice[n.id].product] ? menuDevice[n.id] : null, menuRecord = fromMenu ? index[fromMenu.product] : null;
      /* What the assessment already told us she has: a ticked item, or an answer the need names. */
      var fromAnswers = (!!n.owned && owned.indexOf(n.owned) >= 0) || (!!n.ownedWhen && evaluate(n.ownedWhen, { answers: answers }));
      // The suite she chose provides it: nothing to buy, like something she owns, and it says which suite.
      var providedBy = waits || fromAnswers ? null : suiteGives(k, progress, n.id);
      var state = waits ? 'waits' : providedBy ? 'owned' : b ? b.status : fromAnswers ? 'owned' : 'open';
      // Counted from her menu: open, nothing owned, nothing waiting. A quote, an order or "I own this" takes over.
      var viaMenu = !!fromMenu && state === 'open';
      /* An order she placed is a commitment whatever her plan says now. It goes on counting while its
         service waits, at the amount it was placed at. */
      var committed = !!b && (b.status === 'ordered' || b.status === 'received'), held = waits && committed;
      var pr = record ? priceAt(record, asOf) : menuRecord ? priceAt(menuRecord, asOf) : null, live = ['researching', 'awaiting', 'quoted', 'ordered', 'received'].indexOf(state) >= 0 || held;
      // An order she placed stands, whatever happened to the quote behind it.
      var quoteExpired = live && !committed && lapsed(b);
      // The one amount this purchase counts for, and how sure it is.
      var cost = { kind: 'none', value: null, monthly: 0 };
      if (b && typeof b.paid === 'number' && (b.orderedOn || committed)) cost = { kind: 'paid', value: b.paid, monthly: 0 };
      else if (quoteExpired) cost = { kind: 'expired', value: null, was: b.quote, monthly: 0 };
      else if (live && b && typeof b.quote === 'number') cost = { kind: 'quote', value: b.quote, monthly: 0 };
      // The listed price on the day she ordered, kept with the order. Later research never rewrites it.
      else if (b && own(b, 'listed') && (b.orderedOn || committed)) cost = { kind: 'listed-paid', value: b.listed, monthly: 0, promo: null, stale: false, checkedOn: b.orderedOn || '' };
      else if (live && pr && pr.kind !== 'quote') cost = { kind: committed ? 'listed-paid' : 'listed', value: pr.upfront || 0, monthly: 0, promo: pr.promo === null || pr.promo === undefined ? null : pr.promo, stale: pr.stale && !committed, checkedOn: pr.checkedOn,
        /* The number is real and it is not the whole cost: the first payment of a lease, or a fee with the goods extra. */
        partial: pr.kind === 'lease' ? (pr.months ? '' : 'lease') : record.partial === true ? 'part' : '' };
      /* No paid amount, no standing quote, no listed price: her own allowance stands in, labelled as hers.
         It never stands in for a service that waits. */
      else if (live && !held && b && own(b, 'estimate')) cost = { kind: 'estimate', value: b.estimate, monthly: 0, estimatedOn: b.estimatedOn || '' };
      else if (live) cost = { kind: 'unknown', value: null, monthly: 0 };
      // The machine her menu uses, at its listed price: an estimate with its source, never her quote.
      else if (viaMenu && pr && pr.kind !== 'quote') cost = { kind: 'listed', value: pr.upfront || 0, monthly: 0, promo: pr.promo === null || pr.promo === undefined ? null : pr.promo, stale: pr.stale, checkedOn: pr.checkedOn,
        partial: pr.kind === 'lease' ? (pr.months ? '' : 'lease') : menuRecord.partial === true ? 'part' : '' };
      if ((live && !held || viaMenu) && pr && pr.monthly) cost.monthly = pr.monthly;
      /* An allowance on something that waits, or that she set aside, is outside her opening budget. It is
         reported apart, and only where it is the number that would count if she included it. */
      var outside = (waits || state === 'deferred') && !held && b && own(b, 'estimate') && typeof b.paid !== 'number' && typeof b.quote !== 'number' && !(pr && pr.kind !== 'quote') && ['owned', 'dropped'].indexOf(b.status) < 0 ? { kind: 'estimate', value: b.estimate, estimatedOn: b.estimatedOn || '' } : null;
      /* What she signs for beyond today's payment. Kept apart from her cash: it is owed over months, not now.
         Only at the listed terms; a quote she was given has its own terms, which we do not know. */
      if (live && pr && pr.kind === 'lease' && pr.months && ['listed', 'listed-paid', 'paid'].indexOf(cost.kind) >= 0) cost.lease = { months: pr.months, monthly: pr.monthly, payments: pr.payments, total: pr.total };
      var candidates = Object.keys(progress.compare[n.id] || {}).filter(function (pid) { return index[pid] && !(b && b.product === pid); }).map(function (pid) { var c = progress.compare[n.id][pid]; return { id: pid, record: index[pid], price: priceAt(index[pid], asOf), quote: own(c, 'quote') ? c.quote : null, quotedOn: c.quotedOn || '', validUntil: c.validUntil || '', expired: lapsed(c), note: c.note || '' }; });
      /* Which quote is lowest, said only when it can be: at least two quotes that still stand, and one
         strictly below the rest. A listed price is never set against a quote. */
      var optionName = function (r) { return r.vendor.split(' / ')[0] + ' ' + r.product; };
      var weighed = (record ? [{ id: record.id, name: optionName(record), quote: b && own(b, 'quote') ? b.quote : null, quotedOn: b.quotedOn || '', validUntil: b.validUntil || '', expired: quoteExpired, chosen: true }] : [])
        .concat(candidates.map(function (c) { return { id: c.id, name: optionName(c.record), quote: c.quote, quotedOn: c.quotedOn, validUntil: c.validUntil, expired: c.expired, chosen: false }; }));
      var standing = weighed.filter(function (o) { return o.quote !== null && !o.expired; }).sort(function (x, y) { return x.quote - y.quote; });
      var lowest = standing.length >= 2 && standing[0].quote < standing[1].quote ? standing[0].id : '';
      var comparison = { options: weighed, quotes: standing.length, lowest: lowest, complete: weighed.length >= 2 && standing.length === weighed.length,
        waitingOn: weighed.filter(function (o) { return o.quote === null || o.expired; }).map(function (o) { return o.name; }),
        reason: lowest ? '' : weighed.length < 2 ? 'one-option' : standing.length < 2 ? (weighed.some(function (o) { return o.expired; }) ? 'quote-expired' : 'needs-two-quotes') : 'tie' };
      /* Where what she says now and what she has committed to disagree. The order always stands:
         each of these asks her to look, and changes nothing. */
      var conflicts = [];
      if (committed) {
        var the = b.product === 'other' ? (b.name || 'your own choice') : record ? 'the ' + optionName(record) : 'your ' + n.title.toLowerCase();
        var raise = function (kind, text) { conflicts.push({ kind: kind, need: n.id, title: n.title, status: b.status, text: text }); };
        if (waits) { var forNames = arr(n.services).filter(function (sid) { return later.indexOf(sid) >= 0; }).map(function (sid) { return serviceName[sid]; }).filter(Boolean);
          raise('service-later', 'You ordered ' + the + (forNames.length ? ' for ' + forNames.join(' and ') + ', which you moved to later.' : ' for a service that is no longer in your plan.') + ' The order stands. Check whether you still want it.'); }
        var pref = obj(progress.prefer[n.id]), named = arr(pref.systems).filter(function (pid) { return index[pid]; });
        if (record && named.length && named.indexOf(record.id) < 0) raise('prefers-another', 'You ordered ' + the + '. Your vision now names the ' + named.map(function (pid) { return optionName(index[pid]); }).join(' and the ') + '. The order stands until you change it.');
        if (pref.owned === true) raise('said-owned', 'You said you already have one, and you also ordered ' + the + '. Check that you need both.');
        var chosenSuite = arr(progress.spaces).find(function (x) { return x.picked; });
        if (n.group === 'room' && chosenSuite && arr(chosenSuite.provides).indexOf(n.id) >= 0) raise('suite-provides', 'You ordered ' + the + ', and ' + (chosenSuite.name || 'the suite you chose') + ' also provides one. The order stands. Check that you need both.');
        var dec = n.decision ? arr(k.decisions).find(function (d) { return d.id === n.decision; }) || null : null, savedChoice = dec ? progress.decisions[dec.id] || null : null;
        var opt = savedChoice ? arr(dec.options).find(function (o) { return o.id === savedChoice.option; }) || null : null;
        if (opt && (opt.owns || (opt.product && record && opt.product !== record.id))) raise('decision-differs', 'You ordered ' + the + '. Your choice in your journey now says ' + opt.label + '. The order stands until you change it.');
      }
      return {
        id: n.id, group: n.group, title: n.title, tier: tier, tierLabel: TIERS[tier] || '', promoted: tier !== n.tier, art: n.art || '', why: n.why, decision: n.decision || '', choice: hint, ownable: !!n.owned,
        /* The machine a treatment on her menu uses, counted at its listed price (Build 103). Present only then. */
        ...(viaMenu && cost.kind === 'listed' ? { viaMenu: true, menuOffering: fromMenu.offering, menuProduct: { id: menuRecord.id, record: menuRecord, price: pr } } : {}),
        state: state, providedBy: providedBy, fromAnswers: fromAnswers && !b, waitsFor: waits ? arr(n.services).filter(function (s) { return later.indexOf(s) >= 0; }) : [],
        products: products, product: record ? { id: record.id, record: record, price: pr, supplies: modelSupplies(k, record.id, asOf) } : null,
        name: b && b.product === 'other' ? b.name || 'Your own choice' : record ? record.vendor.split(' / ')[0] + ' ' + record.product : '',
        buy: b ? buyOut(b) : null, committed: committed, held: held, conflicts: conflicts, retired: false,
        quoteExpired: quoteExpired, candidates: candidates, comparison: comparison,
        cost: cost, outside: outside, priced: products.some(function (p) { return p.price.kind !== 'quote'; }), coveredBy: '',
        late: !!(b && b.eta && progress.openingDate && b.eta > progress.openingDate && state !== 'received')
      };
    });
    /* Planning lines: one for each treatment or service she selected that our research does not cover, and
       one for any saved planning entry that carries real money, whatever her vision says now. When research
       has arrived for the subject, her entry is listed for her to place and is not counted on its own,
       except an order or a payment, which always stands. */
    var planning = [], reconcile = [], handled = Object.create(null), chosenPlans = arr(plans);
    var planKeys = chosenPlans.map(function (x) { return x.id; });
    Object.keys(progress.buy).forEach(function (id) { if (id.indexOf(PLAN) === 0 && planKeys.indexOf(id) < 0) planKeys.push(id); });
    planKeys.forEach(function (id) {
      var sub = planSubject(k, id); if (!sub) return;
      var sel = chosenPlans.find(function (x) { return x.id === id; }) || null, b = progress.buy[id] || null;
      var placed = !!b && (typeof b.paid === 'number' || b.status === 'ordered' || b.status === 'received');
      var pending = sub.researched;
      if (pending) {
        if (!b || (b.status === 'dropped' && !placed)) return;
        reconcile.push({ id: id, subject: { kind: sub.kind, id: sub.id, name: sub.name, service: sub.service }, entry: buyOut(b), stands: placed,
          options: planOptions(k, sub).map(function (n) { return { need: n.id, title: n.title, occupied: !!progress.buy[n.id], closest: n.id === sub.need }; }) });
        if (!placed) return;
      } else if (!sel && !placed) return;
      var intent = sel && !pending ? sel.intent : '', waits = intent !== 'open';
      var committed = !!b && (b.status === 'ordered' || b.status === 'received'), held = waits && committed;
      var state = waits ? 'waits' : b ? b.status : 'open';
      var live = ['researching', 'awaiting', 'quoted', 'ordered', 'received'].indexOf(state) >= 0 || held;
      var quoteExpired = live && !committed && lapsed(b);
      var cost = { kind: 'none', value: null, monthly: 0 };
      if (b && typeof b.paid === 'number' && (b.orderedOn || committed)) cost = { kind: 'paid', value: b.paid, monthly: 0 };
      else if (quoteExpired) cost = { kind: 'expired', value: null, was: b.quote, monthly: 0 };
      else if (live && typeof b.quote === 'number') cost = { kind: 'quote', value: b.quote, monthly: 0 };
      else if (live && !held && own(b, 'estimate')) cost = { kind: 'estimate', value: b.estimate, monthly: 0, estimatedOn: b.estimatedOn || '' };
      else if (live) cost = { kind: 'unknown', value: null, monthly: 0 };
      var outside = (waits || state === 'deferred') && !held && b && own(b, 'estimate') && typeof b.paid !== 'number' && typeof b.quote !== 'number' && ['owned', 'dropped'].indexOf(b.status) < 0 ? { kind: 'estimate', value: b.estimate, estimatedOn: b.estimatedOn || '' } : null;
      var forWhat = plainName(sub.name), conflicts = [];
      if (committed && waits) conflicts.push({ kind: 'service-later', need: id, title: 'Equipment and supplies for ' + forWhat, status: b.status,
        text: 'You ordered ' + (b.product === 'other' && b.name ? b.name : 'equipment') + ' for ' + forWhat + (pending ? ', which now has researched options.' : sel ? ', which is not in your opening plan now.' : ', which is no longer in your vision.') + ' The order stands. Check whether you still want it.' });
      planning.push({ id: id, plan: true, researched: false, reconcile: pending, subject: { kind: sub.kind, id: sub.id, name: sub.name, service: sub.service }, intent: intent,
        group: 'plan', title: 'Equipment and supplies for ' + forWhat, tier: '', tierLabel: '', promoted: false, art: '', why: PLAN_WHY, decision: '', choice: '', ownable: true,
        state: state, fromAnswers: false, waitsFor: waits && sel ? [sub.service] : [], products: [], product: null,
        name: b && b.product === 'other' ? b.name || 'Your own choice' : '', buy: b ? buyOut(b) : null, committed: committed, held: held, conflicts: conflicts, retired: false,
        quoteExpired: quoteExpired, candidates: [], comparison: { options: [], quotes: 0, lowest: '', complete: false, waitingOn: [], reason: 'one-option' },
        cost: cost, outside: outside, priced: false, coveredBy: '', late: !!(b && b.eta && progress.openingDate && b.eta > progress.openingDate && state !== 'received') });
      handled[id] = true;
    });
    /* Money she spent on something this knowledge no longer lists is still her money. It is kept as
       history, under the name she saw, and nothing else is said about it. */
    var listedNeed = Object.create(null); arr(k.needs).forEach(function (n) { listedNeed[n.id] = true; });
    Object.keys(progress.buy).forEach(function (id) {
      var b = progress.buy[id], placed = !!b.orderedOn || b.status === 'ordered' || b.status === 'received', value = typeof b.paid === 'number' ? b.paid : own(b, 'listed') ? b.listed : null;
      if (listedNeed[id] || handled[id] || !placed || value === null) return;
      var record = b.product && b.product !== 'other' ? index[b.product] || null : null;
      needs.push({ id: id, group: '', title: 'An earlier purchase', tier: 'later', tierLabel: TIERS.later, promoted: false, art: '', why: '', decision: '', choice: '', ownable: false, coveredBy: '',
        state: 'dropped', fromAnswers: false, waitsFor: [], products: [], product: record ? { id: record.id, record: record, price: priceAt(record, asOf), supplies: [] } : null,
        name: b.product === 'other' ? b.name || 'Your own choice' : record ? record.vendor.split(' / ')[0] + ' ' + record.product : '',
        buy: buyOut(b), committed: b.status === 'ordered' || b.status === 'received', held: false, conflicts: [], retired: true, quoteExpired: false, candidates: [],
        comparison: { options: [], quotes: 0, lowest: '', complete: false, waitingOn: [], reason: 'one-option' },
        cost: { kind: typeof b.paid === 'number' ? 'paid' : 'listed-paid', value: value, monthly: 0 }, priced: false, late: false });
    });
    /* A tool she chose for one job may already do another. That second job is not offered again:
       it is marked as covered, by name, and left for her to confirm. */
    var chosenTools = needs.filter(function (n) { return n.group === 'software' && n.product && ['researching', 'awaiting', 'quoted', 'ordered', 'received'].indexOf(n.state) >= 0; });
    JOBS.forEach(function (j) {
      var target = needs.find(function (n) { return n.id === j[2] && n.state === 'open'; });
      if (!target || target.coveredBy) return;
      var by = chosenTools.find(function (n) { return n.id !== target.id && covers(n.product.record).indexOf(j[0]) >= 0; });
      if (by && JOB_OF[target.id] === j[0]) target.coveredBy = by.name;
    });
    /* One machine can serve two of her treatments: a platform for hair removal and IPL, a diamond unit for facials
       and microdermabrasion. Once she has a product in hand or in her plan for one need, another need that offers
       the same product is marked as covered by it, by name, for her to confirm. Nothing is bought twice by default. */
    var inHandOrPlan = ['researching', 'awaiting', 'quoted', 'ordered', 'received'];
    needs.forEach(function (target) {
      if (target.state !== 'open' || target.coveredBy) return;
      var by = needs.find(function (n) { return n.id !== target.id && n.product && n.product.id && inHandOrPlan.indexOf(n.state) >= 0 && arr(target.products).some(function (p) { return p.id === n.product.id; }); });
      if (by) target.coveredBy = by.name;
    });
    var groups = arr(k.needGroups).map(function (g) { return { id: g[0], name: g[1], needs: needs.filter(function (n) { return n.group === g[0]; }) }; }).filter(function (g) { return g.needs.length; });
    var conflicts = needs.concat(planning).reduce(function (list, n) { return list.concat(n.conflicts); }, []);
    return { checkedOn: cat.checkedOn || '', needs: needs, planning: planning, reconcile: reconcile, groups: groups, conflicts: conflicts, queue: buildQueue(needs, answers), services: { now: now, later: later }, supplies: obj(k.supplies), index: index };
  }

  /* What to do about each thing on her list, in the order it deserves attention. Every need is in
     exactly one group. This arranges her list. It changes no status and confirms no requirement. */
  var QUEUE = ['review', 'compare', 'planned', 'buyWhenConvenient', 'alreadyHave', 'later'];
  function buildQueue(needs, answers) {
    var groups = {}, exploring = obj(answers).stage === 'exploring';
    QUEUE.forEach(function (g) { groups[g] = []; });
    needs.forEach(function (n) {
      if (n.state === 'dropped') return;
      var put = function (g, why) { groups[g].push({ id: n.id, title: n.title, state: n.state, tier: n.tier, why: why }); };
      if (arr(n.conflicts).length) put('review', n.conflicts[0].text);
      else if (n.state === 'owned') put('alreadyHave', n.providedBy ? n.providedBy.label + ' provides it.' : 'You already have it.');
      else if (n.coveredBy) put('alreadyHave', n.coveredBy + ' already lists this. Check that it does what you need.');
      else if (n.state === 'received') put('alreadyHave', 'It has arrived.');
      else if (n.state === 'ordered') put('review', n.late ? 'Ordered, and due after your opening date.' : 'Ordered. Check it when it arrives.');
      else if (n.quoteExpired) put('review', 'Your quote has run out. Ask them to confirm the price.');
      else if (n.state === 'waits') put('later', 'It waits for a service you are not opening with yet.');
      else if (n.state === 'deferred') put('later', 'You set it aside for later.');
      else if (n.tier === 'later') put('later', 'Not needed to open.');
      else if (exploring) put('later', 'You are still exploring. Nothing needs buying yet.');
      else if (n.cost.kind === 'listed' && n.cost.stale) put('review', 'The listed price was last checked on ' + n.cost.checkedOn + '. Check it again before you count on it.');
      else if (n.candidates.length) put('compare', 'You are weighing ' + (n.candidates.length + (n.product ? 1 : 0)) + ' options.');
      else if (n.state === 'open' && n.tier === 'essential') put('compare', 'A choice to make before you buy.');
      else if (n.state !== 'open') put('planned', 'In your plan, not ordered yet.');
      else put('buyWhenConvenient', 'Simple to pick up whenever it suits you.');
    });
    return { order: QUEUE.slice(), groups: groups, count: QUEUE.reduce(function (t, g) { return t + groups[g].length; }, 0) };
  }

  /* What her chosen tools cover, job by job. Only features recorded from each company's own page
     count. A job with two tools is a question to check; a job with none is a gap. */
  var WEB_PAGE = { GlossGenius: true, Square: true };
  var JOBS = [['email', 'Business email', 'email'], ['booking', 'Online booking', 'booking'], ['payments', 'Card payments', 'booking'], ['clinical records', 'Clinical records', 'records'], ['booking page', 'A booking page clients can find', 'booking']];
  var JOB_OF = { email: 'email', booking: 'booking', records: 'clinical records' };
  /* What she told the assessment she already runs, job by job. */
  var HAS_TODAY = { email: 'email', booking: 'booking', payments: 'payments', 'booking page': 'website' };
  function covers(r) {
    var c = caps(r).slice();
    if (r.category === 'Business email / productivity') c.push('email');
    if (WEB_PAGE[r.vendor] && (r.category === 'Booking / POS' || r.category === 'Clinical practice platform')) c.push('booking page');
    return c;
  }
  function buildStack(shop, answers) {
    var tools = shop.needs.filter(function (n) { return n.group === 'software' && n.product && ['researching', 'awaiting', 'quoted', 'ordered', 'received'].indexOf(n.state) >= 0; });
    var needsRecords = shop.needs.some(function (n) { return n.id === 'records' && n.state !== 'waits'; });
    return JOBS.filter(function (j) { return j[0] !== 'clinical records' || needsRecords; }).map(function (j) {
      var by = tools.filter(function (n) { return covers(n.product.record).indexOf(j[0]) >= 0; });
      var today = !by.length && ((!!HAS_TODAY[j[0]] && arr(answers.digital).indexOf(HAS_TODAY[j[0]]) >= 0) || (j[0] === 'clinical records' && shop.needs.some(function (n) { return n.id === 'records' && n.state === 'owned'; })));
      return { id: j[0], label: j[1], need: j[2], by: by.map(function (n) { return { need: n.id, name: n.name }; }), status: by.length > 1 ? 'double' : by.length === 1 ? 'covered' : today ? 'today' : 'open' };
    });
  }

  /* Her money, in six kinds that are never mixed: spent (she paid), quoted (a supplier confirmed), listed
     (an advertised price we checked, called "planned" here), estimated (her own allowance), committed
     (payments she signs for beyond today) and unknown (still needs research or a price).
     An unknown is never a zero, and her own allowance is never called a price. */
  function buildMoney(shop, progress) {
    var out = { capital: progress.capital, actualPaid: 0, ordersAtList: 0, verifiedListed: 0, listedToCheck: 0, spent: 0, quoted: 0, planned: 0, promo: 0, monthlyPlan: 0, spentAtList: 0, unpriced: [], unchosen: [], unchecked: [], partial: [], subscriptions: [], lines: [], history: [], late: [], expired: [], stale: [], committed: 0, commitments: [], estimated: 0, estimates: [], estimatedOutside: 0, estimatesOutside: [], unplanned: [] };
    shop.needs.concat(arr(shop.planning)).forEach(function (n) {
      var c = n.cost, s = n.state;
      if (c.kind === 'paid') out.actualPaid += c.value;
      if (c.kind === 'listed-paid') out.ordersAtList += c.value;
      if (c.lease) { out.committed += c.lease.payments; out.commitments.push({ need: n, months: c.lease.months, monthly: c.lease.monthly, payments: c.lease.payments, total: c.lease.total }); }
      if (n.held && c.lease) {
        out.monthlyPlan += c.lease.monthly;
        out.subscriptions.push({ need: n, monthly: c.lease.monthly });
      }
      // Money already spent stays spent, whatever happens to the plan afterwards.
      var aside = ['waits', 'deferred', 'dropped', 'owned'].indexOf(s) >= 0;
      if (aside && c.kind === 'paid') { out.spent += c.value; out.history.push(n); return; }
      if (aside && c.kind === 'listed-paid') { out.spent += c.value; out.spentAtList++; out.history.push(n); return; }
      // An order placed at a quoted price, for a service she has since moved to later, is still owed.
      if (aside && n.held && c.kind === 'quote') { out.quoted += c.value; out.lines.push(n); return; }
      // An allowance on something outside her opening budget is reported, and counted in no total of that budget.
      if (aside) { if (n.outside) { out.estimatedOutside += n.outside.value; out.estimatesOutside.push(n); } return; }
      if (s === 'open' && !n.viaMenu) { if (n.plan) out.unplanned.push(n); else if (!n.coveredBy && (n.tier === 'essential' || n.tier === 'recommended')) (n.priced ? out.unchosen : out.unchecked).push(n); return; }
      if (c.kind === 'paid') out.spent += c.value;
      else if (c.kind === 'listed-paid') { out.spent += c.value; out.spentAtList++; }
      else if (c.kind === 'quote') out.quoted += c.value;
      else if (c.kind === 'listed') {
        if (n.product && n.product.record.onPage === true && !c.stale) out.verifiedListed += c.value;
        else out.listedToCheck += c.value;
        out.planned += c.value; if (c.promo !== null && c.promo !== undefined) out.promo += c.value - c.promo; if (c.stale) out.stale.push(n); if (c.partial) out.partial.push(n); }
      // A quote that has run out is unknown again. It is not counted, and no listed price takes its place.
      else if (c.kind === 'expired') { out.unpriced.push(n); out.expired.push(n); }
      else if (c.kind === 'unknown') out.unpriced.push(n);
      // Her own allowance: its own total, never added to what is known.
      else if (c.kind === 'estimate') { out.estimated += c.value; out.estimates.push(n); }
      if (c.monthly) { out.monthlyPlan += c.monthly; out.subscriptions.push({ need: n, monthly: c.monthly }); }

      if (n.late) out.late.push(n);
      out.lines.push(n);
    });
    ['actualPaid', 'ordersAtList', 'verifiedListed', 'listedToCheck', 'spent', 'quoted', 'planned', 'promo', 'monthlyPlan', 'committed', 'estimated', 'estimatedOutside'].forEach(function (f) { out[f] = Math.round(out[f] * 100) / 100; });
    out.known = Math.round((out.spent + out.quoted + out.planned) * 100) / 100;
    out.left = out.capital === null ? null : Math.round((out.capital - out.known) * 100) / 100;
    // A lease counted at its first payment, or a fee whose goods are extra, is a known number and an unfinished one.
    /* What is left after known costs, and apart from it what would be left if her own allowances held. */
    out.leftAfterEstimates = out.capital === null ? null : Math.round((out.capital - out.known - out.estimated) * 100) / 100;
    // An allowance is a plan, not a price: her money is never complete because of one, nor while a planning line is empty.
    out.complete = !out.unpriced.length && !out.unchosen.length && !out.unchecked.length && !out.partial.length && !out.estimates.length && !out.unplanned.length;
    /* Everything in her opening budget that has no number yet, in one list, with the reason. */
    var why = function (list, reason) { return list.map(function (n) { return { id: n.id, title: n.title, plan: n.plan === true, reason: typeof reason === 'function' ? reason(n) : reason }; }); };
    out.unknown = why(out.unpriced, function (n) { return n.cost.kind === 'expired' ? 'quote-expired' : n.plan ? 'not-researched' : 'needs-a-price'; }).concat(why(out.unchosen, 'not-chosen'), why(out.unchecked, 'no-checked-price'), why(out.unplanned, 'not-researched'));
    out.kinds = { spent: out.spent, quoted: out.quoted, listed: out.planned, estimated: out.estimated, committed: out.committed, unknown: out.unknown.length };
    /* How many amounts in her plan need another look: a quote that ran out, or a listed price read too long ago. */
    out.toCheck = out.expired.length + out.stale.length;
    // Two tools in her plan that both list the same job. A question to check, never a verdict.
    var tools = out.lines.filter(function (n) { return n.product && caps(n.product.record).indexOf('booking') >= 0; });
    out.overlaps = [];
    if (tools.length > 1) {
      var keep = tools.find(function (n) { return caps(n.product.record).indexOf('clinical records') >= 0; }) || tools[0];
      var drop = tools.filter(function (n) { return n !== keep; });
      out.overlaps.push({ job: 'booking and payments', keep: keep, drop: drop, monthly: drop.reduce(function (t, n) { return t + (n.cost.monthly || 0); }, 0) });
    }
    return out;
  }

  /* Her launch menu: the services she is considering, where each stands, and what her list follows. A part of build (register E-23). */
  function menuPart(c) {
    var k = c.k, answers = c.answers, progress = c.progress, facts = c.facts;
    /* Her launch menu. Each service she is considering gets three quick checks and a place:
       open with it, or add it later. Everything after this follows the services she opens with. */
    var serviceIndex = Object.create(null); arr(k.services).forEach(function (s) { serviceIndex[s.id] = s; });
    var fromAssessment = arr(answers.services).filter(function (s) { return serviceIndex[s]; });
    var considering = arr(k.services).map(function (sv) { return sv.id; }).filter(function (sid) { var m = progress.menu[sid] || {}; return !m.removed && (fromAssessment.indexOf(sid) >= 0 || m.added === true); });
    var treatmentIndex = Object.create(null); arr(k.treatments).forEach(function (t) { treatmentIndex[t.id] = t; });
    var menuItems = considering.map(function (sid) {
      var saved = progress.menu[sid] || {}, def = serviceIndex[sid], suggest = '', reason = '';
      var answered = !!(saved.scope && saved.ready && saved.afford);
      if (saved.scope === 'no') { suggest = 'later'; reason = 'It is outside what your license covers today.'; }
      else if (saved.ready === 'no') { suggest = 'later'; reason = 'Add it once you have trained for it.'; }
      else if (saved.afford === 'no') { suggest = 'later'; reason = 'Add it once you can fund what it needs.'; }
      else if (answered && saved.scope === 'yes' && saved.ready === 'yes' && saved.afford === 'yes') { suggest = 'now'; reason = 'You can offer it, you are ready, and you can fund it.'; }
      else if (answered) {
        var first = [saved.scope === 'unsure' ? 'checked your scope' : '', saved.ready === 'training' ? 'finished your training' : '', saved.afford === 'tight' ? 'priced what it needs' : ''].filter(Boolean);
        suggest = 'later'; reason = 'Open with it once you have ' + first.join(' and ') + '.';
      }
      var ticked = arr(saved.treatments).filter(function (t) { return treatmentIndex[t] && treatmentIndex[t].service === sid; });
      var intents = intentsOf(saved, ticked), defaultIntent = intents.def, tIntent = intents.tIntent, standing = intents.standing;
      return { id: sid, name: def.name, icon: def.icon || '', needs: def.needs, scope: saved.scope || '', ready: saved.ready || '', afford: saved.afford || '', answered: answered, suggest: suggest, reason: reason, place: saved.place || ticked.length ? (standing === 'open' ? 'now' : 'later') : '',
        // Candle 01: what she intends, and separately what is confirmed.
        intent: standing, defaultIntent: defaultIntent, chosen: !!(saved.intent || saved.place || ticked.length), fromAssessment: fromAssessment.indexOf(sid) >= 0,
        researched: def.researched === true,
        confirmation: def.researched !== true ? 'unresearched' : saved.scope === 'yes' ? 'reported' : saved.scope === 'no' ? 'outside' : 'needed',
        treatments: ticked, tIntent: tIntent };
    });
    var menu = { items: menuItems, needsServices: menuItems.length === 0, done: menuItems.length > 0 && (!!progress.vision.savedOn || menuItems.every(function (m) { return m.place; })), now: menuItems.filter(function (m) { return m.place !== 'later'; }), later: menuItems.filter(function (m) { return m.place === 'later'; }) };
    /* She took every service off her menu. Nothing from the assessment comes back in its place:
       no requirement, no purchase, no step. What she paid for or ordered still stands. */
    menu.cleared = menuItems.length === 0 && Object.keys(progress.menu).some(function (sid) { return progress.menu[sid].removed === true && serviceIndex[sid]; });
    if (menuItems.length) facts.answers.services = menu.now.map(function (m) { return m.id; });
    else if (menu.cleared) facts.answers.services = [];
    facts.answers.menuPlanning = progress.vision.savedOn || progress.offerings.length ? 'active' : 'draft';
    facts.answers.openingVisits = menu.now.flatMap(function (service) {
      var selected = service.treatments.filter(function (id) { return (service.tIntent[id] || service.defaultIntent) === 'open'; });
      return selected.concat(arr(progress.offerings).filter(function (o) {
        return o.service === service.id && o.visit && (!service.tIntent[o.visit] || service.tIntent[o.visit] === 'open');
      }).map(function (o) { return o.visit; }));
    });
    /* Her vision counts as she builds it (E-37, the founder, December 1, 2026). Her opening list and
       money follow her menu as it stands, saved or not: a service she has not touched keeps its
       questionnaire answer, one she set to consider or later waits, one she took off is gone. Before
       there is any menu, the questionnaire stands. Payments, orders and quotes keep their needs anyway. */
    var listed = { now: menuItems.length ? menu.now.map(function (m) { return m.id; }) : menu.cleared ? [] : arr(answers.services).slice(), later: menuItems.length ? menu.later.map(function (m) { return m.id; }) : [] };
    var menuFirst = menuItems.length > 0 && !menu.done;
    return { serviceIndex: serviceIndex, fromAssessment: fromAssessment, treatmentIndex: treatmentIndex, menuItems: menuItems, menu: menu, listed: listed, menuFirst: menuFirst };
  }
  /* Her journey: every candle with its decisions, steps and dates, the next thing to do, and what to ask her. A part of build (register E-23). */
  function journeyPart(c) {
    var k = c.k, asOf = c.asOf, progress = c.progress, answers = c.answers, facts = c.facts, menu = c.menu, listed = c.listed, menuFirst = c.menuFirst;
    /* From the source: her state's own pages where we have checked them, else a national directory. */
    var stateInfo = obj(k.states)[answers.region] || null;
    function stateLink(kind) { return stateInfo ? arr(stateInfo.links).find(function (l) { return l.kind === kind; }) || null : null; }
    var stepIndex = Object.create(null), decIndex = Object.create(null);
    arr(k.steps).forEach(function (s) { stepIndex[s.id] = s; });
    arr(k.decisions).forEach(function (d) { decIndex[d.id] = d; });
    /* Build 132: a line her opening menu already uses brings that line's own steps, whether or not she recorded the
       line as her choice. A treatment she opens with uses a Face Reality product, so the certification step is on her
       plan, once; a tick she already gave it stands. */
    var menuBrands = openingLines(k, progress, c.menuItems);
    function usedByMenu(o) { return !!o.product && arr(k.brands).some(function (b) { return menuBrands.indexOf(b.id) >= 0 && arr(b.ledger).indexOf(o.product) >= 0; }); }

    var catIndex = Object.create(null), needIndex = Object.create(null);
    arr(obj(k.catalog).records).forEach(function (r) { catIndex[r.id] = r; });
    arr(k.needs).forEach(function (n) { needIndex[n.id] = n; });
    /* Prepared messages speak in her own details. Anything we do not know stays a plain word. */
    function fill(text, needId) {
      var b = progress.buy[needId] || null, rec = b && catIndex[b.product] ? catIndex[b.product] : null, n = needIndex[needId];
      var svc = menu.now.map(function (m) { return m.name.toLowerCase(); });
      return String(text || '').replace(/\{(practice|services|product|vendor|state|role)\}/g, function (_, key) {
        if (key === 'practice') return progress.blanks.practice_name || 'my practice';
        if (key === 'services') return svc.length ? svc.join(' and ') : 'aesthetic services';
        if (key === 'state') return answers.region && answers.region !== 'undecided' ? answers.region : 'my state';
        if (key === 'role') return ROLE_WORDS[answers.role] || 'licensed professional';
        if (key === 'vendor') return rec ? rec.vendor.split(' / ')[0] : 'your company';
        return b && b.product === 'other' && b.name ? b.name : rec ? 'the ' + rec.vendor.split(' / ')[0] + ' ' + rec.product : n ? 'a ' + n.title.toLowerCase() : 'this item';
      });
    }
    /* The same test her list uses, so her journey never asks her to buy something her list does not hold. */
    function needListed(needId) {
      var n = needIndex[needId]; if (!n) return true;
      var b = progress.buy[needId] || null;
      if (b && (typeof b.paid === 'number' || b.status === 'ordered' || b.status === 'received' || own(b, 'listed'))) return true;
      if (arr(n.services).some(function (sv) { return listed.now.indexOf(sv) >= 0 || listed.later.indexOf(sv) >= 0; })) return true;
      var d = n.decision ? decIndex[n.decision] : null, saved = d ? progress.decisions[d.id] : null;
      return !!d && !!saved && evaluate(d.appliesWhen, facts) && (saved.option === 'other' || arr(d.options).some(function (o) { return o.id === saved.option; }));
    }
    var start = progress.startedOn || asOf;
    var opening = progress.openingDate || (isDate(answers.target) ? answers.target : '');
    var assumed = !opening;
    var span = opening ? Math.max(daysBetween(start, opening), 28) : DEFAULT_SPAN;
    function cap(date) { return opening && date > opening ? opening : date; }

    var areas = arr(k.areas).map(function (a) {
      var lit = !!a.litWhen && evaluate(a.litWhen, facts);
      var base = progress.opened[a.id] || start, seen = Object.create(null);
      var area = { id: a.id, name: a.name, headline: a.headline, after: arr(a.after).slice(), later: arr(a.later).slice(), lit: lit, litNote: lit ? a.litNote || '' : '', target: cap(addDays(start, Math.round(a.at * span))), decisions: [], steps: [], blocker: a.blocker || '' };
      function step(s, stepBase, decisionId, early) {
        if (seen[s.id] || !evaluate(s.appliesWhen, facts)) return;
        // An early step (1.8.57) can wait until its decision brings it: it holds nothing back and is never late.
        var canWait = !!s.canWait || !!early;
        seen[s.id] = true;
        var saved = progress.steps[s.id] || {}, pre = !!s.doneWhen && evaluate(s.doneWhen, facts);
        var as = s.assist ? obj(s.assist) : null, b = as && as.need ? progress.buy[as.need] || null : null, bs = b ? b.status : '';
        // Her suite provides it (Build 123): its purchase steps are reached, as they are for something she owns.
        if (as && as.need && suiteGives(k, progress, as.need)) bs = 'owned';
        // A purchase she set aside takes its steps with it. So does one that is not on her list at all.
        if (as && as.stage && (bs === 'deferred' || bs === 'dropped' || !needListed(as.need))) return;
        // A purchase step is done when the purchase really reached that stage, never by a tick alone.
        var reached = !as || !as.stage ? null
          : as.stage === 'quote' ? !!b && (typeof b.quote === 'number' || ['ordered', 'received', 'owned'].indexOf(bs) >= 0)
          : as.stage === 'order' ? ['ordered', 'received', 'owned'].indexOf(bs) >= 0
          : as.stage === 'receive' ? ['received', 'owned'].indexOf(bs) >= 0
          : bs === 'owned' && saved.done === true;
        var done = reached === null ? (saved.done === true || ((pre || lit) && saved.done !== false)) : reached;
        var due = cap(saved.due || addDays(stepBase, s.offsetDays));
        var official = s.stateLink ? stateLink(s.stateLink) : null;
        area.steps.push({ id: s.id, areaId: a.id, decisionId: decisionId || '', title: s.title, how: s.how, minutes: s.minutes, link: official ? official.url : s.link || '', linkLabel: official ? official.label : s.linkLabel || '', canWait: canWait, who: saved.who || '', goto: s.goto || '', gotoLabel: s.gotoLabel || '', logo: !!s.logo, due: due, done: done, fromAssessment: reached === null && done && saved.done !== true, overdue: !done && due < asOf, moved: !!saved.due, note: saved.note || '', doneOn: saved.date || '',
          assist: as ? { to: as.to || '', message: as.message ? fill(as.message, as.need) : '', asks: arr(as.asks).slice(), stage: as.stage || '', need: as.need || '', view: as.view || '', records: arr(as.records).slice(), sources: as.sources === true, noteLabel: as.noteLabel || '' } : null });
      }
      arr(a.items).forEach(function (ref) {
        var d = decIndex[ref];
        if (!d) { if (stepIndex[ref]) step(stepIndex[ref], base); return; }
        if (!evaluate(d.appliesWhen, facts)) return;
        var options = arr(d.options).filter(function (o) { return evaluate(o.showWhen, facts); });
        var pick = options.find(function (o) { return o.pickWhen && evaluate(o.pickWhen, facts); });
        var saved = progress.decisions[d.id];
        var chosen = saved && (saved.option === 'other' || arr(d.options).some(function (o) { return o.id === saved.option; })) ? saved : null;
        var settled = !chosen && (lit || (!!d.settledWhen && evaluate(d.settledWhen, facts)));
        var chosenOption = chosen && chosen.option !== 'other' ? arr(d.options).find(function (o) { return o.id === chosen.option; }) : null;
        var decision = {
          id: d.id, areaId: a.id, title: d.title, why: d.why, otherLabel: d.otherLabel, need: d.need || '',
          status: chosen ? 'made' : settled ? 'settled' : 'open',
          due: cap(addDays(base, d.dueDays || 5)),
          pickId: pick ? pick.id : '', pickWhy: pick ? pick.pickWhy : '',
          blanks: arr(d.blanks).slice(),
          options: options.map(function (o) { return { id: o.id, label: o.label, bestIf: o.bestIf, points: arr(o.points).slice(), price: o.price || '', priceCheckedOn: o.priceCheckedOn || '', priceStale: isDate(o.priceCheckedOn) && daysBetween(o.priceCheckedOn, asOf) > FRESH_DAYS, logo: o.logo || '', icon: o.icon || '', palette: arr(o.palette).slice(), link: o.link || '', linkLabel: o.linkLabel || '', weCanSetUp: !!o.weCanSetUp, pick: !!pick && pick.id === o.id, owns: !!o.owns, product: o.product && catIndex[o.product] ? { id: o.product, record: catIndex[o.product], price: price(catIndex[o.product]), photo: catIndex[o.product].photo || '' } : null }; }),
          chosen: chosen ? { option: chosen.option, ...(chosen.detail ? {detail:chosen.detail} : {}), label: chosenOption ? chosenOption.label : (chosen.other || d.otherLabel), date: chosen.date || '', palette: chosenOption ? arr(chosenOption.palette).slice() : [], link: chosenOption ? chosenOption.link || '' : '', linkLabel: chosenOption ? chosenOption.linkLabel || '' : '' } : null,
          setupRequested: !!progress.setup[d.id]
        };
        decision.overdue = decision.status === 'open' && decision.due < asOf;
        area.decisions.push(decision);
        if (chosen) (chosenOption ? arr(chosenOption.steps) : arr(d.otherSteps)).forEach(function (sid) { if (stepIndex[sid]) step(stepIndex[sid], chosen.date || asOf, d.id); });
        arr(d.options).forEach(function (o) { if (o !== chosenOption && arr(o.steps).length && usedByMenu(o)) arr(o.steps).forEach(function (sid) { if (stepIndex[sid]) step(stepIndex[sid], asOf, d.id); }); });
      });
      // Steps she may start before their decision. One a decision already placed above keeps that place and its dates.
      arr(a.early).forEach(function (ref) { if (stepIndex[ref]) step(stepIndex[ref], asOf, '', true); });
      area.steps.sort(function (x, y) { return x.due < y.due ? -1 : x.due > y.due ? 1 : 0; });
      var openDecisions = area.decisions.filter(function (d) { return d.status === 'open'; }).length;
      // Steps that can wait never hold an area back.
      var needed = area.steps.filter(function (s) { return !s.canWait; });
      var openSteps = needed.filter(function (s) { return !s.done; }).length;
      area.total = area.decisions.length + needed.length;
      area.doneCount = area.total - openDecisions - openSteps;
      area.done = area.total > 0 && openDecisions === 0 && openSteps === 0;
      area.started = area.decisions.some(function (d) { return d.status === 'made'; }) || area.steps.some(function (s) { return s.done && !s.fromAssessment; });
      return area;
    });
    var byId = Object.create(null); areas.forEach(function (a) { byId[a.id] = a; });
    areas.forEach(function (a) {
      var waiting = a.after.filter(function (x) { return byId[x] && !byId[x].done; });
      a.locked = waiting.length > 0 && !progress.opened[a.id] && !a.started && !a.done;
      a.unlockedBy = waiting.map(function (x) { return byId[x].name; });
      a.overdue = !a.done && a.target < asOf;
      // A candle she lit that has work on it again: her circumstances changed.
      a.review = !a.done && !!progress.lit[a.id];
      a.litOn = progress.lit[a.id] || '';
    });

    var order = areas.filter(function (a) { return a.blocker && a.blocker === answers.blocker; }).concat(areas.filter(function (a) { return !(a.blocker && a.blocker === answers.blocker); }));
    var nextArea = order.find(function (a) { return a.started && !a.done && !a.locked; }) || order.find(function (a) { return !a.done && !a.locked; }) || null;
    areas.forEach(function (a) { a.status = a.done ? 'done' : a.locked ? 'locked' : nextArea && !menuFirst && nextArea.id === a.id ? 'next' : 'open'; });
    var next = null;
    if (menuFirst) next = { kind: 'menu', title: 'Build your launch menu', why: 'What you open with decides everything after it.' };
    else if (nextArea) {
      var d = nextArea.decisions.find(function (x) { return x.status === 'open'; });
      var s = nextArea.steps.find(function (x) { return !x.done && !x.canWait; });
      if (d) next = { kind: 'decision', areaId: nextArea.id, id: d.id, title: d.title, why: d.why, due: d.due, overdue: d.overdue };
      else if (s) next = { kind: 'step', areaId: nextArea.id, id: s.id, title: s.title, why: s.how, due: s.due, minutes: s.minutes, overdue: s.overdue };
    }

    var blanks = arr(k.blanks).filter(function (b) {
      if (b.id === 'opening_date') return assumed;
      if (own(progress.blanks, b.id) || !evaluate(b.appliesWhen, facts)) return false;
      return areas.some(function (a) { return !a.locked && a.decisions.some(function (x) { return x.status === 'open' && x.blanks.indexOf(b.id) >= 0; }); });
    }).map(function (b) { return { id: b.id, ask: b.ask, short: b.short || b.ask, type: b.type || 'choice', options: arr(b.options).map(function (o) { return o.slice(); }) }; });

    // Home asks only for what the current area needs, plus her opening date.
    var homeBlanks = blanks.filter(function (b) { return b.id === 'opening_date' || (!menuFirst && nextArea && nextArea.decisions.some(function (x) { return x.status === 'open' && x.blanks.indexOf(b.id) >= 0; })); });
    return { stateInfo: stateInfo, stateLink: stateLink, catIndex: catIndex, needIndex: needIndex, start: start, opening: opening, assumed: assumed, areas: areas, nextArea: nextArea, next: next, blanks: blanks, homeBlanks: homeBlanks };
  }
  /* What applies to her license and services: the board, official pages, requirements and insurers. A part of build (register E-23). */
  function requirementsPart(c) {
    var k = c.k, asOf = c.asOf, progress = c.progress, answers = c.answers, facts = c.facts, stateInfo = c.stateInfo, stateLink = c.stateLink;
    var role = answers.role, boards = obj(k.boards);
    var ownBoard = stateLink(BOARD_KIND[role]) || stateLink('licensing');
    var board = ownBoard ? { label: ownBoard.label, url: ownBoard.url } : boards[role] || boards.default || null;
    var medicalServices = arr(k.services).filter(function (sv) { return sv.medical === true; }).map(function (sv) { return sv.id; });
    var medical = ['np', 'rn', 'md', 'pa'].indexOf(role) >= 0 || arr(facts.answers.services).some(function (s) { return medicalServices.indexOf(s) >= 0; });
    var official = stateInfo ? { state: answers.region, checkedOn: stateInfo.checkedOn, links: arr(stateInfo.links).filter(function (l) { return l.kind === 'business' || l.kind === 'licensing' || l.kind === BOARD_KIND[role] || (l.kind === 'medspa' && medical) || (l.kind === 'salon' && (role === 'esthetician' || arr(facts.answers.services).indexOf('skin') >= 0)); }).map(function (l) { return { label: l.label, url: l.url }; }) } : null;
    var comply = arr(k.compliance).filter(function (c) { return evaluate(c.appliesWhen, facts); }).map(function (c) {
      var saved = progress.comply[c.id] || {}, status = saved.status || 'todo', renews = saved.renews || '';
      var left = renews ? daysBetween(asOf, renews) : null;
      return { id: c.id, title: (c.titles && c.titles[role]) || c.title, note: c.note, kind: c.kind, scope: !!c.scope, insurance: !!c.insurance, canRenew: !!c.renews, link: c.link || (c.scope || c.kind === 'license' || c.kind === 'agreement' ? board && board.url : '') || '', linkLabel: c.linkLabel || (board && board.label) || '', status: status, renews: renews, savedNote: saved.note || '', expired: status === 'onfile' && left !== null && left < 0, dueSoon: status === 'onfile' && left !== null && left >= 0 && left <= 60 };
    });
    // Places to ask for a quote: those that say they serve her profession, then medspa programs.
    var insurers = arr(k.insurers).filter(function (i) { return i.covers.indexOf(role) >= 0 || i.covers.indexOf('medspa_business') >= 0; }).map(function (i) { return { id: i.id, name: i.name, statement: i.statement, url: i.url, checkedOn: i.sources[0].retrievedAt }; });
    var counted = comply.filter(function (c) { return c.status !== 'na'; });
    var complySummary = { total: counted.length, onFile: counted.filter(function (c) { return c.status === 'onfile' && !c.expired; }).length, scopeOpen: comply.filter(function (c) { return c.scope && c.status === 'todo'; }).length, attention: comply.filter(function (c) { return c.expired || c.dueSoon; }).length };
    return { board: board, official: official, comply: comply, insurers: insurers, complySummary: complySummary };
  }
  /* Her dates: the events on her calendar, whether her opening date looks reachable, and her week. A part of build (register E-23). */
  function calendarPart(c) {
    var asOf = c.asOf, areas = c.areas, nextArea = c.nextArea, comply = c.comply, opening = c.opening, menuFirst = c.menuFirst;
    var events = [];
    areas.forEach(function (a) {
      if (a.done || a.locked) return;
      // Only the area she is working on fills her week. Every other open area
      // shows one target date, so the plan never becomes a wall of tasks.
      if (a.started || (nextArea && nextArea.id === a.id)) {
        a.decisions.forEach(function (x) { if (x.status === 'open') events.push({ date: x.due, title: x.title, kind: 'step', areaId: a.id, ref: x.id, decision: true }); });
        a.steps.forEach(function (x) { if (!x.done && !x.canWait) events.push({ date: x.due, title: x.title, kind: 'step', areaId: a.id, ref: x.id, who: x.who }); });
      }
      events.push({ date: a.target, title: a.name + ' done', kind: 'target', areaId: a.id });
    });
    comply.forEach(function (c) { if (c.status === 'onfile' && c.renews) events.push({ date: c.renews, title: 'Renew: ' + c.title, kind: 'date', ref: c.id }); });
    if (opening) events.push({ date: opening, title: 'Opening day', kind: 'opening' });
    events.sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : x.title < y.title ? -1 : 1; });
    /* Is her date realistic? An honest read from what is still open, never a promise. */
    var stillOpen = areas.filter(function (a) { return !a.done; }).length, daysLeft = opening ? daysBetween(asOf, opening) : null;
    var timing = !opening ? { status: 'none', text: 'Set your opening date and we will tell you if it looks realistic.' }
      : daysLeft < stillOpen * AREA_PACE_DAYS ? { status: 'tight', text: 'Your opening date may need to move. ' + stillOpen + ' area' + (stillOpen === 1 ? ' is' : 's are') + ' still open.' }
        : { status: 'ok', text: 'Your date looks reachable at this pace.' };
    var needTotal = areas.reduce(function (n, a) { return n + a.total; }, 0), needDone = areas.reduce(function (n, a) { return n + a.doneCount; }, 0);
    var readiness = { done: needDone, total: needTotal, percent: needTotal ? Math.round(needDone / needTotal * 100) : 0 };
    var weekEnd = addDays(asOf, 7);
    // Until her menu is set, nothing else competes with it on Today.
    var thisWeek = menuFirst ? [] : events.filter(function (e) { return e.kind === 'step' && e.date <= weekEnd; }).slice(0, 5);
    return { events: events, timing: timing, readiness: readiness, thisWeek: thisWeek };
  }
  /* Her opening list and her money. A part of build (register E-23). */
  function purchasesPart(c) {
    var k = c.k, asOf = c.asOf, progress = c.progress, answers = c.answers, areas = c.areas, menuItems = c.menuItems, treatmentIndex = c.treatmentIndex, menu = c.menu, listed = c.listed;
    var choiceLabels = Object.create(null);
    areas.forEach(function (a) { a.decisions.forEach(function (x) { if (x.chosen) choiceLabels[x.id] = x.chosen.label; }); });
    var promote = Object.create(null);
    menuItems.forEach(function (m) { m.treatments.forEach(function (t) { if (m.tIntent[t] === 'open' && treatmentIndex[t].need) promote[treatmentIndex[t].need] = true; }); });
    var menuDevice = menuDevices(k, progress, treatmentIndex);
    Object.keys(menuDevice).forEach(function (needId) { promote[needId] = true; });
    /* What she selected that our research does not cover: each ticked treatment, or the service itself when
       she ticked none under it. Open means it is in her opening budget; considering or later means it waits. */
    var plans = [];
    menuItems.forEach(function (m) {
      if (m.treatments.length) m.treatments.forEach(function (t) { var pid = planId(k, t); if (pid) plans.push({ id: pid, intent: m.tIntent[t] }); });
      else { var sid = planId(k, m.id); if (sid) plans.push({ id: sid, intent: m.intent }); }
    });
    var shop = buildShop(k, answers, menu, progress, choiceLabels, promote, asOf, listed, plans, menuDevice), money = buildMoney(shop, progress);
    /* Her money is only complete when there is a list to price and every service on it has been researched.
       A service we have not researched has costs we cannot see: that is never the same as no cost.
       With no service on her menu there is nothing yet to call complete. */
    money.notResearched = menu.now.filter(function (m) { return !m.researched; }).map(function (m) { return m.name; });
    if (money.notResearched.length || !shop.needs.length || menu.needsServices) money.complete = false;
    return { shop: shop, money: money };
  }
  /* Her vision: what she is drawn to, what she plans to charge, and what follows from it. A part of build (register E-23). */
  function visionPart(c) {
    var k = c.k, asOf = c.asOf, progress = c.progress, menuItems = c.menuItems, menu = c.menu, serviceIndex = c.serviceIndex, fromAssessment = c.fromAssessment, treatmentIndex = c.treatmentIndex, catIndex = c.catIndex, needIndex = c.needIndex, shop = c.shop, money = c.money, complySummary = c.complySummary;
    var itemById = Object.create(null); menuItems.forEach(function (m) { itemById[m.id] = m; });
    var titles = function (list) { return list.map(function (n) { return n.title; }); };
    var counts = function (n) { return n.state !== 'waits' && n.state !== 'dropped' && n.state !== 'deferred' && n.tier !== 'later'; };
    /* ---- What she is drawn to ----
       One group for each thing a preference can answer: a need (her skincare line, her microneedling
       device) or, where there is no need, a treatment. A treatment may carry a choice of its own.
       A preference is never a purchase, and no amount shown here is counted in her money. */
    var imageOf = function (subject) { return imageFor(k, subject); };
    var art = obj(k.art), prefNeedOf = serviceGroupNeed;
    var groupKeys = prefKeys(k);
    var groupOf = function (t) { return treatmentIndex[t] ? groupFor(k, groupKeys, t) : ''; };
    var slotOf = function (key) { var x = progress.prefer[key] || {}; return { brands: arr(x.brands), offers: arr(x.offers), systems: arr(x.systems), other: x.other || '', later: x.later === true, owned: x.owned === true }; };
    var brandName = function (id) { var b = arr(k.brands).find(function (x) { return x.id === id; }); return b ? b.name : ''; };
    var systemName = function (id) { var r = catIndex[id]; return r ? (r.product.indexOf(r.vendor) === 0 || /^SkinPen/.test(r.product) ? r.product : r.vendor + ' ' + r.product) : ''; };
    var namesIn = function (sl) { return sl.brands.filter(function (bid) { var b = arr(k.brands).find(function (x) { return x.id === bid; }); return !b || !sl.systems.some(function (id) { return arr(b.ledger).indexOf(id) >= 0; }); }).map(brandName).concat(sl.systems.map(systemName), sl.other ? [sl.other] : []).filter(function (n, i, all) { return n && all.indexOf(n) === i; }); };
    var systemOut = function (r, sl) {
      return { id: r.id, vendor: r.vendor, product: r.product, name: systemName(r.id), art: 'device', image: imageOf(r.id), price: priceAt(r, asOf), priceSeen: r.onPage === true, source: r.source, checkedOn: r.checkedOn, verifyFirst: r.verifyFirst || '', selected: sl.systems.indexOf(r.id) >= 0,
        supplies: modelSupplies(k, r.id, asOf) };
    };
    var offerOut = function (o, b, sl) {
      /* An offer that is also a ledger record takes its number from there, so one price is kept once. */
      var led = o.ledger ? catIndex[o.ledger] || null : null, has = typeof o.amount === 'number', fromLedger = !has && !!led && typeof led.upfront === 'number';
      return { id: o.id, name: o.name, kind: o.kind, art: o.art || 'kit', image: imageOf(o.id), priceKind: has || fromLedger ? o.priceKind && o.priceKind !== 'unknown' ? o.priceKind : 'regular' : o.priceKind || 'unknown',
        amount: has ? o.amount : fromLedger ? led.upfront : null, per: has ? o.per : fromLedger ? 'once' : '', basis: has ? o.basis : fromLedger ? led.basis || '' : '',
        note: o.note || '', package: o.package || '', pack: o.pack || null, includes: arr(o.includes).slice(), soldOut: o.availability === 'sold-out',
        /* What the vendor says it gives. Words to show, never a number to divide by. */
        vendorYield: o.yield && o.yield.basis === 'vendor-stated' ? o.yield.treatments : null,
        forTreatments: arr(o.treatments).filter(function (t) { return treatmentIndex[t]; }).map(function (t) { return treatmentIndex[t].name; }),
        selected: sl.offers.indexOf(o.id) >= 0, ledgerId: o.ledger || '', source: o.source || b.source, checkedOn: o.checkedOn || b.checkedOn,
        /* Read more than a month ago: still shown, with its date, and never as a fresh price. */
        stale: staleOn(o.checkedOn || b.checkedOn, asOf),
        /* An individual product: what it is, what it is for, which approach it serves, how much is in one unit. */
        category: o.category || '', tags: tagsOf(o), purpose: o.for || '', summary: o.summary || '', usageRole: o.usageRole || 'backbar', approaches: arr(o.approaches).slice(), focus: arr(o.focus).slice(), quantity: o.quantity ? { amount: o.quantity.amount, unit: o.quantity.unit } : null,
        requires: goesWith(o).requires, requiredBy: goesWith(o).requiredBy, soldWith: goesWith(o).soldWith };
    };
    var picksFor = function (id, isTreatment) {
      var mine = isTreatment && !!progress.prefer[id] && groupKeys.indexOf(id) < 0, key = mine ? id : isTreatment ? groupOf(id) : prefNeedOf(serviceIndex[id]) || id;
      var sl = slotOf(key), group = arr(k.brands).filter(function (b) { return b.key === (mine ? groupOf(id) : key); });
      var tied = mine ? [] : sl.brands.filter(function (bid) { var b = group.find(function (x) { return x.id === bid; }); return !!b && arr(b.treatments).indexOf(id) >= 0; });
      var shown = (!mine && isTreatment && tied.length ? tied : sl.brands).filter(function (bid) { var b = group.find(function (x) { return x.id === bid; }); return !b || !sl.systems.some(function (sid) { return arr(b.ledger).indexOf(sid) >= 0; }); });
      var offers = [];
      group.forEach(function (b) { arr(b.offers).forEach(function (o) {
        if (sl.offers.indexOf(o.id) < 0) return;
        /* Under a shared choice, a package tied to particular facials is shown beside those only. */
        if (!mine && isTreatment && arr(o.treatments).length && arr(o.treatments).indexOf(id) < 0) return;
        offers.push({ id: o.id, name: o.name, brand: b.id, art: o.art || 'kit', image: imageOf(o.id) });
      }); });
      return { own: mine, brands: shown.map(function (bid) { return { id: bid, name: brandName(bid), art: (group.find(function (x) { return x.id === bid; }) || {}).art || 'kit', image: imageOf(bid) }; }).filter(function (x) { return x.name; }),
        systems: sl.systems.filter(function (sid) { return catIndex[sid]; }).map(function (sid) { return { id: sid, name: systemName(sid), art: 'device', image: imageOf(sid) }; }),
        offers: offers, other: sl.other, later: sl.later };
    };
    /* The names to show beside one treatment or service in My Vision: its own choice if it has one
       (even an empty one), else the shared choice. Under a shared choice, a brand tied to particular
       facials is shown for those, unless none of her brands is tied to this one. */
    var prefersFor = function (id, isTreatment) { var pk = picksFor(id, isTreatment); return pk.brands.map(function (x) { return x.name; }).concat(pk.systems.map(function (x) { return x.name; }), pk.other ? [pk.other] : []).filter(function (n, i, all) { return all.indexOf(n) === i; }); };
    var preferences = groupKeys.map(function (key) {
      var need = needIndex[key] || null, entries = arr(k.brands).filter(function (b) { return b.key === key; }), sl = slotOf(key), covers = [], cats = need && need.group === 'devices' ? arr(need.cats) : [];
      menuItems.forEach(function (m) {
        var mine = m.treatments.filter(function (t) { return groupOf(t) === key; });
        mine.forEach(function (t) { covers.push({ id: t, name: treatmentIndex[t].name, intent: m.tIntent[t], treatment: true }); });
        // A service with nothing ticked for this group is covered as a whole, when this is the need its preferences answer.
        if (!mine.length && need && prefNeedOf(serviceIndex[m.id]) === key) covers.push({ id: m.id, name: m.name, intent: m.intent, treatment: false });
      });
      var ticked = covers.filter(function (c) { return c.treatment; }).map(function (c) { return c.id; }), shopNeed = need ? shop.needs.find(function (n) { return n.id === key; }) || null : null;
      var own_ = function (c) { return c.treatment && c.id !== key && !!progress.prefer[c.id]; };
      return {
        key: key, need: need ? key : '', title: need ? need.title : treatmentIndex[key] ? treatmentIndex[key].name : key,
        kind: need && need.group === 'devices' ? 'device' : entries[0] ? entries[0].kind : 'supplies',
        /* Show the group when it covers something she is opening with or considering. */
        relevant: covers.some(function (c) { return c.intent !== 'later'; }),
        appliesTo: covers.map(function (c) { return { id: c.id, name: c.name, intent: c.intent, treatment: c.treatment, hasOwn: own_(c) }; }),
        brands: entries.map(function (b) {
          var forT = arr(b.treatments).filter(function (t) { return treatmentIndex[t]; });
          return { id: b.id, name: b.name, kind: b.kind, art: b.art || 'kit', image: imageOf(b.id), account: b.account, orderingHint: b.orderingHint || '', approaches: arr(b.approaches).slice(), focus: arr(b.focus).slice(),
            forTreatments: forT.map(function (t) { return treatmentIndex[t].name; }), fits: forT.some(function (t) { return ticked.indexOf(t) >= 0; }), selected: sl.brands.indexOf(b.id) >= 0,
            offers: arr(b.offers).map(function (o) { return offerOut(o, b, sl); }),
            systems: arr(obj(k.catalog).records).filter(function (r) { return arr(b.ledger).indexOf(r.id) >= 0 && cats.indexOf(r.category) >= 0; }).map(function (r) { return systemOut(r, sl); }),
            source: b.source, checkedOn: b.checkedOn, stale: staleOn(b.checkedOn, asOf) };
        }),
        other: sl.other, later: sl.later, owned: sl.owned || (!!shopNeed && shopNeed.state === 'owned'), chosen: namesIn(sl),
        /* An order already placed for this group. A preference never changes it. */
        committed: shopNeed && shopNeed.committed ? { status: shopNeed.buy.status, name: shopNeed.name, product: shopNeed.buy.product } : null, conflicts: shopNeed ? shopNeed.conflicts.slice() : [],
        /* A treatment with a choice of its own. Until it has one, it follows the group. */
        overrides: covers.filter(own_).map(function (c) { var o = slotOf(c.id); return { treatment: c.id, name: c.name, brands: o.brands, offers: o.offers, systems: o.systems, other: o.other, later: o.later, chosen: namesIn(o), picks: picksFor(c.id, true) }; })
      };
    });
    /* The names to show beside one treatment or service in My Vision: its own choice if it has one,
       else the group's. Under a shared choice, a brand tied to particular facials is shown for those,
       unless none of her brands is tied to this one. */
    var priceOf = function (key) { var x = progress.prices[key]; return x ? { amount: own(x, 'amount') ? x.amount : null, minutes: own(x, 'minutes') ? x.minutes : null, setOn: x.setOn || '' } : null; };
    /* Prices real practices publish, grouped by the kind of visit. Examples, not a benchmark.
       A practice counts once however many of its menu lines we read. A range needs MIN_EXAMPLES
       practices of the same kind of visit, a suggestion needs SUGGEST_MENUS across SUGGEST_STATES
       states, and nothing is ever filled in for her. */
    var examplesFor = function (serviceId, treatmentId) {
      var groups = [], byBasis = Object.create(null);
      arr(k.menuPrices).filter(function (e) { return e.service === serviceId && (e.treatment || '') === (treatmentId || ''); }).forEach(function (e) {
        var g = byBasis[e.basis]; if (!g) { g = byBasis[e.basis] = { basis: e.basis, count: 0, states: 0, low: null, high: null, suggested: null, evidence: 'thin', items: [] }; groups.push(g); }
        g.items.push({ label: e.label, where: e.city + ', ' + e.state, state: e.state, minutes: e.minutes || null, amount: e.amount, note: e.note || '', source: e.source, checkedOn: e.checkedOn, p: typeof e.p === 'number' ? e.p : e.id });
      });
      groups.forEach(function (g) {
        g.items.sort(function (x, y) { return x.amount - y.amount; });
        var perPractice = [], seen = Object.create(null);
        g.items.forEach(function (x) { if (!seen[x.p]) { seen[x.p] = true; perPractice.push(x.amount); } });
        g.items.forEach(function (x) { delete x.p; });
        g.count = perPractice.length;
        g.states = g.items.map(function (x) { return x.state; }).filter(function (st, i, all) { return all.indexOf(st) === i; }).length;
        if (g.count >= MIN_EXAMPLES) { g.low = g.items[0].amount; g.high = g.items[g.items.length - 1].amount; g.evidence = 'few'; }
        /* The middle practice, taking the lowest line from each, to the nearest $5. Hers to change or ignore. */
        if (g.count >= SUGGEST_MENUS && g.states >= SUGGEST_STATES) { var n = perPractice.length, mid = n % 2 ? perPractice[(n - 1) / 2] : (perPractice[n / 2 - 1] + perPractice[n / 2]) / 2; g.suggested = Math.round(mid / 5) * 5; g.evidence = 'enough'; }
      });
      return groups.sort(function (x, y) { return y.count - x.count || y.items.length - x.items.length; });
    };
    /* For browsing only. Kinds of visit with fewer than MIN_EXAMPLES practices are single observations: the
       screen shows them as one list under a heading for the visit length. A heading is never a comparison:
       nothing here has a range or a suggestion, and every item keeps the kind of visit it was read as. */
    var browseOf = function (groups) {
      var buckets = [], byLen = Object.create(null), count = 0;
      arr(groups).filter(function (g) { return g.evidence === 'thin'; }).forEach(function (g) {
        g.items.forEach(function (x) {
          var key = x.minutes ? String(x.minutes) : 'none', b = byLen[key];
          if (!b) { b = byLen[key] = { minutes: x.minutes || null, title: x.minutes ? x.minutes + '-minute visits' : 'Visit length not listed', items: [] }; buckets.push(b); }
          b.items.push(Object.assign({ basis: g.basis }, x)); count++;
        });
      });
      buckets.sort(function (x, y) { return (x.minutes === null ? 1e9 : x.minutes) - (y.minutes === null ? 1e9 : y.minutes); });
      buckets.forEach(function (b) { b.items.sort(function (x, y) { return x.amount - y.amount; }); });
      return { count: count, buckets: buckets };
    };
    var priced = [];
    menuItems.filter(function (m) { return m.intent === 'open'; }).forEach(function (m) {
      (m.treatments.length ? m.treatments.filter(function (t) { return m.tIntent[t] === 'open'; }) : [m.id]).forEach(function (key) { var x = priceOf(key), isT = !!treatmentIndex[key]; priced.push({ key: key, service: m.id, name: isT ? treatmentIndex[key].name : m.name, amount: x ? x.amount : null, minutes: x ? x.minutes : null, prefers: prefersFor(key, isT), picks: picksFor(key, isT), art: isT ? obj(art.treatments)[key] || obj(art.services)[m.id] || 'facial' : obj(art.services)[m.id] || 'facial', image: imageOf(key) }); });
    });
    var collection = collectionOf(k, progress, shop, asOf);
    /* Her offerings as the screens read them: what each one uses, resolved against her collection and her equipment planner,
       with anything she removed since marked missing and kept; published price examples only when the kind of visit and
       its length match hers; what is still unpriced or unconfirmed underneath. A name she did not keep in this copy gets a
       plain label. Ready is her word for ready; it says nothing about clearance. */
    var collectedAll = Object.create(null);
    Object.keys(collection.byService).forEach(function (sid) { collection.byService[sid].items.forEach(function (it) { collectedAll[it.id] = it; }); });
    var catalogItem = function (id) { return catalogIdentity(k, id); };
    var offeringsOut = progress.offerings.map(function (o) {
      var sv = serviceIndex[o.service] || null, visit = o.visit && treatmentIndex[o.visit] && treatmentIndex[o.visit].service === o.service ? treatmentIndex[o.visit] : null;
      var fallback = (visit ? visit.name : sv ? sv.name.replace(/s$/, '') : 'Service') + (o.kind === 'package' ? ' package' : o.kind === 'bundle' ? ' bundle' : o.kind === 'enhancement' ? ' enhancement' : ' treatment');
      /* Each use in her order, with its role on this offering (included in the base price, or an optional upgrade with its
         own price, null until she sets one) and the same identity the Vision browser shows: id, name, brand, category,
         picture. A use that left her Vision is kept and marked missing, still named from the catalog when we know it. */
      var upOf = Object.create(null); arr(o.upgrades).forEach(function (u) { upOf[u.use] = u; });
      var uses = arr(o.uses).map(function (id) {
        var it = collectedAll[id] || null, known = it ? null : catalogItem(id), up = upOf[id];
        var base = it ? { id: id, name: it.name, kind: it.kind, brand: it.brand || '', brandName: it.brandName || '', category: it.category || '', tags: arr(it.tags).slice(), image: it.image || null, state: it.state, missing: false, unavailable: !!it.unavailable, covered: it.covered || '', need: it.need || '' }
          : { id: id, name: known ? known.name : '', kind: productKey(id) || customKey(id) ? 'product' : 'system', brand: known ? known.brand : '', brandName: known ? known.brandName : '', category: known ? known.category : '', tags: known ? arr(known.tags).slice() : [], image: known ? known.image : null, state: '', missing: true, unavailable: false, covered: '', need: '' };
        base.role = up ? 'optional' : 'included';
        base.upgrade = up ? { ...(own(up,'minutes') ? {minutes:up.minutes} : {}), amount: own(up, 'amount') ? up.amount : null, name: up.name || '' } : null;
        return base;
      });
      var includes = arr(o.includes).map(function (e) {
        var t = progress.offerings.find(function (x) { return x.id === e.offering; });
        var withOut = arr(e.with).map(function (id) { var still = !!t &&arr(t.upgrades).some(function (x) { return x.use === id; }), it = collectedAll[id] || catalogItem(id); return { id: id, name: it ? it.name : '', missing: !still }; });
        return { offering: e.offering, qty: e.qty, name: t ? t.name || '' : '', label: '', kind: t ? t.kind : '', with: withOut, missing: !t || withOut.some(function (w) { return w.missing; }) };
      });
      var needs = uses.filter(function (u) { return u.kind === 'system' && u.need; }).map(function (u) { return shop.needs.find(function (n) { return n.id === u.need; }) || null; }).filter(Boolean);
      var dependsOn = needs.filter(function (n) { return n.cost.kind === 'none' || n.cost.kind === 'unknown' || n.state === 'open' || n.state === 'researching'; }).map(function (n) { return { need: n.id, title: n.title, cost: n.cost.kind }; });
      var uncosted = uses.some(function (u) { return u.kind === 'product' && u.state === 'planned' && u.covered === 'uncosted'; }) || dependsOn.length > 0;
      var examples = visit ? examplesFor(o.service, visit.id) : [];
      var matched = examples.map(function (g) { var items = g.items.filter(function (x) { return o.minutes === undefined || !x.minutes || Math.abs(x.minutes - o.minutes) <= 15; }); return items.length ? Object.assign({}, g, { items: items }) : null; }).filter(Boolean);
      return { id: o.id, name: o.name || '', label: o.name || fallback, named: !!o.name, service: o.service, kind: o.kind, opening: opensWith(menuItems, o), approaches: arr(o.approaches).slice(), visit: visit ? visit.id : '', visitName: visit ? visit.name : '',
        uses: uses, includes: includes, ...(o.seriesVisits ? {seriesVisits:o.seriesVisits,seriesAmount:own(o,'amount') ? Math.round(o.amount*100)*o.seriesVisits/100 : null} : {}), ...(own(o,'sharedExtras') ? {sharedExtras:o.sharedExtras} : {}), ...(o.customExtras ? {customExtras:o.customExtras} : {}), minutes: own(o, 'minutes') ? o.minutes : null, amount: own(o, 'amount') ? o.amount : null, status: o.status, on: o.on,
        evidence: matched.length ? { kind: 'examples', groups: matched } : { kind: 'none' }, dependsOn: dependsOn, costing: uncosted ? 'incomplete' : 'known', missing: uses.some(function (u) { return u.missing; }) || includes.some(function (i) { return i.missing; }) };
    });
    // A part of a bundle or package is shown by the label its own offering shows.
    offeringsOut.forEach(function (o) { o.includes.forEach(function (i) { var t = offeringsOut.find(function (x) { return x.id === i.offering; }); i.label = t ? t.label : ''; }); });
    /* What depends on each item in her collection (my-menu.md, 4): the offerings whose `uses` name it, products and
       machines alike, so a screen can say what a removal would touch. Derived; nothing new is saved. */
    Object.keys(collection.byService).forEach(function (sid) { collection.byService[sid].items.forEach(function (it) { it.usedBy = progress.offerings.filter(function (o) { return arr(o.uses).indexOf(it.id) >= 0; }).map(function (o) { return o.id; }); }); });
    var vision = {
      // 1.8.43 (Build 154): nothing is locked. Her vision is a draft until she saves it once, then saved, and she can change it any time.
      completionMode: progress.vision.savedOn ? 'saved' : 'draft',
      saved: !!progress.vision.savedOn, savedOn: progress.vision.savedOn || '', revisedOn: progress.vision.revisedOn || '', kit: progress.vision.kit || '', path: progress.vision.path || '',
      canSave: menuItems.length > 0,
      services: arr(k.services).map(function (sv) {
        var m = itemById[sv.id] || null, need = sv.systemNeed ? shop.needs.find(function (n) { return n.id === sv.systemNeed; }) || null : null;
        var sysGroup = sv.systemNeed ? preferences.find(function (g) { return g.key === sv.systemNeed; }) || null : null, sys = sv.systemNeed ? slotOf(sv.systemNeed) : null, idea = slotOf(sv.id);
        return {
          id: sv.id, name: sv.name, icon: sv.icon || '', art: obj(art.services)[sv.id] || 'facial', image: imageOf(sv.id), needs: sv.needs, researched: sv.researched === true, inVision: !!m, planId: planId(k, sv.id),
          approaches: approachesOf(k, sv, asOf, progress),
          intent: m ? m.intent : '', defaultIntent: m ? m.defaultIntent : '', chosen: m ? m.chosen : false, fromAssessment: fromAssessment.indexOf(sv.id) >= 0,
          confirmation: m ? m.confirmation : sv.researched === true ? 'needed' : 'unresearched',
          scope: m ? m.scope : '', ready: m ? m.ready : '', afford: m ? m.afford : '', suggest: m ? m.suggest : '', reason: m ? m.reason : '',
          treatments: arr(k.treatments).filter(function (t) { return t.service === sv.id; }).map(function (t) {
            var on = !!m && m.treatments.indexOf(t.id) >= 0;
            return { id: t.id, name: t.name, note: t.note || '', quick: t.quick !== false, art: obj(art.treatments)[t.id] || obj(art.services)[sv.id] || 'facial', image: imageOf(t.id), selected: on, planId: planId(k, t.id), intent: on ? m.tIntent[t.id] : '', ownIntent: on && !!obj(obj(progress.menu[sv.id]).tIntent)[t.id], bringsNeed: t.need && needIndex[t.need] ? needIndex[t.need].title : '',
              group: groupOf(t.id), prefers: on ? prefersFor(t.id, true) : [], picks: on ? picksFor(t.id, true) : null, price: priceOf(t.id), examples: examplesFor(sv.id, t.id), browse: browseOf(examplesFor(sv.id, t.id)) };
          }),
          group: prefNeedOf(sv), prefers: m ? prefersFor(sv.id, false) : [], picks: m ? picksFor(sv.id, false) : null, price: priceOf(sv.id), examples: examplesFor(sv.id, ''), browse: browseOf(examplesFor(sv.id, '')),
          /* For a service we have not researched: an idea in her own words, or "help me with this later". */
          idea: { other: idea.other, later: idea.later },
          /* What we have and have not researched for this service, said outright so a screen never has to guess. */
          research: { plan: sv.researched === true, brands: arr(k.brands).some(function (b) { return arr(b.services).indexOf(sv.id) >= 0; }), system: !!sv.systemNeed,
            prices: arr(k.menuPrices).some(function (e) { return e.service === sv.id; }), treatments: arr(k.treatments).some(function (t) { return t.service === sv.id; }) },
          /* The same choice as the group for this service's device, in its earlier single-choice form. */
          system: sv.systemNeed ? { need: sv.systemNeed, title: needIndex[sv.systemNeed] ? needIndex[sv.systemNeed].title : '', value: sys.owned ? 'own' : sys.systems[0] || (sys.later ? 'later' : sys.other ? 'other' : ''), name: sys.other,
            options: sysGroup ? sysGroup.brands.reduce(function (list, b) { return list.concat(b.systems); }, []) : [], owned: !!need && need.state === 'owned' } : null
        };
      }),
      preferences: preferences,
      collection: collection,
      offerings: offeringsOut,
      /* Her menu in numbers: what she named, what has a price, what is still a draft, which packages wait on a missing part. */
      menuCounts: { offerings: offeringsOut.length, priced: offeringsOut.filter(function (o) { return o.amount !== null; }).length, drafts: offeringsOut.filter(function (o) { return o.status === 'draft'; }).length, packagesUnresolved: offeringsOut.filter(function (o) { return o.kind === 'package' && o.includes.some(function (i) { return i.missing; }); }).length, bundlesUnresolved: offeringsOut.filter(function (o) { return o.kind === 'bundle' && o.includes.some(function (i) { return i.missing; }); }).length },
      /* 1.8.43 (Build 154): My Menu is never locked. Her menu `counts` once her vision is saved and a treatment on it is
         ready with a price and a visit time: Money, Service Safety, Today and the candles read it from then on, as it stands,
         and every change she makes reaches them at once. `locked` and `completed` say the same as `counts` and stay for the
         screens that read them; `canComplete` is always false. A `menuDoneOn` saved by an earlier engine is kept and means nothing now. */
      myMenu: (function () { var counts = !!progress.vision.savedOn && offeringsOut.some(function (o) { return o.kind === 'treatment' && o.status === 'ready' && !o.missing && o.amount != null && o.minutes > 0; });
        return { counts: counts, completed: counts, completedOn: progress.vision.menuDoneOn || '', canComplete: false, locked: counts }; })(),
      /* What she plans to charge for what she opens with. `set` of `of` have a number. */
      pricing: { items: priced, set: priced.filter(function (x) { return x.amount !== null; }).length, of: priced.length },
      kits: arr(k.kits).map(function (kit) { return { id: kit.id, name: kit.name, blurb: kit.blurb, note: kit.note, art: kit.art || 'kit', services: Object.assign({}, kit.services), treatments: arr(kit.treatments).slice(), explore: arr(kit.explore).slice(), later: arr(kit.later).slice(), applied: progress.vision.kit === kit.id, unresearched: arr(k.services).filter(function (sv) { return kit.services[sv.id] && sv.researched !== true; }).map(function (sv) { return sv.name; }) }; }),
      /* What follows from her vision. Only things the engine has researched are listed here.
         Nothing in this object is a price estimate, a readiness statement or a clinical claim. */
      implications: {
        opening: menu.now.map(function (m) { return m.name; }), considering: menuItems.filter(function (m) { return m.intent === 'considering'; }).map(function (m) { return m.name; }), later: menuItems.filter(function (m) { return m.intent === 'later'; }).map(function (m) { return m.name; }),
        equipment: titles(shop.needs.filter(function (n) { return counts(n) && n.state !== 'owned' && (n.group === 'room' || n.group === 'devices'); })),
        skincare: titles(shop.needs.filter(function (n) { return counts(n) && n.state !== 'owned' && n.group === 'skincare'; })),
        software: titles(shop.needs.filter(function (n) { return counts(n) && n.state !== 'owned' && n.group === 'software'; })),
        alreadyHave: titles(shop.needs.filter(function (n) { return n.state === 'owned'; })),
        waiting: titles(shop.needs.filter(function (n) { return n.state === 'waits' && n.tier !== 'later'; })),
        broughtForward: titles(shop.needs.filter(function (n) { return n.promoted; })),
        space: arr(k.spaceChecks).map(function (c) { return c[1]; }),
        requirements: complySummary.total, requirementsToConfirm: complySummary.total - complySummary.onFile,
        needsConfirmation: menuItems.filter(function (m) { return m.intent !== 'later' && (m.confirmation === 'needed' || m.confirmation === 'outside'); }).map(function (m) { return m.name; }),
        unresearched: menuItems.filter(function (m) { return m.confirmation === 'unresearched'; }).map(function (m) { return m.name; }),
        exploring: preferences.filter(function (g) { return g.appliesTo.length; }).reduce(function (list, g) { return list.concat(g.chosen, g.overrides.reduce(function (l, o) { return l.concat(o.chosen); }, [])); }, []).concat(menuItems.map(function (m) { return prefNeedOf(serviceIndex[m.id]) ? '' : slotOf(m.id).other; })).filter(function (n, i, all) { return n && all.indexOf(n) === i; }),
        /* What she will use up at every visit. Names only: no cost per treatment is worked out. */
        consumables: arr(k.consumables).filter(function (c) { var n = shop.needs.find(function (x) { return x.id === c.need; }); return !!n && counts(n); }).map(function (c) { return { id: c.id, name: c.name, note: c.note, forItem: needIndex[c.need] ? needIndex[c.need].title : '', source: c.source || '' }; }),
        money: { counted: money.known, monthly: money.monthlyPlan, notYetPriced: money.unpriced.length + money.unchosen.length + money.unchecked.length, complete: money.complete }
      }
    };
    var selectedServices = vision.services.filter(function (s) { return s.inVision; });
    /* One real choice per service. A saved product or machine is one. So is a maker she chose to work with: peels and
       neurotoxin are chosen by maker, because we list no products for them. So is a kind of treatment she kept where we
       hold nothing to choose (dermal filler). Without these two a service like that could never be completed, and her
       vision could never be built (1.7.26; the engine guides, it never blocks). */
    /* Facials follow the way she said she would work (the founder, Build 54): hands-on needs a skincare product, device-assisted
       needs a machine, and hybrid needs one of each. Her own product counts for either. Before she has chosen a way, any pick counts. */
    var facialNeed = function (service) {
      var ways = arr(obj(service.approaches).chosen), items = arr(obj(collection.byService[service.id]).items).filter(function (i) { return !i.unavailable; });
      var has = function (machine) { return items.some(function (i) { return i.custom || (i.kind === 'system') === machine; }); };
      if (ways.indexOf('hands-on') >= 0 && !has(false)) return 'skincare';
      if (ways.indexOf('device-assisted') >= 0 && !has(true)) return 'equipment';
      return '';
    };
    var microGroup = preferences.find(function (group) { return group.key === 'micro-device'; });
    var choseFor = function (service) {
      if (service.id === 'micro' && microGroup && (microGroup.owned || microGroup.later)) return true;
      if (service.id === 'skin' && arr(obj(service.approaches).chosen).length) return !facialNeed(service);
      if (arr(obj(collection.byService[service.id]).items).some(function (item) { return !item.unavailable; })) return true;
      if (arr(obj(service.picks).brands).length) return true;
      return arr(service.treatments).some(function (t) { return t.selected && (arr(obj(t.picks).brands).length > 0 || (!service.group && !t.group)); });
    };
    selectedServices.forEach(function (service) { service.personalized = choseFor(service); });
    var pending = selectedServices.filter(function (service) { return !service.personalized; });
    /* A hybrid facial is two choices, skincare and a machine, so it counts as two steps (the founder, Build 64; 1.7.30):
       picking her skincare moves the count, and the screen can show which half is done. 'facial' is null unless she works hybrid. */
    var skinService = selectedServices.find(function (s) { return s.id === 'skin'; });
    var skinWays = skinService ? arr(obj(skinService.approaches).chosen) : [];
    var hybridFacial = null;
    if (skinWays.indexOf('hands-on') >= 0 && skinWays.indexOf('device-assisted') >= 0) {
      var skinItems = arr(obj(collection.byService.skin).items).filter(function (i) { return !i.unavailable; });
      hybridFacial = {
        skincare: skinItems.some(function (i) { return i.custom || i.kind !== 'system'; }),
        equipment: skinItems.some(function (i) { return i.custom || i.kind === 'system'; })
      };
    }
    var halfDone = hybridFacial ? (skinService.personalized ? 1 : (hybridFacial.skincare || hybridFacial.equipment ? 1 : 0)) : 0;
    vision.buildProgress = {
      total: selectedServices.length + (hybridFacial ? 1 : 0), complete: selectedServices.length - pending.length + halfDone,
      next: pending.length ? pending[0].id : '', ready: selectedServices.length > 0 && !pending.length,
      facial: hybridFacial
    };
    /* What the next service still needs, where that is more specific than "a pick": 'skincare' or 'equipment' for facials. */
    vision.deferredPen = !!(selectedServices.some(function (s) { return s.id === 'micro'; }) && microGroup && microGroup.later && !microGroup.owned && !arr(obj(collection.byService.micro).items).some(function (i) { return i.kind === 'system' && !i.unavailable; }));
    var seen = new Set(), savedProducts = 0, savedDevices = 0, flags = [];
    selectedServices.forEach(function (service) {
      var items = arr(obj(collection.byService[service.id]).items).filter(function (item) { return !item.unavailable; });
      items.forEach(function (item) {
        if (seen.has(item.id)) return;
        seen.add(item.id);
        if (item.kind === 'system') savedDevices++; else savedProducts++;
      });
      if (!serviceIndex[service.id].medical) return;
      var facts = { answers: Object.assign({}, c.answers, { services: [service.id] }) };
      if (arr(k.compliance).some(function (rule) { return rule.scope && evaluate(rule.appliesWhen, facts); })) {
        flags.push({ id: service.id, name: service.name, devices: items.filter(function (item) { return item.kind === 'system'; }).map(function (item) { return { id: item.id, name: item.name }; }) });
      }
    });
    vision.lockedRates = vision.myMenu.locked ? vision.offerings.filter(function (o) {
      return o.kind === 'treatment' && o.status === 'ready' && !o.missing && o.amount != null && o.minutes > 0 && selectedServices.some(function (service) { return service.id === o.service && service.intent !== 'later'; });
    }).map(function (o) { return { id: o.id, name: o.label, amount: o.amount, minutes: o.minutes, hourly: Math.round(o.amount * 6000 / o.minutes) / 100 }; }) : [];
    vision.reviewSnapshot = { products: savedProducts, devices: savedDevices, flags: flags, role: profileOptions.role[c.answers.role] || 'Role to confirm' };
    vision.buildNeed = pending.length && pending[0].id === 'skin' && arr(obj(pending[0].approaches).chosen).length ? facialNeed(pending[0]) : '';
    return { vision: vision };
  }
  /* The spaces she is comparing. A part of build (register E-23). */
  function spacesPart(c) {
    var k = c.k, progress = c.progress;
    var checks = arr(k.spaceChecks).map(function (c) { return { id: c[0], label: c[1] }; });
    var spaces = { checks: checks, items: progress.spaces.map(function (sp) { return { id: sp.id, ...(sp.deposit!=null?{deposit:sp.deposit}:{}), ...(sp.passedOn?{passedOn:sp.passedOn}:{}), laundry:sp.laundry || '', laundryRate:sp.laundryRate ?? null, loadsPerMonth:sp.loadsPerMonth ?? null, sinkCost:sp.sinkCost || '', utilities:sp.utilities || '', utilitiesRate:sp.utilitiesRate ?? null, license:sp.license || '', address: sp.address || '', contact: sp.contact || '', provides: arr(sp.provides).slice(), sinkAt: sp.sinkAt || '', sinkAccess: sp.sinkAccess || '', termsOn:sp.termsOn || '', name: sp.name || '', note: sp.note || '', rent: own(sp, 'rent') ? sp.rent : null, use: sp.use || '', has: Object.assign({}, sp.has), met: checks.filter(function (c) { return sp.has[c.id]; }).length, picked: !!sp.picked }; }) };
    return { spaces: spaces };
  }
  /* Which brands serve a service, by shelf and approach. A brand with no approach recorded is shown on every approach of its shelf. */
  function shelfOf(b) { return SHELVES.technology.indexOf(b.kind) >= 0 ? 'technology' : 'skincare'; }
  function serves(b, approach) { return !approach || !arr(b.approaches).length || arr(b.approaches).indexOf(approach) >= 0; }
  function brandsFor(k, serviceId) { var seen = Object.create(null); return arr(k.brands).filter(function (b) { if (arr(b.services).indexOf(serviceId) < 0 || seen[b.id]) return false; seen[b.id] = true; return true; }); }
  /* The machines a device brand offers for one service: its ledger records in the categories of that service's device needs. */
  function systemsFor(k, serviceId, b) {
    var cats = []; arr(k.needs).forEach(function (n) { if (n.group === 'devices' && arr(n.services).indexOf(serviceId) >= 0) cats = cats.concat(arr(n.cats)); });
    return arr(obj(k.catalog).records).filter(function (r) { return arr(b.ledger).indexOf(r.id) >= 0 && cats.indexOf(r.category) >= 0; });
  }
  function approachesOf(k, sv, asOf, progress) {
    var declared = arr(sv.approaches);
    var available = declared.map(function (a) {
      var brands = brandsFor(k, sv.id).filter(function (b) { return arr(a.shelves).indexOf(shelfOf(b)) >= 0 && serves(b, a.id); });
      var offers = 0, systems = 0; brands.forEach(function (b) { offers += arr(b.offers).filter(function (o) { return serves(o, a.id); }).length; systems += systemsFor(k, sv.id, b).length; });
      return { id: a.id, name: a.name, note: a.note || '', shelves: arr(a.shelves).slice(), coverage: { brands: brands.length, products: offers, systems: systems, researched: brands.length > 0 } };
    });
    var chosen = arr(obj(obj(progress).menu)[sv.id] && obj(progress).menu[sv.id].approaches).filter(function (a) { return declared.some(function (x) { return x.id === a; }); });
    return { available: available, chosen: chosen, hybrid: declared.length > 1 };
  }
  /* Every product the knowledge offers, by id, with the brand entry that offers it. */
  function offerIndex(k) { var out = Object.create(null); arr(k.brands).forEach(function (b) { arr(b.offers).forEach(function (o) { if (!out[o.id]) out[o.id] = { offer: o, brand: b }; }); }); return out; }
  /* One item's identity, the same in discovery, her collection and her menu: id, name, brand, category and picture. */
  function brandOfSystem(k, id) { return arr(k.brands).find(function (b) { return arr(b.ledger).indexOf(id) >= 0; }) || null; }
  /* Is this offering on the menu she opens with (Build 132)? Its service is one she opens with, and its treatment is
     not one she set to Considering or For later. */
  function opensWith(menuItems, o) {
    var m = arr(menuItems).find(function (x) { return x.id === o.service; });
    return !!m && m.intent === 'open' && !(o.visit && m.tIntent[o.visit] && m.tIntent[o.visit] !== 'open');
  }
  /* The catalog lines the treatments she opens with use, as brand ids (Build 132). A product she made herself names
     no catalog line, and one she took out of her collection no longer counts. */
  function openingLines(k, progress, menuItems) {
    var index = offerIndex(k), lines = [];
    var kept = function (id) { return !!progress.collect[id] || Object.keys(progress.prefer).some(function (key) { return arr(progress.prefer[key].offers).indexOf(id) >= 0; }); };
    arr(progress.offerings).forEach(function (o) {
      if (!opensWith(menuItems, o)) return;
      arr(o.uses).forEach(function (id) { var hit = index[id]; if (hit && kept(id) && lines.indexOf(hit.brand.id) < 0) lines.push(hit.brand.id); });
    });
    return lines;
  }
  function catalogIdentity(k, id) {
    var hit = offerIndex(k)[id];
    if (hit) return { id: id, kind: 'product', name: hit.offer.name, brand: hit.brand.id, brandName: hit.brand.name, category: hit.offer.category || '', tags: tagsOf(hit.offer), image: imageFor(k, id) };
    var r = arr(obj(k.catalog).records).find(function (x) { return x.id === id; });
    if (r) { var b = brandOfSystem(k, id); return { id: id, kind: 'system', name: r.vendor + ' ' + r.product, brand: b ? b.id : '', brandName: b ? b.name : r.vendor, category: 'system', tags: [], image: imageFor(k, id) }; }
    return null;
  }
  function coveredBy(need) { var kind = need && need.cost ? need.cost.kind : 'none'; return ['estimate', 'quote', 'paid', 'listed', 'listed-paid', 'lease'].indexOf(kind) >= 0 ? kind : 'uncosted'; }
  /* Her collection (V3 contract 4d): one view of what she gathered. Products come from `collect`, and, until she touches
     them, from the picks older screens saved as preferences (seen once, marked legacy). Equipment is mirrored from its own
     planner and never saved here. A product that left the library is kept and marked unavailable; a price read too long ago
     is marked apart. Nothing here reaches her money: a planned product says whether her opening order covers it. */
  function collectionOf(k, progress, shop, asOf) {
    var index = offerIndex(k), byService = {}, totals = { interested: 0, planned: 0, later: 0, total: 0 };
    var at = function (sid) { if (!byService[sid]) byService[sid] = { items: [], counts: { interested: 0, planned: 0, later: 0, total: 0 }, opening: null }; return byService[sid]; };
    var chosenOf = function (sid) { return arr(obj(progress.menu[sid]).approaches); };
    var outOfView = function (sid, approaches) { var ch = chosenOf(sid); return ch.length > 0 && arr(approaches).length > 0 && !arr(approaches).some(function (a) { return ch.indexOf(a) >= 0; }); };
    var product = function (id, entry, legacy) {
      var hit = index[id], o = hit ? hit.offer : null, b = hit ? hit.brand : null;
      var sid = entry.service || (b ? arr(b.services)[0] : '') || '';
      var it = { id: id, kind: 'product', shelf: 'skincare', name: o ? o.name : entry.name || '', brand: b ? b.id : '', brandName: b ? b.name : '', category: o ? o.category || '' : '', tags: tagsOf(o), purpose: o ? o.for || '' : '', summary: o ? o.summary || '' : '', usageRole: o ? o.usageRole || 'backbar' : 'backbar', focus: o ? arr(o.focus).slice() : [], quantity: o && o.quantity ? { amount: o.quantity.amount, unit: o.quantity.unit } : null,
        price: productPrice(o),
        priceStale: !!o && staleOn(o.checkedOn || b.checkedOn, asOf), source: o ? o.source || b.source : '', checkedOn: o ? o.checkedOn || b.checkedOn : '', approaches: o ? arr(o.approaches).slice() : [],
        state: entry.state || 'interested', on: entry.on || '', legacy: !!legacy, custom: customKey(id), unavailable: !o && !customKey(id), covered: '', image: o ? imageFor(k, id) : null };
      if (o) { var gw = goesWith(o); it.requires = gw.requires; it.requiredBy = gw.requiredBy; it.soldWith = gw.soldWith; }
      if (it.custom) {
        var ob = entry.brand ? arr(k.brands).find(function (x) { return x.id === entry.brand; }) || null : null;
        it.brand = ob ? ob.id : ''; it.brandName = ob ? ob.name : entry.brandName || '';
        it.category = entry.category || ''; it.tags = entry.category ? [entry.category].concat(arr(entry.tags)) : [];
        it.purpose = entry.about || '';
        if (typeof entry.amount === 'number') it.price = { kind: 'own', amount: entry.amount, per: 'once', label: PRICE_LABELS.own };
      }
      if (it.custom && !it.name) { var svc = arr(k.services).find(function (x) { return x.id === sid; }); it.name = 'Your own ' + (svc ? svc.name.toLowerCase().replace(/s$/, '') : 'practice') + ' item'; }
      it.outOfView = outOfView(sid, it.approaches);
      return { sid: sid, item: it };
    };
    var seen = Object.create(null);
    Object.keys(progress.collect).forEach(function (id) { var r = product(id, progress.collect[id], false); if (!r.sid) return; seen[id] = true; at(r.sid).items.push(r.item); });
    Object.keys(progress.prefer).forEach(function (key) { arr(progress.prefer[key].offers).forEach(function (id) { if (seen[id] || !index[id]) return; seen[id] = true; var r = product(id, {}, true); if (r.sid) at(r.sid).items.push(r.item); }); });
    /* Equipment, mirrored from its own planner: owned, committed, planned, preferred, shortlisted. */
    arr(k.needs).filter(function (n) { return n.group === 'devices'; }).forEach(function (n) {
      var need = shop.needs.find(function (x) { return x.id === n.id; }) || null, buy = progress.buy[n.id] || null, pref = obj(progress.prefer[n.id]);
      var states = Object.create(null);
      Object.keys(obj(progress.compare[n.id])).forEach(function (id) { states[id] = 'shortlisted'; });
      arr(pref.systems).forEach(function (id) { states[id] = 'preferred'; });
      if (buy && buy.product && buy.product !== 'other') states[buy.product] = buy.status === 'owned' ? 'owned' : ['ordered', 'received'].indexOf(buy.status) >= 0 ? 'committed' : 'planned';
      Object.keys(states).forEach(function (id) {
        var r = arr(obj(k.catalog).records).find(function (x) { return x.id === id; }); if (!r) return;
        arr(n.services).forEach(function (sid) {
          if (at(sid).items.some(function (x) { return x.id === id; })) return;
          var pr = priceAt(r, asOf);
          var sb = brandOfSystem(k, id);
          at(sid).items.push({ id: id, kind: 'system', shelf: 'technology', name: r.vendor + ' ' + r.product, brand: sb ? sb.id : '', brandName: sb ? sb.name : r.vendor, image: imageFor(k, id), category: 'system', purpose: r.capability || '', need: n.id, price: pr, priceStale: !!pr.stale, source: r.source, checkedOn: r.checkedOn, approaches: ['device-assisted'], state: states[id], on: '', legacy: false, custom: false, unavailable: false, covered: '', outOfView: outOfView(sid, ['device-assisted']), fit: need ? null : null });
        });
      });
    });
    Object.keys(byService).forEach(function (sid) {
      var c = byService[sid], sv = arr(k.services).find(function (x) { return x.id === sid; }) || {}, needId = sv.preferNeed || '';
      var need = needId ? shop.needs.find(function (x) { return x.id === needId; }) || null : null, covered = coveredBy(need);
      c.items.forEach(function (it) { if (it.kind === 'product') { c.counts[it.state] = (c.counts[it.state] || 0) + 1; if (it.state === 'planned') it.covered = covered; } c.counts.total++; });
      c.opening = { need: needId, covered: covered, amount: need && need.cost && typeof need.cost.value === 'number' ? need.cost.value : null, planned: c.counts.planned };
      ['interested', 'planned', 'later', 'total'].forEach(function (key) { totals[key] += c.counts[key]; });
    });
    return { byService: byService, counts: totals };
  }
  var profileOptions = {
    role: { np: 'Nurse practitioner', rn: 'Registered nurse', md: 'Physician', pa: 'Physician assistant', esthetician: 'Licensed esthetician', other: 'Other background', unsure: 'Still deciding' },
    team: { solo: 'Solo practice', team: 'Practice with staff', shared: 'Shared practice', unsure: 'Practice setup undecided' }
  };
  function planningProfile(answers, progress) {
    var result = {};
    Object.keys(profileOptions).forEach(function (field) {
      var choices = profileOptions[field], saved = progress.blanks['profile_' + field];
      result[field] = own(choices, saved) ? saved : own(choices, answers[field]) ? answers[field] : 'unsure';
    });
    return result;
  }
  function setPlanningProfile(raw, role, team) {
    if (!own(profileOptions.role, role) || !own(profileOptions.team, team)) return normalize(raw);
    return withProgress(raw, function (p) {
      p.blanks.profile_role = role;
      p.blanks.profile_team = team;
    });
  }
  function build(input) {
    input = input || {};
    var k = input.knowledge, asOf = input.asOf;
    if (!isDate(asOf)) throw new Error('A valid asOf date is required');
    if (!k || !Array.isArray(k.areas)) throw new Error('Guide knowledge is required');
    var progress = clean(input.progress), answers = obj(input.answers);
    /* What she changed inside the app stands over what she first said in the questionnaire. A part may say what her
       answers are now (the foundation part does): it is handed her answers and its own slice, and returns them. */
    PARTS.forEach(function (part) {
      if (typeof part.answers !== 'function') return;
      try { var now = part.answers(answers, obj(progress.ext)[part.id], k, TOOLS); if (now && typeof now === 'object' && !Array.isArray(now)) answers = now; }
      catch (error) { if (input.strict === true) throw error; }
    });
    var profile = planningProfile(answers, progress);
    if (progress.blanks.profile_role || progress.blanks.profile_team) answers = Object.assign({}, answers, profile);
    var facts = { answers: Object.assign({}, answers, progress.blanks) };

    /* Each part reads what came before it from `c` and adds what it gives. */
    var c = { input: input, k: k, asOf: asOf, progress: progress, answers: answers, facts: facts };
    Object.assign(c, menuPart(c));
    Object.assign(c, journeyPart(c));
    Object.assign(c, requirementsPart(c));
    Object.assign(c, calendarPart(c));
    Object.assign(c, purchasesPart(c));
    Object.assign(c, visionPart(c));
    Object.assign(c, spacesPart(c));
    var shop = c.shop, money = c.money, spaces = c.spaces, vision = c.vision, menu = c.menu, timing = c.timing, readiness = c.readiness, start = c.start, opening = c.opening, assumed = c.assumed,
      areas = c.areas, nextArea = c.nextArea, next = c.next, blanks = c.blanks, homeBlanks = c.homeBlanks, thisWeek = c.thisWeek, events = c.events,
      comply = c.comply, complySummary = c.complySummary, board = c.board, official = c.official, insurers = c.insurers;
    var guide = {
      shop: shop, money: money, conflicts: shop.conflicts.slice(), spaces: spaces, stack: buildStack(shop, answers), vision: vision, profile: profile, log: progress.log.slice(), roleWord: ROLE_WORDS[answers.role] || '',
      version: VERSION, format: FORMAT, newerPlan: newer(input.progress), knowledgeId: k.id, asOf: asOf, menu: menu, timing: timing, readiness: readiness, startedOn: start, openingDate: opening, openingAssumed: assumed,
      weeksToOpening: opening ? Math.max(0, Math.ceil(daysBetween(asOf, opening) / 7)) : null,
      areas: areas, litCount: areas.filter(function (a) { return a.done; }).length,
      nextAreaId: nextArea ? nextArea.id : '', next: next, blanks: blanks, homeBlanks: homeBlanks, thisWeek: thisWeek, events: events,
      comply: comply, complySummary: complySummary, board: board, official: official, insurers: insurers, practiceName: progress.blanks.practice_name || ''
    };
    /* The parts read last, in the order they were installed, each from the guide so far and from its own slice of
       her plan. One failing part is left out and named; it never takes the rest of the guide with it. */
    guide.parts = { installed: PARTS.map(function (part) { return part.id; }), errors: [] };
    c.ext = obj(progress.ext);
    PARTS.forEach(function (part) {
      if (!part.read) return;
      try { part.read(c, guide, TOOLS); }
      catch (error) { if (input.strict === true) throw error; guide.parts.errors.push({ part: part.id, message: String(error && error.message || error).slice(0, 200) }); }
    });
    return guide;
  }

  /* Install a part. Installing the same part twice is installing it once. */
  function extend(def) {
    def = obj(def);
    if (!partKey(def.id)) throw new Error('A part needs an id of lower-case letters, digits and dashes');
    if (PART_BY_ID[def.id]) return api;
    arr(def.needs).forEach(function (id) { if (!PART_BY_ID[id]) throw new Error('Part "' + def.id + '" needs part "' + id + '" installed before it'); });
    var taken = Object.create(null);
    PARTS.forEach(function (part) { arr(part.gives).forEach(function (field) { taken[field] = part.id; }); });
    arr(def.gives).forEach(function (field) { if (taken[field]) throw new Error('Part "' + def.id + '" gives "' + field + '", which part "' + taken[field] + '" already gives'); });
    var names = Object.keys(obj(def.commands)).concat(Object.keys(obj(def.questions)), Object.keys(obj(def.functions)));
    names.forEach(function (name, at) {
      if (own(api, name)) throw new Error('Part "' + def.id + '" defines "' + name + '", which the engine already has');
      if (names.indexOf(name) !== at) throw new Error('Part "' + def.id + '" defines "' + name + '" twice');
    });
    /* A write: G.name(plan, knowledge, ...args). The part's function receives { plan, slice, knowledge, tools } and
       changes its slice (or, rarely, the plan). Its slice is validated again before the plan is returned, an empty
       slice leaves the plan, and a plan from a newer version comes back untouched, as with every write. */
    Object.keys(obj(def.commands)).forEach(function (name) {
      api[name] = function (raw, knowledge) {
        var args = Array.prototype.slice.call(arguments, 2);
        return withProgress(raw, function (p) {
          var ext = p.ext || (p.ext = {}), slice = ext[def.id] || (ext[def.id] = {});
          def.commands[name].apply(null, [{ plan: p, slice: slice, knowledge: obj(knowledge), tools: TOOLS }].concat(args));
          var kept = def.clean ? def.clean(ext[def.id], TOOLS) : ext[def.id];
          if (kept && typeof kept === 'object' && !Array.isArray(kept) && Object.keys(kept).length) ext[def.id] = kept; else delete ext[def.id];
          if (!Object.keys(ext).length) delete p.ext;
        });
      };
    });
    /* A question: G.name(input, options), where input is what G.build takes (or a guide already built). */
    Object.keys(obj(def.questions)).forEach(function (name) {
      api[name] = oneQuestion(function (input, options) {
        var g = input && Array.isArray(input.areas) && input.parts ? input : built(obj(input));
        return def.questions[name](g, obj(options), TOOLS);
      });
    });
    /* A function: added as it is. It reaches her plan only through other engine writes. */
    Object.keys(obj(def.functions)).forEach(function (name) {
      if (typeof def.functions[name] !== 'function') throw new Error('Part "' + def.id + '": "' + name + '" must be a function');
      api[name] = def.functions[name];
    });
    PARTS.push(def); PART_BY_ID[def.id] = def;
    return api;
  }
  /* The installed parts, for the build page, the docs and the tests. */
  function parts() { return PARTS.map(function (part) { return { id: part.id, needs: arr(part.needs).slice(), gives: arr(part.gives).slice(), commands: Object.keys(obj(part.commands)), questions: Object.keys(obj(part.questions)), functions: Object.keys(obj(part.functions)), saves: !!part.clean }; }); }

  /* The copy that may leave her browser: choices, dates and statuses only.
     Her own words (practice name, notes, the name of another provider) stay local. */
  function shareable(raw) {
    var p = clean(raw); p.v = level(p);
    Object.keys(p.decisions).forEach(function (k) { delete p.decisions[k].other; delete p.decisions[k].detail; });
    Object.keys(p.comply).forEach(function (k) { delete p.comply[k].note; });
    Object.keys(p.buy).forEach(function (k) { delete p.buy[k].name; delete p.buy[k].ref; });
    Object.keys(p.prefer).forEach(function (k) { delete p.prefer[k].other; if (!Object.keys(p.prefer[k]).length) delete p.prefer[k]; });
    Object.keys(p.compare).forEach(function (k) { Object.keys(p.compare[k]).forEach(function (pid) { delete p.compare[k][pid].note; }); });
    p.spaces.forEach(function (sp) { delete sp.name; delete sp.note; delete sp.address; delete sp.contact; });
    Object.keys(p.steps).forEach(function (k) { delete p.steps[k].who; delete p.steps[k].note; if (!Object.keys(p.steps[k]).length) delete p.steps[k]; });
    /* Her own product: its name, a brand in her words, her description and what she pays are hers. Its type and a catalog brand say nothing about her. */
    Object.keys(p.collect).forEach(function (k) { delete p.collect[k].name; delete p.collect[k].brandName; delete p.collect[k].about; delete p.collect[k].amount; });
    p.offerings.forEach(function (o) { delete o.name; arr(o.customExtras).forEach(function(x){x.name='Custom enhancement';}); arr(o.upgrades).forEach(function (u) { delete u.name; }); });
    delete p.blanks.practice_name;
    /* A part's slice leaves her device only as the part allows. A part without `share` keeps ids, dates and numbers only. */
    if (p.ext) {
      Object.keys(p.ext).forEach(function (id) {
        var part = PART_BY_ID[id], out = part && part.share ? part.share(p.ext[id], TOOLS) : p.ext[id];
        if (out && typeof out === 'object' && Object.keys(out).length) p.ext[id] = out; else delete p.ext[id];
      });
      if (!Object.keys(p.ext).length) delete p.ext;
    }
    numberOwnIds(p);
    p.v = level(p);
    return p;
  }
  /* Engine 1.8.55 (audit E-88): an id built from her own words never leaves as her words. A part names such ids
     (`ownIds: { prefix, rest }`). In the copy, each one becomes <prefix>n--1, n--2 ... in the order of her words,
     everywhere it is written: as a record's key, inside the record, and inside a reference to it (inv:<id>).
     Her words cannot make "--" (a part folds every run of other characters into one dash), so an id that is already a
     number stays as it is: the copy of a copy is the same copy, and a device opened from the online copy keeps the
     numbered ids. Her saved plan on her own device is not changed. */
  function numberOwnIds(p) {
    if (!p.ext) return;
    var text = JSON.stringify(p.ext), changed = false;
    PARTS.forEach(function (part) {
      var d = part.ownIds; if (!d) return;
      var re = new RegExp(d.prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(' + d.rest + ')', 'g'), used = {}, own = {}, m;
      while ((m = re.exec(text))) { var n = /^n--([1-9]\d{0,5})$/.exec(m[1]); if (n) used[+n[1]] = true; else own[m[1]] = ''; }
      var next = 1;
      Object.keys(own).sort().forEach(function (k) { while (used[next]) next += 1; own[k] = 'n--' + next; used[next] = true; changed = true; });
      text = text.replace(re, function (all, words) { return own[words] ? d.prefix + own[words] : all; });
    });
    if (changed) p.ext = JSON.parse(text);
  }

  /* She says she already has it. Nothing she was told is thrown away: a quote on a product from our
     research becomes an option she weighed, and a quote on her own product stays with it. */
  function ownIt(p, needId) {
    var b = p.buy[needId] || null;
    if (b && typeof b.quote === 'number') {
      var set = p.compare[needId] || {}, pid = b.product || '';
      if (/^MMV-\d{3}$/.test(pid) && (set[pid] || Object.keys(set).length < 3)) {
        var kept = Object.assign({}, set[pid] || {}, { quote: b.quote }); if (b.quotedOn) kept.quotedOn = b.quotedOn; if (b.validUntil) kept.validUntil = b.validUntil; else delete kept.validUntil;
        set[pid] = kept; p.compare[needId] = set; p.buy[needId] = { status: 'owned' }; return;
      }
      p.buy[needId] = Object.assign({}, b, { status: 'owned' }); return;
    }
    p.buy[needId] = { status: 'owned' };
  }
  /* She no longer says she has it. What was kept beside it comes back as it was. */
  function notOwned(p, needId) {
    var b = p.buy[needId] || null; if (!b || b.status !== 'owned') return;
    if (typeof b.quote === 'number') b.status = 'quoted'; else if (b.product) b.status = 'researching'; else delete p.buy[needId];
  }

  /* Progress changes return a new object; the caller saves it. */
  function withProgress(raw, change) { if (newer(raw)) return untouched(raw); var p = clean(raw); change(p); p.v = level(p); return p; }
  function begin(raw, asOf) { return withProgress(raw, function (p) { if (!p.startedOn && isDate(asOf)) p.startedOn = asOf; }); }
  function choose(raw, knowledge, decisionId, optionId, asOf, other, detail) {
    var d = arr(knowledge.decisions).find(function (x) { return x.id === decisionId; });
    if (!d || !isDate(asOf) || !(optionId === 'other' || arr(d.options).some(function (o) { return o.id === optionId; }))) return normalize(raw);
    return withProgress(raw, function (p) {
      var before = p.decisions[decisionId];
      if (before && before.option !== optionId) note(p, asOf, 'decision', decisionId, before.option, optionId);
      p.decisions[decisionId] = { option: optionId, date: asOf }; if (optionId === 'other' && typeof other === 'string' && other.trim()) p.decisions[decisionId].other = other.trim().slice(0, 80);
      if (typeof detail==='string' && detail.trim()) p.decisions[decisionId].detail=words(detail,120);
      // A decision about something she buys keeps her purchase in step, unless money is already committed.
      if (!d.need) return;
      var o = arr(d.options).find(function (x) { return x.id === optionId; }), b = p.buy[d.need] || null;
      if (b && (b.status === 'ordered' || b.status === 'received')) return;
      if (o && o.owns) ownIt(p, d.need);
      else if (o && o.product) { if (!b || b.product !== o.product) p.buy[d.need] = { status: 'researching', product: o.product }; }
      else if (optionId === 'other') { p.buy[d.need] = { status: 'researching', product: 'other' }; var nm = words(other, 80); if (nm) p.buy[d.need].name = nm; }
    });
  }
  function note(p, on, kind, id, from, to) { p.log.push({ on: isDate(on) ? on : '', kind: kind, id: id, from: String(from || '').slice(0, 40), to: String(to || '').slice(0, 40) }); if (p.log.length > 100) p.log = p.log.slice(-100); }
  /* Her purchase of one need. A patch merges into what is saved; a cleared field is removed.
     Received is never dated in the future, and an order keeps its date. */
  function setBuy(raw, knowledge, needId, patch, asOf) {
    var isNeed = arr(knowledge.needs).some(function (n) { return n.id === needId; });
    /* A planning line is only for a treatment or service in the knowledge that our research does not cover. */
    var isPlan = !isNeed && typeof needId === 'string' && needId.indexOf(PLAN) === 0 && planId(knowledge, needId.slice(PLAN.length)) === needId;
    if ((!isNeed && !isPlan) || !isDate(asOf)) return normalize(raw);
    patch = Object.assign({}, obj(patch));
    // A planning line has no researched products: only her own.
    if (isPlan && own(patch, 'product') && patch.product !== 'other') delete patch.product;
    return withProgress(raw, function (p) {
      var b = p.buy[needId] || null, from = b ? b.status : 'open', committed = !!b && (b.status === 'ordered' || b.status === 'received');
      if (patch.status === 'open') { if (committed) return; delete p.buy[needId]; if (b) note(p, asOf, 'buy', needId, from, 'open'); return; }
      var next = Object.assign({}, b || {}, patch);
      if (BUY.indexOf(next.status) < 0) next.status = 'researching';
      /* Her own allowance. It is never a quote: it sets no quoted day and no quoted status. An empty value takes it away,
         and an entry that held nothing else goes with it. */
      if (own(patch, 'estimate')) {
        var est = amount(patch.estimate);
        if (est === null) {
          delete next.estimate; delete next.estimatedOn;
          var bare = !committed && !own(patch, 'status') && next.status === 'researching' && !next.product && !next.name && !next.ref && amount(next.quote) === null && amount(next.paid) === null;
          if (bare) { if (b) { delete p.buy[needId]; note(p, asOf, 'buy', needId, from, 'open'); } return; }
        } else { next.estimate = est; if (!b || b.estimate !== est || !isDate(b.estimatedOn)) next.estimatedOn = asOf; else next.estimatedOn = b.estimatedOn; }
      }
      /* A different product makes the old quote someone else's price, so it goes. A quote given in the same step is
         the new product's own and is kept, dated today: without this, naming a product and its quote together on an
         item that already had an entry (an estimate, say) silently lost the quote. */
      if (own(patch, 'product') && b && b.product !== patch.product) { if (committed) return; delete next.quotedOn; delete next.eta; if (!own(patch, 'quote')) { delete next.quote; delete next.validUntil; } else if (!own(patch, 'validUntil')) delete next.validUntil; if (patch.product !== 'other') delete next.name; }
      // A new amount is a new quote: the old last day does not carry over unless she gives one.
      if (own(patch, 'quote') && b && b.quote !== amount(patch.quote) && !own(patch, 'validUntil')) delete next.validUntil;
      if (own(patch, 'validUntil') && !isDate(patch.validUntil)) delete next.validUntil;
      if (own(patch, 'quote') && amount(patch.quote) !== null) { if (!b || b.quote !== amount(patch.quote) || !next.quotedOn) next.quotedOn = asOf; if (!own(patch, 'status') && ['researching', 'awaiting'].indexOf(next.status) >= 0) next.status = 'quoted'; }
      if (next.status === 'ordered' && !isDate(next.orderedOn)) next.orderedOn = asOf;
      if ((next.status === 'ordered' || next.status === 'received') && !committed && !own(next, 'listed') && amount(next.paid) === null && amount(next.quote) === null) {
        var rec = arr(obj(knowledge.catalog).records).find(function (r) { return r.id === next.product; }), at = rec ? price(rec) : null;
        if (at && at.kind !== 'quote' && typeof at.upfront === 'number') next.listed = at.upfront;
      }
      if (next.status === 'received') { if (!isDate(next.receivedOn) || next.receivedOn > asOf) next.receivedOn = asOf; if (!isDate(next.orderedOn)) next.orderedOn = next.receivedOn; }
      else delete next.receivedOn;
      var clean = cleanBuy(next); if (!clean) return;
      p.buy[needId] = clean;
      if (clean.status === 'ordered' || clean.status === 'received') {
        arr(knowledge.steps).forEach(function (step) {
          var assist = step.assist;
          if (!assist || assist.need !== needId || (assist.stage !== 'order' && !(assist.stage === 'receive' && clean.status === 'received'))) return;
          if (!obj(p.steps[step.id]).done) p.steps[step.id] = Object.assign({}, p.steps[step.id], { done: true, date: assist.stage === 'order' ? clean.orderedOn : clean.receivedOn });
        });
      }
      if (from !== clean.status) note(p, asOf, 'buy', needId, from, clean.status);
    });
  }
  /* Research has arrived for something she planned on her own. Her entry is never moved or replaced for her:
     she places it. { to: needId } moves her own product, quote, allowance, payment or "already own" to the
     researched need she picks, if she has decided nothing there yet. { aside: true } keeps her entry and stops
     asking, unless it is an order or a payment, which stays in her money until she places it. */
  function reconcile(raw, knowledge, id, how, asOf) {
    var sub = planSubject(knowledge, id); how = obj(how);
    if (!sub || !sub.researched || !isDate(asOf)) return normalize(raw);
    return withProgress(raw, function (p) {
      var b = p.buy[id]; if (!b) return;
      var placed = typeof b.paid === 'number' || b.status === 'ordered' || b.status === 'received';
      if (how.aside === true) { if (placed || b.status === 'dropped') return; note(p, asOf, 'buy', id, b.status, 'dropped'); b.status = 'dropped'; return; }
      var to = planOptions(knowledge, sub).find(function (n) { return n.id === how.to; });
      if (!to || p.buy[to.id]) return;
      p.buy[to.id] = b; delete p.buy[id]; note(p, asOf, 'buy', to.id, 'plan', b.status);
    });
  }
  /* One option she is weighing for a need. A null patch takes it off the comparison. Three at most. */
  function setCandidate(raw, knowledge, needId, productId, patch, asOf) {
    if (!arr(knowledge.needs).some(function (n) { return n.id === needId; }) || !arr(obj(knowledge.catalog).records).some(function (r) { return r.id === productId; })) return normalize(raw);
    return withProgress(raw, function (p) {
      var set = p.compare[needId] || {};
      if (patch === null) { delete set[productId]; }
      else { if (!set[productId] && Object.keys(set).length >= 3) return; var before = set[productId] || {}, src = obj(patch), e = Object.assign({}, before, src), out = {}, q = amount(e.quote), nt = words(e.note, 160);
        if (q !== null) {
          out.quote = q; var same = before.quote === q;
          // The day a quote was given is kept with it, and a new amount starts a new quote.
          var on = same && isDate(before.quotedOn) ? before.quotedOn : isDate(asOf) ? asOf : ''; if (on) out.quotedOn = on;
          var until = own(src, 'validUntil') ? src.validUntil : same ? before.validUntil : ''; if (isDate(until)) out.validUntil = until;
        }
        if (nt) out.note = nt; set[productId] = out; }
      if (Object.keys(set).length) p.compare[needId] = set; else delete p.compare[needId];
    });
  }
  /* A space she is considering. A null patch removes it. Only one can be the one she picked. */
  function setSpace(raw, id, patch) {
    if (typeof id !== 'string' || !/^s[1-9]$/.test(id)) return normalize(raw);
    return withProgress(raw, function (p) {
      var at = p.spaces.findIndex(function (sp) { return sp.id === id; });
      if (patch === null) { if (at >= 0) p.spaces.splice(at, 1); return; }
      if (at < 0) { if (p.spaces.length >= 4) return; p.spaces.push({ id: id, has: {} }); at = p.spaces.length - 1; }
      var next = Object.assign({}, p.spaces[at], obj(patch)); next.has = Object.assign({}, p.spaces[at].has, obj(obj(patch).has));
      if (obj(patch).picked === true) p.spaces.forEach(function (sp) { delete sp.picked; });
      p.spaces[at] = next;
    });
  }
  function setCapital(raw, value) { return withProgress(raw, function (p) { p.capital = amount(value); }); }
  /* Her own words about a step. They stay on her device. */
  function noteStep(raw, knowledge, stepId, text) {
    if (!arr(knowledge.steps).some(function (x) { return x.id === stepId; })) return normalize(raw);
    return withProgress(raw, function (p) { var st = p.steps[stepId] || {}, v = words(text, 300); if (v) st.note = v; else delete st.note; if (Object.keys(st).length) p.steps[stepId] = st; else delete p.steps[stepId]; });
  }
  function markLit(raw, knowledge, areaId, asOf) {
    if (!isDate(asOf) || !arr(knowledge.areas).some(function (a) { return a.id === areaId; })) return normalize(raw);
    /* The day a candle was first lit is history. Lighting it again never moves that day. */
    return withProgress(raw, function (p) { if (!isDate(p.lit[areaId])) p.lit[areaId] = asOf; });
  }
  function reopenDecision(raw, decisionId, asOf) { return withProgress(raw, function (p) { var before = p.decisions[decisionId]; if (before) note(p, asOf, 'decision', decisionId, before.option, 'open'); delete p.decisions[decisionId]; }); }
  function setStep(raw, knowledge, stepId, done, asOf) {
    if (!arr(knowledge.steps).some(function (s) { return s.id === stepId; })) return normalize(raw);
    return withProgress(raw, function (p) { var s = p.steps[stepId] || {}; s.done = !!done; if (done && isDate(asOf)) s.date = asOf; else delete s.date; p.steps[stepId] = s; });
  }
  function moveStep(raw, knowledge, stepId, due) {
    if (!isDate(due) || !arr(knowledge.steps).some(function (s) { return s.id === stepId; })) return normalize(raw);
    return withProgress(raw, function (p) { var s = p.steps[stepId] || {}; s.due = due; p.steps[stepId] = s; });
  }
  function setBlank(raw, knowledge, blankId, value) {
    var b = arr(knowledge.blanks).find(function (x) { return x.id === blankId; });
    if (!b || typeof value !== 'string') return normalize(raw);
    if (b.type === 'date') return withProgress(raw, function (p) { p.openingDate = isDate(value) ? value : ''; });
    if (b.type === 'text') return withProgress(raw, function (p) { var v = value.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 60); if (v) p.blanks[blankId] = v; else delete p.blanks[blankId]; });
    if (!arr(b.options).some(function (o) { return o[0] === value; })) return normalize(raw);
    return withProgress(raw, function (p) { p.blanks[blankId] = value; });
  }
  function setComply(raw, knowledge, id, status, renews, note) {
    if (!arr(knowledge.compliance).some(function (c) { return c.id === id; })) return normalize(raw);
    return withProgress(raw, function (p) { var out = { status: ['onfile', 'na'].indexOf(status) >= 0 ? status : 'todo' }; if (isDate(renews)) out.renews = renews; if (typeof note === 'string' && note.trim()) out.note = note.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 120); p.comply[id] = out; });
  }
  function openArea(raw, knowledge, areaId, asOf) {
    if (!isDate(asOf) || !arr(knowledge.areas).some(function (a) { return a.id === areaId; })) return normalize(raw);
    return withProgress(raw, function (p) { if (!p.opened[areaId]) p.opened[areaId] = asOf; });
  }
  /* Who is doing a step. An empty name means she is. Names are her own words and stay on her device. */
  function assignStep(raw, knowledge, stepId, who) {
    if (!arr(knowledge.steps).some(function (s) { return s.id === stepId; })) return normalize(raw);
    var name = typeof who === 'string' ? who.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 50) : '';
    return withProgress(raw, function (p) { var s = p.steps[stepId] || {}; if (name) s.who = name; else delete s.who; if (Object.keys(s).length) p.steps[stepId] = s; else delete p.steps[stepId]; });
  }
  function setMenu(raw, knowledge, serviceId, field, value) {
    if (!arr(knowledge.services).some(function (s) { return s.id === serviceId; }) || !MENU[field] || MENU[field].indexOf(value) < 0) return normalize(raw);
    return withProgress(raw, function (p) { var m = p.menu[serviceId] || {}; m[field] = value; p.menu[serviceId] = m; });
  }
  /* ---- Candle 01: her opening services ---- */
  function serviceOf(knowledge, id) { return arr(knowledge.services).find(function (sv) { return sv.id === id; }) || null; }
  function touched(p, asOf) { if (p.vision.savedOn && isDate(asOf)) p.vision.revisedOn = asOf > p.vision.savedOn ? asOf : p.vision.savedOn; }
  /* Where a service stands: the furthest ahead of its ticked treatments, else what she set for it. */
  /* Where a service stands (register E-21: written once, used by build and by the change log).
     What she set for the category is a shared default; a treatment she set herself keeps its own
     intent, and once treatments are ticked the service stands where the furthest ahead of them stands. */
  function baseIntent(m) { return m.intent || (m.place === 'later' ? 'later' : m.place === 'now' ? 'open' : ''); }
  function intentsOf(m, ticked) {
    var def = baseIntent(m) || 'open', tIntent = Object.create(null);
    ticked.forEach(function (t) { tIntent[t] = obj(m.tIntent)[t] || def; });
    var standing = ticked.length ? ticked.reduce(function (best, t) { return RANK[tIntent[t]] > RANK[best] ? tIntent[t] : best; }, 'later') : def;
    return { def: def, tIntent: tIntent, standing: standing };
  }
  /* For the change log: a service nothing was set for is 'unset', not 'open'. */
  function standingOf(m) {
    if (m.removed) return 'remove';
    var ticked = arr(m.treatments);
    return ticked.length ? intentsOf(m, ticked).standing : baseIntent(m) || 'unset';
  }
  function place(m, intent) { delete m.removed; m.added = true; m.intent = intent; m.place = intent === 'open' ? 'now' : 'later'; }
  /* What she intends for a whole service: open with it, considering it, or later. For a service
     with treatments this is the shared default: a treatment she set herself keeps its own intent.
     "remove" takes the service off her menu, including one she chose in the assessment. Her
     assessment answers are not rewritten. */
  function setIntent(raw, knowledge, serviceId, intent, asOf) {
    if (!serviceOf(knowledge, serviceId) || (INTENTS.indexOf(intent) < 0 && intent !== 'remove')) return normalize(raw);
    return withProgress(raw, function (p) {
      var m = p.menu[serviceId] || {}, from = standingOf(m);
      if (intent === 'remove') { var gone = { removed: true }; ['scope', 'ready', 'afford'].forEach(function (field) { if (m[field]) gone[field] = m[field]; }); p.menu[serviceId] = gone; }
      else { place(m, intent); p.menu[serviceId] = m; }
      var to = standingOf(p.menu[serviceId]); if (from !== to) note(p, asOf, 'menu', serviceId, from, to);
      touched(p, asOf);
    });
  }
  /* The specific treatments she pictures under a service. Vision only: they are not protocols. */
  function setTreatments(raw, knowledge, serviceId, ids, asOf) {
    if (!serviceOf(knowledge, serviceId)) return normalize(raw);
    var allowed = arr(knowledge.treatments).filter(function (t) { return t.service === serviceId; }).map(function (t) { return t.id; });
    return withProgress(raw, function (p) {
      var m = p.menu[serviceId] || {}; if (m.removed) return;
      var keep = arr(ids).filter(function (t, i, all) { return allowed.indexOf(t) >= 0 && all.indexOf(t) === i; });
      if (keep.length) m.treatments = keep; else delete m.treatments;
      Object.keys(obj(m.tIntent)).forEach(function (t) { if (keep.indexOf(t) < 0) delete m.tIntent[t]; });
      if (m.tIntent && !Object.keys(m.tIntent).length) delete m.tIntent;
      if (Object.keys(m).length) p.menu[serviceId] = m; else delete p.menu[serviceId];
      touched(p, asOf);
    });
  }
  /* What she intends for one treatment: open with it, considering it, later, or "remove" to untick it.
     Ticking a treatment puts its service in her vision. The service then stands where the furthest
     ahead of her treatments stands: opening with one facial means opening with facials, and a
     facial kept for later brings none of its equipment forward. */
  function setTreatmentIntent(raw, knowledge, treatmentId, intent, asOf) {
    var t = arr(knowledge.treatments).find(function (x) { return x.id === treatmentId; });
    if (!t || (INTENTS.indexOf(intent) < 0 && intent !== 'remove')) return normalize(raw);
    return withProgress(raw, function (p) {
      var m = p.menu[t.service] || {}, from = standingOf(m);
      if (m.removed) { m = Object.assign({}, m); delete m.removed; }
      var ticked = arr(m.treatments).slice(), ti = Object.assign({}, obj(m.tIntent)), was = ticked.indexOf(treatmentId) >= 0 ? ti[treatmentId] || 'default' : 'unset';
      if (intent === 'remove') { ticked = ticked.filter(function (x) { return x !== treatmentId; }); delete ti[treatmentId]; }
      else { if (ticked.indexOf(treatmentId) < 0) ticked.push(treatmentId); ti[treatmentId] = intent; m.added = true; }
      if (ticked.length) m.treatments = ticked; else { delete m.treatments; if (!m.intent && !m.place) delete m.added; }
      if (Object.keys(ti).length) m.tIntent = ti; else delete m.tIntent;
      if (Object.keys(m).length) p.menu[t.service] = m; else delete p.menu[t.service];
      if (was !== intent) note(p, asOf, 'menu', treatmentId, was, intent);
      var to = standingOf(m); if (to !== from) note(p, asOf, 'menu', t.service, from, to);
      touched(p, asOf);
    });
  }
  /* ---- What she is drawn to ---- */
  function prefKeys(knowledge) { var keys = []; arr(knowledge.brands).forEach(function (b) { if (keys.indexOf(b.key) < 0) keys.push(b.key); }); return keys; }
  /* The group a key belongs to: the key itself when it is a group, else the group of that treatment. */
  /* Which preference group a key belongs to (register E-21: written once, used by build and by setPreference).
     A group key is itself. A treatment about one machine files under that machine's group; any other
     treatment files under the group its service's own choice answers, when that group exists. */
  function serviceGroupNeed(sv) { return sv ? sv.preferNeed || sv.systemNeed || '' : ''; }
  function groupFor(knowledge, keys, key) {
    if (keys.indexOf(key) >= 0) return key;
    var t = arr(knowledge.treatments).find(function (x) { return x.id === key; }); if (!t) return '';
    if (t.need && keys.indexOf(t.need) >= 0) return t.need;
    var need = serviceGroupNeed(serviceOf(knowledge, t.service));
    return keys.indexOf(need) >= 0 ? need : '';
  }
  function prefGroup(knowledge, key) { return groupFor(knowledge, prefKeys(knowledge), key); }
  function prefAllowed(knowledge, group) {
    var entries = arr(knowledge.brands).filter(function (b) { return b.key === group; }), need = arr(knowledge.needs).find(function (n) { return n.id === group; }) || null;
    return { need: need, brands: entries.map(function (b) { return b.id; }), offers: entries.reduce(function (list, b) { return list.concat(arr(b.offers).map(function (o) { return o.id; })); }, []),
      systems: need && need.group === 'devices' ? arr(obj(knowledge.catalog).records).filter(function (r) { return arr(need.cats).indexOf(r.category) >= 0 && entries.some(function (b) { return arr(b.ledger).indexOf(r.id) >= 0; }); }).map(function (r) { return r.id; }) : [] };
  }
  /* Where a key is filed. A group key is itself. A service files under the group its own choice
     answers (facials under skincare, microneedling under its device). A treatment that is about one
     machine files under that machine's group. Any other treatment gets a choice of its own. */
  function prefAt(knowledge, key) {
    var keys = prefKeys(knowledge); if (keys.indexOf(key) >= 0) return { key: key, group: key, own: false };
    var t = arr(knowledge.treatments).find(function (x) { return x.id === key; });
    if (t) return t.need && keys.indexOf(t.need) >= 0 ? { key: t.need, group: t.need, own: false } : { key: key, group: prefGroup(knowledge, key), own: true };
    var sv = serviceOf(knowledge, key); if (!sv) return null;
    var need = sv.preferNeed || sv.systemNeed || '';
    return keys.indexOf(need) >= 0 ? { key: need, group: need, own: false } : { key: key, group: '', own: false };
  }
  /* What she is drawn to. `key` is a service (the shared choice for its treatments), a treatment
     (a choice of its own, which may be empty), or a group key from vision.preferences.
     `patch` is { brands, offers, systems, other, later, owned }; a field left out is kept; null
     clears the choice, and a treatment then follows the shared one again.
     A preference is never a purchase and adds nothing to her list or her money. An offer is kept
     only while its brand is. The one effect: a device she says she already owns, once she has named
     the model or described it, is recognised so it is not bought again. */
  function setPreference(raw, knowledge, key, patch, asOf) {
    var at = prefAt(knowledge, key), src = obj(patch); if (!at) return normalize(raw);
    var allowed = prefAllowed(knowledge, at.group), device = !!allowed.need && allowed.need.group === 'devices';
    var pick = function (ids, from, max) { return arr(ids).filter(function (b, i, all) { return from.indexOf(b) >= 0 && all.indexOf(b) === i; }).slice(0, max); };
    var brandOf = Object.create(null); arr(knowledge.brands).filter(function (b) { return b.key === at.group; }).forEach(function (b) { arr(b.offers).forEach(function (o) { brandOf[o.id] = b.id; }); });
    return withProgress(raw, function (p) {
      var sl = patch === null ? {} : Object.assign({}, p.prefer[at.key] || {}), wasOwned = obj(p.prefer[at.key]).owned === true;
      if (own(src, 'brands')) { var b = pick(src.brands, allowed.brands, 8); if (b.length) sl.brands = b; else delete sl.brands; }
      if (own(src, 'offers')) { var o = pick(src.offers, allowed.offers, 12); if (o.length) sl.offers = o; else delete sl.offers; }
      if (own(src, 'systems')) { var sy = pick(src.systems, allowed.systems, 6); if (sy.length) sl.systems = sy; else delete sl.systems; }
      if (own(src, 'other')) { var nm = words(src.other, 60); if (nm) sl.other = nm; else delete sl.other; }
      if (own(src, 'later')) { if (src.later === true) sl.later = true; else delete sl.later; }
      if (sl.offers) { sl.offers = sl.offers.filter(function (id) { return arr(sl.brands).indexOf(brandOf[id]) >= 0; }); if (!sl.offers.length) delete sl.offers; }
      if (own(src, 'owned') && !at.own) { if (src.owned === true) sl.owned = true; else delete sl.owned; }
      // Owning a device is said of a model she named or described, never of an empty choice.
      if (device && sl.owned && !arr(sl.systems).length && !sl.other) delete sl.owned;
      // A treatment's own choice stands even when she empties it: "nothing for this one" is not the same as following the shared choice.
      if (at.own && patch !== null && ['brands', 'offers', 'systems', 'other', 'later'].some(function (f) { return own(src, f); })) sl.own = true;
      if (Object.keys(sl).length) p.prefer[at.key] = sl; else delete p.prefer[at.key];
      if (device && !at.own && (sl.owned === true) !== wasOwned) {
        var have = p.buy[at.group] || null, committed = !!have && (have.status === 'ordered' || have.status === 'received');
        if (sl.owned && !committed) { if (!have || have.status !== 'owned') { note(p, asOf, 'buy', at.group, have ? have.status : 'open', 'owned'); ownIt(p, at.group); } }
        else if (!sl.owned && have && have.status === 'owned') { notOwned(p, at.group); note(p, asOf, 'buy', at.group, 'owned', p.buy[at.group] ? p.buy[at.group].status : 'open'); }
      }
      touched(p, asOf);
    });
  }
  /* The earlier single choice for a service's device: one system we have checked, her own words,
     one she already owns, or "help me compare later". It writes the same place as setPreference. */
  function setSystem(raw, knowledge, serviceId, value, name, asOf) {
    var sv = serviceOf(knowledge, serviceId), p0 = normalize(raw); if (!sv || !sv.systemNeed || obj(p0.menu[serviceId]).removed) return p0;
    var known = prefAllowed(knowledge, sv.systemNeed).systems.indexOf(value) >= 0;
    if (value !== '' && SYSTEMS.indexOf(value) < 0 && !known) return p0;
    return setPreference(p0, knowledge, sv.systemNeed, { systems: known ? [value] : [], later: value === 'later', owned: value === 'own', other: value === 'own' || value === 'other' ? name || '' : '' }, asOf);
  }
  /* What she plans to charge for a service or a treatment, and how long the visit is. Her numbers
     only. `patch` is { amount, minutes }; a cleared field is removed; null clears the price. */
  function setPrice(raw, knowledge, key, patch, asOf) {
    if (!serviceOf(knowledge, key) && !arr(knowledge.treatments).some(function (t) { return t.id === key; })) return normalize(raw);
    return withProgress(raw, function (p) {
      var x = p.prices[key] || {}, src = obj(patch);
      if (patch === null) x = {};
      if (own(src, 'amount')) { var a = amount(src.amount); if (a === null) delete x.amount; else x.amount = a; }
      if (own(src, 'minutes')) { var mins = minutes(src.minutes); if (mins === null) delete x.minutes; else x.minutes = mins; }
      if (own(x, 'amount') || own(x, 'minutes')) { if (isDate(asOf)) x.setOn = asOf; p.prices[key] = x; } else delete p.prices[key];
      touched(p, asOf);
    });
  }
  /* An inspiration kit is an editable preset. It sets where its services stand, ticks the treatments
     she would open with, and adds the ones to consider or keep for later. It never removes what she
     already has, never steps back a treatment she already ticked, and everything it sets can be changed. */
  function applyKit(raw, knowledge, kitId, asOf) {
    var kit = arr(knowledge.kits).find(function (x) { return x.id === kitId; }); if (!kit) return normalize(raw);
    var p0 = normalize(raw), has = function (t) { var tr = arr(knowledge.treatments).find(function (x) { return x.id === t; }); return !!tr && arr(obj(p0.menu[tr.service]).treatments).indexOf(t) >= 0; };
    Object.keys(obj(kit.services)).forEach(function (sid) { p0 = setIntent(p0, knowledge, sid, kit.services[sid], asOf); });
    /* The treatments a kit opens with follow the kit's setting for their service, so moving the
       service later moves them too. One she had already set herself to something else is lifted to open. */
    arr(kit.treatments).forEach(function (t) {
      var tr = arr(knowledge.treatments).find(function (x) { return x.id === t; }); if (!tr) return;
      var mine = obj(obj(p0.menu[tr.service]).tIntent)[t];
      if (mine && mine !== 'open') p0 = setTreatmentIntent(p0, knowledge, t, 'open', asOf);
      else if (!has(t)) p0 = setTreatments(p0, knowledge, tr.service, arr(obj(p0.menu[tr.service]).treatments).concat([t]), asOf);
    });
    arr(kit.explore).forEach(function (t) { if (!has(t)) p0 = setTreatmentIntent(p0, knowledge, t, 'considering', asOf); });
    arr(kit.later).forEach(function (t) { if (!has(t)) p0 = setTreatmentIntent(p0, knowledge, t, 'later', asOf); });
    return withProgress(p0, function (p) { p.vision.kit = kitId; touched(p, asOf); });
  }
  /* How she means to deliver a service (V3 step 3). Ids the guide declares for it; both at once is a hybrid. An empty list
     clears it. Approaches filter what she is shown and change nothing she collected, chose or committed to. */
  function setApproaches(raw, knowledge, serviceId, ids, asOf) {
    var sv = serviceOf(knowledge, serviceId); if (!sv) return normalize(raw);
    var declared = arr(sv.approaches).map(function (a) { return a.id; });
    var keep = arr(ids).filter(function (a, i, all) { return declared.indexOf(a) >= 0 && all.indexOf(a) === i; }).slice(0, 4);
    return withProgress(raw, function (p) {
      var m = p.menu[serviceId] || {}; if (m.removed) return;
      if (keep.length) m.approaches = keep; else delete m.approaches;
      if (Object.keys(m).length) p.menu[serviceId] = m; else delete p.menu[serviceId];
      touched(p, asOf);
    });
  }
  /* Her collection, the one saved home for a product (V3 step 3). `id` is a product the knowledge offers, or 'my:' for her
     own entry (named in her words, for one service). `patch` is { state, name, service }, and for her own entry also
     { brand | brandName, category, tags, about, amount } (format 6; an empty value clears one); null removes the entry. A machine
     is refused: equipment keeps its own planner. A pick an older screen saved as a preference is released when she touches
     the product here, so it is seen exactly once. Nothing here reaches her money (Rule M). */
  function collect(raw, knowledge, id, patch, asOf) {
    var index = offerIndex(knowledge), src = obj(patch), custom = id === 'my:' || customKey(id);
    if (!(custom || (productKey(id) && index[id]))) return normalize(raw);
    if (patch !== null && own(src, 'state') && COLLECT_STATES.indexOf(src.state) < 0) return normalize(raw);
    return withProgress(raw, function (p) {
      var release = function (pid) { Object.keys(p.prefer).forEach(function (key) { var sl = p.prefer[key]; if (!arr(sl.offers).length) return; sl.offers = sl.offers.filter(function (x) { return x !== pid; }); if (!sl.offers.length) delete sl.offers; if (!Object.keys(sl).length) delete p.prefer[key]; }); };
      if (patch === null) { if (p.collect[id]) delete p.collect[id]; release(id); return; }
      if (!isDate(asOf)) return;
      var key = id;
      if (id === 'my:') key = 'my:' + nextNumber(p, 'my:');
      var was = p.collect[key] || null;
      if (!was && Object.keys(p.collect).length >= 120) return;
      var service = was ? was.service : '';
      if (customKey(key)) { if (own(src, 'service') && serviceOf(knowledge, src.service)) service = src.service; if (!service) return; }
      else { var b = index[id].brand; if (own(src, 'service') && arr(b.services).indexOf(src.service) >= 0) service = src.service; if (!service) service = arr(b.services)[0] || ''; if (!service) return; }
      var e = { on: was ? was.on : asOf, state: own(src, 'state') ? src.state : was ? was.state : 'interested', service: service };
      if (customKey(key)) {
        var nm = own(src, 'name') ? words(src.name, 60) : was ? was.name : ''; if (!nm) return; e.name = nm;
        /* A brand is one of ours, or a name in her words: naming one replaces the other. A brand we do not have is refused. */
        if (own(src, 'brand') && src.brand && !arr(knowledge.brands).some(function (x) { return x.id === src.brand; })) return;
        var d = {}; OWN_FIELDS.forEach(function (f) { if (own(src, f)) d[f] = src[f]; else if (was && own(was, f)) d[f] = was[f]; });
        if (own(src, 'brand') && src.brand) delete d.brandName; else if (own(src, 'brandName') && words(src.brandName, 40)) delete d.brand;
        if (own(src, 'category') && !own(src, 'tags')) delete d.tags;
        ownDetails(d, e);
      }
      p.collect[key] = e;
      if (!customKey(key)) release(key);
      touched(p, asOf);
    });
  }
  /* Her offerings (V3 step 4). `patch` is { id?, name, service, kind, approaches, visit, uses, includes, minutes, amount, status }.
     Without an id it creates one; with an id it changes the fields given (a cleared field is removed; the kind is fixed).
     `uses` are ids from her collection or her equipment planner; `includes` is only for a package and only names treatments
     and enhancements, with a whole quantity from 1 to 20. Anything unknown is dropped; a refused write returns the plan unchanged.
     Nothing here reaches her money, and a price she sets here never rewrites the prices she set by treatment. */
  function setOffering(raw, knowledge, patch, asOf) {
    var src = obj(patch); if (!isDate(asOf)) return normalize(raw);
    var p0 = normalize(raw); if (newer(raw)) return p0;
    var was = src.id !== undefined ? p0.offerings.find(function (o) { return o.id === src.id; }) || null : null;
    if (src.id !== undefined && !was) return p0;
    var service = was ? was.service : src.service, sv = serviceOf(knowledge, service); if (!sv) return p0;
    var kind = was ? was.kind : src.kind; if (OFFERING_KINDS.indexOf(kind) < 0) return p0;
    var name = own(src, 'name') ? words(src.name, 60) : was ? was.name || '' : ''; if (!name && !was) return p0;
    if (!was && p0.offerings.length >= 24) return p0;
    var declared = arr(sv.approaches).map(function (a) { return a.id; });
    var inPlanner = plannerIds(p0);
    /* A bundle is one appointment: exactly one treatment, any of its optional upgrades sold with it (`with`), and
       enhancements, each once; at least one thing beside the treatment. A bundle that does not hold together is refused. */
    var bundleParts = null;
    if (kind === 'bundle') {
      if (!was && !own(src, 'includes')) return p0;
      if (own(src, 'includes')) {
        var parts = [], bad = false;
        arr(src.includes).forEach(function (e) {
          var y = obj(e), t2 = p0.offerings.find(function (x) { return x.id === y.offering; });
          if (!t2 || (was && t2.id === was.id) || (t2.kind !== 'treatment' && t2.kind !== 'enhancement') || (y.qty !== undefined && y.qty !== 1) || parts.some(function (z) { return z.offering === t2.id; })) { bad = true; return; }
          var part = { offering: t2.id, qty: 1 }, w = arr(y.with).filter(function (u, i, all) { return all.indexOf(u) === i; });
          if (w.length) { if (t2.kind !== 'treatment' || !w.every(function (u) { return arr(t2.upgrades).some(function (x) { return x.use === u; }); })) { bad = true; return; } part.with = w; }
          parts.push(part);
        });
        var treatments = parts.filter(function (z) { return p0.offerings.find(function (x) { return x.id === z.offering; }).kind === 'treatment'; });
        if (bad || treatments.length !== 1 || parts.length - 1 + arr(treatments[0].with).length < 1 || parts.length > 8) return p0;
        bundleParts = parts;
      }
    }
    return withProgress(p0, function (p) {
      var o = was ? p.offerings.find(function (x) { return x.id === was.id; }) : null;
      if (!o) { o = { id: 'off:' + nextNumber(p, 'off:'), service: service, kind: kind, on: asOf, status: 'draft' }; p.offerings.push(o); }
      if (name) o.name = name; else delete o.name;
      if (own(src, 'approaches')) { var ap = arr(src.approaches).filter(function (a, i, all) { return declared.indexOf(a) >= 0 && all.indexOf(a) === i; }); if (ap.length) o.approaches = ap; else delete o.approaches; }
      if (own(src, 'visit')) { var t = arr(knowledge.treatments).find(function (x) { return x.id === src.visit && x.service === service; }); if (t) o.visit = t.id; else delete o.visit; }
      if (own(src, 'uses')) {
        // A use already on this offering stays even if it has since left her Vision: it is kept and flagged, never silently dropped.
        var kept = arr(o.uses);
        var uses = arr(src.uses).filter(function (u, i, all) { return usesKey(u) && (inPlanner[u] || kept.indexOf(u) >= 0) && all.indexOf(u) === i; }).slice(0, 24); if (uses.length) o.uses = uses; else delete o.uses;
      }
      /* Which of its uses she offers as a paid upgrade, each with its own price on this offering only. Given, it replaces the
         list; not given, an upgrade whose product is still used keeps its price and the rest are dropped with their product. */
      if (kind === 'treatment' || kind === 'enhancement') {
        var ups = cleanUpgrades(own(src, 'upgrades') ? src.upgrades : o.upgrades, o.uses);
        if (ups.length) o.upgrades = ups; else delete o.upgrades;
      }
      if (bundleParts) o.includes = bundleParts;
      if (own(src, 'includes') && kind === 'package') {
        var inc = []; arr(src.includes).forEach(function (e) { var y = obj(e), t2 = p.offerings.find(function (x) { return x.id === y.offering; }); if (t2 && t2.kind !== 'package' && t2.id !== o.id && Number.isInteger(y.qty) && y.qty >= 1 && y.qty <= 20 && !inc.some(function (z) { return z.offering === y.offering; })) inc.push({ offering: y.offering, qty: y.qty }); });
        if (inc.length) o.includes = inc.slice(0, 12); else delete o.includes;
      }
      if (own(src, 'minutes')) { var mins = offeringMinutes(kind, src.minutes); if (mins !== null) o.minutes = mins; else delete o.minutes; }
      if (own(src, 'amount')) { var amt = amount(src.amount); if (amt !== null) o.amount = amt; else delete o.amount; }
      if (own(src, 'status') && OFFERING_STATUS.indexOf(src.status) >= 0) o.status = src.status;
      // Written in the order a saved plan reads back, so the same write twice is the same plan, byte for byte.
      var ordered = {}; ['id', 'service', 'kind', 'on', 'name', 'approaches', 'visit', 'uses', 'upgrades', 'includes', 'minutes', 'amount', 'status'].forEach(function (key) { if (own(o, key)) ordered[key] = o[key]; });
      menuDetails(ordered,o);
      menuDetails(ordered,src);
      p.offerings[p.offerings.indexOf(o)] = ordered;
      touched(p, asOf);
    });
  }
  /* Removes one offering. A package or bundle that included it keeps the reference, shown as missing until she edits it.
*/
  function removeOffering(raw, id, asOf) {
    return withProgress(raw, function (p) { var i = p.offerings.findIndex(function (x) { return x.id === id; }); if (i < 0) return; p.offerings.splice(i, 1); touched(p, asOf); });
  }
  /* Quick add from the menu editor: one item of the same catalog the Vision browser shows, put to use in the offering she
     is editing. A product not yet in her Vision is saved to her collection first (state `interested` unless she says
     otherwise), a machine is added to her comparison for its need (weighing, never a purchase: her money does not move).
     `opts` is { optional, amount, name, state }. Without `optional` an item already on the offering keeps its role; a new
     one is included in the base price. */
  function useInOffering(raw, knowledge, offeringId, itemId, opts, asOf) {
    var src = obj(opts); if (!isDate(asOf)) return normalize(raw);
    var p0 = normalize(raw); if (newer(raw)) return p0;
    var o = p0.offerings.find(function (x) { return x.id === offeringId; }); if (!o || (o.kind !== 'treatment' && o.kind !== 'enhancement')) return p0;
    var p = p0, have = plannerIds(p0);
    if (productKey(itemId)) {
      if (!offerIndex(knowledge)[itemId]) return p0;
      if (!have[itemId]) { p = collect(p, knowledge, itemId, { state: COLLECT_STATES.indexOf(src.state) >= 0 ? src.state : 'interested', service: o.service }, asOf); if (!p.collect[itemId]) return p0; }
    } else if (customKey(itemId)) {
      if (!have[itemId]) return p0;
    } else if (/^MMV-\d{3}$/.test(itemId)) {
      if (!have[itemId]) { var need = deviceNeedFor(knowledge, o.service, itemId); if (!need) return p0; p = setCandidate(p, knowledge, need.id, itemId, {}, asOf); if (!obj(p.compare[need.id])[itemId]) return p0; }
    } else return p0;
    var uses = arr(o.uses).indexOf(itemId) >= 0 ? arr(o.uses).slice() : arr(o.uses).concat([itemId]);
    var ups = arr(o.upgrades).map(function (u) { return Object.assign({}, u); });
    if (own(src, 'optional')) {
      var prev = ups.find(function (u) { return u.use === itemId; }) || { use: itemId };
      ups = ups.filter(function (u) { return u.use !== itemId; });
      if (src.optional === true) { if (own(src, 'amount')) { if (amount(src.amount) !== null) prev.amount = src.amount; else delete prev.amount; } if (own(src, 'name')) prev.name = src.name; ups.push(prev); }
    }
    return setOffering(p, knowledge, { id: o.id, uses: uses, upgrades: ups }, asOf);
  }
  /* 1.8.43 (Build 154): there is no lock. G.completeMenu and G.unlockMenu stay so an older screen does not break, and
     change nothing: her menu counts as soon as it has a priced, timed treatment (vision.myMenu.counts). */
  function completeMenu(raw) { return normalize(raw); }
  function unlockMenu(raw) { return normalize(raw); }
  /* What her plan says about one offering, without building anything. */
  function offeringState(raw, id) { var p = newer(raw) ? null : clean(raw), o = p && p.offerings.find(function (x) { return x.id === id; }); return o ? JSON.parse(JSON.stringify(o)) : null; }

  /* ---------- My Menu: ideas suggested from her vision (docs/contracts/my-menu.md, 3 and 4) ----------
     The ideas live in the knowledge (`menuIdeas`), not here. An idea names what it needs as a category of product or a
     need a machine answers; it is suggested when her collection or her equipment planner meets every need. Nothing is
     saved by reading. Accepting creates one ordinary draft offering through setOffering; no idea id is saved, so whether
     an idea was already accepted is derived: an offering of the same service, kind and visit whose `uses` meet each of
     the idea's needs, by what the knowledge says each use is. Two ideas this rule could confuse are refused by
     validateKnowledge, so the derived match never names the wrong offering. */
  var IDEA_SYSTEM_STATES = ['preferred', 'owned', 'planned', 'committed'];
  function ideaOf(k, id) { return arr(k.menuIdeas).find(function (x) { return x && x.id === id; }) || null; }
  /* Does an item of her collection meet a spec right now? A product of that category in any state but later;
     a machine she preferred, owns, planned or committed to, for that need. Shortlisted is weighing, not having. */
  function itemMeets(it, s) {
    if (own(s, 'category')) return it.kind === 'product' && !it.custom && !it.unavailable && it.state !== 'later' && it.category === s.category;
    if (own(s, 'need')) return it.kind === 'system' && it.need === s.need && IDEA_SYSTEM_STATES.indexOf(it.state) >= 0;
    return false;
  }
  /* Does a saved use meet a spec, by what the knowledge says it is? Used for the derived match, so an offering made
     from an idea is still recognised after she removes the item from her collection. Her own entries (`my:`) have no
     category in the knowledge and never meet one. */
  function useMeets(k, id, s) {
    if (own(s, 'category')) { var hit = offerIndex(k)[id]; return !!hit && hit.offer.category === s.category; }
    if (own(s, 'need')) return /^MMV-\d{3}$/.test(id) && arr(k.brands).some(function (b) { return b.key === s.need && arr(b.ledger).indexOf(id) >= 0; });
    return false;
  }
  /* The offering she already made from this idea, or null. Same service, kind and visit (or none), and every need of
     the idea met by one of its uses. The earliest such offering wins when there are several. */
  function acceptedFor(k, p, idea) {
    var o = p.offerings.find(function (x) {
      if (x.service !== idea.service || x.kind !== idea.kind || (x.visit || '') !== (idea.visit || '')) return false;
      return arr(idea.needs).every(function (s) { return arr(x.uses).some(function (id) { return useMeets(k, id, s); }); });
    });
    return o ? o.id : null;
  }
  /* What an idea resolves to against her collection: each need's items (all of them, in collection order), then the
     `also` items she has. `missing` lists the needs nothing meets. */
  function resolveIdea(k, items, idea) {
    var uses = [], missing = [], seen = Object.create(null);
    var take = function (it, why) { if (seen[it.id]) return; seen[it.id] = true; uses.push({ id: it.id, name: it.name, kind: it.kind, why: why }); };
    arr(idea.needs).forEach(function (s) { var hits = items.filter(function (it) { return itemMeets(it, s); }); if (!hits.length) missing.push(Object.assign({}, s)); hits.forEach(function (it) { take(it, 'needs'); }); });
    arr(idea.also).forEach(function (s) { items.filter(function (it) { return itemMeets(it, s); }).forEach(function (it) { take(it, 'also'); }); });
    return { uses: uses, missing: missing };
  }
  /* Read: the ideas her vision supports, in the knowledge's order. `opts` is { service?, all? }. Without `all`, an idea
     whose needs she does not have is left out; with it, every idea of the service is returned, each with `missing`. */
  function suggestions(input, opts) {
    input = obj(input); opts = obj(opts);
    var g = built(input), k = input.knowledge, p = clean(input.progress), out = [];
    arr(k.menuIdeas).forEach(function (idea) {
      if (!idea || typeof idea.id !== 'string' || (opts.service && idea.service !== opts.service)) return;
      var items = arr((g.vision.collection.byService[idea.service] || {}).items), r = resolveIdea(k, items, idea);
      if (r.missing.length && !opts.all) return;
      var entry = { id: idea.id, name: idea.name, kind: idea.kind, service: idea.service, visit: idea.visit || '', approaches: arr(idea.approaches).slice(), uses: r.uses, reason: idea.reason, accepted: acceptedFor(k, p, idea) };
      if (opts.all) entry.missing = r.missing;
      out.push(entry);
    });
    return out;
  }
  /* Write: one draft offering from an idea, through setOffering. `custom` is null, or { name, uses, amount, minutes } for
     her changes in the same write. An idea she already accepted creates nothing (the plan comes back unchanged), as does
     an idea whose needs her vision does not meet. Her customised `uses` keep every item the idea needs: the needs are what
     make it that idea, and what the derived match recognises. Nothing here reaches her money (Rule M). */
  function acceptSuggestion(raw, knowledge, ideaId, custom, asOf) {
    var idea = ideaOf(knowledge, ideaId); if (!idea || !isDate(asOf)) return normalize(raw);
    var p0 = normalize(raw); if (newer(raw)) return p0;
    if (acceptedFor(knowledge, p0, idea)) return p0;
    var items = arr((collectionOf(knowledge, p0, { needs: [] }, asOf).byService[idea.service] || {}).items), r = resolveIdea(knowledge, items, idea);
    if (r.missing.length) return p0;
    var src = obj(custom), needed = r.uses.filter(function (u) { return u.why === 'needs'; }).map(function (u) { return u.id; });
    var extra = own(src, 'uses') ? arr(src.uses).filter(function (u) { return usesKey(u); }) : r.uses.filter(function (u) { return u.why === 'also'; }).map(function (u) { return u.id; });
    var uses = needed.concat(extra).filter(function (u, i, all) { return all.indexOf(u) === i; });
    var patch = { name: words(src.name, 60) || idea.name, service: idea.service, kind: idea.kind, uses: uses };
    if (arr(idea.approaches).length) patch.approaches = arr(idea.approaches).slice();
    if (idea.visit) patch.visit = idea.visit;
    if (own(src, 'amount')) patch.amount = src.amount;
    if (own(src, 'minutes')) patch.minutes = src.minutes;
    if (own(src, 'upgrades')) patch.upgrades = src.upgrades;
    return setOffering(p0, knowledge, patch, asOf);
  }
  /* Read: the offerings whose `uses` name one item of her vision, a product or a machine, so a screen can say what a
     removal would touch before she removes it. */
  function dependents(input, id) {
    var g = built(obj(input));
    return arr(g.vision.offerings).filter(function (o) { return o.uses.some(function (u) { return u.id === id; }); }).map(function (o) { return { id: o.id, label: o.label, kind: o.kind }; });
  }
  function assessmentPreview(input) {
    var k = input.knowledge, answers = obj(input.answers), g = built(input);
    var selected = arr(answers.services).map(function (id) {
      return g.vision.services.find(function (s) { return s.id === id && s.inVision; });
    }).filter(Boolean);
    if (!selected.length) return null;
    var stateNames = { AL:'Alabama', AK:'Alaska', AZ:'Arizona', AR:'Arkansas', CA:'California', CO:'Colorado', CT:'Connecticut', DE:'Delaware', DC:'District of Columbia', FL:'Florida', GA:'Georgia', HI:'Hawaii', ID:'Idaho', IL:'Illinois', IN:'Indiana', IA:'Iowa', KS:'Kansas', KY:'Kentucky', LA:'Louisiana', ME:'Maine', MD:'Maryland', MA:'Massachusetts', MI:'Michigan', MN:'Minnesota', MS:'Mississippi', MO:'Missouri', MT:'Montana', NE:'Nebraska', NV:'Nevada', NH:'New Hampshire', NJ:'New Jersey', NM:'New Mexico', NY:'New York', NC:'North Carolina', ND:'North Dakota', OH:'Ohio', OK:'Oklahoma', OR:'Oregon', PA:'Pennsylvania', RI:'Rhode Island', SC:'South Carolina', SD:'South Dakota', TN:'Tennessee', TX:'Texas', UT:'Utah', VT:'Vermont', VA:'Virginia', WA:'Washington', WV:'West Virginia', WI:'Wisconsin', WY:'Wyoming' };
    var service = selected[0], candidates = arr(k.menuPrices).filter(function (r) {
      return r.service === service.id && answers.region && stateNames[r.state] === answers.region &&
        Number.isFinite(r.amount) && r.amount > 0 && /^https:\/\//.test(r.source) && isDate(r.checkedOn) &&
        (!r.treatment || service.treatments.some(function (t) { return t.id === r.treatment; }));
    });
    var example = candidates[0] || null;
    var treatment = example ? service.treatments.find(function (t) { return t.id === example.treatment; }) : service.treatments[0];
    var record = treatment && arr(k.treatments).find(function (t) { return t.id === treatment.id; });
    var base = serviceOf(k, service.id);
    var needId = (record && record.need) || serviceGroupNeed(base);
    var need = g.shop.needs.find(function (n) { return n.id === needId; });
    return { service:service.id, name:service.name, intent:service.intent, title:treatment ? treatment.name : service.name,
      image:(treatment && treatment.image) || service.image, example:example, need:need ? {id:need.id,title:need.title,estimate:need.buy && need.buy.estimate} : null };
  }
  /* Forecast container demand from individual included products. A series contributes one use per visit.
     Optional upgrades only consume stock for the explicit extra uses the owner enters. */
  function refillForecast(vision, sales, yields, optionalUses) {
    if (!vision.myMenu.locked) return [];
    var rows = new Map(), byId = new Map(vision.offerings.map(function(o){return [o.id,o];}));
    function count(value) { return Number.isInteger(value) && value >= 0 && value <= 99999 ? value : 0; }
    function add(o, n, withIds) {
      if (!o || !vision.services.some(function(s){return s.id===o.service && s.inVision && s.intent!=='later';})) return;
      if (o.includes.length) { o.includes.forEach(function(p){ var part=byId.get(p.offering); if(!part || part.kind==='package' || (part.kind==='bundle' && o.kind!=='package'))return; add(part, n*p.qty, arr(p.with).map(function(w){return w.id;})); }); return; }
      o.uses.forEach(function(u){
        if (u.kind==='system' || u.missing) return;
        var row=rows.get(u.id) || {id:u.id,name:u.name,uses:0,optional:false};
        if (u.role==='optional') row.optional=true;
        if (u.role!=='optional' || arr(withIds).indexOf(u.id)>=0) row.uses+=n*(o.seriesVisits||1);
        rows.set(u.id,row);
      });
    }
    vision.offerings.forEach(function(o){add(o,count(obj(sales)[o.id]),[]);});
    return Array.from(rows.values()).map(function(row){
      if(row.optional)row.uses+=count(obj(optionalUses)[row.id]);
      var yieldPerUnit=count(obj(yields)[row.id]);
      row.units=yieldPerUnit ? Math.ceil(row.uses/yieldPerUnit) : null;
      return row;
    });
  }
  function scenario(input, options) {
    var vision = built(obj(input)).vision, offers = vision.offerings, visits = obj(obj(options).visits);
    if(vision.myMenu.locked) offers=offers.filter(function(o){ return !vision.services.some(function(s){return s.id===o.service && s.intent==='later';}); });
    var totalCents = 0, lines = [], unpriced = [];
    offers.forEach(function (offer) {
      if (offer.amount == null) { unpriced.push(offer.id); return; }
      var count = visits[offer.id];
      if (!Number.isInteger(count) || count < 0 || count > 99999) count = 0;
      var sale = offer.seriesAmount == null ? offer.amount : offer.seriesAmount;
      var cents = Math.round(sale * 100) * count;
      totalCents += cents;
      lines.push({ offering: offer.id, label: offer.label, amount: sale, visits: count, revenue: cents / 100 });
    });
    return { monthly: totalCents / 100, lines: lines, unpriced: unpriced };
  }
  /* Read: her menu as a client would see it, in the four groups (Core services, Enhancements, Bundles, Packages). Each line
     is her label, length and price ("Haven Hydration Facial · 60 min · $95"); a treatment's optional upgrades follow it with
     their own price ("Optional enzyme upgrade +$20") and never change its base price. Nothing is saved. `opts` is { service }. */
  /* A menu upgrade is specific to a service. Existing explicit upgrades stay editable.
     For facials, the founder can offer a finishing mask, serum, exfoliant or LED as an extra. */
  function addOnOptions(input, query) {
    var service = query.service, vision = built(input).vision;
    var existing = vision.offerings.filter(function (o) { return o.service === service; });
    var named = new Set();
    existing.forEach(function (o) {
      o.uses.forEach(function (use) { if (o.kind === 'enhancement' || use.role === 'optional') named.add(use.id); });
    });
    function eligible(item) {
      if (item.unavailable || item.outOfView) return false;
      if (named.has(item.id)) return true;
      if (service !== 'skin') return false;
      return item.kind === 'system' ? item.need === 'led' :
        ['mask','serum','exfoliant','enzyme'].some(function (type) {
          return type === item.category || arr(item.tags).indexOf(type) >= 0;
        });
    }
    var catalog = query.discover ? discover(input, {service: service}).items.filter(function (item) {
      return !Object.keys(vision.collection.byService).some(function (sid) {
        return sid !== service && vision.collection.byService[sid].items.some(function (saved) { return saved.id === item.id; });
      });
    }) : [];
    return (query.discover ? catalog :
      arr(obj(vision.collection.byService[service]).items)).filter(eligible);
  }
  function menuPreview(input, opts) {
    opts = obj(opts); var g = built(obj(input)), offers = g.vision.offerings.filter(function (o) { return !opts.service || o.service === opts.service; });
    var dollars = function (a) { return '$' + (Math.round(a) === a ? String(a) : a.toFixed(2)); };
    var GROUPS = [['treatment', 'Core services'], ['enhancement', 'Enhancements'], ['bundle', 'Bundles'], ['package', 'Packages']];
    return { completed: g.vision.myMenu.completed, groups: GROUPS.map(function (gr) {
      return { kind: gr[0], title: gr[1], items: offers.filter(function (o) { return o.kind === gr[0]; }).map(function (o) {
        var upgrades = o.uses.filter(function (u) { return u.role === 'optional'; }).map(function (u) { var label = u.upgrade.name || u.name; return { use: u.id, label: label, amount: u.upgrade.amount, text: 'Optional ' + label + (u.upgrade.amount !== null ? ' +' + dollars(u.upgrade.amount) : ''), missing: u.missing }; });
        arr(o.customExtras).forEach(function(x){ upgrades.push({use:null,label:x.name,amount:x.amount==null?null:x.amount,minutes:x.minutes,text:'Optional '+x.name+(x.amount==null?'':' +'+dollars(x.amount)),missing:false}); });
        var sale=o.seriesAmount==null?o.amount:o.seriesAmount;
        var parts = o.includes.map(function (i) { return { offering: i.offering, label: i.label, qty: i.qty, with: i.with.map(function (w) { return w.name; }), missing: i.missing, text: i.label + (o.kind === 'package' ? ' × ' + i.qty : '') + (i.with.length ? ' with ' + i.with.map(function (w) { return w.name; }).join(', ') : '') }; });
        return { id: o.id, kind: o.kind, title: o.label, minutes: o.minutes, amount: sale, text: [o.label].concat(o.seriesVisits?[o.seriesVisits+' visits']:[],o.minutes !== null ? [o.minutes + (o.seriesVisits?' min/visit':' min')] : [], sale !== null ? [dollars(sale)] : []).join(' · '), upgrades: upgrades, parts: parts, priced: o.amount !== null, missing: o.missing };
      }) };
    }).filter(function (gr) { return gr.items.length; }) };
  }
  /* What her plan says about one product, without building anything: null when it is not in her collection. */
  function collectState(raw, id) { var p = newer(raw) ? null : clean(raw), e = p && p.collect[id]; return e ? { id: id, state: e.state, on: e.on } : null; }
  /* Saving her starting vision lights the first candle. It records a plan, not readiness. Since 1.8.43 (Build 154) it is
     saved once and stays open: she changes it any time, and G.unlockServiceVision changes nothing. */
  function completeServiceVision(input, path) {
    var p = normalize(input.progress);
    if (newer(input.progress) || !isDate(input.asOf) || p.vision.savedOn || !build(input).vision.buildProgress.ready) return p;
    return saveVision(p, input.knowledge, input.asOf, path);
  }
  function unlockServiceVision(raw) { return normalize(raw); }
  function saveVision(raw, knowledge, asOf, path) {
    if (!isDate(asOf)) return normalize(raw);
    return withProgress(raw, function (p) {
      // Saving it again the same day, with nothing changed, is not a revision.
      if (!p.vision.savedOn) { p.vision.savedOn = asOf; note(p, asOf, 'menu', 'vision', 'draft', 'saved'); } else if (asOf > p.vision.savedOn) p.vision.revisedOn = asOf;
      if (path === 'know' || path === 'discover') p.vision.path = path;
    });
  }
  /* Discovery (V3 contract 4d): the canonical library's items for one service, as a visitor browses them. Approaches
     filter what is shown and change nothing; a product's collected and shortlisted states come from her plan.
     q: { service, approaches[], shelf, brand, category, query }. Items carry a retail number only as a reference price. */
  function discover(input, q) {
    input = obj(input); q = obj(q); var k = input.knowledge, asOf = input.asOf, g = built(input), progress = clean(input.progress);
    var sv = arr(k.services).find(function (x) { return x.id === q.service; }); if (!sv) return { items: [], shelves: [], coverage: {} };
    var asked = q.approaches === undefined ? arr(obj(progress.menu[sv.id]).approaches) : arr(q.approaches);
    var wanted = asked.filter(function (a) { return arr(sv.approaches).some(function (x) { return x.id === a; }); });
    var shelvesOpen = []; arr(sv.approaches).forEach(function (a) { if (!wanted.length || wanted.indexOf(a.id) >= 0) arr(a.shelves).forEach(function (s) { if (shelvesOpen.indexOf(s) < 0) shelvesOpen.push(s); }); });
    var words = String(q.query || '').toLowerCase().trim();
    var collected = Object.keys(progress.collect); Object.keys(progress.prefer).forEach(function (key) { collected = collected.concat(arr(progress.prefer[key].offers)); });
    var chosenSystems = []; Object.keys(progress.prefer).forEach(function (key) { chosenSystems = chosenSystems.concat(arr(progress.prefer[key].systems)); });
    var shortlisted = []; Object.keys(progress.compare).forEach(function (need) { shortlisted = shortlisted.concat(Object.keys(progress.compare[need])); });
    var usedBy = function (id) { return progress.offerings.filter(function (o) { return arr(o.uses).indexOf(id) >= 0; }).map(function (o) { return o.id; }); };
    var items = [];
    brandsFor(k, sv.id).forEach(function (b) {
      var shelf = shelfOf(b);
      if (shelvesOpen.indexOf(shelf) < 0 || (q.shelf && q.shelf !== shelf) || (q.brand && q.brand !== b.id)) return;
      if (wanted.length && !wanted.some(function (a) { return serves(b, a); })) return;
      var brandStale = staleOn(b.checkedOn, asOf);
      arr(b.offers).forEach(function (o) {
        if (q.category && tagsOf(o).indexOf(q.category) < 0) return;
        if (wanted.length && !wanted.some(function (a) { return serves(o, a); })) return;
        if (words && (o.name + ' ' + b.name + ' ' + (o.for || '')).toLowerCase().indexOf(words) < 0) return;
        items.push({ id: o.id, kind: 'product', shelf: shelf, name: o.name, brand: b.id, brandName: b.name, category: o.category || '', tags: tagsOf(o), purpose: o.for || '', summary: o.summary || '', usageRole: o.usageRole || 'backbar', productKind: o.kind, quantity: o.quantity ? { amount: o.quantity.amount, unit: o.quantity.unit } : null,
          price: productPrice(o),
          priceStale: staleOn(o.checkedOn || b.checkedOn, asOf), source: o.source || b.source, checkedOn: o.checkedOn || b.checkedOn, approaches: arr(o.approaches).slice(), focus: arr(o.focus).slice(), image: imageFor(k, o.id),
          collected: collected.indexOf(o.id) >= 0, account: b.account, usedBy: usedBy(o.id) });
        var gw = goesWith(o), last = items[items.length - 1]; last.requires = gw.requires; last.requiredBy = gw.requiredBy; last.soldWith = gw.soldWith;
      });
      systemsFor(k, sv.id, b).forEach(function (r) {
        if (q.category && q.category !== 'system') return;
        if (words && (r.vendor + ' ' + r.product).toLowerCase().indexOf(words) < 0) return;
        var pr = priceAt(r, asOf), need = arr(k.needs).find(function (n) { return n.group === 'devices' && arr(n.services).indexOf(sv.id) >= 0 && arr(n.cats).indexOf(r.category) >= 0; });
        items.push({ id: r.id, kind: 'system', shelf: 'technology', name: r.vendor + ' ' + r.product, brand: b.id, brandName: b.name, category: 'system', purpose: r.capability || '', need: need ? need.id : '',
          price: pr, priceStale: !!pr.stale, source: r.source, checkedOn: r.checkedOn, verifyFirst: r.verifyFirst || '', approaches: ['device-assisted'], image: imageFor(k, r.id),
          supplies: arr(obj(k.systemSupplies)[r.id]).map(function (x) { return x.name; }), shortlisted: shortlisted.indexOf(r.id) >= 0, preferred: chosenSystems.indexOf(r.id) >= 0, fit: need ? fit(input, need.id, r.id) : null, usedBy: usedBy(r.id) });
      });
    });
    var coverage = {}; shelvesOpen.forEach(function (sname) { coverage[sname] = items.filter(function (i) { return i.shelf === sname; }).length; });
    var researched = items.length > 0;
    /* Her own products (format 6) sit with the brand and type she gave them, first and marked as hers. They are not
       research: they are never counted in what the library covers. */
    if (shelvesOpen.indexOf('skincare') >= 0 && (!q.shelf || q.shelf === 'skincare')) {
      var mine = arr(obj(g.vision.collection.byService[sv.id]).items).filter(function (it) {
        return it.custom && (!q.brand || it.brand === q.brand) && (!q.category || arr(it.tags).indexOf(q.category) >= 0) && (!words || (it.name + ' ' + it.brandName + ' ' + it.purpose).toLowerCase().indexOf(words) >= 0);
      }).map(function (it) {
        return { id: it.id, kind: 'product', shelf: 'skincare', name: it.name, brand: it.brand, brandName: it.brandName, category: it.category, tags: it.tags.slice(), purpose: it.purpose, productKind: 'item', quantity: null,
          price: it.price, priceStale: false, source: '', checkedOn: '', approaches: [], focus: [], image: null, collected: true, custom: true, state: it.state, account: '', usedBy: usedBy(it.id), requires: [], requiredBy: [], soldWith: [] };
      });
      items = mine.concat(items);
    }
    return { service: sv.id, approaches: wanted, shelves: shelvesOpen, items: items, coverage: coverage, researched: researched };
  }

  /* One question, one build of her plan. While a public question is being answered (a fit, every fit for a need,
     relief, attention, a transition, a preview), the guide built from one input object is kept and reused; it is
     dropped when the answer is returned, so nothing can go stale between questions. The engine never changes an
     input or a built guide, so reuse gives exactly the answer a fresh build would. */
  var session = null;
  function built(input) {
    if (session && session.has(input)) return session.get(input);
    var g = build(input);
    if (session) session.set(input, g);
    return g;
  }
  function oneQuestion(fn) {
    return function () {
      var mine = !session, args = arguments;
      if (mine) session = new Map();
      try { return fn.apply(null, args); } finally { if (mine) session = null; }
    };
  }

  /* What one change would do to her money, before she commits to it. Nothing is saved. `change` receives a copy
     of her progress and returns the progress as it would be: the same engine calls a screen makes on save.
     The answer keeps the six kinds apart, and names what the change would leave unresolved. */
  function preview(input, change) {
    input = obj(input);
    var before = built(input), next = typeof change === 'function' ? normalize(change(normalize(input.progress))) : normalize(input.progress);
    var after = build(Object.assign({}, input, { progress: next }));
    var sum = function (g) {
      var m = g.money;
      return { actualPaid:m.actualPaid, ordersAtList:m.ordersAtList, verifiedListed:m.verifiedListed, listedToCheck:m.listedToCheck, spent: m.spent, quoted: m.quoted, listed: m.planned, estimated: m.estimated, committed: m.committed, unknown: m.unknown.map(function (u) { return { id: u.id, title: u.title, reason: u.reason }; }),
        monthly: m.monthlyPlan, known: m.known, left: m.left, leftAfterEstimates: m.leftAfterEstimates, estimatedOutside: m.estimatedOutside,
        notResearched: m.notResearched.map(function (name) { return { id: name, title: name }; }), requirements: g.comply.map(function (c) { return { id: c.id, title: c.title }; }), complete: m.complete };
    };
    var a = sum(before), z = sum(after);
    var diff = function (f) { return a[f] === null || z[f] === null ? null : Math.round((z[f] - a[f]) * 100) / 100; };
    var only = function (x, y, f) { return x[f].filter(function (i) { return !y[f].some(function (j) { return j.id === i.id; }); }); };
    return { before: a, after: z,
      change: { spent: diff('spent'), quoted: diff('quoted'), listed: diff('listed'), estimated: diff('estimated'), committed: diff('committed'), monthly: diff('monthly'), known: diff('known'), left: diff('left'), leftAfterEstimates: diff('leftAfterEstimates'), estimatedOutside: diff('estimatedOutside') },
      unresolved: { unknown: only(z, a, 'unknown'), notResearched: only(z, a, 'notResearched'), requirements: only(z, a, 'requirements') },
      resolved: { unknown: only(a, z, 'unknown'), notResearched: only(a, z, 'notResearched'), requirements: only(a, z, 'requirements') },
      progress: next };
  }
  /* The ready case: "what if I opened this treatment or service I am only considering, with this allowance?"
     The allowance is used only where a planning line exists for it; our research is never overridden. */
  function previewOpening(input, key, allowance) {
    input = obj(input);
    var k = input.knowledge, asOf = input.asOf, isTreatment = arr(obj(k).treatments).some(function (t) { return t.id === key; }), pid = planId(k, key);
    var out = preview(input, function (p) {
      p = isTreatment ? setTreatmentIntent(p, k, key, 'open', asOf) : setIntent(p, k, key, 'open', asOf);
      return pid && amount(allowance) !== null ? setBuy(p, k, pid, { estimate: allowance }, asOf) : p;
    });
    out.planId = pid;
    return out;
  }
  function requestSetup(raw, knowledge, decisionId) {
    if (!arr(knowledge.decisions).some(function (d) { return d.id === decisionId; })) return normalize(raw);
    return withProgress(raw, function (p) { p.setup[decisionId] = true; });
  }

  /* Her dates as a calendar file she can add to Google, Apple or Outlook. A snapshot:
     it does not update itself, so the app offers it again whenever dates move. */
  function ics(guide) {
    function esc(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/[\r\n]+/g, ' ').slice(0, 120); }
    function day(d) { return d.replace(/-/g, ''); }
    var stamp = day(guide.asOf) + 'T000000Z', out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Medspa Milestone//Opening plan//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:My opening plan'];
    arr(guide.events).filter(function (e) { return e.date >= guide.asOf; }).forEach(function (e, i) {
      var uid = (e.ref || e.areaId || e.kind) + '-' + e.kind + '-' + day(e.date) + '@medspamilestone.com';
      out.push('BEGIN:VEVENT', 'UID:' + esc(uid.replace(/[^A-Za-z0-9@.:-]/g, '')), 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + day(e.date), 'DTEND;VALUE=DATE:' + day(addDays(e.date, 1)), 'SUMMARY:' + esc((e.decision ? 'Decide: ' : '') + e.title), 'TRANSP:TRANSPARENT');
      // Renewals warn a month ahead; everything else reminds her that morning.
      out.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(e.title), 'TRIGGER:' + (e.kind === 'date' ? '-P30D' : 'PT9H'), 'END:VALARM', 'END:VEVENT');
    });
    out.push('END:VCALENDAR');
    return out.join('\r\n') + '\r\n';
  }

  /* The cost simulator: her own numbers in, monthly overhead and break-even out. Nothing is assumed. */
  function simulate(raw) {
    var r = obj(raw), inputs = {};
    ['rent', 'software', 'insurance', 'other', 'price', 'variable'].forEach(function (key) { var n = Number(r[key]); inputs[key] = Number.isFinite(n) && String(r[key]).trim() !== '' ? Math.min(1000000, Math.max(0, Math.round(n * 100) / 100)) : null; });
    var fixed = ['rent', 'software', 'insurance', 'other'], entered = fixed.filter(function (key) { return inputs[key] !== null; });
    var monthly = entered.reduce(function (n, key) { return n + inputs[key]; }, 0);
    var margin = inputs.price !== null && inputs.variable !== null ? inputs.price - inputs.variable : inputs.price;
    var treatments = entered.length && monthly > 0 && margin !== null && margin > 0 ? Math.ceil(monthly / margin) : null;
    return { inputs: inputs, complete: entered.length === fixed.length, monthly: Math.round(monthly * 100) / 100, annual: Math.round(monthly * 12 * 100) / 100, margin: margin, treatments: treatments, losing: margin !== null && inputs.price !== null && margin <= 0 };
  }

  /* A plain wordmark she can use on day one. Text only; no font files are embedded. */
  function logoSvg(name, palette) {
    var clean = String(name || '').replace(/[<>&"']/g, '').trim().slice(0, 40) || 'Your Practice';
    var colours = arr(palette).length === 4 ? palette : ['#FAF3EA', '#E9D3BC', '#C59A6D', '#4E3B2F'];
    var size = clean.length > 22 ? 40 : clean.length > 14 ? 52 : 64;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="320" viewBox="0 0 800 320" role="img" aria-label="' + clean + '">' +
      '<rect width="800" height="320" fill="' + colours[0] + '"/>' +
      '<text x="400" y="165" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-size="' + size + '" fill="' + colours[3] + '">' + clean + '</text>' +
      '<text x="400" y="215" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="18" letter-spacing="7" fill="' + colours[2] + '">AESTHETICS</text></svg>';
  }

  /* ---------- Quiet guidance (the founder's direction of November 30, 2026) ----------
     The engine says what is so. The screens decide how and when to say it. Nothing here blocks a choice,
     changes her plan or recommends a product. */

  /* One product on a card, against what she can invest.
     fits: with this product her known costs stay within what she can invest.
     stretches: they go past it, by `over`.
     confirm: we cannot say, and `reason` says why: no-budget (she has not said what she can invest),
     quote (priced only by quote), lease (payments continue; `committed` is what follows the first one),
     partial (only part of the cost is known), stale (the price needs checking again).
     `knownOnly` is true while other costs in her plan are still unknown: "fits" then means "fits what is known". */
  function fit(input, needId, productId) {
    input = input || {};
    var k = input.knowledge, asOf = input.asOf, g = built(input);
    var n = g.shop.needs.find(function (x) { return x.id === needId; }), prod = n ? arr(n.products).find(function (x) { return x.id === productId; }) : null;
    if (!n || !prod) return null;
    var pr = prod.price, m = g.money, round = function (v) { return Math.round(v * 100) / 100; };
    var out = { need: needId, product: productId, state: 'confirm', reason: '', amount: typeof pr.upfront === 'number' ? pr.upfront : null, monthly: typeof pr.monthly === 'number' ? pr.monthly : 0,
      committed: pr.kind === 'lease' && typeof pr.payments === 'number' ? pr.payments : 0, left: m.left, leftAfter: null, over: 0, knownOnly: !m.complete, chosen: !!prod.chosen };
    if (n.state === 'waits' || n.state === 'deferred' || n.state === 'dropped') { out.reason = 'outside'; return out; }
    if (!prod.chosen && (n.committed || n.state === 'owned' || n.buy && n.buy.quote !== null && n.buy.quote !== undefined)) { out.reason = 'recorded-item'; return out; }
    if (n.quoteExpired && prod.chosen) { out.reason = 'expired-quote'; return out; }
    /* Her own quote for the model she chose is a known price, already in her money: judge it like one. */
    var quoted = prod.chosen && n.buy && typeof n.buy.quote === 'number' ? n.buy.quote : null;
    if (quoted !== null) {
      out.amount = quoted; out.quoted = true;
      if (m.capital === null) { out.reason = 'no-budget'; return out; }
      out.leftAfter = m.left;
      if (m.left < 0) { out.state = 'stretches'; out.reason = 'over'; out.over = round(-m.left); } else { out.state = 'fits'; out.reason = 'within'; }
      return out;
    }
    if (pr.kind === 'quote') { out.reason = 'quote'; return out; }
    if (m.capital === null) { out.reason = 'no-budget'; return out; }
    var look = prod.chosen ? null : preview(input, function (p) { return setBuy(p, k, needId, { product: productId }, asOf); });
    out.leftAfter = look ? look.after.left : m.left;
    if (pr.kind === 'lease') { out.reason = 'lease'; return out; }
    if (prod.record && prod.record.partial === true) { out.reason = 'partial'; return out; }
    if (pr.stale) { out.reason = 'stale'; return out; }
    if (!prod.record || prod.record.onPage !== true) { out.reason = 'unconfirmed'; return out; }
    if (out.leftAfter < 0) { out.state = 'stretches'; out.reason = 'over'; out.over = round(-out.leftAfter); }
    else { out.state = 'fits'; out.reason = 'within'; }
    return out;
  }
  /* Every product offered for one need, each with its indicator, in the order her list shows them. */
  function fitAll(input, needId) {
    var g = built(input || {}), n = g.shop.needs.find(function (x) { return x.id === needId; });
    return n ? arr(n.products).map(function (q) { return fit(input, needId, q.id); }) : [];
  }

  /* When her plan goes past what she can invest: what each move that is hers to make would do.
     Facts for the Money workspace. The engine makes none of these moves and recommends none.
     Lower-priced products are not listed here: suitability is not on record yet, and price alone is no reason. */
  function relief(input) {
    input = input || {};
    var k = input.knowledge, asOf = input.asOf, g = built(input), m = g.money, round = function (v) { return Math.round(v * 100) / 100; };
    var out = { capital: m.capital, known: m.known, estimated: m.estimated, committed: m.committed, over: m.left !== null && m.left < 0 ? round(-m.left) : 0,
      overWithEstimates: m.leftAfterEstimates !== null && m.leftAfterEstimates < 0 ? round(-m.leftAfterEstimates) : 0,
      toCoverKnown: round(m.known), toCoverWithEstimates: round(m.known + m.estimated), knownOnly: !m.complete, later: [] };
    arr(g.menu.now).forEach(function (s) {
      var look = preview(input, function (p) { return setIntent(p, k, s.id, 'later', asOf); });
      if (!look) return;
      var frees = round(-(look.change.known + look.change.estimated)), monthly = round(-look.change.monthly);
      // What she already paid, ordered or was quoted for it still stands, so it is not in "frees".
      if (frees > 0 || monthly > 0) out.later.push({ service: s.id, name: s.name, frees: frees, monthly: monthly, leftAfter: look.after.left, leftAfterEstimates: look.after.leftAfterEstimates, resolves: look.resolved, opens: look.unresolved });
    });
    out.later.sort(function (a, b) { return b.frees - a.frees; });
    return out;
  }

  /* What deserves her attention now, most important first (register E-34; contract accepted by ChatGPT on
     December 1, 2026: docs/contracts/guidance.md). Facts only: Ember's words are ChatGPT's, keyed by `reason`.
     It is a function, not a property of the guide, because a model's budget gap is a preview of her plan.
     - `id` stays the same while the situation lasts; a new occurrence (a quote that expires again) gets a new id.
     - `mustShow`: an unresolved licensing or money risk. Ember chooses the moment and the words, never whether.
     - An unknown price, a budget shortfall and a licensing question are different reasons, never merged.
     Nothing here changes her plan, and nothing suggests a product. */
  var SEVERITY = { critical: 0, caution: 1, informational: 2 };
  function attention(input) {
    input = input || {};
    var k = input.knowledge, g = built(input), m = g.money, progress = clean(input.progress), out = [];
    var since = progress.vision.revisedOn || progress.vision.savedOn || '';
    var round = function (v) { return Math.round(v * 100) / 100; };
    // `area` is the candle a situation belongs to: her vision, or '' for her money, which belongs to every candle.
    var add = function (x) { out.push(Object.assign({ kind: 'nudge', severity: 'informational', mustShow: false, area: x.context && x.context.screen === 'money' ? '' : 'vision', context: null, resolve: null, facts: {}, since: since }, x)); };
    var treatmentsOf = function (needId) { return arr(k.treatments).filter(function (t) { return t.need === needId; }).map(function (t) { return t.id; }); };
    var recordOf = function (n, id) { var q = arr(n.products).find(function (x) { return x.id === id; }); return q ? q.record : null; };

    /* Her preferred models, from what she marked for a need or for one of its treatments. A preference is
       never a purchase: these items say what is still open about a model she likes, nothing more. */
    g.shop.needs.forEach(function (n) {
      var keys = [n.id].concat(treatmentsOf(n.id)), seen = [];
      keys.forEach(function (key) { arr(obj(progress.prefer[key]).systems).forEach(function (id) { if (seen.indexOf(id) < 0 && arr(n.products).some(function (q) { return q.id === id; })) seen.push(id); }); });
      seen.forEach(function (id) {
        var f = fit(input, n.id, id), r = recordOf(n, id); if (!f || !r) return;
        var model = { need: n.id, title: n.title, product: id, vendor: r.vendor, name: r.product, estimate: n.cost && n.cost.kind === 'estimate' ? n.cost.value : null };
        var ctx = { screen: 'personalize', need: n.id, product: id };
        if (f.reason === 'quote') add({ id: 'quote-needed:' + n.id + ':' + id, reason: 'quote-needed', subject: id, context: ctx, resolve: { action: 'quote', need: n.id, product: id }, facts: model });
        else if (f.reason === 'expired-quote') add({ id: 'quote-expired:' + n.id + ':' + (n.buy && n.buy.validUntil || ''), reason: 'quote-expired', severity: 'caution', subject: id, context: ctx, resolve: { action: 'quote', need: n.id, product: id }, facts: model, since: n.buy && isDate(n.buy.validUntil) ? addDays(n.buy.validUntil, 1) : since });
        else if (f.reason === 'over') add({ id: 'model-stretches:' + n.id + ':' + id, reason: 'model-stretches', severity: 'caution', subject: id, context: ctx, resolve: { action: 'impact', need: n.id, product: id }, facts: Object.assign(model, { amount: f.amount, left: f.left, over: f.over, knownOnly: f.knownOnly }) });
        else if (f.reason === 'stale') add({ id: 'price-to-recheck:' + n.id + ':' + id, reason: 'price-to-recheck', subject: id, context: ctx, resolve: { action: 'source', need: n.id, product: id }, facts: model });
      });
    });

    /* Money. A shortfall is a risk she must see; no budget yet is an invitation. */
    var opening = g.shop.needs.some(function (n) { return n.tier !== 'later' && ['waits', 'deferred', 'dropped', 'owned'].indexOf(n.state) < 0; });
    if (m.capital === null) { if (opening) add({ id: 'no-budget', reason: 'no-budget', subject: 'money', context: { screen: 'money' }, resolve: { action: 'capital' } }); }
    else if ((m.left !== null && m.left < 0) || (m.leftAfterEstimates !== null && m.leftAfterEstimates < 0)) {
      var withEstimates = m.leftAfterEstimates !== null && m.leftAfterEstimates < 0;
      add({ id: 'budget-shortfall', kind: 'warning', severity: 'caution', mustShow: true, reason: 'budget-shortfall', subject: 'money', context: { screen: 'money' }, resolve: { action: 'relief' },
        facts: { capital: m.capital, known: m.known, estimated: m.estimated, over: m.left < 0 ? round(-m.left) : 0, overWithEstimates: withEstimates ? round(-m.leftAfterEstimates) : 0, knownOnly: !m.complete } });
    }
    if (m.kinds && m.kinds.unknown > 0) add({ id: 'unpriced', reason: 'unpriced', subject: 'money', context: { screen: 'money' }, resolve: { action: 'money' }, facts: { count: m.kinds.unknown } });

    /* Licensing: a service she is opening with whose scope she has not confirmed. Never resolved by a preference or an amount. */
    arr(g.menu.now).forEach(function (s) {
      if (s.confirmation !== 'needed') return;
      add({ id: 'scope-unconfirmed:' + s.id, kind: 'warning', severity: 'critical', mustShow: true, reason: 'scope-unconfirmed', subject: s.id, context: { screen: 'vision', service: s.id }, resolve: { action: 'confirm-scope', service: s.id }, facts: { service: s.id, name: s.name } });
    });

    Object.keys(g.vision.collection.byService).forEach(function (sid) { g.vision.collection.byService[sid].items.forEach(function (it) {
      if (it.kind !== 'product') return;
      if (it.unavailable) add({ id: 'collection-unavailable:' + it.id, reason: 'collection-unavailable', subject: it.id, context: { screen: 'collection', service: sid }, resolve: { action: 'collection', service: sid }, facts: { id: it.id, service: sid, state: it.state } });
      else if (it.priceStale) add({ id: 'collection-price-stale:' + it.id, reason: 'collection-price-stale', subject: it.id, context: { screen: 'collection', service: sid }, resolve: { action: 'source', product: it.id }, facts: { id: it.id, name: it.name, brand: it.brand, checkedOn: it.checkedOn } });
    }); });
    g.vision.offerings.forEach(function (o) {
      var gone = o.uses.filter(function (u) { return u.missing; }).map(function (u) { return u.id; });
      if (gone.length) add({ id: 'offering-uses-missing:' + o.id, reason: 'offering-uses-missing', subject: o.id, context: { screen: 'menu', offering: o.id }, resolve: { action: 'offering', offering: o.id }, facts: { offering: o.id, label: o.label, missing: gone } });
      var parts = o.includes.filter(function (i) { return i.missing; }).map(function (i) { return i.offering; });
      if (parts.length && o.kind === 'bundle') add({ id: 'bundle-unresolved:' + o.id, reason: 'bundle-unresolved', subject: o.id, context: { screen: 'menu', offering: o.id }, resolve: { action: 'offering', offering: o.id }, facts: { offering: o.id, label: o.label, missing: parts, upgrades: o.includes.reduce(function (l, i) { return l.concat(i.with.filter(function (w) { return w.missing; }).map(function (w) { return w.id; })); }, []) } });
      else if (parts.length) add({ id: 'package-unresolved:' + o.id, reason: 'package-unresolved', subject: o.id, context: { screen: 'menu', offering: o.id }, resolve: { action: 'offering', offering: o.id }, facts: { offering: o.id, label: o.label, missing: parts } });
    });
    var ORDER = ['scope-unconfirmed', 'budget-shortfall', 'quote-expired', 'model-stretches', 'quote-needed', 'no-budget', 'price-to-recheck', 'unpriced', 'collection-unavailable', 'collection-price-stale', 'offering-uses-missing', 'bundle-unresolved', 'package-unresolved'];
    out.sort(function (a, b) { return (b.mustShow - a.mustShow) || (SEVERITY[a.severity] - SEVERITY[b.severity]) || (ORDER.indexOf(a.reason) - ORDER.indexOf(b.reason)); });
    return out;
  }

  /* The moment a candle lights (register E-35). What she accomplished, what is still open from her own choices,
     one step drawn from them, and the next milestone from her actual journey (not a fixed order).
     `step` is something she can do now; it carries no urgency or lead time, because none is on record.
     Advice stays null until reviewed advice is in the knowledge. `areaId` 'vision' is Candle 01. */
  var STEP_ORDER = ['quote-expired', 'quote-needed', 'model-stretches', 'budget-shortfall', 'no-budget'];
  function transition(input, areaId) {
    input = input || {};
    var g = built(input), list = attention(input), area = areaId === 'vision' ? null : arr(g.areas).find(function (a) { return a.id === areaId; }) || null;
    if (areaId !== 'vision' && !area) return null;
    var names = function (xs) { return arr(xs).map(function (x) { return x.name; }); };
    var accomplished = areaId === 'vision'
      ? { saved: !!g.vision.saved, savedOn: g.vision.savedOn, opening: names(g.menu.now), later: names(g.menu.later),
          treatments: arr(g.menu.now).reduce(function (all, s) { return all.concat(s.treatments.filter(function (t) { return s.tIntent[t] === 'open'; })); }, []).map(function (t) { var tr = arr(input.knowledge.treatments).find(function (x) { return x.id === t; }); return { id: t, name: tr ? tr.name : t }; }),
          // What she prefers for a group, and for a treatment with a choice of its own. Preferences, not purchases.
          preferences: arr(g.vision.preferences).filter(function (p) { return p.relevant; }).map(function (p) {
            var chosen = arr(p.chosen).concat(arr(p.overrides).reduce(function (all, o) { return all.concat(arr(o.chosen)); }, [])).filter(function (n, i, all) { return n && all.indexOf(n) === i; });
            return { key: p.key, title: p.title, chosen: chosen };
          }).filter(function (p) { return p.chosen.length; }) }
      : { lit: !!area.lit, decisions: arr(area.decisions).filter(function (d) { return d.status === 'done' || !!d.chosen; }).map(function (d) { return { id: d.id, title: d.title, chosen: d.chosen || null }; }) };
    var step = STEP_ORDER.reduce(function (found, reason) { return found || list.find(function (x) { return x.reason === reason; }) || null; }, null);
    return {
      area: areaId,
      accomplished: accomplished,
      unresolved: list,
      mustShow: list.filter(function (x) { return x.mustShow; }).map(function (x) { return x.id; }),
      step: step ? { id: step.id, reason: step.reason, facts: step.facts, resolve: step.resolve } : null,
      next: g.next ? { kind: g.next.kind, area: g.next.areaId, id: g.next.id, title: g.next.title } : null,
      advice: null
    };
  }

  /* What a part is handed, so it never copies a helper and never reaches for a clock. */
  var TOOLS = { arr: arr, obj: obj, own: own, safeKey: safeKey, isDate: isDate, addDays: addDays, daysBetween: daysBetween, weekday: weekday, amount: amount, minutes: minutes, words: words, evaluate: evaluate,
    /* A listed price is trusted for this many days after it was read on its page. */
    freshDays: FRESH_DAYS,
    /* Money is rounded once, to the cent. */
    cents: function (n) { return Math.round(n * 100) / 100; },
    /* The Monday of the week a date falls in. A week on her desk is named by its Monday. */
    monday: function (date) { var d = weekday(date); return addDays(date, d === 0 ? -6 : 1 - d); },
    /* A date the way she reads it: 2027-03-11 becomes March 11, 2027. An invalid date is ''. */
    longDate: function (date) { return isDate(date) ? MONTH_NAMES[Number(date.slice(5, 7)) - 1] + ' ' + Number(date.slice(8, 10)) + ', ' + date.slice(0, 4) : ''; } };
  var MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  api = { extend: extend, parts: parts, tools: TOOLS, VERSION: VERSION, FORMAT: FORMAT, newer: newer, fit: oneQuestion(fit), fitAll: oneQuestion(fitAll), relief: oneQuestion(relief), attention: oneQuestion(attention), transition: oneQuestion(transition), discover: oneQuestion(discover), emptyProgress: emptyProgress, normalize: normalize, shareable: shareable, evaluate: evaluate, validateKnowledge: validateKnowledge, build: build, begin: begin, choose: choose, reopenDecision: reopenDecision, setIntent: setIntent, setTreatments: setTreatments, setSystem: setSystem, applyKit: applyKit, profileOptions: profileOptions, setPlanningProfile: setPlanningProfile, saveVision: saveVision, completeServiceVision: completeServiceVision, unlockServiceVision: unlockServiceVision, setTreatmentIntent: setTreatmentIntent, setPreference: setPreference, setApproaches: setApproaches, collect: collect, collectState: collectState, setOffering: setOffering, removeOffering: removeOffering, offeringState: offeringState, useInOffering: useInOffering, completeMenu: completeMenu, unlockMenu: unlockMenu, refillForecast: refillForecast, menuPreview: oneQuestion(menuPreview), addOnOptions: oneQuestion(addOnOptions), suggestions: oneQuestion(suggestions), acceptSuggestion: acceptSuggestion, dependents: oneQuestion(dependents), assessmentPreview: oneQuestion(assessmentPreview), scenario: oneQuestion(scenario), setPrice: setPrice, INTENTS: INTENTS, setBuy: setBuy, planId: planId, planSubject: planSubject, reconcile: reconcile, preview: oneQuestion(preview), previewOpening: oneQuestion(previewOpening), setCandidate: setCandidate, setSpace: setSpace, setCapital: setCapital, noteStep: noteStep, markLit: markLit, price: price, priceAt: priceAt, FRESH_DAYS: FRESH_DAYS, caps: caps, BUY: BUY, setStep: setStep, moveStep: moveStep, setBlank: setBlank, setComply: setComply, openArea: openArea, requestSetup: requestSetup, setMenu: setMenu, assignStep: assignStep, simulate: simulate, logoSvg: logoSvg, ics: ics, addDays: addDays, daysBetween: daysBetween, weekday: weekday, isDate: isDate };
  return api;
});
