import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../server/plan-worker.mjs';
import { GUIDES } from '../server/guides-data.mjs';
import { SITE, isLive } from '../server/guides-core.mjs';
import { handleGuides } from '../server/guides.mjs';
import { renderQuestionConfirmEmail, renderQuestionNotifyEmail, renderQuestionAnswerEmail } from '../server/sales-email.mjs';
import { backend, origin } from './fixtures/practice-backend.mjs';

/* Build 351: "Ask Luis a question" at the end of every guide. A question shows only after the reader's own tap from
   their inbox and Luis's answer. The email is never printed. */
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const live = GUIDES.articles.filter(a => isLive(a, Date.now()));
const GUIDE = live[0], INBOX = 'inbox@studio.test';
const DAY = 86400000;

function setup(t, { action = 'guide_question' } = {}) {
  const b = backend(t), sent = [], state = { mail: true };
  globalThis.fetch.mock.mockImplementation(async (url, init) => {
    if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      const ok = new URLSearchParams(init.body).get('response') === 'good';
      return Response.json({ success: ok, hostname: new URL(origin).hostname, action });
    }
    assert.equal(url, 'https://api.resend.com/emails');
    if (!state.mail) return new Response('down', { status: 500 });
    sent.push(JSON.parse(init.body));
    return Response.json({ id: 'local' });
  });
  b.env.SUPPORT_EMAIL = INBOX;
  let n = 0;
  // Every call comes from its own network unless a test names one, so the hourly limit is tested on purpose only.
  const api = (path, body, { ip, headers = {}, method = 'POST' } = {}) => worker.fetch(new Request(origin + '/api/guide-questions' + path,
    { method, headers: { Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': ip || '10.0.0.' + (++n), ...headers }, body: method === 'POST' ? JSON.stringify(body) : undefined }), b.env, {});
  const page = async path => { const r = await worker.fetch(new Request(origin + path), b.env, {}); return { status: r.status, html: await r.text(), cache: r.headers.get('Cache-Control') }; };
  const rows = () => b.db.prepare('SELECT * FROM guide_questions ORDER BY created_at').all();
  const token = (mail, kind) => (mail.text.match(new RegExp('/guides/question#' + kind + '=([a-f0-9]{64})')) || [])[1];
  return { ...b, sent, state, api, page, rows, token };
}
const q = (extra = {}) => ({ slug: GUIDE.slug, question: 'Can I tour suites before I have my LLC?', name: 'Maya', email: 'maya@example.test', join: false, website: '', token: 'good', src: 'reel01', ...extra });
/* Ask, confirm and answer one question. Returns the three emails' tokens. */
async function through(s, extra = {}, answer = 'Yes. Tour first. It costs nothing to look.') {
  const before = s.sent.length;
  assert.equal((await s.api('', q(extra))).status, 202);
  const c = s.token(s.sent[before], 'c');
  assert.equal((await s.api('/confirm', { token: c })).status, 200);
  const r = s.token(s.sent[before + 1], 'r');
  const done = await s.api('/review', { token: r, action: 'publish', answer });
  assert.equal(done.status, 200);
  return { c, r, done: await done.json() };
}

test('there is a guide to ask on', () => { assert.ok(GUIDE, 'at least one guide is live'); });

test('a question shows on a guide only after her tap and Luis\'s answer', async t => {
  const s = setup(t), path = '/guides/' + GUIDE.slug;
  const asked = await s.api('', q());
  assert.equal(asked.status, 202, await asked.clone().text());
  assert.equal(s.sent.length, 1);
  assert.deepEqual(s.sent[0].to, ['maya@example.test']);
  assert.match(s.sent[0].subject, /One tap to send your question/);
  assert.match(s.sent[0].text, /Can I tour suites before I have my LLC\?/);
  const c = s.token(s.sent[0], 'c');
  assert.ok(c, 'the email carries the confirm link');
  assert.equal(s.rows()[0].status, 'pending');
  assert.notEqual(s.rows()[0].confirm_hash, c, 'the token is stored hashed');
  assert.doesNotMatch((await s.page(path)).html, /Can I tour suites/, 'not confirmed: not shown');

  const confirmed = await s.api('/confirm', { token: c });
  assert.equal(confirmed.status, 200);
  assert.deepEqual(await confirmed.json(), { ok: true, headline: GUIDE.headline, link: path });
  assert.equal(s.rows()[0].status, 'confirmed');
  assert.equal(s.sent.length, 2);
  assert.deepEqual(s.sent[1].to, [INBOX], 'the question goes to the support inbox');
  assert.equal(s.sent[1].reply_to, 'maya@example.test', 'a reply from the inbox goes to her');
  assert.match(s.sent[1].text, /Maya asked a question/);
  const r = s.token(s.sent[1], 'r');
  assert.ok(r);
  assert.doesNotMatch((await s.page(path)).html, /Can I tour suites/, 'confirmed but not answered: not shown');

  const loaded = await (await s.api('/review', { token: r, action: 'load' })).json();
  assert.equal(loaded.name, 'Maya'); assert.equal(loaded.email, 'maya@example.test'); assert.equal(loaded.status, 'confirmed'); assert.equal(loaded.join, false);
  assert.equal((await s.api('/review', { token: r, action: 'publish', answer: ' ' })).status, 400, 'an empty answer is not posted');
  const posted = await s.api('/review', { token: r, action: 'publish', answer: 'Yes. Tour first.\n\n\n\nIt costs nothing to look.' });
  const body = await posted.json();
  assert.equal(posted.status, 200); assert.equal(body.status, 'published'); assert.equal(body.mailed, true);
  assert.equal(s.sent.length, 3);
  assert.deepEqual(s.sent[2].to, ['maya@example.test']);
  assert.match(s.sent[2].subject, /Luis answered your question/);
  assert.match(s.sent[2].html, /Yes\. Tour first\.<br><br>It costs nothing to look\./, 'the answer keeps its paragraphs in the email');
  assert.doesNotMatch(s.sent[2].text, /unsubscribe#t=/, 'she did not join the club: nothing to leave');

  const shown = await s.page(path);
  assert.equal(shown.status, 200);
  assert.match(shown.html, /Questions from readers/);
  assert.match(shown.html, /<p class="g-qb-who">Maya asked<\/p><p class="g-qb-q">Can I tour suites before I have my LLC\?<\/p>/);
  assert.match(shown.html, /Luis answered<\/p><p>Yes\. Tour first\.<\/p><p>It costs nothing to look\.<\/p>/);
  assert.doesNotMatch(shown.html, /maya@example\.test/i, 'her email is never on the page');
  const data = JSON.parse(shown.html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'].find(x => x['@type'] === 'FAQPage');
  if ((GUIDE.faq || []).length) assert.equal(data.mainEntity.at(-1).name, 'Can I tour suites before I have my LLC?', 'an answered question joins the FAQ data');

  // A later edit changes the guide and sends nothing more.
  assert.equal((await s.api('/review', { token: r, action: 'publish', answer: 'Yes, and bring the 15 questions.' })).status, 200);
  assert.equal(s.sent.length, 3);
  assert.match((await s.page(path)).html, /Yes, and bring the 15 questions\./);
  // Luis can take it down, and put it back.
  assert.equal((await (await s.api('/review', { token: r, action: 'hide' })).json()).status, 'hidden');
  assert.doesNotMatch((await s.page(path)).html, /Can I tour suites/);
  assert.equal((await s.api('/review', { token: r, action: 'publish', answer: 'Back again.' })).status, 200);
  assert.match((await s.page(path)).html, /Back again\./);
  assert.equal(s.sent.length, 3);
});

test('the links from the emails are checked, and opening one changes nothing', async t => {
  const s = setup(t);
  await s.api('', q());
  const c = s.token(s.sent[0], 'c');
  assert.equal((await s.api('/confirm', { token: c }, { method: 'GET' })).status, 405, 'a link scanner that opens pages cannot confirm');
  assert.equal(s.rows()[0].status, 'pending');
  assert.equal((await s.api('/confirm', { token: 'nope' })).status, 400);
  assert.equal((await s.api('/confirm', { token: 'a'.repeat(64) })).status, 404);
  assert.equal((await s.api('/review', { token: c, action: 'load' })).status, 404, 'her link is not Luis\'s link');
  assert.equal((await s.api('/review', { token: 'b'.repeat(64), action: 'publish', answer: 'Hi there' })).status, 404);
  assert.equal((await s.api('/nothing', {})).status, 404);
  assert.equal((await s.api('/confirm', { token: c }, { headers: { Origin: 'https://evil.test' } })).status, 403);
  assert.equal((await s.api('/confirm', { token: c })).status, 200);
  const again = await (await s.api('/confirm', { token: c })).json();
  assert.equal(again.already, true, 'a second tap is fine and sends nothing');
  assert.equal(s.sent.length, 2);
  const r = s.token(s.sent[1], 'r');
  assert.equal((await s.api('/review', { token: r, action: 'dance' })).status, 400);
  assert.equal((await s.api('/review', { token: r, action: 'publish', answer: 'x'.repeat(1501) })).status, 400);

  // A link older than 7 days no longer confirms.
  await s.api('', q({ email: 'late@example.test' }));
  const late = s.token(s.sent[2], 'c');
  s.db.prepare("UPDATE guide_questions SET created_at=? WHERE email='late@example.test'").run(Date.now() - 8 * DAY);
  assert.equal((await s.api('/confirm', { token: late })).status, 404, 'too old to confirm');
  assert.equal(s.rows().filter(x => x.email === 'late@example.test').length, 0, 'never confirmed: deleted once it is a week old');
});

test('the locks: a real person, real words, and a limit', async t => {
  const s = setup(t);
  const refuse = async (extra, status, field, opts) => {
    const r = await s.api('', q(extra), opts), body = await r.json();
    assert.equal(r.status, status, JSON.stringify(extra) + ' ' + JSON.stringify(body));
    if (field) assert.equal(body.field, field);
  };
  await refuse({}, 403, null, { headers: { Origin: 'https://evil.test' } });
  await refuse({ token: 'bad' }, 403);
  await refuse({ token: '' }, 403);
  await refuse({ question: 'Hi?' }, 400, 'question');
  await refuse({ question: 'x'.repeat(601) }, 400, 'question');
  await refuse({ question: 'Is this good https://spam.test/buy' }, 400, 'question');
  await refuse({ question: 'See www.spam.test for a good deal' }, 400, 'question');
  await refuse({ question: 'Go to spam-deals.com for a good deal' }, 400, 'question');
  await refuse({ question: 'Can I <script>alert(1)</script> here?' }, 400, 'question');
  await refuse({ name: '' }, 400, 'name');
  await refuse({ name: 'http://x.test' }, 400, 'name');
  await refuse({ name: 'Visit spam.com' }, 400, 'name');
  await refuse({ name: '<b>Maya</b>' }, 400, 'name');
  await refuse({ name: 'M'.repeat(41) }, 400, 'name');
  await refuse({ email: 'maya@' }, 400, 'email');
  await refuse({ slug: 'no-such-guide' }, 404);
  await refuse({ slug: 'question' }, 404);
  const draft = GUIDES.articles.find(a => a.status === 'draft');
  if (draft) await refuse({ slug: draft.slug }, 404);
  assert.equal(s.rows().length, 0, 'nothing refused was saved');
  assert.equal(s.sent.length, 0, 'and no email went out');

  // The hidden field: a person never sees it. A filled one looks accepted and goes nowhere.
  const trapped = await s.api('', q({ website: 'https://spam.test' }));
  assert.equal(trapped.status, 202);
  assert.equal(s.rows().length, 0); assert.equal(s.sent.length, 0);

  // A name with an accent, an apostrophe or two parts is a name.
  for (const [i, name] of ['Zoë', "D'Andra", 'Mary Ann', 'Ana-Lucía', 'Mary J.'].entries()) assert.equal((await s.api('', q({ name, email: 'n' + i + '@example.test' }))).status, 202, name);
  // Plain words with a period in them are not links.
  assert.equal((await s.api('', q({ email: 'words@example.test', question: 'My rent is $1,300.50 a month. Is that o.k. for a first suite?' }))).status, 202);
});

test('the wrong check does not open the door', async t => {
  const s = setup(t, { action: 'mini_plan' });
  assert.equal((await s.api('', q())).status, 403, 'a pass earned on another form is refused');
  assert.equal(s.rows().length, 0);
});

test('one network and one address can only send a few', async t => {
  const s = setup(t);
  for (let i = 0; i < 8; i++) assert.equal((await s.api('', q({ email: 'a' + i + '@example.test' }), { ip: '10.9.9.9' })).status, 202, 'try ' + (i + 1));
  assert.equal((await s.api('', q({ email: 'a9@example.test' }), { ip: '10.9.9.9' })).status, 429, 'the ninth in an hour waits');
  // The same address again within a minute waits for its email.
  assert.equal((await s.api('', q({ email: 'a0@example.test', question: 'And what about my EIN, do I need it?' }))).status, 429);
  // Five a day for one address.
  s.db.prepare("UPDATE guide_questions SET created_at=created_at-? WHERE email='a0@example.test'").run(120000);
  for (let i = 0; i < 4; i++) {
    assert.equal((await s.api('', q({ email: 'a0@example.test', question: 'Question number ' + i + ' about my suite?' }))).status, 202);
    s.db.prepare("UPDATE guide_questions SET created_at=created_at-? WHERE email='a0@example.test'").run(120000);
  }
  assert.equal((await s.api('', q({ email: 'A0@Example.test', question: 'One more question about my suite?' }))).status, 429, 'the sixth in a day waits, whatever the capitals');
});

test('an email that cannot be sent never strands a question', async t => {
  const s = setup(t);
  s.state.mail = false;
  assert.equal((await s.api('', q())).status, 502);
  assert.equal(s.rows().length, 0, 'no email, no saved question: she can try again');
  s.state.mail = true;
  await s.api('', q());
  const c = s.token(s.sent[0], 'c');
  s.state.mail = false;
  assert.equal((await s.api('/confirm', { token: c })).status, 502);
  assert.equal(s.rows()[0].status, 'pending', 'Luis was not told, so her tap still counts later');
  s.state.mail = true;
  assert.equal((await s.api('/confirm', { token: c })).status, 200);
  const r = s.token(s.sent[1], 'r');
  s.state.mail = false;
  const posted = await (await s.api('/review', { token: r, action: 'publish', answer: 'Here is my answer.' })).json();
  assert.equal(posted.status, 'published'); assert.equal(posted.mailed, false, 'the page says the email did not go');
  s.state.mail = true;
  assert.equal((await (await s.api('/review', { token: r, action: 'publish', answer: 'Here is my answer.' })).json()).mailed, true);
  assert.equal(s.sent.filter(m => /Luis answered/.test(m.subject)).length, 1);
});

test('what a reader types is printed as text, never as code', async t => {
  const s = setup(t);
  await through(s, { name: "D'Andra", question: 'Do "booth rent" & suite rent mean the same thing?' }, 'No.\nA <b>booth</b> is a chair & a suite is a room.');
  const html = (await s.page('/guides/' + GUIDE.slug)).html;
  assert.match(html, /D&#39;Andra asked/);
  assert.match(html, /Do &quot;booth rent&quot; &amp; suite rent mean the same thing\?/);
  assert.match(html, /<p>No\.<br>A &lt;b&gt;booth&lt;\/b&gt; is a chair &amp; a suite is a room\.<\/p>/);
  assert.doesNotMatch(html, /<b>booth<\/b>/);
  for (const m of s.sent) assert.doesNotMatch(m.html, /<b>booth<\/b>/, 'and in the emails too');
});

test('The Future Founders Club is her choice, counted from her tap, and she can leave', async t => {
  const s = setup(t);
  const html = (await s.page('/guides/' + GUIDE.slug)).html;
  assert.match(html, /<input type="checkbox" id="ask-join" name="join">/, 'the box starts empty');
  assert.match(html, /<b>Join The Future Founders Club\.<\/b>/);
  await s.api('', q({ join: true }));
  assert.equal(s.rows()[0].list_consent, 1);
  assert.equal(s.rows()[0].consent_at, null, 'not on the list before her tap');
  await s.api('/confirm', { token: s.token(s.sent[0], 'c') });
  assert.ok(s.rows()[0].consent_at > 0);
  assert.match(s.sent[1].text, /Club: Yes, asked to join/);
  await s.api('/review', { token: s.token(s.sent[1], 'r'), action: 'publish', answer: 'Welcome in.' });
  const leave = (s.sent[2].html.match(/\/unsubscribe#t=([a-f0-9]{64})/) || [])[1];
  assert.ok(leave, 'the answer email has the way out');
  const off = await worker.fetch(new Request(origin + '/api/mini-plan/unsubscribe', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ token: leave }) }), s.env, {});
  assert.equal(off.status, 200);
  assert.equal(s.rows()[0].list_consent, 0); assert.ok(s.rows()[0].unsubscribed_at > 0);
  assert.match((await s.page('/guides/' + GUIDE.slug)).html, /Welcome in\./, 'leaving the club does not take her question down');

  // No tick, no list. And a ticked box on a question she never confirms adds no one.
  await s.api('', q({ email: 'quiet@example.test' }));
  await s.api('', q({ email: 'never@example.test', join: true }));
  const by = e => s.rows().find(x => x.email === e);
  assert.equal(by('quiet@example.test').list_consent, 0);
  assert.equal(by('never@example.test').consent_at, null);
});

test('someone who stopped our emails gets no answer email, and the answer still shows', async t => {
  const s = setup(t);
  await s.api('', q());
  await s.api('/confirm', { token: s.token(s.sent[0], 'c') });
  s.db.prepare('UPDATE guide_questions SET unsubscribed_at=?').run(Date.now());
  const done = await (await s.api('/review', { token: s.token(s.sent[1], 'r'), action: 'publish', answer: 'Here you go.' })).json();
  assert.equal(done.mailed, false); assert.equal(done.stopped, true);
  assert.equal(s.sent.length, 2);
  assert.match((await s.page('/guides/' + GUIDE.slug)).html, /Here you go\./);
});

test('the box is on every open guide where the forms are on, and nowhere else', async t => {
  const s = setup(t);
  for (const a of live) {
    const p = await s.page('/guides/' + a.slug);
    assert.equal(p.status, 200, a.slug);
    assert.equal((p.html.match(/<form class="g-qb-form" id="ask-form"/g) || []).length, 1, a.slug + ' has the box once');
    assert.match(p.html, /data-sitekey="fixture"/);
    assert.match(p.html, /<script src="\/guides-ask\.js\?v=\d+" defer><\/script>/);
    assert.doesNotMatch(p.html, /class="g-qb-list"/, 'no made-up questions on an empty guide');   // Build 357: the box now opens with Luis's question
    assert.equal((p.html.match(/<h1[ >]/g) || []).length, 1);
    assert.ok(p.html.indexOf('id="ask"') > p.html.indexOf('class="g-body"') && p.html.indexOf('id="ask"') < p.html.indexOf('id="sources"'), 'after the words, before the sources');
  }
  // A guide in review can be tried on test. A draft has no box.
  const review = GUIDES.articles.find(a => a.status === 'review'), draft = GUIDES.articles.find(a => a.status === 'draft');
  if (review) assert.match((await s.page('/guides/' + review.slug + '?preview=1')).html, /id="ask-form"/);
  if (draft) assert.doesNotMatch((await s.page('/guides/' + draft.slug + '?preview=1')).html, /id="ask-form"/);
  // The library page has no box.
  assert.doesNotMatch((await s.page('/guides')).html, /g-qb/);

  // The database without the new table (the website and the app today): the guide still opens, with no box.
  s.db.exec('DROP TABLE guide_questions');
  const bare = await s.page('/guides/' + GUIDE.slug);
  assert.equal(bare.status, 200); assert.doesNotMatch(bare.html, /g-qb|guides-ask\.js/);

  // The forms are off (no keys): no box, no page, and the address answers "not open".
  s.env.TURNSTILE_SITE_KEY = '';
  const off = await s.page('/guides/' + GUIDE.slug);
  assert.equal(off.status, 200); assert.doesNotMatch(off.html, /g-qb|guides-ask\.js/);
  assert.equal((await s.page('/guides/question')).status, 404);
  assert.equal((await s.api('', q())).status, 503);

  // The website as it is configured today: nothing changes there.
  const url = new URL(SITE + '/guides/' + GUIDE.slug);
  const web = await (await handleGuides(new Request(url), { PLAN_ORIGIN: SITE }, url)).text();
  assert.doesNotMatch(web, /g-qb|guides-ask\.js/);
});

test('the page an email link opens', async t => {
  const s = setup(t), p = await s.page('/guides/question');
  assert.equal(p.status, 200);
  assert.equal(p.cache, 'no-store');
  assert.match(p.html, /<meta name="robots" content="noindex, nofollow">/);
  assert.equal((p.html.match(/<h1[ >]/g) || []).length, 1);
  assert.match(p.html, /<script src="\/guides-ask\.js\?v=\d+" defer><\/script>/);
  assert.doesNotMatch(p.html, /mm-analytics|guides\.js/, 'no visitor counting on a page that holds a private link');
  assert.match(p.html, /id="qp-yes"[^>]*>Yes, send it to Luis</);
  assert.match(p.html, /id="qr-post"[^>]*>Post my answer</);
  const js = read('public/guides-ask.js');
  assert.match(js, /\/\^#\(\[crj\]\)=\(\[a-f0-9\]\{64\}\)\$\//, 'the token is read from after the #, which a browser never sends');
  assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|document\.write/, 'what the server returns is placed as text');
  for (const call of js.match(/mmTrack\([^;]*;/g) || []) assert.match(call, /^mmTrack\(name, \{ guide: slug \}\);$/, 'visitor counts get the guide name only');
  assert.match(js, /action: 'guide_question'/);
  assert.match(js, /appearance: 'interaction-only'/);
});

test('the new words follow the copy rules', () => {
  const mails = [
    renderQuestionConfirmEmail({ question: 'Q?', headline: 'H', confirmLink: 'https://x.test/guides/question#c=1', support: 's@x.test' }),
    renderQuestionNotifyEmail({ name: 'Maya', email: 'm@x.test', question: 'Q?', headline: 'H', join: true, reviewLink: 'https://x.test/guides/question#r=1' }),
    renderQuestionAnswerEmail({ name: 'Maya', question: 'Q?', answer: 'A.', headline: 'H', postLink: 'https://x.test/guides/h#ask', callLink: 'https://x.test/luis#book', unsubscribeLink: 'https://x.test/unsubscribe#t=1', join: true, support: 's@x.test' })
  ];
  const page = read('server/guides-page.mjs'), from = page.indexOf('Build 351: "Ask Luis a question"'), to = page.indexOf('function sourcesBlock');
  assert.ok(from > 0 && to > from);
  const privacy = read('public/privacy.html');
  assert.match(privacy, /<h3>Questions you ask on a guide<\/h3>/);
  const words = [page.slice(from, to), read('public/guides-ask.js'), read('server/guide-questions.mjs').replace(/\/\*[\s\S]*?\*\//g, ''), privacy.slice(privacy.indexOf('<h3>Questions you ask on a guide</h3>'), privacy.indexOf('<h3>Visitor counts</h3>')), ...mails.map(m => m.subject + m.html + m.text)].join('\n');
  assert.doesNotMatch(words, /\u2014|\u2013/, 'no em dashes');
  assert.doesNotMatch(words, /\b(guarantee|you must)\b/i);
  for (const m of mails) { assert.ok(m.subject && m.html && m.text); assert.match(m.html, /MEDSPA MILESTONE/); }
  assert.match(mails[2].html, /Leave the club/);
  assert.match(mails[2].html, /<a href="https:\/\/x\.test\/luis#book"[^>]*>Book a free 15-minute call with Luis<\/a>/, 'the call is a link, not a web address in the text');
  for (const m of mails) for (const [, label] of m.html.matchAll(/padding:11px 16px;[^"]*color:#6D5F65;">([^<]+)<\/td>/g)) assert.ok(label.length <= 9, 'a row label is one short word: ' + label);
  assert.doesNotMatch(renderQuestionAnswerEmail({ name: 'M', question: 'Q?', answer: 'A.', headline: 'H', postLink: 'https://x.test/a', callLink: 'https://x.test/b', unsubscribeLink: 'https://x.test/c', join: false, support: 's@x.test' }).html, /Leave the club/);
});

test('the saved list is new and additive', () => {
  const sql = read('server/migrations/0008_guide_questions.sql').replace(/--.*$/gm, '');
  assert.match(sql, /CREATE TABLE IF NOT EXISTS guide_questions\(/);
  assert.doesNotMatch(sql, /\b(DROP|ALTER|DELETE|UPDATE|INSERT)\b/i, 'it adds one table and touches nothing that exists');
  assert.match(sql, /status TEXT NOT NULL DEFAULT 'pending' CHECK\(status IN \('pending','confirmed','published','hidden'\)\)/);
  assert.match(sql, /list_consent INTEGER NOT NULL DEFAULT 0/);
});
