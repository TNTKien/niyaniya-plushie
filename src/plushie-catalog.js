// Historical routes are independent of the discovered picker order.
const legacyPlushies = [
  null, 'koharu', 'shiroko', 'kuroko', 'koyuki', null, null,
  'hina', 'seia', 'aoba', 'hikari', 'natsu', 'nozomi',
];
const legacyRanks = new Map(legacyPlushies.flatMap((id, i) => id ? [[id, i]] : []));
const rank = id => legacyRanks.get(id) ?? legacyPlushies.length;

export function createPlushieCatalog(entries) {
  if (!entries.length) throw new Error('No plushies found in public/assets');
  // Preserve the original order; new characters are appended alphabetically.
  const plushies = [...entries].sort((a, b) =>
    rank(a.id) - rank(b.id) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  );
  const getPlushie = id => plushies.find(p => p.id === id) || plushies[0];

  function initialPlushie(path, saved) {
    const legacy = /^\/(0|[1-9]\d*)\/?$/.exec(path);
    if (legacy) {
      const id = legacyPlushies[Number(legacy[1])];
      if (id && plushies.some(p => p.id === id)) return id;
    }
    return getPlushie(saved).id;
  }

  return { plushies, getPlushie, initialPlushie };
}
