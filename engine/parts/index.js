/* The engine's parts, in the order they are installed.

   This list is the one place that says which parts exist:
   - Under Node (every test and script) public/launch-guide.js loads this file and hands it the engine, so the
     engine always has its parts and no part ever looks for a global.
   - scripts/compile-parts.mjs writes the same files, in the same order, into public/launch-guide-parts.js, which is
     what a page and the server load.

   A part may read only what the parts above it gave, so order matters and each part names what it needs.

   To add a part: write engine/parts/<name>.js, add one line below, run `npm run parts:compile`.
   How to write one, and what each of these gives: docs/contracts/engine-parts.md.

   Each line is a plain `require` with the file name written out, so any bundler can follow it. */
'use strict';

const INSTALL = {
  inventory: require('./inventory.js'),     // opening precheck, keyed by the Vision source
  ledger: require('./ledger.js'),          // money in two pipes: one-time setup and monthly costs
  visit: require('./visit.js'),            // what her finished menu means for her money: break-even, and her review of her numbers
  roadmap: require('./roadmap.js'),        // everything she has to do, in four tiles and a recommended order, with her waits named
  facts: require('./facts.js'),            // what she told a task, as named answers, each kept in its one home (1.8.58)
  profits: require('./profits.js'),        // Money's three tabs: To open and Monthly by milestone, and the Profits sandbox
  desk: require('./desk.js'),              // this week on Today, and the pace pill
  safety: require('./safety.js'),          // Service Safety: readiness items by service
  foundation: require('./foundation.js'),  // the questionnaire as a pill, and what it credited
  direction: require('./direction.js'),    // Candle 00: her strategy and what matters most, as an order for her treatments and Ember's one line
  candles: require('./candles.js'),        // the four workspace candles
  blueprint: require('./blueprint.js'),    // the Launch Blueprint, assembled from all of the above
  calendar: require('./calendar.js'),      // her commitments as calendar events and a calendar file
  search: require('./search.js'),          // one box that finds every place a thing touches her plan
  room: require('./room.js'),              // what to ask in each Space & Room task, from what she already told the plan
  today: require('./today.js'),            // the cards on Today: up to three things to do now, and what she can swap one for
  brand: require('./brand.js'),            // her brand colours, and what she decided about her logo
  sheet: require('./sheet.js'),            // one sheet per task: its kind, what her plan fills in, and the true sentence after each tap
  supplies: require('./supplies.js'),      // everyday supplies: a checklist of suggestions, her ticks and the ones she took off
  program: require('./program.js')         // her place in the 90-day program: answers as positions, modules and challenges done, her posts
};
const PARTS = Object.keys(INSTALL);

/* Install every part into this engine, in order. */
module.exports = function installParts(G) {
  PARTS.forEach(name => INSTALL[name](G));
  return G;
};
module.exports.PARTS = PARTS;
