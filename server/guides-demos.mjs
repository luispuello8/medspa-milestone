/* The app demos a guide can place with ":::demo <id>" (Build 207). Each one is drawn at compile time as plain
   HTML, so the guide reads fine without JavaScript, and public/guides.js makes it work. Nothing is saved and
   nothing reaches a founder's plan: these are public copies with example numbers.

   suite-tour     the app's own tour questions for a suite (engine/parts/room.js RENT_QUESTIONS). The wording and
                  the choices are copied from the engine, and tests/guides.test.mjs fails if they drift apart.
   suite-compare  two suites, her numbers: cash out the door after 1, 6, 12 or 24 months
                  (deposit + equipment + rent for each month). MMGuideDemos.cash in public/guides.js.
   app-steps      real pictures of the app, one step at a time (Build 287). The first line is the demo's title and
                  sub-line; each line after it is one step: picture id | title | what happens | the spot to tap as
                  left,top,width,height in percent of the picture. The last step needs no spot.
   facial-basket  two facials sharing one shelf (Build 287): what the first order costs when a bottle used in both
                  is counted once. MMGuideDemos.basket in public/guides.js.
   rent-cover     how many visits cover the suite rent, then the rent and the other monthly bills (Build 290).
   left-over      what is left of her savings after the deposit and the first month's rent, then after one more cost she names (Build 359).
                  MMGuideDemos.cover in public/guides.js.
   lease-exit     what leaving a lease early could cost, with a new renter and without one (Build 290).
                  MMGuideDemos.exit in public/guides.js.
   count-back     her opening day and the date for each step before it (Build 363).
   ten-check      ten questions, yes or not yet, and one step for each "not yet" (Build 363).
   month-bills    one month in one room: every bill, what is left, and what an empty calendar costs (Build 364).
   machine-payback  how many treatments and months until a machine earns back its price (Build 364).
   my-line        a small exercise in words, no money (Build 361). "title | question | sub-line", then either
                  "field | label | example" lines with "line | a sentence with {1} {2} {3}" that fills in as she types,
                  or "pick | what she says | what to do" lines, one tap each. "done | what she has now" closes it.
                  Her words stay in the page: they are never read by the tracking, saved or sent. */
import { esc } from './guides-core.mjs';

export const SUITE_TOUR = [
  { id: 'rent', subject: 'Monthly rent and deposit', choices: ['$1,300 a month · $500 deposit', 'Need to confirm'] },
  { id: 'utilities', subject: 'Which utilities are included in rent', choices: ['Included in rent', 'Costs extra', 'Need to confirm'] },
  { id: 'laundry', subject: 'Laundry for client towels', choices: ['Included in rent', 'Costs extra', 'Need to confirm'] },
  { id: 'sink', subject: 'Sink installation for the hydro facial machine', choices: ['Already installed', 'Landlord pays to install', 'I pay to install', 'Need to confirm'] }
];

/* Money is kept in whole cents, and cents show when there are any (Build 361): a screen that says $1,300 while the sum is
   $1,299.60 would argue with its own answer. */
export const cents = n => Math.round(n * 100) / 100 || 0;
export const usd = n => { const c = cents(n); return '$' + c.toLocaleString('en-US', Number.isInteger(c) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
export const cash = (s, months) => cents(s.deposit + s.equipment + s.rent * months);
/* One shelf for two facials: each bottle she ticks for a facial is bought once, however many facials use it. */
export const basket = items => {
  const sum = f => cents(items.reduce((n, i) => n + (f(i) ? i.price : 0), 0));
  const a = sum(i => i.a), b = sum(i => i.b), order = sum(i => i.a || i.b);
  return { a, b, order, twice: cents(a + b - order) };
};
export const basketLine = (r, budget) => (r.order > budget ? 'This order is ' + usd(r.order - budget) + ' over your ' + usd(budget) + '.' : 'You keep ' + usd(budget - r.order) + ' of your ' + usd(budget) + '.') +
  (r.twice ? ' Sharing bottles keeps ' + usd(r.twice) + ' from being counted twice.' : ' No bottle is shared yet.');
/* Visits that cover the rent. Suite rent is often weekly: 52 weeks over 12 months. The card fee is Square's in-person
   price on its free plan (2.6% + 15 cents), read December 15, 2026. A part of a visit counts as a whole one. */
const up = n => Math.ceil(n - 1e-9);
export const cover = s => {
  const month = s.unit === 'week' ? s.rent * 52 / 12 : s.rent, left = s.price - s.product - (s.price > 0 ? s.price * 0.026 + 0.15 : 0);
  return { month, left, rent: left > 0 ? up(month / left) : null, all: left > 0 ? up((month + s.bills) / left) : null };
};
export const coverLine = r => r.rent === null ? 'This price does not cover the product and the card fee yet.' :
  'Each visit leaves $' + r.left.toFixed(2) + ' after product and the card fee. Rent takes about ' + Math.max(r.rent ? 1 : 0, Math.round(r.rent * 12 / 52)) + ' a week.';
/* Leaving early. With a new renter: rent until they start, plus the exit fee. Without one: rent for every month left. */
export const exit = s => ({ found: cents(s.rent * Math.min(s.refill, s.months) + s.fee + s.setup), empty: cents(s.rent * s.months + s.setup) });
export const exitLine = r => r.empty > r.found ? 'In this example, a new renter takes ' + usd(r.empty - r.found) + ' off the cost.' : 'In this example, a new renter does not lower the cost. Look at the exit fee.';
/* What is left of her savings after the deposit and the first month's rent, then after one more cost she types.
   The months are whole months of the same rent. Nothing here is a price of ours: every number is hers or the guide's example. */
export const signed = n => (n < 0 ? '-' : '') + usd(Math.abs(n));
export const leftOver = s => {
  const left = cents(s.savings - s.deposit - s.rent), rest = cents(left - (s.cost || 0)), months = s.rent > 0 && rest > 0 ? Math.floor(rest / s.rent + 1e-9) : 0;
  return { left, rest, months, spare: rest > 0 ? cents(rest - months * (s.rent > 0 ? s.rent : 0)) : 0 };
};
export const leftOverLine = (r, s) => r.rest < 0 ? 'You would be ' + usd(-r.rest) + ' short.' : !(s.rent > 0) ? 'You would have ' + usd(r.rest) + ' left.' :
  r.months === 0 ? usd(r.rest) + ' is less than one more month of rent.' :
  usd(r.rest) + ' is ' + r.months + ' more ' + (r.months === 1 ? 'month' : 'months') + ' of rent' + (r.spare > 0 ? ', with ' + usd(r.spare) + ' over.' : '.');
/* What she knows now (Build 361): one line at the end of an exercise, shown once she has used it. */
const done = text => '<p class="g-done" data-done role="status" hidden>' + esc(text) + '</p>';
/* The date a number of days before her opening day, and the line under the ten questions (Build 363).
   Both are copied in public/guides.js, and tests/blog-drafts-363.test.mjs fails if they drift apart. */
export const countBack = (day, days) => {
  const t = Date.parse(day + 'T00:00:00Z');
  return Number.isNaN(t) ? '' : new Date(t - days * 864e5).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
};
export const checkLine = (yes, not, total) => yes + not < total ? (yes + not) + ' of ' + total + ' answered.' :
  'You answered all ' + total + ' questions.';
export const things = (n, what) => n + (n === 1 ? ' thing ' : ' things ') + what;
/* One month in one room (Build 364): the bills that come with an empty calendar, the ones that grow with each visit,
   and what is left. The card fee is Square's in-person price on its free plan. Copied in public/guides.js. */
export const month = s => {
  const c = cover({ ...s, bills: s.insurance + s.software + s.other }), fee = s.price > 0 ? cents(s.price * 0.026 + 0.15) : 0;
  const empty = cents(c.month + s.insurance + s.software + s.other), bills = cents(empty + s.visits * (s.product + fee));
  return { empty, bills, sales: cents(s.visits * s.price), left: cents(s.visits * s.price - bills), each: cents(s.price - s.product - fee), cover: c.all };
};
export const monthLine = r => r.cover === null ? 'This price does not cover the product and the card fee yet.' :
  'It takes ' + r.cover + (r.cover === 1 ? ' visit' : ' visits') + ' to cover these bills. Each one after that leaves ' + usd(r.each) + '.';
/* When a machine earns back its price (Build 364): price, what each treatment leaves her extra, and how many a month. */
export const payback = s => { const n = s.extra > 0 ? up(s.cost / s.extra) : null; return { visits: n, months: n !== null && s.booked > 0 ? up(n / s.booked) : null }; };
export const paybackLine = (r, s) => r.visits === null ? 'Add the extra money each treatment leaves you.' : r.months === null ? 'Add how many you expect to book each month.' :
  'At ' + s.booked.toLocaleString('en-US') + ' a month, it takes ' + r.months.toLocaleString('en-US') + (r.months === 1 ? ' month' : ' months') + ' to earn back ' + usd(s.cost) + '.';
/* Save what she made (Build 364): shown with the takeaway. A phone opens its own share sheet, a computer downloads a text file. */
const keep = label => '<button type="button" class="g-save" data-save hidden>' + esc(label) + '</button><p class="g-copied" data-saved role="status"></p>';
const PRIVATE = 'Nothing you enter comes to us. Save sends it only where you choose.';
const lines = inner => String(inner || '').split('\n').map(l => l.split('|').map(x => x.trim())).filter(r => r[0]);

function frame(id, title, sub, inner, note, label = 'Try it · from the Medspa Milestone app') {
  return '<figure class="g-demo" data-demo="' + id + '"><div class="g-demo-head"><img src="/images/ember/guide.svg" width="40" height="40" alt="" loading="lazy" decoding="async"><div><p class="g-label">' + esc(label) + '</p><p class="g-demo-title">' + esc(title) + '</p><p class="g-demo-sub">' + esc(sub) + '</p></div></div>' +
    inner + '<figcaption class="g-demo-note">' + esc(note) + '</figcaption></figure>';
}

/* One number box: a dollar sign in front, unless it counts months. */
const box = (key, label, v, plain) => '<label class="g-field"><span>' + label + '</span><span class="g-money">' + (plain ? '' : '<span aria-hidden="true">$</span>') + '<input type="text" inputmode="decimal" autocomplete="off" data-num="' + key + '" value="' + v.toLocaleString('en-US') + '" aria-label="' + label + (plain ? '' : ' in dollars') + '"></span></label>';
const setup = inner => { const rows = lines(inner); return k => (rows.find(r => r[0] === k) || [])[1]; };

export const demos = {
  // count-back: her opening day, and the date for each step before it. "day | 2027-04-03", then "step | days before | what to do".
  'count-back': inner => {
    const rows = lines(inner), day = (rows.find(r => r[0] === 'day') || [])[1] || '', steps = rows.filter(r => r[0] === 'step');
    return frame('count-back', 'When do you want to open?', 'Pick a day. See the date for each step.',
      '<div class="g-calc"><label class="g-field g-field-name"><span>My opening day</span><input type="date" data-day value="' + esc(day) + '"></label></div>' +
      '<ol class="g-dates" aria-live="polite">' + steps.map(r => '<li><b data-back="' + (+r[1] || 0) + '">' + esc(countBack(day, +r[1] || 0)) + '</b><span>' + esc(r[2]) + '</span></li>').join('') + '</ol>' +
      '<p class="g-verdict" data-day-line hidden></p>' + done('You now have a date for every step.') + keep('Save my timeline'),
      'An example order, not a rule. Your state and your landlord set some of the waits. ' + PRIVATE, 'Try it · free, no sign-up');
  },
  // ten-check: "ask | question | the step when the answer is not yet". No score, no verdict on her: only what comes next.
  'ten-check': inner => {
    const asks = lines(inner).filter(r => r[0] === 'ask');
    return frame('ten-check', 'Ten honest questions', '“Not yet” is a fine answer. It gives you a step.',
      '<ol class="g-tens">' + asks.map((r, i) => '<li data-ten="' + i + '"><p id="ten-' + i + '">' + esc(r[1]) + '</p><div role="group" aria-labelledby="ten-' + i + '"><button type="button" data-ans="yes" aria-pressed="false">Yes</button><button type="button" data-ans="not" aria-pressed="false">Not yet</button></div><p class="g-pick-say" data-ten-say hidden>' + esc(r[2]) + '</p></li>').join('') + '</ol>' +
      '<p class="g-verdict" data-ten-line aria-live="polite">' + esc(checkLine(0, 0, asks.length)) + '</p>' + '<div class="g-end" data-ten-end hidden><p><b data-ten-yes></b></p><p><b data-ten-not></b></p><p class="g-label">Your next step this week</p><p class="g-end-step" data-ten-next></p></div>' + done('You now know which step comes first.') + keep('Save my next steps'),
      PRIVATE, 'Try it · free, no sign-up');
  },
  // month-bills: "rent | 300", "unit | week", "visits | 20", "price | 95", "product | 12", "insurance | 23", "software | 0", "other | 0".
  'month-bills': inner => {
    const get = setup(inner), n = k => +get(k) || 0, s = { rent: n('rent'), unit: get('unit') === 'month' ? 'month' : 'week', visits: n('visits'), price: n('price'), product: n('product'), insurance: n('insurance'), software: n('software'), other: n('other') }, r = month(s);
    return frame('month-bills', 'What does your month look like?', 'Put in your own numbers.',
      '<div class="g-calc">' + box('rent', 'Suite rent', s.rent) +
      '<div class="g-unit" role="group" aria-label="Rent is paid">' + ['week', 'month'].map(u => '<button type="button" data-unit="' + u + '" aria-pressed="' + (u === s.unit) + '">Every ' + u + '</button>').join('') + '</div>' +
      box('insurance', 'Insurance each month', s.insurance) + box('software', 'Booking software each month', s.software) + box('other', 'Laundry, phone and the rest', s.other) +
      box('price', 'Price of one facial', s.price) + box('product', 'Product and supplies per facial', s.product) + box('visits', 'Facials this month', s.visits, true) + '</div>' +
      '<div class="g-out g-out-one" aria-live="polite"><div><span>What’s left</span><b data-month="left">' + signed(r.left) + '</b><small>before taxes and your pay</small></div></div>' +
      '<div class="g-out" aria-live="polite"><div><span>All your bills</span><b data-month="bills">' + usd(r.bills) + '</b><small>this month</small></div><div><span>With no clients</span><b data-month="empty">' + usd(r.empty) + '</b><small>you still owe this</small></div></div>' +
      '<p class="g-verdict" data-month-line>' + esc(monthLine(r)) + '</p>' + done('You now have a monthly budget for your room.') + keep('Save my budget'),
      'Example numbers. The card fee is 2.6% + 15¢ a visit. ' + PRIVATE, 'Try it · free, no sign-up');
  },
  // machine-payback: "cost | 4000", "extra | 40", "booked | 5".
  'machine-payback': inner => {
    const get = setup(inner), s = { cost: +get('cost') || 0, extra: +get('extra') || 0, booked: +get('booked') || 0 }, r = payback(s);
    return frame('machine-payback', 'When would it pay for itself?', 'Put in the machine you want.',
      '<div class="g-calc">' + box('cost', 'What the machine costs', s.cost) + box('extra', 'Extra money each treatment leaves you', s.extra) + box('booked', 'Treatments booked each month', s.booked, true) + '</div>' +
      '<div class="g-out" aria-live="polite"><div><span>Treatments</span><b data-pay="visits">' + (r.visits === null ? 'None yet' : r.visits.toLocaleString('en-US')) + '</b><small>to earn it back</small></div><div><span>Months</span><b data-pay="months">' + (r.months === null ? 'None yet' : r.months.toLocaleString('en-US')) + '</b><small>at that pace</small></div></div>' +
      '<p class="g-verdict" data-pay-line>' + esc(paybackLine(r, s)) + '</p>' + done('You now know how long this machine takes to pay for itself.') + keep('Save my numbers'),
      'Example numbers. Count the extra money after supplies and fees. Rent, repairs, training and taxes are left out. ' + PRIVATE, 'Try it · free, no sign-up');
  },
  'my-line': inner => {
    const rows = lines(inner), all = k => rows.filter(r => r[0] === k), title = all('title')[0] || [], line = (all('line')[0] || [])[1] || '', end = (all('done')[0] || [])[1] || '';
    const fields = all('field').map((r, i) => '<label class="g-field g-field-name"><span>' + esc(r[1]) + '</span><input type="text" autocomplete="off" maxlength="80" data-word="' + (i + 1) + '" placeholder="' + esc(r[2] || '') + '"></label>').join('');
    const picks = all('pick').map((r, i) => '<li><button type="button" data-pick="' + i + '" aria-pressed="false">' + esc(r[1]) + '</button><p class="g-pick-say" data-pick-say="' + i + '" hidden>' + esc(r[2]) + '</p></li>').join('');
    return frame('my-line', title[1] || '', title[2] || '', (fields ? '<div class="g-calc">' + fields + '</div>' : '') + (picks ? '<ul class="g-picks">' + picks + '</ul>' : '') +
      (line ? '<p class="g-verdict" data-line="' + esc(line) + '" aria-live="polite" hidden></p>' : '') + done(end), fields ? 'Nothing you type is saved or sent. Copy it into your notes to keep it.' : 'Nothing you tap is saved or sent.', 'Try it · free, no sign-up');
  },
  'rent-cover': inner => {
    const get = setup(inner), s = { rent: +get('rent') || 0, unit: get('unit') === 'month' ? 'month' : 'week', price: +get('price') || 0, product: +get('product') || 0, bills: +get('bills') || 0 }, r = cover(s);
    return frame('rent-cover', 'How many visits cover your rent?', 'Put in your own numbers.',
      '<div class="g-calc">' + box('rent', 'Suite rent', s.rent) +
      '<div class="g-unit" role="group" aria-label="Rent is paid">' + ['week', 'month'].map(u => '<button type="button" data-unit="' + u + '" aria-pressed="' + (u === s.unit) + '">Every ' + u + '</button>').join('') + '</div>' +
      box('price', 'Price of one facial', s.price) + box('product', 'Product and supplies per facial', s.product) + box('bills', 'Other bills each month', s.bills) + '</div>' +
      '<div class="g-out" aria-live="polite"><div><span>Visits for rent</span><b data-cover="rent">' + (r.rent === null ? 'None yet' : r.rent) + '</b><small>a month</small></div><div><span>Rent and bills</span><b data-cover="all">' + (r.all === null ? 'None yet' : r.all) + '</b><small>a month</small></div></div>' +
      '<p class="g-verdict" data-cover-line>' + esc(coverLine(r)) + '</p>' + done('You now know how many visits pay for your room.'),
      'Example numbers. The card fee is 2.6% + 15¢ a visit. Your own pay, taxes and tips are left out. Nothing you type is saved or sent.', 'Try it · free, no sign-up');
  },
  'lease-exit': inner => {
    const get = setup(inner), s = {}; for (const k of ['rent', 'months', 'refill', 'fee', 'setup']) s[k] = +get(k) || 0;
    const r = exit(s);
    return frame('lease-exit', 'What could leaving early cost?', 'Put in the numbers from your lease.',
      '<div class="g-calc">' + box('rent', 'Monthly rent', s.rent) + box('months', 'Months left on the lease', s.months, true) + box('refill', 'Months until a new renter starts', s.refill, true) + box('fee', 'Exit fee in the lease', s.fee) + box('setup', 'Setup you would leave behind', s.setup) + '</div>' +
      '<div class="g-out" aria-live="polite"><div><span>A new renter starts</span><b data-exit="found">' + usd(r.found) + '</b></div><div><span>The room stays empty</span><b data-exit="empty">' + usd(r.empty) + '</b></div></div>' +
      '<p class="g-verdict" data-exit-line>' + esc(exitLine(r)) + '</p>' + done('You now know what leaving early could cost.'),
      'A rough picture, not what you owe. Your lease and your state decide that. Your deposit may count toward it. Nothing you type is saved or sent.', 'Try it · free, no sign-up');
  },
  'left-over': inner => {
    const get = setup(inner), s = { savings: +get('savings') || 0, deposit: +get('deposit') || 0, rent: +get('rent') || 0, cost: 0 }, r = leftOver(s);
    return frame('left-over', 'What is left of your savings?', 'Put in your own numbers.',
      '<div class="g-calc">' + box('savings', 'Your savings', s.savings) + box('deposit', 'Deposit', s.deposit) + box('rent', 'First month’s rent', s.rent) + '</div>' +
      '<div class="g-out g-out-one" aria-live="polite"><div><span>What’s left</span><b data-left="left">' + signed(r.left) + '</b><small>before you buy one towel</small></div></div>' +
      '<div class="g-calc"><p class="g-calc-q">What still has to come out of that money?</p>' +
      '<label class="g-field g-field-name"><span>One cost you have not counted yet</span><input type="text" autocomplete="off" maxlength="40" data-cost-name placeholder="A treatment bed"></label>' +
      '<label class="g-field"><span>What it costs</span><span class="g-money"><span aria-hidden="true">$</span><input type="text" inputmode="decimal" autocomplete="off" data-num="cost" value="" placeholder="0" aria-label="What it costs, in dollars"></span></label></div>' +
      '<p class="g-verdict" data-left-line>' + esc(leftOverLine(r, s)) + '</p>' + done('You now know how much money you’ll have left after getting the keys.'),
      'Example numbers. Ask your suite for its real rent and deposit. Nothing you type is saved or sent.', 'Try it · free, no sign-up');
  },
  'app-steps': (inner, ctx) => {
    const [head, ...steps] = lines(inner);
    const pics = steps.map((s, i) => {
      const at = (s[3] || '').split(',').map(Number);
      return '<div class="g-step-pic"' + (i ? ' hidden' : '') + ' data-pic="' + i + '">' + ctx.pic(s[0], '', false) +
        (at.length === 4 && i < steps.length - 1 ? '<button type="button" class="g-hot" data-step-next aria-label="Tap here: ' + esc(steps[i + 1][1]) + '" style="left:' + at[0] + '%;top:' + at[1] + '%;width:' + at[2] + '%;height:' + at[3] + '%"></button>' : '') + '</div>';
    }).join('');
    return frame('app-steps', head[0], head[1] || '',
      '<div class="g-steps"><div class="g-step-phone">' + pics + '</div><ol class="g-step-list">' +
      steps.map((s, i) => '<li' + (i ? '' : ' class="on"') + '><button type="button" data-step="' + i + '"' + (i ? '' : ' aria-current="step"') + '><span class="g-step-n" aria-hidden="true">' + (i + 1) + '</span><span><b>' + esc(s[1]) + '</b><span class="g-step-line">' + esc(s[2]) + '</span></span></button></li>').join('') + '</ol></div>',
      head[2] || 'Real app pictures from an example plan.');
  },
  'facial-basket': inner => {
    const rows = lines(inner), get = k => rows.find(r => r[0] === k) || [];
    const names = get('facials').slice(1), budget = +get('budget')[1] || 0;
    const items = rows.filter(r => !['facials', 'budget'].includes(r[0])).map(r => ({ name: r[0], price: +r[1] || 0, a: /both|first/.test(r[2]), b: /both|second/.test(r[2]) }));
    const r = basket(items);
    const row = i => '<li class="g-item"><input type="text" class="g-item-name" data-name value="' + esc(i.name) + '" maxlength="60" autocomplete="off" aria-label="Product name"><span class="g-money"><span aria-hidden="true">$</span><input type="text" inputmode="decimal" autocomplete="off" data-price value="' + i.price + '" aria-label="Price in dollars"></span>' +
      '<div class="g-item-in"><button type="button" data-in="a" aria-pressed="' + i.a + '">' + esc(names[0]) + '</button><button type="button" data-in="b" aria-pressed="' + i.b + '">' + esc(names[1]) + '</button><span class="g-later"' + (i.a || i.b ? ' hidden' : '') + '>Later list</span></div></li>';
    return frame('facial-basket', 'Two facials. One shelf.', 'Put in your own quotes. Tap the facial that uses each bottle.',
      '<label class="g-field g-budget"><span>My skincare budget</span><span class="g-money"><span aria-hidden="true">$</span><input type="text" inputmode="numeric" autocomplete="off" data-budget value="' + budget.toLocaleString('en-US') + '" aria-label="Skincare budget in dollars"></span></label>' +
      '<ul class="g-items" data-items>' + items.map(row).join('') + '</ul><button type="button" class="g-add" data-add>+ Add a product</button>' +
      '<div class="g-out" aria-live="polite"><div><span>Bought as two lists</span><b data-two>' + usd(r.a + r.b) + '</b></div><div><span>Bought as one shelf</span><b data-order>' + usd(r.order) + '</b></div></div>' +
      '<p class="g-verdict" data-basket-line>' + esc(basketLine(r, budget)) + '</p>' + done('You now know what your first order could cost.') +
      '<button type="button" class="g-print g-copy" data-copy>Copy my list for my rep</button><p class="g-copied" data-copied role="status"></p>',
      'Example prices, not any brand’s. Shipping, tax and supplies like gloves and towels are left out. Nothing you type is saved or sent.', 'Try it · free, no sign-up');
  },
  'suite-tour': () => frame('suite-tour', 'Your tour questions, answered once', 'Tap the landlord’s answer. The app keeps each one with its date.',
    '<div class="g-phone"><div class="sim" aria-label="Example from the app"><div class="sim-top"><span class="sim-title">Suite B</span></div><div class="sim-sub">12 Harbor Street · Comparing</div><div class="sim-k">Tour questions <span data-tour-count>0 of ' + SUITE_TOUR.length + ' answered</span></div>' +
    SUITE_TOUR.map((q, i) => '<div class="sim-q' + (i === 0 ? ' open' : '') + '"><div class="sim-qt">' + esc(q.subject) + '</div><div class="sim-qa">Not answered yet</div><div class="sim-chips">' + q.choices.map(c => '<button type="button" data-tour-answer>' + esc(c) + '</button>').join('') + '</div></div>').join('') +
    '<p class="sim-foot" data-tour-msg>Write the landlord’s answer as she says it.</p></div></div>',
    'Example suite. Nothing you tap is saved. In your plan, the answers go with the suite you choose.'),
  'suite-compare': inner => {
    const rows = String(inner || '').split('\n').map(l => l.split('|').map(x => x.trim())).filter(r => r[0]);
    const get = k => rows.find(r => r[0] === k) || [];
    const s = k => { const r = get(k); return { rent: +r[1] || 0, deposit: +r[2] || 0, equipment: +r[3] || 0 }; };
    const A = s('A'), B = s('B'), months = +get('months')[1] || 6;
    const field = (suite, key, label, v) => '<label class="g-field"><span>' + label + '</span><span class="g-money"><span aria-hidden="true">$</span><input type="text" inputmode="numeric" autocomplete="off" data-suite="' + suite + '" data-key="' + key + '" value="' + v.toLocaleString('en-US') + '" aria-label="Suite ' + suite + ' ' + label.toLowerCase() + ' in dollars"></span></label>';
    const col = (k, v) => '<fieldset class="g-suite"><legend>Suite ' + k + '</legend>' + field(k, 'rent', 'Monthly rent', v.rent) + field(k, 'deposit', 'Deposit', v.deposit) + field(k, 'equipment', 'Equipment and setup', v.equipment) + '<p class="g-movein">Cash to move in <b data-movein="' + k + '">' + usd(cash(v, 1)) + '</b></p></fieldset>';
    const a = cash(A, months), b = cash(B, months);
    const line = a === b ? 'Both suites take the same cash over ' + months + ' months.' : 'Suite ' + (a < b ? 'A' : 'B') + ' takes ' + usd(Math.abs(a - b)) + ' less cash over ' + months + ' months.';
    return frame('suite-compare', 'Two suites. Your numbers.', 'Put in what each landlord told you. See the cash each one takes.',
      '<div class="g-cmp"><div class="g-suites">' + col('A', A) + col('B', B) + '</div>' +
      '<div class="g-months" role="group" aria-label="Compare over">' + [1, 6, 12, 24].map(m => '<button type="button" data-months="' + m + '" aria-pressed="' + (m === months) + '">' + m + (m === 1 ? ' month' : ' months') + '</button>').join('') + '</div>' +
      '<div class="g-out" aria-live="polite"><div><span>Suite A</span><b data-out="A">' + usd(a) + '</b></div><div><span>Suite B</span><b data-out="B">' + usd(b) + '</b></div></div><p class="g-verdict" data-verdict>' + esc(line) + '</p>' + done('You now know what each room takes to open.') + '</div>',
      'Rent, deposit and setup only. A deposit may come back to you. Other opening costs, rent increases and financing are left out.');
  }
};
