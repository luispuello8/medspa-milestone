import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import { buildHealth, canonicalStringify, compileKnowledge, LIBRARIES, materialProjection, validateKnowledge } from '../scripts/compile-knowledge.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const manifest = JSON.parse(readFileSync(resolve(root, 'knowledge/manifest.json'), 'utf8'));
const release = JSON.parse(readFileSync(resolve(root, 'knowledge/releases/' + manifest.id + '.json'), 'utf8'));
const drafts = JSON.parse(readFileSync(resolve(root, 'knowledge/drafts/warnings.json'), 'utf8'));
const require = createRequire(import.meta.url);
const engine = require('../public/launch-engine.js');
const clone = value => JSON.parse(JSON.stringify(value));

function validated(change) {
  const records = clone(release.records);
  change(records);
  return validateKnowledge({ manifest, records, drafts });
}

function inCopy(run) {
  const destination = mkdtempSync(resolve(tmpdir(), 'mm-knowledge-'));
  try {
    cpSync(resolve(root, 'knowledge'), resolve(destination, 'knowledge'), { recursive: true });
    cpSync(resolve(root, 'public/launch-engine.js'), resolve(destination, 'public/launch-engine.js'));
    cpSync(resolve(root, 'public/launch-knowledge.js'), resolve(destination, 'public/launch-knowledge.js'));
    return run(destination);
  } finally { rmSync(destination, { recursive: true, force: true }); }
}

test('published pilot compiles reproducibly and passes the actual runtime validator', () => {
  const first = compileKnowledge({ rootDir: root, check: true });
  const second = compileKnowledge({ rootDir: root, write: false });
  assert.deepEqual(engine.validateSnapshot(first.snapshot), { valid: true, errors: [] });
  assert.equal(canonicalStringify(first.snapshot), canonicalStringify(second.snapshot));
  assert.deepEqual([...first.outputs], [...second.outputs]);
  assert.deepEqual(Object.keys(first.health.libraries), [...LIBRARIES]);
});

test('draft legal research never enters the released snapshot or browser bundle', () => {
  const bundle = readFileSync(resolve(root, 'public/launch-knowledge.js'), 'utf8');
  for (const draft of drafts) {
    assert.ok(!release.records.some(record => record.id === draft.id));
    assert.ok(!bundle.includes(draft.id));
  }
  assert.equal(release.records.filter(record => record.library === 'warnings').length, 0);
});

test('browser knowledge is deeply immutable and the same JSON as the release', () => {
  const context = vm.createContext({});
  vm.runInContext(readFileSync(resolve(root, 'public/launch-knowledge.js'), 'utf8'), context);
  assert.equal(JSON.stringify(context.MMKnowledge), JSON.stringify(release));
  assert.equal(Object.isFrozen(context.MMKnowledge), true);
  assert.equal(Object.isFrozen(context.MMKnowledge.records[0].body), true);
  assert.throws(() => vm.runInContext('"use strict"; MMKnowledge.records[0].title = "changed";', context), /read only|Cannot assign/);
});

test('unknown state coverage and unsupported specialties remain explicit', () => {
  const health = buildHealth(release, drafts, manifest.asOf, manifest.pilotScope);
  assert.deepEqual(health.researchedStates, []);
  assert.equal(health.publishedStateWarnings, 0);
  for (const service of ['svc:inject', 'svc:laser', 'svc:body', 'svc:unsure']) {
    const record = release.records.find(record => record.id === service);
    assert.equal(record.body.support, 'not_supported_yet');
    assert.equal(record.body.needs.length, 0);
  }
  const result = validated(records => { records.find(r => r.library === 'coverage').body.level = 'researched'; });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(error => error.includes('wildcard coverage')));
});

test('live records cannot depend on missing or draft knowledge', () => {
  for (const reference of ['eq:no-such-device', drafts[0].id]) {
    const result = validated(records => records.find(r => r.id === 'svc:skin').body.needs.push({ ref: reference, importance: 'common' }));
    assert.equal(result.valid, false);
    assert.ok(result.errors.some(error => error.includes('missing or unpublished')));
  }
});

test('duplicate identities, unknown capabilities and dependency cycles fail compilation validation', () => {
  assert.ok(validated(records => records.push(clone(records[0]))).errors.some(error => error.includes('Duplicate record ID')));
  assert.ok(validated(records => records.find(r => r.id === 'svc:skin').body.needs.push({ ref: 'cap:magic', importance: 'common' })).errors.some(error => error.includes('missing or unpublished')));
  const cycle = validated(records => records.find(r => r.id === 'ms:scope').body.after.push({ ref: 'ms:opening', strict: false }));
  assert.ok(cycle.errors.some(error => error.includes('dependency cycle')));
});

test('factual vendor statements cannot use editorial metadata to bypass evidence', () => {
  const result = validated(records => {
    const vendor = records.find(r => r.id === 'tech:ar');
    vendor.editorial = true;
    vendor.sources = [];
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(error => error.includes('published factual content needs a verified source')));
  assert.ok(result.errors.some(error => error.includes('sourceIndex')));
});

test('sources need safe URLs and real dates no later than their verification', () => {
  assert.ok(validated(records => { records.find(r => r.id === 'res:ncsbn').sources[0].url = 'javascript:alert(1)'; }).errors.some(error => error.includes('source 0')));
  assert.ok(validated(records => { records.find(r => r.id === 'res:ncsbn').sources[0].retrievedAt = '2026-02-30'; }).errors.some(error => error.includes('source 0')));
  assert.ok(validated(records => { records.find(r => r.id === 'res:ncsbn').sources[0].retrievedAt = '2026-12-01'; }).errors.some(error => error.includes('retrieval cannot follow')));
});

test('the pilot has no numeric market prices or silently duplicated combined-overhead placeholders', () => {
  const costs = release.records.filter(record => record.library === 'costs');
  assert.ok(costs.length > 0);
  assert.ok(costs.every(record => !Object.hasOwn(record.body, 'amount') && record.body.required === false));
  assert.deepEqual(release.records.find(r => r.id === 'ms:tech').body.costSlots, ['slot:software']);
  assert.deepEqual(release.records.find(r => r.id === 'ms:room').body.costSlots, ['slot:cleaning', 'slot:equipment-maintenance']);
  for (const record of release.records.filter(r => r.id.startsWith('cost:micro-'))) assert.equal(record.body.itemRef, 'eq:micro-device');
});

test('numerical reference prices need a source, basis and timely expiry', () => {
  const result = validated(records => { records.find(r => r.id === 'cost:chair').body.amount = 100; });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(error => error.includes('reference amounts')));
  assert.ok(result.errors.some(error => error.includes('verified source')));
});

test('health checking reports stale records without relabeling them as researched', () => {
  const future = buildHealth(release, drafts, '2027-04-01', manifest.pilotScope);
  assert.equal(future.reviewDue.length, release.records.length);
  assert.deepEqual(future.researchedStates, []);
  assert.equal(future.numericalReferencePrices, 0);
});

test('a released snapshot cannot be overwritten even with internally valid records', () => inCopy(destination => {
  const path = resolve(destination, 'knowledge/records/milestones.json');
  const records = JSON.parse(readFileSync(path, 'utf8'));
  records[0].title += ' revised';
  records[0].version += 1;
  writeFileSync(path, JSON.stringify(records));
  assert.throws(() => compileKnowledge({ rootDir: destination }), /immutable/);
}));

test('substantive changes require material revisions; copy edits require only record revisions', () => {
  const nextManifest = { ...manifest, id: 'test.pilot.2', previousSnapshot: release.id };
  const records = clone(release.records);
  const scope = records.find(r => r.id === 'ms:scope');
  scope.version += 1;
  scope.body.action = 'A changed action requires a new confirmation context.';
  const invalid = validateKnowledge({ manifest: nextManifest, records, drafts, previous: release });
  assert.ok(invalid.errors.some(error => error.includes('higher materialVersion')));
  scope.materialVersion += 1;
  assert.equal(validateKnowledge({ manifest: nextManifest, records, drafts, previous: release }).valid, true);
  const copy = clone(release.records);
  const edited = copy.find(r => r.id === 'ms:scope');
  const before = clone(edited);
  edited.title += ' — clearer title'; edited.version += 1;
  assert.deepEqual(materialProjection(edited), materialProjection(before));
  assert.equal(validateKnowledge({ manifest: nextManifest, records: copy, drafts, previous: release }).valid, true);
});

test('record retirement is explicit and version history cannot be skipped', () => {
  const records = release.records.filter(record => record.id !== 'cost:domain');
  const nextManifest = { ...manifest, id: 'test.pilot.2', previousSnapshot: release.id };
  assert.ok(validateKnowledge({ manifest: nextManifest, records, drafts, previous: release }).errors.some(error => error.includes('retiredRecordIds')));
  nextManifest.retiredRecordIds = ['cost:domain'];
  assert.equal(validateKnowledge({ manifest: nextManifest, records, drafts, previous: release }).valid, true);
  inCopy(destination => {
    const path = resolve(destination, 'knowledge/manifest.json');
    writeFileSync(path, JSON.stringify({ ...manifest, id: 'test.pilot.2', previousSnapshot: null }));
    assert.throws(() => compileKnowledge({ rootDir: destination }), /previousSnapshot/);
  });
});

test('source changes and factual summaries cannot be hidden as cosmetic revisions', () => {
  const nextManifest = { ...manifest, id: 'test.evidence.next', previousSnapshot: release.id };
  for (const change of [
    record => { record.body.summary = 'A changed factual supplier description.'; },
    record => { record.sources[0].locator = 'A different source passage supporting a revised scope.'; }
  ]) {
    const records = clone(release.records);
    const supplier = records.find(r => r.id === 'sup:circadia');
    supplier.version += 1; change(supplier);
    const result = validateKnowledge({ manifest: nextManifest, records, drafts, previous: release });
    assert.ok(result.errors.some(error => error.includes('sup:circadia') && error.includes('higher materialVersion')));
  }
});

const recognitionProfile = {
  id: 'recognition-fixture', state: 'Massachusetts', role: 'np', stage: 'planning',
  services: ['svc:skin'], locationId: 'same-practice-location', biggestChallenge: 'technology',
  assets: [], subscriptions: [], answers: {}
};

test('published variants recognize existing work through the canonical plan', () => {
  const cases = [
    [{ foundation: 'reviewed', location: 'secured', suppliers: 'accounts', digital: ['booking', 'payments'] }, {
      'ms:entity': 'Build on your reviewed business foundation',
      'ms:space': 'Review the space you have',
      'ms:suppliers': 'Review your existing supplier accounts',
      'ms:tech': 'Make your current tools work together'
    }],
    [{ foundation: 'started', location: 'found', suppliers: 'started', digital: [] }, {
      'ms:entity': 'Continue your business setup',
      'ms:space': "Review the space you've found",
      'ms:suppliers': 'Follow up on your supplier shortlist',
      'ms:tech': 'Build your digital foundation'
    }]
  ];
  for (const [answers, titles] of cases) {
    const plan = engine.buildPlan({ profile: { ...recognitionProfile, answers }, progress: {}, snapshot: release, asOf: manifest.asOf });
    for (const [id, title] of Object.entries(titles)) {
      const item = plan.items.find(item => item.ref.id === id);
      assert.equal(item.title, title);
      assert.ok(item.openConfirmations.length > 0, id + ' must retain its real questions');
    }
  }
  const unsure = engine.buildPlan({ profile: { ...recognitionProfile, answers: {
    foundation: { value: 'reviewed', certainty: 'unsure' }, digital: { value: ['booking'], certainty: 'unsure' }
  } }, progress: {}, snapshot: release, asOf: manifest.asOf });
  assert.equal(unsure.items.find(item => item.ref.id === 'ms:entity').title, 'Organize the business foundation');
  assert.equal(unsure.items.find(item => item.ref.id === 'ms:tech').title, 'Build your digital foundation');
});

test('matching recognition copy does not complete work or invalidate unchanged context', () => {
  const before = engine.buildPlan({ profile: recognitionProfile, progress: {}, snapshot: release, asOf: manifest.asOf });
  const after = engine.buildPlan({ profile: { ...recognitionProfile, answers: {
    foundation: 'reviewed', location: 'secured', suppliers: 'accounts', digital: ['booking']
  } }, progress: {}, snapshot: release, asOf: manifest.asOf });
  for (const id of ['ms:entity', 'ms:space', 'ms:suppliers', 'ms:tech']) {
    const a = before.items.find(item => item.ref.id === id), b = after.items.find(item => item.ref.id === id);
    assert.equal(a.contextKey, b.contextKey, id + ' narrative match must not invalidate context');
    assert.equal(a.status, b.status, id + ' narrative match must not complete a task');
    assert.deepEqual(a.openConfirmations, b.openConfirmations, id + ' narrative match must not answer a question');
    assert.deepEqual(a.costSlots, b.costSlots);
  }
  assert.deepEqual(before.costs, after.costs);
});

test('recognition variants cannot modify task semantics or use ambiguous answer operators', () => {
  const semantic = validated(records => { records.find(record => record.id === 'ms:entity').body.variants[0].status = 'in_place'; });
  assert.equal(semantic.valid, false);
  assert.ok(semantic.errors.some(error => error.includes('narrative fields only')));
  const ambiguous = validated(records => {
    records.find(record => record.id === 'ms:tech').body.variants[0].when.answer.is = 'booking';
  });
  assert.equal(ambiguous.valid, false);
  assert.ok(ambiguous.errors.some(error => error.includes('exactly one scalar')));
});
