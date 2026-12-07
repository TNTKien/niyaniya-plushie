import { test } from 'bun:test'
import assert from 'node:assert/strict'
import { readdirSync, statSync } from 'node:fs'
import { plushies, squeaks, initialPlushie, getPlushie } from '../src/plushies.js'

test('all 10 student plushies and 40 voice lines are present', () => {
  assert.equal(plushies.length, 10)
  assert.equal(new Set(plushies.map(p => p.id)).size, 10)
  assert.equal(plushies.flatMap(p => p.voices).length, 40)
  assert.ok(plushies.every(p => p.voices.length === 4))
  for (const asset of [...plushies.map(p => p.image), ...plushies.flatMap(p => p.voices), ...squeaks, '/assets/petpet-hand.png']) {
    assert.ok(statSync(new URL('../public' + asset, import.meta.url)).size > 0, asset)
  }
})

test('legacy numbered links and saved selections resolve safely', () => {
  const originalRoutes = [null, 'koharu', 'shiroko', 'kuroko', 'koyuki', null, null, 'hina', 'seia', 'aoba', 'hikari', 'natsu', 'nozomi']
  originalRoutes.forEach((id, i) => assert.equal(initialPlushie('/' + i, 'hina'), id ?? 'hina'))
  assert.equal(initialPlushie('/12/', 'hina'), 'nozomi')
  assert.equal(initialPlushie('/', 'hina'), 'hina')
  assert.equal(initialPlushie('/99', 'hina'), 'hina')
  assert.equal(initialPlushie('/', 'invalid'), 'koharu')
  assert.equal(getPlushie(null).id, 'koharu')
})

test('generic rub sounds have been removed while pat squeaks remain', () => {
  assert.deepEqual(squeaks, ['/assets/plush-squeak-0.mp3', '/assets/plush-squeak-1.mp3'])
  const files = readdirSync(new URL('../public/assets/', import.meta.url))
  assert.equal(files.some(name => /^rub-pat-.*\.mp3$/.test(name)), false)
})

test('removed plushies have no picker entries or image assets', () => {
  const files = readdirSync(new URL('../public/assets/', import.meta.url))
  for (const id of ['miya', 'niyaniya', 'vindvdv']) {
    assert.ok(!plushies.some(p => p.id === id))
    assert.ok(!files.includes(id + '-plushie.png'))
    assert.equal(initialPlushie('/', id), 'koharu')
  }
  for (const path of ['/0', '/5', '/6']) {
    assert.equal(initialPlushie(path, 'niyaniya'), 'koharu')
  }
})
