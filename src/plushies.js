export const plushies = [
  ['niyaniya', 'Niyaniya', false],
  ['koharu', 'Koharu', true],
  ['shiroko', 'Shiroko', true],
  ['kuroko', 'Kuroko', true],
  ['koyuki', 'Koyuki', true],
  ['vindvdv', 'vindvdv', false],
  ['miya', 'miya', false],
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
export const rubSounds = [0, 1, 2].map(i => '/assets/rub-pat-' + i + '.mp3');
export const getPlushie = id => plushies.find(p => p.id === id) || plushies[0];

export function initialPlushie(path, saved) {
  const legacy = /^\/(0|[1-9]\d*)\/?$/.exec(path);
  if (legacy && plushies[Number(legacy[1])]) return plushies[Number(legacy[1])].id;
  return getPlushie(saved).id;
}

export function readPreference(key, fallback = null) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}

export function writePreference(key, value) {
  try { localStorage.setItem(key, String(value)); } catch {}
}
