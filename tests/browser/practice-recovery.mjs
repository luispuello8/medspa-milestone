// Real Chrome contexts, the saved-plan Worker and all project SQL migrations.
// Only the email transport and anti-bot provider are replaced.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { backend, guest, origin } from '../fixtures/practice-backend.mjs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const assets = fileURLToPath(new URL('../../public/', import.meta.url));
const mime = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml' };

test('a guest saves and opens the same Foundation in a fresh phone browser', async t => {
  const { call, mail } = backend(t);
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  async function phone() {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.route('**/*', async route => {
      const req = route.request(), u = new URL(req.url());
      if (u.origin !== origin) return route.abort();
      if (u.pathname.startsWith('/api/plan/')) {
        const res = await call(u.pathname.slice(10), req.method(), req.postDataJSON(), await req.headerValue('cookie'));
        const cookie = res.headers.get('set-cookie');
        if (cookie) {
          const [name, value] = cookie.split(';')[0].split('=');
          await ctx.addCookies([{ name, value, url: origin, secure: true, httpOnly: true }]);
        }
        return route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: await res.text() });
      }
      const path = u.pathname === '/companion' ? '/companion.html' : u.pathname;
      try { await route.fulfill({ body: await readFile(resolve(assets, '.' + path)), contentType: mime[extname(path)] }); }
      catch { await route.fulfill({ status: 404, body: '' }); }
    });
    await ctx.addInitScript(() => { window.turnstile = { render: (_, opt) => { opt.callback('approved'); return 1; }, reset() {} }; });
    const page = await ctx.newPage();
    page.setDefaultTimeout(6500);
    page.on('dialog', d => d.accept());
    return { ctx, page };
  }
  const first = await phone(), local = guest(), email = 'recover@example.test';
  await first.page.goto(origin + '/assessment.html?classic=1');
  await first.page.evaluate(snapshot => window.MMPlanBridge.restore(snapshot, 'results'), local);
  await first.page.reload();
  await first.page.locator('#plan-access summary').click();
  await first.page.getByRole('textbox', { name: 'Email address' }).fill(email);
  const sent = first.page.waitForResponse(r => r.url().endsWith('/api/plan/request'));
  await first.page.locator('button[value=request]').click();
  assert.equal((await sent).status(), 202);
  await first.ctx.close();
  const second = await phone();
  assert.equal((await second.ctx.cookies()).length, 0);
  await second.page.goto(origin + '/assessment.html#access=' + mail.get(email));
  assert.equal(await second.page.evaluate(() => !!window.MMPlanBridge.snapshot()), false);
  await second.page.getByRole('button', { name: 'Open my saved plan' }).click();
  await second.page.waitForURL('**/companion**');
  const recovered = await second.page.evaluate(() => JSON.parse(localStorage.getItem('mm-launch-preview-v2')));
  assert.equal(recovered.answers.role, 'esthetician');
  assert.deepEqual(recovered.answers.owned, ['chair']);
  assert.equal(recovered.work.guide.openingDate, local.work.guide.openingDate);
  const vision = second.page.getByRole('button',{name:'Choose my services →'});
  await vision.waitFor();
  // Keep the authenticated cookie, then open the app with an empty local plan slot.
  await second.page.evaluate(() => localStorage.removeItem('mm-launch-preview-v2'));
  await second.page.reload();
  await vision.waitFor();
  assert.deepEqual(await second.page.evaluate(() => MMCompanionHost.answers().owned), ['chair']);
  assert.equal(await second.page.locator('.gm-step[aria-current=step]').getAttribute('data-chapter'), 'services');
  await second.page.locator('nav [data-v=today]').click();
  await second.page.waitForSelector('.th-home');
  assert.equal(await second.page.locator('.th-home .cinema-staircase.is-four .cinema-tier').count(), 4);
});