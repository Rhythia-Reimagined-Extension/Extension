// =============================================
// Reimagined for Rhythia — a tiny 3D renderer for the companions
// =============================================
// Shapes made of flat faces, turned, lit and drawn on a canvas (no library). Faces that look away are skipped;
// the rest are drawn from the farthest to the nearest. Used by the low-poly cat and the Rhythia Cube
// (companions/cat/, companions/cube/), which draw many times a second: one canvas costs the page far less than
// hundreds of SVG paths made anew each time.
//
// A face: { p: points, n: normal, c: [r,g,b], layer, group, sub, on, flat, stroke }
//   layer   drawn in order (0 first); within layer 1 faces follow their group's depth, then sub
//   on      a second normal that must face the viewer too (parts that sit on one side of a shape)
//   flat    lit only a little (the eyes)

var RhythiaX = RhythiaX || {};

RhythiaX.Pet3D = (function () {
  'use strict';

  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mulS = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  // 3×3 rotation matrices, row by row.
  const rx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
  const ry = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
  const rz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
  const mul = (A, B) => { const R = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]); return R; };
  const ap = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
  function axisRot(k, a) {
    const [x, y, z] = unit(k), c = Math.cos(a), s = Math.sin(a), C = 1 - c;
    return [c + x * x * C, x * y * C - z * s, x * z * C + y * s, y * x * C + z * s, c + y * y * C, y * z * C - x * s, z * x * C - y * s, z * y * C + x * s, c + z * z * C];
  }
  // A face's normal (Newell's method), turned to point away from ref, the middle of its shape.
  function normalOf(pts, ref) {
    let n = [0, 0, 0];
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; n = add(n, [(a[1] - b[1]) * (a[2] + b[2]), (a[2] - b[2]) * (a[0] + b[0]), (a[0] - b[0]) * (a[1] + b[1])]); }
    n = unit(n);
    if (ref) { const c = pts.reduce((s, p) => add(s, p), [0, 0, 0]).map(v => v / pts.length); if (dot(n, sub(c, ref)) < 0) n = mulS(n, -1); }
    return n;
  }

  // A drawing w × h px: a box of that size with a canvas in it, larger by pad px on each side for what moves out of
  // the box (the cube's jump), at the screen's pixel ratio (the popup's previews are drawn no larger than 1.2×).
  // clear() empties it and returns its context, in the box' own pixels.
  function canvas(w, h, pad = 0) {
    const el = document.createElement('div'), cv = document.createElement('canvas'), k = Math.min(3, Math.max(1, globalThis.devicePixelRatio || 1));
    el.style.cssText = `position:relative;width:${w}px;height:${h}px`;
    el.setAttribute('aria-hidden', 'true');
    cv.width = Math.round((w + 2 * pad) * k); cv.height = Math.round((h + 2 * pad) * k);
    cv.style.cssText = `position:absolute;display:block;left:${-pad}px;top:${-pad}px;width:${w + 2 * pad}px;height:${h + 2 * pad}px`;
    el.appendChild(cv);
    const g = cv.getContext('2d');
    const clear = () => { g.setTransform(k, 0, 0, k, pad * k, pad * k); g.clearRect(-pad, -pad, w + 2 * pad, h + 2 * pad); return g; };
    return { el, clear };
  }
  // A filled ellipse (a shadow on the ground).
  function ellipse(g, x, y, rx, ry, fill) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2); g.fill(); }

  // Draws faces with g, a canvas' 2D context. M turns them; o: { s scale, cx, cy (where the origin lands), light, amb,
  // rim and rimTint (a second, coloured light), groups (the middle of each group), sw (outline width) }.
  function render(g, faces, M, o) {
    const items = [], gz = o.groups ? o.groups.map(c => ap(M, c)[2]) : [];
    for (const q of faces) {
      const n = ap(M, q.n);
      if (n[2] <= 0.002 || (q.on && ap(M, q.on)[2] <= 0.002)) continue;
      const pts = q.p.map(v => ap(M, v)), z = pts.reduce((s, p) => s + p[2], 0) / pts.length;
      const d1 = Math.max(0, dot(n, o.light)), d2 = o.rim ? Math.max(0, dot(n, o.rim)) : 0;
      const k = q.flat ? 0.88 + 0.12 * d1 : o.amb + (1 - o.amb) * d1;
      const col = q.c.map((ch, i) => Math.min(255, Math.round(ch * k + (o.rimTint ? o.rimTint[i] * d2 : 0))));
      items.push({ pts, col, z, layer: q.layer || 0, gz: q.group != null ? gz[q.group] : z, sub: q.sub || 0, stroke: q.stroke });
    }
    items.sort((a, b) => a.layer - b.layer || (a.layer === 1 ? a.gz - b.gz || a.sub - b.sub : a.z - b.z));
    g.lineJoin = 'round';
    for (const it of items) {
      g.beginPath();
      it.pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](o.cx + p[0] * o.s, o.cy - p[1] * o.s));
      g.closePath();
      const fill = `rgb(${it.col})`;
      g.fillStyle = fill;
      g.fill();
      // Without an outline each face gets a hairline of its own colour, so no seam shows between faces.
      g.strokeStyle = it.stroke || fill;
      g.lineWidth = it.stroke ? o.sw || 1 : 0.6;
      g.stroke();
    }
  }

  return { add, sub, mulS, dot, cross, unit, rx, ry, rz, mul, ap, axisRot, normalOf, canvas, ellipse, render };
})();
