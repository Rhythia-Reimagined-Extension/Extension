// =============================================
// Reimagined for Rhythia — Christmas drawings
// =============================================
// The drawings of the Christmas scene, as SVG markup drawn in code (no image files): the trees, a tree dressed in
// baubles, presents, the garland's bulbs, the stars and a snowflake. What avatars wear is seasonal/christmas/decor.js.
// `url()` turns a drawing into a CSS background.
//
// Light comes from the upper left in every drawing: lighter on the left, the shade on the right.

var RhythiaX = RhythiaX || {};

RhythiaX.ChristmasArt = (function () {
  'use strict';

  // A data: URL for CSS that holds no quote of either kind, seeded random numbers and rounding to tenths
  // (shared/theme-pictures.js).
  const { url, random, r1 } = RhythiaX.ThemePictures;
  const svgOf = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;

  // A four-pointed sparkle centred on (x, y), s from the centre to a point.
  function star4(x, y, s, fill) {
    const k = s * 0.28;
    return `<path d="M${r1(x)} ${r1(y - s)} Q${r1(x + k)} ${r1(y - k)} ${r1(x + s)} ${r1(y)} Q${r1(x + k)} ${r1(y + k)} ${r1(x)} ${r1(y + s)} Q${r1(x - k)} ${r1(y + k)} ${r1(x - s)} ${r1(y)} Q${r1(x - k)} ${r1(y - k)} ${r1(x)} ${r1(y - s)} Z" fill="${fill}"/>`;
  }


  // ─── The star on top of a tree ───
  // A five-pointed gold star with a bevel: each point has a lit half and a shaded half.
  function starPoints(cx, cy, R, r) {
    return Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r : R;
      return [cx + Math.cos(a) * d, cy + Math.sin(a) * d];
    });
  }
  function starBody(cx, cy, R, id) {
    const p = starPoints(cx, cy, R, R * 0.45);
    const outline = `M${p.map(([x, y]) => `${r1(x)} ${r1(y)}`).join(' L')} Z`;
    // The bevel: from the centre, each point split into its two halves, the left ones lit.
    const halves = p.map((q, i) => {
      if (i % 2) return '';
      const prev = p[(i + 9) % 10], next = p[(i + 1) % 10];
      return `<path d="M${r1(cx)} ${r1(cy)} L${r1(prev[0])} ${r1(prev[1])} L${r1(q[0])} ${r1(q[1])} Z" fill="#ffffff" opacity=".28"/>`
        + `<path d="M${r1(cx)} ${r1(cy)} L${r1(q[0])} ${r1(q[1])} L${r1(next[0])} ${r1(next[1])} Z" fill="#7c4a03" opacity=".16"/>`;
    }).join('');
    return `<path d="${outline}" fill="url(#${id})" stroke="#a8670d" stroke-width=".8" stroke-linejoin="round"/>${halves}`;
  }
  const goldDefs = id => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".4" stop-color="#fbbf24"/><stop offset="1" stop-color="#c2780c"/></linearGradient></defs>`;

  // The colours of the bulbs on the trees, the garland and the lights around an avatar.
  const BULBS = ['#ffcf5c', '#ff6b6b', '#fff4d6', '#6fd3a0', '#ffcf5c', '#7cc4ff'];

  // ─── Trees ───
  // A fir in five overlapping tiers. Each tier's sides bow out and down like branches under their own weight, and its
  // lower edge is a row of branch tips of uneven length, drooping more towards the ends. Snow lies on the upper side of
  // each tier's outer branches, both sides, more on the lit left. Drawn in 120 × 200, the trunk's foot at the bottom.
  // palette: { hi, mid, lo, snow, snowEdge, trunk }. Returns the markup and where its lights hang (arcs across the
  // tiers), so the scene can draw bulbs that move.
  const TIERS = [[2, 48, 20], [22, 80, 32], [48, 114, 43], [78, 148, 53], [108, 182, 61]];
  // The same uneven tips for every tree, tier by tier.
  const tipOf = (tier, i) => [1.6, 3.4, 2.2, 4, 2.8, 1.8, 3.6, 2.4][(tier * 3 + i) % 8];
  function tierPath(top, bottom, w, tier, cx = 60) {
    const h = bottom - top, tips = Math.max(4, Math.round(w / 8)), step = (2 * w) / tips;
    let d = `M${cx} ${top} C${r1(cx + w * 0.12)} ${r1(top + h * 0.3)} ${r1(cx + w * 0.62)} ${r1(bottom - h * 0.32)} ${r1(cx + w)} ${r1(bottom + 1)}`;
    for (let i = 0; i < tips; i++) {
      const x0 = cx + w - i * step, x1 = x0 - step, mid = (x0 + x1) / 2, edge = Math.abs(mid - cx) / w;
      const droop = tipOf(tier, i) + edge * 3, notch = bottom - 2.5 - (1 - edge) * 2;
      d += ` Q${r1(x0 - step * 0.2)} ${r1(bottom + droop)} ${r1(mid + step * 0.05)} ${r1(notch)} Q${r1(x1 + step * 0.25)} ${r1(bottom + droop * 0.6)} ${r1(x1)} ${r1(bottom + (i === tips - 1 ? 1 : 0.4))}`;
    }
    return `${d} C${r1(cx - w * 0.62)} ${r1(bottom - h * 0.32)} ${r1(cx - w * 0.12)} ${r1(top + h * 0.3)} ${cx} ${top} Z`;
  }
  // The snow on a tier: a soft band along the upper side of the outer branches, from about halfway down the side to
  // the tip, thicker on the left; side -1 is the left.
  function tierSnow(top, bottom, w, side, cx = 60) {
    const h = bottom - top, k = side < 0 ? 1 : 0.7;
    const at = t => { const u = 1 - t; return [cx + side * (3 * u * u * t * w * 0.12 + 3 * u * t * t * w * 0.62 + t * t * t * w), top + 3 * u * u * t * h * 0.3 + 3 * u * t * t * (h - h * 0.32) + t * t * t * (h + 1)]; };
    const pts = [0.42, 0.55, 0.68, 0.8, 0.92, 1].map(at);
    const upper = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${r1(x)} ${r1(y - (i % 2 ? 1.2 : 0.4) * k)}`).join(' ');
    const lower = pts.slice().reverse().map(([x, y], i) => `L${r1(x - side * 1.2)} ${r1(y + (2.2 + (i % 2) * 1.4) * k)}`).join(' ');
    return `${upper} ${lower} Z`;
  }
  function tree(palette, id = 't') {
    const p = palette;
    const tiers = TIERS.map(([top, bottom, w], i) => { const d = tierPath(top, bottom, w, i);
      return `<path d="${d}" fill="url(#${id}g)"/><path d="${d}" fill="url(#${id}s)" opacity="${0.55 + i * 0.05}"/>`
        + [-1, 1].map(side => `<path d="${tierSnow(top, bottom, w, side)}" fill="${p.snow}" stroke="${p.snowEdge}" stroke-width=".5" stroke-linejoin="round" opacity="${side < 0 ? 1 : 0.85}"/>`).join(''); }).join('');
    const lights = TIERS.slice(1).map(([top, bottom, w], i) => {
      const y = top + (bottom - top) * 0.62, n = 3 + i;
      return Array.from({ length: n }, (_, k) => {
        const t = (k + 0.5) / n, x = 60 - w * 0.7 + t * w * 1.4, sag = 6 * (1 - Math.pow(2 * t - 1, 2));
        return [r1(x), r1(y + sag - (Math.abs(2 * t - 1) * (bottom - top) * 0.12))];
      });
    }).flat();
    const svg = `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${p.hi}"/><stop offset=".5" stop-color="${p.mid}"/><stop offset="1" stop-color="${p.lo}"/></linearGradient>
      <radialGradient id="${id}s" cx=".5" cy=".15" r=".95"><stop offset="0" stop-color="${p.lo}" stop-opacity=".75"/><stop offset=".45" stop-color="${p.lo}" stop-opacity="0"/><stop offset=".85" stop-color="${p.lo}" stop-opacity="0"/><stop offset="1" stop-color="${p.lo}" stop-opacity=".55"/></radialGradient></defs>
      <path d="M54 178 L55 198 H65 L66 178 Z" fill="${p.trunk}"/>${tiers}`;
    return { svg, lights, width: 120, height: 200 };
  }

  // Baubles hung on a tree drawn by tree(): two or three on each lower tier, in the tier's lower half, each a ball
  // with its cap, a highlight and a shade. Returns markup in the tree's own 120 × 200.
  const BAUBLES = [['#d62839', '#8f1424'], ['#f5c451', '#a8670d'], ['#3d7be0', '#1d4196'], ['#e8ecf2', '#9aa7b8'], ['#b03ab8', '#6c1f73']];
  function baubles(id = 'bb') {
    let out = '', k = 0;
    TIERS.slice(1).forEach(([top, bottom, w], i) => {
      const n = 2 + (i > 1 ? 1 : 0);
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n, x = 60 - w * 0.62 + t * w * 1.24 + (i % 2 ? 4 : -4), y = top + (bottom - top) * (0.78 + (j % 2) * 0.06), r = 4.2 + (i > 2 ? 0.8 : 0);
        const g = k++ % BAUBLES.length;
        out += `<g><rect x="${r1(x - 1.6)}" y="${r1(y - r - 2.4)}" width="3.2" height="2.6" rx=".6" fill="#c9a24a"/>`
          + `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="url(#${id}${g})"/>`
          + `<circle cx="${r1(x - r * 0.35)}" cy="${r1(y - r * 0.35)}" r="${r1(r * 0.28)}" fill="#fff" opacity=".75"/></g>`;
      }
    });
    const defs = BAUBLES.map(([c, lo], i) => `<radialGradient id="${id}${i}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff" stop-opacity=".6"/><stop offset=".25" stop-color="${c}"/><stop offset="1" stop-color="${lo}"/></radialGradient>`).join('');
    return `<defs>${defs}</defs>${out}`;
  }


  // ─── A present ───
  // A box with a ribbon and a bow, in 64 × 64, standing on y 60. wrap: which paper; snowy: snow lying on the lid.
  const WRAPS = [
    { box: '#c62839', boxLo: '#8c1726', ribbon: '#f5c451', ribbonLo: '#b7791f' },
    { box: '#1f7a55', boxLo: '#14523a', ribbon: '#f3f4f6', ribbonLo: '#b9c3cf' },
    { box: '#2f5fb3', boxLo: '#1e3f7a', ribbon: '#f5c451', ribbonLo: '#b7791f' },
    { box: '#f3efe6', boxLo: '#c9c0ae', ribbon: '#d62839', ribbonLo: '#8f1424' },
    { box: '#7a3db8', boxLo: '#4d2577', ribbon: '#f5c451', ribbonLo: '#b7791f' },
  ];
  function present(wrap = 0, snowy = false) {
    const w = WRAPS[wrap % WRAPS.length];
    const snow = snowy ? '<path d="M7 24 C7 20 11 19 14 20.5 C17 18.5 22 19.5 24 21 C27 20 30 21 30 22.5 L35 22 C38 19.5 44 19 47 21 C50 19.5 55 20.5 57 23 C57 25 55 25.5 53 25 L11 25.5 C9 25.5 7 25 7 24 Z" fill="#f4f8fc" stroke="#c7d3e0" stroke-width=".6"/>' : '';
    return `<rect x="10" y="30" width="44" height="30" rx="3" fill="${w.box}"/><rect x="34" y="30" width="20" height="30" rx="3" fill="${w.boxLo}" opacity=".55"/>
      <rect x="28.5" y="30" width="7" height="30" fill="${w.ribbon}"/><rect x="32" y="30" width="3.5" height="30" fill="${w.ribbonLo}" opacity=".5"/>
      <rect x="7" y="22" width="50" height="11" rx="2.5" fill="${w.box}"/><rect x="33" y="22" width="24" height="11" rx="2.5" fill="${w.boxLo}" opacity=".5"/>
      <rect x="28.5" y="22" width="7" height="11" fill="${w.ribbon}"/>
      <path d="M32 22 C24 10 14 12 17 18 C19 22 26 22 32 22 Z" fill="${w.ribbon}"/><path d="M32 22 C40 10 50 12 47 18 C45 22 38 22 32 22 Z" fill="${w.ribbonLo}"/>
      <path d="M32 22 C26 14 20 14 21 17.5" fill="none" stroke="#ffffff" stroke-opacity=".45" stroke-width="1.2" stroke-linecap="round"/>
      <circle cx="32" cy="21.5" r="3.2" fill="${w.ribbon}" stroke="${w.ribbonLo}" stroke-width=".8"/>${snow}`;
  }

  // ─── A snowflake ───
  // Six arms with two pairs of branches each, centred on (0, 0) with arms of length 10.
  function flake(stroke = '#ffffff', width = 1.6) {
    const arm = 'M0 0 L0 -10 M0 -4.2 L-3 -6.6 M0 -4.2 L3 -6.6 M0 -7.2 L-2 -8.8 M0 -7.2 L2 -8.8';
    return `<g fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round">${[0, 60, 120, 180, 240, 300].map(a => `<path d="${arm}" transform="rotate(${a})"/>`).join('')}</g>`;
  }

  // ─── A card's picture ───
  // 960 × 200: a starry night over snow, a dressed tree with its star on the right and presents at its foot, for a
  // card whose text sits on the left (Exodus' Home).
  function card() {
    const pal = { hi: '#2f6e50', mid: '#1d4d38', lo: '#0f2d21', snow: '#eef4fa', snowEdge: '#c3d1e0', trunk: '#3c2b21' };
    let stars = '';
    const rnd = random(11);
    for (let i = 0; i < 40; i++) stars += `<circle cx="${r1(380 + rnd() * 580)}" cy="${r1(rnd() * 120)}" r="${r1(0.6 + rnd() * 1.2)}" fill="#fff" opacity="${r1(0.3 + rnd() * 0.6)}"/>`;
    const T = tree(pal, 'ct'), gifts = [[630, 154, 42, 0], [800, 158, 38, 2], [668, 166, 28, 3], [834, 168, 26, 1], [600, 168, 24, 4]]
      .map(([x, y, w, k]) => `<svg x="${x}" y="${y}" width="${w}" height="${r1(w * 44 / 56)}" viewBox="4 18 56 44">${present(k)}</svg>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 200" width="960" height="200" preserveAspectRatio="xMaxYMax slice">
      <defs><linearGradient id="cs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1730"/><stop offset="1" stop-color="#132a3a"/></linearGradient></defs>
      <rect width="960" height="200" fill="url(#cs)"/>${stars}
      <path d="M0 200 V176 C160 160 300 170 460 166 C620 162 760 150 960 160 V200 Z" fill="#dfe8f2"/>
      <svg x="672" y="16" width="128" height="176" viewBox="0 -6 120 206">${T.svg}${baubles('cb')}<g transform="translate(60 6)">${goldDefs('cg')}${starBody(0, 0, 9, 'cg')}</g></svg>
      ${gifts}</svg>`;
  }

  return { url, random, svgOf, star4, starBody, goldDefs, tree, baubles, present, flake, card, BULBS };
})();
