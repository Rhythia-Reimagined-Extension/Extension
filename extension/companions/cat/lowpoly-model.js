// =============================================
// Reimagined for Rhythia — the low-poly cat: its model
// =============================================
// The cat as flat faces for companions/three.js: ellipsoids, tubes and three-sided ears put together into a
// sitting cat and a loaf. s (from lowpoly.js) moves it: wag, nod, roll, ears, eyes, breath, the tail's flick,
// and hang (0 to 1, held by the scruff: legs and tail hang down). It wears a Santa hat, as companions come with
// Christmas.

var RhythiaX = RhythiaX || {};
RhythiaX.Pets = RhythiaX.Pets || {};

RhythiaX.Pets.cat = Object.assign(RhythiaX.Pets.cat || {}, (function () {
  'use strict';

  const { add, sub, mulS, dot, cross, unit, rx, ry, rz, mul, ap, normalOf } = RhythiaX.Pet3D;
  const FUR = [56, 52, 66], FUR2 = [44, 41, 52], PINK = [205, 122, 146], EYE = [242, 201, 76], PUP = [16, 15, 20], NOSE = [233, 138, 166], LID = [196, 188, 214];
  const RED = [200, 42, 54], SNOW = [238, 241, 246];

  function ellipsoid(P, c, r, col, o = {}) {
    const seg = o.seg || 8, rings = o.rings || 5, xf = o.xf || (v => v), grid = [];
    for (let i = 0; i <= rings; i++) {
      const ph = Math.PI * i / rings, row = [];
      for (let j = 0; j < seg; j++) {
        const th = 2 * Math.PI * j / seg + (i % 2 ? Math.PI / seg : 0);
        let l = [Math.sin(ph) * Math.cos(th) * r[0], Math.cos(ph) * r[1], Math.sin(ph) * Math.sin(th) * r[2]];
        if (o.R) l = ap(o.R, l);
        row.push(xf(add(c, l)));
      }
      grid.push(row);
    }
    const ref = xf(c);
    for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) {
      const a = grid[i][j], b = grid[i][(j + 1) % seg], d = grid[i + 1][j], e = grid[i + 1][(j + 1) % seg];
      for (const tri of (i === 0 ? [[a, d, e]] : i === rings - 1 ? [[a, b, d]] : [[a, b, e], [a, e, d]])) P.push({ p: tri, n: normalOf(tri, ref), c: col, layer: o.layer || 0, flat: o.flat });
    }
  }
  function tube(P, pts, r0, r1, col, sides = 6) {
    // Each ring's sideways direction is the one before it, turned only as far as the tube bends: rings picked on their
    // own twist where the tube turns and leave holes there (the hat's cone, falling over).
    let side = null;
    const rings = pts.map((p, i) => {
      const dir = unit(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]));
      side = side ? unit(sub(side, mulS(dir, dot(side, dir)))) : unit(cross(dir, Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      const up = cross(side, dir), r = r0 + (r1 - r0) * i / (pts.length - 1);
      return Array.from({ length: sides }, (_, k) => { const t = 2 * Math.PI * k / sides; return add(p, add(mulS(side, Math.cos(t) * r), mulS(up, Math.sin(t) * r))); });
    });
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sides; k++) {
      const quad = [rings[i][k], rings[i][(k + 1) % sides], rings[i + 1][(k + 1) % sides], rings[i + 1][k]];
      P.push({ p: quad, n: normalOf(quad, add(pts[i], pts[i + 1]).map(v => v / 2)), c: col });
    }
    const end = rings.at(-1);
    P.push({ p: end, n: normalOf(end, pts.at(-2)), c: col });
  }
  function ear(P, base, apex, r, xf) {
    const b = [0, 1, 2].map(k => { const t = 2 * Math.PI * k / 3 + Math.PI / 2; return xf(add(base, [Math.cos(t) * r, 0, Math.sin(t) * r * 0.7])); });
    const A = xf(apex), ref = xf(add(base, [0, (apex[1] - base[1]) * 0.3, 0]));
    for (let k = 0; k < 3; k++) { const tri = [b[k], b[(k + 1) % 3], A]; P.push({ p: tri, n: normalOf(tri, ref), c: FUR }); }
    const f = [xf(add(base, [-r * 0.55, r * 0.15, r * 0.62])), xf(add(base, [r * 0.55, r * 0.15, r * 0.62])), xf(add(apex, [0, -0.07, 0.03]))];
    P.push({ p: f, n: normalOf(f, ref), c: PINK, layer: 1 });
  }
  // The head around its middle c, turned around the neck by hx.
  function head(P, c, hx, s) {
    const at = d => add(c, d);
    ellipsoid(P, c, [0.34, 0.29, 0.3], FUR, { xf: hx, seg: 9, rings: 6 });
    for (const x of [-1, 1]) ellipsoid(P, at([0.16 * x, -0.09, 0.1]), [0.15, 0.12, 0.13], FUR, { xf: hx, seg: 7, rings: 4 });
    ellipsoid(P, at([0, -0.11, 0.24]), [0.12, 0.08, 0.08], FUR, { xf: hx, seg: 7, rings: 4 });
    for (const [x, ang] of [[-1, s.earL], [1, s.earR]]) {
      const base = at([0.21 * x, 0.19, -0.04]);
      ear(P, base, at([0.31 * x, 0.47, -0.06]), 0.11, v => hx(add(base, ap(rz(ang * x), sub(v, base)))));
    }
    for (const x of [-1, 1]) {
      if (s.eye > 0.25) {
        ellipsoid(P, at([0.125 * x, 0.03, 0.26]), [0.065, 0.075 * s.eye, 0.035], EYE, { xf: hx, seg: 8, rings: 3, layer: 1, flat: true });
        ellipsoid(P, at([0.125 * x, 0.03, 0.29]), [0.02 + 0.03 * s.wide, 0.058 * s.eye, 0.012], PUP, { xf: hx, seg: 6, rings: 2, layer: 1, flat: true });
      } else ellipsoid(P, at([0.125 * x, 0.035, 0.27]), [0.07, 0.012, 0.03], LID, { xf: hx, seg: 6, rings: 2, layer: 1, flat: true });
    }
    ellipsoid(P, at([0, -0.06, 0.32]), [0.035, 0.025, 0.02], NOSE, { xf: hx, seg: 5, rings: 2, layer: 1, flat: true });
    hat(P, at, hx);
  }
  // A Santa hat on the crown of the head: a ring of soft fur, a tall cone that leans back and falls to the cat's left
  // over the brim, a bobble at its tip. The ears stand out at its sides.
  function hat(P, at, hx) {
    tube(P, [[0, 0.25, -0.02], [0.01, 0.4, -0.05], [0.04, 0.54, -0.09], [0.12, 0.64, -0.13], [0.23, 0.64, -0.15], [0.31, 0.55, -0.15], [0.34, 0.45, -0.13]].map(d => hx(at(d))), 0.19, 0.03, RED, 10);
    for (let k = 0; k < 14; k++) {
      const t = 2 * Math.PI * k / 14;
      ellipsoid(P, at([Math.cos(t) * 0.19, 0.25 + (k % 2) * 0.01, -0.02 + Math.sin(t) * 0.16]), [0.07, 0.06, 0.07], SNOW, { xf: hx, seg: 6, rings: 3 });
    }
    ellipsoid(P, at([0.35, 0.41, -0.12]), [0.075, 0.075, 0.075], SNOW, { xf: hx, seg: 7, rings: 5 });
  }
  function sitting(s) {
    const P = [], h = s.hang;
    ellipsoid(P, [0, 0.6, -0.02], [0.36 - 0.03 * h, 0.5 + 0.06 * h, 0.4], FUR, { R: rx(-0.25 + 0.2 * h), seg: 9, rings: 6 });
    ellipsoid(P, [0, 0.7, 0.2], [0.27, 0.33, 0.22], FUR, { seg: 8, rings: 5 });
    for (const x of [-1, 1]) {
      ellipsoid(P, [0.25 * x, 0.3 - 0.06 * h, -0.1], [0.19, 0.27, 0.32], FUR2, { seg: 7, rings: 5 });
      ellipsoid(P, [0.29 * x, 0.05 - 0.16 * h, 0.16 - 0.1 * h], [0.11, 0.06, 0.17], FUR2, { seg: 6, rings: 3 });
      tube(P, [[0.12 * x, 0.68, 0.24], [0.12 * x, 0.36 - 0.06 * h, 0.3], [0.12 * x, 0.08 - 0.14 * h, 0.33 - 0.04 * h]], 0.085, 0.07, FUR);
      ellipsoid(P, [0.12 * x, 0.05 - 0.14 * h, 0.37 - 0.04 * h], [0.09, 0.05, 0.11], FUR, { seg: 6, rings: 3 });
    }
    // The tail sways from its root, more towards the tip; held, the whole tail hangs down.
    const B = [0.05, 0.12, -0.38];
    const TAIL = [[0.05, 0.12, -0.38], [0.25, 0.08, -0.44], [0.45, 0.14, -0.38], [0.56, 0.34, -0.28], [0.56, 0.58, -0.22], [0.48, 0.8, -0.22], [0.4, 0.92, -0.18]];
    tube(P, TAIL.map((p, i) => add(B, ap(mul(rx(-1.3 * h), mul(ry(s.wag * i / 6), rz(s.wag * 0.25 * i / 6))), sub(p, B)))), 0.075, 0.04, FUR);
    const neck = [0, 1.02, 0.12], HR = mul(rz(s.roll), rx(s.nod));
    head(P, [0, 1.3, 0.14], v => add(neck, ap(HR, sub(v, neck))), s);
    return P;
  }
  function loaf(s) {
    const P = [], br = 1 + 0.03 * s.breath;
    ellipsoid(P, [0, 0.3 * br, -0.06], [0.4, 0.3 * br, 0.58], FUR, { seg: 10, rings: 6 });
    for (const x of [-1, 1]) ellipsoid(P, [0.27 * x, 0.24, -0.32], [0.17, 0.22, 0.28], FUR2, { seg: 7, rings: 5 });
    ellipsoid(P, [0, 0.36 * br, 0.33], [0.31, 0.27, 0.24], FUR, { seg: 8, rings: 5 });
    for (const x of [-1, 1]) ellipsoid(P, [0.12 * x, 0.05, 0.52], [0.09, 0.05, 0.1], FUR, { seg: 6, rings: 3 });
    const TL = [[0.08, 0.1, -0.62], [0.3, 0.08, -0.56], [0.43, 0.07, -0.3], [0.45, 0.07, 0], [0.4, 0.07, 0.27], [0.25, 0.07, 0.46], [0.1, 0.07, 0.56]];
    tube(P, TL.map((p, i) => (i < 5 ? p : add(TL[4], ap(ry(s.flick * (i - 4)), sub(p, TL[4]))))), 0.07, 0.045, FUR);
    const neck = [0, 0.5, 0.36], HR = mul(rz(s.roll), rx(s.nod));
    head(P, [0, 0.76, 0.44], v => add(neck, ap(HR, sub(v, neck))), s);
    return P;
  }

  return { model: { sitting, loaf } };
})());
