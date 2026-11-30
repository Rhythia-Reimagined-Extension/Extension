// =============================================
// Reimagined for Rhythia — built-in theme pictures
// =============================================
// Background pictures that come with the extension and are drawn in code (SVG and gradients, no image files),
// for own themes in both looks: Exodus (shared/exodus-themes.js SAMPLES) and Classic (shared/classic-themes.js,
// a theme's bg.sample). The popup loads it too, to list and preview themes. The winter pictures belong to the
// Christmas themes (seasonal/christmas/themes.js) and stay after the event, as a theme made from one does.
//
// Each picture is a CSS background value that fills the screen. It holds no double quote, so it can go into a
// style="" attribute as it is (the theme editors' picture buttons).

var RhythiaX = RhythiaX || {};

RhythiaX.ThemePictures = (function () {
  'use strict';

  const W = 1600, H = 900;
  const r1 = n => Math.round(n * 10) / 10;
  // A data: URL for CSS that holds no quote of either kind (# and the rest escaped too), so url('…') holds and it also
  // goes into a style="" attribute as it is. seasonal/ uses it as well (ChristmasArt.url).
  const url = svg => `url('data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}')`;
  const svgUrl = body => url(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">${body}</svg>`);
  // The same numbers every time, so a picture never changes between loads (seasonal/ draws with it too).
  function random(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  // A ridge of hills: a smooth line across the width at about y, rising and falling by up to amp.
  function hills(y, amp, waves, seed, colour, extra = '') {
    const rnd = random(seed), n = waves * 2;
    let d = `M0 ${H} L0 ${r1(y + (rnd() - 0.5) * amp)}`;
    for (let i = 1; i <= n; i++) {
      const x = (i / n) * W, px = ((i - 0.5) / n) * W;
      d += ` Q${r1(px)} ${r1(y + (rnd() - 0.5) * amp * 2)} ${r1(x)} ${r1(y + (rnd() - 0.5) * amp)}`;
    }
    return `<path d="${d} L${W} ${H} Z" fill="${colour}"${extra}/>`;
  }
  // Fir silhouettes along a line: count trees between heights h0 and h1, each three stacked tiers, on a ridge of their
  // own colour. Their trunks reach into it, so no tree stands in the air over the row behind.
  function forest(base, h0, h1, count, seed, colour) {
    const rnd = random(seed);
    let d = '';
    for (let i = 0; i < count; i++) {
      const x = (i + rnd() * 0.8) * (W / count), h = h0 + rnd() * (h1 - h0), w = h * (0.36 + rnd() * 0.08), y = base + rnd() * 10;
      for (let t = 0; t < 3; t++) {
        const top = y - h + t * h * 0.26, bottom = y - h * 0.08 - (2 - t) * h * 0.2, half = w * (0.42 + t * 0.29) / 2;
        d += `M${r1(x)} ${r1(top)}L${r1(x + half)} ${r1(bottom)}L${r1(x - half)} ${r1(bottom)}Z`;
      }
      d += `M${r1(x - w * 0.05)} ${r1(y - h * 0.1)}h${r1(w * 0.1)}v${r1(h * 0.12 + 20)}h${r1(-w * 0.1)}Z`;
    }
    return `<path d="${d}" fill="${colour}"/>${hills(base + 8, 6, 5, seed + 1, colour)}`;
  }
  function stars(count, seed, maxY) {
    const rnd = random(seed);
    let out = '';
    for (let i = 0; i < count; i++) {
      const r = rnd() < 0.12 ? 1.6 : 0.6 + rnd() * 0.7;
      out += `<circle cx="${r1(rnd() * W)}" cy="${r1(rnd() * maxY)}" r="${r1(r)}" fill="#ffffff" opacity="${r1(0.25 + rnd() * 0.5)}"/>`;
    }
    return out;
  }

  // Snowing: a pale winter morning, snowy hills and a far line of trees in the blue of distance.
  const snowing = () => svgUrl(
    `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f8fb"/><stop offset=".7" stop-color="#e6edf5"/><stop offset="1" stop-color="#eef3f8"/></linearGradient></defs>`
    + `<rect width="${W}" height="${H}" fill="url(#s)"/>`
    + forest(640, 46, 78, 46, 11, '#d3dde8')
    + hills(650, 26, 4, 3, '#e3eaf2')
    + forest(720, 60, 110, 26, 7, '#c3d0de')
    + hills(735, 34, 3, 5, '#edf2f7', ' stroke="#d7e0ea" stroke-width="2"')
    + hills(815, 30, 2, 9, '#f7f9fc', ' stroke="#dfe6ee" stroke-width="2"'));

  // Snowing Gray: a foggy forest at dusk, layers of trees fading into the mist.
  const snowgray = () => svgUrl(
    `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3038"/><stop offset=".65" stop-color="#232930"/><stop offset="1" stop-color="#1d2228"/></linearGradient>`
    + `<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset=".5" stop-color="#ffffff" stop-opacity=".05"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient></defs>`
    + `<rect width="${W}" height="${H}" fill="url(#g)"/>`
    + forest(600, 70, 120, 40, 21, '#30363f')
    + `<rect y="520" width="${W}" height="140" fill="url(#f)"/>`
    + forest(700, 90, 160, 30, 23, '#2a3038')
    + `<rect y="630" width="${W}" height="120" fill="url(#f)"/>`
    + forest(820, 120, 210, 22, 29, '#22272e')
    + hills(842, 14, 3, 31, '#2c323a'));

  // Snowing Dark: a clear night over a pine forest, stars above and snow on the ground.
  const snowdark = () => svgUrl(
    `<defs><linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1526"/><stop offset=".6" stop-color="#08141a"/><stop offset="1" stop-color="#061210"/></linearGradient></defs>`
    + `<rect width="${W}" height="${H}" fill="url(#n)"/>`
    + stars(140, 41, 480)
    + `<circle cx="1290" cy="150" r="34" fill="#efe6cf" opacity=".5"/><circle cx="1305" cy="141" r="31" fill="#0a1526"/>`
    + forest(660, 70, 120, 42, 43, '#0c2019')
    + forest(760, 100, 180, 28, 47, '#091a14')
    + hills(790, 18, 3, 49, '#14261f')
    + forest(870, 140, 240, 18, 53, '#06130e')
    + hills(872, 12, 2, 59, '#18302a'));

  // Made once, the first time a picture is asked for (they are a few KB each).
  const DRAW = { snowing, snowgray, snowdark };
  const made = {};
  const css = id => (Object.hasOwn(DRAW, id) ? (made[id] ||= `${DRAW[id]()} center bottom/cover no-repeat`) : '');
  const ids = () => Object.keys(DRAW);

  return { css, ids, url, random, r1 };
})();
