// =============================================
// Reimagined for Rhythia — supporters at Christmas
// =============================================
// Rhythia's supporters have a banner behind their leaderboard row (outlined hearts and squares on purple) and a heart
// beside their name. At Christmas each supporter gets their own mix instead: one of six banners of outlined Christmas
// things (stars, candy canes, presents, snowflakes, trees, baubles, hats) all along the row, and for the heart a
// Christmas thing outlined in the heart's pink,
// both picked by the player's number, so a supporter keeps theirs on every page and in both looks.
//   RhythiaX.ChristmasBadges.banner(v), icon(v): SVG markup; variantOf(playerId): 0 to 5; slotGroups(): the slots of each.

var RhythiaX = RhythiaX || {};

RhythiaX.ChristmasBadges = (function () {
  'use strict';

  const { r1 } = RhythiaX.ThemePictures;
  // A candy cane as a striped tube, in a 24 × 24 box moved by (dx, dy): the outline of the stem and the hook, then
  // stripes across the stem (and the hook too when it is drawn big enough for them), so it reads as a cane even small
  // (a bare hook looked like a question mark).
  function cane(dx, dy, hookStripes) {
    const p = (x, y) => `${r1(x + dx)} ${r1(y + dy)}`, cx = 9.5, cy = 9, R = 6.4, r = 2.4, w = (R - r) / 2, sx = cx + r + w;
    const outline = `M${p(sx + w, 20)} L${p(sx + w, cy)} A${R} ${R} 0 0 0 ${p(cx - R, cy)} L${p(cx - R, 11)} A${w} ${w} 0 0 0 ${p(cx - r, 11)} L${p(cx - r, cy)} A${r} ${r} 0 0 1 ${p(cx + r, cy)} L${p(cx + r, 20)} A${w} ${w} 0 0 0 ${p(sx + w, 20)} Z`;
    const across = (y, k) => ` M${p(sx - w, y + k)} L${p(sx + w, y - k)}`, ray = deg => { const a = deg * Math.PI / 180; return ` M${p(cx + r * Math.cos(a), cy + r * Math.sin(a))} L${p(cx + R * Math.cos(a), cy + R * Math.sin(a))}`; };
    return outline + across(17, 1.4) + across(12.5, 1.4) + (hookStripes ? ray(-35) + ray(-110) : '');
  }
  // Outlines centred on (0, 0), about 24 across, for the banners.
  const SHAPE = {
    star: 'M0 -11 L3.2 -3.6 L11 -3.4 L5 1.6 L7 9.4 L0 5 L-7 9.4 L-5 1.6 L-11 -3.4 L-3.2 -3.6 Z',
    cane: cane(-11, -11, false),
    gift: 'M-9 -3 H9 V10 H-9 Z M-10 -7 H10 V-3 H-10 Z M0 -7 V10 M0 -7 C-4 -13 -9 -11 -6 -8 C-4 -7 -2 -7 0 -7 C2 -7 4 -7 6 -8 C9 -11 4 -13 0 -7',
    flake: 'M0 -11 V11 M-9.5 -5.5 L9.5 5.5 M-9.5 5.5 L9.5 -5.5 M0 -7 L-3 -9.5 M0 -7 L3 -9.5 M0 7 L-3 9.5 M0 7 L3 9.5',
    tree: 'M0 -12 L7 -3 H3.5 L9 5 H-9 L-3.5 -3 H-7 Z M-1.6 5 V10 H1.6 V5',
    bauble: 'M0 -6 A8 8 0 1 1 -0.01 -6 Z M-2.5 -9 H2.5 V-6 H-2.5 Z M0 -9 V-12',
    hat: 'M-10 4 H10 V9 H-10 Z M-8 4 C-6 -4 -1 -10 5 -10 C8.5 -10 10 -6.5 9.5 -3 M6 4 C6 0 6.5 -3 7.5 -5 M9.5 -3 A2.6 2.6 0 1 1 9.49 -3',
  };
  // The six banners: which things each scatters.
  const SETS = [['star', 'cane'], ['gift', 'flake'], ['tree', 'star'], ['bauble', 'flake'], ['hat', 'cane'], ['gift', 'tree', 'star']];
  const VARIANTS = SETS.length;

  // A banner tile, 480 × 64, repeated all along the row: things scattered evenly over it in the light lilac of
  // Rhythia's own, each a little turned and sized (the page fills the row's purple behind it).
  function banner(v) {
    const kinds = SETS[v % VARIANTS];
    let out = '';
    const rnd = RhythiaX.ChristmasArt.random(31 + v * 17);
    for (let col = 0; col < 12; col++) for (let row = 0; row < 2; row++) {
      const x = 20 + col * 40 + (row ? 20 : 0) + (rnd() - 0.5) * 8, y = row ? 46 : 18, k = kinds[(col + row) % kinds.length];
      const a = 0.15 + rnd() * 0.13, size = 0.75 + rnd() * 0.3, turn = (rnd() - 0.5) * 40;
      const ty = r1(y + (rnd() - 0.5) * 6);
      // A thing across the tile's edge is drawn on both sides, so the repeat joins it instead of cutting it in half.
      for (const tx of x > 466 ? [x, x - 480] : [x]) {
        out += `<path d="${SHAPE[k]}" transform="translate(${r1(tx)} ${ty}) rotate(${r1(turn)}) scale(${r1(size * 10) / 10})" fill="none" stroke="#f3d9ff" stroke-opacity="${r1(a * 100) / 100}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 64" width="480" height="64">${out}</svg>`;
  }

  // The mark beside a supporter's name, 24 × 24: a Christmas thing drawn as an outline in the pink of Rhythia's
  // supporter heart, as the heart is.
  const PINK = '<g fill="none" stroke="#f472b6" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">';
  const MARKS = [
    'M12 2.5 L14.9 8.9 L21.8 9.4 L16.5 13.8 L18.2 20.6 L12 16.9 L5.8 20.6 L7.5 13.8 L2.2 9.4 L9.1 8.9 Z',
    cane(0, 1, true),
    'M4 10 H20 V21 H4 Z M3 6.5 H21 V10 H3 Z M12 6.5 V21 M12 6.5 C9 2 5 3 7 6 C8.4 6.6 10 6.5 12 6.5 C14 6.5 15.6 6.6 17 6 C19 3 15 2 12 6.5',
    'M12 2 L18 9.5 H15 L20.5 17 H3.5 L9 9.5 H6 Z M12 17 V21.5',
    'M12 7.5 A7 7 0 1 1 11.99 7.5 Z M9.5 7.5 V4.5 H14.5 V7.5 M12 4.5 C10.5 2 13.5 2 12 4.5 M8 13.5 A4.2 4.2 0 0 1 11 10.4',
    'M12 2 V22 M3.3 7 L20.7 17 M3.3 17 L20.7 7 M12 6 L9.5 4 M12 6 L14.5 4 M12 18 L9.5 20 M12 18 L14.5 20',
  ];
  const icon = v => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">${PINK}<path d="${MARKS[v % MARKS.length]}"/></g></svg>`;

  // A player's variant, from the last two digits of their number, spread so that neighbours differ.
  function variantOf(id) {
    const n = RhythiaX.ChristmasDecor.slotOf(id);
    return n < 0 ? 0 : (n * 7 + 3) % VARIANTS;
  }

  // The slots (0 to 99) of each variant, for the looks' rules: [[slots of variant 0], …].
  function slotGroups() {
    const by = Array.from({ length: VARIANTS }, () => []);
    for (let n = 0; n < RhythiaX.ChristmasDecor.SLOTS; n++) by[variantOf(n)].push(n);
    return by;
  }

  return { VARIANTS, banner, icon, variantOf, slotGroups };
})();
