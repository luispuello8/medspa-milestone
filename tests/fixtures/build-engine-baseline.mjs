// Writes tests/fixtures/engine-1.7.4-baseline.json: plans saved by engine 1.7.4 and a fingerprint of what 1.7.4
// built from each. Run once, from the repository folder, when a new baseline is wanted:
//   node tests/fixtures/build-engine-baseline.mjs test-build-6
// The argument is the git tag or commit whose public/launch-guide.js is the old engine. The knowledge is today's:
// the comparison is about the engine, not about the research.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { hashOf, plans, TODAY } from './engine-baseline-lib.mjs';

const ref = process.argv[2];
if (!ref) { console.error('Give the tag or commit of the old engine, for example test-build-6.'); process.exit(1); }
const root = fileURLToPath(new URL('../../', import.meta.url));
const source = execFileSync('git', ['show', ref + ':public/launch-guide.js'], { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mm-engine-')), 'launch-guide-old.cjs');
fs.writeFileSync(tmp, source);
const require = createRequire(import.meta.url);
const OLD = require(tmp), K = require(path.join(root, 'public', 'launch-guide-knowledge.js'));
const out = { engine: OLD.VERSION, from: ref, knowledge: K.id, asOf: TODAY, plans: plans(OLD, K).map(x => ({ name: x.name, answers: x.answers, progress: x.progress, fingerprint: hashOf(OLD.build({ answers: x.answers, progress: x.progress, knowledge: K, asOf: TODAY })) })) };
fs.writeFileSync(path.join(root, 'tests', 'fixtures', 'engine-1.7.4-baseline.json'), JSON.stringify(out, null, 1) + '\n');
console.log('Baseline from engine ' + OLD.VERSION + ' (' + ref + '), knowledge ' + K.id + ': ' + out.plans.length + ' plans.');
