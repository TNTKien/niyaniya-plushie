import { getPlushie, squeaks, rubSounds } from './plushies.js';

// Shared audio service: one context/cache across character changes. Playback is
// started only by a user interaction; selection and muting stop all old sounds.
export function createAudio(initialMuted = false) {
  let muted = initialMuted;
  let ctx = null;
  let voicePlaying = false;
  let cooldownUntil = 0;
  const buffers = new Map();
  const pending = new Set();
  const active = new Set();
  const last = new Map();

  function prepare(id) {
    if (muted) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    try {
      ctx ||= new AudioContext();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch { return; }
    for (const url of [...squeaks, ...rubSounds, ...getPlushie(id).voices]) {
      if (buffers.has(url) || pending.has(url)) continue;
      const context = ctx;
      pending.add(url);
      fetch(url)
        .then(res => { if (!res.ok) throw Error('Audio unavailable'); return res.arrayBuffer(); })
        .then(bytes => context.decodeAudioData(bytes))
        .then(buffer => { if (ctx === context) buffers.set(url, buffer); })
        .catch(() => {})
        .finally(() => pending.delete(url));
    }
  }

  function pick(bank, urls) {
    if (!urls.length) return null;
    let i = Math.floor(Math.random() * urls.length);
    if (urls.length > 1 && i === last.get(bank)) i = (i + 1) % urls.length;
    last.set(bank, i);
    return urls[i];
  }

  function play(url, volume, rate, onEnd = () => {}) {
    if (!url || muted) return false;
    const buffer = buffers.get(url);
    if (ctx?.state === 'running' && buffer) {
      let source, gain, stop;
      try {
        source = ctx.createBufferSource();
        gain = ctx.createGain();
        source.buffer = buffer;
        source.playbackRate.value = rate;
        gain.gain.value = volume;
        source.connect(gain);
        gain.connect(ctx.destination);
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          active.delete(stop);
          source.onended = null;
          source.disconnect();
          gain.disconnect();
          onEnd();
        };
        stop = () => { try { source.stop(); } catch {} finish(); };
        source.onended = finish;
        active.add(stop);
        source.start();
        return true;
      } catch {
        if (stop) active.delete(stop);
        try { source?.disconnect(); gain?.disconnect(); } catch {}
      }
    }
    let element, stop;
    try {
      element = new Audio(url);
      element.volume = volume;
      element.playbackRate = rate;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        active.delete(stop);
        element.removeEventListener('ended', finish);
        element.removeEventListener('error', finish);
        onEnd();
      };
      stop = () => { element.pause(); finish(); };
      element.addEventListener('ended', finish);
      element.addEventListener('error', finish);
      active.add(stop);
      element.play().catch(finish);
      return true;
    } catch {
      if (stop) active.delete(stop);
      return false;
    }
  }

  function maybeVoice(id, chance) {
    const urls = getPlushie(id).voices;
    if (!urls.length || voicePlaying || performance.now() < cooldownUntil || Math.random() >= chance) return false;
    voicePlaying = true;
    const finish = () => {
      voicePlaying = false;
      cooldownUntil = performance.now() + 700;
    };
    if (play(pick('voice:' + id, urls), 0.92, 1, finish)) return true;
    finish();
    return false;
  }

  function trigger(id, rubbing) {
    if (muted) return;
    prepare(id);
    const spoke = maybeVoice(id, rubbing ? 0.16 : 0.28);
    const urls = rubbing ? rubSounds : squeaks;
    const volume = rubbing ? (spoke ? 0.45 : 0.85) : (spoke ? 0.35 : 0.6);
    play(pick(rubbing ? 'rub' : 'pat', urls), volume, (rubbing ? 0.96 : 0.97) + Math.random() * 0.08);
  }

  function stopAll() {
    for (const stop of [...active]) stop();
    voicePlaying = false;
    cooldownUntil = 0;
  }

  return {
    prepare,
    pat: id => trigger(id, false),
    rub: id => trigger(id, true),
    stopAll,
    setMuted(value) {
      muted = value;
      if (muted) stopAll();
    },
    dispose() {
      stopAll();
      ctx?.close().catch(() => {});
      ctx = null;
      buffers.clear();
    },
  };
}
