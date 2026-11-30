// =============================================
// Reimagined for Rhythia — falling snow
// =============================================
// Snow on one canvas the size of the window, behind the page's content (seasonal/christmas/christmas.js puts it
// there). Flakes fall at four depths: far ones small, faint and slow, near ones larger and quicker, a few of those
// drawn as six-armed crystals that turn, and now and then a large soft flake drifting past close by. A slow wind
// changes over time, and every 10 to 25 s a gust blows for a few seconds and dies down.
//
// How much: Light, Normal or Heavy, counted per screen area so a small window is not crowded. It stops while
// the tab is hidden or the look does not show the page, and never runs with reduced motion. The canvas is drawn
// at most at 1.5× the screen's pixel ratio, and at most 60 times a second.
//
//   const s = RhythiaX.ChristmasSnow.create(canvas);
//   s.set({ amount: 'normal', light: false });   // light: a light page (flakes in a grey-blue that reads there)
//   s.run(true / false);  s.destroy();

var RhythiaX = RhythiaX || {};

RhythiaX.ChristmasSnow = (function () {
  'use strict';

  // Flakes on a 1920 × 1080 screen.
  const PER_SCREEN = { light: 60, normal: 130, heavy: 240 };
  const MAX_DPR = 1.5;
  // Depths, far to near: radius, fall speed (px/s), opacity, share of the flakes.
  const DEPTHS = [
    { r: [0.7, 1.3], v: [18, 34], a: [0.35, 0.55], share: 0.44 },
    { r: [1.3, 2.2], v: [32, 58], a: [0.55, 0.8], share: 0.37 },
    { r: [2.2, 3.4], v: [55, 90], a: [0.75, 0.95], share: 0.16 },
    { r: [5, 8], v: [80, 120], a: [0.16, 0.28], share: 0.03, soft: true },
  ];
  const CRYSTALS = 0.06;
  const between = ([a, b]) => a + Math.random() * (b - a);

  // One soft flake drawn once and stamped for every round flake (much cheaper than an arc with a blur each time).
  function sprite(colour, edge) {
    const c = document.createElement('canvas'), s = 32;
    c.width = c.height = s;
    const g = c.getContext('2d'), grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grad.addColorStop(0, colour);
    grad.addColorStop(0.55, colour);
    grad.addColorStop(0.8, edge);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
    return c;
  }
  function crystalSprite(colour) {
    const c = document.createElement('canvas'), s = 48;
    c.width = c.height = s;
    const g = c.getContext('2d');
    g.translate(s / 2, s / 2);
    g.strokeStyle = colour;
    g.lineCap = 'round';
    g.lineWidth = 2.2;
    for (let i = 0; i < 6; i++) {
      g.save();
      g.rotate(i * Math.PI / 3);
      g.beginPath();
      g.moveTo(0, 0); g.lineTo(0, -20);
      g.moveTo(0, -8); g.lineTo(-6, -13); g.moveTo(0, -8); g.lineTo(6, -13);
      g.moveTo(0, -14); g.lineTo(-4, -17.5); g.moveTo(0, -14); g.lineTo(4, -17.5);
      g.stroke();
      g.restore();
    }
    return c;
  }

  function create(canvas) {
    const ctx = canvas.getContext('2d', { alpha: true });
    let flakes = [], amount = 'normal', light = false, running = false, raf = 0, last = 0, w = 0, h = 0, dpr = 1, t = 0;
    let dot = null, crystal = null, soft = null, gust = 0, gustAt = 0, gustLen = 0, nextGust = 0;

    function paint() {
      // On a light page white flakes vanish: a grey-blue with a darker rim reads there and still looks like snow.
      dot = light ? sprite('rgba(150,170,195,1)', 'rgba(120,140,170,.5)') : sprite('rgba(255,255,255,1)', 'rgba(255,255,255,.35)');
      crystal = crystalSprite(light ? 'rgba(140,162,190,1)' : 'rgba(255,255,255,1)');
      // A large flake out of focus, close by: soft all the way to its edge.
      soft = light ? sprite('rgba(150,170,195,.55)', 'rgba(150,170,195,.25)') : sprite('rgba(255,255,255,.6)', 'rgba(255,255,255,.25)');
    }
    function flake(y) {
      const roll = Math.random();
      let acc = 0, d = DEPTHS[2];
      for (const depth of DEPTHS) { acc += depth.share; if (roll < acc) { d = depth; break; } }
      const near = d === DEPTHS[2];
      return { soft: Boolean(d.soft),
        x: Math.random() * w, y: y ?? Math.random() * h, r: between(d.r), v: between(d.v), a: between(d.a),
        sway: between([8, 26]), phase: Math.random() * Math.PI * 2, freq: between([0.35, 0.9]),
        depth: DEPTHS.indexOf(d) + 1, crystal: near && Math.random() < CRYSTALS / DEPTHS[2].share, spin: between([-0.8, 0.8]), turn: Math.random() * 6.3,
      };
    }
    function count() { return Math.round(PER_SCREEN[amount] * (w * h) / (1920 * 1080)) || 0; }
    function size() {
      dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
      w = window.innerWidth; h = window.innerHeight;
      const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
      // Setting a canvas' size clears and reallocates it, so only when it changed.
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw; canvas.height = ch;
        canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      }
      const want = count();
      while (flakes.length < want) flakes.push(flake());
      if (flakes.length > want) flakes.length = want;
    }
    // The wind: two slow waves, so it never repeats in an obvious way, and a gust now and then that rises and dies
    // down over a few seconds. Near flakes feel it more.
    function wind() {
      if (t >= nextGust) { gust = (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 50); gustAt = t; gustLen = 2.5 + Math.random() * 3; nextGust = t + 10 + Math.random() * 15; }
      const g = t - gustAt < gustLen ? Math.sin(Math.PI * (t - gustAt) / gustLen) * gust : 0;
      return Math.sin(t * 0.07) * 14 + Math.sin(t * 0.023 + 1.3) * 10 + g;
    }

    function frame(now) {
      raf = 0;
      if (!running) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      // Above 60 frames a second there is nothing to gain: skip the frame.
      if (last && now - last < 15) { raf = requestAnimationFrame(frame); return; }
      last = now; t += dt;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const wv = wind();
      for (const f of flakes) {
        f.y += f.v * dt;
        f.x += (wv * f.depth * 0.45) * dt + Math.cos(t * f.freq + f.phase) * f.sway * dt * 0.6;
        if (f.y - 8 > h) { Object.assign(f, flake(-8 - Math.random() * 20)); }
        if (f.x < -12) f.x += w + 24; else if (f.x > w + 12) f.x -= w + 24;
        ctx.globalAlpha = f.a;
        if (f.crystal) {
          f.turn += f.spin * dt;
          const s = f.r * 4.2;
          ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.turn); ctx.drawImage(crystal, -s / 2, -s / 2, s, s); ctx.restore();
        } else {
          const s = f.r * 2.6;
          ctx.drawImage(f.soft ? soft : dot, f.x - s / 2, f.y - s / 2, s, s);
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }

    function run(on) {
      on = Boolean(on) && amount !== 'off';
      if (on === running) return;
      running = on;
      canvas.hidden = !on;
      if (on) { size(); last = 0; nextGust = t + 6; raf = requestAnimationFrame(frame); }
      else { cancelAnimationFrame(raf); raf = 0; ctx.clearRect(0, 0, canvas.width, canvas.height); }
    }
    function set(o) {
      const lightChanged = Boolean(o.light) !== light || !dot, was = amount;
      amount = PER_SCREEN[o.amount] ? o.amount : 'off';
      light = Boolean(o.light);
      if (lightChanged) paint();
      if (running && amount !== was) size();
      if (amount === 'off') run(false);
    }
    const onResize = () => { if (running) size(); };
    window.addEventListener('resize', onResize);

    return {
      set, run,
      destroy() { run(false); window.removeEventListener('resize', onResize); flakes = []; },
    };
  }

  return { create };
})();
