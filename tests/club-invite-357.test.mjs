import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import worker from '../server/plan-worker.mjs';
import { GUIDES } from '../server/guides-data.mjs';
import { isLive, checkArticle, renderBody } from '../server/guides-core.mjs';
import { articlePage } from '../server/guides-page.mjs';
import { demos } from '../server/guides-demos.mjs';
import { build } from '../scripts/guides.mjs';
import { renderQuestionConfirmEmail, renderQuestionNotifyEmail, renderQuestionAnswerEmail, renderClubConfirmEmail } from '../server/sales-email.mjs';
import { backend, origin } from './fixtures/practice-backend.mjs';

/* Build 357 (test site only): "Luis asks" opens the question box at the end of a guide, and The Future Founders Club
   has its own invitation under it. No new table and no new column: an invitation is a guide_questions row with no
   name and no question, and she is on the list only after her own tap from her inbox. */
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const live = GUIDES.articles.filter(a => isLive(a, Date.now()));
const GUIDE = live.find(a => a.slug === 'how-many-facials-to-cover-suite-rent');
const LONG_DASH = /[—–]/;

function setup(t) {
  const b = backend(t), sent = [];
  globalThis.fetch.mock.mockImplementation(async (url, init) => {
    if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      // The real service answers with the action the form asked for. Here the token names it.
      const token = new URLSearchParams(init.body).get('response'), action = { good: 'guide_question', 'good-club': 'club_join' }[token];
      return Response.json({ success: !!action, hostname: new URL(origin).hostname, action });
    }
    assert.equal(url, 'https://api.resend.com/emails');
    sent.push(JSON.parse(init.body));
    return Response.json({ id: 'local' });
  });
  b.env.SUPPORT_EMAIL = 'inbox@studio.test';
  let n = 0;
  const api = (path, body, { headers = {} } = {}) => worker.fetch(new Request(origin + '/api/guide-questions' + path,
    { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.1.0.' + (++n), ...headers }, body: JSON.stringify(body) }), b.env, {});
  const page = async path => { const r = await worker.fetch(new Request(origin + path), b.env, {}); return { status: r.status, html: await r.text() }; };
  const rows = () => b.db.prepare('SELECT * FROM guide_questions ORDER BY created_at').all();
  const token = (mail, kind) => (mail.text.match(new RegExp('/guides/question#' + kind + '=([a-f0-9]{64})')) || [])[1];
  return { ...b, sent, api, page, rows, token };
}
const invite = (extra = {}) => ({ slug: GUIDE.slug, email: 'nia@example.test', website: '', token: 'good-club', src: 'reel02', ...extra });
const note = (extra = {}) => ({ slug: GUIDE.slug, question: 'About $1,200 a month, in a suite near me.', name: 'Nia', email: 'nia@example.test', join: false, website: '', token: 'good', ...extra });

test('every guide opens its box with one short question from Luis', () => {
  const seen = new Set();
  for (const a of GUIDES.articles) {
    assert.equal(typeof a.ask, 'string', a.slug + ' has a question');
    assert.match(a.ask, /^[A-Z].{8,88}\?$/, a.slug);
    assert.ok(!LONG_DASH.test(a.ask), a.slug);
    assert.ok(!seen.has(a.ask), a.slug + ' has its own question'); seen.add(a.ask);
  }
  assert.equal(GUIDE.ask, 'What rent are you looking at?', 'the one Luis saw in the picture');
});

test('the gate: the opening question is one short question, or it is left out', () => {
  const { articles } = build();
  const a = articles.find(x => x.slug === GUIDE.slug);
  const lib = list => ({ articles: list, topics: GUIDES.topics, pillars: GUIDES.pillars, authors: GUIDES.authors, media: {}, rendered: Object.fromEntries(list.map(x => [x.slug, renderBody(x, { media: {}, demos })])), today: '2026-12-30', fileOk: () => true, localOk: () => true });
  const said = x => checkArticle(x, lib([x])).errors.map(e => e.msg).filter(m => m.startsWith('"ask"'));
  assert.equal(said(a).length, 0);
  assert.equal(said({ ...a, ask: undefined }).length, 0, 'a guide may go without one');
  assert.equal(said({ ...a, ask: 'Tell me your rent.' }).length, 1, 'it has to be a question');
  assert.equal(said({ ...a, ask: 'What ' + 'rent '.repeat(20) + 'are you looking at?' }).length, 1, 'and short');
  assert.equal(said({ ...a, ask: 7 }).length, 1);
  assert.ok(checkArticle({ ...a, ask: 'What rent — really?' }, lib([a])).errors.some(e => e.area === 'copy'), 'no long dash in it');
});

test('the box: Luis asks, and she can answer or ask her own', async t => {
  const s = setup(t);
  const html = (await s.page('/guides/' + GUIDE.slug)).html;
  assert.match(html, /<div class="g-qb-card"><p class="g-qb-eyebrow">Luis asks<\/p><h2 id="g-qb-title">What rent are you looking at\?<\/h2><p class="g-qb-sub">Tell me below, or ask me your own question\. I read every one\.<\/p>/);
  assert.match(html, /<label for="ask-q">Your answer or question<\/label>/);
  assert.match(html, /<button class="g-qb-btn" type="submit">Send it to Luis<\/button>/);
  assert.match(html, /If I answer, your first name and your words show here\./);
  assert.equal((html.match(/<h2 id="g-qb-title">/g) || []).length, 1);
  // A guide with no opening question keeps the first box, word for word.
  const plain = articlePage({ ...GUIDE, ask: undefined }, GUIDES, { ask: { siteKey: 'k', list: [] } });
  assert.match(plain, /<div class="g-qb-card"><h2 id="g-qb-title">Have a question about this\?<\/h2><p class="g-qb-sub">Ask me\. I read every one\. Be the first to ask\.<\/p>/);
  assert.match(plain, /<label for="ask-q">Your question<\/label>/);
  assert.match(plain, /<button class="g-qb-btn" type="submit">Send my question<\/button>/);
  assert.doesNotMatch(plain, /g-qb-eyebrow/);
});

test('what she sends may be an answer: it reads as "wrote", and only real questions are tagged for search', async t => {
  const s = setup(t);
  await s.api('', note());
  assert.equal(s.sent[0].subject, 'One tap to send it to Luis');
  assert.match(s.sent[0].text, /Is this what you wrote\?/);
  assert.match(s.sent[0].text, /Asked: What rent are you looking at\?/);
  await s.api('/confirm', { token: s.token(s.sent[0], 'c') });
  assert.equal(s.sent[1].subject, 'New note from Nia: ' + GUIDE.headline);
  assert.match(s.sent[1].text, /Nia wrote to you\./);
  assert.match(s.sent[1].text, /Asked: What rent are you looking at\?/);
  const seen = await (await s.api('/review', { token: s.token(s.sent[1], 'r'), action: 'load' })).json();
  assert.equal(seen.starter, 'What rent are you looking at?', 'Luis sees what he asked');
  await s.api('/review', { token: s.token(s.sent[1], 'r'), action: 'publish', answer: 'That is in the usual range. Count your visits next.' });
  assert.equal(s.sent[2].subject, 'Luis wrote back');
  assert.match(s.sent[2].text, /Luis wrote back, Nia\./);
  assert.match(s.sent[2].text, /Yours: About \$1,200 a month/);
  const html = (await s.page('/guides/' + GUIDE.slug)).html;
  assert.match(html, /<h2 class="g-qb-h" id="g-qb-asked">From readers<\/h2>/);
  assert.match(html, /<p class="g-qb-who">Nia wrote<\/p><p class="g-qb-q">About \$1,200 a month, in a suite near me\.<\/p>/);
  const graphs = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(x => JSON.parse(x[1])['@graph'] || []);
  const faq = graphs.find(n => n['@type'] === 'FAQPage');
  assert.ok(!faq || !faq.mainEntity.some(q => /1,200 a month/.test(q.name)), 'an answer is not a question for search');
  // A real question still reads as a question, start to finish.
  const asked = renderQuestionConfirmEmail({ question: 'Can I tour before I have an LLC?', headline: 'H', confirmLink: origin + '/x', support: 'the support inbox', starter: 'What rent are you looking at?' });
  assert.equal(asked.subject, 'One tap to send your question to Luis'); assert.match(asked.text, /Is this your question\?/);
  assert.equal(renderQuestionNotifyEmail({ name: 'Maya', email: 'm@example.test', question: 'Can I tour first?', headline: 'H', join: false, reviewLink: origin + '/x' }).subject, 'New question from Maya: H');
  assert.equal(renderQuestionAnswerEmail({ name: 'Maya', question: 'Can I tour first?', answer: 'Yes.', headline: 'H', postLink: origin + '/x', callLink: origin + '/y', unsubscribeLink: origin + '/z', join: false, support: 'the support inbox' }).subject, 'Luis answered your question');
});

test('the invitation sits under the question box, in Luis’s words, only where the forms are on', async t => {
  const s = setup(t);
  for (const a of live) {
    const html = (await s.page('/guides/' + a.slug)).html;
    assert.equal((html.match(/<section class="g-club" id="club"/g) || []).length, 1, a.slug);
    assert.ok(html.indexOf('id="club"') > html.indexOf('id="ask"') && html.indexOf('id="club"') < html.indexOf('id="sources"'), a.slug + ': under the box, before the sources');
    assert.equal((html.match(/<h1[ >]/g) || []).length, 1);
  }
  const html = (await s.page('/guides/' + GUIDE.slug)).html, card = html.slice(html.indexOf('<section class="g-club"'), html.indexOf('</section>', html.indexOf('<section class="g-club"')));
  assert.match(card, /<p class="g-club-eyebrow">By Medspa Milestone<\/p><h2 id="g-club-title">The Future Founders Club<\/h2>/);
  assert.match(card, /<p class="g-club-text">For the woman who knows she wants something of her own, even if she hasn’t figured out how to get there yet\.<\/p>/);
  assert.match(card, /<button class="g-club-btn" type="submit">Join the Club <span aria-hidden="true">→<\/span><\/button>/);
  assert.match(card, /<label class="g-club-label" for="club-email">Your email<\/label><input id="club-email" name="email" type="email"/);
  assert.match(card, /Luis’s new guides by email\. Unsubscribe any time\. <a href="\/privacy">Privacy<\/a>/);
  assert.equal((card.match(/<input /g) || []).length, 2, 'her email, and the hidden field a person never fills');
  assert.ok(!LONG_DASH.test(card));
  // Where the forms are off (the website until its keys are in), there is no box and no invitation.
  const closed = { ...s.env, RESEND_API_KEY: '' };
  const off = await (await worker.fetch(new Request(origin + '/guides/' + GUIDE.slug), closed, {})).text();
  assert.doesNotMatch(off, /g-club|g-qb-form|guides-ask\.js/);
  assert.equal((await worker.fetch(new Request(origin + '/api/guide-questions/join', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(invite()) }), closed, {})).status, 503);
  // The library page has no invitation.
  assert.doesNotMatch((await s.page('/guides')).html, /g-club/);
});

test('joining: her email, then her own tap, and nothing goes to Luis', async t => {
  const s = setup(t);
  const r = await s.api('/join', invite());
  assert.equal(r.status, 202);
  let row = s.rows()[0];
  assert.equal(s.rows().length, 1);
  assert.deepEqual([row.slug, row.name, row.question, row.email, row.status, row.list_consent, row.consent_at, row.src], [GUIDE.slug, '', '', 'nia@example.test', 'pending', 1, null, 'reel02']);
  assert.ok(row.confirm_hash && row.unsubscribe_hash && !row.review_hash);
  assert.equal(s.sent.length, 1);
  assert.deepEqual(s.sent[0].to, ['nia@example.test']);
  assert.equal(s.sent[0].subject, 'One tap to join The Future Founders Club');
  assert.match(s.sent[0].text, /Join the Club\?/);
  assert.match(s.sent[0].text, /For the woman who knows she wants something of her own/);
  const tap = s.token(s.sent[0], 'j');
  assert.ok(tap, 'the email carries her link');
  assert.ok(!JSON.stringify(row).includes(tap), 'the link is stored hashed');
  // Opening the page changes nothing: only the tap does.
  assert.equal((await s.page('/guides/question')).status, 200);
  assert.equal(s.rows()[0].status, 'pending');
  const done = await s.api('/confirm', { token: tap });
  assert.deepEqual(await done.json(), { ok: true, club: true, link: '/guides/' + GUIDE.slug });
  row = s.rows()[0];
  assert.equal(row.status, 'confirmed'); assert.ok(row.consent_at > 0 && row.confirmed_at > 0); assert.equal(row.review_hash, null);
  assert.equal(s.sent.length, 1, 'no email to Luis, and no second email to her');
  assert.deepEqual(await (await s.api('/confirm', { token: tap })).json(), { ok: true, club: true, already: true, link: '/guides/' + GUIDE.slug });
  // Nothing of it shows on the guide.
  const html = (await s.page('/guides/' + GUIDE.slug)).html;
  assert.doesNotMatch(html, /g-qb-list|nia@example\.test/);
});

test('the locks on the invitation', async t => {
  const s = setup(t);
  assert.equal((await s.api('/join', invite(), { headers: { Origin: 'https://elsewhere.test' } })).status, 403);
  assert.equal((await s.api('/join', invite({ website: 'http://spam.test' }))).status, 202, 'the hidden field looks like a yes');
  assert.equal(s.rows().length, 0); assert.equal(s.sent.length, 0);
  for (const email of ['', 'nia', 'nia@', 'a b@example.test']) { const r = await s.api('/join', invite({ email })); assert.equal(r.status, 400, email); assert.equal((await r.json()).field, 'email'); }
  assert.equal((await s.api('/join', invite({ token: 'good' }))).status, 403, 'the question form’s check does not open this door');
  assert.equal((await s.api('/join', invite({ token: 'nope' }))).status, 403);
  assert.equal((await s.api('/join', invite({ slug: 'no-such-guide' }))).status, 404);
  assert.equal(s.rows().length, 0);
  assert.equal((await s.api('/join', invite())).status, 202);
  const again = await s.api('/join', invite());
  assert.equal(again.status, 429); assert.match((await again.json()).error, /We just emailed you/);
  assert.equal(s.rows().length, 1);
  assert.equal((await s.api('/confirm', { token: 'f'.repeat(64) })).status, 404);
});

test('she can leave, and an old link does not put her back', async t => {
  const s = setup(t);
  await s.api('/join', invite());
  const tap = s.token(s.sent[0], 'j');
  await s.api('/confirm', { token: tap });
  // She asks a question later with the same email; its answer email carries the way out, and it covers the Club too.
  s.db.prepare('UPDATE guide_questions SET created_at=created_at-120000').run();
  await s.api('', note({ question: 'Is $1,200 a lot for a suite?', join: true }));
  await s.api('/confirm', { token: s.token(s.sent[1], 'c') });
  await s.api('/review', { token: s.token(s.sent[2], 'r'), action: 'publish', answer: 'It depends on your visits.' });
  const leave = (s.sent[3].html.match(/\/unsubscribe#t=([a-f0-9]{64})/) || [])[1];
  assert.ok(leave);
  const off = await worker.fetch(new Request(origin + '/api/mini-plan/unsubscribe', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ token: leave }) }), s.env, {});
  assert.equal(off.status, 200);
  for (const row of s.rows()) { assert.equal(row.list_consent, 0, 'every row of hers is off the list'); assert.ok(row.unsubscribed_at > 0); }
  const old = await s.api('/confirm', { token: tap });
  assert.equal(old.status, 404); assert.match((await old.json()).error, /Join again at the end of any guide/);
  assert.equal(s.rows().filter(r => r.list_consent).length, 0);
});

test('the page her link opens knows the Club, and Luis’s page shows what he asked', () => {
  const js = read('public/guides-ask.js');
  assert.match(js, /\/\^#\(\[crj\]\)=\(\[a-f0-9\]\{64\}\)\$\//, 'c, r or j, read from after the #');
  for (const words of ['Join the Club?', 'Yes, add me', 'You are in.', 'You are already in.', 'Send it to Luis?', 'You get an email when Luis writes back.', "action: 'club_join'", "post('/join'", "track('guide_club_sent')"]) assert.ok(js.includes(words), words);
  assert.ok(!js.includes('Send your question to Luis?'), 'the page no longer assumes it was a question');
  assert.equal((js.match(/challenges\.cloudflare\.com\/turnstile/g) || []).length, 1, 'one human check script for both forms');
  assert.ok(!/track\([^)]*email/.test(js), 'a visitor count never carries her email');
  assert.match(read('server/guides-page.mjs'), /<div id="qr-starter-row" hidden><dt>You asked<\/dt><dd id="qr-starter"><\/dd><\/div>/);
  assert.match(read('public/guides.css'), /\.g-qp-facts div\[hidden\]\{display:none\}/);
});

test('the new words follow the copy rules, and nothing new is saved', () => {
  const mail = renderClubConfirmEmail({ confirmLink: origin + '/guides/question#j=' + 'a'.repeat(64), support: 'the support inbox' });
  for (const text of [mail.subject, mail.text, mail.html.replace(/<style[\s\S]*?<\/style>/g, '')]) assert.ok(!LONG_DASH.test(text));
  assert.match(mail.html, /Yes, add me/);
  assert.doesNotMatch(mail.text, /\bmust\b|\brequired\b|guarantee/i);
  const privacy = read('public/privacy.html');
  assert.match(privacy, /You can also join the Club with only your email, from the invitation under the question box\. We email you a link, and you are added only after you tap it\./);
  assert.match(read('docs/marketing/analytics.md'), /`guide_club_sent`/);
  // The saved list is the one Luis approved on 2026-12-30: no new migration, no new column.
  const migrations = readdirSync(new URL('../server/migrations/', import.meta.url)).filter(f => f.endsWith('.sql')).sort();
  assert.equal(migrations.at(-1), '0008_guide_questions.sql');
  assert.doesNotMatch(read('server/guide-questions.mjs'), /ALTER TABLE|CREATE TABLE/i);
});
