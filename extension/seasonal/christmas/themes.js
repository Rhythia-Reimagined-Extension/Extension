// =============================================
// Reimagined for Rhythia — Christmas themes
// =============================================
// The three themes offered while the Christmas event runs: in the popup (Appearance, the Christmas group of themes)
// and as Try Snowing Dark on the event's card (seasonal/christmas/christmas.js). Choosing one adds it to the player's
// own themes of the looks given (the popup: both, shared/exodus-themes.js and shared/classic-themes.js; the card: the
// page's look) and uses it in the look it was picked in, so from then on it is an ordinary own theme: it can be edited
// or deleted, it is in the backup, and it stays after the event. Choosing it again uses the copy already there
// instead of adding another. Each theme's picture is drawn by shared/theme-pictures.js.
//   await RhythiaX.ChristmasThemes.use(i, look, [[model, 'exodus' | 'classic'], …]) → { next } (what was saved) or
//   { full: n } (the look's own themes are full).

var RhythiaX = RhythiaX || {};

RhythiaX.ChristmasThemes = (function () {
  'use strict';

  // page, page2, dir: the background; accent (and accent2, Exodus only): the accent; picture: the theme picture;
  // dim: how far the picture is darkened (the pictures are drawn close to the page colour, so little is needed).
  const LIST = [
    { name: 'Snowing', page: '#f9fbfd', page2: '#eaf0f6', dir: 'down', accent: '#c8102e', picture: 'snowing', dim: 10, style: 'float' },
    { name: 'Snowing Gray', page: '#272d35', page2: '#1d2228', dir: 'down', accent: '#9cc9ee', picture: 'snowgray', dim: 10, style: 'float' },
    { name: 'Snowing Dark', page: '#0a1526', page2: '#061210', dir: 'down', accent: '#e5484d', accent2: '#f2b544', picture: 'snowdark', dim: 10, style: 'float' },
  ];
  // The theme as each look saves it (before its normalize()), with a new id from that look's own model.
  function make(look, def, M) {
    const id = M.create().id;
    if (look === 'exodus') {
      return { id, name: def.name, style: def.style, fit: true, image: false,
        seed: { page: def.page, page2: def.page2, dir: def.dir, accent: def.accent, accent2: def.accent2 || null, contrast: 'normal' },
        manual: { bgImg: { sample: def.picture }, bgDim: def.dim } };
    }
    return { id, name: def.name, page: def.page, page2: def.page2, dir: def.dir, accent: def.accent, contrast: 'normal', bg: { sample: def.picture }, bgDim: def.dim };
  }
  // A theme in the player's list that came from def: the same name and the same picture.
  function made(look, theme, def) {
    const sample = look === 'exodus' ? theme.manual?.bgImg?.sample : theme.bg?.sample;
    return theme.name === def.name && sample === def.picture;
  }
  // For the popup's tile: the picture, and the accent.
  const tile = def => ({ bg: RhythiaX.ThemePictures.css(def.picture), accent: def.accent2 ? `linear-gradient(90deg,${def.accent},${def.accent2})` : def.accent });

  async function use(i, look, models) {
    const def = LIST[i];
    if (!def) return {};
    const got = await chrome.storage.local.get(models.map(([M]) => M.LIST_KEY)), next = {};
    for (const [M, name] of models) {
      const list = M.list(got);
      let t = list.find(x => made(name, x, def));
      if (!t) {
        if (list.length >= M.MAX_THEMES) { if (name === look) return { full: M.MAX_THEMES }; continue; }
        t = M.normalize(make(name, def, M));
        list.push(t);
        next[M.LIST_KEY] = list;
      }
      if (name === look) next[M.ACTIVE_KEY] = t.id;
    }
    await chrome.storage.local.set(next);
    return { next };
  }

  return { LIST, make, made, tile, use };
})();
