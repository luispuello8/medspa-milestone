// Build 344: the family-time homepage (Shared Hub file Homepage-C-Family-Time.html, December 29, 2026), applied as given.
// These tests hold what must survive any later homepage package: the offer, Ruby's video files, the site's own top bar
// and links, and the wiring between the five questions and the two scripts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';

const at = file => new URL('../' + file, import.meta.url);
const read = file => readFileSync(at(file), 'utf8');
const home = read('public/luis.html'), call = read('public/luis-files/fit-call.js'), motion = read('public/luis-files/home.js'), css = read('public/luis-files/home.css');

test('the offer is the approved one', () => {
  for (const words of ['<strong>$1,200</strong> total', '<strong>3 payments of $400.</strong>', '12 private weekly check-ins', 'Your path through 47 modules', 'Medspa Milestone app · 12 months',
    'within 14 calendar days after your first paid session ends', 'Booking the free call won’t enroll you.', 'No card required.', '12 workbook pages and 4 completed examples.']) assert.ok(home.includes(words), words);
  assert.match(home, /<div class="promise" id="guarantee" tabindex="-1">/);
  assert.match(home, /<a href="#guarantee">14-day money-back guarantee<\/a>/);
  assert.match(home, /<a href="mailto:support@medspamilestone\.com">support@medspamilestone\.com<\/a>/);
});

test('Ruby’s video is on the page, waits for her tap, and its files are in the site', () => {
  assert.match(home, /<video controls playsinline preload="none" aria-label="[^"]+ Silent video\." poster="\/luis-files\/ruby-suite-poster\.jpg"><source type="video\/mp4" src="\/luis-files\/ruby-suite\.mp4"><source type="video\/webm" src="\/luis-files\/ruby-suite\.webm"><\/video>/);
  assert.match(home, /<button hidden class="start" type="button" aria-label="Play Ruby’s suite video, 13 seconds, silent">/);
  assert.match(home, /<script src="\/luis-files\/ruby-video\.js\?v=\d+" defer><\/script>/);
  for (const [file, least, most] of [['ruby-suite-poster.jpg', 20e3, 200e3], ['ruby-suite.mp4', 500e3, 4e6], ['ruby-suite.webm', 200e3, 4e6]]) {
    assert.ok(existsSync(at('public/luis-files/' + file)), file);
    const size = statSync(at('public/luis-files/' + file)).size; assert.ok(size > least && size < most, file + ' ' + size);
  }
  assert.match(read('public/luis-files/ruby-video.js'), /document\.querySelector\('#ruby video'\)/);
});

test('the site keeps its own top bar, links, analytics and link preview', () => {
  assert.match(home, /<nav class="site" aria-label="Site"><a href="\/guides" data-track="home-blog-top">Blog<\/a><a href="\/start" data-track="home-app-top">App<\/a><a href="\/pricing" data-track="home-pricing-top">Pricing<\/a><\/nav>/);
  assert.match(home, /<footer><div class="wrap"><span>© Medspa Milestone<\/span><nav aria-label="Footer"><a href="\/start" data-track="home-app">Explore the app<\/a><a href="\/guides">Blog<\/a><a href="\/pricing">Pricing<\/a>/);
  assert.match(home, /<script src="\/mm-analytics\.js\?v=\d+" data-site="[\w-]+" defer><\/script>/);
  assert.match(home, /<link rel="icon" href="\/favicon\.svg">/);
  assert.match(home, /<meta property="og:image" content="https:\/\/medspamilestone\.com\/luis-files\/luis-profile\.webp">/);
  assert.match(home, /<link rel="canonical" href="https:\/\/medspamilestone\.com\/luis">/);
  assert.doesNotMatch(home, /noindex/);
  assert.doesNotMatch(home.slice(home.indexOf('<body>')), /href="https:\/\/medspamilestone\.com\//);
  assert.match(css, /Build 340/); assert.match(css, /Build 344/);
});

test('the page asks for the new styles and scripts, so no phone keeps the old ones', () => {
  assert.match(home, /<link rel="stylesheet" href="\/luis-files\/home\.css\?v=4">/);
  assert.match(home, /<script src="\/luis-files\/fit-call\.js\?v=9" defer><\/script>/);
  assert.match(home, /<script src="\/luis-files\/home\.js\?v=3" defer><\/script>/);
});

test('each of the five questions has its reply, its coaching example and its place in the motion script', () => {
  const keys = [...home.matchAll(/<button class="choice" aria-pressed="(?:true|false)" aria-controls="plan" data-plan="(\w+)">/g)].map(m => m[1]);
  assert.deepEqual(keys, ['life', 'own', 'rent', 'post', 'cost']);
  for (const key of keys) {
    assert.equal(call.split('"' + key + '": [').length, 2, 'one reply for ' + key);
    assert.equal(call.split('"' + key + '": "').length, 2, 'one coaching example for ' + key);
    assert.match(motion, new RegExp('"' + key + '": \\d'), 'motion for ' + key);
  }
});

test('after a booking the new sections step aside too', () => {
  assert.match(call, /querySelectorAll\('\.hero, #fit-call, #ruby, #real-life, #inside, /);
  assert.match(home, /<section id="ruby" aria-labelledby="ruby-title">/);
  assert.match(home, /<section id="real-life" aria-labelledby="saturdays">/);
});

test('no long dashes in the homepage words', () => {
  for (const [name, text] of [['luis.html', home], ['fit-call.js', call], ['home.js', motion]]) assert.doesNotMatch(text, /\u2014/, name);
});

test('every picture, font and script the homepage names is in the site', () => {
  const named = new Set([...home.matchAll(/(?:src|href|poster)="(\/[^"#?]+\.[a-z0-9]+)(?:\?[^"]*)?"/g)].map(m => m[1]).concat([...css.matchAll(/url\((\/[^)]+)\)/g)].map(m => m[1])));
  assert.ok(named.size > 15, String(named.size));
  for (const file of named) assert.ok(existsSync(at('public' + file)), file);
});
