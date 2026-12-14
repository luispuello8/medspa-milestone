// Build 239 (December 12, 2026). ChatGPT's review of the Field Kit (docs/field-kit-237-qa-review.md, PR #104) and its
// workspace art and copy (PR #106), integrated by Claude.
// 1. The eight designs say what ChatGPT's reference says (design/field-kit/samples/reference-layouts.json).
// 2. A QR code is drawn on a light panel with four clear modules on every side.
// 3. Nothing is cut: a long name wraps, a long policy runs on, a long link breaks to the line, and words that do not
//    fit a card or a post are reported (pages.overflow) so the screen can ask her to shorten them.
// 4. A confirmation stands for the words as they were: the screen takes it back when those words change.
// 5. Today's cards use ChatGPT's four pictures and its lines for an empty place.
// The drawing is tested with a stand-in canvas that records what is drawn; real pixels are checked in a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import '../public/launch-pdf.js';
const require = createRequire(import.meta.url);
const FK = require('../public/field-kit/linen-layouts.js'), DRAW = require('../public/field-kit/linen-render.js');
const read = rel => readFileSync(new URL(rel, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const screen = read('../public/companion/field-kit.js'), render = read('../public/field-kit/linen-render.js'), page = read('../public/companion.html');

// A stand-in canvas. Every letter is half its font size wide, so line breaks are predictable.
const sizeOf = font => Number((/(\d+(?:\.\d+)?)px/.exec(font) || [0, 10])[1]);
function standIn() {
  return { createElement() {
    const calls = [], ctx = { font: '10px x', fillStyle: '', strokeStyle: '', lineWidth: 1, textAlign: 'left', textBaseline: '',
      scale() {}, strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fill() {}, arc() {}, ellipse() {}, drawImage() {},
      fillRect(x, y, w, h) { calls.push({ kind: 'rect', color: ctx.fillStyle, x, y, w, h }); },
      measureText(text) { return { width: String(text).length * sizeOf(ctx.font) * 0.5 }; },
      fillText(text, x, y) { calls.push({ kind: 'text', text: String(text), x, y, font: ctx.font, width: String(text).length * sizeOf(ctx.font) * 0.5 }); } };
    const canvas = { width: 0, height: 0, calls, getContext: () => ctx };
    ctx.canvas = canvas; return canvas;
  } };
}
async function draw(spec) {
  const had = Object.prototype.hasOwnProperty.call(globalThis, 'document'), was = globalThis.document;
  globalThis.document = standIn();
  try { return await DRAW.draw(spec, { scale: 1 }); } finally { if (had) globalThis.document = was; else delete globalThis.document; }
}
const texts = pages => pages.flatMap(c => c.calls.filter(x => x.kind === 'text'));
const words = (n, word = 'w') => Array.from({ length: n }, (_, i) => word + (i + 1)).join(' ');
const menu = [{ id: 'a', group: 'Facials', name: 'Signature facial', duration: '60 min', price: '$95' }];
const base = { practice: 'Skyn Haven', colors: [], menu, hours: [{ day: 'Monday', hours: '10 am to 5 pm' }], contact: 'hello@skynhaven.example', bookingUrl: 'https://book.skynhaven.example/visit',
  notice: '24 hours', bookingContact: 'hello@skynhaven.example', latePolicy: 'Ask us for our terms.', exceptionPolicy: 'Reach out.', giftValue: '$100', giftReference: '001', giftTerms: 'Ask us about our terms.',
  reviewUrl: 'https://reviews.skynhaven.example/share', instagramHandle: '@skynhaven.studio', instagramUrl: 'https://instagram.example/skynhaven.studio',
  eventDate: 'Saturday, January 16', eventTime: '11 am to 2 pm', eventLocation: '12 Garden Street', rsvp: 'hello@skynhaven.example', providerName: 'Alex Morgan', providerIntro: 'I created this space for you.' };
const all = { demo: true, termsReviewed: true, readyToAnnounce: true, confirmPricedRowsOnly: true };

test('the eight designs say what ChatGPT\'s reference says', () => {
  const ref = JSON.parse(read('../design/field-kit/samples/reference-layouts.json'));
  assert.equal(ref.designs.length, 8);
  for (const d of ref.designs) {
    const data = { ...base, providerName: d.id === 'meet-provider' ? d.title : base.providerName, instagramHandle: d.id === 'instagram-card' ? d.subtitle : base.instagramHandle };
    const s = FK.build(d.id, data, all);
    assert.equal(s.title, d.title, d.id + ' title');
    assert.deepEqual(DRAW.sizes[s.layout].pt, d.paper[0] === d.paper[1] ? [540, 540] : d.paper, d.id + ' paper');
    assert.equal(DRAW.tone(d.id), { ivory: 'ivory', rose: 'rose', burgundy: 'dark' }[d.bg], d.id + ' page colour');
    if (d.subtitle) assert.equal(s.subtitle, d.subtitle, d.id + ' line under the title');
    if (d.eyebrow) assert.equal(s.eyebrow, d.eyebrow, d.id + ' small line above');
    if (d.closing) assert.equal(s.closing, d.closing, d.id + ' closing');
    assert.equal(s.canExport, true, d.id + ' exports with its details');
  }
  // the welcome card follows the approved sample; hours can carry her booking link, and only a real one
  const welcome = FK.build('client-welcome', base, all);
  assert.equal(welcome.subtitle, 'Your moment starts here.'); assert.equal(welcome.closing, 'We look forward to caring for you.');
  assert.equal(FK.build('business-hours', base, all).closingLink, base.bookingUrl);
  assert.equal(FK.build('business-hours', { ...base, bookingUrl: 'not a link' }, all).closingLink, '');
  // the provider card has no invented title or credential: her name, her own line
  assert.deepEqual(FK.build('meet-provider', base, all).body, [['', base.providerIntro]]);
  // a handle she has not typed shows in plain words and blocks the file
  const blank = FK.build('instagram-card', { practice: 'Skyn Haven' }, {});
  assert.equal(blank.subtitle, '[@yourhandle]'); assert.equal(blank.canExport, false);
});

test('a QR code sits on a light panel with four clear modules on every side', async () => {
  for (const [id, key] of [['booking-qr', 'bookingUrl'], ['review-request', 'reviewUrl'], ['instagram-card', 'instagramUrl']]) {
    const s = FK.build(id, base, all), matrix = DRAW.qr(base[key]), n = matrix.length;
    const pages = await draw(s), rects = pages[0].calls.filter(x => x.kind === 'rect');
    const panel = rects.find(r => r.color === DRAW.theme.panel);
    assert.ok(panel, id + ' draws a panel'); assert.equal(panel.w, panel.h);
    const cell = panel.w / (n + 8);
    assert.ok(Number.isInteger(cell) && cell >= 8, id + ': whole pixels per module, large enough to scan (' + cell + ')');
    assert.ok(Number.isInteger(panel.x) && Number.isInteger(panel.y), 'the panel starts on a whole pixel');
    const dark = rects.filter(r => r.color === DRAW.theme.ink && r.w === cell && r.h === cell);
    assert.equal(dark.length, matrix.flat().filter(Boolean).length, id + ': one square per dark module');
    for (const r of dark) assert.ok(r.x >= panel.x + 4 * cell && r.x + cell <= panel.x + panel.w - 4 * cell && r.y >= panel.y + 4 * cell && r.y + cell <= panel.y + panel.h - 4 * cell, 'no module in the quiet zone');
    assert.ok(panel.x >= 120 && panel.x + panel.w <= DRAW.sizes.card.w - 120, 'the panel is on the card');
    assert.equal(pages.overflow, false);
  }
  // the encoder has no quiet zone of its own, which is why the drawing adds one; the length limit is unchanged
  assert.equal(DRAW.qr('https://studio.com/' + 'a'.repeat(120)), null);
  assert.match(render, /four clear modules on every side/);
});

test('nothing is cut: a long name wraps, a long policy runs on, a long link breaks to the line', async () => {
  const long = 'The Ultimate Glow Renewal Facial with Lymphatic Sculpting Massage and LED Light Therapy Finish and a Calming Mask';
  const menuPages = await draw(FK.build('service-menu', { ...base, menu: [{ ...menu[0], name: long }, ...menu] }, all));
  const drawn = texts(menuPages).map(t => t.text);
  assert.ok(!drawn.some(t => t.includes('…')), 'no name is shortened with three dots');
  for (const word of long.split(' ')) assert.ok(drawn.some(t => t.split(' ').includes(word)), 'the menu shows "' + word + '"');
  assert.ok(!render.includes("+ '…'") && !render.includes('"…"'), 'the renderer has no shortening');
  // a 420-word section: every word is on a page, over more than one page
  const policy = await draw(FK.build('cancellation-policy', { ...base, latePolicy: words(420) }, all));
  assert.ok(policy.length > 1, 'the policy runs on to another page');
  const seen = new Set(texts(policy).flatMap(t => t.text.split(' ')));
  for (let i = 1; i <= 420; i++) assert.ok(seen.has('w' + i), 'word ' + i + ' is drawn');
  assert.equal(policy.overflow, false, 'a document never reports overflow: it adds a page');
  for (const c of policy) for (const t of c.calls.filter(x => x.kind === 'text')) assert.ok(t.y < DRAW.sizes.document.h - 38, 'no line is drawn past the frame');
  // a link with no spaces, wider than the card, is broken into lines that fit; no letter is lost
  const link = 'https://book.skynhaven.example/' + 'abcdefghij'.repeat(9);
  const card = await draw(FK.build('business-contact', { ...base, bookingUrl: link }, all)), lines = texts(card);
  const room = DRAW.sizes.landscape.w - 240;
  for (const t of lines) assert.ok(t.width <= room + 0.01, 'a line fits the card: ' + t.text.slice(0, 30));
  assert.ok(lines.map(t => t.text).join('').includes(link.replace('https://', '')), 'the whole link is there');
});

test('words that do not fit a card or a post are reported, never drawn cut', async () => {
  const fits = async (id, data) => (await draw(FK.build(id, { ...base, ...data }, all))).overflow;
  assert.equal(await fits('meet-provider', {}), false);
  assert.equal(await fits('meet-provider', { providerIntro: words(400) }), true, 'a 400-word introduction does not fit a square post');
  assert.equal(await fits('gift-certificate', {}), false);
  assert.equal(await fits('gift-certificate', { giftTerms: words(600) }), true, '600 words of terms do not fit a 7 x 5 card');
  assert.equal(await fits('soft-opening', {}), false);
  assert.equal(await fits('soft-opening', { rsvp: words(300) }), true);
  assert.equal(await fits('client-welcome', {}), false);
  for (const d of FK.defs) assert.equal(await fits(d.id, {}), false, d.id + ' fits with everyday details');
  // smaller words are tried first, and never smaller than print can carry
  assert.match(render, /var sizes = \[27, 24, 21\], blocks, fits = false;/);
  assert.match(render, /var tries = \[\[30, 1\], \[26, 1\], \[23, 1\], \[23, 0\.8\]\], blocks, fits = false;/);
  const gift = await draw(FK.build('gift-certificate', { ...base, giftTerms: words(600) }, all));
  for (const t of texts(gift)) if (/^w\d/.test(t.text)) assert.ok(sizeOf(t.font) >= 19, 'her terms are never drawn under 19 px');
  // the screen: Save stays off, she is told, and the file is never made from words that do not fit
  assert.match(screen, /const TOO_LONG='This is too long to fit\. Shorten your words\.';/);
  assert.match(screen, /const ok=s\.canExport&&qrFits\(s\)&&!over, note=statusOf\(s,over\);/);
  assert.match(screen, /sheet\._over=pages\.overflow===true;/);
  assert.match(screen, /if\(pages\.overflow\)\{ui\.host\.toast\(TOO_LONG\);sheet\._saving=false;return;\}/);
  assert.ok(screen.indexOf('if(pages.overflow){') < screen.indexOf("if(format==='pdf')ui.host.saveFile("), 'checked before any file is saved');
});

test('a confirmation stands for the words as they were', () => {
  assert.match(screen, /const STANDS=\['termsReviewed','readyToAnnounce'\];/);
  // changing a detail takes the tick back in every piece that uses that detail, and in no other
  assert.match(screen, /return FK\(\)\.defs\.filter\(def=>def\.required\.includes\(field\)&&STANDS\.some\(k=>\(agreed\[def\.id\]\|\|\{\}\)\[k\]\)\)\.map\(def=>\{STANDS\.forEach\(k=>\{delete agreed\[def\.id\]\[k\];\}\);return def\.id;\}\);/);
  assert.match(screen, /if\(field==='practice'\)return \[\];/);
  assert.match(screen, /if\(unconfirm\(name\)\.includes\(id\)\)STANDS\.forEach\(k=>\{const box=sheet\.querySelector\('input\[type="checkbox"\]\[name="'\+k\+'"\]'\);if\(box\)box\.checked=false;\}\);/);
  const uses = key => FK.defs.filter(d => d.required.includes(key)).map(d => d.id);
  assert.deepEqual(uses('bookingUrl'), ['booking-qr', 'books-are-open'], 'her booking link is shared by these two pieces');
  assert.deepEqual(uses('giftTerms'), ['gift-certificate']); assert.deepEqual(uses('notice'), ['cancellation-policy']);
  // the layouts still wait for each confirmation
  assert.ok(FK.build('gift-certificate', base, {}).missing.includes('termsReviewed'));
  assert.ok(FK.build('cancellation-policy', base, {}).missing.includes('termsReviewed'));
  assert.ok(FK.build('books-are-open', base, {}).missing.includes('readyToAnnounce'));
  assert.ok(FK.build('soft-opening', base, {}).missing.includes('readyToAnnounce'));
  // a soft opening has an RSVP, not a booking link: its confirmation says so
  assert.ok(!FK.defs.find(d => d.id === 'soft-opening').required.includes('bookingUrl'));
  assert.match(screen, /const CHECK_FOR=\{'soft-opening':\{readyToAnnounce:'These details are right and I am ready to share this\.'\}\};/);
  // the sample and her own plan never share what was typed or ticked
  assert.match(screen, /if\(mode!==null&&mode!==now\)\{for\(const k of Object\.keys\(typed\)\)delete typed\[k\];for\(const k of Object\.keys\(agreed\)\)delete agreed\[k\];thumbs\.clear\(\);\}mode=now;/);
  assert.match(screen, /const dataOf=g=>\{own\(\);return FK\(\)\.project\(/);
});

test('the collection shows the real pages, drawn small by the same code that makes the file', () => {
  assert.match(screen, /pages=await DRAW\(\)\.draw\(s,\{logoUrl,scale:THUMB\/size\.w\}\);/);
  assert.match(screen, /data-fk-thumb="'\+esc\(def\.id\)\+'"/);
  assert.match(screen, /setTimeout\(fillThumbs,0\);/);
  assert.match(screen, /catch\(e\)\{continue;\}/, 'a tile that cannot be drawn keeps its plain card');
  const css = read('../public/companion/field-kit.css');
  assert.match(css, /#stage \.fk-spot\{[^}]*height:150px/); assert.match(css, /#stage \.fk-thumb\{[^}]*max-height:150px/);
  // still nothing saved and nothing sent
  assert.ok(!/localStorage|sessionStorage|indexedDB|host\.keep\(|fetch\(|XMLHttpRequest|sendBeacon/.test(screen + render));
  assert.equal((screen.match(/ui\.host\.change\(/g) || []).length, 1, 'the one write is still her practice name');
});

test('Today\'s cards use ChatGPT\'s pictures and its lines for an empty place', () => {
  const work = read('../public/companion/workspace.js'), css = read('../public/companion/workspace.css');
  for (const key of ['inventory', 'supplies', 'vendors', 'calendar']) {
    const rel = '../public/images/items/workspace-' + key + '.svg';
    assert.ok(existsSync(new URL(rel, import.meta.url)), rel);
    const svg = read(rel);
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 64 64"/);
    assert.ok(!/<script|href=|\son\w+=|<foreignObject|<image|url\(/i.test(svg), key + ' is a plain drawing');
  }
  assert.match(work, /const picture = key => '<img src="\/images\/items\/workspace-' \+ key \+ '\.svg" alt="" width="44" height="44" decoding="async">';/);
  assert.ok(!work.includes('<svg'), 'the old line icons are gone');
  // Build 273: the shared Inventory & Supplies card runs the full width; the two cards under it share their row's height.
  assert.match(css, /\.tw-grid\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\);gap:10px\}/, 'cards in one row share one height');
  assert.match(css, /\.tw-icon img\{display:block;width:100%;height:100%\}/);
  // ChatGPT's copy mapping, row by row. One word differs on purpose: the app says "vendors" since Build 238.
  const map = JSON.parse(read('../design/research/workspace-copy-mapping-238.json'));
  assert.equal(map.rows.length, 8);
  for (const row of map.rows) {
    const text = read('../' + row.file), line = row.proposed.replace('their suppliers and account links', 'their vendors and account links');
    assert.ok(text.includes(line), row.file + ' says: ' + line);
  }
  const today = read('../public/companion/today.js');
  for (const old of ["'None picked yet'", "'None yet'", "'Nothing this week'"]) assert.ok(!work.includes(old), old);
  for (const old of ['Nothing scheduled for this day.', '>Nothing scheduled<', 'No flexible tasks yet.']) assert.ok(!today.includes(old), old);
  assert.ok(!read('../public/companion/inventory.js').includes('Your supplies come from'));
  assert.ok(!read('../public/companion/today-drawers.js').includes('Your vendors come from'));
});

test('Build 239: the page loads the new files, plain words, and ChatGPT\'s research stays intake', () => {
  for (const src of ['/companion/field-kit.css', '/companion/workspace.css', '/field-kit/linen-layouts.js', '/field-kit/linen-render.js', '/companion/field-kit.js', '/companion/workspace.js', '/companion/today.js', '/companion/today-drawers.js', '/companion/inventory.js'])
    { const m = new RegExp(src.replace(/[.\/]/g, '\\$&') + '\\?v=(\\d+)').exec(page); assert.ok(m && +m[1] >= 239, src + ' is loaded fresh (239 or a later build)'); }
  for (const rel of ['../public/companion/field-kit.js', '../public/field-kit/linen-render.js', '../public/field-kit/linen-layouts.js', '../public/companion/workspace.js', '../public/companion/workspace.css', '../public/companion/field-kit.css'])
    assert.ok(!read(rel).includes('—'), rel + ' has an em dash');
  // the research ChatGPT delivered in PRs #104 to #113 is in the repo to be checked, and none of it is published yet
  for (const name of ['skin-script-brand-review', 'simple-body-brand-review', 'face-reality-brand-review', 'circadia-brand-review', 'is-clinical-brand-review', 'marini-brand-review', 'device-use-remaining-review', 'opening-binder-safety-records', 'christina-focus-correction'].map(n => n + '-2026-12-12.json')) {
    const hit = ['../design/research/' + name].filter(rel => existsSync(new URL(rel, import.meta.url)));
    assert.equal(hit.length, 1, name + ' is in design/research');
  }
  const manifest = JSON.parse(read('../release-manifest.json')), b239 = manifest.builds.find(b => b.build === 239);
  assert.ok(manifest.builds[0].build >= 239);
  assert.equal(b239.library, '2026-12-12.library.20'); assert.equal(b239.guide, '2026-12-12.guide.51'); assert.equal(b239.engine, '1.8.51');
});
