import entries from 'virtual:plushie-catalog';
import { createPlushieCatalog } from './plushie-catalog.js';

export const { plushies, getPlushie, initialPlushie } = createPlushieCatalog(entries);
export const squeaks = [0, 1].map(i => '/assets/plush-squeak-' + i + '.mp3');

export function readPreference(key, fallback = null) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}

export function writePreference(key, value) {
  try { localStorage.setItem(key, String(value)); } catch {}
}
