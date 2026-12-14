// Build 260: the bundle on /start shows the app itself (four real screens), then the two things she keeps.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const page = fs.readFileSync(new URL('../public/start.html', import.meta.url), 'utf8');
const from = page.indexOf('<section id="take-home"'), to = page.indexOf('</section>', from);
const section = page.slice(from, to);

test('the bundle shows four real app screens that exist', () => {
  const strip = section.slice(section.indexOf('class="app-strip"'), section.indexOf('</ul>'));
  const shots = [...strip.matchAll(/<img src="\/(images\/start\/[^"?]+)[^"]*"[^>]*alt="([^"]+)"/g)];
  assert.equal(shots.length, 4);
  for (const [, file, alt] of shots) {
    assert.ok(fs.existsSync(new URL('../public/' + file, import.meta.url)), file);
    assert.ok(alt.length > 20, 'each screen is described: ' + file);
  }
  for (const name of ['Service vision board', 'Task manager', 'Menu and prices', 'Money plan'])
    assert.ok(strip.includes('<b>' + name + '</b>'), name);
});

test('the count on the price band matches what is listed', () => {
  const app = (section.match(/<li data-rv="shot">/g) || []).length;
  const list = section.slice(section.indexOf('class="bundle-list"'), section.indexOf('</dl>'));
  const keep = (list.match(/<dt>/g) || []).length;
  assert.equal(app + keep, 6);
  assert.ok(section.includes('All six included'));
});

test('the bundle keeps the binder, the previews and the one buy button, with no em dash', () => {
  assert.ok(section.includes('class="out-cover"') && section.includes('class="out-browse"'));
  assert.equal((section.match(/data-buy/g) || []).length, 1);
  assert.equal(section.includes('\u2014'), false);
});

// Builds 261 and 263: what separate apps cost. Real list prices only. The total is never rounded up.
test('the comparison rows add up to the total shown, and say where the prices come from', () => {
  const math = section.slice(section.indexOf('class="out-math"'), section.indexOf('class="out-action"'));
  const rows = [...math.matchAll(/<dd>(?:Over )?\$(\d+) a year<\/dd>/g)].map(m => Number(m[1]));
  assert.equal(rows.length, 6);
  const total = rows.pop(), sum = rows.reduce((a, b) => a + b, 0);
  assert.equal(sum, 564);
  assert.ok(total <= sum && sum - total < 25, 'the total shown is at or just under the real sum');
  assert.ok(math.includes('Over $' + total + ' a year'));
  assert.match(math, /US list prices for one person, read [A-Z][a-z]+ \d+ and \d+, 20\d\d/);
  for (const name of ['Trello Standard', 'LivePlan Standard', 'Adobe Express Premium', 'Google Workspace Business Starter', 'Notion Plus']) assert.ok(math.includes(name), name);
  assert.equal(/<s>|worth|save \$|value of \$/i.test(math), false, 'no crossed-out or invented value');
});

test('the binder can play by itself and can always be paused', () => {
  const js = fs.readFileSync(new URL('../public/start-output.js', import.meta.url), 'utf8');
  assert.ok(section.includes('class="out-auto"'));
  assert.ok(js.includes("auto.textContent=timer?'Pause':'Play'"));
  assert.ok(js.includes("paper.addEventListener('pointerdown',()=>play(false))"), 'her tap stops it');
  assert.ok(js.includes('!still.matches'), 'never starts by itself with reduced motion');
});
