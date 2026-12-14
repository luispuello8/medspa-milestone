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
  const keep = (section.match(/<dt>/g) || []).length;
  assert.equal(app + keep, 6);
  assert.ok(section.includes('All six included'));
});

test('the bundle keeps the binder, the previews and the one buy button, with no em dash', () => {
  assert.ok(section.includes('class="out-cover"') && section.includes('class="out-browse"'));
  assert.equal((section.match(/data-buy/g) || []).length, 1);
  assert.equal(section.includes('\u2014'), false);
});
