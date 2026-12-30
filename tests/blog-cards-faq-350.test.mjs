// Build 350: every approved guide has its own share picture, and "Common questions" become FAQ data.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { faqOf } from '../server/guides-core.mjs';
import { articlePage } from '../server/guides-page.mjs';
import { GUIDES } from '../server/guides-data.mjs';

const ld = html => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph'];
const seen = html => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

test('faqOf reads only the bold questions under "Common questions", as plain text', () => {
  const body = ['## Why', '', '**Is this a question?** No, it sits under another heading.', '', '## Common questions', '',
    '**What does it cost?** The SBA says [less than $300](https://example.com)[^sba] in most cases.', '',
    '**Can I wait?** Yes. See [the rent post](guide:how-many-facials-to-cover-suite-rent).', '',
    'A plain line with no question.', '', '## Tonight', '', '**Ready?** Not part of the questions.'].join('\n');
  assert.deepEqual(faqOf(body), [
    { q: 'What does it cost?', a: 'The SBA says less than $300 in most cases.' },
    { q: 'Can I wait?', a: 'Yes. See the rent post.' }]);
  assert.deepEqual(faqOf('## The room\n\nNo questions here.'), []);
});

test('a guide with common questions carries them as FAQ data, and every one is printed on the page', () => {
  const withFaq = GUIDES.articles.filter(a => a.faq.length > 1);
  assert.ok(withFaq.length >= 3, 'at least three guides have common questions');
  for (const a of withFaq) {
    const html = articlePage(a, GUIDES, { preview: true }), page = seen(html);
    const faq = ld(html).find(n => n['@type'] === 'FAQPage');
    assert.ok(faq, a.slug + ' has FAQ data');
    assert.equal(faq.mainEntity.length, a.faq.length);
    for (const x of faq.mainEntity) {
      assert.equal(x['@type'], 'Question');
      assert.equal(x.acceptedAnswer['@type'], 'Answer');
      assert.ok(page.includes(x.name), a.slug + ': the question is on the page: ' + x.name);
      assert.ok(page.includes(x.acceptedAnswer.text.slice(0, 24)), a.slug + ': the answer is on the page: ' + x.acceptedAnswer.text.slice(0, 24));
      assert.ok(!/\[|\]|\*\*|\(guide:/.test(x.name + x.acceptedAnswer.text), 'plain text only');
    }
  }
});

test('a guide without common questions gets no FAQ data', () => {
  const a = GUIDES.articles.find(x => x.slug === 'esthetician-suite-rental-questions');
  assert.deepEqual(a.faq, []);
  assert.ok(!ld(articlePage(a, GUIDES, {})).some(n => n['@type'] === 'FAQPage'));
});

test('every approved guide has its own share picture, and the page uses it', () => {
  for (const a of GUIDES.articles) {
    if (a.status !== 'approved') continue;
    assert.ok(a.social, a.slug + ' has a share picture. Run npm run guides:cards, then guides:compile.');
    assert.ok(existsSync(new URL('../public/' + a.social, import.meta.url)), a.social + ' is in public');
    assert.ok(articlePage(a, GUIDES, {}).includes('<meta property="og:image" content="https://medspamilestone.com/' + a.social + '"'), a.slug + ' uses its own share picture');
  }
});

test('a share card promises a tool only when the guide has one, and a draft gets no card', () => {
  const src = readFileSync(new URL('../scripts/guides.mjs', import.meta.url), 'utf8');
  assert.ok(src.includes("a.demo && a.demo !== 'app-steps' ? ' · Free guide with a tool for your own numbers' : ' · Free guide'"));
  assert.ok(src.includes("a.status === 'draft'"));
  assert.match(readFileSync(new URL('../package.json', import.meta.url), 'utf8'), /"guides:cards": "node scripts\/guides\.mjs cards"/);
});
