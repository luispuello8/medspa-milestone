// Build 366: the first challenge is a sit-down with Luis. A unit test holds what the founder asked for.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read = p => readFileSync(new URL('../public/companion/' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const box = {}; box.window = box; vm.createContext(box); vm.runInContext(read('program-data.js'), box);
const D = JSON.parse(JSON.stringify(box.MMProgramData)), js = read('program.js'), css = read('program.css'), one = D.DAY1;

test('one feeling at a time: a note, Luis, her choice, her lines, her recorder', () => {
  assert.deepEqual(D.FLOW.intro, ['plan', 'd1note', 'd1luis', 'd1how', 'd1try', 'd1rec']);
  for (const id of D.FLOW.intro.slice(1)) assert.match(js, new RegExp('function ' + id + '\\('));
  assert.match(js, /x === 'chal' \|\| x === 'd1rec'/, 'the candle screen still counts the first challenge');
  const note = js.slice(js.indexOf('function d1note('), js.indexOf('function d1luis('));
  assert.equal(/recorded it|I did it/.test(note), false, 'she is not asked if she did it before she tried');
});
test('no clip yet: the screen stays out, and nothing says there is a video', () => {
  assert.match(js, /name === 'd1luis' && !D\.DAY1\.clip\.src/);
  if (!one.clip.src) assert.equal(one.clip.line, '', 'a line about a clip needs the clip');
  assert.equal(/video/i.test(one.note.join(' ')), false);
});
test('her lines: two short ones each, with or without her name, and the pick is a position', () => {
  assert.equal(one.tries.length, 3); assert.deepEqual(D.PICKS.d1say, one.tries.map(t => t[0])); assert.equal(new Set(D.PICKS.d1say).size, 3);
  for (const t of one.tries) { assert.equal(t.length, 2); assert.match(t[0], /^Hi, I’m \{name\}(, and |\. )/); }
});
test('plain words, no long dashes, no promises, and it says nothing is recorded here', () => {
  const words = JSON.stringify(one) + js.slice(js.indexOf('var d1At'), js.indexOf('A spoken challenge with steps'));
  assert.equal(/[\u2014\u2013]|of 47|guarantee|\bmust\b/.test(words), false); assert.match(words, /This app doesn’t record or keep it/);
  assert.equal(/getUserMedia|MediaRecorder/.test(js), false);
});
test('cream, not plum, with no scrollbar', () => {
  assert.match(js, /'<div class="bp-note">' \+ html \+ '<\/div>', buttons, false, back, same\)/); assert.match(css, /\.is-note \.bp-main \{ scrollbar-width: none/);
  assert.match(css, /\.c-nav\.bp-dock \{ grid-template-columns: repeat\(3,/);
});
