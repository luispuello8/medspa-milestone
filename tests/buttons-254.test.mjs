/* Build 254: one button family across the app (Lu, December 13: "I need to work on consistency across the whole app",
   "buttons not consistent on the layout its all over the place"). Before it, buttons came in six looks: square and
   rounded rectangles, flat and outlined, three typefaces. Now there are two: the main button (plum pill, the start
   card's gradient and gold edge) and the second button (cream pill, thin border). Screen only: no engine change. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = rel => readFileSync(new URL(rel, import.meta.url), 'utf8');
const css = read('../public/styles/buttons.css').replace(/\r\n/g, '\n');
const rule = start => { const i = css.indexOf(start); assert.ok(i >= 0, 'missing rule: ' + start); return css.slice(i, css.indexOf('}', i)); };

test('the button file loads last, so one rule reaches every tab and every sheet', () => {
  const links = [...read('../public/companion.html').matchAll(/<link rel="stylesheet" href="([^"?]+)/g)].map(m => m[1]);
  assert.equal(links.at(-1), '/styles/buttons.css');
  assert.match(css, /^:is\(#app, #layers\) /m, 'same prefix as the Floating system, covering the page and its sheets');
});

test('second buttons: one cream pill in one typeface', () => {
  const second = rule(':is(#app, #layers) :is(.cx-button, .bn-share, .mm-edit-services) {');
  for (const bit of ['border-radius: var(--radius-pill, 999px)', 'background: #fffdf9', 'border: 1px solid #d9c9bb', 'font-family: var(--font-ui', 'font-size: 14px', 'font-weight: 600', 'text-align: center'])
    assert.ok(second.includes(bit), bit);
});

test('main buttons: the start card button look, on every filled button the app draws', () => {
  const main = rule(':is(#app, #layers) :is(.cx-button.primary,');
  for (const sel of ['.cx-button.primary', '.fl-primary', '.bn-export', '.mm-finished', '.cx-review .cx-button', '.ml-row.is-missing .ml-edit'])
    assert.ok(main.includes(sel), sel);
  assert.ok(main.includes('background: linear-gradient(180deg, #673c52, #4c1c2f)'), 'same gradient as .mm-start-btn');
  assert.ok(read('../public/companion/start-card.css').includes('linear-gradient(180deg,#673c52,#4c1c2f)'));
  assert.ok(main.includes('inset 0 0 0 1px #c9a05f66'), 'gold edge');
  assert.ok(main.includes('border-radius: var(--radius-pill, 999px)'));
});

test('row buttons in Money stay row-sized, and the button file sets look only, never layout', () => {
  assert.ok(css.includes(':is(#app, #layers) .ml-card .ml-acts :is(.cx-button, .ml-edit) { font-size: 12.5px; }'));
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const prop of ['width', 'margin', 'padding', 'display', 'min-height', 'position']) assert.doesNotMatch(rules, new RegExp('[;{\\s]' + prop + '\\s*:'), prop);
});
