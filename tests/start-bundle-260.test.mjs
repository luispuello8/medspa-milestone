// Build 260: the bundle on /start shows the app itself (four real screens), then the two things she keeps.
// Build 264: a look-only pass. The same parts, sold by what they do for her; each screen opens larger.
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
    assert.ok(strip.includes('<small>' + name + '</small>'), name);
  for (const does of ['Plan your services', 'Know your next step', 'Build your menu', 'Know your numbers'])
    assert.ok(strip.includes('<b>' + does + '</b>'), does);
  // Each screen opens larger from the very same picture.
  const larger = [...strip.matchAll(/<a class="app-zoom" href="([^"]+)"[^>]*><img src="([^"]+)"/g)];
  assert.equal(larger.length, 4);
  for (const [, href, src] of larger) assert.equal(href, src);
});

test('the three parts are named, and the price band says the four plain facts', () => {
  assert.equal((section.match(/<li data-rv="shot">/g) || []).length, 4);
  const trio = section.slice(section.indexOf('class="out-trio"'), section.indexOf('class="out-app"'));
  for (const part of ['The app', 'Opening Binder', 'Founder Field Kit']) assert.ok(trio.includes('<b>' + part + '</b>'), part);
  assert.ok(trio.includes('9 chapters') && trio.includes('15 designs'));
  const band = section.slice(section.indexOf('class="out-action"'), section.indexOf('<dialog')).replace(/<br> /g, ' ');
  for (const fact of ['One payment. No subscription.', '12 months of app access.', 'Keep your downloaded files.', '<strong>$89</strong>'])
    assert.ok(band.includes(fact), fact);
});

// The binder script (ChatGPT's) finds its pieces by first match inside the section.
test('nothing before the binder can be mistaken for a binder piece', () => {
  const before = section.slice(0, section.indexOf('class="out-book"'));
  assert.equal(/<h3|<h4|<ol|<button|<dialog/.test(before), false);
  assert.ok(section.indexOf('<dialog aria-label="Sample Founder Field Kit designs"') < section.indexOf('class="app-zoom-box"'));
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
  // Build 265: the comparison shows as one line, and the line says the same total as the rows under it.
  assert.ok(math.includes('cost <b>over $' + total + ' a year</b>'));
  assert.ok(math.indexOf('<details>') < math.indexOf('<dl>') && math.indexOf('class="out-fine"') < math.indexOf('</details>'));
  // Build 266: the two prices shown beside the binder and the Field Kit are rows of this same list.
  const beside = [...section.matchAll(/class="out-worth">[^<]+<b>\$(\d+) a year<\/b>/g)].map(m => Number(m[1]));
  assert.deepEqual(beside, [180, 120]);
  for (const price of beside) assert.ok(math.includes('<dd>$' + price + ' a year</dd>'));
  assert.match(math, /US list prices for one person for a year, read [A-Z][a-z]+ \d+ and \d+, 20\d\d/);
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
