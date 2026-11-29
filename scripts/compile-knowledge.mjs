import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

export const LIBRARIES = Object.freeze(['services', 'milestones', 'equipment', 'suppliers', 'technology', 'costs', 'questions', 'resources', 'warnings', 'coverage']);
const PREFIX = { services: 'svc:', milestones: 'ms:', equipment: 'eq:', suppliers: 'sup:', technology: 'tech:', costs: 'cost:', questions: 'q:', resources: 'res:', warnings: 'warn:', coverage: 'cov:' };
const AREAS = ['business', 'location', 'suppliers', 'equipment', 'technology', 'finances'];
const SCOPES = ['state', 'role', 'service', 'location', 'asset', 'vendor'];
const CAPABILITIES = ['cap:booking', 'cap:payments', 'cap:clinical_records', 'cap:website', 'cap:email', 'cap:domain', 'cap:forms', 'cap:messaging'];
const SUPPLIER_CATEGORIES = ['supcat:professional_skincare'];
const DEFAULT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' && value.trim().length > 0;
const date = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value + 'T00:00:00.000Z')) && new Date(value + 'T00:00:00.000Z').toISOString().slice(0, 10) === value;
const https = value => { try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password; } catch { return false; } };

export function canonicalStringify(value) {
  if (Array.isArray(value)) return '[' + value.map(canonicalStringify).join(',') + ']';
  if (object(value)) return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonicalStringify(value[key])).join(',') + '}';
  return JSON.stringify(value);
}

const hash = value => createHash('sha256').update(canonicalStringify(value)).digest('hex');
const same = (a, b) => canonicalStringify(a) === canonicalStringify(b);
const pretty = value => JSON.stringify(value, null, 2) + '\n';
const readJSON = path => JSON.parse(readFileSync(path, 'utf8'));

export class KnowledgeValidationError extends Error {
  constructor(errors) { super('Knowledge validation failed:\n' + errors.map(error => '- ' + error).join('\n')); this.name = 'KnowledgeValidationError'; this.errors = errors; }
}

// Deliberately conservative. A changed action, question, applicability, dependency,
// capability, price, source URL, or coverage claim needs a material revision.
export function materialProjection(record) {
  const body = { ...record.body };
  if (record.library === 'milestones') {
    for (const key of ['summary', 'priority', 'leadDays']) delete body[key];
  }
  if (record.library === 'resources' && body.linkHealth) {
    body.linkHealth = { status: body.linkHealth.status };
  }
  const evidence = (record.sources || []).map(source => ({ url: source.url, locator: source.locator }));
  return { library: record.library, status: record.status, body, evidence };
}

function validateCondition(condition, where, errors, refs) {
  if (!object(condition) || Object.keys(condition).length !== 1) { errors.push(where + ': condition must contain exactly one operator'); return; }
  const [op, value] = Object.entries(condition)[0];
  if (op === 'always') { if (value !== true) errors.push(where + ': always must be true'); return; }
  if (op === 'not') { validateCondition(value, where + '.not', errors, refs); return; }
  if (op === 'all' || op === 'any') {
    if (!Array.isArray(value) || !value.length) { errors.push(where + ': ' + op + ' needs a nonempty array'); return; }
    value.forEach((child, i) => validateCondition(child, where + '.' + op + '[' + i + ']', errors, refs)); return;
  }
  if (op === 'answer') {
    const selectors = object(value) ? ['is', 'contains'].filter(key => own(value, key)) : [];
    if (!object(value) || !text(value.q) || selectors.length !== 1 || !['string', 'number', 'boolean'].includes(typeof value[selectors[0]])) errors.push(where + ': answer needs q and exactly one scalar is/contains selector');
    return;
  }
  if (!['state', 'role', 'stage', 'service', 'serviceFamily', 'owns', 'uses', 'done'].includes(op)) { errors.push(where + ': unknown condition operator ' + op); return; }
  if (!Array.isArray(value) || !value.length || value.some(v => !text(v))) { errors.push(where + ': selector needs nonempty string values'); return; }
  const prefix = { service: 'svc:', owns: 'eq:', uses: 'tech:', done: 'ms:' }[op];
  if (prefix) value.forEach(ref => refs.push({ ref, where, prefix }));
}

function validateRecord(record, draft, asOf, errors, refs) {
  const where = text(record?.id) ? record.id : '(unnamed record)';
  if (!object(record)) { errors.push(where + ': record must be an object'); return; }
  if (!LIBRARIES.includes(record.library)) errors.push(where + ': unknown library');
  if (!text(record.id) || !record.id.startsWith(PREFIX[record.library] || '!') || !/^[a-z][a-z0-9_-]*:[a-z0-9][a-z0-9_-]*$/.test(record.id)) errors.push(where + ': invalid stable ID');
  if (!Number.isSafeInteger(record.version) || record.version < 1) errors.push(where + ': version must be a positive integer');
  if (!Number.isSafeInteger(record.materialVersion) || record.materialVersion < 1 || record.materialVersion > record.version) errors.push(where + ': materialVersion must be a positive integer no greater than version');
  if (draft ? record.status !== 'draft' : record.status !== 'published') errors.push(where + ': ' + (draft ? 'draft files may contain only drafts' : 'customer namespace files may contain only published records'));
  if (!text(record.title) || !object(record.body)) errors.push(where + ': title and body required');
  if (!Array.isArray(record.sources)) errors.push(where + ': sources must be an array');
  if (!date(record.reviewBy)) errors.push(where + ': valid reviewBy required');
  if (!draft && !date(record.verifiedAt)) errors.push(where + ': published record needs verifiedAt (editorial review or source check)');
  if (date(record.verifiedAt) && record.verifiedAt > asOf) errors.push(where + ': verifiedAt cannot be later than snapshot asOf');
  if (date(record.verifiedAt) && date(record.reviewBy) && record.reviewBy < record.verifiedAt) errors.push(where + ': reviewBy cannot precede verifiedAt');
  for (const [index, source] of (Array.isArray(record.sources) ? record.sources : []).entries()) {
    if (!object(source) || !https(source.url) || !text(source.title) || !text(source.publisher) || !text(source.kind) || !text(source.locator) || !date(source.retrievedAt)) errors.push(where + ': source ' + index + ' needs HTTPS URL, title, publisher, kind, locator and retrievedAt');
    if (!object(source)) continue;
    if (date(source.retrievedAt) && (source.retrievedAt > asOf || (date(record.verifiedAt) && source.retrievedAt > record.verifiedAt))) errors.push(where + ': source retrieval cannot follow its record verification or snapshot date');
  }
  if (!object(record.body)) return;
  const body = record.body;
  const factual = ['technology', 'suppliers', 'resources', 'warnings'].includes(record.library) || (record.library === 'coverage' && body.level !== 'not_researched') || (record.library === 'costs' && own(body, 'amount'));
  if (!draft && (factual || record.editorial !== true) && !record.sources?.length) errors.push(where + ': published factual content needs a verified source; editorial cannot bypass vendor, price, warning or researched-coverage evidence');
  const arr = (key, required = false) => {
    if ((required || own(body, key)) && !Array.isArray(body[key])) errors.push(where + ': ' + key + ' must be an array');
    return Array.isArray(body[key]) ? body[key] : [];
  };
  const reference = (ref, key, prefix, selector = false) => refs.push({ ref, where: where + '.' + key, prefix, selector, draft });
  if (body.area && !AREAS.includes(body.area)) errors.push(where + ': invalid area');
  if (body.appliesWhen) validateCondition(body.appliesWhen, where + '.appliesWhen', errors, refs);
  for (const key of ['scope', 'contextScope']) if (own(body, key) && (!Array.isArray(body[key]) || body[key].some(v => !SCOPES.includes(v)))) errors.push(where + ': invalid ' + key);
  for (const ref of arr('questions')) reference(ref, 'questions', 'q:');
  for (const ref of arr('confirmBeforeCommit')) reference(ref, 'confirmBeforeCommit', 'q:');
  for (const ref of arr('resources')) reference(ref, 'resources', 'res:');
  for (const ref of arr('costSlots')) reference(ref, 'costSlots', 'slot:');
  for (const ref of arr('confirmWith')) reference(ref, 'confirmWith', 'res:');
  for (const ref of arr('affects')) reference(ref, 'affects', undefined, true);
  for (const ref of arr('serviceIds')) reference(ref, 'serviceIds', 'svc:');
  for (const ref of arr('reviewed')) reference(ref, 'reviewed');
  for (const ref of arr('attachTo')) reference(ref, 'attachTo', undefined, true);
  if (body.itemRef) reference(body.itemRef, 'itemRef');
  if (body.actionItem) reference(body.actionItem, 'actionItem', 'ms:');
  for (const link of arr('after')) {
    if (!object(link) || !text(link.ref) || (own(link, 'strict') && typeof link.strict !== 'boolean')) errors.push(where + ': invalid dependency');
    else reference(link.ref, 'after', 'ms:');
  }
  for (const need of arr('needs')) {
    if (!object(need) || !text(need.ref) || !['essential', 'common', 'optional'].includes(need.importance)) errors.push(where + ': invalid need');
    else reference(need.ref, 'needs');
    if (need.when) validateCondition(need.when, where + '.needs.when', errors, refs);
  }
  if (record.library === 'services') {
    if (!['supported', 'not_supported_yet'].includes(body.support) || !text(body.family) || !text(body.summary)) errors.push(where + ': service needs support, family and scope summary');
    arr('needs', true);
  }
  if (record.library === 'milestones') {
    if (!AREAS.includes(body.area) || !text(body.action) || !text(body.doneWhen) || !body.appliesWhen) errors.push(where + ': milestone needs area, action, doneWhen and appliesWhen');
    if (!['research', 'decision', 'application', 'commitment', 'setup'].includes(body.kind)) errors.push(where + ': invalid milestone kind');
    if (!['none', 'reversible', 'costly', 'irreversible'].includes(body.commitment)) errors.push(where + ': invalid commitment');
    if (body.clarifies && !['state', 'services'].includes(body.clarifies)) errors.push(where + ': invalid clarification');
    for (const [index, variant] of arr('variants').entries()) {
      const fields = ['title', 'summary', 'action', 'doneWhen'];
      const variantWhere = where + '.variants[' + index + ']';
      if (!object(variant) || !variant.when || Object.keys(variant).some(key => !['when', ...fields].includes(key)) || !fields.some(key => text(variant[key]))) {
        errors.push(variantWhere + ': variant must contain when and narrative fields only');
        continue;
      }
      for (const key of fields) if (own(variant, key) && !text(variant[key])) errors.push(variantWhere + ': ' + key + ' must be nonempty text');
      validateCondition(variant.when, variantWhere + '.when', errors, refs);
    }
  }
  if (record.library === 'equipment') {
    if (!text(body.category) || !text(body.purpose) || !['launch_essential', 'common', 'upgrade'].includes(body.tier)) errors.push(where + ': equipment needs category, purpose and tier');
  }
  if (record.library === 'technology') {
    if (!https(body.url) || !text(body.vendor) || !text(body.product)) errors.push(where + ': technology needs vendor, product and HTTPS URL');
    for (const capability of arr('capabilities', true)) {
      if (!CAPABILITIES.includes(capability.cap) || !['included', 'available', 'add_on', 'higher_tier', 'not_available', 'unknown'].includes(capability.availability)) errors.push(where + ': invalid capability');
      if (capability.availability !== 'unknown' && (!Number.isInteger(capability.sourceIndex) || !record.sources[capability.sourceIndex])) errors.push(where + ': factual capability needs a valid sourceIndex');
      if (['included', 'higher_tier', 'add_on'].includes(capability.availability) && !text(capability.tier)) errors.push(where + ': plan-specific capability needs the exact tier');
    }
  }
  if (record.library === 'suppliers') {
    if (!https(body.url) || !arr('categories', true).length) errors.push(where + ': supplier needs categories and HTTPS URL');
    arr('categories').forEach(ref => reference(ref, 'categories', 'supcat:'));
  }
  if (record.library === 'costs') {
    if (!/^slot:[a-z0-9][a-z0-9_-]*$/.test(body.slot) || !AREAS.includes(body.area) || !['opening', 'recurring'].includes(body.kind) || !['one_time', 'monthly', 'quarterly', 'annual', 'per_use'].includes(body.cadence)) errors.push(where + ': invalid cost slot definition');
    if (own(body, 'amount') && (!Number.isFinite(body.amount) || body.amount < 0 || !['official_fee', 'vendor_list_price'].includes(body.basis) || !date(body.expires))) errors.push(where + ': reference amounts need nonnegative amount, official basis and expiry');
    if (own(body, 'amount') && date(body.expires) && body.expires > record.reviewBy) errors.push(where + ': reference amount expiry cannot exceed reviewBy');
  }
  if (record.library === 'questions') {
    if (!text(body.text) || !text(body.why) || !AREAS.includes(body.area) || !['before_commit', 'helpful'].includes(body.importance) || !body.appliesWhen || !arr('askWho', true).length) errors.push(where + ': question needs text, why, area, importance, appliesWhen and askWho');
  }
  if (record.library === 'resources') {
    if (!https(body.url) || !text(body.authority) || !arr('types', true).length) errors.push(where + ': resource needs HTTPS URL, authority and types');
    if (!object(body.linkHealth) || !['ok', 'broken', 'unknown'].includes(body.linkHealth.status) || !date(body.linkHealth.checkedAt) || body.linkHealth.checkedAt > asOf) errors.push(where + ': resource needs dated link health');
  }
  if (record.library === 'warnings') {
    if (!['high', 'medium'].includes(body.severity) || !text(body.domain) || !text(body.headline) || !text(body.summary) || !body.appliesWhen || !['current', 'disputed', 'pending_change'].includes(body.standing)) errors.push(where + ': invalid warning');
  }
  if (record.library === 'coverage') {
    if (!text(body.state) || !text(body.domain) || !['researched', 'partial', 'not_researched'].includes(body.level)) errors.push(where + ': invalid coverage declaration');
    if (body.state === '*' && body.level !== 'not_researched') errors.push(where + ': wildcard coverage cannot claim state research');
    if (body.level !== 'not_researched' && (!arr('services').length || !arr('reviewed').length)) errors.push(where + ': researched coverage needs explicit service scope and reviewed references');
    arr('services').forEach(ref => reference(ref, 'services', 'svc:'));
  }
}

export function validateKnowledge({ manifest, records, drafts = [], previous = null }) {
  const errors = [], refs = [];
  if (!object(manifest) || manifest.schemaVersion !== '1.1' || !/^[a-z0-9][a-z0-9._-]*$/.test(manifest.id || '') || !date(manifest.asOf)) errors.push('Manifest needs schemaVersion 1.1, safe id and explicit asOf');
  if (!Array.isArray(records) || !Array.isArray(drafts)) throw new KnowledgeValidationError(['records and drafts must be arrays']);
  records.forEach(record => validateRecord(record, false, manifest.asOf, errors, refs));
  drafts.forEach(record => validateRecord(record, true, manifest.asOf, errors, refs));
  const index = new Map(), allIds = new Set();
  for (const record of [...records, ...drafts]) {
    if (!object(record)) continue;
    if (allIds.has(record.id)) errors.push('Duplicate record ID: ' + record.id);
    allIds.add(record.id);
    if (record.status === 'published') index.set(record.id, record);
  }
  const slots = new Set(records.filter(r => r.library === 'costs').map(r => r.body?.slot));
  if (slots.size !== records.filter(r => r.library === 'costs').length) errors.push('Duplicate cost slot definitions');
  const selectors = new Set(['svc:*', 'eq:*', ...records.filter(r => r.library === 'equipment').map(r => 'eq:category:' + r.body.category)]);
  for (const ref of refs) {
    if (!text(ref.ref)) { errors.push(ref.where + ': reference must be a string'); continue; }
    if (ref.prefix && !ref.ref.startsWith(ref.prefix)) { errors.push(ref.where + ': reference must begin ' + ref.prefix); continue; }
    if (ref.selector && selectors.has(ref.ref)) continue;
    const found = ref.ref.startsWith('slot:') ? slots.has(ref.ref) : ref.ref.startsWith('cap:') ? CAPABILITIES.includes(ref.ref) : ref.ref.startsWith('supcat:') ? SUPPLIER_CATEGORIES.includes(ref.ref) : index.has(ref.ref);
    if (!found) errors.push(ref.where + ': reference is missing or unpublished: ' + ref.ref);
  }
  const visiting = new Set(), visited = new Set();
  function visit(id, chain = []) {
    if (visiting.has(id)) { errors.push('Milestone dependency cycle: ' + [...chain, id].join(' -> ')); return; }
    if (visited.has(id)) return;
    const record = index.get(id);
    if (!record || record.library !== 'milestones') return;
    visiting.add(id);
    for (const dependency of record.body.after || []) visit(dependency.ref, [...chain, id]);
    visiting.delete(id); visited.add(id);
  }
  for (const record of records) if (record.library === 'milestones') visit(record.id);
  if (previous) {
    if (previous.id === manifest.id) errors.push('A new revision must use a new snapshot ID');
    for (const prior of previous.records || []) {
      const current = index.get(prior.id);
      if (!current) {
        if (!(manifest.retiredRecordIds || []).includes(prior.id)) errors.push(prior.id + ': removal needs an explicit retiredRecordIds entry');
        continue;
      }
      if (current.version < prior.version || current.materialVersion < prior.materialVersion) errors.push(prior.id + ': versions cannot decrease');
      if (!same(prior, current) && current.version <= prior.version) errors.push(prior.id + ': changed record needs a higher version');
      if (!same(materialProjection(prior), materialProjection(current)) && current.materialVersion <= prior.materialVersion) errors.push(prior.id + ': substantive change needs a higher materialVersion');
    }
  }
  return { valid: errors.length === 0, errors };
}

export function buildHealth(snapshot, drafts, asOf, scope) {
  if (!date(asOf)) throw new KnowledgeValidationError(['Health check needs an explicit valid date']);
  return {
    schemaVersion: '1.1', snapshotId: snapshot.id, snapshotHash: hash(snapshot), asOf,
    validation: 'passed', publishedCount: snapshot.records.length, draftCount: drafts.length,
    libraries: Object.fromEntries(LIBRARIES.map(library => [library, snapshot.records.filter(r => r.library === library).length])),
    reviewDue: snapshot.records.filter(r => r.reviewBy < asOf).map(r => ({ id: r.id, reviewBy: r.reviewBy, library: r.library })),
    researchedStates: [...new Set(snapshot.records.filter(r => r.library === 'coverage' && r.body.level === 'researched' && r.body.state !== '*' && r.reviewBy >= asOf).map(r => r.body.state))].sort(),
    publishedStateWarnings: snapshot.records.filter(r => r.library === 'warnings').length,
    numericalReferencePrices: snapshot.records.filter(r => r.library === 'costs' && own(r.body, 'amount')).length,
    missingOrBrokenResourceLinks: snapshot.records.filter(r => r.library === 'resources' && r.body.linkHealth?.status !== 'ok').map(r => r.id),
    sourceURLs: [...new Set(snapshot.records.flatMap(r => r.sources.map(s => s.url)))].sort(),
    limitations: scope
  };
}

export function renderBundle(snapshot) {
  const json = JSON.stringify(snapshot).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return '/* Generated by scripts/compile-knowledge.mjs. Edit knowledge/records, then compile. */\n' +
    '(function (root, factory) {\n  var snapshot = factory();\n  if (typeof module === "object" && module.exports) module.exports = snapshot;\n  if (root) root.MMKnowledge = snapshot;\n})(typeof globalThis !== "undefined" ? globalThis : this, function () {\n  "use strict";\n  var snapshot = ' + json + ';\n' +
    '  function freeze(value) { if (value && typeof value === "object" && !Object.isFrozen(value)) { Object.keys(value).forEach(function (key) { freeze(value[key]); }); Object.freeze(value); } return value; }\n  return freeze(snapshot);\n});\n';
}

export function compileKnowledge({ rootDir = DEFAULT_ROOT, check = false, write = true, healthAsOf, healthOnly = false } = {}) {
  const knowledgeDir = resolve(rootDir, 'knowledge');
  const manifest = readJSON(resolve(knowledgeDir, 'manifest.json'));
  if (!object(manifest.libraries) || !same(Object.keys(manifest.libraries).sort(), [...LIBRARIES].sort())) throw new KnowledgeValidationError(['Manifest must declare all ten library namespaces exactly once']);
  const records = [];
  for (const library of LIBRARIES) {
    if (manifest.libraries[library] !== 'records/' + library + '.json') throw new KnowledgeValidationError(['Unexpected authoring path for ' + library]);
    const values = readJSON(resolve(knowledgeDir, manifest.libraries[library]));
    if (!Array.isArray(values) || values.some(record => record.library !== library)) throw new KnowledgeValidationError([library + ': namespace file contains wrong record type']);
    records.push(...values);
  }
  const drafts = (manifest.draftFiles || []).flatMap(file => {
    if (!/^drafts\/[a-z0-9_-]+\.json$/.test(file)) throw new KnowledgeValidationError(['Invalid draft file path']);
    const values = readJSON(resolve(knowledgeDir, file));
    if (!Array.isArray(values)) throw new KnowledgeValidationError(['Draft file must contain an array']);
    return values;
  });
  const releaseDir = resolve(knowledgeDir, 'releases');
  let previous = null;
  if (manifest.previousSnapshot) {
    if (!/^[a-z0-9][a-z0-9._-]*$/.test(manifest.previousSnapshot)) throw new KnowledgeValidationError(['Invalid previous snapshot ID']);
    previous = readJSON(resolve(releaseDir, manifest.previousSnapshot + '.json'));
    if (previous.id !== manifest.previousSnapshot) throw new KnowledgeValidationError(['Previous snapshot identity mismatch']);
  } else if (existsSync(releaseDir) && readdirSync(releaseDir).some(file => file.endsWith('.json') && file !== manifest.id + '.json')) {
    throw new KnowledgeValidationError(['A new snapshot must name previousSnapshot; revision history cannot be skipped']);
  }
  const validation = validateKnowledge({ manifest, records, drafts, previous });
  if (!validation.valid) throw new KnowledgeValidationError(validation.errors);
  const snapshot = { schemaVersion: manifest.schemaVersion, id: manifest.id, records: [...records].sort((a, b) => a.id.localeCompare(b.id, 'en')) };
  const runtimePath = resolve(rootDir, 'public/launch-engine.js');
  if (!existsSync(runtimePath)) throw new KnowledgeValidationError(['The runtime validator public/launch-engine.js is required to compile a snapshot']);
  const runtimeValidation = createRequire(import.meta.url)(runtimePath).validateSnapshot(snapshot);
  if (!runtimeValidation.valid) throw new KnowledgeValidationError(runtimeValidation.errors.map(error => 'Runtime contract: ' + error));
  const releasePath = resolve(releaseDir, manifest.id + '.json');
  if (existsSync(releasePath) && !same(readJSON(releasePath), snapshot)) throw new KnowledgeValidationError(['Released snapshot ' + manifest.id + ' is immutable. Give the change a new snapshot ID and previousSnapshot.']);
  const health = buildHealth(snapshot, drafts, healthAsOf || manifest.asOf, manifest.pilotScope);
  const outputs = new Map([
    [releasePath, pretty(snapshot)],
    [resolve(rootDir, 'public/launch-knowledge.js'), renderBundle(snapshot)],
    [resolve(knowledgeDir, 'health.json'), pretty(health)]
  ]);
  if (healthOnly) return { snapshot, health, drafts, outputs };
  if (check) {
    const stale = [...outputs].filter(([path, contents]) => !existsSync(path) || readFileSync(path, 'utf8') !== contents).map(([path]) => path);
    if (stale.length) throw new KnowledgeValidationError(stale.map(path => 'Generated file missing or stale: ' + path));
  } else if (write) {
    for (const [path, contents] of outputs) { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, contents); }
  }
  return { snapshot, health, drafts, outputs };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    const known = args.every(arg => ['--check', '--health-only'].includes(arg) || arg.startsWith('--health-as-of='));
    if (!known) throw new Error('Usage: node scripts/compile-knowledge.mjs [--check] [--health-only --health-as-of=YYYY-MM-DD]');
    const healthAsOf = args.find(arg => arg.startsWith('--health-as-of='))?.split('=')[1];
    const result = compileKnowledge({ check: args.includes('--check'), healthOnly: args.includes('--health-only'), healthAsOf });
    if (args.includes('--health-only')) console.log(JSON.stringify(result.health, null, 2));
    else console.log(JSON.stringify({ result: args.includes('--check') ? 'checked' : 'compiled', snapshotId: result.snapshot.id, published: result.snapshot.records.length, draftsExcluded: result.drafts.length, dueForReview: result.health.reviewDue.length }));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
