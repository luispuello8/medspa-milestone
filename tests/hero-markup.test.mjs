// Static hero markup (DESIGN-SYSTEM.md): the story reads completely without JavaScript or animation.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8')
const css = readFileSync(new URL('../public/hero-story.css', import.meta.url), 'utf8')
const scene = html.slice(html.indexOf('<figure class="hero-art">'), html.indexOf('</figure>'))
const text = scene.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

test('a single fine light replaces the oversized arrow and floating label', () => {
  assert.equal((scene.match(/class="mm-path-light"/g) || []).length, 1)
  assert.doesNotMatch(scene, /mm-path-underlay|mm-path-origin|mm-plan-label/)
  assert.ok(!text.includes('Your clear plan'))
})

test('the light arrives at the staircase logo and its final star', () => {
  assert.match(scene, /class="mm-logo-travel"/)
  assert.match(scene, /class="mm-logo-star"/)
})

test("Emma's conversation ends with the wish for a clear plan", () => {
  assert.ok(text.includes('Emma'))
  assert.match(scene, /I just want a<\/tspan><tspan[^>]*>clear plan\./)
})

test('the scene shows no prices', () => {
  assert.doesNotMatch(text, /\$\s?\d/)
})

test('replay stays quiet and keeps an accessible name', () => {
  assert.match(scene, /class="mm-story-replay"[^>]*hidden[^>]*aria-label="[^"]+"/)
})

test('nothing in the finished scene is hidden by default', () => {
  const outsideMotion = css.split('@media (prefers-reduced-motion: no-preference)')[0]
  for (const cls of ['mm-logo-star', 'mm-logo-halo', 'mm-message', 'mm-plan-card'])
    assert.doesNotMatch(outsideMotion, new RegExp(`\\.${cls}[^{]*\\{[^}]*opacity:\\s*0[;\\s}]`), cls)
})
