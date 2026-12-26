// =============================================
// Reimagined for Rhythia — seasons
// =============================================
// Which seasonal event runs today, and its settings. Loaded by Exodus, Classic and the popup, before the
// event's own files (seasonal/christmas/), and by the background, which asks filesNeeded().
//
// An event runs on the player's own calendar: from its first day at 00:00 to its `until` day at 00:00, every
// year. Outside it nothing of the event is drawn and its popup section is gone; the settings stay saved for next
// year. A theme the player made from an event theme is an ordinary own theme and stays (seasonal/README.md).
//
// Saved as chrome.storage.local:
//   rhythiaxChristmas       the Christmas settings (christmas.* in shared/settings/schema.js), CHRISTMAS below
//   rhythiaxSeasonNotice    the season whose "effects are on" card was shown, e.g. 'christmas-2026'
//   rhythiaxSeasonPreview   'christmas' runs the event outside its dates; the popup offers it only in a
//                           development install (loaded from a folder)

var RhythiaX = RhythiaX || {};

RhythiaX.Season = (function () {
  'use strict';

  // [month, day] in local time; `until` is the first day without the event.
  const EVENTS = [
    { id: 'christmas', name: 'Christmas', from: [12, 1], until: [1, 7], key: 'rhythiaxChristmas' },
  ];
  const PREVIEW_KEY = 'rhythiaxSeasonPreview';
  const NOTICE_KEY = 'rhythiaxSeasonNotice';

  // What an avatar can wear (seasonal/christmas/decor.js draws them) and what the background can show
  // (seasonal/christmas/scene.js).
  const DECOR = ['hat', 'elf', 'antlers', 'wreath', 'lights', 'snow', 'star', 'cane'];
  const SCENES = ['forest', 'tree', 'presents', 'canes', 'stars'];
  // How often each decoration comes up in the mix: normal twice as often as rare; off never.
  const WEIGHTS = ['normal', 'rare', 'off'];

  // The Christmas settings and what each may be. The popup's entries (shared/settings/schema.js) use the same
  // defaults; a test checks that they match. decor: 'mix' (each player gets one of the mix, by how often each comes
  // up), one decoration for everyone, or 'off'. mix: { decoration: weight }. scene: the scenery beside the page, 'mix'
  // (another on each page) or one. supporters: Christmas banners and icons for Rhythia's supporters.
  const CHRISTMAS = {
    on: [true, [true, false]],
    snow: ['normal', ['off', 'light', 'normal', 'heavy']],
    settle: [true, [true, false]],
    scene: ['mix', ['mix', ...SCENES, 'off']],
    lights: ['twinkle', ['off', 'steady', 'twinkle']],
    decor: ['mix', ['mix', ...DECOR, 'off']],
    title: [true, [true, false]],
    supporters: [true, [true, false]],
    click: ['snow', ['off', 'snow', 'sparkle']],
  };
  const STORE_KEYS = [PREVIEW_KEY, NOTICE_KEY, ...EVENTS.map(e => e.key)];

  const md = (m, d) => m * 100 + d;
  function runs(e, date) {
    const now = md(date.getMonth() + 1, date.getDate()), a = md(...e.from), b = md(...e.until);
    return a <= b ? now >= a && now < b : now >= a || now < b;
  }
  const event = id => EVENTS.find(e => e.id === id) || null;

  // The event running now ('' for none). A preview wins over the calendar.
  function current(store, date = new Date()) {
    const p = store?.[PREVIEW_KEY];
    if (typeof p === 'string' && event(p)) return p;
    return EVENTS.find(e => runs(e, date))?.id || '';
  }

  // Whether pages load the events' files (engines.js): while one runs, and in the week before, so a tab left open
  // over its first midnight has them.
  function filesNeeded(store, date = new Date()) {
    const ahead = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 7);
    return Boolean(current(store, date) || current(store, ahead));
  }

  // The season an event belongs to, named by the year it starts in: Christmas from December 2026 to
  // January 2027 is 'christmas-2026'. Used so the "effects are on" card shows once a season.
  function seasonTag(id, date = new Date()) {
    const e = event(id);
    if (!e) return '';
    const wraps = md(...e.from) > md(...e.until), early = md(date.getMonth() + 1, date.getDate()) < md(...e.from);
    return `${id}-${date.getFullYear() - (wraps && early ? 1 : 0)}`;
  }

  // An event's settings with the defaults filled in; anything not allowed is the default.
  function options(store, id = 'christmas') {
    const e = event(id), spec = id === 'christmas' ? CHRISTMAS : null;
    if (!e || !spec) return {};
    const saved = store?.[e.key] && typeof store[e.key] === 'object' ? store[e.key] : {};
    const out = Object.fromEntries(Object.entries(spec).map(([k, [def, allowed]]) => [k, allowed.includes(saved[k]) ? saved[k] : def]));
    const mix = saved.mix && typeof saved.mix === 'object' ? saved.mix : {};
    out.mix = Object.fromEntries(DECOR.map(d => [d, WEIGHTS.includes(mix[d]) ? mix[d] : 'normal']));
    // A mix with every decoration off is no decoration.
    if (out.decor === 'mix' && DECOR.every(d => out.mix[d] === 'off')) out.decor = 'off';
    return out;
  }

  // What the event wishes on a day: at Christmas 'christmas' up to 26 December, then 'newyear' (from 27 December to its
  // end in January). A preview from July to November wishes a Merry Christmas, one after the event until June a Happy New Year.
  function wish(id, date = new Date()) {
    if (id !== 'christmas') return '';
    const now = md(date.getMonth() + 1, date.getDate());
    return now >= md(12, 27) || now < md(7, 1) ? 'newyear' : 'christmas';
  }

  // What a look draws now: null outside the event or with the event switched off. wish: see wish(); it changes at
  // midnight like the rest, so a look told of every change (christmas.js onLive) follows it.
  function live(store, date = new Date()) {
    const id = current(store, date);
    if (!id) return null;
    const o = options(store, id);
    return o.on === false ? null : { id, ...o, wish: wish(id, date) };
  }

  // The next local midnight, when an event may start or end.
  function msToMidnight(date = new Date()) {
    const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 0, 0, 2);
    return Math.max(1000, next - date);
  }

  return { CHRISTMAS, DECOR, SCENES, WEIGHTS, PREVIEW_KEY, NOTICE_KEY, STORE_KEYS, event, current, filesNeeded, seasonTag, options, wish, live, msToMidnight };
})();
