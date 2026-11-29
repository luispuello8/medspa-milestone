// Static hero markup: the story reads completely without JavaScript or animation.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8')
const css = readFileSync(new URL('../public/hero-story.css', import.meta.url), 'utf8')
const scene = html.slice(html.indexOf('<figure class="hero-art">'), html.indexOf('</figure>'))

test('one gold path runs from the final wish into the tablet on every screen size', () => {
  assert.equal((scene.match(/class="mm-gold-connection"/g) || []).length, 1)
  assert.match(scene, /I just want a<\/tspan><tspan[^>]*>clear plan\./)
  assert.match(scene, /class="mm-path-origin"/)
})

test('the destination is labelled on wide and narrow screens', () => {
  assert.equal((scene.match(/>Your clear plan</g) || []).length, 2)
  assert.match(css, /max-width: 620px\)[\s\S]*mm-plan-label-narrow \{ display: inline; \}/)
})

test('background questions include all five names', () => {
  const text = scene.replace(/<[^>]+>/g, '')
  for (const name of ['GlossGenius?', 'Aesthetic Record?', 'Square?', 'Circadia?', 'Face Reality?']) assert.ok(text.includes(name), name)
})

test('the scene shows no prices', () => {
  assert.doesNotMatch(scene.replace(/<[^>]+>/g, ''), /\$\s?\d/)
})

test('replay stays quiet and keeps an accessible name', () => {
  assert.match(scene, /class="mm-story-replay"[^>]*hidden[^>]*aria-label="Replay the phone-to-plan animation"/)
  assert.match(scene, /<span class="mm-replay-word">Replay<\/span>/)
})

test('nothing in the finished scene is hidden by default', () => {
  const outsideMotion = css.split('@media (prefers-reduced-motion: no-preference)')[0]
  for (const cls of ['mm-plan-label', 'mm-plan-halo', 'mm-path-base', 'mm-path-origin', 'mm-message', 'mm-plan-card'])
    assert.doesNotMatch(outsideMotion, new RegExp(`\\.${cls}[^{]*\\{[^}]*opacity:\\s*0[;\\s}]`), cls)
})
