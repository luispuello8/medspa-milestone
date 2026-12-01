/* Pictures of a build, taken from the address it is deployed at, so a build can be compared with the
   approved designs by someone who cannot open a browser. Rules: docs/working-agreement.md.

   node scripts/build-screens.mjs https://test.medspamilestone.com

   Needs playwright-core and a browser on this computer (PW points at the node_modules that holds it).
   It walks as a new visitor: nothing is sent to the server, the plan lives in the test browser only.
   Writes docs/builds/<build number>/ with phone and desktop pictures and an index. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const origin = (process.argv[2] || '').replace(/\/$/, '');
if (!origin) { console.error('Give the address: node scripts/build-screens.mjs https://test.medspamilestone.com'); process.exit(1); }
if (!process.env.PW) { console.error('Set PW to the node_modules folder that holds playwright-core.'); process.exit(1); }
const { chromium } = createRequire(process.env.PW + '/')('playwright-core');
const info = await (await fetch(origin + '/build.json?t=' + Date.now())).json();
const dir = fileURLToPath(new URL('../docs/builds/' + info.build + '/', import.meta.url));
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch(process.env.PW_CHANNEL === 'none' ? {} : { channel: process.env.PW_CHANNEL || 'msedge' });
const shots = [];
const wait = (page, ms) => page.waitForTimeout(ms);

async function answer(page) {
  const groups = page.locator('#app .choices');
  for (let g = 0; g < await groups.count(); g++) { const group = groups.nth(g); if (await group.locator('[aria-pressed="true"]').count()) continue; await group.locator('button').first().click(); await wait(page, 90); }
  for (const s of await page.locator('#app select').all()) await s.selectOption({ index: 5 });
}

async function walk(name, viewport, phone) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: phone });
  const page = await ctx.newPage(); page.setDefaultTimeout(12000);
  const snap = async (file, title, full) => { await page.screenshot({ path: path.join(dir, name + '-' + file + '.jpg'), type: 'jpeg', quality: 72, fullPage: !!full }); shots.push([name + '-' + file + '.jpg', name + ': ' + title]); };
  await page.goto(origin + '/assessment', { waitUntil: 'networkidle' }); await wait(page, 900);
  for (let n = 1; n <= 16; n++) {
    if (!(await page.locator('[data-action="continue"]').count())) break;
    const title = (await page.locator('#app h1').first().innerText()).replace(/\s+/g, ' ');
    if (phone || n === 1 || n === 3) await snap('questionnaire-' + n, 'Questionnaire ' + n + ', ' + title, true);
    await answer(page); await page.locator('[data-action="continue"]').click(); await wait(page, 550);
  }
  await wait(page, 2200); await snap('result', 'The result after the questionnaire', true);
  await page.waitForURL('**/companion', { timeout: 20000 }).catch(() => {});
  if (!/\/companion/.test(page.url())) { const go = page.locator('a[href*="companion"], [data-action="open-plan"], .btn').first(); await go.click().catch(() => {}); await page.waitForURL('**/companion', { timeout: 15000 }).catch(() => {}); }
  await page.waitForLoadState('networkidle'); await wait(page, 1500);
  await snap('today', 'Today, first screen'); await snap('today-full', 'Today, whole page', true);
  for (const tab of ['journey', 'build', 'money', 'practice']) { await page.locator('[data-act="tab"][data-v="' + tab + '"]').first().click(); await wait(page, 900); await snap(tab, tab[0].toUpperCase() + tab.slice(1), true); }
  await page.locator('[data-act="tab"][data-v="today"]').first().click(); await wait(page, 600);
  await page.locator('.t-today .cinema-cta').click().catch(() => {}); await wait(page, 1200);
  await snap('vision', 'Build Your Vision, as it opens');
  // One service we have researched and one we have not, as she meets them in Define.
  try {
    await page.locator('.mmv-page [data-v-action="know"]').click(); await wait(page, 900); await snap('vision-define', 'Build Your Vision, Define', true);
    await page.locator('.mmv-page [data-v-action="service"][data-v-id="body"]').click(); await wait(page, 900);
    await page.evaluate(() => { const el = document.querySelector('.mmv-page'); if (el) el.scrollTop = 0; });
    await snap('vision-body', 'Build Your Vision, Body treatments (not researched)');
    const sheet = page.locator('.mmv-page'); await sheet.evaluate(el => { el.scrollTop = el.scrollHeight; }); await wait(page, 300);
    await snap('vision-body-end', 'Build Your Vision, Body treatments, lower part');
  } catch { /* an older build has no such screens */ }
  await ctx.close();
}

await walk('phone', { width: 390, height: 844 }, true);
await walk('desktop', { width: 1280, height: 800 }, false);
await browser.close();
const when = new Date(info.deployedAt).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
fs.writeFileSync(path.join(dir, 'README.md'), '# Build ' + info.build + ': ' + info.title + '\n\nTaken from ' + origin + ' as a new visitor. Deployed ' + when + ', commit `' + String(info.commit).slice(0, 7) + '`, engine ' + info.engine + ', ' + info.guide + ', ' + info.library + '.\nPhone pictures are 390 px wide, desktop 1280 px. Compare them with [design/approved](../../../design/approved/README.md).\n\n' + shots.map(([file, title]) => '## ' + title + '\n\n![' + title + '](' + file + ')\n').join('\n'));
console.log('Wrote ' + shots.length + ' pictures to docs/builds/' + info.build + '/');
