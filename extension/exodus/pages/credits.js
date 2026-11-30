// =============================================
// Reimagined for Rhythia — Exodus credits and Team Ranked
// =============================================
// /credits: the people behind Rhythia, by the staff badge they wear. /maps/teamranked: the Team Ranked members alone.
// Both read Rhythia's badge lists (core/data.js badged) and group them as Rhythia does.

var RhythiaX = RhythiaX || {};

(function () {
'use strict';
const K = () => RhythiaX.ExodusKit;
const {failure, SITE, Data, esc, fmt, flag} = RhythiaX.ExodusKit;

// Rhythia's badges in its order, the heading of each group, what one person in it is called and its colour.
const BADGES = [['Developer', 'Developers', 'Developer', '#3887F5'], ['Global Moderator', 'Moderators', 'Moderator', '#D24242'],
  ['Team Ranked', 'Team Ranked', 'Team Ranked', '#D56A3B'], ['Tester', 'Testers', 'Tester', '#3BBF7D']];
// Rhythia names a few developers by their part of the work (by player id), and lists them in this order.
const DEV_ROLES = {0: 'Lead Developer', 13: 'Game Developer', 2629: 'Website Developer', 3041: 'Website Developer'};
const DEV_ORDER = ['Lead Developer', 'Game Developer', 'Website Developer', 'Developer'];
const roleOf = (badge, u) => (badge === 'Developer' ? DEV_ROLES[u.id] || 'Developer' : BADGES.find(b => b[0] === badge)[2]);
const colourOf = badge => BADGES.find(b => b[0] === badge)[3];

// The groups to show: moderators who are also developers stay under Developers, developers go by their part.
function groupsOf(lists) {
  const devs = new Set((lists.Developer || []).map(u => u.id));
  return BADGES.filter(([b]) => lists[b]).map(([b, title]) => {
    let users = lists[b];
    if (b === 'Global Moderator') users = users.filter(u => !devs.has(u.id));
    if (b === 'Developer') users = [...users].sort((x, y) => DEV_ORDER.indexOf(roleOf(b, x)) - DEV_ORDER.indexOf(roleOf(b, y)) || x.username.localeCompare(y.username));
    return {badge: b, title, users};
  }).filter(g => g.users.length);
}

function people(host, ctx, opt) {
  const R = host.shadowRoot, ac = new AbortController(), sig = {signal: ac.signal}, $ = s => R.querySelector(s);
  const ui = K().shell(R, sig);
  // lists: badge → its players (null while loading); err: why they could not be read.
  const S = {lists: null, err: '', me: Data().knownSelf()};

  // A person, with their role in this group (on a page of one group everyone has the same one, so none is shown).
  function card(g, u) {
    const me = S.me && String(S.me.id) === String(u.id);
    return `<a class="cr-p ${me ? 'me' : ''}" href="/player/${esc(u.id)}" style="--c:${colourOf(g.badge)}">${flag(u.flag)}<b>${esc(u.username)}</b>${me ? '<span class="tag you">You</span>' : ''}${opt.badges.length > 1 ? `<span class="cr-role">${esc(roleOf(g.badge, u))}</span>` : ''}</a>`;
  }
  function body() {
    if (S.err) return `<div class="empty"><b>${esc(opt.failed)}</b>${esc(S.err)}<div style="margin-top:16px"><button class="btn primary" type="button" data-cr-retry>Try again</button></div></div>`;
    if (!S.lists) return opt.badges.map(() => `<section class="cr-g"><div class="skeleton" style="width:180px;height:24px"></div><div class="cr-grid">${'<div class="skeleton" style="height:46px;border-radius:5px"></div>'.repeat(6)}</div></section>`).join('');
    const groups = groupsOf(S.lists);
    if (!groups.length) return '<div class="empty"><b>No one to show yet.</b></div>';
    return groups.map(g => `<section class="cr-g" style="--c:${colourOf(g.badge)}"><h2>${esc(opt.heading || g.title)}<span class="num">${fmt(g.users.length)}</span></h2>
      <div class="cr-grid">${g.users.map(u => card(g, u)).join('')}</div></section>`).join('');
  }
  function render() {
    $('#hero').innerHTML = '';
    $('#body').innerHTML = `<div class="b-page enter">
      <section class="container b-head"><div class="b-title"><img src="${SITE}/${opt.mascot}" alt="" class="b-mascot"><div><span class="cap">${esc(opt.cap)}</span><h1>${esc(opt.title)}</h1><p>${esc(opt.desc)}</p></div></div>
        <aside class="v-maps-links">${opt.links.map(([h, l]) => `<a class="btn" href="${h}">${l}</a>`).join('')}</aside></section>
      <div class="container cr-page" id="cr-body">${body()}</div><div style="height:96px"></div></div>`;
  }
  async function load() {
    S.err = '';
    const got = await Promise.allSettled(opt.badges.map(b => Data().badged(b, ac.signal)));
    if (ac.signal.aborted) return;
    // A group that could not be read is left out, as on Rhythia; only when none could be read is it an error.
    if (got.every(r => r.status === 'rejected')) { S.err = failure(got[0].reason); S.lists = null; }
    else S.lists = Object.fromEntries(opt.badges.map((b, i) => [b, got[i].status === 'fulfilled' ? got[i].value : null]).filter(([, v]) => v));
    const el = $('#cr-body');
    if (el) el.innerHTML = body();
  }

  R.addEventListener('click', e => {
    if (!e.target.closest('[data-cr-retry]')) return;
    S.err = ''; $('#cr-body').innerHTML = body(); load();
  }, sig);

  render();
  load();
  // The You mark needs the session read once in this tab.
  if (S.me === undefined) Data().signedIn(ac.signal).then(me => { if (ac.signal.aborted || !me) return; S.me = me; const el = $('#cr-body'); if (el && S.lists) el.innerHTML = body(); }).catch(() => {});

  return {
    state: () => ({}), idle: () => true, relayout() {}, page() {},
    destroy() { ac.abort(); ui.hide(); },
  };
}

const css = `
.cr-page{display:flex;flex-direction:column;gap:30px;margin-top:28px}
.cr-g h2{display:flex;align-items:center;gap:10px;margin:0 0 12px;font-size:20px;font-weight:800}
.cr-g h2::before{content:"";width:4px;height:20px;border-radius:2px;background:var(--c,var(--line-2))}
.cr-g h2 .num{font-size:13px;font-weight:700;color:var(--muted)}
.cr-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.cr-p{display:flex;align-items:center;gap:10px;min-width:0;height:46px;padding:0 12px 0 14px;border-radius:5px;background:var(--panel);box-shadow:inset 0 0 0 1px var(--line);transition:box-shadow .15s,background-color .15s}
.cr-p:hover{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 50%,transparent)}
.cr-p.me{background:var(--accent-soft)}
.cr-p b{min-width:0;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cr-p .tag{flex:none;padding:1px 6px;border-radius:2px;font-size:11px;font-weight:700}
.cr-role{margin-left:auto;flex:none;padding:2px 8px;border-radius:3px;font-size:11.5px;font-weight:700;color:var(--c);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 40%,transparent);white-space:nowrap}
@media (max-width:1000px){.cr-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:620px){.cr-grid{grid-template-columns:1fr}}
`;

K().page('credits', (host, ctx) => people(host, ctx, {badges: BADGES.map(b => b[0]), mascot: 'credits.png', cap: 'Credits', title: 'Contributors and staff',
  desc: 'Meet the developers, moderators, ranked team, and testers behind Rhythia.', failed: 'The contributors list could not be loaded.',
  links: [['/maps/teamranked', 'Team Ranked'], ['/wiki', 'Wiki']]}), css);
K().page('teamranked', (host, ctx) => people(host, ctx, {badges: ['Team Ranked'], heading: 'Team Ranked Members', mascot: 'tr.png', cap: 'Team Ranked', title: 'Ranking Contributors',
  desc: 'A list of people who help rank maps and contribute to the map review process.', failed: 'Team Ranked members could not be loaded.',
  links: [['/maps/criteria', 'Ranking Criteria'], ['/credits', 'Credits']]}));
})();
