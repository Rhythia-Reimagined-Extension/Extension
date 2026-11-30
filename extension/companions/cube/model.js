// =============================================
// Reimagined for Rhythia — the Rhythia Cube: its model
// =============================================
// A Portal-style cube wrapped as a Christmas present, as faces for companions/three.js: in a cube from -1 to 1,
// chamfered edges, dark corners standing out from the faces (by T), red paper with a gold ribbon round every face, and
// a gold bow on top.

var RhythiaX = RhythiaX || {};
RhythiaX.Pets = RhythiaX.Pets || {};

RhythiaX.Pets.cube = Object.assign(RhythiaX.Pets.cube || {}, (function () {
  'use strict';

  function model() {
    const { add, mulS, cross, dot, unit } = RhythiaX.Pet3D;
    const P = [], groups = [];
    const A = 0.84, C = 0.34, T = 0.07;
    const PAPER = [204, 46, 58], MID = [176, 34, 46], CAPC = [96, 18, 28], GOLD = [242, 192, 82], GOLD2 = [214, 158, 52], OUT = '#2a0c12';
    const FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    FACES.forEach((n, fi) => {
      const u = Math.abs(n[1]) > 0.5 ? [1, 0, 0] : [0, 1, 0], v = cross(n, u);
      const at = (s, q, h) => add(add(mulS(n, 1 + h), mulS(u, s)), mulS(v, q));
      const quad = (s0, q0, s1, q1, h) => [at(s0, q0, h), at(s1, q0, h), at(s1, q1, h), at(s0, q1, h)];
      groups[fi] = n;
      P.push({ p: quad(-A, -A, A, A, 0), n, c: PAPER, stroke: OUT });
      // The ribbon round the face, both ways, always on its face.
      const deco = (p, c, sub) => P.push({ p, n, c, layer: 1, group: fi, sub });
      deco(quad(-A, -0.13, A, 0.13, 0.003), GOLD, 0);
      deco(quad(-0.13, -A, 0.13, A, 0.004), GOLD, 1);
      deco(quad(-0.13, -0.13, 0.13, 0.13, 0.005), GOLD2, 2);
      // Corners standing out from the face; their side walls show only while the face does (on), or they
      // would show through the cube.
      for (const [ss, qq] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const s0 = ss > 0 ? A - C : -A, s1 = ss > 0 ? A : -A + C, q0 = qq > 0 ? A - C : -A, q1 = qq > 0 ? A : -A + C;
        P.push({ p: quad(s0, q0, s1, q1, T), n, c: CAPC, layer: 2, stroke: OUT });
        P.push({ p: [at(s0, q0, 0), at(s0, q1, 0), at(s0, q1, T), at(s0, q0, T)], n: mulS(u, -1), on: n, c: CAPC, layer: 2, stroke: OUT });
        P.push({ p: [at(s1, q0, 0), at(s1, q1, 0), at(s1, q1, T), at(s1, q0, T)], n: u, on: n, c: CAPC, layer: 2, stroke: OUT });
        P.push({ p: [at(s0, q0, 0), at(s1, q0, 0), at(s1, q0, T), at(s0, q0, T)], n: mulS(v, -1), on: n, c: CAPC, layer: 2, stroke: OUT });
        P.push({ p: [at(s0, q1, 0), at(s1, q1, 0), at(s1, q1, T), at(s0, q1, T)], n: v, on: n, c: CAPC, layer: 2, stroke: OUT });
      }
    });
    // Chamfered edges (dark near the corners) and a small triangle at each corner.
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
      const a = FACES[i], b = FACES[j];
      if (dot(a, b) !== 0) continue;
      const e = cross(a, b), n = unit(add(a, b));
      for (const [t0, t1, c] of [[-A, -A + C, CAPC], [-A + C, A - C, MID], [A - C, A, CAPC]])
        P.push({ p: [add(add(a, mulS(b, A)), mulS(e, t0)), add(add(a, mulS(b, A)), mulS(e, t1)), add(add(mulS(a, A), b), mulS(e, t1)), add(add(mulS(a, A), b), mulS(e, t0))], n, c, stroke: OUT });
    }
    for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1])
      P.push({ p: [[x, y * A, z * A], [x * A, y, z * A], [x * A, y * A, z]], n: unit([x, y, z]), c: CAPC, stroke: OUT });
    // The bow on top: two loops, each a pair of sloping faces seen from either side, and the knot.
    for (const x of [1, -1]) {
      const loop = [[0, 1.05, 0], [0.52 * x, 1.42, -0.16], [0.6 * x, 1.18, 0.02], [0.5 * x, 1.4, 0.2]];
      for (const tri of [[loop[0], loop[1], loop[2]], [loop[0], loop[2], loop[3]]]) {
        const nn = unit(cross([tri[1][0] - tri[0][0], tri[1][1] - tri[0][1], tri[1][2] - tri[0][2]], [tri[2][0] - tri[0][0], tri[2][1] - tri[0][1], tri[2][2] - tri[0][2]]));
        P.push({ p: tri, n: nn, c: GOLD, stroke: OUT, layer: 3 });
        P.push({ p: [tri[0], tri[2], tri[1]], n: mulS(nn, -1), c: GOLD2, stroke: OUT, layer: 3 });
      }
    }
    P.push({ p: [[-0.12, 1.12, -0.1], [0.12, 1.12, -0.1], [0.12, 1.12, 0.1], [-0.12, 1.12, 0.1]], n: [0, 1, 0], c: GOLD2, stroke: OUT, layer: 3 });
    return { P, groups };
  }

  return { model };
})());
