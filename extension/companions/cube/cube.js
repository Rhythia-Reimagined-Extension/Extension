// =============================================
// Reimagined for Rhythia — the Rhythia Cube
// =============================================
// The cube (its faces in model.js) at rest is one still drawing; it is drawn again only while it moves.
// Held, it hangs tilted; let go, it falls, lands on an edge and tips over onto the nearest face. Click: it
// crouches, jumps, somersaults and lands. Sounds in sounds.js; what create() returns is in companions/host.js.

var RhythiaX = RhythiaX || {};
RhythiaX.Pets = RhythiaX.Pets || {};

RhythiaX.Pets.cube = Object.assign(RhythiaX.Pets.cube || {}, (function () {
  'use strict';

  let MODEL = null;

  // ctx.shift(dx, dy): after tipping over, the cube lies a little to one side; the host moves its box by that much.
  function create(ctx) {
    const T = RhythiaX.Pet3D, { rx, ry, rz, mul, ap, unit, axisRot } = T;
    const scale = 30, W = 150, H = 175;
    // Room above for the jump (3 units) and around for the somersault.
    const { el, clear } = T.canvas(W, H, 60);
    const { P, groups } = MODEL || (MODEL = RhythiaX.Pets.cube.model()), PTS = P.flatMap(q => q.p);
    const VIEW = mul(rx(0.42), ry(-0.68)), baseX = W / 2, baseY = H - 26;
    const o = { s: scale, light: unit([-0.55, 0.75, 0.5]), amb: 0.6, groups, sw: 1 };
    const LIFT = 0.95, G = 42, TILT = 0.5, HALF = Math.PI / 2;
    const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
    // The lowest point of the cube at a tilt: how far below its middle, and where along x that edge lies.
    function lowest(th) {
      const c = Math.cos(th), s = Math.sin(th);
      let m = Infinity, xs = 0, n = 0;
      for (const v of PTS) { const y = s * v[0] + c * v[1], x = c * v[0] - s * v[1]; if (y < m - 1e-4) { m = y; xs = x; n = 1; } else if (y < m + 1e-4) { xs += x; n++; } }
      return { depth: -m, x: xs / n };
    }
    const restH = lowest(0).depth;
    // World units, y up: th is the tilt around the z axis, (cx, cy) the middle of the cube above the ground.
    const st = { th: 0, cx: 0, cy: restH, mode: 'rest', extra: null, sx: 1, sy: 1, v: 0 };
    function draw() {
      const Q = st.extra ? mul(rz(st.th), st.extra) : rz(st.th);
      const c = ap(VIEW, [st.cx, st.cy, 0]), g0 = ap(VIEW, [st.cx, 0, 0]);
      const gx = baseX + g0[0] * scale, gy = baseY - g0[1] * scale, k = 1 - Math.min(1, Math.max(0, st.cy - restH) / 2.4) * 0.55;
      const g = clear();
      T.ellipse(g, gx, gy, scale * 1.25 * k, scale * 0.42 * k, 'rgba(0,0,0,.28)');
      // Landing and jumping, it squashes and stretches from the ground under it.
      if (st.sx !== 1 || st.sy !== 1) { g.translate(gx, gy); g.scale(st.sx, st.sy); g.translate(-gx, -gy); }
      T.render(g, P, mul(VIEW, Q), { ...o, cx: baseX + c[0] * scale, cy: baseY - c[1] * scale });
    }
    const smooth = x => x * x * (3 - 2 * x);
    let raf = 0, last = 0, vx = 0, swing = 0, from = null, startT = 0, pivot = null, toTh = 0, omega = 0;
    // Jump: [progress, height in units, stretch x, stretch y]
    const JUMP = [[0, 0, 1, 1], [0.12, -0.05, 1.12, 0.86], [0.3, 2.1, 0.95, 1.06], [0.48, 3.0, 1, 1], [0.74, 0, 1, 1], [0.82, -0.05, 1.14, 0.84], [0.9, 0.22, 0.97, 1.03], [1, 0, 1, 1]];
    function step(now) {
      const dt = Math.min(0.034, (now - (last || now)) / 1000); last = now;
      if (st.mode === 'pick' || st.mode === 'held') {
        vx *= 0.86; swing += (Math.max(-0.5, Math.min(0.5, -vx * 0.5)) - swing) * 0.2;
        const p = st.mode === 'pick' ? Math.min(1, (now - startT) / 200) : 1, e = smooth(p), th = st.base + TILT + swing;
        st.th = from.th + (th - from.th) * e;
        st.cy = from.cy + (lowest(st.th).depth + LIFT - from.cy) * e;
        if (p >= 1) st.mode = 'held';
      } else if (st.mode === 'fall') {
        st.v += G * dt; st.cy -= st.v * dt;
        const low = lowest(st.th);
        if (st.cy <= low.depth) {
          st.cy = low.depth;
          const k = st.th / HALF, frac = k - Math.round(k);
          if (Math.abs(frac) < 0.04) { st.th = Math.round(k) * HALF; land(now); }
          else {
            // On an edge: it turns around that edge, towards the side its middle leans to.
            ctx.sound('cubeKnock');
            pivot = { x: st.cx + low.x, rel: [-low.x, low.depth], th: st.th };
            const dir = pivot.rel[0] > 0.001 ? -1 : pivot.rel[0] < -0.001 ? 1 : (Math.random() < 0.5 ? -1 : 1);
            toTh = dir < 0 ? Math.floor(k) * HALF : Math.ceil(k) * HALF;
            omega = dir * 0.6; st.mode = 'topple';
          }
        }
      } else if (st.mode === 'topple') {
        omega += Math.sign(omega) * 24 * dt; st.th += omega * dt;
        if ((omega < 0 && st.th <= toTh) || (omega > 0 && st.th >= toTh)) st.th = toTh;
        const a = st.th - pivot.th, c = Math.cos(a), s = Math.sin(a);
        st.cx = pivot.x + c * pivot.rel[0] - s * pivot.rel[1]; st.cy = s * pivot.rel[0] + c * pivot.rel[1];
        if (st.th === toTh) land(now);
      } else if (st.mode === 'land') {
        const p = Math.min(1, (now - startT) / 260);
        st.sx = 1 + 0.1 * Math.sin(p * Math.PI) * (1 - p); st.sy = 1 - 0.12 * Math.sin(p * Math.PI) * (1 - p);
        if (p >= 1) { st.sx = st.sy = 1; settle(); }
      } else if (st.mode === 'jump') {
        const p = Math.min(1, (now - startT) / 1150);
        let f = JUMP.at(-1);
        for (let i = 1; i < JUMP.length; i++) if (p <= JUMP[i][0]) { const a = JUMP[i - 1], b = JUMP[i], e = smooth((p - a[0]) / (b[0] - a[0])); f = a.map((v, k) => v + (b[k] - v) * e); break; }
        st.cy = restH + Math.max(0, f[1]); st.sx = f[2]; st.sy = f[3];
        st.extra = axisRot([1, 0.15, 0.45], smooth(Math.min(1, Math.max(0, (p - 0.14) / 0.6))) * Math.PI * 2);
        if (p >= 0.74 && !st.landed) { st.landed = true; ctx.sound('cubeLand'); }
        if (p >= 1) { st.extra = null; st.mode = 'rest'; }
      }
      draw();
      raf = st.mode === 'rest' ? 0 : requestAnimationFrame(step);
    }
    const run = () => { if (!raf) { last = 0; raf = requestAnimationFrame(step); } };
    function land(now) { st.mode = 'land'; startT = now; ctx.sound('cubeLand'); }
    // Settled: where it tipped over to becomes the box's place, and the cube stands in the middle again.
    function settle() {
      const g0 = ap(VIEW, [st.cx, 0, 0]);
      ctx.shift?.(g0[0] * scale, -g0[1] * scale);
      st.cx = 0; st.cy = lowest(st.th).depth; st.mode = 'rest';
    }
    draw();
    return {
      el, w: W, h: H, foot: 26, side: 28, fit: 104, custom: true,
      label: () => 'Rhythia Cube',
      pick() {
        st.extra = null; st.sx = st.sy = 1; st.cx = 0; st.base = Math.round(st.th / HALF) * HALF;
        from = { th: st.th, cy: st.cy }; startT = performance.now(); swing = 0; vx = 0; st.mode = 'pick';
        ctx.sound('cubePick'); run();
      },
      swing(v) { vx = vx * 0.6 + v * 0.4; },
      drop() { st.mode = 'fall'; st.v = 0; run(); },
      click() {
        if (st.mode !== 'rest') return;
        ctx.sound('cubeJump');
        if (reduced) { ctx.sound('cubeLand'); return; }
        st.mode = 'jump'; st.landed = false; startT = performance.now(); run();
      },
      destroy() { cancelAnimationFrame(raf); raf = 0; },
    };
  }

  return { name: 'Rhythia Cube', create };
})());
