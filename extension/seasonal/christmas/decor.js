// =============================================
// Reimagined for Rhythia — decorations on avatars
// =============================================
// What an avatar wears at Christmas, as SVG drawn in code: a Santa hat, an elf's hat, antlers, a wreath, lights,
// a cap of snow, a star on top, or a candy cane. Every drawing uses the same frame: the avatar is the square from
// (0, 0) to (100, 100), and the drawing is 180 × 180 around it (viewBox -40 -60 180 180), so a look puts any of
// them over any avatar with one rule: left -40%, top -60%, width and height 180% of the avatar.
// rich: the supporter's version, with gold. shape: 'round' or 'square' (a rounded square); only what follows the
// avatar's edge (the wreath, the lights) differs. still: without the idle motion (reduced motion).
// The motion is SMIL inside the drawing, so a look needs no element of its own for it. Light comes from the upper left.
// Which one a player wears comes from the settings (seasonal/season.js decor, mix) and the player's number, so the
// same player wears the same one on every page and in both looks (table(), pick()).

var RhythiaX = RhythiaX || {};

RhythiaX.ChristmasDecor = (function () {
  'use strict';

  const ORDER = RhythiaX.Season.DECOR;
  const NAMES = { hat: 'Santa hat', elf: 'Elf hat', antlers: 'Antlers', wreath: 'Wreath', lights: 'Lights', snow: 'Snow', star: 'Star', cane: 'Candy cane' };
  const { r1 } = RhythiaX.ThemePictures;
  const frame = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 -60 180 180" width="180" height="180">${body}</svg>`;
  const GOLD = '<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="#f5c451"/><stop offset="1" stop-color="#a8670d"/></linearGradient>';
  // A slow swing about (x, y), between -deg and +deg; empty when still.
  // additive="sum": the swing adds to the group's own transform (a bow's place) instead of replacing it.
  const swing = (still, x, y, deg, dur, begin = 0) => (still ? '' : `<animateTransform attributeName="transform" type="rotate" additive="sum" values="${-deg} ${x} ${y};${deg} ${x} ${y};${-deg} ${x} ${y}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.5;1" keySplines=".45 0 .55 1;.45 0 .55 1"/>`);

  // ─── Fur: the brim of a hat, a soft band with uneven edges ───
  function fur(x0, x1, y0, y1, id) {
    const n = Math.max(5, Math.round((x1 - x0) / 9)), step = (x1 - x0) / n, ry = (y1 - y0) / 2;
    let top = `M${x0 + 4} ${y0 + 3}`, bottom = '';
    for (let i = 0; i < n; i++) {
      const a = x0 + i * step, b = a + step, lift = i % 2 ? 2.4 : 3.6;
      top += ` Q${r1(a + step / 2)} ${r1(y0 - lift)} ${r1(b)} ${r1(y0 + (i === n - 1 ? 3 : 1))}`;
    }
    top += ` Q${r1(x1 + 5)} ${r1(y0 + ry)} ${r1(x1 - 1)} ${r1(y1 - 2)}`;
    for (let i = n - 1; i >= 0; i--) {
      const b = x0 + i * step, drop = i % 2 ? 2.8 : 4;
      bottom += ` Q${r1(b + step / 2)} ${r1(y1 + drop)} ${r1(b)} ${r1(y1 - (i === 0 ? 2 : 0.5))}`;
    }
    const strands = Array.from({ length: n }, (_, i) => `<path d="M${r1(x0 + (i + 0.3) * step)} ${r1(y0 + ry * 0.7)} q2 3 0 6" stroke="#c9d3df" stroke-width="1.1" fill="none" stroke-linecap="round" opacity=".8"/>`).join('');
    return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#f0f3f7"/><stop offset="1" stop-color="#c7d1dd"/></linearGradient></defs>`
      + `<path d="${top}${bottom} Q${r1(x0 - 5)} ${r1(y0 + ry)} ${x0 + 4} ${y0 + 3} Z" fill="url(#${id})"/>${strands}`;
  }
  const bobble = (x, y, r, id, rich) => `<defs><radialGradient id="${id}" cx=".36" cy=".32" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#eef2f7"/><stop offset="1" stop-color="#bfcad8"/></radialGradient></defs>`
    + `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>${rich ? `<circle cx="${x}" cy="${y}" r="${r + 0.8}" fill="none" stroke="url(#gold)" stroke-width="1.4"/>` : ''}`
    + `<path d="M${r1(x - r * 0.55)} ${r1(y - r * 0.2)} q${r1(r * 0.25)} ${r1(-r * 0.5)} ${r1(r * 0.7)} ${r1(-r * 0.55)}" stroke="#ffffff" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
  // A small bell, centred on (x, y) at its top.
  const bell = (x, y, s, fill = 'url(#gold)') => `<g><path d="M${r1(x - s)} ${r1(y + s * 1.5)} C${r1(x - s)} ${r1(y + s * 0.2)} ${r1(x - s * 0.6)} ${y} ${x} ${y} C${r1(x + s * 0.6)} ${y} ${r1(x + s)} ${r1(y + s * 0.2)} ${r1(x + s)} ${r1(y + s * 1.5)} Z" fill="${fill}" stroke="#8a5a0a" stroke-width=".6"/>`
    + `<circle cx="${x}" cy="${r1(y + s * 1.7)}" r="${r1(s * 0.35)}" fill="#8a5a0a"/><path d="M${r1(x - s * 0.55)} ${r1(y + s * 0.5)} q${r1(s * 0.2)} ${r1(-s * 0.35)} ${r1(s * 0.5)} ${r1(-s * 0.4)}" stroke="#fff8dc" stroke-width=".8" fill="none" opacity=".9"/></g>`;

  // ─── The hats ───
  // Santa: the velvet cone rises from the brim and its tip falls to the right; the tip and the bobble sway.
  function hat({ rich, still }) {
    const v = rich ? ['#c81d3a', '#9e1230', '#560a1b'] : ['#f04a4a', '#d02727', '#8c1620'];
    const band = rich ? `<path d="M10 0 C30 -5 68 -6 90 -1" fill="none" stroke="url(#gold)" stroke-width="3.2" stroke-linecap="round"/>`
      + [[34, -22, 3.4], [52, -34, 2.8], [64, -14, 2.4]].map(([x, y, s]) => RhythiaX.ChristmasArt.star4(x, y, s, 'url(#gold)')).join('') : '';
    return frame(`<defs>${GOLD}<linearGradient id="v" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="${v[0]}"/><stop offset=".5" stop-color="${v[1]}"/><stop offset="1" stop-color="${v[2]}"/></linearGradient></defs>
      <ellipse cx="50" cy="15" rx="44" ry="5" fill="#000" opacity=".22"/>
      <g transform="rotate(-7 50 6)">
        <path d="M8 4 C9 -18 24 -40 48 -50 C58 -54 68 -53 74 -49 C72 -36 78 -18 92 4 Z" fill="url(#v)"/>
        <path d="M74 -49 C72 -36 78 -18 92 4 L82 4 C70 -16 66 -32 68 -46 Z" fill="${v[2]}" opacity=".45"/>
        <path d="M20 -6 C22 -24 32 -38 46 -45" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="3" stroke-linecap="round"/>
        ${band}
        <g>${swing(still, 70, -48, 6, 3.6)}
          <path d="M66 -50 C80 -60 98 -52 104 -32 C105 -27 101 -24 97 -28 C93 -40 84 -46 72 -44 Z" fill="url(#v)"/>
          <path d="M98 -30 C94 -40 86 -45 76 -45 C88 -46 99 -42 104 -32 Z" fill="${v[2]}" opacity=".5"/>
          ${bobble(101, -27, 9, 'b', rich)}
        </g>
        ${fur(2, 98, -3, 16, 'f')}
      </g>`);
  }
  // The elf: a tall green cone that leans left and curls at the tip, where a bell hangs and swings, over a soft red cuff
  // with a stitched line (gold with red stitches for supporters).
  function elf({ rich, still }) {
    const g = ['#4cc36d', '#2a8a47', '#145a2c'], cuff = rich ? ['#fff1b8', '#f5c451', '#b7791f'] : ['#ef4b5b', '#d62839', '#8f1424'];
    // The cuff's lower edge, soft scallops from right to left.
    let edge = '';
    for (let i = 0; i < 8; i++) { const x0 = 96 - i * 11.5, x1 = x0 - 11.5; edge += ` Q${r1((x0 + x1) / 2)} ${i % 2 ? 22 : 20} ${r1(x1)} 16`; }
    return frame(`<defs>${GOLD}<linearGradient id="g" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="${g[0]}"/><stop offset=".5" stop-color="${g[1]}"/><stop offset="1" stop-color="${g[2]}"/></linearGradient>
      <linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cuff[0]}"/><stop offset=".45" stop-color="${cuff[1]}"/><stop offset="1" stop-color="${cuff[2]}"/></linearGradient></defs>
      <ellipse cx="50" cy="16" rx="44" ry="5" fill="#000" opacity=".22"/>
      <g transform="rotate(-5 50 6)">
        <path d="M12 4 C16 -18 22 -38 30 -50 C34 -57 40 -60 46 -58 C42 -54 40 -48 42 -42 C54 -26 74 -10 88 4 Z" fill="url(#g)"/>
        <path d="M42 -42 C54 -26 74 -10 88 4 L76 4 C62 -12 48 -26 40 -38 Z" fill="${g[2]}" opacity=".45"/>
        <path d="M20 -6 C24 -24 30 -38 36 -48" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2.6" stroke-linecap="round"/>
        <g>${swing(still, 46, -58, 12, 2.6)}<path d="M46 -58 C50 -60 54 -58 55 -54" fill="none" stroke="${g[2]}" stroke-width="3" stroke-linecap="round"/>${bell(56, -54, rich ? 6.5 : 5.5)}</g>
        <path d="M2 2 C2 -2 6 -4 10 -3 H90 C94 -4 98 -2 98 2 L98 14 L96 16${edge} L2 14 Z" fill="url(#c)"/>
        <path d="M6 7 H94" fill="none" stroke="${rich ? '#d62839' : '#ffffff'}" stroke-width="1.6" stroke-dasharray="4 4" opacity=".85"/>
      </g>`);
  }

  // ─── Antlers ───
  // Two branched antlers from the top corners, with a holly sprig on the left one; they nod a little, each on its own.
  function antlers({ rich, still }) {
    const one = (flip) => {
      const t = flip ? ' transform="translate(100 0) scale(-1 1)"' : '';
      const main = 'M24 6 C22 -8 14 -18 8 -32 C5 -40 6 -46 8 -50';
      const tines = 'M16 -18 C10 -20 4 -24 0 -30 M10 -36 C16 -40 20 -46 21 -52 M12 -6 C6 -8 2 -10 -2 -14';
      return `<g${t}><g>${swing(still, 24, 6, 3, flip ? 4.2 : 3.6, flip ? 0.7 : 0)}
        <path d="${main} ${tines}" fill="none" stroke="#5a3a20" stroke-width="8.4" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${main} ${tines}" fill="none" stroke="url(#ant)" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M22 -2 C20 -10 15 -18 11 -27" fill="none" stroke="#e9c79f" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
        ${rich ? bell(0, -30, 4.5) : ''}</g></g>`;
    };
    const holly = '<g transform="translate(22 4)"><path d="M0 0 C-6 -4 -12 -2 -16 -6 C-12 -8 -10 -12 -12 -16 C-6 -12 -2 -8 0 0 Z" fill="#2f8a4b"/><path d="M0 0 C6 -4 12 -2 16 -6 C12 -8 10 -12 12 -16 C6 -12 2 -8 0 0 Z" fill="#23703c"/>'
      + '<circle cx="-2" cy="-2" r="3.2" fill="#d62839"/><circle cx="3" cy="-1" r="3" fill="#c21f31"/><circle cx="0.5" cy="-5.5" r="2.8" fill="#e23446"/><circle cx="-3" cy="-3" r="1" fill="#fff" opacity=".7"/></g>';
    return frame(`<defs>${GOLD}<linearGradient id="ant" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c8956a"/><stop offset=".6" stop-color="#9a6a42"/><stop offset="1" stop-color="#7a5232"/></linearGradient></defs>
      ${one(false)}${one(true)}${holly}`);
  }

  // ─── Along the edge: the wreath and the lights ───
  // Points spread evenly along the avatar's edge pushed out by out, for a rounded square of corner radius rr.
  function edge(rr, out, n, from = 0) {
    const R = rr + out, side = 100 - 2 * rr, arc = Math.PI * R / 2, len = 4 * side + 4 * arc;
    const segs = [
      [side, t => [rr + t, -out]], [arc, t => { const a = -Math.PI / 2 + t / R; return [100 - rr + Math.cos(a) * R, rr + Math.sin(a) * R]; }],
      [side, t => [100 + out, rr + t]], [arc, t => { const a = t / R; return [100 - rr + Math.cos(a) * R, 100 - rr + Math.sin(a) * R]; }],
      [side, t => [100 - rr - t, 100 + out]], [arc, t => { const a = Math.PI / 2 + t / R; return [rr + Math.cos(a) * R, 100 - rr + Math.sin(a) * R]; }],
      [side, t => [-out, 100 - rr - t]], [arc, t => { const a = Math.PI + t / R; return [rr + Math.cos(a) * R, rr + Math.sin(a) * R]; }],
    ];
    const at = d => {
      d = ((d % len) + len) % len;
      for (let i = 0; i < segs.length; i++) { const [l, f] = segs[i]; if (d <= l || i === segs.length - 1) return f(Math.min(d, l)); d -= l; }
      return [0, 0];
    };
    return Array.from({ length: n }, (_, i) => at(from * len + (i + 0.5) * len / n));
  }
  const cornerOf = shape => (shape === 'round' ? 50 : 23);
  function wreath({ rich, still, shape }) {
    const rr = cornerOf(shape), pts = edge(rr, 3, 46, 0.6), greens = ['#2f8a4b', '#23703c', '#3c9e5a', '#1c5e32'];
    const needles = pts.map(([x, y], i) => {
      const a = Math.atan2(y - 50, x - 50) * 180 / Math.PI + 90 + (i % 2 ? 28 : -28);
      return `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="7" ry="3.2" fill="${greens[i % 4]}" transform="rotate(${r1(a)} ${r1(x)} ${r1(y)})"/>`;
    }).join('');
    const berries = edge(rr, 4, 9, 0.66).map(([x, y], i) => `<g><circle cx="${r1(x)}" cy="${r1(y)}" r="3.4" fill="${rich && i % 3 === 1 ? 'url(#gold)' : '#d62839'}"/><circle cx="${r1(x - 1)}" cy="${r1(y - 1)}" r="1" fill="#fff" opacity=".75"/></g>`).join('');
    const bowC = rich ? 'url(#gold)' : '#d62839', bowS = rich ? '#a8670d' : '#8f1424';
    const bow = `<g transform="translate(50 103)">${swing(still, 0, 0, 3, 4)}<path d="M0 0 C-10 -10 -22 -6 -20 2 C-18 8 -8 6 0 0 Z M0 0 C10 -10 22 -6 20 2 C18 8 8 6 0 0 Z" fill="${bowC}" stroke="${bowS}" stroke-width=".8"/>`
      + `<path d="M-2 2 L-10 18 L-5 16 L-3 21 Z M2 2 L10 18 L5 16 L3 21 Z" fill="${bowC}" stroke="${bowS}" stroke-width=".8"/><circle r="3.6" fill="${bowC}" stroke="${bowS}" stroke-width=".8"/></g>`;
    return frame(`<defs>${GOLD}</defs>${needles}${berries}${bow}`);
  }
  function lights({ rich, still, shape }) {
    const rr = cornerOf(shape), out = 3, R = rr + out, n = shape === 'round' ? 16 : 18;
    const wire = `M${rr} ${-out} H${100 - rr} A${R} ${R} 0 0 1 ${100 + out} ${rr} V${100 - rr} A${R} ${R} 0 0 1 ${100 - rr} ${100 + out} H${rr} A${R} ${R} 0 0 1 ${-out} ${100 - rr} V${rr} A${R} ${R} 0 0 1 ${rr} ${-out} Z`;
    const bulbs = edge(rr, out, n).map(([x, y], i) => {
      const B = RhythiaX.ChristmasArt.BULBS, c = rich && i % 2 ? '#ffd76a' : B[i % B.length], dur = (2.6 + ((i * 37) % 19) / 10).toFixed(1), begin = (((i * 53) % 29) / 10).toFixed(1);
      const anim = still ? '' : `<animate attributeName="opacity" values="1;.4;1" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/>`;
      return `<circle cx="${r1(x)}" cy="${r1(y)}" r="3" fill="${c}" stroke="#00000040" stroke-width=".5">${anim}</circle><circle cx="${r1(x - 1)}" cy="${r1(y - 1)}" r="1" fill="#fff" opacity=".8"/>`;
    }).join('');
    return frame(`<path d="${wire}" fill="none" stroke="#1f3a2c" stroke-width="1.4"/>${bulbs}`);
  }

  // ─── Snow on top, with icicles ───
  function snow({ rich, still }) {
    const icicles = [[18, 9], [34, 14], [47, 8], [63, 12], [80, 10]].map(([x, h], i) => {
      const drip = still || i % 2 ? '' : `<circle cx="${x}" cy="${6 + h}" r="1.1" fill="#dff3ff"><animate attributeName="cy" values="${6 + h};${6 + h};${16 + h}" keyTimes="0;.85;1" dur="${3 + i}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0" keyTimes="0;.85;1" dur="${3 + i}s" repeatCount="indefinite"/></circle>`;
      return `<path d="M${x - 3} 4 L${x} ${6 + h} L${x + 3} 4 Z" fill="url(#ice)"/>${drip}`;
    }).join('');
    const sparkle = rich ? [[30, -12], [70, -16], [52, -22]].map(([x, y]) => `<path d="M${x} ${y - 4} L${x + 1} ${y - 1} L${x + 4} ${y} L${x + 1} ${y + 1} L${x} ${y + 4} L${x - 1} ${y + 1} L${x - 4} ${y} L${x - 1} ${y - 1} Z" fill="url(#gold)"/>`).join('') : '';
    return frame(`<defs>${GOLD}<linearGradient id="sn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#f2f6fa"/><stop offset="1" stop-color="#c9d6e4"/></linearGradient>
      <linearGradient id="ice" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#bfe6ff" stop-opacity=".7"/></linearGradient></defs>
      ${icicles}
      <path d="M-4 8 C-6 0 2 -8 10 -6 C14 -14 26 -16 32 -10 C38 -20 54 -22 60 -12 C66 -18 80 -16 84 -8 C92 -12 104 -6 104 4 C106 10 100 12 96 10 C88 14 76 10 68 12 C58 14 44 10 34 12 C24 14 12 10 4 12 C-2 13 -5 11 -4 8 Z" fill="url(#sn)" stroke="#b8c7d8" stroke-width=".8"/>
      <path d="M10 -2 C16 -8 24 -9 30 -6 M58 -9 C64 -13 72 -12 78 -6" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>${sparkle}`);
  }

  // ─── A star on top, as on a tree ───
  function starTop({ rich, still }) {
    const R = rich ? 21 : 18, cx = 50, cy = -26;
    const p = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? R * 0.45 : R; return [cx + Math.cos(a) * d, cy + Math.sin(a) * d]; });
    const outline = `M${p.map(([x, y]) => `${r1(x)} ${r1(y)}`).join(' L')} Z`;
    const halves = p.map((q, i) => (i % 2 ? '' : `<path d="M${cx} ${cy} L${r1(p[(i + 9) % 10][0])} ${r1(p[(i + 9) % 10][1])} L${r1(q[0])} ${r1(q[1])} Z" fill="#fff" opacity=".3"/><path d="M${cx} ${cy} L${r1(q[0])} ${r1(q[1])} L${r1(p[(i + 1) % 10][0])} ${r1(p[(i + 1) % 10][1])} Z" fill="#7c4a03" opacity=".16"/>`)).join('');
    const rays = rich ? `<g opacity=".55">${[0, 45, 90, 135].map(a => `<path d="M${cx} ${cy - R - 10} L${cx + 1.5} ${cy - R - 3} L${cx - 1.5} ${cy - R - 3} Z" fill="#ffe9a8" transform="rotate(${a} ${cx} ${cy})"/>`).join('')}</g>` : '';
    // The stem reaches under the star and swings with it from its foot on the avatar.
    return frame(`<defs>${GOLD}</defs>
      <g>${swing(still, 50, 0, 4, 5)}<path d="M47 -20 L53 -20 L52 6 L48 6 Z" fill="#a8670d"/>${rays}<path d="${outline}" fill="url(#gold)" stroke="#a8670d" stroke-width=".9" stroke-linejoin="round"/>${halves}</g>`);
  }

  // ─── A candy cane leaning on the right side, its hook over the corner ───
  function caneShape(x, yTop, yBottom, hook, stripes = ['#d62839', '#ffffff'], width = 9) {
    const d = `M${x} ${yBottom} L${x} ${yTop} C${x} ${yTop - hook * 1.2} ${x - hook * 2} ${yTop - hook * 1.2} ${x - hook * 2} ${yTop}`;
    return `<path d="${d}" fill="none" stroke="#00000033" stroke-width="${width + 2}" stroke-linecap="round" transform="translate(1.5 1.5)"/>`
      + `<path d="${d}" fill="none" stroke="${stripes[1]}" stroke-width="${width}" stroke-linecap="round"/>`
      + `<path d="${d}" fill="none" stroke="${stripes[0]}" stroke-width="${width}" stroke-dasharray="${r1(width * 0.8)} ${r1(width * 0.8)}" stroke-linecap="butt"/>`
      + `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="${r1(width * 0.22)}" transform="translate(${r1(-width * 0.22)} 0)" stroke-linecap="round"/>`;
  }
  function cane({ rich, still }) {
    const bow = `<g transform="translate(104 -4)">${swing(still, 0, 0, 5, 3.4)}<path d="M0 0 C-8 -8 -16 -4 -14 2 C-12 6 -6 4 0 0 Z M0 0 C8 -8 16 -4 14 2 C12 6 6 4 0 0 Z" fill="${rich ? 'url(#gold)' : '#2f8a4b'}"/><path d="M-1 1 L-6 12 M1 1 L6 12" stroke="${rich ? '#d4a017' : '#2f8a4b'}" stroke-width="2.6" stroke-linecap="round"/><circle r="2.6" fill="${rich ? '#f5c451' : '#23703c'}"/></g>`;
    return frame(`<defs>${GOLD}</defs><g transform="rotate(6 108 100)">${caneShape(108, -8, 104, 9, rich ? ['#c9971c', '#fff6dc'] : undefined)}</g>${bow}`);
  }

  const DRAW = { hat, elf, antlers, wreath, lights, snow, star: starTop, cane };
  // The drawing of one decoration. Only the wreath and the lights depend on the shape.
  function svg(id, { rich = false, still = false, shape = 'round' } = {}) {
    return DRAW[id] ? DRAW[id]({ rich, still, shape }) : '';
  }

  // ─── Who wears what ───
  // A player's slot is the last two digits of their number. The 100 slots are shared out by the mix's weights
  // (normal counts twice, rare once) in a fixed shuffled order, so neighbouring numbers wear different things.
  const SLOTS = 100, WEIGHT = { normal: 2, rare: 1, off: 0 };
  const SHUFFLED = (() => {
    const a = Array.from({ length: SLOTS }, (_, i) => i);
    let s = 20261224;
    for (let i = SLOTS - 1; i > 0; i--) { s = (s * 1664525 + 1013904223) >>> 0; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  })();
  // The decoration of each slot ('' for none) for the settings o (Season.options()).
  function table(o) {
    if (!o || o.decor === 'off') return Array(SLOTS).fill('');
    if (o.decor !== 'mix') return Array(SLOTS).fill(o.decor);
    const ids = ORDER.filter(d => WEIGHT[o.mix?.[d]] ?? 2), total = ids.reduce((n, d) => n + (WEIGHT[o.mix?.[d]] ?? 2), 0);
    const out = Array(SLOTS).fill('');
    if (!total) return out;
    // Each one's share of the slots, rounded down, then the slots left over to the largest remainders, so the shares
    // differ by at most one slot from what the weights give.
    const exact = ids.map(d => SLOTS * (WEIGHT[o.mix?.[d]] ?? 2) / total), n = exact.map(Math.floor);
    exact.map((e, i) => [e - n[i], i]).sort((a, b) => b[0] - a[0]).slice(0, SLOTS - n.reduce((a, b) => a + b, 0)).forEach(([, i]) => n[i]++);
    let k = 0;
    ids.forEach((d, i) => { for (let j = 0; j < n[i]; j++) out[SHUFFLED[k++]] = d; });
    return out;
  }
  const slotOf = id => { const m = /(\d{1,2})$/.exec(String(id ?? '')); return m ? +m[1] : -1; };
  const pick = (playerId, o, t = table(o)) => t[slotOf(playerId)] || '';
  // A selector for the links to a player in slot n (the last two digits of the number; a number under 10 has only one).
  const slotLinks = n => `a[href^="/player/"][href$="${String(n).padStart(2, '0')}"]${n < 10 ? `,a[href="/player/${n}"]` : ''}`;

  return { ORDER, NAMES, SLOTS, svg, caneShape, table, slotOf, slotLinks, pick };
})();
