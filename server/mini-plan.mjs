/* The free Mini Opening Plan from /start (Build 199).
 *
 * The path:
 *   /start "Email me my free Mini Plan" -> sheet (email, optional tips box, Turnstile "mini_plan")
 *   -> POST /api/mini-plan {email, scenario, visits[], worries[], treatment, device, src, tips, token}
 *   -> the server works the numbers itself from public/start-scenarios.js (the page's own sample practices)
 *   -> a row in mini_plan_leads + one email (renderMiniPlanEmail), with the 7-page Starter Opening Plan PDF attached (Build 203:
 *      public/starter-plan.js works out the pages from the same picks and the app's knowledge; MMPdf.buildStarter draws them).
 * The page's numbers are never trusted: only the sample practice and the weekly visits are taken, and clamped.
 * Tips are a separate, unticked choice. The email never adds her to anything else.
 * Unsubscribe: /unsubscribe#t=TOKEN posts to /api/mini-plan/unsubscribe (a link scanner opening the page changes nothing).
 * One email per address per 10 minutes, at most 3 a day; 10 requests an hour per network.
 */
import '../public/start-scenarios.js';
import '../public/launch-guide-knowledge.js';
import '../public/launch-pdf.js';
import '../public/pdf-logo.js';
import '../public/starter-plan.js';
import { renderMiniPlanEmail } from './sales-email.mjs';

const MIN = 60000, DAY = 86400000;
const q = (env, sql, ...args) => env.DB.prepare(sql).bind(...args);
export const EMAIL = /^[^\s@<>"',;]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

/* Build 351: the action is the name the page gave the check. A question on a guide uses its own (guide_question). */
export async function challenge(req, env, token, action = 'mini_plan') {
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  const params = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: req.headers.get('CF-Connecting-IP') || '' });
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: params });
  if (!r.ok) return false;
  const v = await r.json();
  return v.success === true && v.hostname === new URL(env.PLAN_ORIGIN).hostname && v.action === action;
}

/* The Starter Opening Plan PDF for the same picks, as base64 for the email. Returns '' if it cannot be built:
   the email still goes out with her numbers and steps. */
export function starterPdfFor(scenario, visits, picks = {}, startUrl, today) {
  try {
    const P = globalThis.MMStartPlan;
    const list = Array.isArray(visits) ? visits.slice(0, 6).map(v => (typeof v === 'number' && isFinite(v) ? Math.round(v * 10) / 10 : NaN)) : [];
    const worries = Array.isArray(picks.worries) ? picks.worries.slice(0, 8).filter(w => P.WORRIES.includes(w)) : [];
    const treatment = P.TREATMENTS.includes(picks.treatment) ? picks.treatment : '';
    const model = globalThis.MMStarterPlan.model(scenario, list, { worries, treatment }, { today, startUrl });
    if (!model) return '';
    const pdf = globalThis.MMPdf.buildStarter(model);
    let bin = '';
    for (let i = 0; i < pdf.length; i += 8192) bin += String.fromCharCode.apply(null, Array.from(pdf.slice(i, i + 8192), c => c.charCodeAt(0) & 255));
    return btoa(bin);
  } catch (e) {
    console.error('starter pdf failed', e && e.message);
    return '';
  }
}

/* The plan she gets, worked out here from the scenario, visits and what she tapped (Build 202). Unknown picks are dropped. */
export function miniPlanFor(scenario, visits, picks = {}) {
  const P = globalThis.MMStartPlan;
  const list = Array.isArray(visits) ? visits.slice(0, 6).map(v => (typeof v === 'number' && isFinite(v) ? Math.round(v * 10) / 10 : NaN)) : [];
  const worries = Array.isArray(picks.worries) ? picks.worries.slice(0, 8).filter(w => P.WORRIES.includes(w)) : [];
  const treatment = P.TREATMENTS.includes(picks.treatment) ? picks.treatment : '';
  return P.mini(scenario, list, { worries, treatment });
}

export async function handleMiniPlan(req, env, ctx, path, t) {
  if (req.method !== 'POST') return t.json({ error: 'Method not allowed.' }, 405);
  if (req.headers.get('Origin') !== env.PLAN_ORIGIN) return t.json({ error: 'Invalid origin.' }, 403);
  const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
  if (!await t.rate(env, 'mini:' + ip, path === '/api/mini-plan/unsubscribe' ? 30 : 10)) return t.json({ error: 'Too many tries. Try again in an hour.' }, 429);
  let b;
  try { b = await t.body(req); } catch { return t.json({ error: 'Invalid request.' }, 400); }

  if (path === '/api/mini-plan/unsubscribe') {
    const token = typeof b.token === 'string' && /^[a-f0-9]{64}$/.test(b.token) ? b.token : '';
    if (!token) return t.json({ error: 'Invalid link.' }, 400);
    const h = await t.hash(token), now = Date.now();
    const row = await q(env, 'UPDATE mini_plan_leads SET tips_consent=0,unsubscribed_at=COALESCE(unsubscribed_at,?) WHERE unsubscribe_hash=? RETURNING email', now, h).first();
    if (row) await q(env, 'UPDATE mini_plan_leads SET tips_consent=0,unsubscribed_at=COALESCE(unsubscribed_at,?) WHERE email=?', now, row.email).run();
    /* Build 351: the same page takes her off The Future Founders Club, which she can join with a question on a guide.
       One tap stops every list for that address. The questions table exists only where that feature is released,
       so a database without it is not an error. */
    let asked = null;
    try {
      asked = await q(env, 'UPDATE guide_questions SET list_consent=0,unsubscribed_at=COALESCE(unsubscribed_at,?) WHERE unsubscribe_hash=? RETURNING email', now, h).first();
      const email = (row || asked || {}).email;
      if (email) await q(env, 'UPDATE guide_questions SET list_consent=0,unsubscribed_at=COALESCE(unsubscribed_at,?) WHERE email=?', now, email).run();
      if (asked && !row) await q(env, 'UPDATE mini_plan_leads SET tips_consent=0,unsubscribed_at=COALESCE(unsubscribed_at,?) WHERE email=?', now, asked.email).run();
    } catch (e) {}
    return row || asked ? t.json({ ok: true }) : t.json({ error: 'This link is not valid.' }, 404);
  }
  if (path !== '/api/mini-plan') return t.json({ error: 'Not found.' }, 404);

  const email = typeof b.email === 'string' ? b.email.trim() : '';
  if (email.length > 254 || !EMAIL.test(email)) return t.json({ error: 'Check your email address.' }, 400);
  const plan = miniPlanFor(b.scenario, b.visits, { worries: b.worries, treatment: b.treatment });
  if (!plan) return t.json({ error: 'Pick a sample practice first.' }, 400);
  if (!await challenge(req, env, b.token)) return t.json({ error: 'Verification failed. Try again.', retry: true }, 403);

  const now = Date.now();
  const recent = await q(env, 'SELECT COUNT(*) AS n, MAX(created_at) AS last FROM mini_plan_leads WHERE email=? AND created_at>?', email, now - DAY).first();
  if (recent.last && recent.last > now - 10 * MIN) return t.json({ ok: true, again: true });   // already on its way
  if (recent.n >= 3) return t.json({ ok: true, again: true });

  const tips = b.tips === true ? 1 : 0;
  const src = typeof b.src === 'string' ? b.src.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40) : '';
  const device = ['phone', 'tablet', 'desktop'].includes(b.device) ? b.device : '';
  const token = t.rand(), id = crypto.randomUUID();
  await q(env, 'INSERT INTO mini_plan_leads(id,email,src,scenario,visits,device,tips_consent,consent_at,unsubscribe_hash,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)',
    id, email, src || null, plan.id, plan.rows.map(r => Math.round(r.weekly * 10)).join('-'), device || null, tips, tips ? now : null, await t.hash(token), now).run();

  const support = env.SUPPORT_EMAIL || 'support@medspamilestone.com';
  const pdf = starterPdfFor(b.scenario, b.visits, { worries: b.worries, treatment: b.treatment }, env.PLAN_ORIGIN + '/start?src=starter-pdf', new Date(now).toISOString().slice(0, 10));
  const mail = renderMiniPlanEmail({ plan, startLink: env.PLAN_ORIGIN + '/start?src=mini-plan-email', unsubscribeLink: env.PLAN_ORIGIN + '/unsubscribe#t=' + token, support, tips: !!tips, attached: !!pdf });
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': 'mini-' + id },
    body: JSON.stringify({ from: env.PLAN_FROM_EMAIL, to: [email], reply_to: support, subject: mail.subject, html: mail.html, text: mail.text, ...(pdf ? { attachments: [{ filename: 'Starter-Opening-Plan.pdf', content: pdf }] } : {}) })
  });
  if (!r.ok) return t.json({ error: 'We could not send the email right now. Try again in a minute.' }, 502);
  await q(env, 'UPDATE mini_plan_leads SET sent_at=? WHERE id=?', Date.now(), id).run();
  return t.json({ ok: true, plan: { label: plan.label, coverPerWeek: plan.coverPerWeek } });
}
