/* Purchases from the /start payment link (Build 197).
 *
 * The money path:
 *   /start "$89" -> Stripe Payment Link (client_reference_id carries src, sample practice, visits, device)
 *   -> Stripe-signed webhook checkout.session.completed -> a row in `purchases` + the welcome email
 *   -> /welcome?session_id=... claims the purchase once (buyer cookie) -> the assessment
 *   -> at her result, /api/buy/attach saves her plan to a verified account with 12 months of access.
 *
 * Trust: a purchase exists only after a webhook whose signature checks out with STRIPE_BUY_WEBHOOK_SECRET.
 * No Stripe secret key is needed: the signed event carries everything we record.
 * Live events are refused unless BUY_LIVE is "on" (it is off everywhere until Lu approves the whole journey).
 * Refunds and disputes end access (charge.refunded, charge.dispute.created).
 */
import { verifySignature } from './test-checkout.mjs';
import { renderWelcomeEmail } from './sales-email.mjs';

const DAY = 86400000, BUYER = '__Host-mm_buy', CLAIM_WINDOW = 3 * 3600000, LINK_DAYS = 7;
const q = (env, sql, ...args) => env.DB.prepare(sql).bind(...args);
const SCENARIOS = ['solo', 'boutique', 'advanced'];

/* "reel01__solo_10-10-10_m" -> {src, scenario, visits:[1,1,1] weekly, device}. Anything unexpected becomes empty. */
export function parseRef(ref) {
  const out = { src: '', scenario: '', visits: '', device: '' };
  if (typeof ref !== 'string' || !/^[A-Za-z0-9_-]{1,200}$/.test(ref)) return out;
  const [src, rest = ''] = ref.split('__');
  out.src = src.toLowerCase().slice(0, 40);
  const [scenario, visits, device] = rest.split('_');
  if (SCENARIOS.includes(scenario)) out.scenario = scenario;
  if (/^\d{1,3}(-\d{1,3}){0,5}$/.test(visits || '')) out.visits = visits.split('-').map(n => Math.min(120, Number(n))).join('-');
  if (['p', 't', 'd'].includes(device)) out.device = { p: 'phone', t: 'tablet', d: 'desktop' }[device];
  return out;
}

function buyerCookie(token, maxAge) { return BUYER + '=' + token + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' + maxAge; }
function buyerToken(req) { const v = req.headers.get('Cookie')?.split(';').map(x => x.trim()).find(x => x.startsWith(BUYER + '='))?.slice(BUYER.length + 1); return v && /^[a-f0-9]{64}$/.test(v) ? v : ''; }

function liveAllowed(env, live) { return live ? env.BUY_LIVE === 'on' : true; }
function config(env) {
  const amount = Number(env.BUY_AMOUNT_CENTS), days = Number(env.BUY_ACCESS_DAYS);
  if (!/^whsec_[A-Za-z0-9]+$/.test(env.STRIPE_BUY_WEBHOOK_SECRET || '') || !/^plink_[A-Za-z0-9]+$/.test(env.STRIPE_BUY_LINK_ID || '')) return null;
  if (!Number.isSafeInteger(amount) || amount < 50 || !Number.isSafeInteger(days) || days < 1 || days > 3650) return null;
  return { amount, days, link: env.STRIPE_BUY_LINK_ID };
}
const info = p => ({
  state: p.state, email: p.email, paidAt: p.paid_at, accessUntil: p.access_until,
  guaranteeUntil: p.paid_at + 14 * DAY, hasPlan: !!p.plan_id, scenario: p.scenario || '', visits: p.visits || '', src: p.src || ''
});

async function readBounded(req) {
  const reader = req.body?.getReader(); if (!reader) throw Error('Missing event');
  const d = new TextDecoder(), parts = []; let total = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; total += value.byteLength; if (total > 262144) { await reader.cancel(); throw Error('Event too large'); } parts.push(d.decode(value, { stream: true })); }
  parts.push(d.decode()); return parts.join('');
}

async function sendWelcome(env, t, p, link) {
  const mail = renderWelcomeEmail({ link, amountCents: p.amount_cents, paidAt: p.paid_at, accessUntil: p.access_until, support: env.SUPPORT_EMAIL || 'support@medspamilestone.com' });
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': 'welcome-' + p.session_id },
    body: JSON.stringify({ from: env.PLAN_FROM_EMAIL, to: [p.email], reply_to: env.SUPPORT_EMAIL || 'support@medspamilestone.com', subject: mail.subject, html: mail.html, text: mail.text })
  });
  if (!r.ok) throw Error('Welcome email failed ' + r.status);
}

export async function handleBuyWebhook(req, env, ctx, t) {
  const c = config(env);
  if (!c) return new Response('Purchases are not configured', { status: 503 });
  let raw; try { raw = await readBounded(req); } catch { return new Response('Invalid event', { status: 400 }); }
  if (!await verifySignature(raw, req.headers.get('Stripe-Signature'), env.STRIPE_BUY_WEBHOOK_SECRET)) return new Response('Invalid signature', { status: 400 });
  let event; try { event = JSON.parse(raw); } catch { return new Response('Invalid event', { status: 400 }); }
  const live = event.livemode === true;
  if (!liveAllowed(env, live)) return new Response('Live events not accepted', { status: 400 });
  const o = event.data?.object || {};
  try {
    if (event.type === 'checkout.session.completed') {
      const email = typeof o.customer_details?.email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.customer_details.email.trim()) ? o.customer_details.email.trim().toLowerCase().slice(0, 254) : '';
      if (o.payment_link !== c.link || o.mode !== 'payment' || o.payment_status !== 'paid' || o.status !== 'complete' ||
        o.amount_total !== c.amount || o.currency !== 'usd' || o.livemode !== live || typeof o.id !== 'string' || !/^cs_(test|live)_[A-Za-z0-9]+$/.test(o.id) || !email)
        return new Response('Ignored');
      const ref = parseRef(o.client_reference_id), now = Date.now(), paidAt = Number.isInteger(o.created) ? Math.min(now, o.created * 1000) : now;
      const link = t.rand(), linkHash = await t.hash(link);
      const pi = typeof o.payment_intent === 'string' && /^pi_[A-Za-z0-9]+$/.test(o.payment_intent) ? o.payment_intent : null;
      const row = await q(env, `INSERT INTO purchases(session_id,livemode,payment_intent,email,amount_cents,currency,src,scenario,visits,device,paid_at,access_until,link_hash,link_expires_at)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(session_id) DO NOTHING RETURNING *`,
        o.id, live ? 1 : 0, pi, email, o.amount_total, o.currency, ref.src || null, ref.scenario || null, ref.visits || null, ref.device || null,
        paidAt, paidAt + c.days * DAY, linkHash, now + LINK_DAYS * DAY).first();
      if (!row) return new Response('Already handled');
      const welcome = sendWelcome(env, t, row, env.PLAN_ORIGIN + '/welcome#link=' + link).catch(e => console.error('buy', 'welcome-email', e?.message || 'Error'));
      if (ctx?.waitUntil) ctx.waitUntil(welcome); else await welcome;
      return new Response('OK');
    }
    if (event.type === 'charge.refunded' || event.type === 'charge.dispute.created') {
      const pi = o.payment_intent;
      if (typeof pi !== 'string' || !/^pi_[A-Za-z0-9]+$/.test(pi)) return new Response('Ignored');
      if (event.type === 'charge.refunded' && !(o.amount_refunded > 0)) return new Response('Ignored');
      const state = event.type === 'charge.refunded' ? 'refunded' : 'disputed', now = Date.now();
      await env.DB.batch([
        q(env, "UPDATE purchases SET state=?, ended_at=COALESCE(ended_at,?) WHERE payment_intent=? AND state='paid'", state, now, pi),
        q(env, 'UPDATE plan_entitlements SET revoked_at=COALESCE(revoked_at,?) WHERE plan_id IN (SELECT plan_id FROM purchases WHERE payment_intent=? AND plan_id IS NOT NULL)', now, pi),
        q(env, 'DELETE FROM plan_sessions WHERE plan_id IN (SELECT plan_id FROM purchases WHERE payment_intent=? AND plan_id IS NOT NULL)', pi)
      ]);
      return new Response('OK');
    }
    return new Response('Ignored');
  } catch (e) { console.error('buy', 'webhook', e?.message || 'Error'); return new Response('Webhook processing failed', { status: 500 }); }
}

async function current(env, t, req) {
  const tok = buyerToken(req); if (!tok) return null;
  return q(env, 'SELECT * FROM purchases WHERE buyer_hash=?', await t.hash(tok)).first();
}
async function signIn(env, t, planId) {
  const token = t.rand();
  await q(env, 'INSERT INTO plan_sessions(token_hash,plan_id,expires_at) VALUES(?,?,?)', await t.hash(token), planId, Date.now() + 30 * DAY).run();
  return t.planCookie(token, 30 * 86400);
}

/* Browser routes under /api/buy/. Same-origin POSTs only. */
export async function handleBuy(req, env, ctx, path, t) {
  if (path === '/api/buy/webhook' && req.method === 'POST') return handleBuyWebhook(req, env, ctx, t);
  if (!config(env)) return t.json({ error: 'Purchases are not open yet.' }, 503);
  if (req.method !== 'GET' && req.headers.get('Origin') !== env.PLAN_ORIGIN) return t.json({ error: 'Invalid origin.' }, 403);
  if (!await t.rate(env, 'buy:' + (req.headers.get('CF-Connecting-IP') || 'unknown'), 120)) return t.json({ error: 'Too many attempts. Try again later.' }, 429);
  try {
    // Public yes/no only. Use completed UTC days so polling cannot reveal the time of a sale.
    if (path === '/api/buy/recent' && req.method === 'GET') {
      if (env.BUY_LIVE !== 'on') return t.json({ recent: false });
      const end = Math.floor(Date.now() / DAY) * DAY;
      const row = await q(env, `SELECT 1 AS found FROM purchases
        WHERE livemode=1 AND state='paid' AND ended_at IS NULL
          AND paid_at>=? AND paid_at<? LIMIT 1`, end - 7 * DAY, end).first();
      return t.json({ recent: row?.found === 1 });
    }
    if (path === '/api/buy/me' && req.method === 'GET') {
      const p = await current(env, t, req);
      return p ? t.json(info(p)) : t.json({ error: 'No purchase on this browser.' }, 404);
    }
    if (path === '/api/buy/claim' && req.method === 'POST') {
      const b = await t.body(req), now = Date.now();
      let p = null;
      if (typeof b.session_id === 'string' && /^cs_(test|live)_[A-Za-z0-9]{8,200}$/.test(b.session_id)) {
        p = await q(env, 'SELECT * FROM purchases WHERE session_id=?', b.session_id).first();
        if (!p) return t.json({ state: 'pending' }, 202);   // the webhook has not arrived yet; the page asks again
        const mine = await current(env, t, req);
        if (mine && mine.session_id === p.session_id) return t.json(info(mine));
        if (p.welcome_claimed_at || p.paid_at < now - CLAIM_WINDOW) return t.json({ error: 'This page was already opened. Use the link in your welcome email.', useEmail: true }, 403);
      } else if (typeof b.link === 'string' && /^[a-f0-9]{64}$/.test(b.link)) {
        p = await q(env, 'SELECT * FROM purchases WHERE link_hash=? AND link_expires_at>?', await t.hash(b.link), now).first();
        if (!p) return t.json({ error: 'This link has expired. Write to us and we will send a new one.', expired: true }, 403);
      } else return t.json({ error: 'Invalid link.' }, 400);
      if (p.state !== 'paid') return t.json({ error: 'This purchase was refunded, so access has ended.', ended: true }, 403);
      const token = t.rand();
      const done = await q(env, 'UPDATE purchases SET buyer_hash=?, welcome_claimed_at=COALESCE(welcome_claimed_at,?) WHERE session_id=? RETURNING *', await t.hash(token), now, p.session_id).first();
      return t.json(info(done), 200, { 'Set-Cookie': buyerCookie(token, 30 * 86400) });
    }
    if (path === '/api/buy/attach' && req.method === 'POST') {
      const p = await current(env, t, req), now = Date.now();
      if (!p) return t.json({ error: 'Open the link in your welcome email first.' }, 401);
      if (p.state !== 'paid' || p.access_until <= now) return t.json({ error: 'This purchase no longer has access.' }, 403);
      if (p.plan_id) return t.json({ planId: p.plan_id, existing: true }, 200, { 'Set-Cookie': await signIn(env, t, p.plan_id) });
      const b = await t.body(req);
      const snapshot = JSON.stringify(t.cleanSnapshot(b.snapshot)), id = crypto.randomUUID();
      const token = t.rand();
      await env.DB.batch([
        q(env, "INSERT INTO practice_plans(id,email,snapshot,created_at,updated_at,verified_at) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM purchases WHERE session_id=? AND plan_id IS NULL AND state='paid')", id, p.email, snapshot, now, now, now, p.session_id),
        q(env, 'UPDATE purchases SET plan_id=? WHERE session_id=? AND plan_id IS NULL AND EXISTS(SELECT 1 FROM practice_plans WHERE id=?)', id, p.session_id, id),
        q(env, "INSERT INTO plan_entitlements(plan_id,source,active_until,created_at) SELECT plan_id,'staging-test',access_until,paid_at FROM purchases WHERE session_id=? AND plan_id=?", p.session_id, id),
        q(env, 'INSERT INTO plan_sessions(token_hash,plan_id,expires_at) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM purchases WHERE session_id=? AND plan_id=?)', await t.hash(token), id, now + 30 * DAY, p.session_id, id)
      ]);
      const linked = await q(env, 'SELECT plan_id FROM purchases WHERE session_id=?', p.session_id).first();
      if (linked?.plan_id !== id) return t.json({ planId: linked.plan_id, existing: true }, 200, { 'Set-Cookie': await signIn(env, t, linked.plan_id) });
      return t.json({ planId: id, existing: false }, 201, { 'Set-Cookie': t.planCookie(token, 30 * 86400) });
    }
    return t.json({ error: 'Not found.' }, 404);
  } catch (e) { console.error('buy', path, e?.message || 'Error'); return t.json({ error: 'We could not complete that. Your plan in this browser is unchanged.' }, 400); }
}
