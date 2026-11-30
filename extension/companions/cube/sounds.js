// =============================================
// Reimagined for Rhythia — the Rhythia Cube: its sounds
// =============================================
// A present's sounds: a two-note bell when it is picked up, a knock when it lands on an edge, a box set down (a soft
// hollow thud, the paper's rustle and the little bell on its bow) when it lands on a face, and a rising "boing"
// with a bell for the jump.

var RhythiaX = RhythiaX || {};

(function () {
  'use strict';

  const { env, noise, thump, chime } = RhythiaX.PetSounds.tools;
  function setDown(c, out, t0) {
    thump(c, out, t0, 170, 80, 0.7, 0.07);
    const n = noise(c, 0.09), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 0.8;
    const ng = c.createGain(); env(ng.gain, t0, [[0, 0], [0.006, 0.16], [0.08, 0.0001, 'exp']]);
    n.connect(bp).connect(ng).connect(out); n.start(t0);
    chime(c, out, t0 + 0.05, [2093, 2637], 0.05, 0.08);
  }
  function knock(c, out, t0) {
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(620, t0); o.frequency.exponentialRampToValueAtTime(380, t0 + 0.05);
    const g = c.createGain(); env(g.gain, t0, [[0, 0], [0.003, 0.35], [0.07, 0.0001, 'exp']]);
    o.connect(g).connect(out); o.start(t0); o.stop(t0 + 0.08);
    const n = noise(c, 0.04), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 1.5;
    const ng = c.createGain(); env(ng.gain, t0, [[0, 0.25], [0.035, 0.0001, 'exp']]);
    n.connect(bp).connect(ng).connect(out); n.start(t0);
  }
  function boing(c, out, t0) {
    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(260, t0); o.frequency.exponentialRampToValueAtTime(820, t0 + 0.26);
    const vib = c.createOscillator(); vib.frequency.value = 11; const va = c.createGain(); va.gain.value = 22; vib.connect(va).connect(o.frequency);
    const g = c.createGain(); env(g.gain, t0, [[0, 0], [0.02, 0.4], [0.24, 0.3], [0.34, 0.0001, 'exp']]);
    o.connect(g).connect(out); o.start(t0); vib.start(t0); o.stop(t0 + 0.36); vib.stop(t0 + 0.36);
    chime(c, out, t0 + 0.3, [1319, 1661], 0.07, 0.22);
  }

  RhythiaX.PetSounds.register({
    cubePick: (c, o, t) => chime(c, o, t, [988, 1319]),
    cubeKnock: knock,
    cubeLand: setDown,
    cubeJump: boing,
  });
})();
