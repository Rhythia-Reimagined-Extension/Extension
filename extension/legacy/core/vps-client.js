// Cloud history (profile visit reports are shared/visit-report.js).

var RhythiaX = RhythiaX || {};

(function () {
  const VPS_BASE_URL = 'https://rhythia.shuriel.com';
  // How long a page waits for a history answer.
  const DEFAULT_TIMEOUT_MS = 3500;
  // How long a request whose late answer is kept (options.onLate) may take in all, its wait for the request
  // budget included (shared/net.js maxWait): the background gives each of its requests 10 s, and the first
  // request after online history is chosen also asks for the installation key.
  const LATE_ANSWER_MS = 20 * 1000;
  const WAIT_OVER = Symbol('wait over');
  const LOG_KEY = 'rhythiax_connection_logs';
  let privacyRevision = 0;
  const historyRequests = new Set();
  const HISTORY_CLEAR_KEY = 'rhythiax_history_clear_generation';
  RhythiaX.getVpsSyncMode = getSyncMode;
  if (typeof chrome !== 'undefined') chrome.storage?.onChanged?.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.rhythiaxDataSettings || changes[HISTORY_CLEAR_KEY]) {
      privacyRevision++;
      historyRequests.forEach(controller => controller.abort());
    }
  });

  /**
   * Append an entry to local diagnostic log (last 30 entries).
   * Schema: { date: string, visited: string, timeToReach: string, status: string }
   */
  function appendDiagnosticLog(entry) {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
    try {
      chrome.storage.local.get({ [LOG_KEY]: [] }, res => {
        const list = Array.isArray(res[LOG_KEY]) ? res[LOG_KEY] : [];
        list.unshift(entry);
        if (list.length > 30) list.length = 30; // Cap at 30 entries
        chrome.storage.local.set({ [LOG_KEY]: list });
      });
    } catch (_) {}
  }

  /**
   * Get configured sync mode ('cloud-only' | 'hybrid' | 'local-only').
   * @returns {Promise<string>}
   */
  async function getSyncMode() {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) return 'local-only';
    try {
      const res = await new Promise(resolve => {
        chrome.storage.local.get(['rhythiaxDataSettings'], result => {
          resolve(chrome.runtime?.lastError ? null : result);
        });
      });
      if (!res) return 'local-only';
      // The consent and a mode that goes online (shared/consent.js); anything else stays on this device.
      const settings = res.rhythiaxDataSettings;
      return RhythiaX.Consent?.historyAllowed?.(settings) === true ? settings.syncMode : 'local-only';
    } catch (_) {
      return 'local-only';
    }
  }

  // How the given maps play, from the history service's map catalog (shared/vps-client.js: POST /api/maps/kinds,
  // up to 100 maps a request, carried by the background with this installation's key). Online history only; maps
  // the service has not read are left out, and nothing is downloaded here. Map key -> { kind, quantum }.
  const Vps = () => RhythiaX.VpsClient;
  // Answers are kept for this page (a map the service has not read as null), so Playstyle and the Scores hub
  // never ask for the same map twice; a change of the history choice drops them. They are also saved in the
  // list of map types both looks keep in Rhythia's site storage, so neither asks again for a year.
  const kindsMemo = new Map();
  let kindsRevision = -1;
  const savedKind = e => { const s = Vps().styleOf(e); return s && { kind: s.kind, quantum: s.quantum }; };
  // Keys whose request is on its way: a second caller waits for it instead of asking again.
  const kindsPending = new Map();
  // Without online history: map types worked out in this browser, when the player turned them on in the popup
  // (shared/map-kinds-basic.js; approximate, without Techs). A map's file address comes from its details
  // (core/beatmap-meta.js keeps it) or from Rhythia's map page, by song id or by map number.
  async function basicFileOf(key, signal) {
    const meta = await Promise.resolve(RhythiaX.resolveBeatmapMeta?.(key, { signal })).catch(() => null);
    if (meta?.file) return meta.file;
    const byNumber = /^\d+$/.test(key);
    const res = await (RhythiaX.Net?.fetch || fetch)(`https://production.rhythia.com/api/${byNumber ? 'getBeatmapPage' : 'getBeatmapPageById'}`, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, signal,
      body: JSON.stringify(byNumber ? { id: Number(key), session: '' } : { mapId: key, session: '' }),
    });
    if (!res.ok) throw Object.assign(new Error(`Rhythia: HTTP ${res.status}`), { status: res.status });
    return (await res.json())?.beatmap?.beatmapFile || null;
  }
  const basicKinds = (keys, signal, fileOf = basicFileOf) => (RhythiaX.MapKindsBasic ? RhythiaX.MapKindsBasic.kinds(keys, { signal, fileOf }) : Promise.resolve(new Map()));
  // True when map types come from this browser: This device and the setting on.
  RhythiaX.basicMapKindsOn = async () => Boolean(RhythiaX.MapKindsBasic) && (await getSyncMode()) === 'local-only' && (await RhythiaX.MapKindsBasic.enabled());

  RhythiaX.fetchVpsMapKinds = async function (keys, signal) {
    const out = new Map();
    const all = [...new Set(keys)].filter(key => typeof key === 'string' && key && key.length <= 512);
    if (!all.length) return out;
    if ((await getSyncMode()) === 'local-only') return basicKinds(all, signal);
    if (!RhythiaX.Net?.fetch || !Vps()) return out;
    if (kindsRevision !== privacyRevision) { kindsMemo.clear(); kindsPending.clear(); kindsRevision = privacyRevision; }
    const list = [], waits = [], saved = Vps().readSaved();
    for (const key of all) {
      if (kindsMemo.has(key)) { if (kindsMemo.get(key)) out.set(key, kindsMemo.get(key)); continue; }
      if (Vps().fresh(saved[key])) {
        const kind = savedKind(saved[key]);
        kindsMemo.set(key, kind);
        if (kind) out.set(key, kind);
        continue;
      }
      if (kindsPending.has(key)) waits.push(key); else list.push(key);
    }
    const waited = waits.map(key => kindsPending.get(key).then(() => { const kind = kindsMemo.get(key); if (kind) out.set(key, kind); }));
    const own = askKinds(list, signal, out);
    for (const key of list) kindsPending.set(key, own);
    try { await own; } finally { for (const key of list) if (kindsPending.get(key) === own) kindsPending.delete(key); }
    await Promise.all(waited);
    return out;
  };
  // Each answer is shown and kept as it comes; what was answered before a failure or an abort is saved too.
  async function askKinds(list, signal, out) {
    const revision = privacyRevision, answered = new Map();
    await Vps().kinds(RhythiaX.Net.fetch, list, signal, got => {
      for (const [key, s] of got) {
        const kind = s?.kind ? { kind: s.kind, quantum: s.quantum === true } : null;
        if (kind) out.set(key, kind);
        if (revision === privacyRevision) kindsMemo.set(key, kind);
        answered.set(key, s);
      }
    }).catch(() => {});
    Vps().save(answered);
  }

  // Answers about one player from the history service, with online history only: the service's answer, kept for half
  // an hour; { reason: 'off' } without online history, { reason: 'unknown' } for a player it has no top for, null when
  // it could not be read. A request on its way is shared (the Scores page and Playstyle can ask at once).
  const playerMemo = new Map();
  const playerPending = new Map();
  const PLAYER_FRESH_MS = 30 * 60 * 1000;
  async function playerAnswer(name, id, ask) {
    if ((await getSyncMode()) === 'local-only' || !RhythiaX.Net?.fetch || !Vps()) return { available: false, reason: 'off' };
    const key = `${name}:${id}:${privacyRevision}`, hit = playerMemo.get(key);
    if (hit && Date.now() - hit.at < PLAYER_FRESH_MS) return hit.body;
    if (playerPending.has(key)) return playerPending.get(key);
    const revision = privacyRevision;
    const request = ask(body => {
      if (revision !== privacyRevision) return;
      const now = Date.now();
      // Keeps only the last half hour's answers (an earlier history choice's keys are never read again).
      for (const [k, v] of playerMemo) if (now - v.at >= PLAYER_FRESH_MS) playerMemo.delete(k);
      playerMemo.set(key, { at: now, body });
    });
    playerPending.set(key, request);
    try { return await request; } finally { playerPending.delete(key); }
  }
  // How a player's current top compares with the players ranked near them (GET /api/player/:id/compare, mode lock,
  // spin or vr).
  RhythiaX.fetchVpsCompare = async function (playerId, mode, signal) {
    const id = parseInt(playerId, 10);
    if (!(id > 0) || !['lock', 'spin', 'vr'].includes(mode)) return null;
    return playerAnswer(mode, id, keep => Vps().compare(RhythiaX.Net.fetch, id, mode, signal, keep));
  };
  // The Lock top's skills against the players ranked near it (GET /api/player/:id/insight), for Playstyle.
  RhythiaX.fetchVpsInsight = async function (playerId, signal) {
    const id = parseInt(playerId, 10);
    if (!(id > 0)) return null;
    return playerAnswer('insight', id, keep => Vps().insight(RhythiaX.Net.fetch, id, signal, keep));
  };

  // How one map plays (POST /api/maps/plays with its hash and id, with the key), as Exodus' map page shows it:
  // { state, kind, quantum, tags, stream, jump, tech, nps, peakNps, longestStreamMs, plays: { share, fastestStream,
  // offGrid, ... } }. state 'done' once the service has read the map, else pending, queued, full, missing or unreadable.
  // Online history only: { state: 'off' } without it; null when it could not be read. A read map is kept for
  // this page.
  const playsMemo = new Map();
  RhythiaX.fetchVpsMapPlays = async function (key, id, signal) {
    if (typeof key !== 'string' || !key || key.length > 512) return null;
    if ((await getSyncMode()) === 'local-only') {
      // { state: 'basic', kind, quantum } when this browser works map types out (the map page shows the chips only).
      if (!(await RhythiaX.basicMapKindsOn())) return { state: 'off' };
      const got = (await basicKinds([key], signal, (k, s) => basicFileOf(Number(id) > 0 ? String(Number(id)) : k, s))).get(key);
      return got ? { state: 'basic', kind: got.kind, quantum: got.quantum } : { state: 'off' };
    }
    if (!RhythiaX.Net?.fetch || !Vps()) return { state: 'off' };
    const num = Number(id), memo = `${key}|${num || ''}|${privacyRevision}`;
    if (playsMemo.has(memo)) return playsMemo.get(memo);
    try {
      const res = await Vps().plays(RhythiaX.Net.fetch, key, id, signal);
      if (!res.ok) return null;
      const body = await res.json();
      if (!body || typeof body.state !== 'string') return null;
      if (body.state === 'done') {
        playsMemo.set(memo, body);
        if (playsMemo.size > 50) playsMemo.delete(playsMemo.keys().next().value);
      }
      return body;
    } catch (_) {
      return null;
    }
  };

  // The map search by type on the history service (shared/vps-client.js; Ranked and Qualified maps only): what it
  // filters by and the note shown above its results (GET /api/maps/types), and one page of results (POST
  // /api/maps/search, with the key). Online history only: null without it. A refused or failed search throws with a
  // sentence to show; the types are kept for this page.
  const SEARCH_SAYS = { busy: 'Too many map searches for now. Try again a little later.',
    key: 'This browser has no access key for the history service yet. Try again later.', unexpected: 'The history service sent an unexpected answer.' };
  const searchError = err => (!err?.reason ? err : new Error(SEARCH_SAYS[err.reason] || `The history service did not answer (HTTP ${err.status}).`));
  let mapSearchTypes = null;
  RhythiaX.fetchVpsMapSearchTypes = async function (signal) {
    if ((await getSyncMode()) === 'local-only' || !RhythiaX.Net?.fetch || !Vps()) return null;
    if (!mapSearchTypes) mapSearchTypes = await Vps().searchTypes(RhythiaX.Net.fetch, signal).catch(err => { throw searchError(err); });
    return mapSearchTypes;
  };
  RhythiaX.fetchVpsMapSearch = async function (query, signal) {
    if ((await getSyncMode()) === 'local-only' || !RhythiaX.Net?.fetch || !Vps()) return null;
    return Vps().search(RhythiaX.Net.fetch, query, signal).catch(err => { throw searchError(err); });
  };

  /**
   * Fetch a player's daily history from the history service (GET /api/player/:id/history). shared/net.js
   * carries the request through the background, which adds this installation's key when it has one. The
   * answer is { player, history }, marked not to be cached on the way (no-store); 404 means the service has
   * no history for the player. While the service requires keys, a request without one gets only the last
   * three days, marked recentOnly. Each request adds one entry to the connection log.
   * The page waits at most options.timeout. Then the request is let go, or, with options.onLate, it may go on
   * for up to LATE_ANSWER_MS, and an answer that comes in that time is passed to onLate.
   * @param {number|string} playerId
   * @param {Object} [options]
   * @param {AbortSignal} [options.signal]
   * @param {number} [options.timeout]
   * @param {boolean} [options.withStatus] {unavailable: true} instead of null when the service has no history
   * @param {Function} [options.onLate]
   * @returns {Promise<{player: Object, history: Array, recentOnly: boolean}|{unavailable: true}|null>}
   */
  RhythiaX.fetchVpsPlayerHistory = async function (playerId, options = {}) {
    const id = parseInt(playerId, 10);
    if (isNaN(id) || id <= 0) return null;
    const revision = privacyRevision;
    const syncMode = await getSyncMode();
    if (revision !== privacyRevision || options.signal?.aborted) return null;
    const nowStr = new Date().toLocaleString();

    if (syncMode === 'local-only') {
      appendDiagnosticLog({
        timestamp: Date.now(),
        date: nowStr,
        playerId: id,
        username: null,
        visited: `#${id}`,
        latencyMs: 0,
        timeToReach: '0.00s',
        status: 'neutral',
        statusText: 'Local Only'
      });
      return null;
    }

    const timeoutMs = options.timeout || DEFAULT_TIMEOUT_MS;
    const onLate = typeof options.onLate === 'function' ? options.onLate : null;
    const controller = new AbortController();
    historyRequests.add(controller);
    const abortFromParent = () => controller.abort();

    if (options.signal) {
      options.signal.addEventListener('abort', abortFromParent, { once: true });
    }

    const answer = requestHistory(id, controller.signal, { revision, nowStr, withStatus: options.withStatus, maxWait: onLate ? LATE_ANSWER_MS : 0 })
      .finally(() => {
        historyRequests.delete(controller);
        options.signal?.removeEventListener('abort', abortFromParent);
      });
    if (!(timeoutMs > 0)) return answer;
    let timeoutId = null;
    const waitOver = new Promise(resolve => { timeoutId = setTimeout(resolve, timeoutMs, WAIT_OVER); });
    let first;
    try {
      first = await Promise.race([answer, waitOver]);
    } finally {
      clearTimeout(timeoutId);
    }
    if (first !== WAIT_OVER) return first;
    // The page stops waiting here. A caller that keeps late answers gets this one when it comes; otherwise
    // the request is let go.
    if (onLate) answer.then(result => (result && revision === privacyRevision ? onLate(result) : null)).catch(() => {});
    else controller.abort();
    return null;
  };

  // One history request and its entry in the connection log. Resolves to what fetchVpsPlayerHistory returns
  // for it, null for a failure.
  async function requestHistory(id, signal, { revision, nowStr, withStatus, maxWait }) {
    const startTime = performance.now();

    try {
      const url = `${VPS_BASE_URL}/api/player/${id}/history`;
      const response = await (RhythiaX.Net?.fetch || fetch)(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
        signal,
        ...(maxWait ? { maxWait } : {})
      });

      const elapsedMs = Math.round(performance.now() - startTime);
      const elapsedSec = (elapsedMs / 1000).toFixed(2) + 's';

      if (revision !== privacyRevision || signal.aborted) return null;
      if (response.status === 404) {
        appendDiagnosticLog({
          timestamp: Date.now(),
          date: nowStr,
          playerId: id,
          username: null,
          visited: `#${id}`,
          latencyMs: elapsedMs,
          timeToReach: elapsedSec,
          status: 'warning',
          statusText: 'History unavailable'
        });
        return withStatus ? { unavailable: true } : null;
      }

      if (!response.ok) {
        appendDiagnosticLog({
          timestamp: Date.now(),
          date: nowStr,
          playerId: id,
          username: null,
          visited: `#${id}`,
          latencyMs: elapsedMs,
          timeToReach: elapsedSec,
          status: 'error',
          statusText: `HTTP ${response.status}`
        });
        return null;
      }

      const data = await response.json();
      if (revision !== privacyRevision || signal.aborted) return null;
      if (!data || !Array.isArray(data.history)) return null;

      const playerLabel = data.player?.username 
        ? `${data.player.username} (#${id})`
        : `#${id}`;

      appendDiagnosticLog({
        timestamp: Date.now(),
        date: nowStr,
        playerId: id,
        username: data.player?.username || null,
        visited: playerLabel,
        latencyMs: elapsedMs,
        timeToReach: elapsedSec,
        status: 'ok',
        statusText: '200 OK'
      });

      return {
        player: data.player || null,
        history: data.history,
        recentOnly: data.recentOnly === true
      };
    } catch (err) {
      if (revision !== privacyRevision) return null;
      const isTimeout = err.name === 'AbortError' || err.name === 'MaxWaitError';
      
      appendDiagnosticLog({
        timestamp: Date.now(),
        date: nowStr,
        playerId: id,
        username: null,
        visited: `#${id}`,
        latencyMs: null,
        timeToReach: 'Failed',
        status: 'error',
        statusText: isTimeout ? 'Timeout' : 'Network Offline'
      });

      if (typeof RhythiaX.log === 'function') {
        RhythiaX.log(`VPS history fetch skipped for #${id}:`, isTimeout ? 'timeout' : err.message);
      }
      return null;
    }
  }
})();
