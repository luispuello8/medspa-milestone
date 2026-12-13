// Build 243: three small refinements found while checking Build 242 on the live test site. No engine change, nothing
// new saved. 1. A cost can show an estimate and still be named under "Costs that still need an amount": one line says
// why, on the screen and in the PDF. 2. An empty My Calendar week is one calm line, not seven days of "No dates".
// 3. When Field Kit words do not fit, the reason also sits under the preview, where she is looking.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G, input, guide, lockedMenu, clone } from './fixtures/connected-lib.mjs';
import '../public/launch-pdf.js';
import B from '../public/binder.js';

const read = rel => readFileSync(new URL(rel, import.meta.url), 'utf8');
const sync = p => G.syncOpeningInventory(input(p));
const model = g => B.model(g, { inventory: G.selectInventorySummary(g), suppliers: [], safetyState: '' });
const NOTE = 'An estimate is a start. Add your real amount in Money when you know it.';
function pagesOf(make) {
  const real = globalThis.MMPdf.buildGuide; let sent;
  globalThis.MMPdf.buildGuide = doc => { sent = doc; return ''; };
  try { make(); } finally { globalThis.MMPdf.buildGuide = real; }
  return sent;
}

test('the waiting costs open with one line that says what an estimate is, on the screen and in the PDF', () => {
  const g = guide(sync(lockedMenu())), m = model(g), money = m.parts.find(p => p.id === 'money');
  assert.equal(money.waiting.note, NOTE);
  // The case the line is for: an item the plan shows with an estimate is also named as waiting for her amount.
  const estimated = money.more.lines.filter(l => / est\.$/.test(l.value)).map(l => l.label);
  const named = money.waiting.lines.map(l => l.value).join(', ');
  assert.ok(estimated.some(name => named.includes(name)), 'an estimated item is among the waiting costs');
  const page = pagesOf(() => B.pdf(g, m)).pages.find(p => p.id === 'bnmoneymore'), at = page.blocks.findIndex(b => b.text === NOTE);
  assert.ok(at > 0 && page.blocks[at].small === true, 'the PDF says it in small text');
  assert.equal(page.blocks[at + 1].type, 'box', 'right above the waiting costs');
  assert.equal(page.blocks.filter(b => b.text === NOTE).length, 1, 'once');
  assert.ok(read('../public/companion/suite-binder.js').includes(`(p.waiting.note?'<p class="bn-about">'+esc(p.waiting.note)+'</p>':'')+rows(p.waiting.lines)`), 'the screen draws the same line above the names');
  assert.ok(!/—|\bmust\b|\brequired\b/i.test(NOTE));
  // With every amount known there is no list, so there is no line either.
  const known = clone(g);
  for (const pipe of ['setup', 'monthly']) for (const grp of known.money.verified[pipe].groups) for (const l of grp.lines) l.evidence = 'quote';
  const calm = model(known).parts.find(p => p.id === 'money');
  assert.equal(calm.waiting, undefined);
  assert.ok(!JSON.stringify(pagesOf(() => B.pdf(known, model(known)))).includes(NOTE));
});

test('an empty My Calendar week is one calm line, and she can still add to it', () => {
  const src = read('../public/companion/today.js');
  assert.ok(src.includes('const quiet=!agenda.days.some(d=>d.items.length) && !agenda.flexible.length;'), 'empty means no dated thing and no flexible task');
  assert.ok(src.includes(`(quiet?'<p class="td-empty td-quiet">No dates this week yet.</p>'+add:days+flexible)`), 'one line, then the way to add a task');
  assert.ok(src.includes('<summary>Add a task to this week</summary>'));
  assert.ok(!src.includes('Nothing scheduled this week yet.'), 'the old fallback could never show and is gone');
  assert.ok(src.includes('data-act="week-plan">Plan my week</button>') && src.includes('data-act="week-calendar">All dates</button>'), 'the two links under the week stay');
  // Today's card uses the same words for the same week.
  assert.ok(read('../public/companion/workspace.js').includes("'No dates this week'"));
});

test('Field Kit: words that do not fit are said under the preview as well as by the Save buttons', () => {
  const js = read('../public/companion/field-kit.js');
  assert.equal(js.split("'This is too long to fit. Shorten your words.'").length, 2, 'one sentence, written once');
  assert.ok(js.includes("if(sheet._over){const say=document.createElement('p');say.className='fk-need fk-over';say.textContent=TOO_LONG;stage.appendChild(say);}"));
  assert.ok(js.includes("stage.textContent='';"), 'each new drawing starts clean, so the line never stacks up');
  assert.ok(js.includes('return over?TOO_LONG:\'\';'), 'the reason by the Save buttons is unchanged');
  assert.ok(read('../public/companion/field-kit.css').includes('.fk-stage .fk-over{'));
});

test('the page loads the changed files fresh, and the notes record Build 243', () => {
  const page = read('../public/companion.html');
  for (const f of ['/binder.js', '/companion/suite-binder.js', '/companion/today.js', '/companion/field-kit.js', '/companion/field-kit.css']) {
    const v = new RegExp(f.replace(/[./]/g, '\\$&') + '\\?v=(\\d+)').exec(page); assert.ok(v && +v[1] >= 243, f + ' is loaded fresh');
  }
  const b = JSON.parse(read('../release-manifest.json')).builds.find(x => x.build === 243);
  assert.ok(b && b.engine === '1.8.52', 'the manifest has Build 243 on the engine it shipped with (1.8.52; Build 247 moved the engine on)');
  const text = read('../docs/contracts/opening-binder.md');
  assert.ok(text.includes(NOTE), 'the Binder notes carry the line');
  assert.ok(!text.includes('—'));
});
