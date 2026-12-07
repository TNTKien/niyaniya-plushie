import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPlushieCatalog } from '../src/plushie-catalog.js';

const defaultAssetsDir = fileURLToPath(new URL('../public/assets/', import.meta.url));
const imagePattern = /^([a-z0-9]+(?:-[a-z0-9]+)*)-plushie\.png$/;
const voiceOrder = new Intl.Collator('en', { numeric: true });

function readOptionalDirectory(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

function displayName(id) {
  return id.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ');
}

function discoverVoices(assetsDir, id) {
  return readOptionalDirectory(join(assetsDir, 'voices', id))
    .filter(entry => entry.isFile() && !entry.name.startsWith('.') && /\.mp3$/i.test(entry.name))
    .map(entry => entry.name)
    .sort((a, b) => voiceOrder.compare(a, b) || (a < b ? -1 : a > b ? 1 : 0))
    .map(name => '/assets/voices/' + id + '/' + encodeURIComponent(name));
}

// Scan on the build machine only. The browser receives ordinary URL strings,
// not filesystem access, raw image imports or bundled audio.
export function discoverPlushies(assetsDir = defaultAssetsDir) {
  const entries = readdirSync(assetsDir, { withFileTypes: true })
    .filter(entry => entry.isFile() && /-plushie\.png$/i.test(entry.name))
    .map(entry => {
      const match = imagePattern.exec(entry.name);
      if (!match) throw new Error('Invalid plushie filename: ' + entry.name + '. Use lowercase kebab-case IDs and -plushie.png.');
      const id = match[1];
      return {
        id,
        name: displayName(id),
        image: '/assets/' + entry.name,
        voices: discoverVoices(assetsDir, id),
      };
    });

  return createPlushieCatalog(entries).plushies;
}

const virtualId = 'virtual:plushie-catalog';
const resolvedId = '\0' + virtualId;

export function plushieDiscoveryPlugin() {
  let assetsDir = defaultAssetsDir;
  return {
    name: 'plushie-discovery',
    configResolved(config) {
      if (!config.publicDir) throw new Error('Plushie discovery requires a Vite public directory');
      assetsDir = join(config.publicDir, 'assets');
    },
    resolveId(id) {
      if (id === virtualId) return resolvedId;
    },
    load(id) {
      if (id === resolvedId) {
        return 'export default ' + JSON.stringify(discoverPlushies(assetsDir)) + ';';
      }
    },
  };
}
