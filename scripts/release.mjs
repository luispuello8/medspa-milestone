/* Releases: the build label, the checks before a deploy, the deploy itself and the founder's email.
   Rules: docs/working-agreement.md. Builds: release-manifest.json.

   node scripts/release.mjs check                      the manifest matches the code
   node scripts/release.mjs stamp test                 write public/build.json (what the build label reads)
   node scripts/release.mjs deploy test                check, test, deploy, confirm, tag, email
   node scripts/release.mjs deploy app --build 7 --accepted
                                                       promote a build the founder accepted on test

   The pure functions are exported for tests. Nothing here holds a key or an address:
   the pipeline passes them in as environment variables. */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const MANIFEST = path.join(ROOT, 'release-manifest.json');
const STAMP = path.join(ROOT, 'public', 'build.json');

export function readManifest(file = MANIFEST) { return JSON.parse(fs.readFileSync(file, 'utf8')); }

/* What the code in this folder really is, read from the code and not from anyone's notes. */
export function actualVersions(root = ROOT) {
  const require = createRequire(import.meta.url);
  const guide = require(path.join(root, 'public', 'launch-guide.js'));
  const knowledge = require(path.join(root, 'public', 'launch-guide-knowledge.js'));
  return { engine: guide.VERSION, guide: knowledge.id, library: knowledge.libraryId };
}

const parts = v => String(v || '').split(/[^0-9]+/).filter(Boolean).map(Number);
/* 1 when a is newer than b, -1 when older, 0 when the same. Works for 1.7.2 and for 2026-11-30.library.8. */
export function compareVersions(a, b) {
  const x = parts(a), y = parts(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0 ? 1 : -1; }
  return 0;
}

/* Every problem with the manifest, in plain words. An empty list means it may be deployed. */
export function checkManifest(manifest, actual) {
  const errors = [], builds = (manifest && manifest.builds) || [];
  if (!manifest || !manifest.integrationBranch) errors.push('The manifest names no integration branch.');
  if (!builds.length) { errors.push('The manifest has no builds.'); return errors; }
  const text = v => typeof v === 'string' && v.trim().length > 0;
  const list = v => Array.isArray(v) && v.every(text);
  builds.forEach((b, i) => {
    const name = 'Build ' + b.build + ': ';
    if (!Number.isInteger(b.build) || b.build < 1) errors.push('Entry ' + (i + 1) + ' has no whole build number.');
    if (i && b.build !== builds[i - 1].build - 1) errors.push(name + 'builds run newest first with no gaps or repeats.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || '')) errors.push(name + 'the date is written YYYY-MM-DD.');
    if (!text(b.by)) errors.push(name + 'say who made it.');
    if (!text(b.title)) errors.push(name + 'give it a title.');
    if (b.review !== 'founder' && b.review !== 'internal') errors.push(name + 'say whether it is for the founder to review ("founder") or changes nothing he can see ("internal").');
    if (!list(b.whatsNew) || !b.whatsNew.length) errors.push(name + 'say what is new.');
    if (!list(b.toTest) || !b.toTest.length) errors.push(name + 'say what the founder should test.');
    if (!list(b.known)) errors.push(name + 'list the known limitations, or leave the list empty.');
    ['engine', 'guide', 'library'].forEach(k => { if (!text(b[k])) errors.push(name + 'record the ' + k + ' version.'); });
    const older = builds[i + 1];
    if (older) ['engine', 'guide', 'library'].forEach(k => { if (compareVersions(b[k], older[k]) < 0) errors.push(name + 'its ' + k + ' (' + b[k] + ') is older than build ' + older.build + ' (' + older[k] + '). A build never takes the product backwards.'); });
  });
  if (actual) ['engine', 'guide', 'library'].forEach(k => { if (builds[0][k] !== actual[k]) errors.push('Build ' + builds[0].build + ' says ' + k + ' ' + builds[0][k] + ' but the code is ' + actual[k] + '. Add a new build entry or correct this one.'); });
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(JSON.stringify(manifest))) errors.push('The manifest contains an email address. The repository is public.');
  return errors;
}

/* What a deploy sends out. A commit that changes none of these (notes, tests, scripts, designs) is not a new build. */
export const DEPLOYED = ['public', 'server', 'release-manifest.json', 'wrangler.plan-staging.jsonc', 'wrangler.app.jsonc'];

/* May this copy be deployed over what is live? `live` is the build.json the address serves now, or null.
   `onlyNotes`: this copy contains the live build and differs from it in nothing that is deployed. */
export function mayDeploy({ environment, manifest, branch, clean, atRemoteTip, live, liveIsAncestor, onlyNotes, head, build, accepted, tagCommit }) {
  const reasons = [], top = manifest.builds[0];
  if (!manifest.environments[environment]) return { ok: false, reasons: ['There is no environment called ' + environment + '.'], already: false };
  if (!clean) reasons.push('There are uncommitted changes. Commit them first: a build is always a commit.');
  if (environment === 'test') {
    if (branch !== manifest.integrationBranch) reasons.push('Test is deployed only from the "' + manifest.integrationBranch + '" branch. This is "' + branch + '". Merge your branch into it.');
    if (!atRemoteTip) reasons.push('This copy is not the tip of origin/' + manifest.integrationBranch + '. Pull, merge and push first.');
    if (live && live.commit && live.commit !== head && !liveIsAncestor) reasons.push('The build on test (build ' + live.build + ', ' + String(live.commit).slice(0, 7) + ') is not part of this copy. Deploying would remove work that is already there.');
    if (live && live.build > top.build) reasons.push('Test already runs build ' + live.build + '. This copy stops at build ' + top.build + '.');
    if (live && live.build === top.build && live.commit !== head && !onlyNotes) reasons.push('Build ' + top.build + ' is already on test from another commit. Add a new build entry to release-manifest.json.');
  } else {
    if (!accepted) reasons.push('The app takes a build only after the founder accepted it on test. Pass --accepted when he has.');
    if (!Number.isInteger(build)) reasons.push('Say which build to promote: --build N.');
    else {
      if (build !== top.build) reasons.push('This copy is build ' + top.build + ', not build ' + build + '. Check out the tag test-build-' + build + '.');
      if (!tagCommit) reasons.push('There is no tag test-build-' + build + ': that build was never on test.');
      else if (tagCommit !== head) reasons.push('This copy is not the commit that ran on test as build ' + build + '. Check out the tag test-build-' + build + '.');
      if (live && live.build > build) reasons.push('The app already runs build ' + live.build + ', which is newer.');
    }
  }
  const already = !!(live && live.environment === environment && live.build === top.build && (live.commit === head || (environment === 'test' && onlyNotes)));
  return { ok: reasons.length === 0, reasons, already };
}

/* The label the address serves at /build.json. */
export function stamp(manifest, { environment, commit, at, previous }) {
  const env = manifest.environments[environment], top = manifest.builds[0];
  if (!env) throw new Error('Unknown environment: ' + environment);
  return {
    environment, label: env.label, url: env.url,
    build: top.build, title: top.title, review: top.review, deployedAt: at, commit, previous: Number.isInteger(previous) ? previous : null,
    engine: top.engine, guide: top.guide, library: top.library,
    whatsNew: top.whatsNew, toTest: top.toTest, known: top.known,
    history: manifest.builds.slice(0, 12).map(b => ({ build: b.build, date: b.date, by: b.by, title: b.title, whatsNew: b.whatsNew }))
  };
}

const when = (iso, zone) => new Intl.DateTimeFormat('en-US', { timeZone: zone || 'America/New_York', year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(new Date(iso));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* The founder's email after a successful test deployment. */
export function emailFor(info, zone) {
  const subject = 'Medspa Milestone | New Test Build ' + info.build;
  const time = when(info.deployedAt, zone), short = String(info.commit).slice(0, 7);
  const sections = [['What changed', info.whatsNew], ['What to test', info.toTest], ['Known issues', info.known.length ? info.known : ['None known.']]];
  const internal = info.review === 'internal', aside = 'Internal build: nothing new for you to review.';
  const text = [info.title].concat(internal ? ['', aside] : []).concat(['', 'Open it: ' + info.url, 'Build details: ' + info.url + '/build', ''])
    .concat(...sections.map(([h, items]) => [h.toUpperCase(), ...items.map(x => '- ' + x), '']))
    .concat(['Build ' + info.build + ' on ' + info.label + ', deployed ' + time, 'Commit ' + short + ' | engine ' + info.engine + ' | ' + info.guide + ' | ' + info.library]).join('\n');
  const html = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#2f2d29;max-width:560px">' +
    '<p style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#7a6a45;margin:0 0 6px">' + esc(info.label) + ' build ' + info.build + '</p>' +
    '<h1 style="font-size:20px;margin:0 0 14px">' + esc(info.title) + '</h1>' + (internal ? '<p style="margin:0 0 14px;color:#6b675f">' + aside + '</p>' : '') +
    '<p style="margin:0 0 18px"><a href="' + esc(info.url) + '" style="display:inline-block;background:#35332e;color:#fffdf9;text-decoration:none;padding:11px 18px;border-radius:999px">Open the test application</a></p>' +
    sections.map(([h, items]) => '<h2 style="font-size:15px;margin:18px 0 6px">' + esc(h) + '</h2><ul style="margin:0;padding-left:20px">' + items.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>').join('') +
    '<p style="font-size:13px;color:#6b675f;margin:22px 0 0">Build ' + info.build + ', deployed ' + esc(time) + '.<br>Commit ' + esc(short) + ' · engine ' + esc(info.engine) + ' · ' + esc(info.guide) + ' · ' + esc(info.library) + '<br><a href="' + esc(info.url) + '/build" style="color:#6b675f">Build details</a></p></div>';
  return { subject, text, html };
}

/* ---------- command line ---------- */

const sh = (cmd, opts = {}) => execSync(cmd, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts }).trim();
const quiet = cmd => { try { return sh(cmd); } catch { return null; } };
/* The commit a tag, branch or id names, or null. No ^{commit}: the Windows shell swallows the ^ and the answer is silently wrong. */
const commitOf = ref => /^[\w./-]+$/.test(String(ref)) ? (quiet('git rev-list -n 1 ' + ref) || null) : null;
const say = line => console.log(line);
const stop = lines => { [].concat(lines).forEach(l => console.error('STOPPED: ' + l)); process.exit(1); };

/* The build an address serves now. null: it answers and carries no label. UNREACHABLE: it did not answer,
   which is not the same thing: without knowing what is there, nothing may be deployed over it. */
const UNREACHABLE = { unreachable: true };
async function liveBuild(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url + '/build.json?t=' + Date.now(), { headers: { 'Cache-Control': 'no-cache' }, redirect: 'manual' });
      if (r.status >= 500) throw new Error('server ' + r.status);
      if (!r.ok || !/json/.test(r.headers.get('content-type') || '')) return null;
      const j = await r.json();
      return Number.isInteger(j.build) ? j : null;
    } catch { await new Promise(done => setTimeout(done, 2500)); }
  }
  return UNREACHABLE;
}

async function sendEmail(info, zone) {
  const mail = emailFor(info, zone), key = process.env.RESEND_API_KEY, to = process.env.BUILD_NOTIFY_EMAIL;
  if (!key || !to) { say('EMAIL NOT SENT: this run has no mail key. Send it by hand:'); say('Subject: ' + mail.subject); say(mail.text); return false; }
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', 'Idempotency-Key': 'build-' + info.environment + '-' + info.build + '-' + String(info.commit).slice(0, 12) },
    body: JSON.stringify({ from: process.env.BUILD_NOTIFY_FROM || 'Medspa Milestone Builds <builds@send.medspamilestone.com>', to: [to], subject: mail.subject, text: mail.text, html: mail.html }) });
  if (!r.ok) throw new Error('The build is live, but the email was refused (' + r.status + ').');
  say('Email sent: ' + mail.subject);
  return true;
}

async function deploy(environment, flags) {
  const manifest = readManifest(), env = manifest.environments[environment];
  if (!env) stop('There is no environment called ' + environment + '. Use test or app.');
  const problems = checkManifest(manifest, actualVersions());
  if (problems.length) stop(problems);
  const top = manifest.builds[0], ci = !!process.env.GITHUB_ACTIONS;
  const head = sh('git rev-parse HEAD');
  const branch = process.env.GITHUB_REF_NAME || sh('git rev-parse --abbrev-ref HEAD');
  const clean = sh('git status --porcelain') === '';
  quiet('git fetch --quiet --tags origin ' + manifest.integrationBranch);
  const atRemoteTip = quiet('git rev-parse origin/' + manifest.integrationBranch) === head;
  const live = await liveBuild(env.url);
  if (live === UNREACHABLE) stop('Could not reach ' + env.url + ' to see which build is on it. Nothing was deployed. Try again in a minute.');
  const liveIsAncestor = !!(live && live.commit && commitOf(live.commit) === live.commit && quiet('git merge-base --is-ancestor ' + live.commit + ' ' + head) !== null);
  const onlyNotes = liveIsAncestor && live.commit !== head && sh('git diff --name-only ' + live.commit + ' ' + head + ' -- ' + DEPLOYED.join(' ')) === '';
  const build = flags.build ? Number(flags.build) : undefined;
  const tagCommit = Number.isInteger(build) ? commitOf('test-build-' + build) : null;
  const verdict = mayDeploy({ environment, manifest, branch, clean, atRemoteTip, live, liveIsAncestor, onlyNotes, head, build, accepted: !!flags.accepted, tagCommit });
  say(env.label + ' now: ' + (live ? 'build ' + live.build + ' (' + String(live.commit).slice(0, 7) + ')' : 'no build label yet') + '. This copy: build ' + top.build + ' (' + head.slice(0, 7) + ').');
  if (!verdict.ok) stop(verdict.reasons);
  const tag = environment + '-build-' + top.build;
  if (verdict.already) {
    if (live.commit === head) { say('Build ' + top.build + ' is already live on ' + env.label + '. Nothing to deploy.'); ensureTag(tag, head); }
    else say('Only notes, tests or scripts changed since build ' + top.build + '. Nothing to deploy, and no email.');
    return;
  }

  say('Running the tests.');
  for (const cmd of ['npm test --silent', 'npm run guide:check --silent', 'npm run parts:check --silent']) {
    try { execSync(cmd, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 }); }
    catch (e) { console.error(String(e.stdout || '').split('\n').slice(-60).join('\n')); stop('"' + cmd + '" failed. Nothing was deployed.'); }
  }

  const info = stamp(manifest, { environment, commit: head, at: new Date().toISOString(), previous: live ? live.build : null });
  fs.writeFileSync(STAMP, JSON.stringify(info, null, 1));
  const childEnv = { ...process.env };
  if (!ci) delete childEnv.CF_API_TOKEN;                     // a key for another project lives on the founder's computer
  else if (!childEnv.CLOUDFLARE_API_TOKEN) stop('The pipeline has no Cloudflare key yet. The founder adds CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID under the repository secrets.');
  // The new Worker authorizes sessions through practice_members. Install the schema before switching traffic.
  if (environment === 'test') {
    say('Applying pending D1 migrations to the staging binding.');
    execSync('npx --yes wrangler@4 d1 migrations apply DB --remote -c ' + env.config, {cwd:ROOT,env:childEnv,stdio:['ignore','inherit','inherit']});
  } else {
    execSync('npx --yes wrangler@4 d1 execute DB --remote -c ' + env.config + ' --command "SELECT user_id FROM practice_members LIMIT 0"', {cwd:ROOT,env:childEnv,stdio:['ignore','inherit','inherit']});
  }
  say('Deploying build ' + top.build + ' to ' + env.url + '.');
  const out = execSync('npx --yes wrangler@4 deploy -c ' + env.config, { cwd: ROOT, env: childEnv, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  const version = (out.match(/Version ID:\s*([0-9a-f-]+)/i) || [])[1] || 'unknown';
  say('Cloudflare version ' + version + '.');

  let seen = null;
  for (let i = 0; i < 30 && !(seen && seen.build === info.build && seen.commit === head); i++) { await new Promise(r => setTimeout(r, 3000)); seen = await liveBuild(env.url, 1); if (seen === UNREACHABLE) seen = null; }
  if (!(seen && seen.build === info.build && seen.commit === head)) stop('Deployed, but ' + env.url + ' does not answer with build ' + info.build + ' yet. Check it by hand before telling the founder.');
  for (const page of ['/assessment', '/companion', '/build']) { const r = await fetch(env.url + page, { redirect: 'follow' }); if (!r.ok) stop(env.url + page + ' answered ' + r.status + ' after the deploy.'); }
  say('Confirmed: ' + env.url + ' serves build ' + info.build + '.');
  ensureTag(tag, head);
  if (environment === 'test') await sendEmail(info, manifest.timeZone);
  say('Done. Build ' + info.build + ' on ' + env.label + ', version ' + version + '.');
}

function ensureTag(tag, head) {
  const at = commitOf(tag);
  if (at === head) return;
  if (at) stop('The tag ' + tag + ' already points at another commit.');
  sh('git tag ' + tag + ' ' + head);
  if (quiet('git push --quiet origin ' + tag) === null) say('Could not push the tag ' + tag + '. Push it by hand: git push origin ' + tag);
  else say('Tagged ' + tag + '.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, environment, ...rest] = process.argv.slice(2);
  const flags = {};
  rest.forEach((a, i) => { if (a === '--accepted') flags.accepted = true; if (a === '--build') flags.build = rest[i + 1]; });
  if (cmd === 'check') { const e = checkManifest(readManifest(), actualVersions()); if (e.length) stop(e); say('The manifest matches the code: build ' + readManifest().builds[0].build + '.'); }
  else if (cmd === 'stamp') { const m = readManifest(); fs.writeFileSync(STAMP, JSON.stringify(stamp(m, { environment: environment || 'test', commit: quiet('git rev-parse HEAD') || 'unknown', at: new Date().toISOString(), previous: null }), null, 1)); say('Wrote public/build.json.'); }
  else if (cmd === 'deploy') deploy(environment, flags).catch(e => stop(e.message));
  else stop('Use: check | stamp <test|app> | deploy <test|app> [--build N --accepted]');
}
