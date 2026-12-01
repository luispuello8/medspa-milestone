/* The release routine: one integrated product, a truthful build label, and no deploy that takes test backwards.
   Rules in docs/working-agreement.md. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readManifest, actualVersions, checkManifest, compareVersions, mayDeploy, stamp, emailFor, DEPLOYED } from '../scripts/release.mjs';

const read = rel => fs.readFileSync(new URL('../' + rel, import.meta.url), 'utf8');
const config = rel => JSON.parse(read(rel).split('\n').filter(l => !l.trim().startsWith('//')).join('\n'));
const manifest = readManifest();
const copy = () => JSON.parse(JSON.stringify(manifest));
const HEAD = 'a'.repeat(40), OLD = 'b'.repeat(40);
const ok = extra => ({ environment: 'test', manifest, branch: 'test', clean: true, atRemoteTip: true, live: null, liveIsAncestor: false, head: HEAD, ...extra });

test('the manifest is complete and says what the code really is', () => {
  assert.deepEqual(checkManifest(manifest, actualVersions()), []);
  assert.equal(manifest.integrationBranch, 'test');
});

test('a build entry that misstates the engine, or goes backwards, is refused', () => {
  const wrong = copy(); wrong.builds[0].engine = '9.9.9';
  assert.match(checkManifest(wrong, actualVersions()).join(' '), /says engine 9\.9\.9 but the code is/);
  const back = copy(); back.builds.unshift({ ...back.builds[0], build: back.builds[0].build + 1, library: '2026-11-01.library.2' });
  assert.match(checkManifest(back).join(' '), /never takes the product backwards/);
  const thin = copy(); thin.builds[0].whatsNew = []; thin.builds[0].toTest = [];
  const said = checkManifest(thin).join(' ');
  assert.match(said, /say what is new/); assert.match(said, /what the founder should test/);
  const kind = copy(); delete kind.builds[0].review;
  assert.match(checkManifest(kind).join(' '), /for the founder to review/);
  const gap = copy(); gap.builds.unshift({ ...gap.builds[0], build: gap.builds[0].build + 2 });
  assert.match(checkManifest(gap).join(' '), /no gaps or repeats/);
});

test('versions compare by their numbers', () => {
  assert.equal(compareVersions('1.7.10', '1.7.2'), 1);
  assert.equal(compareVersions('2026-11-30.library.8', '2026-11-30.library.10'), -1);
  assert.equal(compareVersions('2026-12-01.guide.1', '2026-11-30.guide.15'), 1);
  assert.equal(compareVersions('1.7.2', '1.7.2'), 0);
});

test('the public repository holds no email address in the manifest', () => {
  const leak = copy(); leak.builds[0].known.push('write to someone@example.com');
  assert.match(checkManifest(leak).join(' '), /email address/);
});

test('test takes the integration branch at its shared tip and nothing else', () => {
  assert.equal(mayDeploy(ok()).ok, true);
  assert.match(mayDeploy(ok({ branch: 'chatgpt/some-feature' })).reasons.join(' '), /only from the "test" branch/);
  assert.match(mayDeploy(ok({ atRemoteTip: false })).reasons.join(' '), /not the tip of origin\/test/);
  assert.match(mayDeploy(ok({ clean: false })).reasons.join(' '), /uncommitted changes/);
});

test('a copy that does not contain what is on test may not replace it', () => {
  const top = manifest.builds[0].build;
  const outdated = mayDeploy(ok({ live: { environment: 'test', build: top, commit: OLD }, liveIsAncestor: false }));
  assert.equal(outdated.ok, false);
  assert.match(outdated.reasons.join(' '), /would remove work that is already there/);
  assert.match(mayDeploy(ok({ live: { environment: 'test', build: top + 3, commit: OLD }, liveIsAncestor: true })).reasons.join(' '), /already runs build/);
  // The same commit again is not a new deploy, and a newer commit needs a new build number.
  assert.deepEqual(mayDeploy(ok({ live: { environment: 'test', build: top, commit: HEAD } })).already, true);
  assert.match(mayDeploy(ok({ live: { environment: 'test', build: top, commit: OLD }, liveIsAncestor: true })).reasons.join(' '), /Add a new build entry/);
  // A handoff note or a new test after the deploy is not a build: nothing goes out and nothing fails.
  const notes = mayDeploy(ok({ live: { environment: 'test', build: top, commit: OLD }, liveIsAncestor: true, onlyNotes: true }));
  assert.equal(notes.ok, true); assert.equal(notes.already, true);
  assert.ok(DEPLOYED.includes('public') && DEPLOYED.includes('server') && DEPLOYED.includes('release-manifest.json'));
  assert.ok(!DEPLOYED.some(p => p.startsWith('docs') || p.startsWith('tests')));
});

test('the app takes only a build that ran on test and that the founder accepted', () => {
  const top = manifest.builds[0].build, base = { environment: 'app', manifest, branch: 'test', clean: true, atRemoteTip: true, live: null, head: HEAD };
  assert.match(mayDeploy({ ...base, build: top, tagCommit: HEAD }).reasons.join(' '), /only after the founder accepted/);
  assert.match(mayDeploy({ ...base, accepted: true }).reasons.join(' '), /--build N/);
  assert.match(mayDeploy({ ...base, accepted: true, build: top, tagCommit: null }).reasons.join(' '), /never on test/);
  assert.match(mayDeploy({ ...base, accepted: true, build: top, tagCommit: OLD }).reasons.join(' '), /not the commit that ran on test/);
  assert.equal(mayDeploy({ ...base, accepted: true, build: top, tagCommit: HEAD }).ok, true);
});

test('the label carries everything the founder asked to see', () => {
  const info = stamp(manifest, { environment: 'test', commit: HEAD, at: '2026-11-30T20:15:00.000Z', previous: null });
  for (const key of ['environment', 'label', 'url', 'build', 'deployedAt', 'commit', 'engine', 'guide', 'library', 'whatsNew', 'toTest', 'known', 'history']) assert.ok(key in info, key);
  assert.equal(info.label, 'Test'); assert.equal(info.url, 'https://test.medspamilestone.com');
  assert.equal(stamp(manifest, { environment: 'app', commit: HEAD, at: '2026-11-30T20:15:00.000Z' }).url, 'https://app.medspamilestone.com');
  assert.throws(() => stamp(manifest, { environment: 'website', commit: HEAD, at: 'x' }));
});

test('the email after a test deploy has the link, the notes and the build', () => {
  const info = stamp(manifest, { environment: 'test', commit: HEAD, at: '2026-12-01T01:15:00.000Z', previous: null });
  const mail = emailFor(info, manifest.timeZone);
  assert.equal(mail.subject, 'Medspa Milestone | New Test Build ' + info.build);
  for (const body of [mail.text, mail.html]) {
    assert.ok(body.includes('https://test.medspamilestone.com'));
    assert.match(body, /What changed/i); assert.match(body, /What to test/i); assert.match(body, /Known issues/i);
    assert.ok(body.includes('November 30, 2026'), 'the time is the founder\'s, not the server\'s');
    assert.ok(body.includes(HEAD.slice(0, 7)));
  }
  assert.ok(mail.text.includes(info.whatsNew[0]) && mail.text.includes(info.toTest[0]));
  // An internal build still reaches him, and says at the top that there is nothing to review.
  const quiet = emailFor({ ...info, review: 'internal' }, manifest.timeZone), loud = emailFor({ ...info, review: 'founder' }, manifest.timeZone);
  assert.equal(quiet.subject, loud.subject);
  assert.ok(quiet.text.includes('nothing new for you to review') && quiet.html.includes('nothing new for you to review'));
  assert.ok(!loud.text.includes('nothing new for you to review'));
});

test('both application pages show the label, and the build page exists', () => {
  assert.match(read('public/companion.html'), /src="\/build-info\.js\?v=\d+"/);
  assert.match(read('public/assessment.html'), /src="\/build-info\.js\?v=\d+"/);
  const page = read('public/build.html');
  for (const word of ['Environment', 'Build', 'Deployed', 'Commit', 'Engine', 'Library', 's new</h2>', 'What to test', 'Known limitations']) assert.ok(page.includes(word), word);
  assert.ok(!read('public/index.html').includes('build-info.js'), 'the marketing page carries no build label');
  assert.match(read('.gitignore'), /^\/public\/build\.json$/m);
});

test('the integrated product is whole: assessment, result, PDF, companion, candles, engine and library', () => {
  for (const file of ['public/assessment.html', 'public/companion.html', 'public/try.html', 'public/launch-app.js', 'public/launch-pdf.js', 'public/launch-guide-report.js', 'public/launch-guide.js', 'public/launch-guide-knowledge.js', 'public/companion.js', 'public/companion-logic.js', 'public/companion/components.js', 'public/companion/candle-01.js', 'public/companion/candle-01-views.js', 'public/companion/candle-01-model.js', 'public/companion/candle-ceremony.js', 'public/companion/road-scene.js'])
    assert.ok(fs.existsSync(new URL('../' + file, import.meta.url)), file + ' is part of the product');
  const companion = read('public/companion.html'), assessment = read('public/assessment.html');
  for (const script of ['launch-guide-knowledge.js', 'launch-guide.js', 'companion-logic.js', 'companion/road-scene.js', 'companion.js', 'companion/components.js', 'companion/candle-01-model.js', 'companion/candle-ceremony.js', 'companion/candle-01-views.js', 'companion/candle-01.js']) assert.ok(companion.includes('/' + script + '?v='), 'the companion loads ' + script);
  for (const script of ['launch-app.js', 'launch-pdf.js', 'launch-guide-report.js', 'launch-guide.js', 'launch-guide-knowledge.js']) assert.ok(assessment.includes('/' + script + '?v='), 'the assessment loads ' + script);
});

test('the questionnaire keeps its approved roomy layout: no phone-compaction sheet', () => {
  // Build 2 tightened the questionnaire to fit a phone screen. The founder rejected the look the same evening:
  // questions must look spacious even if the screen scrolls. Do not bring a compaction sheet back without him.
  const page = read('public/assessment.html');
  assert.ok(!page.includes('launch-fit'), 'the questionnaire loads no compaction sheet or script');
  assert.ok(!fs.existsSync(new URL('../public/launch-fit.css', import.meta.url)));
});

test('the three environments stay apart', () => {
  const t = config('wrangler.plan-staging.jsonc'), app = config('wrangler.app.jsonc'), web = config('wrangler.jsonc');
  assert.deepEqual(t.routes.map(r => r.pattern), ['test.medspamilestone.com']);
  assert.deepEqual(app.routes.map(r => r.pattern), ['app.medspamilestone.com']);
  assert.deepEqual(web.routes.map(r => r.pattern).sort(), ['medspamilestone.com', 'www.medspamilestone.com']);
  assert.equal(new Set([t.name, app.name, web.name]).size, 3);
  assert.notEqual(t.d1_databases[0].database_id, app.d1_databases[0].database_id, 'test never touches customers\' saved plans');
  assert.equal(t.vars.PLAN_ORIGIN, 'https://test.medspamilestone.com');
  assert.equal(t.vars.APP_HOME, app.vars.APP_HOME, 'test opens the application, as the app does');
  assert.equal(manifest.environments.test.config, 'wrangler.plan-staging.jsonc');
  assert.equal(manifest.environments.app.config, 'wrangler.app.jsonc');
  assert.equal(manifest.environments.website, undefined, 'the pipeline cannot name the marketing site');
});

test('the pipeline deploys test only, from the test branch only', () => {
  const flow = read('.github/workflows/deploy-test.yml');
  assert.match(flow, /branches: \[test\]/);
  assert.match(flow, /if: github\.ref == 'refs\/heads\/test'/);
  assert.match(flow, /run: node scripts\/release\.mjs deploy test\s*$/);
  assert.ok(!/deploy app|wrangler\.app\.jsonc|wrangler\.jsonc/.test(flow));
  assert.match(flow, /cancel-in-progress: false/);
});
