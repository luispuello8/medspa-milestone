// Build 343: the homepage calendar hides Calendly's own cookie notice (Luis, December 29, 2026). On a phone the notice
// covered the days. The direct link and the privacy page stay as they were.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('the embedded calendar hides Calendly’s cookie notice and keeps the brand colours', () => {
  assert.match(read('public/luis-files/fit-call.js'), /url: eventUrl \+ '\?primary_color=583146&background_color=fcf8f3&text_color=382630&hide_gdpr_banner=1',/);
});

test('the direct link on the page stays the plain public address of the event', () => {
  const html = read('public/luis.html');
  assert.match(html, /data-calendly-url="https:\/\/calendly\.com\/[\w-]+\/[\w-]+"/);
  assert.doesNotMatch(html, /hide_gdpr_banner/);
});

test('the homepage asks for the new calendar script, so no phone keeps the old one', () => {
  // Build 344 changed the script again (new questions), so the stamp is 9 or higher.
  assert.match(read('public/luis.html'), /<script src="\/luis-files\/fit-call\.js\?v=(?:9|[1-9]\d+)" defer><\/script>/);
});

test('the privacy page still says the calendar is Calendly’s', () => {
  assert.match(read('public/privacy.html'), /<strong>Calendly:<\/strong> runs the calendar for booking a call\. What you type there goes to Calendly\./);
});
