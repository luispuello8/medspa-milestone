/* "Ask Luis a question" at the end of a guide (Build 351). Luis approved the saved list on 2026-12-30.
 *
 * The path:
 *   the form on a guide -> POST /api/guide-questions {slug, question, name, email, join, token, website}
 *     -> a row in guide_questions (status pending) + one email to the reader with /guides/question#c=TOKEN
 *   the reader taps "Yes, send it to Luis" on that page -> POST /api/guide-questions/confirm {token}
 *     -> status confirmed + one email to the support inbox with /guides/question#r=TOKEN
 *   Luis writes an answer there -> POST /api/guide-questions/review {token, action: load | publish | hide, answer}
 *     -> status published: the question, the first name and the answer show on the guide, and the reader gets
 *        the answer by email, once.
 * The locks: the Origin header, a limit per network, Turnstile (action guide_question), a hidden field a person
 * never fills, no links in a question, the reader's own tap from their inbox, and Luis's tap before anything shows.
 * The email is never printed on a page. Tokens are stored hashed. Opening a link changes nothing: only a tap does.
 * "join" is a separate, unticked choice (The Future Founders Club). It counts from the confirm tap.
 * Build 357: a guide may open the box with one question from Luis ("ask" in its record), so what she sends can be
 * an answer and not a question. And The Future Founders Club has its own invitation under the box:
 *   POST /api/guide-questions/join {slug, email, token, website} -> a row with no name and no question, list_consent 1
 *     + one email with /guides/question#j=TOKEN -> her tap (the same /confirm) -> she is on the list. Nothing goes to Luis.
 * No new table and no new column: a Club invitation is a row whose question is empty.
 * A question that is never confirmed is deleted once it is 7 days old. That clean-up runs at the start of every call
 * here (ask, confirm, answer): there is no timed job, so on a day with no calls it waits for the next one.
 */
import { GUIDES } from './guides-data.mjs';
import { SITE, isLive } from './guides-core.mjs';
import { EMAIL, challenge } from './mini-plan.mjs';
import { renderQuestionConfirmEmail, renderQuestionNotifyEmail, renderQuestionAnswerEmail, renderClubConfirmEmail } from './sales-email.mjs';

const MIN = 60000, DAY = 86400000, WEEK = 7 * DAY;
const q = (env, sql, ...args) => env.DB.prepare(sql).bind(...args);
const HEX = /^[a-f0-9]{64}$/;
/* Tries an hour from one network: asking, confirming, and Luis's own page (it loads and posts, many times a sitting). */
const LIMIT = { '': 8, '/confirm': 30, '/review': 300, '/join': 8 };
const NAME = /^\p{L}[\p{L}\p{M}' .-]{0,39}$/u;
/* What counts as a link: an address with http or www, an angle bracket, or a bare web address such as spam.com.
   The reader's words go into an email and onto a page, so neither a question nor a name may carry one. */
const LINKY = /https?:|www\.|[<>]|[a-z0-9-]\.(?:com|net|org|io|ly|info|biz|xyz|ru|cn|top|site|online|shop|store|link|click)\b/i;
const oneLine = s => String(s).replace(/\s+/g, ' ').trim();
const paragraphs = s => String(s).replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
const guideOf = slug => GUIDES.articles.find(a => a.slug === slug);
/* A question can be asked on a guide people can read: live anywhere, and on test also a guide in review. */
const openGuide = (env, slug, now) => { const a = guideOf(slug); return a && (isLive(a, now) || (env.PLAN_ORIGIN !== SITE && a.status !== 'draft')) ? a : null; };
const inbox = env => env.QUESTIONS_EMAIL || env.SUPPORT_EMAIL || 'support@medspamilestone.com';
const support = env => env.SUPPORT_EMAIL || 'support@medspamilestone.com';
/* The unsubscribe token can be worked out again when the answer is sent, so only its hash is stored. */
const unsubToken = (env, t, id) => t.hash(env.RATE_PEPPER + '|ask-unsubscribe|' + id);

async function send(env, { to, mail, key, replyTo }) {
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify({ from: env.PLAN_FROM_EMAIL, to: [to], reply_to: replyTo || support(env), subject: mail.subject, html: mail.html, text: mail.text })
    });
    if (!r.ok) console.error('Question email failed:', r.status);
    return r.ok;
  } catch (e) { console.error('Question email failed'); return false; }
}

/* The answered questions of one guide, newest first. What the guide page prints. */
export async function publishedQuestions(env, slug) {
  const r = await q(env, "SELECT name,question,answer,answered_at FROM guide_questions WHERE slug=? AND status='published' ORDER BY answered_at DESC LIMIT 12", slug).all();
  return (r.results || []).map(x => ({ name: x.name, question: x.question, answer: x.answer, at: x.answered_at }));
}

export async function handleGuideQuestions(req, env, ctx, path, t) {
  if (req.method !== 'POST') return t.json({ error: 'Method not allowed.' }, 405);
  if (req.headers.get('Origin') !== env.PLAN_ORIGIN) return t.json({ error: 'Invalid origin.' }, 403);
  const kind = path.slice('/api/guide-questions'.length);
  if (!['', '/confirm', '/review', '/join'].includes(kind)) return t.json({ error: 'Not found.' }, 404);
  const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
  if (!await t.rate(env, 'ask' + kind + ':' + ip, LIMIT[kind])) return t.json({ error: 'Too many tries. Try again in an hour.' }, 429);
  let b;
  try { b = await t.body(req); } catch { return t.json({ error: 'Invalid request.' }, 400); }
  try {
    const now = Date.now();
    await q(env, "DELETE FROM guide_questions WHERE status='pending' AND created_at<?", now - WEEK).run();
    if (kind === '/confirm') return await confirm(env, t, b, now);
    if (kind === '/review') return await review(env, t, b, now);
    if (kind === '/join') return await join(req, env, t, b, now);
    return await ask(req, env, t, b, now);
  } catch (e) { console.error('guide-questions', kind || '/ask', e?.name || 'Error'); return t.json({ error: 'That did not go through. Please try again.' }, 500); }
}

async function ask(req, env, t, b, now) {
  if (typeof b.website === 'string' && b.website) return t.json({ ok: true }, 202);   // the hidden field: a person never fills it
  const a = openGuide(env, typeof b.slug === 'string' ? b.slug : '', now);
  if (!a) return t.json({ error: 'This guide is not open for questions.' }, 404);
  const question = typeof b.question === 'string' ? oneLine(b.question) : '', name = typeof b.name === 'string' ? oneLine(b.name) : '';
  const email = typeof b.email === 'string' ? b.email.trim() : '';
  if (question.length < 10) return t.json({ error: 'Write a full sentence.', field: 'question' }, 400);
  if (question.length > 600) return t.json({ error: 'Keep your question under 600 letters.', field: 'question' }, 400);
  if (LINKY.test(question)) return t.json({ error: 'Please ask without links.', field: 'question' }, 400);
  if (!NAME.test(name) || LINKY.test(name)) return t.json({ error: 'Add your first name.', field: 'name' }, 400);
  if (email.length > 254 || !EMAIL.test(email)) return t.json({ error: 'Check your email address.', field: 'email' }, 400);
  if (!await challenge(req, env, b.token, 'guide_question')) return t.json({ error: 'The human check did not finish. Try again.', retry: true }, 403);

  const recent = await q(env, 'SELECT COUNT(*) AS n, MAX(created_at) AS last FROM guide_questions WHERE email=? AND created_at>?', email, now - DAY).first();
  if (recent.last && recent.last > now - MIN) return t.json({ error: 'You just sent one. Check your email for the link first.' }, 429);
  if (recent.n >= 5) return t.json({ error: 'That is a lot of questions for one day. Come back tomorrow.' }, 429);

  const id = crypto.randomUUID(), token = t.rand();
  const src = typeof b.src === 'string' ? b.src.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40) : '';
  await q(env, 'INSERT INTO guide_questions(id,slug,name,email,question,list_consent,confirm_hash,unsubscribe_hash,src,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)',
    id, a.slug, name, email, question, b.join === true ? 1 : 0, await t.hash(token), await t.hash(await unsubToken(env, t, id)), src || null, now).run();
  const mail = renderQuestionConfirmEmail({ question, headline: a.headline, starter: a.ask || '', confirmLink: env.PLAN_ORIGIN + '/guides/question#c=' + token, support: support(env) });
  if (!await send(env, { to: email, mail, key: 'ask-' + id })) {
    await q(env, 'DELETE FROM guide_questions WHERE id=?', id).run();
    return t.json({ error: 'We could not send the email just now. Try again in a minute.' }, 502);
  }
  return t.json({ ok: true }, 202);
}

/* Build 357: The Future Founders Club invitation. One field, her email. She is on the list only after her own tap,
   exactly like the tick box in the question form. The human check uses its own action name (club_join). */
async function join(req, env, t, b, now) {
  if (typeof b.website === 'string' && b.website) return t.json({ ok: true }, 202);   // the hidden field: a person never fills it
  const a = openGuide(env, typeof b.slug === 'string' ? b.slug : '', now);
  if (!a) return t.json({ error: 'This guide is not open.' }, 404);
  const email = typeof b.email === 'string' ? b.email.trim() : '';
  if (email.length > 254 || !EMAIL.test(email)) return t.json({ error: 'Check your email address.', field: 'email' }, 400);
  if (!await challenge(req, env, b.token, 'club_join')) return t.json({ error: 'The human check did not finish. Try again.', retry: true }, 403);

  const recent = await q(env, 'SELECT COUNT(*) AS n, MAX(created_at) AS last FROM guide_questions WHERE email=? AND created_at>?', email, now - DAY).first();
  if (recent.last && recent.last > now - MIN) return t.json({ error: 'We just emailed you. Check your email for the link first.' }, 429);
  if (recent.n >= 5) return t.json({ error: 'That is a lot for one day. Come back tomorrow.' }, 429);

  const id = crypto.randomUUID(), token = t.rand();
  const src = typeof b.src === 'string' ? b.src.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40) : '';
  await q(env, 'INSERT INTO guide_questions(id,slug,name,email,question,list_consent,confirm_hash,unsubscribe_hash,src,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)',
    id, a.slug, '', email, '', 1, await t.hash(token), await t.hash(await unsubToken(env, t, id)), src || null, now).run();
  const mail = renderClubConfirmEmail({ confirmLink: env.PLAN_ORIGIN + '/guides/question#j=' + token, support: support(env) });
  if (!await send(env, { to: email, mail, key: 'club-' + id })) {
    await q(env, 'DELETE FROM guide_questions WHERE id=?', id).run();
    return t.json({ error: 'We could not send the email just now. Try again in a minute.' }, 502);
  }
  return t.json({ ok: true }, 202);
}

async function confirm(env, t, b, now) {
  const token = typeof b.token === 'string' && HEX.test(b.token) ? b.token : '';
  if (!token) return t.json({ error: 'This link is not valid.' }, 400);
  const row = await q(env, 'SELECT id,slug,name,email,question,status,list_consent,created_at FROM guide_questions WHERE confirm_hash=?', await t.hash(token)).first();
  if (!row) return t.json({ error: 'This link is not valid, or it is more than 7 days old. Ask your question again on the guide.' }, 404);
  const a = guideOf(row.slug), headline = a ? a.headline : 'a guide', link = '/guides/' + row.slug;
  /* Build 357: a row with no question is a Club invitation. Her tap puts her on the list, and nothing goes to Luis. */
  if (row.question === '') {
    if (row.status !== 'pending') return row.list_consent ? t.json({ ok: true, club: true, already: true, link })
      : t.json({ error: 'This link was used before you left the Club. Join again at the end of any guide.' }, 404);
    await q(env, "UPDATE guide_questions SET status='confirmed',confirmed_at=?,consent_at=? WHERE id=? AND status='pending'", now, now, row.id).run();
    return t.json({ ok: true, club: true, link });
  }
  if (row.status !== 'pending') return t.json({ ok: true, already: true, headline, link });
  const reviewToken = t.rand();
  const done = await q(env, "UPDATE guide_questions SET status='confirmed',confirmed_at=?,consent_at=CASE WHEN list_consent=1 THEN ? ELSE NULL END,review_hash=? WHERE id=? AND status='pending' RETURNING id",
    now, now, await t.hash(reviewToken), row.id).first();
  if (!done) return t.json({ ok: true, already: true, headline, link });
  const mail = renderQuestionNotifyEmail({ name: row.name, email: row.email, question: row.question, headline, starter: (a && a.ask) || '', join: !!row.list_consent, reviewLink: env.PLAN_ORIGIN + '/guides/question#r=' + reviewToken });
  if (!await send(env, { to: inbox(env), mail, key: 'ask-new-' + row.id + '-' + reviewToken.slice(0, 8), replyTo: row.email })) {
    await q(env, "UPDATE guide_questions SET status='pending',confirmed_at=NULL,consent_at=NULL,review_hash=NULL WHERE id=?", row.id).run();
    return t.json({ error: 'We could not send your question just now. Tap again in a minute.' }, 502);
  }
  return t.json({ ok: true, headline, link });
}

async function review(env, t, b, now) {
  const token = typeof b.token === 'string' && HEX.test(b.token) ? b.token : '';
  if (!token) return t.json({ error: 'This link is not valid.' }, 400);
  const row = await q(env, 'SELECT id,slug,name,email,question,answer,status,list_consent,created_at,answer_sent_at,unsubscribed_at FROM guide_questions WHERE review_hash=?', await t.hash(token)).first();
  if (!row) return t.json({ error: 'This link is not valid.' }, 404);
  const a = guideOf(row.slug), headline = a ? a.headline : row.slug;
  const view = r => ({ ok: true, name: r.name, email: r.email, question: r.question, join: !!r.list_consent, headline, link: '/guides/' + r.slug, status: r.status, answer: r.answer || '', askedAt: r.created_at, starter: (a && a.ask) || '',
    mailed: !!r.answer_sent_at, stopped: !r.answer_sent_at && !!r.unsubscribed_at });
  if (b.action === 'load') return t.json(view(row));
  if (b.action === 'hide') {
    await q(env, "UPDATE guide_questions SET status='hidden' WHERE id=?", row.id).run();
    return t.json(view({ ...row, status: 'hidden' }));
  }
  if (b.action !== 'publish') return t.json({ error: 'Choose what to do.' }, 400);
  const answer = typeof b.answer === 'string' ? paragraphs(b.answer) : '';
  if (answer.length < 2) return t.json({ error: 'Write your answer first.' }, 400);
  if (answer.length > 1500) return t.json({ error: 'Keep your answer under 1,500 letters.' }, 400);
  await q(env, "UPDATE guide_questions SET status='published',answer=?,answered_at=COALESCE(answered_at,?) WHERE id=?", answer, now, row.id).run();
  /* The reader gets the answer once; a later edit changes the guide only. If they stopped our emails after asking,
     the answer still shows on the guide and no email goes out. */
  let sent = row.answer_sent_at;
  if (!sent && !row.unsubscribed_at) {
    const mail = renderQuestionAnswerEmail({ name: row.name, question: row.question, answer, headline, join: !!row.list_consent, support: support(env),
      postLink: env.PLAN_ORIGIN + '/guides/' + row.slug + '#ask', callLink: env.PLAN_ORIGIN + '/luis?src=guide-question-answer#book', unsubscribeLink: env.PLAN_ORIGIN + '/unsubscribe#t=' + await unsubToken(env, t, row.id) });
    if (await send(env, { to: row.email, mail, key: 'ask-answer-' + row.id + '-' + now })) {
      sent = now;
      await q(env, 'UPDATE guide_questions SET answer_sent_at=? WHERE id=?', now, row.id).run();
    }
  }
  return t.json(view({ ...row, status: 'published', answer, answer_sent_at: sent }));
}
