/* Before You're Ready: the sums behind Module 23, "how many facials are in a bottle" (Build 303, test site only),
   and behind Module 07, "the prices you saw near you" (Build 306).

   Pure arithmetic. No screens, no storage, nothing from the page. Tests: tests/program-303.test.mjs.

   WHAT THIS IS. A worked example inside a lesson: the price of a bottle, its size, and how much one facial uses.
   WHAT THIS IS NOT. Her Money. Nothing here reaches a Money total, her budget or her menu prices. The engine's
   visit part (engine/parts/visit.js) owns supplies per visit; its notes name product-level costs and yields as
   the next extension. When Module 27 (cost per service) connects to Money, this moves there and this file goes.

   RULES
     - An unknown price or size stays unknown: the answer is null, never zero and never a guess.
     - The amount used in one facial is hers. The starting amount is only an example she changes.
     - A size is counted in millilitres. Ounces are fluid ounces. A size in grams is not converted: it is unknown here. */
(function (root, make) {
  'use strict';
  var math = make();
  if (typeof module === 'object' && module.exports) module.exports = math;
  else root.MMProgramMath = math;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  var ML_PER_OZ = 29.5735;
  function num(v) { var n = typeof v === 'number' ? v : parseFloat(v); return isFinite(n) && n > 0 ? n : null; }

  /* A size as millilitres, or null. { amount, unit } with unit 'oz' or 'ml'. */
  function toMl(size) {
    if (!size) return null;
    var a = num(size.amount);
    if (a === null) return null;
    if (size.unit === 'ml') return a;
    if (size.unit === 'oz') return a * ML_PER_OZ;
    return null;
  }
  /* How many facials one bottle holds: whole facials only. The .03 forgives the rounding in a label
     (6.76 oz is a 200 ml bottle, and 200 / 5 is 40, not 39). */
  function uses(size, mlPerUse) {
    var ml = toMl(size), per = num(mlPerUse);
    if (ml === null || per === null) return null;
    return Math.floor(ml / per + 0.03);
  }
  /* What one facial costs from this bottle, in dollars, or null when the price or the size is unknown. */
  function costPerUse(price, size, mlPerUse) {
    var p = num(price), ml = toMl(size), per = num(mlPerUse);
    if (p === null || ml === null || per === null) return null;
    return p / (ml / per);
  }
  /* The cost of one step of her facial from the bottles she kept for it: [low, high], or null when none can be counted.
     mode 'both': she uses them all in the same facial, so they add. Anything else: one or the other, so it is a range. */
  function span(costs, mode) {
    var have = (costs || []).filter(function (c) { return typeof c === 'number' && isFinite(c); });
    if (!have.length) return null;
    var sum = have.reduce(function (a, b) { return a + b; }, 0);
    return mode === 'both' ? [sum, sum] : [Math.min.apply(null, have), Math.max.apply(null, have)];
  }
  /* Her whole facial so far: the steps added up. spans: one [low, high] or null for each step she kept something for. */
  function total(spans) {
    var have = (spans || []).filter(Boolean);
    if (!have.length) return null;
    return [have.reduce(function (n, s) { return n + s[0]; }, 0), have.reduce(function (n, s) { return n + s[1]; }, 0)];
  }
  /* Module 07: the prices she saw near her. Only her own numbers: an empty box is left out, never counted as zero.
     prices: what she typed, up to three. mine: her own price for the same kind of treatment, when her menu has one.
     Gives { n, lo, hi, mid, at }. n: how many prices she found. mid: the middle one when there are three, else null.
     at: where her own price sits against what she saw, 'under', 'inside' or 'over', or '' with nothing to compare.
     It places her price. It never says what her price should be. */
  function market(prices, mine) {
    var have = (prices || []).map(num).filter(function (p) { return p !== null; }).sort(function (a, b) { return a - b; }), m = num(mine);
    var out = { n: have.length, lo: have.length ? have[0] : null, hi: have.length ? have[have.length - 1] : null, mid: have.length === 3 ? have[1] : null, at: '' };
    if (m !== null && have.length) out.at = m < out.lo ? 'under' : m > out.hi ? 'over' : 'inside';
    return out;
  }
  /* Money as she reads it: 73¢ under a dollar, $1.66 above. An unknown amount has no words: null. */
  function known(n) { return typeof n === 'number' && isFinite(n) && n >= 0; }
  function cents(dollars) { return !known(dollars) ? null : dollars < 1 ? Math.round(dollars * 100) + '¢' : '$' + dollars.toFixed(2); }
  function usd(n) { return !known(n) ? null : '$' + (n % 1 ? n.toFixed(2) : n); }
  function range(pair) { if (!pair || !known(pair[0]) || !known(pair[1])) return null; var a = cents(pair[0]), b = cents(pair[1]); return a === b ? a : a + ' to ' + b; }

  return { ML_PER_OZ: ML_PER_OZ, toMl: toMl, uses: uses, costPerUse: costPerUse, span: span, total: total, market: market, cents: cents, usd: usd, range: range };
});
