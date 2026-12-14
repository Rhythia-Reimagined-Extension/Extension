// ==========================================================================
// Reimagined for Rhythia — Popup
// ==========================================================================
// Built from shared/settings/schema.js. Each row is one schema entry; the look switch at the top
// decides which entries show. Values are saved where Classic (legacy/) and Exodus read them.

(function () {
  'use strict';

  const X = RhythiaX.SettingsSchema;
  const TH = RhythiaX.ExodusThemes, CT = RhythiaX.ClassicThemes;
  // Own themes of the look in use: Exodus' (shared/exodus-themes.js) or Classic's (shared/classic-themes.js).
  const OWN = () => (look === 'exodus' ? TH : CT);
  // The history settings the popup shows and resets, with the defaults of shared/data/data-schema.js.
  const DATA_DEFAULTS = RhythiaX.DATA_DEFAULT_SETTINGS;
  const DEFAULT_DATA_SETTINGS = Object.fromEntries(['retentionDays', 'maxStorageMb', 'openDayMaxMb', 'inlineRankingReference', 'telemetryEnabled', 'syncMode', 'communityConsentVersion']
    .map(k => [k, DATA_DEFAULTS[k]]));
  // Stored history entries (shared/data/data-schema.js).
  const DATA_ENTRY_PREFIX = RhythiaX.DATA_STORAGE_ENTRY_PREFIX;
  // Exodus' saved home and leaderboard (exodus/core/data.js).
  const EXODUS_CACHES = ['rhythiaxExodusHome', 'rhythiaxExodusBoard'];
  // Exodus keeps each saved profile, page and player history under its own key (exodus/core/data.js).
  const EXODUS_CACHE_PREFIXES = ['rhythiaxExodusSnap:', 'rhythiaxExodusHist:', 'rhythiaxExodusPage:'];
  const STORE_KEYS = ['rhythiaxTheme', 'rhythiaxPopupSize', 'rhythiaxPopupLayout', 'rhythiaxMapKindsOffline', 'rhythiaxModules', 'rhythiaxModuleOptions',
    'rhythiaxDataSettings', 'rhythiax_connection_logs', 'rhythiaxExodus', 'rhythiaxExodusStyle', X.EXODUS_KEY, X.COMPANION_KEY, TH.LIST_KEY, TH.ACTIVE_KEY, CT.LIST_KEY, CT.ACTIVE_KEY,
    ...RhythiaX.Season.STORE_KEYS];
  // The event running now (seasonal/season.js): its tab and its themes show only while it runs.
  const season = () => RhythiaX.Season.current(store);
  // A development install (loaded from a folder) also shows the settings marked dev (the Christmas preview); any
  // install shows one while it is on, so a preview left on can always be turned off.
  let dev = false;

  const root = document.getElementById('popupRoot');
  const body = document.getElementById('body');
  root.inert = true;

  // What is saved, as stored, and every schema value read from it.
  let store = {};
  let V = {};
  let look = 'classic';
  // The popup opens on the tab it was closed on (kept in this browser only).
  const TAB_KEY = 'rhythiaxPopupTab';
  let tab = 'features';
  try { const t = localStorage.getItem(TAB_KEY); if (t && document.querySelector(`#tabs [data-tab="${CSS.escape(t)}"]`)) tab = t; } catch (_) {}
  // The Sections layout opens on the section it was closed on, the same way; '' is every section folded.
  const SECTION_KEY = 'rhythiaxPopupSection';
  let section = 'look';
  try { section = localStorage.getItem(SECTION_KEY) ?? section; } catch (_) {}
  // Opened as a browser tab (popup.html?tab=data, see pickFile): that tab (or section) first, the panel centred on the page.
  const PAGE_TAB = new URLSearchParams(location.search).get('tab');
  if ([...document.querySelectorAll('#tabs [data-tab]')].some(b => b.dataset.tab === PAGE_TAB)) { tab = PAGE_TAB; section = PAGE_TAB; document.body.dataset.page = 'tab'; }
  let logs = [];
  // Set while the background cannot use stored history and refuses history writes: 'damaged' (Repair can set the
  // damaged entries aside) or 'locked' (stored by a version this one does not know). Only the history settings
  // and the storage buttons are locked then; look, theme and feature switches save to storage directly.
  let dataLock = '';
  const LOCKED = ' disabled style="opacity:.5;cursor:default"';
  const lockedAttr = key => (dataLock && key.startsWith('data.') ? LOCKED : '');

  // ─── Icons ───
  // The history source tiles (shared/settings/schema.js data.syncMode) and the own-theme edit button.
  const I = {
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9z"/>',
    device: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    both: '<rect x="2" y="8" width="8" height="13" rx="1.5"/><path d="M14 17h5.5a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 10.6 9"/>',
    pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    // The Data tab: one for each kind of saved data, the backup and the reset.
    history: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    pages: '<path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    themes: '<path d="M12 3a9 9 0 0 0 0 18c1.1 0 1.8-.8 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
    visits: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    save: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
    load: '<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    // The sections of the Sections layout, and the arrow of a section's head.
    look: '<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.2"/><circle cx="12" cy="7.5" r="1.2"/><circle cx="15.5" cy="10" r="1.2"/>',
    tree: '<path d="M12 3l6 9h-3l4 6H5l4-6H6z"/><path d="M12 18v3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    list: '<path d="M4 6h16M4 12h10M4 18h13"/>',
    layout: '<rect x="3" y="4" width="18" height="16"/><path d="M3 9h18M9 9v11"/>',
    spark: '<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/>',
    db: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
    chev: '<path d="M9 5l7 7-7 7"/>',
  };
  const svg = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k] || ''}</svg>`;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const POLICY = 'https://shuriel.com/policies/reimagined/history/#privacy';

  // ─── Messages to open Rhythia tabs ───
  function notifyActiveTabs(message) {
    if (!chrome.tabs?.query) return;
    const sent = new Set();
    const send = tabs => {
      (tabs || []).forEach(t => {
        if (t?.id && !sent.has(t.id)) {
          sent.add(t.id);
          Promise.resolve(chrome.tabs.sendMessage(t.id, message)).catch(() => {});
        }
      });
    };
    Promise.resolve(chrome.tabs.query({ url: ['*://*.rhythia.com/*', '*://rhythia.com/*'] })).then(send).catch(() => {});
  }

  // ─── Reading ───
  // The one consent rule (shared/consent.js); without it the choice counts as not made.
  const hasCommunityConsent = () => RhythiaX.Consent?.given(store.rhythiaxDataSettings) === true;

  function readAll() {
    store.rhythiaxDataSettings = { ...DEFAULT_DATA_SETTINGS, ...(store.rhythiaxDataSettings || {}) };
    const next = {};
    X.walk(X.SETTINGS, s => { if ('default' in s || X.ROOT[s.key]) next[s.key] = X.read(store, s.key); });
    // An own Exodus theme carries its own style (see write()).
    const own = TH.active(store);
    if (own) next['exodus.style'] = own.style;
    // Until the community choice is made, history stays on this device and nothing is reported.
    if (!hasCommunityConsent()) { next['data.syncMode'] = 'local-only'; next['data.telemetryEnabled'] = false; }
    look = X.read(store, 'look');
    V = next;
  }

  async function loadState() {
    root.inert = true;
    try {
      const ready = await chrome.runtime.sendMessage({ type: 'rhythiax-data-ready' });
      if (!ready?.ok && !ready?.readOnly) throw new Error(ready?.error || 'Local data is not ready.');
      dataLock = ready.ok ? '' : ready.repairable ? 'damaged' : 'locked';
      store = await chrome.storage.local.get(STORE_KEYS);
      try { dev = (await chrome.management.getSelf()).installType === 'development'; } catch (_) {}
      logs = store.rhythiax_connection_logs || [];
      readAll();
      showDataLock();
      paintChrome();
      render();
      root.inert = false;
    } catch (err) {
      console.error('RhythiaX: Failed to load popup state:', err);
      const notice = document.getElementById('dataReadinessNotice');
      notice.hidden = false;
      notice.textContent = 'Local data could not be loaded, so settings are locked. Reopen the popup to retry.';
    }
  }

  function showDataLock() {
    const notice = document.getElementById('dataReadinessNotice');
    notice.hidden = !dataLock;
    if (!dataLock) return;
    notice.innerHTML = dataLock === 'damaged'
      ? '<span>Some saved profile history is damaged, so history is paused and its settings are locked. Repair sets the damaged profiles aside and keeps the rest.</span><button type="button" class="lnk" data-act="repair">Repair</button>'
      : '<span>Saved profile history could not be read by this version of the extension, so history is paused and its settings are locked. Updating the extension can fix this.</span>';
  }

  async function repairData(button) {
    button.disabled = true;
    try {
      const response = await chrome.runtime.sendMessage({ type: 'rhythiax-data-repair' });
      if (!response?.ok) throw new Error(response?.error || 'History could not be repaired.');
      await loadState();
      const n = response.quarantined;
      toast(n ? `History repaired: ${n} damaged ${n === 1 ? 'profile' : 'profiles'} set aside.` : 'History repaired.');
    } catch (err) {
      console.error('RhythiaX: history not repaired:', err);
      button.disabled = false;
      toast('History could not be repaired. Try again.');
    }
  }

  // Storage as it is, after a save that failed: write() may already have put the unsaved value in the cache.
  async function reloadStore() {
    try { store = await chrome.storage.local.get(STORE_KEYS); } catch (_) { return false; }
    readAll();
    return true;
  }

  // ─── Saving ───
  async function persistDataPatch(patch) {
    const response = await chrome.runtime.sendMessage({ type: 'rhythiax-storage-mutation', operation: 'data-settings-patch', payload: { patch } });
    if (!response?.ok) throw new Error(response?.error || 'Data settings could not be saved.');
    if (response.value) store.rhythiaxDataSettings = { ...DEFAULT_DATA_SETTINGS, ...response.value };
  }

  async function chooseCommunity(mode) {
    const choice = mode === 'local-only' ? 'local-only' : mode === 'cloud-only' ? 'cloud-no-reports' : 'hybrid-no-reports';
    const response = await chrome.runtime.sendMessage({ type: 'rhythiax-community-consent', choice });
    if (!response?.ok) throw new Error('Community settings could not be saved.');
    store.rhythiaxDataSettings = { ...DEFAULT_DATA_SETTINGS, ...response.value };
    notifyActiveTabs({ type: 'rhythiax-history-settings' });
  }

  // The storage values one setting changes, worked out over vals (the popup's store, or Load a file's copy of
  // storage), which takes them too. The history settings go through the background, and an own theme's style into
  // the theme, in write().
  function patchFor(vals, key, value) {
    const [head, a, b] = key.split('.');
    let next = null;
    // A built-in theme replaces an own theme of the look in use.
    if (key === 'theme') next = { rhythiaxTheme: value, [OWN().ACTIVE_KEY]: '' };
    else if (key === 'popupSize') next = { rhythiaxPopupSize: value };
    else if (key === 'popupLayout') next = { rhythiaxPopupLayout: value };
    else if (key === 'mapKindsOffline') next = { rhythiaxMapKindsOffline: value === true };
    else if (key === 'seasonPreview') next = { rhythiaxSeasonPreview: value === true ? 'christmas' : '' };
    else if (head === 'christmas') {
      next = { [X.CHRISTMAS_KEY]: { ...(vals[X.CHRISTMAS_KEY] || {}), [a]: value } };
      // Switching the event on or off is this season's answer, as the card's buttons are: the page's card is not shown
      // after it, and a Turn off is not undone when the season starts (seasonal/christmas/christmas.js newSeason).
      const S = RhythiaX.Season, id = a === 'on' && S?.current(vals);
      if (id) next[S.NOTICE_KEY] = S.seasonTag(id);
    }
    else if (head === 'companion') next = { [X.COMPANION_KEY]: { ...X.companionOptions(vals), [a]: value } };
    else if (key === 'look') next = { rhythiaxExodus: value === 'exodus' };
    else if (key === 'exodus.style') next = { rhythiaxExodusStyle: value };
    else if (head === 'modules') {
      const modules = { ...(vals.rhythiaxModules || {}) };
      if (a === 'statHistory') { modules.statHistory = value; modules.rankingHistory = value; } else modules[a] = value;
      next = { rhythiaxModules: modules };
    } else if (head === 'options') {
      const options = JSON.parse(JSON.stringify(vals.rhythiaxModuleOptions || {}));
      const mod = options[a] = options[a] || {};
      if (a === 'scoreCards' && b === 'modDisplay') { mod.showModIcons = value === 'icons'; mod.showModText = value !== 'icons'; }
      else if (a === 'appearance' && b === 'dateFormat') { mod.dateFormat = value; options.scoreCards = { ...(options.scoreCards || {}), dateFormat: value }; }
      else mod[b] = value;
      if (a === 'advancedStats') delete mod.playstyleDeck;
      next = { rhythiaxModuleOptions: options };
    } else if (head === 'exodus') next = { [X.EXODUS_KEY]: { ...(vals[X.EXODUS_KEY] || {}), [a]: value } };
    if (next) Object.assign(vals, next);
    return next;
  }

  // Open Classic tabs follow rhythiaxModules and rhythiaxModuleOptions through storage.onChanged
  // (legacy/core/modules.js), so module and option changes send no message.
  async function write(key, value) {
    const [head, a] = key.split('.');
    if (head === 'data') {
      if (a === 'syncMode' && !hasCommunityConsent()) await chooseCommunity(value);
      else await persistDataPatch({ [a]: value });
      return;
    }
    // With an own theme in use the style is the theme's own, the one its editor shows, so it is written there.
    const own = key === 'exodus.style' && TH.active(store);
    if (own) {
      const got = await chrome.storage.local.get([TH.LIST_KEY]);
      const list = TH.list(got).map(t => (t.id === own.id ? { ...t, style: value } : t));
      store[TH.LIST_KEY] = list;
      await chrome.storage.local.set({ [TH.LIST_KEY]: list });
      return;
    }
    const next = patchFor(store, key, value);
    if (!next) return;
    await chrome.storage.local.set(next);
    if (key === 'theme') {
      notifyActiveTabs({ type: 'rhythiax-theme', theme: value });
      notifyActiveTabs({ type: 'rhythiax-theme-changed', theme: value });
    }
  }

  async function set(key, value) {
    const before = V[key];
    V[key] = value;
    try {
      await write(key, value);
      readAll();
    } catch (err) {
      console.error('RhythiaX: setting not saved', key, err);
      if (!await reloadStore()) V[key] = before;
      toast('Setting not saved. Try again.');
      render(false);
      return false;
    }
    return true;
  }

  // ─── Small drawings of each variant ───
  // Drawn from the real pages: the same columns, colours and proportions, two or three rows each.
  // Classes (popup.css): t text, m muted text, g grade green, r misses red, b RP blue, a accent,
  // art map art, fade map art that fades in from the left, card a row's frame, bx a boxed value, gb the boxed grade.
  const R = (x, y, w, h, c, rx = 0.8) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" class="${c}"/>`;
  const rows = (ys, fn) => ys.map(fn).join('');
  // A grade letter, centred on x; the third row of a list shows an S like most profiles have.
  const G = (x, y, size, letter = 'A') => `<text x="${x}" y="${y}" font-size="${size}" class="${letter === 'S' ? 'gs' : 'gt'}">${letter}</text>`;
  const third = i => (i === 2 ? 'S' : 'A');
  const box = (x, y, w, h, val) => R(x, y, w, h, 'bx', 1) + R(x + 1.6, y + 1.5, w - 4, 1.1, 'm') + R(x + 1.6, y + h - 3.3, w - 3.5, 1.7, val);
  const ART = {
    // A: large grade in its own column, green edge, four boxed values, map art on the right.
    cardA: R(1, 3, 94, 38, 'card', 3) + R(60, 3, 35, 38, 'fade', 3) + R(1.3, 3.3, 13, 37.4, 'col', 2.8) + R(14.3, 5, 0.7, 34, 'g', 0)
      + G(7.8, 26, 12) + R(18, 8, 30, 2.8, 't') + R(18, 13.5, 21, 1.6, 'm') + R(18, 17.5, 5, 4, 'bx', 0.8)
      + box(18, 27, 10, 8, 'g') + box(30, 27, 10, 8, 't') + box(42, 27, 8, 8, 'r') + box(52, 27, 13, 8, 'a') + R(88, 5.5, 4.5, 4.5, 'bx', 1),
    // B: square map art with the grade on it, boxed values on the right.
    cardB: rows([3, 23], y => R(1, y, 94, 18, 'card', 2.5) + R(3.5, y + 2.5, 13, 13, 'art', 1.5) + R(12, y + 1.6, 5.5, 5, 'gb', 1) + G(14.75, y + 5.5, 4)
      + R(20, y + 3.5, 26, 2.4, 't') + R(20, y + 8, 18, 1.4, 'm') + R(20, y + 11.5, 4, 3.6, 'bx', 0.7)
      + box(51, y + 4.5, 8, 8, 'g') + box(60.5, y + 4.5, 9, 8, 't') + box(71, y + 4.5, 7, 8, 'r') + box(79.5, y + 4.5, 8, 8, 'a') + R(89.5, y + 6.5, 3.5, 4.5, 'bx', 0.8)),
    // C: rank, a boxed grade and the same boxed values, no map art.
    cardC: rows([3, 23], y => R(1, y, 94, 18, 'card', 2.5) + R(3.5, y + 8, 2.5, 1.6, 'm') + R(8, y + 4.5, 8, 9, 'gb', 1.2) + G(12, y + 11.4, 6.5)
      + R(19.5, y + 3.5, 26, 2.4, 't') + R(19.5, y + 8, 18, 1.4, 'm') + R(19.5, y + 11.5, 4, 3.6, 'bx', 0.7)
      + box(51, y + 4.5, 8, 8, 'g') + box(60.5, y + 4.5, 9, 8, 't') + box(71, y + 4.5, 7, 8, 'r') + box(79.5, y + 4.5, 8, 8, 'a') + R(89.5, y + 6.5, 3.5, 4.5, 'bx', 0.8)),
    // D: Rhythia's own row: a grey edge, grade and accuracy on a plate, small map art, then speed, misses in a red box,
    // weighted RP into RP, and the actions.
    cardD: rows([2, 16, 30], (y, i) => R(1, y, 94, 12, 'card', 2) + R(1, y, 1.3, 12, 'm', 0.6) + R(2.6, y + 1.5, 16.5, 9, 'bx', 1) + G(5.6, y + 7.7, 4.4, third(i))
      + R(8.6, y + 4.8, 8.5, 2.4, 't') + R(22, y + 2, 8, 8, 'art', 1) + R(33, y + 3, 22, 2.2, 't') + R(33, y + 7, 15, 1.4, 'm')
      + R(58, y + 3, 6, 6, 'bx', 0.8) + R(66, y + 3, 6, 6, 'bx', 0.8) + R(67.5, y + 6.4, 3, 1.4, 'r') + R(74, y + 3, 7, 6, 'bx', 0.8) + R(75.5, y + 6.4, 4, 1.4, 't')
      + R(81.6, y + 3, 7, 6, 'bx', 0.8) + R(83, y + 4.2, 4, 1.2, 'b') + R(83, y + 6.6, 4, 1.4, 't') + R(90.5, y + 5.2, 2.6, 1.6, 'm')),
    // E: map art behind the row, large grade, accuracy · misses · hits on one line, RP on the right.
    cardE: rows([2, 16, 30], (y, i) => R(1, y, 94, 12, 'card', 2) + R(38, y, 57, 12, 'fade', 2) + R(1, y, 1.3, 12, 'g', 0.6) + G(6.5, y + 8.8, 7, third(i))
      + R(12, y + 2.3, 27, 2.3, 't') + R(12, y + 5.8, 17, 1.3, 'm') + R(12, y + 8.6, 6, 1.6, 'g') + R(20, y + 8.6, 7, 1.6, 'r') + R(29, y + 8.6, 11, 1.6, 'm')
      + R(70, y + 4, 4.5, 4.5, 'bx', 0.8) + R(78, y + 2.6, 11, 2.8, 't') + R(78, y + 7, 11, 1.3, 'm')),
    // F: one table with a header row.
    cardF: R(1, 2, 94, 40, 'card', 2.5) + R(4, 5.5, 2, 1.4, 'm') + R(9, 5.5, 7, 1.4, 'm') + R(48, 5.5, 7, 1.4, 'm') + R(59, 5.5, 4, 1.4, 'm') + R(66, 5.5, 4, 1.4, 'm')
      + R(73, 5.5, 3.5, 1.4, 'm') + R(80, 5.5, 3, 1.4, 'm') + R(86, 5.5, 6, 1.4, 'm') + R(3, 9, 90, 0.4, 'm', 0)
      + rows([11.5, 21, 30.5], (y, i) => R(4, y + 3, 1.6, 1.8, 'm') + R(8, y + 1, 6.5, 6.5, 'art', 1) + R(16.5, y + 1.5, 22, 1.9, 't') + R(16.5, y + 4.8, 14, 1.2, 'm')
        + G(46, y + 5.1, 3, third(i)) + R(48.5, y + 3, 7, 2, 't') + R(59.5, y + 3, 3, 2, 'r') + R(66, y + 2.2, 3.6, 3.4, 'bx', 0.6) + R(72.5, y + 3, 5, 2, 'm')
        + R(80, y + 3, 4, 2, 'b') + R(86, y + 3, 6, 2, 'm') + (y < 30 ? R(3, y + 9.2, 90, 0.3, 'm', 0) : '')),
    // Statistics A: values on top, the history as a table.
    tables: rows([3, 21, 39, 57, 75], x => R(x, 3, 10, 1.2, 'm') + R(x, 6, 12, 2.6, 't')) + R(1, 13, 94, 29, 'card', 2)
      + R(4, 16.5, 8, 1.3, 'm') + R(30, 16.5, 9, 1.3, 'm') + R(52, 16.5, 9, 1.3, 'm') + R(74, 16.5, 9, 1.3, 'm') + R(1.5, 19.5, 93, 0.4, 'm', 0)
      + rows([22.5, 29, 35.5], y => R(4, y, 10, 1.8, 't') + R(30, y, 12, 1.8, 't') + R(43.5, y, 4, 1.8, 'g') + R(52, y, 9, 1.8, 't') + R(74, y, 10, 1.8, 't') + (y < 35 ? R(1.5, y + 4.4, 93, 0.3, 'm', 0) : '')),
    // Statistics B: values on top, one picked, and its chart.
    chart: R(1.5, 1.5, 17, 10.5, 'pick', 1.5) + rows([3, 21, 39, 57, 75], x => R(x + 0.5, 3, 10, 1.2, 'm') + R(x + 0.5, 5.6, 12, 2.6, 't') + R(x + 0.5, 9.4, 8, 1.2, x === 3 ? 'g' : 'm'))
      + '<path class="aarea" d="M4 40 L4 37 L22 35 L30 35 L34 28 L48 27 L54 21 L62 19 L94 18 L94 40 Z"/><path class="aline" d="M4 37 L22 35 L30 35 L34 28 L48 27 L54 21 L62 19 L94 18"/>'
      + R(4, 41.4, 90, 0.4, 'm', 0),
    // Statistics B's weeks as a calendar: a month a row, its weeks side by side, the month's total on the right.
    weeksCalendar: rows([3, 17, 31], (y, i) => R(2, y + 4, 9, 2, 't') + rows([15, 30, 45, 60, 75], (x, n) => R(x - 2, y, 0.3, 11, 'm', 0)
      + (i === 0 && n > 1 ? R(x, y + 1.5, 8, 1.2, 'm') : R(x, y + 1.5, 8, 1.2, 'm') + R(x, y + 4.5, 6, 2.2, (n + i) % 3 ? 'g' : 'r') + R(x, y + 8.2, 9, 1.2, 'm')))
      + R(88, y + 3.5, 5, 2.2, i === 1 ? 'r' : 'g') + R(86, y + 7, 7, 1.2, 'm') + (y < 31 ? R(1, y + 12.5, 94, 0.3, 'm', 0) : '')),
    // Statistics B's weeks as months: a row a month with the maps played as a bar, the value and the change.
    weeksMonths: R(3, 3, 9, 1.2, 'm') + R(28, 3, 12, 1.2, 'm') + R(70, 3, 10, 1.2, 'm') + R(86, 3, 7, 1.2, 'm')
      + rows([10, 18, 26, 34], (y, i) => R(3, y, 14, 2, 't') + R(28, y + 0.4, 34, 1.2, 'm') + R(28, y + 0.4, [32, 22, 6, 14][i], 1.2, 'b') + R(71, y, 9, 2, 't')
        + R(86, y, 7, 2, i === 1 ? 'r' : 'g') + (y < 34 ? R(1, y + 4.6, 94, 0.3, 'm', 0) : '')),
    // Exodus profile scores as a list.
    exoList: rows([2, 16, 30], (y, i) => R(2, y + 5.5, 2, 2, 'm', 0.3) + R(7, y + 2, 9, 9, 'art', 1.2) + R(19, y + 3, 27, 2.4, 't') + R(19, y + 7.6, 3, 3, 'bx', 0.5)
      + R(24, y + 8.4, 14, 1.4, 'm') + G(56.6, y + 9, 6.5, third(i)) + R(62, y + 5.5, 7, 2.2, 't') + R(72, y + 5.5, 4, 2.2, 'r') + R(79, y + 5.5, 4.5, 2.2, 't')
      + R(87, y + 4.3, 5, 2.4, 'a') + R(87.5, y + 8, 4, 1.2, 'm') + (y < 30 ? R(1, y + 13.6, 94, 0.4, 'm', 0) : '')),
    // Exodus profile scores as a grid of cards.
    exoGrid: rows([1, 33, 65], x => R(x, 2, 30, 40, 'card', 2.5) + R(x + 0.3, 2.3, 29.4, 17, 'art', 2.3) + R(x + 2, 4, 3.6, 2.8, 'tag', 0.6) + R(x + 21, 4, 4.5, 3.6, 'gb', 0.8) + G(x + 23.25, 6.9, 3)
      + R(x + 3, 23, 22, 2.2, 't') + R(x + 3, 27.4, 14, 1.4, 'm')
      + R(x + 3, 33.5, 6, 1.1, 'm') + R(x + 3, 36.5, 6.5, 2.2, 't') + R(x + 12, 33.5, 5, 1.1, 'm') + R(x + 12, 36.5, 4, 2.2, 'r') + R(x + 21, 33.5, 6, 1.1, 'm') + R(x + 21, 36.5, 5, 2.2, 'a')),
    // Exodus profile scores as compact rows, one line a score.
    exoCompact: rows([2.5, 9, 15.5, 22, 28.5, 35], (y, i) => R(2, y + 1.6, 1.6, 1.6, 'm', 0.3) + G(7.2, y + 4, 4, third(i)) + R(10.5, y, 4.6, 4.6, 'art', 0.6)
      + R(17.5, y + 1.3, 22, 2, 't') + R(42, y + 1.5, 8, 1.4, 'm') + R(53, y + 0.8, 3, 3, 'bx', 0.5) + R(61, y + 1.3, 7, 2, 't') + R(70.5, y + 1.3, 3.5, 2, 'r')
      + R(76, y + 1.3, 4.5, 2, 't') + R(82.5, y + 1.3, 4.5, 2, 'a') + R(89, y + 1.5, 5, 1.4, 'm') + (y < 35 ? R(1, y + 5.8, 94, 0.3, 'm', 0) : '')),
    // Exodus style Lines: no panels, sections split by rules, grid cells share their lines.
    lines: R(2, 3, 20, 2.6, 't') + '<path class="aarea" d="M2 19 L2 16 L22 15 L30 10 L52 9 L94 8.5 L94 19 Z"/><path class="aline" d="M2 16 L22 15 L30 10 L52 9 L94 8.5"/>'
      + R(1, 21.5, 94, 0.5, 'm', 0) + R(2, 24.5, 12, 1.8, 't') + '<path class="grid" d="M2 28.5h55M2 35h55M2 41.5h55M2 28.5v13M10 28.5v13M18 28.5v13M26 28.5v13M34 28.5v13M42 28.5v13M50 28.5v13M57 28.5v13"/>'
      + R(26.3, 28.8, 7.4, 6, 'hot', 0) + R(34.3, 28.8, 7.4, 6, 'hot2', 0) + R(61, 22, 0.5, 21, 'm', 0) + R(65, 25, 16, 2.2, 't') + R(65, 30.5, 8, 1.2, 'm') + R(65, 33, 10, 2, 't') + R(79, 30.5, 8, 1.2, 'm') + R(79, 33, 10, 2, 't'),
    // Exodus style Floating: raised panels with space between them, separate rounded cells.
    float: R(1, 1, 94, 19, 'panel', 3) + R(4, 4, 18, 2.4, 't') + '<path class="aarea" d="M4 18 L4 16 L22 15 L30 11 L52 10 L92 9.5 L92 18 Z"/><path class="aline" d="M4 16 L22 15 L30 11 L52 10 L92 9.5"/>'
      + R(1, 23, 61, 20, 'panel', 3) + R(4, 25.5, 11, 1.8, 't') + rows([4, 12, 20, 28, 36, 44, 52], x => R(x, 29.5, 6.5, 5.5, x === 28 ? 'hot' : x === 36 ? 'hot2' : 'cell', 1) + R(x, 36.5, 6.5, 5.5, 'cell', 1))
      + R(65, 23, 30, 20, 'panel', 3) + R(68, 26, 16, 2.2, 't') + R(68, 31.5, 8, 1.2, 'm') + R(68, 34, 10, 2, 't') + R(81, 31.5, 8, 1.2, 'm') + R(81, 34, 10, 2, 't'),
  };
  // Exodus' Title look: the way to Grandmaster in the title colours, filled as far as a Candidate Grandmaster.
  const LEG = [[0, 11.7, '#7ED54F'], [11.7, 19.5, '#04A0B6'], [19.5, 39, '#C26F38'], [39, 78, '#B6463A'], [78, 85, '#A35BC0']];
  const loopArt = shape => LEG.map(([a, b, c]) => shape(`fill="none" stroke="${c}" stroke-width="3.2" stroke-dasharray="${b - a - 0.6} 100" stroke-dashoffset="${-a}"`)).join('');
  const goalLines = R(48, 9, 22, 2.8, 't') + R(48, 14, 15, 1.6, 'm') + R(48, 22, 11, 1.3, 'm') + R(48, 25.5, 19, 3.4, 'a') + R(48, 33.5, 40, 1.4, 'm');
  ART.tRoad = `<g transform="rotate(-16 23 22)"><rect x="9" y="8" width="28" height="28" rx="9" pathLength="100" class="tbed"/>${loopArt(a => `<rect x="9" y="8" width="28" height="28" rx="9" pathLength="100" ${a}/>`)}</g>`
    + R(19.5, 18.5, 7, 7, 'tag', 2) + goalLines;
  ART.tRing = `<g transform="rotate(-90 23 22)"><circle cx="23" cy="22" r="14" pathLength="100" class="tbed"/>${loopArt(a => `<circle cx="23" cy="22" r="14" pathLength="100" ${a}/>`)}</g>`
    + R(19.5, 18.5, 7, 7, 'tag', 2) + goalLines;
  ART.tTrack = R(4, 5, 6, 6, 'tag', 1.5) + R(13, 5.4, 18, 2.6, 't') + R(13, 9.2, 12, 1.4, 'm') + R(70, 4.6, 12, 1.3, 'm') + R(70, 7.6, 22, 3.2, 'a')
    + LEG.map(([a, b, c], k) => { const x0 = 4 + a * 0.88, x1 = 4 + b * 0.88; return `<rect x="${x0}" y="28" width="${(4 + LEG[k][1] * 0.88) - x0 - 0.6}" height="2.6" rx="1.3" class="tbedr"/>`
      + `<rect x="${x0}" y="28" width="${Math.max(0, x1 - x0 - 0.6)}" height="2.6" rx="1.3" fill="${c}"/>`
      + `<line x1="${x0 + (k ? 0 : 2)}" y1="21.5" x2="${x0 + (k ? 0 : 2)}" y2="26.5" class="tstem"/><circle cx="${x0 + (k ? 0 : 2)}" cy="19" r="2.3" fill="${c}"/>`; }).join('')
    + `<rect x="${4 + 85 * 0.88}" y="28" width="${100 * 0.88 - 85 * 0.88}" height="2.6" rx="1.3" class="tbedr"/><line x1="90" y1="21.5" x2="90" y2="26.5" class="tstem"/><circle cx="90" cy="19" r="2.3" class="tnode"/>`
    + `<circle cx="${4 + 85 * 0.88}" cy="29.3" r="2.2" fill="#fff" stroke="#A35BC0" stroke-width="1"/>` + R(32, 37, 32, 1.4, 'm');
  const drawing = k => ART[k] ? `<svg class="art-svg" viewBox="0 0 96 44" aria-hidden="true">${ART[k]}</svg>` : '';

  // ─── Rendering ───
  // A setting with `when` shows only while that setting has that value and shows itself (the companion's options go with
  // Christmas effects).
  const fits = s => s.looks.includes(look) && (!s.dev || dev || V[s.key] === true) && (!s.when || (V[s.when[0]] === s.when[1] && fits(X.find(s.when[0]))));
  // Settings other settings show or hide (when), a module's options too: changing one draws the tab again.
  const shapes = key => { let hit = false; X.walk(X.SETTINGS, s => { hit = hit || s.when?.[0] === key; }); return hit; };
  // ─── The Sections layout ───
  // The popup's parts as sections, one open at a time with its own scroll; their heads stay where they are and say
  // what is set. Fewer settings than Tabs: the ones in HIDE stay saved and keep working, and Tabs shows them (Popup
  // layout). A few are drawn together: Snow on panels under Snow, the festive title with the supporters' banners,
  // Easter eggs' How often in one choice with Off, the companion's switch as None among the companions and its sounds
  // as the volume (all the way down is off).
  const sectionsOn = () => V.popupLayout !== 'tabs';
  const SECTIONS = [
    { id: 'look', name: 'Look', icon: 'look', keys: ['theme', 'exodus.style', 'exodus.font', 'exodus.scoresView', 'options.scoreCards.playerView', 'exodus.homeVideo', 'popupLayout'] },
    { id: 'christmas', name: 'Christmas', icon: 'tree', event: 'christmas', keys: ['christmas.on', 'christmas.snow', 'christmas.scene', 'christmas.lights', 'christmas.decor',
      'christmas.supporters', 'christmas.click', '|Companion', 'companion.pet', 'companion.lacunaLook', 'companion.catPose', 'companion.volume'] },
    { id: 'profiles', name: 'Profiles', icon: 'user', keys: ['modules.playerCompare', 'modules.statHistory', 'modules.titleProgression', 'modules.advancedStats', 'modules.friendsList'] },
    { id: 'scores', name: 'Scores and maps', icon: 'list', keys: ['modules.scoreCards', 'modules.nearRank', 'modules.mapSearch'] },
    { id: 'pages', name: 'Pages', icon: 'layout', keys: ['exodus.pages', 'exodus.search', 'exodus.events'] },
    { id: 'extras', name: 'Extras', icon: 'spark', keys: ['modules.easterEggs', 'atlasBridge', 'seasonPreview'] },
    { id: 'data', name: 'Data', icon: 'db', keys: ['data.syncMode', 'mapKindsOffline', 'data.telemetryEnabled', 'storage', 'backup', 'reset'] },
  ];
  // Options of a module the Sections layout leaves out (Scores view moves to Look as its own row).
  const HIDE = new Set(['options.titleProgression.showProgression', 'options.titleProgression.showHistory', 'options.advancedStats.playstyleTab',
    'options.advancedStats.scoutingSummary', 'options.scoreCards.modDisplay',
    'options.scoreCards.cardBackgrounds', 'options.scoreCards.playerView', 'exodus.chart', 'data.inlineRankingReference', 'options.easterEggs.frequency']);
  // The companions and their sounds show with Christmas effects whether the companion is on or not: None is one of them.
  // Their sounds show once one is chosen.
  const shown = s => (sectionsOn() && (s.key === 'companion.pet' || s.key === 'companion.volume')
    ? s.looks.includes(look) && fits(X.find('modules.companion')) && (s.key === 'companion.pet' || V['modules.companion'] === true) : fits(s));

  // Controls that take the full width under their title instead of sitting on the right.
  const BLOCK = ['tiles', 'themes', 'dates', 'checks', 'source', 'scene', 'decor', 'pets', 'looks', 'fonts'];
  const THEMES = { reimagined: ['#0f0a18', '#c084fc', '#2a1f42'], dark: ['#0b0c0f', '#60a5fa', '#23272f'], white: ['#f4f5f8', '#7c3aed', '#dfe3ea'] };

  function exampleDate(format) {
    const d = new Date(), p = n => String(n).padStart(2, '0');
    const parts = { yyyy: d.getFullYear(), mm: p(d.getMonth() + 1), dd: p(d.getDate()) };
    return format.split('-').map(k => parts[k]).join('-');
  }

  // The fonts' Latin files, added once; the browser loads each when its name is drawn.
  let facesAdded = false;
  function fontFaces() {
    if (facesAdded) return;
    facesAdded = true;
    const css = Object.entries(RhythiaX.ExodusThemes.FONTS).map(([id, name]) => `@font-face{font-family:'Reimagined ${name}';font-weight:100 900;src:url('../exodus/fonts/${id}-latin.woff2') format('woff2')}`);
    document.head.insertAdjacentHTML('beforeend', `<style>${css.join('')}</style>`);
  }

  function control(s) {
    const v = V[s.key];
    const lock = lockedAttr(s.key);
    const pressed = (k, inner, cls = '', attrs = '') => `<button type="button" class="${cls}" aria-pressed="${v === k}" data-set="${s.key}" data-val="${k}"${lock}${attrs}>${inner}</button>`;
    const label = esc(s.title);
    if (s.type === 'switch') return `<button class="sw" type="button" role="switch" aria-checked="${v === true}" aria-label="${label}" data-set="${s.key}"${lock}></button>`;
    if (s.type === 'pills') return `<div class="seg" role="group" aria-label="${label}">${s.options.map(([k, l]) => pressed(k, esc(l))).join('')}</div>`;
    // Each font is named in itself, from the files Exodus uses (exodus/fonts/, shared/settings/schema.js exodus.font).
    if (s.type === 'fonts') { fontFaces(); return `<div class="seg fonts" role="group" aria-label="${label}">${s.options.map(([k, l]) =>
      pressed(k, esc(l), '', k === 'default' ? '' : ` style="font-family:'Reimagined ${esc(l)}'"`)).join('')}</div>`; }
    if (s.type === 'dates') return `<div class="seg dates" role="group" aria-label="${label}">${s.options.map(([k, l]) => pressed(k, `${exampleDate(k)}<small>${esc(l)}</small>`)).join('')}</div>`;
    if (s.type === 'tiles') return `<div class="tiles n${s.options.length}" role="group" aria-label="${label}">${s.options.map(([k, l, name, art]) =>
      pressed(k, `${drawing(art)}<span><b>${esc(l)}</b>${name ? ` ${esc(name)}` : ''}</span>`, 'tile')).join('')}</div>`;
    if (s.type === 'themes') {
      const own = OWN().active(store);
      const built = `<div class="tiles n3" role="group" aria-label="${label}">${s.options.map(([k, l]) => {
        const [bg, accent, line] = THEMES[k];
        const tile = pressed(k, `<i class="pv" style="--pv-bg:${bg};--pv-a:${accent};--pv-l:${line}"><i></i><i></i><i></i></i><span><b>${esc(l)}</b></span>`, 'tile theme');
        return own ? tile.replace('aria-pressed="true"', 'aria-pressed="false"') : tile;
      }).join('')}</div>`;
      return themeGroups([['built', 'Built-in', built], ['christmas', 'Christmas', seasonThemes()], ['own', 'Yours', ownThemes()]]);
    }
    if (s.type === 'scene') return `<div class="tiles n4" role="group" aria-label="${label}">${s.options.map(([k, l]) => pressed(k, `${sceneArt(k)}<span><b>${esc(l)}</b></span>`, 'tile xm')).join('')}</div>`;
    if (s.type === 'decor') return decorControl(s, v);
    if (s.type === 'source') return `<div class="tiles n3" role="group" aria-label="${label}">${s.options.map(([k, l, icon]) => pressed(k, `${svg(icon)}<span><b>${esc(l)}</b></span>`, 'tile src')).join('')}</div>`;
    if (s.type === 'checks') return `<div class="cks two" role="group" aria-label="${label}">${s.options.map(([k, l]) => checkbox(s.key, k, l, v.includes(k))).join('')}</div>`;
    // The companion chosen, moving (click it to play), and a tile with a still drawing of each one.
    if (s.type === 'pets') {
      const none = sectionsOn(), on = !none || V['modules.companion'] === true;
      const tiles = s.options.map(([k, l, what]) => pressed(k, `<i class="pet-pv" data-pet-pv="${k}"></i><span><b>${esc(l)}</b><small>${esc(what)}</small></span>`, 'tile pet'));
      if (none) tiles.push(`<button type="button" class="tile pet" aria-pressed="${!on}" data-pet-none><i class="pet-pv pet-none"></i><span><b>None</b><small>No companion</small></span></button>`);
      return (on ? `<div class="pet-stage" data-pet-stage><span class="pet-say"></span><span class="pet-hint">Click to play</span>
      <button class="btn mini pet-home" type="button" data-act="pet-home" title="Back beside the profile picture, in both looks">Reset position</button></div>` : '')
        + `<div class="tiles n${tiles.length}" role="group" aria-label="${label}">${(on ? tiles : tiles.map(t => t.replace(/aria-pressed="true"(?![^>]*data-pet-none)/, 'aria-pressed="false"'))).join('')}</div>`;
    }
    // A still drawing of each look of one companion (s.pet), with that look as its option.
    if (s.type === 'looks') return `<div class="tiles n4" role="group" aria-label="${label}">${s.options.map(([k, l, what]) => pressed(k, `<i class="pet-pv" data-pet-pv="${s.pet}" data-pet-opt="${s.key.slice(10)}" data-pet-val="${k}"></i><span><b>${esc(l)}</b><small>${esc(what)}</small></span>`, 'tile pet')).join('')}</div>`;
    if (s.type === 'range') return `<label class="range"><input type="range" min="${s.min}" max="${s.max}" step="5" value="${v}" data-range="${s.key}" aria-label="${label}"><output>${v}%</output></label>`;
    return '';
  }

  // ─── Christmas: the scenery and decoration pickers ───
  // A small drawing of each scenery (seasonal/christmas/scene.js draws the real one), from seasonal/christmas/art.js.
  const XA = () => RhythiaX.ChristmasArt;
  const PINE = { hi: '#3f8a64', mid: '#2c6a4d', lo: '#18402f', snow: '#ffffff', snowEdge: '#c3d1e0', trunk: '#5a4030' };
  const sub = (x, y, w, h, view, body) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${view}">${body}</svg>`;
  const pine = (x, y, h, dress) => sub(x, y, h * 0.6, h, '0 -6 120 206', XA().tree(PINE, `p${x}${y}`).svg + (dress ? XA().baubles(`b${x}${y}`) : '')
    + `<g transform="translate(60 6)">${XA().goldDefs(`g${x}${y}`)}${XA().starBody(0, 0, 10, `g${x}${y}`)}</g>`);
  const gift = (x, y, w, wrap) => sub(x, y, w, w * 44 / 56, '4 18 56 44', XA().present(wrap));
  const cane = (x, y, h) => sub(x, y, h * 40 / 116, h, '0 0 40 116', RhythiaX.ChristmasDecor.caneShape(30, 14, 112, 9, undefined, 8));
  const ground = '<path d="M0 44 V38 C16 33 30 35 48 37 C66 39 80 33 96 36 V44 Z" fill="#eef4fa"/>';
  const SCENE_ART = {
    forest: () => ground + pine(22, 6, 34) + pine(4, 14, 26) + pine(50, 12, 28) + pine(68, 16, 24),
    tree: () => ground + pine(30, 2, 40, true) + gift(18, 32, 14, 0) + gift(56, 33, 12, 2) + gift(64, 35, 10, 4),
    presents: () => ground + gift(20, 28, 22, 0) + gift(40, 30, 19, 2) + gift(56, 32, 16, 1) + gift(29, 15, 16, 3) + gift(45, 19, 13, 4),
    canes: () => ground + cane(24, 4, 38) + cane(42, 12, 30) + cane(58, 18, 24),
    stars: () => '<rect width="96" height="44" fill="#0a1526"/>' + [[12, 8, 3], [30, 18, 2], [48, 6, 3.4], [70, 14, 2.4], [86, 8, 2], [60, 26, 2]].map(([x, y, r]) => XA().star4(x, y, r, '#fff1c4')).join('')
      + '<path d="M58 10 L32 24" stroke="#fff6d8" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>',
    mix: () => ground + pine(6, 8, 30) + gift(28, 26, 16, 0) + cane(48, 10, 30) + XA().star4(76, 12, 4, '#f5c451') + XA().star4(86, 22, 2.6, '#f5c451'),
    off: () => '<g fill="none" stroke="currentColor" stroke-width="2" opacity=".45" stroke-linecap="round"><circle cx="48" cy="22" r="12"/><path d="M39.5 30.5 L56.5 13.5"/></g>',
  };
  const sceneArt = k => `<svg class="art-svg xm-art" viewBox="0 0 96 44" aria-hidden="true">${SCENE_ART[k]?.() || ''}</svg>`;

  // Decorations: Mixed (each one Often, Rare or Never, by a click on its tile), one kind for everyone (a click picks
  // it), or Off. Each tile shows the decoration on a small avatar, in the frame every look uses (decor.js).
  const decoUrl = new Map();
  const decoArt = id => {
    if (!decoUrl.has(id)) decoUrl.set(id, XA().url(RhythiaX.ChristmasDecor.svg(id, { still: true, shape: 'square' })));
    return decoUrl.get(id);
  };
  const OFTEN = { normal: 'Often', rare: 'Rare', off: 'Never' };
  function decorControl(s, v) {
    const mode = v === 'mix' || v === 'off' ? v : 'one', mix = V['christmas.mix'] || {};
    const modes = [['mix', 'Mixed'], ['one', 'One kind'], ['off', 'Off']].map(([k, l]) => `<button type="button" aria-pressed="${mode === k}" data-decor-mode="${k}">${l}</button>`).join('');
    const tiles = mode === 'off' ? '' : `<div class="tiles n4 xm-decor" role="group" aria-label="${esc(s.title)}">${RhythiaX.ChristmasDecor.ORDER.map(id => {
      const on = mode === 'mix' ? mix[id] !== 'off' : v === id, how = mode === 'mix' ? mix[id] || 'normal' : '';
      return `<button type="button" class="tile xm-d ${how}" data-deco="${id}" aria-pressed="${on}"${how ? ` title="${OFTEN[how]}: click to change"` : ''}>`
        + `<i class="xm-av"><i style="background-image:${decoArt(id)}"></i></i><span><b>${esc(RhythiaX.ChristmasDecor.NAMES[id])}</b>${how ? `<small>${OFTEN[how]}</small>` : ''}</span></button>`;
    }).join('')}</div>`;
    const note = mode === 'mix' ? 'Each player wears one, the same on every page. Click a decoration to make it rarer or turn it off.'
      : mode === 'one' ? 'Everyone wears the one you pick.' : 'No decorations on avatars.';
    return `<div class="seg xm-modes" role="group" aria-label="${esc(s.title)}">${modes}</div>${tiles}<p class="note">${note}</p>`;
  }
  async function onDecor(t) {
    const v = V['christmas.decor'];
    if (t.dataset.decorMode) {
      const m = t.dataset.decorMode;
      const next = m === 'one' ? (v !== 'mix' && v !== 'off' ? v : 'hat') : m;
      if (next !== v && await set('christmas.decor', next)) render(false);
      return;
    }
    const id = t.dataset.deco;
    if (v === 'mix') {
      const mix = { ...V['christmas.mix'] }, order = RhythiaX.Season.WEIGHTS;
      mix[id] = order[(order.indexOf(mix[id] || 'normal') + 1) % order.length];
      if (await set('christmas.mix', mix)) render(false);
    } else if (v !== id && await set('christmas.decor', id)) render(false);
  }

  // Built-in, Christmas and own themes as groups, one shown at a time. A fresh draw of the tab opens the group whose
  // tile is pressed (a Christmas theme's own copy is pressed in Christmas first); a redraw keeps the group picked.
  let themeGroup = '';
  function themeGroups(groups) {
    groups = groups.filter(g => g[2]);
    if (!groups.some(g => g[0] === themeGroup)) themeGroup = (groups.find(g => g[2].includes('aria-pressed="true"')) || groups[0])[0];
    const n = ownShown().length;
    return `<div class="seg theme-groups" role="group" aria-label="Theme groups">${groups.map(([k, l]) =>
      `<button type="button" data-theme-group="${k}" aria-pressed="${k === themeGroup}">${l}${k === 'own' && n ? ` <small>${n}</small>` : ''}</button>`).join('')}</div>`
      + groups.map(([k, , tiles]) => `<div data-theme-tiles="${k}"${k === themeGroup ? '' : ' hidden'}>${tiles}</div>`).join('');
  }
  function showThemeGroup(t) {
    themeGroup = t.dataset.themeGroup;
    body.querySelectorAll('[data-theme-group]').forEach(b => b.setAttribute('aria-pressed', String(b === t)));
    body.querySelectorAll('[data-theme-tiles]').forEach(g => { g.hidden = g.dataset.themeTiles !== themeGroup; });
  }

  // While Christmas runs: its three themes (seasonal/christmas/themes.js). One is pressed when it is the own theme in use.
  function seasonThemes() {
    if (season() !== 'christmas' || !RhythiaX.ChristmasThemes) return '';
    const M = OWN(), on = M.active(store), XT = RhythiaX.ChristmasThemes;
    return `<div class="tiles n3" role="group" aria-label="Christmas themes">${XT.LIST.map((d, i) => {
      const p = XT.tile(d);
      return `<button type="button" class="tile theme" data-season-theme="${i}" aria-pressed="${Boolean(on && XT.made(look, on, d))}"><i class="pv" style="--pv-bg:${p.bg};--pv-a:${p.accent};--pv-l:rgba(128,128,128,.45)"><i></i><i></i><i></i></i><span><b>${esc(d.name)}</b></span></button>`;
    }).join('')}</div>`;
  }
  // A Christmas theme becomes an own theme of both looks (the copy made before, if there is one), so it stays after
  // Christmas, and is used in the look it was picked in; the other look keeps its own theme (seasonal/christmas/themes.js).
  async function useSeasonTheme(i) {
    try {
      const r = await RhythiaX.ChristmasThemes.use(i, look, [[TH, 'exodus'], [CT, 'classic']]);
      if (r.full) { toast(`You can keep up to ${r.full} themes. Delete one first.`); return; }
      if (!r.next) return;
      Object.assign(store, r.next);
      readAll();
    } catch (_) {
      await reloadStore();
      toast('That theme could not be chosen. Try again.');
    }
    render(false);
  }

  // Own themes of the look in use, made in its theme editor on the page.
  // While Christmas runs its themes are in their own group, so their copies in the player's list are not shown again
  // under Yours (a copy renamed or with another picture is the player's own and stays). After the event they are back.
  const seasonCopy = t => season() === 'christmas' && Boolean(RhythiaX.ChristmasThemes?.LIST.some(d => RhythiaX.ChristmasThemes.made(look, t, d)));
  const ownShown = () => OWN().list(store).filter(t => !seasonCopy(t));
  function ownThemes() {
    const M = OWN(), on = store[M.ACTIVE_KEY] || '';
    const tiles = ownShown().map(t => {
      const p = M.resolve(t).preview();
      return `<button type="button" class="tile theme" data-own-theme="${t.id}" aria-pressed="${on === t.id}"><i class="pv" style="--pv-bg:${p.page};--pv-a:${p.accent};--pv-l:${p.panel}"><i></i><i></i><i></i></i><span><b>${esc(t.name)}</b></span>`
        + `<span class="own-edit" data-own-edit="${t.id}" title="Edit" aria-label="Edit ${esc(t.name)}">${svg('pencil')}</span></button>`;
    }).join('');
    return `<div class="tiles n3" role="group" aria-label="Your themes">${tiles}`
      + '<button type="button" class="tile theme own-new" data-own-new><i class="pv"></i><span><b>New theme</b></span></button></div>';
  }

  async function useOwnTheme(id) {
    const key = OWN().ACTIVE_KEY;
    store[key] = id;
    try {
      await chrome.storage.local.set({ [key]: id });
    } catch (_) {
      await reloadStore();
      toast('That theme could not be chosen. Try again.');
    }
    render(false);
  }

  // The editor runs on the page: the tab in front opens it if the look in use shows that page.
  async function openThemeEditor(id) {
    const type = look === 'exodus' ? 'rhythiax-theme-editor' : 'rhythiax-classic-theme-editor';
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const answer = tab?.id ? await chrome.tabs.sendMessage(tab.id, { type, id }) : null;
      if (answer?.ok) { window.close(); return; }
    } catch (_) {}
    toast(`Open a page on rhythia.com that ${look === 'exodus' ? 'Exodus' : 'Classic'} shows, then try again.`);
  }

  const checkbox = (key, val, title, on) => `<button type="button" class="ck" role="checkbox" aria-checked="${on}" data-set="${key}"${val ? ` data-val="${val}"` : ''}${lockedAttr(key)}><i></i>${esc(title)}</button>`;

  const syncNote = s => `<b>${esc(s.options.find(o => o[0] === V[s.key])?.[1] || '')}:</b> ${esc(s.notes[V[s.key]])} <a href="${POLICY}" target="_blank" rel="noreferrer">Privacy policy</a>`;

  // A module's own options: pickers first, then everything it can show as one row of checkboxes.
  function options(kids) {
    const shows = kids.filter(k => k.type === 'switch');
    const rest = kids.filter(k => k.type !== 'switch');
    return rest.map(k => BLOCK.includes(k.type)
      ? `<div class="opt" data-key="${k.key}"><span class="opt-l">${esc(k.title)}</span>${control(k)}</div>`
      : `<div class="opt inline" data-key="${k.key}"><span class="opt-l">${esc(k.title)}</span>${control(k)}</div>`).join('')
      + (shows.length ? `<div class="opt"><span class="opt-l">Show</span><div class="cks ${shows.length > 2 ? 'two' : ''}">${shows.map(k => checkbox(k.key, '', k.title, V[k.key] === true)).join('')}</div></div>` : '');
  }

  // What is saved in this browser, by kind: a bar split by size, then a row for each kind with its icon, what it
  // holds, its size and a way to clear it. Filled by loadStorageStats().
  function storageCard(i) {
    return `<div class="item" style="--i:${i}" data-key="storage"><div class="store">
        <div class="kv"><span class="k">Saved in this browser</span><span class="v" id="storeTotal">…</span></div>
        <div class="split" id="storeSplit" aria-hidden="true"></div>
        <div class="srows" id="storeRows"><p class="sub-l">Counting…</p></div>
      </div></div>`;
  }

  function backupCard(i) {
    return `<div class="item" style="--i:${i}" data-key="backup">
      <div class="mod"><span class="s-ico">${svg('save')}</span><span class="tx"><b>Settings and themes</b><small>Both looks in one file, to move them to another browser or computer. History is not in it.</small></span></div>
      <div class="block acts">${['export', 'import'].map(a => `<button class="btn" type="button" data-act="${a}">${svg(a === 'export' ? 'save' : 'load')}${a === 'export' ? 'Save to a file' : 'Load a file'}</button>`).join('')}</div>
      <input type="file" id="importFile" accept=".json,application/json" hidden></div>`;
  }

  function resetCard(i) {
    return `<div class="item" style="--i:${i}" data-key="reset"><div class="mod"><span class="s-ico">${svg('reset')}</span><span class="tx"><b>Reset settings</b><small>Every setting back to its default. Own themes, history and the online history choice stay.</small></span>
      <button class="btn mini danger" type="button" data-act="reset"${dataLock ? LOCKED : ''}>Reset</button></div></div>`;
  }

  // The Atlas card: the Install in Atlas switch, and under it, while that is on, the link with Atlas
  // (background/atlas-bridge.js: its state and one button) and the settings that need it, filled by loadAtlas().
  function atlasCard(i) {
    const sw = X.find('modules.atlasLinks'), on = V['modules.atlasLinks'] === true;
    return `<div class="item ${on ? '' : 'off'}" style="--i:${i}" data-key="atlasBridge">
      <div class="mod"><span class="tx"><b>Atlas</b><small>${esc(sw.desc)}</small></span>${control(sw)}</div>
      <div class="subs ${on ? 'open' : ''}"><div><div class="opts">
        <div class="opt inline"><span class="opt-l">Connection<small id="atlasNote">…</small></span><span id="atlasAct"></span></div>
        <div id="atlasOpts"></div>
      </div></div></div></div>`;
  }

  let atlasPoll = null;
  let atlasCatchUp = 0;
  async function loadAtlas(act) {
    const note = document.getElementById('atlasNote'), slot = document.getElementById('atlasAct');
    if (!note) { clearTimeout(atlasPoll); return; }
    let st = { state: 'off' };
    // Off, nothing is asked: the background has nothing to say then.
    if (V['modules.atlasLinks'] === true) {
      try { st = await chrome.runtime.sendMessage({ type: act || 'rhythiax-atlas-status' }); } catch (_) { st = null; }
    }
    if (!document.getElementById('atlasNote')) return;
    const btn = (a, label) => `<button class="btn mini" type="button" data-act="${a}">${label}</button>`;
    // Off, the card's switch hides all of this (atlasCard).
    const say = {
      off: ['', ''],
      unpaired: [st?.note ? esc(st.note) : 'Not connected. With Atlas open, connect once; then installs go straight to it.', btn('atlas-pair', 'Connect')],
      pairing: [`Say yes in Atlas. It shows the code ${esc(st?.code || '')}.`, btn('atlas-forget', 'Cancel')],
      waiting: [st?.note ? esc(st.note) : 'Paired. Connects by itself when Atlas is open.', btn('atlas-retry', 'Try now') + btn('atlas-forget', 'Disconnect')],
      connected: [`Connected${st?.atlas ? ` to Atlas ${esc(st.atlas)}` : ''}.`, btn('atlas-forget', 'Disconnect')],
      denied: [esc(st?.note || 'Atlas did not allow it.'), btn('atlas-pair', 'Try again')],
    }[st?.state] || ['Could not reach the background. Reopen the popup.', ''];
    // Written only when it changed: the card is asked again every 1.5 s while waiting, and rewriting it
    // each time made it blink and dropped the hover on its buttons.
    if (note.innerHTML !== say[0]) note.innerHTML = say[0];
    if (slot.innerHTML !== say[1]) slot.innerHTML = say[1];
    // Settings that only make sense with Atlas (inCard in shared/settings/schema.js) show once it is paired.
    const opts = document.getElementById('atlasOpts');
    const kids = X.SETTINGS.filter(s => s.inCard === 'atlasBridge' && s.key !== 'modules.atlasLinks' && fits(s));
    const show = Boolean(st?.paired) && ['connected', 'waiting'].includes(st?.state);
    const optsHtml = show ? kids.map(k => `<div class="opt" data-key="${k.key}"><span class="opt-l">${esc(k.title)}<small>${esc(k.desc || '')}</small></span>${control(k)}</div>`).join('') : '';
    if (opts && opts.innerHTML !== optsHtml) opts.innerHTML = optsHtml;
    clearTimeout(atlasPoll);
    if (['pairing', 'waiting'].includes(st?.state)) atlasPoll = setTimeout(() => loadAtlas(), 1500);
    // Just switched on: the background may still be catching up (it hears the change itself); ask again shortly.
    else if (st?.state === 'off' && V['modules.atlasLinks'] === true && atlasCatchUp++ < 10) atlasPoll = setTimeout(() => loadAtlas(), 400);
    if (st?.state !== 'off') atlasCatchUp = 0;
  }


  function item(s, i) {
    if (s.type === 'atlas') return atlasCard(i);
    if (s.type === 'storage') return storageCard(i);
    if (s.type === 'backup') return backupCard(i);
    if (s.type === 'reset') return resetCard(i);
    const sec = sectionsOn();
    const kids = (s.children || []).filter(k => fits(k) && !(sec && HIDE.has(k.key)));
    if (sec && s.key === 'christmas.snow' && fits(X.find('christmas.settle'))) kids.push({ ...X.find('christmas.settle'), title: 'On the panels and lines' });
    if (sec && s.key === 'modules.easterEggs') return eggItem(s, i);
    if (sec && s.key === 'companion.volume') return volumeItem(s, i);
    const block = BLOCK.includes(s.type);
    let title = s.title, desc = s.desc || '';
    if (s.key === 'exodus.pages') desc = `${V[s.key].length} of ${s.options.length} on. ${desc}`;
    if (sec && s.key === 'christmas.supporters') { title = 'Christmas extras for players'; desc = look === 'exodus' ? 'Supporters’ Christmas banners and the festive title.' : desc; }
    const head = `<div class="mod"><span class="tx"><b>${esc(title)}</b>${desc ? `<small>${esc(desc)}</small>` : ''}</span>${block ? '' : control(s)}</div>`;
    const note = s.notes ? `<p class="note" data-note="${s.key}">${syncNote(s)}</p>` : '';
    const off = s.type === 'switch' && !V[s.key];
    return `<div class="item ${off ? 'off' : ''}" style="--i:${i}" data-key="${s.key}">
      ${head}
      ${block ? `<div class="block">${control(s)}${note}</div>` : ''}
      ${kids.length ? `<div class="subs ${V[s.key] ? 'open' : ''}"><div><div class="opts">${options(kids)}</div></div></div>` : ''}
    </div>`;
  }

  // Sections layout: Easter eggs as one choice (Off is the module off), the companion's sounds as a volume.
  const EGGS = [['off', 'Off'], ['rare', 'Rare'], ['normal', 'Normal'], ['frequent', 'Often']];
  function eggItem(s, i) {
    const v = V['modules.easterEggs'] ? V['options.easterEggs.frequency'] : 'off';
    return `<div class="item" style="--i:${i}" data-key="${s.key}"><div class="mod"><span class="tx"><b>${esc(s.title)}</b><small>${esc(s.desc)}</small></span>
      <div class="seg" role="group" aria-label="${esc(s.title)}">${EGGS.map(([k, l]) => `<button type="button" aria-pressed="${v === k}" data-egg="${k}">${l}</button>`).join('')}</div></div></div>`;
  }
  async function onEggs(t) {
    const k = t.dataset.egg;
    t.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === t)));
    if (k === 'off') await set('modules.easterEggs', false);
    else if (await set('modules.easterEggs', true)) await set('options.easterEggs.frequency', k);
    paintChrome();
  }
  function volumeItem(s, i) {
    const v = V['companion.sound'] ? V['companion.volume'] : 0;
    return `<div class="item" style="--i:${i}" data-key="${s.key}"><div class="mod"><span class="tx"><b>Sounds</b><small>Carols, the bell, purrs. All the way down is off.</small></span>
      <label class="range"><input type="range" min="${s.min}" max="${s.max}" step="5" value="${v}" data-range="${s.key}" aria-label="Sound volume"><output>${v}%</output></label></div></div>`;
  }

  function renderSections(animate) {
    // Each section keeps its own place in its scroll across a redraw.
    const scrolls = new Map([...body.querySelectorAll('.pr-sec')].map(x => [x.dataset.sec, x.querySelector('.pr-in').scrollTop]));
    let i = 0;
    const parts = SECTIONS.filter(sec => !(sec.event && eventTabGone(sec.event))).map(sec => {
      const rows = sec.keys.map(k => {
        if (k[0] === '|') return k;
        const s = X.find(k);
        return s && shown(s) && !s.hidden && !(s.inCard && s.key !== 'atlasBridge') ? item(s, animate ? i++ : 0) : '';
      }).filter(Boolean);
      // A heading of a group (Companion) shows only with something under it.
      const html = rows.map((r, n) => (r[0] === '|' ? (rows[n + 1] && rows[n + 1][0] !== '|' ? `<h4 class="pr-sub">${esc(r.slice(1))}</h4>` : '') : r)).join('');
      return rows.some(r => r[0] !== '|') ? { ...sec, html } : null;
    }).filter(Boolean);
    if (section && !parts.some(p => p.id === section)) section = parts[0].id;
    body.innerHTML = `<div class="pr-stack">${parts.map(p => `<section class="pr-sec${p.id === section ? ' open' : ''}" data-sec="${p.id}">`
      + `<button type="button" class="pr-head" data-sec-head="${p.id}" aria-expanded="${p.id === section}"><span class="pr-ic">${svg(p.icon)}</span><b>${esc(p.name)}</b><small></small><span class="chev">${svg('chev')}</span></button>`
      + `<div class="pr-in"><div class="items">${p.html}</div></div></section>`).join('')}<p class="pr-empty" hidden>Nothing matches.</p></div>`;
    if (!animate) body.querySelectorAll('.item').forEach(r => { r.style.animation = 'none'; });
    body.querySelectorAll('.pr-sec').forEach(x => { x.querySelector('.pr-in').scrollTop = scrolls.get(x.dataset.sec) || 0; });
    filterSections();
    sectionOpened();
    mountPets();
    paintChrome();
  }
  // What a section needs from the background is asked only while it is open: the storage sizes, the link with Atlas.
  function sectionOpened() {
    if (section === 'data') loadStorageStats();
    if (section === 'extras') loadAtlas();
  }
  // '' folds the open section.
  function openSection(id) {
    if (id === section || (id && ![...body.querySelectorAll('.pr-sec')].some(x => x.dataset.sec === id))) return;
    section = id;
    try { localStorage.setItem(SECTION_KEY, id); } catch (_) {}
    body.querySelectorAll('.pr-sec').forEach(x => {
      const on = x.dataset.sec === id;
      x.classList.toggle('open', on);
      x.querySelector('.pr-head').setAttribute('aria-expanded', String(on));
    });
    sectionOpened();
  }
  // Each head says what its section has set: the choices picked in it (up to three) and how many of its switches are on.
  function summaries() {
    body.querySelectorAll('.pr-sec').forEach(sec => {
      const parts = [], sw = [...sec.querySelectorAll('.items > .item > .mod > .sw')];
      sec.querySelectorAll('.items > .item').forEach(it => {
        const p = it.querySelector('.seg:not(.theme-groups):not(.xm-modes) button[aria-pressed="true"], .tile[aria-pressed="true"]');
        if (p && parts.length < 3) parts.push((p.querySelector('span b') || p).textContent.trim());
      });
      if (sw.length) parts.push(`${sw.filter(b => b.getAttribute('aria-checked') === 'true').length} of ${sw.length} on`);
      sec.querySelector('.pr-head small').textContent = parts.join(' · ');
    });
  }
  // The search: while it has words, every section with a setting that has them, those settings only, in one list.
  const searchInput = document.getElementById('searchInput');
  function filterSections() {
    const q = (searchInput.value || '').trim().toLowerCase();
    body.classList.toggle('searching', Boolean(q));
    let any = false;
    body.querySelectorAll('.pr-sec').forEach(sec => {
      let hit = false;
      sec.querySelectorAll('.items > .item').forEach(it => { const h = !q || it.textContent.toLowerCase().includes(q); it.hidden = !h; hit = hit || h; });
      sec.querySelectorAll('.items > .pr-sub').forEach(h => { h.hidden = Boolean(q); });
      sec.hidden = Boolean(q) && !hit;
      any = any || hit;
    });
    const none = body.querySelector('.pr-empty');
    if (none) none.hidden = !q || any;
  }
  function toggleSearch(open) {
    root.classList.toggle('finding', open);
    document.getElementById('search').hidden = !open;
    document.getElementById('find').setAttribute('aria-expanded', String(open));
    if (open) searchInput.focus();
    else if (searchInput.value) { searchInput.value = ''; filterSections(); }
  }
  searchInput.addEventListener('input', filterSections);
  searchInput.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); toggleSearch(false); } });

  // An event's tab (christmas) shows only while that event runs.
  const eventTabGone = id => Boolean(RhythiaX.Season.event(id)) && season() !== id;

  function render(animate = true) {
    // The event ended while the popup was open: back to Features before anything of the event is drawn.
    if (eventTabGone(tab)) tab = 'features';
    if (animate) themeGroup = '';
    if (sectionsOn()) { renderSections(animate); return; }
    const items = X.SETTINGS.filter(s => s.tab === tab && fits(s) && !s.inCard && !s.hidden);
    const groups = [...new Set(items.map(s => s.group))];
    let i = 0;
    const scroll = body.scrollTop;
    // A tab of three or more sections starts with their names in a row that stays at the top (markJump()).
    const jump = groups.length > 2 ? `<nav class="jump" aria-label="Sections">${groups.map((g, n) => `<button type="button" data-jump="${n}">${esc(g)}</button>`).join('')}</nav>` : '';
    body.innerHTML = jump + groups.map(g => `<section class="group"><h3>${esc(g)}</h3><div class="items">${items.filter(s => s.group === g).map(s => item(s, animate ? i++ : 0)).join('')}</div></section>`).join('');
    if (!animate) { body.querySelectorAll('.item').forEach(r => { r.style.animation = 'none'; }); body.scrollTop = scroll; }
    markJump();
    if (tab === 'data') loadStorageStats();
    if (tab === 'features') loadAtlas();
    mountPets();
    paintChrome();
  }

  // The section row: the section at the top of the list is marked (the last one once the list is scrolled to its
  // end) and kept in view in the row; a click scrolls its section up under the row.
  const glide = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
  function markJump() {
    const nav = body.querySelector('.jump');
    if (!nav) return;
    const line = nav.getBoundingClientRect().bottom + 12, groups = [...body.querySelectorAll('.group')];
    let at = 0;
    groups.forEach((g, n) => { if (g.getBoundingClientRect().top <= line) at = n; });
    if (body.scrollTop + body.clientHeight >= body.scrollHeight - 2) at = groups.length - 1;
    nav.querySelectorAll('button').forEach((b, n) => {
      if ((b.getAttribute('aria-current') === 'true') === (n === at)) return;
      b.setAttribute('aria-current', String(n === at));
      if (n === at) nav.scrollTo({ left: b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2, behavior: glide() });
    });
  }
  function jumpTo(n) {
    const g = body.querySelectorAll('.group')[n], nav = body.querySelector('.jump');
    if (!g || !nav) return;
    body.scrollTo({ top: body.scrollTop + g.getBoundingClientRect().top - nav.getBoundingClientRect().bottom - 4, behavior: glide() });
  }
  body.addEventListener('scroll', markJump, { passive: true });

  // ─── Companion previews (companions/) ───
  // Drawn after each render of the Christmas tab and taken down before the next one. The tiles hold still
  // drawings; the stage shows the chosen companion moving, and plays with it on a click.
  let pets = [];
  function mountPets() {
    pets.forEach(p => p.destroy?.());
    pets = [];
    if (!RhythiaX.Pets || !body.querySelector('[data-pet-pv], [data-pet-stage]')) return;
    if (!document.getElementById('petCss')) {
      document.head.insertAdjacentHTML('beforeend', `<style id="petCss">${Object.values(RhythiaX.Pets).map(k => k.css || '').join('')}</style>`);
    }
    RhythiaX.PetSounds?.setEnabled(V['companion.sound']);
    RhythiaX.PetSounds?.setVolume(V['companion.volume'] / 100);
    const options = X.companionOptions(store);
    const make = (slot, kind, still, size, extra) => {
      const sayEl = slot.querySelector('.pet-say');
      const p = RhythiaX.Pets[kind].create({
        sound: n => RhythiaX.PetSounds?.play(n), shift: () => {}, options: { ...options, ...extra }, still,
        say: t => { if (!sayEl) return; sayEl.textContent = t; sayEl.classList.remove('on'); void sayEl.offsetWidth; sayEl.classList.add('on'); },
      });
      // Scaled to fit the slot's height and width, standing on its floor.
      const k = Math.min(1.2, size / (p.fit || p.h), (slot.clientWidth - 4) / Math.max(1, p.w - 2 * (p.side || 0))), wrap = document.createElement('span');
      wrap.className = 'pet-fit';
      wrap.style.cssText = `width:${p.w * k}px;height:${p.h * k}px;margin-bottom:${Math.round(-p.foot * k)}px`;
      p.el.style.transform = `scale(${k})`;
      p.el.style.transformOrigin = '0 0';
      wrap.appendChild(p.el);
      slot.appendChild(wrap);
      pets.push(p);
      return p;
    };
    body.querySelectorAll('[data-pet-pv]').forEach(slot => make(slot, slot.dataset.petPv, true, 60, slot.dataset.petOpt ? { [slot.dataset.petOpt]: slot.dataset.petVal } : null));
    const stage = body.querySelector('[data-pet-stage]');
    if (stage) {
      const p = make(stage, V['companion.pet'], false, 96);
      stage.addEventListener('click', e => { if (!e.target.closest('[data-act]')) p.click(); });
    }
  }

  // An own Exodus theme in use colours the popup as well: its base (dark or white) with the theme's own colours over
  // it (ExodusThemes resolve().ui()). Painted again whenever the theme in use or its colours change (storage.onChanged
  // redraws). "Keep everything readable" is on for it here, so a hand-set colour never makes the popup hard to read.
  let ownPainted = [];
  function paintChrome() {
    const own = look === 'exodus' ? TH.active(store) : null, R = own && TH.resolve({ ...own, fit: true }), tokens = R ? R.ui() : {};
    root.dataset.theme = R ? (R.base === 'white' ? 'white' : 'dark') : V.theme || 'reimagined';
    for (const k of ownPainted) if (!(k in tokens)) root.style.removeProperty(k);
    for (const [k, v] of Object.entries(tokens)) root.style.setProperty(k, v);
    ownPainted = Object.keys(tokens);
    root.dataset.size = V.popupSize || 'default';
    root.dataset.look = look;
    const sec = sectionsOn();
    root.dataset.layout = sec ? 'sections' : 'tabs';
    document.getElementById('tabs').hidden = sec;
    document.getElementById('find').hidden = !sec;
    if (!sec && root.classList.contains('finding')) toggleSearch(false);
    if (sec) summaries();
    document.querySelectorAll('#look [data-look]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.look === look)));
    document.getElementById('lookBadge').hidden = look !== 'exodus';
    // The history source cannot be chosen while history is locked; the readiness notice shows instead.
    document.getElementById('consentAlert').hidden = hasCommunityConsent() || Boolean(dataLock);
    document.querySelectorAll('#tabs [data-tab]').forEach(b => { if (RhythiaX.Season.event(b.dataset.tab)) b.hidden = eventTabGone(b.dataset.tab); });
    document.querySelectorAll('#tabs [data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    if (!sec) ink();
  }

  function ink() {
    const b = document.querySelector(`#tabs [data-tab="${tab}"]`), el = document.getElementById('ink');
    if (!b || !b.offsetWidth) return;
    // Classic underlines the whole tab, Exodus only its label: 22 px in from each side of the three equal tabs, under
    // the label itself while an event's fourth tab makes them as wide as their labels.
    let inset = 0;
    if (look === 'exodus' && document.querySelector('#tabs [data-tab="christmas"]:not([hidden])')) {
      const text = document.createRange();
      text.selectNodeContents(b);
      inset = Math.max(0, (b.offsetWidth - text.getBoundingClientRect().width) / 2);
    } else if (look === 'exodus') inset = 22;
    el.style.left = `${b.offsetLeft + inset}px`;
    el.style.width = `${b.offsetWidth - inset * 2}px`;
  }

  function swap(fn) {
    body.classList.add('leaving');
    setTimeout(() => { body.classList.remove('leaving'); fn(); render(); body.scrollTop = 0; }, 150);
  }

  let toastT = 0;
  function toast(m) {
    const t = document.getElementById('toast');
    t.textContent = m; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400);
  }

  // ─── Actions ───
  async function setLook(next) {
    if (next === look) return;
    // look changes only once the switch is saved, so the buttons wait for it: a quick second click would
    // otherwise be dropped or save the same switch twice.
    const buttons = document.querySelectorAll('#look [data-look]');
    buttons.forEach(b => { b.disabled = true; });
    const saved = await set('look', next);
    buttons.forEach(b => { b.disabled = false; });
    if (!saved) return;
    toast(next === 'exodus' ? 'Exodus is on.' : 'Classic is on.');
    swap(() => {});
  }

  function setTab(next) {
    if (next === tab) return;
    tab = next;
    try { localStorage.setItem(TAB_KEY, next); } catch (_) {}
    paintChrome();
    swap(() => {});
  }

  async function onControl(t) {
    const key = t.dataset.set, s = X.find(key);
    if (!s || lockedAttr(key)) return;
    if (s.type === 'switch') {
      if (key === 'data.telemetryEnabled' && !hasCommunityConsent()) { toast('Choose where history comes from first.'); return; }
      const next = !V[key];
      t.setAttribute('aria-checked', String(next));
      const card = t.closest('.item');
      if (card && !t.closest('.opts')) { card.querySelector(':scope > .subs')?.classList.toggle('open', next); card.classList.toggle('off', !next); }
      if (!await set(key, next)) return;
      if (sectionsOn() && key === 'christmas.supporters' && !await set('christmas.title', next)) return;
      // The Atlas card's link with Atlas depends on this switch: drawn again at once, not on the next render.
      if (key === 'modules.atlasLinks') loadAtlas();
      // Settings shown only with this one on, and the Christmas tab of the preview, come and go with it.
      if (shapes(key) || key === 'seasonPreview' || key.startsWith('companion.')) render(false);
    } else if (['pills', 'tiles', 'themes', 'dates', 'source', 'scene', 'pets', 'looks', 'fonts'].includes(s.type)) {
      const group = t.parentElement.querySelectorAll('button');
      group.forEach(b => b.setAttribute('aria-pressed', String(b === t)));
      // A built-in theme replaces the own theme in use (write()), whose tile sits in another group (Yours, and Christmas
      // for a Christmas theme's copy).
      if (s.type === 'themes') body.querySelectorAll('[data-own-theme], [data-season-theme]').forEach(b => b.setAttribute('aria-pressed', 'false'));
      if (key.startsWith('data.')) group.forEach(b => { b.disabled = true; });
      const style = V['exodus.style'];
      const ok = await set(key, t.dataset.val) && (key !== 'companion.pet' || V['modules.companion'] || await set('modules.companion', true));
      group.forEach(b => { b.disabled = false; });
      if (!ok) return;
      const note = body.querySelector(`[data-note="${key}"]`);
      if (note) note.innerHTML = syncNote(s);
      // A built-in theme in place of an own one brings back the built-in Exodus style (write(), readAll()).
      if (key === 'popupLayout') { swap(() => {}); return; }
      if (shapes(key) || key === 'data.syncMode' || key.startsWith('companion.') || V['exodus.style'] !== style) render(false);
    } else if (s.type === 'checks') {
      const on = V[key].includes(t.dataset.val);
      if (on && V[key].length === 1) { toast('Keep at least one page, or switch to Classic.'); return; }
      t.setAttribute('aria-checked', String(!on));
      if (!await set(key, on ? V[key].filter(x => x !== t.dataset.val) : [...V[key], t.dataset.val])) return;
      render(false);
    }
    paintChrome();
  }

  document.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t || t.disabled || root.inert) return;
    if (t.dataset.look) return setLook(t.dataset.look);
    if (t.dataset.tab) return setTab(t.dataset.tab);
    if (t.dataset.jump) return jumpTo(+t.dataset.jump);
    if (t.dataset.secHead) return openSection(t.dataset.secHead === section ? '' : t.dataset.secHead);
    if (t.id === 'find') return toggleSearch(!root.classList.contains('finding'));
    if (t.dataset.egg) return onEggs(t);
    if ('petNone' in t.dataset) return set('modules.companion', false).then(ok => ok && render(false));
    if (t.dataset.go) return sectionsOn() ? openSection(t.dataset.go) : setTab(t.dataset.go);
    if (t.dataset.act === 'repair') return repairData(t);
    if (t.dataset.act === 'clear') return clearCache();
    if (t.dataset.act === 'clear-pages') return clearPages();
    if (t.dataset.act === 'clear-visits') return clearVisits();
    if (t.dataset.act === 'reset') return resetDefaults();
    if (t.dataset.act === 'pet-home') return chrome.storage.local.remove(Object.values(RhythiaX.Companion.PLACE_KEYS));
    if (t.dataset.act === 'atlas-pair') return loadAtlas('rhythiax-atlas-pair');
    if (t.dataset.act === 'atlas-forget') return loadAtlas('rhythiax-atlas-forget');
    if (t.dataset.act === 'atlas-retry') return loadAtlas();
    if (t.dataset.act === 'export') return exportBackup();
    if (t.dataset.act === 'import') return pickFile();
    if (e.target.closest('[data-own-edit]')) return openThemeEditor(e.target.closest('[data-own-edit]').dataset.ownEdit);
    if (t.dataset.ownTheme) return useOwnTheme(t.dataset.ownTheme);
    if (t.dataset.seasonTheme) return useSeasonTheme(+t.dataset.seasonTheme);
    if (t.dataset.themeGroup) return showThemeGroup(t);
    if (t.dataset.decorMode || t.dataset.deco) return onDecor(t);
    if ('ownNew' in t.dataset) return openThemeEditor('');
    if (t.dataset.set) return onControl(t);
  });

  // The volume slider shows its value while it moves and saves when it is let go.
  document.addEventListener('input', e => {
    const r = e.target.closest?.('[data-range]');
    if (r) { r.nextElementSibling.textContent = `${r.value}%`; RhythiaX.PetSounds?.setVolume(r.value / 100); }
  });
  document.addEventListener('change', async e => {
    const r = e.target.closest?.('[data-range]');
    if (!r || root.inert) return;
    const n = Number(r.value);
    if (sectionsOn() && r.dataset.range === 'companion.volume') {
      if (!await set('companion.sound', n > 0)) return;
      RhythiaX.PetSounds?.setEnabled(n > 0);
      if (!n) return;
    }
    if (await set(r.dataset.range, n)) RhythiaX.PetSounds?.play('cubePick');
  });

  // ─── Storage ───
  const isPageCache = k => EXODUS_CACHES.includes(k) || EXODUS_CACHE_PREFIXES.some(p => k.startsWith(p));
  const sizeOf = list => list.reduce((n, [, v]) => n + new TextEncoder().encode(JSON.stringify(v)).length, 0);
  const mb = bytes => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toFixed(1)} MB`;
  // Damaged history entries that Repair set aside (shared/data/data-migrations.js): not counted, removed by Clear history.
  const QUARANTINE_PREFIX = 'rhythiaxDataQuarantine:';

  // The stored key names: only the names where the browser can list them (getKeys: Chrome 130, recent Firefox),
  // so theme pictures and videos are not read in. Otherwise everything is read, and kept as all for the sizes.
  async function storedKeys() {
    const local = chrome.storage.local;
    if (typeof local.getKeys === 'function') {
      try {
        const keys = await local.getKeys();
        if (Array.isArray(keys)) return { keys };
      } catch (_) {}
    }
    const all = await local.get(null);
    return { keys: Object.keys(all), all };
  }

  // Bytes stored under keys: from values already read, else as the browser counts them (getBytesInUse),
  // else from their values.
  async function bytesOf(keys, all) {
    if (!keys.length) return 0;
    if (all) return sizeOf(keys.map(k => [k, all[k]]));
    const local = chrome.storage.local;
    if (typeof local.getBytesInUse === 'function') {
      try {
        const bytes = await local.getBytesInUse(keys);
        if (Number.isFinite(bytes)) return bytes;
      } catch (_) {}
    }
    return sizeOf(Object.entries(await local.get(keys)));
  }

  // The kinds of saved data, in the order of the rows. Player history is Classic's records and both looks' copies of
  // community history; saved pages are Exodus' copies of pages; themes are both looks' own themes, their pictures
  // and the recent uploads (shared/uploads.js); visits are Classic's list of recent profile visits.
  const THEME_KEY = k => k === TH.LIST_KEY || k === CT.LIST_KEY || k.startsWith('rhythiaxExodusThemeImg:') || k.startsWith('rhythiaxClassicThemeImg:')
    || k === 'rhythiaxUploads' || k.startsWith('rhythiaxUpload:');
  const HISTORY_KEY = k => k.startsWith(DATA_ENTRY_PREFIX) || k.startsWith(QUARANTINE_PREFIX) || k.startsWith('rhythiaxVpsHistoryCache:')
    || k.startsWith('rhythiax_ps_hist_') || k.startsWith('rhythiaxExodusHist:');
  const KIND_OF = k => (HISTORY_KEY(k) ? 'history' : isPageCache(k) ? 'pages' : THEME_KEY(k) ? 'themes' : k === 'rhythiax_connection_logs' ? 'visits' : 'other');
  const KIND_COLOUR = { history: 'var(--accent)', pages: 'var(--rp)', themes: '#f472b6', visits: 'var(--warn)', other: 'var(--muted)' };
  const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

  async function loadStorageStats() {
    try {
      const { keys, all } = await storedKeys();
      const by = { history: [], pages: [], themes: [], visits: [], other: [] };
      for (const k of keys) by[KIND_OF(k)].push(k);
      const size = {};
      await Promise.all(Object.entries(by).map(async ([kind, list]) => { size[kind] = await bytesOf(list, all); }));
      const total = Object.values(size).reduce((a, b) => a + b, 0) || 1;
      const el = id => document.getElementById(id);
      if (!el('storeRows')) return;
      const got = await chrome.storage.local.get([TH.LIST_KEY, CT.LIST_KEY, 'rhythiaxUploads']);
      const themes = TH.list(got).length + CT.list(got).length, uploads = Array.isArray(got.rhythiaxUploads) ? got.rhythiaxUploads.length : 0;
      const profiles = by.history.filter(k => k.startsWith(DATA_ENTRY_PREFIX)).length, players = by.history.filter(k => k.startsWith('rhythiaxExodusHist:')).length;
      const pages = by.pages.length;
      const rows = [
        { kind: 'history', icon: 'history', title: 'Player history', act: 'clear',
          note: (look === 'exodus' ? [`${plural(players, 'player')} from the community, read again after 3 days`, profiles && `${plural(profiles, 'profile')} from Classic`]
          : [`${plural(profiles, 'profile')}, each kept up to 90 days`, players && `${plural(players, 'player')} saved by Exodus`]).filter(Boolean).join(', ') },
        { kind: 'pages', icon: 'pages', title: 'Saved pages', act: 'clear-pages', show: look === 'exodus' || pages, note: `${plural(pages, 'page')}, so they open at once` },
        { kind: 'themes', icon: 'themes', title: 'Themes and pictures', go: 'look', note: `${plural(themes, 'own theme')}, ${plural(uploads, 'upload')}` },
        { kind: 'visits', icon: 'visits', title: 'Recent profile visits', act: 'clear-visits', show: look === 'classic', note: `The last ${plural(logs.length, 'profile')} you opened` },
      ].filter(r => r.show !== false && r.show !== 0);
      el('storeTotal').textContent = mb(total);
      el('storeSplit').innerHTML = [...rows.map(r => r.kind), 'other'].map(k => `<i style="flex:${size[k] || 0};background:${KIND_COLOUR[k]}"></i>`).join('');
      el('storeRows').innerHTML = rows.map(r => {
        const empty = !size[r.kind] || size[r.kind] < 3;
        const button = r.go ? `<button type="button" class="lnk" data-go="${r.go}">Open</button>`
          : `<button type="button" class="lnk" data-act="${r.act}"${empty ? ' hidden' : ''}${dataLock && r.act === 'clear' ? LOCKED : ''}>Clear</button>`;
        return `<div class="srow"><span class="s-ico" style="--c:${KIND_COLOUR[r.kind]}">${svg(r.icon)}</span><span class="k">${esc(r.title)}<small>${esc(r.note)}</small></span><span class="v">${empty ? 'None' : mb(size[r.kind])}</span>${button}</div>`;
      }).join('');
    } catch (err) {
      console.warn('RhythiaX: Failed to calculate storage stats:', err);
    }
  }

  async function clearVisits() {
    try {
      await chrome.storage.local.remove('rhythiax_connection_logs');
      logs = [];
      await loadStorageStats();
      toast('Recent profile visits cleared.');
    } catch (err) {
      toast(`Visits not cleared: ${err.message}`);
    }
  }

  // ─── Backup ───
  // Settings of both looks and their own themes (with each theme's picture or video) in one file. Loading one goes
  // through the same checks as the popup's own controls and the theme editors (shared/*-themes.js normalize), so a
  // file can only hold values the extension could have saved itself; history and the online history choice are left out.
  const BACKUP = 'Reimagined for Rhythia';
  const BACKUP_KEYS = ['rhythiaxTheme', 'rhythiaxPopupSize', 'rhythiaxPopupLayout', 'rhythiaxMapKindsOffline', 'rhythiaxModules', 'rhythiaxModuleOptions', 'rhythiaxExodus', 'rhythiaxExodusStyle',
    X.EXODUS_KEY, X.CHRISTMAS_KEY, X.COMPANION_KEY, TH.LIST_KEY, TH.ACTIVE_KEY, CT.LIST_KEY, CT.ACTIVE_KEY];
  const imageKeys = got => [...TH.list(got).filter(t => t.image).map(t => TH.imageKey(t.id)), ...CT.list(got).map(t => CT.imageKey(t.id))];

  async function exportBackup() {
    try {
      const settings = await chrome.storage.local.get(BACKUP_KEYS);
      const pics = imageKeys(settings);
      const images = pics.length ? await chrome.storage.local.get(pics) : {};
      const file = { app: BACKUP, kind: 'settings', version: manifest.version || '', saved: new Date().toISOString(), settings, images };
      const url = URL.createObjectURL(new Blob([JSON.stringify(file)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url; a.download = `reimagined-settings-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      toast('Settings and themes saved to a file.');
    } catch (err) {
      toast(`Not saved: ${err.message}`);
    }
  }

  // Firefox on a computer closes the popup as soon as a file picker opens (Bugzilla 1292701), so the chosen file
  // never arrives: there the popup opens itself in a tab on this tab, where the picker works. Android shows the
  // popup as a page already. getBrowserInfo exists only in Firefox.
  async function pickFile() {
    const input = document.getElementById('importFile');
    const firefox = typeof browser !== 'undefined' && typeof browser.runtime?.getBrowserInfo === 'function';
    if (firefox && !PAGE_TAB && chrome.tabs?.create) {
      const os = await Promise.resolve(chrome.runtime.getPlatformInfo?.()).then(p => p?.os, () => '');
      if (os !== 'android') {
        await chrome.tabs.create({ url: chrome.runtime.getURL('popup/popup.html?tab=data') });
        window.close();
        return;
      }
    }
    input?.click();
  }

  // A value a setting allows, else undefined. X.read already keeps a mix's weights and a range within bounds.
  function allowed(s, v) {
    if (s.type === 'mix' || s.type === 'range') return v;
    if (s.type === 'switch') return typeof v === 'boolean' ? v : undefined;
    if (s.type === 'checks') return Array.isArray(v) && v.length && v.every(x => s.options.some(o => o[0] === x)) ? v : undefined;
    if (Array.isArray(s.options)) return s.options.some(o => o[0] === v) ? v : undefined;
    return undefined;
  }

  async function importBackup(file) {
    let data = null;
    try { data = JSON.parse(await file.text()); } catch (_) {}
    if (data?.app !== BACKUP || data.kind !== 'settings' || !data.settings || typeof data.settings !== 'object') { toast('This file is not a Reimagined settings file.'); return; }
    if (!confirm('Load the settings and themes from this file?\n\nYour settings are replaced, and the own themes in it are added to yours. History and your online history choice stay as they are.')) return;
    const src = data.settings, images = data.images && typeof data.images === 'object' ? data.images : {};
    try {
      // Everything the file changes is worked out first and saved in one write, so open tabs redraw once, not for
      // each setting. Own themes in use are put aside in both looks, so the file's style is not written into one of
      // them; the file may choose them again below.
      const set = { [TH.ACTIVE_KEY]: '', [CT.ACTIVE_KEY]: '' };
      const vals = { ...(await chrome.storage.local.get(BACKUP_KEYS)), ...set };
      const add = next => { if (next) Object.assign(set, next); };
      // The built-in theme first: choosing it clears an own theme in use, which the file may set again below.
      const order = [];
      X.walk(X.SETTINGS, s => { if ('default' in s && !s.key.startsWith('data.') && !s.dev) order.push(s); });
      order.sort((a, b) => (b.key === 'theme') - (a.key === 'theme'));
      for (const s of order) {
        const v = allowed(s, X.read(src, s.key));
        if (v !== undefined) add(patchFor(vals, s.key, v));
      }
      if (typeof src.rhythiaxExodus === 'boolean') add(patchFor(vals, 'look', src.rhythiaxExodus ? 'exodus' : 'classic'));
      // Own themes from the file join the ones here (the ones here win for the same id), up to each look's limit.
      for (const M of [TH, CT]) {
        const mine = M.list(vals), ids = new Set(mine.map(t => t.id));
        const added = M.list(src).filter(t => !ids.has(t.id)).slice(0, Math.max(0, M.MAX_THEMES - mine.length));
        set[M.LIST_KEY] = [...mine, ...added];
        for (const t of added) { const k = M.imageKey(t.id); if (RhythiaX.Colour.imageOk(images[k])) set[k] = images[k]; }
        const on = src[M.ACTIVE_KEY];
        if (typeof on === 'string' && set[M.LIST_KEY].some(t => t.id === on)) set[M.ACTIVE_KEY] = on;
      }
      await chrome.storage.local.set(set);
      Object.assign(store, await chrome.storage.local.get(STORE_KEYS));
      readAll();
      notifyActiveTabs({ type: 'rhythiax-theme-changed', theme: V.theme });
      render(false);
      toast('Settings and themes loaded.');
    } catch (err) {
      toast(`Not loaded: ${err.message}`);
      await loadState();
    }
  }

  async function clearPages() {
    try {
      const keys = (await storedKeys()).keys.filter(isPageCache);
      if (keys.length) await chrome.storage.local.remove(keys);
      await loadStorageStats();
      toast('Saved pages cleared. History kept.');
    } catch (err) {
      toast(`Saved pages not cleared: ${err.message}`);
    }
  }

  // Exodus keeps saved copies of pages, some with community history in them (exodus/core/data.js).
  async function clearCache() {
    const confirmed = confirm('Clear all profile history on this device, including cached community history and the list of recent profile visits? This cannot be undone.\n\nSettings and history on the community server are kept.');
    if (!confirmed) return;
    try {
      await chrome.storage.local.set({ rhythiax_history_clear_generation: Date.now() });
      const { keys } = await storedKeys();
      // Classic's community history copies (legacy/core/data/vps-history-cache.js) and playstyle copies
      // (legacy/content/features/playstyle/loader.js) go with the history (background/storage-mutation-authority.js names the same prefixes).
      const keysToRemove = keys.filter(k => k.startsWith(DATA_ENTRY_PREFIX) || k.startsWith(QUARANTINE_PREFIX) || k.startsWith('rhythiaxVpsHistoryCache:') || k.startsWith('rhythiax_ps_hist_') || isPageCache(k) || k === 'rhythiax_connection_logs');
      if (keysToRemove.length) await chrome.storage.local.remove(keysToRemove);
      // The storage listener updates logs but does not redraw for it, so the visits card is redrawn here.
      logs = [];
      render(false);
      toast(`History cleared: ${keysToRemove.length} ${keysToRemove.length === 1 ? 'entry' : 'entries'} removed.`);
    } catch (err) {
      toast(`History not cleared: ${err.message}`);
    }
  }

  async function resetDefaults() {
    const confirmed = confirm('Reset all settings?\n\nThe Reimagined theme is used again; your own themes stay saved. Your online history and visit report choices are kept, and no history is deleted.');
    if (!confirmed) return;
    // Retention and the history budget are fixed (normalizeDataSettings, shared/data/data-schema.js), so only
    // these two can differ from their defaults; the history source and visit reports are the player's choice.
    const resetData = { openDayMaxMb: DEFAULT_DATA_SETTINGS.openDayMaxMb, inlineRankingReference: DEFAULT_DATA_SETTINGS.inlineRankingReference };
    try {
      await persistDataPatch(resetData);
      const modules = {}, options = {};
      X.walk(X.SETTINGS, s => {
        const [head, a, b] = s.key.split('.');
        if (head === 'modules') modules[a] = s.default;
        if (head === 'options' && b !== 'modDisplay') (options[a] = options[a] || {})[b] = s.default;
      });
      modules.rankingHistory = modules.statHistory;
      Object.assign(options.scoreCards, { showModIcons: true, showModText: false, dateFormat: options.appearance.dateFormat });
      await chrome.storage.local.set({
        rhythiaxModules: modules, rhythiaxModuleOptions: options, rhythiaxTheme: 'reimagined', rhythiaxPopupSize: 'default', rhythiaxPopupLayout: 'sections', rhythiaxMapKindsOffline: false,
        // Own themes stay saved (they are the player's work, not settings); none of them stays in use.
        [TH.ACTIVE_KEY]: '', [CT.ACTIVE_KEY]: '',
        rhythiaxExodus: false, rhythiaxExodusStyle: 'lines', [X.EXODUS_KEY]: { ...X.EXODUS_DEFAULTS, pages: [...X.EXODUS_DEFAULTS.pages] },
        [X.CHRISTMAS_KEY]: {},
        [X.COMPANION_KEY]: X.companionOptions({}),
      });
      // The time of the last retention sweep (background/storage-mutation-authority.js); the next start sweeps again.
      await chrome.storage.local.remove('rhythiaxRetentionSweepAt');
      Object.assign(store, await chrome.storage.local.get(STORE_KEYS));
      readAll();
      notifyActiveTabs({ type: 'rhythiax-theme-changed', theme: 'reimagined' });
      render(false);
      toast('Settings reset.');
    } catch (_) {
      toast('Settings could not be reset. Reopen the popup to retry.');
      await loadState();
    }
  }

  // Changes made elsewhere (another popup, a page) show here without a reopen.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || root.inert) return;
    if (!STORE_KEYS.some(k => k in changes)) return;
    // Taken before the change is applied, so a change to the themes themselves redraws too.
    const before = JSON.stringify([V, look, store[TH.LIST_KEY], store[TH.ACTIVE_KEY], store[CT.LIST_KEY], store[CT.ACTIVE_KEY]]);
    for (const [k, c] of Object.entries(changes)) if (STORE_KEYS.includes(k)) store[k] = c.newValue;
    if ('rhythiax_connection_logs' in changes) logs = store.rhythiax_connection_logs || [];
    readAll();
    if (JSON.stringify([V, look, store[TH.LIST_KEY], store[TH.ACTIVE_KEY], store[CT.LIST_KEY], store[CT.ACTIVE_KEY]]) !== before) render(false);
  });

  // Version from the manifest, release title (e.g. "Exodus") from the packaged changelog.
  const manifest = chrome.runtime.getManifest?.() || {};
  const verEl = document.getElementById('ver');
  verEl.textContent = manifest.version || '';
  fetch('../changelog.md').then(r => r.text()).then(text => {
    const lines = block => block.split(/\r?\n/).map(l => l.trim());
    const entry = text.split(/^---\s*$/m).map(lines).find(b => b.includes(`version: ${manifest.version}`));
    const title = entry?.find(l => l.startsWith('title: '))?.slice(7).trim();
    if (!title) return;
    // The release title gives way to the Experimental badge under Exodus (popup.css); the tooltip keeps it.
    verEl.innerHTML = '';
    const t = document.createElement('span');
    t.className = 'ver-title'; t.textContent = ` · ${title}`;
    verEl.append(manifest.version || '', t);
    verEl.title = `${manifest.version} · ${title}`;
  }).catch(() => {});
  document.addEventListener('change', e => {
    if (e.target.id !== 'importFile' || !e.target.files?.[0]) return;
    importBackup(e.target.files[0]);
    e.target.value = '';
  });
  addEventListener('resize', ink);
  document.fonts?.ready?.then(ink);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', loadState);
  else loadState();
}());
