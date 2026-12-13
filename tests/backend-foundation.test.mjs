import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { backend, guest, medical, reading } from './fixtures/practice-backend.mjs';
import { G, K, D, OPENING } from './fixtures/connected-lib.mjs';
import '../public/launch-pdf.js';
import Binder from '../public/binder.js';

const maya = 'maya@example.test', chloe = 'chloe@example.test';
const expenses = g => g.money.verified.setup.groups.flatMap(group => group.lines);
const practiceRows = (db, table, id) => db.prepare('SELECT * FROM ' + table + ' WHERE practice_id=? ORDER BY rowid').all(id);

test('two founders see only their own workspace through every supported plan operation', async t => {
  const { db, call, open, save, enableTestAccess } = backend(t);
  const a = await open(maya, medical()), b = await open(chloe, guest());
  enableTestAccess(b.planId);
  assert.notEqual(a.planId, b.planId);
  assert.equal(b.snapshot.answers.role, 'esthetician');
  const original = db.prepare('SELECT snapshot, revision FROM practice_plans WHERE id=?').get(a.planId);
  const target = 'current?planId=' + a.planId;
  for (const method of ['GET', 'DELETE']) assert.equal((await call(target, method, undefined, b.cookie)).status, 404);
  assert.equal((await save(b, b.snapshot, { planId: a.planId })).status, 404);
  assert.equal((await call('current')).status, 401);
  const own = await (await call('current', 'GET', undefined, b.cookie)).json();
  assert.deepEqual(own.snapshot, b.snapshot);
  assert.deepEqual(db.prepare('SELECT snapshot, revision FROM practice_plans WHERE id=?').get(a.planId), original);
  assert.equal(practiceRows(db, 'receipts', b.planId).length, 0);
});

test('guest Foundation survives first claim and a second independent email-link session', async t => {
  const { open, call, db } = backend(t);
  const initial = guest(), first = await open(maya, initial), second = await open(maya);
  assert.equal(second.planId, first.planId);
  assert.notEqual(second.cookie, first.cookie);
  assert.deepEqual(second.snapshot, first.snapshot);
  const restored = reading(second.snapshot), local = reading(initial);
  assert.equal(restored.foundation.answers.role, 'esthetician');
  assert.equal(restored.openingDate, OPENING);
  assert.equal(expenses(restored).find(l => l.label === 'Treatment bed').evidence, 'owned');
  assert.deepEqual(restored.candles, local.candles);
  assert.deepEqual(restored.money.verified, local.money.verified);
  assert.equal(db.prepare('SELECT count(*) AS n FROM users').get().n, 1);
  assert.equal(db.prepare('SELECT count(*) AS n FROM practices').get().n, 1);
  assert.deepEqual(practiceRows(db, 'practice_members', first.planId).map(r => r.role), ['owner']);
  assert.equal((await call('current')).status, 401);
});

test('RN menu, safety, owned gear, paid registration, missing quotes and PDF survive cloud recovery', async t => {
  const { open, db } = backend(t);
  await open(maya, medical());
  const restored = await open(maya), g = reading(restored.snapshot), lines = expenses(g);
  assert(g.vision.myMenu.locked);
  assert.deepEqual(g.vision.offerings.map(o => o.service), ['micro', 'inject']);
  assert.equal(g.vision.offerings[1].visit, 'trt:neurotoxin');
  assert.equal(restored.snapshot.work.guide.buy['neurotoxin-stock'].product, 'MMV-089');
  assert.deepEqual(g.safety.services.map(s => [s.id, s.habits.map(h => h.id)]),
    [['micro', ['before', 'during', 'after']], ['inject', ['before', 'during', 'after']]]);
  assert(g.safety.credentials.services.items.some(i => i.id === 'comp:supervision'));
  const bed = lines.find(l => l.label === 'Treatment bed'), paid = lines.find(l => l.id === 'cost:business-registration');
  assert.equal(bed.evidence, 'owned'); assert.equal(bed.amount, null);
  assert.equal(paid.evidence, 'paid'); assert.equal(paid.amount, 150);
  const missing = lines.filter(l => l.evidence === 'needed');
  assert(missing.length > 0); assert(missing.every(l => l.amount === null));
  assert.deepEqual(practiceRows(db, 'receipts', restored.planId).map(r => r.amount), [150]);
  // Build 245: the one document she exports is the Opening Binder (the server no longer loads the retired Opening Plan PDF).
  const pdf = Binder.pdf(g, Binder.model(g, { inventory: G.selectInventorySummary(g), suppliers: [], safetyState: '' }));
  assert(pdf.startsWith('%PDF-')); assert.doesNotMatch(pdf, /\b(?:null|NaN|undefined)\b/);
});

test('editing and removing microneedling preserves shared tasks, payment and its audit history on reload', async t => {
  const { open, save, db, enableTestAccess } = backend(t);
  const session = await open(maya, medical()), before = reading(session.snapshot);
  assert.equal((await save(session, session.snapshot)).status, 402);
  enableTestAccess(session.planId);
  const oldAudit = practiceRows(db, 'audit_logs', session.planId);
  const oldReceipt = practiceRows(db, 'receipts', session.planId);
  assert(oldAudit.some(r => r.entity_type === 'receipts' && r.action === 'create'));
  assert(before.roadmap.items.some(i => i.id === 'step:room-device' && i.state !== 'done'));
  let plan = session.snapshot.work.guide;   // Build 154: nothing to unlock
  plan = G.setOffering(plan, K, { id: 'off:2', amount: 210 }, D);
  plan = G.setIntent(plan, K, 'micro', 'later', D);
  const change = { ...session.snapshot, work: { ...session.snapshot.work, guide: plan } };
  assert.equal((await save(session, change)).status, 200);
  const resumed = await open(maya), g = reading(resumed.snapshot);
  assert.equal(g.vision.myMenu.counts, true);
  assert.equal(g.vision.offerings.find(o => o.id === 'off:2').amount, 210);
  assert(!g.safety.services.some(s => s.id === 'micro'));
  assert(g.safety.services.some(s => s.id === 'inject'));
  assert(!g.roadmap.items.some(i => i.id === 'step:room-device'));
  assert(g.roadmap.items.some(i => i.id === 'comp:waste'));
  assert.deepEqual(practiceRows(db, 'receipts', resumed.planId), oldReceipt);
  const history = practiceRows(db, 'audit_logs', resumed.planId);
  assert.deepEqual(history.slice(0, oldAudit.length), oldAudit);
  assert.equal(expenses(g).find(l => l.id === 'cost:business-registration').amount, 150);
});

test('a separately identified advisor can read only; custom milestone metadata survives ordinary owner saves', async t => {
  const { db, open, save, call, enableTestAccess } = backend(t);
  const owner = await open(maya, medical()), other = await open(chloe, guest());
  enableTestAccess(owner.planId);
  const advisorId = practiceRows(db, 'practice_members', other.planId)[0].user_id;
  db.prepare("INSERT INTO practice_members(practice_id,user_id,role) VALUES(?,?,'advisor')").run(owner.planId, advisorId);
  const token = randomBytes(32).toString('hex'), hash = createHash('sha256').update(token).digest('hex');
  db.prepare('INSERT INTO plan_sessions(token_hash,plan_id,user_id,expires_at) VALUES(?,?,?,?)').run(hash, owner.planId, advisorId, Date.now()+600000);
  const cookie = '__Host-mm_plan=' + token;
  const read = await call('current', 'GET', undefined, cookie);
  assert.equal(read.status, 200); const advisor = await read.json();
  assert.equal(advisor.role, 'advisor'); assert.deepEqual(advisor.snapshot, owner.snapshot);
  assert.equal((await save({ ...advisor, cookie }, guest())).status, 403);
  const task = 'step:ein';
  db.prepare("UPDATE milestone_tasks SET metadata=json_set(metadata,'$.future_key','retained') WHERE practice_id=? AND task_id=?").run(owner.planId, task);
  const next = { ...owner.snapshot, work: { ...owner.snapshot.work, guide: G.pinStep(owner.snapshot.work.guide, K, task, D) } };
  assert.equal((await save(owner, next)).status, 200);
  const row = db.prepare('SELECT metadata, assigned_week FROM milestone_tasks WHERE practice_id=? AND task_id=?').get(owner.planId, task);
  assert(row.assigned_week); assert.equal(JSON.parse(row.metadata).future_key, 'retained');
  assert(Array.isArray(JSON.parse(row.metadata).linked_ledger_ids));
});
