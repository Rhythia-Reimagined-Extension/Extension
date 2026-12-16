// =============================================
// Reimagined for Rhythia — settings schema
// =============================================
// Every setting the popup shows, where it is saved, and which look uses it.
// The popup builds itself from SETTINGS; Exodus and Classic read the same keys.
//
// Keys and where they live in chrome.storage.local:
//   theme, popupSize, popupLayout, look, exodus.style,
//   mapKindsOffline                        own keys, see ROOT
//   modules.<name>                         rhythiaxModules[name]
//   options.<module>.<name>                rhythiaxModuleOptions[module][name]
//   data.<name>                            rhythiaxDataSettings[name], written by the background
//   exodus.<name>                          rhythiaxExodusOptions[name]
//   christmas.<name>                       rhythiaxChristmas[name] (seasonal/season.js has the same defaults)
//   seasonPreview                          rhythiaxSeasonPreview ('christmas' while on)
//   companion.<name>                       rhythiaxCompanion[name] (read on the page by companions/host.js)
//
// A setting with looks ['classic', 'exodus'] works in both; with one look it is shown only there.
// `when: [key, value]`: shown only while that setting has that value. `dev`: shown only in a development install (and
// while it is on). `hidden`: saved and read, but drawn by another setting's control (christmas.mix by Decorations).
// type 'range' has min and max; type 'pets' and 'looks' draw companion tiles (`pet` names the companion).
// Adding a setting: one entry here, then read it where it is used.

var RhythiaX = RhythiaX || {};

RhythiaX.SettingsSchema = (function () {
  'use strict';

  const BOTH = ['classic', 'exodus'];
  const CLASSIC = ['classic'];
  const EXODUS = ['exodus'];

  const ROOT = { theme: 'rhythiaxTheme', popupSize: 'rhythiaxPopupSize', popupLayout: 'rhythiaxPopupLayout', look: 'rhythiaxExodus', 'exodus.style': 'rhythiaxExodusStyle', mapKindsOffline: 'rhythiaxMapKindsOffline',
    seasonPreview: 'rhythiaxSeasonPreview' };
  const EXODUS_KEY = 'rhythiaxExodusOptions';
  const CHRISTMAS_KEY = 'rhythiaxChristmas';
  const ON = ['christmas.on', true];
  const COMPANION_KEY = 'rhythiaxCompanion';

  const PAGES = [['home', 'Home'], ['profiles', 'Profiles'], ['leaderboards', 'Leaderboards'], ['maps', 'Maps and scores'], ['skins', 'Skins'],
    ['clans', 'Clans'], ['collections', 'Collections'], ['wiki', 'Wiki'], ['changelog', 'Changelog'], ['support', 'Support']];

  const SETTINGS = [
    // Features
    { key: 'modules.playerCompare', tab: 'features', group: 'Profiles', type: 'switch', looks: BOTH, default: true,
      title: 'Player Compare', desc: 'Two players side by side: duel, radar and shared maps.' },
    { key: 'modules.statHistory', tab: 'features', group: 'Profiles', type: 'switch', looks: BOTH, default: true,
      title: 'Rank and stat history', desc: 'Daily rank, RP and plays, with how they changed.',
      children: [
        { key: 'options.statHistory.layout', type: 'tiles', looks: CLASSIC, default: 'variant_b', title: 'Statistics',
          options: [['variant_a', 'A', 'Tables', 'tables'], ['variant_b', 'B', 'Chart', 'chart']] },
        // The weeks under the chart of Statistics B (statistics/history-view.js weeksHtml).
        { key: 'options.statHistory.weeks', type: 'tiles', looks: CLASSIC, default: 'calendar', title: 'Weeks', when: ['options.statHistory.layout', 'variant_b'],
          options: [['calendar', 'Calendar', '', 'weeksCalendar'], ['months', 'Months', '', 'weeksMonths']] },
        // Exodus' charts of the profile's Statistics (pages/profile-stats.js chartPanel): Show or hide puts a switch on
        // them that folds the chart away, and the choice is kept in that browser.
        { key: 'exodus.chart', type: 'pills', looks: EXODUS, default: 'toggle', title: 'Chart',
          options: [['toggle', 'Show or hide'], ['shown', 'Always'], ['hidden', 'Hidden']] },
        { key: 'data.inlineRankingReference', type: 'pills', looks: CLASSIC, default: 'previousDayClose', title: 'Changes since',
          options: [['previousDayClose', 'Yesterday'], ['firstSnapshotToday', 'Today’s start']] },
      ] },
    { key: 'modules.titleProgression', tab: 'features', group: 'Profiles', type: 'switch', looks: BOTH, default: true,
      title: 'Title progression', desc: 'Rank milestones and how close the next title is.',
      children: [
        { key: 'options.titleProgression.showProgression', type: 'switch', looks: CLASSIC, default: true, title: 'Progress bar' },
        { key: 'options.titleProgression.showHistory', type: 'switch', looks: CLASSIC, default: true, title: 'Progression history' },
        { key: 'exodus.titleLook', type: 'tiles', looks: EXODUS, default: 'road', title: 'Title look',
          options: [['road', 'Road', '', 'tRoad'], ['ring', 'Ring', '', 'tRing'], ['track', 'Track', '', 'tTrack']] },
      ] },
    { key: 'modules.advancedStats', tab: 'features', group: 'Profiles', type: 'switch', looks: BOTH, default: true,
      title: 'Statistics and playstyle', desc: 'Momentum, accuracy and skills from a player’s top plays.',
      children: [
        { key: 'options.advancedStats.playstyleTab', type: 'switch', looks: CLASSIC, default: true, title: 'Playstyle tab' },
        { key: 'options.advancedStats.scoutingSummary', type: 'switch', looks: CLASSIC, default: true, title: 'Summary card' },
      ] },
    { key: 'modules.friendsList', tab: 'features', group: 'Profiles', type: 'switch', looks: BOTH, default: true,
      title: 'Friends list', desc: 'On your own profile, online friends first.' },
    { key: 'modules.scoreCards', tab: 'features', group: 'Scores', type: 'switch', looks: CLASSIC, default: true,
      title: 'Score cards', desc: 'Score rows with RP weighting, grades and map art.',
      children: [
        { key: 'options.scoreCards.cardLayout', type: 'tiles', looks: CLASSIC, default: 'variant_e', title: 'Card style',
          options: [['variant_a', 'A', 'Big grade', 'cardA'], ['variant_b', 'B', 'Square art', 'cardB'], ['variant_c', 'C', 'Compact', 'cardC'],
            ['variant_d', 'D', 'Rhythia row', 'cardD'], ['variant_e', 'E', 'Art behind', 'cardE'], ['variant_f', 'F', 'Table', 'cardF']] },
        { key: 'options.scoreCards.playerView', type: 'pills', looks: CLASSIC, default: 'list', title: 'Scores view', options: [['list', 'List'], ['grid', 'Grid']] },
        { key: 'options.scoreCards.modDisplay', type: 'pills', looks: CLASSIC, default: 'icons', title: 'Mods as', options: [['icons', 'Icons'], ['labels', 'Labels']] },
        { key: 'options.scoreCards.cardBackgrounds', type: 'switch', looks: CLASSIC, default: true, title: 'Map art behind cards' },
      ] },
    // Read by Exodus (pages/profile-scores.js, pages/maps.js, pages/score.js) and Classic (score-cards/hub-filters.js).
    // Off asks the history service nothing about the players ranked near.
    { key: 'modules.nearRank', tab: 'features', group: 'Scores', type: 'switch', looks: BOTH, default: true,
      title: 'Near your rank', desc: 'A player’s top against the players ranked just above and below. Online history, top 5,000.',
      children: [
        { key: 'options.nearRank.onPlays', type: 'switch', looks: BOTH, default: true, title: 'On each play' },
      ] },
    // Read by Exodus (pages/maps.js) and Classic (map-search/view.js).
    { key: 'modules.mapSearch', tab: 'features', group: 'Maps', type: 'switch', looks: BOTH, default: true,
      title: 'Reimagined Search', desc: 'Ranked and Qualified maps by type, length and difficulty. Online history.' },
    { key: 'exodus.pages', tab: 'features', group: 'Pages', type: 'checks', looks: EXODUS, default: PAGES.map(p => p[0]),
      title: 'Pages Exodus takes over', desc: 'Off keeps Rhythia’s own version of that page.', options: PAGES },
    { key: 'exodus.search', tab: 'features', group: 'Pages', type: 'switch', looks: EXODUS, default: true,
      title: 'Search with Ctrl K', desc: 'Players, maps and clans from any page.' },
    { key: 'exodus.events', tab: 'features', group: 'Pages', type: 'switch', looks: EXODUS, default: true,
      title: 'Rhythia events on Home', desc: "Rhythia's events, shown while they run." },
    { key: 'modules.easterEggs', tab: 'features', group: 'Extras', type: 'switch', looks: BOTH, default: true,
      title: 'Easter eggs', desc: 'Small surprises here and there.',
      children: [
        { key: 'options.easterEggs.frequency', type: 'pills', looks: BOTH, default: 'normal', title: 'How often',
          options: [['frequent', 'Frequent'], ['normal', 'Normal'], ['rare', 'Rare']] },
      ] },
    // The Atlas card, last in Extras: one card (popup atlasCard) with this switch, the link with the Atlas app
    // (background/atlas-bridge.js) under it, and the settings marked inCard once Atlas is paired.
    { key: 'atlasBridge', tab: 'features', group: 'Extras', type: 'atlas', looks: BOTH, title: 'Atlas' },
    // Read by shared/atlas-link.js's callers in both looks (Exodus pages/map.js and pages/collections.js, Classic
    // content/features/atlas-link/button.js). Its switch is the Atlas card's own.
    { key: 'modules.atlasLinks', tab: 'features', group: 'Extras', type: 'switch', looks: BOTH, default: false, inCard: 'atlasBridge',
      title: 'Install in Atlas', desc: 'For Atlas, the desktop app for your maps (alpha). Adds Install in Atlas to map and collection pages.' },
    // Read by background/atlas-bridge.js and Exodus (pages/profile-playstyle.js, pages/map.js). Shown in the Atlas card
    // only once Atlas is paired: players without Atlas never see it.
    { key: 'exodus.atlasScores', tab: 'features', group: 'Extras', type: 'pills', looks: EXODUS, default: 'both', inCard: 'atlasBridge',
      title: 'Scores from your game', desc: 'Your best pass of each map, from Atlas. Shown on your profile and map pages; it stays in this browser.',
      options: [['online', 'Off'], ['both', 'With Rhythia'], ['game', 'Game only']] },
    // Runs the Christmas event outside its dates (seasonal/season.js), to see it before December.
    { key: 'seasonPreview', tab: 'features', group: 'Extras', type: 'switch', looks: BOTH, default: false, dev: true,
      title: 'Preview Christmas', desc: 'Development copy only: the Christmas event and its tab now, outside its dates.' },

    // Christmas (seasonal/): the tab shows only while the event runs (seasonal/season.js); each look reads the settings
    // on the page through seasonal/christmas/christmas.js.
    { key: 'christmas.on', tab: 'christmas', group: 'Christmas', type: 'switch', looks: BOTH, default: true,
      title: 'Christmas effects', desc: 'Until 6 January.' },
    { key: 'christmas.snow', tab: 'christmas', group: 'On the page', type: 'pills', looks: BOTH, default: 'normal', when: ON,
      title: 'Snow', options: [['off', 'Off'], ['light', 'Light'], ['normal', 'Normal'], ['heavy', 'Heavy']] },
    { key: 'christmas.settle', tab: 'christmas', group: 'On the page', type: 'switch', looks: EXODUS, default: true, when: ON,
      title: 'Snow on panels', desc: 'Lies on the panels (Floating) or on the lines (Lines).' },
    // The scenery beside the page (seasonal/christmas/scene.js); Mixed shows another one on each page.
    { key: 'christmas.scene', tab: 'christmas', group: 'On the page', type: 'scene', looks: BOTH, default: 'mix', when: ON,
      title: 'Scenery', desc: 'On both sides of the page, where there is room.',
      options: [['mix', 'Mixed'], ['forest', 'Forest'], ['tree', 'Christmas tree'], ['presents', 'Presents'], ['canes', 'Candy canes'], ['stars', 'Falling stars'], ['off', 'Off']] },
    { key: 'christmas.lights', tab: 'christmas', group: 'On the page', type: 'pills', looks: BOTH, default: 'twinkle', when: ON,
      title: 'Lights', desc: 'Under the top bar and in the scenery.', options: [['off', 'Off'], ['steady', 'Steady'], ['twinkle', 'Twinkling']] },
    // What avatars wear (seasonal/christmas/decor.js): Mixed shares them out by christmas.mix, one kind for everyone, or Off.
    { key: 'christmas.decor', tab: 'christmas', group: 'Players', type: 'decor', looks: BOTH, default: 'mix', when: ON,
      title: 'Decorations', options: [['mix', 'Mixed'], ['hat', 'Santa hat'], ['elf', 'Elf hat'], ['antlers', 'Antlers'], ['wreath', 'Wreath'],
        ['lights', 'Lights'], ['snow', 'Snow'], ['star', 'Star'], ['cane', 'Candy cane'], ['off', 'Off']] },
    // How often each decoration comes up in the mix; drawn and changed by the Decorations control.
    { key: 'christmas.mix', tab: 'christmas', type: 'mix', looks: BOTH, hidden: true,
      default: { hat: 'normal', elf: 'normal', antlers: 'normal', wreath: 'normal', lights: 'normal', snow: 'normal', star: 'normal', cane: 'normal' } },
    { key: 'christmas.supporters', tab: 'christmas', group: 'Players', type: 'switch', looks: BOTH, default: true, when: ON,
      title: 'Supporter banners', desc: 'Christmas banners and icons for Rhythia’s supporters.' },
    { key: 'christmas.title', tab: 'christmas', group: 'Players', type: 'switch', looks: EXODUS, default: true, when: ON,
      title: 'Festive title', desc: 'The way to Grandmaster in candy-cane stripes.' },
    { key: 'christmas.click', tab: 'christmas', group: 'Extras', type: 'pills', looks: BOTH, default: 'snow', when: ON,
      title: 'When you click', options: [['off', 'Off'], ['snow', 'Snowflakes'], ['sparkle', 'Sparkles']] },

    // Appearance
    { key: 'theme', tab: 'look', group: 'Colours', type: 'themes', looks: BOTH, default: 'reimagined',
      title: 'Theme', options: [['reimagined', 'Reimagined'], ['dark', 'Dark'], ['white', 'White']] },
    { key: 'exodus.style', tab: 'look', group: 'Colours', type: 'tiles', looks: EXODUS, default: 'lines',
      title: 'Exodus style', options: [['lines', 'Lines', 'Flat, calm', 'lines'], ['float', 'Floating', 'Raised panels', 'float']] },
    // How thick every line is in Lines (tools/exodus-assets/lines.css --rule-w), set by exodus/core/own-theme.js applyLook.
    { key: 'exodus.lineWidth', tab: 'look', group: 'Colours', type: 'pills', looks: EXODUS, default: 'medium', when: ['exodus.style', 'lines'],
      title: 'Line width', options: [['thin', 'Thin'], ['medium', 'Medium'], ['thick', 'Thick']] },
    // Exodus' text in any theme; an own theme with a font of its own uses that one (exodus/core/own-theme.js applyLook).
    // The fonts come with the extension (exodus/fonts/<id>-latin.woff2 and -latin-ext.woff2, each with its SIL Open
    // Font License), never from the web; this is their one list (shared/exodus-themes.js FONTS reads it).
    { key: 'exodus.font', tab: 'look', group: 'Text', type: 'fonts', looks: EXODUS, default: 'default',
      title: 'Font', desc: 'An own theme with a font of its own keeps it.',
      options: [['default', 'Default'], ['inter', 'Inter'], ['ibm-plex-sans', 'IBM Plex Sans'], ['space-grotesk', 'Space Grotesk'],
        ['atkinson-hyperlegible-next', 'Atkinson Hyperlegible'], ['jetbrains-mono', 'JetBrains Mono']] },
    { key: 'exodus.scoresView', tab: 'look', group: 'Layout', type: 'tiles', looks: EXODUS, default: 'list',
      title: 'Scores layout', desc: 'How a profile shows its scores first.', options: [['list', 'List', '', 'exoList'], ['grid', 'Grid', '', 'exoGrid'], ['compact', 'Compact', '', 'exoCompact']] },
    { key: 'exodus.homeVideo', tab: 'look', group: 'Motion', type: 'switch', looks: EXODUS, default: true,
      title: 'Moving background on Home', desc: 'Off saves battery and data.' },
    { key: 'options.appearance.dateFormat', tab: 'look', group: 'Formats', type: 'dates', looks: CLASSIC, default: 'yyyy-mm-dd',
      title: 'Date format', options: [['yyyy-mm-dd', 'YYYY-MM-DD'], ['dd-mm-yyyy', 'DD-MM-YYYY'], ['mm-dd-yyyy', 'MM-DD-YYYY']] },
    { key: 'popupSize', tab: 'look', group: 'Formats', type: 'pills', looks: BOTH, default: 'default',
      title: 'Popup size', options: [['default', 'Compact'], ['large', 'Spacious']] },
    // Sections: the popup's parts as sections, one open at a time, with fewer settings (popup.js SECTIONS). Tabs: the
    // four tabs the popup had before, with every setting.
    { key: 'popupLayout', tab: 'look', group: 'Formats', type: 'pills', looks: BOTH, default: 'sections',
      title: 'Popup layout', options: [['sections', 'Sections'], ['tabs', 'Tabs']] },

    // Companion (companions/): an event's companion, so it is in the event's tab and shows only while the event runs
    // (exodus/core/shell.js, legacy/content/features/companion/service.js).
    { key: 'modules.companion', tab: 'christmas', group: 'Companion', when: ON, type: 'switch', looks: BOTH, default: true,
      title: 'Companion on profiles', desc: 'Stands beside the profile picture. Click it to play, drag it anywhere.' },
    { key: 'companion.pet', tab: 'christmas', group: 'Companion', type: 'pets', looks: BOTH, default: 'lacuna', title: 'Who',
      when: ['modules.companion', true],
      options: [['lacuna', 'Lacuna', 'Plays carols'], ['cat', 'Cat', 'In a Santa hat'], ['cube', 'Rhythia Cube', 'Wrapped as a present']] },
    { key: 'companion.lacunaLook', tab: 'christmas', group: 'Companion', type: 'looks', looks: BOTH, default: 'xmas', title: 'Outfit', pet: 'lacuna',
      when: ['companion.pet', 'lacuna'], options: [['xmas', 'Christmas', 'Deck the Halls'], ['santa', 'Santa', 'We Wish You…'], ['reindeer', 'Reindeer', 'Jingle Bells']] },
    { key: 'companion.catPose', tab: 'christmas', group: 'Companion', type: 'pills', looks: BOTH, default: 'sit', title: 'Pose',
      when: ['companion.pet', 'cat'], options: [['sit', 'Sitting'], ['loaf', 'Loafing'], ['sway', 'Swaying']] },
    { key: 'companion.sound', tab: 'christmas', group: 'Companion', type: 'switch', looks: BOTH, default: true, when: ['modules.companion', true],
      title: 'Sounds', desc: 'Carols, the bell, purrs.',
      children: [{ key: 'companion.volume', type: 'range', looks: BOTH, default: 60, title: 'Volume', min: 0, max: 100 }] },

    // Privacy and data
    { key: 'data.syncMode', tab: 'data', group: 'Community history', type: 'source', looks: BOTH, default: 'hybrid',
      title: 'Where history comes from', options: [['local-only', 'This device', 'device'], ['hybrid', 'Both', 'both'], ['cloud-only', 'Community', 'cloud']],
      notes: {
        'local-only': 'Only what this browser saw. Nothing is sent to the community service. With Both, profiles also show the daily history of the top 5,000 players.',
        hybrid: 'Shared public history plus what this browser saw. Only public player and map IDs, Reimagined Search filters and a random number for this copy of Reimagined go to Reimagined’s history service.',
        'cloud-only': 'Shared public history only. Nothing new is saved on this device. Only public player and map IDs, Reimagined Search filters and a random number for this copy of Reimagined go to Reimagined’s history service.',
      } },
    // Read by shared/map-kinds-basic.js in both looks; online history's types always come first.
    { key: 'mapKindsOffline', tab: 'data', group: 'Community history', type: 'switch', looks: BOTH, default: false,
      title: 'Map types without online history', desc: 'Works out map types in this browser from Rhythia’s map files. Approximate and without Techs; online history is more exact.' },
    { key: 'data.telemetryEnabled', tab: 'data', group: 'Community history', type: 'switch', looks: BOTH, default: false,
      title: 'Report profile visits', desc: 'Sends only the public ID of each profile you open, so its history starts being kept. Like any website, the service sees your IP address.' },
    // What is saved in this browser, by kind, each with its size and a way to clear it (popup/popup.js storageCard).
    { key: 'storage', tab: 'data', group: 'On this device', type: 'storage', looks: BOTH, title: 'Storage' },
    { key: 'backup', tab: 'data', group: 'Backup', type: 'backup', looks: BOTH, title: 'Settings and themes' },
    { key: 'reset', tab: 'data', group: 'Start over', type: 'reset', looks: BOTH, title: 'Reset settings' },
  ];

  const walk = (list, fn) => list.forEach(s => { fn(s); if (s.children) walk(s.children, fn); });
  const find = key => { let hit = null; walk(SETTINGS, s => { if (s.key === key) hit = s; }); return hit; };

  // Exodus' own options (rhythiaxExodusOptions) and their defaults, from the exodus.* entries above (exodus.style has
  // its own key), so an option added there reaches the popup and Exodus alike.
  const EXODUS_DEFAULTS = {};
  walk(SETTINGS, s => { if (s.key.startsWith('exodus.') && !ROOT[s.key] && 'default' in s) EXODUS_DEFAULTS[s.key.slice(7)] = Array.isArray(s.default) ? [...s.default] : s.default; });

  // Read one value from a chrome.storage.local result, with the old names and shapes earlier versions left behind,
  // so the popup shows what each look uses.
  function read(store, key) {
    const s = find(key), def = s?.default;
    const [head, a, b] = key.split('.');
    if (key === 'theme') return ['reimagined', 'dark', 'white'].includes(store.rhythiaxTheme) ? store.rhythiaxTheme : 'reimagined';
    if (key === 'popupSize') return store.rhythiaxPopupSize === 'large' ? 'large' : 'default';
    if (key === 'popupLayout') return store.rhythiaxPopupLayout === 'tabs' ? 'tabs' : 'sections';
    if (key === 'look') return store.rhythiaxExodus === true ? 'exodus' : 'classic';
    if (key === 'exodus.style') return store.rhythiaxExodusStyle === 'float' ? 'float' : 'lines';
    if (key === 'mapKindsOffline') return store.rhythiaxMapKindsOffline === true;
    if (key === 'seasonPreview') return store.rhythiaxSeasonPreview === 'christmas';
    if (key === 'christmas.mix') {
      const v = store[CHRISTMAS_KEY]?.mix || {};
      return Object.fromEntries(Object.entries(def).map(([k, d]) => [k, ['normal', 'rare', 'off'].includes(v[k]) ? v[k] : d]));
    }
    if (head === 'christmas') {
      const v = store[CHRISTMAS_KEY]?.[a];
      return s?.options ? (s.options.some(o => o[0] === v) ? v : def) : typeof v === 'boolean' ? v : def;
    }
    if (head === 'modules') {
      const m = store.rhythiaxModules || {};
      if (a === 'statHistory') return m.statHistory !== false || m.rankingHistory !== false;
      return m[a] ?? def;
    }
    if (head === 'options') {
      const o = store.rhythiaxModuleOptions?.[a] || {};
      if (a === 'scoreCards' && b === 'modDisplay') return o.showModIcons === false && o.showModText !== false ? 'labels' : 'icons';
      // The card styles' names before 1.2.0, read as Classic reads them (score-cards/store.js normalizeVariant).
      if (a === 'scoreCards' && b === 'cardLayout') {
        const c = String(o.cardLayout || '').toLowerCase().trim();
        const v = ({ flagship: 'variant_a', eclipse: 'variant_b', glass_eclipse: 'variant_b', ribbon: 'variant_c', pro_ribbon: 'variant_c' })[c] || c;
        return ['variant_a', 'variant_b', 'variant_c', 'variant_d', 'variant_e', 'variant_f'].includes(v) ? v : def;
      }
      if (a === 'statHistory' && b === 'layout') return ['variant_a', 'variant_b'].includes(o.layout) ? o.layout : def;
      if (a === 'statHistory' && b === 'weeks') return ['calendar', 'months'].includes(o.weeks) ? o.weeks : def;
      if (a === 'advancedStats' && b === 'playstyleTab') return o.playstyleTab ?? o.playstyleDeck ?? def;
      // As Classic reads it (legacy/core/modules.js getDateFormat): the first of the two saved copies with a format
      // other than the default; one the popup does not offer (an early build's 'relative' or slashes) is no choice.
      if (a === 'appearance' && b === 'dateFormat') {
        const pick = v => { const f = String(v || '').toLowerCase().trim(); return f !== def && ['yyyy-mm-dd', 'dd-mm-yyyy', 'mm-dd-yyyy'].includes(f) ? f : ''; };
        return pick(o.dateFormat) || pick(store.rhythiaxModuleOptions?.scoreCards?.dateFormat) || def;
      }
      return o[b] ?? def;
    }
    if (head === 'data') return store.rhythiaxDataSettings?.[a] ?? def;
    if (head === 'companion') {
      const v = store[COMPANION_KEY]?.[a];
      if (s?.type === 'range') return Number.isFinite(v) ? Math.min(s.max, Math.max(s.min, v)) : def;
      if (s?.type === 'switch') return typeof v === 'boolean' ? v : def;
      return s?.options?.some(([k]) => k === v) ? v : def;
    }
    if (head === 'exodus') {
      const v = store[EXODUS_KEY]?.[a];
      if (a === 'pages') return Array.isArray(v) ? v.filter(p => PAGES.some(([k]) => k === p)) : [...def];
      return v ?? def;
    }
    return def;
  }

  // Exodus options with defaults filled in.
  const exodusOptions = store => Object.fromEntries(Object.keys(EXODUS_DEFAULTS).map(k => [k, read(store, `exodus.${k}`)]));

  // The companion settings with defaults filled in (the popup saves them as one object).
  const companionOptions = store => {
    const out = {};
    walk(SETTINGS, s => { if (s.key.startsWith('companion.')) out[s.key.slice(10)] = read(store, s.key); });
    return out;
  };

  return { ROOT, EXODUS_KEY, CHRISTMAS_KEY, COMPANION_KEY, SETTINGS, EXODUS_DEFAULTS, walk, find, read, exodusOptions, companionOptions };
})();
