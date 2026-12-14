// Build 268. The policy pages may only go live complete. Until the founder approves the last facts,
// this test names exactly which blanks are still open, so no other blank can slip in or stay unnoticed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = name => readFileSync(new URL('../public/' + name + '.html', import.meta.url), 'utf8');
const blanks = html => [...html.matchAll(/<mark>\[([^\]]+)\]<\/mark>/g)].map(m => m[1]).sort();

test('the mailing address the founder chose is on the Privacy and Terms pages, where each page says how to write to us', () => {
  for (const name of ['privacy', 'terms']) {
    const html = page(name);
    assert.equal(html.split('101 Springfield Street, Providence, RI 02909').length - 1, 2, name);
    assert.ok(!html.includes('[Mailing address]'), name);
  }
});

test('the terms name one governing state, and it is Rhode Island', () => {
  const html = page('terms');
  assert.match(html, /governed by the laws of Rhode Island,/);
  assert.match(html, /courts located in Rhode Island\./);
  assert.ok(!html.includes('[Governing law state]'));
});

test('the only blank left is the effective date, which is set on the day the pages go live', () => {
  assert.deepEqual(blanks(page('privacy')), ['Effective date']);
  assert.deepEqual(blanks(page('terms')), ['Effective date']);
  assert.deepEqual(blanks(page('refund')), ['Effective date']);
});

test('the founder approved how long we keep data: 90 days after access ends, 12 months for free plan requests', () => {
  assert.match(page('privacy'), /we keep your account and plan for 90 days, then delete them\./);
  assert.match(page('terms'), /we keep your account and plan for 90 days, then delete them\./);
  assert.match(page('privacy'), /Free Starter Opening Plan requests:<\/strong> we keep these for 12 months\./);
});

test('no em dash on the policy pages', () => {
  for (const name of ['privacy', 'terms', 'refund']) assert.ok(!page(name).includes('—'), name);
});
