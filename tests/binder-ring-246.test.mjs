// Build 246: the binder reads as a ring binder at every size. Luis, on a phone: "mobile needs to be fixed it looks
// not like a binder". Nine chapter tabs stick out past the boards and the open chapter's tab lights; three rings hold
// the pages; on a phone the binder stands upright with Export and Share beside it. Screen only: no engine change,
// nothing saved, nothing new for a screen reader (all aria-hidden).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../public/launch-pdf.js';
import B from '../public/binder.js';

const read = rel => readFileSync(new URL(rel, import.meta.url), 'utf8');
const view = read('../public/companion/suite-binder.js');
const css = read('../public/companion/road-suite.css').replace(/\r\n/g, '\n');

test('nine tabs, one per chapter in binder order, and three rings, all hidden from screen readers', () => {
  assert.equal(B.parts.length, 9);
  assert.ok(view.includes(`'<div class="bn-tabs" data-binder-tabs aria-hidden="true">'+m.parts.map((p,i)=>'<i data-tab="'+p.id+'">'+(i+1)+'</i>').join('')+'</div>'`));
  assert.ok(view.includes(`'<div class="bn-rings" aria-hidden="true"><i></i><i></i><i></i></div>'`));
  // The cover words and the book's layers from Build 244 are unchanged.
  assert.ok(view.includes(`'<div class="bn-front"><small>Medspa Milestone</small><h2>My Opening Binder</h2>'`));
  assert.ok(view.includes('<div class="bn-page" data-binder-page aria-hidden="true"></div><div class="bn-leaf" data-binder-leaf aria-hidden="true" hidden></div>'));
});

test('the open chapter\'s tab lights, on a turn and on a redraw', () => {
  assert.ok(view.includes(`const mark=book=>{for(const tab of book.querySelectorAll('[data-tab]'))tab.classList.toggle('is-on',tab.dataset.tab===now);};`));
  assert.ok(view.includes('now=to;leaf.hidden=true;mark(book);'), 'a turn marks its tab');
  const book = view.slice(view.indexOf('ui.binderBook=(root,open,lead)=>{'), view.indexOf('function turn(to){'));
  assert.ok(book.includes('mark(book);'), 'a redraw marks its tab');
  assert.ok(book.includes('was.cancel()'), 'a redraw ends a turn still running');
});

test('a chapter opened some other way still moves the book, after a tap\'s own turn', () => {
  const at = view.indexOf("document.addEventListener('toggle',");
  assert.ok(at > 0);
  const part = view.slice(at, view.indexOf('const shareable=', at));
  assert.ok(part.includes('if(now?!open.includes(now):open.length)ui.binderBook(root,open,\'\');'));
  assert.ok(/\},80\);/.test(part), 'it waits so the tap goes first');
});

test('on a phone it stands upright beside its buttons; on a computer the Build 244 layout stays', () => {
  const phone = css.slice(css.indexOf('@media(max-width:899px){'));
  assert.ok(phone.includes('grid-template-areas:"cover note" "cover actions"'));
  assert.ok(phone.includes('#stage .bn-cover{grid-area:cover;min-height:0;aspect-ratio:4/5}'));
  assert.ok(phone.includes('#stage .bn-actions{grid-area:actions;align-self:start;flex-direction:column;gap:8px;max-width:280px}'));
  assert.ok(css.includes('#stage .bn-tabs i.is-on{background:#C9A05F;color:#3d1323}'));
  assert.ok(css.includes('@media(prefers-reduced-motion:reduce){#stage .bn-front{transition:none}}'));
  assert.ok(css.includes('@media(prefers-reduced-motion:reduce){#stage .bn-tabs i{transition:none}}'));
  assert.ok(css.includes('#stage .bn-cover{min-height:350px}'), 'the computer size is unchanged');
});

test('the page loads the new files, and the notes say what changed', () => {
  const page = read('../public/companion.html');
  for (const f of ['/companion/suite-binder.js', '/companion/road-suite.css']) {
    const v = new RegExp(f.replace(/[./]/g, '\\$&') + '\\?v=(\\d+)').exec(page); assert.ok(v && +v[1] >= 246, f + ' is loaded fresh');
  }
  const b = JSON.parse(read('../release-manifest.json')).builds.find(x => x.build === 246);
  assert.ok(b, 'the manifest has Build 246');
  for (const s of b.whatsNew.concat(b.known, b.toTest)) assert.ok(!s.includes('—'));
  const text = read('../docs/contracts/opening-binder.md');
  assert.ok(text.includes('Build 246') && text.includes('bn-tabs') && !text.includes('—'));
});
