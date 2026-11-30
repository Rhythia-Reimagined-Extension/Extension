// =============================================
// Reimagined for Rhythia — Lacuna: its accordion
// =============================================
// A small, quiet accordion: two reeds a little out of tune with each other (the slow beating of a musette)
// over a soft sine, a bellows swell at the start of each chord, and the top rounded off. Dropped, chords come
// down to an oom-pah. The carols are registered in carols.js.

var RhythiaX = RhythiaX || {};
RhythiaX.Pets = RhythiaX.Pets || {};

RhythiaX.Pets.lacuna = Object.assign(RhythiaX.Pets.lacuna || {}, (function () {
  'use strict';

  const { env } = RhythiaX.PetSounds.tools;
  const midi = m => 440 * Math.pow(2, (m - 69) / 12);
  // chords: [seconds from t0, MIDI notes, length in seconds]
  function accordion(c, out, t0, chords, vol = 1) {
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2300; lp.Q.value = 0.3;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 140;
    const b = c.createGain(); b.gain.value = 0.3 * vol;
    b.connect(hp).connect(lp).connect(out);
    for (const [off, notes, len] of chords) {
      const ts = t0 + off, te = ts + len, g = c.createGain();
      env(g.gain, ts, [[0, 0], [0.06, 1], [len * 0.65, 0.8], [len, 0]]);
      g.connect(b);
      for (const m of notes) for (const [type, cents, level] of [['sawtooth', -6, 0.14], ['sawtooth', 6, 0.14], ['sine', 0, 0.3]]) {
        const o = c.createOscillator(), f = midi(m) * Math.pow(2, cents / 1200);
        o.type = type;
        o.frequency.setValueAtTime(f, ts);
        const og = c.createGain(); og.gain.value = level / Math.sqrt(notes.length);
        o.connect(og).connect(g); o.start(ts); o.stop(te + 0.02);
      }
    }
  }
  RhythiaX.PetSounds.register({
    lacunaDrop: (c, o, t) => accordion(c, o, t, [[0, [76, 79, 84], 0.1], [0.1, [71, 74, 79], 0.1], [0.2, [48], 0.14], [0.36, [60, 64, 67], 0.24]]),
  });

  return { accordion };
})());
