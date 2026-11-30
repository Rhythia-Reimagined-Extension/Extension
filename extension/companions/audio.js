// =============================================
// Reimagined for Rhythia — companion sounds: the player
// =============================================
// One AudioContext for every companion sound, made with Web Audio (no sound files). Nothing plays until the
// player clicks or drags a companion, so the first sound always follows a user action. Each companion
// registers its own sounds from its folder (lacuna/sounds.js, cat/sounds.js, cube/sounds.js).
//
//   RhythiaX.PetSounds.register({ name: (ctx, out, t0) => { … } })
//   RhythiaX.PetSounds.play(name), setVolume(0–1), setEnabled(on), stop()
//   RhythiaX.PetSounds.tools: env, noise, thump, chime (shared by more than one companion)

var RhythiaX = RhythiaX || {};

RhythiaX.PetSounds = (function () {
  'use strict';

  const SOUNDS = {};
  let ctx = null, bus = null, volume = 0.6, enabled = true;
  function audio() {
    if (!ctx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      // A soft limiter, so two sounds at once never clip.
      const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8;
      bus = ctx.createGain(); level();
      bus.connect(lim).connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  // A gain curve: [seconds from t, value, 'exp' for an exponential ramp].
  const env = (g, t, pts) => {
    g.setValueAtTime(pts[0][1], t + pts[0][0]);
    for (const [dt, v, kind] of pts.slice(1)) kind === 'exp' ? g.exponentialRampToValueAtTime(Math.max(v, 0.0001), t + dt) : g.linearRampToValueAtTime(v, t + dt);
  };
  // White noise, or brown (darker) noise, as a buffer source.
  function noise(c, dur, brown) {
    const n = Math.max(1, Math.floor(c.sampleRate * dur)), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
    const s = c.createBufferSource(); s.buffer = buf; return s;
  }
  // A soft thump falling in pitch: paws landing, a box set down.
  function thump(c, out, t0, f0 = 150, f1 = 70, vol = 0.9, len = 0.09) {
    const o = c.createOscillator(); o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + len);
    const g = c.createGain(); env(g.gain, t0, [[0, 0], [0.005, vol], [len + 0.04, 0.0001, 'exp']]);
    o.connect(g).connect(out); o.start(t0); o.stop(t0 + len + 0.06);
  }
  // A small bell: a sine with a soft octave above it, one note after another.
  function chime(c, out, t0, freqs, gap = 0.08, vol = 0.32) {
    freqs.forEach((f, i) => {
      const ts = t0 + i * gap, o = c.createOscillator(), o2 = c.createOscillator();
      o.type = 'sine'; o.frequency.value = f; o2.type = 'triangle'; o2.frequency.value = f * 2.005;
      const g = c.createGain(), g2 = c.createGain(); g2.gain.value = 0.18;
      env(g.gain, ts, [[0, 0], [0.008, vol], [0.75, 0.0001, 'exp']]);
      o.connect(g); o2.connect(g2).connect(g); g.connect(out);
      o.start(ts); o2.start(ts); o.stop(ts + 0.8); o2.stop(ts + 0.8);
    });
  }

  function register(list) { Object.assign(SOUNDS, list); }
  // The context sleeps 12 s after the last sound started (a carol lasts about 8 s), and at once when the companion
  // goes (stop); audio() wakes it for the next sound.
  let idle = 0;
  function rest(ms) { clearTimeout(idle); idle = setTimeout(() => { if (ctx?.state === 'running') ctx.suspend().catch(() => {}); }, ms); }
  function play(name) {
    if (!enabled || !SOUNDS[name] || volume <= 0) return;
    try { const c = audio(); if (c) { SOUNDS[name](c, bus, c.currentTime + 0.01); rest(12000); } } catch (_) {}
  }
  const stop = () => rest(0);
  // Turning sounds off or the volume down also silences a sound already playing (a carol lasts about 8 s).
  function level() { if (bus) bus.gain.value = enabled ? 0.5 * volume : 0; }
  function setVolume(v) { volume = Math.min(1, Math.max(0, Number(v) || 0)); level(); }
  function setEnabled(on) { enabled = on !== false; level(); }

  return { register, play, stop, setVolume, setEnabled, tools: { env, noise, thump, chime } };
})();
