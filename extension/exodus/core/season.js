// =============================================
// Reimagined for Rhythia — Exodus at Christmas
// =============================================
// Exodus' part of the Christmas event (seasonal/christmas/christmas.js does the rest). Started by core/shell.js
// once its shadow root exists. Exodus brings:
// - Where things go: the snow and the scene behind everything else in .exo, the click bursts at its end, the
//   garland under the top bar (.site), and the content column (the bar's .container).
// - Its colours: the page colour of the theme in use, built-in or own, and whether it is light.
// - Decorations, drawn with CSS on the avatars Exodus already draws (no element is added to a page): every avatar
//   in a link to a player (leaderboards, Home, friends, comments, scores, the bar's own) wears the decoration of that
//   player's slot (seasonal/christmas/decor.js), supporters its gold version; the first three of a leaderboard wear the
//   star while the mix has it. The profile's own avatar wears its player's decoration, moving.
// - Snow on panels: on the top edge of the panels in Floating, on the lines between parts in Lines.
// - The Title panel's way to Grandmaster in red, white and green stripes (Festive Title).
// - Supporters: their leaderboard banner and the heart by their name in a Christmas mix of their own
//   (seasonal/christmas/badges.js), picked by their number like the decorations.
// - Christmas in Exodus' own corners: "merry christmas" under the logo, "happy new year" from 27 December (and the same
//   in the logo Easter egg, core/flair.js), baubles for the first three places of a leaderboard, and Santa hats on
//   the logo and on the mascots in the pages' titles.
// - The page background behind the snow: while the event runs, .exo itself is see-through and its colour is a
//   fixed layer at the back, so the snow and the scene can lie between the colour and the content. An own theme
//   with a gradient, picture or video already does this (core/own-theme.js), and then nothing is added.

var RhythiaX = RhythiaX || {};

RhythiaX.ExodusSeason = (function () {
  'use strict';

  const html = document.documentElement;
  const SEASON_CLASS = 'rhythiax-exodus-season';
  const { REDUCED } = RhythiaX.ExodusKit;
  let root = null, xm = null, watch = null, pattern = null, on = false, path = '';
  // Told when the event starts or ends (core/shell.js: the companion and Home's card).
  const changed = [];

  const exo = () => root.querySelector('.exo');
  const showing = () => html.classList.contains('rhythiax-exodus');

  // ─── Colours ───
  // The page colour of the theme in use (an own theme sets --page too), and whether it is light.
  function pageColour() {
    return RhythiaX.Colour.parseColour(getComputedStyle(exo()).getPropertyValue('--page')) || '#0c0913';
  }
  const light = () => RhythiaX.Colour.lum(pageColour()) > 0.3;
  function column() {
    const c = root.querySelector('.site .container');
    const r = c.getBoundingClientRect(), pad = parseFloat(getComputedStyle(c).paddingLeft) || 0;
    return { left: r.left + pad, right: r.right - pad };
  }

  // ─── Decorations ───
  // Drawings as CSS urls, each made once.
  const drawn = new Map();
  function look(id, opts) {
    const k = `${id}|${opts.rich ? 1 : 0}|${opts.still ? 1 : 0}|${opts.shape}`;
    if (!drawn.has(k)) drawn.set(k, RhythiaX.ChristmasArt.url(RhythiaX.ChristmasDecor.svg(id, opts)));
    return drawn.get(k);
  }
  const slotLinks = n => RhythiaX.ChristmasDecor.slotLinks(n);
  // Avatars in a link to a player, and links that are an avatar themselves (the bar's own, Home's and the board's).
  const IN_LINK = '.exo a[href^="/player/"] :is(.av,.v-av):not(.skeleton)', LINK_AV = '.exo a[href^="/player/"]:is(.av,.b-me-av,.h-me-av)';
  // The frame every decoration is drawn in: 180% of the avatar, the avatar at (40%, 60%) of it (decor.js).
  const FRAME = 'content:"";position:absolute;z-index:3;pointer-events:none;left:-40%;top:-60%;width:180%;height:180%;background:center/100% 100% no-repeat';

  function decorations(live, r) {
    const D = RhythiaX.ChristmasDecor, table = D.table(live), used = [...new Set(table.filter(Boolean))];
    const star = live.decor === 'mix' && live.mix.star !== 'off';
    if (used.length) {
      // Each drawing once, as a custom property; the links of each slot pick theirs, and their avatar inherits it.
      // List avatars hold still: a leaderboard has fifty of them.
      const vars = [...new Set(star ? [...used, 'star'] : used)];
      r.push(`.exo{${vars.map(d => `--xm-${d}:${look(d, { still: true, shape: 'round' })};--xm-${d}-r:${look(d, { still: true, rich: true, shape: 'round' })}`).join(';')}}`);
      for (const d of used) {
        const slots = table.map((x, i) => (x === d ? i : -1)).filter(i => i >= 0);
        r.push(`.exo :is(${slots.map(slotLinks).join(',')}){--xm-k:var(--xm-${d});--xm-kr:var(--xm-${d}-r)}`);
      }
      r.push(`${IN_LINK},${LINK_AV}{position:relative}`, `${IN_LINK}::after,${LINK_AV}::after{${FRAME};background-image:var(--xm-k,none)}`,
        '.exo a.sup[href^="/player/"] .av::after{background-image:var(--xm-kr,none)}');
      if (star) r.push('.exo :is(.b-row,.h-lb-row):has(> .pos.p1,> .pos.p2,> .pos.p3) .av::after{background-image:var(--xm-star)}');
      // A supporter's row clips its picture, not what leaves the row: a decoration may rise above it.
      r.push('.exo .b-row.sup{overflow:visible}', '.exo .b-row.sup > .b-supbg{overflow:hidden;border-radius:4px}');
    }
    // The profile's avatar: its player's decoration, moving, in the rounded square's shape.
    const d = D.pick(RhythiaX.ExodusRoutes.profileId(), live, table);
    if (d) {
      r.push(`.hero .avatar::after{${FRAME};background-image:${look(d, { still: REDUCED, shape: 'square' })}}`,
        `.hero .avatar.sup::after{background-image:${look(d, { still: REDUCED, rich: true, shape: 'square' })}}`);
    }
  }

  // ─── Snow on panels and lines ───
  // Uneven snow in 480 px tiles whose ends meet at the same height, so they join without a seam: thin stretches, small
  // lumps and a few taller drifts, each tile its own (seeded, the same on every page). Lines get six tiles, one for
  // each kind of line, and Floating's panels three, in turn, so neighbours never look alike.
  const TILE = 480;
  // The edge of a tile as a path from x 0 to TILE: base is the thin layer's line, dir -1 grows lumps upwards (snow lying
  // on a line), +1 downwards (snow hanging over a panel's edge); max: the tallest lump.
  function edge(seed, base, dir, max) {
    let x = 0, d = `M0 ${base}`;
    const rnd = RhythiaX.ChristmasArt.random(seed);
    while (x < TILE - 20) {
      const flat = 12 + rnd() * 46, w = Math.min(18 + rnd() * 70, TILE - 20 - x - flat);
      x += flat; d += ` L${x.toFixed(1)} ${base}`;
      if (w < 14) break;
      const h = (rnd() < 0.25 ? max : max * (0.3 + rnd() * 0.5)) * dir, lean = (rnd() - 0.5) * w * 0.3;
      d += ` C${(x + w * 0.2).toFixed(1)} ${base} ${(x + w * 0.3 + lean).toFixed(1)} ${(base + h).toFixed(1)} ${(x + w * 0.5 + lean).toFixed(1)} ${(base + h).toFixed(1)}`
        + ` C${(x + w * 0.7 + lean).toFixed(1)} ${(base + h).toFixed(1)} ${(x + w * 0.8).toFixed(1)} ${base} ${(x + w).toFixed(1)} ${base}`;
      x += w;
    }
    return `${d} L${TILE} ${base}`;
  }
  // The large rules (settled snow, supporters' banners) are kept, as apply() runs on every page and theme change: each
  // for its last inputs only, since an own theme's editor changes the snow's colours with every move of a slider.
  const built = new Map();
  function once(name, key, build) {
    if (built.get(name)?.key !== key) { const r = []; build(r); built.set(name, { key, css: r.join('\n') }); }
    return built.get(name).css;
  }
  // w: the lines' width in px (the popup's Line width in Lines).
  function settle(isLight, rule, w, r) {
    // A size of its own, so a border image can be cut into its parts (13 px of snow and the line on top, the line below).
    const svg = (h, body) => RhythiaX.ChristmasArt.url(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -1 ${TILE} ${h + 1}" width="${TILE}" height="${h + 1}" preserveAspectRatio="none">${body}</svg>`);
    const fill = isLight ? '#ffffff' : '#eef4fa', rim = isLight ? '#b7c6d6' : 'none';
    // Floating: snow hanging a little over the panel's top edge, three tiles in turn.
    [1, 2, 0].forEach((n, k) => {
      const e = edge(701 + k * 97, 4, 1, 7);
      r.push(`.exo[data-variant="float"] .panel:nth-child(3n+${n}):not([style*="background-image"]){background-image:${svg(13, `<path d="M0 -1 V4 ${e.slice(e.indexOf(' L'))} V-1 Z" fill="${fill}" opacity="${isLight ? 1 : 0.9}"/><path d="${e}" fill="none" stroke="${rim}"/>`)};`
        + `background-repeat:repeat-x;background-size:${TILE}px 12px;background-position:${k * 157}px 0}`);
    });
    // Lines: snow lying on the line, drawn with the line itself in the rule's colour, as a border image that reaches 12 px
    // above the element, so nothing on the page moves. A part with a line under it gets that line too.
    const lying = seed => { const e = edge(seed, 11, -1, 8); return `<path d="${e} L${TILE} 12 L0 12 Z" fill="${fill}" opacity="${isLight ? 1 : 0.86}"/><path d="${e}" fill="none" stroke="${rim}" stroke-width=".8"/>`; };
    const KINDS = [['.strip', 1], ['.intro', 1], ['.kpis', 1], ['.ps', 1], ['.list-panel', 0]];
    KINDS.forEach(([sel, bottom], k) => {
      const heap = `${lying(311 + k * 131)}<rect y="12" width="${TILE}" height="${w}" fill="${rule}"/>`, top = 13 + w;
      r.push(bottom ? `.exo[data-variant="lines"] ${sel}{border-image:${svg(12 + 2 * w, `${heap}<rect y="${12 + w}" width="${TILE}" height="${w}" fill="${rule}"/>`)} ${top} 0 ${w} 0 / ${top}px 0 ${w}px 0 / 13px 0 0 0 round}`
        : `.exo[data-variant="lines"] ${sel}{border-image:${svg(12 + w, heap)} ${top} 0 0 0 / ${top}px 0 0 0 / 13px 0 0 0 round}`);
    });
    // The section's heavier rule is 1 px thicker than the others (lines.css .section::before).
    r.push(`.exo[data-variant="lines"] .section::before{top:-11px;height:${12 + w}px;background:${svg(12, lying(977))} 0 0/${TILE}px 12px repeat-x,`
      + `linear-gradient(var(--rule-2),var(--rule-2)) 0 100%/100% ${w + 1}px no-repeat}`);
  }

  // ─── Supporters ───
  // Each slot's links carry their banner and icon as custom properties; Rhythia's own picture and heart are pushed out
  // of their boxes (object-position), so their size stays and the Christmas ones show behind.
  function supporters(r) {
    const B = RhythiaX.ChristmasBadges, u = RhythiaX.ChristmasArt.url;
    B.slotGroups().forEach((slots, v) => r.push(`.exo :is(${slots.map(slotLinks).join(',')}){--xm-sb:${u(B.banner(v))};--xm-sh:${u(B.icon(v))}}`));
    r.push('.exo .b-row.sup > .b-supbg{background:linear-gradient(90deg,rgba(20,21,22,.55),rgba(20,21,22,0) 45%),var(--xm-sb) 0 center/auto 100% repeat-x,linear-gradient(90deg,#141516 10%,#2a1440 50%,#4d2276)}',
      '.exo .b-row.sup > .b-supbg img,.exo .b-heart{object-position:-9999px 0}',
      '.exo .b-heart{background:var(--xm-sh) center/contain no-repeat}');
  }
  // The heart in a profile's header: that player's own mark.
  function supporterHeart(r) {
    const B = RhythiaX.ChristmasBadges, v = B.variantOf(RhythiaX.ExodusRoutes.profileId());
    r.push(`.hero .sup-heart img{object-position:-9999px 0;width:19px;height:19px;background:${RhythiaX.ChristmasArt.url(B.icon(v))} center/contain no-repeat}`);
  }

  // ─── Christmas in Exodus' corners ───
  // The first three places as baubles in gold, silver and bronze, and Santa hats on the pages' mascots and the logo,
  // which come and go with the Decorations setting (hats: decor is not Off).
  const BAUBLE = (c, lo) => `background:radial-gradient(circle at 35% 30%,#fff9 0 8%,${c} 30%,${lo} 100%);color:#2a1a05;border-radius:50%;width:30px;height:30px;display:inline-grid;place-items:center;position:relative;font-weight:800;box-shadow:inset 0 -2px 4px #0003`;
  function corners(r, hats) {
    r.push(`.exo :is(.b-row,.h-lb-row) .pos.p1{${BAUBLE('#f5c451', '#a8670d')}}`, `.exo :is(.b-row,.h-lb-row) .pos.p2{${BAUBLE('#e6ebf2', '#8a97a8')}}`,
      `.exo :is(.b-row,.h-lb-row) .pos.p3{${BAUBLE('#e2a06b', '#8a4a1c')}}`,
      '.exo :is(.b-row,.h-lb-row) .pos:is(.p1,.p2,.p3)::before{content:"";position:absolute;left:50%;top:-5px;width:9px;height:6px;margin-left:-4.5px;border-radius:2px;background:#c9a24a;box-shadow:inset 0 -1px 0 #8a6a1a}');
    if (!hats) return;
    r.push(...mascots(),
      // A small hat on the ring of Rhythia's logo in the bar (the ring: about 24 px at (1, 3) of the logo).
      `.exo .site .brand::before{content:"";position:absolute;left:-9px;top:-11px;width:43px;height:43px;z-index:2;pointer-events:none;background:${look('hat', { still: true, shape: 'round' })} center/100% 100% no-repeat}`);
  }
  // A Santa hat on the head of each page's mascot (96 px, centred in the page's title, core/kit.js). Each picture has
  // the head in another place: [its file, the head's left, top and size in % of the picture, how far it leans]. The
  // clans' winner and the own collections' mascot wear a crown and get no hat. The hat's frame is drawn around the head as around an avatar.
  const MASCOTS = [['mascot', 36, 20, 30, 0], ['like', 6, 24, 58, -8], ['maps', 8, 27, 60, -6], ['skins', 10, 25, 57, -6], ['wiki', 7, 27, 57, -8], ['collections', 7, 23, 59, -6]];
  function mascots() {
    const px = v => +(v * 0.96).toFixed(1);
    return ['.exo .b-title{position:relative}', '@media (max-width:560px){.exo .b-title::before{display:none}}',
      ...MASCOTS.map(([file, l, t, size, lean]) => `.exo .b-title:has(> img.b-mascot[src$="/${file}.png"])::before{content:"";position:absolute;z-index:1;pointer-events:none;`
        + `left:${px(l - 0.4 * size)}px;top:calc(50% - 48px + ${px(t - 0.6 * size)}px);width:${px(1.8 * size)}px;height:${px(1.8 * size)}px;transform:rotate(${lean}deg);`
        + `background:${look('hat', { still: true, shape: 'square' })} center/100% 100% no-repeat}`)];
  }
  // The words under the logo while the event runs: its wish (seasonal/season.js wish()), tighter to fit under the logo.
  function brand(live) {
    const re = root.querySelector('.site .brand .re');
    re.textContent = !live ? 'reimagined' : live.wish === 'newyear' ? 'happy new year' : 'merry christmas';
    re.style.letterSpacing = live ? '.1em' : '';
  }

  // ─── Festive Title ───
  // The way to Grandmaster in candy-cane stripes, from a pattern kept in the shadow root, and its bed in green.
  const TITLE = ['.tsvg.loop .leg,.tsvg.loop .shut{stroke:url(#xm-cane)}', '.tsvg.track .leg{fill:url(#xm-cane)}',
    '.tsvg.loop .bed{stroke:rgba(47,138,75,.3)}', '.tsvg.track .bed{fill:rgba(47,138,75,.3)}', '.tsvg .head{stroke:#d62839!important}'];
  function stripes(on) {
    if (!on) { pattern?.remove(); pattern = null; return; }
    if (pattern?.isConnected) return;
    pattern = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    pattern.setAttribute('width', '0'); pattern.setAttribute('height', '0'); pattern.setAttribute('aria-hidden', 'true');
    pattern.style.position = 'absolute';
    pattern.innerHTML = '<defs><pattern id="xm-cane" patternUnits="userSpaceOnUse" width="18" height="18" patternTransform="rotate(45)">'
      + '<rect width="18" height="18" fill="#fff8f0"/><rect width="7" height="18" fill="#d62839"/><rect x="10" width="4" height="18" fill="#2f8a4b"/></pattern></defs>';
    root.appendChild(pattern);
  }

  const SNOW_HALO = '.exo :is(.sec-head h2,.sec-head .lede,.hero-bar .tabs button,.h-footer a,.h-footer p){text-shadow:0 0 8px rgba(var(--page-rgb),.95),0 1px 2px rgba(var(--page-rgb),.9)}';
  function css(live, { light: isLight }) {
    const r = [];
    // The page colour behind the snow (see the top of this file).
    if (!html.classList.contains('rhythiax-exodus-backdrop')) {
      r.push('.exo.exo{background:transparent}', '.exo::before{content:"";position:fixed;inset:0;z-index:-3;pointer-events:none;background:var(--page)}');
    }
    if (live.decor !== 'off') decorations(live, r);
    // Snow on the panels is its own choice: it lies there with or without snow falling.
    if (live.settle) {
      // Floating has no --rule of its own: the colour only fills in for it.
      const cs = getComputedStyle(exo()), rule = cs.getPropertyValue('--rule').trim() || 'rgba(255,255,255,.1)', w = parseFloat(cs.getPropertyValue('--rule-w'));
      r.push(once('settle', `${isLight}|${rule}|${w}`, x => settle(isLight, rule, w, x)));
    }
    // Falling snow passes behind text that lies on the page itself (headings, tabs, the footer): a soft halo of the
    // page colour keeps the letters clear of the flakes.
    if (live.snow !== 'off') r.push(SNOW_HALO);
    stripes(live.title);
    if (live.title) r.push(...TITLE);
    if (live.supporters) { r.push(once('supporters', '', supporters)); supporterHeart(r); }
    corners(r, live.decor !== 'off');
    return r.join('\n');
  }

  function start(shadowRoot) {
    // Outside an event its files are not loaded (engines.js).
    if (root || !RhythiaX.Christmas) return;
    root = shadowRoot;
    xm = RhythiaX.Christmas.start({
      back: exo, front: exo, styles: () => root,
      showing, light, page: pageColour, column,
      bar: () => root.querySelector('.site'),
      css,
      theme: { model: RhythiaX.ExodusThemes, name: 'exodus' },
      // The companion and the Home card come and go with the event (core/shell.js): told only when the event starts
      // or ends, not when one of its settings changes (that would draw Home again from the start).
      onLive: live => {
        html.classList.toggle(SEASON_CLASS, Boolean(live));
        if (!live) stripes(false);
        brand(live);
        if (Boolean(live) === on) return;
        on = Boolean(live);
        changed.forEach(fn => fn());
      },
    });
    // The theme, the style, an own theme's background or Exodus taking or giving the page: drawn again.
    watch = new MutationObserver(() => xm.refresh());
    watch.observe(html, { attributes: true, attributeFilter: ['class', 'data-rhythiax-exodus-theme'] });
    watch.observe(exo(), { attributes: true, attributeFilter: ['data-theme', 'data-variant', 'data-lines'] });
    watch.observe(root.getElementById('owntheme'), { characterData: true, childList: true, subtree: true });
    path = location.pathname;
  }
  // Another page (core/shell.js tells it on every change of address, as it draws the page): the scene may change (a
  // mix picks one a page), and a profile's avatar wears its player's decoration. The query alone is the same page.
  function page() {
    if (!xm || location.pathname === path) return;
    path = location.pathname;
    xm.page();
  }

  // What runs now (seasonal/season.js live()), null outside the event.
  return { start, page, onChange: fn => { changed.push(fn); }, get live() { return xm?.live || null; } };
})();
