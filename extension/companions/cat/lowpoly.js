// =============================================
// Reimagined for Rhythia — the low-poly cat
// =============================================
// A real 3D cat (its faces in lowpoly-model.js), drawn about 24 times a second while it can be seen, and
// once for a still preview. Sitting, it looks up and down; as a loaf it breathes and flicks its tail tip;
// swaying, it rocks from side to side.

var RhythiaX = RhythiaX || {};
RhythiaX.Pets = RhythiaX.Pets || {};

RhythiaX.Pets.cat = Object.assign(RhythiaX.Pets.cat || {}, (function () {
  'use strict';

  const PET_MS = 2400;
  const POSES = ['sit', 'loaf', 'sway'];

  function lowpoly(ctx) {
    const T = RhythiaX.Pet3D, { unit, rx, ry, rz, mul } = T, { sitting, loaf } = RhythiaX.Pets.cat.model;
    const pose = POSES.includes(ctx.options?.catPose) ? ctx.options.catPose : POSES[0];
    const W = 170, H = 180, S = 56, ground = H - 10;
    const { el, clear } = T.canvas(W, H, 10);
    const o = { s: S, cx: W / 2, cy: ground - 2, light: unit([-0.5, 0.7, 0.6]), amb: 0.38, rim: unit([0.85, 0.25, -0.35]), rimTint: [60, 48, 96] };
    const pulse = (t, period, at, len) => { const x = ((t % period) / period - at) / len; return x > 0 && x < 1 ? Math.sin(x * Math.PI) : 0; };
    const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
    let petAt = -10, hang = 0, hold = false, paused = false, raf = 0, last = 0, landAt = -10;
    function draw(now) {
      const t = now / 1000, still = ctx.still || reduced;
      const pet = Math.max(0, Math.min(1, (t - petAt) / 0.25, (petAt + PET_MS / 1000 - t) / 0.3));
      hang += ((hold ? 1 : 0) - hang) * 0.25;
      const p = hang > 0.05 ? 'sit' : pose;
      const m = still ? 0 : 1;
      // Sitting, it looks around: up, then down, with pauses between.
      const look = p === 'sit' ? -0.22 * Math.max(0, Math.sin(t * 0.55)) + 0.16 * Math.max(0, Math.sin(t * 0.55 + Math.PI)) : 0;
      const s = {
        hang, wide: hang,
        wag: m * Math.sin(t * 2.4) * 0.35 * (1 - pet * 0.6) * (1 - hang),
        nod: (p === 'loaf' ? 0.05 : look * m) * (1 - pet) * (1 - hang) + 0.3 * pet + 0.05 * Math.sin(t * 7) * pet + 0.1 * hang,
        roll: 0.13 * pet * Math.sin(t * 3.4) + (p === 'sway' ? -0.12 * m * Math.sin(t * 2.6) : 0),
        earL: -0.45 * m * pulse(t, 4.5, 0.86, 0.08) - 0.35 * pet - 0.3 * hang,
        earR: -0.45 * m * pulse(t + 2.2, 5, 0.86, 0.08) - 0.35 * pet - 0.3 * hang,
        eye: pet > 0.2 ? 0 : p === 'loaf' ? 0.45 - 0.2 * m * pulse(t, 5, 0.4, 0.3) : 1 - 0.9 * m * pulse(t, 4.2, 0.92, 0.05),
        breath: m * Math.sin(t * 1.65), flick: 0.5 * m * pulse(t, 6, 0.72, 0.18),
      };
      const roll = p === 'sway' ? 0.1 * m * Math.sin(t * 2.6) * (1 - pet) * (1 - hang) : 0;
      const yaw = p === 'loaf' ? -0.95 + 0.3 * m * Math.sin(t * 0.4) : -0.35 + 0.42 * m * Math.sin(t * 0.45);
      // Landing: a short squash at the feet.
      const l = Math.min(1, (t - landAt) / 0.42), squash = l < 1 ? Math.sin(l * Math.PI) * (1 - l) : 0;
      const view = mul(mul(rx(0.14), ry(yaw * (1 - pet * 0.5) * (1 - hang * 0.6))), rz(roll));
      const squashM = squash ? [1 + 0.12 * squash, 0, 0, 0, 1 - 0.14 * squash, 0, 0, 0, 1] : null;
      const g = clear();
      T.ellipse(g, W / 2, ground, S * 0.72, S * 0.15, 'rgba(0,0,0,.26)');
      T.render(g, p === 'loaf' ? loaf(s) : sitting(s), squashM ? mul(squashM, view) : view, o);
    }
    // About 24 frames a second while it can be seen; a still preview draws once.
    function frame(now) {
      raf = 0;
      if (paused) return;
      if (now - last >= 41) { last = now; draw(now); }
      const busy = hold || hang > 0.02 || performance.now() / 1000 - petAt < PET_MS / 1000 || performance.now() / 1000 - landAt < 0.5;
      if (!(ctx.still || reduced) || busy) raf = requestAnimationFrame(frame);
    }
    const run = () => { if (!raf && !paused) raf = requestAnimationFrame(frame); };
    draw(performance.now()); run();
    return {
      el, w: W, h: H, foot: 10, side: 45, fit: 112,
      label: () => 'Cat',
      pause(on) { paused = on; if (on) { cancelAnimationFrame(raf); raf = 0; } else run(); },
      pick() { hold = true; ctx.sound('mrrp'); run(); },
      land() { hold = false; landAt = performance.now() / 1000; ctx.sound('paw'); run(); },
      click() { const t = performance.now() / 1000; if (t - petAt < PET_MS / 1000) return; petAt = t; RhythiaX.Pets.cat.voice(ctx); run(); },
      destroy() { paused = true; cancelAnimationFrame(raf); },
    };
  }

  return { lowpoly, POSES };
})());
