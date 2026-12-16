// =============================================
// Reimagined for Rhythia — Exodus map page
// =============================================
// /maps/:id: the map, how it plays (from the history service), Rhythia's map preview (laid
// over a slot by the shell), its leaderboard per mode and its comments.

var RhythiaX = RhythiaX || {};

(function () {
'use strict';
const K = () => RhythiaX.ExodusKit;
const {failure, SITE, Data, esc, cssUrl, fmt, REDUCED, ago, fullDate, mmss, diff, status, MODES, countryName, countryPicker, av, shell, slot, playsHtml, playsNote, playsMissing, PREVIEW_SPEEDS, speedLabel, ask, COMMENT_MAX, COMMENT_LINES, cleanComment, commentLines, commentThread, row, morph} = RhythiaX.ExodusKit;

/* ════════════════════ Map ════════════════════ */
function map(host, ctx) {
  const R = host.shadowRoot, ac = new AbortController(), sig = {signal: ac.signal}, $ = s => R.querySelector(s);
  const ui = shell(R, sig);
  const id = ctx.id;
  // The country comes from the address as on Rhythia (/maps/1?country=PL); '' is Global.
  const askCountry = (new URLSearchParams(location.search).get('country') || '').toUpperCase();
  const S = {d: null, mode: 'normal', country: /^[A-Z]{2}$/.test(askCountry) ? askCountry : '', me: null, more: false, plays: undefined, playsErr: '', friends: false, votes: undefined, voting: false, comments: null, replyTo: null, draft: {main: '', reply: ''}, tag: {open: false, value: '', busy: false, err: ''}, enter: true, dock: null, busy: false, posting: '', speed: 0, live: false};

  const cp = countryPicker(R, {current: () => S.country, mine: () => S.me?.flag || '', pick: c => loadBoard(S.mode, c), redraw: () => redraw('#v-board-sec', boardSec()), signal: ac.signal});

  // Install in Atlas (popup, off by default; shared/atlas-link.js): a plain atlas:// link, the browser asks first.
  // Paired with Atlas (background/atlas-bridge.js, S.atlas from loadAtlas()), small Atlas buttons instead: In your
  // game or Install, and Add to an Atlas collection while Atlas runs.
  const {ATLAS_MARK} = RhythiaX.ExodusKit;
  function atlasLink() {
    const href = RhythiaX.ExodusPrefs?.modules?.atlasLinks === true && RhythiaX.AtlasLink.href('map', id);
    if (!href) return '';
    const A = S.atlas;
    if (!A?.paired) return `<a class="btn" href="${esc(href)}" data-tip="<b>${RhythiaX.AtlasLink.LABEL}</b><small>${RhythiaX.AtlasLink.TIP}</small>">${RhythiaX.AtlasLink.LABEL}</a>`;
    const install = A.inGame
      ? `<span class="btn v-atl in" data-tip="<b>In your game</b><small>Atlas found it in Rhythia on this computer.</small>">${ATLAS_MARK}In your game</span>`
      : `<a class="btn v-atl" href="${esc(href)}" data-tip="<b>Install with Atlas</b><small>${A.connected ? 'Goes straight to the game.' : 'Opens Atlas. Your browser asks first.'}</small>">${ATLAS_MARK}Install</a>`;
    const collect = A.connected ? `<button class="btn v-atl" type="button" data-atlas-collect data-tip="<b>Add to an Atlas collection</b>">${ATLAS_MARK}Atlas collection</button>` : '';
    return install + collect;
  }
  // The player's best pass of this map in the game (Atlas), under the map's numbers.
  function atlasBest() {
    const b = S.atlas?.best;
    if (!b) return '';
    const tip = [b.miss != null ? `${fmt(b.miss)} ${b.miss === 1 ? 'miss' : 'misses'}` : '', `passed ${b.n === 1 ? 'once' : `${fmt(b.n)} times`}`,
      b.speed && b.speed !== 1 ? `${fmt(b.speed, 2)}× speed` : '', b.at ? `on ${esc(String(b.at).slice(0, 10))}` : ''].filter(Boolean).join(', ');
    return `<div data-tip="<b>Your best pass in the game</b><small>${tip}. From Atlas; failed tries don’t count.</small>"><small>Your best in game</small><b class="num">${b.acc != null ? fmt(b.acc, 2) + '%' : '—'}${b.rp ? ` · ${fmt(Math.round(b.rp))} RP` : ''}</b></div>`;
  }
  function hero(m) {
    const [dl, dc] = diff(m.difficulty), [sl, sc] = status(m);
    return `<section class="v-hero map ${S.enter ? 'enter' : ''}"><div class="v-banner" style="background-image:${cssUrl(m.art)}"></div><div class="container v-hero-in">
      <i class="v-cover" style="background-image:${cssUrl(m.art)}"></i>
      <div class="v-who">
        <div class="v-chips"><span class="v-chip" style="--c:${sc}">${sl}</span><span class="v-chip" style="--c:${dc}">${dl}</span>${m.explicit ? '<span class="v-chip" style="--c:var(--bad)">Explicit</span>' : ''}</div>
        <h1>${esc(m.title)}</h1>
        <p class="v-by"><span>Mapped by <a href="/player/${esc(m.mapperId)}">${esc(m.mapper)}</a></span>${m.qualifiedBy ? `<span>Qualified by <a href="/player/${esc(m.qualifiedById)}">${esc(m.qualifiedBy)}</a></span>` : ''}
          <span data-tip="<b>${esc(fullDate(m.created))}</b>">Posted ${esc(ago(m.created))}</span>${m.updated ? `<span data-tip="<b>${esc(fullDate(new Date(m.updated).toISOString()))}</b>">Updated ${esc(ago(new Date(m.updated).toISOString()))}</span>` : ''}</p>
        <div class="v-act"><button class="btn primary" type="button" data-native-click="Download">Download</button>${atlasLink()}${S.me ? '<button class="btn" type="button" data-collect>Add to collection</button>' : ''}${canEdit(m) ? '<button class="btn" type="button" data-edit-map>Edit map</button>' : ''}<button class="btn" type="button" data-native-click="Copyright Report">Copyright Report</button>${votesHtml()}</div>
      </div></div>
      <div class="container"><div class="v-kpis">
        <div><small>Length</small><b class="num">${mmss(m.length)}</b></div>
        <div><small>Star rating</small><b class="num">★ ${fmt(m.stars, 2)}</b></div>
        <div><small>Plays</small><b class="num">${fmt(m.plays)}</b></div>
        <div><small>Notes</small><b class="num">${fmt(m.notes)}</b></div>
        ${atlasBest()}
      </div></div></section>`;
  }
  // Likes and dislikes, as on Rhythia's map page: a second click on your own vote takes it back, and signed out
  // a click opens Rhythia's sign-in. The line under them is the share of likes.
  const THUMB = '<svg class="v-th" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10h4v11H3zM7 11l4-8c1.7 0 3 1.3 3 3v3h5.2c1.3 0 2.2 1.2 1.9 2.4l-1.7 7c-.2.9-1 1.6-2 1.6H7"/></svg>';
  function votesHtml() {
    const v = S.votes, total = v ? v.likes + v.dislikes : 0, pct = total ? v.likes / total * 100 : 0;
    const text = v === undefined ? 'Loading votes…' : !v ? 'Votes unavailable' : total ? `${Number(pct.toFixed(1))}% likes` : 'No votes yet';
    const btn = k => `<button type="button" class="v-vb ${k}" ${S.me ? `data-vote="${k}"` : 'data-native-click="Sign in"'} aria-label="${k === 'like' ? 'Like beatmap' : 'Dislike beatmap'}" aria-pressed="${v?.mine === k}" ${!v || S.voting ? 'disabled' : ''} data-tip="<b>${v?.mine === k ? 'Remove your vote' : k === 'like' ? 'Like' : 'Dislike'}</b>${S.me ? '' : '<small>Sign in to vote.</small>'}">${THUMB}<span class="num">${fmt(v ? v[k === 'like' ? 'likes' : 'dislikes'] : 0)}</span></button>`;
    return `<div class="v-vote" role="group" aria-label="Beatmap votes" aria-busy="${v === undefined || S.voting}">${btn('like')}${btn('dislike')}<i class="v-vbar" role="progressbar" aria-label="Percentage of likes" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}" aria-valuetext="${text}"><i style="width:${pct.toFixed(1)}%"></i></i></div><span class="cap v-vpct">${text}</span>`;
  }
  const redrawHero = () => { if (S.d) morph($('#hero'), hero(S.d.map)); };
  // With Install in Atlas on: whether Atlas is paired, the map is in the game and the player's best pass of it.
  async function loadAtlas() {
    if (RhythiaX.ExodusPrefs?.modules?.atlasLinks !== true) return;
    let info = null;
    try { info = await chrome.runtime.sendMessage({type: 'rhythiax-atlas-map', id, name: S.me?.username || ''}); } catch (_) {}
    if (ac.signal.aborted || !info) return;
    S.atlas = info;
    redrawHero();
  }
  async function loadVotes() {
    try { S.votes = await Data().mapVotes(id, ac.signal); } catch (err) { if (ac.signal.aborted) return; S.votes = null; }
    if (!ac.signal.aborted) redrawHero();
  }
  async function vote(k) {
    if (!S.votes || S.voting) return;
    S.voting = true; redrawHero();
    try { S.votes = await Data().voteMap(id, S.votes.mine === k ? null : k); } catch (err) { if (!ac.signal.aborted) ui.toast('Could not save your vote.'); }
    S.voting = false;
    if (!ac.signal.aborted) redrawHero();
  }
  // A qualified map is ranked RANK_DAYS after it was qualified unless a mapper vetoes it (Rhythia's own rule and
  // countdown); a veto takes it out of Qualified, and Rhythia lists the vetos with their reasons.
  const RANK_DAYS = 7;
  function rankAt(m) {
    const t = m.qualified && m.qualifiedAt && m.status !== 'RANKED' && m.status !== 'APPROVED' ? Date.parse(m.qualifiedAt) : NaN;
    return Number.isFinite(t) ? t + RANK_DAYS * 864e5 : null;
  }
  function countdown(ms) {
    if (ms <= 0) return 'any moment now';
    const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), min = Math.floor(ms % 36e5 / 6e4);
    return d ? `${d} day${d === 1 ? '' : 's'} ${h} h` : h ? `${h} h ${min} min` : `${Math.max(1, min)} min`;
  }
  function rankSec(m) {
    const at = rankAt(m), vetos = m.status !== 'RANKED' ? m.vetos || [] : [];
    // Team Ranked members qualify a map here, and veto one in the queue, as on Rhythia.
    const team = (S.me?.badges || []).includes('Team Ranked') && m.status !== 'RANKED' && m.status !== 'APPROVED';
    const tr = !team ? '' : at ? '<div class="v-team"><span class="cap">Team Ranked</span><button class="btn danger" type="button" data-tr="veto">Veto map</button></div>'
      : `<div class="panel v-rank"><div><span class="cap">Team Ranked</span><b>Not qualified</b><p class="cap">Qualified maps get into ranked after ${RANK_DAYS} days if no other mapper vetoes them in the meantime.</p></div><button class="btn primary" type="button" data-tr="qualify">Qualify</button></div>`;
    if (!at && !vetos.length && !tr) return '<section class="container v-sec v-ranksec" id="v-rank-sec" hidden></section>';
    const queue = at ? `<div class="panel v-rank"><div><span class="cap">Qualified</span><b>Ranked in <span id="v-rank-left" class="num">${countdown(at - Date.now())}</span></b>
        <p class="cap">Qualified <span data-tip="<b>${esc(fullDate(m.qualifiedAt))}</b>">${esc(ago(m.qualifiedAt))}</span>${m.qualifiedBy ? ` by <a href="/player/${esc(m.qualifiedById)}">${esc(m.qualifiedBy)}</a>` : ''}. Qualified maps get into ranked after ${RANK_DAYS} days if no other mapper vetoes them in the meantime.</p></div>
        <span class="v-rank-at" data-tip="<b>${esc(fullDate(new Date(at).toISOString()))}</b><small>Your time</small>"><small>Ranked on</small><b>${esc(new Date(at).toLocaleDateString('en-GB', {day: 'numeric', month: 'short'}))}</b><small class="num">${esc(new Date(at).toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'}))}</small></span></div>` : '';
    const veto = vetos.length ? `<div class="panel v-vetos"><h3>Vetos</h3>${vetos.map(v => `<div class="v-veto"><p><b>Veto from ${v.userId != null ? `<a href="/player/${esc(v.userId)}">${esc(v.username || 'Team Ranked')}</a>` : esc(v.username || 'Team Ranked')}</b>${v.at ? ` <span class="cap" data-tip="<b>${esc(fullDate(v.at))}</b>">${esc(ago(v.at))}</span>` : ''}</p><p>${esc(v.reason || 'No reason provided.')}</p></div>`).join('')}</div>` : '';
    return `<section class="container v-sec v-ranksec" id="v-rank-sec">${at ? queue + tr : tr}${veto}</section>`;
  }
  // The map's tags. Its owner adds and removes them here, as on Rhythia's map page (the same rules and messages;
  // Rhythia checks them again).
  const TAG_MAX = 40, TAGS_MAX = 1000;
  const tagsOf = m => { const seen = new Set(); return String(m.tags || '').split(/[\s,]+/u).filter(t => { const k = t.toLowerCase(); if (!k || seen.has(k)) return false; seen.add(k); return true; }); };
  const canEdit = m => Boolean(S.me && m.mapperId === S.me.id && !['silenced', 'restricted', 'excluded'].includes(S.me.ban || ''));
  function tagError(text, tags) {
    const t = text.trim();
    if (!t) return 'Enter a tag.';
    if (t.length > TAG_MAX) return `Tags can contain up to ${TAG_MAX} characters.`;
    if (/[\s,\p{Cc}\p{Cf}]/u.test(t)) return 'Enter one keyword without spaces or commas.';
    if (tags.some(x => x.toLowerCase() === t.toLowerCase())) return 'This tag is already added.';
    if ([...tags, t].join(' ').length > TAGS_MAX) return 'These tags are full. Remove a tag before adding another.';
    return '';
  }
  function aboutSec(m) {
    const tags = tagsOf(m), own = canEdit(m), T = S.tag, off = T.busy ? 'disabled' : '';
    const chip = t => `<a class="tag" href="/maps?tags=${encodeURIComponent(t)}">${esc(t)}</a>`;
    const add = !own ? '' : T.open
      ? `<form class="v-tagadd" data-tag-form><input id="v-tag-in" type="text" value="${esc(T.value)}" maxlength="${TAG_MAX}" placeholder="Tag…" aria-label="New tag" aria-invalid="${Boolean(T.err)}" autocomplete="off" spellcheck="false" enterkeyhint="done" ${off}><button class="btn primary" type="submit" ${off}>Add</button><button class="btn" type="button" data-tag-cancel ${off}>Cancel</button></form>`
      : `<button class="tag v-tagnew" type="button" data-tag-new ${off}>+ Add tag</button>`;
    const row = tags.length || own ? `<div class="v-tagrow" role="group" aria-label="Beatmap tags" aria-busy="${T.busy}">${tags.map(t => own
      ? `<span class="v-tagw">${chip(t)}<button type="button" data-tag-del="${esc(t)}" aria-label="Remove tag ${esc(t)}" data-tip="Remove tag" ${off}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></span>` : chip(t)).join('')}${add}</div>` : '';
    // Rhythia renders the description as Markdown, pictures and videos included; it is a player's text here too.
    const desc = m.description ? `<div class="v-desc md">${RhythiaX.ExodusMarkdown.md(m.description, {images: 'all'})}</div>` : '<p class="cap">No map description.</p>';
    return `<section class="container v-sec v-about" id="v-about-sec">${desc}${row}${own && T.err ? `<p class="v-tagerr" role="alert">${esc(T.err)}</p>` : ''}</section>`;
  }
  const about = m => `${rankSec(m)}${aboutSec(m)}`;
  const redrawAbout = () => { if (S.d) redraw('#v-about-sec', aboutSec(S.d.map)); };
  async function tagSave(action, tag) {
    const T = S.tag;
    if (!S.d || T.busy) return;
    if (action === 'add') { T.err = tagError(tag, tagsOf(S.d.map)); if (T.err) { redrawAbout(); return; } }
    T.busy = true; T.err = ''; redrawAbout();
    try {
      const r = await Data().tagMap(id, action, tag.trim());
      if (ac.signal.aborted) return;
      S.d = {...S.d, map: {...S.d.map, tags: r.tags}};
      if (action === 'add') { T.open = false; T.value = ''; }
    } catch (err) {
      if (ac.signal.aborted) return;
      T.err = failure(err);
    }
    T.busy = false; redrawAbout();
    (T.open ? $('#v-tag-in') : $('[data-tag-new]'))?.focus();
  }
  // How the map plays sits beside the preview; its parts (zoneLine) run under both, a click on one plays it there.
  function playsSec() {
    // S.plays: undefined while asked, null without online history, else the history service's answer.
    const p = S.plays;
    const body = S.playsErr ? `<p class="cap">${esc(S.playsErr)}</p>` : p === undefined ? '<div class="skeleton" style="height:150px;border-radius:5px"></div>'
      : p?.state === 'done' ? playsHtml(p) : playsMissing(p);
    if (playsFolded()) return '<div id="v-plays-sec" hidden></div>';
    return `<div id="v-plays-sec"><div class="sec-head"><div><h2 data-tip="<b>How it plays</b><small>${playsNote}</small>">How it plays</h2></div></div>${body}</div>`;
  }
  // How it plays can be put away, the preview then taking the whole width; kept in this browser for the next map.
  const PLAYS_FOLD = 'rhythiax_exodus_plays_folded';
  const playsFolded = () => { try { return localStorage.getItem(PLAYS_FOLD) === '1'; } catch (_) { return false; } };
  function foldPlays() {
    try { if (playsFolded()) localStorage.removeItem(PLAYS_FOLD); else localStorage.setItem(PLAYS_FOLD, '1'); } catch (_) {}
    redraw('.v-mpg', previewSec());
  }
  // The heading row runs over both columns, so the preview and How it plays start level.
  const previewSec = () => `<section class="container v-sec v-mpg ${playsFolded() ? 'folded' : ''}"><div class="v-mph"><h2>Preview</h2>
      <button class="link v-mpf" type="button" data-plays-fold aria-expanded="${!playsFolded()}">${playsFolded() ? 'Show how it plays' : 'Hide how it plays'}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${playsFolded() ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'}"/></svg></button></div>
      <div id="v-preview-sec">${slot()}${speedBar()}</div>${playsSec()}${zoneSec()}</section>`;
  const zoneSec = () => `<div class="v-mpz" id="v-zone-sec">${S.plays?.state === 'done' && S.plays.plays ? `<small>Map timeline · click a part to play it</small>${zoneLine(S.plays.plays)}` : ''}</div>`;
  // The map's parts in order ([start ms, end ms, type, notes] from the history service); a click plays the
  // preview from there.
  const zoneKind = type => (/jump/i.test(type) ? 'jump' : /tech/i.test(type) ? 'tech' : 'stream');
  function zoneLine(a) {
    const curve = Array.isArray(a.curve) ? a.curve : [], end = Math.max(1, a.duration || 0), top = Math.max(1, ...curve);
    const zones = (Array.isArray(a.zones) ? a.zones : []).map(([start, stop, type, notes]) => ({start: Number(start), end: Number(stop), type: String(type || ''), kind: zoneKind(type), notes: Number(notes), nps: notes / Math.max(.001, (stop - start) / 1000)}));
    const pts = curve.map((v, i) => `${((i + .5) / curve.length * 1000).toFixed(1)},${(60 - v / top * 54).toFixed(1)}`).join(' ');
    return `<div class="v-zl"><svg viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,60 ${pts} 1000,60"/></svg>
      <div class="v-zr">${zones.map(z => `<button type="button" class="k-${z.kind}" style="left:${(z.start / end * 100).toFixed(3)}%;width:${Math.max(.15, (z.end - z.start) / end * 100).toFixed(3)}%" data-zone="${z.start}" data-tip="<b>${esc(z.type)} · ${mmss(z.start)}–${mmss(z.end)}</b><small>${fmt(z.nps, 1)} notes/s · ${fmt(z.notes)} notes · click to play from here</small>"></button>`).join('')}</div>
      <div class="v-zt num"><span>0:00</span><span>${mmss(end)}</span></div></div>`;
  }
  // The game's speed mods and, below them, half and a quarter speed, applied through the preview's own speed change.
  // Its own menu offers 0.75–1.45×.
  function speedBar() {
    if (!S.live) return '<div class="v-pbar" id="v-pbar" hidden></div>';
    return `<div class="v-pbar" id="v-pbar"><span class="cap">Preview speed</span><div class="pills" aria-label="Preview speed">${PREVIEW_SPEEDS.map(v => `<button type="button" data-speed="${v}" aria-pressed="${Math.abs(S.speed - v) < .001}">${speedLabel(v)}×</button>`).join('')}</div>
      ${S.speed && !PREVIEW_SPEEDS.some(v => Math.abs(S.speed - v) < .001) ? `<span class="cap num">Now ${fmt(S.speed, 2)}×</span>` : ''}</div>`;
  }
  function boardSec() {
    const d = S.d, list = d.scores, rows = S.more ? list : list.slice(0, 10), t = d.map.trophy, mine = d.mine;
    const pills = `<div class="pills" aria-label="Game mode">${Object.entries(MODES).map(([k, v]) => `<button type="button" aria-pressed="${S.mode === k}" data-mode="${k}"><img src="${SITE}/${v[1]}" alt="">${v[0]}</button>`).join('')}</div>`;
    // Friends only, as on Rhythia: the signed-in player and the players on their friends list.
    const friends = S.me ? `<div class="pills" aria-label="Whose scores"><button type="button" aria-pressed="${S.friends}" data-friends-only data-tip="<b>Friends only</b><small>Show scores from you and the players on your friends list.</small>">Friends only</button></div>` : '';
    const trophy = t && S.mode === 'normal' && !S.country && !S.friends ? `<a class="v-trophy" href="/score/${esc(t.scoreId)}"><small>Trophy owner</small>${av(t.avatar, 'v-av lg')}<div><b>${esc(t.username)}</b>${t.clan ? `<span class="cap">${esc(t.clan.name)}</span>` : ''}</div><span class="num">${fmt(t.rp)} RP</span></a>` : '';
    const me = mine ? `<div class="v-mine"><small>Your best</small>${row(mine, mine.place || 0, true)}<span class="cap">#${fmt(mine.place)} of ${fmt(mine.total)}</span></div>` : '';
    const table = list.length ? `<div class="v-cols" aria-hidden="true"><span>#</span><span>Player</span><span>RP</span><span>Accuracy</span><span>Misses</span><span>Mods</span><span>When</span></div>${rows.map((x, i) => row(x, i + 1, S.me && x.userId === S.me.id)).join('')}`
      : `<div class="empty"><b>No scores yet</b>${S.friends ? `Neither you nor your friends${S.country ? ' from this country' : ''} have played this mode here.` : S.country ? 'No one from this country has played this mode here.' : ''}</div>`;
    const whose = S.friends ? `, you and your friends${S.country ? ` from ${esc(countryName(S.country))}` : ''}` : S.country ? ` from ${esc(countryName(S.country))}` : '';
    return `<section class="container v-sec" id="v-board-sec"><div class="sec-head"><div><h2>Leaderboard</h2><p class="lede">One score per player${whose}.</p></div><div class="v-bctl">${friends}${pills}${cp.html()}</div></div>
      ${trophy || me ? `<div class="v-top">${trophy}${me}</div>` : ''}
      <div class="panel v-table ${S.busy ? 'busy' : ''}">${table}</div>
      ${list.length > 10 ? `<div class="v-moreb"><button class="btn" type="button" data-more>${S.more ? 'Show less' : `Show all ${fmt(list.length)}`}</button></div>` : ''}</section>`;
  }
  // The counter under a comment box: characters (the box stops at Rhythia's 256) and lines (red past 6).
  const countText = v => { const n = commentLines(cleanComment(v)); return {text: `${fmt(v.length)}/${COMMENT_MAX} · ${n}/${COMMENT_LINES} lines`, over: n > COMMENT_LINES}; };
  // The comment box, or the reply box under the comment `to` (one level, as on Rhythia).
  function formHtml(to) {
    const k = to ? 'reply' : 'main', v = S.draft[k], c = countText(v), name = to ? esc(to.username || 'Unknown user') : '';
    return `<form class="v-form ${to ? 'reply' : ''}" data-form="${k}"><label class="${to ? 'cap' : 'sr'}" for="v-${k}">${to ? `Reply to <b>${name}</b>` : 'Your comment'}</label><textarea id="v-${k}" placeholder="${to ? 'Your reply...' : 'Your comment...'}" rows="${to ? 2 : 3}" maxlength="${COMMENT_MAX}">${esc(v)}</textarea>
      <div><span class="cap num v-count ${c.over ? 'over' : ''}" data-count>${c.text}</span><span class="v-form-acts">${to ? `<button class="btn" type="button" data-reply-cancel ${S.posting ? 'disabled' : ''}>Cancel</button>` : ''}<button class="btn primary" type="submit" ${S.posting ? 'disabled' : ''}>${S.posting === k ? 'Posting…' : to ? 'Post reply' : 'Post comment'}</button></span></div></form>`;
  }
  function commentsSec() {
    const c = S.comments, me = S.me;
    const form = me ? formHtml(null)
      : '<div class="v-form out"><span class="cap">Sign in to post a comment.</span><button class="btn" type="button" data-native-click="Sign in">Sign in</button></div>';
    const one = x => `<article class="v-com ${x.reply ? 'reply' : ''}"><a href="/player/${esc(x.userId)}">${av(x.avatar)}</a><div><header><a href="/player/${esc(x.userId)}"><b>${esc(x.username)}</b></a><span class="cap" data-tip="<b>${esc(fullDate(x.at))}</b>">${esc(ago(x.at))}</span>${me && !x.reply ? `<button class="link v-com-act" type="button" data-reply="${esc(x.id)}" aria-expanded="${S.replyTo === x.id}" aria-label="Reply to ${esc(x.username || 'Unknown user')}">Reply</button>` : ''}</header><p>${esc(x.text.trim()).replace(/\n/g, '<br>')}</p>${me && S.replyTo === x.id ? formHtml(x) : ''}</div></article>`;
    const list = c == null ? '<div class="skeleton" style="height:60px;border-radius:5px"></div>' : c === false ? '<p class="cap">The comments did not load.</p>' : !c.length ? '<p class="cap">No comments yet.</p>'
      : commentThread(c).map(one).join('');
    return `<section class="container v-sec" id="v-com-sec"><div class="sec-head"><div><h2>Comments</h2></div></div>${form}<div class="v-coms">${list}</div></section>`;
  }
  function openReply(cid) {
    const x = (S.comments || []).find(c => String(c.id) === String(cid));
    if (!x || S.posting) return;
    if (S.replyTo !== x.id) S.draft.reply = '';
    S.replyTo = S.replyTo === x.id ? null : x.id;
    redraw('#v-com-sec', commentsSec());
    if (S.replyTo != null) $('#v-reply')?.focus({preventScroll: true});
  }
  function render() {
    const d = S.d;
    morph($('#hero'), hero(d.map));
    morph($('#body'), `<div class="v-page ${S.enter ? 'enter' : ''}">${about(d.map)}
      ${previewSec()}
      ${boardSec()}${commentsSec()}<div style="height:96px"></div></div>`);
    S.dock?.release();
    S.dock = ctx.dock($('#v-dock'));
  }
  function redraw(sel, html) { morph.outer($(sel), html); S.dock?.refresh(); }
  // Follow the preview: show the speed bar once its controls answer, and keep it in step with its own menu.
  let poll = 0;
  async function watchPreview() {
    const r = await ask('state');
    if (ac.signal.aborted) return;
    const live = Boolean(r.ok), speed = r.speed || 0;
    if (live !== S.live || Math.abs(speed - S.speed) > .001) { S.live = live; S.speed = speed; const b = $('#v-pbar'); if (b) { morph.outer(b, speedBar()); S.dock?.refresh(); } }
    poll = setTimeout(watchPreview, live ? 1500 : 1000);
  }
  const watchNow = () => { clearTimeout(poll); watchPreview(); };

  async function loadBoard(mode, country = S.country, friends = S.friends) {
    S.mode = mode; S.country = country; S.friends = friends; S.busy = true; redraw('#v-board-sec', boardSec());
    // The country stays in the address as on Rhythia, so a reload or a shared link opens the same board.
    const p = new URLSearchParams(location.search);
    if (country) p.set('country', country); else p.delete('country');
    const url = location.pathname + (p.toString() ? `?${p}` : '') + location.hash;
    if (url !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', url);
    try {
      // Only the Lock Global board is saved: it is the one a visit paints first (load()).
      const d = await Data().mapPage(id, mode, S.me?.id || 0, ac.signal, !country && mode === 'normal', country, friends);
      if (ac.signal.aborted || S.mode !== mode || S.country !== country || S.friends !== friends) return;
      S.d = {...S.d, scores: d.scores, mine: d.mine, map: d.map};
    } catch (err) {
      if (!ac.signal.aborted) ui.toast(friends ? 'Friends’ scores could not be loaded. Turn off Friends only to view the public leaderboard.' : `The leaderboard did not load (${err.message}).`);
    }
    S.busy = false;
    if (!ac.signal.aborted) redraw('#v-board-sec', boardSec());
  }

  // A visit paints the saved page (or a skeleton) at once. Edit map, Qualify, Veto and Rhythia's Update window read
  // the map again: the page stays as it is until it is in, with the board for the mode, country and Friends shown.
  async function load() {
    const again = Boolean(S.d);
    const snap = again ? null : await Data().pageSnapshot(`map:${id}:normal`).catch(() => null);
    S.me = await Data().signedIn().catch(() => null);
    if (ac.signal.aborted) return;
    // A saved page is the Global board: shown faded while a country's board loads.
    if (snap) { S.d = snap; S.busy = Boolean(S.country); render(); }
    else if (!again) $('#body').innerHTML = '<div class="container v-sk"><div class="skeleton" style="height:220px;border-radius:6px"></div><div class="skeleton" style="height:160px;border-radius:6px;margin-top:24px"></div></div>';
    // Another board chosen meanwhile (loadBoard) keeps its own answer.
    const {mode, country, friends} = S, chosen = () => S.mode === mode && S.country === country && S.friends === friends;
    let d = null;
    try { d = await Data().mapPage(id, mode, S.me?.id || 0, ac.signal, !country && mode === 'normal', country, friends); } catch (err) {
      if (ac.signal.aborted) return;
      if (!S.d) { $('#body').innerHTML = `<div class="container"><div class="empty" style="padding:120px 0"><b>Could not load this map</b>${esc(err.message)}<div style="margin-top:16px"><button class="btn" type="button" data-native-x>Show Rhythia's page</button></div></div></div>`; return; }
      // The saved map stays, and its votes, comments and how it plays are still asked for.
      ui.toast('Showing the saved map; Rhythia did not answer.');
      if (snap && country && chosen()) { S.busy = false; S.country = ''; redraw('#v-board-sec', boardSec()); }
    }
    if (ac.signal.aborted) return;
    if (d) {
      const was = S.d;
      if (chosen()) { S.d = d; S.busy = false; } else S.d = {...d, scores: was.scores, mine: was.mine};
      if (!was) render();
      else { S.enter = false; morph($('#hero'), hero(d.map)); redraw('#v-rank-sec', rankSec(d.map)); redrawAbout(); redraw('#v-board-sec', boardSec()); }
    }
    S.enter = false;
    loadVotes();
    loadAtlas();
    // S.comments: null while asked, false when they did not load.
    Data().comments(id, ac.signal).catch(() => false).then(c => { if (ac.signal.aborted) return; S.comments = c; redraw('#v-com-sec', commentsSec()); });
    await loadPlays();
  }
  async function loadPlays() {
    S.playsErr = '';
    try { S.plays = await Data().mapPlays(S.d.map.hash, S.d.map.id, ac.signal, S.d.map.file); } catch (err) { if (ac.signal.aborted) return; S.playsErr = err.message || 'The history service did not answer.'; }
    if (ac.signal.aborted) return;
    redraw('#v-plays-sec', playsSec()); redraw('#v-zone-sec', zoneSec());
  }

  // Add to collection (core/kit.js pickCollection) and Add to an Atlas collection share the shell's dialog.
  const dlg = R.getElementById('cmp');
  const closeBtn = '<button class="iconbtn" type="button" data-close aria-label="Close"><svg class="ico" aria-hidden="true"><use href="#i-x"/></svg></button>';
  const openPick = () => K().pickCollection(R, sig, {maps: [{id, title: S.d.map.title}], say: ui.toast});
  // Add to an Atlas collection (Atlas runs and is paired): its collections, or a new one by name, which In game puts in the
  // game too (Atlas installs the map if the game lacks it).
  let atlasPick = null;
  function atlasPickHtml() {
    const p = atlasPick, list = p.list;
    const body = list === false ? '<p class="cap">Atlas did not answer. Is it still running?</p>' : !list ? '<div class="skeleton" style="height:120px;border-radius:5px"></div>'
      : list.length ? `<div class="v-colls">${list.map(x => `<button type="button" class="v-coll" data-atlas-coll="${esc(x.id)}" ${p.busy ? 'disabled' : ''}><b>${esc(x.name)}</b><span class="cap num">${p.busy === String(x.id) ? 'Adding…' : `${x.game ? 'In game · ' : ''}${fmt(x.maps)} ${x.maps === 1 ? 'map' : 'maps'}`}</span></button>`).join('')}</div>`
      : '<p class="cap">No Atlas collections yet. Name your first one.</p>';
    return `<div class="cmp-head"><h2 id="cmp-title">Add to an Atlas collection</h2>${closeBtn}</div><div class="cmp-body"><p class="cap v-collmap">${esc(S.d.map.title)}</p>${body}
      <form class="v-atl-new" id="atl-new"><input id="atl-name" maxlength="80" placeholder="New collection" aria-label="New collection name" ${p.busy ? 'disabled' : ''}><button class="btn" type="submit" ${p.busy ? 'disabled' : ''}>${p.busy === 'new' ? 'Adding…' : 'Add'}</button>
      <label class="b-switch v-atl-game"><input type="checkbox" id="atl-game" ${p.game ? 'checked' : ''} ${p.busy ? 'disabled' : ''}><i aria-hidden="true"></i><span>In game</span></label></form></div>`;
  }
  const redrawAtlasPick = () => { if (atlasPick && dlg.open) morph(dlg, atlasPickHtml()); };
  function openAtlasPick() {
    atlasPick = {list: null, busy: '', game: false};
    dlg.setAttribute('aria-labelledby', 'cmp-title'); dlg.classList.add('v-colldlg');
    dlg.innerHTML = atlasPickHtml(); dlg.showModal();
    chrome.runtime.sendMessage({type: 'rhythiax-atlas-collections'}).then(list => { if (atlasPick) { atlasPick.list = Array.isArray(list) ? list : false; redrawAtlasPick(); } }, () => { if (atlasPick) { atlasPick.list = false; redrawAtlasPick(); } });
  }
  async function atlasAdd(by) {
    if (!atlasPick || atlasPick.busy) return;
    atlasPick.busy = by.collection ? String(by.collection) : 'new'; redrawAtlasPick();
    const m = S.d.map;
    let r = null;
    try { r = await chrome.runtime.sendMessage({type: 'rhythiax-atlas-collect', id, title: m.title, mapper: m.mapper, ...by}); } catch (_) {}
    if (!atlasPick) return;
    if (!r?.ok) { atlasPick.busy = ''; redrawAtlasPick(); ui.toast('Atlas could not add it. Is it still running?'); return; }
    dlg.close();
    const then = r.problem ? `. ${r.problem}` : r.installing ? '. Installing the map; the collection goes in the game after you close Rhythia.'
      : r.game ? '. It goes in the game once Rhythia is closed.' : ' in Atlas.';
    ui.toast(`${r.added ? 'Added to' : 'Already in'} ${r.name}${then}`);
  }
  dlg.addEventListener('submit', e => { if (e.target.id === 'atl-new') { e.preventDefault(); const name = dlg.querySelector('#atl-name')?.value.trim(); if (name) atlasAdd({name, game: atlasPick.game}); } }, sig);
  dlg.addEventListener('change', e => { if (e.target.id === 'atl-game' && atlasPick) atlasPick.game = e.target.checked; }, sig);
  dlg.addEventListener('close', () => { if (atlasPick) { atlasPick = null; dlg.classList.remove('v-colldlg'); } if (team || editing) { team = null; editing = null; dlg.classList.remove('cd-dlg'); } }, sig);
  // Qualify (a confirm) and Veto (a reason) for Team Ranked.
  // Edit map: the owner's description, content label and online offset, saved together (only what changed), and
  // deleting the map after a second click. The map file and the background video open Rhythia's own Update window.
  const DESC_MAX = 2500;
  let editing = null;
  function editHtml() {
    const E = editing, off = E.busy ? 'disabled' : '';
    return `<div class="cmp-head"><h2 id="cmp-title">Edit map</h2>${closeBtn}</div><form class="cmp-body cd-body" id="em-form">
      <label class="cd-field"><span>Description</span><textarea id="em-desc" rows="5" maxlength="${DESC_MAX}" ${off}>${esc(E.description)}</textarea><small class="cap num">${E.description.length} / ${fmt(DESC_MAX)}</small></label>
      <label class="b-switch"><input type="checkbox" id="em-explicit" ${E.explicit ? 'checked' : ''} ${off}><i aria-hidden="true"></i><span>Explicit content<small>Help players know what to expect from this map.</small></span></label>
      <label class="cd-field"><span>Online offset</span><input id="em-offset" type="text" inputmode="numeric" value="${esc(E.offset)}" placeholder="Offset in milliseconds" ${off}><small class="cap">Shifts the notes of the map, in milliseconds.</small></label>
      <div class="cd-acts"><button class="btn" type="button" data-close>Cancel</button><button class="btn primary" type="submit" ${off}>${E.busy === 'save' ? 'Saving…' : 'Save changes'}</button></div>
      <div class="em-more"><b>Map file and background video</b><p class="cap">Updating the file resets the map's plays to 0.</p><button class="btn" type="button" data-native-click="Update" ${off}>Open Rhythia's Update window</button></div>
      <div class="em-danger"><b>Delete map</b><p class="cap">This deletes the map for good.</p><button class="btn danger" type="button" data-em-delete ${off}>${E.busy === 'delete' ? 'Deleting…' : E.sure ? 'Delete for good' : 'Delete map'}</button></div></form>`;
  }
  function openEdit() {
    const m = S.d.map;
    editing = {description: m.description || '', explicit: Boolean(m.explicit), offset: String(m.offset || 0), sure: false, busy: ''};
    dlg.setAttribute('aria-labelledby', 'cmp-title'); dlg.classList.add('cd-dlg');
    dlg.innerHTML = editHtml(); dlg.showModal(); dlg.querySelector('#em-desc')?.focus();
  }
  async function editSave() {
    const E = editing, m = S.d?.map;
    if (!E || E.busy || !m) return;
    const offset = E.offset.trim();
    if (!/^-?\d+$/.test(offset) || Math.abs(Number(offset)) > 2147483647) { ui.toast('Enter the offset as a whole number of milliseconds.'); return; }
    const fields = {};
    if (E.description !== (m.description || '')) fields.description = E.description;
    if (E.explicit !== Boolean(m.explicit)) fields.explicit = E.explicit;
    if (Number(offset) !== (m.offset || 0)) fields.offset = Number(offset);
    if (!Object.keys(fields).length) { dlg.close(); return; }
    E.busy = 'save'; morph(dlg, editHtml());
    try {
      await Data().editMap(id, fields);
      dlg.close(); ui.toast('Map saved.'); load();
    } catch (err) {
      if (editing) { editing.busy = ''; morph(dlg, editHtml()); }
      ui.toast(`Could not save the map: ${failure(err)}`);
    }
  }
  async function editDelete() {
    const E = editing;
    if (!E || E.busy) return;
    if (!E.sure) { E.sure = true; morph(dlg, editHtml()); return; }
    E.busy = 'delete'; morph(dlg, editHtml());
    try {
      await Data().deleteMap(id);
      dlg.close(); ui.toast('Map deleted.'); ctx.go('/maps');
    } catch (err) {
      if (editing) { editing.busy = ''; editing.sure = false; morph(dlg, editHtml()); }
      ui.toast(`Could not delete the map: ${failure(err)}`);
    }
  }
  dlg.addEventListener('change', e => { if (editing && e.target.id === 'em-explicit') editing.explicit = e.target.checked; }, sig);
  dlg.addEventListener('submit', e => { if (e.target.id === 'em-form') { e.preventDefault(); editSave(); } }, sig);
  dlg.addEventListener('input', e => {
    if (!editing) return;
    if (e.target.id === 'em-desc') { editing.description = e.target.value; const c = e.target.parentElement.querySelector('small'); if (c) c.textContent = `${e.target.value.length} / ${fmt(DESC_MAX)}`; }
    else if (e.target.id === 'em-offset') editing.offset = e.target.value;
  }, sig);
  let team = null;
  function teamHtml() {
    const q = team.kind === 'qualify';
    return `<div class="cmp-head"><h2 id="cmp-title">${q ? 'Qualify this map?' : 'Veto this map?'}</h2>${closeBtn}</div><form class="cmp-body cd-body" id="tr-form">
      <p>${q ? `${esc(S.d.map.title)} moves to ranked after ${RANK_DAYS} days unless another mapper vetoes it.` : `${esc(S.d.map.title)} leaves Qualified. Say why, so the mapper can fix it.`}</p>
      ${q ? '' : `<label class="cd-field"><span>Reason</span><textarea id="tr-reason" rows="4" maxlength="2000" required>${esc(team.reason)}</textarea></label>`}
      <div class="cd-acts"><button class="btn" type="button" data-close>Cancel</button><button class="btn ${q ? 'primary' : 'danger'}" type="submit" ${team.busy ? 'disabled' : ''}>${team.busy ? 'Saving…' : q ? 'Qualify' : 'Submit veto'}</button></div></form>`;
  }
  function openTeam(kind) {
    team = {kind, reason: '', busy: false};
    dlg.setAttribute('aria-labelledby', 'cmp-title'); dlg.classList.add('cd-dlg');
    dlg.innerHTML = teamHtml(); dlg.showModal(); dlg.querySelector('#tr-reason')?.focus();
  }
  async function teamSave() {
    if (!team || team.busy) return;
    const reason = team.reason.trim();
    if (team.kind === 'veto' && !reason) { ui.toast('Add a reason for the veto.'); return; }
    team.busy = true; morph(dlg, teamHtml());
    const kind = team.kind;
    try {
      if (kind === 'qualify') await Data().qualifyMap(id); else await Data().vetoMap(id, reason);
      dlg.close();
      ui.toast(kind === 'qualify' ? 'Map qualified. It is in the queue now.' : 'Veto applied. The map is no longer qualified.');
      load();
    } catch (err) {
      if (team) { team.busy = false; morph(dlg, teamHtml()); }
      ui.toast(`Could not ${kind}: ${failure(err)}`);
    }
  }
  dlg.addEventListener('submit', e => { if (e.target.id === 'tr-form') { e.preventDefault(); teamSave(); } }, sig);
  dlg.addEventListener('input', e => { if (e.target.id === 'tr-reason' && team) team.reason = e.target.value; }, sig);
  // The countdown to ranked moves on every minute.
  const tick = setInterval(() => { const el = $('#v-rank-left'), at = S.d && rankAt(S.d.map); if (el && at) el.textContent = countdown(at - Date.now()); }, 30e3);

  R.addEventListener('click', e => {
    if (e.target.closest('[data-native-x]')) return ctx.showNative();
    // Rhythia's own window opens in place of this one (kit.js clicks its button); after its Update window the map is
    // read again, as a new file or video changes it.
    if (e.target.closest('#cmp [data-native-click]')) dlg.close();
    if (e.target.closest('#cmp [data-native-click="Update"]')) ctx.afterNativeDialog(() => { if (!ac.signal.aborted) load(); });
    if (e.target.closest('[data-collect]')) return openPick();
    if (e.target.closest('[data-atlas-collect]')) return openAtlasPick();
    const ac2 = e.target.closest('[data-atlas-coll]');
    if (ac2 && !ac2.disabled) return atlasAdd({collection: Number(ac2.dataset.atlasColl)});
    const on = e.target.closest('[data-online]');
    if (on) { RhythiaX.ExodusKit.turnOnline(on, e, ui.toast, () => { S.plays = undefined; redraw('#v-plays-sec', playsSec()); redraw('#v-zone-sec', zoneSec()); loadPlays(); }, ac.signal); return; }
    const trb = e.target.closest('[data-tr]');
    if (trb) return openTeam(trb.dataset.tr);
    if (e.target.closest('[data-edit-map]')) return openEdit();
    if (e.target.closest('[data-em-delete]')) return editDelete();
    if (e.target.closest('#cmp [data-close]')) { dlg.close(); return; }
    const m = e.target.closest('[data-mode]');
    if (m) { if (m.dataset.mode !== S.mode) loadBoard(m.dataset.mode); return; }
    if (e.target.closest('[data-friends-only]')) { loadBoard(S.mode, S.country, !S.friends); return; }
    const vb = e.target.closest('[data-vote]');
    if (vb) { if (!vb.disabled) vote(vb.dataset.vote); return; }
    if (e.target.closest('[data-tag-new]')) { S.tag.open = true; redrawAbout(); $('#v-tag-in')?.focus(); return; }
    if (e.target.closest('[data-tag-cancel]')) { S.tag = {open: false, value: '', busy: false, err: ''}; redrawAbout(); $('[data-tag-new]')?.focus(); return; }
    const td = e.target.closest('[data-tag-del]');
    if (td) { ui.hide(); tagSave('remove', td.dataset.tagDel); return; }
    if (e.target.closest('[data-more]')) { S.more = !S.more; redraw('#v-board-sec', boardSec()); return; }
    const rp = e.target.closest('[data-reply]');
    if (rp) return openReply(rp.dataset.reply);
    if (e.target.closest('[data-reply-cancel]')) { S.replyTo = null; S.draft.reply = ''; redraw('#v-com-sec', commentsSec()); return; }
    if (e.target.closest('[data-plays-fold]')) { foldPlays(); $('[data-plays-fold]')?.focus({focusVisible: e.detail === 0}); return; }
    const sp = e.target.closest('[data-speed]');
    if (sp) { ask('speed', Number(sp.dataset.speed)).then(() => setTimeout(watchNow, 120)); return; }
    const z = e.target.closest('[data-zone]');
    if (z) {
      ask('seek', Math.max(0, Number(z.dataset.zone) - 500), {play: true}).then(r => { if (!r.ok) ui.toast('The preview is still loading. Try again in a moment.'); });
      $('#v-preview-sec')?.scrollIntoView({behavior: REDUCED ? 'auto' : 'smooth', block: 'start'});
    }
  }, sig);
  // Typing keeps the draft (a redraw writes it back) and moves the counter without one.
  R.addEventListener('input', e => {
    if (e.target.id === 'v-tag-in') { S.tag.value = e.target.value; if (S.tag.err) { S.tag.err = ''; redrawAbout(); } return; }
    const f = e.target.closest('form[data-form]');
    if (!f || e.target.tagName !== 'TEXTAREA') return;
    S.draft[f.dataset.form] = e.target.value;
    const c = countText(e.target.value), el = f.querySelector('[data-count]');
    if (el) { el.textContent = c.text; el.classList.toggle('over', c.over); }
  }, sig);
  R.addEventListener('submit', async e => {
    if (e.target.closest('form[data-tag-form]')) { e.preventDefault(); tagSave('add', $('#v-tag-in')?.value ?? S.tag.value); return; }
    const f = e.target.closest('form[data-form]');
    if (!f) return;
    e.preventDefault();
    const k = f.dataset.form, parent = k === 'reply' ? S.replyTo : null;
    S.draft[k] = f.querySelector('textarea')?.value ?? S.draft[k];
    const text = cleanComment(S.draft[k]);
    if (!text) { ui.toast('Make sure to write something before posting!'); return; }
    if (commentLines(text) > COMMENT_LINES) { ui.toast(`Comments can have at most ${COMMENT_LINES} lines.`); return; }
    if (S.posting || (k === 'reply' && parent == null)) return;
    S.posting = k; redraw('#v-com-sec', commentsSec());
    try {
      await Data().postComment(id, text, parent);
      // Another page may be on screen by now, with a comment section of its own.
      if (ac.signal.aborted) return;
      S.draft[k] = '';
      if (k === 'reply') S.replyTo = null;
      S.comments = await Data().comments(id, ac.signal).catch(() => S.comments);
      if (ac.signal.aborted) return;
      S.posting = '';
      redraw('#v-com-sec', commentsSec());
      ui.toast(k === 'reply' ? 'Reply posted.' : 'Comment posted.');
    } catch (err) {
      if (ac.signal.aborted) return;
      S.posting = '';
      redraw('#v-com-sec', commentsSec());
      ui.toast(`Could not post: ${failure(err)}`);
    }
  }, sig);
  load();
  watchPreview();

  return {
    state: () => ({}), idle: () => !S.posting && !dlg.open && !team, relayout() {}, page() {},
    destroy() { ac.abort(); clearTimeout(poll); clearInterval(tick); ui.hide(); S.dock?.release(); if (dlg.open) dlg.close(); },
  };
}

const css = `
/* Preview and how the map plays side by side, the map's parts under both. */
.v-mpg{display:grid;grid-template-columns:minmax(0,1.75fr) minmax(0,1fr);gap:20px 40px;align-items:start}
.v-mpg .sec-head{margin-bottom:14px}
.v-mpg h2{margin:0;font-size:22px}
.v-mph{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:-6px}
.v-mpf{display:inline-flex;align-items:center;gap:4px;font-size:13.5px;font-weight:600}
.v-mpf .ico{width:15px;height:15px}
.v-mpg.folded{grid-template-columns:minmax(0,1fr)}
.v-mpg #v-plays-sec .sec-head{margin-bottom:12px}
.v-mpg .v-plays{gap:12px}
.v-mpg .v-facts{flex-direction:column;gap:0;margin-top:6px;border-top:var(--rule-w) solid var(--line)}
.v-mpg .v-facts > div{justify-content:space-between;padding:9px 0;border-bottom:var(--rule-w) solid var(--line)}
.v-mpg .v-facts small{font-size:13.5px;color:var(--text-2)}
.v-mpg .v-pbar{margin-top:10px}
.v-mpg .v-tneed{margin:0;align-items:flex-start;text-align:left}
.v-mpz{grid-column:1/-1}
.v-mpz:empty{display:none}
.v-mpz > small{display:block;font-size:12.5px;font-weight:600;color:var(--muted)}
.v-mpz .v-zl{margin-top:4px}
[data-variant="float"] #v-plays-sec{padding:18px 20px;border-radius:var(--r);background:var(--panel);box-shadow:inset 0 0 0 1px var(--lift-edge),var(--lift)}
[data-variant="float"] .v-mpg .v-facts > div:last-child{border-bottom:0}
@media (max-width:900px){.v-mpg{grid-template-columns:1fr}}
.v-ranksec{display:grid;gap:12px;margin-top:28px}
.v-rank{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:20px 24px}
.v-rank > div{display:flex;flex-direction:column;gap:4px;min-width:0}
.v-rank > div > b{font-size:20px;font-weight:750}
.v-rank #v-rank-left{color:var(--accent-2)}
.v-rank p{margin:2px 0 0;max-width:72ch;line-height:1.55}
.v-rank p a{color:var(--accent-2)}
.v-rank-at{display:flex;flex-direction:column;align-items:flex-end;flex:none;padding-left:24px;border-left:var(--rule-w) solid var(--line);cursor:help}
.v-rank-at small{font-size:12px;color:var(--muted)}
.v-rank-at b{font-size:18px;font-weight:750}
.v-team{display:flex;align-items:center;justify-content:flex-end;gap:12px}
.v-vetos{padding:20px 24px;box-shadow:inset 0 0 0 1px rgba(229,72,77,.3)}
.v-vetos h3{margin:0 0 10px;font-size:15px;font-weight:750;color:var(--bad)}
.v-veto{padding:12px 0;border-top:var(--rule-w) solid var(--line)}
.v-veto p{margin:0;line-height:1.55;color:var(--text-2);overflow-wrap:anywhere}
.v-veto p + p{margin-top:4px}
.v-veto a{color:var(--accent-2)}
@media (max-width:640px){.v-rank{flex-direction:column;align-items:flex-start}.v-rank-at{align-items:flex-start;padding:12px 0 0;border-left:0;border-top:var(--rule-w) solid var(--line);width:100%}}
`;

K().page('map', map, css);
})();
