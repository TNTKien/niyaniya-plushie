export const plushies = [
  ['koharu', 'Koharu', true],
  ['shiroko', 'Shiroko', true],
  ['kuroko', 'Kuroko', true],
  ['koyuki', 'Koyuki', true],
  ['hina', 'Hina', true],
  ['seia', 'Seia', true],
  ['aoba', 'Aoba', true],
  ['hikari', 'Hikari', true],
  ['natsu', 'Natsu', true],
  ['nozomi', 'Nozomi', true],
].map(([id, name, hasVoice]) => ({
  id, name, image: '/assets/' + id + '-plushie.png',
  voices: hasVoice ? Array.from({ length: 4 }, (_, i) => '/assets/voices/' + id + '/' + i + '.mp3') : [],
}));

export const squeaks = [0, 1].map(i => '/assets/plush-squeak-' + i + '.mp3');
export const getPlushie = id => plushies.find(p => p.id === id) || plushies[0];

// Keep the historical numbered URLs stable even when the picker changes.
const legacyPlushies = [
  null, 'koharu', 'shiroko', 'kuroko', 'koyuki', null, null,
  'hina', 'seia', 'aoba', 'hikari', 'natsu', 'nozomi',
];

export function initialPlushie(path, saved) {
  const legacy = /^\/(0|[1-9]\d*)\/?$/.exec(path);
  if (legacy) {
    const id = legacyPlushies[Number(legacy[1])];
    if (id && plushies.some(p => p.id === id)) return id;
  }
  return getPlushie(saved).id;
}

export function readPreference(key, fallback = null) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}

export function writePreference(key, value) {
  try { localStorage.setItem(key, String(value)); } catch {}
}
