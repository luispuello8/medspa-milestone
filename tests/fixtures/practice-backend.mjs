import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import worker from '../../server/plan-worker.mjs';
import * as f from './connected-lib.mjs';

export const origin = 'https://studio.test';
export function guest(extra = {}) {
  return { answers: f.A({ owned: ['chair'], team: 'solo', budget: 'unsure', email: 'unsure', ...extra }), work: { guide: f.begin() } };
}
export function medical() {
  const snapshot = guest({ role: 'rn', microDevice: 'consider', services: ['micro', 'inject'] });
  let plan = snapshot.work.guide;
  for (const [id, name] of [['micro', 'Microneedling'], ['inject', 'Botox']]) {
    plan = f.G.setIntent(plan, f.K, id, 'open', f.D);
    plan = f.G.setOffering(plan, f.K, { name, service: id, visit: id === 'inject' ? 'trt:neurotoxin' : undefined, kind: 'treatment', amount: 180, status: 'ready', minutes: 45 }, f.D);
  }
  plan = f.G.setBuy(plan, f.K, 'neurotoxin-stock', { product: 'MMV-089', status: 'researching' }, f.D);
  plan = f.G.completeMenu(f.G.saveVision(plan, f.K, f.D, 'know'), f.K, f.D);
  snapshot.work.guide = f.G.payCost(plan, f.K, 'cost:business-registration', { id: 'registration-1', amount: 150, on: f.D, settles: true });
  return snapshot;
}
export const reading = snapshot => f.guide(snapshot.work.guide, { answers: snapshot.answers });

export function backend(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec('PRAGMA foreign_keys = ON');
  const dir = new URL('../../server/migrations/', import.meta.url);
  for (const file of readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) db.exec(readFileSync(new URL(file, dir), 'utf8'));
  const DB = {
    prepare(sql) {
      return { bind(...args) { return {
        first: () => db.prepare(sql).get(...args),
        all: () => ({ results: db.prepare(sql).all(...args) }),
        run: () => ({ meta: db.prepare(sql).run(...args) })
      }; } };
    },
    async batch(statements) {
      db.exec('BEGIN');
      try {
        const rows = statements.map(s => s.run());
        db.exec('COMMIT');
        return rows;
      } catch (error) { db.exec('ROLLBACK'); throw error; }
    }
  };
  const env = { DB, PLAN_EXECUTION_GATE: 'test', PLAN_ORIGIN: origin, RESEND_API_KEY: 'fixture', PLAN_FROM_EMAIL: 'plan@example.test', RATE_PEPPER: 'fixture', TURNSTILE_SECRET: 'fixture', TURNSTILE_SITE_KEY: 'fixture' };
  const mail = new Map();
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify')
      return Response.json({ success: true, hostname: 'studio.test', action: 'save_plan' });
    assert.equal(url, 'https://api.resend.com/emails');
    const payload = JSON.parse(init.body);
    const token = (payload.html || payload.text).match(/#access=([a-f0-9]{64})/)[1];
    mail.set([payload.to].flat().join(''), token);
    return Response.json({ id: 'local-message' });
  });
  function call(path, method = 'GET', body, cookie) {
    const headers = { Origin: origin, 'Content-Type': 'application/json' };
    if (cookie) headers.Cookie = cookie;
    return worker.fetch(new Request(origin + '/api/plan/' + path, { method, headers, body: body && JSON.stringify(body) }), env, {});
  }
  async function open(email, snapshot) {
    const request = await call(snapshot ? 'request' : 'reopen', 'POST', { email, snapshot, challenge: 'approved' });
    assert.equal(request.status, 202, await request.text());
    const claimed = await call('claim', 'POST', { token: mail.get(email) });
    assert.equal(claimed.status, 200, await claimed.text());
    const cookie = claimed.headers.get('Set-Cookie').split(';')[0];
    const response = await call('current', 'GET', undefined, cookie);
    assert.equal(response.status, 200);
    return { cookie, ...await response.json() };
  }
  function save(session, snapshot, extra = {}) {
    return call('current', 'PUT', { planId: session.planId, revision: session.revision, snapshot, ...extra }, session.cookie);
  }
  function enableTestAccess(planId) {
    db.prepare("INSERT INTO plan_entitlements(plan_id,source,active_until,created_at) VALUES(?,'staging-test',?,?)").run(planId, Date.now()+86400000, Date.now());
  }
  return { db, env, mail, call, open, save, enableTestAccess };
}
