// =============================================
// Reimagined for Rhythia — the cat: its sounds
// =============================================
// A meow in four kinds (one picked at random each time), the short "mrrp" when it is picked up, a purr, and
// paws landing. Also voice(ctx): what the cat answers when petted, with the word shown over its head.

var RhythiaX = RhythiaX || {};
RhythiaX.Pets = RhythiaX.Pets || {};

(function () {
  'use strict';

  const { env, noise, thump } = RhythiaX.PetSounds.tools;

  // A meow: a tone rich in harmonics through three formant filters that move through the vowels m → i → a → u,
  // with breath, a little vibrato and a different pitch each time.
  const VOW = { m: [320, 1150, 2500, 0.3], i: [480, 2350, 3350, 1], e: [620, 2050, 3000, 1], a: [1050, 1700, 2900, 1], o: [760, 1150, 2650, 0.9], u: [600, 1000, 2550, 0.75] };
  const MEOWS = {
    mew: { dur: 0.36, f0: [[0, 850], [0.18, 1080], [0.6, 1000], [1, 780]], v: [[0, 'm'], [0.12, 'i'], [0.7, 'e'], [1, 'a']] },
    meow: { dur: 0.72, f0: [[0, 560], [0.14, 760], [0.42, 830], [0.72, 650], [1, 500]], v: [[0, 'm'], [0.1, 'i'], [0.32, 'a'], [0.62, 'a'], [0.85, 'o'], [1, 'u']] },
    mrrow: { dur: 0.88, f0: [[0, 400], [0.25, 500], [0.5, 690], [0.78, 560], [1, 420]], v: [[0, 'm'], [0.28, 'e'], [0.5, 'a'], [0.8, 'o'], [1, 'u']], trill: 0.28 },
    plead: { dur: 0.95, f0: [[0, 640], [0.2, 900], [0.5, 980], [0.8, 760], [1, 600]], v: [[0, 'm'], [0.12, 'i'], [0.25, 'e'], [0.55, 'a'], [0.85, 'o'], [1, 'u']] },
    mrrp: { dur: 0.3, f0: [[0, 470], [0.6, 640], [1, 780]], v: [[0, 'm'], [0.55, 'e'], [1, 'i']], trill: 0.75 },
  };
  function meow(c, out, t0, kind) {
    const sp = MEOWS[kind], r = 0.93 + Math.random() * 0.14, dur = sp.dur * (0.92 + Math.random() * 0.16), end = t0 + dur;
    const real = new Float32Array(40), imag = new Float32Array(40);
    for (let n = 1; n < 40; n++) imag[n] = 1 / Math.pow(n, 1.05);
    const osc = c.createOscillator(); osc.setPeriodicWave(c.createPeriodicWave(real, imag));
    sp.f0.forEach(([p, f], i) => (i ? osc.frequency.linearRampToValueAtTime(f * r, t0 + p * dur) : osc.frequency.setValueAtTime(f * r, t0)));
    const vib = c.createOscillator(); vib.frequency.value = 5 + Math.random() * 2;
    const vibAmt = c.createGain(); vibAmt.gain.value = 12; vib.connect(vibAmt).connect(osc.frequency);
    const src = c.createGain(); src.gain.value = 1;
    if (sp.trill) {
      // The rolled "rrr" at the start: the loudness flutters quickly.
      src.gain.value = 0.55;
      const tr = c.createOscillator(); tr.frequency.value = 26;
      const ta = c.createGain(); env(ta.gain, t0, [[0, 0.45], [sp.trill * dur, 0.45], [sp.trill * dur + 0.06, 0]]);
      tr.connect(ta).connect(src.gain); tr.start(t0); tr.stop(end);
    }
    osc.connect(src);
    const voice = c.createGain(), mix = c.createGain();
    [0, 1, 2].forEach(k => {
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = [4, 8, 10][k];
      sp.v.forEach(([p, name], i) => { const f = VOW[name][k] * (k ? r : 1); i ? bp.frequency.linearRampToValueAtTime(f, t0 + p * dur) : bp.frequency.setValueAtTime(f, t0); });
      const g = c.createGain(); g.gain.value = [2.2, 2.6, 1.6][k];
      src.connect(bp).connect(g).connect(mix);
    });
    // The "m" is quieter and muffled.
    const lp = c.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(700, t0); lp.frequency.linearRampToValueAtTime(5000, t0 + Math.min(0.09, dur * 0.15));
    mix.connect(lp).connect(voice);
    const pts = [[0, 0]];
    for (const [p, name] of sp.v) pts.push([Math.max(0.03, p * dur * 0.98), VOW[name][3] * 0.26]);
    pts.push([dur, 0]);
    env(voice.gain, t0, pts);
    const air = noise(c, dur), airBp = c.createBiquadFilter(); airBp.type = 'bandpass'; airBp.frequency.value = 3200; airBp.Q.value = 0.8;
    const airG = c.createGain(); env(airG.gain, t0, [[0, 0], [0.05, 0.05], [dur * 0.8, 0.03], [dur, 0]]);
    air.connect(airBp).connect(airG).connect(out);
    voice.connect(out);
    osc.start(t0); vib.start(t0); air.start(t0); osc.stop(end + 0.02); vib.stop(end + 0.02); air.stop(end);
  }
  // A purr: brown noise, darkened and pulsing about 25 times a second, in two breaths.
  function purr(c, out, t0) {
    const dur = 2.0, src = noise(c, dur, true);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const am = c.createGain(); am.gain.value = 0.5;
    const lfo = c.createOscillator(); lfo.frequency.setValueAtTime(24, t0); lfo.frequency.linearRampToValueAtTime(27, t0 + dur);
    const la = c.createGain(); la.gain.value = 0.5; lfo.connect(la).connect(am.gain);
    const g = c.createGain(); env(g.gain, t0, [[0, 0], [0.2, 1], [0.9, 0.55], [1.0, 0.25], [1.2, 1], [dur, 0]]);
    src.connect(lp).connect(am).connect(g).connect(out);
    src.start(t0); lfo.start(t0); src.stop(t0 + dur); lfo.stop(t0 + dur);
  }

  RhythiaX.PetSounds.register({
    meow: (c, o, t) => meow(c, o, t, ['meow', 'mew', 'plead', 'mrrow'][Math.floor(Math.random() * 4)]),
    mrrp: (c, o, t) => meow(c, o, t, 'mrrp'),
    purr,
    paw: (c, o, t) => { thump(c, o, t, 170, 80, 0.5, 0.06); thump(c, o, t + 0.06, 160, 75, 0.4, 0.06); },
  });

  // The cat's answer to being petted: a purr, now and then a meow.
  RhythiaX.Pets.cat = Object.assign(RhythiaX.Pets.cat || {}, {
    voice(ctx) {
      const meowed = Math.random() < 0.4;
      ctx.sound(meowed ? 'meow' : 'purr');
      ctx.say(meowed ? 'meow!' : 'prrr');
    },
  });
})();
