// "Ask Luis a question" browser walk (Build 351). Needs the walk server, freshly started:
//   PORT=4351 node tests/browser/ask-server.mjs
// It goes through the whole path in a real browser at 375 px: the box, the checks, her email link, her tap, Luis's
// answer, the question on the guide, hiding it, leaving the club. Then the layout at 320 and 1280 px and the keyboard.
// Run: PLAYWRIGHT_MODULE=<folder>/node_modules/playwright-core node tests/browser/guide-questions-351.cjs [origin] [folder for pictures]
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const origin = process.argv[2] || 'http://localhost:4351', shots = process.argv[3] || '';
const problems = [];
const ok = (cond, what) => { if (!cond) problems.push(what); console.log((cond ? 'ok   ' : 'FAIL ') + what); return cond; };
const json = async p => (await fetch(origin + p)).json();
// The human check, replaced for the walk: it answers with the token the walk server accepts and counts how often it ran.
const STUB = "window.turnstile={render:function(el,o){window.__ts=(window.__ts||0)+1;window.__tsOpts=o;setTimeout(function(){o.callback(o.action==='club_join'?'walk-pass-club':'walk-pass')},80);return 'w1'},reset:function(){},remove:function(){}};";
const QUESTION = 'Can I tour suites before I have my LLC?', EMAIL = 'maya@example.test';
const ANSWER = 'Yes. Tour first. It costs nothing to look, and you learn what rent really is in your town.\n\nBring the 15 questions from this guide with you.';

(async () => {
  if ((await json('/__rows')).length) { console.log('Restart the walk server first: it already holds questions.'); process.exit(1); }
  const feed = await json('/guides/feed.json');
  const slug = feed.guides[0].slug, guide = origin + '/guides/' + slug;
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
  // For a picture, the bar that sticks to the top is laid flat so it does not cover the part being pictured.
  const shot = async (target, name, whole) => {
    if (!shots) return;
    const pg = target.page ? target.page() : target;
    await pg.addStyleTag({ content: '.g-top{position:static!important}' });
    await pg.waitForTimeout(500);
    await target.screenshot({ path: path.join(shots, name + '.png'), ...(whole ? { fullPage: true } : {}) });
  };
  const press = (page, sel) => page.locator(sel).tap();
  const text = (page, sel) => page.locator(sel).innerText();

  /* ---------- the whole path on a phone ---------- */
  const page = await open(375);
  await page.goto(guide, { waitUntil: 'networkidle' });
  const box = page.locator('#ask');
  ok(await box.count() === 1, 'the box is on the guide');
  await box.scrollIntoViewIfNeeded();
  ok(await page.evaluate(() => !window.turnstile), 'the human check is not loaded until she touches the form');
  ok(await page.locator('#ask-join').isChecked() === false, 'the club box starts empty');
  ok(/Tell me below, or ask me your own question/.test(await text(page, '.g-qb-sub')) && await page.locator('.g-qb-list').count() === 0, 'an empty guide opens with Luis’s own question and shows no made-up one (Build 357)');
  ok(await page.locator('.g-qb-qa').count() === 0, 'no questions listed yet');
  const m = await page.evaluate(() => {
    const px = id => parseFloat(getComputedStyle(document.getElementById(id)).fontSize), box = sel => document.querySelector(sel).getBoundingClientRect();
    return { fonts: ['ask-q', 'ask-name', 'ask-email'].map(px), btn: box('#ask-form button[type=submit]').height, tick: box('.g-qb-tick').height, trapLeft: box('#ask-note2').left, order: [...document.querySelectorAll('.g-article > *')].map(e => e.id || e.className.split(' ')[0]) };
  });
  ok(m.fonts.every(f => f >= 16), 'the fields use 16 px text, so an iPhone does not zoom in (' + m.fonts.join(', ') + ')');
  ok(m.btn >= 48 && m.tick >= 40, 'the button and the tick row are big enough to tap (' + Math.round(m.btn) + ' and ' + Math.round(m.tick) + ' px)');
  ok(m.trapLeft < -1000, 'the hidden field is off the screen');
  ok(m.order.indexOf('ask') === m.order.indexOf('g-layout') + 1 && m.order.indexOf('club') === m.order.indexOf('ask') + 1 && m.order.indexOf('sources') === m.order.indexOf('club') + 1, 'the box sits after the words, then the Club invitation (Build 357), then the sources');
  await noSideways(page, 'guide with the box, 375');
  await shot(box, '1 the box at the end of a post');

  await press(page, '#ask-form button[type=submit]');
  ok(await text(page, '#ask-status') === 'Write a full sentence.' && await page.evaluate(() => document.activeElement.id) === 'ask-q', 'sending it empty asks for the question and puts her in that field');
  await page.fill('#ask-q', 'Is this good https://spam.test');
  await press(page, '#ask-form button[type=submit]');
  ok(await text(page, '#ask-status') === 'Please ask without links.', 'a link is refused before anything is sent');
  await page.fill('#ask-q', QUESTION);
  await press(page, '#ask-form button[type=submit]');
  ok(await text(page, '#ask-status') === 'Add your first name.', 'then the first name');
  await page.fill('#ask-name', 'Maya');
  await page.fill('#ask-email', 'maya@');
  await press(page, '#ask-form button[type=submit]');
  ok(await text(page, '#ask-status') === 'Check your email address.', 'then the email');
  ok((await json('/__mail')).length === 0 && (await json('/__rows')).length === 0, 'nothing was sent or saved by those tries');
  await page.fill('#ask-email', EMAIL);
  ok(await text(page, '#ask-status') === '', 'the error goes away when she types again');
  await page.locator('#ask-join').check();
  await shot(box, '2 filled in');
  await press(page, '#ask-form button[type=submit]');
  await page.locator('#ask-done').waitFor({ state: 'visible' });
  ok(/One more step/.test(await text(page, '#ask-done')) && await page.locator('#ask-form').isHidden() && await page.locator('#g-qb-title').isHidden(), 'after sending the card shows only "One more step"');
  const ts = await page.evaluate(() => ({ n: window.__ts, action: window.__tsOpts.action, look: window.__tsOpts.appearance, key: window.__tsOpts.sitekey }));
  ok(ts.n === 1 && ts.action === 'guide_question' && ts.look === 'interaction-only' && ts.key === 'walk-site-key', 'the human check ran once, silently, under its own name');
  await shot(box, '3 one more step');

  let mail = await json('/__mail');
  ok(mail.length === 1 && mail[0].to[0] === EMAIL && mail[0].text.includes(QUESTION), 'one email went to her, with her question in it');
  const confirmLink = (mail[0].text.match(/http:\/\/\S+\/guides\/question#c=[a-f0-9]{64}/) || [])[0];
  ok(!!confirmLink, 'and the link to confirm it');
  await page.goto(guide, { waitUntil: 'networkidle' });
  ok(!(await page.content()).includes(QUESTION), 'her question is not on the guide yet');

  await page.goto(confirmLink, { waitUntil: 'networkidle' });
  await page.locator('#qp-yes').waitFor({ state: 'visible' });
  ok(await text(page, '#qp-title') === 'Send it to Luis?', 'her link opens "Send it to Luis?"');
  ok((await json('/__mail')).length === 1 && (await json('/__rows'))[0].status === 'pending', 'opening the link changes nothing');
  ok(await page.evaluate(() => !document.querySelector('script[src*="mm-analytics"]')), 'no visitor counting on this page');
  await noSideways(page, 'confirm page, 375');
  await shot(page.locator('.g-qp-card'), '4 her link opens this');
  await press(page, '#qp-yes');
  await page.waitForFunction(() => document.getElementById('qp-title').textContent === 'Sent. Thank you.');
  ok(await page.locator('#qp-back-link').getAttribute('href') === '/guides/' + slug + '#ask', 'after her tap: "Sent. Thank you." and a way back to the guide');
  await shot(page.locator('.g-qp-card'), '5 sent');
  mail = await json('/__mail');
  ok(mail.length === 2 && mail[1].to[0] === 'inbox@ask.walk' && mail[1].replyTo === EMAIL, 'now Luis gets one email at the support inbox, and a reply goes to her');
  await page.goto(confirmLink.replace('#c=', '?again=1#c='), { waitUntil: 'networkidle' });
  await page.locator('#qp-yes').waitFor({ state: 'visible' });
  await press(page, '#qp-yes');
  await page.waitForFunction(() => document.getElementById('qp-title').textContent === 'You already sent this one.');
  ok((await json('/__mail')).length === 2, 'a second tap sends nothing more');
  await page.goto(guide, { waitUntil: 'networkidle' });
  ok(!(await page.content()).includes(QUESTION), 'confirmed but not answered: still not on the guide');

  /* ---------- Luis's side ---------- */
  const reviewLink = (mail[1].text.match(/http:\/\/\S+\/guides\/question#r=[a-f0-9]{64}/) || [])[0];
  await page.goto(reviewLink, { waitUntil: 'networkidle' });
  await page.locator('#qr-post').waitFor({ state: 'visible' });
  ok(await text(page, '#qp-title') === 'Maya asked you a question.' && await text(page, '#qr-question') === QUESTION && await text(page, '#qr-email') === EMAIL && await text(page, '#qr-join') === 'Yes, asked to join', 'Luis sees the question, her email and that she asked to join the club');
  await press(page, '#qr-post');
  ok(await text(page, '#qp-status') === 'Write your answer first.', 'an empty answer is not posted');
  await page.fill('#qr-answer', ANSWER);
  await noSideways(page, 'answer page, 375');
  await shot(page.locator('.g-qp-card'), '6 Luis writes the answer');
  await press(page, '#qr-post');
  await page.waitForFunction(() => document.getElementById('qp-title').textContent === 'Your answer is on the guide.');
  ok(await text(page, '#qr-post') === 'Update my answer' && /Maya got your answer by email/.test(await text(page, '#qp-text')), 'after posting: "Your answer is on the guide" and she got it by email');
  ok(await page.evaluate(() => window.scrollY) === 0, 'and the page is back at the top, where it says so');
  await shot(page.locator('.g-qp-card'), '7 posted');
  mail = await json('/__mail');
  ok(mail.length === 3 && mail[2].to[0] === EMAIL && mail[2].subject === 'Luis answered your question' && mail[2].text.includes('Tour first'), 'she gets the answer by email, once');

  await page.goto(guide, { waitUntil: 'networkidle' });
  const qa = page.locator('.g-qb-qa');
  ok(await qa.count() === 1 && /Maya asked/.test(await qa.innerText()) && (await qa.innerText()).includes(QUESTION) && /Tour first/.test(await qa.innerText()) && /Bring the 15 questions/.test(await qa.innerText()), 'the guide now shows her first name, her question and the answer');
  ok(await qa.locator('.g-qb-a p').count() === 3, 'the answer keeps its two paragraphs');
  ok(!(await page.content()).includes(EMAIL), 'her email is nowhere on the page');
  ok(!/Be the first to ask/.test(await text(page, '.g-qb-sub')), 'and the box no longer says "Be the first to ask"');
  await noSideways(page, 'guide with an answered question, 375');
  await page.locator('#ask').scrollIntoViewIfNeeded();
  await shot(page.locator('#ask'), '8 on the post - question and answer');

  await page.goto(reviewLink, { waitUntil: 'networkidle' });
  await page.locator('#qr-hide').waitFor({ state: 'visible' });
  ok(await page.inputValue('#qr-answer') === ANSWER, 'Luis can open the link again and the answer is there');
  await press(page, '#qr-hide');
  await page.waitForFunction(() => document.getElementById('qp-title').textContent === 'This question is hidden.');
  const hiddenPage = await open(375);
  await hiddenPage.goto(guide, { waitUntil: 'networkidle' });
  ok(await hiddenPage.locator('.g-qb-qa').count() === 0, '"Don\'t show this question" takes it off the guide');
  await hiddenPage.context().close();
  await press(page, '#qr-post');
  await page.waitForFunction(() => document.getElementById('qp-title').textContent === 'Your answer is on the guide.');
  ok((await json('/__mail')).length === 3 && (await json('/__rows'))[0].status === 'published', 'posting again shows it again and sends no second email');

  /* ---------- leaving the club ---------- */
  ok((await json('/__rows'))[0].list_consent === 1 && (await json('/__rows'))[0].consent_at > 0, 'she is on the club list, from her own tap');
  const leave = (mail[2].html.match(/http:\/\/[^"\s]+\/unsubscribe#t=[a-f0-9]{64}/) || [])[0];
  ok(!!leave, 'the answer email has a link to leave the club');
  await page.goto(leave, { waitUntil: 'networkidle' });
  ok((await json('/__rows'))[0].list_consent === 1, 'opening that link changes nothing');
  await press(page, '#stop');
  await page.locator('#done').waitFor({ state: 'visible' });
  const row = (await json('/__rows'))[0];
  ok(row.list_consent === 0 && row.unsubscribed_at > 0 && row.status === 'published', 'one tap takes her off the list, and her question stays up');

  /* ---------- a link that is wrong ---------- */
  for (const tail of ['', '#c=nope', '#c=' + 'a'.repeat(64)]) {
    const p = await open(375);
    await p.goto(origin + '/guides/question' + tail, { waitUntil: 'networkidle' });
    if (tail.length > 10) { await p.locator('#qp-yes').waitFor({ state: 'visible' }); await press(p, '#qp-yes'); }
    await p.waitForFunction(() => document.getElementById('qp-title').textContent === 'This link does not work.');
    ok(await p.locator('#qp-back-link').getAttribute('href') === '/guides', 'a wrong link (' + (tail.slice(0, 8) || 'no token') + ') says so and leads to the blog');
    await p.context().close();
  }
  await page.context().close();

  /* ---------- small phone and desktop ---------- */
  for (const width of [320, 1280]) {
    const p = await open(width);
    await p.goto(guide, { waitUntil: 'networkidle' });
    await p.locator('#ask').scrollIntoViewIfNeeded();
    await noSideways(p, 'guide, ' + width);
    const g = await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(); return { card: r('.g-qb-card'), body: r('.g-body'), qa: r('.g-qb-qa'), src: r('.g-sources h2') }; });
    ok(g.card.width >= 280 && g.qa.width >= 280, 'the box and the answer are wide enough to read at ' + width + ' (' + Math.round(g.card.width) + ' px)');
    if (width === 1280) {
      ok(Math.abs(g.card.left - g.body.left) <= 2 && Math.abs(g.card.left - g.src.left) <= 2, 'on a wide screen the box lines up with the text column');
      await p.focus('#ask-q');
      const stops = [];
      for (let i = 0; i < 4; i++) { await p.keyboard.press('Tab'); stops.push(await p.evaluate(() => document.activeElement.id || document.activeElement.textContent.trim())); }
      ok(stops.join(' > ') === 'ask-name > ask-email > ask-join > Send it to Luis', 'the Tab key goes field by field and skips the hidden one (' + stops.join(' > ') + ')');
      await p.locator('#ask').scrollIntoViewIfNeeded();
      await shot(p.locator('#ask'), '9 on a computer');
    }
    await p.goto(origin + '/guides/question#r=' + 'b'.repeat(64), { waitUntil: 'networkidle' });
    await p.waitForFunction(() => document.getElementById('qp-title').textContent === 'This link does not work.');
    await noSideways(p, 'link page, ' + width);
    await p.context().close();
  }

  ok(errors.length === 0, 'no script errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
  console.log(problems.length ? '\n' + problems.length + ' problem(s):\n- ' + problems.join('\n- ') : '\nAsk Luis a question: the walk passed.');
  process.exit(problems.length ? 1 : 0);
})().catch(e => { console.error('walk crashed:', e.message); process.exit(1); });
