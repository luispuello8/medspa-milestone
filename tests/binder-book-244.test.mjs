// Build 244: the binder's cover is a book (the founder, December 13, 2026: "have the binder animation flip through
// pages as you go through different topics"). Opening a chapter opens the cover on that chapter's page, another
// chapter turns a page, closing the last one shuts it. It is for the eye only: it reads the chapter's own number,
// name and state, saves nothing, and stands still for anyone who asked their device for less motion.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G } from './fixtures/connected-lib.mjs';

const read = rel => readFileSync(new URL(rel, import.meta.url), 'utf8');
const view = read('../public/companion/suite-binder.js'), suite = read('../public/companion/my-suite.js'), css = read('../public/companion/road-suite.css');

test('the cover holds a page and one turning sheet, both hidden from screen readers', () => {
  assert.ok(view.includes('<section class="bn-cover" data-binder-book aria-label="My Opening Binder">'), 'the section keeps its name');
  assert.ok(view.includes('<div class="bn-page" data-binder-page aria-hidden="true"></div><div class="bn-leaf" data-binder-leaf aria-hidden="true" hidden></div>'));
  assert.ok(view.includes(`'<div class="bn-front"><small>Medspa Milestone</small><h2>My Opening Binder</h2>'`), 'the approved cover words are the front board');
  assert.ok(view.includes(`'<span>'+esc(m.tagline)+'</span></div></section>'`));
});

test('a page repeats only what the chapter heading already says', () => {
  assert.ok(view.includes(`const pageOf=p=>'<b>'+p.no+'</b><strong>'+esc(p.title)+'</strong><p>'+esc(p.about)+'</p>'+(p.state?'<i'+(p.ok?' class="is-ok"':'')+'>'+esc(p.state)+'</i>':'');`));
  assert.ok(view.includes('pages=new Map(m.parts.map(p=>[p.id,pageOf(p)]));'), 'from the same model the chapters are drawn from');
  const bookCode = view.slice(view.indexOf('/* The book.'), view.indexOf('const shareable='));
  assert.ok(bookCode.length > 500);
  assert.ok(!/host\.change|localStorage|sessionStorage|ui\.G\.|\$|percent|%/.test(bookCode.replace(/\$\{|cubic-bezier\([^)]*\)/g, '')), 'no saving, no figures, no score in the book');
});

test('the book follows her taps, and a redraw never replays a turn', () => {
  assert.ok(view.includes(`document.addEventListener('click',event=>{`) && view.includes(`event.target.closest?.('#stage [data-binder] details.bn-part > summary')`), 'it listens to the chapter heading (a tap or a key)');
  assert.ok(view.includes(`turn(part.open?id:now===id?(open[open.length-1]||''):now);`), 'open: that chapter. Closed: the last one still open, or shut');
  assert.ok(view.includes('const forward=order.indexOf(to)>order.indexOf(from)'), 'forward or back by the chapter\'s place in the binder');
  assert.ok(view.includes(`if(!to){book.classList.remove('is-open');return;}`), 'closing the last chapter shuts the cover');
  assert.ok(view.includes('ui.binderBook=(root,open,lead)=>{'));
  assert.ok(suite.includes('const lead=wanted;wanted=\'\';memory=before;') && suite.includes('if(ui.binderBook)ui.binderBook(draft.content,before.parts,lead);'), 'My Suite draws the book already open on her chapter');
  assert.ok(suite.indexOf('ui.binderBook(draft.content') > suite.indexOf("for(const el of draft.content.querySelectorAll('details.bn-part'))"), 'after the chapters are set open');
});

test('less motion means no motion, and the look stays in the stylesheet', () => {
  assert.ok(view.includes(`if(!leaf.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches){page.innerHTML=next;return;}`));
  assert.ok(css.includes('@media(prefers-reduced-motion:reduce){#stage .bn-front{transition:none}}'));
  assert.ok(css.includes('#stage .bn-cover.is-open .bn-front{transform:rotateY(-122deg);pointer-events:none}'));
  assert.ok(css.includes('#stage .bn-leaf[hidden]{display:none}'), 'the sheet is truly gone between turns');
  assert.ok(/#stage \.bn-front\{[^}]*backface-visibility:hidden/.test(css));
});

test('the page loads the changed files fresh, and the notes record Build 244', () => {
  const page = read('../public/companion.html');
  for (const f of ['/companion/suite-binder.js', '/companion/my-suite.js', '/companion/road-suite.css']) {
    const v = new RegExp(f.replace(/[./]/g, '\\$&') + '\\?v=(\\d+)').exec(page); assert.ok(v && +v[1] >= 244, f + ' is loaded fresh');
  }
  const b = JSON.parse(read('../release-manifest.json')).builds.find(x => x.build === 244);
  assert.ok(b && b.engine === '1.8.52', 'the manifest has Build 244 on the engine it shipped with (1.8.52; Build 247 moved the engine on)');
  const text = read('../docs/contracts/opening-binder.md');
  assert.ok(text.includes('The book on the cover') && text.includes('ui.binderBook'));
  assert.ok(!text.includes('—'));
});
