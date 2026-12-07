import { test } from 'bun:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { discoverPlushies, plushieDiscoveryPlugin } from '../scripts/discover-plushies.js'
import { createPlushieCatalog } from '../src/plushie-catalog.js'

const publicDir = fileURLToPath(new URL('../public/', import.meta.url))
const assetsDir = join(publicDir, 'assets')
const squeaks = ['/assets/plush-squeak-0.mp3', '/assets/plush-squeak-1.mp3']

function withAssets(paths, fn) {
  const root = mkdtempSync(join(tmpdir(), 'plushies-'))
  const dir = join(root, 'assets')
  try {
    mkdirSync(dir)
    for (const path of paths) {
      const file = join(dir, path)
      mkdirSync(join(file, '..'), { recursive: true })
      writeFileSync(file, 'fixture')
    }
    return fn(dir, root)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

test('every discovered plushie and voice references an existing asset', () => {
  const plushies = discoverPlushies()
  assert.ok(plushies.length > 0)
  assert.equal(new Set(plushies.map(p => p.id)).size, plushies.length)
  const images = readdirSync(assetsDir).filter(name => /-plushie\.png$/i.test(name)).sort()
  assert.deepEqual(plushies.map(p => p.image.split('/').at(-1)).sort(), images)
  for (const p of plushies) {
    const dir = join(assetsDir, 'voices', p.id)
    let voices
    try {
      voices = readdirSync(dir, { withFileTypes: true })
        .filter(entry => entry.isFile() && !entry.name.startsWith('.') && /\.mp3$/i.test(entry.name))
        .map(entry => entry.name).sort()
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      voices = []
    }
    assert.deepEqual(p.voices.map(url => decodeURIComponent(url.split('/').at(-1))).sort(), voices)
  }
  for (const asset of [...plushies.map(p => p.image), ...plushies.flatMap(p => p.voices), ...squeaks, '/assets/petpet-hand.png']) {
    assert.ok(statSync(new URL('.' + asset, new URL('../public/', import.meta.url))).size > 0, asset)
  }
})

test('auto-discovers new images, arbitrary voice counts, and readable names', () => {
  withAssets([
    'koharu-plushie.png', 'aris-plushie.png', 'shiroko-terror-plushie.png',
    'other.png', 'petpet-hand.png',
    'voices/aris/10.mp3', 'voices/aris/2.mp3', 'voices/aris/0.mp3',
    'voices/aris/hello world.mp3', 'voices/aris/.hidden.mp3',
    'voices/aris/notes.txt', 'voices/aris/nested/1.mp3',
    'voices/koharu/1.mp3', 'voices/orphan/0.mp3',
  ], dir => {
    const entries = discoverPlushies(dir)
    assert.deepEqual(entries.map(p => p.id), ['koharu', 'aris', 'shiroko-terror'])
    assert.deepEqual(entries[1], {
      id: 'aris', name: 'Aris', image: '/assets/aris-plushie.png',
      voices: [
        '/assets/voices/aris/0.mp3', '/assets/voices/aris/2.mp3',
        '/assets/voices/aris/10.mp3', '/assets/voices/aris/hello%20world.mp3',
      ],
    })
    assert.equal(entries[0].voices.length, 1)
    assert.equal(entries[2].name, 'Shiroko Terror')
    assert.deepEqual(entries[2].voices, [])
    // A new file is picked up by the next scan without editing code.
    writeFileSync(join(dir, 'yuuka-plushie.png'), 'fixture')
    assert.equal(discoverPlushies(dir).at(-1).id, 'yuuka')
    rmSync(join(dir, 'aris-plushie.png'))
    assert.ok(!discoverPlushies(dir).some(p => p.id === 'aris'))
  })
})

test('legacy URLs and saved selections survive catalog additions and removals', () => {
  const routes = [null, 'koharu', 'shiroko', 'kuroko', 'koyuki', null, null, 'hina', 'seia', 'aoba', 'hikari', 'natsu', 'nozomi']
  withAssets([...routes.filter(Boolean).map(id => id + '-plushie.png'), 'aris-plushie.png'], dir => {
    const { plushies, getPlushie, initialPlushie } = createPlushieCatalog(discoverPlushies(dir))
    assert.deepEqual(plushies.map(p => p.id), [...routes.filter(Boolean), 'aris'])
    routes.forEach((id, i) => assert.equal(initialPlushie('/' + i, 'hina'), id ?? 'hina'))
    assert.equal(initialPlushie('/12/', 'hina'), 'nozomi')
    assert.equal(initialPlushie('/', 'aris'), 'aris')
    assert.equal(initialPlushie('/99', 'hina'), 'hina')
    assert.equal(initialPlushie('/', 'invalid'), 'koharu')
    assert.equal(getPlushie(null).id, 'koharu')
    rmSync(join(dir, 'koharu-plushie.png'))
    const updated = createPlushieCatalog(discoverPlushies(dir))
    assert.equal(updated.initialPlushie('/1', 'aris'), 'aris')
    assert.equal(updated.initialPlushie('/', 'koharu'), 'shiroko')
  })
})

test('invalid or empty collections fail with a clear message', () => {
  withAssets([], dir => assert.throws(() => discoverPlushies(dir), /No plushies found/))
  withAssets(['Bad Name-plushie.png'], dir => {
    assert.throws(() => discoverPlushies(dir), /Invalid plushie filename/)
  })
})

test('Vite virtual module exposes the same catalog as the filesystem scanner', () => {
  withAssets(['aris-plushie.png', 'voices/aris/1.mp3'], (dir, root) => {
    const plugin = plushieDiscoveryPlugin()
    plugin.configResolved({ publicDir: root })
    assert.equal(plugin.resolveId('vue'), undefined)
    const id = plugin.resolveId('virtual:plushie-catalog')
    assert.equal(id, '\0virtual:plushie-catalog')
    const source = plugin.load(id)
    assert.equal(source, 'export default ' + JSON.stringify(discoverPlushies(dir)) + ';')
  })
})

test('generic rub sounds remain removed and the shared pat sounds exist', () => {
  const files = readdirSync(assetsDir)
  assert.equal(files.some(name => /^rub-pat-.*\.mp3$/.test(name)), false)
  for (const asset of squeaks) {
    assert.ok(statSync(join(assetsDir, asset.split('/').at(-1))).size > 0)
  }
})
