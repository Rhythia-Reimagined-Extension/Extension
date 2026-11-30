// =============================================
// Reimagined for Rhythia — Exodus home page
// =============================================
// Rhythia's front page in the Exodus look: the gameplay video behind a clear
// headline, live numbers, the newest ranked maps, the leaderboard, clans, who is
// online over the last day, community comments and the latest game release.
// Renders into the shared Exodus shell (header, tooltip, toast) in the shadow root.

var RhythiaX = RhythiaX || {};

RhythiaX.ExodusHome = function mountExodusHome(host, D, ctx) {
'use strict';

const R = host.shadowRoot;
const ac = new AbortController(), sig = {signal: ac.signal};
const {SITE, esc, fmt, mapTile, DISCORD, DISCORD_SVG} = RhythiaX.ExodusKit;
const STEAM = 'https://store.steampowered.com/app/2250500/Rhythia/';
const VIDEO = 'https://static.rhythia.com/output.mp4#t=10';
const $ = s => R.querySelector(s);
const cssUrl = RhythiaX.ExodusKit.cssUrl;
const compact = n => Number(n || 0).toLocaleString('en-US', {notation: 'compact', maximumFractionDigits: 1});
const ico = id => `<svg class="ico" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const flag = f => f ? `<img class="h-flag" src="${SITE}/flags/${esc(f)}.svg" alt="${esc(f)}">` : '';
const clock = t => new Date(t).toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'});
const MODES = {normal: ['Lock', 'lock.png', 'rp', 'position', 'change'], spin: ['Spin', 'spincam.png', 'spinRp', 'spinPosition', 'spinChange'], vr: ['VR', 'vr.png', 'vrRp', 'vrPosition', 'vrChange']};
const STEAM_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" style="fill:currentColor"><path d="M11.98 0C5.67 0 .5 4.86.02 11.04l6.43 2.66a3.38 3.38 0 0 1 1.92-.6h.19l2.86-4.15v-.06a4.53 4.53 0 1 1 4.53 4.53h-.1l-4.08 2.91v.16a3.4 3.4 0 0 1-6.73.68L.44 15.3A12 12 0 1 0 11.98 0ZM7.53 18.2l-1.47-.61a2.55 2.55 0 1 0 1.4-3.49l1.52.63a1.88 1.88 0 1 1-1.45 3.47Zm11.4-9.28a3.02 3.02 0 1 0-6.04 0 3.02 3.02 0 0 0 6.04 0Zm-5.28 0a2.27 2.27 0 1 1 4.54 0 2.27 2.27 0 0 1-4.54 0Z"/></svg>';
const HEART_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" style="fill:currentColor"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.9 4.5 6.6 4.5c2.2 0 3.6 1.2 4.4 2.5.8-1.3 2.2-2.5 4.4-2.5 3.7 0 5.7 3.9 4.2 7.3C19.5 16.4 12 21 12 21Z"/></svg>';

const S = {lb: ctx.state?.lb || 'normal', allOnline: false};
// A quiet refresh brings fresh data with only the Lock list; Spin and VR lists the old view had loaded come along.
for (const [k, list] of Object.entries(ctx.state?.lists || {})) if (MODES[k] && !D.leaderboard[k] && Array.isArray(list) && list.length) D.leaderboard[k] = list;
const online = new Set(D.online.map(p => String(p.id)));
const friendsOn = D.friends.filter(f => online.has(String(f.id)));
const friendIds = new Set(friendsOn.map(f => String(f.id)));

/* ── Tooltip and toast (core/kit.js, as on the other pages; Rhythia's own buttons are opened below) ── */
const {hide: hideTip} = RhythiaX.ExodusKit.tips(R, sig);
const toast = m => RhythiaX.ExodusKit.toast(R, m);

/* ── Count-up and reveal on scroll ── */
function countUp(el) {
  const to = Number(el.dataset.count), d = Number(el.dataset.d || 0);
  delete el.dataset.count;
  if (REDUCED || ctx.quiet) { el.textContent = fmt(to, d); return; }
  const t0 = performance.now(), dur = 1100;
  const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(to * e, d); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const counter = (v, d = 0) => `<span data-count="${v}" data-d="${d}">${fmt(ctx.quiet ? v : 0, d)}</span>`;
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in'); io.unobserve(e.target);
  e.target.querySelectorAll('[data-count]').forEach(countUp);
}), {rootMargin: '0px 0px -8% 0px'}) : null;
const watch = root => root.querySelectorAll('.reveal:not(.in)').forEach(el => io && !ctx.quiet ? io.observe(el) : (el.classList.add('in'), el.querySelectorAll('[data-count]').forEach(countUp)));

/* ── Hero ── */
function welcome() {
  const me = D.me;
  if (!me) return `<img class="h-mascot" src="${SITE}/mascot.png" alt="" width="300">`;
  return `<div class="h-me">
      <a class="h-me-av" href="/player/${esc(me.id)}" style="background-image:${cssUrl(me.avatar)}" aria-label="Your profile"></a>
      <small>Welcome back</small><strong>${esc(me.username)}</strong>
      <dl><div><dt>Global</dt><dd class="num">${me.position ? '#' + fmt(me.position) : '—'}</dd></div>
        <div><dt>Country</dt><dd class="num">${me.countryPosition ? '#' + fmt(me.countryPosition) : '—'}</dd></div>
        <div><dt>RP</dt><dd class="num">${fmt(me.rp, 2)}</dd></div></dl>
      <div class="h-me-go"><a class="btn" href="/player/${esc(me.id)}">${ico('user')}Your profile</a><a class="btn" href="/player/${esc(me.id)}/scores">${ico('list')}Your scores</a></div>
      ${friendsOn.length ? `<p class="h-me-fr"><span class="h-dot"></span>${friendsOn.length === 1 ? `${esc(friendsOn[0].username)} is playing now` : `${friendsOn.length} friends are playing now`}</p>` : ''}
    </div>`;
}
function hero() {
  const st = D.stats, peak = st?.chart.length ? Math.max(...st.chart.map(p => p.v)) : st?.online;
  return `<section class="h-hero" aria-label="Rhythia">
    ${RhythiaX.ExodusPrefs?.exodus?.homeVideo === false ? '<div class="h-stage novideo" aria-hidden="true"><i class="h-shade"></i></div>'
      : `<div class="h-stage" aria-hidden="true"><video muted loop playsinline preload="${REDUCED ? 'none' : 'auto'}" ${REDUCED ? '' : 'autoplay'} src="${VIDEO}"></video><i class="h-shade"></i></div>`}
    <div class="container h-grid">
      <div class="h-copy">
        <h1>The most fun rhythm game is now on Steam</h1>
        <p>start playing now!</p>
        <div class="h-cta">
          <a class="btn h-steam" href="${STEAM}" target="_blank" rel="noopener noreferrer">${STEAM_SVG}Buy on Steam</a>
          <button class="btn h-ghost" type="button" data-native-click="Buy with Card" data-tip="<b>Buy with card</b><small>Card, Apple Pay or Google Pay</small>">Buy with card</button>
          ${D.me ? '' : '<button class="btn h-ghost" type="button" data-native-click="Sign in">Sign in</button>'}
          <a class="iconbtn h-round" href="${DISCORD}" target="_blank" rel="noopener noreferrer" aria-label="Rhythia on Discord" data-tip="Discord">${DISCORD_SVG}</a>
          <a class="iconbtn h-round h-love" href="/support" aria-label="Become a Supporter" data-tip="<b>Become a Supporter</b><small>Unlocks the profile showcase</small>">${HEART_SVG}</a>
        </div>
      </div>
      <div class="h-side">${welcome()}</div>
    </div>
  </section>
  ${st ? `<div class="container h-numbers reveal"><div class="strip panel">
    <div><small><span class="h-dot"></span>Online now</small><b class="num">${counter(st.online)}<span class="h-peak">peak today ${fmt(peak)}</span></b></div>
    <div><small>Players</small><b class="num">${counter(st.players)}</b></div>
    <div><small>Scores submitted</small><b class="num">${counter(st.scores)}</b></div>
    <div><small>Beatmaps</small><b class="num">${counter(st.beatmaps)}</b></div>
  </div></div>` : '<div class="h-numbers-gap"></div>'}`;
}

/* ── Rhythia's events ── */
// Community Votes shows from Rhythia's own answer (D.awards, core/data.js): only in the open phase and before it
// closes; its button opens the voting window below (votes()). An event Rhythia runs without a place on its
// site is written in NOTED_EVENTS with its last moment and goes by itself after it. None shows when the popup's
// "Rhythia events on Home" is off or the player hid that one (kept in this browser).
const EVENTS_HIDDEN = 'rhythiax_exodus_events_hidden';
const hiddenEvents = () => { try { const v = JSON.parse(localStorage.getItem(EVENTS_HIDDEN) || '[]'); return Array.isArray(v) ? v.map(String) : []; } catch (_) { return []; } };
// Announced on Rhythia's Discord (2026-11-15): a map with a Christmas theme, tagged christmas and ranked before
// 15 December gives its mapper a profile banner.
const NOTED_EVENTS = [
  {id: 'christmas-maps-2026', ends: '2026-12-15T00:00:00Z', when: 'until 15 December', title: 'Christmas Beatmap Banner',
    text: 'Get a map with a Christmas theme and the tag christmas ranked before 15 December for a special profile banner.', href: '/maps?tags=christmas', action: 'Maps tagged christmas'},
];
// While Christmas runs on Reimagined (core/season.js): a card that counts the days to Christmas Eve, then to the New
// Year, drawn from seasonal/christmas/art.js. It can be hidden like an event, once a season. The season is the one of
// the coming Christmas from July on (a preview in November counts down to this December's). Its words move on at
// midnight while Home stays open (nextDay()).
const xmasYear = (now = new Date()) => (now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1);
function xmasWords() {
  const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), y = xmasYear(now);
  const days = to => Math.round((to - today) / 86400000), plural = n => `${n} ${n === 1 ? 'day' : 'days'}`;
  const toEve = days(new Date(y, 11, 24)), toNew = days(new Date(y + 1, 0, 1));
  // The title is the event's wish, as under the logo (seasonal/season.js wish()).
  if (RhythiaX.Season.wish('christmas', now) === 'christmas') return ['Merry Christmas', toEve > 0 ? `${plural(toEve)} to Christmas Eve.` : 'Have a wonderful Christmas.'];
  return ['Happy New Year', toNew > 0 ? `${plural(toNew)} to the New Year.` : toNew === 0 ? 'All the best in the new year.' : 'Christmas on Reimagined goes on until 6 January.'];
}
function christmasCard(hidden) {
  if (!RhythiaX.ExodusSeason?.live || !RhythiaX.ChristmasArt) return '';
  const id = `xmas-${xmasYear()}`;
  if (hidden.includes(id)) return '';
  const [title, text] = xmasWords();
  return `<div class="h-ev" data-xmas><span class="h-ev-art" style="background:${RhythiaX.ChristmasArt.url(RhythiaX.ChristmasArt.card())} right center/cover no-repeat"></span>
    <div class="h-ev-in"><small>Reimagined · Christmas until 6 January</small><h2>${title}</h2><p>${text}</p></div>${eventHide(id, XMAS_HIDE)}</div>`;
}
let xmasTimer = 0;
function nextDay() {
  clearTimeout(xmasTimer);
  if (!RhythiaX.Season || ac.signal.aborted) return;
  xmasTimer = setTimeout(() => {
    const card = $('[data-xmas]');
    if (card) { const [title, text] = xmasWords(); card.querySelector('h2').textContent = title; card.querySelector('.h-ev-in p').textContent = text; }
    nextDay();
  }, RhythiaX.Season.msToMidnight());
}
ac.signal.addEventListener('abort', () => clearTimeout(xmasTimer));
// The Christmas card is Reimagined's, not one of Rhythia's events: its own words, and the popup's Christmas tab.
const XMAS_HIDE = ['Hide this card', 'Hidden until next Christmas. The effects can be changed in the popup, under Christmas.'];
const eventHide = (id, [label, more] = ['Hide this event', 'All events: Rhythia events on Home, in the popup.']) =>
  `<button class="iconbtn h-ev-x" type="button" data-event-hide="${esc(id)}" aria-label="${esc(label)}" data-tip="<b>${esc(label)}</b><small>${esc(more)}</small>">${ico('x')}</button>`;
function events() {
  const hidden = hiddenEvents(), xmas = christmasCard(hidden);
  if (RhythiaX.ExodusPrefs?.exodus?.events === false) return xmas ? `<section class="container section reveal h-sec h-event" aria-label="Christmas">${xmas}</section>` : '';
  const a = D.awards, cards = xmas ? [xmas] : [];
  if (a && a.phase === 'open' && Date.parse(a.closesAt) > Date.now() && !hidden.includes(`votes-${a.year}`)) {
    cards.push(`<div class="h-ev">
      <img class="h-ev-art" src="${SITE}/community-votes-${esc(a.year)}.png" alt="" loading="lazy" decoding="async">
      <div class="h-ev-in"><small>Rhythia event · voting closes ${esc(dayTime(a.closesAt))}</small><h2>Community Votes ${esc(a.year)}</h2>
        <p>Vote for map of the year and player of the year.</p>
        <button class="btn primary" type="button" data-event-vote>${a.voted ? 'Your votes' : 'Vote'}</button></div>
      ${eventHide(`votes-${a.year}`)}</div>`);
  }
  for (const n of NOTED_EVENTS) {
    if (!(Date.parse(n.ends) > Date.now()) || hidden.includes(n.id)) continue;
    cards.push(`<div class="h-ev slim"><div class="h-ev-in"><small>Rhythia event · ${esc(n.when)}</small><h2>${esc(n.title)}</h2><p>${esc(n.text)}</p></div>
      <a class="btn" href="${esc(n.href)}">${esc(n.action)}</a>${eventHide(n.id)}</div>`);
  }
  return cards.length ? `<section class="container section reveal h-sec h-event" aria-label="${xmas ? (cards.length > 1 ? 'Events' : 'Christmas') : 'Rhythia events'}">${cards.join('')}</section>` : '';
}
// "10 December, 23:00" in the player's own time.
const dayTime = iso => { const d = new Date(iso); return `${d.toLocaleDateString('en-GB', {day: 'numeric', month: 'long'})}, ${clock(d)}`; };

/* ── Community Votes: the voting window ── */
// What Rhythia's own window does (rhythia.com, 2026-11), in the shell's #cmp dialog: the event and the player's
// ballot are read fresh when it opens (ExodusData.awards), both picks show at once, Change searches Rhythia's
// eligible maps or players (awardsSearch: two letters or an ID, as Rhythia asks), and Save sends both with the
// ballot's revision (saveAwards). As on Rhythia: no vote for yourself, Save only when a pick changed, voting past
// closesAt (by Rhythia's clock) counts as closed, and a refused save says why, with Reload or Sign in where they help.
const VOTE_KINDS = {map: ['Map of the year', 'Map title, mapper or ID', 'maps', '/maps/'], player: ['Player of the year', 'Player name or ID', 'players', '/player/']};
const V = {ac: null, st: null, err: null, skew: 0, pick: {map: null, player: null}, edit: '', q: '', res: null, busy: false, searchErr: false, at: -1, saving: false, saveErr: null, seq: 0};
const voteDlg = () => R.getElementById('cmp');
const myId = () => String(D.me?.id || RhythiaX.ExodusData.cachedSelf()?.id || '');
const voteOpen = () => {
  const ev = V.st?.event;
  return Boolean(ev && V.st.canVote && ev.phase === 'open' && Date.now() + V.skew < Date.parse(ev.closesAt));
};
const votePhase = () => { const ev = V.st?.event; return !ev ? '' : ev.phase === 'open' && Date.now() + V.skew >= Date.parse(ev.closesAt) ? 'closed' : ev.phase; };
// Rhythia searches from two letters, or from one digit for an ID.
const searchable = q => q.length >= 2 || /^\d+$/.test(q);
const changed = () => ['map', 'player'].some(k => String(V.pick[k]?.id ?? '') !== String(V.st?.ballot?.[k]?.id ?? ''));
const voteArt = (c, kind) => `<i class="hv-art ${kind === 'player' ? 'round' : ''}" ${c.image ? `style="background-image:${cssUrl(c.image)}"` : ''}></i>`;
const voteSub = (c, kind) => kind === 'player' && /^[A-Z]{2}$/.test(c.subtitle || '') ? `${flag(c.subtitle)}${esc(RhythiaX.ExodusKit.countryName(c.subtitle))}` : esc(c.subtitle || `#${c.id}`);
function votePart(kind) {
  const [title, hint, many, path] = VOTE_KINDS[kind], c = V.pick[kind], can = voteOpen() && !V.saving;
  let inner;
  if (V.edit === kind && can) {
    const ready = searchable(V.q.trim());
    const list = !ready ? `<p class="cap hv-msg">Type two letters or an ID.</p>`
      : V.busy ? '<div class="skeleton" style="margin:12px 8px;width:46%"></div><div class="skeleton" style="margin:10px 8px;width:32%"></div>'
      : V.searchErr ? '<p class="cap hv-msg">Search failed. <button type="button" class="link" data-hv-retry>Try again</button></p>'
      : !V.res?.length ? `<p class="cap hv-msg">No eligible ${many} match. Try another search.</p>`
      : V.res.map((r, i) => `<button type="button" class="hv-row ${i === V.at ? 'on' : ''}" data-hv-pick="${i}">${voteArt(r, kind)}<span class="hv-who"><b>${esc(r.name)}</b><small>${voteSub(r, kind)}</small></span></button>`).join('');
    inner = `<label class="field">${ico('search')}<span class="sr">Search ${many}</span><input id="hv-q" type="search" placeholder="${hint}" autocomplete="off" maxlength="80" value="${esc(V.q)}"></label>
      <div class="hv-res" id="hv-res" aria-live="polite">${list}</div>${c ? '<button type="button" class="link hv-keep" data-hv-keep>Keep current pick</button>' : ''}`;
  } else if (c) {
    inner = `<div class="hv-pick">${voteArt(c, kind)}<span class="hv-who"><a href="${path}${esc(c.id)}" data-hv-link>${esc(c.name)}</a><small>${voteSub(c, kind)}</small></span>${can ? `<button type="button" class="btn" data-hv-change="${kind}">Change</button>` : ''}</div>`;
  } else {
    inner = can ? `<button type="button" class="hv-empty" data-hv-change="${kind}">${ico('search')}Choose a ${kind}</button>` : '<p class="cap hv-msg">Not chosen.</p>';
  }
  return `<section class="hv-part" aria-label="${title}"><h3>${title}</h3>${inner}</section>`;
}
function voteFoot() {
  const ph = votePhase(), me = myId();
  if (ph !== 'open') return `<p class="hv-note">${ph === 'closed' ? 'Voting has ended.' : 'Voting has not opened yet.'}</p>`;
  if (!RhythiaX.ExodusData.session()) return `<p class="hv-note">Sign in to choose your map and player of the year.</p><button type="button" class="btn primary" data-hv-signin>Sign in to vote</button>`;
  if (!V.st.canVote) return '<p class="hv-note">This account is not eligible to vote.</p>';
  const e = V.saveErr, code = e?.code;
  const note = e ? `<p class="hv-note bad" role="alert">${esc(e.text)}${code === 'conflict' || code === 'closed' ? ' <button type="button" class="link" data-hv-reload>Reload ballot</button>' : code === 'unauthorized' ? ' <button type="button" class="link" data-hv-signin>Sign in</button>' : ''}</p>`
    : V.st.ballot ? `<p class="hv-note">Your votes, saved ${esc(dayTime(V.st.ballot.updatedAt))}.</p>`
    : '<p class="hv-note">You can change your votes until voting closes.</p>';
  const ok = V.pick.map && V.pick.player && String(V.pick.player.id) !== me && changed() && !V.saving;
  return `${note}<button type="button" class="btn primary" data-hv-save ${ok ? '' : 'disabled'}>${V.saving ? 'Saving…' : V.st.ballot ? 'Update votes' : 'Save votes'}</button>`;
}
function voteHtml() {
  const year = V.st?.event?.year || D.awards?.year || '', ev = V.st?.event, ph = votePhase();
  const when = ev ? (ph === 'upcoming' ? `Voting opens ${esc(dayTime(ev.opensAt))}.` : `Voting ${ph === 'closed' ? 'closed' : 'closes'} ${esc(dayTime(ev.closesAt))}.`) : '';
  const head = `<div class="cmp-head"><h2 id="cmp-title">Community Votes ${esc(year)}</h2><button class="iconbtn" type="button" data-hv-close aria-label="Close">${ico('x')}</button></div>`;
  let body;
  if (V.err) {
    body = `<div class="hv-state" role="alert"><p>${esc(V.err.text)}</p><div class="hv-acts"><button type="button" class="btn" data-hv-reload>Try again</button>${V.err.code === 'unauthorized' ? '<button type="button" class="btn" data-hv-signin>Sign in</button>' : ''}</div></div>`;
  } else if (!V.st) {
    body = '<div class="hv-load" role="status" aria-label="Loading your ballot"><div class="skeleton" style="width:60%"></div><div class="skeleton" style="height:64px;margin-top:22px;border-radius:5px"></div><div class="skeleton" style="height:64px;margin-top:14px;border-radius:5px"></div></div>';
  } else if (!ev) {
    body = '<div class="hv-state"><p>The awards are not available yet. Check back soon.</p></div>';
  } else {
    // A guest sees no empty picks, only the way to sign in.
    const parts = RhythiaX.ExodusData.session() || V.st.ballot ? votePart('map') + votePart('player') : '';
    body = `<p class="cap hv-lead">Choose one map and one player. ${when}</p>${parts}<div class="hv-foot">${voteFoot()}</div>`;
  }
  return `${head}<div class="cmp-body hv-body">${body}</div>`;
}
const voteDraw = () => { const dlg = voteDlg(); if (dlg?.open && dlg.classList.contains('hv')) RhythiaX.ExodusKit.morph(dlg, voteHtml()); };
// Why a vote request failed: Rhythia's own reason (data.js keeps it as err.reason) or a plain line.
const voteError = (err, fallback) => ({text: err?.reason || (err?.status ? fallback : RhythiaX.ExodusKit.failure(err)), code: err?.code || (err?.status === 401 ? 'unauthorized' : '')});
async function voteLoad() {
  const seq = ++V.seq;
  Object.assign(V, {st: null, err: null, saveErr: null, edit: '', res: null});
  voteDraw();
  try {
    const st = await RhythiaX.ExodusData.awards(D.awards?.year || new Date().getUTCFullYear(), V.ac.signal);
    if (seq !== V.seq) return;
    const me = myId(), b = st.ballot;
    V.skew = Date.parse(st.serverTime) - Date.now() || 0;
    V.st = st;
    V.pick = {map: b?.map || null, player: b?.player && String(b.player.id) !== me ? b.player : null};
    if (voteOpen() && !V.pick.map) voteEdit('map', false);
  } catch (err) {
    if (seq !== V.seq || V.ac.signal.aborted) return;
    V.err = voteError(err, 'Voting is unavailable. Please try again.');
  }
  voteDraw();
  voteDlg()?.querySelector('#hv-q')?.focus();
}
function voteEdit(kind, draw = true) {
  Object.assign(V, {edit: kind, q: '', res: null, busy: false, searchErr: false, at: -1});
  V.seq++;
  if (!draw) return;
  voteDraw();
  voteDlg()?.querySelector('#hv-q')?.focus();
}
let voteTimer = 0;
function voteSearch() {
  clearTimeout(voteTimer);
  const kind = V.edit, q = V.q.trim(), seq = ++V.seq;
  Object.assign(V, {res: null, searchErr: false, at: -1, busy: searchable(q)});
  voteDraw();
  if (!V.busy) return;
  voteTimer = setTimeout(async () => {
    try {
      const list = await RhythiaX.ExodusData.awardsSearch(kind, q, V.ac.signal);
      if (seq !== V.seq) return;
      V.res = kind === 'player' ? list.filter(c => String(c.id) !== myId()) : list;
    } catch (_) {
      if (seq !== V.seq || V.ac.signal.aborted) return;
      V.searchErr = true;
    }
    V.busy = false;
    voteDraw();
  }, 250);
}
function votePick(c) {
  const kind = V.edit;
  if (!c || !kind) return;
  V.pick[kind] = c; V.saveErr = null;
  // A first ballot goes on to the player once the map is chosen.
  if (kind === 'map' && !V.pick.player) return voteEdit('player');
  voteEdit('');
  voteDlg()?.querySelector('[data-hv-save]:not([disabled])')?.focus();
}
async function voteSave() {
  if (V.saving || !voteOpen()) return;
  const {map, player} = V.pick;
  if (!map || !player || String(player.id) === myId() || !changed()) return;
  V.saving = true; V.saveErr = null; voteDraw();
  try {
    const ballot = await RhythiaX.ExodusData.saveAwards(V.st.event.year, map.id, player.id, V.st.ballot?.revision ?? 0);
    V.saving = false;
    V.st = {...V.st, ballot};
    if (D.awards) D.awards.voted = true;
    const btn = $('[data-event-vote]'); if (btn) btn.textContent = 'Your votes';
    voteDlg()?.close();
    toast('Your votes are saved.');
  } catch (err) {
    V.saving = false;
    if (V.ac.signal.aborted) return;
    V.saveErr = voteError(err, 'Could not save your ballot. Please try again.');
    voteDraw();
  }
}
function votes() {
  const dlg = voteDlg();
  if (!dlg || dlg.open) return;
  V.ac = new AbortController();
  const on = {signal: V.ac.signal};
  ac.signal.addEventListener('abort', () => { if (dlg.open && dlg.classList.contains('hv')) dlg.close(); }, on);
  dlg.addEventListener('click', e => {
    const t = e.target.closest('button, a');
    // Nothing closes the window or changes the picks while a save is on its way.
    if (!t || V.saving) { if (t && 'hvLink' in t.dataset) e.preventDefault(); return; }
    const d = t.dataset;
    if ('hvClose' in d || 'hvLink' in d) dlg.close();
    else if (d.hvChange) voteEdit(d.hvChange);
    else if ('hvKeep' in d) voteEdit('');
    else if (d.hvPick) votePick(V.res?.[Number(d.hvPick)]);
    else if ('hvRetry' in d) voteSearch();
    else if ('hvSave' in d) voteSave();
    else if ('hvReload' in d) voteLoad();
    else if ('hvSignin' in d) { dlg.close(); if (!ctx.clickNative('Sign in')) toast('Rhythia is still loading. Try again in a moment.'); }
  }, on);
  dlg.addEventListener('input', e => { if (e.target.id === 'hv-q') { V.q = e.target.value; voteSearch(); } }, on);
  // The arrows mark a result and Enter picks it, or the first one.
  dlg.addEventListener('keydown', e => {
    if (e.target.id !== 'hv-q') return;
    const n = V.res?.length || 0;
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && n) {
      e.preventDefault();
      V.at = e.key === 'ArrowDown' ? (V.at + 1) % n : V.at <= 0 ? n - 1 : V.at - 1;
      voteDraw();
      dlg.querySelector('.hv-row.on')?.scrollIntoView({block: 'nearest'});
    }
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (n) votePick(V.res[Math.max(V.at, 0)]); }
  }, on);
  dlg.addEventListener('cancel', e => { if (V.saving) e.preventDefault(); }, on);
  dlg.addEventListener('close', () => { clearTimeout(voteTimer); V.seq++; V.ac.abort(); dlg.classList.remove('hv'); }, on);
  dlg.setAttribute('aria-labelledby', 'cmp-title');
  dlg.classList.remove('closing');
  dlg.classList.add('hv');
  Object.assign(V, {st: null, err: null});
  dlg.innerHTML = voteHtml();
  dlg.showModal();
  voteLoad();
}

/* ── Latest ranked maps: the same cards as Maps (kit.mapTile), with the mapper's link and Download ── */
function maps() {
  if (!D.maps.length) return '';
  return `<section class="container section reveal h-sec" aria-labelledby="h-maps">
    <div class="sec-head"><div><h2 id="h-maps">Latest ranked maps</h2></div><a class="h-more" href="/maps">All maps →</a></div>
    <div class="h-maps">${D.maps.map(mapTile).join('')}</div>
  </section>`;
}

/* ── Leaderboard ── */
function lbRows() {
  const [, , rpK, posK, chK] = MODES[S.lb], list = D.leaderboard[S.lb];
  if (!list && lbFailed.has(S.lb)) return `<div class="empty"><b>Could not load the ${MODES[S.lb][0]} leaderboard</b><div style="margin-top:14px"><button class="btn" type="button" data-lb-retry>Try again</button></div></div>`;
  if (!list) return `<div class="h-lb-load">${Array.from({length: 10}, () => '<div class="skeleton" style="height:22px;margin:13px 0"></div>').join('')}</div>`;
  if (!list.length) return '<div class="empty">No players to show.</div>';
  const me = D.me, meIn = me && list.some(u => String(u.id) === String(me.id));
  const row = (u, i, mine) => {
    const ch = u[chK] || 0, pos = u[posK] || i + 1;
    return `<a class="h-lb-row ${mine ? 'me' : ''}" href="/player/${esc(u.id)}" style="--i:${i}">
      <span class="pos num ${pos <= 3 ? 'p' + pos : ''}">${fmt(pos)}</span>
      <span class="av" style="background-image:${cssUrl(u.avatar)}"></span>
      <span class="who"><b>${esc(u.username)}</b>${flag(u.flag)}${u.clan ? `<span class="tag">${esc(u.clan.acronym)}</span>` : ''}</span>
      <span class="ch num ${ch > 0 ? 'up' : ch < 0 ? 'down' : ''}" ${ch ? `data-tip="${ch > 0 ? 'Up' : 'Down'} ${Math.abs(ch)} since yesterday"` : ''}>${ch > 0 ? '▲ ' + ch : ch < 0 ? '▼ ' + -ch : '–'}</span>
      <span class="rp num">${fmt(u[rpK])}<small> RP</small></span></a>`;
  };
  return list.map((u, i) => row(u, i, me && String(u.id) === String(me.id))).join('')
    + (me && !meIn && me[posK] ? `<div class="h-lb-gap" aria-hidden="true">···</div>${row({...me, [chK]: 0}, 10, true)}` : '');
}
function leaderboard() {
  return `<section class="panel h-lb" aria-labelledby="h-lb">
    <div class="panel-head"><h3 id="h-lb">Leaderboard <span>· top 10</span></h3>
      <div class="pills" aria-label="Game mode">${Object.entries(MODES).map(([k, v]) => `<button type="button" aria-pressed="${S.lb === k}" data-lb="${k}"><img src="${SITE}/${v[1]}" alt="">${v[0]}</button>`).join('')}</div></div>
    <div class="h-lb-list" id="h-lb-list">${lbRows()}</div>
    <a class="h-more h-foot-link" href="/leaderboards">Full leaderboard →</a>
  </section>`;
}
function clans() {
  if (!D.clans.length) return '';
  return `<section class="panel h-clans" aria-labelledby="h-clans"><div class="panel-head"><h3 id="h-clans">Top clans</h3><a class="h-more" href="/clans">All clans →</a></div>
    ${D.clans.map((c, i) => `<a class="h-clan" href="/clans/${esc(c.id)}"><span class="pos num p${i + 1}">${i + 1}</span><span class="av sq" style="background-image:${cssUrl(c.avatar)}"></span>
      <span class="who"><b>${esc(c.name)}</b><small>[${esc(c.acronym)}] · ${fmt(c.members)} members</small></span><span class="rp num" data-tip="${fmt(c.rp, 0)} RP across all members">${compact(c.rp)}<small> RP</small></span></a>`).join('')}
  </section>`;
}

/* ── What's new: the latest game release ── */
function release() {
  const c = D.changelog; if (!c) return '';
  const lines = String(c.markdown || '').split('\n');
  const title = (lines.find(l => /^#{1,3}\s/.test(l)) || 'Latest release').replace(/^#+\s*/, '').replace(/:\s*$/, '');
  const items = lines.filter(l => /^\s*[-*]\s+/.test(l)).map(l => l.replace(/^\s*[-*]\s+/, '').replace(/^Fix\s*-\s*/i, 'Fixed: ')).slice(0, 5);
  const inline = t => esc(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  return `<section class="panel h-rel" aria-labelledby="h-rel"><div class="panel-head"><h3 id="h-rel">What’s new <span>· ${new Date(c.date + 'T00:00:00Z').toLocaleDateString('en-GB', {day: 'numeric', month: 'long', timeZone: 'UTC'})}</span></h3><a class="h-more" href="/changelog">Changelog →</a></div>
    <strong class="h-rel-t">${esc(title)}</strong>
    <ul>${items.map(t => `<li>${inline(t)}</li>`).join('')}</ul></section>`;
}

/* ── Who is playing: the last 24 hours and the names in game ── */
function onlineChart() {
  const pts = D.stats?.chart || [];
  if (pts.length < 2) return '<div class="empty">No data for the last day yet.</div>';
  const W = 1000, Hh = 200, T = 10, B = 10, vals = pts.map(p => p.v), lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = (hi - lo) * .18 || 10, a = Math.max(0, lo - pad), b = hi + pad;
  const x = i => i * W / (pts.length - 1), y = v => Hh - B - (v - a) / (b - a) * (Hh - T - B);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join('');
  const iHi = vals.indexOf(hi), iLo = vals.indexOf(lo), step = Math.ceil(pts.length / 48), cw = W / pts.length * step;
  const hits = pts.map((p, i) => i % step ? '' : `<rect class="hit" x="${Math.max(0, x(i) - cw / 2).toFixed(1)}" y="0" width="${cw.toFixed(1)}" height="${Hh}" data-tip="<b>${fmt(p.v)} online</b><small>${clock(p.t)}</small>"/>`).join('');
  return `<div class="h-on-kpis"><div><small>Now</small><b class="num">${fmt(vals.at(-1))}</b></div><div><small>Peak · ${clock(pts[iHi].t)}</small><b class="num">${fmt(hi)}</b></div><div><small>Quietest · ${clock(pts[iLo].t)}</small><b class="num">${fmt(lo)}</b></div></div>
    <div class="chart-wrap">${[lo, Math.round((lo + hi) / 2), hi].map(t => `<span class="yl num" style="top:${(y(t) / Hh * 100).toFixed(2)}%">${fmt(t)}</span>`).join('')}
      <svg class="chart draw h-onc" viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none" role="img" aria-label="Players online over the last 24 hours">
        <defs><linearGradient id="h-on-g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:var(--good);stop-opacity:.22"/><stop offset="1" style="stop-color:var(--good);stop-opacity:0"/></linearGradient></defs>
        ${[lo, (lo + hi) / 2, hi].map(t => `<line class="gl" x1="0" x2="${W}" y1="${y(t)}" y2="${y(t)}"/>`).join('')}
        <path d="${d}L${W},${Hh}L0,${Hh}Z" fill="url(#h-on-g)"/><path class="ln" d="${d}"/>${hits}
      </svg></div>
    <div class="xl num"><span>${clock(pts[0].t)}</span><span>${clock(pts[Math.floor(pts.length / 2)].t)}</span><span>Now</span></div>`;
}
function onlineWall() {
  const list = [...D.online].sort((p, q) => friendIds.has(String(q.id)) - friendIds.has(String(p.id)));
  const shown = S.allOnline ? list : list.slice(0, 24);
  return `${shown.map((p, i) => `<a class="h-who ${friendIds.has(String(p.id)) ? 'fr' : ''}" href="/player/${esc(p.id)}" style="--i:${Math.min(i, 24)}" ${friendIds.has(String(p.id)) ? 'data-tip="Your friend"' : ''}><span class="av" style="background-image:${cssUrl(p.avatar)}"></span><span>${esc(p.name)}</span></a>`).join('')}
    <div class="h-who-more">${list.length > 24 ? `<button class="btn" type="button" data-online-all>${S.allOnline ? 'Show fewer' : `Show all ${fmt(list.length)}`}</button>` : ''}${D.unnamed ? `<span class="cap">and ${fmt(D.unnamed)} more players in game</span>` : ''}</div>`;
}
function whoIsPlaying() {
  return `<section class="container section reveal h-sec" aria-labelledby="h-on">
    <div class="sec-head"><div><h2 id="h-on">Who’s playing</h2><p class="lede">${D.stats ? `${fmt(D.stats.online)} in game` : 'Players in game'}${friendsOn.length ? `, ${friendsOn.length === 1 ? 'one of them your friend' : `${friendsOn.length} of them your friends`}` : ''}.</p></div></div>
    <div class="h-on">
      <div class="panel chart-panel h-on-chart"><div class="panel-head"><h3>Players online <span>· last 24 hours</span></h3></div>${onlineChart()}</div>
      <div class="panel h-on-wall"><div class="panel-head"><h3>In game now${friendsOn.length ? ` <span>· friends first</span>` : ''}</h3></div><div class="h-whos" id="h-whos">${onlineWall()}</div></div>
    </div>
  </section>`;
}

/* ── Community: comments and a start for new players ── */
function community() {
  const comments = D.comments.filter(c => c.text).slice(0, 5);
  return `<section class="container section reveal h-sec" aria-labelledby="h-com">
    <div class="h-two">
      <div><div class="sec-head"><div><h2 id="h-com">From the community</h2></div></div>
        <div class="h-comments">${comments.length ? comments.map((c, i) => `<article class="h-com" style="--i:${i}">
          <p>${esc(c.text)}</p>
          <footer><a href="/player/${esc(c.userId)}"><b>${esc(c.user)}</b></a> on <a href="/maps/${esc(c.mapId)}">${esc(c.map)}</a></footer></article>`).join('') : '<div class="empty">No comments yet.</div>'}</div></div>
      <div><div class="sec-head"><div><h2>About</h2></div></div>
        <div class="h-comments">
          <article class="h-com" style="--i:0"><p class="h-about">Rhythia is the standalone hub for a modern yet familiar online rhythm game. View your stats, scores and leaderboards here! Enter a username above to view it, or check out some of the shortcuts below.</p></article>
          <article class="h-com h-wiki" style="--i:1"><p class="h-about">Issues starting? Need help mapping? Visit our Wiki for install guides, online tips, and mapping help.</p><a class="btn" href="/wiki">Go to Wiki</a></article>
        </div></div>
    </div>
  </section>`;
}


/* ── Rendering ── */
function render() {
  $('#hero').innerHTML = '';
  $('#body').innerHTML = `<div class="h-page ${ctx.quiet ? 'quiet' : 'enter'}">${hero()}${events()}${maps()}
    <section class="container section reveal h-sec h-board" aria-label="Rankings and news"><div class="h-cols">${leaderboard()}<div class="h-side-col">${clans()}${release()}</div></div></section>
    ${whoIsPlaying()}${community()}</div>`;
  watch($('#body'));
  if (ctx.video) $('.h-stage video')?.replaceWith(ctx.video);
  const v = $('.h-stage video');
  if (v) {
    const shown = () => v.classList.add('on');
    if (v.readyState >= 2) shown(); else v.addEventListener('loadeddata', shown, {once: true, signal: ac.signal});
    v.addEventListener('error', () => $('.h-stage')?.classList.add('novideo'), {once: true, signal: ac.signal});
  }
}
const renderLb = () => { $('#h-lb-list').innerHTML = lbRows(); R.querySelectorAll('[data-lb]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lb === S.lb))); };

// Loads a mode's list once; also used after a quiet refresh that left the shown mode without one. A mode that
// failed shows Try again (lbFailed) until it loads.
const loadingModes = new Set(), lbFailed = new Set();
async function loadMode(mode) {
  if (D.leaderboard[mode] || loadingModes.has(mode)) return;
  loadingModes.add(mode);
  lbFailed.delete(mode);
  try {
    D.leaderboard[mode] = await ctx.leaderboard(mode, ac.signal);
  } catch (err) {
    if (ac.signal.aborted) return;
    lbFailed.add(mode);
  } finally {
    loadingModes.delete(mode);
  }
  if (S.lb === mode) renderLb();
}
function setMode(mode) {
  if (S.lb === mode) return;
  S.lb = mode; renderLb();
  loadMode(mode);
}

R.addEventListener('click', e => {
  const t = e.target.closest('[data-lb],[data-lb-retry],[data-online-all],[data-native-click],[data-event-vote],[data-event-hide]');
  if (!t) return;
  if (t.hasAttribute('data-event-vote')) { votes(); return; }
  if (t.dataset.eventHide) {
    try { localStorage.setItem(EVENTS_HIDDEN, JSON.stringify([...new Set([...hiddenEvents(), t.dataset.eventHide])])); } catch (_) {}
    hideTip();
    const sec = t.closest('.h-event'); t.closest('.h-ev')?.remove();
    if (sec && !sec.querySelector('.h-ev')) sec.remove();
    toast('Event hidden.');
    return;
  }
  if (t.dataset.lb) return setMode(t.dataset.lb);
  if (t.hasAttribute('data-lb-retry')) { loadMode(S.lb); return renderLb(); }
  if (t.hasAttribute('data-online-all')) { S.allOnline = !S.allOnline; $('#h-whos').innerHTML = onlineWall(); return; }
  if (t.dataset.nativeClick && !ctx.clickNative(t.dataset.nativeClick)) toast('Rhythia is still loading. Try again in a moment.');
}, sig);
// The video only plays while it can be seen.
const vio = 'IntersectionObserver' in window ? new IntersectionObserver(([e]) => { const v = $('.h-stage video'); if (!v || REDUCED) return; e.isIntersecting ? v.play().catch(() => {}) : v.pause(); }) : null;

render();
nextDay();
if ($('.h-hero')) vio?.observe($('.h-hero'));
if (!D.leaderboard[S.lb]) loadMode(S.lb);

return {
  // The Spin and VR lists already loaded, so a quiet refresh does not drop them (the fresh data has only Lock).
  state: () => ({lb: S.lb, lists: Object.fromEntries(['spin', 'vr'].filter(k => Array.isArray(D.leaderboard[k]) && D.leaderboard[k].length).map(k => [k, D.leaderboard[k]]))}),
  idle: () => !R.querySelector('dialog[open]') && !R.activeElement?.matches?.('input, textarea, select'),
  relayout() {},
  page() {},
  destroy() { ac.abort(); clearTimeout(voteTimer); io?.disconnect(); vio?.disconnect(); hideTip(); const v = $('.h-stage video'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); } },
};
};

// Home page styles, added to the Exodus shell next to the shared base sheet (core/assets.js).
RhythiaX.ExodusHome.css = `
.h-page{--hh:min(600px,78vh)}
.h-hero{position:relative;min-height:var(--hh);display:flex;align-items:center;color:#f4f5f7;isolation:isolate;overflow:hidden}
.h-stage{position:absolute;inset:0;z-index:-1;background:#07080b}
.h-stage video{display:block;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 1.4s ease}
.h-stage video.on{opacity:.6}
.h-stage.novideo{background:radial-gradient(120% 90% at 85% 20%,#1b2a4a 0%,#07080b 60%)}
/* The fade into the page lies over the side shade, so a light page takes the hero's bottom edge too. */
.h-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(7,8,11,.4) 0%,transparent 28%,transparent 70%,rgba(var(--page-rgb),.5) 83%,rgba(var(--page-rgb),.88) 92%,rgb(var(--page-rgb)) 100%),linear-gradient(90deg,rgba(7,8,11,.95) 0%,rgba(7,8,11,.8) 36%,rgba(7,8,11,.38) 70%,rgba(7,8,11,.6) 100%)}
.h-grid{position:relative;display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,.8fr);align-items:center;gap:40px;width:100%;padding-top:56px;padding-bottom:104px}
.h-copy h1{margin:0;max-width:15ch;font-size:clamp(36px,5vw,64px);line-height:1.04;font-weight:800;letter-spacing:-.035em}
.h-copy p{margin:16px 0 0;font-size:20px;font-weight:600;color:#c9cfd8}
.h-about{font-size:15px;line-height:1.6;color:var(--text-2)}
.h-com .h-about{-webkit-line-clamp:unset;display:block;margin:0}
.h-wiki{display:flex;align-items:center;gap:16px}
.h-wiki .btn{flex:none}
.h-cta{display:flex;flex-wrap:wrap;gap:10px;margin-top:30px;align-items:center}
.h-cta .btn{height:48px;padding:0 20px;font-size:15px;border-radius:5px}
.h-cta svg{width:18px;height:18px;flex:none}
/* The hero is dark on every theme: .exo lifts its controls over a theme's own buttons (core/own-theme.js gives
   .exo .btn its colours for the page, which on a light theme are dark text on no fill). */
.exo .h-cta .btn.h-steam{background:#1b783a;color:#fff;box-shadow:inset 0 0 0 1px rgba(46,204,113,.5)}
.exo .h-cta .btn.h-steam:hover{background:#228f47}
.exo .h-cta .btn.h-ghost{background:rgba(255,255,255,.08);color:#f4f5f7;box-shadow:inset 0 0 0 1px rgba(255,255,255,.18);backdrop-filter:blur(8px)}
.exo .h-cta .btn.h-ghost:hover{background:rgba(255,255,255,.15)}
.exo .h-cta .h-round{width:48px;height:48px;border-radius:5px;color:#e4e8ee;background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)}
.exo .h-cta .h-round:hover{background:rgba(255,255,255,.15);color:#fff}
.h-cta .h-round svg{width:20px;height:20px}
.exo .h-cta .h-love{color:#f9a8d4}
.h-side{display:flex;justify-content:flex-end}
.h-mascot{width:min(300px,100%);height:auto;margin-right:24px;filter:drop-shadow(0 22px 44px rgba(0,0,0,.5))}
.h-me{width:min(360px,100%);padding:26px 24px 22px;border-radius:6px;background:rgba(13,15,19,.86);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);backdrop-filter:blur(20px);text-align:center}
.h-me-av{display:block;width:84px;height:84px;margin:0 auto 14px;border-radius:6px;background:#1d2028 center/cover;box-shadow:0 0 0 3px rgba(255,255,255,.1)}
.h-me > small{display:block;font-size:13px;color:#9aa3b2}
.h-me > strong{display:block;margin-top:2px;font-size:25px;font-weight:750;letter-spacing:-.02em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.h-me dl{display:grid;grid-template-columns:repeat(3,1fr);margin:18px 0;padding:14px 0;border-top:1px solid rgba(255,255,255,.1);border-bottom:1px solid rgba(255,255,255,.1)}
.h-me dt{font-size:12px;color:#9aa3b2}
.h-me dd{margin:2px 0 0;font-size:17px;font-weight:700}
.h-me-go{display:flex;gap:8px}
.h-me-go .btn{flex:1;height:40px}
/* Over White's light buttons and an own theme's: the card stays dark on every theme. */
.exo .h-me-go .btn:not(.primary){background:rgba(255,255,255,.08);color:#f4f5f7;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16)}
.exo .h-me-go .btn:not(.primary):hover{background:rgba(255,255,255,.15)}
.h-me-fr{margin:14px 0 0;font-size:13px;color:#c9cfd8}
.h-dot{display:inline-block;width:8px;height:8px;border-radius:1px;background:var(--good);margin-right:7px;vertical-align:1px}
.h-me .h-dot{background:#4ade80}
.h-numbers{position:relative;z-index:2;margin-top:-56px}
/* Rhythia's numbers in one strip, as on a profile. */
.h-numbers .strip{grid-template-columns:repeat(4,minmax(0,1fr));margin-top:0}
.h-numbers .strip small{display:flex;align-items:center}
.h-peak{margin-left:8px;font-size:12.5px;font-weight:500;letter-spacing:0;color:var(--muted)}
.h-sec{margin-top:80px}
.h-numbers + .h-event,.h-numbers-gap + .h-event{margin-top:48px}
.h-ev{position:relative;display:flex;align-items:center;min-height:176px;border-radius:6px;overflow:hidden;isolation:isolate;background:#0b0d12;box-shadow:inset 0 0 0 1px var(--line);color:#f4f5f7}
.h-ev-art{position:absolute;inset:0;z-index:-2;width:100%;height:100%;object-fit:cover;object-position:right center}
.h-ev::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(7,8,11,.9) 0%,rgba(7,8,11,.62) 42%,rgba(7,8,11,0) 82%)}
.h-ev-in{display:flex;flex-direction:column;align-items:flex-start;gap:6px;max-width:min(560px,72%);padding:26px 32px}
.h-ev-in small{font-size:12.5px;font-weight:650;color:#c9cfd8}
.h-ev-in h2{margin:0;font-size:clamp(24px,3vw,34px);line-height:1.1;font-weight:800;letter-spacing:-.025em}
.h-ev-in p{margin:0;font-size:15px;color:#c9cfd8}
.h-ev-in .btn{margin-top:10px;height:42px;padding:0 22px}
.h-ev-x{position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:4px;color:#e4e8ee;background:rgba(7,8,11,.55);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16)}
.h-ev-x:hover{background:rgba(7,8,11,.8);color:#fff}
.h-ev + .h-ev{margin-top:12px}
.h-ev.slim{min-height:0;gap:20px;padding-right:60px;background:var(--panel);color:var(--text)}
.h-ev.slim::before{content:none}
.h-ev.slim .h-ev-in{flex:1;max-width:none;padding:18px 24px;gap:3px}
.h-ev.slim small,.h-ev.slim p{color:var(--text-2)}
.h-ev.slim h2{font-size:19px;letter-spacing:-.01em}
.h-ev.slim p{font-size:14px}
.h-ev.slim .btn{flex:none}
.h-ev.slim .h-ev-x{top:50%;transform:translateY(-50%);color:var(--text-2);background:none;box-shadow:inset 0 0 0 1px var(--line-2)}
.h-ev.slim .h-ev-x:hover{color:var(--text);background:rgba(var(--ink),.06)}
@media (max-width:700px){.h-ev.slim{flex-wrap:wrap;gap:0;padding:0 16px 16px 0}.h-ev.slim .btn{margin-left:24px}.h-ev.slim .h-ev-x{top:12px;transform:none}}
@media (max-width:560px){.h-ev-in{max-width:100%;padding:22px 20px}.h-ev::before{background:rgba(7,8,11,.7)}}
.h-numbers-gap{height:8px}
dialog.cmp.hv{width:min(560px,calc(100vw - 32px))}
.hv-body{display:grid;gap:20px}
.hv-lead{margin:0}
.hv-part h3{margin:0 0 10px;font-size:13px;font-weight:650;color:var(--text-2)}
.hv-pick,.hv-row{display:flex;align-items:center;gap:12px;min-width:0}
.hv-pick{padding:10px 12px;border-radius:5px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line)}
.hv-art{flex:none;width:44px;height:44px;border-radius:4px;background:var(--panel-3) center/cover}
.hv-art.round{border-radius:50%}
.hv-who{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}
.hv-who a,.hv-who b{font-weight:650;overflow-wrap:anywhere}
.hv-who a:hover{text-decoration:underline;text-underline-offset:3px}
.hv-who small{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hv-pick .btn{flex:none;height:34px;padding:0 14px}
.hv-res{display:flex;flex-direction:column;gap:2px;max-height:236px;margin-top:8px;overflow:auto}
.hv-row{width:100%;padding:8px;border:0;border-radius:4px;background:none;text-align:left;transition:background-color .12s}
.hv-row:hover,.hv-row.on{background:var(--panel-2)}
.hv-row b{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hv-row .hv-art{width:38px;height:38px}
.hv-msg{margin:6px 2px}
.hv-keep{margin-top:8px;font-size:13px}
.hv-empty{display:flex;align-items:center;gap:8px;width:100%;height:64px;padding:0 14px;border:0;border-radius:5px;background:none;color:var(--text-2);font-weight:600;box-shadow:inset 0 0 0 1px var(--line-2)}
.hv-empty:hover{color:var(--text);box-shadow:inset 0 0 0 1px var(--accent)}
.hv-foot{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-top:18px;border-top:1px solid var(--line)}
.hv-note{margin:0;font-size:13.5px;color:var(--text-2)}
.hv-note.bad{color:var(--bad)}
.hv-foot .btn{flex:none}
.hv-foot .btn:disabled{opacity:.45;cursor:default;background:var(--accent)}
.hv-state{padding:28px 0;text-align:center;color:var(--text-2)}
.hv-state p{margin:0}
.hv-acts{display:flex;justify-content:center;gap:10px;margin-top:16px}
.hv-load{padding:4px 0}
@media (max-width:560px){.hv-foot{flex-direction:column;align-items:stretch}}
.h-more{color:var(--accent-2);font-weight:600;white-space:nowrap;font-size:14px}
.h-more:hover{text-decoration:underline;text-underline-offset:3px}
.reveal .h-map,.reveal .h-lb-row,.reveal .h-who,.reveal .h-com{opacity:0}
.reveal.in .h-map{animation:hRise .65s var(--ease) both;animation-delay:calc(var(--i) * 60ms)}
.reveal.in .h-lb-row{animation:hRise .5s var(--ease) both;animation-delay:calc(var(--i) * 35ms + 120ms)}
.reveal.in .h-who{animation:hPop .4s var(--ease) both;animation-delay:calc(var(--i) * 16ms + 160ms)}
.reveal.in .h-com{animation:hRise .55s var(--ease) both;animation-delay:calc(var(--i) * 70ms + 80ms)}
@keyframes hPop{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}
.h-cols{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:20px;align-items:start}
.h-side-col{display:grid;gap:20px}
.h-board .panel,.h-on-wall{padding:20px 22px}
.h-board .panel-head h3,.h-on .panel-head h3{font-size:16px}
.h-lb-row,.h-clan{display:grid;grid-template-columns:34px 36px minmax(0,1fr) auto auto;align-items:center;gap:12px;padding:9px 10px;margin:0 -10px;border-radius:4px;transition:background-color .15s}
.h-clan{grid-template-columns:24px 42px minmax(0,1fr) auto}
.h-lb-row:hover,.h-clan:hover{background:rgba(var(--ink),.05)}
.h-lb-row.me{background:var(--accent-soft)}
.h-board .pos{font-weight:750;font-size:15px;color:var(--muted);text-align:center}
.h-board .pos.p1{color:#e2b43a}.h-board .pos.p2{color:#b6c0cd}.h-board .pos.p3{color:#d08a5c}
[data-theme="white"] .h-board .pos.p1{color:#b7791f}[data-theme="white"] .h-board .pos.p2{color:#64748b}[data-theme="white"] .h-board .pos.p3{color:#b45309}
.h-page .av{width:36px;height:36px;border-radius:50%;background:var(--panel-3) center/cover;flex:none}
.h-page .av.sq{width:42px;height:42px;border-radius:4px}
.h-board .who{display:flex;align-items:center;gap:7px;min-width:0}
.h-board .who b{font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.h-clan .who{flex-direction:column;align-items:flex-start;gap:1px}
.h-board .who small{font-size:12.5px;color:var(--muted)}
.h-flag{width:18px;border-radius:2px;flex:none}
.h-board .tag{flex:none;padding:1px 6px;border-radius:2px;font-size:11px;font-weight:700;letter-spacing:.02em;color:var(--muted);box-shadow:inset 0 0 0 1px var(--line-2)}
.h-board .ch{min-width:44px;text-align:right;font-size:12.5px;font-weight:650;color:var(--muted)}
.h-board .ch.up{color:var(--good)}.h-board .ch.down{color:var(--bad)}
.h-board .rp{min-width:84px;text-align:right;font-weight:700}
.h-board .rp small{font-size:12px;font-weight:550;color:var(--muted)}
.h-lb-gap{text-align:center;color:var(--muted);letter-spacing:.3em;line-height:1;margin:4px 0}
.h-foot-link{display:inline-block;margin-top:14px}
.h-lb .pills img{height:14px}
.h-rel-t{display:block;margin-bottom:10px;font-size:17px;font-weight:700}
.h-rel ul{display:grid;gap:7px;margin:0;padding-left:18px;color:var(--text-2);line-height:1.5}
.h-rel li::marker{color:var(--muted)}
.h-rel code{padding:1px 5px;border-radius:2px;font:500 .9em ui-monospace,Consolas,monospace;background:var(--panel-3)}
.h-on{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:20px;align-items:start}
.h-on .chart-panel{margin-top:0}
.h-on-kpis{display:flex;flex-wrap:wrap;gap:12px 32px;margin:0 0 16px}
.h-on-kpis small{display:block;font-size:12.5px;color:var(--muted)}
.h-on-kpis b{font-size:22px;font-weight:750;letter-spacing:-.01em}
.h-on-kpis div:first-child b{color:var(--good)}
.h-onc .ln{stroke:var(--good)}
.h-onc .hit{fill:transparent}
.h-onc .hit:hover{fill:color-mix(in srgb,var(--good) 12%,transparent)}
.h-whos{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:6px}
.h-who{display:flex;align-items:center;gap:9px;min-width:0;padding:5px 12px 5px 5px;border-radius:4px;background:rgba(var(--ink),.035);box-shadow:inset 0 0 0 1px var(--line);font-size:13px;font-weight:600;transition:background-color .15s}
.h-who:hover{background:rgba(var(--ink),.08)}
.h-who > span:last-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.h-who .av{width:26px;height:26px}
.h-who.fr{box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--good) 60%,transparent)}
.h-who-more{grid-column:1/-1;display:flex;align-items:center;flex-wrap:wrap;gap:8px 14px;margin-top:10px}
.h-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:48px}
.h-comments{display:grid;gap:10px}
.h-com{border-radius:5px;background:var(--panel);box-shadow:inset 0 0 0 1px var(--line)}
.h-com{padding:14px 16px}
.h-com p{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;margin:0 0 6px;font-size:15px;line-height:1.5;overflow-wrap:anywhere}
.h-com footer{font-size:13px;color:var(--muted)}
.h-com footer a{color:var(--text-2);font-weight:600}
.h-com footer a:hover{color:var(--accent-2)}
.h-page .btn svg{width:16px;height:16px}
[data-variant="lines"] .h-com{border-radius:0;background:none;box-shadow:none;border-top:1px solid var(--rule);padding:16px 2px}
.h-page.quiet .h-map,.h-page.quiet .h-lb-row,.h-page.quiet .h-who,.h-page.quiet .h-com{opacity:1;animation:none!important}
.h-page.quiet .reveal,.h-page.quiet .draw{transition:none!important;animation:none!important}
.h-page.enter .h-copy h1{animation:exoEnter .75s var(--ease) .12s both}
.h-page.enter .h-copy p{animation:exoEnter .75s var(--ease) .22s both}
.h-page.enter .h-cta{animation:exoEnter .75s var(--ease) .3s both}
.h-page.enter .h-side{animation:exoEnter .9s var(--ease) .28s both}
@media (max-width:1000px){.h-cols,.h-on{grid-template-columns:1fr}}
@media (max-width:860px){.h-grid{grid-template-columns:1fr;gap:28px;padding-top:40px}.h-side{justify-content:flex-start}.h-mascot{display:none}.h-two{grid-template-columns:1fr}.h-numbers .strip{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:560px){.h-page{--hh:auto}.h-copy p{font-size:15.5px}.h-cta .btn{flex:1 1 auto}.h-lb-row{grid-template-columns:26px 32px minmax(0,1fr) auto}.h-lb-row .ch,.h-board .tag{display:none}.h-page .h-board .av{width:32px;height:32px}}
@media (prefers-reduced-motion:reduce){.h-page.enter *{animation:none!important}.reveal .h-map,.reveal .h-lb-row,.reveal .h-who,.reveal .h-com{opacity:1}}
`;
