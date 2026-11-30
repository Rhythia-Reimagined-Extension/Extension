// =============================================
// Reimagined for Rhythia — Exodus profile: hero and intro
// =============================================
// The top of the profile (banner, name, badges, ranks and the section tabs) and the intro under it: About
// with the inline editor, the Title panel (made by pages/profile-title.js), the showcase, and the friends and
// showcase-picker windows.
// pages/profile.js makes this part at mount with its context c and draws what it returns.

var RhythiaX = RhythiaX || {};
RhythiaX.ExodusProfileParts = RhythiaX.ExodusProfileParts || {};

RhythiaX.ExodusProfileParts.hero = function mountProfileHero(c) {
'use strict';
// What this part takes from pages/profile.js. The daily history can be replaced after mount (fresh data),
// so it is read from c each time: c.H and c.last7.
const {D, ctx, ac, U, SITE, esc, fmt, REDUCED, COUNTRY, $, cssUrl, tone, ico, ago, MODES, MPW, ACCOUNT, OWN, ON, S,
  counter, toast, pinnedScores, SCORES_ALL, md, bioText, socialLinks, refreshIntro} = c;

// Rhythia's badges: roles are tags under the name, event badges small icons. Badges without art are not shown, as on rhythia.com.
const SVG = (d, fill = true) => `<svg viewBox="0 0 24 24" aria-hidden="true" style="${fill ? 'fill:currentColor' : 'fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round'}">${d}</svg>`;
const MASK = src => `<i class="mask" style="--m:url('${SITE}${src}')"></i>`;
const ROLE = {
  'Developer': {c: '#3887F5', icon: SVG('<path d="m16 18 6-6-6-6M8 6l-6 6 6 6M14 4l-4 16"/>', false)},
  'Lead Developer': {c: '#3887F5', icon: MASK('/dev.png')},
  'Game Developer': {c: '#3887F5', icon: MASK('/dev.png')},
  'Web Developer': {c: '#3887F5', icon: MASK('/dev.png')},
  'Global Moderator': {c: '#D24242', label: 'Moderator', icon: SVG('<path d="M12 2 4 5v6c0 5.6 3.4 9.5 8 11 4.6-1.5 8-5.4 8-11V5z"/>')},
  'RCT': {c: '#D8970A', label: 'Ranked Curation', tip: 'Ranked Curation Team', icon: SVG('<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>')},
  'MMT': {c: '#8B5CF6', label: 'Map Management', tip: 'Map Management Team', icon: SVG('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>', false)},
  'Team Ranked': {c: '#D56A3B', icon: SVG('<path d="M7 3h10v5a5 5 0 0 1-10 0zM5 5H2v2a4 4 0 0 0 4 4M19 5h3v2a4 4 0 0 1-4 4M12 13v4M7 21h10M9 17h6"/>', false)},
  'Tester': {c: '#3BBF7D', icon: MASK('/tester.png')},
  'Bug Hunter': {c: '#CFA635', icon: MASK('/bughunter.png')},
  'Content Creator': {c: '#9557CC', icon: SVG('<path d="M3 6h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zm14 4 6-3v10l-6-3z"/>')},
  'Bot': {c: '#E6CF00', tip: 'Bot account managed by Rhythia staff', icon: SVG('<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M12 8V4M9 13v2M15 13v2"/>', false)},
  'Early Bird': {c: '#438BCF', label: 'Early Access', icon: SVG('<path d="M17.5 19H7a5 5 0 1 1 1.2-9.86A6 6 0 0 1 19.5 11a4 4 0 0 1-2 8z"/>')},
  'uwu': {c: '#F472B6', icon: SVG('<path d="M12 5c1.7 0 3.3.4 4.6 1.1L20 3v8c0 5-3.6 9-8 9s-8-4-8-9V3l3.4 3.1C8.7 5.4 10.3 5 12 5z"/>', false)},
};
const EVENT = {
  'The Start of an Era': ['/q.png', 'Badge Hunt 2025: The Start of an Era'], 'New Farm': ['/mario.png', 'Badge Hunt 2025: New Farm'],
  'Spinnin': ['/bug.png', 'Badge Hunt 2025: Spinnin'], 'Old Farm': ['/mario2.png', 'Badge Hunt 2025: Old Farm'],
  'Birb': ['/bird.png', 'Badge Hunt 2025: Bird'], 'Cats!': ['/cat.png', 'Badge Hunt 2025: Cats!'],
  'Badge Hunt 2026: Bronze': ['/hunt-badges/1.%20bronze.png'], 'Badge Hunt 2026: Silver': ['/hunt-badges/2.%20silver.png'],
  'Badge Hunt 2026: Gold': ['/hunt-badges/3.%20gold.png'], 'Badge Hunt 2026: Diamond': ['/hunt-badges/4.%20diamond.png'],
  'Badge Hunt 2026: Platinum': ['/hunt-badges/5.%20platinum.png'], 'Badge Hunt 2026: Difficulty': ['/badge-difficulty.webp'],
  'Badge Hunt 2026: Accuracy': ['/badge-accuracy.webp'], 'Badge Hunt 2026: Time': ['/badge-speed.webp'],
};
// Supporter is Rhythia's "verified" flag; the owner also sees how long it lasts.
function supporterLeft() {
  if (!ctx.owner || !U.verificationDeadline) return '';
  const left = RhythiaX.ExodusKit.timeLeft(U.verificationDeadline);
  return left === 'expired' ? 'Expired' : left;
}

/* ── Hero ── */
// Rhythia reports friend_state per viewer: "none" until added, then "added". Saved copies do not keep it, so
// a page drawn from one shows no button until the fresh data is in (signed out, Add friend asks to sign in).
function friendButton() {
  if (!S.friend) return '';
  if (S.friend === 'none') return `<button class="btn primary mini" type="button" data-friend ${S.busy ? 'disabled' : ''}>${ico('user')}Add friend</button>`;
  // A friend can be removed, as on Rhythia (any state but "none"): the first click asks, the second removes.
  const label = S.friend === 'added' ? 'Friends' : S.friend[0].toUpperCase() + S.friend.slice(1);
  return S.unfriend
    ? `<button class="btn mini danger" type="button" data-unfriend ${S.busy ? 'disabled' : ''}>${ico('user')}Remove friend?</button>`
    : `<button class="btn mini" type="button" data-unfriend ${S.busy ? 'disabled' : ''} data-tip="<b>On your friends list</b><small>Click to remove</small>">${ico('user')}${esc(label)}</button>`;
}
// Every badge in one row, all the same height: Supporter, Rhythia's roles (icon and name)
// and event badges (their art only, named in the tooltip).
function badgeRow() {
  const out = [];
  if (U.verified) {
    const left = supporterLeft();
    out.push(`<a class="rtag sup" href="/support" style="--c:#f472b6" data-tip="<b>Rhythia Supporter</b><small>${left ? esc(left) + ' · ' : ''}Supports Rhythia’s development</small>"><img src="${SITE}/supporterheart.png" alt="">Supporter</a>`);
  }
  for (const b of U.badges || []) {
    const r = ROLE[b]; if (!r) continue;
    out.push(`<span class="rtag" tabindex="0" style="--c:${r.c}" data-tip="<b>${esc(r.tip || r.label || b)}</b><small>Rhythia role</small>">${r.icon}${esc(r.label || b)}</span>`);
  }
  if (U.id === 255585) out.push(`<span class="rtag ev" tabindex="0" data-tip="<b>Creator of Reimagined</b><small>Made the Reimagined for Rhythia extension</small>"><img src="${RhythiaX.APP_ICON || ''}" alt="Creator of Reimagined"></span>`);
  // Badge Hunt's badges lead to its page, as on Rhythia.
  for (const b of (U.badges || []).filter(b => EVENT[b])) {
    const hunt = b.startsWith('Badge Hunt 2026'), tag = hunt ? 'a' : 'span';
    out.push(`<${tag} class="rtag ev" ${hunt ? 'href="/hunt/2026"' : 'tabindex="0"'} data-tip="<b>${esc(EVENT[b][1] || b)}</b><small>${hunt ? 'Badge Hunt 2026 · open its page' : 'Event badge'}</small>"><img src="${SITE}${EVENT[b][0]}" alt="${esc(b)}"></${tag}>`);
  }
  return out.length ? `<div class="rtags">${out.join('')}</div>` : '';
}
// Hearts and squares from Rhythia's supporter card, drifting up a supporter's banner.
// "New" beside a section tab after an update that added to it, until the section is first opened or for 7 days
// after this browser got the update (the stores publish a version days apart, so the days count from here).
const NEW_IN = {scores: {version: '1.4', tip: 'Near your rank, a new order and map types'}};
const NEW_KEY = 'rhythiax_exodus_new', NEW_DAYS = 7;
const RUNNING = (() => { try { return chrome.runtime.getManifest().version.split('.').slice(0, 2).join('.'); } catch (_) { return ''; } })();
function newTag(sec) {
  const n = NEW_IN[sec]; if (!n || n.version !== RUNNING) return '';
  let seen = {}; try { seen = JSON.parse(localStorage.getItem(NEW_KEY) || '{}') || {}; } catch (_) {}
  const k = `${sec}@${n.version}`, now = Date.now(), was = seen[k];
  seen[k] = S.section === sec ? -1 : was || now;
  if (seen[k] !== was) try { localStorage.setItem(NEW_KEY, JSON.stringify(seen)); } catch (_) {}
  return seen[k] > 0 && now - seen[k] < NEW_DAYS * 864e5 ? `<span class="tab-new" data-tip="<b>New in ${n.version}</b><small>${n.tip}</small>">New</span>` : '';
}
const SUP_FLOAT = Array.from({length: 10}, (_, i) => `<i class="pf ${i % 3 ? 'h' : 'q'}" style="--x:${(i * 41 + 7) % 100}%;--d:${11 + (i * 7) % 8}s;--w:${-((i * 13) % 17)}s;--s:${.55 + ((i * 5) % 6) / 10}"></i>`).join('');
// Rhythia's own notices about the account, in its words: a ban kind, then inactive with the last score.
const BAN_TEXT = {
  excluded: 'which means the profile has been blocked due to highest level of Rhythia rules infringement. Please refer to support@rhythia.com for an appeal. You must read the <a href="/rules">rules</a> before appealing.',
  restricted: 'which means the user cannot submit scores due to rule infringements. Please refer to support@rhythia.com for an appeal.',
  silenced: 'which means the user has blocked access to communication using the website.',
};
function accountNote() {
  const A = ACCOUNT, name = A.ban && A.ban[0].toUpperCase() + A.ban.slice(1);
  const ban = A.ban ? `<div class="acct-note bad" role="note"><b>${name}</b><span>This user has been marked as <b>${name}</b>, ${BAN_TEXT[A.ban]}</span></div>` : '';
  const idle = A.inactive ? `<div class="acct-note" role="note"><b>Inactive profile</b><span>${OWN ? 'Your profile is inactive and won’t appear in leaderboards because you haven’t' : 'This profile is inactive and won’t appear in leaderboards because the user hasn’t'} submitted a score in 30 days.</span>${A.last ? `<small>Last score: ${ago(new Date(A.last).toISOString())}</small>` : ''}</div>` : '';
  return ban + idle;
}
// In place of a rank the account does not have: why, when it is inactive or excluded; otherwise a dash.
const OUT = ACCOUNT.ban === 'excluded' ? ['Excluded', 'Rhythia keeps excluded accounts out of its rankings.']
  : ACCOUNT.inactive ? ['Inactive', 'No score in the last 30 days, so no rank. The next score brings it back.'] : null;
const noRank = (big = true) => (OUT && big ? `<span class="rk-out" tabindex="0" data-tip="<b>${OUT[0]}</b><small>${OUT[1]}</small>">${OUT[0]}</span>` : OUT ? OUT[0] : '—');

function hero() {
  const m = MODES[S.mode], lock = S.mode === 'normal';
  // Change since yesterday, as Classic shows by default: today's live numbers (the last point, core/data.js
  // withToday) against the day before. Without a point for that day no change is shown.
  const dayBefore = date => new Date(Date.parse(date + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
  const last = c.H.at(-1), yday = c.H.length > 1 && c.H.at(-2).date === dayBefore(last.date) ? c.H.at(-2) : null;
  const ch = k => (yday ? yday[k] - last[k] : 0);
  // Without a community day for yesterday, the global rank's change is Rhythia's own (rank_change, as its profile
  // shows). Rhythia does not say since when it counts it (not since yesterday), so its tip is Rhythia's own words.
  const r1 = yday ? ch('globalRank') : Number(U.rank_change) || 0, c1 = ch('countryRank'), rp1 = -ch('skillPoints');
  const rhythiaTip = n => `${n > 0 ? 'Climbed' : 'Dropped'} ${fmt(Math.abs(n))} ${Math.abs(n) === 1 ? 'rank' : 'ranks'}`;
  const d = (n, f = 0, tip = 'Change since yesterday') => lock && n && ON('statHistory') ? `<span class="d ${tone(n)}" data-tip="${tip}">${n > 0 ? '▲' : '▼'} ${fmt(Math.abs(n), f)}</span>` : '';
  // Under each number, hidden, the same number in every mode: the box keeps the widest one's size, so switching
  // the mode does not move what was just clicked.
  const dd = (n, f = 0) => n && ON('statHistory') ? `<span class="d">${n > 0 ? '▲' : '▼'} ${fmt(Math.abs(n), f)}</span>` : '';
  const size = f => `<span class="rk-sz" aria-hidden="true">${Object.keys(MODES).map(k => `<strong class="num">${f(MODES[k], k === 'normal')}</strong>`).join('')}</span>`;
  // A leaderboard (the world's, or a country's) in this mode, on the page with the player's place.
  const boardAt = (flag, place) => {
    const p = new URLSearchParams();
    if (S.mode !== 'normal') p.set('mode', S.mode);
    if (place > 50) p.set('page', String(Math.ceil(place / 50)));
    return `/leaderboards${flag ? '/' + esc(flag) : ''}${p.size ? '?' + p : ''}`;
  };
  const board = U.flag ? boardAt(U.flag, m.country) : '', world = boardAt('', m.rank);
  const onPage = `Opens on the page with ${S.viewer === 'owner' ? 'you' : 'this player'}`;
  const prev = (U.previous_usernames || []).map(p => `${esc(p.username)} <small>until ${new Date(p.changed_at).toLocaleDateString('en-GB', {month:'short', year:'numeric'})}</small>`).join('');
  const pt = U.playTime || 0, h = Math.floor(pt / 3600), mi = Math.floor(pt % 3600 / 60);
  const clanId = U.clans?.id ?? U.clan;
  const joined = new Date(U.created_at);
  return `<section class="hero ${U.verified ? 'is-sup' : ''}" aria-label="Player">
    ${U.profile_image ? `<div class="banner" style="background-image:linear-gradient(180deg,rgba(var(--page-rgb),0) 30%,rgba(var(--page-rgb),.78)),${cssUrl(U.profile_image)}"></div>`
      : `<div class="banner wash"><i style="background-image:${cssUrl(U.avatar_url)}"></i></div>`}
    ${U.verified && !REDUCED ? `<div class="pfs" aria-hidden="true">${SUP_FLOAT}</div>` : ''}
    <div class="container">
      <div class="hero-main">
        <div class="id-card"><div class="avatar ${U.verified ? 'sup' : ''}" style="background-image:${cssUrl(U.avatar_url)}${U.verified ? ',linear-gradient(135deg,#fbcfe8,#e879f9 30%,#f472b6 55%,#c084fc 80%,#fbcfe8)' : ''}" role="img" aria-label="${esc(U.username)}">${U.is_online ? '<span class="dot" data-tip="Online now"></span>' : ''}${U.verified ? `<a class="sup-heart" href="/support" data-tip="<b>Rhythia Supporter</b><small>Supports Rhythia’s development</small>"><img src="${SITE}/supporterheart.png" alt="Rhythia Supporter"></a>` : ''}</div>
        <div class="who" style="min-width:0">
          <div class="name-row"><h1 class="name">${esc(U.username)}${prev ? `<button class="prev-btn" type="button" aria-label="Previous usernames" data-tip="<b>Previous names</b><small>${esc(prev).replace(/&lt;(\/?)small&gt;/g, '<$1small>')}</small>">${ico('hist')}</button>` : ''}</h1>${S.viewer === 'owner' ? '' : friendButton()}${S.viewer === 'owner' ? '' : `<button class="btn mini sq" type="button" data-menu="profile" aria-haspopup="menu" aria-expanded="false" aria-label="More" data-tip="More">${ico('more')}</button>`}</div>
          ${badgeRow()}
          <div class="meta">
            ${U.flag ? `<a href="/leaderboards/${esc(U.flag)}" data-tip="<b>${esc(COUNTRY)} leaderboard</b>"><img class="flag" src="${SITE}/flags/${esc(U.flag)}.svg" alt="">${esc(COUNTRY)}</a>` : ''}
            ${U.clans?.name ? `<a class="clan" href="/clans/${esc(clanId)}">${U.clans.avatar_url ? `<img src="${esc(U.clans.avatar_url)}" alt="">` : ''}${esc(U.clans.name)}</a>` : ''}
            ${S.viewer === 'owner' && ON('friendsList') ? `<button class="friends-btn" type="button" data-friends data-tip="<b>Your friends</b><small>See who is online</small>">${ico('user')}${fmt(U.friend_count)} friends</button>` : `<span tabindex="0" data-tip="<b>${fmt(U.friend_count)} friends</b><small>Only the owner can see the list</small>">${ico('user')}${fmt(U.friend_count)} friends</span>`}
            ${U.is_online ? '<span class="on">Online</span>' : U.last_active_timestamp ? `<span>Last seen ${ago(new Date(U.last_active_timestamp).toISOString())}</span>` : ''}
          </div>
        </div></div>
        <div class="ranks-wrap">
          <div class="ranks">
            <div class="ranks-modes" role="group" aria-label="Game mode">${Object.entries(MODES).map(([k, v]) => `<button type="button" aria-pressed="${S.mode === k}" data-mode="${k}">${v.label}</button>`).join('')}</div>
            ${ON('playerCompare') ? `<button class="rk-cmp" type="button" data-compare data-tip="<b>Compare</b><small>${esc(U.username)} against another player</small>">${ico('cmp')}Compare</button>` : ''}
            <div class="rk-ct"><a class="rk-go" href="${world}" aria-label="Global leaderboard" data-tip="<b>Global leaderboard</b><small>${m.rank ? onPage : 'Not ranked in this mode'}</small>"></a><span class="cap">Global</span><strong class="num">${m.rank ? counter(m.rank, 0, '#') : noRank()}${d(r1, 0, yday ? undefined : rhythiaTip(r1))}</strong>${size((x, l) => (x.rank ? '#' + fmt(x.rank) : noRank(false)) + (l ? dd(r1) : ''))}</div>
            <div class="${board ? 'rk-ct' : ''}">${board ? `<a class="rk-go" href="${board}" aria-label="${esc(COUNTRY)} leaderboard" data-tip="<b>${esc(COUNTRY)} leaderboard</b><small>${onPage}</small>"></a>` : ''}<span class="cap">${esc(COUNTRY)}</span><strong class="num">${m.country ? counter(m.country, 0, '#') : noRank()}${d(c1)}</strong>${size((x, l) => (x.country ? '#' + fmt(x.country) : noRank(false)) + (l ? dd(c1) : ''))}</div>
            <div class="rp"><span class="cap">Rhythm points</span><strong class="num">${counter(m.rp, 2)}${d(rp1, 1)}</strong>${size((x, l) => fmt(x.rp || 0, 2) + (l ? dd(rp1, 1) : ''))}</div>
          </div>
        </div>
      </div>
      ${accountNote()}<div class="strip panel">
        <div><small>Playtime</small><b class="num">${h}h ${mi}m</b></div>
        <div><small>Play count</small><b class="num">${counter(U.play_count)}</b></div>
        <div><small>Squares hit</small><b class="num">${counter(U.squares_hit)}</b></div>
        <div data-tip="Lifetime plays divided by weeks since joining<small>${fmt(c.last7)} plays in the last 7 days</small>"><small>Maps / week</small><b class="num">${fmt(MPW, 1)}</b></div>
        <div><small>Achievements</small><b class="num">${(U.achievements || []).length}<span class="cap"> / ${D.achievements.length}</span></b></div>
        <div data-tip="<b>${esc(joined.toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'}))}</b><small>${esc(ago(joined.toISOString()))}</small>"><small>Member since</small><b>${esc(joined.toLocaleDateString('en-GB', {month: 'short', year: 'numeric'}))}</b></div>
      </div>
      <div class="hero-bar">
        <div class="tabs" role="tablist" aria-label="Profile sections" data-ink="sections">${[['profile','Profile'],['scores','Scores'],['maps','Maps'],['skins','Skins'],['inventory','Inventory'],['achievements','Achievements']].map(([k, l]) =>
          `<button role="tab" type="button" aria-selected="${S.section === k}" data-section="${k}">${l}${newTag(k)}</button>`).join('')}</div>
      </div>
    </div>
  </section>`;
}

/* ── Intro ── */
// A social link's name and icon, as Rhythia shows them (its getSocialLabel and SocialIcon): Font Awesome Free brand
// icons (CC BY 4.0, fontawesome.com) and Simple Icons' TikTok (CC0, simpleicons.org). Any other site keeps the link icon.
const SOCIAL = {
  Discord: ['0 0 640 512', 'M524.531,69.836a1.5,1.5,0,0,0-.764-.7A485.065,485.065,0,0,0,404.081,32.03a1.816,1.816,0,0,0-1.923.91,337.461,337.461,0,0,0-14.9,30.6,447.848,447.848,0,0,0-134.426,0,309.541,309.541,0,0,0-15.135-30.6,1.89,1.89,0,0,0-1.924-.91A483.689,483.689,0,0,0,116.085,69.137a1.712,1.712,0,0,0-.788.676C39.068,183.651,18.186,294.69,28.43,404.354a2.016,2.016,0,0,0,.765,1.375A487.666,487.666,0,0,0,176.02,479.918a1.9,1.9,0,0,0,2.063-.676A348.2,348.2,0,0,0,208.12,430.4a1.86,1.86,0,0,0-1.019-2.588,321.173,321.173,0,0,1-45.868-21.853,1.885,1.885,0,0,1-.185-3.126c3.082-2.309,6.166-4.711,9.109-7.137a1.819,1.819,0,0,1,1.9-.256c96.229,43.917,200.41,43.917,295.5,0a1.812,1.812,0,0,1,1.924.233c2.944,2.426,6.027,4.851,9.132,7.16a1.884,1.884,0,0,1-.162,3.126,301.407,301.407,0,0,1-45.89,21.83,1.875,1.875,0,0,0-1,2.611,391.055,391.055,0,0,0,30.014,48.815,1.864,1.864,0,0,0,2.063.7A486.048,486.048,0,0,0,610.7,405.729a1.882,1.882,0,0,0,.765-1.352C623.729,277.594,590.933,167.465,524.531,69.836ZM222.491,337.58c-28.972,0-52.844-26.587-52.844-59.239S193.056,219.1,222.491,219.1c29.665,0,53.306,26.82,52.843,59.239C275.334,310.993,251.924,337.58,222.491,337.58Zm195.38,0c-28.971,0-52.843-26.587-52.843-59.239S388.437,219.1,417.871,219.1c29.667,0,53.307,26.82,52.844,59.239C470.715,310.993,447.538,337.58,417.871,337.58Z'],
  Telegram: ['0 0 448 512', 'M446.7 98.6l-67.6 318.8c-5.1 22.5-18.4 28.1-37.3 17.5l-103-75.9-49.7 47.8c-5.5 5.5-10.1 10.1-20.7 10.1l7.4-104.9 190.9-172.5c8.3-7.4-1.8-11.5-12.9-4.1L117.8 284 16.2 252.2c-22.1-6.9-22.5-22.1 4.6-32.7L418.2 66.4c18.4-6.9 34.5 4.1 28.5 32.2z'],
  YouTube: ['0 0 576 512', 'M549.655 124.083c-6.281-23.65-24.787-42.276-48.284-48.597C458.781 64 288 64 288 64S117.22 64 74.629 75.486c-23.497 6.322-42.003 24.947-48.284 48.597-11.412 42.867-11.412 132.305-11.412 132.305s0 89.438 11.412 132.305c6.281 23.65 24.787 41.5 48.284 47.821C117.22 448 288 448 288 448s170.78 0 213.371-11.486c23.497-6.321 42.003-24.171 48.284-47.821 11.412-42.867 11.412-132.305 11.412-132.305s0-89.438-11.412-132.305zm-317.51 213.508V175.185l142.739 81.205-142.739 81.201z'],
  Twitch: ['0 0 512 512', 'M391.17,103.47H352.54v109.7h38.63ZM285,103H246.37V212.75H285ZM120.83,0,24.31,91.42V420.58H140.14V512l96.53-91.42h77.25L487.69,256V0ZM449.07,237.75l-77.22,73.12H294.61l-67.6,64v-64H140.14V36.58H449.07Z'],
  X: ['0 0 512 512', 'M389.2 48h70.6L305.6 224.2 487 464H345L233.7 318.6 106.5 464H35.8L200.7 275.5 26.8 48H172.4L272.9 180.9 389.2 48zM364.4 421.8h39.1L151.1 88h-42L364.4 421.8z'],
  Twitter: ['0 0 512 512', 'M459.37 151.716c.325 4.548.325 9.097.325 13.645 0 138.72-105.583 298.558-298.558 298.558-59.452 0-114.68-17.219-161.137-47.106 8.447.974 16.568 1.299 25.34 1.299 49.055 0 94.213-16.568 130.274-44.832-46.132-.975-84.792-31.188-98.112-72.772 6.498.974 12.995 1.624 19.818 1.624 9.421 0 18.843-1.3 27.614-3.573-48.081-9.747-84.143-51.98-84.143-102.985v-1.299c13.969 7.797 30.214 12.67 47.431 13.319-28.264-18.843-46.781-51.005-46.781-87.391 0-19.492 5.197-37.36 14.294-52.954 51.655 63.675 129.3 105.258 216.365 109.807-1.624-7.797-2.599-15.918-2.599-24.04 0-57.828 46.782-104.934 104.934-104.934 30.213 0 57.502 12.67 76.67 33.137 23.715-4.548 46.456-13.32 66.599-25.34-7.798 24.366-24.366 44.833-46.132 57.827 21.117-2.273 41.584-8.122 60.426-16.243-14.292 20.791-32.161 39.308-52.628 54.253z'],
  GitHub: ['0 0 496 512', 'M165.9 397.4c0 2-2.3 3.6-5.2 3.6-3.3.3-5.6-1.3-5.6-3.6 0-2 2.3-3.6 5.2-3.6 3-.3 5.6 1.3 5.6 3.6zm-31.1-4.5c-.7 2 1.3 4.3 4.3 4.9 2.6 1 5.6 0 6.2-2s-1.3-4.3-4.3-5.2c-2.6-.7-5.5.3-6.2 2.3zm44.2-1.7c-2.9.7-4.9 2.6-4.6 4.9.3 2 2.9 3.3 5.9 2.6 2.9-.7 4.9-2.6 4.6-4.6-.3-1.9-3-3.2-5.9-2.9zM244.8 8C106.1 8 0 113.3 0 252c0 110.9 69.8 205.8 169.5 239.2 12.8 2.3 17.3-5.6 17.3-12.1 0-6.2-.3-40.4-.3-61.4 0 0-70 15-84.7-29.8 0 0-11.4-29.1-27.8-36.6 0 0-22.9-15.7 1.6-15.4 0 0 24.9 2 38.6 25.8 21.9 38.6 58.6 27.5 72.9 20.9 2.3-16 8.8-27.1 16-33.7-55.9-6.2-112.3-14.3-112.3-110.5 0-27.5 7.6-41.3 23.6-58.9-2.6-6.5-11.1-33.3 2.6-67.9 20.9-6.5 69 27 69 27 20-5.6 41.5-8.5 62.8-8.5s42.8 2.9 62.8 8.5c0 0 48.1-33.6 69-27 13.7 34.7 5.2 61.4 2.6 67.9 16 17.7 25.8 31.5 25.8 58.9 0 96.5-58.9 104.2-114.8 110.5 9.2 7.9 17 22.9 17 46.4 0 33.7-.3 75.4-.3 83.6 0 6.5 4.6 14.4 17.3 12.1C428.2 457.8 496 362.9 496 252 496 113.3 383.5 8 244.8 8zM97.2 352.9c-1.3 1-1 3.3.7 5.2 1.6 1.6 3.9 2.3 5.2 1 1.3-1 1-3.3-.7-5.2-1.6-1.6-3.9-2.3-5.2-1zm-10.8-8.1c-.7 1.3.3 2.9 2.3 3.9 1.6 1 3.6.7 4.3-.7.7-1.3-.3-2.9-2.3-3.9-2-.6-3.6-.3-4.3.7zm32.4 35.6c-1.6 1.3-1 4.3 1.3 6.2 2.3 2.3 5.2 2.6 6.5 1 1.3-1.3.7-4.3-1.3-6.2-2.2-2.3-5.2-2.6-6.5-1zm-11.4-14.7c-1.6 1-1.6 3.6 0 5.9 1.6 2.3 4.3 3.3 5.6 2.3 1.6-1.3 1.6-3.9 0-6.2-1.4-2.3-4-3.3-5.6-2z'],
  Instagram: ['0 0 448 512', 'M224.1 141c-63.6 0-114.9 51.3-114.9 114.9s51.3 114.9 114.9 114.9S339 319.5 339 255.9 287.7 141 224.1 141zm0 189.6c-41.1 0-74.7-33.5-74.7-74.7s33.5-74.7 74.7-74.7 74.7 33.5 74.7 74.7-33.6 74.7-74.7 74.7zm146.4-194.3c0 14.9-12 26.8-26.8 26.8-14.9 0-26.8-12-26.8-26.8s12-26.8 26.8-26.8 26.8 12 26.8 26.8zm76.1 27.2c-1.7-35.9-9.9-67.7-36.2-93.9-26.2-26.2-58-34.4-93.9-36.2-37-2.1-147.9-2.1-184.9 0-35.8 1.7-67.6 9.9-93.9 36.1s-34.4 58-36.2 93.9c-2.1 37-2.1 147.9 0 184.9 1.7 35.9 9.9 67.7 36.2 93.9s58 34.4 93.9 36.2c37 2.1 147.9 2.1 184.9 0 35.9-1.7 67.7-9.9 93.9-36.2 26.2-26.2 34.4-58 36.2-93.9 2.1-37 2.1-147.8 0-184.8zM398.8 388c-7.8 19.6-22.9 34.7-42.6 42.6-29.5 11.7-99.5 9-132.1 9s-102.7 2.6-132.1-9c-19.6-7.8-34.7-22.9-42.6-42.6-11.7-29.5-9-99.5-9-132.1s-2.6-102.7 9-132.1c7.8-19.6 22.9-34.7 42.6-42.6 29.5-11.7 99.5-9 132.1-9s102.7-2.6 132.1 9c19.6 7.8 34.7 22.9 42.6 42.6 11.7 29.5 9 99.5 9 132.1s2.7 102.7-9 132.1z'],
  TikTok: ['0 0 24 24', 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z'],
  Facebook: ['0 0 320 512', 'M279.14 288l14.22-92.66h-88.91v-60.13c0-25.35 12.42-50.06 52.24-50.06h40.42V6.26S260.43 0 225.36 0c-73.22 0-121.08 44.38-121.08 124.72v70.62H22.89V288h81.39v224h100.17V288z'],
  Steam: ['0 0 496 512', 'M496 256c0 137-111.2 248-248.4 248-113.8 0-209.6-76.3-239-180.4l95.2 39.3c6.4 32.1 34.9 56.4 68.9 56.4 39.2 0 71.9-32.4 70.2-73.5l84.5-60.2c52.1 1.3 95.8-40.9 95.8-93.5 0-51.6-42-93.5-93.7-93.5s-93.7 42-93.7 93.5v1.2L176.6 279c-15.5-.9-30.7 3.4-43.5 12.1L0 236.1C10.2 108.4 117.1 8 247.6 8 384.8 8 496 119 496 256zM155.7 384.3l-30.5-12.6a52.79 52.79 0 0 0 27.2 25.8c26.9 11.2 57.8-1.6 69-28.4 5.4-13 5.5-27.3.1-40.3-5.4-13-15.5-23.2-28.5-28.6-12.9-5.4-26.7-5.2-38.9-.6l31.5 13c19.8 8.2 29.2 30.9 20.9 50.7-8.3 19.9-31 29.2-50.8 21zm173.8-129.9c-34.4 0-62.4-28-62.4-62.3s28-62.3 62.4-62.3 62.4 28 62.4 62.3-27.9 62.3-62.4 62.3zm.1-15.6c25.9 0 46.9-21 46.9-46.8 0-25.9-21-46.8-46.9-46.8s-46.9 21-46.9 46.8c.1 25.8 21.1 46.8 46.9 46.8z'],
};
const socialName = host => host === 'x.com' || host.endsWith('.x.com') ? 'X' : host === 't.me' || host === 'telegram.me' ? 'Telegram'
  : [['discord', 'Discord'], ['youtu', 'YouTube'], ['twitch', 'Twitch'], ['twitter', 'Twitter'], ['github', 'GitHub'], ['instagram', 'Instagram'],
    ['tiktok', 'TikTok'], ['facebook', 'Facebook'], ['steamcommunity', 'Steam']].find(([k]) => host.includes(k))?.[1];
function socialIcon(u) {
  const bare = u.replace(/^https?:\/\/(www\.)?/, ''), host = bare.split('/')[0].toLowerCase();
  const name = socialName(host), art = SOCIAL[name];
  const svg = art ? `<svg class="ico brand" viewBox="${art[0]}" aria-hidden="true"><path d="${art[1]}"/></svg>` : ico('link');
  return `<a class="social" href="${esc(u)}" target="_blank" rel="noopener" aria-label="${esc(name || host)}" data-tip="<b>${esc(name || host)}</b><small>${esc(bare)}</small>">${svg}</a>`;
}
// Inline profile editor. Rhythia keeps the bio (10,000 characters) and two social links;
// pinned scores are managed here too, as a draft until Save. The links help is the sentence Settings shows
// under its link fields (core/account.js).
const SOCIAL_HELP = 'Discord, Telegram, YouTube, Twitch, X, GitHub, Instagram, TikTok, Facebook or Steam, starting with https://';
function edPins() {
  const all = SCORES_ALL(), list = S.draft.pins.map(id => all.find(s => String(s.id) === String(id))).filter(Boolean);
  if (!list.length) return '<li class="ed-none cap">No pinned scores.</li>';
  return list.map((s, i) => `<li><i style="background-image:${cssUrl(s.thumb)}"></i><span title="${esc(s.beatmapTitle)}">${esc(s.beatmapTitle)}<small class="num">${fmt(s.raw)} RP · ${fmt(s.acc, 2)}% · ${s.speedKey}×</small></span>
    <button class="iconbtn" type="button" data-pin-drop="${i}" aria-label="Unpin" data-tip="<b>Unpin</b><small>Applied when you save</small>">${ico('x')}</button></li>`).join('');
}
// Rhythia's formatting buttons for About me: [key, name, what the button shows, before, after, placeholder, whole lines].
const FMT = [['bold', 'Bold', '<b>B</b>', '**', '**', 'text'], ['italic', 'Italic', '<i>I</i>', '*', '*', 'text'], ['strike', 'Strikethrough', '<s>S</s>', '~~', '~~', 'text'],
  ['heading', 'Heading', 'H', '## ', '', 'Heading', true], ['link', 'Link', 'Link', '[', '](Enter link)', 'link text'], ['list', 'List', 'List', '- ', '', 'List item', true],
  ['image', 'Image', 'Image', '![', '](Enter link)', 'image description']];
// Wraps the selection (or a placeholder) in the button's marks, or marks each selected line; the browser's own
// undo takes it back. Past 10,000 characters nothing changes, as on Rhythia.
function formatBio(key) {
  const ta = $('#bio-input'), f = FMT.find(x => x[0] === key);
  if (!ta || !f) return;
  const [, , , before, after, placeholder, lines] = f, v = ta.value;
  let a = ta.selectionStart, b = ta.selectionEnd;
  if (lines) { a = v.lastIndexOf('\n', a - 1) + 1; const e = v.indexOf('\n', b > a && v[b - 1] === '\n' ? b - 1 : b); b = e < 0 ? v.length : e; }
  const sel = v.slice(a, b) || placeholder;
  const text = lines ? sel.split('\n').map(l => before + l).join('\n') : before + sel + after;
  if (v.length - (b - a) + text.length > 10000) return;
  ta.focus(); ta.setSelectionRange(a, b);
  if (!document.execCommand?.('insertText', false, text)) { ta.value = v.slice(0, a) + text + v.slice(b); ta.dispatchEvent(new Event('input', {bubbles: true})); }
  if (!lines) ta.setSelectionRange(a + before.length, a + before.length + sel.length);
}
function editor() {
  const d = S.draft;
  return `<div class="editor">
    <div class="ed-l"><label for="bio-input">About me</label><small class="num" id="bio-count">${fmt(d.bio.length)} / 10,000</small></div>
    <div class="ed-fmt" role="group" aria-label="Formatting">${FMT.map(([k, l, g]) => `<button class="iconbtn" type="button" data-fmt="${k}" aria-label="${l}" data-tip="${l}">${g}</button>`).join('')}</div>
    <textarea id="bio-input" rows="5" maxlength="10000">${esc(d.bio)}</textarea>
    <p class="cap ed-warn">Inappropriate content gets an account banned or restricted for good. That includes links to NSFW content, images and explicit descriptions.</p>
    <div class="ed-l"><span>Social links</span></div>
    <div class="ed-links">${[0, 1].map(i => `<input class="field" id="link-${i}" type="url" inputmode="url" placeholder="https://github.com" aria-label="Social link ${i + 1}" value="${esc(d.links[i] || '')}">`).join('')}</div>
    <p class="cap ed-help">${SOCIAL_HELP}</p>
    <div class="ed-l"><span>Pinned scores</span><small class="num" id="ed-pin-n">${d.pins.length} pinned</small></div>
    <ul class="ed-pins" id="ed-pins">${edPins()}</ul>
    <div class="ed-actions"><button class="btn" type="button" data-bio="cancel">Cancel</button><button class="btn primary" type="button" data-bio="save">Save</button></div></div>`;
}
function refreshEdPins() { $('#ed-pins').innerHTML = edPins(); $('#ed-pin-n').textContent = `${S.draft.pins.length} pinned`; }
// Pinned scores lead the About panel (one at a time, arrows to step); with no pins the top play stands in.
function showcase() {
  const pins = pinnedScores(), top1 = MODES.normal.top[0];
  const s = pins.length ? pins[Math.min(S.pinAt, pins.length - 1)] : top1;
  if (!s) return '';
  const label = pins.length ? `Pinned · ${Math.min(S.pinAt, pins.length - 1) + 1} of ${pins.length}` : 'Top play';
  return `<div class="showcase" style="background-image:${cssUrl(s.img || s.thumb)}"><span class="bg"></span>
      ${pins.length ? `<div class="sc-nav">${pins.length > 1 ? `<button class="iconbtn" type="button" data-pin-step="-1" aria-label="Previous pinned score">‹</button><button class="iconbtn" type="button" data-pin-step="1" aria-label="Next pinned score">›</button>` : ''}${S.viewer === 'owner' ? `<button class="iconbtn" type="button" data-pin="${esc(String(s.id))}" aria-label="Unpin this score" data-tip="Unpin">${ico('unpin')}</button>` : ''}</div>` : ''}
      <a class="plate" href="/score/${encodeURIComponent(s.id)}"><small>${label}</small><strong>${esc(s.beatmapTitle)}</strong><em class="num"><b>${fmt(s.raw)} RP</b> · ${fmt(s.acc, 2)}% · ${s.speedKey}× · <span style="color:var(--g-${s.grade})">${s.grade}</span></em></a></div>`;
}
const SHOWCASE_MAX = 5;
const itemPath = it => `${{beatmap: '/maps/', skin: '/skins/share/', collection: '/collections/'}[it.kind] || '/'}${encodeURIComponent(it.id)}`;
const SKIN_TYPES = {rhs: 'RHS skin', cursor: 'Cursor', note: 'Note', border: 'Border', colorset: 'Colorset'};
// The skin type menu (core/kit.js menuSelect, shared with the rest of the profile); it fires 'change' on its button.
const MN = RhythiaX.ExodusKit.menuSelect(c.R, {signal: ac.signal});
const itemKind = it => it.kind === 'beatmap' ? 'Beatmap' : it.kind === 'collection' ? 'Collection' : SKIN_TYPES[it.skinType || 'rhs'] || 'Skin';
function itemPreview(it) {
  if (it.kind === 'skin' && it.skinType === 'colorset' && it.colors?.length) {
    const n = Math.ceil(Math.sqrt(it.colors.length)), m = Math.ceil(it.colors.length / n);
    return `<span class="pv cs"><span style="grid-template-columns:repeat(${n},1fr);aspect-ratio:${n}/${m}">${it.colors.map(c => `<i style="background:${/^#[0-9a-f]{6}$/i.test(c) ? c : '#000'}"></i>`).join('')}</span></span>`;
  }
  const img = it.previewUrl || it.collectionImages?.find(Boolean);
  return img ? `<span class="pv" style="background-image:${cssUrl(img)}"></span>` : `<span class="pv none">${ico(it.kind === 'collection' ? 'list' : 'grid')}</span>`;
}
function showcaseItems() {
  const items = S.items || [], owner = S.viewer === 'owner';
  if (!items.length && !owner) return '';
  return `<div class="items"><div class="items-head"><span>Showcase</span>${owner ? `<small class="num">${items.length} / ${SHOWCASE_MAX}</small>` : ''}</div>
    <div class="items-row">${items.map((it, i) => `<div class="item"><a href="${itemPath(it)}" data-tip="<b>${esc(it.title)}</b><small>${esc(itemKind(it))}${it.creator ? ' · by ' + esc(it.creator) : ''}</small>">${itemPreview(it)}<span class="it">${esc(it.title)}</span><small>${esc(itemKind(it))}</small></a>
      ${owner ? `<button class="iconbtn item-x" type="button" data-item-drop="${i}" aria-label="Remove from showcase">${ico('x')}</button>` : ''}</div>`).join('')}
    ${owner && items.length < SHOWCASE_MAX ? (U.verified
      ? `<button class="item add" type="button" data-item-add><span class="pv none">+</span><span class="it">Add item</span><small>Map, skin or collection</small></button>`
      : `<a class="item add locked" href="/support" data-tip="<b>Supporter perk</b><small>Supporters can show up to five maps, skins or collections</small>"><span class="pv none"><img src="${SITE}/supporterheart.png" alt=""></span><span class="it">Showcase</span><small>Supporter perk</small></a>`) : ''}</div></div>`;
}
async function saveShowcase(next, done) {
  if (S.busy) return;
  S.busy = true;
  try {
    const res = await ctx.actions.setShowcase(S.itemsRev, next);
    if (res?.status === 'supporter_required') { toast('The showcase is a Rhythia Supporter perk.'); return; }
    if (res?.status && res.status !== 'ok') throw new Error(res.status.replace(/_/g, ' '));
    S.items = Array.isArray(res?.items) ? res.items : next;
    S.itemsRev = res?.revision ?? S.itemsRev + 1;
    if (!ac.signal.aborted) done?.();
  } catch (err) {
    toast(/HTTP 403/.test(err.message) ? 'The showcase is a Rhythia Supporter perk.' : `Could not update the showcase: ${err.message}`);
  } finally {
    S.busy = false;
  }
  // Left while it saved: the next page has its own #intro.
  if (ac.signal.aborted) return;
  if (!S.editing) refreshIntro();
}
/* Friends: the signed-in player's own list, online first, with whether each one added them back and Remove, as on
   Rhythia's Friends page. Rhythia shares it only with its owner. */
let friendsSeq = 0;
async function openFriends() {
  const dlg = $('#pick'), seq = ++friendsSeq;
  dlg.innerHTML = `<div class="cmp-head"><h2>Friends<span class="num">${fmt(U.friend_count)}</span></h2><button class="iconbtn" type="button" data-pick-close aria-label="Close">${ico('x')}</button></div>
    <div class="cmp-body"><div class="fr-list" id="fr-list">${'<div class="fr-row is-load"><i class="av skeleton"></i><span class="skeleton" style="width:40%"></span></div>'.repeat(Math.min(6, U.friend_count || 3))}</div></div>`;
  dlg.classList.add('fr-dlg');
  dlg.addEventListener('close', () => dlg.classList.remove('fr-dlg'), {once: true});
  if (!dlg.open) dlg.showModal();
  const X = RhythiaX.ExodusData, s = X.session();
  try {
    if (!s) throw new Error('Sign in to Rhythia to see your friends.');
    const [fr, on] = await Promise.all([X.post('getFriends', {session: s}), X.post('getOnlinePlayers', {}).catch(() => ({players: []}))]);
    if (seq !== friendsSeq || !dlg.open || ac.signal.aborted) return;
    const online = new Set((on.players || []).map(p => String(p.id)));
    const list = (fr.friends || []).map(f => ({...f, on: online.has(String(f.id))})).sort((a, b) => b.on - a.on || String(a.username).localeCompare(String(b.username)));
    const n = list.filter(f => f.on).length;
    $('#fr-list').innerHTML = list.length
      ? `<p class="fr-sum">${n ? `<span class="fr-dot"></span>${n === 1 ? 'One friend is' : `${n} friends are`} playing now` : 'No friends online'}</p>`
        + list.map((f, i) => `<div class="fr-item fadein" style="animation-delay:${Math.min(i, 20) * 20}ms"><a class="fr-row ${f.on ? 'on' : ''}" href="/player/${esc(f.id)}"><i class="av" style="background-image:${cssUrl(f.avatar_url)}">${f.on ? '<span class="fr-dot"></span>' : ''}</i><span class="fr-name">${esc(f.username)}${f.flag ? `<img class="flg" src="${SITE}/flags/${esc(f.flag)}.svg" alt="${esc(f.flag)}">` : ''}</span><span class="cap">${f.on ? '<b>Playing now</b> · ' : ''}${f.is_mutual ? 'Mutual friend' : 'Not mutual'}</span></a>`
          + `<button class="btn mini fr-rm" type="button" data-fr-remove="${esc(f.id)}" data-fr-name="${esc(f.username)}" aria-label="Remove ${esc(f.username)} from your friends">Remove</button></div>`).join('')
      : '<div class="empty"><b>No friends yet</b>Open a player’s profile and choose Add friend.</div>';
  } catch (e) {
    if (seq === friendsSeq && dlg.open && !ac.signal.aborted) $('#fr-list').innerHTML = `<div class="empty"><b>Could not load your friends</b>${esc(e.message)}</div>`;
  }
}

// Remove in the friends window: the first click asks (for four seconds), the second removes. True once removed.
const frSure = {btn: null, timer: 0};
function frAsk(btn) {
  if (frSure.btn && frSure.btn !== btn) { frSure.btn.textContent = 'Remove'; frSure.btn.classList.remove('sure'); }
  clearTimeout(frSure.timer);
  frSure.btn = btn;
  if (!btn) return;
  btn.textContent = 'Remove?'; btn.classList.add('sure');
  frSure.timer = setTimeout(() => frAsk(null), 4000);
}
async function removeFromFriends(btn) {
  if (btn.disabled) return false;
  if (frSure.btn !== btn) { frAsk(btn); return false; }
  clearTimeout(frSure.timer); frSure.btn = null;
  const {frRemove: id, frName: name} = btn.dataset;
  btn.disabled = true; btn.textContent = 'Removing…';
  try {
    await ctx.actions.removeFriend(id);
    RhythiaX.ExodusData.forget(id);
    U.friend_count = Math.max(0, (U.friend_count || 1) - 1);
    btn.closest('.fr-item')?.remove();
    const count = $('#pick .cmp-head .num'); if (count) count.textContent = fmt(U.friend_count);
    toast(`${name} is no longer on your friends list.`);
    return true;
  } catch (err) {
    btn.disabled = false; btn.textContent = 'Remove'; btn.classList.remove('sure');
    toast(`Could not remove ${name}: ${RhythiaX.ExodusKit.failure(err)}`);
    return false;
  }
}

/* Picker: Rhythia's own sources (beatmaps, skins, collections), the player's own by default. */
const picker = {kind: 'beatmap', skinType: 'rhs', mine: true, q: '', page: 1, seq: 0, timer: 0, res: null};
function openPicker() {
  const dlg = $('#pick');
  dlg.innerHTML = `<div class="cmp-head"><h2>Add to showcase</h2><button class="iconbtn" type="button" data-pick-close aria-label="Close">${ico('x')}</button></div>
    <div class="cmp-body pick-body">
      <div class="pick-bar"><div class="pills" aria-label="Item type">${[['beatmap', 'Beatmaps'], ['skin', 'Skins'], ['collection', 'Collections']].map(([k, l]) => `<button type="button" aria-pressed="${picker.kind === k}" data-pick-kind="${k}">${l}</button>`).join('')}</div>
        <div class="pills" aria-label="Owner"><button type="button" aria-pressed="${picker.mine}" data-pick-mine="1">Mine</button><button type="button" aria-pressed="${!picker.mine}" data-pick-mine="0">Everyone</button></div>
        ${picker.kind === 'skin' ? MN.html({id: 'pick-skin', label: 'Skin type', value: picker.skinType, options: Object.entries(SKIN_TYPES).map(([value, label]) => ({value, label}))}) : ''}</div>
      <label class="field">${ico('search')}<span class="sr">Search</span><input id="pick-q" type="search" placeholder="Search by title" value="${esc(picker.q)}" autocomplete="off"></label>
      <div class="pick-res" id="pick-res"></div></div>`;
  if (!dlg.open) dlg.showModal();
  runPicker();
}
async function runPicker() {
  const box = $('#pick-res'), seq = ++picker.seq; if (!box) return;
  box.innerHTML = '<div class="skeleton" style="margin:16px 4px;width:50%"></div><div class="skeleton" style="margin:10px 4px;width:35%"></div>';
  try {
    const r = await ctx.actions.searchShowcase({kind: picker.kind, text: picker.q.trim(), page: picker.page, ownerId: picker.mine ? U.id : undefined, skinType: picker.skinType});
    if (seq !== picker.seq || ac.signal.aborted) return;
    picker.res = r;
    const have = new Set((S.items || []).map(it => it.kind + ':' + it.id));
    box.innerHTML = r.items.length ? `<div class="pick-grid">${r.items.map((it, i) => `<button type="button" class="item" data-pick-item="${i}" ${have.has(it.kind + ':' + it.id) ? 'disabled' : ''}>${itemPreview(it)}<span class="it">${esc(it.title)}</span><small>${esc(it.subtitle || itemKind(it))}</small></button>`).join('')}</div>
      ${r.totalPages > 1 ? `<div class="pager"><span class="num">Page ${picker.page} of ${r.totalPages}</span><div class="pages"><button type="button" data-pick-page="${picker.page - 1}" ${picker.page <= 1 ? 'disabled' : ''} aria-label="Previous page">‹</button><button type="button" data-pick-page="${picker.page + 1}" ${picker.page >= r.totalPages ? 'disabled' : ''} aria-label="Next page">›</button></div></div>` : ''}`
      : `<p class="cap" style="margin:16px 4px">Nothing found${picker.mine ? '. Try “Everyone”.' : '.'}</p>`;
  } catch (e) { if (seq === picker.seq && !ac.signal.aborted) box.innerHTML = `<p class="cap" style="margin:16px 4px">Search failed (${esc(e.message)}).</p>`; }
}
function intro() {
  const raw = String(U.about_me || '');
  const text = bioText(raw);
  const links = socialLinks(raw);
  // With the title beside it, the showcase goes under the shorter of the two columns (pages/profile.js foldBio).
  const side = ON('titleProgression'), extras = S.editing ? '' : showcaseItems() + showcase(), below = side && extras;
  return `<div class="container reveal" id="intro"><div class="intro ${side ? '' : 'solo'} ${below ? 'has-more' : ''}">
    <section class="panel" aria-labelledby="about-h">
      <div class="about-head"><h3 id="about-h">${S.editing ? 'Edit profile' : 'About'}</h3><div class="socials">${links.map(socialIcon).join('')}${S.viewer === 'owner' && !S.editing ? `<button class="social" type="button" data-edit-bio aria-label="Edit profile" data-tip="<b>Edit profile</b><small>About me, social links and pinned scores</small>">${ico('edit')}</button>` : ''}</div></div>
      ${S.editing ? editor() : `<div class="bio-wrap ${S.bioOpen ? 'open' : ''}"><div class="bio md">${md(text) || '<span class="cap">No bio yet.</span>'}</div><button class="btn bio-more" type="button" data-bio-more hidden>${S.bioOpen ? 'Show less' : 'Show more'}</button></div>${below ? '' : extras}`}
    </section>
    ${ON('titleProgression') ? c.title.html() : ''}
    ${below ? `<section class="panel intro-more" aria-label="Showcase">${extras}</section>` : ''}
  </div></div>`;
}

return {hero, intro, formatBio, refreshEdPins, SHOWCASE_MAX, saveShowcase, openFriends, removeFromFriends, picker, openPicker, runPicker};
};
