// =============================================
// Reimagined for Rhythia — link with the Atlas app
// =============================================
// Atlas for Rhythia (Shuriel's desktop app) listens on this computer only (ws://127.0.0.1, the first free port of
// PORTS). Pairing is once: the popup's Connect makes a pairing key together with Atlas, and the player types the
// code Atlas shows into the popup (pair(), confirm()). The key is kept here (TOKEN_KEY, never in backups) and never
// sent anywhere. Later the background connects by itself whenever "Install in Atlas" is on and Atlas runs: at
// browser start, on a Rhythia page or the popup, and every RETRY_MS while it is awake. Both sides then prove they hold
// the key (connect()), and every message after that is encrypted with a key of that connection only (post()).
// Connected, "Install in Atlas" goes straight to Atlas instead of through the browser's "Open Atlas?" question
// (shared/atlas-link.js).
//
// Any program on this computer can listen on these ports while Atlas is closed, or take the first one and pass
// messages on to Atlas. Neither learns the key or reads a message, and neither can ask for the Rhythia sign-in.
//
// Paired, Exodus also asks Atlas which maps are in the game (a map page, a collection page), adds maps to Atlas collections, and shows the player's
// scores from the game (their best pass of each map) on their own profile and on map pages. Those scores are kept
// only in the browser's session storage (SCORES_KEY: gone when the browser closes, never in backups, never sent
// anywhere) and are dropped as soon as the player turns them off, disconnects or turns Install in Atlas off.
//
// It needs no extension permission: a WebSocket to this computer is not a host permission. What goes to Atlas:
// the browser's name, this version, the number of a map or collection the player clicked or opened, the
// numbers of the maps of a collection page they opened, on their own profile with online history the way their top
// compares with players ranked near them (Rhythia's map identifiers and numbers only),
// a collection name the player typed, and the player's Rhythia name (to pick their scores in the game's
// database). Nothing else about the player's Rhythia account, except its sign-in when Atlas asks for it (session()).

var RhythiaX = RhythiaX || {};

RhythiaX.AtlasBridge = (function () {
  'use strict';

  // Atlas listens on the same ports, in the same order (Atlas src-tauri/src/bridge.rs PORTS).
  const PORTS = [47231, 47232, 47233];
  const TOKEN_KEY = 'rhythiaxAtlasToken';
  const RETRY_MS = 20 * 1000;
  const PING_MS = 20 * 1000;
  const ANSWER_MS = 5000;
  const OPEN_MS = 3000;
  // Atlas waits two minutes for the player (bridge.rs ANSWER_WITHIN).
  const PAIR_MS = 130 * 1000;
  // No 0/O or 1/I: the player reads the code in Atlas and types it here (bridge_keys.rs CODE_LETTERS).
  const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const SCORES_KEY = 'rhythiaxAtlasScores';
  const SCORES_MS = 10 * 60 * 1000;
  const SCORES_WAIT_MS = 30 * 1000;
  // Messages before the proofs are short. Answers larger than MAX_ANSWER are not Atlas' (the scores of 100,000
  // maps are about 15 MB).
  const MAX_PLAIN = 4096;
  const MAX_ANSWER = 24 * 1024 * 1024;
  const HEX64 = /^[0-9a-f]{64}$/;
  const FORGOTTEN = 'Atlas no longer knows this browser. Press Connect to pair again.';
  const KINDS = ['jump', 'stream', 'tech', 'varied'];
  const STATUSES = ['RANKED', 'APPROVED', 'UNRANKED'];

  let link = null; // the connection after both proofs: { sock, key, sent, got, out, in }
  let pairing = null; // a pairing waiting for the player: { sock, next, token, code, typed }
  let state = 'off'; // off | unpaired | pairing | waiting | connected | denied
  let note = '';
  let atlas = '';
  let busy = false;
  let retryTimer = null;
  let pingTimer = null;
  let paired = false; // a token is kept
  let known = null; // what settings() read last, for the timed retry
  const waiting = new Map(); // map or collection id -> resolve of install()
  let rid = 0;
  const asking = new Map(); // request number -> resolve of request()
  let memo = null; // the scores last read: { name, at, maps }

  const subtle = crypto.subtle;
  const utf8 = new TextEncoder();
  const hex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
  const unhex = s => Uint8Array.from(s.match(/../g), h => parseInt(h, 16));
  const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
  const sha256 = async bytes => new Uint8Array(await subtle.digest('SHA-256', bytes));
  // HMAC-SHA256 of a text, keyed with the pairing key (hex) or the bytes of a shared secret.
  async function mac(key, text) {
    const k = await subtle.importKey('raw', typeof key === 'string' ? unhex(key) : key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return new Uint8Array(await subtle.sign('HMAC', k, utf8.encode(text)));
  }
  const letters = bytes => Array.from(bytes.slice(0, 4), b => CODE_LETTERS[b & 31]).join('');
  // The AES-GCM nonce of a sealed message: who sent it (1 Atlas, 2 this side) and its number on the connection.
  function nonce(from, n) {
    const v = new Uint8Array(12);
    v[0] = from;
    new DataView(v.buffer).setUint32(8, n);
    return v;
  }

  const browserName = () => {
    const ua = navigator.userAgent;
    if (/Firefox\//.test(ua)) return 'firefox';
    if (/Edg\//.test(ua)) return 'edge';
    if (/OPR\//.test(ua)) return 'opera';
    if (navigator.brave) return 'brave';
    return 'chrome';
  };
  const version = chrome.runtime.getManifest().version;
  const hello = more => JSON.stringify({ t: 'hello', v: 2, browser: browserName(), version, ...more });

  async function settings() {
    const got = await chrome.storage.local.get(['rhythiaxModules', 'rhythiaxExodusOptions', TOKEN_KEY]);
    const token = typeof got[TOKEN_KEY] === 'string' && HEX64.test(got[TOKEN_KEY]) ? got[TOKEN_KEY] : '';
    paired = Boolean(token);
    // exodus.atlasScores in shared/settings/schema.js: 'online' keeps the game's scores out.
    const source = ['online', 'both', 'game'].includes(got.rhythiaxExodusOptions?.atlasScores) ? got.rhythiaxExodusOptions.atlasScores : 'both';
    known = { on: got.rhythiaxModules?.atlasLinks === true, token, scores: source !== 'online' };
    return known;
  }

  async function dropScores() {
    memo = null;
    try { await chrome.storage.session.remove(SCORES_KEY); } catch (_) {}
  }

  // Closes a socket without hearing about it again.
  function shut(sock) {
    sock.onopen = sock.onmessage = sock.onclose = sock.onerror = null;
    try { sock.close(); } catch (_) {}
  }

  function stop() {
    clearTimeout(retryTimer);
    clearInterval(pingTimer);
    retryTimer = pingTimer = null;
    if (link) { const old = link; link = null; shut(old.sock); }
    if (pairing) { const old = pairing; pairing = null; shut(old.sock); old.next.end(); }
    for (const done of waiting.values()) done({ ok: false });
    waiting.clear();
    for (const done of asking.values()) done(null);
    asking.clear();
  }

  // The retry calls no extension API (each call keeps the worker awake), so the worker can still sleep and the
  // retry ends with it.
  function later() {
    clearTimeout(retryTimer);
    retryTimer = setTimeout(() => wake(known), RETRY_MS);
  }

  // A socket to one port once it opens, or null when the port is closed or stays silent.
  function reach(port) {
    return new Promise(resolve => {
      let sock;
      try { sock = new WebSocket(`ws://127.0.0.1:${port}`); } catch (_) { resolve(null); return; }
      sock.binaryType = 'arraybuffer';
      const timer = setTimeout(() => { shut(sock); resolve(null); }, OPEN_MS);
      sock.onopen = () => { clearTimeout(timer); resolve(sock); };
      sock.onerror = () => { clearTimeout(timer); shut(sock); resolve(null); };
    });
  }

  // The plain messages that come before the proofs, in order: next(ms) gives the next one, or null when the socket
  // closes, next.end() is called or nothing comes in time.
  function listen(sock) {
    const queue = [];
    let open = true, waiter = null;
    sock.onmessage = e => {
      let m = null;
      if (typeof e.data === 'string' && e.data.length <= MAX_PLAIN) { try { m = JSON.parse(e.data); } catch (_) {} }
      queue.push(m);
      waiter?.();
    };
    const end = () => { open = false; waiter?.(); };
    sock.onclose = sock.onerror = end;
    const next = (ms = ANSWER_MS) => new Promise(resolve => {
      const take = () => { clearTimeout(timer); waiter = null; resolve(queue.length ? queue.shift() : null); };
      const timer = setTimeout(take, ms);
      if (queue.length || !open) take(); else waiter = take;
    });
    next.end = end;
    return next;
  }

  // Connects with the kept key, port by port. Atlas answers this side's fresh number with its own and a proof made
  // from both with the key; this side checks it before it proves the same back, and both make the connection's key
  // from the two numbers. A port where that fails is not Atlas, and the next is tried. 'ok', or why none worked:
  // 'unpaired' (Atlas does not know this key), 'old' (an Atlas from before this way of connecting) or '' (no Atlas).
  async function connect(token) {
    let why = '';
    for (const port of PORTS) {
      const sock = await reach(port);
      if (!sock) continue;
      const next = listen(sock);
      const mine = random();
      sock.send(hello({ nonce: mine }));
      const m = await next();
      const both = `${mine}:${m?.nonce}`;
      if (m?.t === 'challenge' && HEX64.test(m.nonce) && m.proof === hex(await mac(token, `atlas:${both}`))) {
        const key = await subtle.importKey('raw', await mac(token, `key:${both}`), 'AES-GCM', false, ['encrypt', 'decrypt']);
        const proof = hex(await mac(token, `reimagined:${both}`));
        if (sock.readyState === 1) {
          const l = link = { sock, key, sent: 0, got: 0, out: Promise.resolve(), in: Promise.resolve() };
          sock.onmessage = e => received(l, e.data);
          sock.onclose = sock.onerror = () => drop(l);
          sock.send(JSON.stringify({ t: 'proof', proof }));
          return 'ok';
        }
      }
      shut(sock);
      if (m?.t === 'unpaired' || m?.t === 'challenge') why = 'unpaired';
      else if (m?.t === 'error' && !why) why = 'old';
    }
    return why;
  }

  // After both proofs every message goes sealed (AES-GCM) with the connection's key, as a binary frame, numbered each
  // way from 0. A message that does not open, or comes out of order, ends the connection, on both sides.
  function post(msg) {
    const l = link;
    if (!l) return Promise.resolve();
    const n = l.sent++;
    l.out = l.out.then(async () => {
      l.sock.send(await subtle.encrypt({ name: 'AES-GCM', iv: nonce(2, n) }, l.key, utf8.encode(JSON.stringify(msg))));
    }).catch(() => {});
    return l.out;
  }

  function received(l, data) {
    const n = l.got++;
    l.in = l.in.then(async () => {
      if (typeof data === 'string' || data.byteLength > MAX_ANSWER) throw new Error('not sealed');
      heard(JSON.parse(new TextDecoder().decode(await subtle.decrypt({ name: 'AES-GCM', iv: nonce(1, n) }, l.key, data))));
    }).catch(() => drop(l));
  }

  function drop(l) {
    if (link !== l) return;
    link = null;
    shut(l.sock);
    closed();
  }

  function heard(m) {
    if (Number.isInteger(m?.rid) && asking.has(m.rid)) {
      const done = asking.get(m.rid);
      asking.delete(m.rid);
      done(m);
      return;
    }
    if (m?.t === 'welcome') {
      state = 'connected';
      note = '';
      atlas = String(m.atlas || '').slice(0, 20);
      clearInterval(pingTimer);
      // Messages keep the background awake while connected.
      pingTimer = setInterval(() => post({ t: 'ping' }), PING_MS);
    } else if (m?.t === 'session-ask') {
      // Sign in with Reimagined in Atlas (or Atlas renewing it): the sign-in of an open rhythia.com tab.
      session().then(r => { if (!r.ok && r.missing) post({ t: 'session-missing' }); });
    } else if (m?.t === 'unpaired') {
      chrome.storage.local.remove(TOKEN_KEY).catch(() => {});
      paired = false;
      state = 'unpaired';
      note = FORGOTTEN;
      stop();
      dropScores();
    } else if (['installed', 'opened', 'error'].includes(m?.t) && waiting.has(m.id)) {
      const done = waiting.get(m.id);
      waiting.delete(m.id);
      done({ ok: m.t !== 'error', answer: m.t, text: String(m.text || '').slice(0, 200), queued: m.queued, already: m.already });
    }
  }

  function closed() {
    clearInterval(pingTimer);
    pingTimer = null;
    for (const done of waiting.values()) done({ ok: false });
    waiting.clear();
    for (const done of asking.values()) done(null);
    asking.clear();
    // Atlas closed: the next try finds out whether it is back.
    state = 'waiting';
    later();
  }

  // Connects when it should and is not connected yet. Called often; cheap when there is nothing to do. The timed
  // retry passes the settings read last; every other caller has them read again.
  async function wake(read) {
    if (busy || link || pairing) return status();
    busy = true;
    // This try replaces a retry still waiting, which might hold settings from before it.
    clearTimeout(retryTimer);
    try {
      const { on, token } = read || await settings();
      if (!on) { state = 'off'; stop(); return status(); }
      if (!token) { if (state !== 'denied') state = 'unpaired'; return status(); }
      const how = await connect(token);
      if (how === 'unpaired') {
        await chrome.storage.local.remove(TOKEN_KEY);
        paired = false;
        state = 'unpaired';
        note = FORGOTTEN;
        await dropScores();
      } else if (how !== 'ok') {
        state = 'waiting';
        note = how === 'old' ? 'Update Atlas to connect.' : '';
        later();
      }
    } catch (_) {
      later();
    } finally {
      busy = false;
    }
    return status();
  }

  // The popup's Connect. No key goes either way: this side and Atlas make one together (ECDH P-256), and Atlas shows
  // a code made from both halves, which the player types here (confirm()). The hello carries only the hash of this
  // side's half, and the half itself follows once Atlas sent its own, so nobody in between can pick halves that give
  // both sides the same code; a program in Atlas' place shows no code at all.
  async function pair() {
    const { on } = await settings();
    if (!on) return { ...status(), note: 'Turn on Install in Atlas first.' };
    stop();
    note = '';
    const keys = await subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
    const mine = hex(await subtle.exportKey('raw', keys.publicKey));
    const promise = hex(await sha256(unhex(mine)));
    let old = false;
    for (const port of PORTS) {
      const sock = await reach(port);
      if (!sock) continue;
      const next = listen(sock);
      sock.send(hello({ pair: promise }));
      const m = await next();
      let shared = null;
      if (m?.t === 'pair-key' && /^04[0-9a-f]{128}$/.test(m.key)) {
        try {
          const theirs = await subtle.importKey('raw', unhex(m.key), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
          shared = new Uint8Array(await subtle.deriveBits({ name: 'ECDH', public: theirs }, keys.privateKey, 256));
        } catch (_) {}
      }
      if (shared && sock.readyState === 1) {
        const both = `${mine}:${m.key}`;
        const p = pairing = { sock, next, token: hex(await mac(shared, `token:${both}`)), code: letters(await sha256(utf8.encode(`code:${both}`))), typed: false };
        sock.send(JSON.stringify({ t: 'pair-open', key: mine }));
        state = 'pairing';
        follow(p);
        return status();
      }
      shut(sock);
      if (m?.t === 'denied') { state = 'denied'; note = String(m.text || '').slice(0, 200); return status(); }
      if (m?.t === 'error') old = true;
    }
    state = 'unpaired';
    note = old ? 'Update Atlas to connect.' : 'Atlas is not running. Start it, then press Connect again.';
    return status();
  }

  // Atlas' side of a pairing: pending while the player decides, then denied, or paired with Atlas' proof once the
  // player has typed the code here.
  async function follow(p) {
    clearInterval(pingTimer);
    pingTimer = setInterval(() => { try { p.sock.send('{"t":"ping"}'); } catch (_) {} }, PING_MS);
    let m;
    do { m = await p.next(PAIR_MS); } while (m?.t === 'pending' && pairing === p);
    if (pairing !== p) return;
    pairing = null;
    clearInterval(pingTimer);
    pingTimer = null;
    shut(p.sock);
    if (m?.t === 'paired' && p.typed && m.proof === hex(await mac(p.token, 'atlas-paired'))) {
      await chrome.storage.local.set({ [TOKEN_KEY]: p.token });
      paired = true;
      state = 'waiting';
      note = '';
      wake();
      return;
    }
    state = m?.t === 'denied' ? 'denied' : 'unpaired';
    note = m?.t === 'denied' ? String(m.text || '').slice(0, 200) : 'The pairing stopped. Press Connect to try again.';
  }

  // The code the player typed in the popup. Only the code this side made counts: Atlas then hears so, with a proof
  // made with the new key, and answers paired once the player allowed it there too.
  async function confirm(typed) {
    const p = pairing;
    if (!p) return status();
    if (String(typed || '').trim().toUpperCase() !== p.code) { note = 'That is not the code Atlas shows.'; return status(); }
    p.typed = true;
    note = 'Code OK. Waiting for Atlas.';
    try { p.sock.send(JSON.stringify({ t: 'pair-ok', proof: hex(await mac(p.token, 'reimagined-paired')) })); } catch (_) {}
    return status();
  }

  // Disconnect: connected, Atlas drops the pairing too (otherwise it stays listed there until Connect replaces it).
  async function forget() {
    if (state === 'connected' && link) await post({ t: 'forget' });
    await chrome.storage.local.remove(TOKEN_KEY);
    paired = false;
    stop();
    await dropScores();
    state = 'unpaired';
    note = '';
    return status();
  }

  // A click on "Install in Atlas" in a Rhythia tab.
  function install(kind, id) {
    const n = Number(id);
    if (state !== 'connected' || !link || !['map', 'collection'].includes(kind) || !Number.isInteger(n) || n <= 0 || n >= 1e10) {
      return Promise.resolve({ ok: false });
    }
    return new Promise(resolve => {
      const timer = setTimeout(() => { waiting.delete(n); resolve({ ok: false }); }, ANSWER_MS);
      waiting.set(n, answer => { clearTimeout(timer); resolve(answer); });
      post({ t: 'install', kind, id: n });
    });
  }

  // A question to Atlas with a number its answer repeats; null when not connected, on no answer or (unless
  // withErrors) a refusal.
  function request(msg, ms = ANSWER_MS, withErrors = false) {
    if (state !== 'connected' || !link) return Promise.resolve(null);
    const r = rid = (rid % 1e6) + 1;
    return new Promise(resolve => {
      const timer = setTimeout(() => { asking.delete(r); resolve(null); }, ms);
      asking.set(r, m => { clearTimeout(timer); resolve(m && (withErrors || m.t !== 'error') ? m : null); });
      post({ ...msg, rid: r });
    });
  }

  const num = (v, min, max) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null);
  const short = (v, max) => (typeof v === 'string' ? v.slice(0, max) : null);
  // Atlas' answer checked like any other outside data: known fields, types and sizes only.
  function cleanPass(x) {
    const id = num(x?.id, 1, 1e10);
    if (!Number.isInteger(id)) return null;
    return {
      id,
      rp: num(x.rp, 0, 1e5),
      acc: num(x.acc, 0, 100),
      miss: Number.isInteger(x.miss) && x.miss >= 0 ? x.miss : null,
      at: short(x.at, 40),
      speed: num(x.speed, 0.1, 10),
      mods: Array.isArray(x.mods) ? x.mods.filter(m => typeof m === 'string').slice(0, 20).map(m => m.slice(0, 40)) : [],
      n: Number.isInteger(x.n) && x.n > 0 ? x.n : 1,
      stars: num(x.stars, 0, 100),
      status: STATUSES.includes(x.status) ? x.status : null,
      kind: KINDS.includes(x.kind) ? x.kind : null,
      quantum: x.quantum === true,
    };
  }

  // The player's best pass of each map in the game: { ok, maps, at } or { ok: false, why }. Kept for SCORES_MS,
  // so pages opened one after another ask Atlas once.
  async function scores(name) {
    const who = String(name || '').trim().slice(0, 100), key = who.toLowerCase();
    if (!who) return { ok: false, why: 'name' };
    const set = await settings();
    if (!set.on || !set.token) return { ok: false, why: 'off' };
    if (!set.scores) { await dropScores(); return { ok: false, why: 'off' }; }
    let kept = memo;
    if (!kept) { try { kept = (await chrome.storage.session.get(SCORES_KEY))[SCORES_KEY] || null; } catch (_) {} }
    const mine = kept && kept.name === key && Array.isArray(kept.maps) ? kept : null;
    if (mine && Date.now() - mine.at < SCORES_MS) return { ok: true, maps: mine.maps, at: mine.at };
    if (state !== 'connected') await wake();
    const m = await request({ t: 'scores', name: who }, SCORES_WAIT_MS);
    if (m?.t !== 'scores' || !Array.isArray(m.maps)) {
      return mine ? { ok: true, maps: mine.maps, at: mine.at } : { ok: false, why: state === 'connected' ? 'failed' : 'offline' };
    }
    const maps = m.maps.slice(0, 100000).map(cleanPass).filter(Boolean);
    memo = { name: key, at: Date.now(), maps };
    try { await chrome.storage.session.set({ [SCORES_KEY]: memo }); } catch (_) {}
    return { ok: true, maps, at: memo.at };
  }

  // A map page: whether the map is in the game and the player's best pass of it (when scores are on).
  async function mapInfo(id, name) {
    const n = Number(id);
    const out = { paired, connected: state === 'connected', inGame: null, best: null };
    if (!Number.isInteger(n) || n <= 0 || n >= 1e10 || state !== 'connected') return out;
    const h = await request({ t: 'have', ids: [n] });
    if (h?.t === 'have' && Array.isArray(h.ids)) out.inGame = h.ids.includes(n);
    if (name) {
      const s = await scores(name);
      if (s.ok) out.best = s.maps.find(x => x.id === n) || null;
    }
    return out;
  }

  // Which of these maps are in the game (a collection page): { paired, connected, ids } with ids null when Atlas
  // could not be asked. Asked 300 at a time (Atlas' MAX_HAVE), at most 3,000 maps.
  async function inGame(list) {
    const want = [...new Set((Array.isArray(list) ? list : []).map(Number).filter(n => Number.isInteger(n) && n > 0 && n < 1e10))].slice(0, 3000);
    const out = { paired, connected: state === 'connected', ids: null };
    if (!out.connected) return out;
    const found = [];
    for (let i = 0; i < want.length; i += 300) {
      const part = want.slice(i, i + 300);
      const h = await request({ t: 'have', ids: part });
      if (h?.t !== 'have' || !Array.isArray(h.ids)) return out;
      found.push(...h.ids.filter(n => part.includes(n)));
    }
    out.ids = found;
    return out;
  }

  // Near your rank for Atlas: the player's own top as the history service compares it with players ranked near
  // them, by map (place among them, how many, the group's level, the middle player's RP and accuracy). No player
  // names, no keys. Atlas keeps it in memory only. { ok, kept } or { ok: false }.
  const NEAR_LEVELS = ['below', 'at', 'above'];
  // A map as Rhythia's scores name it: the hash of its file, or for older maps the name they had before hashes
  // (the game's legacy_id, which Atlas matches as it is).
  const nearMap = h => typeof h !== 'string' ? null
    : /^[0-9a-f]{64}$/i.test(h) ? h.toLowerCase()
    : h && h.length <= 200 && !/[\u0000-\u001f\u007f-\u009f]/.test(h) ? h : null;
  async function near(list) {
    if (state !== 'connected' || !Array.isArray(list)) return { ok: false };
    const maps = list.slice(0, 200).map(x => {
      const hash = nearMap(x?.hash);
      const of = Number.isInteger(x?.of) && x.of >= 2 && x.of <= 1e5 ? x.of : null;
      const place = Number.isInteger(x?.place) && of && x.place >= 1 && x.place <= of ? x.place : null;
      if (!hash || !place) return null;
      return { hash, place, of, level: NEAR_LEVELS.includes(x.level) ? x.level : null, rpMid: num(x.rpMid, 0, 1e5), accMid: num(x.accMid, 0, 100) };
    }).filter(Boolean);
    const m = await request({ t: 'near', maps });
    return m?.t === 'near' ? { ok: true, kept: num(m.kept, 0, 200) ?? 0 } : { ok: false };
  }

  // The Atlas collections, for "Add to an Atlas collection": [{ id, name, maps }] or null.
  async function collections() {
    const m = await request({ t: 'collections' });
    if (m?.t !== 'collections' || !Array.isArray(m.list)) return null;
    return m.list.slice(0, 500).map(c => ({ id: num(c?.id, 1, 1e9), name: short(c?.name, 80) || '', maps: num(c?.maps, 0, 1e6) || 0, game: c?.game === true }))
      .filter(c => Number.isInteger(c.id));
  }

  // Adds a map to an Atlas collection (by id, or by a name, made when it does not exist); with game, the collection goes
  // into the game too and Atlas installs the map when the game lacks it. { ok, name, added, game (waits for the game to
  // close), installing, problem } or { ok: false }.
  async function collect(msg) {
    const id = Number(msg?.id), cid = Number(msg?.collection);
    if (!Number.isInteger(id) || id <= 0 || id >= 1e10) return { ok: false };
    const name = typeof msg?.name === 'string' ? msg.name.trim().slice(0, 80) : '';
    const ask = { t: 'collect', id, title: String(msg?.title || '').slice(0, 300), mapper: String(msg?.mapper || '').slice(0, 100) };
    if (Number.isInteger(cid) && cid > 0) ask.collection = cid; else if (name) ask.name = name; else return { ok: false };
    if (msg.game === true) ask.game = true;
    const m = await request(ask);
    if (m?.t !== 'collected') return { ok: false };
    return { ok: true, name: short(m.name, 80) || name, added: m.added === true, game: m.game === true, installing: m.installing === true, problem: short(m.problem, 200) || '' };
  }

  const status = () => ({ state, note, atlas, paired });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    const m = changes.rhythiaxModules;
    if (m && m.oldValue?.atlasLinks !== m.newValue?.atlasLinks) { stop(); state = 'off'; dropScores(); wake(); }
    const o = changes.rhythiaxExodusOptions;
    if (o && o.newValue?.atlasScores === 'online' && o.oldValue?.atlasScores !== 'online') dropScores();
  });
  chrome.runtime.onStartup.addListener(() => { wake(); });
  wake();

  // Sign in with Reimagined, asked by Atlas over the proven connection (session-ask): the Rhythia sign-in of an open
  // rhythia.com tab, read there by shared/rhythia-session.js, sent to Atlas once, sealed like every message there.
  // Atlas asks only after the player clicked Sign in with Reimagined there, or to renew that sign-in, and keeps it in
  // the Windows password store; nothing is kept here. { ok, name } or { ok: false, why, missing }.
  async function session() {
    if (state !== 'connected') return { ok: false, why: 'Atlas is not connected.' };
    const tabs = await chrome.tabs.query({ url: ['https://www.rhythia.com/*', 'https://rhythia.com/*'] }).catch(() => []);
    for (const tab of tabs) {
      let value = '';
      try {
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['shared/rhythia-session.js'] });
        const [got] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => RhythiaX.RhythiaSession.token() });
        value = typeof got?.result === 'string' ? got.result : '';
      } catch (_) { continue; }
      // Any shape (Atlas account.rs usable): a sign-in with a password need not be a JWT, and Atlas checks it with Rhythia.
      if (!/^[\x21-\x7e]{10,2560}$/.test(value)) continue;
      const m = await request({ t: 'session', session: value }, ANSWER_MS * 2, true);
      value = '';
      if (m?.t === 'signed-in') return { ok: true, name: short(m.name, 60) || '' };
      return { ok: false, why: short(m?.text, 200) || 'Atlas did not answer.' };
    }
    return { ok: false, missing: true, why: 'Open rhythia.com in a tab and sign in there first.' };
  }

  // "Install missing" on a map list: Atlas asks in its own window (at most 100 maps, one page). { ok, maps }.
  async function installList(list) {
    const ids = [...new Set((Array.isArray(list) ? list : []).map(Number).filter(n => Number.isInteger(n) && n > 0 && n < 1e10))].slice(0, 100);
    if (!ids.length || state !== 'connected') return { ok: false };
    const m = await request({ t: 'install-list', ids });
    return m?.t === 'asked' ? { ok: true, maps: num(m.maps, 0, 100) ?? 0 } : { ok: false };
  }

  return { wake, pair, confirm, forget, install, installList, status, scores, mapInfo, inGame, near, collections, collect, session };
})();
