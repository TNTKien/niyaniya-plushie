import test from 'node:test'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { plushies, squeaks, rubSounds, initialPlushie, getPlushie } from '../src/plushies.js'

test('all 13 original plushies and 40 student voice lines are present', () => {
  assert.equal(plushies.length, 13)
  assert.equal(new Set(plushies.map(p => p.id)).size, 13)
  assert.equal(plushies.flatMap(p => p.voices).length, 40)
  assert.deepEqual(plushies.filter(p => !p.voices.length).map(p => p.id), ['niyaniya', 'vindvdv', 'miya'])
  for (const asset of [...plushies.map(p => p.image), ...plushies.flatMap(p => p.voices), ...squeaks, ...rubSounds, '/assets/petpet-hand.png']) {
    assert.ok(statSync(new URL('../public' + asset, import.meta.url)).size > 0, asset)
  }
})

test('legacy numbered links and saved selections resolve safely', () => {
  plushies.forEach((p, i) => assert.equal(initialPlushie('/' + i, 'hina'), p.id))
  assert.equal(initialPlushie('/12/', 'hina'), 'nozomi')
  assert.equal(initialPlushie('/', 'hina'), 'hina')
  assert.equal(initialPlushie('/99', 'hina'), 'hina')
  assert.equal(initialPlushie('/', 'invalid'), 'niyaniya')
  assert.equal(getPlushie(null).id, 'niyaniya')
})
