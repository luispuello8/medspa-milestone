// The Future Founders Club invitation, and "Luis asks" (Build 357). Needs the walk server, freshly started:
//   PORT=4357 node tests/browser/ask-server.mjs
// In a real browser: the opening question, the invitation under the box, an empty try, her email, the link in her
// inbox, her tap, the same link again. Then the layout at 320 and 1280 px and the keyboard.
// Run: PLAYWRIGHT_MODULE=<folder>/node_modules/playwright-core node tests/browser/club-357.cjs [origin] [folder for pictures]
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const origin = process.argv[2] || 'http://localhost:4357', shots = process.argv[3] || '';
const problems = [];
const ok = (cond, what) => { if (!cond) problems.push(what); console.log((cond ? 'ok   ' : 'FAIL ') + what); return cond; };
const json = async p => (await fetch(origin + p)).json();
// The human check, replaced for the walk: each form gets the token the walk server accepts for its own action.
const STUB = "window.turnstile={render:function(el,o){(window.__acts=window.__acts||[]).push(o.action);setTimeout(function(){o.callback(o.action==='club_join'?'walk-pass-club':'walk-pass')},80);return 'w'+window.__acts.length},reset:function(){},remove:function(){}};";
const EMAIL = 'nia@example.test', SLUG = 'how-many-facials-to-cover-suite-rent';
const watchdog = setTimeout(() => { console.log('FAIL the walk took too long'); process.exit(2); }, 240000);

(async () => {
  if ((await json('/__rows')).length) { console.log('Restart the walk server first: it already holds rows.'); process.exit(1); }
  const guide = origin + '/guides/' + SLUG;
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge' });
  const errors = [];
  async function open(width) {
    const mobile = width < 760;
    const ctx = await browser.newContext({ viewport: { width, height: mobile ? 780 : 900 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(width + ': ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/umami|favicon|Failed to load resource/i.test(m.text())) errors.push(width + ': ' + m.text()); });
    await page.route('https://challenges.cloudflare.com/**', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await page.route(/umami/, r => r.abort());
    return page;
  }
  const noSideways = async (page, what) => ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), what + ': no sideways scroll');
  const shot = async (target, name) => {
    if (!shots) return;
    const pg = target.page ? target.page() : target;
    await pg.addStyleTag({ content: '.g-top{position:static!important}' });
    await pg.waitForTimeout(400);
    await target.screenshot({ path: path.join(shots, name + '.png') });
  };
  const text = (page, sel) => page.locator(sel).innerText();

  /* ---------- on a phone ---------- */
  const page = await open(375);
  await page.goto(guide, { waitUntil: 'networkidle' });
  ok(await text(page, '.g-qb-eyebrow') === 'LUIS ASKS' || (await text(page, '.g-qb-eyebrow')).toLowerCase() === 'luis asks', 'the box opens with "Luis asks"');
  ok(await text(page, '#g-qb-title') === 'What rent are you looking at?', 'and his question for this guide');
  ok(await text(page, 'label[for=ask-q]') === 'Your answer or question' && await text(page, '#ask-form button[type=submit]') === 'Send it to Luis', 'she can answer or ask: the label and the button say so');
  const card = page.locator('#club');
  ok(await card.count() === 1, 'the invitation is on the guide');
  ok(await page.evaluate(() => document.getElementById('ask').getBoundingClientRect().bottom <= document.getElementById('club').getBoundingClientRect().top + 1), 'it sits under the question box');
  await card.scrollIntoViewIfNeeded();
  ok(await text(page, '#g-club-title') === 'The Future Founders Club', 'its name is "The Future Founders Club"');
  ok(/^For the woman who knows she wants something of her own, even if she hasn.t figured out how to get there yet\.$/.test(await text(page, '.g-club-text')), 'with Luis’s line under it');
  ok((await text(page, '.g-club-btn')).replace(/\s+/g, ' ').trim() === 'Join the Club →', 'the button says "Join the Club →"');
  const size = await page.evaluate(() => { const i = document.getElementById('club-email').getBoundingClientRect(), b = document.querySelector('.g-club-btn').getBoundingClientRect(); return { field: Math.round(i.height), button: Math.round(b.height), font: parseFloat(getComputedStyle(document.getElementById('club-email')).fontSize) }; });
  ok(size.field >= 48 && size.button >= 48 && size.font >= 16, 'the field and the button are big enough for a thumb, and the phone does not zoom in (' + JSON.stringify(size) + ')');
  ok(await page.evaluate(() => !window.turnstile), 'the human check is not loaded until she touches a form');
  await noSideways(page, '375 px');
  await shot(page.locator('#ask .g-qb-card'), '1 Luis asks - the question box');
  await shot(card, '2 The Club invitation');

  // An empty try.
  await page.locator('.g-club-btn').tap();
  ok(await text(page, '#club-status') === 'Check your email address.' && await page.evaluate(() => document.activeElement.id) === 'club-email', 'sending it empty asks for her email and puts her in the field');
  ok((await json('/__rows')).length === 0 && (await json('/__mail')).length === 0, 'nothing is saved or sent');
  // Her email.
  await page.locator('#club-email').fill(EMAIL);
  ok(await text(page, '#club-status') === '', 'typing clears the message');
  await page.locator('.g-club-btn').tap();
  await page.waitForFunction(() => !document.getElementById('club-done').hidden);
  ok(await text(page, '#club-done h3') === 'One more step.' && await page.locator('#club-form').isHidden(), 'after she joins: "One more step." and the form is gone');
  ok(await page.evaluate(() => document.activeElement.id) === 'club-done', 'and the screen reader is taken to that message');
  ok(JSON.stringify(await page.evaluate(() => window.__acts)) === '["club_join"]', 'the human check ran once, for the invitation only');
  await shot(card, '3 After she joins - one more step');
  let rows = await json('/__rows'), mail = await json('/__mail');
  ok(rows.length === 1 && rows[0].email === EMAIL && rows[0].name === '' && rows[0].question === '' && rows[0].status === 'pending' && rows[0].list_consent === 1 && rows[0].consent_at === null, 'one row: her email, no name, no question, not on the list yet');
  ok(mail.length === 1 && mail[0].to[0] === EMAIL && mail[0].subject === 'One tap to join The Future Founders Club', 'one email, to her');
  const link = (mail[0].text.match(/http\S+\/guides\/question#j=[a-f0-9]{64}/) || [])[0];
  ok(!!link, 'the email carries her link');

  // Her link.
  await page.goto(link, { waitUntil: 'networkidle' });
  ok(await text(page, '#qp-title') === 'Join the Club?' && await text(page, '#qp-yes') === 'Yes, add me', 'her link opens "Join the Club?" with the button "Yes, add me"');
  ok((await json('/__rows'))[0].status === 'pending', 'opening the page changes nothing');
  await shot(page.locator('.g-qp-card'), '4 Her link - Join the Club');
  await page.locator('#qp-yes').tap();
  await page.waitForFunction(() => document.getElementById('qp-title').textContent === 'You are in.');
  ok(await page.locator('#qp-back-link').getAttribute('href') === '/guides/' + SLUG + '#ask', 'after her tap: "You are in." and a way back to the guide');
  await shot(page.locator('.g-qp-card'), '5 After her tap - You are in');
  rows = await json('/__rows'); mail = await json('/__mail');
  ok(rows[0].status === 'confirmed' && rows[0].consent_at > 0 && rows[0].list_consent === 1, 'now she is on the list');
  ok(mail.length === 1, 'no email went to Luis, and no second email to her');
  // The same link again.
  await page.goto(origin + '/guides', { waitUntil: 'domcontentloaded' });
  await page.goto(link, { waitUntil: 'networkidle' });
  await page.locator('#qp-yes').tap();
  await page.waitForFunction(() => document.getElementById('qp-title').textContent === 'You are already in.');
  ok(true, 'tapping the same link again says "You are already in."');
  // A link that never was.
  await page.goto(origin + '/guides', { waitUntil: 'domcontentloaded' });
  await page.goto(origin + '/guides/question#j=' + 'f'.repeat(64), { waitUntil: 'networkidle' });
  await page.locator('#qp-yes').tap();
  await page.waitForFunction(() => document.getElementById('qp-title').textContent === 'This link does not work.');
  ok(/Join again at the end of any guide/.test(await text(page, '#qp-text')), 'a bad link says so, and tells her to join again on a guide');
  // The guide shows nothing of it.
  await page.goto(guide, { waitUntil: 'networkidle' });
  ok(await page.locator('.g-qb-list').count() === 0 && !(await page.content()).includes(EMAIL), 'the guide shows nothing of it, and never her email');

  /* ---------- small phone, computer, keyboard ---------- */
  const small = await open(320);
  await small.goto(guide, { waitUntil: 'networkidle' });
  await small.locator('#club').scrollIntoViewIfNeeded();
  await noSideways(small, '320 px');
  ok(await small.evaluate(() => { const c = document.querySelector('.g-club-card').getBoundingClientRect(), b = document.querySelector('.g-club-btn').getBoundingClientRect(); return b.left >= c.left && b.right <= c.right; }), '320 px: the button stays inside the card');
  const wide = await open(1280);
  await wide.goto(guide, { waitUntil: 'networkidle' });
  await wide.locator('#club').scrollIntoViewIfNeeded();
  await noSideways(wide, '1280 px');
  await wide.locator('#club-email').focus();
  const ring = await wide.evaluate(() => getComputedStyle(document.getElementById('club-email')).outlineStyle);
  await wide.keyboard.type('kay@example.test');
  await wide.keyboard.press('Tab');
  ok(await wide.evaluate(() => document.activeElement.className) === 'g-club-btn', 'the Tab key goes from her email to the button and skips the hidden field');
  ok(ring !== 'none', 'the field shows a ring when the keyboard is on it');
  await wide.keyboard.press('Enter');
  await wide.waitForFunction(() => !document.getElementById('club-done').hidden);
  ok((await json('/__rows')).length === 2, 'the Enter key sends it');
  await shot(wide.locator('#club'), '6 On a computer');

  ok(errors.length === 0, 'no script errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  clearTimeout(watchdog);
  console.log(problems.length ? '\nThe Club invitation: ' + problems.length + ' problem(s).' : '\nThe Club invitation: the walk passed.');
  process.exit(problems.length ? 1 : 0);
})().catch(e => { console.log('FAIL the walk stopped: ' + e.message); process.exit(1); });
