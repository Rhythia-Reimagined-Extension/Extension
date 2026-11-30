// =============================================
// Reimagined for Rhythia — Exodus data layer
// =============================================
// Builds the data Exodus renders from Rhythia's API, the community history and a
// local map art cache, and performs the signed-in player's own actions on Rhythia.

var RhythiaX = RhythiaX || {};

RhythiaX.ExodusData = (function () {
  'use strict';

  const API = 'https://production.rhythia.com/api/';
  const MAP_PREFIX = 'rhythiax_exodus_map_';
  const MAP_TTL = 30 * 864e5;
  const VPS = 'https://rhythia.shuriel.com/api/player/';
  const ACH_KEY = 'rhythiax_exodus_achievements';
  const SNAP_TTL = 7 * 864e5;
  const SNAP_MAX = 6;
  const KEEP = ['top', 'reign', 'stats', 'lastDay', 'spinTop', 'spinRecent', 'spinStats', 'vrTop', 'vrRecent', 'vrStats'];
  const LISTS = ['top', 'lastDay', 'reign', 'spinTop', 'spinRecent', 'vrTop', 'vrRecent'];
  let self = null;

  async function post(name, body, signal) {
    const res = await RhythiaX.Net.fetch(API + name, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(body),
      signal,
    });
    // Rhythia's reason and code (a refused Community Votes ballot: conflict, closed) ride on the error as reason
    // and code, also when they come with an HTTP error; the message stays "name: …".
    const refused = (why, json, status) => Object.assign(new Error(`${name}: ${why}`), { status, reason: typeof json?.error === 'string' ? json.error : '', code: typeof json?.code === 'string' ? json.code : '' });
    if (!res.ok) throw refused(`HTTP ${res.status}`, await res.json().catch(() => null), res.status);
    const json = await res.json();
    if (json?.error) throw refused(json.error, json, res.status);
    return json;
  }

  // Rhythia keeps the signed-in session in a Supabase token (older builds used a plain key); both looks read it
  // through shared/rhythia-session.js. Without that file nobody counts as signed in.
  function session() {
    return RhythiaX.RhythiaSession?.token?.() || '';
  }

  // The signed-in player's full profile, if it was read in this tab with the current session.
  const cachedSelf = () => (self && self.session === session() ? self.user : null);
  // After Rhythia's own Settings: the next signedIn() asks Rhythia again.
  const forgetSelf = () => { self = null; };
  // The same, but undefined while the session is there and not read yet: null only means signed out.
  const knownSelf = () => (!session() ? null : self && self.session === session() ? self.user : undefined);

  // Which account the session belongs to, as a short hash of the sign-in's account id (of the session itself
  // when it carries none), so a saved copy made for one account is never shown to another.
  const hash = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; return h.toString(36); };
  function viewerTag() {
    const s = session();
    if (!s) return '';
    let sub = '';
    try { sub = JSON.parse(atob(s.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || ''; } catch (_) {}
    return hash(String(sub || s));
  }

  // getProfile with only a session answers with the signed-in player's own profile. undefined when it
  // could not be read: the page then shows neither the player nor a Sign in button.
  async function signedIn(signal) {
    const s = session();
    if (!s) { self = null; return null; }
    if (self?.session === s) return self.user;
    try {
      const user = (await post('getProfile', { session: s }, signal)).user || null;
      self = { session: s, user };
      return user;
    } catch (_) {
      return undefined;
    }
  }

  function storedMap(songId) {
    try {
      const raw = localStorage.getItem(MAP_PREFIX + songId);
      if (!raw) return undefined;
      const entry = JSON.parse(raw);
      if (Date.now() - entry.at > MAP_TTL) return undefined;
      return entry.meta;
    } catch (_) {
      return undefined;
    }
  }

  // Map details live in Rhythia's own site storage (about 1 KB each), which Rhythia also needs for its
  // sign-in. Once a day the expired ones go, and only the newest MAP_MAX stay.
  const MAP_MAX = 1000, SWEEP_KEY = 'rhythiax_exodus_map_sweep';
  let swept = false;
  function sweepMaps() {
    try {
      if (Date.now() - Number(localStorage.getItem(SWEEP_KEY) || 0) < 864e5) return;
      localStorage.setItem(SWEEP_KEY, String(Date.now()));
      const keep = [];
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith(MAP_PREFIX) || k === SWEEP_KEY) continue;
        let at = 0;
        try { at = JSON.parse(localStorage.getItem(k)).at || 0; } catch (_) {}
        if (Date.now() - at > MAP_TTL) localStorage.removeItem(k); else keep.push([at, k]);
      }
      keep.sort((a, b) => b[0] - a[0]).slice(MAP_MAX).forEach(([, k]) => localStorage.removeItem(k));
    } catch (_) {}
  }

  // A map asked for again while its request runs (score art and map types load together) waits for
  // that request instead of sending another; if it was cancelled for the other caller, it asks itself.
  const metaRuns = new Map();
  async function mapMeta(songId, signal) {
    if (!swept) setTimeout(sweepMaps, 3000);
    swept = true;
    const cached = storedMap(songId);
    if (cached !== undefined) return cached;
    const running = metaRuns.get(songId);
    if (running) {
      try { return await running; } catch (err) { if (signal?.aborted) throw err; }
    }
    const run = fetchMeta(songId, signal);
    metaRuns.set(songId, run);
    run.catch(() => {}).finally(() => { if (metaRuns.get(songId) === run) metaRuns.delete(songId); });
    return run;
  }

  async function fetchMeta(songId, signal) {
    let meta = null;
    try {
      const b = (await post('getBeatmapPageById', { mapId: songId, session: '' }, signal)).beatmap || {};
      if (b.image) {
        const p = b.previewImage || {};
        meta = { img: p.medium || b.image, thumb: p.small || b.image, mapper: b.ownerUsername, stars: b.starRating, mapId: b.id, length: b.length, file: b.beatmapFile };
      }
    } catch (err) {
      if (signal?.aborted) throw err;
      return null;
    }
    keepMeta(songId, meta);
    return meta;
  }
  function keepMeta(songId, meta) {
    try { localStorage.setItem(MAP_PREFIX + songId, JSON.stringify({ at: Date.now(), meta })); } catch (_) {}
  }

  // With online history on, the history service gives the details of the maps on Rhythia's Ranked and Qualified
  // lists, up to 100 a request (its copy of the same fields Rhythia's map page has), so a profile seen for the first
  // time asks Rhythia's map page only for the others. Song id -> details, kept as fetchMeta keeps them.
  async function serverMeta(ids, signal) {
    const out = {};
    const keys = ids.filter(id => typeof id === 'string' && id.length <= 512 && storedMap(id) === undefined && !metaRuns.has(id));
    if (!keys.length || !(await historyAllowed())) return out;
    for (const [id, c] of await Vps().cards(RhythiaX.Net.fetch, keys, signal)) {
      if (!c?.art || !(c.id > 0)) continue;
      out[id] = { img: c.art, thumb: c.thumb || c.art, mapper: c.mapper, stars: c.stars, mapId: c.id, length: c.length, file: c.file };
      keepMeta(id, out[id]);
    }
    return out;
  }

  async function mapMetaAll(ids, signal) {
    const out = await serverMeta(ids, signal);
    ids = ids.filter(id => !(id in out));
    let next = 0;
    const worker = async () => {
      while (next < ids.length) {
        const id = ids[next++];
        const meta = await mapMeta(id, signal);
        if (meta) out[id] = meta;
      }
    };
    await Promise.all(Array.from({ length: Math.min(8, ids.length) }, worker));
    return out;
  }

  // How each map plays (jumps, streams, techs, varied, and whether it has quantum parts), for the
  // profile's summaries, as the history service answers it, kept in one small list for a year that Classic
  // reads and writes too (shared/vps-client.js). The key changes whenever the way types are worked out does, so
  // old types go (1.3.0 kept them under rhythiax_exodus_styles; up to 1.4.0 this browser worked out the types
  // the service did not know).
  const Vps = () => RhythiaX.VpsClient;
  const STYLE_OLD = ['rhythiax_exodus_styles', 'rhythiax_exodus_styles3', 'rhythiax_exodus_styles4'];
  try { for (const k of STYLE_OLD) localStorage.removeItem(k); } catch (_) {}
  // With online history on, the history server answers the types of the maps it has read (up to 100 a call):
  // map id -> its answer (null for a map it has not read) for each map it answered. A failure stops there, and
  // the rest are asked again next time.
  async function serverStyles(ids, signal, onChunk) {
    const keys = ids.filter(id => typeof id === 'string' && id.length <= 512);
    if (!keys.length || !(await historyAllowed())) return new Map();
    return Vps().kinds(RhythiaX.Net.fetch, keys, signal, (_, done) => onChunk?.(done));
  }

  // The types of a map list's maps (by mapHash) that this browser or the history server already know, without
  // reading any map file. Map id -> style.
  async function knownStyles(songIds, signal) {
    const V = Vps(), list = V.readSaved(), out = new Map(), ask = [];
    for (const id of new Set(songIds)) { if (V.fresh(list[id])) { if (list[id][1] >= 0) out.set(id, V.styleOf(list[id])); } else ask.push(id); }
    for (const [id, e] of V.save(await serverStyles(ask, signal).catch(() => new Map()))) { const s = V.styleOf(e); if (s) out.set(id, s); }
    return out;
  }

  // Reimagined Search on the history server (shared/vps-client.js): Ranked and Qualified maps only. The types,
  // statuses, note and points above the results come from the server, so a type can be added there without a new
  // version. Online history only; pages are kept until the tab closes, so going back costs nothing.
  let searchTypes = null;
  const searchPages = new Map();
  // A refusal or failure of the history service (shared/vps-client.js answer()) in Exodus' words; any other error
  // is passed on as it is. busy: what a 429 means for this request (a search, or how a map plays).
  const SAYS = {
    // The search needs this installation's access key, which the service hands out a few times a day per address.
    key: 'This browser has no access key for the history service yet. Try again later.',
    unexpected: 'The history service sent an unexpected answer.',
  };
  const said = (err, busy = 'Too many map searches for now. Try again a little later.') => (!err?.reason ? err
    : new Error(err.reason === 'busy' ? busy : SAYS[err.reason] || `The history service did not answer (HTTP ${err.status}).`));
  async function mapSearchTypes(signal) {
    if (!(await historyAllowed())) return null;
    if (!searchTypes) searchTypes = await Vps().searchTypes(RhythiaX.Net.fetch, signal).catch(err => { throw said(err); });
    return searchTypes;
  }
  // q: { statuses, types, quantum, stars: {min, max}, length: {min, max} (seconds), mapper, title, explicit, order,
  // reverse, page }. Answers { total, page, pages, maps } with the maps as the map list's cards show them.
  async function mapSearch(q, signal) {
    if (!(await historyAllowed())) throw new Error('Searching by map type needs online history.');
    const key = JSON.stringify(q), hit = searchPages.get(key);
    if (hit) return hit;
    const r = await Vps().search(RhythiaX.Net.fetch, q, signal).catch(err => { throw said(err); });
    const data = {
      total: r.total || 0, page: r.page || q.page, perPage: r.perPage || 30, pages: r.pages || 0,
      maps: (r.maps || []).map(m => ({ id: m.id, title: m.title, mapper: m.mapper, mapperId: m.mapperId, stars: m.stars, difficulty: m.difficulty,
        length: m.length, plays: m.plays, img: m.art || m.thumb, thumb: m.thumb || m.art, status: m.status, qualified: m.status === 'QUALIFIED',
        explicit: m.explicit === true, hash: m.key, type: m.type, quantum: m.quantum === true })),
    };
    searchPages.set(key, data);
    if (searchPages.size > 200) searchPages.delete(searchPages.keys().next().value);
    return data;
  }
  // How one map plays, for the map and score pages (POST /api/maps/plays, online history only): null without it,
  // otherwise the service's answer, whose state is done (type, tags, shares and the chart: parts in order and notes
  // per half second), pending or queued (read within a day), missing, unreadable, full or unknown. key is a score's
  // song id or the map page's map hash, id the map's number. Answers that are done are kept until the tab closes.
  const playsPages = new Map();
  async function mapPlays(key, id, signal, file) {
    if (!(await historyAllowed())) return basicPlays(key, id, signal, file);
    // A map without its hash cannot be asked about: the service has not read it (not "turn on online history").
    if (typeof key !== 'string' || !key || key.length > 512) return { state: 'unknown' };
    const num = Number(id), k = `${key}|${num || ''}`;
    if (playsPages.has(k)) return playsPages.get(k);
    const r = await Vps().answer(await Vps().plays(RhythiaX.Net.fetch, key, id, signal)).catch(err => { throw said(err, 'The history service is busy right now. Try again a little later.'); });
    if (!r || typeof r.state !== 'string') throw new Error(SAYS.unexpected);
    if (r.state === 'done') { playsPages.set(k, r); if (playsPages.size > 50) playsPages.delete(playsPages.keys().next().value); }
    return r;
  }
  // Map types without online history (shared/map-kinds-basic.js), when the player turned them on in the popup.
  // A map's file address: from its saved details, or Rhythia's map page (by song id or map number).
  const Basic = () => RhythiaX.MapKindsBasic;
  async function fileBySong(songId, signal) {
    const meta = await mapMeta(songId, signal).catch(() => null);
    if (meta?.file) return meta.file;
    return (await post('getBeatmapPageById', { mapId: songId, session: '' }, signal)).beatmap?.beatmapFile || null;
  }
  async function basicKinds(songIds, signal, onProgress) {
    if (!Basic()) return new Map();
    return Basic().kinds(songIds, { signal, fileOf: fileBySong, onProgress });
  }
  // True when map types come from this browser: no online history and the setting on.
  async function basicKindsOn() {
    return Boolean(Basic()) && !(await historyAllowed()) && (await Basic().enabled());
  }
  // The map and score pages without online history: { state: 'basic', kind, quantum } when this browser could
  // work the type out, null otherwise (they then offer online history as before).
  async function basicPlays(key, id, signal, file) {
    if (!Basic() || typeof key !== 'string' || !key || !(await Basic().enabled())) return null;
    const fileOf = async () => file
      || (Number(id) > 0 ? (await post('getBeatmapPage', { id: Number(id), session: '' }, signal)).beatmap?.beatmapFile || null : fileBySong(key, signal));
    const got = (await Basic().kinds([key], { signal, fileOf })).get(key);
    return got ? { state: 'basic', kind: got.kind, quantum: got.quantum } : null;
  }

  // The signed-in player's Lock top 100, as map ids, for "Not in my top 100". null when signed out.
  let myTop = null;
  async function myTopMaps(signal) {
    const me = await signedIn(signal);
    if (!me?.id) return null;
    if (myTop?.id === me.id && Date.now() - myTop.at < 10 * 60 * 1000) return myTop.ids;
    const r = await post('getUserScores', { session: session(), id: me.id, limit: 100 }, signal);
    myTop = { id: me.id, at: Date.now(), ids: new Set((r.top || []).map(s => s.songId).filter(Boolean)) };
    return myTop.ids;
  }

  // Map id -> style. With online history it comes from the history service: a map the service has not read yet
  // comes back as null and is asked again the next day. Without it come the types saved before and, when the
  // player turned on "Map types without online history", the ones this browser works out from the map files.
  // onProgress(done, total) runs after each answer.
  async function mapStyles(songIds, signal, onProgress) {
    const V = Vps(), list = V.readSaved(), out = new Map(), todo = [];
    for (const id of new Set(songIds)) { if (V.fresh(list[id])) out.set(id, V.styleOf(list[id])); else todo.push(id); }
    if (!todo.length) return out;
    // Without online history: map types worked out in this browser, when the player turned them on
    // (shared/map-kinds-basic.js; approximate, without Techs).
    if (!(await historyAllowed())) {
      const known = out.size, basic = await basicKinds(todo, signal, (done, total) => onProgress?.(known + done, known + total));
      for (const [id, s] of basic) out.set(id, s);
      return out;
    }
    const known = await serverStyles(todo, signal, done => onProgress?.(out.size + done, out.size + todo.length));
    for (const [id, e] of V.save(known)) out.set(id, V.styleOf(e));
    return out;
  }
  const storedStyles = songIds => { const V = Vps(), list = V.readSaved(), out = new Map(); for (const id of songIds) if (V.fresh(list[id])) out.set(id, V.styleOf(list[id])); return out; };

  // Community history follows the extension's one consent rule (RhythiaX.Consent, shared/consent.js):
  // only after the current consent version and a cloud or hybrid sync mode. Exodus reads that setting
  // itself and sends the request through RhythiaX.Net, so the page never waits for Classic's scripts.
  function storageGet(keys) {
    return new Promise(resolve => {
      try { chrome.storage.local.get(keys, r => resolve(chrome.runtime?.lastError ? {} : (r || {}))); } catch (_) { resolve({}); }
    });
  }

  // ─── Memory in this tab ──────
  // The answers kept in memory are capped: past the limit the oldest one goes, so a long session
  // across many pages does not keep growing.
  const MEMO_MAX = 20, HIST_MEMO_MAX = 2000;
  function remember(map, key, value, max = MEMO_MAX) {
    map.delete(key);
    map.set(key, value);
    if (map.size > max) map.delete(map.keys().next().value);
  }

  // ─── Saved copies ──────
  // Every saved copy has its own storage key (prefix + id), with a small index beside it (id → when the copy
  // was last saved or found unchanged). chrome.storage tells every open tab and the popup the old and the new
  // value of whatever changed, so one big object of all copies would travel to all of them on every save.
  // A copy that has not changed (its fetch time aside) is not written again: only its time in the index moves,
  // and the copy itself is rewritten at most every six hours, so its own fetch time stays close.
  // Saves from every Rhythia tab take turns through one Web Lock per shelf, so no tab writes the index from a
  // read another tab has already overtaken.
  const REWRITE = 6 * 36e5;
  // chrome.storage may hand an object back with its keys in another order, so copies are compared key-sorted.
  const sorted = v => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k]])) : x));
  const sameCopy = (a, b) => { const plain = d => sorted(d && typeof d === 'object' && !Array.isArray(d) ? { ...d, fetchedAt: 0 } : d); return plain(a) === plain(b); };
  const withLock = (name, fn) => (typeof navigator !== 'undefined' && navigator.locks?.request ? navigator.locks.request(name, fn) : fn());
  // fix(data) (optional) returns a cleaned copy of an entry saved by an earlier version, or null to keep it.
  function shelf(prefix, max, ttl, fix) {
    const INDEX = prefix + 'index', key = id => prefix + id;
    const live = at => Date.now() - at < ttl;
    let queue = Promise.resolve();
    const turn = fn => (queue = queue.then(() => withLock(INDEX, fn)).catch(() => {}));
    // Several copies at once, each with the later of its own time and its index time.
    async function getMany(ids) {
      if (!ids.length) return {};
      const got = await storageGet([INDEX, ...ids.map(key)]), idx = got[INDEX] || {}, out = {};
      for (const id of ids) {
        const e = got[key(id)], at = Math.max(e?.at || 0, idx[id] || 0);
        if (e && live(at)) out[id] = { ...e, at };
      }
      return out;
    }
    const get = async id => (await getMany([String(id)]))[String(id)] || null;
    // entries: [[id, data]]. valid() (optional) is asked again when this save's turn comes, and again once the
    // stored copies are read: false drops the save (what it holds went out of date while it waited).
    function put(entries, valid) {
      if (!entries.length) return queue;
      if (!sweepAsked) { sweepAsked = true; setTimeout(sweepShelves, 5000); }
      return turn(async () => {
        if (valid && !valid()) return;
        const now = Date.now(), got = await storageGet([INDEX, ...entries.map(([id]) => key(id))]);
        if (valid && !valid()) return;
        const idx = { ...(got[INDEX] || {}) }, values = {};
        for (const [id, data] of entries) {
          const old = got[key(id)];
          idx[id] = now;
          if (!(old && now - old.at < REWRITE && sameCopy(old.data, data))) values[key(id)] = { at: now, data };
        }
        const keep = new Set(Object.entries(idx).filter(([, at]) => live(at)).sort((a, b) => b[1] - a[1]).slice(0, max).map(([id]) => id));
        const drop = Object.keys(idx).filter(id => !keep.has(id));
        for (const id of drop) { delete idx[id]; delete values[key(id)]; }
        await chrome.storage.local.set({ ...values, [INDEX]: idx });
        if (drop.length) await chrome.storage.local.remove(drop.map(key));
      });
    }
    // One id, a list of ids, or every indexed id a test accepts.
    function remove(ids) {
      return turn(async () => {
        const idx = { ...((await storageGet([INDEX]))[INDEX] || {}) };
        const gone = typeof ids === 'function' ? Object.keys(idx).filter(ids) : [].concat(ids).map(String);
        if (!gone.length) return;
        for (const id of gone) delete idx[id];
        await chrome.storage.local.set({ [INDEX]: idx });
        await chrome.storage.local.remove(gone.map(key));
      });
    }
    // Copies the index no longer lists (two tabs of an earlier version saving at once) or that expired, and
    // entries an earlier version saved in an older shape.
    function sweep(allKeys) {
      return turn(async () => {
        const idx = { ...((await storageGet([INDEX]))[INDEX] || {}) };
        for (const id of Object.keys(idx)) if (!live(idx[id])) delete idx[id];
        const lost = allKeys.filter(k => k.startsWith(prefix) && k !== INDEX && !(k.slice(prefix.length) in idx));
        const fixed = {};
        if (fix) {
          const got = await storageGet(Object.keys(idx).map(key));
          for (const [k, e] of Object.entries(got)) { const data = e?.data && fix(e.data); if (data) fixed[k] = { ...e, data }; }
        }
        await chrome.storage.local.set({ ...fixed, [INDEX]: idx });
        if (lost.length) await chrome.storage.local.remove(lost);
      });
    }
    return { get, getMany, put, remove, sweep };
  }
  // Once a week, the first time something is saved: the shelves drop what their index lost.
  const SHELF_SWEEP_KEY = 'rhythiax_exodus_shelf_sweep';
  let sweepAsked = false;
  function sweepShelves() {
    try {
      if (Date.now() - Number(localStorage.getItem(SHELF_SWEEP_KEY) || 0) < 7 * 864e5) return;
      // Only the key names are read: a browser without getKeys skips the sweep rather than load every stored
      // value (own-theme pictures and videos among them) into a Rhythia tab.
      const L = chrome.storage.local;
      if (typeof L.getKeys !== 'function') return;
      localStorage.setItem(SHELF_SWEEP_KEY, String(Date.now()));
      Promise.resolve(L.getKeys())
        .then(keys => Promise.all([snaps, pages, hists].map(s => s.sweep(keys)))).catch(() => {});
    } catch (_) {}
  }

  // ─── Community history: the player's choice, and the popup's Clear history ──────
  // Without RhythiaX.Consent nothing is allowed.
  const allowedIn = ds => RhythiaX.Consent?.historyAllowed(ds) === true;
  async function historyAllowed() {
    const { rhythiaxDataSettings: ds } = await storageGet(['rhythiaxDataSettings']);
    return allowedIn(ds);
  }
  // Clear history, or a switch to This device, reaches open tabs here: what this tab keeps goes, answers to
  // requests sent before are neither shown nor saved (histGen), and the shell draws the page again
  // (onHistoryChange). The copies on disk go in the background (background/storage-mutation-authority.js).
  let histGen = 0;
  const historyListeners = [];
  function dropHistory() {
    histGen++;
    histMemo.clear(); cmpMemo.clear(); nearMemo.clear(); histLooked.clear(); histDirty.clear(); clearTimeout(histWrite);
  }
  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      const ds = changes.rhythiaxDataSettings;
      const why = changes.rhythiax_history_clear_generation ? 'cleared' : ds && allowedIn(ds.oldValue) && !allowedIn(ds.newValue) ? 'off' : '';
      if (!why) return;
      dropHistory();
      for (const fn of historyListeners) { try { fn(why); } catch (_) {} }
    });
  } catch (_) {}

  // A profile's daily history: { list, recent } (recent: the VPS sent only the last days, as it does without a
  // key when keys are required), { list: [] } when there is none or online history is off, or null when it
  // could not be read (offline, refused, slow): the caller then keeps what it had. A full list is reused for
  // three hours (the score page shares it). The wait is capped (maxWait), so a paused budget fails at once.
  // The cap is as long as Classic's for a late answer: no page waits for it, and the background may first have
  // to wake up and ask for this installation's key (background/vps-access.js gives each request 10 s).
  const HIST_WAIT = 20000;
  async function history(id, signal) {
    if (!(await historyAllowed())) return { list: [] };
    const hit = histMemo.get(Number(id));
    if (hit && !hit.short && Date.now() - hit.at < HIST_FRESH) return { list: hit.list };
    const gen = histGen;
    let res, body;
    try {
      res = await RhythiaX.Net.fetch(`${VPS}${Number(id)}/history`, { headers: { Accept: 'application/json' }, signal, maxWait: HIST_WAIT });
      if (res.status === 404) return { list: [] };
      if (!res.ok) return null;
      body = await res.json();
    } catch (_) {
      return null;
    }
    if (!Array.isArray(body?.history)) return null;
    if (body.recentOnly) return { list: body.history, recent: true };
    if (gen === histGen) remember(histMemo, Number(id), { at: Date.now(), list: body.history }, HIST_MEMO_MAX);
    return { list: body.history };
  }
  // How a profile's current top compares with players ranked near it (same consent rule as the history):
  // the server's answer, reused for half an hour, { reason: 'off' } without online history, { reason: 'unknown' }
  // for a player it has no top for, or null when it could not be read.
  const CMP_FRESH = 30 * 60 * 1000, cmpMemo = new Map();
  async function compare(id, mode, signal) {
    if (!(await historyAllowed())) return { available: false, reason: 'off' };
    const key = `${Number(id)}:${mode}`, hit = cmpMemo.get(key);
    if (hit && Date.now() - hit.at < CMP_FRESH) return hit.body;
    const gen = histGen;
    return Vps().compare(RhythiaX.Net.fetch, Number(id), mode, signal, body => { if (gen === histGen) remember(cmpMemo, key, { at: Date.now(), body }); });
  }
  // Near your rank on the map list: the maps the players ranked near the signed-in player have in their Lock top
  // and that player has not, as the map list's cards with how many of them have each one. { reason: 'off' } without
  // online history, { reason: 'signed_out' } signed out, the service's { available: false, reason } otherwise, null
  // when it could not be read. Reused for half an hour, like the comparison.
  const nearMemo = new Map();
  async function nearMaps(signal) {
    if (!(await historyAllowed())) return { available: false, reason: 'off' };
    const me = await signedIn(signal).catch(() => null);
    if (!me?.id) return { available: false, reason: 'signed_out' };
    const id = Number(me.id), hit = nearMemo.get(id);
    if (hit && Date.now() - hit.at < CMP_FRESH) return hit.body;
    const gen = histGen;
    const body = await Vps().nearMaps(RhythiaX.Net.fetch, id, signal, b => {
      if (gen !== histGen || !b.available) return;
      b.maps = (Array.isArray(b.maps) ? b.maps : []).filter(m => Number(m?.id) > 0).map(m => ({ id: m.id, title: m.title, mapper: m.mapper, stars: m.stars,
        difficulty: m.difficulty, length: m.length, plays: m.plays, img: m.art || m.thumb, thumb: m.thumb || m.art, status: m.status || '',
        explicit: m.explicit === true, hash: m.key, players: m.players, above: m.above, below: m.below, rp: m.rp, speed: m.speed }));
    });
    if (body && gen === histGen) remember(nearMemo, id, { at: Date.now(), body });
    return body;
  }
  // A short answer fills in the days it covers; the older days stay as they were.
  const withRecent = (old, recent) => { const from = recent[0]?.date; return [...(old || []).filter(d => d?.date && (!from || d.date < from)), ...recent]; };

  // Achievements are the same for everyone and rarely change. null when they could not be read.
  async function allAchievements(signal) {
    try {
      const hit = JSON.parse(localStorage.getItem(ACH_KEY) || 'null');
      if (hit && Date.now() - hit.at < 7 * 864e5) return hit.list;
    } catch (_) {}
    try {
      const list = (await post('getAchievements', {}, signal)).achievements || [];
      try { localStorage.setItem(ACH_KEY, JSON.stringify({ at: Date.now(), list })); } catch (_) {}
      return list;
    } catch (_) {
      return null;
    }
  }

  // The last few profiles are kept so a visit can paint at once and refresh quietly. They hold no part of the
  // viewer: who is signed in, and whether this is their own profile, come from the session on every paint, and
  // Rhythia's friend_state (whether the viewer has added this player) is not saved either.
  // Copies from 1.3.0 still carry those; they are left out on reading and cleaned in the weekly sweep.
  const noViewer = d => {
    const friend = d?.profile && typeof d.profile === 'object' && 'friend_state' in d.profile;
    if (!d || !('owner' in d || 'signedIn' in d || friend)) return null;
    const { owner, signedIn, ...rest } = d;
    if (friend) rest.profile = (({ friend_state, ...p }) => p)(d.profile);
    return rest;
  };
  const snaps = shelf('rhythiaxExodusSnap:', SNAP_MAX, SNAP_TTL, noViewer);
  // Under This device the community part of a saved history is not shown: only the last point, Rhythia's own.
  // A copy without the profile or its scores (saved by an earlier version, or cut short) is not shown. One without
  // a history is: Clear history and This device take it out of every saved copy (background).
  const whole = d => Boolean(d?.profile && d.scores && typeof d.scores === 'object');
  async function snapshot(id) {
    const data = (await snaps.get(id))?.data;
    if (!whole(data)) return null;
    const out = noViewer(data) || data;
    for (const k of ['achievements', 'pinned', 'history']) if (!Array.isArray(out[k])) out[k] = [];
    if (!(await historyAllowed())) out.history = (out.history || []).slice(-1);
    return out;
  }

  // Data whose requests started before the player changed something must not come back.
  const forgotAt = {};
  const stale = (id, startedAt) => Boolean(forgotAt[id] && startedAt < forgotAt[id]);
  function saveSnapshot(id, data, startedAt, gen) {
    if (stale(id, startedAt) || gen !== histGen) return;
    snaps.put([[id, noViewer(data) || data]], () => gen === histGen);
  }

  // Today's live numbers close the history, so the newest point always matches the profile.
  function withToday(hist, user, stats) {
    const today = new Date().toISOString().slice(0, 10);
    const live = {
      date: today,
      skillPoints: user.skill_points,
      globalRank: user.position,
      countryRank: user.country_position,
      playCount: user.play_count,
      squaresHit: user.squares_hit,
      avgAccuracy: stats?.averageAccuracy ?? hist.at(-1)?.avgAccuracy ?? 0,
      totalScores: stats?.totalScores,
      averageRhythmPoints: stats?.averageRhythmPoints,
    };
    const list = hist.filter(d => d?.date && d.date < today);
    list.push(live);
    return list;
  }

  // A profile: the Rhythia requests its first paint needs, all at once. The community history is not waited
  // for: if it has not answered by the time Rhythia has, the profile comes with the history of the copy it
  // falls back on, and historyLate brings the new one (or null) within HIST_WAIT. A request that failed (pins,
  // showcase, achievements, history) keeps what that copy had instead of standing in as empty, and data with
  // a failed part and nothing to fall back on is shown but not saved. prev: the copy to fall back on when the
  // caller has a newer one than the saved one (the profile on screen, for a refresh after Settings).
  // startedAt: when the requests went out (stale() tells whether the player changed something since).
  async function load(id, signal, prev) {
    const pid = Number(id), s = session(), startedAt = Date.now(), gen = histGen;
    let hist = null, histDone = false;
    // HIST_WAIT is the history request's own maxWait; the timer only covers a limiter that does not know it.
    const histP = Promise.race([history(pid, signal), new Promise(r => setTimeout(r, HIST_WAIT + 1000, null))])
      .then(h => { hist = h || null; histDone = true; return hist; });
    const [prof, scores, pins, , ach, showcase, saved] = await Promise.all([
      post('getProfile', { session: s, id: pid }, signal),
      post('getUserScores', { session: s, id: pid, limit: 100 }, signal),
      post('getPinnedScores', { session: '', id: pid }, signal).catch(() => null),
      signedIn(signal),
      allAchievements(signal),
      post('getProfileShowcase', { session: '', id: pid }, signal).catch(() => null),
      prev !== undefined ? prev : snapshot(pid).catch(() => null),
    ]);
    const user = prof.user;
    if (!user) throw new Error('Player not found');
    const pinned = pins ? pins.pinnedScores || [] : saved?.pinned || [];
    const lost = (!pins && !saved?.pinned) || (!showcase && !saved?.showcase) || (!ach && !saved?.achievements);
    // What is on screen first comes first: pins, then the first page of top plays, then the rest of the Lock
    // lists the profile shows (Recent shows 20). Spin and VR art is asked for when that mode is opened (mapMetaFor).
    const ids = [];
    const add = list => { for (const sc of list || []) if (!ids.includes(sc.songId)) ids.push(sc.songId); };
    add(pinned); add((scores.top || []).slice(0, 10));
    const firstCount = ids.length;
    add(scores.top); add(scores.reign); add((scores.lastDay || []).slice(0, 20));
    const askCount = ids.length;
    for (const k of LISTS) add(scores[k]);
    // Map art already cached paints now; the rest is filled in once it arrives.
    const meta = Object.fromEntries(ids.map(sid => [sid, storedMap(sid)]).filter(([, m]) => m));
    const missing = ids.slice(0, askCount).filter(sid => !(sid in meta));
    // Once the history was cleared or turned off after the requests went out, neither the answer nor the
    // copy read before counts: only today's own numbers are left.
    const histOf = h => (gen !== histGen ? [] : h?.recent ? withRecent(saved?.history, h.list) : h ? h.list : saved?.history || []);
    const build = h => withToday(histOf(h), user, scores.stats);
    const data = {
      fetchedAt: new Date().toISOString(),
      profile: user,
      scores: Object.fromEntries(KEEP.map(k => [k, scores[k]])),
      pinned,
      showcase: showcase ? { revision: showcase.revision || 0, items: Array.isArray(showcase.items) ? showcase.items : [] } : saved?.showcase || { revision: 0, items: [] },
      meta,
      history: build(histDone ? hist : null),
      achievements: ach || saved?.achievements || [],
    };
    const firstIds = ids.slice(0, firstCount);
    const soon = missing.filter(sid => firstIds.includes(sid)), later = missing.filter(sid => !firstIds.includes(sid));
    const metaFirst = soon.length ? mapMetaAll(soon, signal) : null;
    const metaPending = missing.length ? Promise.resolve(metaFirst).then(a => mapMetaAll(later, signal).then(b => ({ ...(a || {}), ...b }))) : null;
    const historyLate = histDone ? null : histP.then(h => (h && gen === histGen ? build(h) : null));
    // Saved once (each save travels to every tab), when the history is in. Map art that arrives later is kept
    // per map (MAP_PREFIX), so the next visit has it without a second save here.
    Promise.resolve(historyLate).then(late => { if (!lost) saveSnapshot(pid, late ? { ...data, history: late } : data, startedAt, gen); });
    return { data, startedAt, metaFirst, metaPending, historyLate };
  }

  // ─── Showcase search (same sources and shapes as Rhythia's own picker) ──────
  const previewOk = u => (u && /^https?:\/\//.test(u) ? u : null);
  async function searchShowcase({ kind, text, page = 1, ownerId, skinType = 'rhs' }, signal) {
    if (kind === 'beatmap') {
      const r = await post('getBeatmaps', { session: '', page, textFilter: text, creator: ownerId }, signal);
      return {
        totalPages: Math.ceil((r.total || 0) / (r.viewPerPage || 50)),
        items: (r.beatmaps || []).map(b => ({
          kind, id: String(b.id), title: b.title || 'Untitled beatmap', creator: b.ownerUsername || 'Unknown creator',
          subtitle: `${(b.starRating || 0).toFixed(2)} ★ · ${b.qualified ? 'Qualified' : b.status || 'Unranked'}`,
          previewUrl: previewOk(b.previewImage?.medium || b.previewImage?.small || b.image),
        })),
      };
    }
    if (kind === 'skin') {
      const r = await post('getSkinAssets', { assetType: skinType, search: text, page, ownerId, itemsPerPage: 12 }, signal);
      return {
        totalPages: r.totalPages || 0,
        items: (r.assets || []).map(a => ({
          kind, id: a.id, title: a.name, creator: a.owner?.username || '', subtitle: `${(a.downloadCount || 0).toLocaleString('en-US')} downloads`,
          previewUrl: previewOk(a.assetType === 'rhs' ? a.previewUrl : a.previewUrl || a.url), skinType: a.assetType, colors: a.colors || undefined,
        })),
      };
    }
    const r = await post('getCollections', { session: '', page, search: text, owner: ownerId, itemsPerPage: 12 }, signal);
    return {
      totalPages: r.totalPages || 0,
      items: (r.collections || []).map(c => ({
        kind, id: String(c.id), title: c.title || 'Untitled collection', creator: c.ownerUsername || '',
        subtitle: `${(c.beatmapCount || 0).toLocaleString('en-US')} beatmaps`, previewUrl: null,
      })),
    };
  }

  // ─── The signed-in player's actions ──────
  function needSession() {
    const s = session();
    if (!s) throw new Error('Sign in to Rhythia first');
    return s;
  }

  // Social links live in about_me as trailing comments, as Rhythia writes them:
  // <!--rhythia-social:URL--> for the first and <!--rhythia-social-2:URL--> for the second.
  function composeAboutMe(bio, links) {
    const tail = links.filter(Boolean).map((l, i) => `<!--rhythia-social${i ? `-${i + 1}` : ''}:${encodeURIComponent(l)}-->`).join('\n');
    return [String(bio || '').trim(), tail].filter(Boolean).join('\n');
  }

  const actions = {
    saveAbout: (bio, links) => post('editAboutMe', { session: needSession(), data: { about_me: composeAboutMe(bio, links) } }),
    setPinned: (scoreId, pinned) => post('setScorePinned', { session: needSession(), scoreId: Number(scoreId), pinned: Boolean(pinned) }),
    addFriend: profileId => post('editProfileFriend', { session: needSession(), profileId: Number(profileId), action: 'add' }),
    removeFriend: profileId => post('editProfileFriend', { session: needSession(), profileId: Number(profileId), action: 'remove' }),
    // Rhythia's report: one of its reasons, with the player's note after a dash.
    report: (profileId, reason, note) => post('reportProfile', { profileId: Number(profileId), description: note ? `${reason} - ${note}` : reason, session: needSession() }),
    // Rhythia answers with status "ok" and the new list, or "supporter_required".
    setShowcase: (expectedRevision, items) => post('setProfileShowcase', {
      session: needSession(), expectedRevision, items: items.map(({ kind, id }) => ({ kind, id: String(id) })),
    }),
  };

  // ─── Notifications (core/notify.js): Rhythia's own list, clan invites among them ──────
  // getNotifications answers {notifications: [{id, title, message, href, avatarUrl, dismissible, invite}], pendingCount}.
  const notes = {
    list: async signal => {
      const r = await post('getNotifications', { session: needSession() }, signal);
      return { items: Array.isArray(r.notifications) ? r.notifications : [], pending: Number(r.pendingCount) || 0 };
    },
    read: id => post('markNotificationRead', { session: needSession(), id }),
    // action is 'accept' or 'deny'; joining a clan changes the player's own profile.
    respond: async (inviteId, action) => { const r = await post('respondClanInvite', { session: needSession(), inviteId: Number(inviteId), action }); self = null; return r; },
  };

  // ─── The signed-in player's settings (core/account.js) ──────
  // The same requests Rhythia's own Settings window sends, so a save there and here mean the same.
  const account = {
    // Always fresh: a save sends the current avatar and banner back, so it must not use an old copy.
    profile: async signal => {
      const s = needSession();
      const user = (await post('getProfile', { session: s }, signal)).user || null;
      self = { session: s, user };
      return user;
    },
    login: signal => post('getOwnAuthSettings', { session: needSession() }, signal),
    // Whether the name can change now: a free first change, Name Change items, or a purchase.
    nameChange: async signal => {
      const res = await RhythiaX.Net.fetch(API + 'purchases', {
        method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'catalog', session: needSession() }), signal,
      });
      const json = await res.json();
      if (json?.error) throw new Error(json.error);
      return (json.products || []).find(p => p.code === 'name_change') || null;
    },
    save: async data => {
      let json;
      try {
        json = await post('editProfile', { session: needSession(), data });
      } catch (err) {
        const m = String(err.message || '').replace(/^editProfile: /, '');
        throw new Error(m.includes('profiles_computedUsername_key') ? 'This username is already taken.'
          : m.includes('Flag must be a valid country code') ? 'That flag is not valid.' : m || 'Rhythia did not save it.');
      }
      if (json && 'success' in json && !json.success) throw new Error('Rhythia did not save it.');
      self = null;
      return json;
    },
  };

  // ─── Home page ──────
  const HOME_KEY = 'rhythiaxExodusHome';
  const slimPlayer = u => ({
    id: u.id, username: u.username, avatar: u.avatar_url, flag: u.flag, verified: Boolean(u.verified),
    rp: u.skill_points, spinRp: u.spin_skill_points, vrRp: u.vr_skill_points,
    position: u.position, spinPosition: u.spin_position, vrPosition: u.vr_position,
    change: u.rank_change, spinChange: u.spin_rank_change, vrChange: u.vr_rank_change,
    clan: u.clans ? { id: u.clans.id, acronym: u.clans.acronym } : null,
  });
  const slimMap = b => ({
    id: b.id, title: b.title, mapper: b.ownerUsername, mapperId: b.owner, stars: b.starRating, difficulty: b.difficulty,
    length: b.length, plays: b.playcount, notes: b.noteCount, created: b.created_at,
    img: b.previewImage?.medium || b.image, thumb: b.previewImage?.small || b.image, file: b.beatmapFile || '',
  });

  async function storedHome() {
    const { [HOME_KEY]: hit } = await storageGet([HOME_KEY]);
    return hit && Date.now() - hit.at < SNAP_TTL ? hit.data : null;
  }
  // The saved home page. Its signed-in parts (the rank card, the friends) are shown only to the account they
  // were read for (meTag); anyone else gets them once the fresh page is in.
  async function homeSnapshot() {
    const data = await storedHome();
    if (!data) return null;
    const tag = viewerTag();
    return data.meTag === tag ? data : { ...data, me: tag ? undefined : null, friends: [], awards: data.awards ? { ...data.awards, voted: false } : null, meTag: tag };
  }

  // The first leaderboard page of one mode (50 players), shared by the home page's top ten, Compare's suggestions
  // and the title panel: one request per mode, reused for two minutes.
  const firstPages = new Map();
  async function firstPage(mode, signal) {
    const hit = firstPages.get(mode);
    if (hit && Date.now() - hit.at < 120000) return hit.rows;
    const r = await post('getLeaderboard', { page: 1, session: session(), spin: mode === 'spin', vr: mode === 'vr' }, signal);
    const rows = r.leaderboard || [];
    firstPages.set(mode, { at: Date.now(), rows });
    return rows;
  }
  // The top ten of one mode; Lock comes with the page, Spin and VR on request.
  async function leaderboard(mode, signal) {
    return (await firstPage(mode, signal)).slice(0, 10).map(slimPlayer);
  }
  // What each of the first 50 places has (position, RP), for how far Grandmaster is (pages/profile-title.js).
  async function topPlaces(mode, signal) {
    const rpKey = mode === 'spin' ? 'spin_skill_points' : mode === 'vr' ? 'vr_skill_points' : 'skill_points';
    const posKey = mode === 'spin' ? 'spin_position' : mode === 'vr' ? 'vr_position' : 'position';
    return (await firstPage(mode, signal)).map(u => ({ position: u[posKey], rp: u[rpKey] })).filter(p => p.position > 0 && Number.isFinite(p.rp));
  }

  const timed = (promise, ms) => Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);

  // A part that failed keeps what the saved page had (the signed-in parts only for the same account), and a
  // page with a failed part and nothing to keep in its place is shown but not saved.
  async function loadHome(signal) {
    const s = session(), tag = viewerTag();
    // Rhythia's public stats can take a long time to answer; the page does not wait for them.
    const [stats, online, lock, maps, log, me, friends, prev, votes] = await Promise.all([
      timed(post('getPublicStats', {}, signal), 6000).catch(() => null),
      post('getOnlinePlayers', {}, signal).catch(() => null),
      leaderboard('normal', signal).catch(() => null),
      post('getBeatmaps', { session: '', page: 1, status: 'RANKED' }, signal).catch(() => null),
      post('getChangelog', { type: 'public', skip: 0, limit: 1 }, signal).catch(() => null),
      signedIn(signal),
      s ? post('getFriends', { session: s }, signal).catch(() => null) : { friends: [] },
      storedHome().catch(() => null),
      // Rhythia's yearly Community Votes (awards()). A year without an event answers with event null or an error;
      // Home then shows no event.
      awards(new Date().getUTCFullYear(), signal).catch(() => null),
    ]);
    const mine = prev && tag && prev.meTag === tag ? prev : null;
    // As on Rhythia: default "user…" names are left out and the first 70 are listed.
    const players = (online?.players || []).filter(p => p.name && !p.name.toLowerCase().startsWith('user'));
    // Without fresh stats, the last saved ones stand in; without those, their sections stay out.
    const data = {
      fetchedAt: new Date().toISOString(),
      stats: stats ? {
        beatmaps: stats.beatmaps, players: stats.profiles, scores: stats.scores, online: stats.onlineUsers,
        chart: (stats.countChart || []).map(p => ({ t: p.timestamp, v: p.value })),
      } : prev?.stats || null,
      clans: stats ? (stats.topClans || []).map(c => ({ id: c.id, name: c.name, acronym: c.acronym, avatar: c.avatar_url, members: c.member_count, rp: c.total_skill_points })) : prev?.clans || [],
      comments: stats ? (stats.lastComments || []).map(c => ({ user: c.username, userId: c.owner, text: String(c.content || '').trim(), mapId: c.beatmapPage, map: c.beatmapTitle })) : prev?.comments || [],
      online: online ? players.slice(0, 70).map(p => ({ id: p.id, name: p.name, avatar: p.profilePictureUrl })) : prev?.online || [],
      unnamed: online ? Math.max(0, (online.players || []).length - Math.min(70, players.length)) : prev?.unnamed || 0,
      leaderboard: { normal: lock || prev?.leaderboard?.normal || [] },
      maps: maps ? (maps.beatmaps || []).slice(0, 8).map(slimMap) : prev?.maps || [],
      changelog: log ? (Array.isArray(log) && log[0] ? { id: log[0].id, date: log[0].date, markdown: log[0].markdown } : null) : prev?.changelog ?? null,
      // undefined: signed in, but who could not be read.
      me: me ? slimPlayer({ ...me, rank_change: 0 }) : me === null ? null : mine?.me,
      friends: friends ? (friends.friends || []).map(f => ({ id: f.id, username: f.username, avatar: f.avatar_url })) : mine?.friends || [],
      // The event on Home (pages/home.js shows it only while its voting is open); voted is the signed-in player's.
      awards: votes ? (votes.event ? { year: votes.event.year, closesAt: votes.event.closesAt, phase: votes.event.phase, voted: Boolean(votes.ballot) } : null)
        : prev?.awards ? { ...prev.awards, voted: Boolean(mine?.awards?.voted) } : null,
      meTag: tag,
    };
    if (me) Object.assign(data.me, { countryPosition: me.country_position, plays: me.play_count });
    const lost = !prev && [online, lock, maps, log].some(x => x == null);
    if (stats && !lost) try { chrome.storage.local.set({ [HOME_KEY]: { at: Date.now(), data } }); } catch (_) {}
    return data;
  }

  // ─── Leaderboards ──────
  const BOARD_KEY = 'rhythiaxExodusBoard';
  const boardMemo = new Map();
  const histMemo = new Map();
  const boardKey = q => [q.flag || '', q.mode, q.inactive ? 1 : 0, q.page].join('|');

  async function boardSnapshot(q) {
    const k = boardKey(q), hit = boardMemo.get(k);
    if (hit && Date.now() - hit.at < 120000) return hit.data;
    const { [BOARD_KEY]: snap } = await storageGet([BOARD_KEY]);
    return snap?.key === k && Date.now() - snap.at < SNAP_TTL && snap.data ? noPosition(snap.data) : null;
  }
  // The viewer's own position is not saved (another account on this browser would see it); 1.3.0 copies
  // that still hold it are read without it.
  const noPosition = ({ userPosition, ...rest }) => rest;

  // One page of Rhythia's leaderboard (50 players) for a mode, country and page.
  async function board(q, signal) {
    const r = await post('getLeaderboard', {
      page: q.page, session: session(), spin: q.mode === 'spin', vr: q.mode === 'vr',
      include_inactive: Boolean(q.inactive), ...(q.flag ? { flag: q.flag } : {}),
    }, signal);
    const data = {
      fetchedAt: new Date().toISOString(), total: r.total || 0, perPage: r.viewPerPage || 50, userPosition: r.userPosition || 0,
      rows: (r.leaderboard || []).map(u => ({ ...slimPlayer(u), plays: u.play_count })),
    };
    const k = boardKey(q);
    remember(boardMemo, k, { at: Date.now(), data });
    try { chrome.storage.local.set({ [BOARD_KEY]: { key: k, at: Date.now(), data: noPosition(data) } }); } catch (_) {}
    return data;
  }

  // Community history for a page of players (same consent rule). The history is daily, so an
  // answer stays good for three hours and is still shown, while a newer one is fetched, for
  // three days (kept across reloads, trimmed to the last 40 days). One request to the VPS's
  // bulk route covers a whole page; where that route is not there yet, players are asked for
  // one by one, within the VPS's limits (shared/net.js); the first refusal stops the rest.
  // A bulk refusal (429) or failure is not followed by one-by-one requests: the server counts
  // players, and fifty single requests would spend the budget it just said was used up.
  // onPart(list) is called with what is known at once and again as more arrives. Cleared or turned off
  // history on the way stops it: nothing more reaches onPart, and the answer is null.
  const HIST_FRESH = 3 * 36e5;
  const HIST_STALE = 3 * 864e5;
  const HIST_MAX = 1500;
  // A short answer (recentOnly: the VPS wanted a key and had none) is kept in this tab only, for ten minutes.
  const RECENT_FRESH = 10 * 60e3;
  // A board's budget waits are capped too, so a paused VPS budget ends the wait at once instead of after it.
  const BOARD_WAIT = 20000;
  const NO_BULK_KEY = 'rhythiax_exodus_no_bulk';
  const trim = list => list.slice(-40).map(d => ({ date: d.date, skillPoints: d.skillPoints, globalRank: d.globalRank, countryRank: d.countryRank }));
  const hists = shelf('rhythiaxExodusHist:', HIST_MAX, HIST_STALE);
  // Only the players asked for are read from storage, each once per tab.
  const histLooked = new Set();
  async function loadHist(ids) {
    const want = ids.filter(id => !histMemo.has(id) && !histLooked.has(id));
    if (!want.length) return;
    if (histLooked.size > 5000) histLooked.clear();
    want.forEach(id => histLooked.add(id));
    const gen = histGen, kept = await hists.getMany(want.map(String));
    if (gen !== histGen) return;
    for (const [id, e] of Object.entries(kept)) if (!histMemo.has(Number(id))) remember(histMemo, Number(id), { at: e.at, list: e.data, short: true }, HIST_MEMO_MAX);
  }
  const freshFor = hit => (hit.recent ? RECENT_FRESH : HIST_FRESH);
  // Only the players fetched since the last save are written; short answers never are.
  let histWrite = 0;
  const histDirty = new Set();
  function keepHist(id) {
    histDirty.add(id);
    clearTimeout(histWrite);
    histWrite = setTimeout(() => {
      const ids = [...histDirty].filter(i => histMemo.has(i) && !histMemo.get(i).recent), gen = histGen;
      histDirty.clear();
      hists.put(ids.map(i => { const e = histMemo.get(i); return [i, e.short ? e.list : trim(e.list)]; }), () => gen === histGen);
    }, 400);
  }
  const noBulk = () => { try { return Number(localStorage.getItem(NO_BULK_KEY)) > Date.now(); } catch (_) { return false; } };
  async function bulkHistory(ids, signal) {
    if (noBulk()) return null;
    let res;
    try {
      res = await RhythiaX.Net.fetch(VPS.replace(/player\/$/, 'players/history'), { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ids, days: 30 }), signal, maxWait: BOARD_WAIT });
    } catch (err) {
      if (signal?.aborted) throw err;
      return false;
    }
    // Not on this VPS yet: ask one by one, and try the bulk route again in six hours.
    if (res.status === 404 || res.status === 405) { try { localStorage.setItem(NO_BULK_KEY, String(Date.now() + 6 * 36e5)); } catch (_) {} return null; }
    if (!res.ok) return false;
    const body = await res.json().catch(() => null), players = body?.players;
    return players && typeof players === 'object' ? { players, recent: Boolean(body.recentOnly) } : false;
  }
  // What the cache already holds for these players, without asking the VPS.
  async function historiesCached(ids) {
    if (!(await historyAllowed())) return null;
    await loadHist(ids);
    return Object.fromEntries(ids.filter(id => histMemo.has(id)).map(id => { const h = histMemo.get(id); return [id, h.short ? h.list : trim(h.list)]; }));
  }
  async function histories(ids, signal, onPart) {
    if (!(await historyAllowed())) return null;
    await loadHist(ids);
    const out = {}, todo = [], gen = histGen;
    for (const id of ids) {
      const hit = histMemo.get(id);
      if (hit) out[id] = hit.short ? hit.list : trim(hit.list);
      if (!hit || Date.now() - hit.at > freshFor(hit)) todo.push(id);
    }
    onPart?.({ ...out });
    if (!todo.length) return out;
    const got = await bulkHistory(todo.slice(0, 50), signal);
    if (gen !== histGen) return null;
    if (got === false) { onPart?.({ ...out }); return out; }
    if (got) {
      for (const id of todo.slice(0, 50)) {
        const list = trim(got.players[id] || []);
        remember(histMemo, id, { at: Date.now(), list, short: true, recent: got.recent }, HIST_MEMO_MAX);
        out[id] = list;
        if (!got.recent) keepHist(id);
      }
      onPart?.({ ...out });
      return out;
    }
    let next = 0, refused = false, last = 0;
    const worker = async () => {
      while (next < todo.length && !refused) {
        const id = todo[next++];
        let res;
        try {
          res = await RhythiaX.Net.fetch(`${VPS}${Number(id)}/history`, { headers: { Accept: 'application/json' }, signal, maxWait: BOARD_WAIT });
        } catch (err) {
          if (signal?.aborted) throw err;
          refused = true; // the server could not be reached in time; a refusal (429) is a status, handled below
          return;
        }
        if (res.status === 429) { refused = true; return; }
        // Only an answer, or "no history" (404), is kept; a server error is asked again next time.
        const body = res.ok ? await res.json().catch(() => null) : null;
        if (gen !== histGen || !(res.status === 404 || Array.isArray(body?.history))) continue;
        const list = body?.history || [], recent = Boolean(body?.recentOnly);
        remember(histMemo, id, recent ? { at: Date.now(), list: trim(list), short: true, recent } : { at: Date.now(), list }, HIST_MEMO_MAX);
        out[id] = trim(list);
        if (!recent) keepHist(id);
        // Redraw at most every half second while answers come in.
        if (Date.now() - last > 500) { last = Date.now(); onPart?.({ ...out }); }
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, todo.length) }, worker));
    if (gen !== histGen) return null;
    onPart?.({ ...out });
    return out;
  }

  // ─── Scores, maps and the map list ──────
  // The last answers are kept (memory, and up to 40 in storage for a week), so a page paints at
  // once from its saved copy and the fresh answer replaces it.
  const PAGES_MAX = 40;
  const pageMemo = new Map();
  const pages = shelf('rhythiaxExodusPage:', PAGES_MAX, SNAP_TTL);
  async function pageSnapshot(key) {
    const hit = pageMemo.get(key);
    if (hit) return hit.data;
    return (await pages.get(key))?.data || null;
  }
  function keepPage(key, data) {
    remember(pageMemo, key, { at: Date.now(), data });
    pages.put([[key, data]]);
    return data;
  }
  // After a change on Rhythia, the copies it made out of date go from memory and from storage.
  function dropPages(test) {
    pageMemo.forEach((_, k) => { if (test(k)) pageMemo.delete(k); });
    pages.remove(test);
  }

  const slimScore = s => ({
    id: s.id, rp: s.awarded_sp, acc: s.accuracy, misses: s.misses, mods: s.mods || [], speed: s.speed || 1, spin: Boolean(s.spin),
    passed: s.passed, at: s.created_at, userId: s.userId, username: s.username, avatar: s.avatar_url, flag: s.flag,
    clan: s.clans ? { id: s.clans.id, name: s.clans.name, acronym: s.clans.acronym } : null, place: s.place, total: s.totalScores,
  });
  const fullMap = b => b && ({
    ...slimMap(b), status: b.status, file: b.beatmapFile, art: b.previewImage?.large || b.imageLarge || b.image, offset: b.offset || 0,
    qualifiedBy: b.qualifiedByUsername, qualifiedById: b.qualifiedBy, updated: b.updated_at, description: b.description || '', tags: b.tags || '',
    explicit: Boolean(b.explicit), hash: b.mapHash,
    qualified: Boolean(b.qualified), qualifiedAt: b.qualifiedAt || null,
    vetos: (Array.isArray(b.vetos) ? b.vetos : []).map(v => ({ userId: v.userId ?? null, username: v.username || '', reason: String(v.veto_reason || ''), at: v.created_at || null })),
    trophy: b.trophyOwner ? { scoreId: b.trophyOwner.scoreId, rp: b.trophyOwner.awardedSp, userId: b.trophyOwner.userId, username: b.trophyOwner.username, avatar: b.trophyOwner.userAvatarUrl, clan: b.trophyOwner.clanName ? { id: b.trophyOwner.clanId, name: b.trophyOwner.clanName, acronym: b.trophyOwner.clanAcronym } : null } : null,
  });

  // One map page: the map, its top 50 for a mode (in one country, as Rhythia's own Global/country choice;
  // friends: only the signed-in player and their friends, Rhythia's Friends only) and, for a player, their
  // best there with its place. keep saves it under map:<id>:<mode>, so callers pass it only for a Global board; a
  // friends board is never saved.
  async function mapPage(id, mode = 'normal', userId = 0, signal, keep = !userId, country = '', friends = false) {
    const s = session();
    const r = await post('getBeatmapPage', { id: Number(id), session: userId && s ? s : '', ...(country ? { country } : {}), ...(friends ? { friendsOnly: true } : {}), mode, limit: 50, ...(userId ? { user_id: Number(userId) } : {}) }, signal);
    if (!r.beatmap) throw new Error('This map does not exist.');
    const data = { fetchedAt: new Date().toISOString(), map: fullMap(r.beatmap), scores: (r.scores || []).map(slimScore), mine: r.userScore ? slimScore(r.userScore) : null };
    // The saved copy leaves out the player's own best, so it never shows on another account or to a guest.
    if (keep && !friends) keepPage(`map:${id}:${mode}`, { ...data, mine: null });
    return data;
  }

  // A map's likes and dislikes, as Rhythia's map page shows them, with the signed-in player's own vote
  // (mine: 'like', 'dislike' or null). voteMap sets that vote; null takes it back. Both answer the new totals.
  const slimVotes = v => (v ? { likes: v.likes || 0, dislikes: v.dislikes || 0, mine: v.viewerVote || null } : null);
  async function mapVotes(mapId, signal) {
    const r = await post('getBeatmapVotes', { page: Number(mapId), session: session() }, signal);
    if (!r.votes) throw new Error('Votes unavailable.');
    return slimVotes(r.votes);
  }
  // Rhythia's yearly Community Votes, as its own window asks (pages/home.js votes()): the event and the signed-in
  // player's ballot ({event: {year, opensAt, closesAt, phase} | null, ballot: {map, player, revision, updatedAt} | null,
  // canVote, serverTime}; a guest sends an empty session), the eligible maps or players for a search (no session;
  // [{id, name, image, subtitle}]), and a ballot saved over the revision it was read at (0 for a first one).
  const awards = (year, signal) => post('yearlyAwards', { action: 'get', year, session: session() }, signal);
  const awardsSearch = async (category, query, signal) => (await post('yearlyAwards', { action: 'search', category, query }, signal)).candidates || [];
  async function saveAwards(year, mapId, playerId, revision) {
    const r = await post('yearlyAwards', { action: 'vote', year, session: needSession(), mapId: Number(mapId), playerId: Number(playerId), revision: Number(revision) || 0 });
    if (!r.ballot) throw new Error('Could not save your ballot. Please try again.');
    return r.ballot;
  }
  async function voteMap(mapId, vote) {
    const r = await post('setBeatmapVote', { session: needSession(), page: Number(mapId), vote: vote || null });
    if (!r.votes) throw new Error('Could not save your vote.');
    return slimVotes(r.votes);
  }

  // The owner adds or removes one tag of their map (action: 'add' or 'remove'); answers the map's new tags.
  async function tagMap(mapId, action, tag) {
    const r = await post('updateBeatmapTags', { session: needSession(), id: Number(mapId), action, tag });
    if (typeof r.tags !== 'string') throw new Error('Could not save tags. Please try again.');
    return { tags: r.tags };
  }

  // The owner changes their map page: any of description (up to 2,500 characters), explicit and offset (whole
  // milliseconds), as Rhythia's own Update window sends them; Rhythia checks the owner and the values again.
  async function editMap(mapId, fields) {
    await post('updateBeatmapPage', { session: needSession(), id: Number(mapId), ...fields });
    dropPages(k => k.startsWith(`map:${mapId}:`));
  }
  // The owner deletes their map page for good.
  async function deleteMap(mapId) {
    await post('deleteBeatmapPage', { session: needSession(), id: Number(mapId) });
    dropPages(k => k.startsWith(`map:${mapId}:`));
  }

  // Team Ranked: qualify a map, or veto a qualified one with a reason (Rhythia checks the badge itself).
  async function qualifyMap(mapId) {
    const r = await post('qualifyMap', { session: needSession(), mapId: Number(mapId) });
    dropPages(k => k.startsWith(`map:${mapId}:`));
    return r;
  }
  async function vetoMap(mapId, reason) {
    const r = await post('vetoMap', { session: needSession(), mapId: Number(mapId), reason });
    dropPages(k => k.startsWith(`map:${mapId}:`));
    return r;
  }

  // One score with the map it was played on, the top of that map and the player's best there.
  async function scorePage(id, signal) {
    const r = await post('getScore', { id: Number(id), session: '' }, signal);
    const sc = r.score;
    if (!sc) throw new Error('This score does not exist.');
    const byHash = await post('getBeatmapPageById', { session: '', mapId: sc.beatmapHash, limit: 1 }, signal).catch(() => null);
    const mapId = byHash?.beatmap?.id;
    const mode = sc.spin ? 'spin' : 'normal';
    const page = mapId ? await mapPage(mapId, mode, sc.userId, signal).catch(() => null) : null;
    // A map request that failed leaves the map's part to the saved copy, and such a page is not saved.
    const failed = !byHash || (mapId && !page), prev = failed ? await pageSnapshot(`score:${id}`).catch(() => null) : null;
    const data = {
      fetchedAt: new Date().toISOString(),
      // getScore gives no accuracy; Rhythia's score page works it out from the notes and misses.
      score: { ...slimScore(sc), acc: sc.accuracy ?? (sc.beatmapNotes ? (sc.beatmapNotes - (sc.misses || 0)) / sc.beatmapNotes * 100 : null), notes: sc.beatmapNotes, difficulty: sc.beatmapDifficulty, title: sc.beatmapTitle, hash: sc.beatmapHash, replay: sc.replay_url },
      map: page?.map || fullMap(byHash?.beatmap) || prev?.map || null, top: page?.scores || prev?.top || [], best: page ? page.mine : prev?.best || null, mode,
    };
    return failed ? data : keepPage(`score:${id}`, data);
  }

  // The player's community history around a play (same consent rule as everywhere else). Its part of the page
  // waits for it at most HIST_WAIT; a short answer is shown but not kept as the full history.
  async function historyOf(id, signal) {
    const gen = histGen, before = histMemo.get(Number(id)), h = await history(id, signal);
    if (!h || gen !== histGen) return null;
    const now = histMemo.get(Number(id));
    if (now && now !== before) keepHist(Number(id));
    return h.list;
  }

  // Rhythia's map list with its own filters (the same names it keeps in the address).
  const mapsKey = q => `maps:${JSON.stringify(q)}`;
  async function maps(q, signal) {
    const r = await post('getBeatmaps', {
      page: q.page, textFilter: q.filter, authorFilter: q.author, tagsFilter: q.tags, minStars: q.minStars, maxStars: q.maxStars,
      status: q.status, sort: q.sort, sortDirection: q.dir, showExplicit: q.explicit, session: session(),
    }, signal);
    const data = {
      fetchedAt: new Date().toISOString(), total: r.total || 0, perPage: r.viewPerPage || 50,
      maps: (r.beatmaps || []).map(b => ({ ...slimMap(b), status: b.status, qualified: Boolean(b.qualified), explicit: Boolean(b.explicit), tags: b.tags || '', hash: b.mapHash })),
    };
    return keepPage(mapsKey(q), data);
  }
  const mapsSnapshot = q => pageSnapshot(mapsKey(q));

  // A player's own maps, as the profile's Maps tab on Rhythia asks for them: by uploader, with its status
  // filter (none for all maps), 50 a page.
  const playerMapsKey = (id, status, page) => `pmaps:${Number(id)}:${status || 'ALL'}:${page}`;
  async function playerMaps(id, status, page, signal) {
    const r = await post('getBeatmaps', { page, creator: Number(id), session: session(), ...(status ? { status } : {}) }, signal);
    const data = {
      fetchedAt: new Date().toISOString(), total: r.total || 0, perPage: r.viewPerPage || 50,
      maps: (r.beatmaps || []).map(b => ({ ...slimMap(b), status: b.status, qualified: Boolean(b.qualified), explicit: Boolean(b.explicit), tags: b.tags || '', hash: b.mapHash })),
    };
    return keepPage(playerMapsKey(id, status, page), data);
  }
  const playerMapsSnapshot = (id, status, page) => pageSnapshot(playerMapsKey(id, status, page));

  // A player's items and what they wear (getInventory is public). Rhythia answers with items (id, name, slot
  // "banner" or "nameColor" or none, quantity, description, banner art and author) and equipables by slot.
  const readInventory = r => {
    if (!Array.isArray(r?.items) || !r.equipables || typeof r.equipables !== 'object') throw new Error('Inventory is unavailable. Please try again.');
    return { items: r.items, equipables: r.equipables };
  };
  async function inventory(id, signal) {
    return readInventory(await post('getInventory', { id: Number(id) }, signal));
  }
  // Wear an item (itemId null takes the slot off). A name colour carries its colour. Answers with the new inventory.
  async function equip(slot, itemId, color) {
    const r = await post('equipItem', { session: needSession(), slot, itemId, ...(itemId && slot === 'nameColor' && color ? { color } : {}) });
    self = null;
    return readInventory(r);
  }

  // Rhythia's skin explorer: rhs packages, cursors, notes, playfield borders and colorsets.
  const SKIN_TYPES = ['rhs', 'cursor', 'note', 'border', 'colorset'];
  const skinsKey = q => `skins:${JSON.stringify(q)}`;
  const skinQuery = (q, type, page, perPage) => ({
    assetType: type, page, itemsPerPage: perPage, sort: q.sort, sortDirection: q.dir,
    ...(q.search ? { search: q.search } : {}), ...(q.owner ? { ownerId: Number(q.owner) } : {}),
  });
  async function skins(q, signal) {
    const r = await post('getSkinAssets', skinQuery(q, q.type, q.page, 24), signal);
    return keepPage(skinsKey(q), { fetchedAt: new Date().toISOString(), total: r.total || 0, perPage: r.itemsPerPage || 24, assets: r.assets || [] });
  }
  const skinsSnapshot = q => pageSnapshot(skinsKey(q));
  // One player's uploads of one kind, 12 a page as on Rhythia's profile tab.
  async function playerSkins(id, type, page, signal) {
    const q = { owner: String(Number(id)), sort: 'newest', dir: 'desc' };
    const r = await post('getSkinAssets', skinQuery(q, type, page, 12), signal);
    return keepPage(`pskins:${Number(id)}:${type}:${page}`, { fetchedAt: new Date().toISOString(), total: r.total || 0, perPage: r.itemsPerPage || 12, assets: r.assets || [] });
  }
  const playerSkinsSnapshot = (id, type, page) => pageSnapshot(`pskins:${Number(id)}:${type}:${page}`);
  // How many of each kind match the same search and uploader, for the counts on the type tabs.
  const countMemo = new Map();
  async function skinCounts(q, signal) {
    const key = JSON.stringify([q.search, q.owner]), hit = countMemo.get(key);
    if (hit && Date.now() - hit.at < 5 * 60e3) return hit.counts;
    const totals = await Promise.all(SKIN_TYPES.map(t => post('getSkinAssets', skinQuery(q, t, 1, 1), signal).then(r => r.total || 0, () => null)));
    const counts = Object.fromEntries(SKIN_TYPES.map((t, i) => [t, totals[i]]));
    remember(countMemo, key, { at: Date.now(), counts });
    return counts;
  }
  async function deleteSkin(assetId) {
    const r = await post('deleteSkinAsset', { session: needSession(), assetId });
    countMemo.clear(); dropPages(k => k.startsWith('skins:') || k.startsWith('pskins:'));
    return r;
  }

  // Rhythia's clan leaderboard, with the same names it keeps in the address (mode, q, sort, page).
  const clansKey = q => `clans:${JSON.stringify(q)}`;
  const slimClan = c => ({ id: c.id, rank: c.rank, name: c.name, acronym: c.acronym || '', avatar: c.avatar_url, description: c.description || '', members: c.member_count, rp: c.total_skill_points, trophies: c.trophy_count || 0 });
  async function clans(q, signal) {
    const r = await post('getClans', { page: q.page, mode: q.mode, query: q.q, sort: q.sort }, signal);
    return keepPage(clansKey(q), { fetchedAt: new Date().toISOString(), total: r.totalItems || 0, perPage: r.viewPerPage || 25, clans: (r.clanData || []).map(slimClan) });
  }
  const clansSnapshot = q => pageSnapshot(clansKey(q));

  // One clan: its details, every member (Rhythia pages them by ten) and the first page of its top scores.
  const slimClanScore = s => ({
    id: s.id, rp: s.awarded_sp, misses: s.misses, notes: s.beatmapNotes, acc: s.misses == null || !s.beatmapNotes ? null : (1 - s.misses / s.beatmapNotes) * 100,
    mods: s.mods || [], speed: s.speed || 1, spin: Boolean(s.spin), at: s.created_at, userId: s.userId, username: s.username, avatar: s.userAvatarUrl,
    mapId: s.beatmapPageId, title: s.beatmapTitle, difficulty: s.beatmapDifficulty,
  });
  const slimMember = u => ({ id: u.id, username: u.username, avatar: u.avatar_url, flag: u.flag, rp: u.skill_points || 0, plays: u.play_count || 0, badges: u.badges || [], verified: Boolean(u.verified) });
  async function clanPage(id, mode, signal) {
    const s = session(), ask = (memberPage, scorePage = 1) => post('getClan', { id: Number(id), session: s || '', mode, memberPage, scorePage }, signal);
    const r = await ask(1);
    // A member page that failed leaves the list short: shown, but not saved.
    let short = false;
    const more = await Promise.all(Array.from({ length: Math.min(5, (r.memberTotalPages || 1) - 1) }, (_, i) => ask(i + 2).then(x => x.users || [], () => { short = true; return []; })));
    const data = {
      fetchedAt: new Date().toISOString(), id: r.id, name: r.name, acronym: r.acronym || '', avatar: r.avatar_url, description: r.description || '',
      owner: r.owner, created: r.created_at, mode: r.mode, canInvite: Boolean(r.canInvite), stats: r.stats || {},
      friends: (r.relationships?.friends || []).map(x => x.clan), rivals: (r.relationships?.rivals || []).map(x => x.clan),
      members: [...(r.users || []), ...more.flat()].map(slimMember),
      scores: (r.topScores || []).map(slimClanScore), scoreTotal: r.topScoreTotal || 0,
    };
    return short ? data : keepPage(`clan:${id}:${mode}`, data);
  }
  const clanSnapshot = (id, mode) => pageSnapshot(`clan:${id}:${mode}`);
  async function clanScores(id, mode, page, signal) {
    const r = await post('getClan', { id: Number(id), session: '', mode, memberPage: 1, scorePage: page }, signal);
    return (r.topScores || []).map(slimClanScore);
  }
  // Where a clan stands on each of the leaderboard's sorts: a search by its name keeps the leaderboard's own rank.
  async function clanRanks(clan, mode, signal) {
    const sorts = ['trophies', 'avg-rp', 'total-rp'];
    const ranks = await Promise.all(sorts.map(sort => post('getClans', { page: 1, mode, query: clan.name, sort }, signal)
      .then(r => (r.clanData || []).find(c => c.id === clan.id)?.rank || null, () => null)));
    return Object.fromEntries(sorts.map((k, i) => [k, ranks[i]]));
  }

  // Invite a player to a clan by name, and leave a clan, with Rhythia's own requests.
  async function inviteToClan(clanId, username) {
    const r = await post('createInvite', { session: needSession(), type: 'clan', resourceId: String(clanId), targetUsername: String(username).trim() });
    return r.invite || null;
  }
  // A clan manager's tools, as on Rhythia's clan page: remove a member (not the leader, not oneself), and add or
  // remove a friend or rival clan. Each drops the saved copies of the clan and the clan list.
  const clanChanged = clanId => dropPages(k => k.startsWith(`clan:${clanId}:`) || k.startsWith('clans:'));
  async function removeClanMember(clanId, profileId) {
    const r = await post('removeClanMember', { session: needSession(), clanId: Number(clanId), profileId: Number(profileId) });
    clanChanged(clanId);
    return r;
  }
  async function setClanRelationship(clanId, targetClanId, type) {
    const r = await post('setClanRelationship', { session: needSession(), clanId: Number(clanId), targetClanId: Number(targetClanId), relationshipType: type === 'rival' ? 'rival' : 'friend' });
    clanChanged(clanId);
    return r;
  }
  async function deleteClanRelationship(clanId, targetClanId) {
    const r = await post('deleteClanRelationship', { session: needSession(), clanId: Number(clanId), targetClanId: Number(targetClanId) });
    clanChanged(clanId);
    return r;
  }
  // Clans by name for a friend or rival, up to eight, leaving out the clan itself.
  async function searchClans(query, excludeClanId, signal) {
    const r = await post('searchClans', { query: String(query).trim(), excludeClanId: Number(excludeClanId), limit: 8 }, signal);
    return (r.clans || []).map(c => ({ id: c.id, name: String(c.name || ''), acronym: c.acronym || '', avatar_url: c.avatar_url || '' }));
  }
  async function leaveClan(clanId) {
    const r = await post('leaveClan', { session: needSession(), clanId: Number(clanId) });
    self = null; clanChanged(clanId);
    return r;
  }

  // Community collections: the public list (three maps or more) or a player's own ones.
  const collectionsKey = q => `collections:${JSON.stringify(q)}`;
  async function collections(q, ownerId, signal) {
    const r = await post('getCollections', { itemsPerPage: 30, page: q.page, session: session() || '', search: q.search, ...(ownerId ? { owner: Number(ownerId) } : { minBeatmaps: 3 }) }, signal);
    const list = (r.collections || []).map(c => ({
      id: c.id, title: c.title || '', description: c.description || '', ownerId: c.owner, owner: c.ownerUsername, avatar: c.ownerAvatarUrl,
      maps: c.beatmapCount || 0, spread: (c.starRatingDistribution || []).map(x => x.count || 0), at: c.createdAt,
    }));
    const data = { fetchedAt: new Date().toISOString(), pages: r.totalPages || 1, collections: list };
    return ownerId ? data : keepPage(collectionsKey(q), data);
  }
  const collectionsSnapshot = q => pageSnapshot(collectionsKey(q));
  // One collection with all of its maps (Rhythia pages them by 30; up to 300 are read).
  async function collection(id, signal) {
    const s = session() || '', ask = page => post('getCollection', { session: s, collection: Number(id), page, itemsPerPage: 30 }, signal);
    const r = await ask(1);
    let short = false;
    const more = await Promise.all(Array.from({ length: Math.min(9, (r.totalPages || 1) - 1) }, (_, i) => ask(i + 2).then(x => x.collection?.beatmaps || [], () => { short = true; return []; })));
    const c = r.collection || {};
    const maps = [...(c.beatmaps || []), ...more.flat()].map(b => ({ ...slimMap(b), status: b.status, qualified: Boolean(b.qualified), img: b.previewImage?.medium || b.image }));
    const data = {
      fetchedAt: new Date().toISOString(), id: Number(id), title: c.title || '', description: c.description || '', isList: Boolean(c.isList),
      owner: { id: c.owner?.id, username: c.owner?.username, avatar: c.owner?.avatar_url }, count: c.beatmapCount ?? maps.length, maps,
    };
    return short ? data : keepPage(`collection:${id}`, data);
  }
  const collectionSnapshot = id => pageSnapshot(`collection:${id}`);
  // The signed-in player's own collections, for Add to collection (Rhythia lists them the same way).
  async function ownCollections(signal) {
    const me = await signedIn(signal);
    if (!me) throw new Error('Sign in to Rhythia first');
    const r = await post('getCollections', { itemsPerPage: 100, page: 1, session: needSession(), owner: Number(me.id) }, signal);
    return (r.collections || []).map(c => ({ id: c.id, title: c.title || 'Untitled collection', maps: c.beatmapCount || 0 }));
  }
  // Maps into one of the player's collections, one request each (Rhythia has none for several), in order:
  // { added, already, failed: [{ id, reason }] }. Rhythia refuses a map that is in the collection already; that
  // counts as already. onStep(done, total) after each map.
  async function addMapsToCollection(id, mapIds, onStep) {
    const out = { added: 0, already: 0, failed: [] }, ids = [...new Set(mapIds.map(Number).filter(n => n > 0))];
    let done = 0;
    try { needSession(); } catch (err) { return { ...out, failed: ids.map(m => ({ id: m, reason: err.message })) }; }
    for (const mapId of ids) {
      onStep?.(done + 1, ids.length);
      try {
        await post('addCollectionMap', { session: needSession(), collection: Number(id), beatmapPage: mapId });
        out.added++;
      } catch (err) {
        const reason = String(err?.message || '').replace(/^addCollectionMap: /, '');
        if (/already/i.test(reason)) out.already++; else out.failed.push({ id: mapId, reason: reason || 'Rhythia did not answer' });
      }
      done++;
    }
    dropPages(k => k === `collection:${id}`);
    return out;
  }
  // The file address of each map ({id, file}), from Rhythia's map page where a list did not give it (Reimagined
  // Search, Near your rank), four at a time.
  async function mapFiles(maps, signal) {
    const out = maps.map(m => ({ ...m })), todo = out.filter(m => !m.file && Number(m.id) > 0);
    let next = 0;
    const worker = async () => {
      while (next < todo.length) {
        const m = todo[next++];
        m.file = (await post('getBeatmapPage', { id: Number(m.id), session: '' }, signal).catch(err => { if (signal?.aborted) throw err; return null; }))?.beatmap?.beatmapFile || '';
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, todo.length) }, worker));
    return out;
  }
  // Make, change and remove a collection with Rhythia's own requests. The saved list copies go with them.
  const dropCollections = id => dropPages(k => k.startsWith('collections:') || (id != null && k === `collection:${id}`));
  async function createCollection(title) {
    const r = await post('createCollection', { session: needSession(), title });
    if (!r?.id) throw new Error('Rhythia did not make it. Try another name.');
    dropCollections();
    return r.id;
  }
  async function editCollection(id, { title, description, isList }) {
    const r = await post('editCollection', { session: needSession(), collection: Number(id), title, description, isList: Boolean(isList) });
    dropCollections(id);
    return r;
  }
  async function deleteCollection(id) {
    const r = await post('deleteCollection', { session: needSession(), collection: Number(id) });
    dropCollections(id);
    return r;
  }
  // The collection's saved copy still lists the map, so it goes too.
  async function removeFromCollection(id, mapId) {
    const r = await post('deleteCollectionMap', { session: needSession(), collection: Number(id), beatmapPage: Number(mapId) });
    dropPages(k => k === `collection:${id}`);
    return r;
  }

  // The players who wear one of Rhythia's staff badges (Developer, Global Moderator, Team Ranked, Tester), for Credits
  // and Team Ranked; kept five minutes, as Rhythia keeps them.
  const badgeMemo = new Map();
  async function badged(badge, signal) {
    const hit = badgeMemo.get(badge);
    if (hit && Date.now() - hit.at < 5 * 60e3) return hit.list;
    const r = await post('getBadgedUsers', { badge }, signal);
    const list = (r.leaderboard || []).map(u => ({ id: u.id, username: String(u.username || ''), flag: u.flag || '' }));
    remember(badgeMemo, badge, { at: Date.now(), list });
    return list;
  }

  // Rhythia's changelog streams (public game releases and the website).
  async function changelog(type, skip = 0, limit = 50, signal) {
    const r = await post('getChangelog', { type, skip, limit }, signal);
    return (Array.isArray(r) ? r : []).map(e => ({ id: e.id, type: e.type, date: e.date, markdown: e.markdown || '' }));
  }

  async function comments(mapId, signal) {
    const r = await post('getBeatmapComments', { page: Number(mapId) }, signal);
    return (r.comments || []).map(c => ({ id: c.id, parentId: c.parentId ?? null, userId: c.owner, username: c.profiles?.username, avatar: c.profiles?.avatar_url, text: String(c.content || ''), at: c.created_at }));
  }
  // parentId: the comment this one replies to (Rhythia keeps replies one level deep).
  async function postComment(mapId, content, parentId) {
    const s = needSession();
    await post('postBeatmapComment', { session: s, content, page: Number(mapId), ...(parentId != null ? { parentId: Number(parentId) } : {}) });
  }

  async function forget(id) {
    forgotAt[id] = Date.now();
    await snaps.remove(id);
  }

  // Map art for more of a profile's scores (its Spin and VR lists), asked for when they are shown.
  const mapMetaFor = (ids, signal) => mapMetaAll([...new Set(ids)], signal);
  const onHistoryChange = fn => { historyListeners.push(fn); };

  return { load, stale, allAchievements, mapMetaFor, mapStyles, basicKindsOn, mapPlays, knownStyles, mapSearchTypes, mapSearch, myTopMaps, storedStyles, snapshot, forget, post, session, composeAboutMe, actions, account, notes, cachedSelf, knownSelf, forgetSelf, viewerTag, searchShowcase, loadHome, homeSnapshot, leaderboard, topPlaces, board, boardSnapshot, histories, historiesCached, historyAllowed, compare, nearMaps, onHistoryChange, signedIn, mapPage, qualifyMap, vetoMap, mapVotes, voteMap, awards, awardsSearch, saveAwards, tagMap, editMap, deleteMap, scorePage, pageSnapshot, historyOf, maps, mapsSnapshot, comments, postComment, skins, skinsSnapshot, skinCounts, deleteSkin, clans, clansSnapshot, clanPage, clanSnapshot, clanScores, clanRanks, inviteToClan, leaveClan, removeClanMember, setClanRelationship, deleteClanRelationship, searchClans, collections, collectionsSnapshot, collection, collectionSnapshot, removeFromCollection, ownCollections, addMapsToCollection, mapFiles, createCollection, editCollection, deleteCollection, changelog, badged, playerMaps, playerMapsSnapshot, playerSkins, playerSkinsSnapshot, inventory, equip };
})();
