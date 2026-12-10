/* The app demos a guide can place with ":::demo <id>" (Build 207). Each one is drawn at compile time as plain
   HTML, so the guide reads fine without JavaScript, and public/guides.js makes it work. Nothing is saved and
   nothing reaches a founder's plan: these are public copies with example numbers.

   suite-tour     the app's own tour questions for a suite (engine/parts/room.js RENT_QUESTIONS). The wording and
                  the choices are copied from the engine, and tests/guides.test.mjs fails if they drift apart.
   suite-compare  two suites, her numbers: cash out the door after 1, 6, 12 or 24 months
                  (deposit + equipment + rent for each month). MMGuideDemos.cash in public/guides.js. */
import { esc } from './guides-core.mjs';

export const SUITE_TOUR = [
  { id: 'rent', subject: 'Monthly rent and deposit', choices: ['$1,300 a month · $500 deposit', 'Need to confirm'] },
  { id: 'utilities', subject: 'Which utilities are included in rent', choices: ['Included in rent', 'Costs extra', 'Need to confirm'] },
  { id: 'laundry', subject: 'Laundry for client towels', choices: ['Included in rent', 'Costs extra', 'Need to confirm'] },
  { id: 'sink', subject: 'Sink installation for the hydro facial machine', choices: ['Already installed', 'Landlord pays to install', 'I pay to install', 'Need to confirm'] }
];

const usd = n => '$' + Math.round(n).toLocaleString('en-US');
export const cash = (s, months) => s.deposit + s.equipment + s.rent * months;

function frame(id, title, sub, inner, note) {
  return '<figure class="g-demo" data-demo="' + id + '"><div class="g-demo-head"><img src="/images/ember/guide.svg" width="40" height="40" alt="" loading="lazy" decoding="async"><div><p class="g-label">Try it · from the Medspa Milestone app</p><p class="g-demo-title">' + esc(title) + '</p><p class="g-demo-sub">' + esc(sub) + '</p></div></div>' +
    inner + '<figcaption class="g-demo-note">' + esc(note) + '</figcaption></figure>';
}

export const demos = {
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
      '<div class="g-out" aria-live="polite"><div><span>Suite A</span><b data-out="A">' + usd(a) + '</b></div><div><span>Suite B</span><b data-out="B">' + usd(b) + '</b></div></div><p class="g-verdict" data-verdict>' + esc(line) + '</p></div>',
      'Rent, deposit and setup only. A deposit may come back to you. Other opening costs, rent increases and financing are left out.');
  }
};
