#!/usr/bin/env node
/* The sales funnel from the server's own records (Build 199). Read-only.
 *
 *   npm run -s funnel            last 30 days on the test database
 *   npm run -s funnel -- 7       last 7 days
 *
 * Shows, by source and by device: Mini Plan leads, purchases, refunds, saved plans,
 * and email-assisted purchases (a purchase whose email asked for a Mini Plan first).
 * Visits, demo use and checkout starts live in Umami (docs/funnel-tracking.md); this script has the money side.
 * Needs a wrangler login. If CF_API_TOKEN is set for another account, run: env -u CF_API_TOKEN npm run -s funnel
 */
import { execSync } from 'node:child_process';

const days = Math.max(1, Math.min(365, Number(process.argv[2]) || 30));
const since = Date.now() - days * 86400000;
const CONFIG = 'wrangler.plan-staging.jsonc';   // binding DB = medspa-milestone-plan-staging

function d1(sql) {
  // One line, double-quoted: the same way scripts/release.mjs runs wrangler, so it works in cmd and bash.
  const out = execSync('npx --yes wrangler@4 d1 execute DB --remote -c ' + CONFIG + ' --json --command "' + sql.replace(/\s+/g, ' ') + '"', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return JSON.parse(out.slice(out.indexOf('[')))[0].results;
}

const purchases = d1(`SELECT COALESCE(NULLIF(src,''),'(none)') AS src, COALESCE(device,'(none)') AS device, state, plan_id IS NOT NULL AS saved,
  EXISTS(SELECT 1 FROM mini_plan_leads l WHERE l.email=p.email AND l.created_at<p.paid_at) AS assisted
  FROM purchases p WHERE paid_at>=${since} AND livemode=0`);
const leads = d1(`SELECT COALESCE(NULLIF(src,''),'(none)') AS src, COALESCE(device,'(none)') AS device, tips_consent AS tips, sent_at IS NOT NULL AS sent
  FROM mini_plan_leads WHERE created_at>=${since}`);

function table(key) {
  const rows = new Map();
  const row = k => rows.get(k) || rows.set(k, { leads: 0, tips: 0, bought: 0, refunded: 0, saved: 0, assisted: 0 }).get(k);
  for (const l of leads) { const r = row(l[key]); r.leads++; r.tips += l.tips; }
  for (const p of purchases) { const r = row(p[key]); r.bought++; if (p.state !== 'paid') r.refunded++; r.saved += p.saved; r.assisted += p.assisted; }
  console.log(`\nBy ${key}`);
  console.table(Object.fromEntries([...rows].sort((a, b) => b[1].bought - a[1].bought || b[1].leads - a[1].leads)));
}

console.log(`Medspa Milestone funnel, test database, last ${days} days (test-mode payments only)`);
console.log(`Mini Plan leads: ${leads.length} (${leads.filter(l => l.sent).length} sent, ${leads.filter(l => l.tips).length} asked for tips)`);
console.log(`Purchases: ${purchases.length} (${purchases.filter(p => p.state !== 'paid').length} refunded or disputed, ${purchases.filter(p => p.saved).length} saved a plan, ${purchases.filter(p => p.assisted).length} email-assisted)`);
table('src');
table('device');
